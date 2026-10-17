import express from "express";
import { getCustomers } from "../controllers/customerController.js";
import { protectAdmin } from "../middleware/adminMidleware.js";

const router = express.Router();

// 🔒 সব customer এর নাম/ফোন/ঠিকানা — শুধু admin
router.get("/customers", protectAdmin, getCustomers);

export default router;
