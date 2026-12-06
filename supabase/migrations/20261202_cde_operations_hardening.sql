-- CDE audit items 5-10: reminders, transactional booking integrity,
-- scalable queue reads and operational monitoring.

alter table public.support_contact_records
  add column if not exists reminder_status text not null default 'Pending',
  add column if not exists reminder_at timestamptz,
  add column if not exists reminder_acknowledged_at timestamptz;

alter table public.support_contact_records
  drop constraint if exists support_contact_records_reminder_status_check,
  add constraint support_contact_records_reminder_status_check
    check (reminder_status in ('Pending','Acknowledged','Snoozed','Completed','Cancelled'));

update public.support_contact_records
set reminder_at=followup_at,
    reminder_status=case when followup_status='Completed' then 'Completed'
                         when followup_status='Cancelled' then 'Cancelled'
                         else 'Pending' end
where followup_at is not null and reminder_at is null;

create index if not exists support_contact_records_reminder_queue_idx
  on public.support_contact_records(reminder_status,reminder_at);

create table if not exists public.support_monitoring_events (
  id uuid primary key default gen_random_uuid(),
  severity text not null default 'warning' check (severity in ('info','warning','error','critical')),
  category text not null,
  message text not null,
  context jsonb not null default '{}'::jsonb,
  actor_id uuid references auth.users(id) on delete set null default auth.uid(),
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists support_monitoring_events_created_idx
  on public.support_monitoring_events(created_at desc);
create index if not exists support_monitoring_events_actor_idx
  on public.support_monitoring_events(actor_id);
create index if not exists support_monitoring_events_open_idx
  on public.support_monitoring_events(severity,created_at desc) where resolved_at is null;

alter table public.support_monitoring_events enable row level security;
revoke all on table public.support_monitoring_events from anon,authenticated;
grant select,insert,update on table public.support_monitoring_events to authenticated;
drop policy if exists support_monitoring_read on public.support_monitoring_events;
create policy support_monitoring_read on public.support_monitoring_events for select to authenticated
using (exists(select 1 from public.staff_profiles sp where sp.id=(select auth.uid()) and sp.is_active and sp.role in ('admin','support')));
drop policy if exists support_monitoring_insert on public.support_monitoring_events;
create policy support_monitoring_insert on public.support_monitoring_events for insert to authenticated
with check (actor_id=(select auth.uid()) and exists(select 1 from public.staff_profiles sp where sp.id=(select auth.uid()) and sp.is_active and sp.role in ('admin','support')));
drop policy if exists support_monitoring_update on public.support_monitoring_events;
create policy support_monitoring_update on public.support_monitoring_events for update to authenticated
using (exists(select 1 from public.staff_profiles sp where sp.id=(select auth.uid()) and sp.is_active and sp.role='admin'))
with check (exists(select 1 from public.staff_profiles sp where sp.id=(select auth.uid()) and sp.is_active and sp.role='admin'));

create or replace function public.log_support_monitoring_event(
  p_severity text,p_category text,p_message text,p_context jsonb default '{}'::jsonb
) returns uuid language plpgsql security invoker set search_path='' as $$
declare v_id uuid;
begin
  if p_severity not in ('info','warning','error','critical') then raise exception 'Invalid severity'; end if;
  insert into public.support_monitoring_events(severity,category,message,context)
  values(p_severity,left(trim(p_category),80),left(trim(p_message),500),coalesce(p_context,'{}'::jsonb))
  returning id into v_id;
  return v_id;
end $$;
revoke execute on function public.log_support_monitoring_event(text,text,text,jsonb) from public,anon;
grant execute on function public.log_support_monitoring_event(text,text,text,jsonb) to authenticated;

create or replace function public.create_ced_booking(p_payload jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  v_role text; v_booking_ref text; v_id text; v_city text; v_phone text;
  v_date date; v_slot text; v_service text; v_vehicle text; v_cc text;
  v_price integer; v_price_column text; v_duplicate text; v_case public.support_contact_records%rowtype;
  v_capacity integer; v_booked integer;
begin
  select role into v_role from public.staff_profiles where id=(select auth.uid()) and is_active;
  if v_role not in ('admin','support') then raise exception 'Active support or admin access is required'; end if;
  v_phone:=regexp_replace(coalesce(p_payload->>'phone',''),'\D','','g');
  if length(v_phone)<>10 then raise exception 'Enter a valid 10-digit phone number'; end if;
  if length(trim(coalesce(p_payload->>'customerName','')))<2 then raise exception 'Customer name is required'; end if;
  if length(trim(coalesce(p_payload->>'address','')))<8 then raise exception 'A complete service address is required'; end if;
  v_city:=case lower(trim(coalesce(p_payload->>'city','')))
    when 'new delhi' then 'Delhi' when 'delhi' then 'Delhi'
    when 'gurugram' then 'Gurgaon' when 'gurgaon' then 'Gurgaon'
    when 'noida' then 'Noida' when 'ghaziabad' then 'Ghaziabad' when 'faridabad' then 'Faridabad' else null end;
  if v_city is null then raise exception 'Service is currently available only in Delhi, Gurgaon, Noida, Ghaziabad and Faridabad'; end if;
  if not exists(select 1 from public."Partner" p where lower(coalesce(p.city,'')) in (lower(v_city),case when v_city='Gurgaon' then 'gurugram' else lower(v_city) end) and lower(coalesce(p.partner_status,p.status,'')) like '%active%') then
    raise exception 'No active service partner is available in this city';
  end if;
  begin v_date:=(p_payload->>'bookingDate')::date; exception when others then raise exception 'Choose a valid service date'; end;
  if v_date < (now() at time zone 'Asia/Kolkata')::date then raise exception 'Service date cannot be in the past'; end if;
  v_slot:=trim(coalesce(p_payload->>'preferredSlot',''));
  if v_slot not in ('12:00 PM - 1:00 PM','1:00 PM - 2:00 PM','2:00 PM - 3:00 PM','3:00 PM - 4:00 PM','4:00 PM - 5:00 PM','5:00 PM - 6:00 PM','6:00 PM - 7:00 PM','7:00 PM - 8:00 PM') then raise exception 'Choose an available website time slot'; end if;
  v_service:=trim(coalesce(p_payload->>'package',''));
  v_price_column:=case lower(v_service)
    when 'general service' then 'general_service' when 'general service with engine oil' then 'service_with_engine_oil'
    when 'book a mechanic' then 'running_repair' when 'running repair' then 'running_repair'
    when 'jump start' then 'jump_start' when 'puncture' then 'puncture'
    when 'engine half' then 'engine_half' when 'engine full' then 'engine_full' else null end;
  if v_price_column is null then raise exception 'Choose a service from the website catalogue'; end if;
  v_vehicle:=trim(coalesce(p_payload->>'bikeType','')); v_cc:=trim(coalesce(p_payload->>'cc',''));
  execute format('select %I::integer from public.vehicle_pricing where lower(vehicle_type)=$1 and (($1=''electric'' and cc_range is null) or lower(coalesce(cc_range,''''))=$2) limit 1',v_price_column)
    into v_price using case when lower(v_vehicle) in ('electric','electric motorbike','ev') or (lower(v_vehicle) like '%electric%' and lower(v_vehicle) not like '%non%') then 'electric' else 'non electric' end,
      case v_cc when '0-249' then '0 to 249 cc' when '250-399' then '250 to 399 cc' when '400-599' then '400 to 599 cc' when '600+' then '600 cc - above' else lower(v_cc) end;
  if v_price is null or v_price<=0 then raise exception 'This service is unavailable for the selected vehicle'; end if;
  select "bookingRef" into v_duplicate from public."Booking"
   where regexp_replace(phone,'\D','','g')=v_phone and "bookingDate"=v_date::text
     and lower(package)=lower(v_service) and lower(coalesce(order_status,status,'')) not like '%cancel%'
   limit 1;
  if v_duplicate is not null then raise exception 'Possible duplicate: order % already has this phone, date and service',v_duplicate; end if;
  select greatest(2,count(*)*3)::integer into v_capacity from public."Partner" p
   where lower(coalesce(p.city,'')) in (lower(v_city),case when v_city='Gurgaon' then 'gurugram' else lower(v_city) end)
     and lower(coalesce(p.partner_status,p.status,'')) like '%active%';
  select count(*)::integer into v_booked from public."Booking"
   where "bookingDate"=v_date::text and "preferredSlot"=v_slot and lower(city) in (lower(v_city),case when v_city='Gurgaon' then 'gurugram' else lower(v_city) end)
     and lower(coalesce(order_status,status,'')) not like '%cancel%';
  if v_booked>=v_capacity then raise exception 'This time slot is full. Choose another slot'; end if;
  v_booking_ref:='FW-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,8)); v_id:=gen_random_uuid()::text;
  insert into public."Booking"(id,"bookingRef","customerName",phone,address,"bikeType","bikeModel","issueDescription","preferredSlot",package,price,status,order_status,"Final_Amount",city,"bookingDate",source,cc,pickup,pickup_status,settlement,payment_settled,updated_by)
  values(v_id,v_booking_ref,trim(p_payload->>'customerName'),v_phone,trim(p_payload->>'address'),v_vehicle,trim(p_payload->>'bikeModel'),nullif(trim(p_payload->>'issueDescription'),''),v_slot,v_service,v_price,'pending','pending',v_price,v_city,v_date::text,'CED',nullif(v_cc,''),'No','No','Pending','Pending','Customer Support Executive');
  insert into public.support_contact_records(purpose,customer_name,phone,city,channel,direction,priority,outcome,owner,assigned_team,case_status,followup_at,followup_status,reminder_at,remarks,conclusion,linked_order,details)
  values('New Booking',trim(p_payload->>'customerName'),v_phone,v_city,coalesce(p_payload->>'channel','Call'),coalesce(p_payload->>'direction','Incoming'),coalesce(p_payload->>'priority','Normal'),coalesce(p_payload->>'outcome','Booking confirmed'),'Operations','Operations','Waiting for operations',nullif(p_payload->>'followupDate','')::timestamptz,case when nullif(p_payload->>'followupDate','') is null then 'Not required' else 'Scheduled' end,nullif(p_payload->>'followupDate','')::timestamptz,nullif(p_payload->>'remarks',''),nullif(p_payload->>'conclusion',''),v_booking_ref,p_payload)
  returning * into v_case;
  return jsonb_build_object('booking',(select to_jsonb(b) from public."Booking" b where b."bookingRef"=v_booking_ref),'case',to_jsonb(v_case),'availability',jsonb_build_object('booked',v_booked+1,'capacity',v_capacity));
end $$;
revoke execute on function public.create_ced_booking(jsonb) from public,anon;
grant execute on function public.create_ced_booking(jsonb) to authenticated;

create or replace function public.support_queue_page(
  p_page integer default 1,p_page_size integer default 50,p_search text default '',p_status text default 'all',
  p_city text default '',p_source text default '',p_sort text default 'created',p_direction text default 'desc'
) returns jsonb language plpgsql security definer set search_path='' as $$
declare v_role text; v_offset integer; v_total bigint; v_rows jsonb; v_summary jsonb;
begin
  select role into v_role from public.staff_profiles where id=(select auth.uid()) and is_active;
  if v_role not in ('admin','support') then raise exception 'Active support or admin access is required'; end if;
  p_page:=greatest(1,coalesce(p_page,1)); p_page_size:=least(100,greatest(10,coalesce(p_page_size,50))); v_offset:=(p_page-1)*p_page_size;
  with filtered as (select b.* from public."Booking" b where
    lower(concat_ws(' ',b."customerName",b.source,b.order_status,b.status)) not like '%test%' and
    (trim(p_search)='' or concat_ws(' ',b."bookingRef",b."customerName",b.phone,b."bikeModel",b.package,b.city) ilike '%'||trim(p_search)||'%') and
    (p_city='' or lower(b.city)=lower(p_city) or (lower(p_city)='gurgaon' and lower(b.city)='gurugram')) and
    (p_source='' or lower(coalesce(b.source,''))=lower(p_source)) and
    (p_status='all' or (p_status='today' and b."createdAt"::date=(now() at time zone 'Asia/Kolkata')::date) or
     (p_status='pending' and lower(coalesce(b.order_status,b.status,'')) not like '%cancel%' and lower(coalesce(b.order_status,b.status,'')) not like '%complete%' and lower(coalesce(b.order_status,b.status,'')) not like '%progress%') or
     (p_status='progress' and lower(coalesce(b.order_status,b.status,'')) like '%progress%') or
     (p_status='cancelled' and lower(coalesce(b.order_status,b.status,'')) like '%cancel%') or
     (p_status='completed' and (lower(coalesce(b.order_status,b.status,'')) like '%complete%' or lower(coalesce(b.order_status,b.status,'')) like '%payment received%'))))
  select count(*) into v_total from filtered;
  with filtered as (select b.* from public."Booking" b where
    lower(concat_ws(' ',b."customerName",b.source,b.order_status,b.status)) not like '%test%' and
    (trim(p_search)='' or concat_ws(' ',b."bookingRef",b."customerName",b.phone,b."bikeModel",b.package,b.city) ilike '%'||trim(p_search)||'%') and
    (p_city='' or lower(b.city)=lower(p_city) or (lower(p_city)='gurgaon' and lower(b.city)='gurugram')) and (p_source='' or lower(coalesce(b.source,''))=lower(p_source)) and
    (p_status='all' or (p_status='today' and b."createdAt"::date=(now() at time zone 'Asia/Kolkata')::date) or
     (p_status='pending' and lower(coalesce(b.order_status,b.status,'')) not like '%cancel%' and lower(coalesce(b.order_status,b.status,'')) not like '%complete%' and lower(coalesce(b.order_status,b.status,'')) not like '%progress%') or
     (p_status='progress' and lower(coalesce(b.order_status,b.status,'')) like '%progress%') or
     (p_status='cancelled' and lower(coalesce(b.order_status,b.status,'')) like '%cancel%') or
     (p_status='completed' and (lower(coalesce(b.order_status,b.status,'')) like '%complete%' or lower(coalesce(b.order_status,b.status,'')) like '%payment received%'))))
  select coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) into v_rows from (select * from filtered order by
    case when p_sort='schedule' and p_direction='asc' then "bookingDate" end asc,
    case when p_sort='schedule' and p_direction='desc' then "bookingDate" end desc,
    case when p_sort='customer' and p_direction='asc' then lower("customerName") end asc,
    case when p_sort='customer' and p_direction='desc' then lower("customerName") end desc,
    case when p_direction='asc' then "createdAt" end asc,
    case when p_direction<>'asc' then "createdAt" end desc limit p_page_size offset v_offset) q;
  select jsonb_build_object(
    'all',count(*),
    'today',count(*) filter(where "createdAt"::date=(now() at time zone 'Asia/Kolkata')::date),
    'pending',count(*) filter(where lower(coalesce(order_status,status,'')) not like '%cancel%' and lower(coalesce(order_status,status,'')) not like '%complete%' and lower(coalesce(order_status,status,'')) not like '%payment received%' and lower(coalesce(order_status,status,'')) not like '%progress%'),
    'progress',count(*) filter(where lower(coalesce(order_status,status,'')) like '%progress%'),
    'cancelled',count(*) filter(where lower(coalesce(order_status,status,'')) like '%cancel%'),
    'cancelled_today',count(*) filter(where lower(coalesce(order_status,status,'')) like '%cancel%' and (cancellation_date at time zone 'Asia/Kolkata')::date=(now() at time zone 'Asia/Kolkata')::date),
    'completed',count(*) filter(where lower(coalesce(order_status,status,'')) like '%complete%' or lower(coalesce(order_status,status,'')) like '%payment received%'),
    'unassigned',count(*) filter(where coalesce(trim("Assign Mechanic"),'')='' and lower(coalesce(order_status,status,'')) not like '%cancel%' and lower(coalesce(order_status,status,'')) not like '%complete%' and lower(coalesce(order_status,status,'')) not like '%payment received%')
  ) into v_summary from public."Booking" where lower(concat_ws(' ',"customerName",source,order_status,status)) not like '%test%';
  return jsonb_build_object('rows',v_rows,'total',v_total,'page',p_page,'page_size',p_page_size,'pages',greatest(1,ceil(v_total::numeric/p_page_size)::integer),'summary',v_summary);
end $$;
revoke execute on function public.support_queue_page(integer,integer,text,text,text,text,text,text) from public,anon;
grant execute on function public.support_queue_page(integer,integer,text,text,text,text,text,text) to authenticated;

create or replace function public.monitor_unusual_booking_status()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  if tg_op='UPDATE' and old.order_status is distinct from new.order_status and
    ((lower(coalesce(old.order_status,'')) like '%complete%' and lower(coalesce(new.order_status,'')) not like '%complete%') or
     (lower(coalesce(old.order_status,'')) like '%cancel%' and lower(coalesce(new.order_status,'')) like '%progress%')) then
    insert into public.support_monitoring_events(severity,category,message,context,actor_id)
    values('critical','unusual_status_change','Unusual booking status transition',jsonb_build_object('booking_ref',new."bookingRef",'from',old.order_status,'to',new.order_status,'updated_by',new.updated_by),auth.uid());
  end if; return new;
end $$;
revoke execute on function public.monitor_unusual_booking_status() from public,anon,authenticated;
drop trigger if exists monitor_unusual_booking_status_trigger on public."Booking";
create trigger monitor_unusual_booking_status_trigger after update of order_status on public."Booking"
for each row execute function public.monitor_unusual_booking_status();
