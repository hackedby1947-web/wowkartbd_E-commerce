/**
 * Cloudinary image optimization utility
 * Automatically converts images to WebP/AVIF and resizes them
 */

/**
 * @param {string} url - Cloudinary image URL
 * @param {object} options
 * @param {number} options.width - desired width (default: 400)
 * @param {string} options.quality - image quality: auto / auto:eco / auto:good / auto:best
 */
export function optimizeImage(url, { width = 400, quality = "auto" } = {}) {
  if (!url || !url.includes("cloudinary.com") || !url.includes("/upload/")) return url;
  // আগে থেকে transformation থাকলে আবার যোগ করবে না
  if (url.includes("/upload/f_auto")) return url;
  return url.replace("/upload/", `/upload/f_auto,q_${quality},w_${width},c_limit/`);
}

// Product list/grid এ use করুন (ছোট, দ্রুত)
export function thumbImage(url) {
  return optimizeImage(url, { width: 400, quality: "auto" });
}

// Product detail page এ use করুন (বড়, ভালো quality কিন্তু হালকা)
export function detailImage(url) {
  return optimizeImage(url, { width: 900, quality: "auto:good" });
}

// Home banner
export function bannerImage(url) {
  return optimizeImage(url, { width: 1400, quality: "auto" });
}
