import express from "express";
import { loginAdmin, createAdmin } from "../controllers/adminController.js";

const router = express.Router();
router.post("/create", createAdmin);
router.post("/login", loginAdmin);

export default router;