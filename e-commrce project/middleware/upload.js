import multer from "multer";

// 🔒 শুধু ছবি, প্রতিটা সর্বোচ্চ 5MB, একবারে সর্বোচ্চ ৮টা
const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];

const storage = multer.diskStorage({});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 8 },
  fileFilter: (req, file, cb) => {
    if (ALLOWED.includes(file.mimetype)) return cb(null, true);
    const err = new Error("শুধু JPG, PNG, WEBP, GIF বা AVIF ছবি upload করা যাবে");
    err.statusCode = 400;
    cb(err);
  },
});

export default upload;
