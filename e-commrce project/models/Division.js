


import mongoose from "mongoose";

const divisionSchema = new mongoose.Schema({
  name: { type: String, required: true },
  bn_name: { type: String },
}, { timestamps: true });

export default mongoose.model("Division", divisionSchema);