
import { useParams, Link } from "react-router-dom";
import { useProducts } from "../context/products";
import ProductCard from "../components/ProductCard";
import { ArrowLeft } from "lucide-react";

const CategoryPage = () => {
  const products = useProducts();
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
          {categoryProducts.length} Products Available
        </p>
      </div>

      {categoryProducts.length > 0 ? (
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
