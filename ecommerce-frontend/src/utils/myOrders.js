// Guest customer এর order গুলো এই phone/browser এ মনে রাখা — login ছাড়াই পরে track করা যাবে
const KEY = "wk_my_orders";

export const getMyOrders = () => {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
};

export const saveMyOrder = (order) => {
  const phone = order?.deliveryInfo?.phoneNumber;
  if (!order?._id || !phone) return;
  try {
    const id = String(order._id).slice(-8).toUpperCase();
    const list = getMyOrders().filter((o) => o.id !== id);
    list.unshift({ id, phone, total: order.totalAmount, at: order.createdAt || new Date().toISOString() });
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, 10)));
  } catch {
    /* storage বন্ধ থাকলে কিছু না */
  }
};
