-- Align CED booking choices with the production website and expose only bookable slots.

create or replace function public.support_vehicle_catalogue()
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_role text; v_result jsonb;
begin
  select role into v_role from public.staff_profiles where id=(select auth.uid()) and is_active;
  if v_role not in ('admin','support') then raise exception 'Active support or admin access is required'; end if;
  select coalesce(jsonb_agg(to_jsonb(c) order by c.brand,c.model),'[]'::jsonb) into v_result
  from (
    select distinct trim("Vehicle_Name") brand,trim("Vehicle_Model") model,
      case when lower(coalesce("Vehicle_Type",'')) like '%electric%' and lower(coalesce("Vehicle_Type",'')) not like '%non%' then 'Electric Motorbike' else 'Non-Electric Motorbike' end vehicle_type
    from public."User_Vehicle"
    where nullif(trim("Vehicle_Name"),'') is not null and nullif(trim("Vehicle_Model"),'') is not null
  ) c;
  return v_result;
end $$;
revoke execute on function public.support_vehicle_catalogue() from public,anon;
grant execute on function public.support_vehicle_catalogue() to authenticated;

create or replace function public.support_booking_availability(p_city text,p_date date)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  v_role text; v_city text; v_capacity integer; v_slot text; v_booked integer;
  v_slots text[]:=array['12:00 PM - 1:00 PM','1:00 PM - 2:00 PM','2:00 PM - 3:00 PM','3:00 PM - 4:00 PM','4:00 PM - 5:00 PM','5:00 PM - 6:00 PM','6:00 PM - 7:00 PM','7:00 PM - 8:00 PM'];
  v_result jsonb:='[]'::jsonb; v_future boolean;
begin
  select role into v_role from public.staff_profiles where id=(select auth.uid()) and is_active;
  if v_role not in ('admin','support') then raise exception 'Active support or admin access is required'; end if;
  v_city:=case lower(trim(coalesce(p_city,''))) when 'new delhi' then 'Delhi' when 'delhi' then 'Delhi' when 'gurugram' then 'Gurgaon' when 'gurgaon' then 'Gurgaon' when 'noida' then 'Noida' when 'ghaziabad' then 'Ghaziabad' when 'faridabad' then 'Faridabad' else null end;
  if v_city is null or p_date is null or p_date<(now() at time zone 'Asia/Kolkata')::date then return v_result; end if;
  select greatest(2,count(*)*3)::integer into v_capacity from public."Partner" p
  where lower(coalesce(p.city,'')) in (lower(v_city),case when v_city='Gurgaon' then 'gurugram' else lower(v_city) end)
    and lower(coalesce(p.partner_status,p.status,'')) like '%active%';
  foreach v_slot in array v_slots loop
    v_future:=p_date>(now() at time zone 'Asia/Kolkata')::date or
      to_timestamp(p_date::text||' '||split_part(v_slot,' - ',1),'YYYY-MM-DD HH12:MI AM')>(now() at time zone 'Asia/Kolkata');
    select count(*)::integer into v_booked from public."Booking"
    where "bookingDate"=p_date::text and "preferredSlot"=v_slot
      and lower(city) in (lower(v_city),case when v_city='Gurgaon' then 'gurugram' else lower(v_city) end)
      and lower(coalesce(order_status,status,'')) not like '%cancel%';
    v_result:=v_result||jsonb_build_array(jsonb_build_object('slot',v_slot,'booked',v_booked,'capacity',v_capacity,'remaining',greatest(0,v_capacity-v_booked),'available',v_future and v_booked<v_capacity));
  end loop;
  return v_result;
end $$;
revoke execute on function public.support_booking_availability(text,date) from public,anon;
grant execute on function public.support_booking_availability(text,date) to authenticated;

create or replace function public.create_ced_booking(p_payload jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  v_role text; v_booking_ref text; v_id text; v_city text; v_phone text;
  v_date date; v_slot text; v_service text; v_vehicle text; v_cc text;
  v_price integer; v_price_column text; v_duplicate text; v_case public.support_contact_records%rowtype;
  v_capacity integer; v_booked integer; v_slot_started boolean;
begin
  select role into v_role from public.staff_profiles where id=(select auth.uid()) and is_active;
  if v_role not in ('admin','support') then raise exception 'Active support or admin access is required'; end if;
  v_phone:=regexp_replace(coalesce(p_payload->>'phone',''),'\D','','g');
  if length(v_phone)<>10 then raise exception 'Enter a valid 10-digit phone number'; end if;
  if length(trim(coalesce(p_payload->>'customerName','')))<2 then raise exception 'Customer name is required'; end if;
  if length(trim(coalesce(p_payload->>'address','')))<8 then raise exception 'A complete service address is required'; end if;
  if length(trim(coalesce(p_payload->>'vehicleBrand','')))<2 or length(trim(coalesce(p_payload->>'vehicleModel','')))<2 then raise exception 'Choose or type the bike brand and model'; end if;
  v_city:=case lower(trim(coalesce(p_payload->>'city',''))) when 'new delhi' then 'Delhi' when 'delhi' then 'Delhi' when 'gurugram' then 'Gurgaon' when 'gurgaon' then 'Gurgaon' when 'noida' then 'Noida' when 'ghaziabad' then 'Ghaziabad' when 'faridabad' then 'Faridabad' else null end;
  if v_city is null then raise exception 'Service is currently available only in Delhi, Gurgaon, Noida, Ghaziabad and Faridabad'; end if;
  if not exists(select 1 from public."Partner" p where lower(coalesce(p.city,'')) in (lower(v_city),case when v_city='Gurgaon' then 'gurugram' else lower(v_city) end) and lower(coalesce(p.partner_status,p.status,'')) like '%active%') then raise exception 'No active service partner is available in this city'; end if;
  begin v_date:=(p_payload->>'bookingDate')::date; exception when others then raise exception 'Choose a valid service date'; end;
  if v_date<(now() at time zone 'Asia/Kolkata')::date then raise exception 'Service date cannot be in the past'; end if;
  v_slot:=trim(coalesce(p_payload->>'preferredSlot',''));
  if v_slot not in ('12:00 PM - 1:00 PM','1:00 PM - 2:00 PM','2:00 PM - 3:00 PM','3:00 PM - 4:00 PM','4:00 PM - 5:00 PM','5:00 PM - 6:00 PM','6:00 PM - 7:00 PM','7:00 PM - 8:00 PM') then raise exception 'Choose an available website time slot'; end if;
  v_slot_started:=v_date=(now() at time zone 'Asia/Kolkata')::date and to_timestamp(v_date::text||' '||split_part(v_slot,' - ',1),'YYYY-MM-DD HH12:MI AM')<=(now() at time zone 'Asia/Kolkata');
  if v_slot_started then raise exception 'This time slot has already started. Choose a later date or slot'; end if;
  v_service:=trim(coalesce(p_payload->>'package',''));
  v_price_column:=case lower(v_service) when 'general service' then 'general_service' when 'general service with engine oil' then 'service_with_engine_oil' when 'book a mechanic' then 'running_repair' when 'running repair' then 'running_repair' when 'jump start' then 'jump_start' when 'puncture' then 'puncture' when 'engine half' then 'engine_half' when 'engine full' then 'engine_full' else null end;
  if v_price_column is null then raise exception 'Choose a service from the website catalogue'; end if;
  v_vehicle:=trim(coalesce(p_payload->>'bikeType','')); v_cc:=trim(coalesce(p_payload->>'cc',''));
  execute format('select %I::integer from public.vehicle_pricing where lower(vehicle_type)=$1 and (($1=''electric'' and cc_range is null) or lower(coalesce(cc_range,''''))=$2) limit 1',v_price_column)
    into v_price using case when lower(v_vehicle) in ('electric','electric motorbike','ev') or (lower(v_vehicle) like '%electric%' and lower(v_vehicle) not like '%non%') then 'electric' else 'non electric' end,
    case v_cc when '0-249' then '0 to 249 cc' when '250-399' then '250 to 399 cc' when '400-599' then '400 to 599 cc' when '600+' then '600 cc - above' else lower(v_cc) end;
  if v_price is null or v_price<=0 then raise exception 'This service is unavailable for the selected vehicle'; end if;
  select "bookingRef" into v_duplicate from public."Booking" where regexp_replace(phone,'\D','','g')=v_phone and "bookingDate"=v_date::text and lower(package)=lower(v_service) and lower(coalesce(order_status,status,'')) not like '%cancel%' limit 1;
  if v_duplicate is not null then raise exception 'Possible duplicate: order % already has this phone, date and service',v_duplicate; end if;
  select greatest(2,count(*)*3)::integer into v_capacity from public."Partner" p where lower(coalesce(p.city,'')) in (lower(v_city),case when v_city='Gurgaon' then 'gurugram' else lower(v_city) end) and lower(coalesce(p.partner_status,p.status,'')) like '%active%';
  select count(*)::integer into v_booked from public."Booking" where "bookingDate"=v_date::text and "preferredSlot"=v_slot and lower(city) in (lower(v_city),case when v_city='Gurgaon' then 'gurugram' else lower(v_city) end) and lower(coalesce(order_status,status,'')) not like '%cancel%';
  if v_booked>=v_capacity then raise exception 'This time slot is full. Choose another slot'; end if;
  v_booking_ref:='FW-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,8)); v_id:=gen_random_uuid()::text;
  insert into public."Booking"(id,"bookingRef","customerName",phone,address,"bikeType","bikeModel","issueDescription","preferredSlot",package,price,status,order_status,"Final_Amount",city,"bookingDate",source,cc,pickup,pickup_status,settlement,payment_settled,updated_by)
  values(v_id,v_booking_ref,trim(p_payload->>'customerName'),v_phone,trim(p_payload->>'address'),v_vehicle,trim(p_payload->>'bikeModel'),nullif(trim(p_payload->>'issueDescription'),''),v_slot,v_service,v_price,'pending','pending',v_price,v_city,v_date::text,'CED',nullif(v_cc,''),'No','No','Pending','Pending','Customer Support Executive');
  insert into public.support_contact_records(purpose,customer_name,phone,city,channel,direction,priority,outcome,owner,assigned_team,case_status,followup_status,linked_order,details)
  values('New Booking',trim(p_payload->>'customerName'),v_phone,v_city,coalesce(p_payload->>'channel','Call'),coalesce(p_payload->>'direction','Incoming'),coalesce(p_payload->>'priority','Normal'),'Booking created','Operations','Operations','Waiting for operations','Not required',v_booking_ref,p_payload)
  returning * into v_case;
  return jsonb_build_object('booking',(select to_jsonb(b) from public."Booking" b where b."bookingRef"=v_booking_ref),'case',to_jsonb(v_case),'availability',jsonb_build_object('booked',v_booked+1,'capacity',v_capacity));
end $$;
revoke execute on function public.create_ced_booking(jsonb) from public,anon;
grant execute on function public.create_ced_booking(jsonb) to authenticated;
