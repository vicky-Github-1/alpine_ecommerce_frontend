import { useEffect, useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import { Heart, ShoppingBag, Trash2, X } from "lucide-react";
import { toast } from "react-toastify";
import { useProducts } from "../context/products";
import { useStore } from "../context/store";

interface WishlistDrawerProps {
  open: boolean;
  onClose: () => void;
}

const WishlistDrawer = ({ open, onClose }: WishlistDrawerProps) => {
  const products = useProducts();
  const { wishlistIds, toggleWishlist, addToCart } = useStore();
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const items = useMemo(
    () => products.filter((product) => wishlistIds.includes(product._id)),
    [wishlistIds, products],
  );

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  const addAllToCart = async () => {
    const availableItems = items.filter((product) => product.inStock);
    if (availableItems.length === 0) {
      toast.info("There are no available wishlist items to add.");
      return;
    }

    let addedCount = 0;
    for (const product of availableItems) {
      if (await addToCart(product._id)) addedCount += 1;
    }
    if (addedCount > 0) {
      toast.success(`${addedCount} item${addedCount === 1 ? "" : "s"} added to your cart.`);
    }
  };

  return (
    <div
      className={`fixed inset-0 z-[80] transition-[visibility] duration-300 ${
        open ? "visible" : "invisible"
      }`}
      aria-hidden={!open}
    >
      <button
        type="button"
        tabIndex={open ? 0 : -1}
        aria-label="Close wishlist"
        onClick={onClose}
        className={`absolute inset-0 h-full w-full cursor-default bg-black/55 backdrop-blur-[2px] transition-opacity duration-300 ${
          open ? "opacity-100" : "opacity-0"
        }`}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Wishlist"
        className={`absolute right-0 top-0 flex h-full w-full max-w-[480px] flex-col bg-[#fbfaf6] shadow-2xl transition-transform duration-300 ease-out sm:w-[min(92vw,460px)] ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <header className="flex items-center justify-between border-b border-[#063d32]/10 px-5 py-4 sm:px-7">
          <div>
            <h2 className="flex items-center gap-2 font-serif text-2xl text-[#063d32]">
              <Heart  size={25} aria-hidden="true" />
              Your wishlist
            </h2>
            <p className="mt-0.5 text-xs text-[#68766e]">
              {items.length} saved {items.length === 1 ? "item" : "items"}
            </p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close wishlist"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#063d32]/10 text-[#063d32] transition hover:bg-[#e6eee8]"
          >
            <X size={19} />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 sm:px-7">
          {items.length > 0 ? (
            <ul className="divide-y divide-[#063d32]/10">
              {items.map((product) => (
                <li key={product._id} className="flex gap-4 py-5">
                  <Link
                    to={`/products/${product._id}`}
                    onClick={onClose}
                    className="h-24 w-20 shrink-0 overflow-hidden rounded-xl bg-[#f0eee7]"
                  >
                    <img
                      src={product.images[0]}
                      alt={product.name}
                      className="h-full w-full object-contain"
                    />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link
                          to={`/products/${product._id}`}
                          onClick={onClose}
                          className="line-clamp-2 text-sm font-semibold text-[#063d32] hover:text-[#9a7750]"
                        >
                          {product.name}
                        </Link>
                        <p className="mt-1 text-xs text-[#68766e]">
                          {product.category}
                        </p>
                       
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          toggleWishlist(product._id);
                          toast.info(`${product.name} removed from wishlist.`);
                        }}
                        aria-label={`Remove ${product.name} from wishlist`}
                        className="shrink-0 p-1 text-gray-400 transition hover:text-red-700"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm font-semibold text-[#063d32]">
                        ₹{product.price.toLocaleString("en-IN")}
                      </span>
                      <button
                        type="button"
                        disabled={!product.inStock}
                        onClick={async () => {
                          const addedToCart = await addToCart(product._id);
                          if (!addedToCart) return;
                          toast.success(`${product.name} added to cart.`);
                        }}
                        className="rounded-full border border-[#063d32]/20 px-3 py-1.5 text-xs font-semibold text-[#063d32] transition hover:bg-[#063d32] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {product.inStock ? "Add to cart" : "Out of stock"}
                      </button>
                    </div>
                  </div>
                   
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex min-h-64 flex-col items-center justify-center text-center">
              <Heart size={32} strokeWidth={1.5} className="text-[#9a7750]" />
              <p className="mt-4 font-serif text-xl text-[#063d32]">
                Nothing saved just yet
              </p>
              <p className="mt-1 text-sm text-gray-500">
                Tap a product heart to keep it here.
              </p>
              <Link
                to="/products"
                onClick={onClose}
                className="mt-5 rounded-full bg-[#063d32] px-5 py-2.5 text-sm font-semibold text-white"
              >
                Explore products
              </Link>
            </div>
          )}
        </div>

        {items.length > 0 && (
          <footer className="border-t border-[#063d32]/10 bg-white px-5 py-5 sm:px-7">
            <button
              type="button"
              onClick={addAllToCart}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#063d32] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-[#125b48]"
            >
              <ShoppingBag size={17} aria-hidden="true" />
              Add available items to cart
            </button>
            <p className="mt-2 text-center text-[11px] text-gray-400">
              Saved items stay here when added to your cart.
            </p>
          </footer>
        )}
      </aside>
    </div>
  );
};

export default WishlistDrawer;
