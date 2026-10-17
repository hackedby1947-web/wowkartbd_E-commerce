import express from "express";
import { getDashboardStats } from "../controllers/dashboardController.js";
import { protectAdmin } from "../middleware/adminMidleware.js";

const router = express.Router();

// 🔒 বিক্রি/লাভের হিসাব — শুধু admin
router.get("/dashboard/stats", protectAdmin, getDashboardStats);

export default router;
