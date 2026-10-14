import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query"; // না থাকলে: npm i @tanstack/react-query (অথবা useEffect + axios দিয়ে fetch করুন)
import api from "../api";

export default function BannerSlider() {
  const { data: slides = [] } = useQuery({
    queryKey: ["banners-active"],
    queryFn: async () => (await api.get("/api/banners/active")).data,
    staleTime: 1000 * 60 * 10,
  });
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (slides.length < 2) return;
    const t = setInterval(() => setCurrent((p) => (p + 1) % slides.length), 5000);
    return () => clearInterval(t);
  }, [slides.length]);

  if (slides.length === 0) return null;

  return (
    <div className="relative aspect-[16/7] overflow-hidden rounded-2xl bg-gray-100">
      {slides.map((s, i) => (
        <img
          key={s._id}
          src={s.imageUrl}
          alt={s.title || "Banner"}
          loading={i === 0 ? "eager" : "lazy"}
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ${
            i === current ? "opacity-100" : "opacity-0"
          }`}
        />
      ))}
      {slides.length > 1 && (
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5">
          {slides.map((_, i) => (
            <button
              key={i}
              aria-label={`Slide ${i + 1}`}
              onClick={() => setCurrent(i)}
              className={`h-1.5 rounded-full transition-all ${i === current ? "w-5 bg-white" : "w-1.5 bg-white/60"}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
