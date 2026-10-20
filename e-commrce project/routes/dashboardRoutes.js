import express from "express";
import { getDashboardStats, getDashboardOverview } from "../controllers/dashboardController.js";
import { protectAdmin } from "../middleware/adminMidleware.js";

const router = express.Router();

// 🔒 বিক্রি/লাভের হিসাব — শুধু admin
router.get("/dashboard/stats", protectAdmin, getDashboardStats);
router.get("/dashboard/overview", protectAdmin, getDashboardOverview); // 📊 live dashboard

export default router;
