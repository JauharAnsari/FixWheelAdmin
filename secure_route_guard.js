/**
 * Authoritative FixWheel route guard.
 * Never authorizes from localStorage: the active Supabase user profile is the
 * only source of truth for role and account status.
 */
(function () {
  const cleanPath = () => (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  const supportOnlyPages = new Set(['customer_support.html', 'support_records.html']);
  const supportPages = new Set([...supportOnlyPages, 'index.html', 'today_orders.html', 'cancelled_orders.html']);
  const employeePages = new Set(['index.html', 'today_orders.html', 'cancelled_orders.html', 'partners.html', 'active_partners.html', 'partner_performance.html']);
  const authKeys = ['fixwheel_admin_logged_in', 'fixwheel_admin_session_v2', 'fixwheel_staff_role', 'fixwheel_staff_user'];

  const clearCachedAccess = () => authKeys.forEach(key => {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  });

  const reveal = () => {
    document.documentElement.classList.remove('fw-auth-verifying');
    document.getElementById('fixwheel-auth-cloak')?.remove();
  };

  const redirect = target => location.replace(target);

  async function waitForClient() {
    const deadline = Date.now() + 8000;
    while (Date.now() < deadline) {
      if (window.supabaseClient?.auth) return window.supabaseClient;
      if (window.supabase?.createClient && typeof SUPABASE_URL !== 'undefined' && typeof SUPABASE_ANON_KEY !== 'undefined') {
        window.supabaseClient = typeof window.createFixWheelSupabaseClient === 'function'
          ? window.createFixWheelSupabaseClient()
          : window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
              auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
            });
        return window.supabaseClient;
      }
      await new Promise(resolve => setTimeout(resolve, 40));
    }
    throw new Error('Secure authentication service did not load.');
  }

  async function verify() {
    const path = cleanPath();
    try {
      const db = await waitForClient();
      const { data: { user }, error: userError } = await db.auth.getUser();
      if (userError || !user) throw new Error('Your secure session has expired.');

      const { data: profile, error: profileError } = await db
        .from('staff_profiles')
        .select('id,email,full_name,role,is_active')
        .eq('id', user.id)
        .single();
      const role = String(profile?.role || '').trim().toLowerCase();
      if (profileError || !profile?.is_active || !['admin', 'employee', 'support'].includes(role)) {
        throw new Error('This staff account is not authorized.');
      }

      window.FIXWHEEL_VERIFIED_ROLE = role;
      window.FIXWHEEL_CURRENT_ROLE = role;
      localStorage.setItem('fixwheel_staff_role', role);
      localStorage.setItem('fixwheel_staff_user', JSON.stringify(profile));

      if (path === 'login.html') {
        redirect(role === 'support' ? 'customer_support.html' : role === 'employee' ? 'index.html' : 'home.html');
        return;
      }

      // Customer Support is a separate workspace, not an alternate admin view.
      // Admin and Operations accounts must never enter support-only routes.
      if (supportOnlyPages.has(path) && role !== 'support') {
        redirect(role === 'employee' ? 'index.html' : 'home.html');
        return;
      }
      if (role === 'support' && !supportPages.has(path)) {
        redirect('customer_support.html');
        return;
      }
      if (role === 'employee' && !employeePages.has(path)) {
        redirect('index.html');
        return;
      }
      if (role === 'support' && !supportOnlyPages.has(path) && new URLSearchParams(location.search).get('support') !== '1') {
        const url = new URL(location.href);
        url.searchParams.set('support', '1');
        redirect(url.href);
        return;
      }

      // Rebuild navigation only after the live profile is verified. This keeps
      // the role boundary strict while guaranteeing the admin sidebar returns.
      const activeKey = window.__fixwheelSidebarActiveKey;
      const currentSidebar = document.querySelector('.sidebar');
      if (currentSidebar && currentSidebar.dataset.role !== role) currentSidebar.remove();
      if (typeof window.renderSidebar === 'function' && activeKey) window.renderSidebar(activeKey);
      document.dispatchEvent(new CustomEvent('fixwheel:role-verified', { detail: { role, profile } }));
      reveal();
    } catch (error) {
      console.error('[SecureRouteGuard]', error);
      try { await window.supabaseClient?.auth?.signOut({ scope: 'local' }); } catch (_) {}
      clearCachedAccess();
      redirect('login.html');
    }
  }

  verify();
})();
