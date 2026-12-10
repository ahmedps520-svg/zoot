-- Short national address, map pin, delivery photo on the tracking page, online payments.
\set ON_ERROR_STOP on
\set QUIET on

-- ---------------------------------------------------------------- checkout with a short address / a pin
set role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', false);
do $$
declare r jsonb; o record;
begin
  -- short address only (no written address): accepted, normalised
  r := public.create_order('{"customer_name":"Short","customer_phone":"0509990101","city":"Riyadh","short_address":"rrrd-2929",
        "items":[{"pid":"sirwal-late-night","qty":1,"size":"M"}]}');
  perform set_config('test.short', r ->> 'id', false);

  -- pin only
  r := public.create_order('{"customer_name":"Pin","customer_phone":"0509990102","city":"Jeddah","pin":{"lat":21.543333,"lng":39.172778},
        "payment_method":"online","items":[{"pid":"sirwal-late-night","qty":1,"size":"M"}]}');
  perform set_config('test.pin', r ->> 'id', false);
  perform set_config('test.pin_no', r ->> 'order_no', false);

  -- nothing to find the customer by
  begin
    perform public.create_order('{"customer_name":"Lost","customer_phone":"0509990103","city":"Riyadh","items":[{"pid":"sirwal-late-night","qty":1,"size":"M"}]}');
    raise exception 'should fail';
  exception when others then
    assert sqlerrm = 'invalid_address', 'needs address, short address or pin: ' || sqlerrm;
  end;
  begin
    perform public.create_order('{"customer_name":"Bad","customer_phone":"0509990103","city":"Riyadh","short_address":"RRR2929",
          "items":[{"pid":"sirwal-late-night","qty":1,"size":"M"}]}');
    raise exception 'should fail';
  exception when others then
    assert sqlerrm = 'invalid_short_address', 'short address format: ' || sqlerrm;
  end;
  begin
    perform public.create_order('{"customer_name":"Far","customer_phone":"0509990103","city":"Riyadh","pin":{"lat":51.5,"lng":-0.12},
          "items":[{"pid":"sirwal-late-night","qty":1,"size":"M"}]}');
    raise exception 'should fail';
  exception when others then
    assert sqlerrm = 'invalid_pin', 'pin must be in Saudi Arabia: ' || sqlerrm;
  end;
  begin
    perform public.create_order('{"customer_name":"Junk","customer_phone":"0509990103","city":"Riyadh","pin":{"lat":"north","lng":46},
          "items":[{"pid":"sirwal-late-night","qty":1,"size":"M"}]}');
    raise exception 'should fail';
  exception when others then
    assert sqlerrm = 'invalid_pin', 'pin must be numbers: ' || sqlerrm;
  end;

  r := public.track_order(current_setting('test.pin_no'), '0509990102');
  assert r ->> 'payment_method' = 'online' and (r ->> 'balance')::numeric > 0, 'tracking shows what is left to pay: ' || r::text;
  assert r ->> 'delivery_photo' is null, 'no photo before delivery';
end $$;
reset role;
do $$
declare o public.orders;
begin
  select * into o from public.orders where id = current_setting('test.short')::uuid;
  assert o.short_address = 'RRRD2929' and o.address is null, 'short address normalised';
  select * into o from public.orders where id = current_setting('test.pin')::uuid;
  assert o.pin_lat = 21.543333 and o.pin_lng = 39.172778 and o.short_address is null, 'pin saved';
  perform set_config('test.pin_total', o.total::text, false);
end $$;

-- ---------------------------------------------------------------- online payment: only the service role records it, once
set role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', false);
do $$
begin
  perform public.record_online_payment(current_setting('test.pin')::uuid, 1, 'card', 'x', 'moyasar');
  raise exception 'should fail';
exception when insufficient_privilege then null;
end $$;
reset role;
set role service_role;
do $$
declare r jsonb; total numeric := current_setting('test.pin_total')::numeric;
begin
  r := public.record_online_payment(current_setting('test.pin')::uuid, total, 'applepay', '0f6f3c2e-1111-4222-8333-944455556666', 'moyasar');
  assert (r ->> 'recorded')::boolean and r ->> 'payment_status' = 'paid' and (r ->> 'balance')::numeric = 0, 'paid: ' || r::text;
  r := public.record_online_payment(current_setting('test.pin')::uuid, total, 'applepay', '0f6f3c2e-1111-4222-8333-944455556666', 'moyasar');
  assert not (r ->> 'recorded')::boolean and r ->> 'payment_status' = 'paid', 'second call records nothing';
end $$;
reset role;
do $$
begin
  assert (select count(*) from public.payments where order_id = current_setting('test.pin')::uuid) = 1, 'exactly one payment row';
  assert exists (select 1 from public.order_events where order_id = current_setting('test.pin')::uuid and type = 'payment'), 'payment logged';
  assert not has_function_privilege('authenticated', 'public.record_online_payment(uuid, numeric, text, text, text)', 'execute'), 'users cannot record payments';
end $$;

-- ---------------------------------------------------------------- courier delivers with a photo → customer sees it
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000a001","email":"admindemo@zooot.sa","role":"authenticated"}', false);
update public.orders set status = 'shipped', courier_id = '00000000-0000-0000-0000-0000000c0001' where id = current_setting('test.pin')::uuid;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000c0001","email":"courier1demo@zooot.sa","role":"authenticated"}', false);
do $$
declare r jsonb;
begin
  r := (select e from jsonb_array_elements(public.courier_orders()) e where e ->> 'id' = current_setting('test.pin'));
  assert (r ->> 'pin_lat')::float8 = 21.543333 and r ? 'short_address', 'courier gets the pin: ' || coalesce(r::text, 'null');
  begin
    perform public.courier_action(current_setting('test.pin')::uuid, 'delivered', null, '../../etc/passwd');
    raise exception 'should fail';
  exception when others then
    assert sqlerrm = 'photo_required', 'photo name checked: ' || sqlerrm;
  end;
  r := public.courier_action(current_setting('test.pin')::uuid, 'delivered', null, 'A1B2C3D4-0000-4000-8000-000000000001.JPG');
  assert r ->> 'status' = 'delivered' and r ->> 'delivery_photo' = 'a1b2c3d4-0000-4000-8000-000000000001.jpg', 'delivered with photo: ' || r::text;
end $$;
set role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', false);
do $$
declare r jsonb;
begin
  r := public.track_order(current_setting('test.pin_no'), '0509990102');
  assert r ->> 'delivery_photo' = 'a1b2c3d4-0000-4000-8000-000000000001.jpg', 'customer sees the photo';
end $$;
reset role;

select 'address tests passed' as result;
