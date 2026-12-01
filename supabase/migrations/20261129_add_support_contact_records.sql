create table if not exists public.support_contact_records (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  executive_name text,
  purpose text not null check (purpose in ('Price Enquiry','Complaint','Feedback','Other')),
  customer_name text not null,
  phone text,
  city text,
  channel text,
  direction text,
  priority text,
  outcome text,
  owner text,
  followup_at timestamptz,
  remarks text,
  conclusion text,
  linked_order text,
  details jsonb not null default '{}'::jsonb
);

create index if not exists support_contact_records_created_at_idx on public.support_contact_records (created_at desc);
create index if not exists support_contact_records_purpose_idx on public.support_contact_records (purpose);
create index if not exists support_contact_records_created_by_idx on public.support_contact_records (created_by);

alter table public.support_contact_records enable row level security;
revoke all on table public.support_contact_records from anon;
grant select, insert, update on table public.support_contact_records to authenticated;

create policy support_records_read on public.support_contact_records for select to authenticated
using (exists (select 1 from public.staff_profiles sp where sp.id=(select auth.uid()) and sp.is_active is true and sp.role in ('admin','support')));
create policy support_records_insert on public.support_contact_records for insert to authenticated
with check (exists (select 1 from public.staff_profiles sp where sp.id=(select auth.uid()) and sp.is_active is true and sp.role in ('admin','support')));
create policy support_records_update on public.support_contact_records for update to authenticated
using (exists (select 1 from public.staff_profiles sp where sp.id=(select auth.uid()) and sp.is_active is true and sp.role in ('admin','support')))
with check (exists (select 1 from public.staff_profiles sp where sp.id=(select auth.uid()) and sp.is_active is true and sp.role in ('admin','support')));

drop policy if exists booking_update_active_staff on public."Booking";
create policy booking_update_active_staff on public."Booking" for update to authenticated
using (exists (
  select 1 from public.staff_profiles sp
  where sp.id=(select auth.uid()) and sp.is_active is true
    and (sp.role='admin' or (sp.role in ('employee','support')
      and coalesce("Booking".status,'') not ilike '%completed%'
      and coalesce("Booking".order_status,'') not ilike '%completed%'
      and coalesce("Booking".order_status,'') not ilike '%payment received%'))
))
with check (exists (
  select 1 from public.staff_profiles sp
  where sp.id=(select auth.uid()) and sp.is_active is true and sp.role in ('admin','employee','support')
));
