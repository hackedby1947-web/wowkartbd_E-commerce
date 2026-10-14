import cloudinary from "../config/cloudinary.js";
import Banner from "../models/Banner.js";

// product এর uploadController এর মতোই — upload এর সময় env থেকে config করা হচ্ছে
// (import এর সময় config করলে dotenv load হওয়ার আগেই চলে গিয়ে api_key undefined হয়ে যায়)
const configureCloudinary = () =>
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });

// ─── GET /api/banners ─────────────────────────────────────────────
export const getAllBanners = async (req, res) => {
  try {
    const banners = await Banner.find().sort({ order: 1, createdAt: -1 });
    res.json(banners);
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

// ─── GET /api/banners/active ──────────────────────────────────────
export const getActiveBanners = async (req, res) => {
  try {
    const banners = await Banner.find({ isActive: true }).sort({ order: 1, createdAt: -1 });
    res.json(banners);
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

// ─── POST /api/banners ────────────────────────────────────────────
export const createBanner = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "Image is required" });
    }

    // product এর uploadController এর মতোই — file.path দিয়ে upload
    configureCloudinary();
    const result = await cloudinary.uploader.upload(req.file.path, {
      folder: "banners",
    });

    const banner = await Banner.create({
      title:      req.body.title      || "",
      subtitle:   req.body.subtitle   || "",
      btnText:    req.body.btnText    || "Live Now",
      themeColor: req.body.themeColor || "#4f46e5",
      imageUrl:   result.secure_url,
      publicId:   result.public_id,   // ✅ delete এর জন্য save হচ্ছে
    });

    res.status(201).json(banner);
  } catch (err) {
    res.status(500).json({ message: "Upload failed", error: err.message });
  }
};

// ─── PATCH /api/banners/:id ───────────────────────────────────────
export const updateBanner = async (req, res) => {
  try {
    const banner = await Banner.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true }
    );

    if (!banner) {
      return res.status(404).json({ message: "Banner not found" });
    }

    res.json(banner);
  } catch (err) {
    res.status(500).json({ message: "Update failed", error: err.message });
  }
};

// ─── DELETE /api/banners/:id ──────────────────────────────────────
export const deleteBanner = async (req, res) => {
  try {
    const banner = await Banner.findById(req.params.id);

    if (!banner) {
      return res.status(404).json({ message: "Banner not found" });
    }

    configureCloudinary();
    // ✅ Cloudinary থেকেও delete — storage নষ্ট হবে না
    if (banner.publicId) {
      await cloudinary.uploader.destroy(banner.publicId);
    }

    await banner.deleteOne();

    res.json({ message: "Banner deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: "Delete failed", error: err.message });
  }
};