// 🔍 Google এর জন্য sitemap.xml — সব published product আর category
import Product from "../models/Product.js";

const SITE = () => (process.env.FRONTEND_URL || "https://www.wowkartbd.com").replace(/\/$/, "");
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export const sitemap = async (req, res) => {
  try {
    const products = await Product.find({ status: "published" }).select("_id updatedAt category").lean();
    const categories = [...new Set(products.map((p) => p.category).filter(Boolean))];
    const site = SITE();
    const day = (d) => (d ? new Date(d).toISOString().slice(0, 10) : undefined);

    const urls = [
      { loc: `${site}/`, changefreq: "daily", priority: "1.0" },
      { loc: `${site}/categories`, changefreq: "daily", priority: "0.8" },
      { loc: `${site}/trendingproducts`, changefreq: "daily", priority: "0.7" },
      ...categories.map((c) => ({ loc: `${site}/category/${encodeURIComponent(c)}`, changefreq: "weekly", priority: "0.7" })),
      ...products.map((p) => ({ loc: `${site}/product/${p._id}`, lastmod: day(p.updatedAt), changefreq: "weekly", priority: "0.9" })),
      ...["contact", "faqs", "refund-policy", "privacy-policy", "terms", "track-order"].map((x) => ({
        loc: `${site}/${x}`,
        changefreq: "monthly",
        priority: "0.3",
      })),
    ];

    const xml =
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
      urls
        .map(
          (u) =>
            `  <url><loc>${esc(u.loc)}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ""}<changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority></url>`
        )
        .join("\n") +
      `\n</urlset>\n`;

    res.set("Cache-Control", "public, max-age=3600");
    res.type("application/xml").send(xml);
  } catch (err) {
    console.error("Sitemap error:", err.message);
    res.status(500).send("error");
  }
};
