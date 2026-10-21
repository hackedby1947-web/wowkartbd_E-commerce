import { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { PackageSearch, Check, X, Truck, ExternalLink, Loader2, RotateCcw } from "lucide-react";
import api from "../api";
import { thumbImage } from "../utils/imageOptimizer";
import { getMyOrders } from "../utils/myOrders";
import { cleanPhone } from "../utils/phone";
import useSeo from "../hooks/useSeo";

const fmt = (d) =>
  d ? new Date(d).toLocaleDateString("bn-BD", { day: "numeric", month: "long", hour: "numeric", minute: "2-digit" }) : null;

// Order এর ধাপ — কোনটা হয়েছে, কোনটা বাকি
const buildSteps = (o) => {
  const reached = {
    pending: true,
    confirmed: ["processing", "shipped", "delivered"].includes(o.status) || Boolean(o.confirmedAt),
    shipped: ["shipped", "delivered"].includes(o.status) || Boolean(o.trackingCode),
    delivered: o.status === "delivered",
  };
  return [
    { key: "pending", label: "অর্ডার পেয়েছি", date: o.createdAt, done: reached.pending },
    { key: "confirmed", label: "কনফার্ম হয়েছে", date: o.confirmedAt, done: reached.confirmed },
    { key: "shipped", label: "কুরিয়ারে পাঠানো হয়েছে", date: null, done: reached.shipped },
    { key: "delivered", label: "ডেলিভারি হয়েছে", date: o.deliveredAt, done: reached.delivered },
  ];
};

export default function TrackOrder() {
  useSeo({ title: "অর্ডার ট্র্যাক", noindex: false });
  const [params] = useSearchParams();
  const [orderId, setOrderId] = useState(params.get("id") || "");
  const [phone, setPhone] = useState(params.get("phone") || "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [order, setOrder] = useState(null);
  const [saved] = useState(getMyOrders);

  const search = async (e, override) => {
    e?.preventDefault();
    if (loading) return;
    setError("");

    const id = (override?.id ?? orderId).trim().replace(/^#/, "");
    const ph = cleanPhone(override?.phone ?? phone);
    if (!id) return setError("Order ID দিন");
    if (!/^01[3-9]\d{8}$/.test(ph.replace(/\D/g, "").replace(/^88/, ""))) return setError("সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন");

    setLoading(true);
    try {
      const { data } = await api.post("/api/orders/track", { orderId: id, phone: ph });
      setOrder(data);
    } catch (err) {
      setOrder(null);
      setError(err.response?.data?.message || "কিছু একটা সমস্যা হয়েছে, আবার চেষ্টা করুন");
    } finally {
      setLoading(false);
    }
  };

  // Link এ id আর phone থাকলে সাথে সাথে খুঁজবে (যেমন Order success page থেকে)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- link এ id আর phone থাকলে একবার খোঁজা ইচ্ছাকৃত
    if (params.get("id") && params.get("phone")) search();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const closed = order && ["cancelled", "returned"].includes(order.status);

  return (
    <div className="min-h-screen bg-[#FBF4EC] px-3 py-6 md:py-10">
      <div className="max-w-2xl mx-auto space-y-4">
        {/* Search */}
        <form onSubmit={search} className="bg-white rounded-2xl md:rounded-3xl border border-[#F3E6DA] p-5 md:p-7">
          <div className="flex items-center gap-3 mb-4">
            <span className="w-11 h-11 rounded-full bg-[#FC6701]/10 text-[#FC6701] flex items-center justify-center">
              <PackageSearch size={22} />
            </span>
            <div>
              <h1 className="text-lg md:text-xl font-bold text-[#022043]">অর্ডার ট্র্যাক করুন</h1>
              <p className="text-xs text-gray-500">Order ID আর যে নম্বর দিয়ে অর্ডার করেছেন সেটা দিন</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="track-id" className="text-xs font-semibold text-gray-600 mb-1 block">Order ID</label>
              <input
                id="track-id"
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
                placeholder="যেমন: #6AD329D5"
                autoComplete="off"
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm uppercase outline-none focus:border-[#FC6701]"
              />
            </div>
            <div>
              <label htmlFor="track-phone" className="text-xs font-semibold text-gray-600 mb-1 block">মোবাইল নম্বর</label>
              <input
                id="track-phone"
                value={phone}
                onChange={(e) => setPhone(cleanPhone(e.target.value))}
                placeholder="01XXXXXXXXX"
                inputMode="tel"
                autoComplete="tel"
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-[#FC6701]"
              />
            </div>
          </div>

          {error && <p className="mt-3 text-sm text-red-600 bg-red-50 rounded-xl px-3 py-2">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="mt-4 w-full flex items-center justify-center gap-2 bg-[#FC6701] hover:bg-[#e05a00] disabled:opacity-60 text-white font-bold py-3 rounded-xl transition-colors"
          >
            {loading && <Loader2 size={18} className="animate-spin" />}
            {loading ? "খোঁজা হচ্ছে..." : "অর্ডার দেখুন"}
          </button>

          <p className="text-[11px] text-gray-400 mt-3 text-center">
            Order ID অর্ডার করার পর SMS এ আর অর্ডার সফল পেজে পাবেন।
          </p>
        </form>

        {/* এই device থেকে করা অর্ডার — এক click এ দেখা */}
        {saved.length > 0 && (
          <div className="bg-white rounded-2xl md:rounded-3xl border border-[#F3E6DA] p-4 md:p-5">
            <p className="text-sm font-bold text-[#022043] mb-3">আপনার আগের অর্ডার</p>
            <div className="flex flex-wrap gap-2">
              {saved.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => {
                    setOrderId(o.id);
                    setPhone(o.phone);
                    search(null, o);
                  }}
                  className={`text-left px-3 py-2 rounded-xl border text-xs transition-colors ${
                    order?.id === o.id ? "border-[#FC6701] bg-[#FC6701]/5" : "border-[#F3E6DA] hover:border-[#FC6701]/50"
                  }`}
                >
                  <span className="block font-bold text-[#022043]">#{o.id}</span>
                  <span className="text-gray-500">
                    {o.total ? `৳${o.total} · ` : ""}
                    {new Date(o.at).toLocaleDateString("en-GB")}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Result */}
        {order && (
          <div className="bg-white rounded-2xl md:rounded-3xl border border-[#F3E6DA] p-5 md:p-7">
            <div className="flex items-start justify-between gap-3 mb-5">
              <div>
                <p className="text-xs text-gray-500">অর্ডার</p>
                <p className="text-lg font-bold text-[#022043]">#{order.id}</p>
                <p className="text-xs text-gray-500 mt-0.5">
                  {order.customerName} · {order.city}
                </p>
              </div>
              <span
                className={`text-xs font-bold px-3 py-1 rounded-full ${
                  order.status === "delivered"
                    ? "bg-green-50 text-green-700"
                    : closed
                    ? "bg-red-50 text-red-600"
                    : "bg-[#FC6701]/10 text-[#FC6701]"
                }`}
              >
                {{
                  pending: "কনফার্মের অপেক্ষায়",
                  processing: "কনফার্ম হয়েছে",
                  shipped: "কুরিয়ারে আছে",
                  delivered: "ডেলিভারি হয়েছে",
                  cancelled: "বাতিল হয়েছে",
                  returned: "ফেরত গেছে",
                }[order.status] || order.status}
              </span>
            </div>

            {/* Timeline */}
            {closed ? (
              <div className="flex items-center gap-3 bg-red-50 rounded-xl p-4">
                {order.status === "returned" ? <RotateCcw className="text-red-500" size={20} /> : <X className="text-red-500" size={20} />}
                <div>
                  <p className="text-sm font-semibold text-red-700">
                    {order.status === "returned" ? "অর্ডারটি ফেরত গেছে" : "অর্ডারটি বাতিল হয়েছে"}
                  </p>
                  <p className="text-xs text-red-600/80">{fmt(order.cancelledAt || order.returnedAt)}</p>
                </div>
              </div>
            ) : (
              <ol className="relative">
                {buildSteps(order).map((s, i, arr) => (
                  <li key={s.key} className="flex gap-3 pb-5 last:pb-0 relative">
                    {i < arr.length - 1 && (
                      <span
                        className={`absolute left-[13px] top-7 bottom-0 w-0.5 ${arr[i + 1].done ? "bg-[#FC6701]" : "bg-gray-200"}`}
                      />
                    )}
                    <span
                      className={`relative z-10 w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                        s.done ? "bg-[#FC6701] text-white" : "bg-gray-100 text-gray-300"
                      }`}
                    >
                      {s.key === "shipped" ? <Truck size={14} /> : <Check size={14} strokeWidth={3} />}
                    </span>
                    <div className="pt-0.5">
                      <p className={`text-sm font-semibold ${s.done ? "text-[#022043]" : "text-gray-400"}`}>{s.label}</p>
                      {s.done && s.date && <p className="text-xs text-gray-500">{fmt(s.date)}</p>}
                    </div>
                  </li>
                ))}
              </ol>
            )}

            {order.courierTrackingUrl && !closed && (
              <a
                href={order.courierTrackingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 flex items-center justify-between gap-2 bg-[#FBF4EC] rounded-xl px-4 py-3 text-sm"
              >
                <span>
                  <span className="text-gray-500">কুরিয়ার ট্র্যাকিং: </span>
                  <span className="font-bold text-[#022043]">{order.trackingCode}</span>
                </span>
                <span className="flex items-center gap-1 text-[#FC6701] font-semibold">
                  Steadfast <ExternalLink size={14} />
                </span>
              </a>
            )}

            {/* Items */}
            <div className="mt-5 pt-5 border-t border-[#F3E6DA] space-y-3">
              {order.items.map((it, i) => (
                <Link key={i} to={`/product/${it.productId}`} className="flex items-center gap-3">
                  <img
                    src={thumbImage(it.image)}
                    alt=""
                    className="w-12 h-12 rounded-lg object-contain bg-[#FBF4EC] shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-gray-800 truncate">{it.title}</p>
                    <p className="text-xs text-gray-500">
                      {it.quantity} × ৳{it.price}
                      {it.selectedColor ? ` · ${it.selectedColor}` : ""}
                    </p>
                  </div>
                </Link>
              ))}
            </div>

            {/* Totals */}
            <div className="mt-5 pt-4 border-t border-[#F3E6DA] space-y-1.5 text-sm">
              <div className="flex justify-between text-gray-600">
                <span>Product</span>
                <span>৳{order.subtotal}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>ডেলিভারি চার্জ</span>
                <span>{order.deliveryFee ? `৳${order.deliveryFee}` : "ফ্রি"}</span>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between text-green-700">
                  <span>Coupon ছাড়</span>
                  <span>-৳{order.discount}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-[#022043] pt-1.5">
                <span>{order.isPaid ? "মোট (পরিশোধিত)" : "মোট (ডেলিভারিতে দিতে হবে)"}</span>
                <span className="text-[#FC6701]">৳{order.totalAmount}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
