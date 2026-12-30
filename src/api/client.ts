const configuredApiBaseUrl = import.meta.env.VITE_API_URL?.trim();
const API_BASE_URL = (configuredApiBaseUrl || "/api").replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    credentials: "include",
    headers: {
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...init.headers,
    },
  });
  const payload: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      typeof payload === "object" &&
      payload !== null &&
      "error" in payload &&
      typeof payload.error === "string"
        ? payload.error
        : `Request failed (${response.status}).`;
    throw new ApiError(message, response.status);
  }

  return payload as T;
}

export interface ApiUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: "customer" | "admin";
  savedAddresses: ApiSavedAddress[];
}

export interface ApiSavedAddress {
  id: string;
  label: string;
  houseBuilding: string;
  street: string;
  area: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
}

export interface ApiProduct {
  _id: string;
  name: string;
  category: string;
  price: number;
  originalPrice: number;
  rating: number;
  reviews: number;
  badge: string | null;
  description: string;
  images: string[];
  inStock: boolean;
  specifications: string[];
  faqs: { question: string; answer: string }[];
}

const productRequestsById = new Map<string, Promise<{ product: ApiProduct }>>();

function getProductById(id: string): Promise<{ product: ApiProduct }> {
  const pendingRequest = productRequestsById.get(id);
  if (pendingRequest) return pendingRequest;

  const requestPromise = request<{ product: ApiProduct }>(
    `/products/${encodeURIComponent(id)}`,
  ).finally(() => {
    if (productRequestsById.get(id) === requestPromise) {
      productRequestsById.delete(id);
    }
  });
  productRequestsById.set(id, requestPromise);
  return requestPromise;
}

export interface ApiCartItem {
  productId: string;
  quantity: number;
}

export interface ApiOrderItem {
  productId: string;
  quantity: number;
  name: string;
  price: number;
  images?: string[];
}

export interface ApiOrder {
  id: string;
  reference: string;
  createdAt: string;
  status: "pending" | "accepted" | "delivered";
  customer: Record<string, string>;
  items: ApiOrderItem[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  payment: {
    platform: string;
    status: "pending" | "created" | "paid" | "failed" | "cancelled";
    transactionId: string | null;
    currency?: string;
  };
}

export const api = {
  request,
  auth: {
    me: () => request<{ user: ApiUser }>("/auth/me"),
    saveAddresses: (addresses: ApiSavedAddress[]) =>
      request<{ addresses: ApiSavedAddress[] }>("/auth/addresses", {
        method: "PUT",
        body: JSON.stringify({ addresses }),
      }),
    updatePhone: (phone: string) =>
      request<{ user: ApiUser }>("/auth/phone", {
        method: "PUT",
        body: JSON.stringify({ phone }),
      }),
    login: (email: string, password: string) =>
      request<{ user: ApiUser }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      }),
    register: (name: string, email: string, password: string) =>
      request<{ user: ApiUser }>("/auth/register", {
        method: "POST",
        body: JSON.stringify({ name, email, password }),
      }),
    logout: () => request<{ message: string }>("/auth/logout", { method: "POST" }),
  },
  products: {
    list: () => request<{ products: ApiProduct[] }>("/products"),
    getById: getProductById,
  },
  cart: {
    get: () => request<{ items: ApiCartItem[] }>("/cart"),
    merge: (items: ApiCartItem[]) =>
      request<{ items: ApiCartItem[]; removedProductIds: string[] }>("/cart/merge", {
        method: "POST",
        body: JSON.stringify({ items }),
      }),
    add: (productId: string, quantity: number) =>
      request<{ items: ApiCartItem[] }>("/cart/items", {
        method: "POST",
        body: JSON.stringify({ productId, quantity }),
      }),
    setQuantity: (productId: string, quantity: number) =>
      request<{ items: ApiCartItem[] }>(`/cart/items/${productId}`, {
        method: "PATCH",
        body: JSON.stringify({ quantity }),
      }),
    remove: (productId: string) =>
      request<{ items: ApiCartItem[] }>(`/cart/items/${productId}`, {
        method: "DELETE",
      }),
  },
  orders: {
    list: () => request<{ orders: ApiOrder[] }>("/orders"),
    placeCod: (customer: Record<string, string>, idempotencyKey: string, items?: ApiCartItem[]) =>
      request<{ order: ApiOrder }>("/orders/cod", {
        method: "POST",
        headers: { "Idempotency-Key": idempotencyKey },
        body: JSON.stringify({ customer, items }),
      }),
    createRazorpay: (customer: Record<string, string>, idempotencyKey: string, items?: ApiCartItem[]) =>
      request<{
        order: ApiOrder;
        orderId: string;
        razorpayOrderId: string;
        amount: number;
        currency: string;
        keyId: string;
      }>("/orders/razorpay", {
        method: "POST",
        headers: { "Idempotency-Key": idempotencyKey },
        body: JSON.stringify({ customer, items }),
      }),
    verifyRazorpay: (
      orderId: string,
      payment: { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string },
    ) =>
      request<{ order: ApiOrder }>(`/orders/${encodeURIComponent(orderId)}/razorpay/verify`, {
        method: "POST",
        body: JSON.stringify(payment),
      }),
    cancelPayment: (orderId: string) =>
      request<{ order: ApiOrder }>(`/orders/${encodeURIComponent(orderId)}/cancel`, {
        method: "POST",
      }),
    failPayment: (orderId: string) =>
      request<{ order: ApiOrder }>(`/orders/${encodeURIComponent(orderId)}/razorpay/failure`, {
        method: "POST",
      }),
  },
};
