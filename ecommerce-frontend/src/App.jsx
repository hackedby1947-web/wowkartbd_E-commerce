import { Suspense, useEffect, useRef } from "react";
import lazyWithRetry from "./utils/lazyWithRetry";
import ErrorBoundary from "./components/ErrorBoundary";
import { preloadProductPage } from "./utils/productQueries";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { AuthProvider } from "./context/AuthProvider";
import CartProvider from './context/CartContext';
import { WishlistProvider } from './context/WishlistContext';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './queryClient';
import { Toaster } from "react-hot-toast";
import ProtectedRoute from "./components/ProtectedRoute";
import ScrollToTop from "./components/ScrollToTop";
import OrderContext from './context/OrderContext';
import useVisitorTracker from './hooks/useVisitorTracker.js';
import Layout from "./Layout";

// ✅ Lazy load — সব page/component আলাদা chunk এ লোড হবে
const Home               = lazyWithRetry(() => import("./pages/Home"));
const ProductDetails     = lazyWithRetry(() => import("./pages/ProductDetails"));
const Cart               = lazyWithRetry(() => import("./pages/Cart"));
const Categories         = lazyWithRetry(() => import("./components/Categories"));
const AllProducts        = lazyWithRetry(() => import("./pages/AllProducts"));
const Profile            = lazyWithRetry(() => import("./components/Profile"));
const Login              = lazyWithRetry(() => import("./pages/Login"));
const Register           = lazyWithRetry(() => import("./pages/Register"));
const Checkout           = lazyWithRetry(() => import("./components/Checkout"));
const EditProfile        = lazyWithRetry(() => import("./components/profile/EditProfile"));
const ProductReviews     = lazyWithRetry(() => import("./components/ProductReviews"));
const Contact            = lazyWithRetry(() => import("./components/Contact"));
const AddressBook        = lazyWithRetry(() => import("./components/profile/AddressBook"));
const Messages           = lazyWithRetry(() => import("./components/Message"));
const MyOrders           = lazyWithRetry(() => import("./components/profile/MyOrders"));
const OrderSuccess       = lazyWithRetry(() => import("./components/OrderSuccess"));
const RelatedPage        = lazyWithRetry(() => import("./components/relatedProducts/RelatedPage"));
const Payment            = lazyWithRetry(() => import("./sslpayments/Payment"));
const PaymentError       = lazyWithRetry(() => import("./sslpayments/PaymentError"));
const PrivacyPolicy      = lazyWithRetry(() => import("./components/privacypolicy/PrivacyPolicy"));
const RefundPolicy       = lazyWithRetry(() => import("./components/privacypolicy/RefundPolicy"));
const FAQS               = lazyWithRetry(() => import("./components/privacypolicy/FAQPage"));
const Terms              = lazyWithRetry(() => import("./components/privacypolicy/TermsAndConditions"));
const TrackOrder         = lazyWithRetry(() => import("./pages/TrackOrder"));
const ForgotPassword     = lazyWithRetry(() => import("./pages/ForgotPassword"));
const Wishlist           = lazyWithRetry(() => import("./pages/Wishlist"));





// ✅ Loading spinner
function PageLoader() {
  return (
    <div className="flex justify-center items-center h-screen bg-slate-100">
      <div className="animate-spin rounded-full h-10 w-10 border-4 border-indigo-600 border-t-transparent"></div>
    </div>
  );
}

function TrackerWrapper() {
  useVisitorTracker();

  // 📊 Meta Pixel: page বদলালে PageView (index.html শুধু প্রথম page এর PageView পাঠায়)
  // এতে "এই page দেখেছে" ধরনের retargeting audience ঠিকমতো কাজ করে
  const { pathname } = useLocation();
  const firstPageRef = useRef(true);
  useEffect(() => {
    if (firstPageRef.current) {
      firstPageRef.current = false;
      return;
    }
    try {
      window.fbq?.("track", "PageView");
    } catch {
      /* ignore */
    }
  }, [pathname]);

  // ⚡ Home লোড হওয়ার পর browser ফাঁকা থাকলে Product page এর code আগেই নামিয়ে রাখে
  // → product এ click করলে আর spinner/delay আসে না
  useEffect(() => {
    // ⚡ সবচেয়ে দরকারি page গুলোর file আগেই নামিয়ে রাখা — click করলে সাথে সাথে খোলে
    const idle = window.requestIdleCallback || ((cb) => setTimeout(cb, 800));
    idle(() => {
      preloadProductPage();
      ProductDetails.preload();
      Checkout.preload();
      Cart.preload();
      OrderSuccess.preload();
    });
  }, []);

  return null;
}

function App() {
  return (
    <AuthProvider>
      <Toaster position="top-center" reverseOrder={false} />
      <CartProvider>
      <WishlistProvider>
        <QueryClientProvider client={queryClient}>
          <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
            <TrackerWrapper />
            <ScrollToTop />
            <ErrorBoundary>
            <Suspense fallback={<PageLoader />}>
              <Routes>
                <Route element={<Layout />}>

                  {/* Public Routes */}
                  <Route path="/"                        element={<Home />} />
                  <Route path="/categories"              element={<Categories />} />
                  {/* 🛍️ সব product (আগের /trendingproducts link ও কাজ করবে) */}
                  <Route path="/products"                element={<AllProducts />} />
                  <Route path="/trendingproducts"        element={<AllProducts />} />
                  <Route path="/product/:id"             element={<ProductDetails />} />
                  <Route path="/checkout"                    element={<Checkout />} />
                  <Route path="/cart"                    element={<Cart />} />
                  <Route path="/product/:id/reviews"     element={<ProductReviews />} />
                  <Route path="/contact"                 element={<Contact />} />
                  <Route path="/order-success"           element={<OrderSuccess />} />
                  <Route path="/category/:categoryName"  element={<RelatedPage />} />
                  <Route path="/payment"                 element={<Payment />} />
                  <Route path="/payment-error"           element={<PaymentError />} />
                  <Route path="/privacy-policy"          element={<PrivacyPolicy />} />
                  <Route path="/refund-policy"           element={<RefundPolicy />} />
                  <Route path="/faqs"                    element={<FAQS />} />
                  <Route path="/terms"                   element={<Terms />} />
                  <Route path="/track-order"             element={<TrackOrder />} />
                  <Route path="/forgot-password"         element={<ForgotPassword />} />
                  <Route path="/wishlist"                element={<Wishlist />} />
                  <Route path="/login"                   element={<Login />} />
                  <Route path="/register"                element={<Register />} />

                 

                  {/* Protected Routes */}
                  <Route path="/profile" element={
                    <ProtectedRoute><Profile /></ProtectedRoute>
                  } />
                  <Route path="/profile/edit-profile" element={
                    <ProtectedRoute><EditProfile /></ProtectedRoute>
                  } />
                  <Route path="/profile/my-order" element={
                    <ProtectedRoute><MyOrders /></ProtectedRoute>
                  } />
                  <Route path="/profile/address-book" element={
                    <ProtectedRoute><AddressBook /></ProtectedRoute>
                  } />
                  <Route path="/profile/live-chat" element={
                    <ProtectedRoute><Messages /></ProtectedRoute>
                  } />

                </Route>
              </Routes>
            </Suspense>
            </ErrorBoundary>
          </BrowserRouter>
        </QueryClientProvider>
      </WishlistProvider>
      </CartProvider>
    </AuthProvider>
  );
}

export default App;
