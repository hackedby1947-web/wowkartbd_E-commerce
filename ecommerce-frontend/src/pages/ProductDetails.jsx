import React, { useState, useRef, useEffect } from "react";
import { thumbImage } from "../utils/imageOptimizer";
import { useParams, useNavigate } from "react-router-dom";
import {
  ShoppingCart,
  Heart,
  Share2,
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
import { useQuery } from "@tanstack/react-query";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";
import RelatedProducts from "../components/relatedProducts/RelatedProducts";

export default function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();

  const [quantity, setQuantity] = useState(1);
  const [wishlist, setWishlist] = useState(false);
  const [clicked, setClicked] = useState(false);
  const [hasRelated, setHasRelated] = useState(null);
  const [selectedImage, setSelectedImage] = useState(null);
  const [selectedColor, setSelectedColor] = useState("");

  const fetchProduct = async () => {
    const res = await api.get(`/api/products`);
    return res.data.find((p) => p._id === id);
  };

  const { data: product, isLoading } = useQuery({
    queryKey: ["product", id],
    queryFn: fetchProduct,
    staleTime: 1000 * 60 * 10,
    gcTime: 1000 * 60 * 30,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  React.useEffect(() => {
    if (product) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSelectedImage(product.images?.[0]);
      setSelectedColor(product.colors?.[0]);
    }
  }, [product]);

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

  if (isLoading || !product || !product.images?.length) {
    return (
      <div className="flex justify-center items-center h-screen bg-[#FBF4EC]">
        <p className="text-[#022043] font-medium">Loading...</p>
      </div>
    );
  }

  const discount = product?.oldprice
    ? Math.round(((product.oldprice - product.price) / product.oldprice) * 100)
    : 0;

  return (
    <div className="min-h-screen bg-[#FBF4EC] pb-20 md:pb-10">
      <div className="max-w-7xl mx-auto px-0 md:px-6 lg:px-8 py-0 md:py-10">
        <div className="bg-white md:rounded-3xl shadow-sm overflow-hidden border border-[#F3E6DA]">
          <div className="grid grid-cols-1 md:grid-cols-2">
            {/* Left - Images */}
            <div className="p-0 md:p-8 bg-white">
              <div className="sticky top-10">
                <div className="aspect-square md:aspect-auto md:h-140 rounded-0 md:rounded-2xl overflow-hidden bg-[#FBF4EC] group relative">
                  <Swiper
                    onSwiper={(swiper) => (swiperRef.current = swiper)}
                    onSlideChange={(swiper) => {
                      if (!product?.images?.length) return;
                      setSelectedImage(product.images[swiper.activeIndex]);
                    }}
                    className="w-full h-full"
                  >
                    {product?.images?.map((img, i) => (
                      <SwiperSlide key={i}>
                        <img
                          src={img}
                          alt={product?.title}
                          className="w-full h-full object-cover mix-blend-multiply transition-transform duration-500 group-hover:scale-110"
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
                <div className="flex gap-2 mt-2 md:mt-6 px-3 md:px-0 overflow-x-auto md:pb-2 no-scrollbar">
                  {product?.images?.map((img, i) => (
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
            <div className="p-4 md:p-12 md:border-l border-[#F3E6DA]">
              <div className="flex flex-col gap-1 md:gap-2 md:mb-6">
                <h1
                  className={`font-extrabold text-[#022043] leading-tight transition-all duration-300 ${
                    product.title.split(" ").length > 3
                      ? "text-sm md:text-2xl"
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
                        {product.rating}
                      </span>
                    </div>
                    <span className="text-gray-300 text-[10px]">|</span>
                    <span className="text-gray-500 text-[10px] font-bold uppercase tracking-tight">
                      {product.totalRatings} Ratings
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setWishlist(!wishlist)}
                      aria-label="উইশলিস্টে যোগ করুন"
                      className="p-2 rounded-full bg-[#FBF4EC]"
                    >
                      <Heart
                        size={18}
                        className={
                          wishlist
                            ? "text-red-500 fill-red-500"
                            : "text-gray-400"
                        }
                      />
                    </button>
                    <button
                      aria-label="শেয়ার করুন"
                      className="p-2 rounded-full bg-[#FBF4EC]"
                    >
                      <Share2 size={18} className="text-gray-400" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Price */}
              <div className="mb-4 md:mb-8">
                <div className="flex items-center gap-3 mb-0.5">
                  <span className="text-2xl md:text-4xl font-black text-[#FC6701]">
                    ৳{product.price}
                  </span>
                  {product.oldprice && (
                    <span className="text-base md:text-xl text-gray-400 line-through">
                      ৳{product.oldprice}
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
                    product.inStock ? "text-green-600" : "text-red-500"
                  }`}
                >
                  {product.inStock ? "✓ In Stock" : "✕ Out of Stock"}
                </p>
              </div>

              {/* Colors */}
              <div className="mb-5 md:mb-8">
                <h3 className="text-[10px] font-bold text-[#022043] uppercase tracking-widest mb-2 md:mb-4">
                  Select Color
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

              {/* Desktop Actions */}
              <div className="hidden md:block mb-8 space-y-5">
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
                        setQuantity((q) => Math.min(product.stock || 10, q + 1))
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
                    onClick={() => {
                      addToCart({
                        ...product,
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
                    }}
                    className="flex-1 h-14 bg-white border-2 border-[#FC6701] text-[#FC6701] rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-[#FC6701]/5 transition-all active:scale-95"
                  >
                    <ShoppingCart size={20} /> Add to Cart
                  </button>

                  {/* Order Now / Request Stock */}
                  <button
                    onClick={
                      product.inStock
                        ? () => {
                            const colorToUse =
                              selectedColor || product.colors?.[0] || "";
                            const imageToUse =
                              selectedImage || product.images?.[0] || "";
                            navigate("/checkout", {
                              state: {
                                productDetails: {
                                  ...product,
                                  quantity,
                                  selectedColor: colorToUse,
                                  selectedImage: imageToUse,
                                },
                              },
                            });
                          }
                        : handleRequestStock
                    }
                    disabled={!product.inStock && clicked}
                    className={`flex-1 h-14 rounded-2xl font-bold shadow-lg transition-all active:scale-95 flex items-center justify-center gap-2 ${
                      product.inStock
                        ? "bg-[#FC6701] text-white hover:bg-[#e05a00] shadow-[#FC6701]/20"
                        : clicked
                        ? "bg-gray-400 text-white cursor-not-allowed shadow-none"
                        : "bg-red-500 text-white shadow-red-100 hover:bg-red-600"
                    }`}
                  >
                    {product.inStock
                      ? "Order Now"
                      : clicked
                      ? "Requested"
                      : "Request Stock"}
                  </button>
                </div>
              </div>

              {/* Features */}
              <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-[#F3E6DA]">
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

        {/* Description → Specifications → Reviews */}
        <div className="mt-10 px-4 md:px-0 space-y-8">
          {/* Description */}
          <div className="bg-white p-6 md:p-10 rounded-3xl border border-[#F3E6DA]">
            <h2 className="text-xl md:text-2xl font-bold text-[#022043] mb-5">
              Product Description
            </h2>
            <p className="text-gray-600 leading-relaxed whitespace-pre-line">
              {product.description}
            </p>
          </div>

          {/* Specifications */}
          <div className="bg-white p-6 md:p-10 rounded-3xl border border-[#F3E6DA]">
            <h2 className="text-xl md:text-2xl font-bold text-[#022043] mb-6">
              Product Specifications
            </h2>
            <ul className="space-y-3">
              {product.specifications
                ?.toString()
                .split(/\r?\n|•|-/)
                .map((spec, i) => {
                  const trimmedSpec = spec.trim();
                  return trimmedSpec ? (
                    <li
                      key={i}
                      className="flex items-start gap-3 text-sm text-gray-700"
                    >
                      <div className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#FC6701] shrink-0" />
                      <span className="leading-relaxed">{trimmedSpec}</span>
                    </li>
                  ) : null;
                })}
            </ul>
          </div>

          {/* Reviews */}
          <div className="bg-white p-6 md:p-10 rounded-3xl border border-[#F3E6DA]">
            <div className="flex justify-between items-center mb-8">
              <h2 className="text-xl md:text-2xl font-bold text-[#022043]">
                Customer Reviews
              </h2>
              <button
                onClick={() => navigate(`/product/${product._id}/reviews`)}
                className="flex items-center gap-2 text-[#FC6701] font-bold text-sm hover:underline"
              >
                See All ({product.reviews?.length || 0}){" "}
                <ArrowRight size={16} />
              </button>
            </div>

            <div className="space-y-6">
              {product.reviews?.slice(0, 4).map((review, i) => {
                const reviewerName = review.user?.name || "Verified Buyer";
                return (
                  <div
                    key={i}
                    className="pb-4 border-b border-gray-50 last:border-0"
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-10 h-10 rounded-full bg-[#FC6701]/10 flex items-center justify-center font-bold text-[#FC6701] uppercase">
                        {reviewerName[0]}
                      </div>
                      <div>
                        <h4 className="font-bold text-gray-900 text-sm">
                          {reviewerName}
                        </h4>
                        <div className="flex text-yellow-400">
                          {[...Array(5)].map((_, idx) => (
                            <Star
                              key={idx}
                              size={12}
                              fill={
                                idx < (review.rating || 5)
                                  ? "currentColor"
                                  : "none"
                              }
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                    <p className="text-gray-700 text-sm font-medium pl-13 leading-relaxed italic">
                      {review.comment}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          <RelatedProducts
            category={product?.category}
            currentId={product?._id}
            onResult={(data) => setHasRelated(data.length > 0)}
          />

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
              setQuantity((q) => Math.min(product.stock || 10, q + 1))
            }
            className="p-3"
          >
            <Plus size={16} />
          </button>
        </div>

        <button
          onClick={
            product.inStock
              ? () => {
                  const colorToUse =
                    selectedColor || product.colors?.[0] || "";
                  const imageToUse =
                    selectedImage || product.images?.[0] || "";
                  navigate("/checkout", {
                    state: {
                      productDetails: {
                        ...product,
                        quantity,
                        selectedColor: colorToUse,
                        selectedImage: imageToUse,
                      },
                    },
                  });
                }
              : handleRequestStock
          }
          disabled={!product.inStock && clicked}
          className={`flex-[1.5] h-12 rounded-xl font-bold text-xs transition-all ${
            product.inStock
              ? "bg-[#FC6701] text-white hover:bg-[#e05a00]"
              : clicked
              ? "bg-gray-400 text-white cursor-not-allowed"
              : "bg-red-500 text-white hover:bg-red-600"
          }`}
        >
          {product.inStock
            ? "Order Now"
            : clicked
            ? "Requested"
            : "Request Stock"}
        </button>

        <button
          onClick={() => {
            addToCart({
              ...product,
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
          }}
          className="flex-1 h-12 bg-[#022043] text-white rounded-xl font-bold text-xs flex items-center justify-center gap-2"
        >
          Cart
        </button>
      </div>
    </div>
  );
}