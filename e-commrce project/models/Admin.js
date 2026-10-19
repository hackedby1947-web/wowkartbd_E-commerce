import mongoose from "mongoose";

const adminSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  // password বদলালে এর আগের সব login token বাতিল হয়ে যায়
  passwordChangedAt: { type: Date },
}, { timestamps: true });

export default mongoose.model("Admin", adminSchema);