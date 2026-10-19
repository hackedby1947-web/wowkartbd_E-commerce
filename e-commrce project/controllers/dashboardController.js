import Order from "../models/Order.js";


export const getDashboardStats = async (req, res) => {
  try {
    // 1️⃣ Delivered orders aggregation
    const result = await Order.aggregate([
      { $match: { status: "delivered" } },
      { $unwind: "$items" },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: { $multiply: ["$items.price", "$items.quantity"] } },
          totalProfit: { $sum: "$items.profit" },
          totalSales: { $sum: 1 }
        }
      }
    ]);

    // 🎟️ Coupon এর ছাড় আয় আর লাভ থেকে বাদ
    const discountAgg = await Order.aggregate([
      { $match: { status: "delivered", discount: { $gt: 0 } } },
      { $group: { _id: null, total: { $sum: "$discount" } } },
    ]);
    const totalDiscount = discountAgg[0]?.total || 0;

    const revenue = (result[0]?.totalRevenue || 0) - totalDiscount;
    const profit = (result[0]?.totalProfit || 0) - totalDiscount;
    const sales = result[0]?.totalSales || 0;

    // 2️⃣ Success Rate calculation
    const deliveredCount = await Order.countDocuments({ status: "delivered" });
    const cancelledCount = await Order.countDocuments({ status: "cancelled" });
    const totalProcessed = deliveredCount + cancelledCount;

    let successRate = 0;
    if (totalProcessed > 0) {
      successRate = ((deliveredCount / totalProcessed) * 100).toFixed(2); // 2 decimal
    }

    // 3️⃣ Send response
    res.status(200).json({
      totalRevenue: revenue,
      totalSales: sales,
      totalProfit: profit,
      successRate: Number(successRate) // frontend এ number or string চাইলে `${successRate}%` ব্যবহার করতে পারেন
    });

  } catch (error) {
    res.status(500).json({
      message: "Dashboard stats error",
      error: error.message
    });
  }
};

// export const getDashboardStats = async (req, res) => {
//   try {

//     const result = await Order.aggregate([
//       { $match: { status: "delivered" } },

//       { $unwind: "$items" },

//       {
//         $group: {
//           _id: null,

//           totalRevenue: {
//             $sum: {
//               $multiply: ["$items.price", "$items.quantity"]
//             }
//           },

//           totalProfit: {
//             $sum: "$items.profit"   // ✅ এখানেই profit sum হবে
//           },

//           totalSales: { $sum: 1 }
//         }
//       }
//     ]);

//     const revenue = result[0]?.totalRevenue || 0;
//     const profit = result[0]?.totalProfit || 0;
//     const sales = result[0]?.totalSales || 0;

//     res.status(200).json({
//       totalRevenue: revenue,
//       totalSales: sales,
//       totalProfit: profit
//     });

//   } catch (error) {
//     res.status(500).json({
//       message: "Dashboard stats error",
//       error: error.message
//     });
//   }
// };