import mongoose from "mongoose";

const bannerSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      default: "",
    },
    subtitle: {
      type: String,
      default: "",
    },
    btnText: {
      type: String,
      default: "Live Now",
    },
    themeColor: {
      type: String,
      default: "#4f46e5",
    },
    imageUrl: {
      type: String,
      required: true,
    },
    publicId: {
      type: String, // Cloudinary public_id — delete করার জন্য দরকার
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    order: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

const Banner = mongoose.model("Banner", bannerSchema);

export default Banner;
