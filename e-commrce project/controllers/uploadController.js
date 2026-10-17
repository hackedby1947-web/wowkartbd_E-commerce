// import { v2 as cloudinary } from "cloudinary";

// export const uploadImage = async (filePath) => {
//   // Force config here
//   cloudinary.config({
//     cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
//     api_key: process.env.CLOUDINARY_API_KEY,
//     api_secret: process.env.CLOUDINARY_API_SECRET
//   });

//   // Windows path fix
//   if (typeof filePath === "string") filePath = filePath.replace(/\\/g, "/");
//   if (Array.isArray(filePath)) filePath = filePath.map(f => f.path.replace(/\\/g, "/"));

//   if (typeof filePath === "string") {
//     const result = await cloudinary.uploader.upload(filePath, { folder: "products" });
//     return result.secure_url;
//   }

//   if (Array.isArray(filePath)) {
//     const urls = [];
//     for (const file of filePath) {
//       const result = await cloudinary.uploader.upload(file.path, { folder: "products" });
//       urls.push(result.secure_url);
//     }
//     return urls;
//   }

//   throw new Error("No file provided for upload");
// };


// uploadController.js
import cloudinary from "../config/cloudinary.js";

export const uploadImage = async (files) => {

      cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
  });
  
  const urls = [];

  // Single file
  if (!Array.isArray(files)) {
    const result = await cloudinary.uploader.upload(files.path, {
      folder: "products",
    });
    return result.secure_url;
  }

   // ⚡ সবগুলো ছবি একসাথে upload
  const results = await Promise.all(
    files.map((file) => cloudinary.uploader.upload(file.path, { folder: "products" }))
  );
  return results.map((r) => r.secure_url);
};