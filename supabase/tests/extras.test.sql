-- Reviews, back-in-stock alerts, gift orders and the newsletter welcome code.
\set ON_ERROR_STOP on
\set QUIET on

-- ---------------------------------------------------------------- setup (owner)
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000a001","email":"admindemo@zooot.sa","role":"authenticated"}', false);
do $$
declare r jsonb;
begin
  -- a delivered order with two products, and one still on its way
  r := public.create_order('{"customer_name":"Reem Q","customer_phone":"0507770001","city":"Riyadh","address":"x","status":"delivered",
        "items":[{"pid":"hoodie-01","qty":1,"size":"M"},{"pid":"sirwal-late-night","qty":1,"size":"M"}]}');
  perform set_config('test.done_no', r ->> 'order_no', false);
  r := public.create_order('{"customer_name":"Waiting","customer_phone":"0507770002","city":"Riyadh","address":"x",
        "items":[{"pid":"hoodie-01","qty":1,"size":"M"}]}');
  perform set_config('test.new_no', r ->> 'order_no', false);
end $$;
insert into public.coupons (code, kind, value, first_order_only, welcome, once_per_customer) values ('HELLO10', 'percent', 10, true, true, true);
update public.settings set value = value || '{"gift_wrap_fee": 15}' where key = 'public';

-- ---------------------------------------------------------------- reviews: only delivered orders, only their products
set role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', false);
do $$
declare r jsonb; tok uuid; s jsonb;
begin
  begin
    perform public.review_start(current_setting('test.new_no'), '0507770002');
    raise exception 'should fail';
  exception when others then
    assert sqlerrm = 'not_delivered', 'not delivered yet: ' || sqlerrm;
  end;
  begin
    perform public.review_start(current_setting('test.done_no'), '0500000000');
    raise exception 'should fail';
  exception when others then
    assert sqlerrm = 'not_found', 'wrong mobile: ' || sqlerrm;
  end;

  r := public.review_start(lower(current_setting('test.done_no')), '+966 50 777 0001');
  tok := (r ->> 'token')::uuid;
  assert jsonb_array_length(r -> 'items') = 2, 'both products listed: ' || r::text;
  assert r ->> 'name' = 'Reem', 'first name only';
  assert public.review_token_ok(tok::text), 'token opens photo uploads';
  assert not public.review_token_ok('not-a-token'), 'junk folder rejected';
  assert not public.review_token_ok(gen_random_uuid()::text), 'unknown token rejected';

  begin
    perform public.submit_review(tok, 'set-01', 5, 'great', 'Reem');
    raise exception 'should fail';
  exception when others then
    assert sqlerrm = 'not_in_order', 'only products in the order: ' || sqlerrm;
  end;
  begin
    perform public.submit_review(tok, 'hoodie-01', 6, 'great', 'Reem');
    raise exception 'should fail';
  exception when others then
    assert sqlerrm = 'invalid_rating', 'stars 1–5: ' || sqlerrm;
  end;
  begin
    perform public.submit_review(tok, 'hoodie-01', 5, 'great', 'Reem', array['someone-else/0e3c1d7a-1b1b-4c4c-9d9d-aaaaaaaaaaaa.jpg']);
    raise exception 'should fail';
  exception when others then
    assert sqlerrm = 'invalid_photo', 'photos only from this token''s folder: ' || sqlerrm;
  end;
  begin
    perform public.submit_review(gen_random_uuid(), 'hoodie-01', 5, 'great', 'Reem');
    raise exception 'should fail';
  exception when others then
    assert sqlerrm = 'token_expired', 'unknown token: ' || sqlerrm;
  end;

  r := public.submit_review(tok, 'hoodie-01', 5, 'Fits perfectly', 'Reem', array[tok::text || '/0e3c1d7a-1b1b-4c4c-9d9d-aaaaaaaaaaaa.jpg'], 'en');
  assert r ->> 'status' = 'pending', 'waits for the owner';
  -- editing the same review keeps one row
  r := public.submit_review(tok, 'hoodie-01', 4, 'Fits well', 'Reem');
  perform public.submit_review(tok, 'sirwal-late-night', 3, null, 'Reem');

  s := public.product_reviews('hoodie-01');
  assert (s ->> 'count')::int = 0, 'nothing public before approval';
  assert (public.shop_extras() -> 'ratings') = '{}'::jsonb, 'no ratings before approval';
  begin
    perform count(*) from public.reviews;
    raise exception 'should fail';
  exception when insufficient_privilege then
    null; -- customers never read the reviews table
  end;
  begin
    perform count(*) from public.review_tokens;
    raise exception 'should fail';
  exception when insufficient_privilege then
    null;
  end;
end $$;

-- ---------------------------------------------------------------- owner approves
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000a001","email":"admindemo@zooot.sa","role":"authenticated"}', false);
do $$
begin
  assert (select count(*) from public.reviews) = 2, 'one row per product';
  assert (select rating from public.reviews where product_id = 'hoodie-01') = 4, 'edited';
  update public.reviews set status = 'approved', approved_at = now(), reply = 'Thank you!' where product_id = 'hoodie-01';
end $$;

set role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', false);
do $$
declare s jsonb; t jsonb;
begin
  s := public.product_reviews('hoodie-01');
  assert (s ->> 'count')::int = 1 and (s ->> 'avg')::numeric = 4, 'approved review public: ' || s::text;
  assert (s -> 'dist' ->> '4')::int = 1, 'star breakdown';
  assert s -> 'items' -> 0 ->> 'reply' = 'Thank you!', 'store reply shown';
  assert not (s -> 'items' -> 0 ? 'order_id') and not (s::text like '%0507770001%'), 'no order or phone leaks';
  assert (public.product_reviews('sirwal-late-night') ->> 'count')::int = 0, 'pending stays hidden';
  assert public.shop_extras() -> 'ratings' -> 'hoodie-01' = '[4.0, 1]'::jsonb, 'card rating: ' || (public.shop_extras())::text;

  t := public.track_order(current_setting('test.done_no'), '0507770001');
  assert (t ->> 'reviewed')::int = 2, 'tracking page knows it was reviewed';
  assert t -> 'items' -> 0 ? 'pid', 'items carry the product id';
end $$;

-- ---------------------------------------------------------------- back-in-stock alerts
do $$
begin
  perform public.stock_alert_add('hoodie-02', 'L', '050 777 0003', 'Sara', 'ar');
  perform public.stock_alert_add('hoodie-02', 'l', '+966507770003', null, 'en');    -- same person, same size: one row
  perform public.stock_alert_add('hoodie-02', 'M', '0507770003');
  perform public.stock_alert_add('set-01', null, '0507770003');                    -- whole product
  begin
    perform public.stock_alert_add('hoodie-02', 'XXXXL', '0507770003');
    raise exception 'should fail';
  exception when others then
    assert sqlerrm = 'invalid_size', 'size must exist: ' || sqlerrm;
  end;
  begin
    perform public.stock_alert_add('hoodie-02', 'L', '12');
    raise exception 'should fail';
  exception when others then
    assert sqlerrm = 'invalid_phone', 'mobile checked: ' || sqlerrm;
  end;
  begin
    perform public.stock_alert_add('nope', 'L', '0507770003');
    raise exception 'should fail';
  exception when others then
    assert sqlerrm = 'unknown_product', 'product checked: ' || sqlerrm;
  end;
  begin
    perform count(*) from public.stock_alerts;
    raise exception 'should fail';
  exception when insufficient_privilege then
    null;
  end;
end $$;

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000a001","email":"admindemo@zooot.sa","role":"authenticated"}', false);
do $$
begin
  assert (select count(*) from public.stock_alerts) = 3, 'deduplicated per product/size/mobile';
  assert (select name from public.stock_alerts where size = 'L') = 'Sara', 'name kept when re-subscribing without one';
  assert (select lang from public.stock_alerts where size = 'L') = 'en', 'latest language';
end $$;

-- ---------------------------------------------------------------- gift orders
set role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', false);
do $$
declare r jsonb; o public.orders;
begin
  r := public.create_order('{"customer_name":"Gifter","customer_phone":"0507770004","city":"Riyadh","short_address":"RRRD2929",
        "gift":{"wrap":true,"note":"  Happy Eid!  ","hide_price":true},
        "items":[{"pid":"sirwal-late-night","qty":1,"size":"M"}]}');
  reset role;
  select * into o from public.orders where id = (r ->> 'id')::uuid;
  assert o.gift = '{"wrap": true, "note": "Happy Eid!", "hide_price": true}'::jsonb, 'gift saved: ' || o.gift::text;
  assert (select count(*) from public.order_items where order_id = o.id and product_id is null and unit_price = 15) = 1, 'wrap line at the owner''s fee';
  assert o.total = o.subtotal + o.shipping - o.discount and o.subtotal = (select price from public.products where id = 'sirwal-late-night') + 15, 'fee in the total';
  assert (public.courier_order_json(o) -> 'gift') = '{"wrap": true, "hide_price": true}'::jsonb, 'courier sees gift flags, not the note';
  set role anon;

  -- no wrap: no extra line
  r := public.create_order('{"customer_name":"Gifter2","customer_phone":"0507770005","city":"Riyadh","short_address":"RRRD2929",
        "gift":{"wrap":false,"note":"Hi"},"items":[{"pid":"sirwal-late-night","qty":1,"size":"M"}]}');
  reset role;
  assert (select count(*) from public.order_items where order_id = (r ->> 'id')::uuid and product_id is null) = 0, 'no wrap, no line';
  -- owner switched gifts off: ignored
  update public.settings set value = value || '{"gift_on": false}' where key = 'public';
  set role anon;
  r := public.create_order('{"customer_name":"Gifter3","customer_phone":"0507770006","city":"Riyadh","short_address":"RRRD2929",
        "gift":{"wrap":true},"items":[{"pid":"sirwal-late-night","qty":1,"size":"M"}]}');
  reset role;
  assert (select gift from public.orders where id = (r ->> 'id')::uuid) is null, 'gift off';
  update public.settings set value = value - 'gift_on' where key = 'public';
end $$;

-- ---------------------------------------------------------------- welcome code: newsletter + first order only
set role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', false);
do $$
declare r jsonb; o jsonb;
begin
  r := public.subscribe('new.fan@example.com', 'ar', 'popup');
  assert r -> 'welcome' ->> 'code' = 'HELLO10' and (r -> 'welcome' ->> 'value')::numeric = 10, 'code handed out: ' || r::text;
  assert public.shop_extras() -> 'welcome' ->> 'kind' = 'percent' and not (public.shop_extras() -> 'welcome' ? 'code'), 'offer shown without the code';

  -- returning customer (has a delivered order): refused
  begin
    perform public.check_coupon('HELLO10', '0507770001', 400);
    raise exception 'should fail';
  exception when others then
    assert sqlerrm = 'coupon_first_order', 'first order only: ' || sqlerrm;
  end;
  -- brand-new mobile: preview ok, order ok
  assert (public.check_coupon('hello10', '0507779999', 400) ->> 'discount')::numeric = 40, 'new customer preview';
  o := public.create_order('{"customer_name":"New","customer_phone":"0507779999","city":"Riyadh","short_address":"RRRD2929",
        "coupon":"HELLO10","items":[{"pid":"sirwal-late-night","qty":1,"size":"M"}]}');
  assert (o ->> 'discount')::numeric > 0, 'first order discounted';
  -- an unpaid online order doesn't use up "first order"
  perform public.create_order('{"customer_name":"Online","customer_phone":"0507778888","city":"Riyadh","short_address":"RRRD2929",
        "payment_method":"online","items":[{"pid":"sirwal-late-night","qty":1,"size":"M"}]}');
  assert (public.check_coupon('HELLO10', '0507778888', 400) ->> 'discount')::numeric = 40, 'abandoned online order not counted';
end $$;

reset role;
update public.coupons set active = false where code = 'HELLO10';
set role anon;
do $$
begin
  assert public.subscribe('another.fan@example.com') -> 'welcome' = 'null'::jsonb or public.subscribe('another.fan@example.com') -> 'welcome' is null, 'no code when switched off';
  assert public.shop_extras() -> 'welcome' = 'null'::jsonb or public.shop_extras() -> 'welcome' is null, 'no offer when switched off';
  assert not has_function_privilege('anon', 'public.welcome_coupon()', 'execute'), 'welcome helper internal';
end $$;
reset role;
select 'extras tests passed' as ok;
