import { Heart, ShoppingBag, Star } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import type { ApiProduct } from "../api/client";
import { useStore } from "../context/store";
import { productImageSrc } from "../utils/productImages";

const ProductCard = ({ product }: { product: ApiProduct }) => {
  const { wishlistIds, toggleWishlist } = useStore();
  const liked = wishlistIds.includes(product._id);

  const discount = Math.round(
    ((product.originalPrice - product.price) /
      product.originalPrice) *
      100
  );

  return (
    <div className="group">

      <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-[#f0eee7]">

        <Link to={`/products/${product._id}`}>
          <img
            src={productImageSrc(product.images)}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
          />
        </Link>

        {product.badge && (
          <span className="absolute left-4 top-4 rounded-full bg-[#063d32] px-3 py-2 text-[9px] tracking-wider text-white uppercase">
            {product.badge}
          </span>
        )}

        <span className="absolute bottom-4 left-4 rounded-full bg-white px-3 py-2 text-xs font-semibold text-[#063d32]">
          {discount}% OFF
        </span>

        <button
          type="button"
          onClick={() => {
            toggleWishlist(product._id);
            toast(liked ? "Removed from wishlist." : "Added to wishlist.", {
              type: liked ? "info" : "success",
            });
          }}
          aria-label={
            liked
              ? `Remove ${product.name} from wishlist`
              : `Add ${product.name} to wishlist`
          }
          aria-pressed={liked}
          className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#063d32] transition hover:bg-[#063d32] hover:text-white"
        >
          <Heart
            size={18}
            fill={liked ? "currentColor" : "none"}
          />
        </button>

        <Link
          to={`/products/${product._id}`}
          aria-label={`View ${product.name}`}
          className="absolute bottom-4 right-4 flex h-11 w-11 translate-y-3 items-center justify-center rounded-full bg-[#063d32] text-white opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100"
        >
          <ShoppingBag size={19} />
        </Link>

      </div>

      <div className="pt-5">

        <p className="text-[10px] font-semibold uppercase tracking-[2px] text-[#9a7750]">
          {product.category}
        </p>

        <Link to={`/products/${product._id}`}>
          <h3 className="mt-2 font-serif text-lg text-[#063d32] transition-colors hover:text-[#9a7750]">
            {product.name}
          </h3>
        </Link>

        <div className="mt-2 flex items-center gap-2">
          <Star
            size={13}
            fill="currentColor"
            className="text-[#b28a50]"
          />

          <span className="text-xs font-semibold text-[#063d32]">
            {product.rating}
          </span>

          <span className="text-xs text-gray-400">
            ({product.reviews} reviews)
          </span>
        </div>

        <div className="mt-3 flex items-center gap-3">
          <span className="text-lg font-semibold text-[#063d32]">
            ₹{product.price.toLocaleString("en-IN")}
          </span>

          <span className="text-sm text-gray-400 line-through">
            ₹{product.originalPrice.toLocaleString("en-IN")}
          </span>
        </div>

        <Link
          to={`/products/${product._id}`}
          className="mt-5 block w-full rounded-xl border border-[#063d32] py-3 text-center text-xs font-semibold uppercase tracking-wider text-[#063d32] transition hover:bg-[#063d32] hover:text-white"
        >
          View Product
        </Link>

      </div>
    </div>
  );
};

export default ProductCard;
