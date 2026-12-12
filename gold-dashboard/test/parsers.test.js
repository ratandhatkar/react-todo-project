// Run: node test/parsers.test.js   (fixtures are the markup captured from the live sites on 2026-11-09)
const assert = require('assert');
const { parseTanishq, parseMalabar, updatedMalabar, parseGoodreturns } = require('../parsers');

// Real response captured 2026-12-12 from Malabar's getMetalRate GraphQL GET (includes stale rows: 9k dated 2026-11-30, 99.9x purities).
const malabar = JSON.stringify({ data: { getMetalRate: { items: [
  { entry_date: '2026-12-12', entry_time: '09:26:48', purity: '14k', unit: 'G', rate: '7550.00', country: 'India', state: '' },
  { entry_date: '2026-12-12', entry_time: '09:26:48', purity: '18k', unit: 'G', rate: '9710.00', country: 'India', state: '' },
  { entry_date: '2026-12-12', entry_time: '09:26:48', purity: '21k', unit: 'G', rate: '11326.00', country: 'India', state: '' },
  { entry_date: '2026-12-12', entry_time: '09:26:48', purity: '22k', unit: 'G', rate: '11865.00', country: 'India', state: '' },
  { entry_date: '2026-12-12', entry_time: '09:26:48', purity: '24k', unit: 'G', rate: '12944.00', country: 'India', state: '' },
  { entry_date: '2026-12-12', entry_time: '09:26:48', purity: '99.5', unit: 'G', rate: '12879.00', country: 'India', state: '' },
  { entry_date: '2026-01-12', entry_time: '14:01:47', purity: '99.92', unit: 'G', rate: '14203.00', country: 'India', state: '' },
  { entry_date: '2026-11-30', entry_time: '14:27:54', purity: '9k', unit: 'G', rate: '4764.00', country: 'India', state: '' },
] } } });
assert.deepStrictEqual(parseMalabar(malabar), { '14K': 7550, '18K': 9710, '21K': 11326, '22K': 11865, '24K': 12944 }); // stale 9k and non-karat purities dropped
assert.strictEqual(updatedMalabar(malabar), '2026-12-12T03:56:48.000Z'); // 09:26:48 IST
assert.deepStrictEqual(parseMalabar('<html>blocked</html>'), {});
assert.deepStrictEqual(parseMalabar('{"errors":[{"message":"x"}]}'), {});
assert.strictEqual(updatedMalabar('nope'), null);

const tanishq = '<span class="goldpurity-rate" data-goldrate22kt="13305" data-goldrate24kt="14515" data-goldrate18kt="10886"></span>';
assert.deepStrictEqual(parseTanishq(tanishq), { '22K': 13305, '24K': 14515, '18K': 10886 });
const tableOnly = '<h3>22 Kt Gold Rate</h3><table class="table goldrate-table fixedhgt"><thead><tr><th>Grammage</th></tr></thead><tbody><tr><td>1 G</td><td><span>₹ 13305</span><div>';
assert.deepStrictEqual(parseTanishq(tableOnly), { '22K': 13305 });
assert.deepStrictEqual(parseTanishq('<html>Access Denied</html>'), {});
// Goodreturns: raw HTML (captured 2026-12-12) and plain-text/markdown (captured 2026-11-07); price precedes its karat label.
const grHtml = '<p>Today\'s gold price in India stands at <strong>&#8377;12,938</strong> per gram for 24 karat gold (99.9&percnt; purity), <strong>&#8377;11,860</strong> per gram for 22 karat gold (91.6&percnt; purity), and <strong>&#8377;9,704</strong> per gram for 18 karat gold (75&percnt; purity).</p>';
assert.deepStrictEqual(parseGoodreturns(grHtml), { '24K': 12938, '22K': 11860, '18K': 9704 });
const grMd = "Today's gold price in India stands at ₹14,357 per gram for 24 karat gold (99.9% purity), ₹13,160 per gram for 22 karat gold (91.6% purity), and ₹10,768 per gram for 18 karat gold (75% purity).";
assert.deepStrictEqual(parseGoodreturns(grMd), { '24K': 14357, '22K': 13160, '18K': 10768 });
assert.deepStrictEqual(parseGoodreturns('<html>nothing</html>'), {});
console.log('parsers ok');
