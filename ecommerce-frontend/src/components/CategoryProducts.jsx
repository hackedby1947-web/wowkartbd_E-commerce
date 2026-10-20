import { Loader2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import api from "../api";
import ProductCard from "./ProductCard";
import ProductGrid from "./ProductGrid";
import SectionTitle from "./SectionTitle";
import { useProductFilters, FilterToolbar, FilterSidebar } from "./ProductFilters";

// category দিলে ওই ক্যাটাগরির published product আনে; limit দিলে "See all" সহ ছোট section হয়ে যায়
export default function CategoryProducts({ category, limit, compact = false, seeAllTo }) {
  const { data: products = [], isLoading } = useQuery({
    queryKey: ["products-by-category", category, limit || "all"],
    queryFn: async () => {
      const res = await api.get("/api/products", {
        params: { status: "published", category, lite: true, ...(limit ? { limit } : {}) },
      });
      return Array.isArray(res.data) ? res.data : res.data?.products || [];
    },
    staleTime: 1000 * 60 * 5,
  });

  if (isLoading) {
    return compact ? null : (
      <div className="flex justify-center py-16">
        <Loader2 className="animate-spin text-[#F26A1B]" size={32} />
      </div>
    );
  }

  if (products.length === 0) {
    return compact ? null : (
      <p className="text-center text-[#8A8178] py-16 font-nova">এই ক্যাটাগরিতে এখনো কোনো product নেই।</p>
    );
  }

  // 🔎 পুরো category page → filter আর sort সহ
  if (!compact) return <FilterableCategory category={category} products={products} />;

  return (
    <section className="max-w-7xl mx-auto px-4 pt-7 pb-2 font-nova">
      <SectionTitle seeAllTo={compact ? seeAllTo || `/?category=${encodeURIComponent(category)}` : undefined}>
        {category}
      </SectionTitle>
      <ProductGrid>
        {products.map((prod, i) => (
          // Home: mobile/tablet এ ৬টা (৩ লাইন), বড় tablet এ ৪টা, desktop এ ৫টা — শেষ লাইন অর্ধেক থাকবে না
          <div
            key={prod._id}
            className={`[&>article]:h-full ${compact ? (i === 4 ? "md:hidden lg:block" : i >= 5 ? "md:hidden" : "") : ""}`}
          >
            <ProductCard prod={prod} />
          </div>
        ))}
      </ProductGrid>
    </section>
  );
}


// Category এর সব product — বামে product, ডানে filter (mobile এ উপরে Filter বোতাম)
function FilterableCategory({ category, products }) {
  const state = useProductFilters(products);

  return (
    <section className="max-w-7xl mx-auto px-4 pt-7 pb-2 font-nova">
      <SectionTitle>{category}</SectionTitle>
      <div className="lg:grid lg:grid-cols-[1fr_260px] lg:gap-6 lg:items-start">
        <div className="min-w-0">
          <FilterToolbar state={state} />
          {state.result.length === 0 ? (
            <div className="text-center py-14 bg-white rounded-2xl border border-[#F3E6DA]">
              <p className="text-[#8A8178]">এই filter এ কোনো পণ্য নেই।</p>
              <button type="button" onClick={state.reset} className="mt-3 text-sm font-semibold text-[#F26A1B] hover:underline">
                সব filter মুছুন
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {state.result.map((prod) => (
                <ProductCard key={prod._id} prod={prod} />
              ))}
            </div>
          )}
        </div>
        <FilterSidebar state={state} />
      </div>
    </section>
  );
}
