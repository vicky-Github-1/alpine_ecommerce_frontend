import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Check, Clock3, Copy, X } from "lucide-react";
import { api, type ApiOrder } from "../api/client";
import { useAuth } from "../context/auth";
import { useProducts } from "../context/products";
import LoadingSpinner from "../components/LoadingSpinner";

const money = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const card = "rounded-2xl border border-[#063d32]/10 bg-white p-5 sm:p-6";
const primary = "rounded-xl bg-[#063d32] px-7 py-3.5 text-center text-sm font-semibold text-white hover:bg-[#125b48]";

const OrderConfirmationPage = () => {
  const products = useProducts();
  const { reference } = useParams();
  const [copied, setCopied] = useState(false);
  const [order, setOrder] = useState<ApiOrder>();
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    if (!user || !reference) {
      setLoading(false);
      return;
    }
    let active = true;
    const loadOrder = () => {
      void api.orders.list()
        .then(({ orders }) => {
          if (active) setOrder(orders.find((item) => item.reference === reference));
        })
        .catch((error: unknown) => {
          console.error("Unable to load this order.", error);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    };
    loadOrder();
    const timer = window.setInterval(loadOrder, 60_000);
    window.addEventListener("focus", loadOrder);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", loadOrder);
    };
  }, [reference, user]);

  if (loading) {
    return (
      <main className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-sm text-gray-500">
        <LoadingSpinner size={26} label="Loading your order" />
        Loading your order...
      </main>
    );
  }

  if (!order) {
    return (
      <main className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
        <h1 className="font-serif text-3xl text-[#063d32]">Order not found</h1>
        <p className="mb-6 mt-2 text-sm text-gray-500">Sign in with the customer account used to place this order.</p>
        <Link to="/products" className={primary}>Continue shopping</Link>
      </main>
    );
  }

  const isCod = /cash|cod/i.test(order.payment.platform);
  const placed = order.payment.status === "paid" || isCod;
  const Icon = placed ? Check : order.payment.status === "created" ? Clock3 : X;
  const heading = placed
    ? `Thank you, ${order.customer.name.split(" ")[0]}!`
    : order.payment.status === "created"
      ? "Payment pending"
      : order.payment.status === "failed"
        ? "Payment failed"
        : "Payment cancelled";
  const c = order.customer;
  const address = [c.houseBuilding, c.street, c.area, c.city, c.state, c.postalCode, c.country, c.address].filter(Boolean).join(", ");
  const paymentLabel = isCod ? "Cash on delivery" : order.payment.platform;

  const copyReference = async () => {
    try {
      await navigator.clipboard.writeText(order.reference);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error("Unable to copy order reference.", error);
    }
  };

  return (
    <main className="bg-[#fbfaf6] px-4 py-5 sm:px-6 lg:py-6">
      <div className="mx-auto max-w-4xl space-y-5">
        <style>{`
          @keyframes oc-pop { 0% { transform: scale(0) rotate(-45deg) } 70% { transform: scale(1.18) } 100% { transform: scale(1) } }
          @keyframes oc-up { from { opacity: 0; transform: translateY(10px) } }
          @keyframes oc-ring { from { opacity: .7; transform: scale(1) } to { opacity: 0; transform: scale(1.9) } }
          @keyframes oc-fall { 0% { opacity: 0; transform: translateY(0) rotate(0) } 15% { opacity: 1 } 100% { opacity: 0; transform: translateY(170px) rotate(320deg) } }
          .oc-pop { animation: oc-pop .6s ease-out both, oc-beat 1.6s .8s ease-in-out infinite }
          @keyframes oc-beat { 50% { transform: scale(1.09) } }
          .oc-up { animation: oc-up .5s .3s ease-out both }
          .oc-ring { animation: oc-ring 1.6s .4s ease-out infinite both }
          .oc-fall { opacity: 0; animation: oc-fall 2.2s ease-in infinite }
          @media (prefers-reduced-motion: reduce) { .oc-pop, .oc-up, .oc-ring, .oc-fall { animation: none } .oc-ring { opacity: 0 } }
        `}</style>
        <section className="relative flex flex-col items-center gap-4 overflow-hidden rounded-2xl bg-[#063d32] px-5 py-5 text-center text-white sm:flex-row sm:px-7 sm:text-left">
          {placed && (
            <div className="pointer-events-none absolute inset-0" aria-hidden="true">
              {Array.from({ length: 24 }, (_, n) => (
                <span
                  key={n}
                  className="oc-fall absolute -top-3 h-2.5 w-1.5 rounded-sm"
                  style={{ left: `${(n * 41) % 100}%`, animationDelay: `${(n % 8) * 0.18}s`, background: ["#ffffff", "#8fd3b0", "#d8eee2"][n % 3] }}
                />
              ))}
            </div>
          )}
          <span className="relative shrink-0">
            {placed && <span className="oc-ring absolute inset-0 rounded-full border-2 border-white" aria-hidden="true" />}
            <span className="oc-pop flex h-14 w-14 items-center justify-center rounded-full bg-white text-[#063d32]">
              <Icon size={28} strokeWidth={3} />
            </span>
          </span>
          <div className="oc-up min-w-0 flex-1">
            <h1 className="font-serif text-2xl sm:text-3xl">{heading}</h1>
            <p className="mt-1 text-sm text-white/80">
              {placed
                ? isCod
                  ? `Order placed. Keep ${money(order.total)} ready at delivery.`
                  : "Your order is placed."
                : "Your order is not complete."}
            </p>
            <p className="mt-1 text-xs text-white/70">Delivery status: {order.status}</p>
          </div>
          <button type="button" onClick={copyReference} aria-label={`Copy order reference ${order.reference}`} className="oc-up relative flex max-w-full shrink-0 items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-xs hover:bg-white/20">
            <span className="break-all font-semibold">{order.reference}</span>
            {copied ? <Check size={14} /> : <Copy size={14} />}
            <span role="status" className="sr-only">{copied ? "Copied" : ""}</span>
          </button>
        </section>

        <div className="grid items-start gap-5 lg:grid-cols-[1fr_320px]">
          <section className={card}>
            <h2 className="font-serif text-xl text-[#063d32]">Your items</h2>
            <div className="mt-3 divide-y divide-[#063d32]/10">
              {order.items.map((item) => {
                const product = products.find((p) => p._id === item.productId);
                const name = item.name || product?.name || `Product ${item.productId}`;
                const image = item.images?.[0] || product?.images[0];
                return (
                  <Link key={item.productId} to={`/products/${item.productId}`} className="flex items-center gap-4 py-3">
                    {image && <img src={image} alt="" className="h-20 w-20 shrink-0 rounded-xl bg-[#eef2e9] object-cover" />}
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-[#063d32]">{name}</span>
                      <span className="mt-1 block text-xs text-gray-500">Qty {item.quantity}</span>
                    </span>
                    <span className="text-sm font-semibold text-[#063d32]">{money(item.price * item.quantity)}</span>
                  </Link>
                );
              })}
            </div>
            <dl className="space-y-2 border-t border-[#063d32]/10 pt-4 text-sm text-gray-500">
              <div className="flex justify-between"><dt>Subtotal</dt><dd>{money(order.subtotal)}</dd></div>
              <div className="flex justify-between"><dt>Shipping</dt><dd>{order.shipping === 0 ? "Free" : money(order.shipping)}</dd></div>
              <div className="flex justify-between text-base font-bold text-[#063d32]"><dt>Total</dt><dd>{money(order.total)}</dd></div>
            </dl>
            {order.discount > 0 && <p className="mt-4 rounded-lg bg-[#eef2e9] px-3 py-2 text-xs font-semibold text-[#063d32]">You saved {money(order.discount)} on this order.</p>}
          </section>

          <aside className={card}>
            <h2 className="font-serif text-xl text-[#063d32]">Order details</h2>
            <dl className="mt-4 space-y-4 text-sm">
              {[
                ["Order date", new Date(order.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })],
                ["Deliver to", `${c.name}, ${address}`],
                ["Contact", `${c.phone}\n${c.email}`],
                ["Payment", paymentLabel],
                ["Payment status", order.payment.status],
                ["Transaction ID", order.payment.transactionId || "Not available"],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-xs text-gray-400">{label}</dt>
                  <dd className="mt-1 whitespace-pre-line break-words text-[#063d32]">{value}</dd>
                </div>
              ))}
            </dl>
          </aside>
        </div>

        <div className="flex flex-col justify-center gap-3 sm:flex-row">
          <Link to="/products" className={primary}>Continue shopping</Link>
          <Link to="/account/orders" className="rounded-xl border border-[#063d32] px-7 py-3.5 text-center text-sm font-semibold text-[#063d32]">
            Track all orders
          </Link>
          {!placed && (
            <Link to="/checkout" state={{ source: "cart" }} className="rounded-xl border border-[#063d32] px-7 py-3.5 text-center text-sm font-semibold text-[#063d32]">
              Retry checkout
            </Link>
          )}
        </div>
      </div>
    </main>
  );
};

export default OrderConfirmationPage;