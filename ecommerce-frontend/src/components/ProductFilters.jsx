import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { SlidersHorizontal, X, Star } from "lucide-react";

// =====================================================================
// 🔎 Category page এর filter আর sort — সব বাছাই URL এ থাকে
// (back চাপলে বা link share করলে একই filter থাকে)
// =====================================================================

export const SORTS = [
  { value: "", label: "নতুন আগে" },
  { value: "price_asc", label: "দাম: কম থেকে বেশি" },
  { value: "price_desc", label: "দাম: বেশি থেকে কম" },
  { value: "popular", label: "বেশি বিক্রি" },
  { value: "rating", label: "রেটিং বেশি" },
  { value: "discount", label: "বেশি ছাড়" },
];

const discountOf = (p) => (p.oldprice > p.price ? (p.oldprice - p.price) / p.oldprice : 0);
const hasStock = (p) => (p.variants?.length ? p.variants.some((v) => v.stock > 0) : Boolean(p.inStock));

// দাম অনুযায়ী তাড়াতাড়ি বাছাই করার ঘর (product এর দাম দেখে বানানো)
const priceRanges = (max) => {
  const steps = max <= 1500 ? [300, 600, 1000] : max <= 4000 ? [500, 1000, 2000] : [1000, 2500, 5000];
  return [
    { min: 0, max: steps[0], label: `৳${steps[0]} এর নিচে` },
    { min: steps[0], max: steps[1], label: `৳${steps[0]} – ৳${steps[1]}` },
    { min: steps[1], max: steps[2], label: `৳${steps[1]} – ৳${steps[2]}` },
    { min: steps[2], max: null, label: `৳${steps[2]} এর বেশি` },
  ];
};

export function useProductFilters(products = []) {
  const [params, setParams] = useSearchParams();

  const f = {
    sort: params.get("sort") || "",
    min: params.get("min") ? Number(params.get("min")) : null,
    max: params.get("max") ? Number(params.get("max")) : null,
    stock: params.get("stock") === "1",
    free: params.get("free") === "1",
    deal: params.get("deal") === "1",
    rating: params.get("rating") ? Number(params.get("rating")) : null,
  };

  // অন্য param (যেমন category) রেখে শুধু filter বদলানো
  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => {
      if (v === null || v === undefined || v === "" || v === false) next.delete(k);
      else next.set(k, v === true ? "1" : String(v));
    });
    setParams(next, { replace: true });
  };

  const reset = () => update({ sort: null, min: null, max: null, stock: null, free: null, deal: null, rating: null });

  const result = useMemo(() => {
    let list = products.filter((p) => {
      if (f.min !== null && p.price < f.min) return false;
      if (f.max !== null && p.price > f.max) return false;
      if (f.stock && !hasStock(p)) return false;
      if (f.free && p.deliveryEnabled !== false) return false;
      if (f.deal && !(p.oldprice > p.price)) return false;
      if (f.rating && !(Number(p.rating || 0) >= f.rating && p.totalRatings > 0)) return false;
      return true;
    });

    const by = {
      price_asc: (a, b) => a.price - b.price,
      price_desc: (a, b) => b.price - a.price,
      popular: (a, b) => (b.totalSold || 0) - (a.totalSold || 0),
      rating: (a, b) => (b.rating || 0) - (a.rating || 0) || (b.totalRatings || 0) - (a.totalRatings || 0),
      discount: (a, b) => discountOf(b) - discountOf(a),
    }[f.sort];
    if (by) list = [...list].sort(by);
    // স্টক নেই এমন গুলো সবসময় শেষে
    return [...list.filter(hasStock), ...list.filter((p) => !hasStock(p))];
  }, [products, f.sort, f.min, f.max, f.stock, f.free, f.deal, f.rating]); // eslint-disable-line react-hooks/exhaustive-deps

  const activeCount =
    (f.min !== null || f.max !== null ? 1 : 0) + (f.stock ? 1 : 0) + (f.free ? 1 : 0) + (f.deal ? 1 : 0) + (f.rating ? 1 : 0);

  const maxPrice = Math.max(0, ...products.map((p) => p.price || 0));

  return { f, update, reset, result, activeCount, maxPrice, total: products.length };
}

// ---------------------------------------------------------------------
// Filter এর ঘরগুলো (desktop এ ডান পাশে, mobile এ নিচ থেকে sheet)
// ---------------------------------------------------------------------
function FilterBody({ f, update, reset, activeCount, maxPrice }) {
  // URL এর দাম বদলালে parent "key" বদলে এই অংশ নতুন করে বানায়, তাই এখানে sync লাগে না
  const [min, setMin] = useState(f.min ?? "");
  const [max, setMax] = useState(f.max ?? "");

  const applyPrice = () => {
    const a = min === "" ? null : Math.max(0, Number(min));
    const b = max === "" ? null : Math.max(0, Number(max));
    update(a !== null && b !== null && a > b ? { min: b, max: a } : { min: a, max: b });
  };

  const checkbox = (key, label) => (
    <label className="flex items-center gap-2.5 py-1.5 text-sm text-[#2A2622] cursor-pointer">
      <input
        type="checkbox"
        checked={f[key]}
        onChange={(e) => update({ [key]: e.target.checked })}
        className="w-4 h-4 accent-[#F26A1B]"
      />
      {label}
    </label>
  );

  return (
    <div className="space-y-5">
      {/* দাম */}
      <div>
        <p className="text-sm font-bold text-[#1B1B1B] mb-2">দাম</p>
        <div className="space-y-1.5 mb-3">
          {priceRanges(maxPrice).map((r) => {
            const active = f.min === (r.min || null) && f.max === r.max;
            return (
              <button
                key={r.label}
                type="button"
                onClick={() => update(active ? { min: null, max: null } : { min: r.min || null, max: r.max })}
                className={`w-full text-left px-3 py-2 rounded-lg text-sm border transition-colors ${
                  active ? "border-[#F26A1B] bg-[#F26A1B]/5 text-[#F26A1B] font-semibold" : "border-[#F3E6DA] text-[#2A2622] hover:border-[#F26A1B]/40"
                }`}
              >
                {r.label}
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-2">
          <input
            type="number"
            inputMode="numeric"
            min="0"
            value={min}
            onChange={(e) => setMin(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && applyPrice()}
            placeholder="সর্বনিম্ন"
            aria-label="সর্বনিম্ন দাম"
            className="w-full min-w-0 border border-[#F3E6DA] rounded-lg px-2.5 py-2 text-sm outline-none focus:border-[#F26A1B]"
          />
          <span className="text-[#8A8178]">–</span>
          <input
            type="number"
            inputMode="numeric"
            min="0"
            value={max}
            onChange={(e) => setMax(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && applyPrice()}
            placeholder="সর্বোচ্চ"
            aria-label="সর্বোচ্চ দাম"
            className="w-full min-w-0 border border-[#F3E6DA] rounded-lg px-2.5 py-2 text-sm outline-none focus:border-[#F26A1B]"
          />
          <button
            type="button"
            onClick={applyPrice}
            className="shrink-0 px-3 py-2 rounded-lg bg-[#1B1B1B] text-white text-sm font-semibold"
          >
            OK
          </button>
        </div>
      </div>

      {/* অন্যান্য */}
      <div>
        <p className="text-sm font-bold text-[#1B1B1B] mb-1">অন্যান্য</p>
        {checkbox("stock", "শুধু stock আছে")}
        {checkbox("deal", "ছাড় আছে")}
        {checkbox("free", "ফ্রি ডেলিভারি")}
      </div>

      {/* রেটিং */}
      <div>
        <p className="text-sm font-bold text-[#1B1B1B] mb-2">রেটিং</p>
        <div className="flex gap-2">
          {[4, 3].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => update({ rating: f.rating === r ? null : r })}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-lg border text-sm ${
                f.rating === r ? "border-[#F26A1B] bg-[#F26A1B]/5 text-[#F26A1B] font-semibold" : "border-[#F3E6DA] text-[#2A2622]"
              }`}
            >
              <Star size={14} className="fill-[#F26A1B] text-[#F26A1B]" /> {r}+
            </button>
          ))}
        </div>
      </div>

      {activeCount > 0 && (
        <button type="button" onClick={reset} className="text-sm font-semibold text-[#F26A1B] hover:underline">
          সব filter মুছুন
        </button>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------
// উপরের toolbar (কতগুলো পণ্য + sort + mobile এ Filter বোতাম)
// ---------------------------------------------------------------------
export function FilterToolbar({ state }) {
  const { f, update, result, total, activeCount } = state;
  const [open, setOpen] = useState(false);

  // sheet খোলা থাকলে পেছনের page scroll হবে না
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  return (
    <>
      <div className="flex items-center justify-between gap-2 mb-4">
        <p className="text-sm text-[#8A8178]">
          {result.length === total ? `${total}টি পণ্য` : `${total}টির মধ্যে ${result.length}টি`}
        </p>
        <div className="flex items-center gap-2">
          <select
            value={f.sort}
            onChange={(e) => update({ sort: e.target.value })}
            aria-label="সাজান"
            className="border border-[#F3E6DA] bg-white rounded-lg px-2.5 py-2 text-sm text-[#2A2622] outline-none focus:border-[#F26A1B]"
          >
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="lg:hidden relative flex items-center gap-1.5 border border-[#F3E6DA] bg-white rounded-lg px-3 py-2 text-sm font-semibold text-[#2A2622]"
          >
            <SlidersHorizontal size={16} /> Filter
            {activeCount > 0 && (
              <span className="min-w-5 h-5 px-1 rounded-full bg-[#F26A1B] text-white text-[11px] flex items-center justify-center">
                {activeCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Mobile: নিচ থেকে sheet */}
      {open && (
        <div className="fixed inset-0 z-[70] lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 max-h-[85vh] bg-white rounded-t-3xl flex flex-col">
            <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-[#F3E6DA]">
              <p className="text-base font-bold text-[#1B1B1B]">Filter</p>
              <button type="button" onClick={() => setOpen(false)} aria-label="বন্ধ করুন" className="p-1.5 rounded-full hover:bg-gray-100">
                <X size={20} />
              </button>
            </div>
            <div className="overflow-y-auto px-5 py-4">
              <FilterBody key={`${state.f.min}-${state.f.max}`} {...state} />
            </div>
            <div className="p-4 border-t border-[#F3E6DA]">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="w-full py-3 rounded-xl bg-[#F26A1B] text-white font-bold"
              >
                {result.length}টি পণ্য দেখুন
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// Desktop: ডান পাশের filter
export function FilterSidebar({ state }) {
  return (
    <aside className="hidden lg:block">
      <div className="sticky top-28 bg-white rounded-2xl border border-[#F3E6DA] p-5">
        <p className="flex items-center gap-2 text-base font-bold text-[#1B1B1B] mb-4">
          <SlidersHorizontal size={17} /> Filter
        </p>
        <FilterBody key={`${state.f.min}-${state.f.max}`} {...state} />
      </div>
    </aside>
  );
}
