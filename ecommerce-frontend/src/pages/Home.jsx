import { useSearchParams } from "react-router-dom";
import Hero from "../components/Hero";
import CategoryTiles from "../components/CategoryTiles";
import CategoryProducts from "../components/CategoryProducts";
import TrendingProducts from "../components/TrendingProducts";
import useCategories from "../hooks/useCategories";

export default function Home() {
  const [searchParams] = useSearchParams();
  const selectedCategory = searchParams.get("category");
  const { data: categories = [] } = useCategories();

  return (
    <main className="min-h-screen bg-[#FBF4EC] font-nova pb-6">
      <div className="max-w-7xl mx-auto">
        {selectedCategory ? (
          // /?category=Speakers → শুধু ওই ক্যাটাগরির product
          <>
            <CategoryTiles />
            <CategoryProducts category={selectedCategory} />
          </>
        ) : (
          // হোম: Banner → Category tiles → Trending → প্রতিটি ক্যাটাগরির ৪টা করে product
          <>
            <Hero />
            <CategoryTiles />
            <TrendingProducts />
            {categories.map((c) => (
              <CategoryProducts key={c.name} category={c.name} limit={4} compact />
            ))}
          </>
        )}
      </div>
    </main>
  );
}
