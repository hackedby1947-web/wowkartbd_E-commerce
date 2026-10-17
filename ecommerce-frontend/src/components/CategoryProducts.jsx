import { Loader2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import api from "../api";
import ProductCard from "./ProductCard";
import ProductGrid from "./ProductGrid";
import SectionTitle from "./SectionTitle";

// category দিলে ওই ক্যাটাগরির published product আনে; limit দিলে "See all" সহ ছোট section হয়ে যায়
export default function CategoryProducts({ category, limit, compact = false }) {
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

  return (
    <section className="max-w-7xl mx-auto px-4 pt-7 pb-2 font-nova">
      <SectionTitle seeAllTo={compact ? `/?category=${encodeURIComponent(category)}` : undefined}>
        {category}
      </SectionTitle>
      <ProductGrid>
        {products.map((prod) => (
          <ProductCard key={prod._id} prod={prod} />
        ))}
      </ProductGrid>
    </section>
  );
}
