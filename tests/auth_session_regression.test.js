const fs = require('fs');
const assert = require('assert');

const config = fs.readFileSync('config.js', 'utf8');
const authGuard = fs.readFileSync('auth_guard.js', 'utf8');
const login = fs.readFileSync('login.html', 'utf8');
const home = fs.readFileSync('home.html', 'utf8');
const sidebar = fs.readFileSync('sidebar.js', 'utf8');
const support = fs.readFileSync('customer_support.html', 'utf8');
const secureGuard = fs.readFileSync('secure_route_guard.js', 'utf8');

assert(config.includes('persistSession: true'), 'Staff sessions must persist across refreshes.');
assert(config.includes('autoRefreshToken: true'), 'Expired access tokens must refresh automatically.');
assert(config.includes("options || { scope: 'local' }"), 'Unscoped logout calls must be made current-device-only.');
assert(authGuard.includes("signOut({ scope: 'local' })"), 'The primary logout must not revoke other devices.');
assert(secureGuard.includes("signOut({ scope: 'local' })"), 'A route verification failure must not revoke other devices.');
assert(!authGuard.includes("login.html?portal=support"), 'Logout must return to canonical login.html.');
assert(!secureGuard.includes("login.html?portal=support"), 'Auth failures must return to canonical login.html.');
assert(login.includes("history.replaceState(null, '', 'login.html')"), 'Legacy portal URLs must normalize to login.html.');
assert(!login.includes('isSupportPortal'), 'Login authorization must be profile-driven, not URL-driven.');
assert(login.includes("profile.role === 'support' ? 'customer_support.html'"), 'Support must route from its verified role.');
assert(login.includes("profile.role === 'employee' ? 'index.html'"), 'Employees must route from their verified role.');
assert(login.includes('config.js?v=2055'), 'The login must cache-bust auth configuration changes.');
assert(login.includes("typeof window.createFixWheelSupabaseClient === 'function'"), 'Login must tolerate a stale cached config during rollout.');
assert(login.includes("emailVal.toLowerCase() === 'support@fixwheel.com'") && login.includes("emailVal = 'support@fixwheel.app'"), 'Both legacy and current Support IDs must reach the verified account.');
assert(home.indexOf('@supabase/supabase-js@2') < home.indexOf('auth_guard.js?v=2056'), 'Admin home must load Supabase before its auth guard.');
assert(home.indexOf('config.js?v=2056') < home.indexOf('auth_guard.js?v=2056'), 'Admin home must load fresh auth configuration before its guard.');
assert(home.includes('sidebar.js?v=2056'), 'Admin home must cache-bust the repaired sidebar lifecycle.');
assert(sidebar.includes('data-role="${role}"'), 'Rendered navigation must record its verified role.');
assert(secureGuard.includes('currentSidebar.dataset.role !== role'), 'The guard must rebuild navigation only when its role is stale.');
assert(support.includes('config.js?v=2056') && support.includes('auth_guard.js?v=2056') && support.includes('sidebar.js?v=2056'), 'Support must load the repaired authentication and navigation assets.');

console.log('Authentication session regression checks passed: 20/20');
