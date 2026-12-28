import { useEffect, useState, type ReactNode } from "react";
import { api, type ApiProduct } from "../api/client";
import { ProductsContext } from "./products";

export function ProductsProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<ApiProduct[]>([]);

  useEffect(() => {
    let active = true;

    api.products()
      .then(({ products: currentProducts }) => {
        if (active) setProducts(currentProducts);
      })
      .catch((error: unknown) => {
        console.error("Unable to fetch products.", error);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <ProductsContext.Provider value={products}>
      {children}
    </ProductsContext.Provider>
  );
}