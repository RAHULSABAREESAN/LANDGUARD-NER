-- Owner-controlled organization, driver invitation, and job workflow.
create extension if not exists pgcrypto;

alter table public.organizations add column if not exists business_type text;
alter table public.organizations add column if not exists tax_id text;
alter table public.organizations add column if not exists email text;
alter table public.organizations add column if not exists phone text;
alter table public.organizations add column if not exists address text;
alter table public.organizations add column if not exists city text;
alter table public.organizations add column if not exists state text;
alter table public.organizations add column if not exists postal_code text;
alter table public.organizations add column if not exists country text not null default 'India';
alter table public.organizations add column if not exists verification_status text not null default 'PENDING_VERIFICATION';
alter table public.organizations add column if not exists verified_at timestamptz;
alter table public.organizations add column if not exists updated_at timestamptz not null default now();
alter table public.profiles add column if not exists phone text;
alter table public.profiles add column if not exists organization_id uuid references public.organizations(id);
alter table public.profiles add column if not exists account_status text not null default 'PENDING_VERIFICATION';

create table if not exists public.owner_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  designation text,
  is_primary_owner boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists public.drivers (
  id uuid primary key default gen_random_uuid(), user_id uuid unique references public.profiles(id) on delete cascade,
  organization_id uuid not null references public.organizations(id) on delete restrict,
  employee_id text, full_name text not null, email text not null, phone text,
  license_number text, license_expiry date, license_category text,
  status text not null default 'INVITED' check (status in ('INVITED','PENDING','PENDING_ACTIVATION','ACTIVE','SUSPENDED','REVOKED')),
  assigned_vehicle_id uuid references public.vehicles(id), invited_by uuid references public.profiles(id),
  activated_by uuid references public.profiles(id), activated_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (organization_id, email)
);
create table if not exists public.driver_invitations (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
  invited_by_owner_id uuid not null references public.profiles(id), email text not null, phone text, driver_name text not null,
  token_hash text not null unique, status text not null default 'PENDING' check (status in ('PENDING','ACCEPTED','EXPIRED','REVOKED')),
  expires_at timestamptz not null, accepted_at timestamptz, revoked_at timestamptz, created_at timestamptz not null default now()
);
create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id), created_by_owner_id uuid not null references public.profiles(id),
  driver_id uuid references public.drivers(id), vehicle_id uuid references public.vehicles(id), title text not null,
  pickup_name text not null, pickup_location geography(Point,4326), delivery_name text not null, delivery_location geography(Point,4326),
  scheduled_pickup timestamptz, expected_delivery timestamptz, cargo_type text, cargo_description text, quantity numeric, priority text default 'normal', special_instructions text,
  status text not null default 'DRAFT' check (status in ('DRAFT','UNASSIGNED','ASSIGNED','ACCEPTED','REJECTED','IN_PROGRESS','COMPLETED','CANCELLED')),
  rejection_reason text, accepted_at timestamptz, rejected_at timestamptz, started_at timestamptz, completed_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists drivers_organization_status_idx on public.drivers(organization_id, status);
create index if not exists jobs_organization_status_idx on public.jobs(organization_id, status, created_at desc);
create index if not exists jobs_driver_idx on public.jobs(driver_id, status);

create or replace function public.current_owner_organization_id() returns uuid language sql stable security definer set search_path = public as $$ select organization_id from public.owner_profiles where user_id = auth.uid() $$;
create or replace function public.current_driver_id() returns uuid language sql stable security definer set search_path = public as $$ select id from public.drivers where user_id = auth.uid() $$;

alter table public.owner_profiles enable row level security; alter table public.drivers enable row level security; alter table public.driver_invitations enable row level security; alter table public.jobs enable row level security;
create policy "owners read own owner profile" on public.owner_profiles for select using (user_id = auth.uid());
create policy "owners read organization drivers" on public.drivers for select using (organization_id = public.current_owner_organization_id());
create policy "drivers read own driver profile" on public.drivers for select using (user_id = auth.uid());
create policy "owners read invitations" on public.driver_invitations for select using (organization_id = public.current_owner_organization_id());
create policy "owners read organization jobs" on public.jobs for select using (organization_id = public.current_owner_organization_id());
create policy "drivers read own jobs" on public.jobs for select using (driver_id = public.current_driver_id());

create or replace function public.invite_driver(driver_name_input text, driver_email_input text, driver_phone_input text, invitation_expiry timestamptz default now() + interval '7 days')
returns table(invitation_id uuid, invitation_token text) language plpgsql security definer set search_path = public as $$
declare org_id uuid; raw_token text;
begin
  select organization_id into org_id from owner_profiles where user_id = auth.uid();
  if org_id is null or not exists (select 1 from organizations where id = org_id and verification_status = 'VERIFIED') then raise exception 'Only a verified organization owner can invite drivers'; end if;
  raw_token := encode(gen_random_bytes(32), 'hex');
  insert into driver_invitations(organization_id, invited_by_owner_id, email, phone, driver_name, token_hash, expires_at) values (org_id, auth.uid(), lower(driver_email_input), driver_phone_input, driver_name_input, encode(digest(raw_token, 'sha256'), 'hex'), invitation_expiry) returning id into invitation_id;
  invitation_token := raw_token; return next;
end; $$;
grant execute on function public.invite_driver(text,text,text,timestamptz) to authenticated;

create or replace function public.assign_job(active_job_id uuid, active_driver_id uuid, active_vehicle_id uuid) returns void language plpgsql security definer set search_path = public as $$
declare org_id uuid;
begin
  select organization_id into org_id from owner_profiles where user_id = auth.uid();
  if org_id is null then raise exception 'Owner organization not found'; end if;
  if not exists (select 1 from jobs where id = active_job_id and organization_id = org_id) then raise exception 'Job is not in your organization'; end if;
  if not exists (select 1 from drivers where id = active_driver_id and organization_id = org_id and status = 'ACTIVE') then raise exception 'This driver is not currently active and cannot be assigned to a job'; end if;
  if not exists (select 1 from vehicles where id = active_vehicle_id and owner_id = auth.uid()) then raise exception 'Vehicle is not in your organization'; end if;
  update jobs set driver_id = active_driver_id, vehicle_id = active_vehicle_id, status = 'ASSIGNED', updated_at = now() where id = active_job_id;
end; $$;
grant execute on function public.assign_job(uuid,uuid,uuid) to authenticated;
