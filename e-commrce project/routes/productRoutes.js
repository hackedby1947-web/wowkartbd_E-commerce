import express from "express"
import { requestStock, getStockRequests } from "../controllers/stockRequestController.js";
import { getProducts, getCategories, getDeliveryFlags, createProduct, updateProduct, updateProductStock, getTrendingProducts, 
  updateProductStatus, getProductById, addProductReview, getMyReviews } from "../controllers/productController.js"
import upload from "../middleware/upload.js";
import protect from "../middleware/authMiddleware.js";
const router = express.Router()

router.get("/", getProducts)
router.get("/categories", getCategories)
router.get("/delivery-flags", getDeliveryFlags)


//  images
router.post(
  "/",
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

router.put("/productsupdate/:id", updateProduct);


router.get("/update/:id", getProductById);

// router.put("/restock/:id", restockProduct);

router.patch("/status/:productId", updateProductStatus);
router.post("/updatestock", updateProductStock);
router.post("/request-stock", requestStock);
router.get("/stock-requests", getStockRequests);
router.get("/trending", getTrendingProducts);

// Add review (Private)
// router.post('/:id/review', protect, addProductReview);

router.post(
  "/:id/review",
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