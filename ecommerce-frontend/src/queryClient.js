// ✅ QueryClient — aggressive caching (main.jsx আর App দুই জায়গা থেকেই ব্যবহার হয়)
import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 10, // 10 মিনিট cache
      gcTime: 1000 * 60 * 60, // 1 ঘণ্টা memory তে রাখো
      refetchOnMount: false,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
    },
  },
});
