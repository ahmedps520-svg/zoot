-- =============================================================================
-- Short national address, map pin, proof-of-delivery photo, online payments.
--
--   * Checkout sends the Saudi short national address (4 letters + 4 digits,
--     e.g. RRRD2929) and/or a pin the shopper dropped on a map.
--   * Couriers must attach a photo when they mark an order delivered; the
--     customer sees it on the tracking page. Photos live in the public
--     `deliveries` bucket under random names (only reachable through
--     track_order / the dashboard / the courier app).
--   * Online payments (Moyasar: Apple Pay, mada, cards) are confirmed by the
--     verify-payment edge function, which asks Moyasar itself and then calls
--     record_online_payment (service role only). The same payment can never be
--     recorded twice.
--
-- Written without DROP statements so it can be applied as-is on the live project.
-- =============================================================================

-- ---------------------------------------------------------------- columns
alter table public.orders add column if not exists short_address  text;
alter table public.orders add column if not exists pin_lat        double precision;
alter table public.orders add column if not exists pin_lng        double precision;
alter table public.orders add column if not exists delivery_photo text;

alter table public.payments add column if not exists provider text;   -- e.g. 'moyasar' for online payments

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'orders_short_address_format') then
    alter table public.orders add constraint orders_short_address_format check (short_address ~ '^[A-Z]{4}[0-9]{4}$');
  end if;
  if not exists (select 1 from pg_constraint where conname = 'orders_pin_valid') then
    alter table public.orders add constraint orders_pin_valid check (
      (pin_lat is null) = (pin_lng is null) and (pin_lat is null or (pin_lat between -90 and 90 and pin_lng between -180 and 180)));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'orders_delivery_photo_format') then
    alter table public.orders add constraint orders_delivery_photo_format check (delivery_photo ~ '^[0-9a-f-]{36}\.(jpg|png|webp)$');
  end if;
end $$;

create unique index if not exists payments_provider_reference_uniq on public.payments (provider, reference) where provider is not null;

-- ---------------------------------------------------------------- storage: delivery photos
do $$
begin
  if exists (select 1 from information_schema.schemata where schema_name = 'storage') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('deliveries', 'deliveries', true, 6291456, array['image/jpeg', 'image/png', 'image/webp'])
    on conflict (id) do nothing;
    -- Couriers (and owners) can add photos; couriers can't list, change or delete them.
    if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'delivery photos upload') then
      execute 'create policy "delivery photos upload" on storage.objects for insert to authenticated
               with check (bucket_id = ''deliveries'' and (public.is_courier() or public.is_admin()))';
    end if;
    -- Owners can list and remove photos (e.g. when deleting an order).
    if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'delivery photos owner read') then
      execute 'create policy "delivery photos owner read" on storage.objects for select to authenticated
               using (bucket_id = ''deliveries'' and public.is_admin())';
    end if;
    if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'delivery photos owner remove') then
      execute 'create policy "delivery photos owner remove" on storage.objects for delete to authenticated
               using (bucket_id = ''deliveries'' and public.is_admin())';
    end if;
  end if;
end $$;

-- ---------------------------------------------------------------- checkout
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

  insert into public.orders (customer_name, customer_phone, customer_email, city, district, address,
                             short_address, pin_lat, pin_lng,
                             customer_note, internal_note, lang, source, payment_method, status)
  values (
    btrim(p ->> 'customer_name'),
    btrim(p ->> 'customer_phone'),
    nullif(lower(btrim(p ->> 'customer_email')), ''),
    left(nullif(btrim(p ->> 'city'), ''), 80),
    left(nullif(btrim(p ->> 'district'), ''), 80),
    left(nullif(btrim(p ->> 'address'), ''), 500),
    v_short, round(v_lat::numeric, 6)::double precision, round(v_lng::numeric, 6)::double precision,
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
                            'discount', v_order.discount, 'coupon_code', v_order.coupon_code);
end $$;

-- ---------------------------------------------------------------- tracking page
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
    'driver', case when o.status = 'shipped' and o.courier_id is not null then jsonb_build_object(
        'name', c.name, 'phone', c.phone, 'eta', o.delivery_eta, 'out_at', o.out_for_delivery_at,
        'location', case when l.updated_at > now() - interval '10 minutes' then
          jsonb_build_object('lat', l.lat, 'lng', l.lng, 'accuracy', l.accuracy, 'heading', l.heading, 'at', l.updated_at) end) end,
    'items', coalesce((select jsonb_agg(jsonb_build_object('name', i.name, 'qty', i.qty, 'image', i.image, 'options', i.options)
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

-- ---------------------------------------------------------------- courier app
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
    'items', coalesce((select jsonb_agg(jsonb_build_object('name', i.name, 'qty', i.qty, 'image', i.image, 'options', i.options) order by i.created_at)
                       from public.order_items i where i.order_id = o.id), '[]'));
$$;

/** Courier actions. 'delivered' now needs the proof photo: p_text = its file name in the deliveries bucket. */
create or replace function public.courier_action(
  p_order uuid, p_action text, p_eta timestamptz default null, p_text text default null, p_collected numeric default null)
returns jsonb
language plpgsql security definer
set search_path = public
as $$
declare
  v_uid   uuid := auth.uid();
  v_photo text;
  v_found boolean;
  o public.orders;
begin
  if not public.is_courier() then
    raise exception 'not_courier' using errcode = '42501';
  end if;
  select * into o from public.orders where id = p_order for update;
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if o.courier_id is distinct from v_uid
     and not (o.courier_id is null and p_action in ('claim', 'start') and o.status in ('confirmed', 'preparing', 'shipped')) then
    raise exception 'not_your_order' using errcode = '42501';
  end if;

  if p_action = 'claim' then
    update public.orders set courier_id = v_uid, courier = coalesce(nullif(courier, ''), 'ZOOOT') where id = o.id;
  elsif p_action = 'start' then
    if o.status not in ('confirmed', 'preparing', 'shipped') then
      raise exception 'bad_status:%', o.status using errcode = '22023';
    end if;
    update public.orders
       set courier_id = v_uid, courier = coalesce(nullif(courier, ''), 'ZOOOT'), status = 'shipped',
           delivery_eta = coalesce(p_eta, delivery_eta, now() + interval '45 minutes')
     where id = o.id;
  elsif p_action = 'eta' then
    update public.orders set delivery_eta = p_eta where id = o.id;
  elsif p_action = 'location' then
    update public.orders set delivery_location = left(nullif(btrim(p_text), ''), 500) where id = o.id;
  elsif p_action = 'delivered' then
    if o.status <> 'shipped' then
      raise exception 'bad_status:%', o.status using errcode = '22023';
    end if;
    v_photo := lower(btrim(coalesce(p_text, '')));
    if v_photo !~ '^[0-9a-f-]{36}\.(jpg|png|webp)$' then
      raise exception 'photo_required' using errcode = '22023';
    end if;
    -- The photo must really have been uploaded (skipped where there is no storage schema, e.g. tests).
    if to_regclass('storage.objects') is not null then
      execute 'select exists (select 1 from storage.objects where bucket_id = ''deliveries'' and name = $1)' into v_found using v_photo;
      if not v_found then
        raise exception 'photo_required' using errcode = '22023';
      end if;
    end if;
    if coalesce(p_collected, 0) > 0 then
      insert into public.payments (order_id, amount, method, note)
      values (o.id, least(p_collected, greatest(o.total - o.paid_amount, 0)), 'cash', 'collected by courier');
    end if;
    update public.orders set status = 'delivered', delivery_photo = v_photo where id = o.id;
  elsif p_action = 'release' then
    if o.status = 'delivered' then
      raise exception 'bad_status:%', o.status using errcode = '22023';
    end if;
    update public.orders set courier_id = null, delivery_eta = null where id = o.id;
  elsif p_action = 'note' then
    insert into public.order_events (order_id, type, data, actor)
    values (o.id, 'note', jsonb_build_object('text', left(coalesce(p_text, ''), 2000)), auth.jwt() ->> 'email');
  else
    raise exception 'unknown_action' using errcode = '22023';
  end if;

  select * into o from public.orders where id = p_order;
  return public.courier_order_json(o);
end $$;

-- ---------------------------------------------------------------- online payments
/**
 * Records a payment that verify-payment has confirmed with the provider.
 * Idempotent: the same provider reference is only ever recorded once.
 */
create or replace function public.record_online_payment(
  p_order uuid, p_amount numeric, p_method text, p_reference text, p_provider text)
returns jsonb
language plpgsql security definer
set search_path = public
as $$
declare
  o     public.orders;
  v_new boolean;
begin
  if coalesce(p_amount, 0) <= 0 or coalesce(btrim(p_reference), '') = '' or coalesce(btrim(p_provider), '') = '' then
    raise exception 'invalid_payment' using errcode = '22023';
  end if;
  select * into o from public.orders where id = p_order;
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  insert into public.payments (order_id, amount, method, reference, provider, note)
  values (o.id, round(p_amount, 2), coalesce(nullif(p_method, ''), 'card'), btrim(p_reference), p_provider, 'paid online')
  on conflict (provider, reference) where provider is not null do nothing;
  v_new := found;
  if v_new then
    insert into public.order_events (order_id, type, data, actor)
    values (o.id, 'payment', jsonb_build_object('amount', round(p_amount, 2), 'method', p_method, 'provider', p_provider), 'online');
  end if;
  select * into o from public.orders where id = p_order;
  return jsonb_build_object('order_no', o.order_no, 'payment_status', o.payment_status,
                            'balance', greatest(o.total - o.paid_amount, 0), 'recorded', v_new);
end $$;

-- ---------------------------------------------------------------- security
revoke all on function public.create_order(jsonb) from public;
grant execute on function public.create_order(jsonb) to anon, authenticated, service_role;
revoke all on function public.track_order(text, text) from public;
grant execute on function public.track_order(text, text) to anon, authenticated, service_role;
revoke execute on function public.courier_order_json(public.orders) from public, anon, authenticated;
revoke all on function public.courier_action(uuid, text, timestamptz, text, numeric) from public, anon;
grant execute on function public.courier_action(uuid, text, timestamptz, text, numeric) to authenticated;
-- Only the verify-payment edge function (service role) records online payments.
revoke all on function public.record_online_payment(uuid, numeric, text, text, text) from public, anon, authenticated;
grant execute on function public.record_online_payment(uuid, numeric, text, text, text) to service_role;
