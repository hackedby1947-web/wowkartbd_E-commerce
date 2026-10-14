import Product from "../models/Product.js";

// ✅ Stock request create/update
export const requestStock = async (req, res) => {
  try {
    const { productId } = req.body;

    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ message: "Product not found" });

    // ✅ Increase total request count
    product.totalStockRequests = (product.totalStockRequests || 0) + 1;
    await product.save();

    res.status(200).json({
      success: true,
      message: "Stock request recorded",
      productTitle: product.title,
      totalStockRequests: product.totalStockRequests
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// // ✅ Fetch all products with stock request status
// export const getStockRequests = async (req, res) => {
//   try {
//     // শুধু সেই products fetch করো যাদের stockRequestStatus pending/fulfilled/etc আছে
//     const products = await Product.find({
//       stockRequestStatus: { $exists: true }
//     });

//     res.json(products);

//   } catch (error) {
//     res.status(500).json({ message: error.message });
//   }
// };

// ✅ Fetch all products with stock request status
export const getStockRequests = async (req, res) => {
  try {

    // যদি কোন product already inStock হয়ে যায়
    await Product.updateMany(
      { inStock: true },
      { $set: { totalStockRequests: 0 } }
    );

    // শুধু out-of-stock requested product দেখাবে
    const products = await Product.find({
      totalStockRequests: { $gt: 0 },
      inStock: false
    });

    res.json(products);

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


// export const restockProduct = async (req, res) => {
//   try {

//     const { stock } = req.body;

//     const product = await Product.findById(req.params.id);

//     if (!product) {
//       return res.status(404).json({ message: "Product not found" });
//     }

//     // admin নতুন stock add করছে
//     product.stock = stock;

//     if (stock > 0) {
//       product.inStock = true;

//       // ⭐ stock request reset
//       product.totalStockRequests = 0;
//       product.stockRequestStatus = "fulfilled";
//     }

//     await product.save();

//     res.json(product);

//   } catch (error) {
//     res.status(500).json({ message: error.message });
//   }
// };