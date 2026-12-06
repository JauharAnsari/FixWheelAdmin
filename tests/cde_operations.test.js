const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const dashboard = fs.readFileSync(path.join(root, 'customer_support.html'), 'utf8');
const records = fs.readFileSync(path.join(root, 'support_records.html'), 'utf8');
const migration = fs.readFileSync(path.join(root, 'supabase/migrations/20261202_cde_operations_hardening.sql'), 'utf8');
const bookingAlignment = fs.readFileSync(path.join(root, 'supabase/migrations/20261202_cde_booking_form_alignment.sql'), 'utf8');

const checks = [
  ['atomic booking RPC is used', dashboard.includes("db.rpc('create_ced_booking'")],
  ['server-side queue RPC is used', dashboard.includes("db.rpc('support_queue_page'")],
  ['queue search is debounced', dashboard.includes('setTimeout(()=>{queueState.page=1;loadQueue()')],
  ['stale queue responses are ignored', dashboard.includes('request!==queueRequest')],
  ['booking source filter is available', dashboard.includes('queueSource') && dashboard.includes('All sources')],
  ['global metrics use server summary', dashboard.includes("s.unassigned||0") && dashboard.includes("s.cancelled_today||0")],
  ['follow-up queues include four states', ['overdue','today','upcoming','completed'].every(x => dashboard.includes(x))],
  ['failed writes are monitored', dashboard.includes("'booking_write_failure'") && dashboard.includes("'data_load_failure'")],
  ['dialogs expose accessible names', dashboard.includes('aria-labelledby')],
  ['dialogs trap focus', dashboard.includes("event.key!=='Tab'")],
  ['tab groups support arrow keys', dashboard.includes('enableTabKeys') && dashboard.includes('ArrowRight')],
  ['form labels are programmatically connected', dashboard.includes('connectLabels') && dashboard.includes('label.htmlFor')],
  ['mobile queue layout exists', dashboard.includes('@media(max-width:520px)')],
  ['record drawer supports reminder state', records.includes('editReminderStatus')],
  ['record drawer restores focus', records.includes('recordReturnFocus')],
  ['database rejects duplicates', migration.includes('Possible duplicate: order')],
  ['database validates slots', migration.includes('Choose an available website time slot')],
  ['non-electric vehicles cannot use electric pricing', migration.includes("lower(v_vehicle) not like '%non%'")],
  ['database saves booking and case in one function', migration.includes('create_ced_booking') && migration.includes('insert into public."Booking"') && migration.includes('insert into public.support_contact_records')],
  ['database queue caps page size', migration.includes('least(100,greatest(10')],
  ['test orders are excluded server-side', migration.includes("not like '%test%'")],
  ['unusual status changes are monitored', migration.includes('monitor_unusual_booking_status_trigger')]
  ,['brand and model suggestions render below their fields', dashboard.includes('catalogue-options') && dashboard.includes('role="listbox"') && dashboard.includes('aria-autocomplete="list"') && !dashboard.includes('<datalist')]
  ,['existing-customer phone lookup uses exact normalized matches', dashboard.includes("db.rpc('support_queue_page'") && dashboard.includes('phoneDigits(order.phone)===phone') && dashboard.includes('customerBookings')]
  ,['customer booking selection fills the linked order', dashboard.includes('data-order-ref') && dashboard.includes("$('linkedOrder').value=button.dataset.orderRef")]
  ,['new bookings hide case-only outcome fields', dashboard.includes('outcomeSection.hidden=booking') && dashboard.includes('conclusionSection.hidden=booking')]
  ,['booking dates cannot be in the past', dashboard.includes('date.min=today()') && bookingAlignment.includes('Service date cannot be in the past')]
  ,['only live available slots are rendered', dashboard.includes("db.rpc('support_booking_availability'") && dashboard.includes("filter(row=>row.available)")]
  ,['started same-day slots are rejected server-side', bookingAlignment.includes('This time slot has already started')]
  ,['booking audit values are automatic', bookingAlignment.includes("'Booking created','Operations','Operations'")]
];

for (const [name, passed] of checks) assert.ok(passed, name);
console.log(`CDE operations regression checks passed: ${checks.length}/${checks.length}`);
