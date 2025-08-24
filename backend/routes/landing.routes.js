import express from "express";
import { saveInterestedPerson } from "../controllers/landing.controllers.js";

const router = express.Router();

router.post("/interested", saveInterestedPerson);

export default router;