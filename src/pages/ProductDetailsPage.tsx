import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ChevronRight, Heart, Minus, Plus, RotateCcw, ShieldCheck, ShoppingBag, Star, Truck, X, ZoomIn } from "lucide-react";
import { useProducts } from "../context/products";
import ProductCard from "../components/ProductCard";
import { useStore } from "../context/store";
import { toast } from "react-toastify";
import LoadingSpinner from "../components/LoadingSpinner";
import { api, type ApiProduct } from "../api/client";
import { productImageSrc } from "../utils/productImages";

interface CustomerReview {
  id: string;
  name: string;
  rating: number;
  text: string;
  date: string;
}

const storageKey = (id: string) => `alpine-reviews-${id}`;

function readReviews(id: string): CustomerReview[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(storageKey(id)) ?? "[]");
    return Array.isArray(parsed)
      ? parsed.filter(
          (r): r is CustomerReview =>
            typeof r === "object" && r !== null && "id" in r && "name" in r && "rating" in r && "text" in r && "date" in r,
        )
      : [];
  } catch (error) {
    console.error("Unable to read product reviews.", error);
    return [];
  }
}

const Stars = ({ value, size = 15 }: { value: number; size?: number }) => (
  <span className="flex gap-0.5 text-[#b28a50]" role="img" aria-label={`${value.toFixed(1)} out of 5 stars`}>
    {[1, 2, 3, 4, 5].map((s) => (
      <Star key={s} size={size} fill={s <= Math.round(value) ? "currentColor" : "none"} />
    ))}
  </span>
);

const field = "mt-1.5 w-full rounded-lg border border-[#063d32]/15 bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-[#063d32]";

const ProductDetailsPage = () => {
  const products = useProducts();
  const { id } = useParams();
  const navigate = useNavigate();
  const [loadedProduct, setLoadedProduct] = useState<{ id: string; product: ApiProduct } | null>(null);
  const [detailLoading, setDetailLoading] = useState(true);
  const [detailError, setDetailError] = useState("");
  const [retryKey, setRetryKey] = useState(0);
  const product = loadedProduct && loadedProduct.id === id ? loadedProduct.product : undefined;
  const productId = product?._id;
  const [image, setImage] = useState(0);
  const [preview, setPreview] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [reviews, setReviews] = useState<CustomerReview[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [filter, setFilter] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [rating, setRating] = useState(5);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const { cartItems, cartOperations, addToCart, removeFromCart, setCartQuantity, wishlistIds, toggleWishlist } = useStore();
  const cartItem = cartItems.find((item) => item.productId === productId);
  const cartQuantity = cartItem?.quantity;
  const previousCartProductId = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!id) {
      setDetailLoading(false);
      setDetailError("Product ID is missing.");
      return () => {
        active = false;
      };
    }

    setDetailLoading(true);
    setDetailError("");
    api.products.getById(id)
      .then(({ product: currentProduct }) => {
        if (active) setLoadedProduct({ id, product: currentProduct });
      })
      .catch((loadError: unknown) => {
        if (!active) return;
        console.error("Unable to load product details.", loadError);
        setDetailError(loadError instanceof Error ? loadError.message : "Product could not be loaded.");
      })
      .finally(() => {
        if (active) setDetailLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, retryKey]);

  useEffect(() => {
    setImage(0);
    setQuantity(1);
    setPreview(false);
    setOpenFaq(0);
    setShowForm(false);
    setFilter(null);
    setReviews(productId ? readReviews(productId) : []);
  }, [id, productId]);

  useEffect(() => {
    if (!productId) return;
    if (cartQuantity !== undefined) {
      setQuantity(cartQuantity);
      previousCartProductId.current = productId;
    } else if (previousCartProductId.current === productId) {
      setQuantity(1);
      previousCartProductId.current = null;
    } else if (previousCartProductId.current !== productId) {
      previousCartProductId.current = null;
    }
  }, [productId, cartQuantity]);

  if (!product) {
    const loadingCurrentProduct = Boolean(id) && (detailLoading || loadedProduct?.id !== id);
    return (
      <main className="flex min-h-[60vh] flex-col items-center justify-center gap-5 px-4 text-center">
        {loadingCurrentProduct ? (
          <>
            <LoadingSpinner size={30} label="Loading product" />
            <p className="text-sm text-gray-500">Loading product...</p>
          </>
        ) : detailError ? (
          <>
            <p className="text-sm text-red-700">{detailError}</p>
            <button type="button" onClick={() => setRetryKey((current) => current + 1)} className="rounded-full bg-[#063d32] px-7 py-3 text-sm text-white">
              Try again
            </button>
          </>
        ) : (
          <>
            <h1 className="font-serif text-3xl text-[#063d32]">Product not found</h1>
            <Link to="/products" className="rounded-full bg-[#063d32] px-7 py-3 text-sm text-white">Explore products</Link>
          </>
        )}
      </main>
    );
  }

  const discount = Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100);
  const liked = wishlistIds.includes(product._id);
  const cartOperation = cartOperations[product._id];
  const displayedQuantity = cartQuantity ?? quantity;
  const total = product.reviews + reviews.length;
  // Purani rating aur naye reviews ka weighted average
  const average = total
    ? (product.rating * product.reviews + reviews.reduce((sum, r) => sum + r.rating, 0)) / total
    : 0;
  const visible = filter ? reviews.filter((r) => r.rating === filter) : reviews;
  const related = products.filter((p) => p.category === product.category && p._id !== product._id).slice(0, 4);
  const mainImage = productImageSrc(product.images, image);
  const money = (n: number) => `₹${n.toLocaleString("en-IN")}`;

  const submitReview = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (name.trim().length < 2 || text.trim().length < 10) {
      setError("Enter your name and a review of at least 10 characters.");
      return;
    }
    const next = [
      {
        id: crypto.randomUUID(),
        name: name.trim(),
        rating,
        text: text.trim(),
        date: new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }),
      },
      ...reviews,
    ];
    try {
      window.localStorage.setItem(storageKey(product._id), JSON.stringify(next));
      setReviews(next);
      setName("");
      setText("");
      setRating(5);
      setError("");
      setFilter(null);
      setShowForm(false);
      toast.success("Your review was saved.");
    } catch (err) {
      console.error("Unable to save product review.", err);
      setError("Your review could not be saved in this browser.");
      toast.error("Your review could not be saved.");
    }
  };

  return (
    <main className="bg-[#fbfaf6] text-[#063d32]">
      <div className="mx-auto max-w-[1360px] px-4 py-6 sm:px-6 lg:px-10">
        <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-2 text-xs text-gray-500">
          <Link to="/">Home</Link>
          <ChevronRight size={13} />
          <Link to="/products">Products</Link>
          <ChevronRight size={13} />
          <span className="text-[#063d32]">{product.name}</span>
        </nav>

        {/* Gallery | Details | Buy box */}
        <section className="grid items-start gap-8 lg:grid-cols-2 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)_320px]">
          <div className="flex min-w-0 flex-col-reverse gap-3 sm:flex-row">
            {product.images.length > 1 && (
              <div className="flex shrink-0 gap-3 overflow-auto sm:max-h-[480px] sm:flex-col">
                {product.images.map((src, i) => (
                  <button
                    type="button"
                    key={src}
                    onClick={() => setImage(i)}
                    aria-label={`View image ${i + 1}`}
                    aria-pressed={image === i}
                    className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 ${image === i ? "border-[#063d32]" : "border-transparent opacity-60 hover:opacity-100"}`}
                  >
                    <img src={src} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
            <button
              type="button"
              onClick={() => setPreview(true)}
              aria-label="Open full image"
              className="relative h-[360px] min-w-0 flex-1 overflow-hidden rounded-2xl bg-[#f0eee7] sm:h-[min(480px,65vh)] sm:min-h-[360px]"
            >
              <img src={mainImage} alt={product.name} className="absolute inset-0 h-full w-full object-cover" />
              {product.badge && (
                <span className="absolute left-3 top-3 rounded-md bg-[#063d32] px-2.5 py-1.5 text-[11px] font-semibold text-white">{product.badge}</span>
              )}
              <span className="absolute bottom-3 right-3 rounded-full bg-white p-2.5 shadow"><ZoomIn size={17} /></span>
            </button>
          </div>

          <div className="min-w-0">
            <p className="text-sm text-[#9a7750]">{product.category}</p>
            <h1 className="mt-1 font-serif text-3xl leading-tight sm:text-4xl">{product.name}</h1>
            <a href="#reviews" className="mt-3 flex items-center gap-2 text-sm text-gray-500">
              <Stars value={average} />
              <b className="text-[#063d32]">{average.toFixed(1)}</b>
              <span className="underline underline-offset-4">{total} reviews</span>
            </a>
            <p className="mt-5 border-t border-[#063d32]/10 pt-5 text-sm leading-7 text-[#59685f]">{product.description}</p>
            <ul className="mt-4 space-y-2 text-sm text-[#59685f]">
              {product.specifications.slice(0, 3).map((s) => (
                <li key={s} className="flex gap-2.5">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#b28a50]" />
                  {s}
                </li>
              ))}
            </ul>
            <a href="#specs" className="mt-3 inline-block text-sm font-semibold underline underline-offset-4">See all specifications</a>
          </div>

          <aside className="rounded-2xl bg-[#eef2e9] p-5 lg:col-span-2 xl:col-span-1">
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="font-serif text-4xl">{money(product.price)}</span>
              <s className="text-gray-400">{money(product.originalPrice)}</s>
            </div>
            <p className="mt-1 text-sm font-semibold text-[#9a7750]">
              You save {money(product.originalPrice - product.price)} ({discount}%)
            </p>
            <p className={`mt-4 text-sm font-medium ${product.inStock ? "text-green-700" : "text-red-600"}`}>
              ● {product.inStock ? "In stock, ready to ship" : "Out of stock"}
            </p>

            <div className="mt-4 flex items-center justify-between rounded-xl bg-white px-2">
              <button
                type="button"
                aria-label="Decrease quantity"
                disabled={displayedQuantity <= 0 || Boolean(cartOperation)}
                onClick={() => {
                  const nextQuantity = displayedQuantity - 1;
                  if (cartItem && nextQuantity === 0) {
                    void removeFromCart(product._id);
                  } else if (cartItem) {
                    void setCartQuantity(product._id, nextQuantity);
                  } else {
                    setQuantity(nextQuantity);
                  }
                }}
                className="p-3 disabled:opacity-30"
              >
                {cartOperation === "decreasing" || cartOperation === "removing"
                  ? <LoadingSpinner size={16} label="Updating quantity" />
                  : <Minus size={16} />}
              </button>
              <span className="text-sm font-semibold">{displayedQuantity}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                disabled={displayedQuantity >= 10 || Boolean(cartOperation)}
                onClick={() => {
                  const nextQuantity = displayedQuantity + 1;
                  if (cartItem) void setCartQuantity(product._id, nextQuantity);
                  else setQuantity(nextQuantity);
                }}
                className="p-3 disabled:opacity-30"
              >
                {cartOperation === "increasing"
                  ? <LoadingSpinner size={16} label="Updating quantity" />
                  : <Plus size={16} />}
              </button>
            </div>

            <button
              type="button"
              disabled={!product.inStock || displayedQuantity <= 0 || Boolean(cartItem) || cartOperation === "adding"}
              onClick={async () => {
                const addedToCart = await addToCart(product._id, displayedQuantity);
                if (!addedToCart) return;
                toast.success(`${product.name} added to cart.`);
              }}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#A8BBA5] py-3.5 text-sm font-semibold text-[#062e26] hover:bg-[#C5D8CE] disabled:opacity-50"
            >
              {cartOperation === "adding"
                ? <LoadingSpinner size={17} label="Adding product to cart" />
                : <ShoppingBag size={17} />}
              {cartOperation === "adding" ? "Adding..." : cartItem ? "Added to cart" : "Add to cart"}
            </button>
            <button
              type="button"
              disabled={!product.inStock || displayedQuantity <= 0}
              onClick={() => navigate("/checkout", { state: { source: "buy-now", buyNowItem: { productId: product._id, quantity: displayedQuantity } } })}
              className="mt-2 w-full rounded-xl bg-[#063d32] py-3.5 text-sm font-semibold text-white hover:bg-[#063d05] disabled:opacity-50"
            >
              Buy now
            </button>
            <button type="button" onClick={() => {
              toggleWishlist(product._id);
              toast(liked ? "Removed from wishlist." : "Added to wishlist.", {
                type: liked ? "info" : "success",
              });
            }} aria-pressed={liked} className="mt-3 flex w-full items-center justify-center gap-2 text-sm">
              <Heart size={16} fill={liked ? "currentColor" : "none"} /> {liked ? "Saved to wishlist" : "Add to wishlist"}
            </button>

            <div className="mt-5 grid grid-cols-3 gap-2 border-t border-[#063d32]/10 pt-4 text-center text-[11px]">
              {[
                { Icon: Truck, label: "Fast delivery" },
                { Icon: ShieldCheck, label: "Secure checkout" },
                { Icon: RotateCcw, label: "Easy returns" },
              ].map(({ Icon, label }) => (
                <div key={label} className="flex flex-col items-center gap-1.5">
                  <Icon size={18} className="text-[#9a7750]" />
                  {label}
                </div>
              ))}
            </div>
          </aside>
        </section>

        <section id="specs" className="mt-16 scroll-mt-28">
  <div className="mb-7 flex items-end justify-between">
    <div>
      <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#A8BBA5]">
        Product Details
      </p>
      <h2 className="font-serif text-3xl text-[#063d32]">
        Specifications
      </h2>
    </div>
    <span className="rounded-full bg-[#eef2e9] px-4 py-1.5 text-xs font-medium text-[#063d32]">
      {product.specifications.length} Details
    </span>
  </div>

  <div className="overflow-hidden rounded-2xl border border-[#063d32]/10 bg-white">
    <div className="grid gap-x-8 px-5 sm:grid-cols-2 sm:px-7">
      {product.specifications.map((s, index) => (
        <div
          key={s}
          className="group flex items-start gap-4 border-b border-[#063d32]/10 py-5 last:border-b-0 sm:[&:nth-last-child(2)]:border-b-0"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#eef2e9] text-xs font-semibold text-[#78917f] transition-colors group-hover:bg-[#A8BBA5] group-hover:text-[#063d32]">
            {String(index + 1).padStart(2, "0")}
          </span>

          <p className="pt-1 text-sm leading-relaxed text-[#59685f]">
            {s}
          </p>
        </div>
      ))}
    </div>
  </div>
</section>

        <section id="reviews" className="mt-14 scroll-mt-28">
          <h2 className="mb-5 font-serif text-3xl">Customer reviews</h2>
          <div className="grid items-start gap-6 lg:grid-cols-[320px_1fr]">
            <aside className="rounded-2xl bg-[#063d32] p-6 text-white">
              <div className="flex items-center gap-4">
                <span className="font-serif text-6xl">{average.toFixed(1)}</span>
                <div>
                  <Stars value={average} />
                  <p className="mt-1 text-xs text-white/70">{total} reviews</p>
                </div>
              </div>
              <p className="mt-5 text-xs text-white/70">Written reviews by rating (tap to filter)</p>
              {[5, 4, 3, 2, 1].map((n) => {
                const count = reviews.filter((r) => r.rating === n).length;
                return (
                  <button type="button" key={n} onClick={() => setFilter(filter === n ? null : n)} aria-pressed={filter === n} className={`mt-1.5 flex w-full items-center gap-3 rounded-md px-2 py-1 text-xs ${filter === n ? "bg-white/15" : "hover:bg-white/10"}`}>
                    <span>{n} ★</span>
                    <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/15">
                      <span className="block h-full bg-[#d5ad6d]" style={{ width: `${reviews.length ? (count / reviews.length) * 100 : 0}%` }} />
                    </span>
                    <span className="w-4 text-right">{count}</span>
                  </button>
                );
              })}
              <button type="button" onClick={() => setShowForm((v) => !v)} aria-expanded={showForm} className="mt-5 w-full rounded-xl bg-white py-3 text-sm font-semibold text-[#063d32]">
                {showForm ? "Close form" : "Write a review"}
              </button>
            </aside>

            <div className="space-y-4">
              {showForm && (
                <form onSubmit={submitReview} className="rounded-2xl border border-[#063d32]/15 bg-white p-6">
                  <fieldset>
                    <legend className="text-sm font-semibold">Your rating</legend>
                    <div className="mt-2 flex gap-1 text-[#b28a50]">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button type="button" key={n} onClick={() => setRating(n)} aria-label={`${n} stars`} aria-pressed={rating === n}>
                          <Star size={26} fill={n <= rating ? "currentColor" : "none"} />
                        </button>
                      ))}
                    </div>
                  </fieldset>
                  <label className="mt-4 block text-sm font-semibold">
                    Name
                    <input value={name} onChange={(e) => setName(e.target.value)} className={field} required />
                  </label>
                  <label className="mt-4 block text-sm font-semibold">
                    Review
                    <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} className={field} required />
                  </label>
                  {error && <p className="mt-2 text-xs text-red-700">{error}</p>}
                  <button type="submit" className="mt-4 rounded-xl bg-[#063d32] px-6 py-3 text-sm font-semibold text-white">Submit review</button>
                </form>
              )}

              {visible.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-[#063d32]/25 p-8 text-center text-sm text-gray-500">
                  {filter ? `No written ${filter}-star reviews yet.` : "No written reviews yet. Share your experience with this product."}
                </p>
              ) : (
                visible.map((r) => (
                  <article key={r.id} className="flex gap-4 rounded-2xl bg-white p-5">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#eef2e9] font-serif text-lg">{r.name.charAt(0).toUpperCase()}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap justify-between gap-2">
                        <h3 className="text-sm font-semibold">{r.name}</h3>
                        <span className="text-xs text-gray-400">{r.date}</span>
                      </div>
                      <Stars value={r.rating} size={13} />
                      <p className="mt-2 break-words text-sm leading-6 text-[#59685f]">{r.text}</p>
                    </div>
                  </article>
                ))
              )}
            </div>
          </div>
        </section>

        
<section className="mt-20 scroll-mt-28">
  <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
    <div>
      <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#A8BBA5]">
        Need to Know
      </p>
      <h2 className="font-serif text-3xl text-[#063d32] sm:text-4xl">
        Frequently Asked Questions
      </h2>
      <p className="mt-3 max-w-lg text-sm leading-6 text-[#59685f]">
        Find answers to common questions about this product, its features,
        ordering and delivery.
      </p>
    </div>

    <span className="rounded-full border border-[#063d32]/10 bg-white px-4 py-2 text-xs font-medium text-[#59685f]">
      {product.faqs.length} Questions
    </span>
  </div>

  <div className="grid items-start gap-6 lg:grid-cols-[280px_1fr]">

    {/* FAQ Intro Card */}
    <div className="relative overflow-hidden rounded-2xl bg-[#063d32] p-6 text-white">
      <div className="absolute -right-10 -top-10 h-36 w-36 rounded-full border border-white/10" />
      <div className="absolute -right-5 -top-5 h-24 w-24 rounded-full border border-white/10" />

      <div className="relative">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10 text-[#D8B98A]">
          <Plus size={25} />
        </span>

        <h3 className="mt-6 font-serif text-2xl">
          Got Questions?
        </h3>

        <p className="mt-3 text-sm leading-6 text-white/70">
          We've gathered everything you might want to know before making
          your purchase.
        </p>

        <div className="mt-7 border-t border-white/15 pt-5">
          <p className="text-xs font-medium uppercase tracking-wider text-white/50">
            Helpful Information
          </p>
          <p className="mt-2 text-sm text-white/85">
            Explore the answers to make a confident choice.
          </p>
        </div>
      </div>
    </div>

    {/* FAQ Accordion */}
    <div className="space-y-3">
      {product.faqs.map((faq, i) => {
        const open = openFaq === i;

        return (
          <div
            key={faq.question}
            className={`overflow-hidden rounded-2xl border transition-all duration-300 ${
              open
                ? "border-[#A8BBA5] bg-[#eef2e9]"
                : "border-[#063d32]/10 bg-white hover:border-[#A8BBA5]"
            }`}
          >
            <button
              type="button"
              onClick={() => setOpenFaq(open ? null : i)}
              aria-expanded={open}
              className="flex w-full items-center gap-4 px-5 py-5 text-left sm:px-6"
            >
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                  open
                    ? "bg-[#063d32] text-white"
                    : "bg-[#eef2e9] text-[#78917f]"
                }`}
              >
                {String(i + 1).padStart(2, "0")}
              </span>

              <span className="flex-1 text-sm font-semibold leading-6 text-[#063d32]">
                {faq.question}
              </span>

              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-all ${
                  open
                    ? "rotate-180 bg-[#063d32] text-white"
                    : "bg-[#eef2e9] text-[#063d32]"
                }`}
              >
                {open ? <Minus size={15} /> : <Plus size={15} />}
              </span>
            </button>

            {open && (
              <div className="ml-[3.75rem] border-t border-[#063d32]/10 px-5 pb-5 pt-4 sm:ml-[4.25rem] sm:px-6">
                <p className="text-sm leading-7 text-[#59685f]">
                  {faq.answer}
                </p>
              </div>
            )}
          </div>
        );
      })}
    </div>
  </div>
</section>


        {related.length > 0 && (
          <section className="mt-16 pb-12">
            <h2 className="mb-6 font-serif text-3xl">You may also like</h2>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((p) => <ProductCard key={p._id} product={p} />)}
            </div>
          </section>
        )}
      </div>

      {preview && (
        <div role="dialog" aria-modal="true" aria-label="Product image preview" className="fixed inset-0 z-[100] flex items-center justify-center bg-[#032f27]/85 p-4" onClick={() => setPreview(false)}>
          <button type="button" aria-label="Close preview" className="absolute right-4 top-4 rounded-full bg-white p-3"><X size={20} /></button>
          <img src={mainImage} alt={product.name} onClick={(e) => e.stopPropagation()} className="max-h-[88vh] max-w-[92vw] rounded-xl object-contain" />
        </div>
      )}
    </main>
  );
};

export default ProductDetailsPage;