-- SaddarGo: separate Supabase project ONLY, not existing XAMPP/Rahim & Sons.
-- No data or credentials from local databases are included.
begin;
create schema if not exists saddargo_private;
revoke all on schema saddargo_private from public, anon, authenticated;
create table saddargo_private.profiles (
 id uuid primary key references auth.users(id) on delete restrict,
 role text not null check(role in ('customer','partner')),
 display_name text not null check(length(display_name) between 1 and 80),
 phone text not null check(phone ~ '^\+?[0-9]{7,15}$'),
 area text not null check(length(area) between 1 and 100),
 created_at timestamptz not null default now()
);
create table saddargo_private.requests (
 id text primary key default ('SG-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,12))),
 customer_id uuid not null references saddargo_private.profiles(id),
 partner_id uuid references saddargo_private.profiles(id),
 area text not null check(length(area) between 1 and 100),
 market text not null check(length(market) between 1 and 100),
 items jsonb not null check(jsonb_typeof(items)='array' and jsonb_array_length(items) between 1 and 30),
 budget int not null check(budget between 1 and 100000),
 offered_fee int not null check(offered_fee between 1 and 100000),
 counter_fee int check(counter_fee between 1 and 100000),
 agreed_fee int check(agreed_fee between 1 and 100000),
 receipt_total int check(receipt_total between 1 and budget),
 receipt_note text not null default '' check(length(receipt_note)<=160),
 stage text not null default 'open' check(stage in ('open','offered','matched','shopping','purchased','enroute','delivered','cancelled')),
 delivery_pin text not null,
 pin_failures int not null default 0,
 pin_locked_until timestamptz,
 cash_received bool not null default false,
 rating int check(rating between 1 and 5),
 created_at timestamptz not null default now()
);
create index on saddargo_private.requests(customer_id,created_at);
create index on saddargo_private.requests(partner_id,created_at);
create index on saddargo_private.requests(stage);
create table saddargo_private.messages (
 id uuid primary key default gen_random_uuid(),
 request_id text not null references saddargo_private.requests(id) on delete cascade,
 sender_id uuid not null references saddargo_private.profiles(id),
 message text not null check(length(message) between 1 and 500),
 created_at timestamptz not null default now()
);
create index on saddargo_private.messages(request_id,created_at);
alter table saddargo_private.profiles enable row level security;
alter table saddargo_private.requests enable row level security;
alter table saddargo_private.messages enable row level security;
revoke all on all tables in schema saddargo_private from public, anon, authenticated;
-- Profiles are immutable for this pilot; account type is never trusted from requests.
create function public.sg_get_profile() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
 uid uuid := auth.uid();
 u auth.users%rowtype;
 p saddargo_private.profiles%rowtype;
 meta jsonb;
begin
 if uid is null then raise exception 'Sign in to continue' using errcode='42501';end if;
 select * into u from auth.users where id=uid;
 if not found or u.email_confirmed_at is null then raise exception 'Verify your email before continuing' using errcode='42501';end if;
 select * into p from saddargo_private.profiles where id=uid;
 if not found then
  meta:=u.raw_user_meta_data;
  if coalesce(meta->>'role','') not in ('customer','partner') or length(trim(coalesce(meta->>'name',''))) not between 1 and 80 or coalesce(meta->>'phone','') !~ '^\+?[0-9]{7,15}$' or length(trim(coalesce(meta->>'area',''))) not between 1 and 100 then
   raise exception 'Incomplete account profile' using errcode='22023';
  end if;
  insert into saddargo_private.profiles(id,role,display_name,phone,area) values(uid,meta->>'role',trim(meta->>'name'),meta->>'phone',trim(meta->>'area')) on conflict(id) do nothing;
  select * into p from saddargo_private.profiles where id=uid;
 end if;
 return jsonb_build_object('id',p.id,'name',p.display_name,'email',u.email,'phone',p.phone,'area',p.area,'role',p.role);
end $$;
-- Only the owner and assigned partner can see a request's messages. An open listing uses coarse area only.
create function public.sg_orders() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); role_name text; result jsonb;
begin
 role_name:=public.sg_get_profile()->>'role';
 select coalesce(jsonb_agg(jsonb_build_object(
  'id',r.id,'items',r.items,'area',r.area,'market',r.market,'budget',r.budget,
  'offeredFee',r.offered_fee,'counterFee',r.counter_fee,'agreedFee',r.agreed_fee,
  'receiptTotal',r.receipt_total,'receiptNote',r.receipt_note,'stage',r.stage,
  'pin',case when role_name='customer' then r.delivery_pin else '' end,
  'cashReceived',r.cash_received,'rating',r.rating,'createdAt',r.created_at,
  'messages',case when r.customer_id=uid or r.partner_id=uid then
    (select coalesce(jsonb_agg(jsonb_build_object('id',m.id,'sender',p.role,'text',m.message,'at',m.created_at) order by m.created_at,m.id),'[]'::jsonb)
     from saddargo_private.messages m join saddargo_private.profiles p on p.id=m.sender_id where m.request_id=r.id)
    else '[]'::jsonb end
 ) order by r.created_at desc,r.id),'[]'::jsonb) into result
 from saddargo_private.requests r where (role_name='customer' and r.customer_id=uid)
 or (role_name='partner' and (r.partner_id=uid or (r.stage='open' and r.partner_id is null)));
 return jsonb_build_object('orders',result);
end $$;
create function public.sg_action(payload jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); role_name text; a jsonb; v jsonb; t text; rid text; o saddargo_private.requests%rowtype; item jsonb; amount int; fee int; n int;
begin
 role_name:=public.sg_get_profile()->>'role';
 a:=payload->'action';t:=a->>'type';
 if t is null or jsonb_typeof(a)!='object' then raise exception 'Invalid action' using errcode='22023';end if;
 if (role_name='customer' and t not in ('create','accept','cancel','rate','chat')) or (role_name='partner' and t not in ('offer','shop','receipt','travel','deliver','chat')) then
  raise exception 'Action not available for your account' using errcode='42501';
 end if;
 if t='create' then
  v:=a->'input';
  if coalesce(jsonb_typeof(v->'items'),'')!='array' or length(trim(coalesce(v->>'area',''))) not between 1 and 100 or length(trim(coalesce(v->>'market',''))) not between 1 and 100 or jsonb_typeof(v->'budget') is distinct from 'number' or jsonb_typeof(v->'offeredFee') is distinct from 'number' then raise exception 'Invalid shopping request' using errcode='22023';end if;
  if jsonb_array_length(v->'items') not between 1 and 30 then raise exception 'Add between 1 and 30 items' using errcode='22023';end if;
  for item in select value from jsonb_array_elements(v->'items') loop
   if length(trim(coalesce(item->>'name',''))) not between 1 and 100 or length(trim(coalesce(item->>'quantity',''))) not between 1 and 40 then raise exception 'Invalid item or quantity' using errcode='22023';end if;
  end loop;
  if (select count(*) from saddargo_private.requests where customer_id=uid and stage not in ('delivered','cancelled'))>=10 then raise exception 'Too many active requests' using errcode='22023';end if;
  insert into saddargo_private.requests(customer_id,area,market,items,budget,offered_fee,delivery_pin)
  values(uid,trim(v->>'area'),trim(v->>'market'),v->'items',(v->>'budget')::int,(v->>'offeredFee')::int,lpad((floor(random()*9000)+1000)::int::text,4,'0')) returning id into rid;
 else
  rid:=payload->>'id';select * into o from saddargo_private.requests where id=rid for update;
  if not found then raise exception 'Request not found' using errcode='42501';end if;
  if (role_name='customer' and o.customer_id!=uid) or (role_name='partner' and not(coalesce(o.partner_id=uid,false) or (t='offer' and o.stage='open' and o.partner_id is null))) then
   raise exception 'Request not available for your account' using errcode='42501';
  end if;
  case t
  when 'offer' then
    if o.stage not in ('open','offered') or jsonb_typeof(a->'fee') is distinct from 'number' then raise exception 'Invalid offer' using errcode='22023';end if;
    fee:=(a->>'fee')::int;update saddargo_private.requests set partner_id=uid,counter_fee=fee,stage='offered' where id=rid;
  when 'accept' then
    if o.stage!='offered' or o.partner_id is null then raise exception 'No offer to accept' using errcode='22023';end if;
    update saddargo_private.requests set agreed_fee=o.counter_fee,stage='matched' where id=rid;
  when 'cancel' then
    if o.stage not in ('open','offered') then raise exception 'Cannot cancel now' using errcode='22023';end if;
    update saddargo_private.requests set stage='cancelled' where id=rid;
  when 'shop' then
    if o.stage!='matched' then raise exception 'Invalid stage' using errcode='22023';end if;
    update saddargo_private.requests set stage='shopping' where id=rid;
  when 'receipt' then
    if o.stage!='shopping' or jsonb_typeof(a->'amount') is distinct from 'number' or length(trim(coalesce(a->>'detail',''))) not between 1 and 160 then raise exception 'Invalid receipt' using errcode='22023';end if;
    amount:=(a->>'amount')::int;update saddargo_private.requests set receipt_total=amount,receipt_note=trim(a->>'detail'),stage='purchased' where id=rid;
  when 'travel' then
    if o.stage!='purchased' then raise exception 'Invalid stage' using errcode='22023';end if;
    update saddargo_private.requests set stage='enroute' where id=rid;
  when 'deliver' then
    if o.stage!='enroute' or (a->'cashReceived') is distinct from 'true'::jsonb then raise exception 'Confirm full cash at handover first' using errcode='22023';end if;
    if o.pin_locked_until is not null and o.pin_locked_until>now() then return jsonb_build_object('error','Too many PIN attempts. Wait 15 minutes.');end if;
    if coalesce(a->>'pin','')!=o.delivery_pin then
      n:=case when o.pin_locked_until is not null then 1 else o.pin_failures+1 end;
      update saddargo_private.requests set pin_failures=n,pin_locked_until=case when n>=5 then now()+interval '15 minutes' else null end where id=rid;
      return jsonb_build_object('error','Incorrect delivery PIN.');
    end if;
    update saddargo_private.requests set cash_received=true,stage='delivered',pin_failures=0,pin_locked_until=null where id=rid;
  when 'rate' then
    if o.stage!='delivered' or jsonb_typeof(a->'rating') is distinct from 'number' then raise exception 'Invalid rating' using errcode='22023';end if;
    update saddargo_private.requests set rating=(a->>'rating')::int where id=rid;
  when 'chat' then
    if o.stage not in ('matched','shopping','purchased','enroute') or length(trim(coalesce(a->>'text',''))) not between 1 and 500 then raise exception 'Invalid message' using errcode='22023';end if;
    if (select count(*) from saddargo_private.messages where request_id=rid and sender_id=uid and created_at>now()-interval '1 minute')>=15 then return jsonb_build_object('error','Please wait before sending more messages.');end if;
    insert into saddargo_private.messages(request_id,sender_id,message) values(rid,uid,trim(a->>'text'));
  else raise exception 'Unknown action' using errcode='22023';
  end case;
 end if;
 return public.sg_orders()||jsonb_build_object('orderId',rid);
end $$;
revoke all on function public.sg_get_profile(),public.sg_orders(),public.sg_action(jsonb) from public,anon,authenticated;
grant execute on function public.sg_get_profile(),public.sg_orders(),public.sg_action(jsonb) to authenticated;
commit;
