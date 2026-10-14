import express from "express";
import { createOrder, getOrders, updateOrderStatus, getOrderStats, getMyOrders , sendToSteadfast, getOrderById } from "../controllers/orderController.js";
import { protect } from "../middleware/authMiddleware.js"; // login required middleware
import { steadfastWebhook } from "../controllers/steadfastController.js";

const router = express.Router();

router.post("/", createOrder);
router.get("/", getOrders); // optional, for admin view
router.get("/stats", getOrderStats);
router.get("/:id", getOrderById); // এটি /api/orders/:id হিসেবে কাজ করবে
router.get("/my-orders", protect, getMyOrders);

// ✅ New route for updating order status

router.put("/:id/status", updateOrderStatus);


router.post("/send-to-steadfast/:id", sendToSteadfast);

router.post('/steadfast-webhook', steadfastWebhook);

export default router;
