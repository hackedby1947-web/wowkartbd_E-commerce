
import mongoose from "mongoose";
import Product from "../models/Product.js";
import { uploadImage } from "./uploadController.js";
import Order from "../models/Order.js";
import { parseVariants, applyVariantRules, thresholdOf } from "../services/inventory.js";

// Admin form থেকে শুধু এই field গুলো নেওয়া হবে (reviews, rating, totalSold ইত্যাদি form থেকে বদলানো যাবে না)
const EDITABLE = [
  "title", "price", "costPrice", "oldprice", "brand", "stock", "category", "colors",
  "specifications", "description", "images", "deliveryEnabled", "variants", "variantLabel", "lowStockThreshold",
];
const pickEditable = (body) => {
  const out = {};
  for (const k of EDITABLE) if (body[k] !== undefined) out[k] = body[k];
  for (const k of ["price", "costPrice", "oldprice", "stock", "lowStockThreshold"]) {
    if (out[k] === "" || out[k] === "null") out[k] = k === "oldprice" || k === "lowStockThreshold" ? null : out[k];
  }
  if (out.variants !== undefined) out.variants = parseVariants(out.variants);
  if (typeof out.colors === "string") out.colors = out.colors.split(",").map((c) => c.trim()).filter(Boolean);
  if (out.deliveryEnabled !== undefined) out.deliveryEnabled = String(out.deliveryEnabled) !== "false";
  return out;
};

// ---------- Performance helpers ----------
// Product card এ যা লাগে শুধু সেটুকু — reviews, description, costPrice পাঠানো হবে না
const CARD_FIELDS =
  "title price oldprice inStock stock discount brand rating totalRatings totalSold category deliveryEnabled images colors status createdAt variants._id variants.label variants.price variants.oldprice variants.stock featuredAt";

// Public data browser এ ১ মিনিট cache, তারপর ৫ মিনিট পর্যন্ত পুরনোটা দেখিয়ে background এ নতুন আনবে
const setPublicCache = (res, seconds = 60) =>
  res.set("Cache-Control", `public, max-age=${seconds}, stale-while-revalidate=300`);

// ---------- Category helpers ----------
const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// "speaker", " Speaker  " ইত্যাদি একই ক্যাটাগরিতে মিলিয়ে দেয়; নতুন হলে প্রতিটি শব্দের প্রথম অক্ষর বড় হাতের
// "Other/Others" কখনো ক্যাটাগরি নাম হিসেবে সেভ হবে না (null return করে)
const normalizeCategory = async (raw) => {
  const name = String(raw || "").trim().replace(/\s+/g, " ");
  if (!name || ["other", "others"].includes(name.toLowerCase())) return null;

  const existing = await Product.findOne({
    category: new RegExp(`^${escapeRegex(name)}$`, "i"),
  })
    .select("category")
    .lean();
  if (existing) return existing.category;

  return name
    .split(" ")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
};

// GET /api/products/categories  (?all=true হলে unpublished ও ধরবে — admin এর জন্য)
export const getCategories = async (req, res) => {
  try {
    const statusMatch =
      req.query.all === "true" ? { $ne: "deleted" } : "published";
    if (req.query.all !== "true") setPublicCache(res, 120);

    const rows = await Product.aggregate([
      { $match: { status: statusMatch, category: { $nin: [null, ""] } } },
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: { $toLower: "$category" },
          name: { $first: "$category" },
          count: { $sum: 1 },
          image: { $first: { $arrayElemAt: ["$images", 0] } },
        },
      },
      { $sort: { count: -1, name: 1 } },
      { $project: { _id: 0, name: 1, count: 1, image: 1 } },
    ]);

    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};



export const getProducts = async (req, res) => {
  try {
    // ১. কুয়েরি থেকে সার্চ ভ্যালু নিন
    const { search, status, category, limit, lite, featured } = req.query;
    // 🔒 Admin না হলে সবসময় হালকা data + শুধু published (costPrice, unpublished/deleted product বাইরে যাবে না)
    const isAdmin = Boolean(req.admin);
    const isLite = lite === "true" || !isAdmin;

    let filter = {};
  

    // ২. স্ট্যাটাস ফিল্টার (যদি থাকে)
    if (!isAdmin) {
      filter.status = "published";
    } else if (status) {
      // পুরনো ভুল "unpublish" লেখা product গুলোও ধরা
      filter.status = status === "unpublished" || status === "unpublish" ? { $in: ["unpublished", "unpublish"] } : status;
    }
   
  
    // ২.১ ক্যাটাগরি ফিল্টার (case-insensitive, exact match)
    if (category && category.trim() !== "") {
      filter.category = new RegExp(`^${escapeRegex(category.trim())}$`, "i");
    }

    // ৩. টাইটেল সার্চ লজিক (শুধুমাত্র টাইটেল)
    if (search && search.trim() !== "") {
      filter.title = { 
        $regex: escapeRegex(search.trim()), // special character দিলে crash করবে না
        $options: "i" // ছোট-বড় হাতের অক্ষর সব ধরবে
      };
    }

   
    const max = Number(limit) > 0 ? Math.min(Number(limit), 200) : 0; // limit না দিলে সব আসবে

    // ⭐ শুধু featured (home এর উপরের section)
    if (featured === "true") filter.featuredAt = { $ne: null };

    // ⚡ lite=true: শুধু card এর field, reviews/populate ছাড়া, lean() → অনেক দ্রুত ও ছোট response
    // ⭐ featured আগে → admin এর সাজানো ক্রম → নতুনগুলো
    // (সাজানোর পরে নতুন product যোগ করলে সেটা category র শুরুতে আসে, admin চাইলে আবার সাজাতে পারে)
    if (isLite) {
      const sort = category && featured !== "true"
        ? { featuredAt: -1, sortOrder: 1, createdAt: -1 }
        : { featuredAt: -1, createdAt: -1 };
      const products = await Product.find(filter)
        .select(CARD_FIELDS + " sortOrder")
        .sort(sort)
        .limit(max)
        .lean();
      setPublicCache(res);
      return res.status(200).json(products);
    }

    // admin panel আগের মতোই পুরো data পাবে
    const products = await Product.find(filter)
      .populate('reviews.user', 'name email')
      .sort("-createdAt")
      .limit(max);


 
    
    // ৫. সরাসরি প্রোডাক্ট অ্যারে পাঠানো (আপনার কনসোল অনুযায়ী)
    res.status(200).json(products);

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// export const getProducts = async (req, res) => { 
//   try {
//     const { status } = req.query;
//     let filter = {};

//     // যদি status query থাকে
//     if (status) {
//       filter.status = status;
//     }

//     const products = await Product.find(filter)
//       .populate('reviews.user', 'name email'); // 🔹 populate user info for reviews

//     res.json(products);
//   } catch (error) {
//     res.status(500).json({
//       message: "Failed to get products",
//       error: error.message
//     });
//   }
// };


// export const getProducts = async (req, res) => {
//   console.log("🔥 getProducts HIT");
//   try {
//     const { search, status } = req.query;

//     let filter = {};

//     if (status) {
//       filter.status = status;
//     }

//     if (search && search.trim() !== "") {
//       filter.title = {
//         $regex: search.trim(),
//         $options: "i"
//       };
//     }

//     const products = await Product.find(filter)
//       .populate("reviews.user", "name email") // 🔥 MUST
//       .sort("-createdAt"); // ❗ lean এখন remove

//     console.log("POPULATED:", products[0].reviews); // 👈 debug

//     res.status(200).json(products);

//   } catch (error) {
//     res.status(500).json({ message: error.message });
//   }
// };

// export const createProduct = async (req, res) => {
//   try {
//     let imageUrls = [];

//     // Single or multiple
//     if (req.file) imageUrls = [await uploadImage(req.file)];
//     if (req.files && req.files.length > 0) imageUrls = await uploadImage(req.files);

//     const product = new Product({
//        ...req.body, 
//        images: imageUrls });
//     await product.save();

//     res.json(product);
//   } catch (error) {
//     console.log(error);
//     res.status(500).json({ error: error.message });
//   }
// };

export const createProduct = async (req, res) => {
  try {
    const category = await normalizeCategory(req.body.category);
    if (!category) {
      return res.status(400).json({ error: "Category name is required" });
    }

    let imageUrls = [];

    if (req.file) imageUrls = [await uploadImage(req.file)];
    if (req.files && req.files.length > 0)
      imageUrls = await uploadImage(req.files);

    // ✅ শুধু অনুমোদিত field + variant থাকলে দাম/stock variant থেকে
    const data = applyVariantRules(pickEditable(req.body));
    if (!Array.isArray(data.colors)) data.colors = data.colors ? [data.colors] : [];

    const product = new Product({
      ...data,
      category,  // 👈 normalized
      images: imageUrls
    });

    await product.save();

    res.json(product);
  } catch (error) {
    console.log(error);
    res.status(500).json({ error: error.message });
  }
};


export const updateProductStatus = async (req, res) => {
  try {

    const { productId } = req.params;
    // admin panel এর এক জায়গা "unpublish", আরেক জায়গা "unpublished" পাঠাত — এখন সবসময় একই
    const status = req.body.status === "unpublish" ? "unpublished" : req.body.status;
    if (!["published", "unpublished", "deleted"].includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }

    const product = await Product.findByIdAndUpdate(
      productId,
      { status },
      { returnDocument: "after" }
    );

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.json({
      success: true,
      message: "Product status updated",
      product
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};



export const updateProductStock = async (req, res) => {
  const { items } = req.body;

  if (!items || !Array.isArray(items))
    return res.status(400).json({ error: "Invalid items array" });

  try {
    for (let item of items) {

      const product = await Product.findById(item.id);
      if (!product) continue;

      const soldQty = item.quantitySold || 1;

      // stock decrease
      product.stock = Math.max(0, product.stock - soldQty);

      // ⭐ trending এর জন্য totalSold increase
      product.totalSold = (product.totalSold || 0) + soldQty;

      // stock 0 হলে out of stock
      if (product.stock === 0) {
        product.inStock = false;
      }

      await product.save();
    }

    res.json({ success: true });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

export const getTrendingProducts = async (req, res) => {
  try {
    // trending products যারা কমপক্ষে 10 বিক্রি হয়েছে
    const products = await Product
      .find({ totalSold: { $gte: 10 }, status: "published" })  // unpublished/deleted বাদ
      .select(CARD_FIELDS)
      .sort({ totalSold: -1 })           // সর্বোচ্চ বিক্রি আগে
      .limit(10)                          // সর্বোচ্চ 10টি প্রোডাক্ট
      .lean();

    setPublicCache(res);
    res.json(products);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const getProductById = async (req, res) => {
  try {

    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.json(product);

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ⚡ GET /api/products/:id  (Public — product details page)
// আগে website পুরো product list এনে তার থেকে একটা খুঁজত, এখন সরাসরি একটা product আসে
export const getPublicProductById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ message: "Product not found" });
    }

    const product = await Product.findOne({ _id: id, status: "published" })
      .select("-costPrice -totalStockRequests -stockRequestStatus")
      .populate("reviews.user", "name") // public এ শুধু নাম, email না
      .lean();

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    product.reviews = (product.reviews || []).map(toPublicReview);

    setPublicCache(res);
    res.json(product);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateProduct = async (req, res) => {
  try {

    const { id } = req.params;

    // category থাকলে normalize; "Other" বা খালি হলে আগেরটাই থাকবে
    if (req.body.category !== undefined) {
      const category = await normalizeCategory(req.body.category);
      if (category) req.body.category = category;
      else delete req.body.category;
    }

    // ✅ শুধু অনুমোদিত field — আগে পুরো product (reviews সহ) overwrite হতো,
    // ফলে edit করার সময় নতুন আসা review মুছে যেতে পারত
    const category = req.body.category;
    const data = applyVariantRules(pickEditable(req.body));
    if (category !== undefined) data.category = category;
    else delete data.category;

    // ⭐ stock থাকলে request reset, low stock alert আবার চালু
    if (data.stock > 0) data.totalStockRequests = 0;
    if (data.stock !== undefined) data.lowStockNotifiedAt = null;

    // blob: URL (browser এর অস্থায়ী ছবি) কখনো database এ যাবে না
    if (Array.isArray(data.images)) data.images = data.images.filter((u) => typeof u === "string" && /^https?:\/\//.test(u));

    req.body = data;

    // const updatedProduct = await Product.findByIdAndUpdate(
    //   id,
    //   req.body,
    //   { new: true }
    // );

    const updatedProduct = await Product.findByIdAndUpdate(
  id,
  req.body,
  { returnDocument: 'after' }
);

    res.status(200).json(updatedProduct);

  } catch (error) {

    res.status(500).json({
      message: "Product update failed",
      error: error.message
    });

  }
};


// @desc Add a review to product
// @route POST /api/products/:id/review
// @access Private
// export const addProductReview = async (req, res) => {
//   const { rating, comment } = req.body;

//   if (!rating || !comment) {
//     return res.status(400).json({ message: 'Rating and comment are required' });
//   }

//   if (!req.user || !req.user.id) {
//     return res.status(401).json({ message: 'Not authenticated' });
//   }

//   try {
//     const product = await Product.findById(req.params.id);
//     if (!product) return res.status(404).json({ message: 'Product not found' });

//     const alreadyReviewed = product.reviews.find(
//       (r) => r.user.toString() === req.user.id.toString() // ✅ FIX
//     );

//     if (alreadyReviewed) {
//       return res.status(400).json({ message: 'Product already reviewed' });
//     }

//     const review = {
//       user: req.user.id, // ✅ FIX
//       rating: Number(rating),
//       comment,
//       orderId: req.body.orderId
//     };

//     product.reviews.push(review);
//     product.totalRatings = product.reviews.length;
//     product.rating =
//       product.reviews.reduce((acc, r) => acc + r.rating, 0) / product.reviews.length;

//     await product.save();

//     res.status(201).json({ message: 'Review added successfully', review });
//   } catch (error) {
//     console.error(error);
//     res.status(500).json({ message: 'Server error' });
//   }
// };





// export const addProductReview = async (req, res) => {
//   const { rating, comment } = req.body;

//   if (!rating || !comment) {
//     return res.status(400).json({ message: "Rating and comment are required" });
//   }

//   if (!req.user || !req.user.id) {
//     return res.status(401).json({ message: "Not authenticated" });
//   }

//   try {
//     const product = await Product.findById(req.params.id);
//     if (!product)
//       return res.status(404).json({ message: "Product not found" });

//     // Already reviewed check
//     const alreadyReviewed = product.reviews.find(
//       (r) => r.user.toString() === req.user.id.toString()
//     );

//     if (alreadyReviewed) {
//       return res.status(400).json({ message: "Product already reviewed" });
//     }

//     // 🔥 Image upload from device
//     let imageUrls = [];

//     if (req.files && req.files.length > 0) {
//       console.log("FILES RECEIVED:", req.files.length);

//       try {
//         imageUrls = await uploadImage(req.files); // Cloudinary upload
//       } catch (err) {
//         console.error("Cloudinary upload error:", err);
//         return res.status(500).json({ message: "Image upload failed" });
//       }
//     }

//     const review = {
//       user: req.user.id,
//       rating: Number(rating),
//       comment,
//       orderId: req.body.orderId,
//       images: imageUrls,
//     };

//     product.reviews.push(review);

//     // Update rating
//     product.totalRatings = product.reviews.length;
//     product.rating =
//       product.reviews.reduce((acc, r) => acc + r.rating, 0) /
//       product.reviews.length;

//     await product.save();

//     res.status(201).json({
//       message: "Review added successfully",
//       review,
//     });
//   } catch (error) {
//     console.error("Review error:", error);
//     res.status(500).json({ message: "Server error" });
//   }
// };

export const addProductReview = async (req, res) => {
  const { rating, comment, orderId } = req.body;

  if (!rating || !comment) {
    return res.status(400).json({ message: "Rating and comment are required" });
  }

  if (!req.user || !req.user.id) {
    return res.status(401).json({ message: "Not authenticated" });
  }

  if (!orderId) {
    return res.status(400).json({ message: "orderId is required" });
  }

  try {
    const product = await Product.findById(req.params.id);
    if (!product)
      return res.status(404).json({ message: "Product not found" });

    // Already reviewed check per order
    const alreadyReviewed = product.reviews.find(
      (r) => r.user?.toString() === req.user.id.toString() && r.order?.toString() === orderId
    );

    if (alreadyReviewed) {
      return res.status(400).json({ message: "You have already reviewed this order for this product" });
    }

    let imageUrls = [];
    if (req.files && req.files.length > 0) {
      try {
        imageUrls = await uploadImage(req.files);
      } catch (err) {
        console.error("Cloudinary upload error:", err);
        return res.status(500).json({ message: "Image upload failed" });
      }
    }

    // ✅ এই customer এর delivered order এ এই product থাকলে "Verified purchase"
    const verifiedPurchase = mongoose.Types.ObjectId.isValid(orderId)
      ? Boolean(
          await Order.exists({
            _id: orderId,
            user: String(req.user.id),
            status: "delivered",
            "items.productId": product._id,
          })
        )
      : false;

    const review = {
      user: req.user.id,
      order: req.body.orderId || null, // 🔹 schema অনুযায়ী ঠিক
      source: "website",
      verifiedPurchase,
      rating: Number(rating),
      comment,
      images: imageUrls,
    };

    product.reviews.push(review);
    recalcRating(product);

    await product.save({ validateModifiedOnly: true });

    res.status(201).json({
      message: "Review added successfully",
      review,
    });
  } catch (error) {
    console.error("Review error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// ✅ Get logged-in user's reviews from products

// review.controller.js

export const getMyReviews = async (req, res) => {
  try {
    const userId = req.user.id;

    // শুধু যেই product এ user review দিয়েছে সেগুলোই আনবে
    const products = await Product.find({
      "reviews.user": userId,
      status: "published"
    }).select("title reviews");

    const myReviews = [];

    products.forEach(product => {
      product.reviews.forEach(review => {
        if (
          review.user?.toString() === userId.toString() &&
          review.order // ensure orderId exists
        ) {
          myReviews.push({
            productId: product._id.toString(),
            orderId: review.order.toString(),
            productTitle: product.title,
            rating: review.rating,
            comment: review.comment,
            images: review.images || [],
            createdAt: review.createdAt
          });
        }
      });
    });

    res.status(200).json({
      success: true,
      count: myReviews.length,
      reviews: myReviews
    });

  } catch (error) {
    console.error("Get My Reviews Error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch reviews"
    });
  }
};


// GET /api/products/delivery-flags?ids=id1,id2
// → { "<productId>": true/false }  (true = delivery charge লাগবে, false = Free Delivery)
// checkout এ cart এ থাকা পুরনো product data যেন বাসি না থাকে সেজন্য
export const getDeliveryFlags = async (req, res) => {
  try {
    const ids = String(req.query.ids || "")
      .split(",")
      .map((id) => id.trim())
      .filter((id) => mongoose.Types.ObjectId.isValid(id))
      .slice(0, 50);

    const products = await Product.find({ _id: { $in: ids } }).select("deliveryEnabled").lean();
    res.json(Object.fromEntries(products.map((p) => [p._id.toString(), p.deliveryEnabled !== false])));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


// =====================================================================
// ⭐ Reviews — helpers + Admin panel
// =====================================================================

const recalcRating = (product) => {
  const list = product.reviews || [];
  product.totalRatings = list.length;
  product.rating = list.length ? Number((list.reduce((a, r) => a + r.rating, 0) / list.length).toFixed(2)) : 0;
};

// Website এ যা যাবে: নাম, rating, মতামত, ছবি, verified কিনা — order id / admin info না
const toPublicReview = (r) => ({
  _id: r._id,
  user: r.user?.name ? { name: r.user.name } : { name: r.name || "Customer" },
  rating: r.rating,
  comment: r.comment,
  images: r.images || [],
  // পুরনো website review গুলো order দিয়ে দেওয়া, তাই সেগুলোও verified
  verifiedPurchase: Boolean(r.verifiedPurchase || (!r.addedByAdmin && r.order)),
  source: r.source || "website",
  createdAt: r.createdAt,
});

const normalizeBdPhone = (raw) => {
  let d = String(raw || "").replace(/\D/g, "");
  if (d.startsWith("88")) d = d.slice(2);
  return /^01[3-9]\d{8}$/.test(d) ? d : null;
};

// GET /api/products/:id/admin-reviews  (admin) — একটা product এর সব review
export const getProductReviewsAdmin = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: "Product not found" });
    }
    const product = await Product.findById(req.params.id)
      .select("title images rating totalRatings reviews")
      .populate("reviews.user", "name email")
      .lean();
    if (!product) return res.status(404).json({ message: "Product not found" });

    const reviews = (product.reviews || [])
      .map((r) => ({
        ...r,
        displayName: r.user?.name || r.name || "Customer",
        verifiedPurchase: Boolean(r.verifiedPurchase || (!r.addedByAdmin && r.order)),
      }))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.json({
      product: { _id: product._id, title: product.title, image: product.images?.[0], rating: product.rating, totalRatings: product.totalRatings },
      reviews,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// POST /api/products/:id/admin-reviews  (admin)
// Facebook / WhatsApp / ফোনে পাওয়া আসল customer এর মতামত যোগ করা
export const addReviewByAdmin = async (req, res) => {
  try {
    const name = String(req.body.name || "").trim().slice(0, 60);
    const comment = String(req.body.comment || "").trim().slice(0, 1000);
    const rating = Number(req.body.rating);
    const source = String(req.body.source || "");
    const SOURCES = ["facebook", "whatsapp", "messenger", "phone", "in_person", "other"];

    if (name.length < 2) return res.status(400).json({ message: "Customer এর নাম দিন" });
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) return res.status(400).json({ message: "Rating ১ থেকে ৫ দিন" });
    if (comment.length < 3) return res.status(400).json({ message: "Customer এর মতামত লিখুন" });
    if (!SOURCES.includes(source)) return res.status(400).json({ message: "মতামত কোথা থেকে পেয়েছেন সেটা select করুন" });

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(404).json({ message: "Product not found" });
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });

    // ✅ Order ID বা ফোন নম্বর দিলে — সত্যিই কিনে পেয়েছে কিনা মিলিয়ে "Verified purchase"
    let order = null;
    const orderId = String(req.body.orderId || "").trim();
    const phone = req.body.phone ? normalizeBdPhone(req.body.phone) : null;

    if (req.body.phone && !phone) return res.status(400).json({ message: "ফোন নম্বর সঠিক নয়" });

    if (orderId) {
      if (!mongoose.Types.ObjectId.isValid(orderId)) return res.status(400).json({ message: "Order ID সঠিক নয়" });
      order = await Order.findOne({ _id: orderId, "items.productId": product._id }).select("status").lean();
      if (!order) return res.status(400).json({ message: "এই Order এ এই product পাওয়া যায়নি" });
    } else if (phone) {
      order = await Order.findOne({
        "deliveryInfo.phoneNumber": { $in: [phone, "+88" + phone, "88" + phone] },
        "items.productId": product._id,
        status: "delivered",
      })
        .sort({ createdAt: -1 })
        .select("status")
        .lean();
    }

    if (order && product.reviews.some((r) => r.order?.toString() === order._id.toString())) {
      return res.status(400).json({ message: "এই order এর review আগেই দেওয়া আছে" });
    }

    let images = [];
    if (req.files?.length) {
      images = await uploadImage(req.files.slice(0, 3));
    }

    product.reviews.push({
      name,
      rating,
      comment,
      images,
      source,
      addedByAdmin: true,
      order: order?._id,
      verifiedPurchase: order?.status === "delivered",
    });
    recalcRating(product);
    await product.save({ validateModifiedOnly: true }); // পুরনো product এ কোনো field না থাকলেও save হবে

    res.status(201).json({
      message: order?.status === "delivered" ? "Review যোগ হয়েছে (Verified purchase ✓)" : "Review যোগ হয়েছে",
      verifiedPurchase: order?.status === "delivered",
      rating: product.rating,
      totalRatings: product.totalRatings,
    });
  } catch (error) {
    console.error("Admin review error:", error);
    res.status(500).json({ message: "Review যোগ করা যায়নি" });
  }
};

// DELETE /api/products/:id/admin-reviews/:reviewId  (admin) — spam / ভুল review মুছে ফেলা
export const deleteReviewByAdmin = async (req, res) => {
  try {
    const { id, reviewId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(reviewId)) {
      return res.status(404).json({ message: "Review not found" });
    }
    const product = await Product.findById(id);
    if (!product) return res.status(404).json({ message: "Product not found" });

    const before = product.reviews.length;
    product.reviews = product.reviews.filter((r) => r._id.toString() !== reviewId);
    if (product.reviews.length === before) return res.status(404).json({ message: "Review not found" });

    recalcRating(product);
    await product.save({ validateModifiedOnly: true }); // পুরনো product এ কোনো field না থাকলেও save হবে
    res.json({ message: "Review মুছে ফেলা হয়েছে", rating: product.rating, totalRatings: product.totalRatings });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


// POST /api/products/upload-images (admin) — Edit form এ নতুন ছবি upload
export const uploadProductImages = async (req, res) => {
  try {
    if (!req.files?.length) return res.status(400).json({ message: "ছবি দিন" });
    const urls = await uploadImage(req.files.slice(0, 5));
    res.json({ urls: Array.isArray(urls) ? urls : [urls] });
  } catch (error) {
    console.error("Image upload error:", error);
    res.status(500).json({ message: "ছবি upload হয়নি" });
  }
};

// GET /api/products/low-stock (admin) — যেগুলোর stock কম
export const getLowStockProducts = async (req, res) => {
  try {
    const products = await Product.find({ status: "published" })
      .select("title images stock variants lowStockThreshold category price")
      .lean();
    const rows = [];
    for (const p of products) {
      const th = thresholdOf(p);
      if (p.variants?.length) {
        p.variants
          .filter((v) => v.stock <= th)
          .forEach((v) => rows.push({ productId: p._id, title: p.title, image: p.images?.[0], variant: v.label, stock: v.stock, threshold: th, category: p.category }));
      } else if ((p.stock || 0) <= th) {
        rows.push({ productId: p._id, title: p.title, image: p.images?.[0], stock: p.stock || 0, threshold: th, category: p.category });
      }
    }
    rows.sort((a, b) => a.stock - b.stock);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


// ⭐ PATCH /api/products/feature/:productId (admin) — { featured: true/false }
export const setProductFeatured = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.productId)) return res.status(404).json({ message: "Product not found" });
    const featured = Boolean(req.body.featured);
    const product = await Product.findByIdAndUpdate(
      req.params.productId,
      { $set: { featuredAt: featured ? new Date() : null } },
      { returnDocument: "after" }
    ).select("title featuredAt");
    if (!product) return res.status(404).json({ message: "Product not found" });
    res.json({ success: true, featuredAt: product.featuredAt });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


// 🔢 PUT /api/products/reorder (admin) — { category, ids: [প্রথম, দ্বিতীয়, ...] }
export const reorderProducts = async (req, res) => {
  try {
    const { category } = req.body;
    const ids = Array.isArray(req.body.ids) ? req.body.ids.filter((id) => mongoose.Types.ObjectId.isValid(id)) : [];
    if (!category || !ids.length) return res.status(400).json({ message: "Category আর product এর ক্রম দিন" });
    if (ids.length > 500) return res.status(400).json({ message: "অনেক বেশি product" });

    // শুধু এই category র product গুলোই বদলানো যাবে
    const rx = new RegExp(`^${escapeRegex(String(category).trim())}$`, "i");
    const owned = await Product.find({ _id: { $in: ids }, category: rx }).select("_id").lean();
    const ok = new Set(owned.map((p) => String(p._id)));

    const ops = ids
      .filter((id) => ok.has(String(id)))
      .map((id, i) => ({ updateOne: { filter: { _id: id }, update: { $set: { sortOrder: i + 1 } } } }));
    if (ops.length) await Product.bulkWrite(ops);

    res.json({ success: true, updated: ops.length });
  } catch (error) {
    console.error("Reorder error:", error);
    res.status(500).json({ message: "সাজানো save হয়নি" });
  }
};
