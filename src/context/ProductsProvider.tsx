import { useEffect, useState, type ReactNode } from "react";
import { api, type ApiProduct } from "../api/client";
import { ProductsContext } from "./products";

export function ProductsProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<ApiProduct[]>([]);

  useEffect(() => {
    let active = true;
    const refreshProducts = () => {
      void api.products()
        .then(({ products: currentProducts }) => {
          if (active) setProducts(currentProducts);
        })
        .catch((error: unknown) => {
          console.error("Unable to refresh products from the API.", error);
        });
    };

    refreshProducts();
    window.addEventListener("focus", refreshProducts);
    const intervalId = window.setInterval(refreshProducts, 60_000);
    return () => {
      active = false;
      window.removeEventListener("focus", refreshProducts);
      window.clearInterval(intervalId);
    };
  }, []);

  return <ProductsContext.Provider value={products}>{children}</ProductsContext.Provider>;
}
