const fs = require('fs');
const assert = require('assert');

const login = fs.readFileSync('login.html', 'utf8');
const support = fs.readFileSync('customer_support.html', 'utf8');
const records = fs.readFileSync('support_records.html', 'utf8');
const sidebar = fs.readFileSync('sidebar.js', 'utf8');
const guard = fs.readFileSync('secure_route_guard.js', 'utf8');

assert(
  login.includes("profile.role === 'support' ? 'customer_support.html'") &&
  !login.includes("isSupportPortal && String(profile.role || '').toLowerCase() !== 'support'"),
  'The canonical staff login must route support by its verified profile role.'
);
assert(
  !login.includes("['support', 'admin'].includes") && !login.includes("['admin', 'support'].includes"),
  'The Support login must never allow admin as a support role.'
);
assert(
  guard.includes("const supportOnlyPages = new Set(['customer_support.html', 'support_records.html'])") &&
  guard.includes("supportOnlyPages.has(path) && role !== 'support'"),
  'Support-only routes must reject both admin and employee accounts.'
);
assert(
  sidebar.includes("const isSupport = role === 'support';") &&
  !sidebar.includes("role === 'support' || new URLSearchParams(location.search).get('support')"),
  'The support sidebar must be selected only by a verified support role, never a query string.'
);
assert(
  sidebar.includes("if (!['admin', 'employee', 'support'].includes(role)) return;"),
  'The sidebar must fail closed until a valid role is available.'
);
assert(
  guard.includes("supportOnlyPages.has(path) && role !== 'support'") &&
  records.includes("String(profile.role||'').toLowerCase()!=='support'"),
  'The shared authoritative guard and support records screen must verify the exact support role.'
);
assert(
  login.includes("emailVal = 'support@fixwheel.app'") &&
  login.includes("emailVal.toLowerCase() === 'support@fixwheel.com'"),
  'The Customer Support login must use the current account while accepting the legacy ID.'
);
assert(
  !support.includes('Support system health') &&
  !support.includes('System health') &&
  !support.includes('renderHealth') &&
  !support.includes("db.from('support_monitoring_events').select") &&
  !support.includes('customer_support_health.js'),
  'The non-working Support System Health panel and its data query must stay removed.'
);

console.log('Customer Support access-boundary checks passed: 8/8');
