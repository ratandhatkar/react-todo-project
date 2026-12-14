'use strict';
// Page parsers for jeweller/benchmark rate pages. Each returns {'24K':n,'22K':n,...} in INR per gram.
const num = s => Number(String(s).replace(/[₹,\s]/g, ''));
// Parses Goodreturns' "Gold Rate Today" markdown/html: first row of the per-gram table.
function parseGoodreturns(text) {
  // Intro sentence: "₹12,938 per gram for 24 karat gold (99.9% purity), ₹11,860 per gram for 22 karat gold ..."
  // (the price comes BEFORE its karat label). Works on raw HTML (entities/tags) and on plain text/markdown.
  const plain = text.replace(/<[^>]+>/g, ' ').replace(/&#8377;|&#x20b9;|&rupee;/gi, '₹');
  const out = {};
  for (const m of plain.matchAll(/₹\s*([\d,]+(?:\.\d+)?)\s*per gram for\s*(\d{1,2})\s*karat gold/gi)) out[m[2] + 'K'] = num(m[1]);
  return out;
}
// Generic "24K Gold ₹14,195" style parser for jeweller pages that expose plain text.
function parseGeneric(text) {
  const out = {};
  const plain = text.replace(/<[^>]+>/g, ' ').replace(/&#8377;|&rupee;/g, '₹');
  for (const k of ['24', '22', '18', '14', '9']) {
    const m = plain.match(new RegExp(`\\b${k}\\s*k(?:t|arat)?\\b[^\\d₹]{0,40}₹?\\s*([\\d,]{4,7})`, 'i'));
    if (m) out[k + 'K'] = num(m[1]);
  }
  return out;
}
// Tanishq: server-rendered gold-rate page exposes <span class="goldpurity-rate" data-goldrate24kt="14515" data-goldrate22kt="13305" data-goldrate18kt="10886">.
function parseTanishq(text) {
  const out = {};
  for (const m of text.matchAll(/data-goldrate(\d{1,2})kt\s*=\s*["']([\d,.]+)["']/gi)) out[m[1] + 'K'] = num(m[2]);
  if (!out['22K']) { // fallback: first "1 G" row of the "22 Kt Gold Rate" table
    const m = text.match(/22\s*Kt Gold Rate[\s\S]{0,600}?<td>\s*1\s*G\s*<\/td>\s*<td>\s*<span>\s*₹\s*([\d,]+)/i);
    if (m) out['22K'] = num(m[1]);
  }
  return out;
}
// Malabar: the rates page is a script-rendered SPA; its data comes from a plain JSON GraphQL GET (see MALABAR_URL in server.js):
// {"data":{"getMetalRate":{"items":[{"entry_date":"2026-12-12","entry_time":"09:26:48","purity":"24k","unit":"G","rate":"12944.00",...},...]}}}
// The list mixes today's rows with old ones (e.g. a 9k row dated weeks ago), so only rows from the newest date are used; stale karats are dropped, not shown.
function malabarRows(text) {
  let items;
  try { items = JSON.parse(text).data.getMetalRate.items; } catch { return []; }
  const rows = (Array.isArray(items) ? items : []).filter(i => i && /^\d{1,2}k$/i.test(i.purity) && Number(i.rate) > 0);
  const newest = rows.reduce((m, i) => (i.entry_date > m ? i.entry_date : m), '');
  return rows.filter(i => i.entry_date === newest);
}
function parseMalabar(text) {
  const out = {};
  for (const i of malabarRows(text)) out[i.purity.toUpperCase()] = Number(i.rate);
  return out;
}
function updatedMalabar(text) { // site time is IST
  const rows = malabarRows(text);
  if (!rows.length) return null;
  const time = rows.reduce((m, i) => (i.entry_time > m ? i.entry_time : m), '');
  const d = new Date(`${rows[0].entry_date}T${time}+05:30`);
  return isNaN(d) ? null : d.toISOString();
}
// Kalyan: store.kalyanjewellers.net/gold-rate/india/en is server-rendered. The first table is "Gold Purity per 10g | Today | Yesterday"
// with rows like <td>24k</td><td>₹<!-- -->129440</td> (React inserts <!-- --> between the symbol and the number). Rates are per 10 g -> /10.
function parseKalyan(text) {
  const html = text.replace(/<!--[\s\S]*?-->/g, '');
  const t = html.match(/<table[^>]*>(?:(?!<\/table>)[\s\S])*?Gold Purity per 10g[\s\S]*?<\/table>/i);
  if (!t) return {};
  const out = {};
  for (const m of t[0].matchAll(/<td[^>]*>\s*(\d{1,2})\s*k\s*<\/td>\s*<td[^>]*>\s*₹\s*([\d,]+(?:\.\d+)?)/gi)) out[m[1] + 'K'] = num(m[2]) / 10;
  return out;
}
// Joyalukkas: the rates page calls the GraphQL GET `getgoldrates` (see JOYALUKKAS_URL in server.js); the response is the ONLINE store rate:
// {"data":{"getgoldrates":{"metal_rate_time":"2026-12-12 10:54:06","Data":[{"BRANCH_NAME":"ONLINE SHOP BANGALORE","GOLD_24KT_RATE":"12944",...,"SILVER_RATE":"170","PLATINUM_RATE":"5553"}]}}}
function joyalukkasRow(text) {
  try { const d = JSON.parse(text).data.getgoldrates; return (d && Array.isArray(d.Data) && d.Data[0]) ? { row: d.Data[0], time: d.metal_rate_time } : null; } catch { return null; }
}
function parseJoyalukkas(text) {
  const j = joyalukkasRow(text); if (!j) return {};
  const map = { '24K': 'GOLD_24KT_RATE', '22K': 'GOLD_22KT_RATE', '18K': 'GOLD_18KT_RATE', '14K': 'GOLD_14KT_RATE', silver: 'SILVER_RATE', platinum: 'PLATINUM_RATE' };
  const out = {};
  for (const [k, f] of Object.entries(map)) { const v = Number(j.row[f]); if (v > 0) out[k] = v; }
  return out;
}
function updatedJoyalukkas(text) { // "2026-12-12 10:54:06", site time is IST
  const j = joyalukkasRow(text); if (!j || !j.time) return null;
  const d = new Date(String(j.time).replace(' ', 'T') + '+05:30');
  return isNaN(d) ? null : d.toISOString();
}
// PNG: pngjewellers.com/pages/metal-rates is a server-rendered Shopify page (the same list is in the site header popup):
// <li>24K Gold <span class="price">₹12787</span></li> ... <li>Platinum <span class="price">₹5820</span></li> <li>Silver ...</li>
// <span id="update-time"> Saturday, December 12, 2026 at 09:47 AM </span>. This is the ONLINE-purchase rate.
function parsePng(text) {
  const out = {};
  for (const m of text.matchAll(/<li>\s*(?:(\d{1,2})K Gold|(Platinum)|(Silver))\s*<span[^>]*class="price"[^>]*>\s*₹\s*([\d,]+(?:\.\d+)?)\s*<\/span>/gi)) {
    const key = m[1] ? m[1] + 'K' : m[2] ? 'platinum' : 'silver';
    if (!(key in out)) out[key] = num(m[4]); // the list appears twice on the page; first wins
  }
  return out;
}
function updatedPng(text) { // "Saturday, December 12, 2026 at 09:47 AM", site time is IST
  const m = text.match(/id="update-time"[^>]*>\s*(?:\w+,\s*)?([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})\s+at\s+(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (!m) return null;
  const mon = ['january','february','march','april','may','june','july','august','september','october','november','december'].indexOf(m[1].toLowerCase());
  if (mon < 0) return null;
  let h = Number(m[4]) % 12; if (/pm/i.test(m[6])) h += 12;
  const pad = n => String(n).padStart(2, '0');
  const d = new Date(`${m[3]}-${pad(mon + 1)}-${pad(Number(m[2]))}T${pad(h)}:${m[5]}:00+05:30`);
  return isNaN(d) ? null : d.toISOString();
}
module.exports = { parseGoodreturns, parseGeneric, parseTanishq, parseMalabar, updatedMalabar, parseKalyan, parseJoyalukkas, updatedJoyalukkas, parsePng, updatedPng };
