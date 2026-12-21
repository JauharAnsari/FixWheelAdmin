const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const support = fs.readFileSync('customer_support.html', 'utf8');
const records = fs.readFileSync('support_records.html', 'utf8');

const offeredServices = [
  'General Service',
  'General Service with engine oil',
  'Book a Mechanic',
  'Jump start',
  'Puncture',
  'Running Repair',
  'Engine Half',
  'Engine Full'
].join('|');

test('support enquiry and price forms use the production service catalogue', () => {
  const enquiry = support.match(/'Service Enquiry':\{[\s\S]*?outcomes:/)?.[0] || '';
  const pricing = support.match(/'Price Enquiry':\{[\s\S]*?outcomes:/)?.[0] || '';
  assert.ok(enquiry.includes(offeredServices));
  assert.ok(pricing.includes(offeredServices));
  for (const retired of ['Periodic service', 'Breakdown repair', 'Washing', 'Towing', 'Inspection|Other']) {
    assert.equal(enquiry.includes(retired), false, `enquiry must not offer ${retired}`);
    assert.equal(pricing.includes(retired), false, `price enquiry must not offer ${retired}`);
  }
});

test('CED records has an inclusive, local-date range filter', () => {
  assert.ok(records.includes('id="dateFrom"'));
  assert.ok(records.includes('id="dateTo"'));
  assert.ok(records.includes("(!from||recorded>=from)&&(!to||recorded<=to)"));
  assert.ok(records.includes("function localDateKey(value)"));
  assert.ok(records.includes("function syncDateRange(changed)"));
  assert.ok(records.includes("to.min=from.value||''"));
  assert.ok(records.includes("from.max=to.value||''"));
});

test('CED filters can be reset and the ledger layout remains responsive', () => {
  assert.ok(records.includes('id="clearFilters"'));
  assert.ok(records.includes("document.getElementById('dateFrom').removeAttribute('max')"));
  assert.ok(records.includes('.record-summary{display:flex'));
  assert.ok(records.includes('@media(max-width:980px)'));
  assert.ok(records.includes('aria-label="Filter support cases"'));
});
