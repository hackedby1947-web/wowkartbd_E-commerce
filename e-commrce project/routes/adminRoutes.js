import express from "express";
import { loginAdmin, createAdmin, changeAdminPassword } from "../controllers/adminController.js";
import { allowFirstAdminOrProtect, protectAdmin } from "../middleware/adminMidleware.js";
import { adminLoginLimiter } from "../middleware/rateLimit.js";

const router = express.Router();

// 🔒 আগে যে কেউ নতুন admin বানাতে পারত।
// এখন: database এ কোনো admin না থাকলে প্রথমটা বানানো যাবে, এরপর শুধু logged-in admin নতুন admin বানাতে পারবে।
router.post("/create", allowFirstAdminOrProtect, createAdmin);
router.post("/login", adminLoginLimiter, loginAdmin); // 🔒 ১৫ মিনিটে ৫ বার
router.put("/change-password", adminLoginLimiter, protectAdmin, changeAdminPassword); // 🔐 password বদলানো

export default router;
