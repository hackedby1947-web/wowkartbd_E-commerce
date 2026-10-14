// controllers/deliveryFeeController.js
import DeliveryFee from "../models/DeliveryFee.js";

// GET একটাই delivery fee document
export const getDeliveryFee = async (req, res) => {
  try {
    const fee = await DeliveryFee.find();
    if (!fee) {
      return res.status(404).json({ message: "Delivery fee not set yet" });
    }
    res.json(fee);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST নতুন delivery fee set করতে
export const createDeliveryFee = async (req, res) => {
   try {
    // req.body must be an array of objects
    const fees = await DeliveryFee.insertMany(req.body);
    res.status(201).json(fees);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// PUT delivery fee update করতে
export const updateDeliveryFee = async (req, res) => {
  try {
    const fee = await DeliveryFee.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!fee) return res.status(404).json({ message: "Fee not found" });
    res.json(fee);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};