-- Backfill lifecycle deadlines for contact records created before case management.
update public.support_contact_records
set sla_due_at = created_at + case
  when lower(coalesce(priority,'')) in ('safety escalation','safety critical') then interval '1 hour'
  when lower(coalesce(priority,'')) = 'urgent' then interval '4 hours'
  else interval '24 hours'
end
where sla_due_at is null;
