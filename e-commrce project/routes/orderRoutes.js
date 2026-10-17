import express from "express";
import { createOrder, getOrders, updateOrderStatus, getOrderStats, getMyOrders , sendToSteadfast, getOrderById } from "../controllers/orderController.js";
import { protect } from "../middleware/authMiddleware.js"; // login required middleware
import { protectAdmin, optionalAuth } from "../middleware/adminMidleware.js";
import { orderLimiter } from "../middleware/rateLimit.js";
import { steadfastWebhook } from "../controllers/steadfastController.js";

const router = express.Router();

// Public (website)
router.post("/", orderLimiter, optionalAuth, createOrder); // 🔒 spam limit + login থাকলে user চেনা
router.post('/steadfast-webhook', steadfastWebhook); // নিজস্ব secret token দিয়ে protected

// 🔒 Admin only — আগে যে কেউ API call করে status বদলাতে পারত (আর এখন তাতে Meta তে ভুয়া Purchase যেত)
router.get("/", protectAdmin, getOrders);
router.get("/stats", protectAdmin, getOrderStats);
router.put("/:id/status", protectAdmin, updateOrderStatus);
router.post("/send-to-steadfast/:id", protectAdmin, sendToSteadfast);

// ⚠️ /my-orders অবশ্যই /:id এর আগে — না হলে "my-orders" কে id ভেবে getOrderById চলে যায়
router.get("/my-orders", protect, getMyOrders);
router.get("/:id", optionalAuth, getOrderById); // এটি /api/orders/:id হিসেবে কাজ করবে (Order success page)

export default router;
