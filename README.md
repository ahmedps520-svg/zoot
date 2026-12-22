# زوووط ZOOOT — DROP 001

**Wear the mood. Own the street.**

The website for ZOOOT (زوووط): oversized hoodies, souq-fabric sirwals and one loud word on the back.
Built from *ZOOOT Issue 01 — The Loud Launch* (pp. 45–64). Arabic first (RTL), with a full English toggle.

Brand design by **Shatha & Sarah Alghamdi** · Website developed by **Mamar**.

---

## Pages

| Page | What it does |
| --- | --- |
| `index.html` | Campaign hero, scroll-lit manifesto, the iconic back, **statement explorer** (the 4 hoodies on sale, autoplay), draggable **mood meter** that picks your statement, **shop the drop** block right under the hero (Hoodies / Sirwals tiles with live counts and prices, plus picks you can add straight to the bag), pinned horizontal **collection** of the 8 pieces (each hoodie next to its sirwal), draggable street stickers. |
| `shop.html` | All 8 pieces (4 statement hoodies, 4 sirwal colourways, each sold on its own), animated filter & sort (GSAP Flip), hover quick-add by size on desktop, a bag button on every card that opens a quick size sheet on phones. Header and menu category links switch the filter in place. |
| `product.html?id=…` | Follows the magazine's e-store concept (p.62): starts from the **back**, then look → statement → size. Hover zoom on the print, live recoloured preview for any hoodie colour, sirwal anatomy hotspots, "how to wear it", fit guide, sticky mobile buy bar. |
| `story.html` | The brand system as an editorial: signature rules, logo variants, colourways, click-to-copy colour system, souq fabrics, anatomy, hoodie & print spec, print methods. |
| `checkout.html` | **Checkout**, one page like a Shopify checkout: contact, delivery (short national address or map pin), shipping, gift, payment (cash on delivery, or Moyasar once connected) on one side; the order summary with the discount code box on the other (a "Show order summary" bar on phones). Then the online payment step or a thank-you / order details view. "Save my details on this device" and "Email me about drops" are opt-in. Refreshing after ordering opens the live tracking page. |
| `ramadan.html` | **Ramadan envelope page** (opened from the QR in the envelopes, `?k=` secret key): live countdown to 1 Ramadan, then reveals the discount code and saves it so checkout applies it automatically. |
| `help.html` | **Help & policies**: exchange & returns, delivery, FAQ, privacy, terms and contact, each linked from the footer. The numbers in them (exchange days, delivery time, fees, payment methods, WhatsApp, store registration) come from dashboard → Settings → Store page. |
| `track.html` | **Order tracking** for customers: order number + the mobile used at checkout → live status timeline, courier and tracking number, items. Orders placed or tracked on a device are remembered there ("My orders"), so refreshing never asks again; the page updates by itself within a second or two. Also handles newsletter unsubscribe links. |
| `admin/` | **ZOOOT HQ**, the owners' dashboard (installable app). See below. |
| `courier/` | **ZOOOT Delivery**, the couriers' app (installable). See below. |
| `404.html` | "هالصفحة مو مزبوووطة". |

Shop features (Salla/Shopify style): announcement bar (dashboard → Settings), search, ❤️ favourites saved on the phone, "only N left" on low sizes, **notify me when it's back** on sold-out sizes, reviews with stars and photos (only real buyers, after delivery; nothing shows until the owner approves), free-delivery progress bar and "complete the look" picks in the bag, gift option at checkout (wrap, card note, no prices in the box), first-order welcome popup (10% code for joining the newsletter), floating WhatsApp button, and a trust strip (payment marks, store registration numbers) in the footer and at checkout.

Site-wide: intro loader, page-wipe transitions, smooth scrolling (Lenis), word-by-word reveals (Arabic-safe: split on words, never letters), custom cursor, magnetic buttons, velocity-reactive marquees, cart drawer with persistent bag, checkout with validation and order confirmation, newsletter form, AR/EN switch, reduced-motion support, keyboard and screen-reader labels.

## Run it

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # static site in dist/
npm run preview
```

Everything builds to plain static files with relative paths, so `dist/` can be hosted anywhere: GitHub Pages, Netlify, Vercel, S3 or any web server.

### Deploy on GitHub Pages
`.github/workflows/deploy.yml` builds the site on every push to `main` and publishes `dist/` to the `gh-pages` branch, which GitHub Pages serves.
If Pages isn't on yet: **Settings → Pages → Build and deployment → Source: Deploy from a branch → `gh-pages` / `(root)`**.

## Before launch: fill these in

- **Prices**: the magazine marks prices as *pending sample approval*, so the built-in numbers (hoodie 289, sirwal 229 SAR) are **placeholders**. Change them per product in the dashboard (**Products & stock**), or the defaults in `src/js/data.js` → `CONFIG.prices`.
- **WhatsApp, shipping fee, free-delivery threshold, payment methods, Instagram/TikTok**: dashboard → **Settings**.
- **Store page** (dashboard → Settings): commercial registration / freelance number, contact email, exchange days, delivery time, gift-wrap price, announcement messages.
- **Connect Supabase** (below). Until then the site runs in *demo mode*: orders are saved in the visitor's own browser and never reach you.

- **Fabric & size guide** (dashboard → Settings): what each piece is made of and its measurements in cm. Product pages show them once they are filled in.

## Owner dashboard — ZOOOT HQ (`/admin/`)

An installable app (PWA) for the owners, in Arabic and English, on desktop and phone.

- **Overview**: sales, money collected, orders, average order, units sold and what's still owed, each compared with the previous period. Also a sales chart (with a table view), best sellers, size demand, cities, order sources, open orders, a live feed and stock alerts.
- **Orders**: search, filters, a list or a drag-and-drop **board**, bulk status changes, CSV export.
- **Order page**:
  - Status steps (asks for courier and tracking number when you mark it shipped).
  - **Edit any price**, quantity, discount or shipping; add or remove items. Every change is logged in the timeline.
  - Record payments, partial payments and refunds.
  - Customer details with call and WhatsApp buttons, internal notes, status or custom emails to the customer, printable invoice, tracking link.
- **New order**: for Instagram, WhatsApp or pop-up sales. Tap products, pick sizes, override prices, mark as paid. Returning customers are recognised by phone number.
- **Payments**: ledger, totals by method, balances still owed, and **unfinished online payments** (started paying, never finished) with a one-tap WhatsApp reminder.
- **Reviews**: approve, hide, reply to or delete customer reviews; thank the customer on WhatsApp.
- **Back-in-stock alerts**: who asked for which sold-out size, grouped by product, with a one-tap WhatsApp message once it's back.
- **Products & stock**: edit prices inline, stock per size (auto-deducted by orders, restocked on cancel), a **sold-out** switch, a show/hide switch, add new products with photos.
  - Changes show on the store instantly: new pieces, names, photos, order, sold-out badges, disabled sizes, prices.
  - Each piece gets its own page and share picture at the next build; `.github/workflows/refresh.yml` checks every hour and rebuilds only when the products changed.
- **Customers**: lifetime spend, repeat rate, top customers, CSV export.
- **Subscribers**: growth chart, add or remove subscribers, CSV export.
- **Emails**:
  - Previews of every email, in Arabic and English, desktop and mobile: welcome, order received, confirmed, preparing, shipped, delivered, cancelled, custom message, and your new-order alert.
  - Campaign composer with a test send, plus the send log.
- **Live**: new orders pop up with a sound, a toast, the app badge and (optionally) phone notifications. The customer's tracking page updates on its own too.

## Courier app — ZOOOT Delivery (`/courier/`)

One screen with big buttons, made for a driver on the road. Three tabs: **On the way**, **Ready**, **Done today**.

- **Ready**: orders that are confirmed or preparing and have no shipping company, plus anything the owner assigned. Tap **Start delivery**, pick an arrival time (15, 30, 45, 60 or 90 min), done.
- **Message the customer in one tap**: WhatsApp opens with the message ready, in the customer's language:
  > مرحبًا {name}، معك {courier} من zooot.sa 👋 طلبك رقم {order} في الطريق إليك 🚚 تقدر تتابعه من هنا: {tracking link} — فضلًا أرسل عنوانك الوطني أو موقعك، مع رقم الفيلا/الشقة/المبنى. وخلّ جوالك متاح. شكرًا!

  There are also **Call**, **SMS** (same message) and **Map** buttons; Map opens the location the customer sent, or searches the address.
- **Delivered**: shows the cash to collect, then one tap for "Collected X SAR cash". The payment is recorded and the order closes.
- **More**: change the arrival time, save the location the customer sent, leave a note for the shop, or hand the order back.
- **Live location**:
  - While a courier has a delivery on the way, the app shares the phone's GPS. It keeps the screen awake and sends a ping every ~15 s or every 40 m.
  - The customer's tracking page shows the courier on a live map.
  - If there's no position from the last 10 minutes (permission denied, app closed, no signal), the page shows the **arrival time** instead. Phones pause web GPS when the app is in the background, so the ETA is the dependable fallback.
- **Owner side**: on each order you can assign a driver and set or see the arrival time. **Settings → Couriers** lets you add, rename or deactivate couriers and see when each was last seen.

Demo courier login: `courier1demo@zooot.sa` (the password you chose). With Supabase, couriers sign in with their own accounts:
- **Create the account**: `npm run create-admin -- --courier driver@example.com "Salem" 05XXXXXXXX`, or create the user in Supabase and add it under **Settings → Couriers**.
- **Access**: couriers only see delivery details. All their actions go through locked-down database functions (`courier_*`), and every step lands in the order's timeline.

### Live mode (current) and demo mode

The site, dashboard and courier app run on the ZOOOT Supabase project (`src/js/backend/config.js`). Build or run with
`VITE_DEMO=1` to use the in-browser demo instead.

| | Demo (default) | Live (Supabase connected) |
| --- | --- | --- |
| Data | This browser's storage only; tabs sync live | Shared Postgres database, realtime on every device |
| Owner login | Demo account, stored only as a hash; keeps casual visitors out but **is not real security** | Supabase Auth, with every table locked down by Row Level Security |
| Emails | Rendered into the **Emails → Log** preview, nothing is sent | Sent by **Brevo** |

Live accounts: owner `admindemo@zooot.sa`, courier `courier1demo@zooot.sa` (the passwords you chose; change them in the dashboard and add your real accounts in Supabase → Authentication → Users).

### Supabase + Brevo setup (Supabase is done — this is the reference for a new project)

1. **Create a project** at [supabase.com](https://supabase.com).
2. **Database**: open the SQL editor and run, in order:
   - `supabase/migrations/20261021000000_owner_dashboard.sql`
   - `supabase/migrations/20261021010000_couriers.sql`
   - `supabase/seed.sql`

   Or use `supabase link` and then `supabase db push`.
3. **Owner account**:
   - *Option 1*: in **Authentication → Users → Add user** (tick *auto-confirm*), then run:
     ```sql
     insert into public.admins (user_id, email) select id, email from auth.users where email = 'owner@example.com';
     ```
   - *Option 2*: from your own machine:
     ```bash
     SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… npm run create-admin -- owner@example.com
     ```
   - Repeat for your partner. The service-role key is a server secret: never commit it or put it in the website.
4. **Connect the website**: in GitHub go to **Settings → Secrets and variables → Actions → Variables** and add:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY` (the public *anon* / *publishable* key from **Project Settings → API**)

   Then re-run the deploy workflow. The site and dashboard switch to live mode.
5. **Emails with Brevo** (free plan: 300 emails a day):
   1. Create an account at [brevo.com](https://www.brevo.com), then **Senders, Domains & Dedicated IPs → Domains →
      Add a domain** → `zooot.shop`, and add the DNS records it lists at the domain host (GoDaddy can do it
      automatically). Then add the sender `support@zooot.shop` under **Senders**.
   2. **SMTP & API → API keys → Generate a new API key**, and set the secrets (Supabase dashboard → Edge Functions →
      Secrets, or the CLI):
      ```bash
      supabase secrets set BREVO_API_KEY=xkeysib-… MAIL_FROM="ZOOOT <support@zooot.shop>" SITE_URL=https://zooot.shop OWNER_EMAIL=you@example.com
      supabase functions deploy place-order subscribe admin-email
      ```
      `RESEND_API_KEY` still works instead of `BREVO_API_KEY` if you prefer Resend (Brevo wins when both are set).
   3. Check **Dashboard → Settings → Connections**: it should show the sender as connected.
6. **Phone notifications (optional)**:
   1. Run `npx web-push generate-vapid-keys`.
   2. Set the Supabase secrets `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` and `VAPID_SUBJECT=mailto:support@zooot.shop`.
   3. Add the repository variable `VAPID_PUBLIC_KEY`.
   4. Tap **Turn on** under *This device* in the dashboard settings.

Database rules, prices, stock and totals are enforced on the server (`create_order`, triggers, RLS), so a shopper can't change a price or see anyone else's order. Run the schema tests against any local Postgres with `PGHOST=… PGUSER=postgres npm run test:db`. After editing the catalogue in `data.js`, regenerate the seed with `npm run seed:sql`.

## Code map

```
partials/            header, footer, bag drawer, loader, logo + icon sprites (inlined at build)
src/js/data.js       catalogue: looks, statements, colourways, fabrics, palette, products, CONFIG
src/js/core/         i18n (data-en attributes), cart store, live catalogue sync (store.js), UI (header/menu/bag/toasts), motion
src/js/backend/      order/payment model, demo backend (localStorage), Supabase adapters (dashboard + light public client)
src/admin/           ZOOOT HQ dashboard: shell/router (main.js), charts, UI kit, one module per screen in views/
supabase/            schema + RLS + RPCs (migrations/), catalogue seed, SQL tests, edge functions + bilingual email templates
src/js/components/   art.js (all garment / print / fabric drawings), outfit renderer, mood gauge, anatomy hotspots, product card
src/js/pages/        one entry per page
src/styles/          base tokens, components, one stylesheet per page
public/img/          optimised WebP assets extracted from the magazine
```

**Translations** sit next to the Arabic in the HTML: `data-en="…"` for text and `data-en-placeholder`, `data-en-aria-label` or `data-en-alt` for attributes. JS-only strings live in `UI` in `src/js/core/i18n.js`.

**The logo** is the real vector «زوووط» from the magazine, used as an SVG symbol with three CSS variables (`--zl-fill`, `--zl-edge`, `--zl-shadow`). That lets the colourway pickers and the product preview recolour it live.

## Imagery

There are no AI-generated images on the site. Apart from the owner's own product photos (`public/img/products/photos/` and dashboard uploads), every garment, print and fabric is drawn in code in a comic pop style by `src/js/components/art.js`: the oversized hoodie and the sirwal (back view), the six statement prints (S01–S06, set in Lalezar), the souq fabric patterns and the burst "posters" behind them. The product page's live preview draws them in the browser; the product pictures in `public/img/products/`, `statements/`, `fabrics/` and `campaign/` are rendered from the same code with `node scripts/make-art.mjs` (add a word such as `set-01` to redo only matching files). Change a drawing in `art.js`, rerun the script, then `node scripts/make-small.mjs` (phone-size versions and share cards), and commit the new pictures. The logo files in `public/img/brand/` are the brand's own.

## Banana Claude (AI image skill)

[`AgriciDaniel/banana-claude`](https://github.com/AgriciDaniel/banana-claude) is registered for this project in `.claude/settings.json`. Claude Code offers to install the plugin when you open the repo.
It generates and edits images with Google's Gemini (Nano Banana) models, for example new campaign shots of each statement hoodie in every colourway. It needs a **`GEMINI_API_KEY` from a billing-enabled Google AI project**; Gemini image generation has no free tier. Banana shows the exact prompt and cost estimate and asks before every paid call.

---

© ZOOOT — زوووط · DROP 001 · Designed by Shatha & Sarah Alghamdi · Developed by Mamar
