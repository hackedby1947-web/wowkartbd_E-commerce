import React, { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import {
  CheckCircle,
  ShoppingBag,
  ArrowRight,
  Copy,
  CreditCard,
  ShieldCheck,
  Truck,
  Phone,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../api";
import { trackOrderSubmitted, setPixelUser } from "../utils/metaPixel";
import { saveMyOrder } from "../utils/myOrders";

const OrderSuccess = () => {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [order, setOrder] = useState(location.state?.order || null);
  const [loading, setLoading] = useState(!order);

  useEffect(() => {
    const fetchOrder = async () => {
      if (id && !order) {
        try {
          setLoading(true);
          const { data } = await api.get(`/api/orders/${id}`);
          setOrder(data);
        } catch (err) {
          console.error("Order fetch error:", err);
          setOrder(null);
          toast.error("অর্ডারটি খুঁজে পাওয়া যায়নি");
        } finally {
          setLoading(false);
        }
      } else {
        setLoading(false);
      }
    };
    fetchOrder();
  }, [id]);

  // Meta Pixel: OrderSubmitted (Purchase না — Purchase যায় admin confirm করলে, backend থেকে)
  useEffect(() => {
    if (order?._id) {
      // আগে customer এর তথ্য Pixel কে, তারপর event — যাতে event এর সাথে customer মিলে যায়
      (async () => {
        if (order.deliveryInfo) {
          await setPixelUser({
            phone: order.deliveryInfo.phoneNumber,
            name: order.deliveryInfo.fullName,
            city: order.deliveryInfo.city,
            userId: order.user && order.user !== "guest" ? order.user : undefined,
          });
        }
        trackOrderSubmitted(order);
      })();
      saveMyOrder(order); // পরে login ছাড়াই track করার জন্য এই device এ মনে রাখা
    }
  }, [order]);

  useEffect(() => {
    window.history.pushState(null, null, window.location.pathname);
    const handleBackButton = (event) => {
      event.preventDefault();
      navigate("/", { replace: true });
    };
    window.addEventListener("popstate", handleBackButton);
    return () => {
      window.removeEventListener("popstate", handleBackButton);
    };
  }, [navigate]);

  const copyOrderId = () => {
    if (order?._id) {
      navigator.clipboard.writeText(order._id);
      toast.success("আইডি কপি করা হয়েছে!");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FBF4EC] p-6">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-4 border-[#F3E6DA] border-t-[#FC6701] rounded-full animate-spin"></div>
          <p className="text-gray-500 font-medium animate-pulse">
            অর্ডার তথ্য লোড হচ্ছে...
          </p>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#FBF4EC]">
        <div className="text-center max-w-xs">
          <div className="bg-red-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
            <ShieldCheck size={32} className="text-red-500" />
          </div>
          <p className="text-[#022043] font-bold text-lg mb-2">দুঃখিত!</p>
          <p className="text-gray-500 text-sm mb-6">
            আপনার কাঙ্ক্ষিত অর্ডারটি খুঁজে পাওয়া যায়নি।
          </p>
          <button
            onClick={() => navigate("/")}
            className="w-full bg-[#022043] text-white py-3 rounded-xl font-semibold shadow-lg hover:bg-[#01122B] transition-colors"
          >
            হোমে ফিরে যান
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FBF4EC] flex items-start sm:items-center justify-center px-4 py-6 sm:py-12">
      <div className="max-w-md w-full bg-white rounded-3xl sm:rounded-[2.5rem] shadow-lg p-6 sm:p-8 text-center border border-[#F3E6DA] relative overflow-hidden">
        {/* Top accent bar */}
        <div
          className={`absolute top-0 left-0 w-full h-1.5 ${
            order.isPaid ? "bg-[#FC6701]" : "bg-green-500"
          }`}
        ></div>

        {/* Icon */}
        <div className="flex justify-center mt-4 mb-4">
          <div
            className={`${
              order.isPaid ? "bg-[#FC6701]/10" : "bg-green-50"
            } p-4 sm:p-5 rounded-full`}
          >
            {order.isPaid ? (
              <ShieldCheck
                size={56}
                className="text-[#FC6701] animate-pulse sm:w-16 sm:h-16"
              />
            ) : (
              <CheckCircle
                size={56}
                className="text-green-500 sm:w-16 sm:h-16"
              />
            )}
          </div>
        </div>

        <h2 className="text-2xl sm:text-3xl font-extrabold text-[#022043] mb-2">
          {order.isPaid ? "পেমেন্ট সফল!" : "অর্ডার সম্পন্ন!"}
        </h2>
        <p className="text-sm sm:text-base text-gray-500 mb-8 px-2 leading-relaxed">
          {order.isPaid
            ? "আপনার পেমেন্ট আমরা পেয়েছি। আপনার পার্সেলটি দ্রুত ডেলিভারি করার কাজ শুরু হয়েছে।"
            : "অর্ডারটি সফলভাবে গ্রহণ করা হয়েছে। শীঘ্রই আমাদের একজন প্রতিনিধি আপনার সাথে যোগাযোগ করবেন।"}
        </p>

        {/* Info Card */}
        <div className="bg-[#FBF4EC] rounded-2xl sm:rounded-3xl p-5 sm:p-6 mb-6 text-left border border-[#F3E6DA] space-y-4">
          <div className="flex justify-between items-center border-b border-[#F3E6DA] pb-3">
            <span className="text-gray-400 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider">
              অর্ডার আইডি
            </span>
            <button
              onClick={copyOrderId}
              aria-label="অর্ডার আইডি কপি করুন"
              className="flex items-center gap-1.5 text-[#022043] active:opacity-50 transition-opacity"
            >
              <span className="font-mono font-bold text-xs sm:text-sm">
                #{order._id?.slice(-8).toUpperCase()}
              </span>
              <Copy size={14} className="text-gray-400" />
            </button>
          </div>

          <div className="grid grid-cols-2">
            <div>
              <span className="text-gray-400 text-[10px] font-bold uppercase block mb-1">
                পেমেন্ট মেথড
              </span>
              <div
                className={`font-bold text-xs sm:text-sm flex items-center gap-1.5 ${
                  order.isPaid ? "text-[#FC6701]" : "text-[#022043]"
                }`}
              >
                {order.isPaid ? <CreditCard size={14} /> : <Truck size={14} />}
                {order.isPaid ? "Online Paid" : "Cash on Delivery"}
              </div>
            </div>
            <div className="text-right">
              <span className="text-gray-400 text-[10px] font-bold uppercase block mb-1">
                মোট পরিমাণ
              </span>
              <span className="text-[#FC6701] font-extrabold text-base sm:text-lg">
                ৳{order.totalAmount}
              </span>
            </div>
          </div>

          {!order.isPaid && (
            <div className="bg-[#FC6701]/10 p-3 rounded-xl border border-[#FC6701]/20">
              <p className="text-[10px] sm:text-[11px] text-[#022043] leading-snug">
                <span className="font-bold text-[#FC6701]">সতর্কতা:</span>{" "}
                ডেলিভারি ম্যানকে{" "}
                <span className="font-bold">৳{order.totalAmount}</span> বুঝিয়ে
                দিয়ে পণ্যটি গ্রহণ করুন।
              </p>
            </div>
          )}
        </div>

        {/* Track order */}
        <button
          onClick={() => {
            const qs = new URLSearchParams({ id: order._id.slice(-8).toUpperCase() });
            if (order.deliveryInfo?.phoneNumber) qs.set("phone", order.deliveryInfo.phoneNumber);
            navigate(`/track-order?${qs}`);
          }}
          className="w-full mb-3 bg-white border-2 border-[#FC6701] text-[#FC6701] py-3.5 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
        >
          <Truck size={18} />
          <span className="text-sm sm:text-base">অর্ডার ট্র্যাক করুন</span>
        </button>

        {/* CTA Button */}
        <button
          onClick={() => navigate("/")}
          className="w-full bg-[#FC6701] hover:bg-[#e05a00] text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all active:scale-[0.98] shadow-lg shadow-[#FC6701]/25"
        >
          <ShoppingBag size={18} />
          <span className="text-sm sm:text-base">আরও কেনাকাটা করুন</span>
          <ArrowRight size={18} />
        </button>

        {/* Help Footer */}
        <div className="pt-5 mt-2 border-t border-[#F3E6DA]">
          <div className="flex items-center justify-center gap-2 text-[11px] sm:text-xs text-gray-400 font-medium">
            <Phone size={12} className="text-[#FC6701]" />
            {import.meta.env.VITE_SUPPORT_PHONE || "+8801304895262"}
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderSuccess;