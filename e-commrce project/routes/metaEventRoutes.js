import express from "express";
import rateLimit from "express-rate-limit";
import { trackWebEvent } from "../controllers/metaEventController.js";

const router = express.Router();

// একজন সাধারণ customer ১ মিনিটে এর বেশি event করে না; spam আটকাতে
const metaEventLimiter = rateLimit({ windowMs: 60 * 1000, limit: 60, standardHeaders: "draft-7", legacyHeaders: false });

// browser "text/plain" হিসেবে পাঠায় (তাহলে CORS preflight লাগে না → দ্রুত, page বদলালেও হারায় না)
// পুরোনো build "application/json" পাঠালেও কাজ করবে
const parseBody = express.json({ limit: "20kb", type: ["application/json", "text/plain"] });

router.post("/event", parseBody, metaEventLimiter, trackWebEvent);

export default router;