import { useEffect, useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { toast } from "react-toastify";
import { useProducts, useProductsStatus } from "../context/products";
import { useStore } from "../context/store";
import LoadingSpinner from "./LoadingSpinner";
import { productImageSrc } from "../utils/productImages";

const FREE_SHIPPING_THRESHOLD = 4999;
const SHIPPING_FEE = 199;

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  onCheckout: () => void;
}

const CartDrawer = ({ open, onClose, onCheckout }: CartDrawerProps) => {
  const products = useProducts();
  const { loading: productsLoading, error: productsError, retry: retryProducts } = useProductsStatus();
  const { cartItems, cartOperations, addToCart, removeFromCart, setCartQuantity } = useStore();
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const items = useMemo(
    () =>
      cartItems.flatMap((cartItem) => {
        const product = products.find((item) => item._id === cartItem.productId);
        return product ? [{ product, quantity: cartItem.quantity }] : [];
      }),
    [cartItems, products],
  );
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0,
  );
  const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
  const progress = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);
  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const recommendations = products
    .filter((product) => product.inStock && !cartItems.some((item) => item.productId === product._id))
    .slice(0, 3);

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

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
        aria-label="Close shopping cart"
        onClick={onClose}
        className={`absolute inset-0 h-full w-full cursor-default bg-black/55 backdrop-blur-[2px] transition-opacity duration-300 ${
          open ? "opacity-100" : "opacity-0"
        }`}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
        className={`absolute right-0 top-0 flex h-full w-full max-w-[480px] flex-col bg-[#fbfaf6] shadow-2xl transition-transform duration-300 ease-out sm:w-[min(92vw,460px)] ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-[#063d32]/10 px-5 py-4 sm:px-7">
          <div>
            <h2 className="font-serif text-2xl text-[#063d32]">Your bag</h2>
            <p className="mt-0.5 text-xs text-[#68766e]">
              {itemCount} {itemCount === 1 ? "item" : "items"}
            </p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close shopping cart"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#063d32]/10 text-[#063d32] transition hover:bg-[#e6eee8]"
          >
            <X size={19} />
          </button>
        </div>

        <div className="border-b border-[#063d32]/10 px-5 py-4 sm:px-7">
          <p className="text-xs text-[#53645b]">
            {remainingForFreeShipping > 0
              ? `Add ₹${remainingForFreeShipping.toLocaleString("en-IN")} more for free shipping`
              : "You unlocked free shipping"}
          </p>
          <div
            className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#dce5d2]"
            role="progressbar"
            aria-label="Free shipping progress"
            aria-valuemin={0}
            aria-valuemax={FREE_SHIPPING_THRESHOLD}
            aria-valuenow={Math.min(subtotal, FREE_SHIPPING_THRESHOLD)}
          >
            <div
              className="h-full rounded-full bg-[#063d32] transition-[width] duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 sm:px-7">
          {productsLoading ? (
            <div className="flex min-h-52 flex-col items-center justify-center gap-3 text-sm text-gray-500">
              <LoadingSpinner size={24} label="Loading cart products" />
              Loading your bag...
            </div>
          ) : productsError && products.length === 0 ? (
            <div className="flex min-h-52 flex-col items-center justify-center gap-3 text-center text-sm text-gray-500">
              <p>{productsError}</p>
              <button type="button" onClick={retryProducts} className="rounded-full bg-[#063d32] px-5 py-2.5 font-semibold text-white">
                Try again
              </button>
            </div>
          ) : items.length > 0 ? (
            <ul className="divide-y divide-[#063d32]/10">
              {items.map(({ product, quantity }) => {
                const operation = cartOperations[product._id];
                return (
                  <li key={product._id} className="flex gap-4 py-5">
                    <Link
                      to={`/products/${product._id}`}
                      onClick={onClose}
                      className="h-24 w-20 shrink-0 overflow-hidden rounded-xl bg-[#f0eee7]"
                    >
                      <img
                        src={productImageSrc(product.images)}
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
                          <p className="mt-1 text-xs text-[#68766e]">{product.category}</p>
                        </div>
                        <button
                          type="button"
                          disabled={Boolean(operation)}
                          onClick={async () => {
                            if (await removeFromCart(product._id)) {
                              toast.info(`${product.name} removed from cart.`);
                            }
                          }}
                          aria-label={`Remove ${product.name} from cart`}
                          className="shrink-0 p-1 text-gray-400 transition hover:text-red-700 disabled:opacity-40"
                        >
                          {operation === "removing" ? <LoadingSpinner size={16} label="Removing item" /> : <Trash2 size={16} />}
                        </button>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center rounded-full border border-[#063d32]/15 bg-white">
                          <button
                            type="button"
                            onClick={() => {
                              if (quantity === 1) {
                                void removeFromCart(product._id).then((removed) => {
                                  if (removed) toast.info(`${product.name} removed from cart.`);
                                });
                                return;
                              }
                              void setCartQuantity(product._id, quantity - 1);
                            }}
                            disabled={quantity <= 0 || Boolean(operation)}
                            aria-label={`Decrease ${product.name} quantity`}
                            className="p-1.5 text-[#063d32] disabled:opacity-40"
                          >
                            {operation === "decreasing" || operation === "removing"
                              ? <LoadingSpinner size={13} label="Updating quantity" />
                              : <Minus size={13} />}
                          </button>
                          <span className="w-7 text-center text-xs">{quantity}</span>
                          <button
                            type="button"
                            onClick={() => setCartQuantity(product._id, quantity + 1)}
                            disabled={quantity >= 10 || Boolean(operation)}
                            aria-label={`Increase ${product.name} quantity`}
                            className="p-1.5 text-[#063d32] disabled:opacity-40"
                          >
                            {operation === "increasing" ? <LoadingSpinner size={13} label="Updating quantity" /> : <Plus size={13} />}
                          </button>
                        </div>
                        <span className="text-sm font-semibold text-[#063d32]">
                          ₹{(product.price * quantity).toLocaleString("en-IN")}
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="flex min-h-52 flex-col items-center justify-center text-center">
              <ShoppingBag size={30} className="text-[#9a7750]" />
              <p className="mt-4 font-serif text-xl text-[#063d32]">Your bag is empty</p>
              <p className="mt-1 text-sm text-gray-500">A few thoughtful finds are waiting.</p>
              <Link
                to="/products"
                onClick={onClose}
                className="mt-5 rounded-full bg-[#063d32] px-5 py-2.5 text-sm font-semibold text-white"
              >
                Explore products
              </Link>
            </div>
          )}

          {recommendations.length > 0 && (
            <section className="border-t border-[#063d32]/10 py-5">
              <h3 className="font-serif text-lg text-[#063d32]">You might also like</h3>
              <div className="mt-3 space-y-3">
                {recommendations.map((product) => (
                  <div key={product._id} className="flex items-center gap-3">
                    <Link
                      to={`/products/${product._id}`}
                      onClick={onClose}
                      className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-[#f0eee7]"
                    >
                      <img src={productImageSrc(product.images)} alt={product.name} className="h-full w-full object-contain" />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-[#063d32]">{product.name}</p>
                      <p className="mt-1 text-xs text-gray-500">₹{product.price.toLocaleString("en-IN")}</p>
                    </div>
                    <button
                      type="button"
                      disabled={Boolean(cartOperations[product._id])}
                      onClick={async () => {
                        const addedToCart = await addToCart(product._id);
                        if (!addedToCart) return;
                        toast.success(`${product.name} added to cart.`);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#063d32]/20 px-3 py-1.5 text-xs font-semibold text-[#063d32] transition hover:bg-[#063d32] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {cartOperations[product._id] === "adding" && <LoadingSpinner size={13} label="Adding product" />}
                      {cartOperations[product._id] === "adding" ? "Adding..." : "Add"}
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-[#063d32]/10 bg-white px-5 py-5 shadow-[0_-8px_24px_rgba(6,61,50,0.06)] sm:px-7">
            <div className="flex justify-between text-sm text-[#68766e]">
              <span>Subtotal</span>
              <span className="font-semibold text-[#063d32]">₹{subtotal.toLocaleString("en-IN")}</span>
            </div>
            <div className="mt-2 flex justify-between text-sm text-[#68766e]">
              <span>Shipping</span>
              <span>{shipping === 0 ? "Free" : `₹${shipping.toLocaleString("en-IN")}`}</span>
            </div>
            <div className="mt-3 flex justify-between border-t border-gray-100 pt-3">
              <span className="font-semibold text-[#063d32]">Estimated total</span>
              <span className="font-serif text-xl text-[#063d32]">₹{(subtotal + shipping).toLocaleString("en-IN")}</span>
            </div>
            <button
              type="button"
              onClick={onCheckout}
              className="mt-4 w-full rounded-xl bg-[#063d32] px-5 py-4 text-sm font-semibold text-white transition hover:bg-[#125b48]"
            >
              Checkout
            </button>
            <p className="mt-2 text-center text-[11px] text-gray-400">Taxes and final charges are confirmed at checkout.</p>
          </div>
        )}
      </aside>
    </div>
  );
};

export default CartDrawer;
