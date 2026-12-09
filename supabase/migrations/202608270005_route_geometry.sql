-- Road geometry is supplied by the configured routing provider, never constructed in the UI.
alter table public.route_options add column if not exists provider text not null default 'osrm';
alter table public.route_options add column if not exists duration_seconds integer;
drop policy if exists "owners manage own routes" on public.route_options;
create policy "owners manage own routes" on public.route_options for all using (exists (select 1 from public.transport_operations t where t.id = operation_id and t.owner_id = auth.uid())) with check (exists (select 1 from public.transport_operations t where t.id = operation_id and t.owner_id = auth.uid()));
