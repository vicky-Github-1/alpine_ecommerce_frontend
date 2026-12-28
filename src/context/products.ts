import { createContext, useContext } from "react";
import type { ApiProduct } from "../api/client";

export interface ProductsStatus {
  loading: boolean;
  error: string | null;
  retry: () => void;
}

export const ProductsContext = createContext<ApiProduct[]>([]);
export const ProductsStatusContext = createContext<ProductsStatus | null>(null);

export function useProducts() {
  return useContext(ProductsContext);
}

export function useProductsStatus() {
  const status = useContext(ProductsStatusContext);
  if (!status) throw new Error("useProductsStatus must be used within a ProductsProvider.");
  return status;
}
