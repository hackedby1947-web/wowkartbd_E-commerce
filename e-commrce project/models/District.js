import mongoose from "mongoose";

const districtSchema = new mongoose.Schema({
  name: { type: String, required: true },
  bn_name: { type: String },
  division: { type: mongoose.Schema.Types.ObjectId, ref: "Division", required: true }
}, { timestamps: true });

export default mongoose.model("District", districtSchema);