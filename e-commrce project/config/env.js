// ⚠️ এই file টা server.js এর একদম প্রথম import।
// ES module এ সব import আগে চলে, তাই server.js এর ভেতরে dotenv.config() লিখলে
// অন্য file গুলো (যেমন authController) .env load হওয়ার আগেই process.env পড়ে ফেলত।
import dotenv from "dotenv";
dotenv.config({ quiet: true }); // শুধু এখানে একবার — বাকি file এ আবার লাগে না
