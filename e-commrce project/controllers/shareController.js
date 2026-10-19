// 🔗 Product share link — Facebook / WhatsApp / Messenger এ ছবি, নাম, দাম সহ preview
//
// GET /s/:id
//  - Facebook/WhatsApp এর "bot" এলে → product এর ছবি/নাম/দাম সহ ছোট HTML (og tags)
//  - মানুষ click করলে → সরাসরি website এর product page এ চলে যায়
//
// React website এর JavaScript Facebook/WhatsApp চালায় না, তাই preview এর জন্য এই আলাদা link দরকার।

import mongoose from "mongoose";
import Product from "../models/Product.js";

const SITE = () => (process.env.FRONTEND_URL || "https://www.wowkartbd.com").replace(/\/$/, "");
const SHOP = () => process.env.SHOP_NAME || "WowkartBD";

// Link preview বানানো bot গুলো
const BOT_UA =
  /facebookexternalhit|facebot|whatsapp|twitterbot|telegrambot|slackbot|linkedinbot|discordbot|skypeuripreview|viber|pinterest|embedly|googlebot|bingbot|redditbot|applebot|vkshare|line-poker/i;

const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

// Cloudinary ছবি → 1200x630 (Facebook এর পছন্দের মাপ), সাদা background, jpg
const ogImage = (url) => {
  if (!url) return "";
  if (url.includes("res.cloudinary.com") && url.includes("/upload/")) {
    return url.replace("/upload/", "/upload/c_pad,w_1200,h_630,b_white,f_jpg,q_auto/");
  }
  return url;
};

export const shareProduct = async (req, res) => {
  const { id } = req.params;
  const productUrl = `${SITE()}/product/${encodeURIComponent(id)}`;
  const qs = req.originalUrl.includes("?") ? req.originalUrl.slice(req.originalUrl.indexOf("?")) : "";

  // মানুষ → সাথে সাথে website এ
  if (!BOT_UA.test(req.get("user-agent") || "")) {
    return res.redirect(302, productUrl + qs);
  }

  try {
    const product = mongoose.Types.ObjectId.isValid(id)
      ? await Product.findOne({ _id: id, status: "published" })
          .select("title price oldprice description images inStock")
          .lean()
      : null;

    if (!product) return res.redirect(302, SITE());

    const discount =
      product.oldprice > product.price ? Math.round(((product.oldprice - product.price) / product.oldprice) * 100) : 0;

    const title = `${product.title} | ৳${product.price}${discount ? ` (${discount}% ছাড়)` : ""}`;
    const desc =
      String(product.description || "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 160) || `${SHOP()} থেকে অর্ডার করুন — ক্যাশ অন ডেলিভারি সারা বাংলাদেশে`;
    const image = ogImage(product.images?.[0]);
    const shareUrl = `${req.protocol}://${req.get("host")}/s/${product._id}`;

    res.set("Cache-Control", "public, max-age=600");
    res.type("html").send(`<!doctype html>
<html lang="bn">
<head>
<meta charset="utf-8">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(productUrl)}">
<meta property="og:type" content="product">
<meta property="og:site_name" content="${esc(SHOP())}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(shareUrl)}">
${image ? `<meta property="og:image" content="${esc(image)}">
<meta property="og:image:secure_url" content="${esc(image)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(product.title)}">` : ""}
<meta property="product:price:amount" content="${product.price}">
<meta property="product:price:currency" content="BDT">
<meta property="product:availability" content="${product.inStock ? "in stock" : "out of stock"}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
${image ? `<meta name="twitter:image" content="${esc(image)}">` : ""}
<meta http-equiv="refresh" content="0; url=${esc(productUrl + qs)}">
</head>
<body>
<p><a href="${esc(productUrl + qs)}">${esc(product.title)}</a></p>
</body>
</html>`);
  } catch (err) {
    console.error("Share page error:", err.message);
    res.redirect(302, productUrl);
  }
};
