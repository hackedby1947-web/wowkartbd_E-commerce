import express from "express";
import {
  getConversations,
  getMessagesByUser,
  sendMessage, markAsSeen
} from "../controllers/messageController.js";

const router = express.Router();

router.get("/conversations", getConversations);
router.get("/:userId", getMessagesByUser);
router.post("/send", sendMessage);
router.put("/seen/:userId", markAsSeen);
export default router;