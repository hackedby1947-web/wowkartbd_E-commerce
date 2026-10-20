import express from "express"
import { requestStock, getStockRequests } from "../controllers/stockRequestController.js";
import { getProducts, getCategories, getDeliveryFlags, createProduct, updateProduct, updateProductStock, getTrendingProducts, 
  updateProductStatus, getProductById, getPublicProductById, addProductReview, getMyReviews,
  getProductReviewsAdmin, addReviewByAdmin, deleteReviewByAdmin, uploadProductImages, getLowStockProducts, setProductFeatured, reorderProducts } from "../controllers/productController.js"
import upload from "../middleware/upload.js";
import protect from "../middleware/authMiddleware.js";
import { protectAdmin, optionalAdmin } from "../middleware/adminMidleware.js";
import { reviewLimiter } from "../middleware/rateLimit.js";
const router = express.Router()

// Admin token থাকলে পুরো data (costPrice সহ), না থাকলে শুধু published product এর হালকা data
router.get("/", optionalAdmin, getProducts)
router.get("/categories", getCategories)
router.get("/delivery-flags", getDeliveryFlags)


//  images
// 🔒 নিচের সব admin এর কাজ — আগে যে কেউ product বানাতে/দাম বদলাতে/stock কমাতে পারত
router.post(
  "/",
  protectAdmin,
  (req, res, next) => {
    // check if multiple images
    const filesCount = req.headers["x-multiple"] === "true";
    if (filesCount) {
      upload.array("images", 5)(req, res, next); // multiple images
    } else {
      upload.any()(req, res, next);              // allow single OR multiple
    }
  },
  createProduct
);

router.put("/productsupdate/:id", protectAdmin, updateProduct);


router.get("/update/:id", protectAdmin, getProductById);

// router.put("/restock/:id", restockProduct);

router.patch("/status/:productId", protectAdmin, updateProductStatus);
router.post("/updatestock", protectAdmin, updateProductStock);
router.post("/request-stock", reviewLimiter, requestStock);
router.get("/stock-requests", protectAdmin, getStockRequests);
router.get("/trending", getTrendingProducts);

// Add review (Private)
// router.post('/:id/review', protect, addProductReview);

router.post(
  "/:id/review",
  reviewLimiter,
  protect,
  (req, res, next) => {
    const filesCount = req.headers["x-multiple"] === "true";

    if (filesCount) {
      upload.array("images", 5)(req, res, next); // multiple images
    } else {
      upload.any()(req, res, next); // allow single OR multiple
    }
  },
  addProductReview
);

router.get("/my-reviews", protect, getMyReviews);

// 📦 Admin: stock কম এমন product
router.get("/low-stock", protectAdmin, getLowStockProducts);
// ⭐ Admin: home এর উপরে দেখানো চালু/বন্ধ
router.patch("/feature/:productId", protectAdmin, setProductFeatured);
// 🔢 Admin: category র ভেতরে product এর ক্রম
router.put("/reorder", protectAdmin, reorderProducts);
// 🖼️ Admin: Edit form এ নতুন ছবি upload
router.post("/upload-images", protectAdmin, (req, res, next) => upload.array("images", 5)(req, res, next), uploadProductImages);

// ⭐ Admin: review দেখা / যোগ করা (আসল customer এর মতামত) / মুছে ফেলা
router.get("/:id/admin-reviews", protectAdmin, getProductReviewsAdmin);
router.post(
  "/:id/admin-reviews",
  protectAdmin,
  (req, res, next) => upload.array("images", 3)(req, res, next),
  addReviewByAdmin
);
router.delete("/:id/admin-reviews/:reviewId", protectAdmin, deleteReviewByAdmin);

// ⚡ Public: একটা product (product details page এর জন্য)
// ⚠️ এটা অবশ্যই সব GET route এর শেষে থাকবে, না হলে /trending, /categories ইত্যাদিকে id ভেবে নেবে
router.get("/:id", getPublicProductById);

// Get all reviews (Public)
// router.get('/:id/reviews', getProductReviews);

export default router



// demo for order json

// {
//   "title": "Wacth Leather Handbag",
//   "price": 1999,
//   "oldprice": 2599,
//   "inStock": true,
//   "stock": 2,
//   "discount": 15,
//   "brand": "rolex",
//   "rating": 4.4,
//   "totalRatings": 98,
//   "category": "fashion",
//   "deliveryEnabled": true,
//   "images": [
//     "https://images.unsplash.com/photo-1516574187841-cb9cc2ca948b",
//     "https://images.unsplash.com/photo-1517433456452-f9633a875f6f"
//   ],
//   "colors": [
//     "Brown",
//     "Black",
//     "Beige"
//   ],
//   "specifications": [
//     "Genuine leather",
//     "Adjustable strap",
//     "Lightweight design"
//   ],
//   "description": "Elegant leather handbag designed for everyday fashion and durability.",
//   "reviews": [
//     {
//       "name": "Alice",
//       "rating": 5,
//       "comment": "Absolutely amazing quality! Highly recommended.",
//       "images": []
//     },
//     {
//       "name": "Clara",
//       "rating": 3.5,
//       "comment": "Nice, but could be softer.",
//       "images": [
//         "https://images.unsplash.com/photo-1593030761757-71fae45fa0e7"
//       ]
//     }
//   ]

// }