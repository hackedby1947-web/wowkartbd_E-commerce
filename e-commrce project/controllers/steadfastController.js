import Order from '../models/Order.js'; // .js এক্সটেনশন দিতে ভুলবেন না
import { changeOrderStatus } from '../services/orderLifecycle.js';

// Steadfast status → আমাদের status
// ⚠️ Steadfast এ "cancelled" মানে parcel courier এর হাতে যাওয়ার পর customer নেয়নি → product ফেরত আসছে = RETURNED
//    (ship এর আগে admin নিজে বাতিল করলে সেটা "cancelled")
const mapSteadfastStatus = (sfStatus) => {
    switch (sfStatus) {
        case "delivered":
        case "partial_delivered":
            return "delivered";
        case "cancelled":
            return "returned";
        case "pending":
        case "hold":
        case "in_review":
            return "shipped"; // courier এর কাছে আছে
        default:
            return null; // "*_approval_pending", "unknown" ইত্যাদি — Steadfast এখনো final করেনি, কিছু বদলাব না
    }
};

const FINAL = ["delivered", "cancelled", "returned"];

export const steadfastWebhook = async (req, res) => {
    let authHeader = req.headers.authorization;
    const rawSecret = process.env.WEBHOOK_SECRET_TOKEN || "";

    // যদি "Bearer " দিয়ে শুরু হয়, তবে শুধু টোকেন অংশটুকু আলাদা করে নিন
    if (authHeader && authHeader.startsWith("Bearer ")) {
        authHeader = authHeader.split(" ")[1];
    }

    if (!rawSecret || !authHeader || authHeader.trim() !== rawSecret.trim()) {
        console.warn("⚠️ Steadfast webhook unauthorized");
        return res.status(401).json({ status: "error", message: "Unauthorized access" });
    }

    try {
        const { notification_type, invoice, status } = req.body;
        console.log(`🟢 Webhook [${notification_type}] Received for Invoice: ${invoice} → ${status}`);

        if (notification_type === "delivery_status" && invoice && status) {
            const newStatus = mapSteadfastStatus(String(status).toLowerCase());
            const current = await Order.findById(invoice).select("status").lean().catch(() => null);

            // শেষ অবস্থা (delivered/cancelled/returned) থেকে দেরিতে আসা "pending" webhook যেন order কে পিছিয়ে না দেয়
            const goingBackwards = current && FINAL.includes(current.status) && newStatus === "shipped";

            if (current && newStatus && !goingBackwards) {
                // ✅ delivered / returned আলাদা ভাবে record হবে + Meta তে event যাবে
                const updatedOrder = await changeOrderStatus(invoice, newStatus, { source: "steadfast-webhook" });

                const io = req.app.get('socketio');
                if (io && updatedOrder) {
                    io.to("admins").emit("order-updated", updatedOrder);
                    console.log(`🔄 Socket: Order ${invoice} is now ${newStatus}`);
                }
            }
        }

        // স্টেডফাস্টকে সাকসেস জানানো (এটি না দিলে তারা বারবার রিকোয়েস্ট পাঠাবে)
        return res.status(200).json({
            status: "success",
            message: "Webhook received successfully."
        });

    } catch (error) {
        console.error("🔴 Webhook Error:", error);
        return res.status(500).json({ status: "error", message: "Internal server error" });
    }
};
