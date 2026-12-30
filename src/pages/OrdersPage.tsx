import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Check, CircleAlert, Clock3, FileText, PackageCheck, RefreshCw, ShoppingBag, Truck } from "lucide-react";
import { toast } from "react-toastify";
import { api, type ApiOrder } from "../api/client";
import { useAuth } from "../context/auth";
import LoadingSpinner from "../components/LoadingSpinner";
import InvoiceDrawer from "../components/InvoiceDrawer";

const steps = [
  { label: "Order placed", icon: ShoppingBag },
  { label: "Accepted", icon: PackageCheck },
  { label: "Delivered", icon: Truck },
] as const;

const money = (amount: number) => `₹${amount.toLocaleString("en-IN")}`;
const orderStatusLabel = (status: ApiOrder["status"]) => ({
  pending: "Pending",
  accepted: "Accepted",
  delivered: "Delivered",
})[status];

function OrderCard({
  order,
  onCancel,
  onViewInvoice,
  cancelling,
}: {
  order: ApiOrder;
  onCancel: (orderId: string) => void;
  onViewInvoice: (order: ApiOrder) => void;
  cancelling: boolean;
}) {
  const awaitingPayment = order.payment.platform === "Razorpay" && order.payment.status !== "paid";
  const cancelled = order.payment.platform === "Razorpay" && order.payment.status === "cancelled";
  const canCancel = order.payment.platform === "Razorpay" &&
    (order.payment.status === "created" || order.payment.status === "failed");
  const activeStep = awaitingPayment ? -1 : order.status === "pending" ? 0 : order.status === "accepted" ? 1 : 2;
  const progress = activeStep < 0 ? 0 : activeStep === 0 ? 0 : activeStep === 1 ? 50 : 100;

  return (
    <article className="overflow-hidden rounded-2xl border border-[#063d32]/10 bg-white shadow-sm">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#063d32]/10 px-5 py-4 sm:px-6">
        <div>
          <p className="text-xs text-gray-500">Order reference</p>
          <p className="mt-1 break-all text-sm font-bold tracking-wide text-[#063d32]">{order.reference}</p>
          <p className="mt-1 text-xs text-gray-500">
            {new Date(order.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
          </p>
        </div>
        <span className={`rounded-full px-3 py-1.5 text-xs font-semibold capitalize ${
          cancelled
            ? "bg-red-50 text-red-800"
            : order.status === "delivered"
              ? "bg-emerald-50 text-emerald-800"
              : "bg-[#eef2e9] text-[#063d32]"
        }`}>
          {cancelled ? "Cancelled" : orderStatusLabel(order.status)}
        </span>
      </header>

      {awaitingPayment && (
        <div className={`flex items-start gap-2 border-b px-5 py-3 text-sm sm:px-6 ${
          order.payment.status === "failed" || order.payment.status === "cancelled"
            ? "border-red-100 bg-red-50 text-red-800"
            : "border-amber-100 bg-amber-50 text-amber-900"
        }`}>
          <CircleAlert size={17} className="mt-0.5 shrink-0" />
          <p>
            {cancelled
              ? "This order was cancelled before payment was completed."
              : `Payment ${order.payment.status}. Delivery updates begin after payment is confirmed.`}
          </p>
        </div>
      )}

      <div className="grid gap-5 p-5 sm:p-6 lg:grid-cols-[1fr_260px]">
        <div>
          <div className="relative">
            <div className="absolute left-[16%] right-[16%] top-4 h-0.5 bg-[#e5e9e3]" aria-hidden="true">
              <div className="h-full bg-[#063d32] transition-[width]" style={{ width: `${progress}%` }} />
            </div>
            <ol className="relative grid list-none grid-cols-3 gap-2">
              {steps.map((step, index) => {
                const complete = index < activeStep;
                const current = index === activeStep;
                const Icon = complete ? Check : step.icon;
                return (
                  <li key={step.label} className="flex flex-col items-center gap-2 text-center">
                    <span className={`flex h-8 w-8 items-center justify-center rounded-full border ${
                      complete || current ? "border-[#063d32] bg-[#063d32] text-white" : "border-gray-200 bg-white text-gray-400"
                    }`}>
                      <Icon size={15} />
                    </span>
                    <span className={`text-[11px] sm:text-xs ${complete || current ? "font-semibold text-[#063d32]" : "text-gray-400"}`}>
                      {step.label}
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>

          <div className="mt-5 divide-y divide-[#063d32]/10">
            {order.items.slice(0, 3).map((item) => (
              <div key={`${order.id}-${item.productId}`} className="flex items-center gap-3 py-3 first:pt-0">
                {item.images?.[0] ? (
                  <img src={item.images[0]} alt="" className="h-14 w-14 rounded-lg bg-[#eef2e9] object-cover" />
                ) : (
                  <span className="flex h-14 w-14 items-center justify-center rounded-lg bg-[#eef2e9] text-[#063d32]">
                    <ShoppingBag size={20} />
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-1 text-sm font-semibold text-[#063d32]">{item.name}</p>
                  <p className="mt-1 text-xs text-gray-500">Qty {item.quantity} · {money(item.price)} each</p>
                </div>
                <p className="shrink-0 text-sm font-semibold text-[#063d32]">{money(item.price * item.quantity)}</p>
              </div>
            ))}
            {order.items.length > 3 && (
              <p className="pt-3 text-xs text-gray-500">and {order.items.length - 3} more item{order.items.length - 3 === 1 ? "" : "s"}</p>
            )}
          </div>
        </div>

        <aside className="flex flex-col justify-between gap-4 border-t border-[#063d32]/10 pt-4 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
          <div>
            <p className="text-xs text-gray-500">Order total</p>
            <p className="mt-1 font-serif text-2xl font-semibold text-[#063d32]">{money(order.total)}</p>
            <p className="mt-2 text-xs capitalize text-gray-500">
              {order.payment.platform === "COD" ? "Cash on delivery" : `Razorpay · ${order.payment.status}`}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              {cancelled ? "Order cancelled" : `Delivery: ${orderStatusLabel(order.status)}`}
            </p>
          </div>
          <div className="flex flex-col gap-2">
            <Link
              to={`/order-confirmation/${encodeURIComponent(order.reference)}`}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#063d32]/20 px-4 py-2.5 text-sm font-semibold text-[#063d32] transition hover:bg-[#eef2e9]"
            >
              Order details <Clock3 size={15} />
            </Link>
            {order.status === "delivered" && (
              <button
                type="button"
                onClick={() => onViewInvoice(order)}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#063d32]/20 px-4 py-2.5 text-sm font-semibold text-[#063d32] transition hover:bg-[#eef2e9]"
              >
                View invoice <FileText size={15} />
              </button>
            )}
            {canCancel && (
              <button
                type="button"
                onClick={() => onCancel(order.id)}
                disabled={cancelling}
                className="rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {cancelling && <LoadingSpinner size={15} label="Cancelling order" />}
                {cancelling ? "Cancelling..." : "Cancel order"}
              </button>
            )}
          </div>
        </aside>
      </div>
    </article>
  );
}

export default function OrdersPage() {
  const { user, loading: authLoading, showAccount } = useAuth();
  const [orders, setOrders] = useState<ApiOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [cancellingOrderId, setCancellingOrderId] = useState<string | null>(null);
  const [invoiceOrder, setInvoiceOrder] = useState<ApiOrder | null>(null);
  const closeInvoice = useCallback(() => setInvoiceOrder(null), []);

  const cancelOrder = async (orderId: string) => {
    if (!window.confirm("Cancel this unpaid online order?")) return;
    setCancellingOrderId(orderId);
    try {
      const { order: updatedOrder } = await api.orders.cancelPayment(orderId);
      setOrders((currentOrders) =>
        currentOrders.map((order) => order.id === updatedOrder.id ? updatedOrder : order),
      );
      toast.success("Order cancelled.");
    } catch (cancelError) {
      console.error("Unable to cancel this order.", cancelError);
      toast.error(cancelError instanceof Error ? cancelError.message : "Could not cancel this order.");
    } finally {
      setCancellingOrderId(null);
    }
  };

  
useEffect(() => {
  if (authLoading) return;

  if (user?.role !== "customer") {
    setOrders([]);
    setLoading(false);
    setError("");
    return;
  }

  let active = true;

  const loadOrders = () => {
    void api.orders.list()
      .then(({ orders: currentOrders }) => {
        if (!active) return;
        setOrders(currentOrders);
        setError("");
      })
      .catch((loadError: unknown) => {
        if (!active) return;
        console.error("Unable to load customer orders.", loadError);
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Could not load your orders."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
  };

  setLoading(true);
  loadOrders();

  return () => {
    active = false;
  };
}, [authLoading, user?.id, user?.role, refreshKey]);


  return (
    <main className="min-h-[65vh] bg-[#fbfaf6] px-4 py-8 sm:px-6 lg:px-10 lg:py-12">
      <div className="mx-auto max-w-5xl">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9a7750]">Alpine · My account</p>
            <h1 className="mt-2 font-serif text-3xl text-[#063d32] sm:text-4xl">Track your orders</h1>
            <p className="mt-2 text-sm text-gray-500">See every order and its latest delivery status.</p>
          </div>
          {user?.role === "customer" && (
            <button
              type="button"
              onClick={() => setRefreshKey((current) => current + 1)}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl border border-[#063d32]/20 bg-white px-4 py-2.5 text-sm font-semibold text-[#063d32] hover:bg-[#eef2e9] disabled:opacity-50"
            >
              <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
              Refresh status
            </button>
          )}
        </div>

        {authLoading ? (
          <div className="flex min-h-40 flex-col items-center justify-center gap-3 rounded-2xl bg-white p-8 text-sm text-gray-500">
            <LoadingSpinner size={24} label="Checking your account" />
            <p>Checking your account...</p>
          </div>
        ) : user?.role !== "customer" ? (
          <section className="rounded-2xl border border-[#063d32]/10 bg-white px-6 py-12 text-center">
            <ShoppingBag size={34} className="mx-auto text-[#9a7750]" />
            <h2 className="mt-4 font-serif text-2xl text-[#063d32]">
              {user ? "Customer account required" : "Sign in to track orders"}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-500">
              {user
                ? "Order history is available to customer accounts."
                : "Sign in with the customer account used at checkout to see your orders and delivery updates."}
            </p>
            {!user && (
              <button type="button" onClick={showAccount} className="mt-6 rounded-xl bg-[#063d32] px-6 py-3 text-sm font-semibold text-white hover:bg-[#125b48]">
                Sign in or create account
              </button>
            )}
          </section>
        ) : loading && orders.length === 0 ? (
          <div className="flex min-h-40 flex-col items-center justify-center gap-3 rounded-2xl bg-white p-8 text-sm text-gray-500">
            <LoadingSpinner size={24} label="Loading your orders" />
            <p>Loading your orders...</p>
          </div>
        ) : error && orders.length === 0 ? (
          <section className="rounded-2xl border border-red-100 bg-white px-6 py-12 text-center">
            <CircleAlert size={30} className="mx-auto text-red-700" />
            <h2 className="mt-4 font-serif text-2xl text-[#063d32]">Orders couldn’t load</h2>
            <p className="mt-2 text-sm text-gray-500">{error}</p>
            <button type="button" onClick={() => setRefreshKey((current) => current + 1)} className="mt-5 rounded-xl bg-[#063d32] px-6 py-3 text-sm font-semibold text-white">
              Try again
            </button>
          </section>
        ) : orders.length === 0 ? (
          <section className="rounded-2xl border border-[#063d32]/10 bg-white px-6 py-12 text-center">
            <ShoppingBag size={34} className="mx-auto text-[#9a7750]" />
            <h2 className="mt-4 font-serif text-2xl text-[#063d32]">No orders yet</h2>
            <p className="mt-2 text-sm text-gray-500">Once you place an order, its status will appear here.</p>
            <Link to="/products" className="mt-6 inline-flex rounded-xl bg-[#063d32] px-6 py-3 text-sm font-semibold text-white hover:bg-[#125b48]">
              Explore products
            </Link>
          </section>
        ) : (
          <div className="space-y-5">
            {error && <p role="status" className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">Could not refresh order status: {error}</p>}
            {orders.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                onCancel={cancelOrder}
                onViewInvoice={setInvoiceOrder}
                cancelling={cancellingOrderId === order.id}
              />
            ))}
          </div>
        )}
      </div>
      {invoiceOrder && (
        <InvoiceDrawer order={invoiceOrder} onClose={closeInvoice} />
      )}
    </main>
  );
}
