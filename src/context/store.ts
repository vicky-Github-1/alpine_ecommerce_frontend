import { createContext, useContext } from "react";

export interface CartItem {
  productId: string;
  quantity: number;
}

export interface StoreSnapshot {
  cartItems: CartItem[];
  wishlistIds: string[];
}

export interface StoreContextValue extends StoreSnapshot {
  addToCart: (productId: string, quantity?: number) => Promise<boolean>;
  setCartQuantity: (productId: string, quantity: number) => Promise<void>;
  removeFromCart: (productId: string) => Promise<void>;
  toggleWishlist: (productId: string) => void;
  refreshCart: () => Promise<void>;
}

export const StoreContext = createContext<StoreContextValue | null>(null);

export function useStore() {
  const store = useContext(StoreContext);
  if (!store) {
    throw new Error("useStore must be used within a StoreProvider.");
  }
  return store;
}
