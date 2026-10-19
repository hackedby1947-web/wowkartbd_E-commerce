// 🔍 প্রতিটা page এর নিজের title, description, Google এর জন্য product তথ্য (JSON-LD)
// Google JavaScript চালিয়ে page দেখে, তাই এগুলো search result এ আসে।
import { useEffect } from "react";

const SITE_NAME = "WowkartBD";

const setMeta = (attr, key, content) => {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!content) {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
};

const setCanonical = (href) => {
  let el = document.head.querySelector('link[rel="canonical"]');
  if (!el) {
    el = document.createElement("link");
    el.rel = "canonical";
    document.head.appendChild(el);
  }
  el.href = href;
};

const setJsonLd = (data) => {
  const id = "seo-jsonld";
  document.getElementById(id)?.remove();
  if (!data) return;
  const s = document.createElement("script");
  s.type = "application/ld+json";
  s.id = id;
  s.textContent = JSON.stringify(data);
  document.head.appendChild(s);
};

/**
 * @param {{ title?: string, description?: string, image?: string, path?: string, jsonLd?: object, noindex?: boolean }} seo
 */
export default function useSeo({ title, description, image, path, jsonLd, noindex } = {}) {
  useEffect(() => {
    const fullTitle = title ? `${title} | ${SITE_NAME}` : `${SITE_NAME} — অনলাইন শপিং, ক্যাশ অন ডেলিভারি`;
    const desc = description ? String(description).replace(/\s+/g, " ").trim().slice(0, 160) : undefined;
    const url = `${window.location.origin}${path ?? window.location.pathname}`;

    document.title = fullTitle;
    setMeta("name", "description", desc);
    setMeta("name", "robots", noindex ? "noindex, nofollow" : "index, follow");
    setMeta("property", "og:title", fullTitle);
    setMeta("property", "og:description", desc);
    setMeta("property", "og:url", url);
    setMeta("property", "og:image", image);
    setCanonical(url);
    setJsonLd(jsonLd);

    return () => setJsonLd(null);
  }, [title, description, image, path, noindex, JSON.stringify(jsonLd || null)]); // eslint-disable-line react-hooks/exhaustive-deps
}
