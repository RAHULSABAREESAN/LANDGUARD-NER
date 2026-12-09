create extension if not exists postgis;

create type public.user_role as enum ('driver', 'transport_owner', 'government_admin');
create type public.accessibility_status as enum ('open', 'partially_accessible', 'high_risk', 'blocked', 'unknown');

create table public.profiles (id uuid primary key references auth.users(id) on delete cascade, full_name text not null, email text, role public.user_role not null, phone text, created_at timestamptz default now(), updated_at timestamptz default now());
create table public.vehicles (id uuid primary key default gen_random_uuid(), registration_number text unique not null, vehicle_type text not null, capacity numeric default 0, owner_id uuid references public.profiles(id), driver_id uuid references public.profiles(id), status text not null default 'available', latitude double precision, longitude double precision, last_seen timestamptz);
create table public.shipments (id uuid primary key default gen_random_uuid(), owner_id uuid references public.profiles(id), driver_id uuid references public.profiles(id), vehicle_id uuid references public.vehicles(id), supply_type text not null, quantity numeric default 0, source_name text not null, destination_name text not null, source_location geography(Point,4326), destination_location geography(Point,4326), priority text not null default 'normal', priority_score integer not null default 0, status text not null default 'assigned', created_at timestamptz default now(), expected_delivery timestamptz, actual_delivery timestamptz);
create table public.trips (id uuid primary key default gen_random_uuid(), shipment_id uuid references public.shipments(id), status text not null default 'planned', started_at timestamptz, completed_at timestamptz, current_risk_score integer default 0);
create table public.vehicle_locations (id uuid primary key default gen_random_uuid(), vehicle_id uuid references public.vehicles(id) on delete cascade, location geography(Point,4326) not null, speed numeric, heading numeric, recorded_at timestamptz default now());
create index vehicle_location_gix on public.vehicle_locations using gist(location);
create table public.districts (id uuid primary key default gen_random_uuid(), name text not null, state text not null, boundary geometry(MultiPolygon,4326));
create table public.road_segments (id uuid primary key default gen_random_uuid(), road_name text not null, district_id uuid references public.districts(id), geometry geometry(LineString,4326), road_type text, accessibility_status public.accessibility_status default 'unknown', current_risk_score integer default 0, last_updated timestamptz default now());
create index road_segments_gix on public.road_segments using gist(geometry);
create table public.road_reports (id uuid primary key default gen_random_uuid(), reporter_id uuid references public.profiles(id), issue_type text not null, location geography(Point,4326), severity text not null, description text, photo_path text, created_at timestamptz default now(), status text default 'submitted');
create table public.weather_observations (id uuid primary key default gen_random_uuid(), latitude double precision not null, longitude double precision not null, rainfall numeric default 0, precipitation numeric default 0, temperature numeric, wind numeric, conditions text, observed_at timestamptz default now());
create table public.disaster_events (id uuid primary key default gen_random_uuid(), type text not null, latitude double precision not null, longitude double precision not null, severity text not null, district text, description text, created_at timestamptz default now(), status text default 'active');
create table public.risk_scores (id uuid primary key default gen_random_uuid(), road_segment_id uuid references public.road_segments(id), score integer not null check (score between 0 and 100), weather_risk integer default 0, disaster_risk integer default 0, road_risk integer default 0, reasons jsonb default '[]', calculated_at timestamptz default now());
create table public.route_evaluations (id uuid primary key default gen_random_uuid(), shipment_id uuid references public.shipments(id), route_id text not null, distance_km numeric, estimated_minutes integer, risk_score integer check (risk_score between 0 and 100), weather_risk integer, disaster_risk integer, road_risk integer, accessibility_score integer, recommended boolean default false, reasons jsonb default '[]');
create table public.alerts (id uuid primary key default gen_random_uuid(), severity text not null, title text not null, message text not null, district text, created_at timestamptz default now(), acknowledged_at timestamptz);
create table public.district_accessibility (district_id uuid primary key references public.districts(id), score integer check (score between 0 and 100), open_roads integer default 0, blocked_roads integer default 0, updated_at timestamptz default now());
create table public.critical_supply_priorities (shipment_id uuid primary key references public.shipments(id), urgency integer default 0, supply_criticality integer default 0, shortage integer default 0, disaster_severity integer default 0, delay integer default 0, priority_score integer generated always as (urgency + supply_criticality + shortage + disaster_severity + delay) stored);

alter table public.profiles enable row level security;
alter table public.vehicles enable row level security;
alter table public.shipments enable row level security;
alter table public.road_reports enable row level security;
create policy "profiles self read" on public.profiles for select using (auth.uid() = id);
create policy "drivers report issues" on public.road_reports for insert with check (auth.uid() = reporter_id);
create policy "owners manage shipments" on public.shipments for all using (auth.uid() = owner_id);
create policy "owners manage vehicles" on public.vehicles for all using (auth.uid() = owner_id);
create policy "drivers read assignments" on public.shipments for select using (auth.uid() = driver_id);
