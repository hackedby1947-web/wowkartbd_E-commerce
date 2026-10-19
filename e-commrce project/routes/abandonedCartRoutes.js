import express from "express";
import { saveAbandonedCart, listAbandonedCarts, updateAbandonedCart, deleteAbandonedCart } from "../controllers/abandonedCartController.js";
import { protectAdmin } from "../middleware/adminMidleware.js";
import { abandonedLimiter } from "../middleware/rateLimit.js";

const router = express.Router();

router.post("/", abandonedLimiter, saveAbandonedCart); // public (checkout)
router.get("/", protectAdmin, listAbandonedCarts);
router.patch("/:id", protectAdmin, updateAbandonedCart);
router.delete("/:id", protectAdmin, deleteAbandonedCart);

export default router;
