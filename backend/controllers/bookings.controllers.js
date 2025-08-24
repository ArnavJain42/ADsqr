import { v4 as uuidv4 } from "uuid";
import dynamodb from "../config/dynamoDb.js";
import crypto from "crypto";
import { razorpay } from "../config/razorpay.js";
import s3 from "../config/S3.js";
import { generateId } from "../utils/generateUserId.js";
import { generateAiImage } from "../utils/generateAiImages.js";
import errorHandler from "../utils/errorHandler.js";

const SCREEN_TABLE = "screens";

export const getScrens = async (req, res) => {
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
    const { screenId } = req.query;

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

export const generateAiImageApi = async (req, res) => {
  const { adPrompt } = req.body;

  if (!adPrompt) {
    return res
      .status(400)
      .send(
        errorHandler(
          400,
          "Bad Request",
          "Ad prompt is required to generate an AI image."
        )
      );
  }

  try {
    const adImageUrl = await generateAiImage(adPrompt);
    res.status(200).send({
      response: {
        data: { adImageUrl },
        title: "AI Image Generated",
        message: "AI image generated successfully.",
        status: 200,
      },
    });
  } catch (error) {
    console.error("AI Image Generation Error:", error);
    res
      .status(500)
      .send(
        errorHandler(
          500,
          "Internal Server Error",
          "Failed to generate AI image. Please try again later."
        )
      );
  }
};

export const bookSlot = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { screenId, slotId } = req.query;
    const adDetails = req.body.adDetails?.trim();
    const campaignName = req.body.campaignName?.trim();
    let adImageUrl = req.body.adImageUrl?.trim();
    let adVideoUrl = req.body.adVideoUrl?.trim();

    console.log("---- BOOK SLOT REQUEST ----");
    console.log("userId:", userId);
    console.log("screenId:", screenId, "slotId:", slotId);
    console.log("campaignName:", campaignName);
    console.log("adDetails:", adDetails);

    if (!campaignName) {
      console.log("❌ Missing campaignName");
      return res
        .status(400)
        .send(errorHandler(400, "Bad Request", "Campaign name is required."));
    }

    if (!screenId || !slotId || !adDetails) {
      console.log("❌ Missing screenId, slotId, or adDetails", { screenId, slotId, adDetails });
      return res
        .status(400)
        .send(
          errorHandler(
            400,
            "Bad Request",
            "Screen ID, Slot ID, and ad details are required."
          )
        );
    }

    // Handle file upload (image or video)
    if (req.file) {
      console.log("File upload detected:", {
        originalname: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size,
      });
      const isVideo = req.file.mimetype.startsWith("video/");
      console.log("Is uploaded file a video?", isVideo);
      const adFileKey = `ads/${Date.now()}_${req.file.originalname}`;
      const s3Params = {
        Bucket: "adimages842676005764",
        Key: adFileKey,
        Body: req.file.buffer,
        ContentType: req.file.mimetype,
      };

      try {
        const s3UploadResult = await s3.upload(s3Params).promise();
        console.log("S3 upload result:", s3UploadResult);
        if (isVideo) {
          adVideoUrl = s3UploadResult.Location;
          console.log("adVideoUrl set to:", adVideoUrl);
        } else {
          adImageUrl = s3UploadResult.Location;
          console.log("adImageUrl set to:", adImageUrl);
        }
      } catch (error) {
        console.error("❌ S3 Upload Error:", error);
        return res
          .status(500)
          .send(
            errorHandler(
              500,
              "Internal Server Error",
              "Failed to upload file to S3. Please try again later."
            )
          );
      }
    }

    // Require at least one media (image or video)
    if (!adImageUrl && !adVideoUrl) {
      console.log("❌ No adImageUrl or adVideoUrl provided.");
      return res
        .status(400)
        .send(
          errorHandler(
            400,
            "Bad Request",
            "Please provide either an ad image or a video."
          )
        );
    }

    console.log("Fetching screen from DB:", screenId);
    const screen = await dynamodb
      .get({
        TableName: "screens",
        Key: { screenId },
      })
      .promise();

    if (!screen.Item) {
      console.log("❌ Screen not found for screenId:", screenId);
      return res
        .status(404)
        .send(errorHandler(404, "Not Found", "Screen not found."));
    }

    const screenData = screen.Item;
    const slot = screenData.slots.find((s) => s.slotId === slotId);

    if (!slot) {
      console.log("❌ Slot not found for slotId:", slotId);
      return res
        .status(404)
        .send(errorHandler(404, "Not Found", "Slot not found."));
    }

    slot.bookings = slot.bookings || [];
    console.log("Current bookings in slot:", slot.bookings.length);

    if (slot.bookings.length >= 6) {
      console.log("❌ Slot is fully booked (6/6)");
      return res
        .status(400)
        .send(
          errorHandler(400, "Bad Request", "This slot is fully booked (6/6).")
        );
    }

    const { price } = slot;
    console.log("Slot price:", price);

    const orderOptions = {
      amount: price * 100,
      currency: "INR",
      receipt: generateId("RECEIPT"),
    };

    let razorpayOrder;
    try {
      razorpayOrder = await razorpay.orders.create(orderOptions);
      console.log("Razorpay order created:", razorpayOrder.id);
    } catch (err) {
      console.error("❌ Razorpay order creation failed:", err);
      return res.status(500).send(errorHandler(500, "Internal Server Error", "Failed to create payment order."));
    }

    const bookingId = generateId("BOOK");
    const newBooking = {
      bookingId,
      userId,
      slotId,
      email: req.user.email,
      screenId: screenData.screenId,
      price,
      campaignName,
      adDetails,
      adImageUrl,
      adVideoUrl,
      razorpayOrderId: razorpayOrder.id,
      status: "PENDING",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    console.log("Saving booking to DB:", newBooking);

    await dynamodb
      .put({
        TableName: "bookings",
        Item: newBooking,
      })
      .promise();

    const updatedSlots = screenData.slots.map((s) => {
      if (s.slotId === slotId) {
        return {
          ...s,
          bookings: [
            ...(s.bookings || []),
            {
              bookingId,
              userId,
              adImageUrl,
              adVideoUrl,
              adDetails,
              status: "PENDING",
            },
          ],
        };
      }
      return s;
    });

    console.log("Updating slots in screen DB for slotId:", slotId);

    await dynamodb
      .update({
        TableName: "screens",
        Key: { screenId },
        UpdateExpression: "set slots = :slots",
        ExpressionAttributeValues: {
          ":slots": updatedSlots,
        },
      })
      .promise();

    console.log("Booking initialized successfully!");

    res.status(201).send({
      response: {
        data: {
          bookingId,
          razorpayOrderId: razorpayOrder.id,
          amount: price,
          currency: "INR",
          adImageUrl,
          adVideoUrl,
        },
        title: "Booking Initialized",
        message: "Booking successfully initialized. Proceed to payment.",
        status: 201,
      },
    });
  } catch (error) {
    console.error("❌ Booking error:", error);
    res
      .status(500)
      .send(
        errorHandler(
          500,
          "Internal Server Error",
          "Internal Server Error. Please try again later."
        )
      );
  }
};

export const verifyPayment = async (req, res) => {
  try {
    const { razorpayPaymentId, razorpayOrderId, razorpaySignature, bookingId } =
      req.body;
    const email = req.user.email;

    if (
      !razorpayPaymentId ||
      !razorpayOrderId ||
      !razorpaySignature ||
      !bookingId
    ) {
      console.warn("Missing payment details or bookingId", {
        razorpayPaymentId,
        razorpayOrderId,
        razorpaySignature,
        bookingId,
      });
      return res
        .status(400)
        .send({ error: "All payment details and booking ID are required." });
    }

    const generatedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest("hex");

    if (generatedSignature !== razorpaySignature) {
      console.warn("Invalid payment signature", {
        generatedSignature,
        razorpaySignature,
      });
      return res.status(400).send({ error: "Invalid payment signature." });
    }

    const booking = await dynamodb
      .get({
        TableName: "bookings",
        Key: { bookingId, email },
      })
      .promise();

    if (!booking.Item) {
      console.warn("Booking not found for bookingId:", bookingId);
      return res.status(404).send({ error: "Booking not found." });
    }

    const { screenId, slotId } = booking.Item;

    await dynamodb
      .update({
        TableName: "bookings",
        Key: { bookingId, email },
        UpdateExpression:
          "set #status = :status, razorpayPaymentId = :paymentId, updatedAt = :updatedAt",
        ExpressionAttributeNames: {
          "#status": "status",
        },
        ExpressionAttributeValues: {
          ":status": "CONFIRMED",
          ":paymentId": razorpayPaymentId,
          ":updatedAt": new Date().toISOString(),
        },
      })
      .promise();

    const screen = await dynamodb
      .get({
        TableName: "screens",
        Key: { screenId },
      })
      .promise();

    if (!screen.Item) {
      console.warn("Screen not found for screenId:", screenId);
      return res.status(404).send({ error: "Screen not found." });
    }

    const updatedSlots = screen.Item.slots.map((slot) => {
      if (slot.slotId === slotId) {
        return {
          ...slot,
          bookings: (slot.bookings || []).map((b) =>
            b.bookingId === bookingId ? { ...b, status: "CONFIRMED" } : b
          ),
        };
      }
      return slot;
    });

    await dynamodb
      .update({
        TableName: "screens",
        Key: { screenId },
        UpdateExpression: "set slots = :slots",
        ExpressionAttributeValues: {
          ":slots": updatedSlots,
        },
      })
      .promise();

    res.status(200).send({
      response: {
        message: "Payment verified and booking confirmed.",
        bookingId,
        razorpayPaymentId,
        status: "CONFIRMED",
      },
    });
  } catch (error) {
    console.error("Payment verification error:", error);
    res
      .status(500)
      .send({ error: "Internal Server Error. Please try again later." });
  }
};

export const getBookingsByEmail = async (req, res) => {
  const { email } = req.query;

  if (!email) {
    return res
      .status(400)
      .send(errorHandler(400, "Bad Request", "Email is required"));
  }

  try {
    const result = await dynamodb
      .query({
        TableName: "bookings",
        IndexName: "email-index", // Name of your GSI
        KeyConditionExpression: "#email = :emailVal",
        ExpressionAttributeNames: {
          "#email": "email",
        },
        ExpressionAttributeValues: {
          ":emailVal": email.toLowerCase().trim(),
        },
      })
      .promise();

    const bookings = result.Items;

    if (bookings.length === 0) {
      return res.status(404).send(
        errorHandler(
          404,
          "Not Found",
          "No bookings found for the provided email"
        )
      );
    }

    res.status(200).send({
      response: {
        data: bookings,
        title: "Bookings Fetched",
        message: "Bookings fetched successfully for the provided email",
        status: 200,
      },
    });
  } catch (error) {
    console.error("Get Bookings by Email error:", error);
    return res
      .status(500)
      .send(
        errorHandler(
          500,
          "Internal Server Error",
          "Server error while fetching bookings"
        )
      );
  }
};
