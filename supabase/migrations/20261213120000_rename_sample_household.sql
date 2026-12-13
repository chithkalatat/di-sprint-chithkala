-- Only the original one-litre demo household on the fourth stop.
update public.households
set name = 'Patel'
where id = 'a0000000-0000-4000-8000-000000000004'
  and daily_litres = 1 and route_order = 4
  and name is distinct from 'Patel';
