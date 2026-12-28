import {
  ArrowRight,
  ShieldCheck,
  Tag,
  Users,
  Star,
} from "lucide-react";
import { Link } from "react-router-dom";

const ProductCarousel = () => {
  return (
    <section
      id="shop"
      className="w-full px-4 pt-5 pb-10 sm:px-6 lg:px-10 2xl:px-14"
    >
      <div className="relative min-h-[490px] lg:min-h-[520px] overflow-hidden rounded-[28px] bg-[#eae8d9]">

        {/* Background Image */}
        <img
          src="https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=1800&q=85"
          alt="Premium lifestyle collection"
          className="absolute inset-0 w-full h-full object-cover"
        />

        {/* Overlay */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#eeeada] via-[#eeeada]/95 to-transparent" />

        {/* Content */}
        <div className="relative z-10 min-h-[490px] lg:min-h-[520px] flex items-center px-7 sm:px-12 lg:px-16 py-12">

          <div className="max-w-lg">
            <div className="inline-flex items-center gap-2 bg-white/70 px-4 py-2 rounded-full text-xs font-semibold text-[#164e40] mb-6">
              <Star size={14} fill="currentColor" />
              THE NEW SEASON COLLECTION
            </div>

            <h2 className="font-serif text-5xl sm:text-6xl lg:text-7xl font-bold text-[#063d32] leading-[1.05]">
              Elevate Your
              <br />
              Everyday
            </h2>

            <p className="mt-6 text-gray-700 text-sm sm:text-base leading-7 max-w-sm">
              Discover thoughtfully curated products across every
              category — made for the way you live.
            </p>

            <Link
              to="/products"
              className="group mt-8 flex items-center gap-3 rounded-xl bg-[#063d32] px-7 py-4 text-sm font-semibold text-white transition duration-300 hover:bg-[#125b48]"
            >
              Shop Collection
              <ArrowRight size={18} className="group-hover:translate-x-1 transition" />
            </Link>

            {/* Trust Indicators */}
            <div className="flex flex-wrap gap-5 sm:gap-7 mt-12">
              <div className="flex items-center gap-2">
                <ShieldCheck size={24} className="text-[#063d32]" />
                <span className="text-[11px] text-gray-700 font-medium">
                  Premium Quality
                </span>
              </div>

              <div className="flex items-center gap-2">
                <Tag size={23} className="text-[#063d32]" />
                <span className="text-[11px] text-gray-700 font-medium">
                  Great Prices
                </span>
              </div>

              <div className="flex items-center gap-2">
                <Users size={24} className="text-[#063d32]" />
                <span className="text-[11px] text-gray-700 font-medium">
                  10K+ Customers
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Sale Badge */}
        <div className="absolute top-0 right-7 sm:right-12 bg-[#063d32] text-white px-5 py-6 rounded-b-xl hidden sm:block">
          <p className="text-xs tracking-widest">SUMMER</p>
          <h2 className="font-serif text-2xl font-bold">SALE</h2>
          <div className="mt-3 text-xs">UP TO</div>
          <p className="text-4xl font-bold">40%</p>
          <p className="text-xs tracking-widest">OFF</p>
        </div>

      </div>
    </section>
  );
};

export default ProductCarousel;
