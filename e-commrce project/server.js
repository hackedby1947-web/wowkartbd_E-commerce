import express from "express"
import cors from "cors"
import dotenv from "dotenv"
dotenv.config()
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


  






const app = express()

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

io.on("connection", (socket) => {
  console.log("Admin connected:", socket.id);

   socket.on("joinChat", (userId) => {
    socket.join(userId); // user-specific room
  });

  socket.on("disconnect", () => {
    console.log("Admin disconnected");
  });
});

// database
connectDB()

// app.use(cors({ origin: "http://localhost:5173", credentials: true }));
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:5174',
  'https://www.royalcartx.com', // এই নতুন ভার্সেল লিঙ্কটি দিন
  'https://admincartx.royalcartx.com',
  
  

];


const corsOptions = {
  origin: function (origin, callback) {

    console.log("Origin:", origin); // debug

    // ✅ allow no-origin OR null-origin requests
    if (!origin || origin === 'null') {
      return callback(null, true);
    }

    // ✅ your frontend
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    // ✅ trusted external (SSLCommerz)
    const trustedExternal = ['sslcommerz.com'];

    if (trustedExternal.some(domain => origin.includes(domain))) {
      return callback(null, true);
    }

    // ❌ block others
    return callback(new Error(`CORS blocked for origin: ${origin}`));
  },

  credentials: true
};


app.use(cors(corsOptions));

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

// order route
app.use("/api/orders", orderRoutes);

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


const PORT = process.env.PORT || 5000

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
})
