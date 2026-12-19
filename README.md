# ce_user_admin_fe_redux: store dashboard on Redux

A copy of `../ce_admin_fe` with the same screens and design and no backend. All data lives in Redux, and every feature reads and writes the store. Nothing calls an API.

## Run it

```bash
npm install
npm run dev        # http://localhost:3110
```

Sign in with **aman@google.com** / **aman123**.

## Where the data comes from

The starting data is built from `../ce_user_fe`:

| From ce_user_fe | Used for |
|---|---|
| `src/data/products.ts`, copied verbatim to `src/data/catalog.ts` | All 20 products: names, descriptions, materials, prices, images, ratings, review counts |
| Its category filter | The 3 categories: Crochet Florals, Home & Living, Candles & Festive |
| Checkout rules | ₹79 shipping, free from ₹999, no tax. The `EH-####` order numbers. The 4 payment methods and their labels |
| `public/images` | The product photos |

ce_user_fe stores no orders, customers, coupons or stock levels; orders exist only in a shopper's browser after checkout. `src/data/seed.ts` therefore writes them out as fixed records: 36 orders, 15 customers, 3 coupons and a stock count per product. Each order lists its customer, products, payment method and status, and its totals are computed from the catalog prices with ce_user_fe's pricing rule. Nothing is random.

Dates are relative ("5 days ago"), so "today" and "last 7 days" stay meaningful.

## How it works

```
screens (unchanged from ce_admin_fe)
  └─ services/*.ts       same functions as before; validate, enforce the rules, dispatch
       └─ store/slices/dbSlice.ts   normalized tables + reducers (orders, history, shipments, …)
       └─ store/selectors.ts        build the objects the screens show
  └─ hooks/useApi.ts     re-runs whenever the Redux data changes
store/persist.ts         saves the data to localStorage, so changes survive a reload
```

- The business rules match the backend's: legal status moves, courier scans advancing the order, stock returned and the payment refunded on cancel, unique SKUs, slugs, coupon codes and tracking numbers, and no demoting or blocking yourself. See `src/lib/rules.ts`.
- **Reset demo data**, in the user menu at the top right, puts every table back to the seed.
