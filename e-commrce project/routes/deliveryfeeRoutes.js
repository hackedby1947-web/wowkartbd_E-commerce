// routes/deliveryfeeRoutes.js
import express from "express";
import { getDeliveryFee, saveDeliveryFees } from "../controllers/deliveryFeeController.js";
import { protectAdmin } from "../middleware/adminMidleware.js";

const router = express.Router();

router.get("/", getDeliveryFee); // store + admin দুজনেই পড়তে পারবে
router.put("/", protectAdmin, saveDeliveryFees); // শুধু admin বদলাতে পারবে

export default router;
