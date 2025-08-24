import argon2 from "argon2";
import jwt from "jsonwebtoken";
import dynamodb from "../config/dynamoDb.js";
import logger from "../libs/logger.js";
import errorHandler from "../utils/errorHandler.js";
import { generateReferralCode } from "../utils/referralCode.js";
import { generateId } from "../utils/generateUserId.js";
import {
  sendWelcomeEmail,
  sendEmailVerificationOtp,
} from "../utils/email-services.js";
const USER_TABLE = "users";

export const signup = async (req, res) => {
  const { name, email, password, phone, businessName, referralCode } = req.body;
  if (!name || !email || !password) {
    return res
      .status(400)
      .send(
        errorHandler(400, "Bad Request", "Please Fill All The Required Field")
      );
  }

  try {
    const existingUser = await dynamodb
      .get({
        TableName: USER_TABLE,
        Key: { email },
      })
      .promise();

    if (existingUser.Item) {
      return res
        .status(400)
        .send(errorHandler(400, "Already Exists", "User Already Exists"));
    }

    const passwordHash = await argon2.hash(password);

    const userId = generateId("USR");
    const newUser = {
      userId,
      email,
      name,
      passwordHash,
      phone,
      businessName: businessName || null,
      referralCode: generateReferralCode(),
      referredBy: referralCode || null,
      is_active: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await dynamodb
      .put({
        TableName: USER_TABLE,
        Item: newUser,
      })
      .promise();
    sendWelcomeEmail(email, name);
    let data = {
      userId: newUser.userId,
      email: newUser.email,
      name: newUser.name,
    };
    res.status(200).send({
      response: {
        data: data,
        title: "User Created",
        message: "User Created Successfully",
        status: 200,
      },
    });
  } catch (error) {
    console.error("Signup error:", error);
    return res
      .status(500)
      .send(
        errorHandler(
          500,
          "Internal Server Error",
          "Server Error While Registering The User"
        )
      );
  }
};





export const sendEmailVerification = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res
        .status(400)
        .send(errorHandler(400, "Bad Request", "Email is required"));
    }

    // Check if the user already exists
    const userResult = await dynamodb
      .get({
        TableName: "users",
        Key: { email },
      })
      .promise();

    if (userResult.Item) {
      return res
        .status(400)
        .send(errorHandler(400, "Already Exists", "User already exists"));
    }

    // Generate a new OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const createdAt = new Date();
    const expiresAt = new Date(createdAt.getTime() + 5 * 60 * 1000); // OTP valid for 5 minutes


    const otpLog = {
      id: generateId("OTP"),
      email,
      otp,
      is_verified: false,
      is_expired: false,
      created_at: createdAt.toISOString(),
      expires_at: expiresAt.toISOString(),
    };

    
    await dynamodb
      .put({
        TableName: "access_otp_logs",
        Item: otpLog,
      })
      .promise();

    
    await sendEmailVerificationOtp(email, otp);

    return res.status(200).send({
      response: {
        data: { otp },
        title: "OTP Sent",
        message: "OTP has been sent to your email successfully.",
        status: 200,
      },
    });
  } catch (error) {
    console.error("Error sending OTP:", error);
    return res
      .status(500)
      .send(
        errorHandler(
          500,
          "Internal Server Error",
          "An error occurred while sending the OTP. Please try again later."
        )
      );
  }
};

export const verifyEmailOtp = async (req, res) => {
  const { email, otp } = req.body;

  if (!email || !otp) {
    return res
      .status(400)
      .send(errorHandler(400, "Bad Request", "Email and OTP are required"));
  }

  try {
    const result = await dynamodb
      .query({
        TableName: "access_otp_logs",
        IndexName: "email-index",
        KeyConditionExpression: "email = :e",
        ExpressionAttributeValues: { ":e": email },
        ScanIndexForward: false, 
        Limit: 1,
      })
      .promise();

    if (!result.Items || result.Items.length === 0) {
      return res
        .status(404)
        .send(errorHandler(404, "Not Found", "OTP not found"));
    }

    const latestOtpLog = result.Items[0];

    if (latestOtpLog.email !== email) {
      return res
        .status(400)
        .send(
          errorHandler(
            400,
            "Bad Request",
            "The OTP does not match the given email"
          )
        );
    }

    if (latestOtpLog.is_verified) {
      return res
        .status(400)
        .send(
          errorHandler(400, "Bad Request", "OTP has already been verified")
        );
    }

    const now = new Date();
    const expiresAt = new Date(latestOtpLog.expires_at);

    if (now > expiresAt) {
      await dynamodb
        .update({
          TableName: "access_otp_logs",
          Key: { id: latestOtpLog.id },
          UpdateExpression: "set is_expired = :exp",
          ExpressionAttributeValues: { ":exp": true },
        })
        .promise();

      return res
        .status(400)
        .send(errorHandler(400, "Bad Request", "OTP has expired"));
    }

    if (latestOtpLog.is_expired) {
      return res
        .status(400)
        .send(
          errorHandler(
            400,
            "Bad Request",
            "OTP has already been marked as expired"
          )
        );
    }

    if (latestOtpLog.otp !== otp) {
      return res
        .status(400)
        .send(errorHandler(400, "Bad Request", "Invalid OTP"));
    }

    await dynamodb
      .update({
        TableName: "access_otp_logs",
        Key: { id: latestOtpLog.id },
        UpdateExpression: "set is_verified = :v, updated_at = :u",
        ExpressionAttributeValues: {
          ":v": true,
          ":u": new Date().toISOString(),
        },
      })
      .promise();

    return res.status(200).send({
      response: {
        data: null,
        title: "OTP Verified",
        message: "OTP has been verified successfully.",
        status: 200,
      },
    });
  } catch (error) {
    console.error("Error verifying OTP:", error);
    return res
      .status(500)
      .send(
        errorHandler(
          500,
          "Internal Server Error",
          "An error occurred while verifying the OTP. Please try again later."
        )
      );
  }
};
export const login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res
      .status(400)
      .send(
        errorHandler(400, "Bad Request", "Email and Password are required")
      );
  }

  try {
    const user = await dynamodb
      .get({
        TableName: USER_TABLE,
        Key: { email },
      })
      .promise();

    if (!user.Item) {
      return res
        .status(404)
        .send(errorHandler(404, "Not Found", "User does not exist"));
    }

    const isPasswordValid = await argon2.verify(
      user.Item.passwordHash,
      password
    );
    if (!isPasswordValid) {
      return res
        .status(401)
        .send(errorHandler(401, "Unauthorized", "Invalid credentials"));
    }

    const token = jwt.sign(
      {
        userId: user.Item.userId,
        email: user.Item.email,
      },
      process.env.JWT_SECRET || "your_jwt_secret",
      { expiresIn: "30d" }
    );

    res.status(200).send({
      response: {
        data: {
          token,
          user: {
            userId: user.Item.userId,
            email: user.Item.email,
            name: user.Item.name,
          },
        },
        title: "Login Successful",
        message: "User logged in successfully",
        status: 200,
      },
    });
  } catch (error) {
    logger.error("Login error:", error);
    return res
      .status(500)
      .send(
        errorHandler(
          500,
          "Internal Server Error",
          "Server Error While Logging In"
        )
      );
  }
};

export const getUser = async (req, res) => {
  try {
    const { email } = req.user;
    console.log(email);

    if (!email) {
      return res
        .status(400)
        .send(errorHandler(400, "Bad Request", "Email is missing in token"));
    }

    const user = await dynamodb
      .get({
        TableName: USER_TABLE,
        Key: { email },
      })
      .promise();

    if (!user.Item) {
      return res
        .status(404)
        .send(errorHandler(404, "Not Found", "User does not exist"));
    }

    return res.status(200).send({
      response: {
        data: {
          userId: user.Item.userId,
          email: user.Item.email,
          name: user.Item.name,
          phone: user.Item.phone,
          businessName: user.Item.businessName,
          referralCode: user.Item.referralCode,
          referredBy: user.Item.referredBy,
          is_active: user.Item.is_active,
          createdAt: user.Item.createdAt,
          updatedAt: user.Item.updatedAt,
        },
        title: "User Details",
        message: "User details fetched successfully",
        status: 200,
      },
    });
  } catch (error) {
    logger.error("Error fetching user details:", error);
    return res
      .status(500)
      .send(
        errorHandler(
          500,
          "Internal Server Error",
          "An error occurred while fetching user details"
        )
      );
  }
};
