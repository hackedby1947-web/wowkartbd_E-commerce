import { useQuery } from "@tanstack/react-query";
import api from "../api";

// Admin panel থেকে যত ক্যাটাগরিতে published product আছে, সেগুলো আসবে: [{ name, count, image }]
export default function useCategories() {
  return useQuery({
    queryKey: ["categories"],
    queryFn: async () => (await api.get("/api/products/categories")).data,
    staleTime: 1000 * 60 * 5,
  });
}
