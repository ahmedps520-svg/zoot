#!/usr/bin/env bash
# Two shoppers order at the same instant (run by scripts/test-db.sh, on its database):
# only one gets the last piece, and bags listing the same pieces in opposite order don't block each other.
set -euo pipefail
DB=zooot_test
sql() { psql -qAt -v ON_ERROR_STOP=1 -d "$DB" -c "$1"; }
order() { # phone, items → "ok" or the error; holds the transaction open so the two really overlap
  psql -qAt -d "$DB" 2>&1 <<SQL | grep -oE 'ok|out_of_stock:[a-z0-9:-]+M|deadlock' | head -1
set role anon;
begin;
select 'ok' from (select public.create_order('{"customer_name":"Race","customer_phone":"$1","city":"Riyadh","address":"x","items":[$2]}')) s;
select pg_sleep(0.6);
commit;
SQL
}
A='{"pid":"hoodie-01","qty":1,"size":"M"}'
B='{"pid":"hoodie-02","qty":1,"size":"M"}'
race() { order "$1" "$2" > "$T/1" & order "$3" "$4" > "$T/2" & wait; sort "$T/1" "$T/2" | tr '\n' ' '; }
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT

sql "update products set stock = '{\"M\":1}' where id = 'hoodie-01'"
got=$(race 0508890001 "$A" 0508890002 "$A")
[ "$got" = "ok out_of_stock:hoodie-01:M " ] || { echo "last piece sold twice: $got"; exit 1; }
[ "$(sql "select stock ->> 'M' from products where id = 'hoodie-01'")" = 0 ] || { echo 'stock is wrong'; exit 1; }

sql "update products set stock = '{\"M\":5}' where id in ('hoodie-01', 'hoodie-02')"
got=$(race 0508890003 "$A,$B" 0508890004 "$B,$A")
[ "$got" = "ok ok " ] || { echo "opposite bags blocked each other: $got"; exit 1; }
[ "$(sql "select string_agg(stock ->> 'M', ',') from products where id in ('hoodie-01', 'hoodie-02')")" = 3,3 ] || { echo 'stock is wrong'; exit 1; }
sql "update products set stock = null where id in ('hoodie-01', 'hoodie-02')"
echo "last piece tests passed"
