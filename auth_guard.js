/**
 * FixWheel Admin Dashboard — Global Auth Guard & Access Control
 */
(function() {
  function getCleanPath() {
    const raw = window.location.pathname.split('/').pop() || 'index.html';
    return raw.split('?')[0].split('#')[0].toLowerCase();
  }

  function isUserAuthenticated() {
    return sessionStorage.getItem('fixwheel_admin_logged_in') === 'true' ||
           localStorage.getItem('fixwheel_admin_logged_in') === 'true' ||
           sessionStorage.getItem('fixwheel_admin_session_v2') === 'true' ||
           localStorage.getItem('fixwheel_admin_session_v2') === 'true';
  }

  function getStaffRole() {
    return (localStorage.getItem('fixwheel_staff_role') || 'admin').trim().toLowerCase();
  }
  window.getStaffRole = getStaffRole;

  window.fixwheelLogout = async function() {
    try {
      if (window.supabaseClient && window.supabaseClient.auth) {
        await window.supabaseClient.auth.signOut();
      }
    } catch(e) {
      console.error('Logout error:', e);
    }
    sessionStorage.removeItem('fixwheel_admin_logged_in');
    localStorage.removeItem('fixwheel_admin_logged_in');
    sessionStorage.removeItem('fixwheel_admin_session_v2');
    localStorage.removeItem('fixwheel_admin_session_v2');
    const wasSupport = getStaffRole() === 'support' || ['customer_support.html', 'support_records.html'].includes(getCleanPath());
    localStorage.removeItem('fixwheel_staff_role');
    localStorage.removeItem('fixwheel_staff_user');
    window.location.replace(wasSupport ? 'login.html?portal=support' : 'login.html');
  };

  const currentPath = getCleanPath();
  const isAuth = isUserAuthenticated();
  const role = getStaffRole();

  window.FIXWHEEL_CURRENT_ROLE = role;

  // On Login page: if already logged in, redirect to appropriate start page
  if (currentPath === 'login.html') {
    if (new URLSearchParams(location.search).get('preview') === '1') return;
    if (isAuth) {
      if (role === 'support') {
        window.location.replace('customer_support.html');
      } else if (role === 'employee') {
        window.location.replace('index.html');
      } else {
        window.location.replace('home.html');
      }
    }
    return;
  }

  // On Dashboard pages: if unauthenticated, redirect to login.html
  if (!isAuth) {
    const supportEntry = ['customer_support.html', 'support_records.html'].includes(currentPath) || new URLSearchParams(location.search).get('support') === '1';
    window.location.replace(supportEntry ? 'login.html?portal=support' : 'login.html');
    return;
  }

  if (role === 'support') {
    const supportPages = ['customer_support.html', 'index.html', 'today_orders.html', 'cancelled_orders.html', 'support_records.html'];
    if (!supportPages.includes(currentPath)) {
      window.location.replace('customer_support.html');
      return;
    }
    if (currentPath !== 'customer_support.html' && new URLSearchParams(location.search).get('support') !== '1') {
      const url = new URL(location.href);
      url.searchParams.set('support', '1');
      window.location.replace(url.href);
      return;
    }
  }

  // Role Restriction: Employee is restricted to orders and partner operations pages.
  if (role === 'employee') {
    const allowedPages = [
      'index.html',
      'today_orders.html',
      'cancelled_orders.html',
      'partners.html',
      'active_partners.html',
      'partner_performance.html'
    ];
    const isAllowed = allowedPages.includes(currentPath);

    if (!isAllowed) {
      console.warn(`[AuthGuard] Access denied for employee to "${currentPath}". Redirecting to index.html`);
      window.location.replace('index.html');
    }
  }

  // Employee UI Customization: Hide Download CSV and Revenue cards for employee role
  function applyEmployeeUIElements() {
    const staffUserStr = localStorage.getItem('fixwheel_staff_user');
    if (staffUserStr) {
      try {
        const sUser = JSON.parse(staffUserStr);
        if (sUser.email === 'employee@fixwheel.com' || (getStaffRole() === 'employee' && (!sUser.email || sUser.email.includes('employee@')))) {
          sUser.email = 'Mdarzoo@fixwheel.app';
          localStorage.setItem('fixwheel_staff_user', JSON.stringify(sUser));
        }
        const emailEl = document.getElementById('admin-email');
        if (emailEl && sUser.email) {
          emailEl.textContent = sUser.email;
        }
      } catch(e){}
    } else if (getStaffRole() === 'employee') {
      const emailEl = document.getElementById('admin-email');
      if (emailEl) emailEl.textContent = 'Mdarzoo@fixwheel.app';
    }

    if (getStaffRole() === 'employee') {
      const csvBtn = document.getElementById('download-csv');
      if (csvBtn) csvBtn.style.display = 'none';

      const revTodayCard = document.getElementById('card-revenue-today');
      if (revTodayCard) revTodayCard.style.display = 'none';

      const totalRevCard = document.getElementById('card-total-revenue');
      if (totalRevCard) totalRevCard.style.display = 'none';

      const statGrid = document.querySelector('.fw-stat-grid');
      if (statGrid) statGrid.style.gridTemplateColumns = 'repeat(3, minmax(0, 1fr))';
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', applyEmployeeUIElements);
  } else {
    applyEmployeeUIElements();
  }
})();
