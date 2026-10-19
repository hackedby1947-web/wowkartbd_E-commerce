// Order এর ধাপগুলো কখন হয়েছে + Meta (Facebook) তে কোন event গেছে — admin দেখে নিশ্চিত হতে পারবে
const STEPS = [
  { key: "createdAt", label: "Submitted" },
  { key: "confirmedAt", label: "Confirmed" },
  { key: "deliveredAt", label: "Delivered" },
  { key: "cancelledAt", label: "Cancelled" },
  { key: "returnedAt", label: "Returned" },
];

const EVENT_LABEL = {
  OrderSubmitted: "Order Submitted",
  Purchase: "Purchase (Confirmed sale)",
  OrderDelivered: "Delivered",
  OrderCancelled: "Cancelled",
  OrderReturned: "Returned",
};

const fmt = (d) =>
  new Date(d).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

export default function MetaTrackingInfo({ order }) {
  const steps = STEPS.filter((s) => order[s.key]);
  const events = order.metaEvents || [];

  return (
    <div className="mt-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div className="bg-white p-4 rounded-2xl border border-slate-100">
        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-3">Order Timeline</p>
        <div className="flex flex-wrap gap-2">
          {steps.map((s) => (
            <span key={s.key} className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-100 text-[11px] font-semibold text-slate-600">
              {s.label}: {fmt(order[s.key])}
            </span>
          ))}
        </div>

        {/* 🎟️ Coupon */}
        {order.coupon?.code && (
          <p className="mt-3 text-xs text-slate-600">
            Coupon: <span className="font-bold text-emerald-700">{order.coupon.code}</span> · ছাড় ৳{order.discount || order.coupon.discount}
            {order.coupon.released && <span className="text-slate-400"> (cancel/return এ ফেরত)</span>}
          </p>
        )}

        {/* 📱 SMS */}
        {order.smsLog?.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {order.smsLog.map((l, i) => (
              <span
                key={i}
                title={l.error || fmt(l.at)}
                className={`px-2 py-0.5 rounded-md border text-[10px] font-semibold ${
                  l.ok ? "bg-sky-50 border-sky-100 text-sky-700" : "bg-red-50 border-red-100 text-red-600"
                }`}
              >
                SMS {l.ok ? "✓" : "✕"} {{ placed: "অর্ডার পেয়েছি", confirmed: "কনফার্ম", delivered: "ডেলিভারি" }[l.event] || l.event}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white p-4 rounded-2xl border border-slate-100">
        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-3">Meta (Facebook) Events</p>
        {events.length === 0 ? (
          <p className="text-xs text-slate-400">এখনো কোনো event যায়নি (Meta setup না থাকলে এখানে কিছু দেখাবে না)</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {events.map((e, i) => (
              <span
                key={i}
                title={e.error || `Sent ${fmt(e.sentAt)}`}
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold ${
                  e.ok ? "bg-emerald-50 border-emerald-100 text-emerald-700" : "bg-red-50 border-red-100 text-red-600"
                }`}
              >
                {e.ok ? "✓" : "✕"} {EVENT_LABEL[e.name] || e.name}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
