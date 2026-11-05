// import { createBrowserRouter } from "react-router-dom";
// import MainLayout from "../layout/MainLayout";
// import Dashboard from "../pages/Dashboard";
// import Products from "../pages/Products";
// import Orders from "../pages/Orders";
// import Customers from "../pages/Customers";
// import EditProductForm from "../components/products/EditProductForm";
// import StockRequest from "../components/StockRequest";
// import TotalUsers from "../components/user/TotalUsers";

// export const router = createBrowserRouter([
//   {
//     path: "/",
//     element: <MainLayout />,
//     children: [
//       { index: true, element: <Dashboard /> },
//       { path: "products", element: <Products /> },
//       { path: "orders", element: <Orders /> },
//       { path: "customers", element: <Customers /> },
//       { path: "products/edit/:id", element: <EditProductForm /> },  
//       { path: "stockrequest", element: <StockRequest /> },  
//       { path: "totalusers", element: <TotalUsers /> },      


//     ],
//   },
// ]);

import { createBrowserRouter } from "react-router-dom";
import MainLayout from "../layout/MainLayout";
import Dashboard from "../pages/Dashboard";
import Products from "../pages/Products";
import Orders from "../pages/Orders";
import Customers from "../pages/Customers";
import EditProductForm from "../components/products/EditProductForm";
import StockRequest from "../components/StockRequest";
import TotalUsers from "../components/user/TotalUsers";
import ProtectedRoute from "../components/ProtectedRoute";
import AdminLogin from "../pages/Login";
import Finance from "../components/Finance";
import Analytics from "../components/Analytics";
import Settings from "../pages/Settings";
import Messages from "../components/messages/Messages";
import LiveVisitor from "../visitorTracker/LiveVisitor";
import Banner from "../components/Banner";
import DeliveryFee from "../components/DeliveryFee";
import Tickets from "../components/messages/Tickets";
import Reviews from "../pages/Reviews";
import Coupons from "../pages/Coupons";
import LowStock from "../pages/LowStock";
import AbandonedCarts from "../pages/AbandonedCarts";
import Reports from "../pages/Reports";
import ProductOrder from "../pages/ProductOrder";
import IntegrationSettings from "../pages/IntegrationSettings";

export const router = createBrowserRouter([
  {
    path: "/login",
    element: <AdminLogin />,
  },
  {
    path: "/",
    element: (
      <ProtectedRoute>
        <MainLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Dashboard /> },
      { path: "products", element: <Products /> },
      { path: "orders", element: <Orders /> },
      { path: "customers", element: <Customers /> },
      { path: "products/edit/:id", element: <EditProductForm /> },
      { path: "stockrequest", element: <StockRequest /> },
      { path: "totalusers", element: <TotalUsers /> },
      { path: "finances", element: <Finance /> },
      { path: "analytics", element: <LiveVisitor /> },
      { path: "messages", element: <Messages /> },
      { path: "settings", element: <Settings /> },

      // page create kora hoynai
      { path: "marketing", element: <Analytics /> },
      { path: "banners", element: <Banner /> },
      { path: "deliveryfee", element: <DeliveryFee /> },
      { path: "tickets", element: <Tickets /> },
      { path: "reviews", element: <Reviews /> },
      { path: "coupons", element: <Coupons /> },
      { path: "lowstock", element: <LowStock /> },
      { path: "abandoned", element: <AbandonedCarts /> },
      { path: "reports", element: <Reports /> },
      { path: "productorder", element: <ProductOrder /> },
      { path: "integrations", element: <IntegrationSettings /> },
      { path: "shop", element: <Analytics /> },




    ],
  },
]);