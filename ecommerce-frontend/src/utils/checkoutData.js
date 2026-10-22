// 🗺️ Checkout এর জেলা আর delivery charge — একবার এনে মনে রাখা
// product page খুললেই আগে থেকে আনা হয়, তাই checkout এ সাথে সাথে থাকে
import api from "../api";

const asList = (d) => (Array.isArray(d) ? d : Array.isArray(d?.data) ? d.data : []);

export const districtsQuery = {
  queryKey: ["districts"],
  queryFn: async () => asList((await api.get("/api/districts")).data),
  staleTime: 1000 * 60 * 60 * 6, // ৬ ঘণ্টা
};

export const deliveryFeesQuery = {
  queryKey: ["delivery-fees"],
  queryFn: async () => asList((await api.get("/api/deliveryfee")).data),
  staleTime: 1000 * 60 * 10,
};

export function prefetchCheckout(queryClient) {
  import("../components/Checkout").catch(() => {}); // page এর file
  queryClient.prefetchQuery(districtsQuery);
  queryClient.prefetchQuery(deliveryFeesQuery);
}
