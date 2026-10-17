import SSLCommerzPayment from 'sslcommerz-lts';
import Order from '../models/Order.js';
import dotenv from 'dotenv'; // এটি যোগ করুন
dotenv.config();
// .env থেকে ডাটা নেওয়া
const store_id = process.env.STORE_ID;
const store_passwd = process.env.STORE_PASSWORD;
const is_live = process.env.IS_LIVE === 'true';
const BASE_URL = process.env.BASE_URL; // সার্ভার ইউআরএল
const FRONTEND_URL = process.env.FRONTEND_URL; // রিঅ্যাক্ট অ্যাপ ইউআরএল
console.log("Checking Store ID:", store_id);
export const initPayment = async (req, res) => {
    try {
        const { orderId } = req.params;
        const order = await Order.findById(orderId);

        if (!order) return res.status(404).json({ message: "Order not found" });

        const tran_id = order._id.toString(); 

        const data = {
    total_amount: order.totalAmount, // totalPrice এর বদলে totalAmount
    currency: 'BDT',
    tran_id: tran_id, 
    success_url: `${BASE_URL}/api/payment/success/${tran_id}`,
    fail_url: `${BASE_URL}/api/payment/fail/${tran_id}`,
    cancel_url: `${BASE_URL}/api/payment/cancel/${tran_id}`,
    ipn_url: `${BASE_URL}/api/payment/ipn`,
    shipping_method: 'Courier',
    product_name: 'RoyalCart Product',
    product_category: 'Clothing',
    product_profile: 'general',
    // আপনার ডাটাবেজ স্ট্রাকচার অনুযায়ী ম্যাপিং
    cus_name: order.deliveryInfo?.fullName || 'Guest Customer',
    cus_email: order.userEmail || 'customer@example.com',
    cus_add1: order.deliveryInfo?.address || 'Dhaka',
    cus_city: order.deliveryInfo?.city || 'Dhaka',
    cus_postcode: '1000',
    cus_country: 'Bangladesh',
    cus_phone: order.deliveryInfo?.phoneNumber || '01700000000',
    ship_name: order.deliveryInfo?.fullName || 'Guest Customer',
    ship_add1: order.deliveryInfo?.address || 'Dhaka',
    ship_city: order.deliveryInfo?.city || 'Dhaka',
    ship_state: order.deliveryInfo?.city || 'Dhaka',
    ship_postcode: 1000,
    ship_country: 'Bangladesh',
   };

      const sslcz = new SSLCommerzPayment(store_id, store_passwd, is_live);
        
        // ---- এই অংশটি আপডেট করা হয়েছে ----
        sslcz.init(data).then(apiResponse => {
            // এই কনসোল লগটি আপনার VS Code-এর টার্মিনালে চেক করুন
            console.log("Full SSL Response:", apiResponse); 

            if (apiResponse?.status === 'SUCCESS') {
                res.json({ url: apiResponse.GatewayPageURL });
            } else {
                res.status(400).json({ 
                    message: "SSLCommerz Session Failed",
                    failed_reason: apiResponse?.failedreason || "চেক টার্মিনাল ফর ডিটেইলস"
                });
            }
        });

     } catch (error) {
        res.status(500).json({ message: error.message });
    }
};


export const paymentSuccess = async (req, res) => {
    try {
        const { tran_id } = req.params;
        const payload = req.body; // SSLCommerz থেকে আসা ডাটা

        // ১. ডাটাবেজ আপডেট করুন
        const updatedOrder = await Order.findByIdAndUpdate(
            tran_id,
            { 
                // নতুন ফিল্ডগুলো এখানে আপডেট হবে
                paymentStatus: 'Paid',   
                isPaid: true,            // এখন এটি ডাটাবেজে সেভ হবে
                paidAt: new Date(),
                paymentMethod: payload.card_type || 'SSLCommerz',
                
                // আপনার আগের ডেলিভারি স্ট্যাটাস (status) এখানে হাত দেওয়ার দরকার নেই
                // সেটি 'pending' ই থাকবে।
                
                paymentDetails: {
                    bank_tran_id: payload.bank_tran_id,
                    card_issuer: payload.card_issuer,
                    val_id: payload.val_id
                }
            },
            { returnDocument: 'after' } // এটি দিলে আপডেট হওয়া নতুন ডাটাটি রিটার্ন করবে
        );

        if (!updatedOrder) {
            console.log("Order update failed - ID not found");
            return res.redirect(`${process.env.FRONTEND_URL}/payment-error`);
        }

        // ২. রিয়েল-টাইম আপডেট (অ্যাডমিন প্যানেলের জন্য)
        if (global.io) global.io.to("admins").emit("order-updated", updatedOrder);

        // ৩. ফ্রন্টএন্ডে রিডাইরেক্ট
        res.redirect(`${process.env.FRONTEND_URL}/order-success/${tran_id}`);

    } catch (error) {
        console.error("Payment Success Error:", error.message);
        res.redirect(`${process.env.FRONTEND_URL}/payment-error`);
    }
};

export const paymentFail = async (req, res) => {
    res.redirect(`${FRONTEND_URL}/payment-fail`);
};

export const paymentCancel = async (req, res) => {
    res.redirect(`${FRONTEND_URL}/payment-cancel`);
};

export const paymentIPN = async (req, res) => {
    const payload = req.body;
    if (payload.status === 'VALID') {
        await Order.findOneAndUpdate(
            { _id: payload.tran_id },
            { isPaid: true, paidAt: Date.now(), paymentStatus: 'Paid' }
        );
    }
    res.status(200).send("OK");
};