import React, { useEffect, useState, useMemo, useContext, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Trash2, Tag, X, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import api from "../api";
import { useCart } from "../context/CartContext";
import { AuthContext } from "../context/AuthContext";
import { trackInitiateCheckout, getFbCookies, setPixelUser } from "../utils/metaPixel";
import { cartKeyOf } from "../utils/cartKey";
import { cleanPhone } from "../utils/phone";

// 💾 Facebook/Instagram এর ভেতরের browser অন্য app এ গেলে page আবার load করে —
// তখন checkout এর product আর লেখা তথ্য যেন হারিয়ে না যায়
const SAVE_KEY = "wk_checkout";

// 🔁 একই অর্ডারের চাবি — network গেলে আবার চাপলেও server বুঝবে এটা একই অর্ডার (দুইবার হবে না)
const CHECKOUT_ID_KEY = "wk_checkout_id";
const newId = () =>
  (window.crypto?.randomUUID?.() || `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`).replace(/[^A-Za-z0-9]/g, "");
const checkoutId = () => {
  try {
    let id = sessionStorage.getItem(CHECKOUT_ID_KEY);
    if (!id) {
      id = newId();
      sessionStorage.setItem(CHECKOUT_ID_KEY, id);
    }
    return id;
  } catch {
    return newId();
  }
};
// অর্ডারের তথ্য বদলালে চাবিও বদলায় (অন্য product/ঠিকানা দিলে নতুন অর্ডার)
const shortHash = (str) => {
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) >>> 0;
  return h.toString(36);
};
const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
const loadSaved = () => {
  try {
    const s = JSON.parse(sessionStorage.getItem(SAVE_KEY) || "null");
    return s && Date.now() - s.at < 6 * 60 * 60 * 1000 ? s : null;
  } catch {
    return null;
  }
};

const MOBILE_REGEX = /^01[3-9]\d{8}$/;

// ---- Delivery fee: জেলা অনুযায়ী (admin panel এর Delivery Fee পেজ থেকে বদলানো যায়) ----
// API এখনো না এলে এই মানগুলো চলবে (backend এর BUILTIN_FEES এর সাথে একই)
const FALLBACK_FEES = { default: 150, dhaka_north: 100, dhaka_south: 100, "district:dhaka": 100 };
// product এর deliveryEnabled === false হলে সেটা Free Delivery; বাকি সব (undefined সহ) এ charge লাগে
const chargesDelivery = (item) => item.deliveryEnabled !== false;
const norm = (s) => String(s || "").trim().toLowerCase().replace(/\s+/g, " ");
const locationKey = (cityName) => {
  const n = norm(cityName);
  if (n === "dhaka north") return "dhaka_north";
  if (n === "dhaka south") return "dhaka_south";
  return `district:${n}`;
};

const inputClass = (hasError) =>
  `w-full h-12 px-4 rounded-xl border bg-white text-[15px] text-gray-800 placeholder:text-gray-400 focus:outline-none focus:border-orange-500 transition-colors ${
    hasError ? "border-red-400" : "border-gray-200"
  }`;

const Checkout = () => {
  const { setCartItems: setGlobalCartItems } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useContext(AuthContext);

  // ProductDetails (single) অথবা Cart (multiple) থেকে আসা data
  const singleProduct = location.state?.productDetails;
  const multipleProducts = location.state?.items;
  const [saved] = useState(loadSaved);

  const products = useMemo(() => {
    if (Array.isArray(multipleProducts) && multipleProducts.length > 0) return multipleProducts;
    if (singleProduct) return [singleProduct];
    // page reload হলে আগের checkout থেকে
    if (Array.isArray(saved?.items) && saved.items.length) return saved.items;
    return [];
  }, [multipleProducts, singleProduct, saved]);
  const hasState = products.length > 0;

  const [cartItems, setCartItems] = useState(products);

  // ---------- Form: নাম, ফোন, জেলা, পুরো ঠিকানা ----------
  const [formData, setFormData] = useState(() => ({ fullName: "", phone: "", district: "", house: "", ...(saved?.form || {}) }));
  const [errors, setErrors] = useState({});
  const [districts, setDistricts] = useState([]);
  const [deliveryFees, setDeliveryFees] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [retrying, setRetrying] = useState(0); // network দুর্বল হলে কততম চেষ্টা
  const [online, setOnline] = useState(() => (typeof navigator === "undefined" ? true : navigator.onLine));

  // 📶 ইন্টারনেট আছে কিনা
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  // ---------- Saved address (login করা user এর) ----------
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [selectedAddress, setSelectedAddress] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  // একটাও product এ charge প্রযোজ্য থাকলে delivery charge লাগে (card: Delivery Fee Applied);
  // সব product Free হলে শুধু FREE card দেখায়, কোনো charge লাগে না
  const hasPaidDelivery = cartItems.some(chargesDelivery);
  const allFreeDelivery = !hasPaidDelivery;

  // state ছাড়া (direct URL / refresh) এলে home এ পাঠাও
  useEffect(() => {
    if (!hasState) navigate("/", { replace: true });
  }, [hasState, navigate]);

  // admin পরে Free Delivery বদলালে cart এর পুরনো data যেন ভুল না দেখায়, তাই server থেকে এখনকার মান এনে নেওয়া হয়
  useEffect(() => {
    const ids = products.map((p) => p._id || p.id).filter(Boolean);
    if (!ids.length) return;
    api
      .get("/api/products/delivery-flags", { params: { ids: ids.join(",") } })
      .then((res) =>
        setCartItems((prev) =>
          prev.map((item) => {
            const flag = res.data[item._id || item.id];
            return flag === undefined ? item : { ...item, deliveryEnabled: flag };
          })
        )
      )
      .catch(() => {});
  }, [products]);

  // সব জেলা (প্রতিটি জেলার সাথে division এর নামও আসে)
  useEffect(() => {
    api
      .get("/api/districts")
      .then((res) => setDistricts(res.data))
      .catch((err) => console.error(err));
  }, []);

  useEffect(() => {
    api
      .get("/api/deliveryfee")
      .then((res) => setDeliveryFees(res.data))
      .catch((err) => console.error(err));
  }, []);

  // saved address load
  useEffect(() => {
    if (!user) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLoading(false);
      return;
    }
    api
      .get("/api/address")
      .then((res) => {
        setSavedAddresses(res.data.data || []);
        setSelectedAddress(null);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [user]);

  // ---------- Calculation ----------
  const itemsTotal = useMemo(
    () => cartItems.reduce((acc, item) => acc + Number(item.price) * (item.quantity || 1), 0),
    [cartItems]
  );

  // Dhaka জেলার record (division এর নাম পেতে লাগে)
  const dhakaDistrict = useMemo(() => districts.find((d) => norm(d.name) === "dhaka"), [districts]);

  // সিলেক্ট করা জেলা; "Dhaka North/South" আসল জেলা না, তাই নিজে বানিয়ে নেওয়া হয়
  const selectedDistrict = useMemo(() => {
    if (formData.district === "dhaka_north")
      return { name: "Dhaka North", division: dhakaDistrict?.division || { name: "Dhaka" } };
    if (formData.district === "dhaka_south")
      return { name: "Dhaka South", division: dhakaDistrict?.division || { name: "Dhaka" } };
    return districts.find((d) => d._id === formData.district);
  }, [districts, formData.district, dhakaDistrict]);

  const districtName = selectedAddress ? selectedAddress.district?.name : selectedDistrict?.name;

  const feeMap = useMemo(
    () => ({ ...FALLBACK_FEES, ...Object.fromEntries(deliveryFees.map((f) => [f.region, Number(f.fee)])) }),
    [deliveryFees]
  );

  const deliveryFee = useMemo(() => {
    if (!districtName) return 0;
    if (!cartItems.some(chargesDelivery)) return 0; // সব product Free Delivery
    return feeMap[locationKey(districtName)] ?? feeMap.default;
  }, [cartItems, districtName, feeMap]);

  // 🎟️ Coupon
  const [couponInput, setCouponInput] = useState("");
  const [coupon, setCoupon] = useState(null); // { code, discount, freeDelivery, message }
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState("");

  // free delivery coupon হলে ছাড় = delivery fee (জেলা বদলালে সাথে সাথে বদলায়)
  const discount = coupon ? (coupon.freeDelivery ? deliveryFee : Math.min(coupon.discount, itemsTotal)) : 0;
  const grandTotal = Math.max(0, itemsTotal + deliveryFee - discount);
  const locationChosen = selectedAddress ? true : !!formData.district;

  // ---------- Meta Pixel: InitiateCheckout (একবারই) ----------
  const initCheckoutFiredRef = useRef(false);
  useEffect(() => {
    if (!cartItems.length || initCheckoutFiredRef.current) return;
    initCheckoutFiredRef.current = true;
    trackInitiateCheckout(cartItems, itemsTotal);
  }, [cartItems, itemsTotal]);

  // ---------- Coupon ----------
  const couponPhone = () => (selectedAddress ? selectedAddress.phone : formData.phone)?.trim() || undefined;

  const applyCoupon = async (code = couponInput, { silent = false } = {}) => {
    const clean = String(code || "").trim().toUpperCase();
    if (!clean) return setCouponError("Coupon code লিখুন");
    setCouponLoading(true);
    setCouponError("");
    try {
      const { data } = await api.post("/api/coupons/validate", {
        code: clean,
        items: cartItems.map((i) => ({ productId: i._id || i.id, quantity: i.quantity || 1, variantId: i.selectedVariant?._id })),
        city: districtName || undefined,
        phone: couponPhone(),
      });
      setCoupon(data);
      setCouponInput(data.code);
      if (!silent) toast.success(data.message);
    } catch (err) {
      setCoupon(null);
      setCouponError(err.response?.data?.message || "Coupon যাচাই করা যায়নি");
    } finally {
      setCouponLoading(false);
    }
  };

  const removeCoupon = () => {
    setCoupon(null);
    setCouponInput("");
    setCouponError("");
  };

  // Cart বা জেলা বদলালে coupon আবার যাচাই (যেমন minimum এর নিচে চলে গেলে)
  // ref শুধু effect এর ভেতরে বদলানো হয় (render এর সময় ref ছোঁয়া React এর নিয়মে নিষেধ)
  const couponCodeRef = useRef(null);
  useEffect(() => {
    couponCodeRef.current = coupon?.code || null;
  }, [coupon]);

  useEffect(() => {
    const code = couponCodeRef.current;
    if (!code) return;
    let cancelled = false;
    // effect এর ভেতরে সরাসরি setState না করে, server এর উত্তর আসার পরে state বদলানো
    api
      .post("/api/coupons/validate", {
        code,
        items: cartItems.map((i) => ({ productId: i._id || i.id, quantity: i.quantity || 1, variantId: i.selectedVariant?._id })),
        city: districtName || undefined,
        phone: couponPhone(),
      })
      .then(({ data }) => {
        if (!cancelled) setCoupon(data);
      })
      .catch((err) => {
        if (cancelled) return;
        setCoupon(null);
        setCouponError(err.response?.data?.message || "Coupon আর চলছে না");
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemsTotal, districtName]);

  // ---------- 🛒 Abandoned cart: সঠিক নম্বর লিখে অর্ডার না করলে admin call করতে পারবে ----------
  const lastSavedRef = useRef("");
  useEffect(() => {
    const phone = cleanPhone(selectedAddress ? selectedAddress.phone : formData.phone);
    if (!phone || !MOBILE_REGEX.test(phone) || !cartItems.length) return;
    const payload = {
      phone,
      name: (selectedAddress ? selectedAddress.fullName : formData.fullName)?.trim() || undefined,
      district: districtName || undefined,
      items: cartItems.map((i) => ({
        productId: i._id || i.id,
        quantity: i.quantity || 1,
        variantId: i.selectedVariant?._id,
        selectedColor: i.selectedColor || undefined,
      })),
    };
    const sig = JSON.stringify(payload);
    if (sig === lastSavedRef.current) return;

    // 🎯 Meta Pixel advanced matching (অর্ডারের আগেই, যাতে OrderSubmitted এ customer চেনা যায়)
    setPixelUser({ phone, name: payload.name, city: payload.district, email: user?.email, userId: user?._id });
    const t = setTimeout(() => {
      lastSavedRef.current = sig;
      api.post("/api/abandoned-carts", payload).catch(() => {});
    }, 2000);
    return () => clearTimeout(t);
  }, [formData.phone, formData.fullName, selectedAddress, districtName, cartItems, user?._id, user?.email]);

  // 💾 checkout এর product আর form এই tab এ মনে রাখা (reload হলে ফিরে আসে)
  useEffect(() => {
    try {
      sessionStorage.setItem(SAVE_KEY, JSON.stringify({ items: cartItems, form: formData, at: Date.now() }));
    } catch {
      /* storage বন্ধ */
    }
  }, [cartItems, formData]);

  // ---------- Handlers ----------
  const handleChange = (e) => {
    const { name } = e.target;
    // ফোন: বাংলা সংখ্যা, +88, space সব ঠিক করে নেওয়া
    const value = name === "phone" ? cleanPhone(e.target.value) : e.target.value;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.fullName.trim()) newErrors.fullName = "আপনার পুরো নাম লিখুন";
    if (!formData.phone.trim()) newErrors.phone = "ফোন নম্বরটি প্রয়োজন";
    else if (!MOBILE_REGEX.test(formData.phone.trim())) newErrors.phone = "সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন";
    if (!formData.district) newErrors.district = "জেলা সিলেক্ট করুন";
    if (!formData.house.trim()) newErrors.house = "বিস্তারিত ঠিকানা লিখুন";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleConfirmOrder = async () => {
    if (submitting) return;

    // saved address আছে কিন্তু কোনোটা বাছা হয়নি
    if (savedAddresses.length > 0 && !showForm && !selectedAddress) {
      toast.error("ডেলিভারি ঠিকানা সিলেক্ট করুন");
      return;
    }

    let deliveryData;

    if (selectedAddress) {
      deliveryData = {
        fullName: selectedAddress.fullName || "",
        phoneNumber: cleanPhone(selectedAddress.phone) || selectedAddress.phone || "",
        region: selectedAddress.division?.name || "",
        city: selectedAddress.district?.name || "",
        area: selectedAddress.upazila?.name || "",
        buildingNo: selectedAddress.house || "",
        address: selectedAddress.address || "",
        landmark: selectedAddress.landmark || "",
      };
    } else {
      if (!validate()) {
        toast.error("অনুগ্রহ করে সঠিক তথ্য দিয়ে ফর্মটি পূরণ করুন");
        return;
      }
      deliveryData = {
        fullName: formData.fullName.trim(),
        phoneNumber: formData.phone.trim(),
        region: selectedDistrict?.division?.name || "", // জেলা থেকে নিজে থেকে আসে
        city: selectedDistrict?.name || "",
        area: "",
        buildingNo: formData.house.trim(), // House No / Floor / Street / Village
        address: "",
        landmark: "",
      };
    }

    if (!deliveryData.region || !deliveryData.city) {
      toast.error("জেলা ঠিকভাবে পাওয়া যায়নি, আবার সিলেক্ট করুন");
      return;
    }

    if (!navigator.onLine) {
      toast.error("ইন্টারনেট সংযোগ নেই। সংযোগ ফিরলে আবার Confirm Order চাপুন — আপনার তথ্য রাখা আছে।", { duration: 5000 });
      return;
    }

    setSubmitting(true);
    setRetrying(0);
    try {
      const orderData = {
        user: user ? user._id : "guest",
        items: cartItems.map((item) => ({
          productId: item._id || item.id,
          quantity: item.quantity || 1,
          selectedColor: item.selectedColor || null,
          variantId: item.selectedVariant?._id || undefined,
        })),
        deliveryInfo: deliveryData,
        ...getFbCookies(), // fbp, fbc — Conversions API এর জন্য
        eventSourceUrl: window.location.href,
        email: user?.email || null,
        couponCode: coupon?.code || undefined,
      };
      orderData.clientKey = `${checkoutId()}-${shortHash(
        JSON.stringify({ i: orderData.items, d: orderData.deliveryInfo, c: orderData.couponCode })
      )}`;

      // 📶 network দুর্বল হলে নিজে থেকে আরও ২ বার চেষ্টা (একই চাবি, তাই দুইবার অর্ডার হবে না)
      let data;
      let lastError;
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          ({ data } = await api.post("/api/orders", orderData, { timeout: 25000 }));
          break;
        } catch (err) {
          lastError = err;
          if (err.response) break; // server উত্তর দিয়েছে (যেমন stock নেই) — আবার চেষ্টা করে লাভ নেই
          if (attempt < 2) {
            setRetrying(attempt + 1);
            await sleep(2500 * (attempt + 1));
          }
        }
      }
      if (!data) throw lastError;

      setGlobalCartItems((prev) => prev.filter((item) => !(item.selected && item.inStock)));
      try {
        sessionStorage.removeItem(SAVE_KEY);
        sessionStorage.removeItem(CHECKOUT_ID_KEY); // পরের অর্ডার নতুন চাবিতে
      } catch {
        /* ignore */
      }

      toast.success("Order confirmed successfully! 🛍️", {
        duration: 2000,
        style: { borderRadius: "12px", background: "#333", color: "#fff" },
      });

      navigate("/order-success", { state: { order: data.order }, replace: true });
    } catch (error) {
      // Coupon এর সমস্যা হলে coupon সরিয়ে কারণ দেখাবে, customer চাইলে coupon ছাড়াই অর্ডার করতে পারবে
      if (error.response?.data?.couponError) {
        setCoupon(null);
        setCouponError(error.response.data.message);
      }
      // server পর্যন্ত পৌঁছায়নি (network / সময় শেষ)
      const networkProblem = !error.response;
      toast.error(
        networkProblem
          ? "ইন্টারনেট সংযোগে সমস্যা। আপনার তথ্য রাখা আছে — নেটওয়ার্ক ঠিক হলে আবার Confirm Order চাপুন। একই অর্ডার দুইবার হবে না।"
          : "অর্ডার ব্যর্থ হয়েছে: " + (error.response?.data?.message || "আবার চেষ্টা করুন"),
        {
          duration: networkProblem ? 7000 : 4000,
          style: { borderRadius: "12px", background: "#ef4444", color: "#fff" },
        }
      );
      setSubmitting(false);
      setRetrying(0);
    }
  };

  const handleRemove = (key) => {
    if (cartItems.length > 1) {
      setCartItems(cartItems.filter((item) => cartKeyOf(item) !== key));
      toast.error("আইটেমটি রিমুভ করা হয়েছে");
    }
  };

  if (!cartItems.length) return null;

  return (
    <div className="min-h-screen bg-gray-50 py-10 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* ================= LEFT SIDE ================= */}
        <div className="lg:col-span-2 space-y-6">
          {/* ---------- DELIVERY SECTION ---------- */}
          {loading ? (
            <div className="flex justify-center p-10">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-orange-500"></div>
            </div>
          ) : savedAddresses.length > 0 && !showForm ? (
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold text-gray-800">Select Delivery Address</h2>
                <button
                  onClick={() => {
                    setShowForm(true);
                    setSelectedAddress(null);
                  }}
                  aria-label="নতুন ঠিকানা যোগ করুন"
                  className="text-sm font-semibold text-orange-600 hover:text-orange-700 transition"
                >
                  + Add New
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {savedAddresses.map((addr) => (
                  <div
                    key={addr._id}
                    onClick={() => setSelectedAddress(addr)}
                    className={`relative p-4 rounded-xl border-2 cursor-pointer transition-all duration-200 ${
                      selectedAddress?._id === addr._id
                        ? "border-orange-500 bg-orange-50/50 shadow-md"
                        : "border-gray-100 bg-gray-50 hover:border-gray-300"
                    }`}
                  >
                    {selectedAddress?._id === addr._id && (
                      <div className="absolute top-3 right-3 bg-orange-500 rounded-full p-1">
                        <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                    )}
                    <p className="font-bold text-gray-800 mb-1">{addr.fullName}</p>
                    <div className="flex items-center text-sm text-gray-700 mb-1">
                      <span className="opacity-70 mr-1">📞</span> {addr.phone}
                    </div>
                    <p className="text-sm text-gray-600 leading-relaxed">
                      {addr.house && <span>{addr.house}, </span>}
                      {addr.address}
                    </p>
                    <p className="text-xs text-gray-500 mt-2 uppercase tracking-wide">
                      {[addr.upazila?.name, addr.district?.name, addr.division?.name].filter(Boolean).join(" • ")}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold text-gray-800">Delivery Information</h2>
                {savedAddresses.length > 0 && (
                  <button
                    onClick={() => setShowForm(false)}
                    className="text-sm font-semibold text-orange-600 hover:text-orange-700 transition"
                  >
                    ← সেভ করা ঠিকানা
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Name */}
                <div>
                  <label className="text-sm font-semibold text-gray-700 mb-1.5 block">পুরো নাম</label>
                  <input
                    name="fullName"
                    type="text"
                    autoComplete="name"
                    placeholder="আপনার নাম"
                    value={formData.fullName}
                    onChange={handleChange}
                    className={inputClass(errors.fullName)}
                  />
                  {errors.fullName && <p className="text-red-500 text-xs mt-1">{errors.fullName}</p>}
                </div>

                {/* Phone */}
                <div>
                  <label className="text-sm font-semibold text-gray-700 mb-1.5 block">মোবাইল নম্বর</label>
                  <input
                    name="phone"
                    type="tel"
                    inputMode="numeric"
                    maxLength={20}
                    autoComplete="tel"
                    placeholder="01XXXXXXXXX"
                    value={formData.phone}
                    onChange={handleChange}
                    className={inputClass(errors.phone)}
                  />
                  {errors.phone ? (
                    <p className="text-red-500 text-xs mt-1">{errors.phone}</p>
                  ) : (
                    <p className="text-gray-400 text-[11px] mt-1">অর্ডার শেষ করতে সমস্যা হলে আমরা এই নম্বরে যোগাযোগ করতে পারি।</p>
                  )}
                </div>

                {/* District */}
                <div className="sm:col-span-2">
                  <label className="text-sm font-semibold text-gray-700 mb-1.5 block">জেলা</label>
                  <select
                    name="district"
                    value={formData.district}
                    onChange={handleChange}
                    className={inputClass(errors.district)}
                  >
                    <option value="">জেলা সিলেক্ট করুন</option>
                    <optgroup label="ঢাকা সিটি">
                      <option value="dhaka_north">Dhaka North (ঢাকা উত্তর)</option>
                      <option value="dhaka_south">Dhaka South (ঢাকা দক্ষিণ)</option>
                    </optgroup>
                    <optgroup label="সব জেলা">
                      {districts.map((d) => (
                        <option key={d._id} value={d._id}>
                          {norm(d.name) === "dhaka" ? "Dhaka (সাভার, কেরানীগঞ্জ ও অন্যান্য এলাকা)" : d.name}
                          {norm(d.name) !== "dhaka" && d.bn_name ? ` (${d.bn_name})` : ""}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                  {errors.district && <p className="text-red-500 text-xs mt-1">{errors.district}</p>}
                </div>

                {/* Full address */}
                <div className="sm:col-span-2">
                  <label className="text-sm font-semibold text-gray-700 mb-1.5 block">
                    House No / Floor / Street / Village
                  </label>
                  <textarea
                    name="house"
                    rows={3}
                    placeholder="বাড়ি নম্বর, ফ্লোর, রাস্তা, গ্রাম/এলাকা, থানা ইত্যাদি"
                    value={formData.house}
                    onChange={handleChange}
                    className={`${inputClass(errors.house)} h-auto py-3 resize-none`}
                  />
                  {errors.house && <p className="text-red-500 text-xs mt-1">{errors.house}</p>}
                </div>
              </div>
            </div>
          )}

          {/* ---------- PACKAGE PRODUCTS ---------- */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold text-gray-800">Package 1 of {cartItems.length}</h2>
              <p className="text-sm text-gray-500 italic">
                Shipped by <span className="font-semibold text-green-400 not-italic">SteadFast</span>
              </p>
            </div>

            <p className="text-sm font-medium text-gray-700 mb-2">Delivery or Pickup</p>

            {allFreeDelivery && (
              <div className="w-full sm:w-72 border-2 border-green-500 rounded-lg p-4 bg-green-50/20 relative mb-2">
                <div className="flex items-start gap-3">
                  <div className="w-5 h-5 bg-green-500 rounded-full flex items-center justify-center mt-0.5">
                    <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <div>
                    <p className="font-bold text-gray-800 text-sm italic leading-none mb-1">FREE</p>
                    <p className="text-gray-600 text-[13px]">Standard Delivery</p>
                    <p className="mt-4 text-gray-500 text-xs font-medium">3-5 কার্যদিবসের মধ্যে ডেলিভারি</p>
                  </div>
                </div>
              </div>
            )}

            {hasPaidDelivery && (
              <div className="w-full sm:w-72 border-2 border-cyan-500 rounded-lg p-4 bg-cyan-50/20 relative">
                <div className="flex items-start gap-3">
                  <div className="w-5 h-5 bg-cyan-500 rounded-full flex items-center justify-center mt-0.5">
                    <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <div>
                    <p className="font-bold text-gray-800 text-sm italic leading-none mb-1">Delivery Fee Applied</p>
                    <p className="text-gray-600 text-[13px]">Standard Delivery</p>
                    <p className="mt-4 text-gray-500 text-xs font-medium">3-5 কার্যদিবসের মধ্যে ডেলিভারি</p>
                  </div>
                </div>
              </div>
            )}

            {cartItems.map((product) => {
              const discount = product.oldprice
                ? Math.round(((product.oldprice - product.price) / product.oldprice) * 100)
                : 0;

              return (
                <div key={cartKeyOf(product)} className="flex items-center py-4 border-t border-gray-100 mt-2 gap-3 sm:gap-6">
                  <div className="w-16 h-16 sm:w-24 sm:h-24 bg-gray-50 rounded-lg shrink-0 flex items-center justify-center border overflow-hidden">
                    <img src={product.images?.[0]} alt={product.title} className="object-cover w-full h-full" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm sm:text-[15px] font-bold text-gray-800 truncate leading-tight">{product.title}</h3>
                    <p className="text-[10px] sm:text-xs text-gray-500">
                      {product.selectedVariant?.label && <span className="font-semibold">{product.selectedVariant.label} · </span>}
                      Color: {product.selectedColor || "N/A"}
                    </p>

                    <div className="flex items-baseline gap-2 mt-1 sm:hidden">
                      <span className="text-orange-600 font-bold text-base">৳{product.price}</span>
                      {product.oldprice && (
                        <span className="text-[12px] font-medium line-through text-gray-400">৳{product.oldprice}</span>
                      )}
                    </div>
                  </div>

                  <div className="hidden sm:flex flex-col items-center">
                    <p className="text-xl text-orange-600 font-black">৳ {product.price}</p>
                    {product.oldprice && <p className="text-xs line-through text-gray-400">৳ {product.oldprice}</p>}
                    {discount > 0 && <p className="text-xs font-bold text-green-600">-{discount}%</p>}
                  </div>

                  <div className="flex flex-col items-end gap-1 sm:gap-2 shrink-0">
                    <p className="text-[10px] sm:text-xs">
                      Qty: <span className="font-bold">{product.quantity || 1}</span>
                    </p>
                    <button
                      onClick={() => handleRemove(cartKeyOf(product))}
                      disabled={cartItems.length <= 1}
                      aria-label="আইটেম রিমুভ করুন"
                      className={`p-1.5 sm:p-2 rounded-full transition-all duration-300 shadow-sm ${
                        cartItems.length > 1
                          ? "bg-gray-50 hover:bg-red-100 text-gray-400 hover:text-red-500"
                          : "bg-gray-50 text-gray-200 cursor-not-allowed opacity-50"
                      }`}
                    >
                      <Trash2 size={16} className="sm:w-5 sm:h-5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ================= RIGHT SIDE SUMMARY ================= */}
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <div className="flex justify-between mb-2">
              <span>Items Total ({cartItems.length} Item)</span>
              <span className="font-semibold">৳ {itemsTotal}</span>
            </div>

            <div className="flex justify-between mb-4">
              <span>Delivery Fee</span>
              <span className="text-orange-600 font-semibold">
                {locationChosen ? (deliveryFee > 0 ? `৳ ${deliveryFee}` : "Free") : "Select District"}
              </span>
            </div>

            {locationChosen && deliveryFee > 0 && districtName && (
              <p className="text-xs text-gray-400 -mt-2 mb-4 text-right">{districtName}-এ ডেলিভারি চার্জ</p>
            )}

            {/* 🎟️ Coupon */}
            <div className="mb-4">
              {coupon ? (
                <div className="flex items-center justify-between gap-2 bg-green-50 border border-green-200 rounded-xl px-3 py-2.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <Tag size={16} className="text-green-600 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-green-700">{coupon.code}</p>
                      <p className="text-xs text-green-700/80">
                        {coupon.freeDelivery ? "ডেলিভারি চার্জ ফ্রি" : `৳${discount} ছাড়`}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={removeCoupon}
                    aria-label="Coupon সরান"
                    className="p-1.5 rounded-full hover:bg-green-100 text-green-700"
                  >
                    <X size={16} />
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex gap-2">
                    <input
                      value={couponInput}
                      onChange={(e) => {
                        setCouponInput(e.target.value.toUpperCase());
                        if (couponError) setCouponError("");
                      }}
                      onKeyDown={(e) => e.key === "Enter" && applyCoupon()}
                      placeholder="Coupon code"
                      aria-label="Coupon code"
                      className="flex-1 min-w-0 border border-gray-200 rounded-xl px-3 py-2.5 text-sm uppercase outline-none focus:border-orange-500"
                    />
                    <button
                      type="button"
                      onClick={() => applyCoupon()}
                      disabled={couponLoading || !couponInput.trim()}
                      className="px-4 rounded-xl bg-[#022043] text-white text-sm font-semibold disabled:opacity-50 flex items-center gap-1"
                    >
                      {couponLoading ? <Loader2 size={16} className="animate-spin" /> : "Apply"}
                    </button>
                  </div>
                  {couponError && <p className="text-xs text-red-600 mt-1.5">{couponError}</p>}
                </>
              )}
            </div>

            {discount > 0 && (
              <div className="flex justify-between mb-4 text-green-700">
                <span>Coupon ছাড়</span>
                <span className="font-semibold">-৳ {discount}</span>
              </div>
            )}

            <div className="flex justify-between border-t pt-4">
              <span className="font-bold">Total</span>
              <span className="text-2xl font-bold text-orange-600">৳ {grandTotal}</span>
            </div>

            {!online && (
              <p className="mt-6 -mb-3 text-sm font-semibold text-red-600 bg-red-50 rounded-xl px-3 py-2 text-center">
                📶 ইন্টারনেট সংযোগ নেই — সংযোগ ফিরলে অর্ডার করুন, আপনার তথ্য রাখা আছে
              </p>
            )}
            <button
              onClick={handleConfirmOrder}
              disabled={submitting}
              className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-60 disabled:cursor-not-allowed text-white font-bold py-4 rounded-xl mt-6 transition-colors"
            >
              {submitting
                ? retrying
                  ? `নেটওয়ার্ক দুর্বল, আবার চেষ্টা হচ্ছে (${retrying}/2)...`
                  : "অর্ডার হচ্ছে..."
                : "Confirm Order"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Checkout;
