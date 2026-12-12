// Run: node test/parsers.test.js   (fixtures are the markup captured from the live sites on 2026-11-09)
const assert = require('assert');
const { parseTanishq, parseMalabar, updatedMalabar, parseGoodreturns } = require('../parsers');

const malabar = '<div class="sc-guWVcn kobkGZ"><h2 class="sc-hSjcQI iJgOaU">Malabar Gold Rate</h2><div class="sc-jTzXrq jYxSbk"><h3 class="sc-jnlrJd kxJmCg">13255.00 INR/gms</h3><p class="sc-gPZzfO dPLZmA">22k (916)</p></div><div class="sc-jTzXrq jYxSbk"><h3 class="sc-jnlrJd kxJmCg">14460.00 INR/gms</h3><p class="sc-gPZzfO dPLZmA">24k (999)</p></div><p class="sc-gLLmNS bfQdMv">Last updated:2026-11-09,10:09:56</p></div>';
assert.deepStrictEqual(parseMalabar(malabar), { '22K': 13255, '24K': 14460 });
assert.strictEqual(updatedMalabar(malabar), '2026-11-09T04:39:56.000Z'); // 10:09:56 IST
assert.deepStrictEqual(parseMalabar('<html>blocked</html>'), {});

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
