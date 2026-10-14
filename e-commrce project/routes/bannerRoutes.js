import express from "express";
import upload from "../middleware/upload.js";
import {
  getAllBanners,
  getActiveBanners,
  createBanner,
  updateBanner,
  deleteBanner,
} from "../controllers/bannerController.js";
import { protectAdmin } from "../middleware/adminMidleware.js";

const router = express.Router();

// Public Routes
router.get("/", getAllBanners);
router.get("/active", getActiveBanners);

// ✅ protect নেই — product এর মতোই
router.post("/", protectAdmin, upload.single("image"), createBanner);
router.patch("/:id", protectAdmin, updateBanner);
router.delete("/:id", protectAdmin, deleteBanner);

export default router;