import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Truck, Users, Layout } from "lucide-react";
import api from "../api";
import { bannerImage } from "../utils/imageOptimizer";

const fetchBanners = async () => {
  // শুধু active banner (আগে admin এ বন্ধ করা banner ও দেখাত)
  const response = await api.get("/api/banners/active");
  return response.data;
};

const features = [
  { icon: Layout, title: "Product Varieties", desc: "Explore styles", color: "bg-indigo-50 text-indigo-600" },
  { icon: Users, title: "Happy Customers", desc: "10k+ shoppers", color: "bg-green-50 text-green-600" },
  { icon: Truck, title: "Free Delivery", desc: "Orders over ৳1500", color: "bg-orange-50 text-orange-600" },
];

export default function Hero() {
  const { data: slides = [], isLoading, isError } = useQuery({
    queryKey: ["heroBanners"],
    queryFn: fetchBanners,
    staleTime: 1000 * 60 * 10,
  });

  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (slides.length < 2) return;
    const t = setInterval(() => setCurrent((p) => (p + 1) % slides.length), 5000);
    return () => clearInterval(t);
  }, [slides.length]);

  if (isLoading) {
    return (
      <div className="px-4 pt-3 max-w-7xl mx-auto">
        <div className="aspect-[16/7] md:aspect-[16/6] rounded-2xl bg-[#F3E6DA]/60 animate-pulse" />
      </div>
    );
  }
  if (isError || slides.length === 0) return null;

  return (
    <section className="px-4 pt-3 max-w-7xl mx-auto font-nova">
      {/* Banner: banner ছবিতেই লেখা থাকে, তাই এখানে শুধু ছবি + dots */}
      <div className="relative aspect-[16/7] md:aspect-[16/6] overflow-hidden rounded-2xl bg-[#F3E6DA]/60">
        {slides.map((slide, i) => {
          const img = (
            <img
              src={bannerImage(slide.imageUrl)}
              alt={slide.title || "Banner"}
              width={1600}
              height={700}
              loading={i === 0 ? "eager" : "lazy"}
              fetchPriority={i === 0 ? "high" : "auto"}
              className="w-full h-full object-cover object-center"
            />
          );
          return (
            <div
              key={slide._id || i}
              className={`absolute inset-0 transition-opacity duration-700 ${
                i === current ? "opacity-100 z-10" : "opacity-0 z-0 pointer-events-none"
              }`}
            >
              {slide.link ? (
                <a href={slide.link} aria-label={slide.title || "Banner"}>{img}</a>
              ) : (
                img
              )}
            </div>
          );
        })}

        {slides.length > 1 && (
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-20 flex gap-1.5">
            {slides.map((_, i) => (
              <button
                key={i}
                aria-label={`Slide ${i + 1}`}
                onClick={() => setCurrent(i)}
                className={`h-1.5 rounded-full transition-all ${
                  i === current ? "w-5 bg-[#F26A1B]" : "w-1.5 bg-white/80"
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Features: শুধু ডেস্কটপে */}
      <div className="hidden md:grid grid-cols-3 gap-4 mt-5">
        {features.map(({ icon: Icon, title, desc, color }) => (
          <div key={title} className="flex items-center gap-4 bg-white rounded-2xl border border-[#F3E6DA] px-6 py-4">
            <div className={`p-3 rounded-xl ${color}`}><Icon className="w-5 h-5" /></div>
            <div>
              <h3 className="font-bold text-gray-900 text-sm">{title}</h3>
              <p className="text-gray-500 text-xs">{desc}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
