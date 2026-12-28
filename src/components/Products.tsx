
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useProducts, useProductsStatus } from "../context/products";
import ProductCard from "./ProductCard";
import LoadingSpinner from "./LoadingSpinner";

const Products = () => {
  const products = useProducts();
  const { loading, error, retry } = useProductsStatus();
  const featuredProducts = products.slice(0, 4);

  return (
    <section
      id="featured-products"
      className="bg-[#fbfaf6] px-4 py-20 sm:px-6 lg:px-10 2xl:px-14"
    >

      <div className="mb-12 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">

        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-[4px] text-[#9a7750]">
            Curated For Your Lifestyle
          </p>

          <h2 className="font-serif text-3xl text-[#063d32] sm:text-4xl lg:text-5xl">
            Explore Our Products
          </h2>

          <p className="mt-3 max-w-md text-sm text-gray-500">
            Thoughtfully selected essentials that bring comfort,
            elegance and quality to your everyday life.
          </p>
        </div>

        <Link
          to="/products"
          className="flex w-fit items-center gap-2 border-b border-[#063d32] pb-2 text-sm font-semibold text-[#063d32] transition-all hover:gap-4"
        >
          View All Products
          <ArrowRight size={17} />
        </Link>

      </div>

      <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
        {loading ? (
          <div className="col-span-full flex min-h-64 flex-col items-center justify-center gap-3 text-sm text-gray-500">
            <LoadingSpinner size={26} label="Loading featured products" />
            <p>Loading products...</p>
          </div>
        ) : error && products.length === 0 ? (
          <div className="col-span-full flex min-h-64 flex-col items-center justify-center gap-3 text-center text-sm text-gray-500">
            <p>{error}</p>
            <button type="button" onClick={retry} className="rounded-full bg-[#063d32] px-6 py-3 font-semibold text-white">
              Try again
            </button>
          </div>
        ) : (
          featuredProducts.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))
        )}
      </div>

      <div className="mt-14 flex justify-center">
        <Link
          to="/products"
          className="flex items-center gap-3 rounded-full bg-[#063d32] px-9 py-4 text-sm font-medium text-white transition hover:bg-[#105747]"
        >
          Discover More Products
          <ArrowRight size={18} />
        </Link>
      </div>

    </section>
  );
};

export default Products;
