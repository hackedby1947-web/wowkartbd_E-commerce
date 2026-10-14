// সব জায়গায় একই grid — Trending, Category section, Category page
export default function ProductGrid({ children }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">{children}</div>
  );
}
