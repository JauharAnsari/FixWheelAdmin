const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const checks = [];
const assert = (condition, message) => { if (!condition) throw new Error(message); checks.push(message); };

const pending = read('pending_partners.html');
const active = read('active_partners.html');
const sidebar = read('sidebar.js');
const workspace = read('partner_workspace.js');
const cases = read('partner_cases.js');
const defaulters = read('partner_defaulters.html');
const disputes = read('partner_disputes.html');
const caseCss = read('partner_cases.css');

assert(!/openPartnerHistory\(/.test(pending), 'Pending review does not expose accepted-partner order history.');
assert(/License image/.test(pending) && /Garage image/.test(pending), 'Pending review shows license and garage evidence.');
assert(/identityDocs/.test(pending) && /Verification evidence/.test(pending), 'Pending review includes identity documents in the verification evidence gallery.');
assert(/Aadhaar card/.test(workspace) && /PAN card/.test(workspace) && /Partner selfie/.test(workspace), 'Partner options expose Aadhaar, PAN and selfie document groups.');
assert(/aadhaarCardPhotos/.test(workspace) && /aadharCardPhotos/.test(workspace) && /panCardPhotos/.test(workspace) && /selfiePhoto/.test(workspace), 'Identity document aliases cover current website field variants.');
assert(/partnerType\(p\)/.test(pending) && /All partner types/.test(pending), 'Pending review identifies and filters partner type.');
assert(/Partner type/.test(active) && /partner-kind/.test(active), 'Active Partners shows Garage or Independent partner type.');
assert(/function partnerType/.test(workspace), 'Partner type is derived consistently in the shared workspace.');
assert(!/partner_defaulters\.html/.test(sidebar) && !/partner_disputes\.html/.test(sidebar), 'Sidebar keeps Defaulters and Online Work Disputes out of navigation.');
assert(/stat-defaulter-count/.test(active) && /stat-dispute-count/.test(active), 'Active Partners exposes Defaulters and Online Disputes as summary cards.');
assert(/Deactivate-Defaulter/.test(active), 'Active Partners can move a partner into the Defaulters queue.');
assert(/openPartnerCaseSetup/.test(active) && /savePartnerCaseSetup/.test(active), 'Defaulter and dispute status choices open a required case form before saving.');
assert(/partner_status: pendingPartnerCase\.newStatus/.test(active) && /Remarks: remarks/.test(active), 'Case details and the new partner status are saved together.');
assert(/selectElement\.value = pendingPartnerCase\.previousStatus/.test(active), 'Cancelling the case form restores the previous status selection.');
assert(/Remarks/.test(cases) && /Review date/.test(cases) && /Amount/.test(cases), 'Operational cases persist remarks, review date and amount at risk.');
assert(/Remarks and recovery plan/.test(defaulters), 'Defaulter cases capture recovery remarks.');
assert(/Remarks and resolution trail/.test(disputes), 'Online work disputes capture resolution remarks.');
assert(/ensureQueueCards/.test(cases) && /queueActiveCount/.test(cases), 'Queue pages retain Active, Defaulters, Disputes and Map cards.');
assert(/flex:1 1 0/.test(caseCss) && /case-queue-grid/.test(caseCss), 'Queue pages fill the responsive workspace without horizontal clipping.');

console.log(`Partner lifecycle workspace checks passed: ${checks.length}/${checks.length}`);
