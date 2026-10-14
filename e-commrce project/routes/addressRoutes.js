import express from "express";
import {
  addAddress,
  getAddresses,
  updateAddress,
  deleteAddress,
  setDefaultAddress ,
  getUserAddressesByAdmin
} from "../controllers/addressController.js";

import {protect} from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/address", protect, addAddress);
router.get("/address", protect, getAddresses);
router.put("/address/:id", protect, updateAddress);
router.delete("/address/:id", protect, deleteAddress);
router.patch("/address/default/:id", protect, setDefaultAddress);
router.get("/admin/address/:userId", getUserAddressesByAdmin);

export default router;