import express from "express";
import { createOrder, getOrders, updateOrderStatus, getOrderStats, getMyOrders , sendToSteadfast, getOrderById, trackOrder, getCustomerHistory, courierCheck, courierCheckRaw } from "../controllers/orderController.js";
import { protect } from "../middleware/authMiddleware.js"; // login required middleware
import { protectAdmin, optionalAuth } from "../middleware/adminMidleware.js";
import { orderLimiter, trackLimiter } from "../middleware/rateLimit.js";
import { steadfastWebhook } from "../controllers/steadfastController.js";
import { exportOrders } from "../controllers/exportController.js";

const router = express.Router();

// Public (website)
router.post("/", orderLimiter, optionalAuth, createOrder); // 🔒 spam limit + login থাকলে user চেনা
router.post('/steadfast-webhook', steadfastWebhook); // নিজস্ব secret token দিয়ে protected
router.post("/track", trackLimiter, trackOrder); // 📦 Order ID + ফোন দিয়ে order দেখা (login ছাড়া)

// 🔒 Admin only — আগে যে কেউ API call করে status বদলাতে পারত (আর এখন তাতে Meta তে ভুয়া Purchase যেত)
router.get("/", protectAdmin, getOrders);
router.get("/stats", protectAdmin, getOrderStats);
router.get("/export", protectAdmin, exportOrders); // 📥 CSV (order / Facebook audience)
router.get("/customer-history", protectAdmin, getCustomerHistory); // 🚩 fake order চেনা
router.get("/courier-check/raw", protectAdmin, courierCheckRaw);
router.get("/courier-check", protectAdmin, courierCheck); // 🚚 courier history (Steadfast ফ্রি / FraudBD)
router.put("/:id/status", protectAdmin, updateOrderStatus);
router.post("/send-to-steadfast/:id", protectAdmin, sendToSteadfast);

// ⚠️ /my-orders অবশ্যই /:id এর আগে — না হলে "my-orders" কে id ভেবে getOrderById চলে যায়
router.get("/my-orders", protect, getMyOrders);
router.get("/:id", optionalAuth, getOrderById); // এটি /api/orders/:id হিসেবে কাজ করবে (Order success page)

export default router;
