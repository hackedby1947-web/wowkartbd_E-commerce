import Order from '../models/Order.js'; // .js এক্সটেনশন দিতে ভুলবেন না


export const steadfastWebhook = async (req, res) => {
    let authHeader = req.headers.authorization;
    const rawSecret = process.env.WEBHOOK_SECRET_TOKEN; 

    // যদি "Bearer " দিয়ে শুরু হয়, তবে শুধু টোকেন অংশটুকু আলাদা করে নিন
    if (authHeader && authHeader.startsWith("Bearer ")) {
        authHeader = authHeader.split(" ")[1];
    }


    // এখন দুইটা টোকেন তুলনা করুন ( trim ব্যবহার করুন যাতে বাড়তি স্পেস সমস্যা না করে)
    if (!authHeader || authHeader.trim() !== rawSecret.trim()) {
        console.warn("⚠️ Unauthorized. Received:", authHeader, "Expected:", rawSecret);
        return res.status(401).json({ status: "error", message: "Unauthorized access" });
    }

    try {
    const { notification_type, invoice, status } = req.body;
    console.log(`🟢 Webhook [${notification_type}] Received for Invoice: ${invoice}`);

    // শুধুমাত্র ডেলিভারি স্ট্যাটাস চেঞ্জ হলে আমরা ডাটাবেজ আপডেট করবো
    if (notification_type === "delivery_status") {
        let newStatus;
        const sfStatus = status.toLowerCase();

        // স্টেডফাস্ট ডক অনুযায়ী নিখুঁত ম্যাপিং
        switch (sfStatus) {
            case "delivered":
            case "partial_delivered":
                newStatus = "delivered";
                break;
            case "cancelled":
                newStatus = "cancelled";
                break;
            case "pending":
                newStatus = "shipped"; // স্টেডফাস্টে পেন্ডিং মানে কুরিয়ারে আছে, আমাদের প্যানেলে Shipped দেখানোই ভালো
                break;
            default:
                newStatus = "shipped";
        }

        // ডাটাবেজ আপডেট
        const updatedOrder = await Order.findOneAndUpdate(
            { _id: invoice }, // স্টেডফাস্টের 'invoice' ফিল্ডে আপনার MongoDB ID থাকে
            { status: newStatus },
            { returnDocument: 'after' }
        );

        if (updatedOrder) {
            const io = req.app.get('socketio');
            if (io) {
                io.emit("order-updated", updatedOrder);
                console.log(`🔄 Socket: Order ${invoice} is now ${newStatus}`);
            }
        }
    }
    

    // স্টেডফাস্টকে সাকসেস জানানো (এটি না দিলে তারা বারবার রিকোয়েস্ট পাঠাবে)
    return res.status(200).json({
        status: "success",
        message: "Webhook received successfully."
    });

    } catch (error) {
        console.error("🔴 Webhook Error:", error);
        return res.status(500).json({ status: "error", message: "Internal server error" });
    }
};