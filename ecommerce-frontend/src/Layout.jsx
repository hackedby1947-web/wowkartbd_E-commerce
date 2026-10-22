import { Suspense } from "react";
import { Outlet, useLocation } from "react-router-dom";
import ErrorBoundary from "./components/ErrorBoundary";
import Footer from "./components/Footer";
import Navbar from "./components/Navbar";
import FloatingChat from "./components/FloatingChat";

function PageSpinner() {
  return (
    <div className="flex justify-center items-center min-h-[60vh]">
      <div className="animate-spin rounded-full h-10 w-10 border-4 border-[#F26A1B] border-t-transparent" />
    </div>
  );
}

export default function Layout() {
  const { pathname } = useLocation();
  return (
    <>
      <Navbar />

      {/* pb-14: মোবাইলে bottom nav এর নিচে যেন content ঢেকে না যায় */}
      <div className="pb-14 md:pb-0">
        <main className="min-h-screen">
          {/* page বদলালে error মুছে যায় (key) */}
          <ErrorBoundary resetKey={pathname}>
            <Suspense fallback={<PageSpinner />}>
              <Outlet />
            </Suspense>
          </ErrorBoundary>
        </main>
        <Footer />
      </div>

      <FloatingChat />
    </>
  );
}
