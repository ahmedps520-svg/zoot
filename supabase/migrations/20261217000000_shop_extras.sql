-- =============================================================================
-- Shop extras: product reviews, back-in-stock alerts, gift orders, the newsletter
-- welcome code (first order only).
--
--   * Reviews: only a customer whose order was delivered can review what was in it.
--     review_start(order no, mobile) hands out a short-lived token; photos go to
--     the public `reviews` bucket under <token>/<uuid>.jpg (the upload policy checks
--     the token); submit_review saves the review as `pending`. Nothing is public
--     until the owner approves it in the dashboard.
--   * Back-in-stock: shoppers leave a mobile number for a sold-out product / size;
--     the owner messages them on WhatsApp from the dashboard.
--   * Gift orders: orders.gift = {"wrap", "note", "hide_price"}. Gift wrap is added
--     on the server as an order line priced from settings.public.gift_wrap_fee.
--   * Welcome code: one coupon can be the newsletter welcome code (coupons.welcome);
--     subscribe() returns it. coupons.first_order_only limits a code to a mobile
--     number's first order.
--
-- Written without DROP statements so it can be applied as-is on the live project.
-- =============================================================================

-- ---------------------------------------------------------------- columns
alter table public.orders  add column if not exists gift jsonb;
alter table public.coupons add column if not exists first_order_only boolean not null default false;
alter table public.coupons add column if not exists welcome boolean not null default false;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'orders_gift_object') then
    alter table public.orders add constraint orders_gift_object check (gift is null or jsonb_typeof(gift) = 'object');
  end if;
end $$;

-- At most one welcome code.
create unique index if not exists coupons_one_welcome on public.coupons ((true)) where welcome;

-- ---------------------------------------------------------------- reviews
create table if not exists public.reviews (
  id          uuid primary key default gen_random_uuid(),
  order_id    uuid references public.orders (id) on delete set null,
  product_id  text not null references public.products (id) on delete cascade,
  rating      int not null check (rating between 1 and 5),
  body        text check (body is null or length(body) <= 1000),
  name        text not null check (length(btrim(name)) between 1 and 40),
  photos      jsonb not null default '[]' check (jsonb_typeof(photos) = 'array' and jsonb_array_length(photos) <= 3),
  status      text not null default 'pending' check (status in ('pending', 'approved', 'hidden')),
  lang        text not null default 'ar' check (lang in ('ar', 'en')),
  reply       text check (reply is null or length(reply) <= 600),   -- the store's public answer
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  approved_at timestamptz
);
create unique index if not exists reviews_order_product_uniq on public.reviews (order_id, product_id);
create index if not exists reviews_product_idx on public.reviews (product_id, status, created_at desc);

create or replace trigger reviews_touch before update on public.reviews
  for each row execute function public.touch_updated_at();

-- Short-lived permission to review one delivered order (and to upload photos for it).
create table if not exists public.review_tokens (
  token      uuid primary key default gen_random_uuid(),
  order_id   uuid not null references public.orders (id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '2 hours'
);
create index if not exists review_tokens_order_idx on public.review_tokens (order_id);

-- ---------------------------------------------------------------- back-in-stock alerts
create table if not exists public.stock_alerts (
  id          uuid primary key default gen_random_uuid(),
  product_id  text not null references public.products (id) on delete cascade,
  size        text check (size is null or size ~ '^[A-Z0-9]{1,8}$'),
  name        text check (name is null or length(name) <= 60),
  phone       text not null check (phone ~ '^\+?[0-9]{9,15}$'),
  lang        text not null default 'ar' check (lang in ('ar', 'en')),
  status      text not null default 'waiting' check (status in ('waiting', 'notified')),
  created_at  timestamptz not null default now(),
  notified_at timestamptz
);
create unique index if not exists stock_alerts_uniq on public.stock_alerts (product_id, coalesce(size, ''), right(phone, 9));

-- ---------------------------------------------------------------- RLS: owners only (the public uses the functions below)
alter table public.reviews       enable row level security;
alter table public.review_tokens enable row level security;
alter table public.stock_alerts  enable row level security;

do $$
declare t text;
begin
  foreach t in array array['reviews', 'stock_alerts'] loop
    if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = t and policyname = t || '_admin') then
      execute format('create policy %I on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t || '_admin', t);
    end if;
  end loop;
end $$;

revoke all on public.reviews, public.review_tokens, public.stock_alerts from anon;
revoke all on public.review_tokens from authenticated;
grant select, insert, update, delete on public.reviews, public.stock_alerts to authenticated;

-- Owners see new reviews / alerts live in the dashboard.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'reviews') then
      alter publication supabase_realtime add table public.reviews;
    end if;
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'stock_alerts') then
      alter publication supabase_realtime add table public.stock_alerts;
    end if;
  end if;
end $$;

-- ---------------------------------------------------------------- storage: review photos
do $$
begin
  if exists (select 1 from information_schema.schemata where schema_name = 'storage') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('reviews', 'reviews', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
    on conflict (id) do nothing;
  end if;
end $$;

/** Storage policy helper: may photos be uploaded into this folder (= a live review token)? */
create or replace function public.review_token_ok(p_folder text)
returns boolean
language plpgsql stable security definer
set search_path = public
as $$
declare
  v_count int := 0;
begin
  if coalesce(p_folder, '') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return false;
  end if;
  if not exists (select 1 from public.review_tokens where token = p_folder::uuid and expires_at > now()) then
    return false;
  end if;
  -- At most 12 photos per token (a few products × 3 photos, plus retries).
  if to_regclass('storage.objects') is not null then
    execute 'select count(*) from storage.objects where bucket_id = ''reviews'' and name like $1' into v_count using p_folder || '/%';
  end if;
  return v_count < 12;
end $$;

do $$
begin
  if exists (select 1 from information_schema.schemata where schema_name = 'storage') then
    if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'review photos upload') then
      execute 'create policy "review photos upload" on storage.objects for insert to anon, authenticated
               with check (bucket_id = ''reviews'' and public.review_token_ok((storage.foldername(name))[1]))';
    end if;
    if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'review photos owner read') then
      execute 'create policy "review photos owner read" on storage.objects for select to authenticated
               using (bucket_id = ''reviews'' and public.is_admin())';
    end if;
    if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'review photos owner remove') then
      execute 'create policy "review photos owner remove" on storage.objects for delete to authenticated
               using (bucket_id = ''reviews'' and public.is_admin())';
    end if;
  end if;
end $$;

-- ---------------------------------------------------------------- reviews: storefront
/** "Rate your order": order no + mobile of a delivered order → a token and the products in it. */
create or replace function public.review_start(p_order_no text, p_phone text)
returns jsonb
language plpgsql security definer
set search_path = public
as $$
declare
  o       public.orders;
  v_token uuid;
begin
  select * into o from public.orders
   where upper(order_no) = upper(btrim(coalesce(p_order_no, '')))
     and length(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g')) >= 9
     and right(regexp_replace(customer_phone, '\D', '', 'g'), 9) = right(regexp_replace(p_phone, '\D', '', 'g'), 9)
   limit 1;
  if o.id is null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if o.status <> 'delivered' then
    raise exception 'not_delivered' using errcode = '22023';
  end if;
  delete from public.review_tokens where expires_at < now() - interval '1 day';
  if (select count(*) from public.review_tokens where order_id = o.id and created_at > now() - interval '1 day') >= 30 then
    raise exception 'too_many' using errcode = '22023';
  end if;
  insert into public.review_tokens (order_id) values (o.id) returning token into v_token;

  return jsonb_build_object(
    'token', v_token,
    'order_no', o.order_no,
    'name', split_part(btrim(o.customer_name), ' ', 1),
    'items', coalesce((
      select jsonb_agg(x order by x ->> 'pid')
      from (
        select distinct on (i.product_id)
               jsonb_build_object('pid', i.product_id, 'name', i.name, 'image', i.image,
                 'review', (select jsonb_build_object('rating', r.rating, 'body', r.body, 'name', r.name, 'photos', r.photos, 'status', r.status)
                            from public.reviews r where r.order_id = o.id and r.product_id = i.product_id)) as x
        from public.order_items i
        where i.order_id = o.id and i.product_id is not null
        order by i.product_id, i.created_at
      ) s), '[]'));
end $$;

/** Save (or update) the review of one product in the order. Always waits for the owner's approval. */
create or replace function public.submit_review(
  p_token uuid, p_pid text, p_rating int, p_body text, p_name text, p_photos text[] default '{}', p_lang text default 'ar')
returns jsonb
language plpgsql security definer
set search_path = public
as $$
declare
  v_order  uuid;
  v_photo  text;
  v_found  boolean;
  v_photos text[] := coalesce(p_photos, '{}');
  v_id     uuid;
begin
  select t.order_id into v_order from public.review_tokens t
    join public.orders o on o.id = t.order_id and o.status = 'delivered'
   where t.token = p_token and t.expires_at > now();
  if v_order is null then
    raise exception 'token_expired' using errcode = '22023';
  end if;
  if not exists (select 1 from public.order_items where order_id = v_order and product_id = p_pid) then
    raise exception 'not_in_order' using errcode = '22023';
  end if;
  if p_rating is null or p_rating not between 1 and 5 then
    raise exception 'invalid_rating' using errcode = '22023';
  end if;
  if coalesce(btrim(p_name), '') = '' or length(btrim(p_name)) > 40 then
    raise exception 'invalid_name' using errcode = '22023';
  end if;
  if length(coalesce(p_body, '')) > 1000 then
    raise exception 'too_long' using errcode = '22023';
  end if;
  if cardinality(v_photos) > 3 then
    raise exception 'too_many_photos' using errcode = '22023';
  end if;
  foreach v_photo in array v_photos loop
    if v_photo !~ ('^' || p_token::text || '/[0-9a-f-]{36}\.(jpg|png|webp)$') then
      raise exception 'invalid_photo' using errcode = '22023';
    end if;
    if to_regclass('storage.objects') is not null then
      execute 'select exists (select 1 from storage.objects where bucket_id = ''reviews'' and name = $1)' into v_found using v_photo;
      if not v_found then
        raise exception 'invalid_photo' using errcode = '22023';
      end if;
    end if;
  end loop;

  insert into public.reviews (order_id, product_id, rating, body, name, photos, lang)
  values (v_order, p_pid, p_rating, nullif(btrim(p_body), ''), btrim(p_name), to_jsonb(v_photos), case when p_lang = 'en' then 'en' else 'ar' end)
  on conflict (order_id, product_id) do update
     set rating = excluded.rating, body = excluded.body, name = excluded.name, photos = excluded.photos,
         lang = excluded.lang, status = 'pending', approved_at = null
  returning id into v_id;
  return jsonb_build_object('id', v_id, 'status', 'pending');
end $$;

/** Approved reviews of one product, newest first, with the star breakdown. */
create or replace function public.product_reviews(p_pid text)
returns jsonb
language sql stable security definer
set search_path = public
as $$
  select jsonb_build_object(
    'avg', coalesce(round(avg(r.rating), 1), 0),
    'count', count(*),
    'dist', jsonb_build_object('1', count(*) filter (where r.rating = 1), '2', count(*) filter (where r.rating = 2),
                               '3', count(*) filter (where r.rating = 3), '4', count(*) filter (where r.rating = 4),
                               '5', count(*) filter (where r.rating = 5)),
    'items', coalesce((
      select jsonb_agg(jsonb_build_object('id', x.id, 'rating', x.rating, 'body', x.body, 'name', x.name, 'photos', x.photos,
                                          'reply', x.reply, 'lang', x.lang, 'at', coalesce(x.approved_at, x.created_at))
                       order by x.created_at desc)
      from (select * from public.reviews where product_id = p_pid and status = 'approved' order by created_at desc limit 60) x), '[]'))
  from public.reviews r
  where r.product_id = p_pid and r.status = 'approved';
$$;

-- ---------------------------------------------------------------- back-in-stock: storefront
create or replace function public.stock_alert_add(p_pid text, p_size text, p_phone text, p_name text default null, p_lang text default 'ar')
returns jsonb
language plpgsql security definer
set search_path = public
as $$
declare
  v_prod  public.products;
  v_phone text := regexp_replace(coalesce(p_phone, ''), '[^0-9+]', '', 'g');
  v_size  text := nullif(upper(btrim(coalesce(p_size, ''))), '');
begin
  select * into v_prod from public.products where id = p_pid and active;
  if v_prod.id is null then
    raise exception 'unknown_product' using errcode = '22023';
  end if;
  if v_phone !~ '^\+?[0-9]{9,15}$' then
    raise exception 'invalid_phone' using errcode = '22023';
  end if;
  if v_size is not null and not (v_size ~ '^[A-Z0-9]{1,8}$' and (jsonb_array_length(v_prod.sizes) = 0 or v_prod.sizes ? v_size or v_size = 'ONE')) then
    raise exception 'invalid_size' using errcode = '22023';
  end if;
  if (select count(*) from public.stock_alerts where right(phone, 9) = right(v_phone, 9) and status = 'waiting') >= 30 then
    raise exception 'too_many' using errcode = '22023';
  end if;
  insert into public.stock_alerts (product_id, size, name, phone, lang)
  values (v_prod.id, v_size, left(nullif(btrim(p_name), ''), 60), v_phone, case when p_lang = 'en' then 'en' else 'ar' end)
  on conflict (product_id, coalesce(size, ''), right(phone, 9)) do update
     set status = 'waiting', notified_at = null, created_at = now(),
         name = coalesce(excluded.name, public.stock_alerts.name), lang = excluded.lang;
  return jsonb_build_object('ok', true);
end $$;

-- ---------------------------------------------------------------- coupons: first order only
create or replace function public.coupon_validate(c public.coupons, p_phone text, p_subtotal numeric)
returns numeric
language plpgsql stable security definer
set search_path = public
as $$
begin
  if c.id is null or not c.active then
    raise exception 'coupon_invalid' using errcode = '22023';
  end if;
  if c.starts_at is not null and now() < c.starts_at then
    -- A secret (envelope) code doesn't even admit it exists before its day.
    raise exception '%', case when c.reveal_key is not null then 'coupon_invalid' else 'coupon_not_started' end using errcode = '22023';
  end if;
  if c.ends_at is not null and now() >= c.ends_at then
    raise exception 'coupon_expired' using errcode = '22023';
  end if;
  if c.max_uses is not null and public.coupon_uses(c.code) >= c.max_uses then
    raise exception 'coupon_used_up' using errcode = '22023';
  end if;
  if c.once_per_customer and length(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g')) >= 9 and exists (
       select 1 from public.orders o
        where o.coupon_code = c.code and o.status <> 'cancelled'
          and right(regexp_replace(o.customer_phone, '\D', '', 'g'), 9) = right(regexp_replace(p_phone, '\D', '', 'g'), 9)) then
    raise exception 'coupon_already_used' using errcode = '22023';
  end if;
  -- First order only: any earlier order from this mobile counts, except cancelled ones and online
  -- orders that were never paid. (create_order inserts the new order first, in this transaction,
  -- so its created_at is exactly now() and it doesn't count against itself.)
  if c.first_order_only and length(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g')) >= 9 and exists (
       select 1 from public.orders o
        where o.status <> 'cancelled' and o.created_at < now()
          and not (o.payment_method = 'online' and o.payment_status = 'unpaid')
          and right(regexp_replace(o.customer_phone, '\D', '', 'g'), 9) = right(regexp_replace(p_phone, '\D', '', 'g'), 9)) then
    raise exception 'coupon_first_order' using errcode = '22023';
  end if;
  if p_subtotal is not null and p_subtotal < c.min_subtotal then
    raise exception 'coupon_min:%', c.min_subtotal using errcode = '22023';
  end if;
  return case
    when p_subtotal is null then null
    when c.kind = 'percent' then round(p_subtotal * c.value / 100, 2)
    else least(c.value, p_subtotal)
  end;
end $$;

/** The welcome code that is usable right now, if any. */
create or replace function public.welcome_coupon()
returns public.coupons
language sql stable security definer
set search_path = public
as $$
  select c.* from public.coupons c
   where c.welcome and c.active and c.reveal_key is null
     and (c.starts_at is null or c.starts_at <= now())
     and (c.ends_at is null or c.ends_at > now())
     and (c.max_uses is null or public.coupon_uses(c.code) < c.max_uses)
   limit 1;
$$;

-- Newsletter sign-up: same as before, and hands back the welcome code (if the owner set one).
create or replace function public.subscribe(p_email text, p_lang text default 'ar', p_source text default 'footer')
returns jsonb
language plpgsql security definer
set search_path = public
as $$
declare
  v_rows  int := 0;
  v_email text := lower(btrim(p_email));
  w       public.coupons := public.welcome_coupon();
begin
  if v_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(v_email) > 254 then
    raise exception 'invalid_email' using errcode = '22023';
  end if;
  insert into public.subscribers (email, lang, source)
  values (v_email, case when p_lang = 'en' then 'en' else 'ar' end, left(coalesce(p_source, 'footer'), 30))
  on conflict (email) do nothing;
  get diagnostics v_rows = row_count;
  if v_rows = 0 then
    update public.subscribers set status = 'subscribed', unsubscribed_at = null
     where email = v_email and status = 'unsubscribed';
    get diagnostics v_rows = row_count;
  end if;
  return jsonb_build_object('is_new', v_rows > 0,
    'welcome', case when w.id is not null then jsonb_build_object(
      'code', w.code, 'kind', w.kind, 'value', w.value, 'min_subtotal', w.min_subtotal, 'first_order_only', w.first_order_only) end);
end $$;

/** One call per page view for the storefront: star ratings for the product cards + the welcome offer (no code). */
create or replace function public.shop_extras()
returns jsonb
language sql stable security definer
set search_path = public
as $$
  select jsonb_build_object(
    'ratings', coalesce((select jsonb_object_agg(product_id, jsonb_build_array(a, n))
                         from (select product_id, round(avg(rating), 1) a, count(*) n
                                 from public.reviews where status = 'approved' group by product_id) s), '{}'),
    'welcome', (select jsonb_build_object('kind', w.kind, 'value', w.value, 'min_subtotal', w.min_subtotal, 'first_order_only', w.first_order_only)
                  from public.welcome_coupon() w where w.id is not null));
$$;

-- ---------------------------------------------------------------- checkout (adds gift orders)
create or replace function public.create_order(p jsonb)
returns jsonb
language plpgsql security definer
set search_path = public
as $$
declare
  v_admin    boolean := public.is_admin();
  v_settings jsonb := coalesce((select value from public.settings where key = 'public'), '{}');
  v_order    public.orders;
  v_item     jsonb;
  v_prod     public.products;
  v_qty      int;
  v_key      text;
  v_price    numeric;
  v_image    text;
  v_sub      numeric := 0;
  v_ship     numeric;
  v_free     numeric;
  v_paid     numeric;
  v_coupon   public.coupons;
  v_disc     numeric;
  v_short    text;
  v_lat      double precision;
  v_lng      double precision;
  v_gift     jsonb;
  v_wrap_fee numeric;
begin
  if coalesce(btrim(p ->> 'customer_name'), '') = '' or length(p ->> 'customer_name') > 120 then
    raise exception 'invalid_name' using errcode = '22023';
  end if;
  if coalesce(p ->> 'customer_phone', '') !~ '^\+?[0-9 ]{9,18}$' then
    raise exception 'invalid_phone' using errcode = '22023';
  end if;
  if nullif(btrim(p ->> 'customer_email'), '') is not null
     and (p ->> 'customer_email') !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'invalid_email' using errcode = '22023';
  end if;

  -- Short national address: 4 letters + 4 digits; spaces / dashes are ignored.
  v_short := nullif(upper(regexp_replace(coalesce(p ->> 'short_address', ''), '[\s-]', '', 'g')), '');
  if v_short is not null and v_short !~ '^[A-Z]{4}[0-9]{4}$' then
    raise exception 'invalid_short_address' using errcode = '22023';
  end if;
  -- Map pin: must be inside Saudi Arabia (owners may enter anything).
  if jsonb_typeof(p -> 'pin') = 'object' then
    begin
      v_lat := (p -> 'pin' ->> 'lat')::double precision;
      v_lng := (p -> 'pin' ->> 'lng')::double precision;
    exception when others then
      raise exception 'invalid_pin' using errcode = '22023';
    end;
    if v_lat is null or v_lng is null
       or (not v_admin and not (v_lat between 16 and 33 and v_lng between 34 and 56))
       or not (v_lat between -90 and 90 and v_lng between -180 and 180) then
      raise exception 'invalid_pin' using errcode = '22023';
    end if;
  end if;
  -- Shoppers give a city and at least one way to find them: short address, pin or written address.
  if not v_admin and (coalesce(btrim(p ->> 'city'), '') = ''
                      or (v_short is null and v_lat is null and coalesce(btrim(p ->> 'address'), '') = '')) then
    raise exception 'invalid_address' using errcode = '22023';
  end if;
  if jsonb_typeof(p -> 'items') is distinct from 'array'
     or jsonb_array_length(p -> 'items') = 0 or jsonb_array_length(p -> 'items') > 30 then
    raise exception 'invalid_items' using errcode = '22023';
  end if;

  -- Gift: wrap / card note / no prices in the box. The owner can switch the option off (gift_on = false).
  if jsonb_typeof(p -> 'gift') = 'object' and (v_admin or coalesce(v_settings ->> 'gift_on', 'true') <> 'false') then
    v_gift := jsonb_build_object(
      'wrap', coalesce(p -> 'gift' -> 'wrap', 'false') = 'true',
      'note', left(nullif(btrim(coalesce(p -> 'gift' ->> 'note', '')), ''), 300),
      'hide_price', coalesce(p -> 'gift' -> 'hide_price', 'false') = 'true');
    v_wrap_fee := case when (v_settings ->> 'gift_wrap_fee') ~ '^[0-9]+(\.[0-9]{1,2})?$' then (v_settings ->> 'gift_wrap_fee')::numeric else 0 end;
  end if;

  insert into public.orders (customer_name, customer_phone, customer_email, city, district, address,
                             short_address, pin_lat, pin_lng, gift,
                             customer_note, internal_note, lang, source, payment_method, status)
  values (
    btrim(p ->> 'customer_name'),
    btrim(p ->> 'customer_phone'),
    nullif(lower(btrim(p ->> 'customer_email')), ''),
    left(nullif(btrim(p ->> 'city'), ''), 80),
    left(nullif(btrim(p ->> 'district'), ''), 80),
    left(nullif(btrim(p ->> 'address'), ''), 500),
    v_short, round(v_lat::numeric, 6)::double precision, round(v_lng::numeric, 6)::double precision,
    v_gift,
    left(nullif(btrim(p ->> 'customer_note'), ''), 1000),
    case when v_admin then left(nullif(btrim(p ->> 'internal_note'), ''), 2000) end,
    case when p ->> 'lang' = 'en' then 'en' else 'ar' end,
    case when v_admin then coalesce(nullif(p ->> 'source', ''), 'manual') else 'web' end,
    case when coalesce(p ->> 'payment_method', '') ~ '^[a-z]{2,12}$' then p ->> 'payment_method' else 'cod' end,
    case when v_admin and p ->> 'status' in ('new', 'confirmed', 'preparing', 'shipped', 'delivered') then p ->> 'status' else 'new' end
  )
  returning * into v_order;

  for v_item in select * from jsonb_array_elements(p -> 'items') loop
    v_qty := greatest(1, least(coalesce((v_item ->> 'qty')::int, 1), case when v_admin then 99 else 10 end));
    select * into v_prod from public.products where id = v_item ->> 'pid';
    if v_prod.id is null then
      raise exception 'unknown_product:%', v_item ->> 'pid' using errcode = '22023';
    end if;
    if not v_admin and (v_prod.out_of_stock or not v_prod.active) then
      raise exception 'out_of_stock:%', v_prod.id using errcode = 'P0001';
    end if;

    v_key := coalesce(nullif(v_item ->> 'size', ''), 'ONE');
    if v_prod.stock is not null and v_prod.stock ? v_key then
      if not v_admin and (v_prod.stock ->> v_key)::int < v_qty then
        raise exception 'out_of_stock:%:%', v_prod.id, v_key using errcode = 'P0001';
      end if;
      update public.products
         set stock = jsonb_set(stock, array[v_key], to_jsonb(greatest((stock ->> v_key)::int - v_qty, 0)))
       where id = v_prod.id;
    end if;

    v_price := case
      when v_admin and (v_item ->> 'unit_price') ~ '^[0-9]+(\.[0-9]{1,2})?$' then (v_item ->> 'unit_price')::numeric
      else v_prod.price
    end;
    v_image := case
      when v_admin or coalesce(v_item ->> 'image', '') ~ '^img/[a-z0-9/_.-]{1,120}$' then nullif(v_item ->> 'image', '')
    end;

    insert into public.order_items (order_id, product_id, name, image, options, size, meta, unit_price, qty)
    values (
      v_order.id, v_prod.id,
      case when v_admin and jsonb_typeof(v_item -> 'name') = 'object' then v_item -> 'name' else v_prod.name end,
      coalesce(v_image, v_prod.images ->> 0),
      case when jsonb_typeof(v_item -> 'options') = 'array' and length((v_item -> 'options')::text) < 2000
           then v_item -> 'options' else '[]'::jsonb end,
      nullif(v_item ->> 'size', ''),
      case when length(coalesce((v_item -> 'meta')::text, '')) < 1000 then v_item -> 'meta' end,
      v_price, v_qty
    );
    v_sub := v_sub + v_price * v_qty;
  end loop;

  -- Gift wrap is its own line (so it shows on every summary), outside free-shipping / coupon maths.
  if v_gift is not null and (v_gift ->> 'wrap')::boolean then
    insert into public.order_items (order_id, product_id, name, image, options, size, meta, unit_price, qty)
    values (v_order.id, null, '{"ar":"تغليف هدية","en":"Gift wrap"}', null, '[]', null, '{"kind":"gift_wrap"}', v_wrap_fee, 1);
  end if;

  v_ship := coalesce((v_settings ->> 'shipping_fee')::numeric, 0);
  v_free := coalesce((v_settings ->> 'free_shipping_over')::numeric, 0);
  if v_free > 0 and v_sub >= v_free then v_ship := 0; end if;
  if v_admin and (p ->> 'shipping') ~ '^[0-9]+(\.[0-9]{1,2})?$' then v_ship := (p ->> 'shipping')::numeric; end if;

  if nullif(btrim(coalesce(p ->> 'coupon', '')), '') is not null then
    select * into v_coupon from public.coupons where code = upper(btrim(p ->> 'coupon')) for update;
    v_disc := public.coupon_validate(v_coupon, p ->> 'customer_phone', v_sub);
  end if;

  update public.orders set
    shipping    = v_ship,
    coupon_code = v_coupon.code,
    discount    = case when v_admin and (p ->> 'discount') ~ '^[0-9]+(\.[0-9]{1,2})?$' then (p ->> 'discount')::numeric
                       else coalesce(v_disc, 0) end
  where id = v_order.id;

  v_paid := case when v_admin and (p ->> 'paid_amount') ~ '^[0-9]+(\.[0-9]{1,2})?$' then (p ->> 'paid_amount')::numeric else 0 end;
  if v_paid > 0 then
    insert into public.payments (order_id, amount, method, reference)
    values (v_order.id, v_paid, coalesce(nullif(p ->> 'payment_method', ''), 'cash'), nullif(p ->> 'payment_reference', ''));
  end if;

  select * into v_order from public.orders where id = v_order.id;
  return jsonb_build_object('id', v_order.id, 'order_no', v_order.order_no, 'total', v_order.total,
                            'subtotal', v_order.subtotal, 'shipping', v_order.shipping,
                            'discount', v_order.discount, 'coupon_code', v_order.coupon_code, 'gift', v_order.gift);
end $$;

-- ---------------------------------------------------------------- tracking page (adds gift + the review state)
create or replace function public.track_order(p_order_no text, p_phone text)
returns jsonb
language sql stable security definer
set search_path = public
as $$
  select jsonb_build_object(
    'id', o.id,
    'order_no', o.order_no, 'status', o.status, 'payment_status', o.payment_status,
    'payment_method', o.payment_method, 'balance', greatest(o.total - o.paid_amount, 0),
    'created_at', o.created_at, 'updated_at', o.updated_at,
    'courier', o.courier, 'tracking_no', o.tracking_no,
    'total', o.total, 'currency', o.currency, 'lang', o.lang,
    'delivered_at', o.delivered_at,
    'delivery_photo', case when o.status = 'delivered' then o.delivery_photo end,
    'gift', o.gift,
    'reviewed', (select count(*) from public.reviews r where r.order_id = o.id),
    'driver', case when o.status = 'shipped' and o.courier_id is not null then jsonb_build_object(
        'name', c.name, 'phone', c.phone, 'eta', o.delivery_eta, 'out_at', o.out_for_delivery_at,
        'location', case when l.updated_at > now() - interval '10 minutes' then
          jsonb_build_object('lat', l.lat, 'lng', l.lng, 'accuracy', l.accuracy, 'heading', l.heading, 'at', l.updated_at) end) end,
    'items', coalesce((select jsonb_agg(jsonb_build_object('name', i.name, 'qty', i.qty, 'image', i.image, 'options', i.options, 'pid', i.product_id)
                                        order by i.created_at)
                       from public.order_items i where i.order_id = o.id), '[]'),
    'events', coalesce((select jsonb_agg(jsonb_build_object('type', e.type, 'to', e.data ->> 'to', 'at', e.created_at)
                                         order by e.created_at)
                        from public.order_events e where e.order_id = o.id and e.type in ('created', 'status')), '[]')
  )
  from public.orders o
  left join public.couriers c on c.user_id = o.courier_id
  left join public.courier_locations l on l.courier_id = o.courier_id
  where upper(o.order_no) = upper(btrim(p_order_no))
    and length(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g')) >= 9
    and right(regexp_replace(o.customer_phone, '\D', '', 'g'), 9) = right(regexp_replace(p_phone, '\D', '', 'g'), 9)
  limit 1;
$$;

-- ---------------------------------------------------------------- courier app (adds gift)
create or replace function public.courier_order_json(o public.orders)
returns jsonb
language sql stable security definer
set search_path = public
as $$
  select jsonb_build_object(
    'id', o.id, 'order_no', o.order_no, 'status', o.status, 'created_at', o.created_at,
    'customer_name', o.customer_name, 'customer_phone', o.customer_phone,
    'city', o.city, 'district', o.district, 'address', o.address, 'customer_note', o.customer_note,
    'short_address', o.short_address, 'pin_lat', o.pin_lat, 'pin_lng', o.pin_lng,
    'lang', o.lang, 'has_email', o.customer_email is not null, 'payment_method', o.payment_method, 'payment_status', o.payment_status,
    'total', o.total, 'balance', greatest(o.total - o.paid_amount, 0),
    'courier_id', o.courier_id, 'mine', o.courier_id = auth.uid(),
    'delivery_eta', o.delivery_eta, 'delivery_location', o.delivery_location,
    'out_for_delivery_at', o.out_for_delivery_at, 'delivered_at', o.delivered_at, 'delivery_photo', o.delivery_photo,
    'gift', case when o.gift is not null then jsonb_build_object('wrap', o.gift -> 'wrap', 'hide_price', o.gift -> 'hide_price') end,
    'items', coalesce((select jsonb_agg(jsonb_build_object('name', i.name, 'qty', i.qty, 'image', i.image, 'options', i.options) order by i.created_at)
                       from public.order_items i where i.order_id = o.id), '[]'));
$$;

-- ---------------------------------------------------------------- security
revoke all on function public.review_token_ok(text) from public;
grant execute on function public.review_token_ok(text) to anon, authenticated, service_role;   -- used by the storage policy
revoke all on function public.review_start(text, text) from public;
grant execute on function public.review_start(text, text) to anon, authenticated, service_role;
revoke all on function public.submit_review(uuid, text, int, text, text, text[], text) from public;
grant execute on function public.submit_review(uuid, text, int, text, text, text[], text) to anon, authenticated, service_role;
revoke all on function public.product_reviews(text) from public;
grant execute on function public.product_reviews(text) to anon, authenticated, service_role;
revoke all on function public.stock_alert_add(text, text, text, text, text) from public;
grant execute on function public.stock_alert_add(text, text, text, text, text) to anon, authenticated, service_role;
revoke all on function public.shop_extras() from public;
grant execute on function public.shop_extras() to anon, authenticated, service_role;
revoke all on function public.subscribe(text, text, text) from public;
grant execute on function public.subscribe(text, text, text) to anon, authenticated, service_role;
revoke all on function public.create_order(jsonb) from public;
grant execute on function public.create_order(jsonb) to anon, authenticated, service_role;
revoke all on function public.track_order(text, text) from public;
grant execute on function public.track_order(text, text) to anon, authenticated, service_role;
-- Internal helpers: never callable from the outside.
revoke execute on function public.welcome_coupon() from public, anon, authenticated;
revoke execute on function public.coupon_validate(public.coupons, text, numeric) from public, anon, authenticated;
revoke execute on function public.courier_order_json(public.orders) from public, anon, authenticated;
