import express from "express";
import {
  initBkashPayment,
  bkashCallback,
  bkashFail,
  bkashCancel,
} from "../controllers/bkashController.js";

const router = express.Router();

router.post("/bkash/init/:orderId", initBkashPayment);
router.get("/bkash/callback/:orderId", bkashCallback);
router.get("/bkash/fail", bkashFail);
router.get("/bkash/cancel", bkashCancel);

export default router;