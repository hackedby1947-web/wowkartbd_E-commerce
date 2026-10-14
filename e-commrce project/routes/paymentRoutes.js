import express from 'express';
import { 
    initPayment, 
    paymentSuccess, 
    paymentFail, 
    paymentCancel,
    paymentIPN // নতুন যোগ করা হয়েছে
} from '../controllers/paymentController.js';

const router = express.Router();

/**
 * @route   GET /api/payment/init/:orderId
 * @desc    পেমেন্ট সেশন শুরু করা এবং গেটওয়ে ইউআরএল তৈরি করা
 */
router.get('/payment/init/:orderId', initPayment);

/**
 * @route   POST /api/payment/success/:tran_id
 * @desc    পেমেন্ট সফল হলে SSLCommerz এখানে ডাটা পাঠাবে
 */
router.post('/payment/success/:tran_id', paymentSuccess);

/**
 * @route   POST /api/payment/fail/:tran_id
 * @desc    পেমেন্ট ফেইল করলে এখানে ডাটা পাঠাবে
 */
router.post('/payment/fail/:tran_id', paymentFail);

/**
 * @route   POST /api/payment/cancel/:tran_id
 * @desc    ইউজার পেমেন্ট ক্যানসেল করলে এখানে আসবে
 */
router.post('/payment/cancel/:tran_id', paymentCancel);

/**
 * @route   POST /api/payment/ipn
 * @desc    ইনস্ট্যান্ট পেমেন্ট নোটিফিকেশন (ব্যাকগ্রাউন্ড ভেরিফিকেশন)
 */
router.post('/payment/ipn', paymentIPN);

export default router;