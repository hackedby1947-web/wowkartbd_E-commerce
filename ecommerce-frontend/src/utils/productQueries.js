// ⚡ Product data এক জায়গা থেকে — card, details, reviews সবাই একই cache ব্যবহার করে
import api from "../api";

export const productQueryKey = (id) => ["product", id];

// একটা product সরাসরি আনে (আগে পুরো list এনে find করা হতো — অনেক ধীর ছিল)
export const fetchProductById = async (id) => {
  const res = await api.get(`/api/products/${id}`);
  return res.data;
};

// ProductDetails page এর JS আগেই download করে রাখে, তাই click এ আর spinner আসে না
export const preloadProductPage = () => import("../pages/ProductDetails");

// Card এ hover/touch করলেই page এর code + data আগে থেকে আনা শুরু হয়
export function prefetchProduct(queryClient, id) {
  if (!id) return;
  preloadProductPage();
  queryClient.prefetchQuery({
    queryKey: productQueryKey(id),
    queryFn: () => fetchProductById(id),
    staleTime: 1000 * 60 * 5,
  });
}

// Home/category list এ যে product আগেই লোড হয়ে আছে সেটা খুঁজে দেয় → details page সাথে সাথে দেখায়
export function findCachedProduct(queryClient, id) {
  for (const [, data] of queryClient.getQueriesData({})) {
    if (Array.isArray(data)) {
      const found = data.find((p) => p?._id === id);
      if (found) return found;
    }
  }
  return undefined;
}

// Cart/localStorage এ ভারী data (reviews, description) রাখার দরকার নেই
export function toCartItem(product) {
  // eslint-disable-next-line no-unused-vars
  const { reviews, description, specifications, costPrice, ...rest } = product;
  return rest;
}
