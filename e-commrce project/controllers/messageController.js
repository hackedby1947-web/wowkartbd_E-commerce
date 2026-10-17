import mongoose from "mongoose";
import Message from "../models/Message.js";

// 1️⃣ Get all conversations (admin view)
// export const getConversations = async (req, res) => {
//   try {
//     const conversations = await Message.aggregate([
//       { $sort: { createdAt: -1 } }, // newest messages first

//       {
//         $group: {
//           _id: "$user", // user id
//           lastMessage: { $first: "$text" },
//           lastTime: { $first: "$createdAt" },
//         },
//       },

//       // join user collection
//       {
//         $lookup: {
//           from: "users",          // তোমার User collection এর নাম
//           localField: "_id",      // Message aggregation group এর _id (user id)
//           foreignField: "_id",    // User collection এর _id
//           as: "user",             // user info array হিসেবে add হবে
//         },
//       },

//       // array থেকে object বের করা
//       {
//         $unwind: "$user",
//       },

//       // শুধু প্রয়োজনীয় ফিল্ড পাঠানো
//       {
//         $project: {
//           _id: 1,
//           lastMessage: 1,
//           lastTime: 1,
//           "user.name": 1,
//         },
//       },
//     ]);

//     res.json(conversations);
//   } catch (error) {
//     console.error("getConversations error:", error.message);
//     res.status(500).json({ message: error.message });
//   }
// };

export const getConversations = async (req, res) => {
  try {
    const conversations = await Message.aggregate([
      { $sort: { createdAt: -1 } }, // newest messages first

      {
        $group: {
          _id: "$user", // user id
          lastMessage: { $first: "$text" },
          lastTime: { $first: "$createdAt" },
          unread: { $sum: { $cond: [{ $eq: ["$seen", false] }, 1, 0] } }, // ✅ unread count
        },
      },

      // join user collection
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "user",
        },
      },

      { $unwind: "$user" },

      {
        $project: {
          _id: 1,
          lastMessage: 1,
          lastTime: 1,
          unread: 1, // send unread count
          "user.name": 1,
        },
      },
    ]);

    res.json(conversations);
  } catch (error) {
    console.error("getConversations error:", error.message);
    res.status(500).json({ message: error.message });
  }
};

// 2️⃣ Get messages by customer ID
export const getMessagesByUser = async (req, res) => {
  try {
    // 🔒 customer শুধু নিজের message দেখতে পারবে
    if (!req.admin && req.user?.id !== req.params.userId) {
      return res.status(403).json({ message: "Forbidden" });
    }
    if (!mongoose.Types.ObjectId.isValid(req.params.userId)) {
      return res.status(400).json({ message: "Invalid user id" });
    }
    const messages = await Message.find({ user: req.params.userId }).sort({
      createdAt: 1,
    });
    res.json(messages);
  } catch (error) {
    console.error("getMessagesByUser error:", error.message);
    res.status(500).json({ message: error.message });
  }
};

// 3️⃣ Send message


// export const sendMessage = async (req, res) => {
//   try {
//     const { userId, text, sender } = req.body;

//     if (!userId || !text || !sender)
//       return res.status(400).json({ message: "userId, text, sender required" });

//     // ✅ Fix: Use `new` with ObjectId
//     const message = await Message.create({
//       user: new mongoose.Types.ObjectId(userId),
//       text,
//       sender,
//     });

//     res.status(201).json(message);
//   } catch (error) {
//     console.error("sendMessage error:", error.message);
//     res.status(500).json({ message: error.message });
//   }
// };

// export const sendMessage = async (req, res) => {
//   try {
//     const { userId, text, sender } = req.body;

//     if (!userId || !text || !sender)
//       return res.status(400).json({ message: "userId, text, sender required" });

//     // Save message
//     const message = await Message.create({
//       user: new mongoose.Types.ObjectId(userId),
//       text,
//       sender,
//     });

//     // 🔹 Socket.io: emit to frontend
//     // `userId` অনুযায়ী room এ emit
//     if (global.io) {
//       global.io.to(userId).emit("newMessage", message); // এই মেসেজ শুধু সেই ইউজারের কাছে যাবে
//       // যদি চাইলে admin-কে notify করতে:
//       global.io.emit("newMessageAdmin", message); // সব admin বা অন্যান্য client
//     }

//     res.status(201).json(message);
//   } catch (error) {
//     console.error("sendMessage error:", error.message);
//     res.status(500).json({ message: error.message });
//   }
// };

export const sendMessage = async (req, res) => {
  try {
    // 🔒 sender আর কার chat — body থেকে না, login token থেকে ঠিক হয়।
    // আগে body তে sender: "admin" লিখে যে কেউ admin সেজে message পাঠাতে পারত।
    const sender = req.admin ? "admin" : "customer";
    const userId = req.admin ? req.body.userId : req.user.id;
    const text = String(req.body.text || "").trim().slice(0, 2000);

    if (!userId || !text || !mongoose.Types.ObjectId.isValid(userId))
      return res.status(400).json({ message: "userId and text required" });

    // Save message
    const message = await Message.create({
      user: new mongoose.Types.ObjectId(userId),
      text,
      sender,
      seen: sender === "admin" ? true : false,
    });

    // Populate user name for emitting
    const messagePopulated = await Message.findById(message._id).populate("user", "name");

    if (global.io) {
      // 🔒 শুধু ওই customer আর admin রা পাবে (আগে সব visitor এর browser এ যেত)
      global.io.to(String(userId)).emit("newMessage", messagePopulated);
      global.io.to("admins").emit("newMessageAdmin", messagePopulated);

      // Emit unread count for admin sidebar
      const unreadCount = await Message.countDocuments({ user: userId, seen: false });
      global.io.to("admins").emit("updateUnread", { userId, unread: unreadCount });
    }

    res.status(201).json(messagePopulated);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

export const markAsSeen = async (req, res) => {
  try {
    const { userId } = req.params;

    await Message.updateMany({ user: userId, seen: false }, { $set: { seen: true } });

    // 🔹 Emit unread 0 after marking seen
    if (global.io) {
      global.io.to("admins").emit("updateUnread", { userId, unread: 0 });
    }

    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
};