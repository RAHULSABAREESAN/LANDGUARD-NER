-- ORION transport workflows: approval, incident response, realtime notifications, and audit evidence.
alter type public.user_role add value if not exists 'owner';
alter type public.user_role add value if not exists 'government';

alter table public.profiles add column if not exists account_status text not null default 'ACTIVE';
alter table public.profiles add column if not exists approval_status text not null default 'approved';
alter table public.profiles add column if not exists mfa_required boolean not null default false;
alter table public.profiles add column if not exists last_login timestamptz;
alter table public.profiles add column if not exists failed_login_count integer not null default 0;
alter table public.profiles add column if not exists locked_until timestamptz;

create table if not exists public.organizations (id uuid primary key default gen_random_uuid(), name text not null, registration_number text unique, region text, status text not null default 'active', compliance_score integer check (compliance_score between 0 and 100), created_at timestamptz not null default now());
alter table public.profiles add column if not exists organization_id uuid references public.organizations(id);
create table if not exists public.driver_documents (id uuid primary key default gen_random_uuid(), driver_id uuid not null references public.profiles(id) on delete cascade, document_type text not null, storage_path text not null, verification_status text not null default 'pending', verified_by uuid references public.profiles(id), verified_at timestamptz, created_at timestamptz not null default now());
create table if not exists public.driver_status (driver_id uuid primary key references public.profiles(id) on delete cascade, status text not null default 'offline', hours_on_duty numeric not null default 0, last_seen timestamptz, updated_at timestamptz not null default now());
create table if not exists public.driver_shifts (id uuid primary key default gen_random_uuid(), driver_id uuid not null references public.profiles(id), shift_start timestamptz, break_start timestamptz, break_end timestamptz, shift_end timestamptz, driving_duration interval, rest_duration interval, created_at timestamptz not null default now());
create table if not exists public.assignments (id uuid primary key default gen_random_uuid(), driver_id uuid not null references public.profiles(id), vehicle_id uuid not null references public.vehicles(id), shipment_id uuid references public.shipments(id), assigned_by uuid not null references public.profiles(id), status text not null default 'active', reason text, created_at timestamptz not null default now(), ended_at timestamptz);
create table if not exists public.cargo_manifests (id uuid primary key default gen_random_uuid(), shipment_id uuid not null references public.shipments(id) on delete cascade, cargo_type text not null, quantity numeric not null default 0, priority text not null default 'normal', special_handling text, created_at timestamptz not null default now());
create table if not exists public.vehicle_inspections (id uuid primary key default gen_random_uuid(), vehicle_id uuid not null references public.vehicles(id) on delete cascade, inspected_by uuid not null references public.profiles(id), tyres boolean not null, brakes boolean not null, lights boolean not null, fuel boolean not null, engine boolean not null, documents boolean not null, cargo_safety boolean not null, other_checks text, override_reason text, passed boolean generated always as (tyres and brakes and lights and fuel and engine and documents and cargo_safety) stored, created_at timestamptz not null default now());
create table if not exists public.obstacle_reports (id uuid primary key default gen_random_uuid(), driver_id uuid not null references public.profiles(id), owner_id uuid references public.profiles(id), vehicle_id uuid references public.vehicles(id), type text not null, description text, severity text not null, latitude double precision not null, longitude double precision not null, location geography(Point,4326) generated always as (st_setsrid(st_makepoint(longitude, latitude), 4326)::geography) stored, media_urls jsonb not null default '[]', voice_url text, possible_duplicate boolean not null default false, status text not null default 'reported', assigned_rescue_team_id uuid, estimated_clearance_time timestamptz, created_at timestamptz not null default now(), assigned_at timestamptz, in_progress_at timestamptz, cleared_at timestamptz, verified_at timestamptz);
create index if not exists obstacle_reports_location_gix on public.obstacle_reports using gist(location);
create index if not exists obstacle_reports_severity_idx on public.obstacle_reports(severity, status, created_at desc);
create table if not exists public.obstacle_media (id uuid primary key default gen_random_uuid(), obstacle_id uuid not null references public.obstacle_reports(id) on delete cascade, media_type text not null, storage_path text not null, created_at timestamptz not null default now());
create table if not exists public.rescue_teams (id uuid primary key default gen_random_uuid(), team_name text not null, region text, status text not null default 'available', current_location geography(Point,4326), contact text, supervisor uuid references public.profiles(id), created_at timestamptz not null default now());
create index if not exists rescue_teams_location_gix on public.rescue_teams using gist(current_location);
create table if not exists public.rescue_dispatches (id uuid primary key default gen_random_uuid(), obstacle_id uuid not null references public.obstacle_reports(id), team_id uuid not null references public.rescue_teams(id), dispatched_by uuid not null references public.profiles(id), priority text not null default 'high', eta timestamptz, dispatched_at timestamptz, created_at timestamptz not null default now());
create table if not exists public.rescue_updates (id uuid primary key default gen_random_uuid(), dispatch_id uuid not null references public.rescue_dispatches(id) on delete cascade, status text not null, notes text, evidence_urls jsonb not null default '[]', created_by uuid not null references public.profiles(id), created_at timestamptz not null default now());
create table if not exists public.notifications (id uuid primary key default gen_random_uuid(), recipient_id uuid not null references public.profiles(id) on delete cascade, recipient_role public.user_role not null, type text not null, title text not null, message text not null, severity text not null default 'medium', entity_id uuid, read_at timestamptz, created_at timestamptz not null default now());
create index if not exists notifications_recipient_idx on public.notifications(recipient_id, read_at, created_at desc);
create table if not exists public.compliance_records (id uuid primary key default gen_random_uuid(), subject_id uuid not null references public.profiles(id), score integer not null check (score between 0 and 100), factors jsonb not null default '{}', calculated_at timestamptz not null default now());
create table if not exists public.violations (id uuid primary key default gen_random_uuid(), driver_id uuid references public.profiles(id), vehicle_id uuid references public.vehicles(id), type text not null, severity text not null, details text, created_at timestamptz not null default now());
create table if not exists public.permits (id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id), permit_type text not null, status text not null default 'pending', reviewed_by uuid references public.profiles(id), reviewed_at timestamptz, created_at timestamptz not null default now());
create table if not exists public.audit_logs (id uuid primary key default gen_random_uuid(), actor_id uuid references public.profiles(id), actor_role public.user_role, action text not null, entity text not null, entity_id uuid, metadata jsonb not null default '{}', previous_state jsonb, new_state jsonb, record_hash text not null, previous_hash text, created_at timestamptz not null default now());
create index if not exists audit_logs_created_idx on public.audit_logs(created_at desc);

alter table public.organizations enable row level security;
alter table public.driver_documents enable row level security;
alter table public.driver_status enable row level security;
alter table public.assignments enable row level security;
alter table public.vehicle_inspections enable row level security;
alter table public.obstacle_reports enable row level security;
alter table public.obstacle_media enable row level security;
alter table public.rescue_teams enable row level security;
alter table public.rescue_dispatches enable row level security;
alter table public.rescue_updates enable row level security;
alter table public.notifications enable row level security;
alter table public.compliance_records enable row level security;
alter table public.violations enable row level security;
alter table public.permits enable row level security;
alter table public.audit_logs enable row level security;

create policy "drivers read own documents" on public.driver_documents for select using (auth.uid() = driver_id);
create policy "drivers create own obstacles" on public.obstacle_reports for insert with check (auth.uid() = driver_id);
create policy "drivers read own obstacles" on public.obstacle_reports for select using (auth.uid() = driver_id);
create policy "users read own notifications" on public.notifications for select using (auth.uid() = recipient_id);
create policy "government read incidents" on public.obstacle_reports for select using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('government'::public.user_role, 'government_admin'::public.user_role)));
create policy "government read audit" on public.audit_logs for select using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('government'::public.user_role, 'government_admin'::public.user_role)));

insert into storage.buckets (id, name, public) values ('obstacle-media', 'obstacle-media', false) on conflict (id) do nothing;
create policy "authenticated obstacle media" on storage.objects for select using (bucket_id = 'obstacle-media' and auth.role() = 'authenticated');
create policy "authenticated upload obstacle media" on storage.objects for insert with check (bucket_id = 'obstacle-media' and auth.role() = 'authenticated');

alter publication supabase_realtime add table public.obstacle_reports;
alter publication supabase_realtime add table public.notifications;
alter publication supabase_realtime add table public.rescue_updates;
