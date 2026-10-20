import { useSearchParams } from "react-router-dom";
import Hero from "../components/Hero";
import CategoryTiles from "../components/CategoryTiles";
import CategoryProducts from "../components/CategoryProducts";
import TrendingProducts from "../components/TrendingProducts";
import FeaturedProducts from "../components/FeaturedProducts";
import useCategories from "../hooks/useCategories";
import useSeo from "../hooks/useSeo";

export default function Home() {
  const [searchParams] = useSearchParams();
  const selectedCategory = searchParams.get("category");
  const { data: categories = [] } = useCategories();

  useSeo({
    title: selectedCategory || undefined,
    description: "WowkartBD — রান্নাঘর, গ্যাজেট ও দরকারি পণ্য। সারা বাংলাদেশে ক্যাশ অন ডেলিভারি।",
    path: "/",
    // Store এর তথ্য index.html এ আছে, এখানে আবার দেওয়ার দরকার নেই
  });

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
            {/* ⭐ Admin থেকে pin করা product — সবার আগে */}
            <FeaturedProducts />
            <CategoryTiles />
            <TrendingProducts />
            {categories.map((c) => (
              <CategoryProducts key={c.name} category={c.name} limit={6} compact />
            ))}
          </>
        )}
      </div>
    </main>
  );
}
