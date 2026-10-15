import Order from "../models/Order.js";
import Product from "../models/Product.js";
import { getDeliveryFeeForCity } from "./deliveryFeeController.js";
import axios from "axios";


// export const createOrder = async (req, res) => {
//   try {

//     const { user, items, deliveryInfo } = req.body;

//     if (!items || items.length === 0) {
//       return res.status(400).json({
//         message: "No items in order"
//       });
//     }

//     if (
//       !deliveryInfo ||
//       !deliveryInfo.fullName ||
//       !deliveryInfo.phoneNumber ||
//       !deliveryInfo.region ||
//       !deliveryInfo.city
//     ) {
//       return res.status(400).json({
//         message: "Delivery info incomplete"
//       });
//     }

//     let orderItems = [];
//     let subtotal = 0;
//     let totalProfit = 0;

//     // 🔒 STOCK CHECK + PROFIT CALCULATION
//     for (let item of items) {

//       const product = await Product.findById(item.productId);

//       if (!product) {
//         return res.status(404).json({
//           message: "Product not found"
//         });
//       }

//       if (!product.inStock || product.stock < item.quantity) {
//         return res.status(400).json({
//           message: `${product.title} is out of stock`
//         });
//       }

//       const price = product.price;
//       const costPrice = product.costPrice;


//       const itemTotal = price * item.quantity;
//       const profit = (price - costPrice) * item.quantity;

//       subtotal += itemTotal;
//       totalProfit += profit;

//       orderItems.push({
//         productId: product._id,
//         title: product.title,
//         price,
//         costPrice,
//         quantity: item.quantity,
//         profit,
//         selectedColor: item.selectedColor || null,
//         images: product.images || []
//       });
//     }

//     // 🚚 DELIVERY FEE FROM DATABASE
//     const deliveryZone = await DeliveryFee.findOne({
//       region: deliveryInfo.region
//     });

//     const deliveryFee = deliveryZone ? deliveryZone.fee : 0;

//     const totalAmount = subtotal + deliveryFee;

//     // 📦 CREATE ORDER
//     const newOrder = new Order({
//       user: user || "guest",
//       items: orderItems,
//       totalAmount,
//       deliveryFee,
//       deliveryInfo
//     });

//     await newOrder.save();

//     // 📉 UPDATE STOCK
//     for (let item of orderItems) {

//       const product = await Product.findById(item.productId);

//       product.stock -= item.quantity;

//       if (product.stock <= 0) {
//         product.stock = 0;
//         product.inStock = false;
//       }

//       await product.save();
//     }
  
//        global.io.emit("new-order", newOrder);

//     res.status(201).json({
//       message: "Order confirmed",
//       order: newOrder
//     });

//   } catch (error) {

//     console.error("Order error:", error);

//     res.status(500).json({
//       message: "Server error",
//       error: error.message
//     });
//   }
// };

export const createOrder = async (req, res) => {
  try {
    const { user, items, deliveryInfo } = req.body;

    // Validate items
    if (!items || items.length === 0) {
      return res.status(400).json({ message: "No items in order" });
    }

    // Validate delivery info
    if (
      !deliveryInfo ||
      !deliveryInfo.fullName ||
      !deliveryInfo.phoneNumber ||
      !deliveryInfo.region ||
      !deliveryInfo.city
    ) {
      return res.status(400).json({ message: "Delivery info incomplete" });
    }

    let orderItems = [];
    let subtotal = 0;
    let totalProfit = 0;

    // 🔒 STOCK CHECK + PROFIT CALCULATION
    for (let item of items) {
      const product = await Product.findById(item.productId);
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }

      if (!product.inStock || product.stock < item.quantity) {
        return res.status(400).json({
          message: `${product.title} is out of stock`
        });
      }

      const price = product.price;
      const costPrice = product.costPrice;

      const itemTotal = price * item.quantity;
      const profit = (price - costPrice) * item.quantity;

      subtotal += itemTotal;
      totalProfit += profit;

      orderItems.push({
        productId: product._id,
        title: product.title,
        price,
        costPrice,
        quantity: item.quantity,
        profit,
        selectedColor: item.selectedColor || null,
        deliveryEnabled: product.deliveryEnabled !== false, // false হলেই Free Delivery
        images: product.images || []
      });
    }

    // 🚚 DELIVERY FEE (সবসময় backend থেকে হিসাব হয়)
    // জেলা "Dhaka" হলে ঢাকার ভেতরের fee, নাহলে বাইরের fee — admin panel এর Delivery Fee পেজ থেকে বদলানো যায়
    // যে product এ deliveryEnabled নেই সেটা free delivery; সব product free হলে fee 0
    const chargeDelivery = orderItems.some((it) => it.deliveryEnabled);
    const deliveryFee = chargeDelivery ? await getDeliveryFeeForCity(deliveryInfo.city) : 0;

    // Calculate totalAmount backend-side
    const totalAmount = subtotal + deliveryFee;

    // 📦 CREATE ORDER
    const newOrder = new Order({
      user: user || "guest",
      items: orderItems,
      totalAmount,
      deliveryFee,
      deliveryInfo,

    
     
      
    });

    await newOrder.save();

    // 📉 UPDATE STOCK
    for (let item of orderItems) {
      const product = await Product.findById(item.productId);

      product.stock -= item.quantity;
      if (product.stock <= 0) {
        product.stock = 0;
        product.inStock = false;
      }

      await product.save();
    }

    // Emit new order event
    global.io.emit("new-order", newOrder);

    res.status(201).json({
      message: "Order confirmed",
      order: newOrder
    });

  } catch (error) {
    console.error("Order error:", error);
    res.status(500).json({
      message: "Server error",
      error: error.message
    });
  }
};

export const getOrders = async (req, res) => {
  try {

    const { status } = req.query;

    let filter = {};

    // status থাকলে filter apply
    if (status) {
      filter.status = status;
    }

    const orders = await Order.find(filter).sort({ createdAt: -1 });



    res.status(200).json(orders);

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};
// controllers/orderController.js

export const getOrderById = async (req, res) => {
  try {
    const { id } = req.params;

    // ডাটাবেজে _id অথবা tran_id (অনলাইন পেমেন্টের জন্য) দিয়ে খোঁজা
    const order = await Order.findOne({
      $or: [
        { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }, // MongoDB ID ফরম্যাট চেক
        { tran_id: id } // SSLCommerz এর ট্রানজেকশন আইডি
      ].filter(Boolean)
    });

    if (!order) {
      return res.status(404).json({ message: "অর্ডার পাওয়া যায়নি" });
    }

    res.status(200).json(order);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ✅ Get orders for a specific user

export const getMyOrders = async (req, res) => {
  try {
    console.log("USER FROM TOKEN:", req.user); // 🔥 debug

    const orders = await Order.find({ user: req.user.id });

    res.json({ success: true, orders });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: err.message });
  }
};



export const updateOrderStatus = async (req, res) => {
  try {

    const { id } = req.params;
    const { status } = req.body;

    const order = await Order.findByIdAndUpdate(
      id,
      { status },
      { returnDocument: "after" }
    );



    if (!order) {
      return res.status(404).json({
        message: "Order not found"
      });
    }

       // 🔴 REALTIME UPDATE
    global.io.emit("order-updated", order);

    res.status(200).json({
      message: "Order status updated",
      order
    });

  } catch (error) {
    res.status(500).json({
      message: "Failed to update order",
      error: error.message
    });
  }
};


// export const getOrderStats = async (req, res) => {
//   try {

//     const totalOrders = await Order.countDocuments();

//     const pending = await Order.countDocuments({ status: "pending" });

//     const delivered = await Order.countDocuments({ status: "delivered" });

//     const cancelled = await Order.countDocuments({ status: "cancelled" });

//     res.status(200).json({
//       totalOrders,
//       pending,
//       delivered,
//       cancelled
//     });

//   } catch (error) {

//     res.status(500).json({
//       message: "Failed to get stats",
//       error: error.message
//     });

//   }
// };



// export const getOrderStats = async (req, res) => {
//   try {

//     const totalOrders = await Order.countDocuments();

//     const pending = await Order.countDocuments({ status: "pending" });

//     const delivered = await Order.countDocuments({ status: "delivered" });

//     const cancelled = await Order.countDocuments({ status: "cancelled" });

//     // success rate calculation
//     const totalProcessed = delivered + cancelled;

//     let successRate = 0;

//     if (totalProcessed > 0) {
//       successRate = ((delivered / totalProcessed) * 100).toFixed(2);
//     }

//     res.status(200).json({
//       totalOrders,
//       pending,
//       delivered,
//       cancelled,
//       successRate: Number(successRate)
//     });

//   } catch (error) {

//     res.status(500).json({
//       message: "Failed to get stats",
//       error: error.message
//     });

//   }
// };



export const getOrderStats = async (req, res) => {
  try {
    const stats = await Order.aggregate([
      {
        $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          pending: { $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] } },
          processing: { $sum: { $cond: [{ $eq: ["$status", "processing"] }, 1, 0] } },
          shipped: { $sum: { $cond: [{ $eq: ["$status", "shipped"] }, 1, 0] } },
          delivered: { $sum: { $cond: [{ $eq: ["$status", "delivered"] }, 1, 0] } },
          cancelled: { $sum: { $cond: [{ $eq: ["$status", "cancelled"] }, 1, 0] } }
        }
      }
    ]);

    // যদি ডাটাবেজ খালি থাকে তবে ডিফল্ট ভ্যালু সেট করা
    const data = stats[0] || { 
      totalOrders: 0, 
      pending: 0, 
      processing: 0, 
      shipped: 0, 
      delivered: 0, 
      cancelled: 0 
    };

    // Success Rate ক্যালকুলেশন (আপনার আগের লজিক অনুযায়ী)
    const totalProcessed = data.delivered + data.cancelled;
    let successRate = 0;

    if (totalProcessed > 0) {
      successRate = ((data.delivered / totalProcessed) * 100).toFixed(2);
    }

    res.status(200).json({
      totalOrders: data.totalOrders,
      pending: data.pending,
      processing: data.processing,
      shipped: data.shipped,
      delivered: data.delivered,
      cancelled: data.cancelled,
      successRate: Number(successRate)
    });

  } catch (error) {
    res.status(500).json({
      message: "Failed to get stats",
      error: error.message
    });
  }
};



export const sendToSteadfast = async (req, res) => {
  try {
    const { id } = req.params;
    const order = await Order.findById(id);

    if (!order) return res.status(404).json({ message: "Order not found" });

    // ✅ ডাইনামিক এবং পরিষ্কার অ্যাড্রেস ফরম্যাটিং
  
const info = order.deliveryInfo;

// ১. সবগুলো ফিল্ডকে আগে একটা লম্বা স্ট্রিংয়ে নিয়ে নিন
const rawAddress = [
  info.buildingNo, 
  info.landmark, 
  info.area, 
  info.city, 
  info.region
].filter(Boolean).join(", ");

// ২. কমা দিয়ে ভেঙে শব্দগুলো আলাদা করুন
const words = rawAddress.split(",").map(word => word.trim());

// ৩. Case-insensitive ভাবে ডুপ্লিকেট চেক করা
const seen = new Set();
const finalAddressParts = [];

for (const word of words) {
  const lowerWord = word.toLowerCase();
  // যদি শব্দটি আগে না দেখা হয়ে থাকে (ছোট/বড় হাতের পার্থক্য না করে)
  if (!seen.has(lowerWord)) {
    seen.add(lowerWord);
    finalAddressParts.push(word); // অরিজিনাল শব্দটি পুশ করুন
  }
}

const finalAddress = finalAddressParts.filter(Boolean).join(", ");

console.log("Final Clean Address:", finalAddress);

    // ইনভয়েস জেনারেট
    // const invoice = "ORD-" + order._id.toString().slice(-6);

    // API Credentials (এগুলো .env এ রাখা ভালো, তবে আপনার চাহিদা অনুযায়ী এখানে আপডেট করলাম)
    // const apiKey = "3gdepacymbsnd7aylbbdefzm12wgkwpr";
    // const secretKey = "yybhx8hlgwxmxbvx3en6ripr";
    // const baseURL = "https://portal.packzy.com/api/v1/create_order";

    const apiKey = process.env.STEADFAST_API_KEY;
    const secretKey = process.env.STEADFAST_SECRET_KEY;
    const baseURL = process.env.STEADFAST_BASE_URL;

    const response = await axios.post(
      baseURL,
      {
        invoice: order._id.toString(),
        recipient_name: info.fullName,
        recipient_phone: info.phoneNumber,
        recipient_address: finalAddress, // সুন্দরভাবে সাজানো অ্যাড্রেস
        cod_amount: Math.round(order.totalAmount),
        note: "Babu's Father Ecommerce Order"
      },
      {
        headers: {
          "Api-Key": apiKey,
          "Secret-Key": secretKey,
          "Content-Type": "application/json"
        }
      }
    );

    console.log("Steadfast Success:", response.data);

    if (response.data.status === 200) {
      const { tracking_code, consignment_id } = response.data.consignment;
      
      order.tracking_code = tracking_code;
      order.consignment_id = consignment_id; // ভবিষ্যতে স্ট্যাটাস চেক করার জন্য সেভ করা ভালো
      order.status = "shipped";
      
      await order.save();
      
      return res.json({ 
        message: "Sent to Steadfast 🚚", 
        tracking_code: tracking_code 
      });
    } else {
      return res.status(400).json({ message: response.data.message });
    }

  } catch (error) {
    if (error.response) {
      console.log("Server Error Data:", error.response.data);
    } else {
      console.log("Request Error:", error.message);
    }
    res.status(500).json({ message: "Failed to connect to Steadfast" });
  }
};

// export const sendToSteadfast = async (req, res) => {
//   try {
//     const { id } = req.params;
//     const order = await Order.findById(id);

//     if (!order) return res.status(404).json({ message: "Order not found" });

//     const invoice = "ORD-" + order._id.toString().slice(-6);
//     const addressDetails = `${order.deliveryInfo.address}, ${order.deliveryInfo.city}`;

//     // সরাসরি ভ্যালু বসিয়ে টেস্ট (ডিবাগিং এর জন্য)
//     const apiKey = "yci1zfdq9epfebbiljkixhkitc617n0x";
//     const secretKey = "ibgntzpde6rp5tuwh9ucturn";
//     const baseURL = "https://portal.packzy.com/api/v1/create_order";

//     console.log("Sending to:", baseURL);

//     const response = await axios.post(
//       baseURL,
//       {
//         invoice: invoice,
//         recipient_name: order.deliveryInfo.fullName,
//         recipient_phone: order.deliveryInfo.phoneNumber,
//         recipient_address: addressDetails,
//         cod_amount: Math.round(order.totalAmount),
//         note: "E-commerce Order"
//       },
//       {
//         headers: {
//           "Api-Key": apiKey,
//           "Secret-Key": secretKey,
//           "Content-Type": "application/json"
//         }
//       }
//     );

//     console.log("Steadfast Success:", response.data);

//     if (response.data.status === 200) {
//         order.tracking_code = response.data.consignment.tracking_code;
//         order.status = "shipped";
//         await order.save();
//         return res.json({ message: "Sent!", tracking_code: order.tracking_code });
//     } else {
//         return res.status(400).json({ message: response.data.message });
//     }

//   } catch (error) {
//     // এখানে এরর ডিটেইলস প্রিন্ট হবে
//     if (error.response) {
//       console.log("Server Error Data:", error.response.data);
//       console.log("Server Error Status:", error.response.status);
//     } else if (error.request) {
//       console.log("No response received from Steadfast. Network issue?");
//     } else {
//       console.log("Request Error:", error.message);
//     }

//     res.status(500).json({ message: "Failed to connect to Steadfast" });
//   }
// };

// export const sendToSteadfast = async (req, res) => {
//   try {
//     const { id } = req.params;
//     const order = await Order.findById(id);

//     if (!order) {
//       return res.status(404).json({ message: "Order not found" });
//     }

//     if (order.tracking_code) {
//       return res.status(400).json({ message: "Already sent to Steadfast" });
//     }

//     // ✅ এড্রেস ফরম্যাট সুন্দর করা (অপ্রয়োজনীয় স্পেস রিমুভ)
//     const addressDetails = [
//       order.deliveryInfo.buildingNo,
//       order.deliveryInfo.area,
//       order.deliveryInfo.city
//     ].filter(Boolean).join(", "); // সবগুলোকে কমা দিয়ে জোড়া দিবে

//     const invoice = "ORD-" + order._id.toString().slice(-6);

//     // 🚀 Steadfast API call
//     const response = await axios.post(
//       `${process.env.STEADFAST_BASE_URL}/create_order`,
//       {
//         invoice: invoice,
//         recipient_name: order.deliveryInfo.fullName,
//         recipient_phone: order.deliveryInfo.phoneNumber,
//         recipient_address: addressDetails || order.deliveryInfo.address,
//         cod_amount: order.totalAmount,
//         note: "Ecommerce order"
//       },
//       {
//         headers: {
//           "Api-Key": process.env.STEADFAST_API_KEY,
//           "Secret-Key": process.env.STEADFAST_SECRET_KEY,
//           "Content-Type": "application/json"
//         }
//       }
//     );

//     // স্টেডফাস্টের রেসপন্স চেক (অবশ্যই status code ২০০ হতে হবে)
//     if (response.data && response.data.status === 200) {
//       const data = response.data.consignment;

//       order.tracking_code = data.tracking_code;
//       order.consignment_id = data.consignment_id;
//       order.status = "shipped"; // ✅ স্ট্যাটাস আপডেট

//       await order.save();

//       if (req.io) {
//         req.io.emit("order-updated", order);
//       }

//       return res.json({
//         message: "Sent to Steadfast 🚚",
//         tracking_code: data.tracking_code
//       });
//     } else {
//       throw new Error(response.data.message || "Steadfast API error");
//     }

//   } catch (error) {
//     console.error("Steadfast Error:", error.response?.data || error.message);
//     res.status(500).json({
//       message: error.response?.data?.message || "Delivery request failed"
//     });
//   }
// };