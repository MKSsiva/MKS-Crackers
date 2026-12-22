import "./styles/3d-theme.css";
import "./styles/landing-3d.css";
import "./styles/admin-3d.css";
import "./styles/admin-forms-3d.css";
import { Routes, Route } from "react-router-dom";

import Home from "./pages/Home";
import Profile from "./pages/Profile";
import Register from "./pages/Register";
import Login from "./pages/Login";
import Products from "./pages/Products";
import ProductDetails from "./pages/ProductDetails";
import Cart from "./pages/Cart";
import Addresses from "./pages/Addresses";
import OrderConfirmation from "./pages/OrderConfirmation";
import MyOrders from "./pages/MyOrders";
import OrderDetails from "./pages/OrderDetails";

import ProtectedRoute from "./components/ProtectedRoute";

import AdminLogin from "./pages/admin/AdminLogin";
import AdminLayout from "./pages/admin/AdminLayout";
import AdminDashboard from "./pages/admin/AdminDashboard";

import HomepageHero from "./pages/admin/HomepageHero";
import HomepagePromo from "./pages/admin/HomepagePromo";
import Categories from "./pages/admin/Categories";
import AdminProducts from "./pages/admin/Products";
import AdminOrders from "./pages/admin/AdminOrders";
import HomepageFeatures from "./pages/admin/HomepageFeatures";
// import FeatureManagement from "./pages/admin/Homepage/FeatureManagement"; 
const App = () => {
  return (
    <Routes>
      {/* =========================
          Customer Website
      ========================== */}
      <Route path="/" element={<Home />} />
      <Route element={<ProtectedRoute />}>
  <Route path="/profile" element={<Profile />} />
</Route>
      <Route path="/register" element={<Register />} />
      <Route path="/login" element={<Login />} />
      <Route path="/products" element={<Products />} />
      <Route path="/products/:id" element={<ProductDetails />} />
      <Route path="/cart" element={<Cart />} />
      <Route path="/addresses" element={<Addresses />} />
    <Route
  path="/order-confirmation"
  element={<OrderConfirmation />}
  
/>
<Route path="/my-orders" element={<MyOrders />} />
<Route path="/my-orders/:id" element={<OrderDetails />} />

      {/* =========================
          Admin Login
      ========================== */}
      <Route path="/admin/login" element={<AdminLogin />} />

      {/* =========================
          Protected Admin Routes
      ========================== */}
      <Route element={<ProtectedRoute adminOnly={true} />} >
        <Route path="/admin" element={<AdminLayout />} >
          {/* Dashboard */}
          <Route index element={<AdminDashboard />} />
          {/* Homepagehero */}
          <Route path="homepage/hero" element={<HomepageHero />} />
          <Route path="homepage/promo" element={<HomepagePromo />} />
          {/* Homepage */}
           {/* <Route path="homepage/features" element={<FeatureManagement />} /> */}
           <Route
  path="homepage/features"
  element={<HomepageFeatures />}
/>
          <Route path="categories" element={<Categories />} />
          <Route path="products" element={<AdminProducts />} />
          <Route path="orders" element={<AdminOrders />} />
        </Route>
      </Route>
    </Routes>
  );
};

export default App;
