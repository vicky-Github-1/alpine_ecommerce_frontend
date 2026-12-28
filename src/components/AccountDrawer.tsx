import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight, Eye, EyeOff, LockKeyhole, LogOut, Mail, UserRound, X } from "lucide-react";
import { toast } from "react-toastify";
import { Link } from "react-router-dom";
import { api, type ApiOrder } from "../api/client";
import { useAuth } from "../context/auth";
import LoadingSpinner from "./LoadingSpinner";

type AccountMode = "login" | "register" | "forgot";

interface AccountDrawerProps {
  open: boolean;
  onClose: () => void;
}

const fieldClass =
  "mt-2 h-12 w-full rounded-xl border border-[#063d32]/15 bg-[#fbfaf6] px-4 text-sm text-[#20372f] outline-none transition placeholder:text-gray-400 focus:border-[#063d32] focus:ring-2 focus:ring-[#063d32]/10";

const AccountDrawer = ({ open, onClose }: AccountDrawerProps) => {
  const [mode, setMode] = useState<AccountMode>("login");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orders, setOrders] = useState<ApiOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const submissionLock = useRef(false);
  const logoutLock = useRef(false);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const { user, loading: authLoading, login, register, logout, hideAccount } = useAuth();

  const isRegister = mode === "register";
  const isForgot = mode === "forgot";

  useEffect(() => {
    setError("");
    setShowPassword(false);
    setShowConfirmPassword(false);
  }, [mode]);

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

  useEffect(() => {
    if (!open || user?.role !== "customer") {
      setOrders([]);
      setOrdersLoading(false);
      return;
    }
    let active = true;
    setOrdersLoading(true);
    const loadOrders = () => {
      void api.orders.list()
        .then(({ orders: currentOrders }) => {
          if (active) setOrders(currentOrders);
        })
        .catch((loadError: unknown) => {
          console.error("Unable to load customer orders.", loadError);
        })
        .finally(() => {
          if (active) setOrdersLoading(false);
        });
    };
    loadOrders();
    const timer = window.setInterval(loadOrders, 60_000);
    window.addEventListener("focus", loadOrders);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", loadOrders);
    };
  }, [open, user?.id, user?.role]);

  const submitForm = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("name") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    const confirmPassword = String(formData.get("confirmPassword") ?? "");

    if (isRegister && password !== confirmPassword) {
      setError("Passwords do not match. Please check and try again.");
      return;
    }

    if (isForgot) {
      setError("Password recovery is not configured yet. Please contact support.");
      return;
    }
    if (submissionLock.current) return;

    submissionLock.current = true;
    setIsSubmitting(true);
    try {
      if (isRegister) await register(name, email, password);
      else await login(email, password);
      toast.success(isRegister ? "Your account is ready." : "Welcome back.");
    } catch (submitError) {
      const message = submitError instanceof Error ? submitError.message : "Unable to authenticate.";
      setError(message);
      toast.error(message);
    } finally {
      submissionLock.current = false;
      setIsSubmitting(false);
    }
  };

  const signOut = async () => {
    if (logoutLock.current) return;
    logoutLock.current = true;
    setIsLoggingOut(true);
    try {
      await logout();
      toast.success("You have been signed out.");
    } catch (logoutError) {
      const message = logoutError instanceof Error ? logoutError.message : "Unable to sign out.";
      toast.error(message);
    } finally {
      logoutLock.current = false;
      setIsLoggingOut(false);
    }
  };

  return (
    <div className={`fixed inset-0 z-[80] transition-[visibility] duration-300 ${open ? "visible" : "invisible"}`} aria-hidden={!open}>
      <button type="button" tabIndex={open ? 0 : -1} aria-label="Close account" onClick={onClose} className={`absolute inset-0 h-full w-full cursor-default bg-black/55 backdrop-blur-[2px] transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`} />
      <aside role="dialog" aria-modal="true" aria-label="Alpine account" className={`absolute right-0 top-0 flex h-full w-full max-w-[480px] flex-col bg-[#fbfaf6] shadow-2xl transition-transform duration-300 ease-out sm:w-[min(92vw,460px)] ${open ? "translate-x-0" : "translate-x-full"}`}>
        <header className="flex items-center justify-between border-b border-[#063d32]/10 px-5 py-4 sm:px-7">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#9a7750]">Alpine · Live Better</p>
            <h2 className="mt-1 font-serif text-2xl text-[#063d32]">{isRegister ? "Join Alpine" : isForgot ? "Reset password" : "Your account"}</h2>
          </div>
          <button ref={closeButtonRef} type="button" onClick={onClose} aria-label="Close account" className="flex h-10 w-10 items-center justify-center rounded-full border border-[#063d32]/10 text-[#063d32] transition hover:bg-[#e6eee8]"><X size={19} /></button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-6 sm:px-7">
          <div className="mx-auto w-full max-w-md">
            {authLoading ? (
              <div className="flex min-h-48 flex-col items-center justify-center gap-3 text-sm text-gray-500">
                <LoadingSpinner size={24} label="Checking your account" />
                <p>Checking your account...</p>
              </div>
            ) : user ? (
              <section className="rounded-2xl border border-[#063d32]/10 bg-white p-5 shadow-sm">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#eef2e9] text-[#063d32]">
                  <UserRound size={26} aria-hidden="true" />
                </div>
                <h3 className="mt-5 font-serif text-2xl text-[#063d32]">{user.name}</h3>
                <p className="mt-1 break-all text-sm text-gray-500">{user.email}</p>
                <p className="mt-4 inline-flex rounded-full bg-[#eef2e9] px-3 py-1 text-xs font-semibold capitalize text-[#063d32]">
                  {user.role} account
                </p>
                {user.role === "customer" && (
                  <section className="mt-7 border-t border-[#063d32]/10 pt-5">
                    <h4 className="font-serif text-lg text-[#063d32]">Your orders</h4>
                    {ordersLoading ? (
                      <div className="mt-3 flex items-center gap-2 text-xs text-gray-500">
                        <LoadingSpinner size={15} label="Loading your orders" />
                        Loading orders...
                      </div>
                    ) : orders.length ? (
                      <ul className="mt-2 divide-y divide-[#063d32]/10">
                        {orders.slice(0, 5).map((order) => (
                          <li key={order.id} className="py-3 text-xs">
                            <Link
                              to={`/order-confirmation/${encodeURIComponent(order.reference)}`}
                              onClick={hideAccount}
                              className="flex items-center justify-between gap-3"
                            >
                              <span className="min-w-0">
                                <span className="block truncate font-semibold text-[#063d32]">{order.reference}</span>
                                <span className="mt-1 block text-gray-500">{new Date(order.createdAt).toLocaleDateString("en-IN")}</span>
                                {order.payment.platform === "Razorpay" && order.payment.status !== "paid" && (
                                  <span className="mt-1 block capitalize text-amber-700">Payment: {order.payment.status}</span>
                                )}
                              </span>
                              <span className="shrink-0 rounded-full bg-[#eef2e9] px-2.5 py-1 font-semibold capitalize text-[#063d32]">{order.status}</span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-2 text-xs text-gray-500">No orders yet.</p>
                    )}
                    <Link
                      to="/account/orders"
                      onClick={hideAccount}
                      className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#063d32] hover:underline"
                    >
                      View all orders <ArrowRight size={14} />
                    </Link>
                  </section>
                )}
                <button
                  type="button"
                  onClick={signOut}
                  disabled={isLoggingOut}
                  className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl border border-[#063d32]/15 px-4 py-3 text-sm font-semibold text-[#063d32] transition hover:bg-[#eef2e9] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isLoggingOut
                    ? <LoadingSpinner size={17} label="Signing out" />
                    : <LogOut size={17} aria-hidden="true" />}
                  {isLoggingOut ? "Signing out..." : "Sign out"}
                </button>
              </section>
            ) : (
            <>
            {!isForgot && (
              <div className="mb-8 grid grid-cols-2 rounded-xl bg-[#eef2e9] p-1">
                <button
                  type="button"
                  onClick={() => setMode("login")}
                  aria-current={mode === "login" ? "page" : undefined}
                  className={`rounded-lg px-4 py-2.5 text-center text-sm font-semibold transition ${
                    mode === "login" ? "bg-white text-[#063d32] shadow-sm" : "text-gray-500 hover:text-[#063d32]"
                  }`}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => setMode("register")}
                  aria-current={mode === "register" ? "page" : undefined}
                  className={`rounded-lg px-4 py-2.5 text-center text-sm font-semibold transition ${
                    mode === "register" ? "bg-white text-[#063d32] shadow-sm" : "text-gray-500 hover:text-[#063d32]"
                  }`}
                >
                  Create account
                </button>
              </div>
            )}

            <div className="mb-7">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9a7750]">
                {isRegister ? "A little more personal" : isForgot ? "Account recovery" : "Your Alpine account"}
              </p>
              <h2 className="mt-2 font-serif text-3xl text-[#063d32] sm:text-4xl">
                {isRegister ? "Create your account" : isForgot ? "Forgot your password?" : "Sign in"}
              </h2>
              <p className="mt-2 text-sm leading-6 text-gray-500">
                {isRegister
                  ? "Save your favourites and make checkout feel effortless."
                  : isForgot
                    ? "Enter your email and we will help you get back in."
                    : "Sign in to pick up where your next good find begins."}
              </p>
            </div>

            <form onSubmit={submitForm} className="space-y-4">
              {isRegister && (
                <label className="block text-sm font-medium text-[#42584f]">
                  Full name
                  <span className="relative block">
                    <UserRound size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" aria-hidden="true" />
                    <input
                      name="name"
                      type="text"
                      autoComplete="name"
                      required
                      minLength={2}
                      placeholder="Your name"
                      className={`${fieldClass} pl-11`}
                    />
                  </span>
                </label>
              )}

              <label className="block text-sm font-medium text-[#42584f]">
                Email address
                <span className="relative block">
                  <Mail size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" aria-hidden="true" />
                  <input
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    placeholder="you@example.com"
                    className={`${fieldClass} pl-11`}
                  />
                </span>
              </label>

              {!isForgot && (
                <label className="block text-sm font-medium text-[#42584f]">
                  Password
                  <span className="relative block">
                    <LockKeyhole size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" aria-hidden="true" />
                    <input
                      name="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete={isRegister ? "new-password" : "current-password"}
                      required
                      minLength={8}
                      placeholder="At least 8 characters"
                      className={`${fieldClass} px-11`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((visible) => !visible)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-gray-400 hover:text-[#063d32]"
                    >
                      {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </span>
                </label>
              )}

              {isRegister && (
                <label className="block text-sm font-medium text-[#42584f]">
                  Confirm password
                  <span className="relative block">
                    <LockKeyhole size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" aria-hidden="true" />
                    <input
                      name="confirmPassword"
                      type={showConfirmPassword ? "text" : "password"}
                      autoComplete="new-password"
                      required
                      minLength={8}
                      placeholder="Enter your password again"
                      className={`${fieldClass} px-11`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((visible) => !visible)}
                      aria-label={showConfirmPassword ? "Hide confirmation password" : "Show confirmation password"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-gray-400 hover:text-[#063d32]"
                    >
                      {showConfirmPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </span>
                </label>
              )}

              {mode === "login" && (
                <div className="flex justify-end">
                  <button type="button" onClick={() => setMode("forgot")} className="text-xs font-semibold text-[#063d32] underline-offset-4 hover:underline">
                    Forgot password?
                  </button>
                </div>
              )}

              {isRegister && (
                <label className="flex items-start gap-2.5 text-xs leading-5 text-gray-500">
                  <input type="checkbox" required className="mt-1 accent-[#063d32]" />
                  I agree to the Terms of Service and Privacy Policy.
                </label>
              )}

              {error && <p role="alert" className="text-sm text-red-700">{error}</p>}

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#063d32] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-[#125b48] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#063d32]"
              >
                {isSubmitting && <LoadingSpinner size={17} label="Submitting account form" />}
                {isSubmitting ? "Please wait..." : isRegister ? "Create account" : isForgot ? "Request help" : "Sign in"}
                {!isSubmitting && <ArrowRight size={17} aria-hidden="true" />}
              </button>
            </form>

            

            <p className="mt-6 text-center text-sm text-gray-500">
              {isForgot ? (
                <button type="button" onClick={() => setMode("login")} className="font-semibold text-[#063d32] hover:underline">
                  Back to sign in
                </button>
              ) : isRegister ? (
                <>Already have an account? <button type="button" onClick={() => setMode("login")} className="font-semibold text-[#063d32] hover:underline">Sign in</button></>
              ) : (
                <>New to Alpine? <button type="button" onClick={() => setMode("register")} className="font-semibold text-[#063d32] hover:underline">Create an account</button></>
              )}
            </p>
            </>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
};

export default AccountDrawer;
