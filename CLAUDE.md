# ZOOOT (زوووط) — store, owner dashboard, courier app

Vite multi-page site, deployed to GitHub Pages by `.github/workflows/deploy.yml` on every push to `main`, served at
**https://zooot.shop** (GoDaddy DNS: A records → GitHub Pages IPs 185.199.108–111.153, `www` CNAME →
`ahmedps520-svg.github.io`; no GoDaddy parking/forwarding records). Branch deploy: `cname: zooot.shop` in the peaceiris
step ships the CNAME with every publish; the old `ahmedps520-svg.github.io/zoot/` redirects. Customer-facing links and
the envelope QR use `SITE_URL` from `src/js/backend/config.js`. HTTPS: Let's Encrypt cert issued 2026-10-24; "Enforce
HTTPS" is a repo setting (Settings → Pages) only the owner can tick — until then github.io redirects to http://. Arabic-first (RTL) with English via `data-en` / `L(ar, en)`.

- Storefront: `*.html` + `src/js/` (checkout is its own page: `checkout.html` + `pages/checkout.js` + `styles/checkout.css`,
  no Lenis/loader there; newsletter, live catalogue in `core/store.js`, tracking in `pages/track.js`)
- No photos or AI images (owner's request, 2026-12-20): garments, prints, fabrics are drawn in code in
  `src/js/components/art.js`; product pictures in `public/img/`, the share/welcome-email picture `public/og-image.jpg` and the email thumbnails
  `public/email/p/*.jpg` are rendered from it with `node scripts/make-art.mjs` (after redrawing email pictures, bump
  `IMG_V` in `_shared/email-templates.js` and `?v=` on og:image in `partials/head.html` so inbox/app caches refetch).
  The founders' "who's behind the ZOOOTA" reveal was removed; only the footer credit line names them.
- Exception (owner, 2026-12-21): the owner's own product photos in `public/img/products/photos/` for hoodie S06 and
  the full-stop / earth-black / desert-cloud sirwals (`PHOTO_HOODIES` and `photo: true` on `COLORWAYS` in `src/js/data.js`); their
  email thumbnails are rendered from the photos.
- No sets, 8 products (owner, 2026-12-21): hoodies S01 S02 S05 S06 + sirwals souq-pop, full-stop, earth-black,
  desert-cloud, sold separately (listed as pairs by `sort`; the other
  statements/colourways stay as design data; `hoodie-03`, `hoodie-04`, `sirwal-late-night`, `sirwal-neon-heritage`
  are `active = false` in the live DB, old links open the first piece of the same kind). `LOOKS` stay only as styling data for
  the story page and drawings; `set-*` rows are `active = false` in the live DB; an old set link opens that look's
  hoodie and old set lines are dropped from bags.
- Products come from the dashboard (2026-12-22): the `products` table is the catalogue. `PRODUCTS` in `src/js/data.js`
  starts from the 8 built-in `SEED_ROWS` and `core/store.js` rebuilds it in place from the live rows (names, photos, sizes,
  order, visibility, new products), cached in `zooot-catalog-v2` and seeded from the snapshot taken at build time.
  Built-in rows have a `ref` (drawing + live preview); dashboard products don't (`type` hoodie / sirwal / `extra`) and are
  the only ones that can be deleted. Don’t copy `PRODUCTS` at import time for something that must follow the dashboard:
  re-render on the store sync like `pages/shop.js` does. Photos are shrunk in the browser (`src/admin/photo.js`) and uploaded
  as `…-l.jpg` (shop), `…-s.jpg` (cards, emails) and `…-o.jpg` (share picture).
- Every product has its own page `product-<id>.html` with its own title and share picture, made at build time by the Vite
  plugin `scripts/product-pages.mjs` (also `sitemap.xml` and `catalog.txt`). A product added after the last build still
  opens (`404.html` → `product.html?id=`); `.github/workflows/refresh.yml` compares `catalog.txt` with the database every
  hour and redeploys when it changed — GitHub only runs it once the repo's default branch is `main` (it was `gh-pages` on
  2026-12-22; owner's setting: Settings → General → Default branch). Until then share pictures refresh on the next push. Build links with `productUrl()` from `core/links.js`.
- Small pictures: after changing anything in `public/img/products`, `campaign` or `fabrics`, run `node scripts/make-small.mjs`
  (`…-640.webp`, `…-800.webp`, `…-sm.webp`, share cards `public/og/<id>.jpg`).
- Fabric text and the size chart (cm) live in `settings.public.fit` (dashboard → Settings → الخامة ودليل المقاسات); empty
  until the owner sends real measurements. Don't invent them.
- The store isn't live yet: checkout shows a "demo store" notice (on unless `settings.public.demo_notice === false`,
  dashboard → Settings → Store page switch).
- Owner dashboard (PWA): `admin/` + `src/admin/`
- Courier app (PWA): `courier/` + `src/courier/`
- Backend switch: `src/js/backend/config.js` — **live**: defaults to the ZOOOT Supabase project (public URL +
  publishable key). `VITE_DEMO=1` switches to demo mode (localStorage only) for trying changes without real data;
  the Playwright checks in this repo's history ran against `VITE_DEMO=1 npx vite`.
- Supabase: `supabase/migrations/*.sql` (schema, RLS, RPCs), `supabase/seed.sql` (products), edge functions in
  `supabase/functions/` (`place-order`, `subscribe`, `admin-email`, `verify-payment`, all `verify_jwt = false`, they
  check auth themselves).

Commands: `npm run dev`, `npm run build`, `npm run seed:sql`, `PGHOST=… PGUSER=postgres npm run test:db`. The database tests also run
in `deploy.yml` before every deploy; a failure stops it, so keep test product names in step with the catalogue.

## The owner doesn't use a terminal or read docs

Explain things in chat in plain steps. Never ask for passwords, API keys or tokens in chat: the owner types those
into Supabase / GitHub / Brevo settings pages themselves.

Shop inboxes (owner, 2026-12-20): `support@zooot.shop` (orders, help, privacy requests; reply-to of every shop email;
fallback for `settings.public.contact_email`), `sponsor@zooot.shop` (sponsorships, collabs, press), `hr@zooot.shop`
(jobs). They live in `CONFIG.emails` (`src/js/data.js`) and are shown in the footer, help page (#contact + FAQ),
checkout and the email footer (`SUPPORT_EMAIL` in `supabase/functions/_shared/email-templates.js`).

## Supabase (project ref `ffwjxvrporoittxrllru`) — live since 2026-10-23

- Schema = `supabase/migrations/*.sql` + `supabase/seed.sql` (8 products). On the live project they were applied in
  pieces through the Supabase connector: statements like `drop ... if exists` and `delete` wait for the owner's
  confirmation and time out after 60 s, so on a fresh object leave them out, and remove data as the owner via the
  REST API (RLS lets admins delete) instead of `delete` through the connector.
- Edge functions `place-order`, `subscribe`, `admin-email` are deployed with JWT verification off (they check auth
  themselves). The deployed copies import `./_shared/…` (bundled per function) instead of the repo's `../_shared/…`,
  and each bundles only the email templates it uses. All three were redeployed from the repo on 2026-12-21 (Brevo
  sender, support@ footer, gift box in the owner email, SITE_URL default zooot.shop).
- Accounts: owner `admindemo@zooot.sa`, courier `courier1demo@zooot.sa` (display name «مندوب زوووط»). The owner chose
  these test passwords in chat; suggest changing them (dashboard → Settings → Change password) and adding real
  owner/courier accounts (Supabase → Authentication → Users → Add user, then `public.admins` /
  `public.admin_add_courier`).
- Emails go through Brevo (owner's choice, 2026-12-21; `_shared/mail.ts` falls back to Resend if only
  `RESEND_API_KEY` is set). They are logged as `skipped` until the owner adds the edge-function secrets `BREVO_API_KEY`, `MAIL_FROM`
  (e.g. `ZOOOT <support@zooot.shop>`), `SITE_URL` (`https://zooot.shop`), `OWNER_EMAIL` in Supabase (Edge Functions →
  Secrets) — needs zooot.shop authenticated in Brevo (Senders, Domains → Domains) first. Never handle those values in chat.
  Live since 2026-12-21: Brevo account hr@zooot.shop, domain authenticated via GoDaddy (3 Brevo records added; the
  site, iCloud mail and `_dmarc` records untouched), sender `ZOOOT <support@zooot.shop>` verified, API key `zooot-shop`
  (transactional email only) expires **2027-12-21** or after 90 days unused — replace it in Supabase secrets before
  then. Don't turn on Brevo's "authorised IPs" for API keys (edge functions have no fixed IP). First real send: the
  welcome email to support@zooot.shop (status `sent`), which also put support@ on the newsletter list.
- Live updates for customers/couriers (who can't read `orders` under RLS): triggers broadcast an empty `changed` ping
  on public Realtime topics `order:<id>`, `courier:<user id>` and `couriers` (pool) — see
  `20261023000000_live_tracking.sql`. Clients refetch through `track_order` / `courier_orders`. The storefront loads
  `@supabase/realtime-js` lazily (`watchTopic` in `src/js/backend/public.js`); the tracking page remembers
  order number + mobile per device (`src/js/core/orders.js`, "My orders"). There is no customer login yet: a real
  phone login needs an SMS/WhatsApp OTP provider set up in Supabase Auth by the owner.
- `place-order` answers right after `create_order` and sends emails/push via `EdgeRuntime.waitUntil`; the checkout
  warms it up (OPTIONS) when it opens.
- Coupons (`20261024000000_coupons.sql`): `coupons` table (owner-only under RLS), priced only on the server
  (`coupon_validate` inside `create_order`, row locked for `max_uses`), previewed with `check_coupon`, managed in the
  dashboard (`#/coupons`). A coupon with `reveal_key` backs the Ramadan envelope page `ramadan.html?k=<key>`:
  `coupon_reveal` gives the countdown and only reveals the code at `starts_at` (server clock); before that a secret
  code answers `coupon_invalid` everywhere. The live Ramadan coupon/key exist only in the database — never commit real
  codes or keys (the repo is public). The print card (`src/admin/envelope-card.js`, 4×6 in + 3 mm bleed) is made from
  the dashboard (PNG download / print-to-PDF).
- Supabase grants EXECUTE on new functions to `anon`/`authenticated` by default: revoke it explicitly on internal
  helpers and trigger functions (see the security notes in the migrations).
- Address / proof of delivery / online payments (`20261210000000_address_photo_payments.sql`, live 2026-12-10):
  - Checkout asks for the Saudi short national address (`orders.short_address`, `^[A-Z]{4}[0-9]{4}$`) or, with
    "I don't know it" ticked, a map pin (`pin_lat`/`pin_lng`, must be inside Saudi Arabia). Map picker:
    `src/js/core/map-picker.js` — Google Maps when `settings.public.google_maps_key` is set (owner types a
    referrer-restricted browser key in dashboard Settings; needs Maps JavaScript API + Places API (New) + billing),
    else Leaflet/OpenStreetMap. City/district come from Nominatim reverse geocoding (max 1 req/s). Only Google can
    find a short address on the map; couriers get a Google Maps link either way.
  - Couriers must attach a photo to mark delivered: shrunk client-side, uploaded to the public `deliveries` bucket
    as `<uuid>.jpg`, then `courier_action(..., 'delivered', p_text => file name)` checks it exists. Customers see it
    in `track_order.delivery_photo` (only once delivered); `deliveryPhotoUrl()` in `config.js` builds the URL.
  - Online payments = Moyasar (`moyasar-payment-form`, lazy chunk; `src/js/core/pay.js`). Shown when
    `settings.public.moyasar_pk` (publishable `pk_…`) is set and `online` is in `payment_methods`. The order is
    created first (`payment_method = 'online'`, unpaid), then Moyasar's form; it returns to `track.html?id=…&status=…`
    and the `verify-payment` edge function re-fetches the payment from Moyasar with the `MOYASAR_SECRET_KEY` secret
    (owner sets it in Supabase → Edge Functions → Secrets) and calls `record_online_payment` (service role only,
    idempotent on `(provider, reference)`). The same URL works as Moyasar's webhook. Unpaid online orders show
    "Pay now" on the tracking page. Apple Pay on the web also needs Moyasar's domain-association file at
    `public/.well-known/apple-developer-merchantid-domain-association` (from Moyasar → Settings → Apple Pay).
    No bank transfer (the owner has no business bank account).
- Shop extras (`20261217000000_shop_extras.sql`, live 2026-12-18; applied in four pieces through the connector):
  - Reviews: `review_start(order no, mobile)` → 2-hour token (delivered orders only); photos go to the public `reviews`
    bucket as `<token>/<uuid>.jpg` (storage policy `review_token_ok`); `submit_review` saves as `pending`; owners
    approve in `#/reviews`; `product_reviews` / `shop_extras` serve only approved ones.
  - `stock_alerts` (notify me when it's back, `#/alerts`), `orders.gift` (wrap line priced from
    `settings.public.gift_wrap_fee`, `gift_on`), coupons `first_order_only` + `welcome` (one at a time; `subscribe`
    returns it to the popup). The live welcome code exists only in the database.
  - New `settings.public` keys (dashboard → Settings → Store page): `announcement {on, items:[{ar,en,link}]}`,
    `cr_number`, `freelance_number`, `vat_number`, `contact_email`, `sbc_url`, `return_days`, `delivery_days`,
    `low_stock_at`, `gift_on`, `gift_wrap_fee`, `whatsapp_button`. `help.html` renders the policies from them.
  - `subscribe` returns `welcome` to the sign-up popup.
- Safer selling (`20261222000000_safer_selling.sql`, live 2026-12-22 in two pieces): `create_order` locks the product rows
  (the last piece sells once; `scripts/test-last-piece.sh`) and rejects sizes a piece doesn't have. Limits per hour via
  `rate_limit()`: 6 orders per phone or email, 40 orders per network, 15 newsletter sign-ups and 40 stock alerts per
  network; 100 welcome emails a day. Errors come back as `too_many` (HTTP 429). `rate_hits` keeps scrambled keys for about
  two days. Edge functions pass the visitor's address as `x-client-ip` (only trusted from the service role).
