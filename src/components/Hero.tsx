import { useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Heart,
  Plus,
  RotateCcw,
  Sparkles,
  Star,
  Tag,
  Truck,
} from "lucide-react";
import { useProducts } from "../context/products";
import { useStore } from "../context/store";
import { toast } from "react-toastify";
import LoadingSpinner from "./LoadingSpinner";

const collections = [
  {
    name: "Wardrobe",
    description: "The Wardrobe Edit",
    image:
      "https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=1200&q=85",
    thumbnail:
      "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=320&q=80",
    alt: "A model in an elegant seasonal outfit",
    thumbnailAlt: "Neutral-toned pieces from the wardrobe collection",
  },
  {
    name: "Accessories",
    description: "Considered Carry",
    image:
      "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=1200&q=85",
    thumbnail:
      "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=320&q=80",
    alt: "A refined leather bag styled for everyday use",
    thumbnailAlt: "A versatile bag from the accessories collection",
  },
  {
    name: "Sanctuary",
    description: "Home, Made Calmer",
    image:
      "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=85",
    thumbnail:
      "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=320&q=80",
    alt: "A calm, naturally lit contemporary living room",
    thumbnailAlt: "Warm, minimal details from the home collection",
  },
];

const trustItems = [
  {
    title: "Premium Quality",
    description: "Thoughtfully chosen essentials",
    icon: BadgeCheck,
  },
  {
    title: "Fast Delivery",
    description: "Free shipping over $49",
    icon: Truck,
  },
  {
    title: "Easy Returns",
    description: "A simple 30-day return policy",
    icon: RotateCcw,
  },
  {
    title: "Seasonal Savings",
    description: "Up to 40% off selected finds",
    icon: Tag,
  },
];

const Hero = () => {
  const products = useProducts();
  const [activeCollection, setActiveCollection] = useState(collections[0]);
  const [featuredAdded, setFeaturedAdded] = useState(false);
  const { addToCart, cartOperations } = useStore();
  const featuredProduct = products[0];
  const featuredOperation = featuredProduct ? cartOperations[featuredProduct._id] : undefined;

  return (
    <section
      aria-labelledby="hero-heading"
      className="relative isolate w-full px-4 py-8 sm:px-6 sm:py-10 lg:px-10 lg:py-12 2xl:px-14"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-8 top-10 -z-10 h-64 w-64 rounded-full bg-[#dce5d2]/60 blur-3xl sm:right-16"
      />

      <div className="grid grid-cols-1 gap-10 md:grid-cols-2 md:items-center md:gap-x-8 md:gap-y-12 lg:grid-cols-12 lg:gap-8">
        <div className="flex min-w-0 flex-col justify-between gap-8 md:col-span-1 lg:col-span-5 lg:py-6">
          <div className="flex flex-col items-start">
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#063d32]/10 bg-[#dce5d2]/60 px-4 py-2 text-[10px] font-semibold tracking-[0.16em] text-[#063d32] sm:text-xs">
              <Sparkles size={14} aria-hidden="true" />
              NEW SEASON <span aria-hidden="true">•</span> SAVE UP TO 40%
            </p>

            <h1
              id="hero-heading"
              className="max-w-xl font-serif text-5xl leading-[1.04] tracking-tight text-[#063d32] sm:text-6xl lg:text-[4.25rem]"
            >
              Effortless{" "}
              <span className="italic text-[#597564]">Everyday</span> Style.
            </h1>

            <p className="mt-5 max-w-lg text-sm leading-7 text-[#53645b] sm:text-base">
              Discover thoughtfully curated wardrobe essentials, considered
              accessories, and calming home pieces for the way you live.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a
                href="#shop"
                className="group inline-flex items-center gap-3 rounded-xl bg-[#063d32] px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#125b48] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#063d32]"
              >
                Shop Now
                <ArrowRight
                  size={17}
                  className="transition-transform group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </a>
              <a
                href="#collections"
                className="inline-flex items-center gap-2 rounded-xl border border-[#063d32]/20 bg-white/70 px-5 py-3.5 text-sm font-semibold text-[#063d32] transition-colors hover:bg-[#dce5d2]/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#063d32]"
              >
                Explore Collections
              </a>
            </div>
          </div>

          <div
            id="collections"
            className="flex max-w-full gap-3 overflow-x-auto pb-2 sm:gap-4 md:overflow-visible"
            aria-label="Choose a collection"
          >
            {collections.map((collection) => {
              const isActive = activeCollection.name === collection.name;

              return (
                <button
                  key={collection.name}
                  type="button"
                  aria-label={`Show ${collection.name} collection`}
                  aria-pressed={isActive}
                  onClick={() => setActiveCollection(collection)}
                  className="group flex shrink-0 flex-col items-start gap-2 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#063d32]"
                >
                  <span
                    className={`block h-[5.5rem] w-[5.5rem] overflow-hidden rounded-2xl bg-[#dce5d2] p-1 transition-colors sm:h-24 sm:w-24 ${
                      isActive
                        ? "border-2 border-[#063d32]"
                        : "border border-[#063d32]/15 group-hover:border-[#063d32]/50"
                    }`}
                  >
                    <img
                      src={collection.thumbnail}
                      alt={collection.thumbnailAlt}
                      loading="lazy"
                      className="h-full w-full rounded-xl object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </span>
                  <span
                    className={`text-xs font-medium ${
                      isActive ? "text-[#063d32]" : "text-[#68766e]"
                    }`}
                  >
                    {collection.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="min-w-0 md:col-span-1 lg:col-span-4">
          <div className="relative mx-auto w-full max-w-[390px] pb-9">
            <div className="group relative aspect-[4/5] overflow-hidden rounded-[2rem] border-[6px] border-white bg-[#dce5d2] shadow-[0_24px_70px_rgba(6,61,50,0.14)]">
              <img
                key={activeCollection.name}
                src={activeCollection.image}
                alt={activeCollection.alt}
                className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#063d32]/20 via-transparent to-transparent" />
              <span className="absolute left-4 top-4 rounded-full bg-[#fbfaf6]/90 px-3 py-1.5 text-[10px] font-semibold tracking-[0.14em] text-[#063d32] backdrop-blur-sm">
                {activeCollection.description}
              </span>
            </div>

            <div className="absolute bottom-0 left-3 right-3 flex items-center gap-3 rounded-2xl border border-[#063d32]/10 bg-[#fbfaf6]/95 p-3 shadow-lg backdrop-blur-sm sm:left-5 sm:right-5 sm:gap-4 sm:p-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#dce5d2] text-[#063d32]">
                <Heart size={18} aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#063d32] sm:text-sm">
                  Loved by 10K+ Shoppers
                </p>
                <div className="mt-1 flex items-center gap-1.5 text-xs text-[#68766e]">
                  <Star
                    size={13}
                    fill="currentColor"
                    className="text-[#9a7750]"
                    aria-hidden="true"
                  />
                  <span>4.9 (2.5K Reviews)</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <aside className="flex min-w-0 flex-col justify-between gap-8 border-t border-[#063d32]/10 pt-6 md:col-span-2 md:flex-row md:items-end lg:col-span-3 lg:min-h-[430px] lg:flex-col lg:items-end lg:border-l lg:border-t-0 lg:py-6 lg:pl-8 lg:text-right">
          <div className="flex flex-col items-start gap-3 lg:items-end">
            <p className="text-[10px] font-semibold tracking-[0.18em] text-[#718074]">
              A COMMUNITY OF GOOD TASTE
            </p>
            <div className="flex items-end gap-3">
              <span className="font-serif text-5xl leading-none tracking-tight text-[#063d32] sm:text-6xl">
                450K
              </span>
              <span className="pb-1 text-xs leading-4 text-[#68766e]">
                Everyday
                <br />
                Style
              </span>
            </div>
            <p className="max-w-xs text-sm leading-6 text-[#68766e] lg:text-right">
              Personal pieces for getting dressed, winding down, and everything
              in between.
            </p>
            <button
              type="button"
              onClick={async () => {
                if (!featuredProduct) return;
                const addedToCart = await addToCart(featuredProduct._id);
                if (!addedToCart) return;
                setFeaturedAdded(true);
                toast.success(`${featuredProduct.name} added to cart.`);
              }}
              disabled={!featuredProduct || featuredOperation === "adding"}
              className="mt-1 inline-flex items-center gap-2 rounded-full border border-[#063d32]/15 bg-[#dce5d2]/50 px-4 py-2.5 text-xs font-semibold text-[#063d32] transition-colors hover:bg-[#dce5d2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#063d32]"
            >
              {featuredOperation === "adding" ? (
                <>
                  <LoadingSpinner size={15} label="Adding featured product" />
                  Adding...
                </>
              ) : (
                <>
                  {featuredAdded ? "Added to Bag" : "Quick Add Featured"}
                  <Plus size={15} aria-hidden="true" />
                </>
              )}
            </button>
          </div>

          <div className="max-w-sm lg:max-w-full">
            <p className="mb-2 text-[10px] font-semibold tracking-[0.2em] text-[#718074]">
              / THE EVERYDAY EDIT
            </p>
            <p className="font-serif text-4xl leading-[1.05] tracking-tight text-[#063d32] sm:text-5xl lg:text-right">
              Beyond
              <br />
              <span className="italic text-[#597564]">Elegance</span>
              <ArrowUpRight
                size={22}
                className="ml-2 inline-block align-top text-[#9a7750]"
                aria-hidden="true"
              />
            </p>
          </div>
        </aside>
      </div>

      <div className="mt-10 border-t border-[#063d32]/10 pt-6 sm:mt-12 lg:mt-14">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-4">
          {trustItems.map((item) => {
            const Icon = item.icon;

            return (
              <div key={item.title} className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#dce5d2]/70 text-[#063d32]">
                  <Icon size={20} aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-sm font-semibold text-[#063d32]">
                    {item.title}
                  </span>
                  <span className="mt-0.5 block text-xs text-[#68766e]">
                    {item.description}
                  </span>
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default Hero;
