#!/bin/bash
# PawBid hosted two-account end-to-end flow.
#
# Runs against the hosted Supabase schema (docs/schema.sql) on a local PostgreSQL
# with a minimal auth shim: roles anon and authenticated, schema auth, auth.users
# and auth.uid() reading request.jwt.claim.sub, which is what Supabase provides.
#
# Usage:
#   bash tests/hosted_e2e_flow.sh              create scratch DB pawbid_e2e_hosted, load docs/schema.sql, run the flow
#   bash tests/hosted_e2e_flow.sh --keep-db    reuse the scratch DB if it already exists (skip create and schema load)
#   PSQL="psql -U postgres" bash tests/hosted_e2e_flow.sh   use another superuser psql command
#
# The flow: owner posts a walking request in Budapest; a center account holding a
# center profile and a linked walker profile is notified once per matching profile;
# the center account offers as its walker; the owner declines; the provider
# resubmits the same offer row; the owner accepts; the provider confirms; the owner
# completes; both sides review once; a third party, a duplicate review and an offer
# after completion are refused.
set -u
DB=${DB:-pawbid_e2e_hosted}
PSQL=${PSQL:-sudo -u postgres psql}
ROOT=$(cd "$(dirname "$0")/.." && pwd)
PASS=0; FAIL=0
ok(){ if [ "$1" = "$2" ]; then PASS=$((PASS+1)); else FAIL=$((FAIL+1)); echo "FAIL: $3 (got '$1', want '$2')"; fi }
has(){ if echo "$1" | grep -q "$2"; then PASS=$((PASS+1)); else FAIL=$((FAIL+1)); echo "FAIL: $3 (output: $1)"; fi }
q(){ $PSQL -d "$DB" -At -v ON_ERROR_STOP=0 -c "$1" 2>&1; }
as(){ local uid=$1; shift; $PSQL -d "$DB" -q -At -v ON_ERROR_STOP=0 <<SQL 2>&1
begin;
set local role authenticated;
set local request.jwt.claim.sub='$uid';
$1;
commit;
SQL
}

if [ "${1:-}" != "--keep-db" ]; then
  $PSQL -q -c "drop database if exists $DB with (force)" >/dev/null 2>&1
  $PSQL -q -c "create database $DB" >/dev/null 2>&1 || { echo "Could not create database $DB"; exit 2; }
  $PSQL -d "$DB" -q -v ON_ERROR_STOP=1 <<'SQL' >/dev/null 2>&1 || { echo "Auth shim failed"; exit 2; }
do $$ begin
  if not exists (select 1 from pg_roles where rolname='anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if;
end $$;
grant usage on schema public to anon, authenticated;
create schema if not exists auth;
grant usage on schema auth to anon, authenticated;
create table if not exists auth.users(id uuid primary key, email text);
create or replace function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant execute on function auth.uid() to anon, authenticated;
SQL
  $PSQL -d "$DB" -q -v ON_ERROR_STOP=1 -f "$ROOT/docs/schema.sql" >/dev/null 2>&1 || { echo "docs/schema.sql failed on $DB"; exit 2; }
fi

OWNER=11111111-1111-4111-8111-111111111111
CENTER=22222222-2222-4222-8222-222222222222
VET=33333333-3333-4333-8333-333333333333
GROOMER=44444444-4444-4444-8444-444444444444
REQ=aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa
for u in $OWNER $CENTER $VET $GROOMER; do q "insert into auth.users(id,email) values ('$u','$u@example.test') on conflict do nothing" >/dev/null; done
# Complete profiles: owner Budapest; account CENTER holds center + walker in Budapest; vet in Debrecen; groomer in Budapest.
q "insert into public.profiles(user_id,profile_type,display_name,country_code,city_name,region,languages,services,about,pet_name,pet_type,pet_age_years,pet_weight_kg,pet_temperament) values ('$OWNER','owner','Wael','HU','Budapest','Budapest','{English}','{walking}','Loving owner of a friendly dog in Budapest.','Mokka','dog',4,14,'Calm')" | grep -i error
q "insert into public.profiles(user_id,profile_type,display_name,country_code,city_name,region,languages,services,about,experience_years) values ('$CENTER','center','Paw Center','HU','Budapest','Budapest','{English}','{grooming,vaccination}','Neighborhood pet center with vets and walkers in Budapest.',8)" | grep -i error
q "insert into public.profiles(user_id,profile_type,display_name,country_code,city_name,region,languages,services,about,experience_years) values ('$CENTER','walker','Paw Center Walker','HU','Budapest','Budapest','{English}','{walking}','Dog walker working with the Paw Center team in Budapest.',3)" | grep -i error
q "insert into public.profiles(user_id,profile_type,display_name,country_code,city_name,region,languages,services,about,experience_years) values ('$VET','vet','Dr Debrecen','HU','Debrecen','Hajdú-Bihar','{English}','{vaccination}','Veterinarian in Debrecen offering home vaccination visits.',6)" | grep -i error
q "insert into public.profiles(user_id,profile_type,display_name,country_code,city_name,region,languages,services,about,experience_years) values ('$GROOMER','groomer','Soft Paws','HU','Budapest','Budapest','{English}','{grooming}','Gentle groomer for cats and dogs in Budapest.',5)" | grep -i error
ok "$(q "select count(*) from public.profiles where minimum_complete and user_id='$CENTER'")" "2" "center account has two complete profiles"
ok "$(q "select center_profile_id is null from public.profiles where user_id='$CENTER' and profile_type='center'")" "t" "center profile is not linked to a center"
# Owner posts a walking request in Budapest.
out=$(as $OWNER "insert into public.requests(id,owner_profile_id,owner_user_id,owner_name,pet_name,pet_type,service,title,details,country_code,city_name,region,location_type,budget_min_ft,budget_max_ft,currency) values ('$REQ',(select id from public.profiles where user_id='$OWNER' and profile_type='owner'),'$OWNER','Wael','Mokka','dog','walking','Daily walk for Mokka','Need a daily walk for Mokka in Budapest.','HU','Budapest','Budapest','home',3000,6000,'HUF')")
ok "$(echo "$out" | grep -ci error)" "0" "owner request insert"
# Notifications: center account gets one row per matching profile (center + walker); vet in Debrecen, groomer and owner get none.
ok "$(q "select count(*) from public.notifications where request_id='$REQ' and user_id='$CENTER'")" "2" "center account notified once per matching profile"
ok "$(q "select string_agg(profile_type, ',' order by profile_type) from public.notifications where request_id='$REQ' and user_id='$CENTER'")" "center,walker" "notifications tagged center and walker"
ok "$(q "select count(*) from public.notifications where request_id='$REQ' and user_id in ('$VET','$GROOMER','$OWNER')")" "0" "no notification for wrong city, wrong role or owner"
# Notification center RPCs.
ok "$(as $CENTER "select count(*) from public.my_notifications()" | tail -1)" "2" "my_notifications returns the two rows to the center account"
ok "$(as $GROOMER "select count(*) from public.my_notifications()" | tail -1)" "0" "groomer has no notifications"
ok "$(as $OWNER "select count(*) from public.my_notifications()" | tail -1)" "0" "owner has no notifications"
as $CENTER "select public.mark_notifications_read()" >/dev/null
ok "$(q "select count(*) from public.notifications where request_id='$REQ' and user_id='$CENTER' and read_at is not null")" "2" "mark_notifications_read sets read_at"
out=$(as $GROOMER "update public.notifications set read_at = now() where request_id='$REQ'")
ok "$(q "select count(*) from public.notifications where request_id='$REQ' and user_id='$CENTER' and read_at is null")" "0" "other users cannot change center notifications"
# Center account offers as its walker profile.
out=$(as $CENTER "select profile_type || '|' || provider_name || '|' || status || '|' || id from public.submit_offer_as('$REQ',4000,0,0,500,'Weekdays after 4pm','Full walk included.','','Free cancellation up to 12 hours before.','walker')" | tail -1)
ok "$(echo "$out" | cut -d'|' -f1-3)" "walker|Paw Center Walker|submitted" "offer sent as chosen walker profile"
OFFER=$(echo "$out" | cut -d'|' -f4)
# Owner declines.
ok "$(as $OWNER "select status from public.decline_offer('$OFFER')" | tail -1)" "declined" "owner declines offer"
# Provider resubmits: same offer row reopened, no duplicate.
out=$(as $CENTER "select profile_type || '|' || status || '|' || id || '|' || base_ft from public.submit_offer_as('$REQ',3800,0,0,500,'Weekdays after 4pm','Full walk included.','','Free cancellation up to 12 hours before.','walker')" | tail -1)
ok "$(echo "$out" | cut -d'|' -f1-3)" "walker|submitted|$OFFER" "resubmit reopens same offer"
ok "$(q "select count(*) from public.offers where request_id='$REQ' and provider_user_id='$CENTER'")" "1" "resubmit leaves one offer"
ok "$(q "select base_ft from public.offers where id='$OFFER'")" "3800" "resubmitted price saved"
# Another provider (vet) also offers; owner accepts the walker offer.
out=$(as $VET "select id from public.submit_offer_as('$REQ',2500,0,0,0,'Tomorrow','Home visit included.','','Free cancellation up to 24 hours before.','vet')" | tail -1)
ok "$(echo "$out" | grep -cE '^[0-9a-f-]{36}$')" "1" "second provider offer created"
BOOK=$(as $OWNER "select id from public.accept_offer('$REQ','$OFFER')" | tail -1)
ok "$(echo "$BOOK" | grep -cE '^[0-9a-f-]{36}$')" "1" "accept_offer creates booking"
ok "$(q "select status || '|' || accepted_offer_id from public.requests where id='$REQ'")" "accepted|$OFFER" "request accepted with chosen offer"
ok "$(q "select status from public.bookings where id='$BOOK'")" "pending_confirmation" "booking starts pending_confirmation"
ok "$(q "select string_agg(status, ',' order by status) from public.offers where request_id='$REQ'")" "accepted,declined" "other offer declined on accept"
ok "$(q "select accepted_total_ft from public.bookings where id='$BOOK'")" "4300" "booking total includes travel"
ok "$(as $CENTER "select count(*) from public.my_notifications()" | tail -1)" "0" "notifications hide once request is no longer open"
# Only the provider can confirm; only the owner can complete.
has "$(as $OWNER "select public.confirm_booking('$BOOK')")" "Only the provider can confirm" "owner cannot confirm booking"
ok "$(as $CENTER "select status from public.confirm_booking('$BOOK')" | tail -1)" "confirmed" "provider confirms booking"
has "$(as $CENTER "select public.complete_booking('$BOOK')")" "Only the owner can mark a booking completed" "provider cannot complete booking"
ok "$(as $OWNER "select status from public.complete_booking('$BOOK')" | tail -1)" "completed" "owner completes booking"
ok "$(q "select status from public.requests where id='$REQ'")" "completed" "request completed with the booking"
# Both sides review once; a duplicate and a third party are refused.
out=$(as $OWNER "insert into public.reviews(booking_id,reviewer_name,provider_name,rating,title,body) values ('$BOOK','Wael','Paw Center Walker',5,'Calm and punctual','Mokka came home relaxed and the walk updates were clear.') returning booking_id")
ok "$(echo "$out" | grep -cE '^[0-9a-f-]{36}$')" "1" "owner review saved"
out=$(as $CENTER "insert into public.reviews(booking_id,reviewer_name,provider_name,rating,title,body) values ('$BOOK','Paw Center Walker','Wael',5,'Clear instructions','Wael shared the routine clearly and was easy to coordinate with.') returning booking_id")
ok "$(echo "$out" | grep -cE '^[0-9a-f-]{36}$')" "1" "provider review saved"
has "$(as $OWNER "insert into public.reviews(booking_id,reviewer_name,provider_name,rating,title,body) values ('$BOOK','Wael','x',4,'Second review','Trying to review the same booking twice here.')")" "reviews_one_per_booking_reviewer\|duplicate key" "second review by same user refused"
out=$(as $GROOMER "insert into public.reviews(booking_id,reviewer_name,provider_name,rating,title,body) values ('$BOOK','Soft Paws','x',5,'Not involved','This account was not part of the booking.')")
has "$out" "Booking not found\|Only booking participants can review" "third party review refused"
ok "$(q "select count(*) from public.reviews where booking_id='$BOOK'")" "2" "only the two participants reviewed"
# After completion the request is closed, so no new offers.
has "$(as $CENTER "select public.submit_offer_as('$REQ',1000,0,0,0,'Now','Changed offer after completion.','','Free cancellation up to 12 hours before.','walker')")" "no longer open" "offer on completed request refused"
echo "DB=$DB PASS=$PASS FAIL=$FAIL"
exit $FAIL
