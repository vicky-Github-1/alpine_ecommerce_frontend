
import { useParams, Link } from "react-router-dom";
import { useProducts, useProductsStatus } from "../context/products";
import ProductCard from "../components/ProductCard";
import { ArrowLeft } from "lucide-react";
import LoadingSpinner from "../components/LoadingSpinner";

const CategoryPage = () => {
  const products = useProducts();
  const { loading, error, retry } = useProductsStatus();
  const { category } = useParams();

  const categoryName = category ?? "Category";

  const categoryProducts = products.filter(
    (product) =>
      product.category.toLowerCase() === categoryName.toLowerCase()
  );

  return (
    <main className="min-h-screen bg-[#fbfaf6] px-4 py-14 sm:px-6 lg:px-10 2xl:px-14">

      <div className="mb-10">
        <Link
          to="/products"
          className="mb-8 flex w-fit items-center gap-2 text-sm text-[#063d32] hover:text-[#9a7750]"
        >
          <ArrowLeft size={17} />
          Back to Products
        </Link>

        <p className="text-xs font-semibold uppercase tracking-[4px] text-[#9a7750]">
          Explore Our Collection
        </p>

        <h1 className="mt-3 font-serif text-4xl text-[#063d32] sm:text-5xl">
          {categoryName}
        </h1>

        <p className="mt-4 text-sm text-gray-500">
          Discover our curated selection of {categoryName.toLowerCase()} products.
        </p>
      </div>

      <div className="mb-8 border-b border-gray-200 pb-4">
        <p className="text-sm text-gray-500">
          {loading ? "Loading products..." : `${categoryProducts.length} Products Available`}
        </p>
      </div>

      {loading ? (
        <div className="flex min-h-64 flex-col items-center justify-center gap-3 text-sm text-gray-500">
          <LoadingSpinner size={26} label="Loading products" />
          <p>Loading products...</p>
        </div>
      ) : error && products.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-sm text-red-700">{error}</p>
          <button type="button" onClick={retry} className="mt-5 rounded-full bg-[#063d32] px-7 py-3 text-sm text-white">
            Try again
          </button>
        </div>
      ) : categoryProducts.length > 0 ? (
        <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {categoryProducts.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      ) : (
        <div className="py-20 text-center">
          <h2 className="font-serif text-2xl text-[#063d32]">
            No Products Found
          </h2>

          <Link
            to="/products"
            className="mt-6 inline-block rounded-full bg-[#063d32] px-7 py-3 text-sm text-white"
          >
            Explore All Products
          </Link>
        </div>
      )}

    </main>
  );
};

export default CategoryPage;
