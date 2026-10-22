import React, { useState, useRef, useEffect } from "react";
import { thumbImage, detailImage } from "../utils/imageOptimizer";
import { trackViewContent } from "../utils/metaPixel";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import {
  ShoppingCart,
  Heart,
  Star,
  Minus,
  Plus,
  ShieldCheck,
  Truck,
  ArrowRight,
} from "lucide-react";
import { useCart } from "../context/CartContext";
import api from "../api";
import toast from "react-hot-toast";
import TrendingProducts from "../components/TrendingProducts";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  productQueryKey,
  fetchProductById,
  findCachedProduct,
  toCartItem,
} from "../utils/productQueries";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";
import RelatedProducts from "../components/relatedProducts/RelatedProducts";
import ShareButton from "../components/ShareButton";
import useSeo from "../hooks/useSeo";
import { useWishlist } from "../context/WishlistContext";
import { prefetchCheckout } from "../utils/checkoutData";

export default function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const wish = useWishlist();

  const [quantity, setQuantity] = useState(1);
  const [clicked, setClicked] = useState(false);
  const [hasRelated, setHasRelated] = useState(null);
  const [selectedImage, setSelectedImage] = useState(null);
  const [selectedColor, setSelectedColor] = useState("");
  const [selectedVariantId, setSelectedVariantId] = useState(null);

  const location = useLocation();
  const queryClient = useQueryClient();

  // ⚡ Card থেকে আসা data / আগে লোড হওয়া list থেকে product → page সাথে সাথে দেখায়,
  // বাকি details (description, reviews) background এ আসে
  const preview =
    location.state?.preview?._id === id
      ? location.state.preview
      : findCachedProduct(queryClient, id);

  const {
    data: product,
    isLoading,
    isError,
    isPlaceholderData,
  } = useQuery({
    queryKey: productQueryKey(id),
    queryFn: () => fetchProductById(id),
    placeholderData: preview,
    retry: 1,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 30,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  // নতুন product খুললে প্রথম ছবি/রঙ select হবে (placeholder → full data তে আবার reset হবে না)
  React.useEffect(() => {
    if (product) {
      /* eslint-disable react-hooks/set-state-in-effect -- নতুন product খুললে বাছাই reset করা ইচ্ছাকৃত */
      setSelectedImage(product.images?.[0]);
      setSelectedColor(product.colors?.[0]);
      // প্রথম যে size/variant stock এ আছে সেটা বাছাই
      const firstVariant = product.variants?.find((v) => v.stock > 0) || product.variants?.[0];
      setSelectedVariantId(firstVariant?._id || null);
      setQuantity(1);
      setClicked(false);
      setHasRelated(null);
      /* eslint-enable react-hooks/set-state-in-effect */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product?._id]);

  // ⚡ Order Now চাপলে যেন সাথে সাথে checkout খোলে — page এর file আর জেলার list আগেই আনা
  useEffect(() => {
    prefetchCheckout(queryClient);
  }, [queryClient]);

  // 🎛️ বাছাই করা variant অনুযায়ী দাম/stock (variant না থাকলে product এর)
  const variants = product?.variants || [];
  const variant = variants.find((v) => String(v._id) === String(selectedVariantId)) || null;
  const view = {
    price: variant ? variant.price : product?.price,
    oldprice: variant ? variant.oldprice : product?.oldprice,
    stock: variant ? variant.stock : product?.stock,
    inStock: variant ? variant.stock > 0 : Boolean(product?.inStock),
  };

  // 🔍 Google: product এর নাম, বিবরণ, দাম, rating
  useSeo({
    title: product?.title,
    description: product?.description || (product ? `${product.title} — মাত্র ৳${product.price}। সারা বাংলাদেশে ক্যাশ অন ডেলিভারি।` : undefined),
    image: product?.images?.[0],
    path: `/product/${id}`,
    jsonLd: product
      ? {
          "@context": "https://schema.org",
          "@type": "Product",
          name: product.title,
          image: (product.images || []).slice(0, 5),
          description: String(product.description || product.title).slice(0, 500),
          sku: String(product._id),
          brand: product.brand ? { "@type": "Brand", name: product.brand } : undefined,
          category: product.category,
          offers: {
            "@type": "AggregateOffer",
            priceCurrency: "BDT",
            lowPrice: variants.length ? Math.min(...variants.map((v) => v.price)) : product.price,
            highPrice: variants.length ? Math.max(...variants.map((v) => v.price)) : product.price,
            offerCount: variants.length || 1,
            availability: product.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
            url: `${window.location.origin}/product/${product._id}`,
          },
          ...(product.totalRatings > 0
            ? { aggregateRating: { "@type": "AggregateRating", ratingValue: Number(product.rating || 0).toFixed(1), reviewCount: product.totalRatings } }
            : {}),
        }
      : undefined,
  });

  // Meta Pixel: ViewContent (প্রতিটি প্রোডাক্টের জন্য একবার)
  useEffect(() => {
    if (product?._id) trackViewContent(product);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product?._id]);

  const handleRequestStock = async () => {
    const request = api.post("/api/products/request-stock", {
      productId: product._id,
      userName: "guest",
    });

    toast.promise(
      request,
      {
        loading: "অনুরোধ পাঠানো হচ্ছে...",
        success: () => {
          setClicked(true);
          return "রিকোয়েস্ট সফল হয়েছে! 📩";
        },
        error: (err) =>
          err.response?.data?.message || "সার্ভার সমস্যা, আবার চেষ্টা করুন",
      },
      {
        style: { borderRadius: "12px", fontWeight: "500" },
        success: { duration: 3000 },
      }
    );
  };

  const swiperRef = useRef(null);

  useEffect(() => {
    if (swiperRef.current && product?.images?.length) {
      const index = product.images.indexOf(selectedImage);
      if (index !== -1) {
        swiperRef.current.slideTo(index);
      }
    }
  }, [selectedImage, product?.images]);

  // শুধু তখনই loading দেখাবে যখন হাতে কোনো data নেই (যেমন সরাসরি link এ ঢুকলে)
  if (isLoading && !product) {
    return (
      <div className="min-h-screen bg-[#FBF4EC]">
        <div className="max-w-7xl mx-auto md:px-6 lg:px-8 md:py-10">
          <div className="bg-white md:rounded-3xl border border-[#F3E6DA] grid grid-cols-1 md:grid-cols-2 gap-6 p-0 md:p-8 animate-pulse">
            <div className="aspect-square md:aspect-auto md:h-140 bg-[#F3E6DA]/60 md:rounded-2xl" />
            <div className="p-4 md:p-4 space-y-4">
              <div className="h-6 w-3/4 bg-[#F3E6DA] rounded" />
              <div className="h-4 w-1/3 bg-[#F3E6DA] rounded" />
              <div className="h-9 w-1/2 bg-[#F3E6DA] rounded" />
              <div className="h-10 w-full bg-[#F3E6DA] rounded-xl" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Product না পেলে (delete/unpublish হয়ে গেলে বা ভুল link) আগে চিরকাল "Loading..." আটকে থাকত
  if (isError || !product) {
    return (
      <div className="flex flex-col gap-4 justify-center items-center h-[70vh] bg-[#FBF4EC] px-6 text-center">
        <p className="text-[#022043] font-bold text-lg">Product টি পাওয়া যায়নি 😕</p>
        <button
          onClick={() => navigate("/")}
          className="px-5 py-2.5 rounded-xl bg-[#FC6701] text-white font-bold text-sm"
        >
          Home এ ফিরে যান
        </button>
      </div>
    );
  }

  const images = product.images?.length ? product.images : [];
  const reviews = product.reviews || [];
  const rawSpecs = product.specifications || [];
  const specList = (Array.isArray(rawSpecs) ? rawSpecs : [rawSpecs])
    // নতুন লাইন, • অথবা কমা দিয়ে আলাদা (কিন্তু "1,000 mAh" এর কমা না)
    .flatMap((x) => String(x).split(/\r?\n|•|,\s+|,(?=\D)/))
    .map((x) => x.trim().replace(/^-\s*/, ""))
    .filter(Boolean);

  // Cart/Checkout এ যাবে বাছাই করা variant এর দাম
  const variantFields = variant
    ? { price: variant.price, oldprice: variant.oldprice, stock: variant.stock, selectedVariant: { _id: variant._id, label: variant.label } }
    : {};

  const handleAddToCart = () => {
    if (variants.length && !variant) {
      toast.error(`${product.variantLabel || "Size"} বাছাই করুন`);
      return;
    }
    if (!view.inStock) {
      toast.error("এই product টি এখন Stock এ নেই");
      return;
    }
    addToCart({
      ...toCartItem(product),
      ...variantFields,
      quantity,
      selectedColor,
      selectedImage,
    });
    toast.success("Cart-এ Add করা হয়েছে! 🛍️", {
      duration: 2000,
      id: "cart-toast",
      style: {
        borderRadius: "12px",
        background: "#022043",
        color: "#fff",
        zIndex: 9999,
      },
    });
  };

  const handleOrderNow = () => {
    const colorToUse = selectedColor || product.colors?.[0] || "";
    const imageToUse = selectedImage || product.images?.[0] || "";
    navigate("/checkout", {
      state: {
        productDetails: {
          ...toCartItem(product),
          ...variantFields,
          quantity,
          selectedColor: colorToUse,
          selectedImage: imageToUse,
        },
      },
    });
  };

  const discount = view.oldprice > view.price
    ? Math.round(((view.oldprice - view.price) / view.oldprice) * 100)
    : 0;

  return (
    <div className="min-h-screen bg-[#FBF4EC] pb-20 md:pb-10">
      <div className="max-w-7xl mx-auto px-0 md:px-6 lg:px-8 py-0 md:py-6">
        <div className="bg-white md:rounded-3xl shadow-sm overflow-hidden md:border border-[#F3E6DA]">
          <div className="grid grid-cols-1 md:grid-cols-2">
            {/* Left - Images */}
            <div className="p-0 md:p-6 bg-white">
              <div className="md:sticky md:top-6">
                <div className="aspect-square rounded-0 md:rounded-2xl overflow-hidden bg-[#FBF4EC] group relative">
                  <Swiper
                    onSwiper={(swiper) => (swiperRef.current = swiper)}
                    onSlideChange={(swiper) => {
                      if (!images.length) return;
                      setSelectedImage(images[swiper.activeIndex]);
                    }}
                    className="w-full h-full"
                  >
                    {images.length === 0 && (
                      <SwiperSlide>
                        <div className="w-full h-full flex items-center justify-center text-gray-400 text-sm">
                          No image
                        </div>
                      </SwiperSlide>
                    )}
                    {images.map((img, i) => (
                      <SwiperSlide key={i}>
                        <img
                          src={detailImage(img)}
                          alt={product?.title}
                          loading={i === 0 ? "eager" : "lazy"}
                          fetchPriority={i === 0 ? "high" : "auto"}
                          decoding="async"
                          className="w-full h-full object-contain mix-blend-multiply transition-transform duration-500 group-hover:scale-110"
                        />
                      </SwiperSlide>
                    ))}

                    {discount > 0 && (
                      <span className="absolute top-3 left-3 z-10 bg-[#FC6701] text-white text-[10px] md:text-xs font-bold px-2.5 py-1 rounded-full shadow-lg">
                        -{discount}% OFF
                      </span>
                    )}
                  </Swiper>
                </div>

                {/* Thumbnails */}
                <div className="flex gap-2 mt-2 md:mt-3 px-3 md:px-0 overflow-x-auto no-scrollbar">
                  {images.map((img, i) => (
                    <button
                      key={i}
                      onClick={() => setSelectedImage(img)}
                      className={`relative min-w-15 h-15 md:min-w-17.5 md:h-17.5 rounded-lg md:rounded-xl overflow-hidden border-2 transition-all ${
                        selectedImage === img
                          ? "border-[#FC6701] ring-2 ring-[#FC6701]/20"
                          : "border-gray-100 opacity-60"
                      }`}
                    >
                      <img
                        src={thumbImage(img)}
                        loading="lazy"
                        alt="thumbnail"
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right - Product Info */}
            <div className="px-4 pt-3 pb-4 md:p-8 md:border-l border-[#F3E6DA]">
              <div className="flex flex-col gap-1.5 mb-3 md:mb-4">
                <h1
                  className={`font-extrabold text-[#022043] leading-tight transition-all duration-300 ${
                    product.title.split(" ").length > 3
                      ? "text-base md:text-2xl"
                      : "text-lg md:text-2xl"
                  }`}
                >
                  {product.title}
                </h1>

                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center bg-yellow-50 px-2 py-0.5 rounded-lg border border-yellow-100">
                      <Star
                        size={12}
                        className="text-yellow-500 fill-yellow-500"
                      />
                      <span className="ml-1 text-xs font-black text-yellow-700">
                        {Number(product.rating || 0).toFixed(1)}
                      </span>
                    </div>
                    <span className="text-gray-300 text-[10px]">|</span>
                    <span className="text-gray-500 text-[10px] font-bold uppercase tracking-tight">
                      {product.totalRatings} Ratings
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => wish.toggle(product)}
                      aria-label="উইশলিস্টে যোগ করুন"
                      className="p-2 rounded-full bg-[#FBF4EC]"
                    >
                      <Heart
                        size={18}
                        className={
                          wish.has(product._id)
                            ? "text-red-500 fill-red-500"
                            : "text-gray-400"
                        }
                      />
                    </button>
                    <ShareButton
                      title={product.title}
                      price={view.price}
                      path={`/product/${product._id}`}
                      productId={product._id}
                    />
                  </div>
                </div>
              </div>

              {/* Price */}
              <div className="mb-4 md:mb-5 pb-4 md:pb-5 border-b border-[#F3E6DA]">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-1">
                  <span className="text-2xl md:text-4xl font-black text-[#FC6701]">
                    ৳{view.price}
                  </span>
                  {view.oldprice > view.price && (
                    <span className="text-base md:text-xl text-gray-400 line-through">
                      ৳{view.oldprice}
                    </span>
                  )}
                  {discount > 0 && (
                    <span className="text-[#FC6701] text-sm font-semibold bg-[#FC6701]/10 px-2 py-0.5 rounded">
                      -{discount}% OFF
                    </span>
                  )}
                </div>
                <p
                  className={`text-[11px] font-bold ${
                    view.inStock ? "text-green-600" : "text-red-500"
                  }`}
                >
                  {view.inStock ? "✓ In Stock" : "✕ Out of Stock"}
                </p>
              </div>

              {/* 🎛️ Size / variant — আলাদা দাম ও stock */}
              {variants.length > 0 && (
                <div className="mb-4 md:mb-5">
                  <h3 className="text-xs font-bold text-[#022043] mb-2">
                    {product.variantLabel || "Size"}:{" "}
                    <span className="font-semibold text-gray-500">{variant?.label || "বাছাই করুন"}</span>
                  </h3>
                  <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={product.variantLabel || "Size"}>
                    {variants.map((v) => {
                      const active = String(v._id) === String(selectedVariantId);
                      const out = v.stock <= 0;
                      return (
                        <button
                          key={v._id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          disabled={out}
                          onClick={() => {
                            setSelectedVariantId(v._id);
                            setQuantity(1);
                          }}
                          className={`relative px-3.5 py-1.5 md:px-4 md:py-2 rounded-lg md:rounded-xl border-2 text-left transition-all ${
                            active
                              ? "border-[#FC6701] bg-[#FC6701]/5"
                              : out
                              ? "border-gray-100 bg-gray-50 text-gray-300 cursor-not-allowed line-through"
                              : "border-gray-100 bg-white hover:border-[#FC6701]/40"
                          }`}
                        >
                          <span className={`block text-xs font-bold ${active ? "text-[#FC6701]" : out ? "" : "text-gray-700"}`}>{v.label}</span>
                          <span className={`block text-[11px] ${out ? "" : "text-gray-500"}`}>{out ? "Stock নেই" : `৳${v.price}`}</span>
                        </button>
                      );
                    })}
                  </div>
                  {variant && variant.stock > 0 && variant.stock <= 5 && (
                    <p className="text-[11px] font-semibold text-red-500 mt-2">মাত্র {variant.stock}টি বাকি!</p>
                  )}
                </div>
              )}

              {/* Colors — রঙ না থাকলে পুরো অংশই দেখাবে না */}
              {product.colors?.length > 0 && (
              <div className="mb-4 md:mb-5">
                <h3 className="text-xs font-bold text-[#022043] mb-2">
                  রঙ: <span className="font-semibold text-gray-500">{selectedColor}</span>
                </h3>
                <div className="flex flex-wrap gap-2">
                  {product.colors?.map((color) => (
                    <button
                      key={color}
                      onClick={() => setSelectedColor(color)}
                      aria-label={`রঙ নির্বাচন করুন: ${color}`}
                      className={`px-4 py-1.5 md:px-6 md:py-2.5 rounded-lg md:rounded-xl text-xs font-bold border-2 transition-all ${
                        selectedColor === color
                          ? "border-[#FC6701] bg-[#FC6701] text-white"
                          : "border-gray-100 bg-white text-gray-600 hover:border-[#FC6701]/40"
                      }`}
                    >
                      {color}
                    </button>
                  ))}
                </div>
              </div>
              )}

              {/* Desktop Actions */}
              <div className="hidden md:block mb-5 space-y-4">
                <div className="flex items-center gap-4">
                  <span className="text-sm font-bold text-gray-500 uppercase tracking-wider">
                    Quantity:
                  </span>
                  <div className="flex items-center bg-[#FBF4EC] rounded-xl p-1">
                    <button
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      aria-label="Decrease quantity"
                      className="p-2 hover:bg-white rounded-lg transition-all"
                    >
                      <Minus size={18} />
                    </button>
                    <span className="w-10 text-center font-bold text-lg text-[#022043]">
                      {quantity}
                    </span>
                    <button
                      onClick={() =>
                        setQuantity((q) => Math.min(view.stock || 10, q + 1))
                      }
                      aria-label="Increase quantity"
                      className="p-2 hover:bg-white rounded-lg transition-all"
                    >
                      <Plus size={18} />
                    </button>
                  </div>
                </div>

                <div className="flex gap-4 w-full">
                  {/* Add to Cart */}
                  <button
                    onClick={handleAddToCart}
                    disabled={!view.inStock}
                    className="disabled:opacity-40 disabled:cursor-not-allowed flex-1 h-14 bg-white border-2 border-[#FC6701] text-[#FC6701] rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-[#FC6701]/5 transition-all active:scale-95"
                  >
                    <ShoppingCart size={20} /> Add to Cart
                  </button>

                  {/* Order Now / Request Stock */}
                  <button
                    onClick={view.inStock ? handleOrderNow : handleRequestStock}
                    disabled={!view.inStock && clicked}
                    className={`flex-1 h-14 rounded-2xl font-bold shadow-lg transition-all active:scale-95 flex items-center justify-center gap-2 ${
                      view.inStock
                        ? "bg-[#FC6701] text-white hover:bg-[#e05a00] shadow-[#FC6701]/20"
                        : clicked
                        ? "bg-gray-400 text-white cursor-not-allowed shadow-none"
                        : "bg-red-500 text-white shadow-red-100 hover:bg-red-600"
                    }`}
                  >
                    {view.inStock
                      ? "Order Now"
                      : clicked
                      ? "Requested"
                      : "Request Stock"}
                  </button>
                </div>
              </div>

              {/* Features */}
              <div className="grid grid-cols-2 gap-3 pt-4 border-t border-[#F3E6DA]">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-green-50 rounded-lg text-green-600">
                    <Truck size={16} />
                  </div>
                  <span className="text-[10px] font-bold text-gray-600">
                    Fast Delivery
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-[#FC6701]/10 rounded-lg text-[#FC6701]">
                    <ShieldCheck size={16} />
                  </div>
                  <span className="text-[10px] font-bold text-gray-600">
                    100% Original
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Details → Reviews */}
        <div className="mt-3 md:mt-5 px-3 md:px-0 space-y-3 md:space-y-4">
          {/* Description + Specifications একটা card এ (আলাদা card এ অনেক ফাঁকা জায়গা হচ্ছিল) */}
          {(isPlaceholderData || product.description || specList.length > 0) && (
            <div className="bg-white p-4 md:p-7 rounded-2xl md:rounded-3xl border border-[#F3E6DA]">
              <h2 className="text-base md:text-xl font-bold text-[#022043] mb-3">
                Product Details
              </h2>
              {isPlaceholderData ? (
                <div className="space-y-2 animate-pulse">
                  <div className="h-3 bg-[#F3E6DA] rounded w-full" />
                  <div className="h-3 bg-[#F3E6DA] rounded w-5/6" />
                  <div className="h-3 bg-[#F3E6DA] rounded w-2/3" />
                </div>
              ) : (
                <>
                  {product.description && (
                    <p className="text-sm md:text-[15px] text-gray-600 leading-relaxed whitespace-pre-line">
                      {product.description}
                    </p>
                  )}

                  {specList.length > 0 && (
                    <div className={product.description ? "mt-4 pt-4 border-t border-[#F3E6DA]" : ""}>
                      <h3 className="text-sm font-bold text-[#022043] mb-2">Specifications</h3>
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
                        {specList.map((spec, i) => (
                          <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                            <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#FC6701] shrink-0" />
                            <span className="leading-relaxed">{spec}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* Reviews */}
          <div className="bg-white p-4 md:p-7 rounded-2xl md:rounded-3xl border border-[#F3E6DA]">
            <div className="flex justify-between items-center mb-3 md:mb-4">
              <div>
                <h2 className="text-base md:text-xl font-bold text-[#022043]">
                  Customer Reviews
                </h2>
                {reviews.length > 0 && (
                  <p className="text-xs text-gray-500 mt-0.5 flex items-center gap-1">
                    <Star size={12} className="text-yellow-500 fill-yellow-500" />
                    <span className="font-bold text-gray-700">{Number(product.rating || 0).toFixed(1)}</span>
                    <span>· {reviews.length} টি review</span>
                  </p>
                )}
              </div>
              {reviews.length > 0 && (
                <button
                  onClick={() => navigate(`/product/${product._id}/reviews`)}
                  className="flex items-center gap-1 text-[#FC6701] font-bold text-sm hover:underline"
                >
                  See All ({reviews.length}) <ArrowRight size={16} />
                </button>
              )}
            </div>

            {reviews.length === 0 ? (
              <p className="text-sm text-gray-500">এখনো কোনো review নেই।</p>
            ) : (
              <div className="divide-y divide-[#F3E6DA]">
                {reviews.slice(0, 4).map((review, i) => {
                  // আগে নাম না পেলে সবসময় "Verified Buyer" দেখাত
                  const reviewerName = review.user?.name || review.name || "Customer";
                  return (
                    <div key={review._id || i} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-[#FC6701]/10 flex items-center justify-center font-bold text-sm text-[#FC6701] uppercase shrink-0">
                          {reviewerName[0]}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="font-bold text-gray-900 text-sm">{reviewerName}</h4>
                            {review.verifiedPurchase && (
                              <span className="text-[10px] font-semibold text-green-700 bg-green-50 px-1.5 py-0.5 rounded flex items-center gap-0.5">
                                <ShieldCheck size={11} /> Verified purchase
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="flex text-yellow-400">
                              {[...Array(5)].map((_, idx) => (
                                <Star
                                  key={idx}
                                  size={12}
                                  fill={idx < (review.rating || 0) ? "currentColor" : "none"}
                                />
                              ))}
                            </div>
                            {review.createdAt && (
                              <span className="text-[11px] text-gray-400">
                                {new Date(review.createdAt).toLocaleDateString("en-GB")}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <p className="text-gray-700 text-sm mt-1.5 pl-12 leading-relaxed">
                        {review.comment}
                      </p>
                      {review.images?.length > 0 && (
                        <div className="flex gap-2 mt-2 pl-12">
                          {review.images.slice(0, 3).map((img, k) => (
                            <img
                              key={k}
                              src={thumbImage(img)}
                              alt=""
                              loading="lazy"
                              className="w-14 h-14 rounded-lg object-cover border border-[#F3E6DA]"
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {!isPlaceholderData && (
          <RelatedProducts
            category={product?.category}
            currentId={product?._id}
            onResult={(data) => setHasRelated(data.length > 0)}
          />

          )}

          {hasRelated === false && <TrendingProducts />}
        </div>
      </div>

      {/* Mobile Sticky Bottom Bar */}
      <div className="fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-lg border-t border-[#F3E6DA] p-4 flex items-center gap-3 z-50 md:hidden shadow-lg">
        <div className="flex items-center bg-[#FBF4EC] rounded-xl">
          <button
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            className="p-3"
          >
            <Minus size={16} />
          </button>
          <span className="w-6 text-center font-bold text-sm text-[#022043]">
            {quantity}
          </span>
          <button
            onClick={() =>
              setQuantity((q) => Math.min(view.stock || 10, q + 1))
            }
            className="p-3"
          >
            <Plus size={16} />
          </button>
        </div>

        <button
          onClick={view.inStock ? handleOrderNow : handleRequestStock}
          disabled={!view.inStock && clicked}
          className={`flex-[1.5] h-12 rounded-xl font-bold text-xs transition-all ${
            view.inStock
              ? "bg-[#FC6701] text-white hover:bg-[#e05a00]"
              : clicked
              ? "bg-gray-400 text-white cursor-not-allowed"
              : "bg-red-500 text-white hover:bg-red-600"
          }`}
        >
          {view.inStock
            ? "Order Now"
            : clicked
            ? "Requested"
            : "Request Stock"}
        </button>

        <button
          onClick={handleAddToCart}
          disabled={!view.inStock}
          className="disabled:opacity-40 flex-1 h-12 bg-[#022043] text-white rounded-xl font-bold text-xs flex items-center justify-center gap-2"
        >
          Cart
        </button>
      </div>
    </div>
  );
}