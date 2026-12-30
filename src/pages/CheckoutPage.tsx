
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, Check, LoaderCircle, MapPin, Trash2 } from "lucide-react";
import { toast } from "react-toastify";
import { api } from "../api/client";
import { useAuth } from "../context/auth";
import { useProducts } from "../context/products";
import { useStore } from "../context/store";
import LoadingSpinner from "../components/LoadingSpinner";
import { productImageSrc } from "../utils/productImages";

interface CheckoutItem {
  productId: string;
  quantity: number;
}

interface CustomerDetails {
  name: string;
  email: string;
  phone: string;
  houseBuilding: string;
  street: string;
  area: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  address?: string;
}

interface SavedAddress extends Omit<CustomerDetails, "name" | "email" | "phone"> {
  id: string;
  label: string;
  isDefault: boolean;
}

let lastReverseGeocodeAt = 0;

function readIdempotencyState() {
  try {
    const saved = window.sessionStorage.getItem("alpine-checkout-idempotency");
    if (saved) {
      const parsed: unknown = JSON.parse(saved);
      if (
        typeof parsed === "object" &&
        parsed !== null &&
        "key" in parsed &&
        typeof parsed.key === "string" &&
        /^[A-Za-z0-9._:-]{8,128}$/.test(parsed.key) &&
        "context" in parsed &&
        typeof parsed.context === "string"
      ) {
        return { key: parsed.key, context: parsed.context };
      }
    }
  } catch (error) {
    console.error("Unable to restore checkout idempotency state.", error);
  }
  return { key: crypto.randomUUID(), context: "" };
}

function saveIdempotencyState(state: { key: string; context: string }) {
  try {
    window.sessionStorage.setItem("alpine-checkout-idempotency", JSON.stringify(state));
  } catch (error) {
    console.error("Unable to persist checkout idempotency state.", error);
  }
}

const CheckoutPage = () => {
  const products = useProducts();
  const location = useLocation();
  const navigate = useNavigate();
  const { cartItems, refreshCart } = useStore();
  const { user, loading: authLoading, showAccount, updatePhone } = useAuth();

  const initialCustomer: CustomerDetails = {
    name: user?.name ?? "",
    email: user?.email ?? "",
    phone: user?.phone ?? "",
    houseBuilding: "",
    street: "",
    area: "",
    city: "",
    state: "",
    postalCode: "",
    country: "India",
  };

  const [currentStep, setCurrentStep] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<"cod" | "online">("cod");
  const [customer, setCustomer] = useState<CustomerDetails>(initialCustomer);
  const [formError, setFormError] = useState("");
  const [locationState, setLocationState] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [locationMessage, setLocationMessage] = useState("");
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [saveAsDefault, setSaveAsDefault] = useState(false);
  const [addressMessage, setAddressMessage] = useState("");
  const [isSavingAddress, setIsSavingAddress] = useState(false);
  const [isDeletingAddress, setIsDeletingAddress] = useState(false);
  const [isPaying, setIsPaying] = useState(false);

  const orderSubmissionStarted = useRef(false);
  const idempotencyState = useRef(readIdempotencyState());

  useEffect(() => {
    saveIdempotencyState(idempotencyState.current);
  }, []);

  const getIdempotencyKey = (method: "cod" | "online") => {
    const context = JSON.stringify({
      method,
      customer: normalizedCustomer(),
      items: checkoutItems,
      buyNow: Boolean(buyNowItem),
    });
    if (idempotencyState.current.context !== context) {
      idempotencyState.current = { key: crypto.randomUUID(), context };
      saveIdempotencyState(idempotencyState.current);
    }
    return idempotencyState.current.key;
  };

  const rotateIdempotencyKey = () => {
    idempotencyState.current = { key: crypto.randomUUID(), context: "" };
    saveIdempotencyState(idempotencyState.current);
  };

  const routeState = location.state as {
    source?: "cart" | "buy-now";
    buyNowItem?: CheckoutItem;
  } | null;

  const [buyNowItem] = useState<CheckoutItem | undefined>(() => {
    if (
      routeState?.source === "buy-now" &&
      routeState.buyNowItem &&
      /^[a-f\d]{24}$/i.test(routeState.buyNowItem.productId) &&
      Number.isInteger(routeState.buyNowItem.quantity)
    ) {
      return routeState.buyNowItem;
    }
    return undefined;
  });

  const checkoutItems = useMemo<CheckoutItem[]>(() => {
    const source = buyNowItem ? [buyNowItem] : cartItems;

    return source
      .filter((item) => products.find((p) => p._id === item.productId)?.inStock)
      .map((item) => ({
        productId: item.productId,
        quantity: Math.min(10, Math.max(1, item.quantity)),
      }));
  }, [buyNowItem, cartItems, products]);

  useEffect(() => {
    if (!user) return;
    setCustomer((current) => ({
      ...current,
      name: current.name || user.name,
      email: current.email || user.email,
      phone: current.phone || user.phone || "",
    }));
  }, [user]);

  useEffect(() => {
    if (!user) {
      setSavedAddresses([]);
      setSelectedAddressId("");
      return;
    }

    const addresses = user.savedAddresses ?? [];
    setSavedAddresses(addresses);
    const defaultAddress = addresses.find((address) => address.isDefault) ?? addresses[0];
    if (defaultAddress) {
      setSelectedAddressId(defaultAddress.id);
      setSaveAsDefault(defaultAddress.isDefault);
      setCustomer((current) => ({ ...current, ...defaultAddress }));
    }
  }, [user]);

  const resolvedItems = checkoutItems.flatMap((item) => {
    const product = products.find((p) => p._id === item.productId);
    return product ? [{ product, quantity: item.quantity }] : [];
  });

  const subtotal = resolvedItems.reduce(
    (sum, i) => sum + i.product.price * i.quantity,
    0
  );

  const discount = resolvedItems.reduce(
    (sum, i) => sum + (i.product.originalPrice - i.product.price) * i.quantity,
    0
  );

  const shipping = subtotal >= 4999 || subtotal === 0 ? 0 : 199;
  const total = subtotal + shipping;

  const updateCustomer = (field: keyof CustomerDetails, value: string) => {
    setCustomer((current) => ({ ...current, [field]: value }));
  };

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      setLocationState("error");
      setLocationMessage("Location is not supported by this browser. You can enter your address manually.");
      return;
    }

    setLocationState("loading");
    setLocationMessage("");

    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const waitMs = Math.max(0, 1100 - (Date.now() - lastReverseGeocodeAt));

          if (waitMs) await new Promise((resolve) => window.setTimeout(resolve, waitMs));

          const controller = new AbortController();
          const timeoutId = window.setTimeout(() => controller.abort(), 10000);

          lastReverseGeocodeAt = Date.now();

          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&zoom=18&lat=${encodeURIComponent(coords.latitude)}&lon=${encodeURIComponent(coords.longitude)}`,
            {
              signal: controller.signal,
              headers: { Accept: "application/json" },
            }
          );

          window.clearTimeout(timeoutId);

          if (!response.ok) throw new Error(`Reverse geocoding failed (${response.status}).`);

          const result = (await response.json()) as {
            address?: Record<string, string>;
          };

          const address = result.address;

          if (!address) throw new Error("No address details were returned.");

          const updates: Partial<CustomerDetails> = {
            houseBuilding: address.house_number ?? "",
            street: address.road ?? address.pedestrian ?? address.residential ?? "",
            area: address.suburb ?? address.neighbourhood ?? address.quarter ?? address.city_district ?? "",
            city: address.city ?? address.town ?? address.village ?? address.municipality ?? address.county ?? "",
            state: address.state ?? address.region ?? "",
            postalCode: address.postcode ?? "",
            country: address.country ?? "",
          };

          if (!Object.values(updates).some(Boolean)) throw new Error("No usable address fields.");

          setCustomer((current) => ({ ...current, ...updates }));
          setLocationState("success");
          setLocationMessage("Address details found. Please review them before continuing.");
        } catch (error) {
          console.error("Unable to reverse geocode the current location.", error);

          setLocationState("error");

          setLocationMessage(
            error instanceof DOMException && error.name === "AbortError"
              ? "Address lookup timed out. Please try again or enter your address manually."
              : "Could not look up an address for this location. Please enter it manually."
          );
        }
      },
      (error) => {
        setLocationState("error");

        setLocationMessage(
          error.code === error.PERMISSION_DENIED
            ? "Location permission was denied. You can enter your address manually."
            : error.code === error.TIMEOUT
              ? "Getting your location timed out. Please try again or enter it manually."
              : "Your location is unavailable. Please enter it manually."
        );
      },
      {
        enableHighAccuracy: false,
        maximumAge: 60000,
        timeout: 12000,
      }
    );
  };

  const selectSavedAddress = (addressId: string) => {
    const address = savedAddresses.find((item) => item.id === addressId);

    setSelectedAddressId(addressId);
    setSaveAsDefault(address?.isDefault ?? false);

    setCustomer((current) => ({
      ...current,
      ...(address ?? {
        houseBuilding: "",
        street: "",
        area: "",
        city: "",
        state: "",
        postalCode: "",
        country: "India",
      }),
    }));
  };

  const saveShippingAddress = async () => {
    if (isSavingAddress || isDeletingAddress) return;
    if (!user) {
      setAddressMessage("Log in to save addresses to your account.");
      toast.error("Log in to save an address to your account.");
      showAccount();
      return;
    }

    if (![customer.houseBuilding, customer.street, customer.area, customer.city].some((v) => v.trim())) {
      setAddressMessage("Enter some address details before saving.");
      toast.error("Add address details before saving.");
      return;
    }

    const existing = savedAddresses.find((item) => item.id === selectedAddressId);

    const address: SavedAddress = {
      id: existing?.id ?? crypto.randomUUID(),
      label: existing?.label ?? `Address ${savedAddresses.length + 1}`,
      houseBuilding: customer.houseBuilding,
      street: customer.street,
      area: customer.area,
      city: customer.city,
      state: customer.state,
      postalCode: customer.postalCode,
      country: customer.country,
      isDefault: saveAsDefault || savedAddresses.length === 0,
    };

    const next = [
      ...savedAddresses
        .filter((item) => item.id !== address.id)
        .map((item) => ({
          ...item,
          isDefault: address.isDefault ? false : item.isDefault,
        })),
      address,
    ];

    setIsSavingAddress(true);
    try {
      const result = await api.auth.saveAddresses(next);
      setSavedAddresses(result.addresses);
      setSelectedAddressId(address.id);
      setAddressMessage("Shipping address saved to your account.");
      toast.success("Shipping address saved.");
    } catch (error) {
      console.error("Unable to save shipping address.", error);
      setAddressMessage(error instanceof Error ? error.message : "Could not save this address.");
      toast.error("Could not save this address.");
    } finally {
      setIsSavingAddress(false);
    }
  };

  const deleteSavedAddress = async () => {
    const addressToDelete = savedAddresses.find((address) => address.id === selectedAddressId);
    if (!user || !addressToDelete || isDeletingAddress || isSavingAddress) return;
    if (!window.confirm(`Delete "${addressToDelete.label}" from your saved addresses?`)) return;

    setIsDeletingAddress(true);
    setAddressMessage("");
    try {
      const remainingAddresses = savedAddresses.filter((address) => address.id !== addressToDelete.id);
      const result = await api.auth.saveAddresses(remainingAddresses);
      const nextAddress = result.addresses.find((address) => address.isDefault) ?? result.addresses[0];

      setSavedAddresses(result.addresses);
      setSelectedAddressId(nextAddress?.id ?? "");
      setSaveAsDefault(nextAddress?.isDefault ?? false);
      setCustomer((current) => ({
        ...current,
        houseBuilding: nextAddress?.houseBuilding ?? "",
        street: nextAddress?.street ?? "",
        area: nextAddress?.area ?? "",
        city: nextAddress?.city ?? "",
        state: nextAddress?.state ?? "",
        postalCode: nextAddress?.postalCode ?? "",
        country: nextAddress?.country ?? "India",
      }));
      toast.success(`"${addressToDelete.label}" address deleted.`);
    } catch (error) {
      console.error("Unable to delete saved shipping address.", error);
      toast.error("Could not delete this address.");
    } finally {
      setIsDeletingAddress(false);
    }
  };

  const showError = (message: string) => {
    setFormError(message);
    if (message) toast.error(message);
    return !message;
  };

  const validateContact = () =>
    showError(
      !customer.name.trim() || !customer.email.trim() || !customer.phone.trim()
        ? "Please complete your contact details."
        : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email)
          ? "Please enter a valid email address."
          : !/^[0-9+\-\s]{7,15}$/.test(customer.phone)
            ? "Please enter a valid phone number."
            : ""
    );

  const validateDelivery = () => {
    const required = [
      "houseBuilding",
      "street",
      "area",
      "city",
      "state",
      "postalCode",
      "country",
    ] as const;

    return showError(
      required.some((key) => !customer[key].trim())
        ? "Please complete all delivery address fields."
        : ""
    );
  };

  const normalizedCustomer = () =>
    Object.fromEntries(
      Object.entries(customer).map(([key, value]) => [
        key,
        typeof value === "string" ? value.trim() : value,
      ]),
    ) as Record<string, string>;

  const placeCodOrder = async () => {
    if (orderSubmissionStarted.current) return;
    orderSubmissionStarted.current = true;
    setIsPaying(true);
    try {
      const { order } = await api.orders.placeCod(
        normalizedCustomer(),
        getIdempotencyKey("cod"),
        buyNowItem ? checkoutItems : undefined,
      );
      if (!buyNowItem) await refreshCart();
      rotateIdempotencyKey();
      toast.success("Your COD order has been placed.");
      navigate(`/order-confirmation/${encodeURIComponent(order.reference)}`, { replace: true });
    } catch (error) {
      orderSubmissionStarted.current = false;
      toast.error(error instanceof Error ? error.message : "Could not place your order.");
    } finally {
      setIsPaying(false);
    }
  };

  const loadRazorpay = () =>
    new Promise<boolean>((resolve) => {
      if ("Razorpay" in window) return resolve(true);

      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);

      script.onerror = () => {
        script.remove();
        resolve(false);
      };

      document.body.appendChild(script);
    });

  const payWithRazorpay = async () => {
    setIsPaying(true);
    orderSubmissionStarted.current = true;

    if (!(await loadRazorpay())) {
      setIsPaying(false);
      orderSubmissionStarted.current = false;
      toast.error("Could not load Razorpay. Check your internet connection.");
      return;
    }

    try {
      const { order, keyId, razorpayOrderId, amount, currency } = await api.orders.createRazorpay(
        normalizedCustomer(),
        getIdempotencyKey("online"),
        buyNowItem ? checkoutItems : undefined,
      );
      const Razorpay = (window as unknown as {
        Razorpay: new (options: object) => {
          open: () => void;
          on: (event: string, cb: (res: { error: { description: string } }) => void) => void;
        };
      }).Razorpay;

      let paymentCallbackReceived = false;
      const checkout = new Razorpay({
        key: keyId,
        order_id: razorpayOrderId,
        amount,
        currency,
        name: "Alpine",
        description: `${resolvedItems.length} item(s)`,
        prefill: {
          name: customer.name,
          email: customer.email,
          contact: customer.phone,
        },
        theme: { color: "#063d32" },

        handler: async (response: {
          razorpay_payment_id: string;
          razorpay_order_id: string;
          razorpay_signature: string;
        }) => {
          paymentCallbackReceived = true;
          try {
            const { order: verifiedOrder } = await api.orders.verifyRazorpay(order.id, response);
            if (!buyNowItem) await refreshCart();
            rotateIdempotencyKey();
            toast.success("Payment verified and your order is placed.");
            navigate(`/order-confirmation/${encodeURIComponent(verifiedOrder.reference)}`, { replace: true });
          } catch (error) {
            orderSubmissionStarted.current = false;
            toast.error(error instanceof Error ? error.message : "Payment verification failed. Your cart is unchanged.");
          } finally {
            setIsPaying(false);
          }
        },

        modal: {
          ondismiss: () => {
            setIsPaying(false);
            orderSubmissionStarted.current = false;
            if (!paymentCallbackReceived) {
              void api.orders.cancelPayment(order.id).catch((error: unknown) => {
                console.error("Unable to record payment cancellation.", error);
              });
              rotateIdempotencyKey();
              toast.info("Payment cancelled. Your cart is unchanged.");
            }
          },
        },
      });

      checkout.on("payment.failed", (res) => {
        paymentCallbackReceived = true;
        setIsPaying(false);
        orderSubmissionStarted.current = false;
        rotateIdempotencyKey();
        void api.orders.failPayment(order.id).catch((error: unknown) => {
          console.error("Unable to record payment failure.", error);
        });
        toast.error(res.error.description);
      });

      checkout.open();
    } catch (error) {
      console.error("Unable to open Razorpay.", error);
      setIsPaying(false);
      orderSubmissionStarted.current = false;
      toast.error("Could not open the payment window.");
    }
  };

  const placeOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (currentStep === 0) {
      if (!validateContact()) return;
      if (user && user.phone !== customer.phone.trim()) {
        try {
          await updatePhone(customer.phone.trim());
        } catch (error) {
          console.error("Unable to save the user's phone number.", error);
          toast.error(error instanceof Error ? error.message : "Could not save your phone number.");
          return;
        }
      }
      setCurrentStep(1);
      return;
    }

    if (currentStep === 1) {
      if (validateDelivery()) setCurrentStep(2);
      return;
    }

    if (!validateContact() || !validateDelivery() || isPaying || orderSubmissionStarted.current) return;

    if (paymentMethod === "online") void payWithRazorpay();
    else void placeCodOrder();
  };

  const stepTitles = ["Contact", "Delivery", "Payment"];

  const goTo = (index: number) => {
    setCurrentStep(index);
    setFormError("");
  };

  if (authLoading) {
    return (
      <main className="flex min-h-[50vh] flex-col items-center justify-center gap-3 px-4 text-sm text-gray-500">
        <LoadingSpinner size={26} label="Checking your account" />
        Checking your account...
      </main>
    );
  }

  if (user?.role !== "customer") {
    return (
      <main className="flex min-h-[50vh] flex-col items-center justify-center px-4 text-center">
        <h1 className="font-serif text-3xl text-[#063d32]">Sign in to check out</h1>
        <p className="mt-3 max-w-md text-sm text-gray-500">
          Your cart will stay saved. Sign in or create a customer account to securely place your order.
        </p>
        <button
          type="button"
          onClick={showAccount}
          className="mt-6 rounded-full bg-[#063d32] px-7 py-3 text-sm font-semibold text-white"
        >
          Sign in / Create account
        </button>
        <Link to="/cart" className="mt-4 text-sm font-semibold text-[#063d32] underline">
          Back to cart
        </Link>
      </main>
    );
  }

  if (resolvedItems.length === 0) {
    return (
      <main className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
        <h1 className="font-serif text-3xl text-[#063d32]">
          Nothing to check out
        </h1>
        <p className="mt-3 text-sm text-gray-500">
          Your cart may be empty or the selected product may be unavailable.
        </p>
        <Link
          to="/cart"
          className="mt-6 rounded-full bg-[#063d32] px-7 py-3 text-sm font-semibold text-white"
        >
          View Cart
        </Link>
      </main>
    );
  }

  const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;

  const card =
    "rounded-2xl border border-[#063d32]/10 bg-white p-5";

  const control =
    "mt-1.5 h-11 w-full rounded-lg border border-[#063d32]/15 bg-white px-3 text-sm font-normal text-[#1f2d28] outline-none focus:border-[#063d32] focus:ring-2 focus:ring-[#063d32]/15 read-only:bg-gray-50";

  const input = (
    key: keyof CustomerDetails,
    label: string,
    span: string,
    autoComplete: string,
    type = "text"
  ) => (
    <label
      key={key}
      className={`block text-xs font-medium text-[#53645b] ${span}`}
    >
      {label}
      <input
        type={type}
        autoComplete={autoComplete}
        value={customer[key] ?? ""}
        onChange={(event) => updateCustomer(key, event.target.value)}
        readOnly={
          Boolean(user) &&
          ((key === "name" && Boolean(user?.name)) ||
            (key === "email" && Boolean(user?.email)))
        }
        className={control}
        required
      />
    </label>
  );

  const step = (n: number, title: string) => (
    <h2 className="flex items-center gap-3 font-serif text-xl text-[#063d32]">
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#063d32] font-sans text-xs font-semibold text-white">
        {n}
      </span>
      {title}
    </h2>
  );

  const checkoutActionButton = (
    <button
      type="submit"
      disabled={isPaying}
      className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#063d32] px-5 py-3.5 text-sm font-semibold text-white hover:bg-[#125b48] disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none"
    >
      {isPaying && <LoadingSpinner size={16} label="Processing checkout" />}
      {currentStep === 0
        ? "Continue to delivery"
        : currentStep === 1
          ? "Continue to payment"
          : isPaying
            ? paymentMethod === "online" ? "Opening payment..." : "Placing order..."
            : paymentMethod === "online"
              ? `Pay ${rupees(total)}`
              : `Place COD order · ${rupees(total)}`}
    </button>
  );

  const errorText = formError && (
    <p role="alert" className="text-xs text-red-700">
      {formError}
    </p>
  );

  const checkoutContent = (
    <main className="min-h-[65vh] bg-[#fbfaf6] px-4 py-5 sm:px-6 sm:py-7">
      <div className="mx-auto max-w-6xl">

        {/* Checkout Layout */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[180px_minmax(0,1fr)]">

          {/* Left Sidebar - Checkout Steps */}
          <nav
            aria-label="Checkout progress"
            className="lg:sticky lg:top-6 lg:self-start lg:pt-1"
          >
            <p className="mb-3 hidden text-[10px] font-semibold uppercase tracking-[0.18em] text-gray-400 lg:block">
              Checkout process
            </p>

            <ol className="flex items-center gap-2 sm:gap-5 lg:flex-col lg:items-stretch lg:gap-0">
              {stepTitles.map((title, index) => {
                const isComplete = index < currentStep;
                const isCurrent = index === currentStep;

                return (
                  <li
                    key={title}
                    className="flex min-w-0 flex-1 items-center lg:flex-none lg:flex-col lg:items-stretch"
                  >
                    <button
                      type="button"
                      disabled={!isComplete}
                      onClick={() => goTo(index)}
                      aria-current={isCurrent ? "step" : undefined}
                      className="flex items-center gap-2.5 text-left disabled:cursor-default lg:w-full"
                    >
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-colors ${
                          isComplete
                            ? "bg-[#063d32] text-white"
                            : isCurrent
                              ? "border-2 border-[#063d32] bg-white text-[#063d32]"
                              : "bg-gray-200 text-gray-500"
                        }`}
                      >
                        {isComplete ? (
                          <Check size={16} aria-hidden="true" />
                        ) : (
                          index + 1
                        )}
                      </span>

                      <span
                        className={`text-xs font-medium ${
                          isCurrent || isComplete
                            ? "text-[#063d32]"
                            : "text-gray-400"
                        }`}
                      >
                        {title}
                      </span>
                    </button>

                    {index < stepTitles.length - 1 && (
                      <>
                        <span
                          className={`mx-2 h-px flex-1 sm:mx-3 lg:hidden ${
                            isComplete ? "bg-[#063d32]" : "bg-gray-200"
                          }`}
                          aria-hidden="true"
                        />

                        <span
                          className={`ml-[17px] hidden h-8 w-px lg:block ${
                            isComplete ? "bg-[#063d32]" : "bg-gray-200"
                          }`}
                          aria-hidden="true"
                        />
                      </>
                    )}
                  </li>
                );
              })}
            </ol>

            <p className="mt-3 text-right text-[11px] text-gray-400 lg:text-left">
              Step {currentStep + 1} of {stepTitles.length}
            </p>
          </nav>

          {/* Right Side - Checkout Content */}
          <div className="min-w-0">

            {/* Header */}
            <div className="mb-5">
              <Link
                to={buyNowItem ? `/products/${buyNowItem.productId}` : "/cart"}
                className="mb-3 flex w-fit items-center gap-2 text-xs font-medium text-[#063d32] hover:underline"
              >
                <ArrowLeft size={15} />
                Back
              </Link>

              <h1 className="font-serif text-3xl text-[#063d32] sm:text-4xl">
                Checkout
              </h1>

              <p className="mt-1 text-sm text-gray-500">
                Complete each step to place your order.
              </p>
            </div>

            {/* Checkout Form */}
            <form
              onSubmit={placeOrder}
              className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]"
            >
              <div className="min-w-0 space-y-4">

                {/* Contact Step */}
                {currentStep === 0 && (
                  <section className={card}>
                    {step(1, "Contact")}

                    <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {input("name", "Full name", "sm:col-span-2", "name")}
                      {input("email", "Email", "", "email", "email")}
                      {input("phone", "Phone number", "", "tel", "tel")}
                    </div>
                  </section>
                )}

                {/* Delivery Step */}
                {currentStep === 1 && (
                  <section className={card}>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      {step(2, "Delivery address")}

                      <button
                        type="button"
                        onClick={useCurrentLocation}
                        disabled={locationState === "loading"}
                        className="flex items-center gap-1.5 rounded-full bg-[#eef2e9] px-3.5 py-2 text-xs font-semibold text-[#063d32] disabled:opacity-60"
                      >
                        {locationState === "loading" ? (
                          <LoaderCircle size={14} className="animate-spin" />
                        ) : (
                          <MapPin size={14} />
                        )}

                        {locationState === "loading"
                          ? "Finding address..."
                          : "Use my location"}
                      </button>
                    </div>

                    {locationMessage && (
                      <p
                        role="status"
                        className={`mt-3 rounded-lg px-3 py-2 text-xs ${
                          locationState === "error"
                            ? "bg-amber-50 text-amber-900"
                            : "bg-green-50 text-green-800"
                        }`}
                      >
                        {locationMessage}
                      </p>
                    )}

                    {savedAddresses.length > 0 && (
                      <div className="mt-4 flex flex-wrap items-end gap-3">
                        <label className="block min-w-[220px] flex-1 text-xs font-medium text-[#53645b]">
                          Saved address

                          <select
                            value={selectedAddressId}
                            onChange={(event) =>
                              selectSavedAddress(event.target.value)
                            }
                            className={control}
                          >
                            <option value="">Enter a new address</option>

                            {savedAddresses.map((a) => (
                              <option key={a.id} value={a.id}>
                                {a.label}
                                {a.isDefault ? " (default)" : ""}
                              </option>
                            ))}
                          </select>
                        </label>

                        {selectedAddressId && (
                          <button
                            type="button"
                            onClick={deleteSavedAddress}
                            disabled={isDeletingAddress || isSavingAddress}
                            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-red-200 px-3 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {isDeletingAddress ? (
                              <LoaderCircle size={14} className="animate-spin" />
                            ) : (
                              <Trash2 size={14} />
                            )}
                            Delete
                          </button>
                        )}
                      </div>
                    )}

                    <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-6">
                      {input("houseBuilding", "House / building", "sm:col-span-2", "address-line1")}
                      {input("street", "Street", "sm:col-span-4", "address-line2")}
                      {input("area", "Area / locality", "sm:col-span-3", "address-level3")}
                      {input("city", "City", "sm:col-span-3", "address-level2")}
                      {input("state", "State", "sm:col-span-2", "address-level1")}
                      {input("postalCode", "Postal code", "sm:col-span-2", "postal-code")}
                      {input("country", "Country", "sm:col-span-2", "country-name")}
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#063d32]">
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={saveAsDefault}
                          onChange={(event) =>
                            setSaveAsDefault(event.target.checked)
                          }
                          className="accent-[#063d32]"
                        />
                        Make this my default
                      </label>

                      <button
                        type="button"
                        onClick={saveShippingAddress}
                        disabled={isSavingAddress || isDeletingAddress}
                        className="inline-flex items-center gap-1.5 font-semibold underline underline-offset-4 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {(isSavingAddress || isDeletingAddress) && (
                          <LoaderCircle size={14} className="animate-spin" />
                        )}
                        {isSavingAddress
                          ? "Saving address..."
                          : isDeletingAddress
                            ? "Deleting address..."
                            : selectedAddressId
                              ? "Update saved address"
                              : "Save this address"}
                      </button>
                    </div>

                    {addressMessage && (
                      <p role="status" className="mt-2 text-xs text-[#53645b]">
                        {addressMessage}
                      </p>
                    )}
                  </section>
                )}

                {/* Payment Step */}
                {currentStep === 2 && (
                  <section className={card}>
                    {step(3, "Payment")}

                    <div className="mt-4 space-y-3">
                      {(
                        [
                          ["cod", "Cash on delivery", "Pay when your order arrives."],
                          ["online", "Pay online with Razorpay", "Payment is confirmed securely by the server."],
                        ] as const
                      ).map(([value, title, description]) => (
                        <label
                          key={value}
                          className={`flex cursor-pointer gap-3 rounded-xl border-2 p-3.5 ${
                            paymentMethod === value
                              ? "border-[#063d32] bg-[#eef2e9]"
                              : "border-gray-200"
                          }`}
                        >
                          <input
                            type="radio"
                            name="payment"
                            checked={paymentMethod === value}
                            disabled={isPaying}
                            onChange={() => {
                              setPaymentMethod(value);
                            }}
                            className="mt-1 accent-[#063d32]"
                          />

                          <span>
                            <span className="block text-sm font-semibold text-[#063d32]">
                              {title}
                            </span>

                            <span className="block text-xs text-gray-500">
                              {description}
                            </span>
                          </span>
                        </label>
                      ))}
                    </div>
                  </section>
                )}

                {errorText}

                {/* Navigation Buttons */}
                <div className="flex items-center justify-between gap-3">
                  {currentStep > 0 ? (
                    <button
                      type="button"
                      onClick={() => goTo(currentStep - 1)}
                      className="rounded-xl border border-[#063d32]/20 px-5 py-3 text-sm font-semibold text-[#063d32]"
                    >
                      Back
                    </button>
                  ) : (
                    <span />
                  )}

                  {checkoutActionButton}
                </div>
              </div>

              {/* Order Summary */}
              <aside className="rounded-2xl bg-[#eef2e9] p-5 text-sm lg:sticky lg:top-5">
                <h2 className="font-serif text-xl text-[#063d32]">
                  Order summary
                </h2>

                <div className="mt-4 space-y-3">
                  {resolvedItems.map(({ product, quantity }) => (
                    <div key={product._id} className="flex items-center gap-3">
                      <img
                        src={productImageSrc(product.images)}
                        alt=""
                        className="h-14 w-14 shrink-0 rounded-lg bg-white object-cover"
                      />

                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-[#063d32]">
                          {product.name}
                        </p>

                        <p className="text-xs text-gray-500">
                          Qty {quantity}
                        </p>
                      </div>

                      <span className="font-semibold text-[#063d32]">
                        {rupees(product.price * quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                <dl className="mt-4 space-y-2 border-t border-[#063d32]/10 pt-4 text-[#53645b]">
                  <div className="flex justify-between">
                    <dt>Price (MRP)</dt>
                    <dd>{rupees(subtotal + discount)}</dd>
                  </div>

                  <div className="flex justify-between text-green-700">
                    <dt>Discount</dt>
                    <dd>-{rupees(discount)}</dd>
                  </div>

                  <div className="flex justify-between">
                    <dt>Shipping</dt>
                    <dd>{shipping === 0 ? "Free" : rupees(shipping)}</dd>
                  </div>

                  <div className="flex justify-between border-t border-[#063d32]/10 pt-3 text-base font-semibold text-[#063d32]">
                    <dt>Total</dt>
                    <dd>{rupees(total)}</dd>
                  </div>
                </dl>

                {shipping > 0 && (
                  <p className="mt-3 rounded-lg bg-white px-3 py-2 text-xs text-[#063d32]">
                    Add {rupees(4999 - subtotal)} more for free shipping.
                  </p>
                )}
              </aside>
            </form>
          </div>
        </div>
      </div>
    </main>
  );

  return checkoutContent;
};

export default CheckoutPage;
