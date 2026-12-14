// Run: node test/parsers.test.js   (fixtures are the markup captured from the live sites on 2026-11-09)
const assert = require('assert');
const { parseTanishq, parseMalabar, updatedMalabar, parseGoodreturns, parseGeneric, parseKalyan, parseJoyalukkas, updatedJoyalukkas, parsePng, updatedPng } = require('../parsers');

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

// PNG: captured markup (9 Nov 2026), site-wide "Today's Rate" ticker rendered on every page.
const pngTicker = '<li>24K Gold <span class="price" style="color:black">₹14326</span></li><li>22K Gold <span class="price" style="color:black">₹13259</span></li><li>18K Gold <span class="price" style="color:black">₹11213</span></li><li>14K Gold <span class="price" style="color:black">₹8575</span></li><li>9K Gold <span class="price" style="color:black">₹5549</span></li><li>Platinum <span class="price" style="color:black">₹7660</span></li><li>Silver <span class="price" style="color:black">₹191</span></li>';
assert.deepStrictEqual(parseGeneric(pngTicker), { '24K': 14326, '22K': 13259, '18K': 11213, '14K': 8575, '9K': 5549 });
// The dedicated PNG parser reads the same ticker markup, and also gets platinum and silver (which parseGeneric drops).
assert.deepStrictEqual(parsePng(pngTicker), { '24K': 14326, '22K': 13259, '18K': 11213, '14K': 8575, '9K': 5549, platinum: 7660, silver: 191 });

// Kalyan: first table of store.kalyanjewellers.net/gold-rate/india/en captured 2026-12-12 (React <!-- --> markers included), per 10 g.
const kalyan = '<h2>x</h2><table><thead><tr><th>Gold Purity per 10g</th><th>Today</th><th>Yesterday</th></tr></thead><tbody><tr><td>24k</td><td>₹<!-- -->129440</td><td>₹<!-- -->128510</td></tr><tr><td>22k</td><td>₹<!-- -->118650</td><td>₹<!-- -->117800</td></tr><tr><td>18k</td><td>₹<!-- -->97080</td><td>₹<!-- -->96380</td></tr><tr><td>14k</td><td>₹<!-- -->75510</td><td>₹<!-- -->74960</td></tr></tbody></table><table><thead><tr><th>24K Gold Purity</th></tr></thead><tbody><tr><td>1gm</td><td>₹<!-- -->12944</td></tr></tbody></table>';
assert.deepStrictEqual(parseKalyan(kalyan), { '24K': 12944, '22K': 11865, '18K': 9708, '14K': 7551 });
assert.deepStrictEqual(parseKalyan('<html>Access Denied</html>'), {});

// Joyalukkas: real getgoldrates response captured 2026-12-12 (online store).
const joy = '{"data":{"getgoldrates":{"Id":null,"Message":"Branchwise Daily Rate","Status":200,"metal_rate_time":"2026-12-12 10:54:06","Data":[{"Id":null,"BRANCH_CODE":"ECM","BRANCH_NAME":"ONLINE SHOP BANGALORE","GOLD_14KT_RATE":"7550","GOLD_18KT_RATE":"9708","GOLD_22KT_RATE":"11865","GOLD_24KT_RATE":"12944","SILVER_RATE":"170","SILVER_RATE100":"170","SILVER_RATE999":"170","PLATINUM_RATE":"5553","__typename":"GoldRates"}],"__typename":"GetGoldRatesOutput"}}}';
assert.deepStrictEqual(parseJoyalukkas(joy), { '24K': 12944, '22K': 11865, '18K': 9708, '14K': 7550, silver: 170, platinum: 5553 });
assert.strictEqual(updatedJoyalukkas(joy), '2026-12-12T05:24:06.000Z'); // 10:54:06 IST
assert.deepStrictEqual(parseJoyalukkas('{"errors":[{"message":"x"}]}'), {});
assert.deepStrictEqual(parseJoyalukkas('<html>blocked</html>'), {});
assert.strictEqual(updatedJoyalukkas('nope'), null);

// PNG: markup from pngjewellers.com/pages/metal-rates captured 2026-12-12 (the list appears twice: header popup + page; first wins).
const png = '<style>.metal-pricing-popup ul li { display:flex }</style><ul> <li>24K Gold <span class="price" style="color:black">₹12787</span></li> <li>22K Gold <span class="price" style="color:black">₹11835</span></li> <li>18K Gold <span class="price" style="color:black">₹10008</span></li> <li>14K Gold <span class="price" style="color:black">₹7654</span></li> <li>9K Gold <span class="price" style="color:black">₹4953</span></li> <li>Platinum <span class="price" style="color:black">₹5820</span></li> <li>Silver <span class="price" style="color:black">₹157</span></li> </ul> <p class="updated-time">Updated on <span id="update-time" style="color:black"> Saturday, December 12, 2026 at 09:47 AM </span></p> <ul><li>24K Gold <span class="price">₹99999</span></li></ul>';
assert.deepStrictEqual(parsePng(png), { '24K': 12787, '22K': 11835, '18K': 10008, '14K': 7654, '9K': 4953, platinum: 5820, silver: 157 });
assert.strictEqual(updatedPng(png), '2026-12-12T04:17:00.000Z'); // 09:47 AM IST
assert.strictEqual(updatedPng('<span id="update-time"> Tuesday, November 10, 2026 at 02:05 PM </span>'), '2026-11-10T08:35:00.000Z'); // PM handling
assert.strictEqual(updatedPng('<span id="update-time"> Friday, December 11, 2026 at 12:30 AM </span>'), '2026-12-10T19:00:00.000Z'); // 12 AM = 00:30
assert.deepStrictEqual(parsePng('<html>nothing</html>'), {});
assert.strictEqual(updatedPng('nope'), null);

// Goodreturns: raw HTML (captured 2026-12-12) and plain-text/markdown (captured 2026-11-07); price precedes its karat label.
const grHtml = '<p>Today\'s gold price in India stands at <strong>&#8377;12,938</strong> per gram for 24 karat gold (99.9&percnt; purity), <strong>&#8377;11,860</strong> per gram for 22 karat gold (91.6&percnt; purity), and <strong>&#8377;9,704</strong> per gram for 18 karat gold (75&percnt; purity).</p>';
assert.deepStrictEqual(parseGoodreturns(grHtml), { '24K': 12938, '22K': 11860, '18K': 9704 });
const grMd = "Today's gold price in India stands at ₹14,357 per gram for 24 karat gold (99.9% purity), ₹13,160 per gram for 22 karat gold (91.6% purity), and ₹10,768 per gram for 18 karat gold (75% purity).";
assert.deepStrictEqual(parseGoodreturns(grMd), { '24K': 14357, '22K': 13160, '18K': 10768 });
assert.deepStrictEqual(parseGoodreturns('<html>nothing</html>'), {});
console.log('parsers ok');
