import Order from "../models/Order.js";

export const getCustomers = async (req, res) => {
  try {



    const customers = await Order.aggregate([
  {
    $group: {
      _id: "$deliveryInfo.phoneNumber",

      fullName: { $first: "$deliveryInfo.fullName" },
      phoneNumber: { $first: "$deliveryInfo.phoneNumber" },
      region: { $first: "$deliveryInfo.region" },
      city: { $first: "$deliveryInfo.city" },

      totalOrders: { $sum: 1 },

      successOrders: {
        $sum: {
          $cond: [
            { $eq: [{ $toLower: "$status" }, "delivered"] },
            1,
            0
          ]
        }
      },

      cancelledOrders: {
        $sum: {
          $cond: [
            { $eq: [{ $toLower: "$status" }, "cancelled"] },
            1,
            0
          ]
        }
      },

      totalSpent: {
        $sum: {
          $cond: [
            { $eq: [{ $toLower: "$status" }, "delivered"] },
            { $ifNull: ["$totalAmount", 0] },
            0
          ]
        }
      }

    }
  }
]);

    const smartCustomers = customers.map(customer => {

      let tag = "Normal";

      // 🟢 VIP
      if (customer.totalOrders >= 5 && customer.successOrders >= 4) {
        tag = "VIP";
      }

      // 🔁 Repeat Customer
      else if (customer.successOrders >= 2) {
        tag = "Repeat";
      }

      // ⚠️ High Cancel
      else if (customer.cancelledOrders >= 2 && customer.successOrders === 0) {
        tag = "High Cancel";
      }

      // 🚫 Fake Customer (first order cancel)
      else if (
        customer.totalOrders === 1 &&
        customer.cancelledOrders === 1 &&
        customer.successOrders === 0
      ) {
        tag = "Fake";
      }

      return {
        ...customer,
        tag
      };

    });

    res.json({ customers: smartCustomers });

  } catch (error) {

    res.status(500).json({
      message: "Customer intelligence failed",
      error: error.message
    });

  }
};




// export const getCustomers = async (req, res) => {
//   try {

//     const customers = await Order.aggregate([
//       {
//         $group: {
//           _id: "$deliveryInfo.phoneNumber",

//           fullName: { $first: "$deliveryInfo.fullName" },
//           phoneNumber: { $first: "$deliveryInfo.phoneNumber" },
//           region: { $first: "$deliveryInfo.region" },
//           city: { $first: "$deliveryInfo.city" },

//           totalOrders: { $sum: 1 },

//           successOrders: {
//             $sum: {
//               $cond: [{ $eq: ["$status", "delivered"] }, 1, 0]
//             }
//           },

//           cancelledOrders: {
//             $sum: {
//               $cond: [{ $eq: ["$status", "cancelled"] }, 1, 0]
//             }
//           },

//           totalSpent: {
//             $sum: {
//               $cond: [
//                 { $eq: ["$status", "delivered"] },
//                 "$totalAmount",
//                 0
//               ]
//             }
//           }

//         }
//       }
//     ]);

//     // 🧠 Customer Intelligence Logic
//     const smartCustomers = customers.map(customer => {

//       let tag = "Normal";

//       if (customer.totalOrders >= 5 && customer.successOrders >= 4) {
//         tag = "VIP";
//       }
//       else if (customer.totalOrders >= 2 && customer.successOrders >= 2) {
//         tag = "Repeat";
//       }
//       else if (customer.cancelledOrders >= 2) {
//         tag = "High Cancel";
//       }
//       else if (customer.successOrders === 0 && customer.cancelledOrders >= 1) {
//         tag = "Fake";
//       }

//       return {
//         ...customer,
//         tag
//       };

//     });

//     res.json({ customers: smartCustomers });

//   } catch (error) {

//     res.status(500).json({
//       message: "Customer intelligence failed",
//       error: error.message
//     });

//   }
// };

//   try {

//     const customers = await Order.aggregate([
//       {
//         $group: {
//           _id: "$deliveryInfo.phoneNumber",

//           fullName: { $first: "$deliveryInfo.fullName" },
//           phoneNumber: { $first: "$deliveryInfo.phoneNumber" },
//           region: { $first: "$deliveryInfo.region" },
//           city: { $first: "$deliveryInfo.city" },

//           totalOrders: { $sum: 1 },

//           successOrders: {
//             $sum: {
//               $cond: [{ $eq: ["$status", "delivered"] }, 1, 0]
//             }
//           },

//           cancelledOrders: {
//             $sum: {
//               $cond: [{ $eq: ["$status", "cancelled"] }, 1, 0]
//             }
//           },

//           totalSpent: {
//             $sum: {
//               $cond: [
//                 { $eq: ["$status", "delivered"] },
//                 "$totalAmount",
//                 0
//               ]
//             }
//           }

//         }
//       },
//       {
//         $sort: { totalOrders: -1 }
//       }
//     ]);

//     res.json({ customers });

//   } catch (error) {

//     res.status(500).json({
//       message: "Failed to fetch customers",
//       error: error.message
//     });

//   }
// };