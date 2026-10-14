
import { useState } from "react";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import { Menu } from "lucide-react";
import { Outlet } from "react-router-dom";

const MainLayout = () => {

  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (

<div className="flex h-screen w-full bg-gray-50 overflow-hidden font-sans relative">

  <button
    className="md:hidden fixed top-2 left-0 z-50 bg-white p-2 rounded-lg shadow"
    onClick={() => setSidebarOpen(true)}
  >
    <Menu size={22} />
  </button>

  <Sidebar
    sidebarOpen={sidebarOpen}
    setSidebarOpen={setSidebarOpen}
  />

  {sidebarOpen && (
    <div
      className="fixed inset-0 bg-black/30 z-40 md:hidden"
      onClick={() => setSidebarOpen(false)}
    />
  )}

  <div className="flex-1 flex flex-col min-w-0 h-full md:p-4 lg:p-3 bg-gray-50">

    <div className="flex-1 flex flex-col bg-white overflow-hidden w-full mx-auto md:rounded-3xl md:shadow md:border md:border-gray-100">

      <div className="sticky top-0 z-30 bg-white border-b border-gray-200">
        <Topbar />
      </div>

      <main className="flex-1 overflow-y-auto p-4 md:p-6">

        <Outlet />

      </main>

    </div>

  </div>

</div>

  );
};

export default MainLayout;