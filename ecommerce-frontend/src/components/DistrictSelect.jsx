import { useEffect, useMemo, useRef, useState } from "react";
import { Search, ChevronDown, X, MapPin } from "lucide-react";

// 🔎 জেলা খুঁজে বাছাই — ইংরেজি বা বাংলা নাম লিখলেই মিলে যায় (যেমন "khul" বা "খুল")
const norm = (s) => String(s || "").trim().toLowerCase().replace(/\s+/g, " ");

export default function DistrictSelect({ districts = [], value, onChange, hasError }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const boxRef = useRef(null);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  // ঢাকা সিটি আলাদা, তারপর সব জেলা (A-Z)
  const options = useMemo(() => {
    const list = [
      { value: "dhaka_north", label: "Dhaka North", bn: "ঢাকা উত্তর", group: "ঢাকা সিটি" },
      { value: "dhaka_south", label: "Dhaka South", bn: "ঢাকা দক্ষিণ", group: "ঢাকা সিটি" },
    ];
    [...districts]
      .sort((a, b) => String(a.name).localeCompare(String(b.name)))
      .forEach((d) => {
        const isDhaka = norm(d.name) === "dhaka";
        list.push({
          value: d._id,
          label: isDhaka ? "Dhaka (সাভার, কেরানীগঞ্জ ও অন্যান্য)" : d.name,
          bn: d.bn_name || "",
          group: "সব জেলা",
        });
      });
    return list;
  }, [districts]);

  const filtered = useMemo(() => {
    const q = norm(query);
    if (!q) return options;
    return options.filter((o) => norm(o.label).includes(q) || norm(o.bn).includes(q));
  }, [options, query]);

  const selected = options.find((o) => o.value === value);

  // বাইরে চাপলে বন্ধ
  useEffect(() => {
    if (!open) return;
    const close = (e) => boxRef.current && !boxRef.current.contains(e.target) && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("touchstart", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("touchstart", close);
    };
  }, [open]);

  // keyboard এ বাছাই করা item টা দেখা যায় এমনভাবে scroll
  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const openList = () => {
    setOpen(true);
    setQuery("");
    setActive(0);
    setTimeout(() => inputRef.current?.focus(), 0);
  };

  const pick = (opt) => {
    onChange(opt.value);
    setOpen(false);
    setQuery("");
  };

  const onKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, filtered.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (filtered[active]) pick(filtered[active]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div ref={boxRef} className="relative">
      {/* বন্ধ অবস্থায়: বাছাই করা জেলা */}
      <button
        type="button"
        onClick={() => (open ? setOpen(false) : openList())}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`w-full h-12 px-4 rounded-xl border bg-white text-[15px] text-left flex items-center gap-2 focus:outline-none focus:border-orange-500 transition-colors ${
          hasError ? "border-red-400" : open ? "border-orange-500" : "border-gray-200"
        }`}
      >
        <MapPin size={17} className="text-gray-400 shrink-0" />
        <span className={`flex-1 truncate ${selected ? "text-gray-800" : "text-gray-400"}`}>
          {selected ? `${selected.label}${selected.bn ? ` (${selected.bn})` : ""}` : "জেলা খুঁজুন বা সিলেক্ট করুন"}
        </span>
        {selected ? (
          <span
            role="button"
            tabIndex={0}
            aria-label="জেলা মুছুন"
            onClick={(e) => {
              e.stopPropagation();
              onChange("");
            }}
            onKeyDown={(e) => e.key === "Enter" && onChange("")}
            className="p-1 rounded-full text-gray-400 hover:bg-gray-100"
          >
            <X size={15} />
          </span>
        ) : (
          <ChevronDown size={18} className="text-gray-400 shrink-0" />
        )}
      </button>

      {/* খোলা অবস্থায়: খোঁজার ঘর + তালিকা */}
      {open && (
        <div className="absolute z-40 left-0 right-0 mt-2 bg-white border border-gray-200 rounded-xl shadow-xl overflow-hidden">
          <div className="flex items-center gap-2 px-3 border-b border-gray-100">
            <Search size={16} className="text-gray-400 shrink-0" />
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
              }}
              onKeyDown={onKeyDown}
              placeholder="জেলার নাম লিখুন (যেমন: Khulna / খুলনা)"
              aria-label="জেলা খুঁজুন"
              className="flex-1 h-11 text-[15px] outline-none bg-transparent"
            />
          </div>

          <ul ref={listRef} role="listbox" className="max-h-64 overflow-y-auto py-1">
            {filtered.length === 0 && <li className="px-4 py-3 text-sm text-gray-400">এই নামে কোনো জেলা নেই</li>}
            {filtered.map((o, i) => {
              const showGroup = !query && (i === 0 || filtered[i - 1].group !== o.group);
              return (
                <li key={o.value}>
                  {showGroup && (
                    <p className="px-4 pt-2 pb-1 text-[11px] font-bold text-gray-400 uppercase tracking-wide">{o.group}</p>
                  )}
                  <button
                    type="button"
                    role="option"
                    aria-selected={o.value === value}
                    data-index={i}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => pick(o)}
                    className={`w-full text-left px-4 py-2.5 text-[15px] flex justify-between gap-2 ${
                      i === active ? "bg-orange-50" : ""
                    } ${o.value === value ? "font-semibold text-orange-600" : "text-gray-800"}`}
                  >
                    <span className="truncate">{o.label}</span>
                    {o.bn && <span className="text-gray-400 text-sm shrink-0">{o.bn}</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
