import { ShieldCheck, Loader2 } from "lucide-react";
import CourierHistory, { useCourierCheck } from "./CourierHistory";
import { printInvoices } from "../../utils/printInvoice";

// Order খুললে: [🛡️ Fraud Check] [🧾 Invoice Print] — নিচে fraud check এর ফলাফল
export default function OrderActions({ order }) {
  const check = useCourierCheck(order.deliveryInfo?.phoneNumber);

  return (
    <>
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <button
          type="button"
          onClick={() => check.load(false)}
          disabled={check.loading || !order.deliveryInfo?.phoneNumber}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-60"
        >
          {check.loading ? <Loader2 size={16} className="animate-spin" /> : <ShieldCheck size={16} />}
          {check.loading ? "Checking..." : "Fraud Check"}
        </button>
        <button
          type="button"
          onClick={() => printInvoices(order)}
          className="px-4 py-2 rounded-xl bg-slate-800 text-white text-sm font-semibold hover:bg-slate-900"
        >
          🧾 Invoice Print
        </button>
      </div>
      <CourierHistory check={check} />
    </>
  );
}
