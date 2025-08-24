import express from "express";
import {
  bookSlot,
  getScrens,
  getSlotsByScreenId,
  generateAiImageApi,
  verifyPayment,
  getBookingsByEmail
} from "../controllers/bookings.controllers.js";
import multer from "multer";
import { authMiddleware } from "../middlewares/auth.middleware.js";

const storage = multer.memoryStorage();
const upload = multer({
  limits: { fileSize: 100 * 1024 * 1024 }, // 100 MB
});

const router = express.Router();
router.get("/get-screens", authMiddleware, getScrens);
router.post("/book-slot", authMiddleware, upload.single("adImage"), bookSlot);
router.get("/get-slots", authMiddleware, getSlotsByScreenId);
router.post("/verify-payment", authMiddleware, verifyPayment);
router.post("/create-image", authMiddleware, generateAiImageApi);
router.get("/get-bookings", getBookingsByEmail);

export default router;
