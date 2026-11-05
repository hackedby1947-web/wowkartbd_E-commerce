import "./config/env.js" // ⚠️ সবার আগে — .env load
import express from "express"
import cors from "cors"
import compression from "compression"
import jwt from "jsonwebtoken"
import { assertSecrets, adminSecret, accessSecret } from "./config/secrets.js"
import Admin from "./models/Admin.js"
import mongoose from "mongoose"
import { loadSettings } from "./services/settings.js"
import couponRoutes from "./routes/couponRoutes.js"
import { shareProduct } from "./controllers/shareController.js"
import rateLimit from "express-rate-limit"
import { sitemap } from "./controllers/seoController.js"
import abandonedCartRoutes from "./routes/abandonedCartRoutes.js"
import reportRoutes from "./routes/reportRoutes.js"
import connectDB from "./config/db.js"
import productRoutes from "./routes/productRoutes.js"
import deliveryFeeRoutes from "./routes/deliveryfeeRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import { Server } from "socket.io";
import http from "http";
// import uploadRoute from "./routes/uploadRoute.js";
import customerRoutes from "./routes/customerRoutes.js";
import geoRoutes from './routes/geo.routes.js';
import authRoutes from "./routes/authRoutes.js";
import cookieParser from "cookie-parser";
import addressRoutes from "./routes/addressRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import messageRoutes from "./routes/messageRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
// import paymentRoutes from "./routes/paymentRoutes.js";
import bkashRoutes from "./routes/bkashRoutes.js";
import bannerRoutes from "./routes/bannerRoutes.js";
import metaEventRoutes from "./routes/metaEventRoutes.js";


  






// 🔒 Login secret না থাকলে/দুর্বল হলে server চালুই হবে না
assertSecrets()

const app = express()

// Render এর proxy এর পেছনে customer এর আসল IP পাওয়ার জন্য (Meta Conversions API তে লাগে)
// কয়টা proxy পার হয়ে request আসে: Render/aaPanel Nginx = 1, Cloudflare + Nginx = 2
// ভুল হলে সব customer এর IP একই দেখায় → rate limit এ সবাই আটকে যায়
app.set("trust proxy", Number(process.env.TRUST_PROXY ?? 1));

// ⚡ Health check — UptimeRobot / cron-job.org দিয়ে প্রতি ১০ মিনিটে ping করলে
// Render free server ঘুমাবে না (cold start এর ৩০-৬০ সেকেন্ড delay থাকবে না)
app.get("/health", (req, res) => res.status(200).send("ok"));

// 🔗 Product share link — Facebook/WhatsApp এ ছবি সহ preview, মানুষকে website এ পাঠায়
app.get("/s/:id", shareProduct);
// 🔍 Google sitemap
app.get("/sitemap.xml", sitemap);

// ⚡ gzip compression — JSON response ৭০-৮০% ছোট হয়ে যায়
app.use(compression());

// middleware
app.use(cookieParser()); // 🔹 সব route আগে

app.use(express.json())
app.use(express.urlencoded({ extended: true })); // এই লাইনটি অবশ্যই লাগবে SSLCommerz এর ডাটা পাওয়ার জন্য

const server = http.createServer(app);


const io = new Server(server, {
  cors: {
    origin: "*"
  }
});



// এই লাইনটি অবশ্যই দিন
app.set('socketio', io);

global.io = io;

// 🔒 Socket login: কে admin, কে customer — token দেখে ঠিক হয়
// admin → "admins" room (সব নতুন order/message পায়)
// customer → শুধু নিজের room (নিজের chat এর message পায়)
// token ছাড়া visitor → কোনো room এ না, কিছুই পায় না
io.use(async (socket, next) => {
  socket.data.role = "guest";
  const token = socket.handshake.auth?.token;
  if (!token) return next();

  try {
    const decoded = jwt.verify(token, adminSecret());
    if (await Admin.exists({ _id: decoded.id })) {
      socket.data.role = "admin";
      return next();
    }
  } catch { /* admin token না */ }

  try {
    const decoded = jwt.verify(token, accessSecret());
    if (decoded.id) {
      socket.data.role = "user";
      socket.data.userId = String(decoded.id);
    }
  } catch { /* invalid/expired token → guest */ }

  next();
});

io.on("connection", (socket) => {
  if (socket.data.role === "admin") socket.join("admins");
  if (socket.data.role === "user") socket.join(socket.data.userId);

  // আগে যে কেউ যেকোনো userId দিয়ে join করে অন্যের chat শুনতে পারত
  socket.on("joinChat", (userId) => {
    if (socket.data.role === "admin" && userId) socket.join(String(userId));
    else if (socket.data.role === "user") socket.join(socket.data.userId); // শুধু নিজের room
  });
});

// database
connectDB()
// ⚙️ database connect হলে admin panel এর setting (Steadfast, Meta ইত্যাদি) লোড
mongoose.connection.once("connected", () => loadSettings().catch((e) => console.error("Settings load error:", e.message)))

// app.use(cors({ origin: "http://localhost:5173", credentials: true }));
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:5174',
  'https://www.wowkartbd.com',
  'https://wowkartbd.com',
  'https://admin.wowkartbd.com',
  // ➕ নতুন domain (অন্য client বা নতুন subdomain) — .env এ কমা দিয়ে:
  // CORS_ORIGINS=https://shopb.com,https://admin.shopb.com
  ...String(process.env.CORS_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean),
];


const corsOptions = {
  origin: function (origin, callback) {

    // ✅ allow no-origin OR null-origin requests
    if (!origin || origin === 'null') {
      return callback(null, true);
    }

    // ✅ your frontend
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    // ✅ trusted external (SSLCommerz) — শুধু আসল sslcommerz.com বা তার subdomain
    // আগে "sslcommerz.com.hacker.site" এর মতো যেকোনো domain ও pass করে যেত
    try {
      const { hostname, protocol } = new URL(origin);
      const trusted = ['sslcommerz.com'];
      if (protocol === 'https:' && trusted.some(d => hostname === d || hostname.endsWith('.' + d))) {
        return callback(null, true);
      }
    } catch { /* invalid origin */ }

    // ❌ block others
    return callback(new Error(`CORS blocked for origin: ${origin}`));
  },

  credentials: true
};


app.use(cors(corsOptions));

// 🛟 Website এ কোনো error হলে এখানে আসে → server log এ দেখা যায় (কোন page, কোন phone/browser)
const clientErrorLimiter = rateLimit({ windowMs: 10 * 60 * 1000, limit: 20, standardHeaders: "draft-7", legacyHeaders: false });
app.post("/api/client-errors", express.json({ limit: "10kb" }), clientErrorLimiter, (req, res) => {
  const b = req.body || {};
  const clip = (v, n) => String(v || "").replace(/[\r\n]+/g, " ").slice(0, n);
  console.warn(
    `🛟 Website error: ${clip(b.message, 200)} · page=${clip(b.url, 120)} · ua=${clip(req.get("user-agent"), 90)}` +
      (b.stack ? `\n   ${clip(b.stack, 300)}` : "")
  );
  res.status(204).end();
});

// app.use(cors({
//   origin: function(origin, callback){
//     if(!origin) return callback(null, true);
//     if(allowedOrigins.indexOf(origin) === -1){
//       return callback(new Error('CORS not allowed'), false);
//     }
//     return callback(null, true);
//   },
//   credentials: true
// }));

// admin api
app.use("/api/admin", adminRoutes);

// login/reg
app.use("/api/auth", authRoutes);

app.use("/api/banners", bannerRoutes);   // listen() er age, onno router er sathe

// routes
app.use("/api/products", productRoutes)

app.get("/api/products", (req, res) => {
  res.send("Ecommerce API running 🚀")
})
 
// delivery fee route
app.use("/api/deliveryfee", deliveryFeeRoutes);
app.get("/api/deliveryfee", (req, res) => {
  res.send("Ecommerce API running 🚀")
})

app.use("/api/meta", metaEventRoutes); // 📊 browser pixel event এর server কপি
// order route
app.use("/api/orders", orderRoutes);
app.use("/api/coupons", couponRoutes); // 🎟️ coupon
app.use("/api/abandoned-carts", abandonedCartRoutes); // 🛒 checkout এ নম্বর দিয়ে অর্ডার করেনি
app.use("/api/reports", reportRoutes); // 📊 sales report

// payments route
// app.use("/api", paymentRoutes);
app.use("/api/payment", bkashRoutes);


app.use("/api", dashboardRoutes);

// app.use("/api", uploadRoute);


app.use("/api", customerRoutes);

// loaction
app.use('/api', geoRoutes);


app.use("/api", addressRoutes);


// message api

app.use("/api/messages", messageRoutes);


// 🔒 সব error এক জায়গায় — ভুল file, বড় file, CORS ইত্যাদিতে server এর ভেতরের তথ্য বাইরে যাবে না
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.name === "MulterError") {
    const msg = err.code === "LIMIT_FILE_SIZE" ? "ছবি সর্বোচ্চ 5MB হতে পারবে" : "ছবি upload এ সমস্যা: " + err.code;
    return res.status(400).json({ message: msg });
  }
  if (err.message?.startsWith("CORS blocked")) {
    return res.status(403).json({ message: "Not allowed" });
  }
  if (err.type === "entity.too.large") {
    return res.status(413).json({ message: "Request অনেক বড়" });
  }
  const status = err.statusCode || err.status || 500;
  if (status >= 500) console.error("Server error:", err);
  res.status(status).json({ message: status >= 500 ? "Server error" : err.message });
});

const PORT = process.env.PORT || 5000

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
})
