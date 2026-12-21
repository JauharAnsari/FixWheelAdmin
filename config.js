const SUPABASE_URL = "https://grvbunnfnqeyfafcaaaf.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdydmJ1bm5mbnFleWZhZmNhYWFmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzUzNjkyMzgsImV4cCI6MjA5MDk0NTIzOH0.c2Yb3KV-WnAmwiEPVe8Rt6QwlEaw7pZLMBDgXz3iJlQ";

// Share one persistent Auth client on every dashboard screen. Competing Auth
// clients can race refresh-token rotation and make a valid session appear to
// expire. Supabase then refreshes this session automatically in localStorage.
function createFixWheelSupabaseClient() {
  if (window.supabaseClient?.auth) return window.supabaseClient;
  if (!window.supabase?.createClient) throw new Error('Authentication service did not load.');
  window.supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storage: window.localStorage
    }
  });
  // The JavaScript client defaults signOut() to global. Dashboard code should
  // never revoke sessions on a colleague's other browser/device by accident.
  const nativeSignOut = window.supabaseClient.auth.signOut.bind(window.supabaseClient.auth);
  window.supabaseClient.auth.signOut = options => nativeSignOut(options || { scope: 'local' });
  return window.supabaseClient;
}

window.createFixWheelSupabaseClient = createFixWheelSupabaseClient;

// Supabase/PostgREST limits one response to 1,000 rows by default. Always page
// through Booking so older orders remain visible as the table keeps growing.
async function fetchAllBookingRows(client, options = {}) {
  const pageSize = 1000;
  const ascending = options.ascending === true;
  const select = options.select || '*';
  const cacheKey = 'fixwheel_booking_rows_cache_v2';
  const cacheTtlMs = 30 * 1000;
  const sortRows = source => source.slice().sort((left, right) => {
    const leftDate = new Date(left.createdAt || left.created_at || 0).getTime();
    const rightDate = new Date(right.createdAt || right.created_at || 0).getTime();
    const dateOrder = (leftDate || 0) - (rightDate || 0);
    const idOrder = String(left.id || '').localeCompare(String(right.id || ''));
    return (dateOrder || idOrder) * (ascending ? 1 : -1);
  });

  // Large dashboard pages used to download the entire Booking table again on
  // every sidebar navigation. Reuse a very short tab-local snapshot so rapid
  // page switches are immediate, while normal refreshes still see fresh data.
  if (select === '*' && options.forceRefresh !== true) {
    try {
      const cached = JSON.parse(sessionStorage.getItem(cacheKey) || 'null');
      if (cached?.savedAt && Array.isArray(cached.rows) && Date.now() - cached.savedAt < cacheTtlMs) {
        return sortRows(cached.rows);
      }
    } catch (_) {
      sessionStorage.removeItem(cacheKey);
    }
  }
  const rows = [];
  let expectedTotal = null;

  for (let from = 0; ; from += pageSize) {
    const selectOptions = from === 0 ? { count: 'exact' } : undefined;
    let query = client
      .from('Booking')
      .select(select, selectOptions)
      .order('createdAt', { ascending, nullsFirst: false })
      .order('id', { ascending });

    const { data, error, count } = await query.range(from, from + pageSize - 1);
    if (error) throw error;
    if (from === 0 && Number.isFinite(count)) expectedTotal = count;

    const page = data || [];
    rows.push(...page);
    if (page.length < pageSize) break;
  }

  if (expectedTotal !== null && rows.length < expectedTotal) {
    throw new Error(`Only ${rows.length} of ${expectedTotal} orders were loaded. Please retry.`);
  }

  if (select === '*') {
    try {
      const serialized = JSON.stringify({ savedAt: Date.now(), rows });
      // Stay below typical per-origin sessionStorage limits. If the dataset is
      // larger, correctness wins and the cache is simply skipped.
      if (serialized.length < 3_500_000) sessionStorage.setItem(cacheKey, serialized);
    } catch (_) {}
  }

  return rows;
}

window.fetchAllBookingRows = fetchAllBookingRows;

/**
 * Return a valid Supabase access token for dashboard mutations.
 * Local/session storage flags are UI hints only; they must never be treated as
 * database authentication because the Supabase session can expire separately.
 */
async function getFixWheelStaffAccessToken(client) {
  if (!client?.auth) return null;
  const { data, error } = await client.auth.getSession();
  if (error) {
    console.error('Unable to verify the staff session', error);
    return null;
  }
  return data?.session?.access_token || null;
}

function clearFixWheelStaffSession() {
  sessionStorage.removeItem('fixwheel_admin_logged_in');
  localStorage.removeItem('fixwheel_admin_logged_in');
  sessionStorage.removeItem('fixwheel_admin_session_v2');
  localStorage.removeItem('fixwheel_admin_session_v2');
  localStorage.removeItem('fixwheel_staff_role');
  localStorage.removeItem('fixwheel_staff_user');
  sessionStorage.removeItem('fixwheel_booking_rows_cache_v2');
}

window.getFixWheelStaffAccessToken = getFixWheelStaffAccessToken;
window.clearFixWheelStaffSession = clearFixWheelStaffSession;
