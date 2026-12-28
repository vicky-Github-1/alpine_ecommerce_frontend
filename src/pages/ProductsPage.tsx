
import { useMemo, useState } from "react";
import {
  X,
  Check,
  ChevronDown,
  ArrowUpDown,
} from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { useProducts, useProductsStatus } from "../context/products";
import ProductCard from "../components/ProductCard";
import LoadingSpinner from "../components/LoadingSpinner";

const sortOptions = [
  ["featured", "Featured"],
  ["newest", "Newest"],
  ["low-high", "Price: low to high"],
  ["high-low", "Price: high to low"],
  ["rating", "Top rated"],
  ["discount", "Biggest discount"],
] as const;

const ProductsPage = () => {
  const products = useProducts();
  const { loading, error, retry } = useProductsStatus();
  const [searchParams, setSearchParams] = useSearchParams();
  const [sortOpen, setSortOpen] = useState(false);

  const search = searchParams.get("search")?.trim() ?? "";
  const sort = searchParams.get("sort") ?? "featured";

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);

    if (value) next.set(key, value);
    else next.delete(key);

    setSearchParams(next, { replace: true });
  };

  const matches = useMemo(() => {
    const query = search.toLowerCase();

    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(query) ||
        p.category.toLowerCase().includes(query)
    );
  }, [products, search]);

  const visible = useMemo(() => {
    const off = (p: (typeof products)[number]) =>
      (p.originalPrice - p.price) / p.originalPrice;

    const result = [...matches];

    if (sort === "low-high")
      result.sort((a, b) => a.price - b.price);

    if (sort === "high-low")
      result.sort((a, b) => b.price - a.price);

    if (sort === "rating")
      result.sort((a, b) => b.rating - a.rating);

    if (sort === "discount")
      result.sort((a, b) => off(b) - off(a));

    if (sort === "newest")
      result.sort((a, b) => b._id.localeCompare(a._id));

    return result;
  }, [matches, sort]);

  const clearAll = () => setSearchParams({}, { replace: true });

  const title = search ? `Results for “${search}”` : "All products";

  const selectedSort =
    sortOptions.find(([value]) => value === sort)?.[1] ?? "Featured";

  return (
    <main className="min-h-screen bg-[#fbfaf6] px-4 pb-16 pt-6 sm:px-6 lg:px-10 2xl:px-14">
      <div className="mx-auto max-w-[1360px]">

        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl text-[#063d32] sm:text-4xl">
              {title}
            </h1>

            <p className="mt-1 text-sm text-gray-500" role="status">
              {loading ? "Loading products..." : `${visible.length} ${visible.length === 1 ? "product" : "products"}`}
            </p>
          </div>

          {/* Custom Sort Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setSortOpen((prev) => !prev)}
              aria-expanded={sortOpen}
              aria-haspopup="listbox"
              className="flex min-w-[190px] items-center justify-between gap-4 rounded-xl border border-[#063d32]/15 bg-white px-4 py-3 text-sm font-medium text-[#063d32] shadow-sm transition-all duration-200 hover:border-[#063d32]/40 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-[#063d32]/10"
            >
              <span className="flex items-center gap-2">
                <ArrowUpDown
                  size={15}
                  className="text-[#063d32]/60"
                />
                {selectedSort}
              </span>

              <ChevronDown
                size={16}
                className={`transition-transform duration-200 ${
                  sortOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {sortOpen && (
              <>
                {/* Outside click overlay */}
                <div
                  className="fixed inset-0 z-20"
                  onClick={() => setSortOpen(false)}
                />

                {/* Dropdown options */}
                <div
                  role="listbox"
                  aria-label="Sort products"
                  className="absolute right-0 top-full z-30 mt-2 w-60 overflow-hidden rounded-2xl border border-[#063d32]/10 bg-white p-2 shadow-[0_12px_40px_rgba(0,0,0,0.12)] animate-in fade-in slide-in-from-top-2 duration-200"
                >
                  <p className="px-3 pb-2 pt-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-gray-400">
                    Sort products by
                  </p>

                  {sortOptions.map(([value, label]) => {
                    const selected = sort === value;

                    return (
                      <button
                        key={value}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => {
                          setParam("sort", value);
                          setSortOpen(false);
                        }}
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-3 text-left text-sm transition-all duration-150 ${
                          selected
                            ? "bg-[#eef2e9] font-semibold text-[#063d32]"
                            : "text-gray-600 hover:bg-[#f7f8f4] hover:text-[#063d32]"
                        }`}
                      >
                        {label}

                        {selected && (
                          <Check
                            size={16}
                            strokeWidth={2.5}
                            className="text-[#063d32]"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Search Filter */}
        {search && (
          <button
            type="button"
            onClick={() => setParam("search", "")}
            className="mt-4 flex items-center gap-1.5 rounded-full bg-[#eef2e9] px-3 py-1.5 text-xs font-medium text-[#063d32] transition-colors hover:bg-[#e2eadd]"
          >
            Search: {search}
            <X size={13} />
          </button>
        )}

        {/* Products Grid */}
        {loading ? (
          <div className="mt-8 flex min-h-64 flex-col items-center justify-center gap-3 text-sm text-gray-500">
            <LoadingSpinner size={26} label="Loading products" />
            <p>Loading products...</p>
          </div>
        ) : error && products.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-red-100 bg-white px-4 py-16 text-center">
            <h2 className="font-serif text-2xl text-[#063d32]">Products couldn’t load</h2>
            <p className="mt-2 text-sm text-gray-500">{error}</p>
            <button
              type="button"
              onClick={retry}
              className="mt-5 rounded-full bg-[#063d32] px-6 py-3 text-sm font-semibold text-white"
            >
              Try again
            </button>
          </div>
        ) : visible.length > 0 ? (
          <div className="mt-6 grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {visible.map((product) => (
              <ProductCard
                key={product._id}
                product={product}
              />
            ))}
          </div>
        ) : (
          /* Empty State */
          <div className="mt-8 rounded-2xl border border-dashed border-[#063d32]/20 px-4 py-16 text-center">
            <h2 className="font-serif text-2xl text-[#063d32]">
              No products found
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              Try another search word.
            </p>

            <button
              type="button"
              onClick={clearAll}
              className="mt-5 rounded-full bg-[#063d32] px-6 py-3 text-sm font-semibold text-white transition-all hover:bg-[#052f27] hover:shadow-lg"
            >
              Show all products
            </button>
          </div>
        )}
      </div>
    </main>
  );
};

export default ProductsPage;
