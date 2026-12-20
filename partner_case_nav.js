(function () {
  function mountPartnerQueueNavigation() {
    if (document.getElementById('caseQueueGrid')) return;
    const topbar = document.querySelector('.case-topbar');
    if (!topbar) return;

    const mode = document.body.dataset.caseMode;
    const defaulterActive = mode === 'defaulter' ? ' active-view' : '';
    const disputeActive = mode === 'dispute' ? ' active-view' : '';

    topbar.insertAdjacentHTML('afterend', `
      <nav class="case-queue-grid" id="caseQueueGrid" aria-label="Partner workspace views">
        <a class="case-queue-card active-partners" href="active_partners.html?v=2060">
          <span class="case-queue-label">Active partners</span>
          <strong class="case-queue-value" id="queueActiveCount">0</strong>
          <span class="case-queue-note">Currently active and working</span>
        </a>
        <a class="case-queue-card${defaulterActive}" href="partner_defaulters.html?v=2060">
          <span class="case-queue-label">Defaulters</span>
          <strong class="case-queue-value queue-risk" id="queueDefaulterCount">0</strong>
          <span class="case-queue-note">Risk, recovery and review</span>
        </a>
        <a class="case-queue-card${disputeActive}" href="partner_disputes.html?v=2060">
          <span class="case-queue-label">Online disputes</span>
          <strong class="case-queue-value queue-dispute" id="queueDisputeCount">0</strong>
          <span class="case-queue-note">Online work cases under review</span>
        </a>
        <a class="case-queue-card" href="active_partners.html?v=2060#partner-map">
          <span class="case-queue-label">Partner map</span>
          <strong class="case-queue-value case-queue-map">View map</strong>
          <span class="case-queue-note">Interactive geo location</span>
        </a>
      </nav>
    `);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountPartnerQueueNavigation, { once: true });
  } else {
    mountPartnerQueueNavigation();
  }
})();
