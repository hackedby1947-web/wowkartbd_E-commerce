import { useSearchParams } from "react-router-dom";
import { Package } from "lucide-react";
import useCategories from "../hooks/useCategories";
import CategoryProducts from "../components/CategoryProducts";
import FeaturedProducts from "../components/FeaturedProducts";
import TrendingProducts from "../components/TrendingProducts";
import useSeo from "../hooks/useSeo";
import { thumbImage } from "../utils/imageOptimizer";

// 🛍️ সব Product — উপরে category, নিচে প্রতিটা category র product
export default function AllProducts() {
  const [params, setParams] = useSearchParams();
  const active = params.get("cat") || "";
  const { data: categories = [], isLoading } = useCategories();

  useSeo({
    title: active || "সব Product",
    description: `${active || "সব ক্যাটাগরির"} পণ্য সেরা দামে — WowkartBD। সারা বাংলাদেশে ক্যাশ অন ডেলিভারি।`,
  });

  const select = (name) => {
    if (name) setParams({ cat: name });
    else setParams({});
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const chip = (isActive) =>
    `shrink-0 flex items-center gap-2 pl-1.5 pr-3.5 py-1.5 rounded-full border text-sm font-semibold transition-colors ${
      isActive ? "bg-[#F26A1B] border-[#F26A1B] text-white" : "bg-white border-[#F3E6DA] text-[#2A2622] hover:border-[#F26A1B]/50"
    }`;

  return (
    <main className="min-h-screen bg-[#FBF4EC] font-nova pb-8">
      <div className="max-w-7xl mx-auto">
        {/* Category বাছাই */}
        <div className="px-4 pt-4 pb-3 border-b border-[#F3E6DA]/70">
          <h1 className="text-lg md:text-xl font-bold text-[#1B1B1B] mb-3">{active || "সব Product"}</h1>
          <div className="flex gap-2 overflow-x-auto no-scrollbar">
            <button type="button" onClick={() => select("")} className={chip(!active)}>
              <span className={`w-7 h-7 rounded-full flex items-center justify-center ${!active ? "bg-white/20" : "bg-[#FBF4EC]"}`}>
                <Package size={15} />
              </span>
              সব
            </button>
            {categories.map((c) => (
              <button key={c.name} type="button" onClick={() => select(c.name)} className={chip(active === c.name)}>
                {c.image ? (
                  <img src={thumbImage(c.image)} alt="" className="w-7 h-7 rounded-full object-cover bg-white" />
                ) : (
                  <span className="w-7 h-7 rounded-full bg-[#FBF4EC] flex items-center justify-center">
                    <Package size={15} />
                  </span>
                )}
                {c.name}
                {c.count ? <span className={`text-xs ${active === c.name ? "text-white/80" : "text-[#8A8178]"}`}>({c.count})</span> : null}
              </button>
            ))}
          </div>
        </div>

        {active ? (
          // একটা category র সব product
          <CategoryProducts key={active} category={active} />
        ) : (
          <>
            <FeaturedProducts />
            <TrendingProducts />
            {categories.map((c) => (
              <CategoryProducts key={c.name} category={c.name} limit={6} compact seeAllTo={`/products?cat=${encodeURIComponent(c.name)}`} />
            ))}
            {!isLoading && categories.length === 0 && (
              <p className="text-center text-[#8A8178] py-16">এখনো কোনো product নেই।</p>
            )}
          </>
        )}
      </div>
    </main>
  );
}
