import express from "express";
import {
  getConversations,
  getMessagesByUser,
  sendMessage, markAsSeen
} from "../controllers/messageController.js";
import { protectAdmin, protectAdminOrUser } from "../middleware/adminMidleware.js";
import { messageLimiter } from "../middleware/rateLimit.js";

const router = express.Router();

// 🔒 Admin: সব chat এর list, যেকোনো customer এর message, seen mark
router.get("/conversations", protectAdmin, getConversations);
router.get("/admin/:userId", protectAdmin, getMessagesByUser); // admin panel এটাই call করে (আগে route টা ছিলই না)
router.put("/seen/:userId", protectAdmin, markAsSeen);

// 🔒 Admin বা customer — customer শুধু নিজের chat দেখতে/পাঠাতে পারবে (controller এ check করা হয়)
router.post("/send", messageLimiter, protectAdminOrUser, sendMessage);
router.get("/:userId", protectAdminOrUser, getMessagesByUser);

export default router;
