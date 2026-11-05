import mongoose from "mongoose";

// ⚙️ Admin panel থেকে বদলানো যায় এমন setting (secret গুলো encrypt করে রাখা)
const settingSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    value: { type: String, default: "" }, // secret হলে encrypted
    encrypted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model("Setting", settingSchema);
