import { Fragment, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ChevronDown, ChevronRight, Heart, Menu, Search, ShoppingBag, Store, UserRound, X } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useStore } from "../context/store";
import { useAuth } from "../context/auth";
import CartDrawer from "./CartDrawer";
import WishlistDrawer from "./WishlistDrawer";
import AccountDrawer from "./AccountDrawer";
import { useProducts } from "../context/products";

const announcements = [
  "🚚 Free Shipping on Orders Over ₹4,999",
  "↩ 30-Day Easy Returns",
  "🔒 Secure & Safe Payments",
  "✨ Premium Quality Products",
  "📦 Fast & Reliable Delivery",
  "💚 Shop with Confidence",
  "🎁 Exclusive Deals & Offers",
];

const links = [
  { label: "Home", to: "/" },
  { label: "Shop", to: "/products" },
  { label: "Deals", to: "/products?sort=discount" },
  { label: "New Arrivals", to: "/products?sort=newest" },
  { label: "Brands", to: "/products" },
  { label: "Inspiration", to: "/#collections" },
  { label: "Track Order", to: "/account/orders" },
];

const categoryPath = (c: string) => `/category/${encodeURIComponent(c)}`;

const Action = ({ label, count, onClick, children }: { label: string; count: number; onClick: () => void; children: ReactNode }) => (
  <button type="button" onClick={onClick} aria-label={`Open ${label.toLowerCase()}, ${count} items`} aria-haspopup="dialog" className="flex flex-col items-center gap-1 rounded-lg px-2.5 py-1.5 text-[#063d32] hover:bg-[#eef2e9]">
    <span className="relative">
      {children}
      {count > 0 && (
        <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#063d32] px-1 text-[10px] font-bold text-white">{count}</span>
      )}
    </span>
    <span className="hidden text-xs lg:block">{label}</span>
  </button>
);

const Navbar = () => {
  const products = useProducts();
  const categories = [...new Set(products.map((product) => product.category))];
  const [menuOpen, setMenuOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [cartOpen, setCartOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const categoriesRef = useRef<HTMLDivElement>(null);
  const { cartItems, wishlistIds } = useStore();
  const { accountOpen, showAccount, hideAccount } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const cartCount = new Set(cartItems.map((i) => i.productId)).size;

  // Page badalte hi menu band, aur search box URL ke saath sync
  useEffect(() => {
    setMenuOpen(false);
    setCategoriesOpen(false);
    setSearch(new URLSearchParams(location.search).get("search") ?? "");
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!categoriesOpen) return;
    const onPointer = (e: PointerEvent) => {
      if (!categoriesRef.current?.contains(e.target as Node)) setCategoriesOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setCategoriesOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("keydown", onKey);
    };
  }, [categoriesOpen]);

  const isActive = (to: string) => {
    const [path, query = ""] = to.split("?");
    if (to.includes("#")) return false;
    return location.pathname === path && (new URLSearchParams(query).get("sort") ?? "") === (path === "/" ? "" : params.get("sort") ?? "");
  };

  const submitSearch = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const query = search.trim();
    setMenuOpen(false);
    navigate(query ? `/products?search=${encodeURIComponent(query)}` : "/products");
  };

  const openCart = () => {
    setMenuOpen(false);
    setWishlistOpen(false);
    hideAccount();
    setCartOpen(true);
  };
  const openWishlist = () => {
    setMenuOpen(false);
    setCartOpen(false);
    hideAccount();
    setWishlistOpen(true);
  };
  const openAccount = () => {
    setMenuOpen(false);
    setCartOpen(false);
    setWishlistOpen(false);
    showAccount();
  };

  const searchForm = (className: string) => (
    <form onSubmit={submitSearch} role="search" className={`relative ${className}`}>
      <input
        type="search"
        aria-label="Search products"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search products and categories..."
        className="h-12 w-full rounded-full border border-gray-100 bg-white pl-5 pr-16 text-sm outline-none focus:border-[#063d32]"
      />
      <button type="submit" aria-label="Submit search" className="absolute right-0 top-0 flex h-12 w-14 items-center justify-center rounded-full bg-[#063d32] text-white hover:bg-[#105747]">
        <Search size={20} aria-hidden="true" />
      </button>
    </form>
  );

  return (
    <>
      <div className="sticky top-0 z-50 w-full border-b border-[#063d32]/10 bg-[#fbfaf6]">
        <div className="announcement-marquee bg-[#063d32] py-1.5 text-xs text-white/90" role="region" aria-label="Store announcements">
          <div className="announcement-marquee-track">
            {[0, 1].map((copy) => (
              <div key={copy} className="announcement-marquee-group" aria-hidden={copy === 1}>
                {announcements.map((text) => (
                  <Fragment key={text}>
                    <span>{text}</span>
                    <span className="text-white/40" aria-hidden="true">|</span>
                  </Fragment>
                ))}
              </div>
            ))}
          </div>
        </div>

        <header className="px-4 sm:px-6 lg:px-10 2xl:px-14">
          <div className="flex h-16 items-center justify-between gap-4 lg:h-20">
            <Link to="/" aria-label="Alpine home" className="flex shrink-0 items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#063d32] text-white"><Store size={22} /></span>
              <span className="leading-none">
                <span className="block font-serif text-2xl font-bold text-[#063d32]">Alpine</span>
                <span className="mt-1 block text-[9px] tracking-[3px] text-gray-500">LIVE BETTER</span>
              </span>
            </Link>

            {searchForm("hidden max-w-xl flex-1 md:block")}

            <div className="flex items-center gap-1 lg:gap-3">
              <button type="button" onClick={openAccount} aria-label="Sign in or create an account" aria-haspopup="dialog" className="hidden flex-col items-center gap-1 px-2.5 py-1.5 text-gray-500 transition hover:text-[#063d32] lg:flex">
                <UserRound size={22} aria-hidden="true" />
                <span className="text-xs">Account</span>
              </button>
              <span className="hidden lg:block">
                <Action label="Wishlist" count={wishlistIds.length} onClick={openWishlist}><Heart size={22} /></Action>
              </span>
              <Action label="Cart" count={cartCount} onClick={openCart}><ShoppingBag size={22} /></Action>
              <button type="button" onClick={() => setMenuOpen((o) => !o)} aria-label={menuOpen ? "Close navigation" : "Open navigation"} aria-expanded={menuOpen} className="rounded-full p-2.5 text-[#063d32] lg:hidden">
                {menuOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
            </div>
          </div>

          <div className="hidden items-center gap-8 lg:flex">
            <div ref={categoriesRef} className="relative py-2.5">
              <button type="button" onClick={() => setCategoriesOpen((o) => !o)} aria-expanded={categoriesOpen} className="flex items-center gap-3 rounded-xl bg-[#063d32] px-5 py-2.5 text-sm text-white hover:bg-[#105747]">
                <Menu size={16} /> All Categories
                <ChevronDown size={15} className={`transition-transform ${categoriesOpen ? "rotate-180" : ""}`} />
              </button>
              {categoriesOpen && (
                <div className="absolute left-0 top-full z-[70] max-h-[60vh] w-64 overflow-y-auto rounded-2xl border border-[#063d32]/10 bg-white p-2 shadow-xl">
                  <p className="border-b border-[#063d32]/10 px-3 pb-2 pt-1 font-serif text-lg text-[#063d32]">Shop by category</p>
                  {[["View all products", "/products"], ...categories.map((c) => [c, categoryPath(c)])].map(([label, to]) => (
                    <Link key={to} to={to} onClick={() => setCategoriesOpen(false)} className="flex items-center justify-between rounded-lg px-3 py-2.5 text-sm text-[#063d32] hover:bg-[#eef2e9]">
                      {label} <ChevronRight size={15} />
                    </Link>
                  ))}
                </div>
              )}
            </div>
            <nav aria-label="Primary navigation" className="flex items-center gap-7 self-stretch xl:gap-9">
              {links.map((link) => (
                <Link key={link.label} to={link.to} aria-current={link.label !== "Brands" && isActive(link.to) ? "page" : undefined} className={`flex items-center border-b-2 text-base ${link.label !== "Brands" && isActive(link.to) ? "border-[#063d32] font-bold text-[#063d32]" : "border-transparent font-medium text-gray-500 hover:border-[#063d32]/40 hover:text-[#063d32]"}`}>
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>

          {menuOpen && (
            <nav aria-label="Mobile navigation" className="max-h-[calc(100dvh-10rem)] overflow-y-auto border-t border-[#063d32]/10 py-2 lg:hidden">
              {searchForm("my-2")}
              {links.map((link) => (
                <Link key={link.label} to={link.to} onClick={() => setMenuOpen(false)} className={`block rounded-lg px-3 py-3 text-base ${isActive(link.to) ? "bg-[#eef2e9] font-bold text-[#063d32]" : "font-medium text-gray-500"}`}>
                  {link.label}
                </Link>
              ))}
              <button type="button" onClick={openAccount} className="block w-full rounded-lg px-3 py-3 text-left text-base font-semibold text-[#24453c]">
                Account · Sign in / Register
              </button>
              <button type="button" onClick={openWishlist} className="block w-full px-3 py-3 text-left text-base font-semibold text-[#24453c]">Wishlist ({wishlistIds.length})</button>
              <button type="button" onClick={openCart} className="block w-full px-3 py-3 text-left text-base font-semibold text-[#24453c]">Cart ({cartCount})</button>
              <p className="px-3 pb-2 pt-3 text-xs text-gray-500">All Categories</p>
              <div className="flex flex-wrap gap-2 px-3 pb-3">
                {categories.map((c) => (
                  <Link key={c} to={categoryPath(c)} onClick={() => setMenuOpen(false)} className="rounded-full border border-[#063d32]/15 bg-white px-3.5 py-2 text-xs text-[#063d32]">{c}</Link>
                ))}
              </div>
            </nav>
          )}
        </header>
      </div>

      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} onCheckout={() => { setCartOpen(false); navigate("/checkout"); }} />
      <WishlistDrawer open={wishlistOpen} onClose={() => setWishlistOpen(false)} />
      <AccountDrawer open={accountOpen} onClose={hideAccount} />
    </>
  );
};

export default Navbar;