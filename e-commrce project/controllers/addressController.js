import mongoose from "mongoose";
import DeliveryAddress from "../models/DeliveryAddress.js";

export const addAddress = async (req, res) => {
  try {
    const userId = req.user.id;

    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID"
      });
    }

    const objectId = new mongoose.Types.ObjectId(userId);

    // Reset default if needed
    if (req.body.isDefault) {
      await DeliveryAddress.updateMany(
        { user: objectId },
        { isDefault: false }
      );
    }

    // Create new address
    const address = new DeliveryAddress({
      ...req.body,
      user: objectId
    });

    await address.save();

    res.status(201).json({
      success: true,
      data: address
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

export const getAddresses = async (req, res) => {
  try {
    const userId = req.user.id;

    const addresses = await DeliveryAddress.find({ user: userId })
      .populate("division", "name") // division থেকে শুধু name field আনবে
      .populate("district", "name")
      .populate("upazila", "name");

    res.status(200).json({
      success: true,
      data: addresses,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: err.message });
  }
};

export const updateAddress = async (req, res) => {
  try {
    const { id } = req.params;

    if (req.body.isDefault) {
      await DeliveryAddress.updateMany(
        { user: req.user.id },
        { isDefault: false }
      );
    }

    const updated = await DeliveryAddress.findByIdAndUpdate(
      id,
      req.body,
      { new: true }
    );

    res.json(updated);

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteAddress = async (req, res) => {
  try {
    await DeliveryAddress.findByIdAndDelete(req.params.id);
    res.json({ message: "Deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const setDefaultAddress = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    await DeliveryAddress.updateMany(
      { user: userId },
      { isDefault: false }
    );

    await DeliveryAddress.findByIdAndUpdate(id, {
      isDefault: true
    });

    res.json({ message: "Default updated" });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getUserAddressesByAdmin = async (req, res) => {
  try {
    const { userId } = req.params;

    const addresses = await DeliveryAddress.find({ user: userId })
      .populate("division", "name")
      .populate("district", "name")
      .populate("upazila", "name");

    res.status(200).json({
      success: true,
      data: addresses,
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: err.message });
  }
};