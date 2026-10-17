
import mongoose from "mongoose";
import Product from "../models/Product.js";
import { uploadImage } from "./uploadController.js";

// ---------- Performance helpers ----------
// Product card এ যা লাগে শুধু সেটুকু — reviews, description, costPrice পাঠানো হবে না
const CARD_FIELDS =
  "title price oldprice inStock stock discount brand rating totalRatings totalSold category deliveryEnabled images colors status createdAt";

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
    const { search, status, category, limit, lite } = req.query;
    // 🔒 Admin না হলে সবসময় হালকা data + শুধু published (costPrice, unpublished/deleted product বাইরে যাবে না)
    const isAdmin = Boolean(req.admin);
    const isLite = lite === "true" || !isAdmin;

    let filter = {};
  

    // ২. স্ট্যাটাস ফিল্টার (যদি থাকে)
    if (!isAdmin) {
      filter.status = "published";
    } else if (status) {
      filter.status = status;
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

    // ⚡ lite=true: শুধু card এর field, reviews/populate ছাড়া, lean() → অনেক দ্রুত ও ছোট response
    if (isLite) {
      const products = await Product.find(filter)
        .select(CARD_FIELDS)
        .sort("-createdAt")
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

    // ✅ FIX COLORS
    let colors = [];

    if (req.body.colors) {
      if (Array.isArray(req.body.colors)) {
        colors = req.body.colors;
      } else {
        colors = req.body.colors.split(","); // fallback
      }
    }

    const product = new Product({
      ...req.body,
      category,  // 👈 normalized
      colors,   // 👈 override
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
    const { status } = req.body;

    const product = await Product.findByIdAndUpdate(
      productId,
      { status },
      { new: true }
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

    // stock 0 হলে out of stock
    if (req.body.stock == 0) {
      req.body.inStock = false;
    }

    // ⭐ stock থাকলে inStock true + request reset
    if (req.body.stock > 0) {
      req.body.inStock = true;
      req.body.totalStockRequests = 0;
    }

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
      (r) => r.user.toString() === req.user.id.toString() && r.order.toString() === orderId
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

    const review = {
      user: req.user.id,
      order: req.body.orderId || null, // 🔹 schema অনুযায়ী ঠিক
      rating: Number(rating),
      comment,
      images: imageUrls,
    };

    product.reviews.push(review);

    // Update rating
    product.totalRatings = product.reviews.length;
    product.rating =
      product.reviews.reduce((acc, r) => acc + r.rating, 0) /
      product.reviews.length;

    await product.save();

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
          review.user.toString() === userId.toString() &&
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
