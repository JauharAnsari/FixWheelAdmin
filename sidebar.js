/**
 * FixWheel Admin Dashboard — Unified Sidebar & Global Search Command Palette
 */

function renderSidebar(activeKey) {
  window.__fixwheelSidebarActiveKey = activeKey;
  const init = () => {
    // 1. Render Sidebar if missing
    if (!document.querySelector('.sidebar')) {
      const role = window.FIXWHEEL_VERIFIED_ROLE || window.FIXWHEEL_CURRENT_ROLE || localStorage.getItem('fixwheel_staff_role') || '';
      // Fail closed while the authoritative role check is still running.
      // A query string must never be able to select a privileged workspace.
      if (!['admin', 'employee', 'support'].includes(role)) return;
      const isSupport = role === 'support';
      const isEmployee = (role === 'employee');

      let navGroupsHtml = '';

      if (isSupport) {
        navGroupsHtml = `
          <div class="nav-group">
            <div class="nav-group-title">Customer Support</div>
            <a href="customer_support.html?support=1" class="nav-item ${activeKey === 'support_overview' ? 'active' : ''}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>Support Overview</a>
          </div>
          <div class="nav-group">
            <div class="nav-group-title">Orders</div>
            <a href="today_orders.html?support=1" class="nav-item ${activeKey === 'today_orders' ? 'active' : ''}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="3" y="5" width="18" height="16" rx="2"></rect><path d="M16 3v4M8 3v4M3 10h18"></path></svg>Today Orders</a>
            <a href="index.html?support=1" class="nav-item ${activeKey === 'order_status' ? 'active' : ''}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><path d="M8 13h8M8 17h8"></path></svg>Order Status</a>
            <a href="index.html?support=1&view=total" class="nav-item ${activeKey === 'total_orders' ? 'active' : ''}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M4 6h16M4 12h16M4 18h16"></path></svg>Total Orders</a>
            <a href="index.html?support=1&view=outside" class="nav-item ${activeKey === 'outside_orders' ? 'active' : ''}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 2v20M2 12h20"></path></svg>Outside Orders</a>
            <a href="cancelled_orders.html?support=1" class="nav-item ${activeKey === 'cancelled_orders' ? 'active' : ''}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="9"></circle><path d="m9 9 6 6M15 9l-6 6"></path></svg>Cancellation Orders</a>
          </div>
          <div class="nav-group">
            <div class="nav-group-title">Contact Records</div>
            <a href="support_records.html?support=1" class="nav-item ${activeKey === 'support_records' ? 'active' : ''}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M4 4h16v16H4z"></path><path d="M8 9h8M8 13h8M8 17h5"></path></svg>CED Records</a>
          </div>`;
      } else if (isEmployee) {
        navGroupsHtml = `
          <!-- Orders Group -->
          <div class="nav-group">
            <div class="nav-group-title">Orders</div>
            <a href="today_orders.html?v=2035" class="nav-item ${activeKey === 'today_orders' ? 'active' : ''}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="3" y="5" width="18" height="16" rx="2"></rect><path d="M16 3v4M8 3v4M3 10h18"></path><path d="M8 14h3M8 17h6"></path></svg>
              Today Orders
            </a>
            <a href="index.html?v=2051" class="nav-item ${activeKey === 'order_status' ? 'active' : ''}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line></svg>
              Order Status
            </a>
            <a href="index.html?view=total&v=2051" class="nav-item ${activeKey === 'total_orders' ? 'active' : ''}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M4 6h16M4 12h16M4 18h16"></path></svg>Total Orders</a>
            <a href="index.html?view=outside&v=2051" class="nav-item ${activeKey === 'outside_orders' ? 'active' : ''}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 2v20M2 12h20"></path></svg>Outside Orders</a>
            <a href="cancelled_orders.html?v=2031" class="nav-item ${activeKey === 'cancelled_orders' ? 'active' : ''}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="9"></circle><path d="m9 9 6 6M15 9l-6 6"></path></svg>
              Cancelled Orders
            </a>
          </div>

          <!-- Partners Group -->
          <div class="nav-group">
            <div class="nav-group-title">Partners</div>
            <a href="active_partners.html?v=2027" class="nav-item ${activeKey === 'active_partners' || activeKey === 'all_partners' ? 'active' : ''}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
              Partners
            </a>
            <a href="partner_performance.html?v=2029" class="nav-item ${activeKey === 'partner_performance' ? 'active' : ''}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3 3v18h18"></path><path d="M7 16v2"></path><path d="M12 11v7"></path><path d="M17 6v12"></path><path d="m6 12 5-5 4 3 5-6"></path></svg>
              Partner Performance
            </a>
          </div>
        `;
      } else {
        navGroupsHtml = `
          <!-- Overview Group -->
          <div class="nav-group">
            <div class="nav-group-title">Overview</div>
            <a href="home.html?v=2027" class="nav-item ${activeKey === 'dashboard' ? 'active' : ''}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="3" y="3" width="7" height="7" rx="1"></rect><rect x="14" y="3" width="7" height="7" rx="1"></rect><rect x="14" y="14" width="7" height="7" rx="1"></rect><rect x="3" y="14" width="7" height="7" rx="1"></rect></svg>
              Dashboard
            </a>
            <a href="live_ops.html?v=2027" class="nav-item ${activeKey === 'live_ops' ? 'active' : ''}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
              Live Ops
            </a>
          </div>

          <!-- Orders Group -->
          <div class="nav-group">
            <div class="nav-group-title">Orders</div>
            <a href="today_orders.html?v=2035" class="nav-item ${activeKey === 'today_orders' ? 'active' : ''}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="3" y="5" width="18" height="16" rx="2"></rect><path d="M16 3v4M8 3v4M3 10h18"></path><path d="M8 14h3M8 17h6"></path></svg>
              Today Orders
            </a>
            <a href="index.html?v=2051" class="nav-item ${activeKey === 'order_status' ? 'active' : ''}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line></svg>
              Order Status
            </a>
            <a href="index.html?view=total&v=2051" class="nav-item ${activeKey === 'total_orders' ? 'active' : ''}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M4 6h16M4 12h16M4 18h16"></path></svg>Total Orders</a>
            <a href="index.html?view=outside&v=2051" class="nav-item ${activeKey === 'outside_orders' ? 'active' : ''}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 2v20M2 12h20"></path></svg>Outside Orders</a>
            <a href="partner_payouts.html?v=2032" class="nav-item ${activeKey === 'settlements' || activeKey === 'payouts' ? 'active' : ''}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M4 4h16v16H4z"></path><path d="M8 9h8M8 13h5M15 16h1"></path></svg>
              Settlements
            </a>
            <a href="cancelled_orders.html?v=2031" class="nav-item ${activeKey === 'cancelled_orders' ? 'active' : ''}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="9"></circle><path d="m9 9 6 6M15 9l-6 6"></path></svg>
              Cancelled Orders
            </a>
          </div>

          <!-- Analytics Group -->
          <div class="nav-group">
            <div class="nav-group-title">Analytics</div>
            <a href="service_analytics.html?v=2028" class="nav-item ${activeKey === 'service_analytics' ? 'active' : ''}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><line x1="4" y1="20" x2="4" y2="10"></line><line x1="10" y1="20" x2="10" y2="4"></line><line x1="16" y1="20" x2="16" y2="14"></line><line x1="22" y1="20" x2="22" y2="7"></line></svg>
              Service Demand
            </a>
            <a href="revenue.html?v=2030" class="nav-item ${activeKey === 'revenue' ? 'active' : ''}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3 3v18h18"></path><path d="m7 16 4-5 4 3 5-7"></path></svg>
              Revenue Analytics
            </a>
            <a href="coverage.html?v=2027" class="nav-item ${activeKey === 'coverage' ? 'active' : ''}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
              Cities & Localities
            </a>
          </div>

          <!-- Partners Group -->
          <div class="nav-group">
            <div class="nav-group-title">Partners</div>
            <a href="active_partners.html?v=2027" class="nav-item ${activeKey === 'active_partners' || activeKey === 'all_partners' ? 'active' : ''}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
              Active Partners
            </a>
            <a href="pending_partners.html?v=2027" class="nav-item ${activeKey === 'pending_partners' ? 'active' : ''}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="8.5" cy="7" r="4"></circle><line x1="20" y1="8" x2="20" y2="14"></line><line x1="23" y1="11" x2="17" y2="11"></line></svg>
              Pending Approval
            </a>
            <a href="partner_workload.html?v=2027" class="nav-item ${activeKey === 'partner_workload' ? 'active' : ''}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>
              Partner Workload
            </a>
            <a href="partner_performance.html?v=2029" class="nav-item ${activeKey === 'partner_performance' ? 'active' : ''}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3 3v18h18"></path><path d="M7 16v2"></path><path d="M12 11v7"></path><path d="M17 6v12"></path><path d="m6 12 5-5 4 3 5-6"></path></svg>
              Partner Performance
            </a>
          </div>

          <!-- Customers Group -->
          <div class="nav-group">
            <div class="nav-group-title">Customers</div>
            <a href="customers.html?v=2027" class="nav-item ${activeKey === 'customer_list' ? 'active' : ''}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
              Customer List
            </a>
            <a href="queries.html?v=2027" class="nav-item ${activeKey === 'queries' ? 'active' : ''}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
              Customer Queries
            </a>
            <a href="support_records.html" class="nav-item ${activeKey === 'support_records' ? 'active' : ''}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M4 4h16v16H4z"></path><path d="M8 9h8M8 13h8M8 17h5"></path></svg>
              CED Records
            </a>
            <a href="disputes.html?v=2027" class="nav-item ${activeKey === 'disputes' ? 'active' : ''}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>
              Disputes
            </a>
            <a href="blocked_customers.html?v=2027" class="nav-item ${activeKey === 'blocked_customers' ? 'active' : ''}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="10"></circle><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"></line></svg>
              Blocked / Flagged
            </a>
          </div>

          <!-- Finance Group -->
          <div class="nav-group">
            <div class="nav-group-title">Finance</div>
            <a href="refunds.html?v=2027" class="nav-item ${activeKey === 'refunds' ? 'active' : ''}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><polyline points="1 4 1 10 7 10"></polyline><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"></path></svg>
              Refunds
            </a>
            <a href="expenses.html?v=2040" class="nav-item ${activeKey === 'expenses' ? 'active' : ''}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M6 2h12v20l-3-2-3 2-3-2-3 2V2z"></path><path d="M9 7h6M9 11h6M9 15h3"></path></svg>
              Expenses
            </a>
          </div>

          <!-- Content Group -->
          <div class="nav-group">
            <div class="nav-group-title">Content</div>
            <a href="pages.html?v=2027" class="nav-item ${activeKey === 'pages' ? 'active' : ''}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line></svg>
              Pages & Sitemap
            </a>
            <a href="bike_type_pages.html?v=2027" class="nav-item ${activeKey === 'bike_type' ? 'active' : ''}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="10"></circle><path d="M12 8v8M8 12h8"></path></svg>
              Bike Types
            </a>
          </div>

          <!-- Team Group -->
          <div class="nav-group">
            <div class="nav-group-title">Team</div>
            <a href="notifications.html?v=2027" class="nav-item ${activeKey === 'notifications' ? 'active' : ''}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>
              Notification Logs
            </a>
            <a href="settings.html?v=2027" class="nav-item ${activeKey === 'settings' ? 'active' : ''}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>
              Settings
            </a>
          </div>

          <!-- Dev Tools Group -->
          <div class="nav-group dev-tools">
            <div class="nav-group-title">Dev Tools</div>
            <a href="test_orders.html?v=2027" class="nav-item ${activeKey === 'test_orders' ? 'active' : ''}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline></svg>
              Test Orders
            </a>
          </div>

          <div class="nav-group">
            <div class="nav-group-title">Access</div>
            <a href="access.html?v=2041" class="nav-item ${activeKey === 'access' ? 'active' : ''}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="8" cy="15" r="4"></circle><path d="m11 12 8-8M15 4h4v4"></path><path d="M4 21h8"></path></svg>
              Access
            </a>
          </div>
        `;
      }

      const sidebarHtml = `
        <aside class="sidebar" id="app-sidebar" data-role="${role}" aria-label="Primary navigation">
          <div class="sidebar-header">
            <img src="fixwheel_icon.png" alt="FixWheel Logo" class="sidebar-logo" onerror="this.src='data:image/svg+xml;utf8,<svg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'%23ef4444\' width=\'32\' height=\'32\'><rect x=\'4\' y=\'4\' width=\'16\' height=\'16\' rx=\'4\' fill=\'%23ef4444\'/><path d=\'M9 17v-8h3a2.5 2.5 0 0 1 0 5h-3v3H9z\' fill=\'white\'/></svg>'">
            <div class="sidebar-brand-text">
              <span class="sidebar-title">FixWheel</span>
              <span class="sidebar-subtitle">${isSupport ? 'Support Workspace' : isEmployee ? 'Operation Dashboard' : 'Admin Panel'}</span>
            </div>
          </div>

          <nav class="sidebar-nav">
            ${navGroupsHtml}
          </nav>

          <div class="sidebar-footer" style="padding:16px; border-top:1px solid var(--border); margin-top:auto;">
            <button onclick="window.fixwheelLogout && window.fixwheelLogout()" class="nav-item" style="width:100%; border:none; background:transparent; cursor:pointer; color:var(--red); font-weight:600; display:flex; align-items:center; gap:8px;">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>
              Logout
            </button>
          </div>
        </aside>
      `;

      const container = document.createElement('div');
      container.innerHTML = sidebarHtml;
      document.body.prepend(container.firstElementChild);
    }

    // 2. Prepare the responsive navigation shell
    const sidebar = document.querySelector('.sidebar');
    const topbar = document.querySelector('.topbar');

    if (sidebar && topbar) {
      let navToggle = document.querySelector('.mobile-nav-toggle');
      if (!navToggle) {
        navToggle = document.createElement('button');
        navToggle.type = 'button';
        navToggle.className = 'mobile-nav-toggle';
        navToggle.setAttribute('aria-label', 'Open navigation menu');
        navToggle.setAttribute('aria-controls', 'app-sidebar');
        navToggle.setAttribute('aria-expanded', 'false');
        navToggle.innerHTML = `
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><line x1="4" y1="7" x2="20" y2="7"></line><line x1="4" y1="12" x2="20" y2="12"></line><line x1="4" y1="17" x2="20" y2="17"></line></svg>
          <span class="mobile-nav-label">Menu</span>
        `;
        topbar.prepend(navToggle);
      }

      let backdrop = document.querySelector('.sidebar-backdrop');
      if (!backdrop) {
        backdrop = document.createElement('button');
        backdrop.type = 'button';
        backdrop.className = 'sidebar-backdrop';
        backdrop.setAttribute('aria-label', 'Close navigation menu');
        document.body.appendChild(backdrop);
      }

      initializeMobileNavigation(sidebar, navToggle, backdrop);
      initializeFastNavigation(sidebar);
    }

    prepareResponsiveTables();
    prepareMobileFilters();

    // 3. Inject Global Search Trigger into Topbar if present
    const topbarRight = document.querySelector('.topbar-right');
    const isSupportMode = (window.FIXWHEEL_VERIFIED_ROLE || window.FIXWHEEL_CURRENT_ROLE) === 'support';
    if (isSupportMode) {
      document.body.classList.add('support-mode');
      document.title = document.title.replace('Admin Dashboard', 'Customer Support');
      const csvButton = document.getElementById('download-csv');
      if (csvButton) { csvButton.hidden = true; csvButton.style.setProperty('display', 'none', 'important'); }
      document.querySelectorAll('footer, .footer').forEach(node => {
        node.innerHTML = node.innerHTML.replace('Admin Panel', 'Customer Support Workspace');
      });
    }
    if (topbarRight && !isSupportMode && !document.querySelector('.global-search-trigger')) {
      const searchBtn = document.createElement('button');
      searchBtn.className = 'global-search-trigger';
      searchBtn.onclick = window.openGlobalSearchModal;
      searchBtn.innerHTML = `
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
        <span>Search pages, settings...</span>
        <kbd>Ctrl K</kbd>
      `;
      topbarRight.prepend(searchBtn);
    }

    // 4. Inject Command Palette Modal if missing
    if (!isSupportMode) injectCommandPaletteModal();
  };

  if (document.body) {
    init();
  } else {
    document.addEventListener('DOMContentLoaded', init);
  }
}

function initializeFastNavigation(sidebar) {
  if (sidebar.dataset.fastNavigationReady === 'true') return;
  sidebar.dataset.fastNavigationReady = 'true';

  let prefetchedUrl = '';
  const prefetch = link => {
    const href = link?.href;
    if (!href || href === location.href || href === prefetchedUrl) return;
    prefetchedUrl = href;
    const hint = document.createElement('link');
    hint.rel = 'prefetch';
    hint.href = href;
    hint.dataset.fixwheelPrefetch = 'true';
    document.head.appendChild(hint);
  };

  sidebar.addEventListener('pointerover', event => prefetch(event.target.closest('a.nav-item')),
    { passive: true });
  sidebar.addEventListener('focusin', event => prefetch(event.target.closest('a.nav-item')));
  sidebar.addEventListener('click', event => {
    const link = event.target.closest('a.nav-item');
    if (!link || event.defaultPrevented || event.button > 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (sidebar.dataset.navigationPending === 'true') {
      event.preventDefault();
      return;
    }
    sidebar.dataset.navigationPending = 'true';
    link.setAttribute('aria-current', 'page');
    link.setAttribute('aria-busy', 'true');
    document.documentElement.classList.add('fw-navigation-pending');
  });
}

function initializeMobileNavigation(sidebar, toggle, backdrop) {
  if (sidebar.dataset.mobileNavReady === 'true') return;
  sidebar.dataset.mobileNavReady = 'true';

  const mobileQuery = window.matchMedia('(max-width: 860px)');

  const setOpen = (shouldOpen, returnFocus = false) => {
    const isMobile = mobileQuery.matches;
    const open = isMobile && shouldOpen;

    sidebar.classList.toggle('mobile-open', open);
    backdrop.classList.toggle('active', open);
    document.body.classList.toggle('mobile-nav-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    sidebar.setAttribute('aria-hidden', String(isMobile && !open));
    sidebar.inert = isMobile && !open;

    if (open) {
      const activeLink = sidebar.querySelector('.nav-item.active') || sidebar.querySelector('.nav-item');
      if (activeLink) requestAnimationFrame(() => activeLink.focus());
    } else if (returnFocus && document.contains(toggle)) {
      toggle.focus();
    }
  };

  toggle.addEventListener('click', () => {
    setOpen(!sidebar.classList.contains('mobile-open'), true);
  });
  backdrop.addEventListener('click', () => setOpen(false, true));
  sidebar.querySelectorAll('.nav-item').forEach(link => {
    link.addEventListener('click', () => setOpen(false));
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && sidebar.classList.contains('mobile-open')) {
      setOpen(false, true);
    }
  });

  const syncWithViewport = () => setOpen(false);
  if (mobileQuery.addEventListener) {
    mobileQuery.addEventListener('change', syncWithViewport);
  } else {
    mobileQuery.addListener(syncWithViewport);
  }
  syncWithViewport();
}

function prepareResponsiveTables() {
  const wrapTables = root => {
    const tables = root.matches && root.matches('table') ? [root] : root.querySelectorAll('table');
    tables.forEach(table => {
      if (table.parentElement && table.parentElement.classList.contains('mobile-table-scroll')) return;

      const wrapper = document.createElement('div');
      wrapper.className = 'mobile-table-scroll';
      wrapper.setAttribute('role', 'region');
      wrapper.setAttribute('aria-label', 'Scrollable data table');
      wrapper.tabIndex = 0;

      const hint = document.createElement('div');
      hint.className = 'mobile-table-hint';
      hint.setAttribute('aria-hidden', 'true');
      hint.textContent = 'Swipe for more columns →';
      table.parentNode.insertBefore(hint, table);
      table.parentNode.insertBefore(wrapper, table);
      wrapper.appendChild(table);
    });
  };

  wrapTables(document);

  const contentRoot = document.querySelector('.main-wrapper');
  if (!contentRoot || contentRoot.dataset.tableObserverReady === 'true') return;
  contentRoot.dataset.tableObserverReady = 'true';

  let responsiveScanScheduled = false;
  const scheduleResponsiveScan = () => {
    if (responsiveScanScheduled) return;
    responsiveScanScheduled = true;
    const run = () => {
      responsiveScanScheduled = false;
      wrapTables(contentRoot);
    };
    if ('requestIdleCallback' in window) requestIdleCallback(run, { timeout: 250 });
    else setTimeout(run, 32);
  };
  const observer = new MutationObserver(mutations => {
    const hasTableChange = mutations.some(mutation => [...mutation.addedNodes].some(node =>
      node.nodeType === Node.ELEMENT_NODE && (node.matches?.('table') || node.querySelector?.('table'))
    ));
    if (hasTableChange) scheduleResponsiveScan();
  });
  observer.observe(contentRoot, { childList: true, subtree: true });
}

function prepareMobileFilters() {
  document.querySelectorAll('.filter-bar').forEach((filterBar, index) => {
    if (filterBar.dataset.mobileFilterReady === 'true') return;
    filterBar.dataset.mobileFilterReady = 'true';
    filterBar.dataset.mobileCollapsible = 'true';

    if (!filterBar.id) filterBar.id = `mobile-filter-panel-${index + 1}`;

    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'mobile-filter-toggle';
    toggle.setAttribute('aria-controls', filterBar.id);
    toggle.setAttribute('aria-expanded', 'false');
    toggle.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 5h16M7 12h10M10 19h4"></path></svg>
      <span>Show filters</span>
    `;

    toggle.addEventListener('click', () => {
      const expanded = filterBar.classList.toggle('mobile-expanded');
      toggle.setAttribute('aria-expanded', String(expanded));
      const label = toggle.querySelector('span');
      if (label) label.textContent = expanded ? 'Hide filters' : 'Show filters';
    });

    filterBar.parentNode.insertBefore(toggle, filterBar);
  });
}

// ─── Global Command Palette Search Engine ───

const SEARCH_DATABASE = [
  // Pages & Navigation
  { type: 'page', title: 'Dashboard Overview', sub: 'Overview · Main KPIs & Revenue', icon: '🏠', url: 'home.html?v=2027' },
  { type: 'page', title: 'Live Ops Dispatch', sub: 'Overview · Realtime Dispatch & SLA Queue', icon: '⚡', url: 'live_ops.html?v=2027' },
  { type: 'page', title: 'All Orders Management', sub: 'Orders · Complete Production Orders', icon: '📋', url: 'index.html?v=2027' },
  { type: 'page', title: 'Today Orders', sub: 'Orders · Pending, In Progress, Completed & Cancelled Today', icon: '📅', url: 'today_orders.html?v=2035' },
  { type: 'page', title: 'Cancelled Orders', sub: 'Orders · Cancellation Intelligence', icon: '✕', url: 'cancelled_orders.html?v=2031' },
  { type: 'page', title: 'Customer Queries', sub: 'Customers · Support Tickets & Inquiries', icon: '💬', url: 'queries.html?v=2027' },
  { type: 'page', title: 'Order Disputes', sub: 'Customers · Customer & Mechanic Complaints', icon: '⚖️', url: 'disputes.html?v=2027' },
  { type: 'page', title: 'Service Demand Analytics', sub: 'Analytics · Service Bookings by Date', icon: '📊', url: 'service_analytics.html?v=2028' },
  { type: 'page', title: 'Active Partners', sub: 'Partners · Active Mechanics & On-Duty Garages', icon: '👥', url: 'active_partners.html?v=2027' },
  { type: 'page', title: 'Total Partners Directory', sub: 'Partners · All Registered Garages', icon: '🏪', url: 'partners.html?v=2027' },
  { type: 'page', title: 'Pending Approval', sub: 'Partners · Onboarding Approvals', icon: '⏳', url: 'pending_partners.html?v=2027' },
  { type: 'page', title: 'Partner Workload', sub: 'Partners · Workload Distribution', icon: '⚡', url: 'partner_workload.html?v=2027' },
  { type: 'page', title: 'Partner Performance', sub: 'Partners · Completed & Cancelled Jobs by Date', icon: '📈', url: 'partner_performance.html?v=2029' },
  { type: 'page', title: 'Settlements', sub: 'Orders · Completed Order Settlements', icon: '💰', url: 'partner_payouts.html?v=2032' },
  { type: 'page', title: 'Customer Directory', sub: 'Customers · User Profiles & Registered Riders', icon: '👤', url: 'customers.html?v=2027' },
  { type: 'page', title: 'Blocked / Flagged Customers', sub: 'Customers · Flagged Accounts', icon: '🚫', url: 'blocked_customers.html?v=2027' },
  { type: 'page', title: 'Cities & Localities Coverage', sub: 'Analytics · Operational Areas', icon: '🗺️', url: 'coverage.html?v=2027' },
  { type: 'page', title: 'Revenue Analytics', sub: 'Analytics · GMV, Orders & Revenue Reports', icon: '💵', url: 'revenue.html?v=2030' },
  { type: 'page', title: 'Refunds Queue', sub: 'Finance · Customer Refund Processing', icon: '🔄', url: 'refunds.html?v=2027' },
  { type: 'page', title: 'Expenses', sub: 'Finance · Operating Cost Ledger', icon: '🧾', url: 'expenses.html?v=2040' },
  { type: 'page', title: 'Pages & Sitemap Inventory', sub: 'Content · All Public Website Pages & Health Check', icon: '📄', url: 'pages.html?v=2027' },
  { type: 'page', title: 'Bike Types Sitemap Inventory', sub: 'Content · All 2,268 Service-City-Locality Pages', icon: '🏍️', url: 'bike_type_pages.html?v=2027' },
  { type: 'page', title: 'Notification Logs', sub: 'Team · Push & SMS Activity Logs', icon: '🔔', url: 'notifications.html?v=2027' },
  { type: 'page', title: 'Settings & Configurations', sub: 'Team · System Settings, Pricing & Keys', icon: '⚙️', url: 'settings.html?v=2027' },
  { type: 'page', title: 'Test Orders Sandbox', sub: 'Dev Tools · App Sandbox Orders', icon: '🧪', url: 'test_orders.html?v=2027' },

  // Settings & Actions
  { type: 'setting', title: 'Toggle Light / Dark Theme', sub: 'Action · Switch color scheme', icon: '🌗', action: 'toggle_theme' },
  { type: 'setting', title: 'Admin Account & Security Settings', sub: 'Setting · Password, Email & 2FA', icon: '🔐', url: 'settings.html#security' },
  { type: 'setting', title: 'Service Rate & Commission Pricing', sub: 'Setting · Standard Rates & Platform Fees', icon: '🏷️', url: 'settings.html#pricing' },
  { type: 'setting', title: 'API Keys & Third-Party Integrations', sub: 'Setting · Supabase, Maps, SMS & Payment Keys', icon: '🔑', url: 'settings.html#api' },
  { type: 'setting', title: 'Payment Gateway Configuration', sub: 'Setting · UPI, Razorpay & Cash Settings', icon: '💳', url: 'settings.html#payments' },
  { type: 'setting', title: 'Notification & Email Preferences', sub: 'Setting · Admin Alerts & Customer SMS', icon: '📩', url: 'settings.html#notifications' },
  { type: 'setting', title: 'System Diagnostics & Data Backup', sub: 'Setting · Database Backups & Diagnostics', icon: '🛠️', url: 'settings.html#system' }
];

function injectCommandPaletteModal() {
  if (document.getElementById('global-search-modal')) return;

  const modalHtml = `
    <div class="cmd-modal-overlay" id="global-search-modal" onclick="if(event.target === this) closeGlobalSearchModal()">
      <div class="cmd-palette-card">
        <div class="cmd-input-wrap">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
          <input type="text" id="cmd-search-input" class="cmd-input" placeholder="Type a command, page name, or setting..." oninput="filterGlobalSearch(this.value)">
          <span class="cmd-esc-badge">ESC to close</span>
        </div>
        <div class="cmd-results-list" id="cmd-results-list">
          <!-- Dynamically populated -->
        </div>
      </div>
    </div>
  `;

  const div = document.createElement('div');
  div.innerHTML = modalHtml;
  document.body.appendChild(div.firstElementChild);

  // Keyboard shortcut listener: Ctrl + K or Cmd + K
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      window.toggleGlobalSearchModal();
    }
    if (e.key === 'Escape') {
      window.closeGlobalSearchModal();
    }
  });
}

window.openGlobalSearchModal = function() {
  const modal = document.getElementById('global-search-modal');
  if (!modal) return;
  modal.classList.add('active');
  const input = document.getElementById('cmd-search-input');
  if (input) {
    input.value = '';
    input.focus();
    filterGlobalSearch('');
  }
};

window.closeGlobalSearchModal = function() {
  const modal = document.getElementById('global-search-modal');
  if (modal) modal.classList.remove('active');
};

window.toggleGlobalSearchModal = function() {
  const modal = document.getElementById('global-search-modal');
  if (modal && modal.classList.contains('active')) {
    window.closeGlobalSearchModal();
  } else {
    window.openGlobalSearchModal();
  }
};

function filterGlobalSearch(query) {
  const container = document.getElementById('cmd-results-list');
  if (!container) return;

  const role = window.FIXWHEEL_VERIFIED_ROLE || window.FIXWHEEL_CURRENT_ROLE || localStorage.getItem('fixwheel_staff_role') || '';
  const isEmployee = (role === 'employee');

  const q = (query || '').toLowerCase().trim();

  const matched = SEARCH_DATABASE.filter(item => {
    if (isEmployee) {
      if (item.url &&
          !item.url.includes('index.html') &&
          !item.url.includes('today_orders.html') &&
          !item.url.includes('cancelled_orders.html') &&
          !item.url.includes('partners.html') &&
          !item.url.includes('active_partners.html') &&
          !item.url.includes('partner_performance.html')) {
        return false;
      }
      if (item.type === 'setting') return false;
    }
    return !q || item.title.toLowerCase().includes(q) || item.sub.toLowerCase().includes(q);
  });

  if (matched.length === 0) {
    container.innerHTML = `
      <div style="padding:32px 16px; text-align:center; color:var(--text-3); font-family:var(--mono); font-size:13px;">
        🔍 No matching pages found for "${query}"
      </div>
    `;
    return;
  }

  const pages = matched.filter(item => item.type === 'page');
  const settings = matched.filter(item => item.type === 'setting');

  let html = '';

  if (pages.length > 0) {
    html += `
      <div class="cmd-group">
        <div class="cmd-group-title">Pages & Navigation</div>
        ${pages.map(item => `
          <a class="cmd-item" href="${item.url}" onclick="closeGlobalSearchModal()">
            <div class="cmd-item-left">
              <div class="cmd-item-icon">${item.icon}</div>
              <div>
                <div class="cmd-item-title">${item.title}</div>
                <div class="cmd-item-sub">${item.sub}</div>
              </div>
            </div>
            <span class="cmd-enter-badge">Jump →</span>
          </a>
        `).join('')}
      </div>
    `;
  }

  if (settings.length > 0) {
    html += `
      <div class="cmd-group">
        <div class="cmd-group-title">Settings & System Actions</div>
        ${settings.map(item => `
          <a class="cmd-item" href="${item.url || '#'}" onclick="${item.action ? 'handleCmdAction(\'' + item.action + '\'); event.preventDefault();' : 'closeGlobalSearchModal();'}">
            <div class="cmd-item-left">
              <div class="cmd-item-icon">${item.icon}</div>
              <div>
                <div class="cmd-item-title">${item.title}</div>
                <div class="cmd-item-sub">${item.sub}</div>
              </div>
            </div>
            <span class="cmd-enter-badge">Open →</span>
          </a>
        `).join('')}
      </div>
    `;
  }

  container.innerHTML = html;
}

function handleCmdAction(action) {
  if (action === 'toggle_theme') {
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    if (isLight) {
      document.documentElement.removeAttribute('data-theme');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.setAttribute('data-theme', 'light');
      localStorage.setItem('theme', 'light');
    }
    const themeText = document.getElementById('theme-text');
    if (themeText) themeText.textContent = isLight ? 'Dark' : 'Light';
  }
  window.closeGlobalSearchModal();
}
