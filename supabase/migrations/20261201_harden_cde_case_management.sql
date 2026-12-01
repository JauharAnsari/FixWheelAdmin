-- Permanent, shared CDE case management and controlled booking updates.
-- Additive/data-preserving: existing bookings and contact records are retained.

create sequence if not exists public.support_case_number_seq;

alter table public.support_contact_records
  drop constraint if exists support_contact_records_purpose_check;

alter table public.support_contact_records
  add constraint support_contact_records_purpose_check check (
    purpose in ('Service Enquiry','New Booking','Order Status','Price Enquiry','Complaint','Cancellation','Rescheduling','Feedback','Other')
  ),
  add column if not exists case_number text,
  add column if not exists case_status text not null default 'Open',
  add column if not exists assigned_team text not null default 'Customer support',
  add column if not exists assigned_to uuid references public.staff_profiles(id) on delete set null,
  add column if not exists sla_due_at timestamptz,
  add column if not exists followup_status text not null default 'Not required',
  add column if not exists followup_completed_at timestamptz,
  add column if not exists resolved_at timestamptz,
  add column if not exists closed_at timestamptz,
  add column if not exists updated_at timestamptz not null default now(),
  add column if not exists updated_by uuid references auth.users(id) on delete set null,
  add column if not exists version integer not null default 1;

update public.support_contact_records
set case_number = 'CED-' || to_char(created_at at time zone 'Asia/Kolkata','YYYYMMDD') || '-' ||
  lpad(nextval('public.support_case_number_seq')::text,6,'0')
where case_number is null;

alter table public.support_contact_records
  alter column case_number set default (
    'CED-' || to_char(now() at time zone 'Asia/Kolkata','YYYYMMDD') || '-' ||
    lpad(nextval('public.support_case_number_seq')::text,6,'0')
  ),
  alter column case_number set not null;

alter table public.support_contact_records
  drop constraint if exists support_contact_records_case_status_check,
  add constraint support_contact_records_case_status_check check (
    case_status in ('Open','Assigned','Waiting for customer','Waiting for operations','Resolved','Closed','Reopened')
  ),
  drop constraint if exists support_contact_records_followup_status_check,
  add constraint support_contact_records_followup_status_check check (
    followup_status in ('Not required','Scheduled','Completed','Cancelled')
  ),
  add constraint support_contact_records_version_check check (version > 0);

create unique index if not exists support_contact_records_case_number_uidx
  on public.support_contact_records(case_number);
create index if not exists support_contact_records_status_sla_idx
  on public.support_contact_records(case_status, sla_due_at);
create index if not exists support_contact_records_followup_idx
  on public.support_contact_records(followup_status, followup_at);

create table if not exists public.support_case_events (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.support_contact_records(id) on delete cascade,
  event_type text not null,
  actor_id uuid references auth.users(id) on delete set null default auth.uid(),
  actor_name text,
  previous_state jsonb not null default '{}'::jsonb,
  new_state jsonb not null default '{}'::jsonb,
  note text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists support_case_events_case_created_idx
  on public.support_case_events(case_id, created_at desc);

create table if not exists public.booking_change_audit (
  id uuid primary key default gen_random_uuid(),
  booking_ref text not null,
  actor_id uuid references auth.users(id) on delete set null,
  actor_name text,
  actor_role text not null,
  action text not null,
  previous_values jsonb not null,
  new_values jsonb not null,
  reason text not null,
  created_at timestamptz not null default now()
);

create index if not exists booking_change_audit_ref_created_idx
  on public.booking_change_audit(booking_ref, created_at desc);

alter table public."Booking"
  add column if not exists support_version integer not null default 0,
  add column if not exists last_support_update_at timestamptz,
  add column if not exists last_support_update_by uuid references auth.users(id) on delete set null;

create or replace function public.set_support_case_defaults()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := now();
  new.updated_by := (select auth.uid());
  if tg_op = 'INSERT' then
    new.created_by := coalesce(new.created_by, (select auth.uid()));
    new.executive_name := coalesce(new.executive_name, (
      select sp.full_name from public.staff_profiles sp where sp.id=(select auth.uid())
    ));
    new.assigned_team := coalesce(nullif(new.assigned_team,''), nullif(new.owner,''), 'Customer support');
    new.sla_due_at := coalesce(new.sla_due_at, now() + case
      when lower(coalesce(new.priority,'')) in ('safety escalation','safety critical') then interval '1 hour'
      when lower(coalesce(new.priority,'')) = 'urgent' then interval '4 hours'
      else interval '24 hours'
    end);
    if new.followup_at is not null then new.followup_status := 'Scheduled'; end if;
  else
    new.version := old.version + 1;
    if new.case_status='Resolved' and old.case_status is distinct from 'Resolved' then new.resolved_at := now(); end if;
    if new.case_status='Closed' and old.case_status is distinct from 'Closed' then new.closed_at := now(); end if;
    if new.followup_status='Completed' and old.followup_status is distinct from 'Completed' then new.followup_completed_at := now(); end if;
  end if;
  return new;
end;
$$;

drop trigger if exists support_case_defaults_trigger on public.support_contact_records;
create trigger support_case_defaults_trigger
before insert or update on public.support_contact_records
for each row execute function public.set_support_case_defaults();

create or replace function public.audit_support_case_change()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare v_actor text;
begin
  select sp.full_name into v_actor from public.staff_profiles sp where sp.id=(select auth.uid());
  if tg_op='INSERT' then
    insert into public.support_case_events(case_id,event_type,actor_name,new_state,note)
    values(new.id,'Case created',v_actor,jsonb_build_object('status',new.case_status,'owner',new.owner,'priority',new.priority),new.remarks);
  elsif old.case_status is distinct from new.case_status
     or old.owner is distinct from new.owner
     or old.assigned_to is distinct from new.assigned_to
     or old.followup_status is distinct from new.followup_status
     or old.followup_at is distinct from new.followup_at then
    insert into public.support_case_events(case_id,event_type,actor_name,previous_state,new_state,note)
    values(new.id,'Case updated',v_actor,
      jsonb_build_object('status',old.case_status,'owner',old.owner,'followup_status',old.followup_status,'followup_at',old.followup_at),
      jsonb_build_object('status',new.case_status,'owner',new.owner,'followup_status',new.followup_status,'followup_at',new.followup_at),
      new.remarks);
  end if;
  return new;
end;
$$;

drop trigger if exists support_case_audit_trigger on public.support_contact_records;
create trigger support_case_audit_trigger
after insert or update on public.support_contact_records
for each row execute function public.audit_support_case_change();

alter table public.support_case_events enable row level security;
alter table public.booking_change_audit enable row level security;
revoke all on table public.support_case_events from anon, authenticated;
revoke all on table public.booking_change_audit from anon, authenticated;
grant select, insert on table public.support_case_events to authenticated;
grant select on table public.booking_change_audit to authenticated;

drop policy if exists support_case_events_read on public.support_case_events;
create policy support_case_events_read on public.support_case_events for select to authenticated
using (exists (select 1 from public.staff_profiles sp where sp.id=(select auth.uid()) and sp.is_active and sp.role in ('admin','support')));
drop policy if exists support_case_events_insert on public.support_case_events;
create policy support_case_events_insert on public.support_case_events for insert to authenticated
with check (actor_id=(select auth.uid()) and exists (select 1 from public.staff_profiles sp where sp.id=(select auth.uid()) and sp.is_active and sp.role in ('admin','support')));
drop policy if exists booking_change_audit_read on public.booking_change_audit;
create policy booking_change_audit_read on public.booking_change_audit for select to authenticated
using (exists (select 1 from public.staff_profiles sp where sp.id=(select auth.uid()) and sp.is_active and sp.role in ('admin','employee','support')));

-- Staff profiles are no longer publicly enumerable. Signed-in users can read
-- their own profile; admins can read and manage the team.
drop policy if exists staff_profiles_select on public.staff_profiles;
drop policy if exists staff_profiles_admin_all on public.staff_profiles;
revoke all on table public.staff_profiles from anon, authenticated;
grant select, update on table public.staff_profiles to authenticated;
create policy staff_profiles_read on public.staff_profiles for select to authenticated
using (id=(select auth.uid()) or (select public.get_staff_role())='admin');
create policy staff_profiles_admin_update on public.staff_profiles for update to authenticated
using ((select public.get_staff_role())='admin')
with check ((select public.get_staff_role())='admin');

-- Remove the legacy policy that allowed anonymous updates to every booking.
drop policy if exists "Allow update on Booking" on public."Booking";
drop policy if exists booking_update_active_staff on public."Booking";
create policy booking_update_admin_employee on public."Booking" for update to authenticated
using (exists (
  select 1 from public.staff_profiles sp where sp.id=(select auth.uid()) and sp.is_active
    and (sp.role='admin' or (sp.role='employee'
      and coalesce("Booking".status,'') not ilike '%completed%'
      and coalesce("Booking".order_status,'') not ilike '%completed%'
      and coalesce("Booking".order_status,'') not ilike '%payment received%'))
))
with check (exists (
  select 1 from public.staff_profiles sp where sp.id=(select auth.uid()) and sp.is_active and sp.role in ('admin','employee')
));

create or replace function public.support_update_booking(
  p_booking_ref text,
  p_new_status text,
  p_new_assignee text,
  p_reason text,
  p_expected_status text,
  p_expected_assignee text,
  p_expected_version integer
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_booking public."Booking"%rowtype;
  v_role text;
  v_actor text;
  v_simple_status text;
begin
  select sp.role,coalesce(sp.full_name,sp.email) into v_role,v_actor
  from public.staff_profiles sp
  where sp.id=(select auth.uid()) and sp.is_active;
  if v_role not in ('admin','support') then raise exception 'Active support or admin access is required'; end if;
  if length(trim(coalesce(p_reason,''))) < 5 then raise exception 'A clear reason is required'; end if;
  if p_new_status not in ('Pending','In Progress - Mechanic on the way','In Progress - Work started','Cancelled by Customer','Cancelled by FixWheel') then
    raise exception 'This status must be completed through its dedicated workflow';
  end if;

  select * into v_booking from public."Booking" where "bookingRef"=p_booking_ref for update;
  if not found then raise exception 'Order not found'; end if;
  if coalesce(v_booking.support_version,0) <> coalesce(p_expected_version,0)
     or coalesce(v_booking.order_status,v_booking.status,'Pending') is distinct from coalesce(p_expected_status,'Pending')
     or coalesce(v_booking."Assign Mechanic",'') is distinct from coalesce(p_expected_assignee,'') then
    raise exception 'This order changed after you opened it. Refresh and review the latest values.';
  end if;
  if coalesce(p_new_assignee,'')<>'' and not exists (
    select 1 from public."Partner" p
    where coalesce(p."garageName",p."ownerName",p.id)=p_new_assignee
      and lower(coalesce(p.partner_status,p.status,'')) like '%active%'
  ) then raise exception 'Choose an active mechanic'; end if;

  v_simple_status := case
    when p_new_status like 'Cancelled%' then 'Cancelled'
    when p_new_status like 'In Progress%' then 'In Progress'
    else 'Pending' end;

  update public."Booking" set
    order_status=p_new_status,
    status=v_simple_status,
    "Assign Mechanic"=nullif(p_new_assignee,''),
    updated_by=v_actor,
    cancellation_date=case when p_new_status like 'Cancelled%' then coalesce(cancellation_date,now()) else cancellation_date end,
    support_version=coalesce(support_version,0)+1,
    last_support_update_at=now(),
    last_support_update_by=(select auth.uid())
  where "bookingRef"=p_booking_ref;

  insert into public.booking_change_audit(booking_ref,actor_id,actor_name,actor_role,action,previous_values,new_values,reason)
  values(p_booking_ref,(select auth.uid()),v_actor,v_role,'Support order update',
    jsonb_build_object('status',coalesce(v_booking.order_status,v_booking.status),'assignee',v_booking."Assign Mechanic",'version',v_booking.support_version),
    jsonb_build_object('status',p_new_status,'assignee',nullif(p_new_assignee,''),'version',coalesce(v_booking.support_version,0)+1),
    trim(p_reason));

  return jsonb_build_object('booking_ref',p_booking_ref,'status',p_new_status,'assignee',nullif(p_new_assignee,''),'version',coalesce(v_booking.support_version,0)+1);
end;
$$;

revoke execute on function public.support_update_booking(text,text,text,text,text,text,integer) from public, anon;
grant execute on function public.support_update_booking(text,text,text,text,text,text,integer) to authenticated;

