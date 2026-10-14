import { Link, useSearchParams } from "react-router-dom";
import { Soup, Headphones, Speaker, Watch, Smartphone, Package } from "lucide-react";
import useCategories from "../hooks/useCategories";
import { thumbImage } from "../utils/imageOptimizer";

// product এ ছবি না থাকলে নামের keyword দেখে icon বসবে
const pickIcon = (name = "") => {
  const n = name.toLowerCase();
  if (n.includes("speaker")) return Speaker;
  if (n.includes("headphone") || n.includes("earbud") || n.includes("earphone")) return Headphones;
  if (n.includes("watch")) return Watch;
  if (n.includes("mobile") || n.includes("phone")) return Smartphone;
  if (n.includes("cooker") || n.includes("kitchen")) return Soup;
  return Package;
};

export default function CategoryTiles() {
  const { data: categories = [] } = useCategories();
  const [searchParams] = useSearchParams();
  const active = (searchParams.get("category") || "").toLowerCase();

  if (categories.length === 0) return null;

  return (
    <section className="px-4 pt-5 font-nova">
      {/* ৩টার বেশি হলে ডানে-বামে scroll করা যাবে */}
      <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x pb-1">
        {categories.map(({ name, image }) => {
          const Icon = pickIcon(name);
          const isActive = active === name.toLowerCase();
          return (
            <Link
              key={name}
              to={`/?category=${encodeURIComponent(name)}`}
              className={`snap-start shrink-0 basis-[calc((100%-1.5rem)/3)] md:basis-40 flex flex-col items-center justify-between gap-2 rounded-2xl border px-2 pt-3 pb-3 active:scale-[0.97] transition-transform ${
                isActive ? "border-[#F26A1B] bg-white" : "border-[#F3E6DA] bg-[#FDF8F2]"
              }`}
            >
              <div className="h-16 w-full flex items-center justify-center">
                {image ? (
                  <img
                    src={thumbImage(image)}
                    alt={name}
                    loading="lazy"
                    className="h-full w-full object-cover rounded-xl"
                  />
                ) : (
                  <Icon size={40} strokeWidth={1.4} className="text-[#2A2622]" />
                )}
              </div>
              <span className="text-[11px] leading-tight font-bold text-center text-[#1B1B1B] line-clamp-2">
                {name}
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
