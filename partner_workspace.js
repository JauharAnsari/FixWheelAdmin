(function () {
  const escapeHtml = value => String(value ?? '').replace(/[&<>'"]/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[char]));
  const normalize = value => String(value || '').trim().toLowerCase();
  const formatMoney = value => `₹${Number(value || 0).toLocaleString('en-IN')}`;
  const partnerName = partner => String(partner?.garageName || partner?.ownerName || partner?.partnerRef || 'Partner').trim();
  const partnerStatus = partner => String(partner?.partner_status || partner?.status || 'Pending- OnBoarding').trim();

  function partnerType(partner) {
    const explicit = String(partner?.partner_type || partner?.partnerType || partner?.type || '').trim();
    if (explicit) return /independent|individual|mechanic/i.test(explicit) ? 'Independent Partner' : 'Garage Partner';
    const garagePhotos = parsePartnerPhotos(partner?.garagePhotos);
    return partner?.garageName || garagePhotos.length ? 'Garage Partner' : 'Independent Partner';
  }

  function parsePartnerPhotos(value) {
    if (!value) return [];
    if (Array.isArray(value)) return value.map(item => String(item || '').trim()).filter(Boolean);
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) return parsed.map(item => String(item || '').trim()).filter(Boolean);
      if (typeof parsed === 'string') return parsed.split(',').map(item => item.trim()).filter(Boolean);
    } catch (_) {}
    return String(value).split(',').map(item => item.trim().replace(/^\[?"?|"?\]?$/g, '')).filter(Boolean);
  }

  const identityFieldAliases = {
    aadhaar: ['aadhaarPhotos','aadhaarPhoto','aadhaarCardPhotos','aadhaarCardPhoto','aadhaar_front','aadhaar_back','aadhaar_photo','aadhaar_photos','aadharPhotos','aadharPhoto','aadharCardPhotos','aadharCardPhoto','aadhar_front','aadhar_back','aadhar_photo','aadhar_photos'],
    pan: ['panCardPhotos','panCardPhoto','panPhotos','panPhoto','pan_card_photos','pan_card_photo','pan_front','pan_url'],
    selfie: ['selfiePhotos','selfiePhoto','selfie','selfie_photos','selfie_photo','selfie_url','profilePhoto','profile_photo']
  };

  function firstDocumentValue(partner, aliases) {
    const nested = partner?.documents || partner?.kyc_documents || partner?.kycDocuments || {};
    for (const key of aliases) {
      if (partner?.[key]) return partner[key];
      if (nested?.[key]) return nested[key];
    }
    return null;
  }

  function normalizeStorageUrl(value, client) {
    const url = String(value || '').trim();
    if (!url || url === 'null') return '';
    if (/^(https?:|data:|blob:)/i.test(url)) return url;
    const cleanPath = url.replace(/^\/?partner-uploads\//i, '').replace(/^\//, '');
    return client?.storage?.from('partner-uploads')?.getPublicUrl(cleanPath)?.data?.publicUrl || url;
  }

  function partnerIdentityDocuments(partner, client = window.partnerDb || window.supabaseClient) {
    return [
      ['aadhaar', 'Aadhaar card', identityFieldAliases.aadhaar],
      ['pan', 'PAN card', identityFieldAliases.pan],
      ['selfie', 'Partner selfie', identityFieldAliases.selfie]
    ].map(([type, label, aliases]) => ({
      type,
      label,
      urls: parsePartnerPhotos(firstDocumentValue(partner, aliases)).map(value => normalizeStorageUrl(value, client)).filter(Boolean)
    }));
  }

  function partnerIdentityComplete(partner) {
    return partnerIdentityDocuments(partner).every(group => group.urls.length > 0);
  }

  function canonicalPartnerCity(value) {
    const city = normalize(value).replace(/[,.]/g, ' ').replace(/\s+/g, ' ');
    if (/bangalore|bengaluru/.test(city)) return 'Bengaluru';
    if (/greater noida|grater noida/.test(city)) return 'Greater Noida';
    if (/\bnoida\b/.test(city)) return 'Noida';
    if (/gurgaon|gurugram|gurgoan/.test(city)) return 'Gurugram';
    if (/ghaziabad/.test(city)) return 'Ghaziabad';
    if (/faridabad/.test(city)) return 'Faridabad';
    if (/dwarka|burari|ram fal chowk|\bdelhi\b|new delhi/.test(city)) return 'Delhi';
    if (/pune/.test(city)) return 'Pune';
    return String(value || 'Other').trim().replace(/\b\w/g, char => char.toUpperCase());
  }

  function ensureDrawer() {
    if (document.getElementById('partnerHistoryDrawer')) return;
    document.body.insertAdjacentHTML('beforeend', `<div class="partner-drawer-shell" id="partnerHistoryDrawer" aria-hidden="true"><div class="partner-drawer-backdrop" data-close-partner></div><aside class="partner-drawer" role="dialog" aria-modal="true" aria-labelledby="partnerDrawerTitle"><header class="partner-drawer-head"><div><h2 class="partner-drawer-title" id="partnerDrawerTitle">Partner details</h2><p class="partner-drawer-meta" id="partnerDrawerMeta"></p></div><button class="partner-drawer-close" type="button" data-close-partner aria-label="Close partner details">×</button></header><div class="partner-drawer-body" id="partnerDrawerBody"></div></aside></div>`);
    document.getElementById('partnerHistoryDrawer').addEventListener('click', event => {
      if (event.target.closest('[data-close-partner]')) closePartnerHistory();
    });
    document.addEventListener('keydown', event => { if (event.key === 'Escape') closePartnerHistory(); });
  }

  function closePartnerHistory() {
    const shell = document.getElementById('partnerHistoryDrawer');
    if (!shell) return;
    shell.classList.remove('open');
    shell.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  function matchesPartner(order, partner) {
    const ids = [order.mechanic_id, order.partner_id, order.partnerRef].map(normalize).filter(Boolean);
    if (ids.includes(normalize(partner.id)) || ids.includes(normalize(partner.partnerRef))) return true;
    const assigned = normalize(order['Assign Mechanic'] || order.mechanic || order.partner_name);
    return [partner.garageName, partner.ownerName, partner.partnerRef].map(normalize).filter(Boolean).includes(assigned);
  }

  function bookingDate(order) {
    const raw = order.bookingDate || order.createdAt || order.created_at;
    const parsed = raw ? new Date(raw) : null;
    return parsed && !Number.isNaN(parsed.getTime()) ? parsed : null;
  }

  function paymentLabel(order) {
    return order.payment_received_by || (order.razorpay_payment_id ? 'FixWheel' : 'Pending');
  }

  function settlementLabel(order) {
    if (order.partner_payment_settled && order.fixwheel_payment_settled) return 'Fully settled';
    if (order.partner_payment_settled) return 'Partner settled';
    if (order.fixwheel_payment_settled) return 'FixWheel settled';
    return order.settlement || order.payment_settled || 'Pending';
  }

  function safeCsv(value) {
    let text = String(value ?? '');
    if (/^[=+\-@]/.test(text)) text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
  }

  function exportPartnerHistory(partner, orders) {
    const columns = ['Partner reference','Partner','Owner','Phone','Service city','Order ID','Order date','Customer','Service','Vehicle','Status','Payment received by','Settlement','Quoted amount','Final amount'];
    const rows = orders.map(order => [partner.partnerRef,partnerName(partner),partner.ownerName,partner.phone,canonicalPartnerCity(partner.city),order.bookingRef||order.id,bookingDate(order)?.toLocaleDateString('en-CA')||'',order.customerName,order.package||order.service,order.bikeModel||order.bikeType,order.order_status||order.status,paymentLabel(order),settlementLabel(order),Number(order.price||0),Number(order.Final_Amount||order.final_amount||order.price||0)]);
    const csv = [columns,...rows].map(row=>row.map(safeCsv).join(',')).join('\r\n');
    const blob = new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),link=document.createElement('a');
    link.href=url;link.download=`${(partner.partnerRef||partnerName(partner)).replace(/[^a-z0-9_-]+/gi,'-')}-orders.csv`;link.click();URL.revokeObjectURL(url);
  }

  async function openPartnerHistory(partnerId) {
    ensureDrawer();
    const partner = (window.allPartners || []).find(item => String(item.id) === String(partnerId));
    if (!partner) return;
    const shell = document.getElementById('partnerHistoryDrawer');
    document.getElementById('partnerDrawerTitle').textContent = partnerName(partner);
    document.getElementById('partnerDrawerMeta').textContent = `${partner.partnerRef || 'No partner reference'} · ${partnerStatus(partner)}`;
    const body = document.getElementById('partnerDrawerBody');
    body.innerHTML = '<div class="partner-state">Loading bookings, payments and settlements…</div>';
    shell.classList.add('open');
    shell.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    shell.querySelector('.partner-drawer-close')?.focus();
    try {
      const bookings = typeof window.fetchAllBookingRows === 'function' ? await window.fetchAllBookingRows(window.supabaseClient || window.partnerDb) : [];
      const orders = bookings.filter(order => matchesPartner(order, partner)).sort((a, b) => (bookingDate(b)?.getTime() || 0) - (bookingDate(a)?.getTime() || 0));
      const completed = orders.filter(order => normalize(`${order.order_status} ${order.status}`).includes('complete'));
      const revenue = completed.reduce((sum, order) => sum + Number(order.Final_Amount || order.final_amount || order.price || 0), 0);
      const unsettled = orders.filter(order => normalize(settlementLabel(order)) !== 'fully settled' && !['done','settled','paid'].includes(normalize(settlementLabel(order)))).length;
      const services = Array.isArray(partner.servicesOffered) ? partner.servicesOffered.join(', ') : (partner.servicesOffered || 'Not recorded');
      const orderRows = orders.map(order => {
        const date = bookingDate(order);
        const quoted = Number(order.price || 0);
        const finalAmount = Number(order.Final_Amount || order.final_amount || quoted);
        return `<article class="partner-order"><div><div class="partner-order-ref">#${escapeHtml(order.bookingRef || order.id || 'Unknown')}</div><div class="partner-order-service">${escapeHtml(order.package || 'Service not recorded')}</div></div><div class="partner-order-detail">${date ? escapeHtml(date.toLocaleDateString('en-IN', {day:'2-digit',month:'short',year:'numeric'})) : 'Date not recorded'}<br>${escapeHtml(order.order_status || order.status || 'Status not recorded')}</div><div class="partner-order-detail"><strong>Payment: ${escapeHtml(paymentLabel(order))}</strong><br>Settlement: ${escapeHtml(settlementLabel(order))}</div><div class="partner-order-money">${formatMoney(finalAmount)}<small>Quoted ${formatMoney(quoted)}</small></div></article>`;
      }).join('');
      window.currentPartnerHistory = {partner, orders};
      body.innerHTML = `<section class="partner-profile"><div class="partner-field"><label>Owner</label><div>${escapeHtml(partner.ownerName || 'Not recorded')}</div></div><div class="partner-field"><label>Phone</label><div>${escapeHtml(partner.phone || 'Not recorded')}</div></div><div class="partner-field"><label>Service city</label><div>${escapeHtml(canonicalPartnerCity(partner.city))}</div></div><div class="partner-field"><label>Vehicle type</label><div>${escapeHtml(partner.vehicleType || 'Not recorded')}</div></div><div class="partner-field wide"><label>Full address / locality</label><div>${escapeHtml(partner.address || 'Not recorded')}</div></div><div class="partner-field wide"><label>Services</label><div>${escapeHtml(services)}</div></div></section><section class="partner-metrics"><div class="partner-metric"><span>Total orders</span><strong>${orders.length}</strong></div><div class="partner-metric"><span>Completed</span><strong>${completed.length}</strong></div><div class="partner-metric"><span>Order value</span><strong>${formatMoney(revenue)}</strong></div><div class="partner-metric"><span>Unsettled</span><strong>${unsettled}</strong></div></section><div class="partner-section-heading"><h3>Bookings, payments and settlements</h3><span>Latest first</span></div><div class="partner-orders">${orderRows || '<div class="partner-state">No orders are linked to this partner yet.</div>'}</div>`;
      const identityDocuments = partnerIdentityDocuments(partner);
      const documentCards = identityDocuments.map(group => group.urls.length
        ? group.urls.map((url, index) => `<figure class="partner-document-card"><a href="${escapeHtml(url)}" target="_blank" rel="noopener"><img src="${escapeHtml(url)}" alt="${escapeHtml(group.label)} ${index + 1}" loading="lazy"></a><figcaption><strong>${escapeHtml(group.label)}${group.urls.length > 1 ? ` ${index + 1}` : ''}</strong><span>Open full size</span></figcaption></figure>`).join('')
        : `<div class="partner-document-card missing"><strong>${escapeHtml(group.label)}</strong><span>Not submitted</span></div>`).join('');
      body.querySelector('.partner-metrics')?.insertAdjacentHTML('beforebegin', `<div class="partner-section-heading partner-document-heading"><h3>Identity and verification documents</h3><span>Aadhaar, PAN and selfie</span></div><section class="partner-documents">${documentCards}</section>`);
      body.querySelector('.partner-section-heading:not(.partner-document-heading)')?.insertAdjacentHTML('beforeend', `<button type="button" class="partner-export" onclick="exportCurrentPartnerHistory()" ${orders.length ? '' : 'disabled'}>Export CSV</button>`);
    } catch (error) {
      console.error('Partner history load failed', error);
      body.innerHTML = `<div class="partner-state">Could not load partner history. ${escapeHtml(error.message || 'Please retry.')}</div>`;
    }
  }

  window.openPartnerHistory = openPartnerHistory;
  window.exportCurrentPartnerHistory = () => { const item=window.currentPartnerHistory;if(item)exportPartnerHistory(item.partner,item.orders); };
  window.closePartnerHistory = closePartnerHistory;
  window.canonicalPartnerCity = canonicalPartnerCity;
  window.partnerType = partnerType;
  window.parsePartnerPhotos = parsePartnerPhotos;
  window.partnerIdentityDocuments = partnerIdentityDocuments;
  window.partnerIdentityComplete = partnerIdentityComplete;
})();
