# SANNA — Studio Ceramics (demo store)

A working storefront demo built as a portfolio piece: catalogue, product pages with
variants, a persistent cart and a simulated checkout.

**This is a demo.** SANNA is a fictional brand. Products, stock levels and orders are
sample data. The checkout is a simulation: no card is charged, no payment provider is
contacted and no email is sent. Cart and orders live in the browser's `localStorage`.

## What works

- Product grid and category filter (`#/shop`)
- Product detail with glaze and size variants, quantity, gallery
- Add to cart with a toast, cart badge, quantity editing, removal
- Cart totals, free-shipping threshold, promo code (`SANNA10`)
- Checkout with address validation, delivery choice and a clearly labelled demo payment step
- Order confirmation with an order number, saved so a reload keeps it (`#/order/<id>`)
- Cart survives a refresh; "Reset demo data" in the footer clears it

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Shell, header, footer, demo notice |
| `data.js` | Fictional catalogue and store settings |
| `app.js` | Hash router, cart state, checkout logic |
| `styles.css` | Design system, mobile-first at 390px |
| `hero.jpg`, `life.jpg`, `story.jpg` | Scene photography for the demo |
| `p-*.jpg` | One product photograph per piece |

No build step, no dependencies. Static files served from the repository root.

## Run locally

Open `index.html`, or serve the folder:

```bash
python3 -m http.server 8080
```
