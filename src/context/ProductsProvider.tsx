import { useCallback, useEffect, useState, type ReactNode } from "react";
import { api, type ApiProduct } from "../api/client";
import { ProductsContext, ProductsStatusContext } from "./products";

export function ProductsProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<ApiProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const retry = useCallback(() => setRefreshKey((current) => current + 1), []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    api.products.list()
      .then(({ products: currentProducts }) => {
        if (active) setProducts(currentProducts);
      })
      .catch((error: unknown) => {
        console.error("Unable to fetch products.", error);
        if (active) {
          setError(error instanceof Error ? error.message : "Products could not be loaded.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [refreshKey]);

  return (
    <ProductsStatusContext.Provider
      value={{ loading, error, retry }}
    >
      <ProductsContext.Provider value={products}>
        {children}
      </ProductsContext.Provider>
    </ProductsStatusContext.Provider>
  );
}