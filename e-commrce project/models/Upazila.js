import mongoose from "mongoose";

const upazilaSchema = new mongoose.Schema({
  name: { type: String, required: true },
  bn_name: { type: String },
  district: { type: mongoose.Schema.Types.ObjectId, ref: "District", required: true }
}, { timestamps: true });

export default mongoose.model("Upazila", upazilaSchema);