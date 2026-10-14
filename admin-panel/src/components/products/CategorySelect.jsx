import { useEffect, useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import api from "../../api";

// প্রিসেট ক্যাটাগরি — এখানে নতুন কিছু যোগ করতে চাইলে শুধু এই লিস্টে নাম বসান
export const PRESET_CATEGORIES = ["Speakers", "Watch", "Mobile", "Headphone", "Cooker"];
const OTHER = "__other__";

const dedupe = (list) => {
  const seen = new Set();
  return list.filter((c) => {
    const k = c.trim().toLowerCase();
    if (!k || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
};

/**
 * value    : চূড়ান্ত ক্যাটাগরি নাম (string)
 * onChange : (finalName: string) => void
 * "Other" সিলেক্ট করলে নিচে নাম লেখার ঘর আসে; যা লিখবেন সেটাই ক্যাটাগরির নাম হবে
 * আগে আপলোড করা ক্যাটাগরিগুলোও (DB থেকে) ড্রপডাউনে নিজে থেকে আসে
 */
export default function CategorySelect({
  value,
  onChange,
  selectClass = "w-full bg-gray-50/80 border border-gray-200 focus:border-indigo-500 focus:bg-white rounded-xl px-3 py-2 text-sm outline-none transition-all appearance-none cursor-pointer font-medium text-gray-700",
  inputClass = "w-full mt-2 bg-white border border-indigo-300 focus:border-indigo-500 rounded-xl px-3 py-2 text-sm outline-none font-medium text-gray-800",
}) {
  const [existing, setExisting] = useState([]);
  const [isOther, setIsOther] = useState(false);

  useEffect(() => {
    api
      .get("/api/products/categories", { params: { all: true } })
      .then((res) => setExisting((res.data || []).map((c) => c.name)))
      .catch(() => {}); // fail হলে শুধু প্রিসেট দেখাবে
  }, []);

  const options = useMemo(() => {
    const extra = dedupe([...existing, ...(value && !isOther ? [value] : [])]).filter(
      (c) => !PRESET_CATEGORIES.some((p) => p.toLowerCase() === c.toLowerCase())
    );
    return [...PRESET_CATEGORIES, ...extra.sort((a, b) => a.localeCompare(b))];
  }, [existing, value, isOther]);

  // Other এ লেখা নাম আগে থেকেই থাকলে (বা submit এর পর reset হলে) ড্রপডাউনে ফিরে যাবে
  useEffect(() => {
    if (isOther && value && options.some((o) => o.toLowerCase() === value.trim().toLowerCase())) {
      setIsOther(false);
    }
  }, [isOther, value, options]);

  const handleSelect = (e) => {
    const v = e.target.value;
    if (v === OTHER) {
      setIsOther(true);
      onChange("");
    } else {
      setIsOther(false);
      onChange(v);
    }
  };

  // select এ কোন option দেখাবে — match করার সময় case ignore করা হয়
  const matched = options.find((o) => o.toLowerCase() === (value || "").toLowerCase());
  const selectValue = isOther ? OTHER : matched || "";

  return (
    <div>
      <div className="relative">
        <select value={selectValue} onChange={handleSelect} className={selectClass}>
          {!isOther && !matched && (
            <option value="" disabled>
              Select category
            </option>
          )}
          {options.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
          <option value={OTHER}>Other (নতুন ক্যাটাগরি লিখুন)</option>
        </select>
        <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
          <ChevronDown size={14} />
        </div>
      </div>

      {isOther && (
        <input
          autoFocus
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="নতুন ক্যাটাগরির নাম, যেমন: Trimmer"
          className={inputClass}
        />
      )}
    </div>
  );
}
