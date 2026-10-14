import express from "express";
import { registerUser, loginUser, googleLogin, getMe, logoutUser, updateUserProfile, getTotalUsers,  refreshTokenController } from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/register", registerUser);
router.post("/login", loginUser);
router.post("/google", googleLogin);
router.get("/me", protect, getMe);
router.put("/profile", protect, updateUserProfile);
router.post("/logout", logoutUser);
router.get('/total-users', getTotalUsers);
router.get("/refresh", refreshTokenController);

export default router;