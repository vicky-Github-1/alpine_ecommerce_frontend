import { useEffect, useRef } from "react";
import { Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import ProductCarousel from "./components/ProductCarousel";
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import Footer from "./components/Footer";
import Products from "./components/Products";
import CartPage from "./pages/CartPage";
import CategoryPage from "./pages/CategoryPage";
import ProductDetailsPage from "./pages/ProductDetailsPage";
import ProductsPage from "./pages/ProductsPage";
import CheckoutPage from "./pages/CheckoutPage";
import OrderConfirmationPage from "./pages/OrderConfirmationPage";
import OrdersPage from "./pages/OrdersPage";
import { useProductsStatus } from "./context/products";
function ScrollToRouteTarget() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0, left: 0 });
      return;
    }

    document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [pathname, hash]);

  return null;
}

function App() {
  const { pathname } = useLocation();
  const { retry: refreshProducts } = useProductsStatus();
  const previousPath = useRef(pathname);

  useEffect(() => {
    const returnedToProductList =
      /^\/products\/[^/]+\/?$/.test(previousPath.current) &&
      (pathname === "/" || pathname === "/products" || pathname.startsWith("/category/"));

    if (returnedToProductList) refreshProducts();
    previousPath.current = pathname;
  }, [pathname, refreshProducts]);

  return (
    <div className="min-h-screen bg-[#fbfaf6]">
      <ScrollToRouteTarget />
      <Navbar />
      <Routes>
        <Route
          path="/"
          element={
            <main>
              <Hero />
              <ProductCarousel />
              <Products />
            </main>
          }
        />
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/products/:id" element={<ProductDetailsPage />} />
        <Route path="/category/:category" element={<CategoryPage />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/wishlist" element={<Navigate to="/" replace />} />
        <Route path="/account/login" element={<Navigate to="/" replace />} />
        <Route path="/account/register" element={<Navigate to="/" replace />} />
        <Route path="/account/forgot-password" element={<Navigate to="/" replace />} />
        <Route path="/checkout" element={<CheckoutPage />} />
        <Route path="/account/orders" element={<OrdersPage />} />
        <Route
          path="/order-confirmation/:reference"
          element={<OrderConfirmationPage />}
        />
        <Route
          path="*"
          element={
            <main className="flex min-h-[50vh] flex-col items-center justify-center px-4 text-center">
              <h1 className="font-serif text-4xl text-[#063d32]">
                Page not found
              </h1>
              <Link
                to="/"
                className="mt-6 rounded-full bg-[#063d32] px-7 py-3 text-sm font-semibold text-white"
              >
                Back to Home
              </Link>
            </main>
          }
        />
      </Routes>
      <Footer />
      <ToastContainer
        position="bottom-right"
        autoClose={1600}
        theme="colored"
        hideProgressBar={false}
        closeOnClick
        pauseOnHover
      />
    </div>
  );
}

export default App;
