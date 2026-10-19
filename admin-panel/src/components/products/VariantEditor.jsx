import { Plus, Trash2 } from "lucide-react";

// 🎛️ Size / মডেল অনুযায়ী আলাদা দাম ও stock
// variant থাকলে product এর দাম = সবচেয়ে কম দাম, stock = সব variant এর যোগফল (server নিজে হিসাব করে)
export default function VariantEditor({ variants = [], onChange, variantLabel = "", onLabelChange }) {
  const update = (i, key, value) => onChange(variants.map((v, j) => (j === i ? { ...v, [key]: value } : v)));
  const add = () => onChange([...variants, { label: "", price: "", oldprice: "", costPrice: "", stock: "" }]);
  const remove = (i) => onChange(variants.filter((_, j) => j !== i));

  const cell = "w-full border border-gray-200 rounded-lg px-2 py-1.5 text-sm outline-none focus:border-indigo-500 bg-white";

  return (
    <div className="border border-gray-200 rounded-xl p-3 bg-gray-50/40">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div>
          <p className="text-[11px] font-semibold text-gray-600">Size / Variant (ঐচ্ছিক)</p>
          <p className="text-[10px] text-gray-400">আলাদা দাম বা stock থাকলে যোগ করুন। না থাকলে খালি রাখুন।</p>
        </div>
        {variants.length > 0 && (
          <input
            value={variantLabel}
            onChange={(e) => onLabelChange(e.target.value)}
            placeholder="নাম: Size / মডেল"
            maxLength={30}
            className="w-36 border border-gray-200 rounded-lg px-2 py-1.5 text-xs outline-none focus:border-indigo-500 bg-white"
          />
        )}
      </div>

      {variants.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-xs min-w-[520px]">
            <thead>
              <tr className="text-left text-gray-500">
                <th className="py-1 pr-2 font-semibold">Size/মডেল *</th>
                <th className="py-1 pr-2 font-semibold">দাম *</th>
                <th className="py-1 pr-2 font-semibold">আগের দাম</th>
                <th className="py-1 pr-2 font-semibold">কেনা দাম</th>
                <th className="py-1 pr-2 font-semibold">Stock *</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {variants.map((v, i) => (
                <tr key={v._id || i}>
                  <td className="py-1 pr-2">
                    <input value={v.label} onChange={(e) => update(i, "label", e.target.value)} placeholder="18 cm" className={cell} />
                  </td>
                  <td className="py-1 pr-2">
                    <input type="number" min="0" value={v.price} onChange={(e) => update(i, "price", e.target.value)} className={cell} />
                  </td>
                  <td className="py-1 pr-2">
                    <input type="number" min="0" value={v.oldprice ?? ""} onChange={(e) => update(i, "oldprice", e.target.value)} className={cell} />
                  </td>
                  <td className="py-1 pr-2">
                    <input type="number" min="0" value={v.costPrice ?? ""} onChange={(e) => update(i, "costPrice", e.target.value)} placeholder="product এর" className={cell} />
                  </td>
                  <td className="py-1 pr-2">
                    <input type="number" min="0" step="1" value={v.stock} onChange={(e) => update(i, "stock", e.target.value)} className={cell} />
                  </td>
                  <td className="py-1">
                    <button type="button" onClick={() => remove(i)} aria-label="Remove variant" className="p-1.5 text-gray-400 hover:text-red-500">
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <button
        type="button"
        onClick={add}
        className="mt-2 flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
      >
        <Plus size={14} /> Variant যোগ করুন
      </button>
    </div>
  );
}

// form এর variants → server এ পাঠানোর মতো (খালি লাইন বাদ)
export const cleanVariants = (variants = []) =>
  variants
    .filter((v) => String(v.label || "").trim() && v.price !== "" && v.price !== undefined)
    .map((v) => ({
      ...(v._id ? { _id: v._id } : {}),
      label: String(v.label).trim(),
      price: Number(v.price),
      oldprice: v.oldprice === "" || v.oldprice == null ? undefined : Number(v.oldprice),
      costPrice: v.costPrice === "" || v.costPrice == null ? undefined : Number(v.costPrice),
      stock: Math.max(0, Math.floor(Number(v.stock) || 0)),
    }));
