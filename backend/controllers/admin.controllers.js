import { v4 as uuidv4 } from "uuid";
import crypto from "crypto";
import s3 from "../config/S3.js";
import argon2 from "argon2";
import dynamodb from "../config/dynamoDb.js";
import errorHandler from "../utils/errorHandler.js";
import jwt from "jsonwebtoken";
import { generateId } from "../utils/generateUserId.js";

const ADMIN_TABLE = "admins";
const SCREEN_TABLE = "screens";


export const adminSignup = async (req, res) => {
  const { name, email } = req.body;

  if (!name || !email) {
    return res
      .status(400)
      .send(
        errorHandler(400, "Bad Request", "Please Fill All The Required Fields")
      );
  }

  try {
    const existingAdmin = await dynamodb
      .get({
        TableName: ADMIN_TABLE,
        Key: { email },
      })
      .promise();

    if (existingAdmin.Item) {
      return res
        .status(400)
        .send(errorHandler(400, "Already Exists", "Admin Already Exists"));
    }

    const password = crypto.randomBytes(5).toString("hex");
    const passwordHash = await argon2.hash(password);

    const adminId = generateId("ADM");
    const newAdmin = {
      adminId,
      name,
      email,
      passwordHash,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await dynamodb
      .put({
        TableName: ADMIN_TABLE,
        Item: newAdmin,
      })
      .promise();

    res.status(201).send({
      response: {
        data: {
          adminId: newAdmin.adminId,
          name: newAdmin.name,
          email: newAdmin.email,
          password,
        },
        title: "Admin Created",
        message: "Admin Created Successfully",
        status: 201,
      },
    });
  } catch (error) {
    console.error("Admin Signup error:", error);
    return res
      .status(500)
      .send(
        errorHandler(
          500,
          "Internal Server Error",
          "Server Error While Registering The Admin"
        )
      );
  }
};

export const adminLogin = async (req, res) => {
  const { email, password } = req.body;

  // Validate required fields
  if (!email || !password) {
    return res
      .status(400)
      .send(
        errorHandler(400, "Bad Request", "Email and Password are required")
      );
  }

  try {
    const admin = await dynamodb
      .get({
        TableName: ADMIN_TABLE,
        Key: { email },
      })
      .promise();

    if (!admin.Item) {
      return res
        .status(404)
        .send(errorHandler(404, "Not Found", "Admin does not exist"));
    }

    const isPasswordValid = await argon2.verify(
      admin.Item.passwordHash,
      password
    );
    if (!isPasswordValid) {
      return res
        .status(401)
        .send(errorHandler(401, "Unauthorized", "Invalid credentials"));
    }

    const token = jwt.sign(
      {
        adminId: admin.Item.adminId,
        email: admin.Item.email,
      },
      process.env.JWT_SECRET || "your_jwt_secret",
      { expiresIn: "7d" }
    );

    res.status(200).send({
      response: {
        data: {
          token,
          admin: {
            adminId: admin.Item.adminId,
            name: admin.Item.name,
            email: admin.Item.email,
          },
        },
        title: "Login Successful",
        message: "Admin logged in successfully",
        status: 200,
      },
    });
  } catch (error) {
    console.error("Admin Login error:", error);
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

export const createScreen = async (req, res) => {
  try {
    const {
      name,
      description,
      location_name,
      latitude,
      longitude,
      daily_traffic,
      is_available,
      screen_size,
      screen_type,
      screen_resolution,
      supported_format,
      specifications,
    } = req.body;
    const file = req.file;
    if (!name || !location_name || !latitude || !longitude) {
      return res
        .status(400)
        .send(
          errorHandler(
            400,
            "Bad Request",
            "Please Fill All The Required Fields"
          )
        );
    }

    if (isNaN(latitude) || isNaN(longitude)) {
      return res
        .status(400)
        .send(
          errorHandler(
            400,
            "Bad Request",
            "Latitude and Longitude must be valid numbers"
          )
        );
    }

    let photoUrl = null;

    if (file) {
      const params = {
        Bucket: "screens842676005764",
        Key: `screens/${Date.now()}_${file.originalname}`,
        Body: file.buffer,
        ContentType: file.mimetype,
      };

      const uploadResult = await s3.upload(params).promise();
      photoUrl = uploadResult.Location;
    }

    const screenId = generateId("SCR");
    const newScreen = {
      screenId,
      name,
      description: description || null,
      location_name,
      latitude,
      longitude,
      is_available,
      photoUrl,
      daily_traffic,
      screen_size,
      screen_type,
      screen_resolution,
      supported_format,
      slots: [], 
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await dynamodb
      .put({
        TableName: SCREEN_TABLE,
        Item: newScreen,
      })
      .promise();
    res.status(201).send({
      response: {
        data: newScreen,
        title: "Screen Created",
        message: "Screen Created Successfully",
        status: 201,
      },
    });
  } catch (error) {
    console.error("Create Screen error:", error);
    return res
      .status(500)
      .send(
        errorHandler(
          500,
          "Internal Server Error",
          "Server Error While Creating The Screen"
        )
      );
  }
};

export const createSlot = async (req, res) => {
  try {
    const { screenId, startTime, endTime, price, date } = req.body;

    if (!screenId || !startTime || !endTime || !price || !date) {
      return res
        .status(400)
        .send(
          errorHandler(
            400,
            "Bad Request",
            "Please Fill All The Required Fields"
          )
        );
    }

    if (isNaN(price)) {
      return res
        .status(400)
        .send(errorHandler(400, "Bad Request", "Price must be a valid number"));
    }

    const screen = await dynamodb
      .get({
        TableName: SCREEN_TABLE,
        Key: { screenId },
      })
      .promise();

    if (!screen.Item) {
      return res
        .status(404)
        .send(errorHandler(404, "Not Found", "Screen does not exist"));
    }

    const slotId = generateId("SLT");
    const newSlot = {
      slotId,
      startTime,
      endTime,
      price: parseFloat(price),
      date,
      isBooked: false,
    };

    const updatedSlots = screen.Item.slots || [];
    updatedSlots.push(newSlot);

    await dynamodb
      .update({
        TableName: SCREEN_TABLE,
        Key: { screenId },
        UpdateExpression: "SET slots = :slots, updatedAt = :updatedAt",
        ExpressionAttributeValues: {
          ":slots": updatedSlots,
          ":updatedAt": new Date().toISOString(),
        },
      })
      .promise();

    res.status(201).send({
      response: {
        data: newSlot,
        title: "Slot Created",
        message: "Slot Created Successfully",
        status: 201,
      },
    });
  } catch (error) {
    console.error("Create Slot error:", error);
    return res
      .status(500)
      .send(
        errorHandler(
          500,
          "Internal Server Error",
          "Server Error While Creating The Slot"
        )
      );
  }
};

export const getAllScreens = async (req, res) => {
  try {
    const result = await dynamodb
      .scan({
        TableName: SCREEN_TABLE,
      })
      .promise();

    res.status(200).send({
      response: {
        data: result.Items,
        title: "Screens Fetched",
        message: "All Screens Fetched Successfully",
        status: 200,
      },
    });
  } catch (error) {
    console.error("Get All Screens error:", error);
    return res
      .status(500)
      .send(
        errorHandler(
          500,
          "Internal Server Error",
          "Server Error While Fetching Screens"
        )
      );
  }
};

export const getSlotsByScreenId = async (req, res) => {
  try {
    const { screenId } = req.params;

    if (!screenId) {
      return res
        .status(400)
        .send(errorHandler(400, "Bad Request", "Screen ID is required"));
    }

    const screen = await dynamodb
      .get({
        TableName: SCREEN_TABLE,
        Key: { screenId },
      })
      .promise();

    if (!screen.Item) {
      return res
        .status(404)
        .send(errorHandler(404, "Not Found", "Screen does not exist"));
    }

    const slots = screen.Item.slots || [];

    res.status(200).send({
      response: {
        data: {
          screenId: screen.Item.screenId,
          name: screen.Item.name,
          slots,
        },
        title: "Slots Fetched",
        message: "Slots Fetched Successfully",
        status: 200,
      },
    });
  } catch (error) {
    console.error("Get Slots by Screen ID error:", error);
    return res
      .status(500)
      .send(
        errorHandler(
          500,
          "Internal Server Error",
          "Server Error While Fetching Slots"
        )
      );
  }
};

// generateWeeksSlots
export const generateWeeklySlots = async (req, res) => {
  try {
    const { screenId, price } = req.body;

    if (!screenId || !price || isNaN(price)) {
      return res.status(400).send(
        errorHandler(400, "Bad Request", "screenId and valid price are required")
      );
    }

    // Fetch screen
    const screen = await dynamodb
      .get({
        TableName: SCREEN_TABLE,
        Key: { screenId },
      })
      .promise();

    if (!screen.Item) {
      return res
        .status(404)
        .send(errorHandler(404, "Not Found", "Screen does not exist"));
    }

    const updatedSlots = screen.Item.slots || [];
    const now = new Date();

    for (let day = 0; day < 7; day++) {
      const slotDate = new Date(now);
      slotDate.setDate(now.getDate() + day);

      const dateStr = slotDate.toISOString().split("T")[0]; // e.g. "2025-08-01"

      for (let hour = 9; hour < 24; hour++) {
        const startTime = `${hour.toString().padStart(2, "0")}:00`;
        const endTime = `${(hour + 1).toString().padStart(2, "0")}:00`;

        const newSlot = {
          slotId: generateId("SLT"),
          date: dateStr,
          startTime,
          endTime,
          price: parseFloat(price),
          isBooked: false,
        };

        updatedSlots.push(newSlot);
      }
    }

    // Update screen with new slots
    await dynamodb
      .update({
        TableName: SCREEN_TABLE,
        Key: { screenId },
        UpdateExpression: "SET slots = :slots, updatedAt = :updatedAt",
        ExpressionAttributeValues: {
          ":slots": updatedSlots,
          ":updatedAt": new Date().toISOString(),
        },
      })
      .promise();

    res.status(201).send({
      response: {
        data: updatedSlots,
        title: "Weekly Slots Created",
        message: "1-week time slots generated successfully",
        status: 201,
      },
    });
  } catch (error) {
    console.error("Generate Weekly Slots error:", error);
    return res.status(500).send(
      errorHandler(500, "Internal Server Error", "Error generating weekly slots")
    );
  }
};



