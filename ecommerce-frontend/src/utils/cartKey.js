// Cart এর প্রতিটা লাইন আলাদা চেনার জন্য — একই product এর আলাদা size/রঙ আলাদা লাইন
export const cartKeyOf = (item) =>
  [item?._id || item?.id, item?.selectedVariant?._id || "", item?.selectedColor || ""].join("|");
