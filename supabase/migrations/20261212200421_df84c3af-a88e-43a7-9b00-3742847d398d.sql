-- Roles
create type public.app_role as enum ('owner', 'staff', 'household');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create policy "Read own roles, owner reads all" on public.user_roles for select to authenticated
  using (user_id = auth.uid() or public.has_role(auth.uid(), 'owner'));

create or replace function public.ist_today()
returns date language sql stable set search_path = public as $$
  select (now() at time zone 'Asia/Kolkata')::date
$$;

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end; $$;

-- Settings (single row)
create table public.app_settings (
  id boolean primary key default true check (id),
  price_per_litre numeric(8,2) not null default 56 check (price_per_litre > 0),
  route_name text not null default 'Vijayanagar Morning Route',
  updated_at timestamptz not null default now()
);
grant select on public.app_settings to authenticated;
grant all on public.app_settings to service_role;
alter table public.app_settings enable row level security;
create policy "Signed-in users read settings" on public.app_settings for select to authenticated using (true);
insert into public.app_settings (id, price_per_litre, route_name) values (true, 56, 'Vijayanagar Morning Route');

-- Households
create table public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  address text not null default '',
  daily_litres numeric(5,2) not null check (daily_litres > 0 and daily_litres <= 50),
  route_order integer not null default 0,
  active boolean not null default true,
  user_id uuid unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index households_route_order_idx on public.households (route_order, name);
grant select, insert, update on public.households to authenticated;
grant all on public.households to service_role;
alter table public.households enable row level security;
create policy "Owner and staff read all households, household reads own" on public.households for select to authenticated
  using (public.has_role(auth.uid(), 'owner') or public.has_role(auth.uid(), 'staff') or user_id = auth.uid());
create policy "Owner adds households" on public.households for insert to authenticated
  with check (public.has_role(auth.uid(), 'owner'));
create policy "Owner edits households" on public.households for update to authenticated
  using (public.has_role(auth.uid(), 'owner')) with check (public.has_role(auth.uid(), 'owner'));
create trigger households_set_updated_at before update on public.households
  for each row execute function public.set_updated_at();

create or replace function public.owns_household(_household_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.households where id = _household_id and user_id = auth.uid())
$$;

-- Deliveries: one row per household per day; only status 'delivered' is charged
create table public.deliveries (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  delivery_date date not null,
  litres numeric(5,2) not null check (litres > 0),
  price_per_litre numeric(8,2) not null check (price_per_litre > 0),
  status text not null default 'delivered' check (status in ('delivered', 'undone')),
  delivered_by uuid,
  delivered_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (household_id, delivery_date)
);
create index deliveries_date_idx on public.deliveries (delivery_date);
grant select on public.deliveries to authenticated;
grant all on public.deliveries to service_role;
alter table public.deliveries enable row level security;
create policy "Owner and staff read all deliveries, household reads own" on public.deliveries for select to authenticated
  using (public.has_role(auth.uid(), 'owner') or public.has_role(auth.uid(), 'staff') or public.owns_household(household_id));

-- Pauses
create table public.pauses (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  start_date date not null,
  end_date date not null,
  cancelled_at timestamptz,
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date >= start_date)
);
create index pauses_household_idx on public.pauses (household_id, start_date);
create index pauses_dates_idx on public.pauses (start_date, end_date);
grant select on public.pauses to authenticated;
grant all on public.pauses to service_role;
alter table public.pauses enable row level security;
create policy "Owner and staff read all pauses, household reads own" on public.pauses for select to authenticated
  using (public.has_role(auth.uid(), 'owner') or public.has_role(auth.uid(), 'staff') or public.owns_household(household_id));

-- Sample data (this month, Indian time)
insert into public.households (id, name, address, daily_litres, route_order, created_at) values
  ('a0000000-0000-4000-8000-000000000001', 'Sharma', '12, 1st Main, Vijayanagar 1st Stage', 1,   1, date_trunc('month', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata'),
  ('a0000000-0000-4000-8000-000000000002', 'Rao',    '27, 2nd Cross, Vijayanagar 1st Stage', 0.5, 2, date_trunc('month', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata'),
  ('a0000000-0000-4000-8000-000000000003', 'Iyer',   '5, Temple Road, Vijayanagar 2nd Stage', 2,   3, date_trunc('month', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata'),
  ('a0000000-0000-4000-8000-000000000004', 'Khan',   '41, 4th Main, Vijayanagar 2nd Stage', 1,   4, date_trunc('month', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata'),
  ('a0000000-0000-4000-8000-000000000005', 'Gowda',  '8, Kalidasa Road, Vijayanagar 2nd Stage', 1.5, 5, date_trunc('month', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata'),
  ('a0000000-0000-4000-8000-000000000006', 'Thomas', '19, 6th Cross, Vijayanagar 3rd Stage', 0.5, 6, date_trunc('month', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata'),
  ('a0000000-0000-4000-8000-000000000007', 'Bhat',   '33, Hebbal Main Road, Vijayanagar 3rd Stage', 1,   7, date_trunc('month', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata'),
  ('a0000000-0000-4000-8000-000000000008', 'Reddy',  '2, Ring Road Layout, Vijayanagar 4th Stage', 2,   8, date_trunc('month', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata');

insert into public.pauses (household_id, start_date, end_date) values
  ('a0000000-0000-4000-8000-000000000004', date_trunc('month', public.ist_today())::date + 4,  date_trunc('month', public.ist_today())::date + 8),
  ('a0000000-0000-4000-8000-000000000008', date_trunc('month', public.ist_today())::date + 19, date_trunc('month', public.ist_today())::date + 21);

insert into public.deliveries (household_id, delivery_date, litres, price_per_litre, status, delivered_at)
select h.id, d::date, h.daily_litres, 56, 'delivered', (d::date + time '06:30') at time zone 'Asia/Kolkata'
from public.households h
cross join generate_series(date_trunc('month', public.ist_today())::date, public.ist_today() - 1, interval '1 day') d
where not exists (
  select 1 from public.pauses p
  where p.household_id = h.id and p.cancelled_at is null and d::date between p.start_date and p.end_date
);

-- Actions
create or replace function public.mark_delivered(_household_id uuid)
returns public.deliveries language plpgsql security definer set search_path = public as $$
declare
  v_today date := public.ist_today();
  v_h public.households;
  v_price numeric;
  v_row public.deliveries;
begin
  if not (public.has_role(auth.uid(), 'owner') or public.has_role(auth.uid(), 'staff')) then
    raise exception 'Only delivery staff or the owner can mark deliveries' using errcode = '42501';
  end if;
  select * into v_h from public.households where id = _household_id;
  if not found or not v_h.active then
    raise exception 'This household is not active';
  end if;
  if exists (select 1 from public.pauses p where p.household_id = _household_id and p.cancelled_at is null
             and v_today between p.start_date and p.end_date) then
    raise exception 'This household has paused deliveries today';
  end if;
  select price_per_litre into v_price from public.app_settings;
  insert into public.deliveries (household_id, delivery_date, litres, price_per_litre, status, delivered_by, delivered_at)
  values (_household_id, v_today, v_h.daily_litres, v_price, 'delivered', auth.uid(), now())
  on conflict (household_id, delivery_date) do update
    set status = 'delivered', litres = excluded.litres, price_per_litre = excluded.price_per_litre,
        delivered_by = excluded.delivered_by, delivered_at = now(), updated_at = now()
    where deliveries.status = 'undone';
  select * into v_row from public.deliveries where household_id = _household_id and delivery_date = v_today;
  return v_row;
end; $$;

create or replace function public.undo_delivery(_household_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not (public.has_role(auth.uid(), 'owner') or public.has_role(auth.uid(), 'staff')) then
    raise exception 'Only delivery staff or the owner can undo deliveries' using errcode = '42501';
  end if;
  update public.deliveries set status = 'undone', updated_at = now()
  where household_id = _household_id and delivery_date = public.ist_today() and status = 'delivered';
end; $$;

create or replace function public.create_pause(_household_id uuid, _start date, _end date)
returns public.pauses language plpgsql security definer set search_path = public as $$
declare
  v_today date := public.ist_today();
  v_delivered date;
  v_row public.pauses;
begin
  if not (public.has_role(auth.uid(), 'owner') or public.owns_household(_household_id)) then
    raise exception 'You cannot pause deliveries for this household' using errcode = '42501';
  end if;
  if _start is null or _end is null then raise exception 'Choose a start and end date'; end if;
  if _end < _start then raise exception 'The end date must be on or after the start date'; end if;
  if _start < v_today then raise exception 'A pause cannot start in the past'; end if;
  if exists (select 1 from public.pauses p where p.household_id = _household_id and p.cancelled_at is null
             and p.start_date <= _end and p.end_date >= _start) then
    raise exception 'These dates overlap a pause you already have';
  end if;
  select min(delivery_date) into v_delivered from public.deliveries d
  where d.household_id = _household_id and d.status = 'delivered' and d.delivery_date between _start and _end;
  if v_delivered is not null then
    raise exception 'Milk was already delivered on %. Start the pause from the next day.', to_char(v_delivered, 'DD Mon');
  end if;
  insert into public.pauses (household_id, start_date, end_date, created_by)
  values (_household_id, _start, _end, auth.uid()) returning * into v_row;
  return v_row;
end; $$;

-- Cancels an upcoming pause, or ends a running pause so deliveries resume today
create or replace function public.end_pause(_pause_id uuid)
returns public.pauses language plpgsql security definer set search_path = public as $$
declare
  v_today date := public.ist_today();
  v_row public.pauses;
begin
  select * into v_row from public.pauses where id = _pause_id;
  if not found then raise exception 'Pause not found'; end if;
  if not (public.has_role(auth.uid(), 'owner') or public.owns_household(v_row.household_id)) then
    raise exception 'You cannot change this pause' using errcode = '42501';
  end if;
  if v_row.cancelled_at is not null or v_row.end_date < v_today then
    raise exception 'This pause has already ended';
  end if;
  if v_row.start_date >= v_today then
    update public.pauses set cancelled_at = now(), updated_at = now() where id = _pause_id returning * into v_row;
  else
    update public.pauses set end_date = v_today - 1, updated_at = now() where id = _pause_id returning * into v_row;
  end if;
  return v_row;
end; $$;

-- Bills come only from confirmed deliveries; runs with the caller's access
create or replace function public.monthly_billing(_month date)
returns table (
  household_id uuid, household_name text, daily_litres numeric, active boolean, has_login boolean,
  delivered_days integer, delivered_litres numeric, amount numeric, paused_days integer
) language sql stable security invoker set search_path = public as $$
  with b as (
    select date_trunc('month', _month)::date as s, (date_trunc('month', _month) + interval '1 month')::date as e
  )
  select h.id, h.name, h.daily_litres, h.active, h.user_id is not null,
         coalesce(d.days, 0)::integer, coalesce(d.litres, 0)::numeric, coalesce(d.amount, 0)::numeric,
         coalesce(p.days, 0)::integer
  from public.households h
  cross join b
  left join lateral (
    select count(*) as days, sum(x.litres) as litres, sum(round(x.litres * x.price_per_litre, 2)) as amount
    from public.deliveries x
    where x.household_id = h.id and x.status = 'delivered' and x.delivery_date >= b.s and x.delivery_date < b.e
  ) d on true
  left join lateral (
    select sum(least(y.end_date, b.e - 1) - greatest(y.start_date, b.s) + 1) as days
    from public.pauses y
    where y.household_id = h.id and y.cancelled_at is null and y.start_date < b.e and y.end_date >= b.s
  ) p on true
  order by h.route_order, h.name
$$;

-- Lock down who can run the functions
do $$
begin
  if exists (select 1 from pg_policies where roles && array['public', 'anon']::name[] and concat(qual, ' ', with_check) ~ '(^|[^A-Za-z0-9_.]|public\.)has_role\(') then
    raise exception 'a policy that calls has_role still applies to anon: add to authenticated before this revoke';
  end if;
end $$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;
revoke execute on function public.owns_household(uuid) from public, anon;
grant execute on function public.owns_household(uuid) to authenticated, service_role;
revoke execute on function public.mark_delivered(uuid) from public, anon;
grant execute on function public.mark_delivered(uuid) to authenticated;
revoke execute on function public.undo_delivery(uuid) from public, anon;
grant execute on function public.undo_delivery(uuid) to authenticated;
revoke execute on function public.create_pause(uuid, date, date) from public, anon;
grant execute on function public.create_pause(uuid, date, date) to authenticated;
revoke execute on function public.end_pause(uuid) from public, anon;
grant execute on function public.end_pause(uuid) to authenticated;
revoke execute on function public.monthly_billing(date) from public, anon;
grant execute on function public.monthly_billing(date) to authenticated, service_role;

-- Live updates
alter publication supabase_realtime add table public.households, public.deliveries, public.pauses;