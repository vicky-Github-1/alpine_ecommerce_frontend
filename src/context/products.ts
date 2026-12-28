import { createContext, useContext } from "react";
import type { ApiProduct } from "../api/client";

export const ProductsContext = createContext<ApiProduct[]>([]);

export function useProducts() {
  return useContext(ProductsContext);
}
