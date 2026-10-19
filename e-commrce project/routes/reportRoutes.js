import express from "express";
import { getSalesReport } from "../controllers/reportController.js";
import { protectAdmin } from "../middleware/adminMidleware.js";

const router = express.Router();
router.get("/sales", protectAdmin, getSalesReport);
export default router;
