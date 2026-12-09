-- ORION transport operations and emergency station workflow.
create table if not exists public.transport_operations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id),
  driver_id uuid references public.profiles(id),
  vehicle_id uuid references public.vehicles(id),
  name text not null,
  cargo_type text not null,
  cargo_description text,
  source_name text not null,
  source_latitude double precision not null,
  source_longitude double precision not null,
  source_location geography(Point,4326) generated always as (st_setsrid(st_makepoint(source_longitude, source_latitude), 4326)::geography) stored,
  destination_name text not null,
  destination_latitude double precision not null,
  destination_longitude double precision not null,
  destination_location geography(Point,4326) generated always as (st_setsrid(st_makepoint(destination_longitude, destination_latitude), 4326)::geography) stored,
  selected_route jsonb,
  status text not null default 'CREATED',
  priority text not null default 'Normal',
  notes text,
  scheduled_start timestamptz,
  actual_start timestamptz,
  expected_arrival timestamptz,
  actual_arrival timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists transport_operations_source_gix on public.transport_operations using gist(source_location);
create index if not exists transport_operations_destination_gix on public.transport_operations using gist(destination_location);
create index if not exists transport_operations_owner_status_idx on public.transport_operations(owner_id, status, created_at desc);

create table if not exists public.route_options (
  id uuid primary key default gen_random_uuid(),
  operation_id uuid not null references public.transport_operations(id) on delete cascade,
  route_key text not null,
  geometry geometry(LineString,4326),
  distance_km numeric not null,
  estimated_minutes integer not null,
  risk text not null,
  risk_reason text,
  recommended boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists route_options_geometry_gix on public.route_options using gist(geometry);

alter table public.obstacle_reports add column if not exists operation_id uuid references public.transport_operations(id);
alter table public.obstacle_reports add column if not exists required_response text;
alter table public.obstacle_reports add column if not exists gps_accuracy numeric;
alter table public.obstacle_reports add column if not exists emergency_escalation boolean not null default false;
alter table public.obstacle_reports add column if not exists reported_at timestamptz;

create table if not exists public.emergency_stations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  station_type text not null check (station_type in ('POLICE', 'FIRE')),
  latitude double precision not null,
  longitude double precision not null,
  location geography(Point,4326) generated always as (st_setsrid(st_makepoint(longitude, latitude), 4326)::geography) stored,
  phone text,
  district text,
  state text,
  operational_status text not null default 'operational',
  created_at timestamptz not null default now()
);
create index if not exists emergency_stations_location_gix on public.emergency_stations using gist(location);
create index if not exists emergency_stations_type_idx on public.emergency_stations(station_type, operational_status);

create table if not exists public.emergency_alerts (
  id uuid primary key default gen_random_uuid(),
  obstacle_id uuid not null references public.obstacle_reports(id) on delete cascade,
  police_station_id uuid references public.emergency_stations(id),
  fire_station_id uuid references public.emergency_stations(id),
  government_notified_at timestamptz,
  police_notified_at timestamptz,
  fire_notified_at timestamptz,
  police_acknowledged_at timestamptz,
  fire_acknowledged_at timestamptz,
  status text not null default 'created',
  created_at timestamptz not null default now()
);

create or replace function public.nearest_emergency_station(obstacle_latitude double precision, obstacle_longitude double precision, requested_type text)
returns table (station_id uuid, station_name text, distance_meters double precision, latitude double precision, longitude double precision, phone text)
language sql stable security invoker set search_path = public as $$
  select id, name, st_distance(location, st_setsrid(st_makepoint(obstacle_longitude, obstacle_latitude), 4326)::geography), latitude, longitude, phone
  from public.emergency_stations
  where station_type = requested_type and operational_status = 'operational'
  order by location <-> st_setsrid(st_makepoint(obstacle_longitude, obstacle_latitude), 4326)::geography
  limit 1;
$$;

alter table public.transport_operations enable row level security;
alter table public.route_options enable row level security;
alter table public.emergency_stations enable row level security;
alter table public.emergency_alerts enable row level security;
create policy "owners manage own transport operations" on public.transport_operations for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy "drivers read assigned transport operations" on public.transport_operations for select using (auth.uid() = driver_id);
create policy "owners read own routes" on public.route_options for select using (exists (select 1 from public.transport_operations t where t.id = operation_id and t.owner_id = auth.uid()));
create policy "drivers read assigned routes" on public.route_options for select using (exists (select 1 from public.transport_operations t where t.id = operation_id and t.driver_id = auth.uid()));
create policy "authenticated read emergency stations" on public.emergency_stations for select using (auth.role() = 'authenticated');
create policy "government manage emergency alerts" on public.emergency_alerts for all using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role::text in ('government', 'government_admin')));

alter publication supabase_realtime add table public.transport_operations;
alter publication supabase_realtime add table public.emergency_alerts;

create or replace function public.notify_obstacle_recipients()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.owner_id is not null then
    insert into public.notifications (recipient_id, recipient_role, type, title, message, severity, entity_id)
    select new.owner_id, 'owner'::public.user_role, 'obstacle_reported', 'New route obstacle',
      format('%s reported at %s, %s', new.type, round(new.latitude::numeric, 5), round(new.longitude::numeric, 5)),
      new.severity, new.id;
  end if;

  insert into public.notifications (recipient_id, recipient_role, type, title, message, severity, entity_id)
  select p.id, p.role, 'government_alert', 'Obstacle requires monitoring',
    format('%s reported at %s, %s', new.type, round(new.latitude::numeric, 5), round(new.longitude::numeric, 5)),
    new.severity, new.id
  from public.profiles p
  where p.role::text in ('government', 'government_admin');

  return new;
end;
$$;

drop trigger if exists obstacle_recipient_notifications on public.obstacle_reports;
create trigger obstacle_recipient_notifications
after insert on public.obstacle_reports
for each row execute function public.notify_obstacle_recipients();
