import { Loader2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import api from "../api";
import ProductCard from "./ProductCard";
import ProductGrid from "./ProductGrid";
import SectionTitle from "./SectionTitle";

const fetchTrendingProducts = async () => {
  const res = await api.get("/api/products/trending");
  return Array.isArray(res.data) ? res.data : res.data?.products || [];
};

export default function TrendingProducts() {
  const { data: products = [], isLoading } = useQuery({
    queryKey: ["trending-products"],
    queryFn: fetchTrendingProducts,
    staleTime: 1000 * 60 * 10,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    refetchOnReconnect: false,
  });

  if (isLoading) {
    return (
      <div className="flex flex-col items-center pt-16 pb-16 font-nova">
        <Loader2 className="animate-spin text-[#F26A1B]" size={32} />
      </div>
    );
  }

  // trending (১০+ বিক্রি) কিছু না থাকলে section লুকিয়ে ফেলা হবে
  if (products.length === 0) return null;

  const topSold = Math.max(0, ...products.map((p) => p.totalSold || 0));

  return (
    <section className="max-w-7xl mx-auto px-4 pt-7 pb-2 font-nova">
      <SectionTitle>Trending</SectionTitle>
      <ProductGrid>
        {products.map((prod) => (
          <ProductCard key={prod._id} prod={prod} isPopular={topSold > 0 && (prod.totalSold || 0) === topSold} />
        ))}
      </ProductGrid>
    </section>
  );
}
