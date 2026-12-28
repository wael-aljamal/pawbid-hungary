-- 0004: every new or changed offer must state its cancellation and rescheduling terms.
-- Enforced by a trigger instead of a table constraint so offers created before this patch
-- (cancellation_terms is null) stay valid and can still be accepted, declined or withdrawn:
-- the trigger only checks rows whose cancellation_terms is inserted or changed.
create or replace function pawbid_offer_terms_guard() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' or new.cancellation_terms is distinct from old.cancellation_terms then
    if new.cancellation_terms is null or char_length(btrim(new.cancellation_terms)) < 10 or char_length(btrim(new.cancellation_terms)) > 300 then
      raise exception 'Cancellation and rescheduling terms are required (10 to 300 characters)' using errcode = '23514';
    end if;
    new.cancellation_terms := btrim(new.cancellation_terms);
  end if;
  return new;
end;
$$;
drop trigger if exists offers_terms_guard on offers;
create trigger offers_terms_guard before insert or update on offers for each row execute function pawbid_offer_terms_guard();
