-- Atomic assignment and recipient derivation.  These functions are intentionally
-- SECURITY DEFINER so the browser never receives elevated database credentials.

create table if not exists public.driver_assignments (
  id uuid primary key default gen_random_uuid(),
  operation_id uuid not null references public.transport_operations(id) on delete cascade,
  owner_id uuid not null references public.profiles(id),
  driver_id uuid not null references public.profiles(id),
  vehicle_id uuid not null references public.vehicles(id),
  assigned_at timestamptz not null default now(),
  status text not null default 'ASSIGNED',
  unique (operation_id)
);
create index if not exists driver_assignments_driver_idx on public.driver_assignments(driver_id, status);
alter table public.driver_assignments enable row level security;
create policy "owners read own driver assignments" on public.driver_assignments for select using (owner_id = auth.uid());
create policy "drivers read own driver assignments" on public.driver_assignments for select using (driver_id = auth.uid());
create policy "government reads driver assignments" on public.driver_assignments for select using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role::text in ('government', 'government_admin')));

create or replace function public.assign_transport_operation(target_operation_id uuid, target_driver_id uuid, target_vehicle_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare operation_owner uuid;
begin
  select owner_id into operation_owner from transport_operations where id = target_operation_id for update;
  if operation_owner is null or operation_owner <> auth.uid() then raise exception 'Only the owning operator can assign this transport'; end if;
  if not exists (select 1 from profiles where id = target_driver_id and role::text = 'driver' and account_status = 'ACTIVE' and approval_status = 'approved') then raise exception 'Driver is not available for assignment'; end if;
  if not exists (select 1 from vehicles where id = target_vehicle_id and owner_id = auth.uid() and lower(status) = 'available') then raise exception 'Vehicle is not available for assignment'; end if;
  insert into driver_assignments(operation_id, owner_id, driver_id, vehicle_id) values (target_operation_id, auth.uid(), target_driver_id, target_vehicle_id)
  on conflict (operation_id) do update set driver_id = excluded.driver_id, vehicle_id = excluded.vehicle_id, assigned_at = now(), status = 'ASSIGNED';
  update transport_operations set driver_id = target_driver_id, vehicle_id = target_vehicle_id, status = 'ASSIGNED', updated_at = now() where id = target_operation_id;
  update vehicles set driver_id = target_driver_id, status = 'assigned' where id = target_vehicle_id;
  insert into notifications(recipient_id, recipient_role, type, title, message, severity, entity_id)
  values (target_driver_id, 'driver'::user_role, 'transport_assigned', 'New transport assigned', 'Open your Driver Portal to review the assigned transport.', 'medium', target_operation_id);
  insert into audit_logs(actor_id, actor_role, action, entity, entity_id, metadata, record_hash)
  values (auth.uid(), 'transport_owner'::user_role, 'driver_assigned', 'transport_operation', target_operation_id, jsonb_build_object('driver_id', target_driver_id, 'vehicle_id', target_vehicle_id), md5(target_operation_id::text || now()::text));
end; $$;
grant execute on function public.assign_transport_operation(uuid, uuid, uuid) to authenticated;

create or replace function public.set_obstacle_owner()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.operation_id is not null and new.owner_id is null then
    select owner_id, vehicle_id into new.owner_id, new.vehicle_id from transport_operations where id = new.operation_id;
  end if;
  return new;
end; $$;
drop trigger if exists obstacle_owner_from_operation on public.obstacle_reports;
create trigger obstacle_owner_from_operation before insert on public.obstacle_reports for each row execute function public.set_obstacle_owner();

drop policy if exists "government read operations" on public.transport_operations;
create policy "government read operations" on public.transport_operations for select using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role::text in ('government', 'government_admin')));
drop policy if exists "owners read own obstacles" on public.obstacle_reports;
create policy "owners read own obstacles" on public.obstacle_reports for select using (owner_id = auth.uid());
