import express from "express";
import { registerUser, loginUser, googleLogin, getMe, logoutUser, updateUserProfile, getTotalUsers,  refreshTokenController } from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";
import { protectAdmin } from "../middleware/adminMidleware.js";
import { authLimiter } from "../middleware/rateLimit.js";

const router = express.Router();

router.post("/register", authLimiter, registerUser);
router.post("/login", authLimiter, loginUser);
router.post("/google", authLimiter, googleLogin);
router.get("/me", protect, getMe);
router.put("/profile", protect, updateUserProfile);
router.post("/logout", logoutUser);
router.get('/total-users', protectAdmin, getTotalUsers); // 🔒 সব user এর তথ্য — শুধু admin
router.get("/refresh", refreshTokenController);

export default router;