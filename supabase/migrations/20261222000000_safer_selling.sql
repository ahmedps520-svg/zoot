-- Safer selling (2026-12-22): the last piece can only be sold once, and nobody can flood the shop with
-- fake orders or newsletter sign-ups.

create index if not exists order_items_product_idx on public.order_items (product_id);
create index if not exists email_log_order_idx on public.email_log (order_id);

-- ---------------------------------------------------------------- limits
/** What was used recently, per phone / email / network. Only scrambled keys are stored, for two days. */
create table if not exists public.rate_hits (
  id     bigint generated always as identity primary key,
  bucket text not null,
  key    text not null,
  at     timestamptz not null default now()
);
create index if not exists rate_hits_lookup_idx on public.rate_hits (key, at);
create index if not exists rate_hits_at_idx on public.rate_hits (at);
alter table public.rate_hits enable row level security;   -- no policies: only the functions below touch it
revoke all on public.rate_hits from anon, authenticated;

/** Raises "too_many" once p_key was used p_max times within p_window. A failed order rolls its own hit back. */
create or replace function public.rate_limit(p_bucket text, p_key text, p_max int, p_window interval)
returns void
language plpgsql security definer
set search_path = public
as $$
declare
  k text := md5(p_bucket || ':' || p_key);
begin
  if coalesce(btrim(p_key), '') = '' then return; end if;
  -- One at a time per key, so a burst sent at the same instant is counted too.
  perform pg_advisory_xact_lock(hashtextextended(k, 0));
  if (select count(*) from public.rate_hits where key = k and at > now() - p_window) >= p_max then
    raise exception 'too_many' using errcode = 'P0001';
  end if;
  insert into public.rate_hits (bucket, key) values (p_bucket, k);
  if random() < 0.05 then
    delete from public.rate_hits where at < now() - interval '2 days';
  end if;
end $$;

/**
 * The visitor's network address. Edge functions (service role) pass on the one they saw in x-client-ip; anyone
 * else can't set it, theirs is read from the gateway's own headers. IPv6 homes get a whole /64: counts as one.
 */
create or replace function public.sender_ip()
returns text
language plpgsql stable security definer
set search_path = public
as $$
declare
  h  jsonb := coalesce(nullif(current_setting('request.headers', true), ''), '{}')::jsonb;
  v  text;
  ip inet;
begin
  v := case when auth.jwt() ->> 'role' = 'service_role' then h ->> 'x-client-ip'
            else coalesce(h ->> 'cf-connecting-ip', split_part(h ->> 'x-forwarded-for', ',', 1)) end;
  ip := nullif(btrim(v), '')::inet;
  return case when family(ip) = 6 then host(network(set_masklen(ip, 64))) else host(ip) end;
exception when others then
  return null;
end $$;

revoke execute on function public.rate_limit(text, text, int, interval), public.sender_ip() from public, anon, authenticated;

-- ---------------------------------------------------------------- newsletter (adds the limits)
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
  perform public.rate_limit('subscribe_sender', public.sender_ip(), 15, interval '1 hour');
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
    -- Welcome emails stop at 100 a day, so a flood of sign-ups can't use up the emails that orders need.
    'send_welcome', v_rows > 0 and (select count(*) from public.email_log
                                     where template = 'welcome' and created_at > now() - interval '1 day') < 100,
    'welcome', case when w.id is not null then jsonb_build_object(
      'code', w.code, 'kind', w.kind, 'value', w.value, 'min_subtotal', w.min_subtotal, 'first_order_only', w.first_order_only) end);
end $$;

-- ---------------------------------------------------------------- "tell me when it's back" (adds the limit)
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
  perform public.rate_limit('alert_sender', public.sender_ip(), 40, interval '1 hour');
  insert into public.stock_alerts (product_id, size, name, phone, lang)
  values (v_prod.id, v_size, left(nullif(btrim(p_name), ''), 60), v_phone, case when p_lang = 'en' then 'en' else 'ar' end)
  on conflict (product_id, coalesce(size, ''), right(phone, 9)) do update
     set status = 'waiting', notified_at = null, created_at = now(),
         name = coalesce(excluded.name, public.stock_alerts.name), lang = excluded.lang;
  return jsonb_build_object('ok', true);
end $$;

-- ---------------------------------------------------------------- checkout (adds the stock lock, size check and limits)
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

  -- A person never needs this many orders in an hour; a script does. Mobile carriers put thousands of phones
  -- behind one address, so that limit is much looser.
  if not v_admin then
    perform public.rate_limit('order_phone', right(regexp_replace(p ->> 'customer_phone', '\D', '', 'g'), 9), 6, interval '1 hour');
    perform public.rate_limit('order_email', lower(btrim(p ->> 'customer_email')), 6, interval '1 hour');
    perform public.rate_limit('order_sender', public.sender_ip(), 40, interval '1 hour');
  end if;

  -- Hold the ordered products until this order is saved, so two shoppers can't both get the last piece.
  -- Always in id order: two bags with the same pieces can't end up waiting for each other.
  perform 1 from public.products
    where id in (select i ->> 'pid' from jsonb_array_elements(p -> 'items') i)
    order by id for update;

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
    -- Only sizes the piece really comes in (a made-up size would skip the stock check below).
    if not v_admin and jsonb_array_length(v_prod.sizes) > 0 and not v_prod.sizes ? v_key then
      raise exception 'invalid_size:%', v_prod.id using errcode = '22023';
    end if;
    if not v_admin and v_prod.stock is not null and not v_prod.stock ? v_key then
      raise exception 'out_of_stock:%:%', v_prod.id, v_key using errcode = 'P0001';
    end if;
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
