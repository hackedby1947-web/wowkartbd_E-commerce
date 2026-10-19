import express from "express";
import { listCoupons, createCoupon, updateCoupon, deleteCoupon, validateCoupon } from "../controllers/couponController.js";
import { protectAdmin } from "../middleware/adminMidleware.js";
import { couponLimiter } from "../middleware/rateLimit.js";

const router = express.Router();

// Public — checkout এ coupon যাচাই (বারবার code অনুমান করা আটকাতে limit)
router.post("/validate", couponLimiter, validateCoupon);

// 🔒 Admin
router.get("/", protectAdmin, listCoupons);
router.post("/", protectAdmin, createCoupon);
router.put("/:id", protectAdmin, updateCoupon);
router.delete("/:id", protectAdmin, deleteCoupon);

export default router;
