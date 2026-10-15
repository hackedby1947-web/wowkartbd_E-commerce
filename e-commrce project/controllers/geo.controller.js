import Division from "../models/Division.js";
import District from "../models/District.js";
import Upazila from "../models/Upazila.js";
import Union from "../models/Union.js";

// 🔹 Get all divisions
export const getDivisions = async (req, res) => {
  try {
    const data = await Division.find().sort({ name: 1 });
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// 🔹 Get districts (division দিলে শুধু ওই division এর, না দিলে সব)
export const getDistricts = async (req, res) => {
  try {
    const { division_id } = req.params;

    // division_id না দিলে সব জেলা আসবে (checkout এ শুধু district select করার জন্য)
    const query = division_id ? { division: division_id } : {};

    const data = await District.find(query)
      .populate("division", "name")
      .sort({ name: 1 })
      .lean();

    res.json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// 🔹 Get upazilas by district
export const getUpazilas = async (req, res) => {
  try {
    const { district_id } = req.params;
    const query = district_id ? { district: district_id } : {};
    const data = await Upazila.find(query).populate("district", "name").sort({ name: 1 });
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// 🔹 Get unions by upazila
export const getUnions = async (req, res) => {
  try {
    const { upazila_id } = req.params;
    const query = upazila_id ? { upazila: upazila_id } : {};
    const data = await Union.find(query).populate("upazila", "name").sort({ name: 1 });
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};