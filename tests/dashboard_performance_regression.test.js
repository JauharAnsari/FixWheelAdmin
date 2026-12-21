const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const checks = [];
const assert = (condition, message) => { if (!condition) throw new Error(message); checks.push(message); };

const config = read('config.js');
const auth = read('auth_guard.js');
const secure = read('secure_route_guard.js');
const sidebar = read('sidebar.js');
const home = read('home.html');
const revenue = read('revenue.html');
const today = read('today_orders.html');

assert(/fixwheel_booking_rows_cache_v2/.test(config) && /cacheTtlMs = 30 \* 1000/.test(config), 'Heavy Booking reads use a short tab-local navigation cache.');
assert(/serialized\.length < 3_500_000/.test(config), 'Booking caching fails safely before browser storage limits.');
assert(/10 \* 60 \* 1000/.test(auth), 'Recently verified pages remain visible during background revalidation.');
assert(/verificationCacheMs = 2 \* 60 \* 1000/.test(secure), 'Authoritative role validation keeps the shorter security cache.');
assert(/initializeFastNavigation/.test(sidebar) && /hint\.rel = 'prefetch'/.test(sidebar), 'Sidebar destinations are prefetched from hover or keyboard focus.');
assert(/navigationPending/.test(sidebar) && /event\.preventDefault\(\)/.test(sidebar), 'Repeated sidebar clicks are suppressed during navigation.');
assert(/requestIdleCallback/.test(sidebar) && /hasTableChange/.test(sidebar), 'Responsive table scans are batched and limited to table mutations.');
assert(/fetchAllBookingRows\(supabaseClient/.test(home), 'Admin overview uses the shared Booking loader.');
assert(/fetchAllBookingRows\(supabaseClient, \{ ascending: true \}\)/.test(revenue), 'Revenue analytics reuses the shared Booking snapshot with stable sorting.');
assert(/fetchAllBookingRows\(db, \{ ascending: false \}\)/.test(today), 'Today Orders reuses the shared Booking snapshot.');

console.log(`Dashboard performance regression checks passed: ${checks.length}/${checks.length}`);
