begin;
-- Only fictional test credentials are permitted until SMTP and production review.
create function saddargo_private.pilot_signup_guard() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if coalesce(lower(new.email),'') !~ '^[a-z0-9._+-]+@example\.test$' then
  raise exception 'Pilot accounts require an example.test address';
 end if;
 if coalesce(new.raw_user_meta_data->>'phone','') !~ '^0{7,15}$' then
  raise exception 'Pilot accounts require a fictional all-zero phone';
 end if;
 return new;
end $$;
revoke all on function saddargo_private.pilot_signup_guard() from public,anon,authenticated;
create trigger saddargo_pilot_signup_guard before insert or update of email on auth.users for each row execute function saddargo_private.pilot_signup_guard();
commit;
