# Alpine Storefront

A responsive React, TypeScript, Tailwind CSS, and Vite storefront.

## Development

```sh
npm install
npm run dev
```

Run `npm run build` for the TypeScript and production build checks, and
`npm run lint` for ESLint.

## API and database

The frontend uses the centralized API client in `src/api/client.ts`. For local
development, run the API from `backend/` (`npm install`, then `npm run dev`);
Vite proxies `/api` to `http://localhost:4000`. Configure the backend using
`backend/.env.example` with MongoDB, JWT, and frontend-origin settings. Promote
a registered user to `admin` directly in MongoDB; registration always creates
customers. Razorpay online payments
additionally require server-side key ID and secret; never put the secret in a
`VITE_` variable.

Customer registration and login establish an HTTP-only JWT cookie. Product
listing is public; product management and delivery-status changes are
admin-only API operations. Cart and orders are customer-authenticated.

## Storefront routes

- `/` — home, editorial hero, featured collection, and featured products
- `/products` — searchable, filterable, sortable catalog
- `/products/:id` — product details
- `/category/:category` — category results
- `/cart` — cart page (the navbar also opens the cart drawer)
- `/wishlist` — redirects home; wishlist opens from the navbar drawer

The initial catalog is seeded into MongoDB from `src/data/products.ts`. Cart
and wishlist state is shared across routes; customer carts and orders are
stored in MongoDB, while guest carts and wishlists remain in browser storage.
