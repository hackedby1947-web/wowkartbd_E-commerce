import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },

    mobile: {
      type: String,
      unique: true,
      match: [/^01[3-9]\d{8}$/, "Invalid mobile number"],
      sparse: true, // 👈 optional
    },

    email: {
      type: String,
      unique: true,
      sparse: true, // 👈 optional
    },

    password: {
      type: String,
      minlength: 6,
      default: "google-login", // 👈 FIX
    },

    provider: {
      type: String,
      enum: ["local", "google"],
      default: "local",
    },
    dateOfBirth: {
      type: Date,   // YYYY-MM-DD ফরম্যাটে রাখা যাবে
    },
    gender: {
      type: String,
      enum: ["male", "female", "other"], // শুধুমাত্র এই 3 option অনুমোদিত
    },
  },
  { timestamps: true }
);

export default mongoose.model("User", userSchema);