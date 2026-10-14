import { Outlet } from "react-router-dom";
import Footer from "./components/Footer";
import Navbar from "./components/Navbar";
import FloatingChat from "./components/FloatingChat";

export default function Layout() {
  return (
    <>
      <Navbar />

      {/* pb-14: মোবাইলে bottom nav এর নিচে যেন content ঢেকে না যায় */}
      <div className="pb-14 md:pb-0">
        <main className="min-h-screen">
          <Outlet />
        </main>
        <Footer />
      </div>

      <FloatingChat />
    </>
  );
}
