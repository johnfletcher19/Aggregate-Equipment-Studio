import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SOURCES,
  MODELS,
  OPTIONS,
  defaultConfig,
  normalizeConfig,
  priceConfiguration,
  getModel,
} from '../js/catalog.js';

const families = ['stacker', 'conveyor', 'crusher'];
const optionIds = ['powerTravel', 'catwalk', 'dust', 'magnet', 'hopper'];

function configured(modelId, patch = {}) {
  return normalizeConfig({ ...defaultConfig('stacker'), modelId, ...patch });
}

function assertNormalized(config) {
  assert.ok(families.includes(config.family), 'family must be a known catalog family');
  assert.ok(getModel(config), 'model must resolve to a known catalog model');
  for (const dimension of ['length', 'width', 'angle']) {
    assert.equal(typeof config[dimension], 'number', `${dimension} must be numeric`);
    assert.ok(Number.isFinite(config[dimension]), `${dimension} must be finite`);
    assert.ok(config[dimension] > 0, `${dimension} must be positive`);
  }
  for (const optionId of optionIds) {
    assert.equal(typeof config.options[optionId], 'boolean', `${optionId} must be boolean`);
  }
  assert.match(config.color, /^#[\da-f]{6}$/i);
  assert.deepEqual(normalizeConfig(config), config, 'normalization must be idempotent');
}

test('every family has a valid, stable, quote-required supplier default', () => {
  for (const family of families) {
    const config = defaultConfig(family);
    assert.equal(config.family, family);
    assertNormalized(config);
    const pricing = priceConfiguration(config);
    assert.equal(pricing.base, null, `${family} must not invent a factory base price`);
    assert.equal(pricing.knownTotal, 0);
    assert.equal(pricing.quoteRequired, true);
    assert.ok(pricing.quoteItems.length > 0);
  }
});

test('normalization accepts malformed URL/import payloads without throwing', () => {
  for (const raw of [null, undefined, true, false, 1, 'stacker', [], [1, 2], {}, { family: null }, { options: null }]) {
    assertNormalized(normalizeConfig(raw));
  }
});

test('untrusted types cannot introduce NaN, noncatalog dimensions, or executable markup', () => {
  for (const value of [null, true, false, {}, [], '<img src=x onerror=alert(1)>', 'Infinity', Infinity, -Infinity, NaN, -1, 0, 1000000]) {
    assertNormalized(normalizeConfig({
      family: value,
      modelId: value,
      length: value,
      width: value,
      angle: value,
      crusherType: value,
      modelLabel: value,
      color: value,
      options: value,
    }));
  }
  const injected = normalizeConfig({
    modelLabel: '<img src=x onerror=alert(1)>',
    color: 'red; background:url(javascript:alert(1))',
    dangerous: '<script>alert(1)</script>',
    options: { powerTravel: 'false', catwalk: {}, dust: [], magnet: 1, hopper: 'true' },
  });
  assert.ok(!JSON.stringify(injected).includes('<'));
  assert.ok(!('dangerous' in injected));
  for (const optionId of optionIds) assert.equal(injected.options[optionId], false);
});

test('JSON prototype keys are ignored and input objects are not mutated', () => {
  const input = JSON.parse('{"family":"stacker","length":80,"__proto__":{"polluted":true},"options":{"powerTravel":true,"__proto__":{"polluted":true}}}');
  const before = JSON.stringify(input);
  const normalized = normalizeConfig(input);
  assert.equal(JSON.stringify(input), before);
  assert.equal({}.polluted, undefined);
  assert.ok(!Object.prototype.hasOwnProperty.call(normalized, '__proto__'));
  assert.ok(!Object.prototype.hasOwnProperty.call(normalized.options, '__proto__'));
  assertNormalized(normalized);
});

test('mismatched equipment family and model normalize to a compatible model', () => {
  for (const family of families) {
    const config = normalizeConfig({ ...defaultConfig(family), family, modelId: 'not-a-catalog-model' });
    assert.equal(config.family, family);
    assertNormalized(config);
  }
  const mismatch = normalizeConfig({ ...defaultConfig('crusher'), family: 'crusher', modelId: 'ironcity-diesel' });
  assert.equal(mismatch.family, 'crusher');
  assert.notEqual(mismatch.modelId, 'ironcity-diesel');
  assertNormalized(mismatch);
});

test('a sourced diesel package and its published power-travel add-on sum exactly', () => {
  const base = configured('ironcity-diesel', { width: 36, length: 60 });
  const basePricing = priceConfiguration(base);
  assert.equal(basePricing.base, 54300);
  assert.equal(basePricing.knownTotal, 54300);
  assert.equal(basePricing.quoteRequired, false);

  const powered = normalizeConfig({ ...base, options: { ...base.options, powerTravel: true } });
  const pricing = priceConfiguration(powered);
  assert.equal(pricing.knownTotal, 58620);
  assert.equal(pricing.quoteRequired, false);
  const optionLine = pricing.lines.find(line => line.amount === 4320);
  assert.ok(optionLine, 'the sourced power-travel option must be itemized');
  assert.ok(optionLine.sourceId, 'a priced option requires provenance');
});

test('an unsourced option is quoted separately and never added to the sourced subtotal', () => {
  const base = configured('ironcity-diesel', { width: 36, length: 60 });
  const withUnknown = normalizeConfig({ ...base, options: { ...base.options, powerTravel: true, dust: true } });
  const pricing = priceConfiguration(withUnknown);
  assert.equal(pricing.knownTotal, 58620);
  assert.equal(pricing.quoteRequired, true);
  assert.ok(pricing.quoteItems.length > 0);
  assert.ok(pricing.lines.some(line => line.amount === null), 'unknown option must have a visibly unknown amount');
});

test('power travel cannot borrow the diesel add-on price for another model', () => {
  const config = configured('ironcity-radial', { width: 36, length: 80, options: { powerTravel: true } });
  const pricing = priceConfiguration(config);
  assert.equal(pricing.quoteRequired, true);
  assert.ok(!pricing.lines.some(line => line.amount === 4320));
});

test('all priced lines have source provenance and exact finite subtotal arithmetic', () => {
  const configs = [
    ...families.map(family => defaultConfig(family)),
    ...[30, 36].flatMap(width => [60, 80, 100].map(length => configured('ironcity-radial', { width, length }))),
    configured('ironcity-diesel', { width: 36, length: 60, options: { powerTravel: true, catwalk: true, dust: true, magnet: true, hopper: true } }),
  ];
  for (const config of configs) {
    const pricing = priceConfiguration(config);
    const pricedLines = pricing.lines.filter(line => line.amount !== null);
    for (const line of pricedLines) {
      assert.ok(Number.isFinite(line.amount) && line.amount >= 0);
      assert.ok(line.sourceId, 'every priced line must identify its public source');
      assert.ok(line.basis, 'every priced line must identify the scope of its price');
    }
    assert.ok(Number.isFinite(pricing.knownTotal));
    if (pricing.base !== null) assert.ok(SOURCES.some(source => source.id === pricing.sourceId));
    assert.equal(pricing.knownTotal, (pricing.base ?? 0) + pricedLines.reduce((total, line) => total + line.amount, 0));
    if (pricing.lines.some(line => line.amount === null)) assert.equal(pricing.quoteRequired, true);
  }
});


test('all six electric radial prices match their exact published dimensions', () => {
  const prices = [
    [30, 60, 24200], [30, 80, 35300], [30, 100, 45600],
    [36, 60, 28950], [36, 80, 36900], [36, 100, 43700],
  ];
  for (const [width, length, amount] of prices) {
    const config = configured('ironcity-radial', { width, length });
    const pricing = priceConfiguration(config);
    assert.equal(config.width, width);
    assert.equal(config.length, length);
    assert.equal(pricing.base, amount, `${width} in × ${length} ft must use its own source price`);
    assert.equal(pricing.knownTotal, amount);
    assert.equal(pricing.quoteRequired, false);
    assert.ok(SOURCES.some(source => source.id === pricing.sourceId));
    assert.match(pricing.basis, /Iron City Supply/i, 'a priced reference must name its actual source supplier');
    assert.match(pricing.basis, /does not price generic or custom equipment/i, 'the reference price must not imply generic or custom equipment has been quoted');
  }
});

test('every catalog model preserves every valid dimensional combination', () => {
  for (const model of MODELS) {
    for (const length of model.lengths) {
      for (const width of model.widths) {
        for (const angle of model.angles) {
          const config = normalizeConfig({ family: model.family, modelId: model.id, length, width, angle });
          assert.equal(config.modelId, model.id);
          assert.equal(config.length, length);
          assert.equal(config.width, width);
          assert.equal(config.angle, angle);
          assertNormalized(config);
        }
      }
    }
  }
});

test('fixed crusher geometry cannot be reconfigured by imported dimensions or subtype', () => {
  for (const model of MODELS.filter(model => model.family === 'crusher')) {
    const config = normalizeConfig({ family: 'crusher', modelId: model.id, length: 999, width: 999, angle: 99, crusherType: 'unrecognized' });
    assert.equal(config.length, model.length);
    assert.equal(config.width, model.width);
    assert.equal(config.crusherType, model.crusherType);
    assert.equal(config.angle, model.angle);
  }
});

test('family-specific accessories cannot leak through imported configuration', () => {
  const options = Object.fromEntries(optionIds.map(id => [id, true]));
  for (const family of families) {
    const config = normalizeConfig({ ...defaultConfig(family), options });
    for (const option of OPTIONS) {
      assert.equal(config.options[option.id], option.families.includes(family));
    }
  }
});

test('all public price and product evidence has a valid source record', () => {
  const ids = new Set();
  for (const source of SOURCES) {
    assert.ok(!ids.has(source.id), `duplicate source ${source.id}`);
    ids.add(source.id);
    assert.equal(new URL(source.url).protocol, 'https:');
    assert.ok(source.title && source.note);
    assert.match(source.checked, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(Number.isFinite(Date.parse(source.checked)));
  }
  for (const model of MODELS) {
    assert.ok(model.sourceIds.length > 0);
    for (const sourceId of model.sourceIds) assert.ok(ids.has(sourceId));
  }
  for (const option of OPTIONS.filter(option => Number.isFinite(option.price))) {
    assert.ok(ids.has(option.sourceId));
    assert.ok(option.modelIds.length > 0, 'published option prices must have exact model applicability');
    assert.ok(option.modelIds.every(id => MODELS.some(model => model.id === id)));
  }
});
