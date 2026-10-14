// routes/deliveryFeeRoutes.js
import express from "express";
import { getDeliveryFee, createDeliveryFee, updateDeliveryFee } from "../controllers/deliveryFeeController.js";

const router = express.Router();

router.get("/", getDeliveryFee);
router.post("/", createDeliveryFee);
router.put("/:id", updateDeliveryFee);

export default router;