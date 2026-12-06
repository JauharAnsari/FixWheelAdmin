const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const source = fs.readFileSync(path.join(__dirname, '..', 'vehicle_catalogue.js'), 'utf8');
const context = { window: {} };
vm.runInNewContext(source, context, { filename: 'vehicle_catalogue.js' });
const { BIKE_DATA, CCRANGES, getRecommendedCcRange, getMappedModelKeys } = context.window.FixWheelVehicleCatalogue;

assert.deepEqual(Array.from(CCRANGES, item => item.value), ['0-249', '250-399', '400-599', '600+']);

for (const [type, brands] of Object.entries(BIKE_DATA)) {
  const brandIds = brands.map(brand => brand.id);
  assert.equal(new Set(brandIds).size, brandIds.length, `${type} brand IDs must be unique`);
  for (const brand of brands) {
    const modelIds = brand.models.map(model => model.id);
    assert.equal(new Set(modelIds).size, modelIds.length, `${brand.id} model IDs must be unique`);
  }
}

const nonElectric = new Map(BIKE_DATA['Non-Electric Motorbike'].flatMap(brand => brand.models.map(model => [`${brand.id}:${model.id}`, model])));
const electric = new Set(BIKE_DATA['Electric Motorbike'].flatMap(brand => brand.models.map(model => `${brand.id}:${model.id}`)));
for (const key of getMappedModelKeys()) {
  assert.ok(nonElectric.has(key), `CC mapping must reference a real non-electric model: ${key}`);
  assert.ok(!electric.has(key), `EV model must not have a combustion CC mapping: ${key}`);
}

assert.equal(getRecommendedCcRange('honda', 'activa6g'), '0-249');
assert.equal(getRecommendedCcRange('royal_enfield', 'classic350'), '250-399');
assert.equal(getRecommendedCcRange('royal_enfield', 'himalayan450'), '400-599');
assert.equal(getRecommendedCcRange('honda', 'cbr650r'), '600+');
assert.equal(getRecommendedCcRange('honda', 'unknown-model'), null);
assert.equal(getRecommendedCcRange('other', 'other_model'), null);
assert.equal(getRecommendedCcRange('ola', 's1pro'), null);

console.log('Vehicle catalogue validation passed.');
