import mongoose from "mongoose";

const unionSchema = new mongoose.Schema({
  name: { type: String, required: true },
  bn_name: { type: String },
  upazila: { type: mongoose.Schema.Types.ObjectId, ref: "Upazila", required: true }
}, { timestamps: true });

export default mongoose.model("Union", unionSchema);