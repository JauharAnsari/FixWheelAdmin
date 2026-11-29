-- Allow an active operation user to complete an open order while keeping
-- already-completed orders locked from subsequent employee edits.
-- Anonymous clients must never be able to mutate production bookings.

revoke update on table public."Booking" from anon;

drop policy if exists booking_update_policy on public."Booking";
drop policy if exists booking_update_active_staff on public."Booking";

create policy booking_update_active_staff
on public."Booking"
for update
to authenticated
using (
  exists (
    select 1
    from public.staff_profiles sp
    where sp.id = (select auth.uid())
      and sp.is_active is true
      and (
        sp.role = 'admin'
        or (
          coalesce("Booking".status, '') not ilike '%completed%'
          and coalesce("Booking".order_status, '') not ilike '%completed%'
          and coalesce("Booking".order_status, '') not ilike '%payment received%'
        )
      )
  )
)
with check (
  exists (
    select 1
    from public.staff_profiles sp
    where sp.id = (select auth.uid())
      and sp.is_active is true
      and sp.role in ('admin', 'employee')
  )
);
