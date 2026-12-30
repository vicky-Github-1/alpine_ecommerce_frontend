import { Link } from "react-router-dom";
import { Minus, Plus } from "lucide-react";
import { useProducts, useProductsStatus } from "../context/products";
import { useStore } from "../context/store";
import { toast } from "react-toastify";
import LoadingSpinner from "../components/LoadingSpinner";
import { productImageSrc } from "../utils/productImages";

const CartPage = () => {
  const products = useProducts();
  const { loading: productsLoading, error: productsError, retry: retryProducts } = useProductsStatus();
  const { cartItems, cartOperations, setCartQuantity, removeFromCart } = useStore();
  const items = cartItems.flatMap((cartItem) => {
    const product = products.find((item) => item._id === cartItem.productId);
    return product ? [{ product, quantity: cartItem.quantity }] : [];
  });
  const total = items.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0,
  );
  const discount = items.reduce(
    (sum, item) =>
      sum +
      (item.product.originalPrice - item.product.price) * item.quantity,
    0,
  );
  const shipping = total >= 4999 || total === 0 ? 0 : 199;
  const finalTotal = total + shipping;

  if (productsLoading) {
    return (
      <main className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-sm text-gray-500">
        <LoadingSpinner size={26} label="Loading cart products" />
        Loading your cart...
      </main>
    );
  }

  if (productsError && products.length === 0) {
    return (
      <main className="flex min-h-[50vh] flex-col items-center justify-center gap-3 px-4 text-center">
        <p className="text-sm text-red-700">{productsError}</p>
        <button type="button" onClick={retryProducts} className="rounded-full bg-[#063d32] px-7 py-3 text-sm text-white">
          Try again
        </button>
      </main>
    );
  }

  if (items.length === 0) {
    return (
      <main className="flex min-h-[50vh] flex-col items-center justify-center px-4 text-center">
        <h1 className="font-serif text-3xl text-[#063d32]">Your bag is empty</h1>
        <p className="mt-3 text-sm text-gray-500">
          Find something thoughtful for your everyday.
        </p>
        <Link
          to="/products"
          className="mt-6 rounded-full bg-[#063d32] px-7 py-3 text-sm font-semibold text-white"
        >
          Explore Products
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-[50vh] w-full max-w-6xl px-4 py-12 sm:px-6 lg:px-10">
      <h1 className="mb-8 font-serif text-4xl text-[#063d32]">Your Bag</h1>
      <div className="grid gap-10 lg:grid-cols-[1fr_320px]">
        <ul className="divide-y divide-gray-200">
          {items.map(({ product, quantity }) => {
            const operation = cartOperations[product._id];
            return (
              <li
                key={product._id}
                className="flex gap-4 py-5 first:pt-0 sm:gap-6"
              >
              <Link
                to={`/products/${product._id}`}
                className="h-28 w-24 shrink-0 overflow-hidden rounded-xl bg-[#f0eee7] sm:h-32 sm:w-28"
              >
                <img
                  src={productImageSrc(product.images)}
                  alt={product.name}
                  className="h-full w-full object-cover"
                />
              </Link>
              <div className="flex min-w-0 flex-1 flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs text-gray-500">{product.category}</p>
                  <Link
                    to={`/products/${product._id}`}
                    className="mt-1 block font-serif text-lg text-[#063d32]"
                  >
                    {product.name}
                  </Link>
                  <p className="mt-2 text-sm font-semibold text-[#063d32]">
                    ₹{product.price.toLocaleString("en-IN")}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-5 sm:justify-end">
                  <div className="flex items-center rounded-full border border-gray-200 bg-white">
                    <button
                      type="button"
                      aria-label={`Decrease ${product.name} quantity`}
                      disabled={Boolean(operation)}
                      onClick={() => {
                        if (quantity === 1) {
                          void removeFromCart(product._id).then((removed) => {
                            if (removed) toast.info(`${product.name} removed from cart.`);
                          });
                          return;
                        }
                        void setCartQuantity(product._id, quantity - 1);
                      }}
                      className="p-2 text-[#063d32] disabled:opacity-40"
                    >
                      {operation === "decreasing" || operation === "removing"
                        ? <LoadingSpinner size={15} label="Updating cart" />
                        : <Minus size={15} />}
                    </button>
                    <span className="w-8 text-center text-sm">{quantity}</span>
                    <button
                      type="button"
                      aria-label={`Increase ${product.name} quantity`}
                      disabled={quantity >= 10 || Boolean(operation)}
                      onClick={() => void setCartQuantity(product._id, quantity + 1)}
                      className="p-2 text-[#063d32] disabled:opacity-40"
                    >
                      {operation === "increasing" ? <LoadingSpinner size={15} label="Updating quantity" /> : <Plus size={15} />}
                    </button>
                  </div>
                  <p className="w-24 text-right text-sm font-semibold text-[#063d32]">
                    ₹{(product.price * quantity).toLocaleString("en-IN")}
                  </p>
                </div>
              </div>
            </li>
            );
          })}
        </ul>

        <aside className="h-fit rounded-2xl bg-white p-6 shadow-sm">
          <h2 className="font-serif text-2xl text-[#063d32]">Order Summary</h2>
          <div className="mt-5 flex justify-between border-t border-gray-100 pt-4 text-sm">
            <span>Subtotal</span>
            <span className="font-semibold text-[#063d32]">
              ₹{total.toLocaleString("en-IN")}
            </span>
          </div>
          <div className="mt-3 flex justify-between text-sm text-[#68766e]">
            <span>Product savings</span>
            <span className="font-medium text-[#063d32]">
              -₹{discount.toLocaleString("en-IN")}
            </span>
          </div>
          <div className="mt-3 flex justify-between text-sm text-[#68766e]">
            <span>Shipping</span>
            <span className="font-medium text-[#063d32]">
              {shipping === 0 ? "Free" : `₹${shipping.toLocaleString("en-IN")}`}
            </span>
          </div>
          <div className="mt-5 flex justify-between border-t border-gray-100 pt-4">
            <span className="font-semibold text-[#063d32]">Total</span>
            <span className="font-serif text-xl text-[#063d32]">
              ₹{finalTotal.toLocaleString("en-IN")}
            </span>
          </div>
          <p className="mt-3 text-xs leading-5 text-gray-500">
            Free shipping is available on orders of ₹4,999 or more.
          </p>
          <Link
            to="/checkout"
            state={{ source: "cart" }}
            className="mt-6 block rounded-full bg-[#063d32] px-5 py-3 text-center text-sm font-semibold text-white transition hover:bg-[#125b48]"
          >
            Proceed to Checkout
          </Link>
        </aside>
      </div>
    </main>
  );
};

export default CartPage;
