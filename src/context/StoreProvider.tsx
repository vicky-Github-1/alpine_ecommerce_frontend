
import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { toast } from "react-toastify";
import { api } from "../api/client";
import { useAuth } from "./auth";
import { useProducts } from "./products";
import { StoreContext, type CartOperation, type StoreSnapshot } from "./store";

const STORAGE_KEY = "viva-store";

function isStoreSnapshot(value: unknown): value is StoreSnapshot {
  if (typeof value !== "object" || value === null) return false;
  if (!("cartItems" in value) || !("wishlistIds" in value)) return false;

  return (
    Array.isArray(value.cartItems) &&
    value.cartItems.every(
      (item: unknown) =>
        typeof item === "object" &&
        item !== null &&
        "productId" in item &&
        "quantity" in item &&
        typeof item.productId === "string" &&
        /^[a-f\d]{24}$/i.test(item.productId) &&
        typeof item.quantity === "number" &&
        Number.isInteger(item.quantity),
    ) &&
    Array.isArray(value.wishlistIds) &&
    value.wishlistIds.every(
      (id: unknown) => typeof id === "string" && /^[a-f\d]{24}$/i.test(id),
    )
  );
}

function readStoreSnapshot(): StoreSnapshot {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);

    if (!saved) {
      return { cartItems: [], wishlistIds: [] };
    }

    const parsed: unknown = JSON.parse(saved);

    if (!isStoreSnapshot(parsed)) {
      throw new Error("Saved storefront data has an invalid shape.");
    }

    return {
      cartItems: parsed.cartItems.map((item) => ({
        productId: item.productId,
        quantity: Math.min(10, Math.max(1, item.quantity)),
      })),
      wishlistIds: [...new Set(parsed.wishlistIds)],
    };
  } catch (error) {
    console.error("Unable to read saved storefront data.", error);
    return { cartItems: [], wishlistIds: [] };
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const products = useProducts();
  const { user, loading: authLoading, sessionRestored } = useAuth();

  const [snapshot, setSnapshot] = useState(readStoreSnapshot);

  const previousUserId = useRef<string | null>(null);
  const snapshotRef = useRef(snapshot);

  snapshotRef.current = snapshot;

  const [cartOperations, setCartOperations] = useState<
    Record<string, CartOperation>
  >({});

  const operationLocks = useRef(new Set<string>());

  const productIds = new Set(products.map((product) => product._id));

  const beginCartOperation = (
    productId: string,
    operation: CartOperation,
  ) => {
    if (operationLocks.current.has(productId)) return false;

    operationLocks.current.add(productId);

    setCartOperations((current) => ({
      ...current,
      [productId]: operation,
    }));

    return true;
  };

  const endCartOperation = (productId: string) => {
    operationLocks.current.delete(productId);

    setCartOperations((current) => {
      const next = { ...current };
      delete next[productId];
      return next;
    });
  };

  // Persist guest cart and wishlist locally.
  useEffect(() => {
    if (authLoading) return;

    try {
      const savedSnapshot = user
        ? { ...snapshot, cartItems: [] }
        : snapshot;

      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(savedSnapshot),
      );
    } catch (error) {
      console.error("Unable to save storefront data.", error);
    }
  }, [snapshot, authLoading, user]);

  // Synchronize cart according to the actual authenticated user.
  useEffect(() => {
    if (authLoading) return;

    if (user?.role === "customer") {
      const guestItems =
        sessionRestored || previousUserId.current
          ? []
          : snapshotRef.current.cartItems;

      previousUserId.current = user.id;

      if (sessionRestored) {
        setSnapshot((current) => ({
          ...current,
          cartItems: [],
        }));
      }

      const syncCart = sessionRestored
        ? api.cart.get().then(({ items }) => ({
            items,
            removedProductIds: [],
          }))
        : api.cart.merge(guestItems);

      void syncCart
        .then(({ items, removedProductIds = [] }) => {
          if (previousUserId.current === user.id) {
            setSnapshot((current) => ({
              ...current,
              cartItems: items,
            }));

            if (removedProductIds.length > 0) {
              toast.info(
                "Unavailable products were removed from your saved cart.",
              );
            }
          }
        })
        .catch((error: unknown) => {
          console.error(
            "Unable to synchronize the cart with your account.",
            error,
          );

          toast.error("Could not sync your cart. Please try again.");
        });

      return;
    }

    if (user?.role === "admin") {
      previousUserId.current = null;

      setSnapshot((current) => ({
        ...current,
        cartItems: [],
      }));

      return;
    }

    if (previousUserId.current) {
      previousUserId.current = null;

      setSnapshot((current) => ({
        ...current,
        cartItems: [],
      }));
    }
  }, [user?.id, user?.role, authLoading, sessionRestored]);

  const addToCart = async (productId: string, quantity = 1) => {
    if (user && user.role !== "customer") {
      toast.error("A customer account is required to use the cart.");
      return false;
    }

    const product = products.find((item) => item._id === productId);

    if (!product || !product.inStock) {
      toast.error("This product is unavailable.");
      return false;
    }

    if (!beginCartOperation(productId, "adding")) return false;

    try {
      const amount = Math.min(10, Math.max(1, Math.floor(quantity)));

      if (user?.role === "customer") {
        try {
          const { items } = await api.cart.add(productId, amount);

          if (previousUserId.current !== user.id) return false;

          setSnapshot((current) => ({
            ...current,
            cartItems: items,
          }));

          return true;
        } catch (error) {
          console.error(
            "Unable to add this item to the account cart.",
            error,
          );

          toast.error(
            error instanceof Error
              ? error.message
              : "Could not update your cart.",
          );

          return false;
        }
      }

      setSnapshot((current) => {
        const existing = current.cartItems.find(
          (item) => item.productId === productId,
        );

        return {
          ...current,
          cartItems: existing
            ? current.cartItems.map((item) =>
                item.productId === productId
                  ? {
                      ...item,
                      quantity: Math.min(10, item.quantity + amount),
                    }
                  : item,
              )
            : [
                ...current.cartItems,
                { productId, quantity: amount },
              ],
        };
      });

      return true;
    } finally {
      endCartOperation(productId);
    }
  };

  const setCartQuantity = async (
    productId: string,
    quantity: number,
  ) => {
    if (user && user.role !== "customer") return false;

    const safeQuantity = Math.min(
      10,
      Math.max(1, Math.floor(quantity)),
    );

    const currentQuantity =
      snapshotRef.current.cartItems.find(
        (item) => item.productId === productId,
      )?.quantity ?? safeQuantity;

    const operation =
      safeQuantity > currentQuantity ? "increasing" : "decreasing";

    if (!beginCartOperation(productId, operation)) return false;

    try {
      if (user?.role === "customer") {
        try {
          const { items } = await api.cart.setQuantity(
            productId,
            safeQuantity,
          );

          if (previousUserId.current !== user.id) return false;

          setSnapshot((current) => ({
            ...current,
            cartItems: items,
          }));

          return true;
        } catch (error) {
          console.error(
            "Unable to update the account cart quantity.",
            error,
          );

          toast.error(
            error instanceof Error
              ? error.message
              : "Could not update quantity.",
          );

          return false;
        }
      }

      setSnapshot((current) => ({
        ...current,
        cartItems: current.cartItems.map((item) =>
          item.productId === productId
            ? { ...item, quantity: safeQuantity }
            : item,
        ),
      }));

      return true;
    } finally {
      endCartOperation(productId);
    }
  };

  const removeFromCart = async (productId: string) => {
    if (user && user.role !== "customer") return false;

    if (!beginCartOperation(productId, "removing")) return false;

    try {
      if (user?.role === "customer") {
        try {
          const { items } = await api.cart.remove(productId);

          if (previousUserId.current !== user.id) return false;

          setSnapshot((current) => ({
            ...current,
            cartItems: items,
          }));

          return true;
        } catch (error) {
          console.error(
            "Unable to remove the account cart item.",
            error,
          );

          toast.error(
            error instanceof Error
              ? error.message
              : "Could not remove this item.",
          );

          return false;
        }
      }

      setSnapshot((current) => ({
        ...current,
        cartItems: current.cartItems.filter(
          (item) => item.productId !== productId,
        ),
      }));

      return true;
    } finally {
      endCartOperation(productId);
    }
  };

  const toggleWishlist = (productId: string) => {
    if (!productIds.has(productId)) return;

    setSnapshot((current) => ({
      ...current,
      wishlistIds: current.wishlistIds.includes(productId)
        ? current.wishlistIds.filter((id) => id !== productId)
        : [...current.wishlistIds, productId],
    }));
  };

  const refreshCart = async () => {
    if (user?.role !== "customer") return;

    try {
      const { items } = await api.cart.get();

      if (previousUserId.current === user.id) {
        setSnapshot((current) => ({
          ...current,
          cartItems: items,
        }));
      }
    } catch (error) {
      console.error("Unable to refresh the account cart.", error);

      toast.error(
        "Your order was placed, but the cart could not be refreshed.",
      );
    }
  };

  return (
    <StoreContext.Provider
      value={{
        ...snapshot,
        cartOperations,
        addToCart,
        setCartQuantity,
        removeFromCart,
        toggleWishlist,
        refreshCart,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}
