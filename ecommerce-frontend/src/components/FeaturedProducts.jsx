import { useQuery } from "@tanstack/react-query";
import api from "../api";
import ProductCard from "./ProductCard";
import ProductGrid from "./ProductGrid";
import SectionTitle from "./SectionTitle";

// ⭐ Admin panel থেকে "Home এর উপরে" pin করা product — একদম শুরুতে
export default function FeaturedProducts() {
  const { data: products = [] } = useQuery({
    queryKey: ["featured-products"],
    queryFn: async () => {
      const res = await api.get("/api/products", { params: { status: "published", lite: true, featured: true, limit: 12 } });
      return Array.isArray(res.data) ? res.data : [];
    },
    staleTime: 1000 * 60 * 5,
  });

  if (products.length === 0) return null;

  return (
    <section className="max-w-7xl mx-auto px-4 pt-7 pb-2 font-nova">
      <SectionTitle>Exclusive Products</SectionTitle>
      <ProductGrid>
        {products.map((prod) => (
          <ProductCard key={prod._id} prod={prod} />
        ))}
      </ProductGrid>
    </section>
  );
}
