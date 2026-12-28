
import { Store, Mail, MapPin, Phone } from "lucide-react";
import { Link } from "react-router-dom";

import {
  FaFacebookF,
  FaInstagram,
  FaTwitter,
  FaYoutube,
} from "react-icons/fa";

const Footer = () => {
  return (
    
    <footer id="contact" className="mt-12 bg-[#032f27] text-white">
    
    
      {/* Newsletter */}
      <div className="w-full px-4 pt-12 sm:px-6 lg:px-10 2xl:px-14">
        <div className="bg-[#0b473a] rounded-2xl p-7 sm:p-10 flex flex-col lg:flex-row items-center justify-between gap-7">

          <div className="flex items-center gap-5">
            <div className="w-16 h-16 rounded-full bg-[#f8f7f2] flex items-center justify-center shrink-0">
              <Mail size={30} className="text-[#063d32]" />
            </div>
            <div>
              <h2 className="font-serif text-2xl font-bold">
                Stay in the Loop
              </h2>
              <p className="text-sm text-white/70 mt-2 max-w-sm">
                Get exclusive deals, new arrivals and special offers
                straight to your inbox.
              </p>
            </div>
          </div>

          <form className="flex w-full lg:max-w-md rounded-full bg-white p-1.5">
            <input
              type="email"
              placeholder="Enter your email address"
              aria-label="Newsletter sign-up is unavailable"
              className="min-w-0 flex-1 rounded-full px-4 text-sm text-gray-800 outline-none disabled:cursor-not-allowed"
            />
            <button
              type="submit"
              className="rounded-full bg-[#063d32] px-5 py-3 text-sm font-semibold text-white "
            >
              Subscribe
            </button>
          </form>
        </div>
        <p className="mt-3 text-center text-xs text-white/60 lg:text-right">
          Newsletter sign-up is not connected yet.
        </p>
      </div>

      {/* Footer Main */}
      <div className="w-full px-4 py-14 sm:px-6 lg:px-10 2xl:px-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-10">

          {/* Brand */}
          <div>
            <div className="flex items-center gap-2">
              <Store size={32} />
              <div>
                <h2 className="font-serif text-3xl font-bold tracking-wider">
                    Alpine
                </h2>
                <p className="text-[9px] tracking-[3px] text-white/60">
                  LIVE BETTER
                </p>
              </div>
            </div>

            <p className="text-sm text-white/65 leading-6 mt-5">
              Your one-stop shop for quality products across every
              category. Live better with ViVA.
            </p>

            <div className="flex gap-3 mt-6">
              {[FaFacebookF, FaInstagram, FaTwitter, FaYoutube].map((Icon, index) => (
                <span
                  key={index}
                  aria-hidden="true"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/30"
                >
                  <Icon size={17} />
                </span>
              ))}
            </div>
          </div>

          {/* Shop */}
          <div>
            <h3 className="font-semibold mb-6">Shop</h3>
            <ul className="space-y-3 text-sm text-white/65">
              {[
                { label: "All Categories", to: "/products" },
                { label: "New Arrivals", to: "/products?sort=newest" },
                { label: "Best Sellers", to: "/products?sort=rating" },
                { label: "Deals", to: "/products?sort=discount" },
                { label: "Gift Cards", to: null },
              ].map(({ label, to }) => (
                <li key={label}>
                  {to ? (
                    <Link to={to} className="transition hover:text-white">
                      {label}
                    </Link>
                  ) : (
                    <span
                      aria-disabled="true"
                      title="Gift cards are not available yet"
                    >
                      {label}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {/* Customer Service */}
          <div>
            <h3 className="font-semibold mb-6">Customer Service</h3>
            <ul className="space-y-3 text-sm text-white/65">
              {[
                "Track Order",
                "Returns & Refunds",
                "Shipping Info",
                "FAQ",
                "Contact Us",
              ].map((item) => (
                <li key={item}>
                  {item === "Track Order" ? (
                    <Link to="/account/orders" className="transition hover:text-white">{item}</Link>
                  ) : (
                    <a
                      href={`mailto:hello@alpine.com?subject=${encodeURIComponent(item)}`}
                      className="transition hover:text-white"
                    >
                      {item}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {/* Company */}
          <div>
            <h3 className="font-semibold mb-6">Company</h3>
            <ul className="space-y-3 text-sm text-white/65">
              {[
                "About Us",
                "Careers",
                "Blog",
                "Affiliate Program",
                "Sustainability",
              ].map((item) => (
                <li key={item}>
                  <a
                    href={`mailto:hello@alpine.com?subject=${encodeURIComponent(item)}`}
                    className="transition hover:text-white"
                  >
                    {item}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="font-semibold mb-6">Get In Touch</h3>
            <div className="space-y-4 text-sm text-white/65">
              <p className="flex items-start gap-3">
                <MapPin size={18} className="shrink-0" />
                Kanpur, Uttar Pradesh, India
              </p>
              <p className="flex items-center gap-3">
                <Phone size={18} />
                +91 98765 43210
              </p>
              <p className="flex items-center gap-3 break-all">
                <Mail size={18} />
                hello@alpine.com
              </p>
            </div>
          </div>
        </div>

        {/* Copyright */}
        <div className="border-t border-white/15 mt-12 pt-6 flex flex-col md:flex-row items-center justify-between gap-5 text-xs text-white/55">
          <p>© {new Date().getFullYear()} Alpine. All rights reserved.</p>

          <div className="flex flex-wrap justify-center gap-6">
            <span>Privacy Policy</span>
            <span>Terms of Service</span>
            <span>Cookie Policy</span>
          </div>

          <span>Made with ♥ for better living.</span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
