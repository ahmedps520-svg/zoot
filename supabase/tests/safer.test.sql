-- Limits on orders / sign-ups, and the size + stock checks of create_order.
\set ON_ERROR_STOP on
\set QUIET on

create function pg_temp.try_order(p_phone text, p_pid text default 'hoodie-05', p_size text default 'M', p_email text default null) returns text
language plpgsql as $$
begin
  perform public.create_order(jsonb_build_object('customer_name', 'Safe', 'customer_phone', p_phone, 'customer_email', p_email,
    'city', 'Riyadh', 'address', 'x', 'items', jsonb_build_array(jsonb_build_object('pid', p_pid, 'qty', 1, 'size', p_size))));
  return 'ok';
exception when others then
  return sqlerrm;
end $$;

set role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', false);

do $$
begin
  assert not has_table_privilege('anon', 'public.rate_hits', 'select'), 'limits table is private';
  assert not has_function_privilege('anon', 'public.rate_limit(text,text,int,interval)', 'execute'), 'rate_limit is internal';
  assert not has_function_privilege('anon', 'public.sender_ip()', 'execute'), 'sender_ip is internal';
end $$;

-- ---------------------------------------------------------------- one phone: 6 an hour, however it's written
do $$
begin
  for i in 1..6 loop
    assert pg_temp.try_order(case when i % 2 = 0 then '0508880001' else '+966 50 888 0001' end) = 'ok', 'order ' || i;
  end loop;
  assert pg_temp.try_order('0508880001') = 'too_many', 'the 7th order is refused';
  assert pg_temp.try_order('0508880002') = 'ok', 'other customers are not affected';
end $$;

-- ---------------------------------------------------------------- one email address
do $$
begin
  for i in 1..6 loop
    assert pg_temp.try_order('050888010' || i, 'hoodie-05', 'M', 'Flood@Example.com') = 'ok', 'order ' || i;
  end loop;
  assert pg_temp.try_order('0508880107', 'hoodie-05', 'M', 'flood@example.com') = 'too_many', 'same inbox, other phones';
end $$;

-- ---------------------------------------------------------------- one network: 40 an hour, x-client-ip can't be faked
do $$
begin
  for i in 1..40 loop
    perform set_config('request.headers', jsonb_build_object('cf-connecting-ip', '203.0.113.7', 'x-client-ip', '10.0.0.' || i)::text, false);
    assert pg_temp.try_order('05088810' || lpad(i::text, 2, '0')) = 'ok', 'order ' || i;
  end loop;
  assert pg_temp.try_order('0508881099') = 'too_many', 'the 41st order from one network';
  perform set_config('request.headers', '{"cf-connecting-ip":"203.0.113.8"}', false);
  assert pg_temp.try_order('0508881099') = 'ok', 'another network';
  perform set_config('request.headers', '{"cf-connecting-ip":"not an address"}', false);
  assert pg_temp.try_order('0508881098') = 'ok', 'an unreadable address never blocks an order';
end $$;

-- ---------------------------------------------------------------- made-up sizes
do $$
begin
  assert pg_temp.try_order('0508882001', 'hoodie-05', 'ZZ') = 'invalid_size:hoodie-05', 'unknown size';
  assert pg_temp.try_order('0508882001', 'hoodie-05', null) = 'invalid_size:hoodie-05', 'no size';
end $$;
reset role;
update public.products set stock = '{"S":2}' where id = 'hoodie-05';
set role anon;
do $$
begin
  assert pg_temp.try_order('0508882001', 'hoodie-05', 'M') = 'out_of_stock:hoodie-05:M', 'tracked, but no count for M';
  assert pg_temp.try_order('0508882001', 'hoodie-05', 'S') = 'ok', 'S is there';
end $$;
reset role;
update public.products set stock = null where id = 'hoodie-05';

-- ---------------------------------------------------------------- newsletter: 15 an hour per network, 100 welcome emails a day
do $$
declare r jsonb;
begin
  perform set_config('request.jwt.claims', '{"role":"service_role"}', false);
  for i in 1..15 loop
    -- IPv6: the same home, a new address every time
    perform set_config('request.headers', jsonb_build_object('x-client-ip', '2001:db8:1:2::' || i)::text, false);
    r := public.subscribe('flood' || i || '@example.com');
    assert (r ->> 'send_welcome')::boolean, 'welcome email ' || i;
  end loop;
  begin
    perform public.subscribe('flood16@example.com');
    raise exception 'should fail';
  exception when others then
    assert sqlerrm = 'too_many', sqlerrm;
  end;
  perform set_config('request.headers', '{"x-client-ip":"2001:db8:1:3::1"}', false);
  assert not (public.subscribe('flood1@example.com') ->> 'send_welcome')::boolean, 'already on the list: no second email';
  insert into public.email_log (to_email, template, subject, status) select 'x@example.com', 'welcome', 'x', 'sent' from generate_series(1, 100);
  r := public.subscribe('late@example.com');
  assert (r ->> 'is_new')::boolean and not (r ->> 'send_welcome')::boolean, 'signed up, without an email';
end $$;
select set_config('request.headers', '', false), set_config('request.jwt.claims', '', false) \g /dev/null

\echo safer selling tests passed
