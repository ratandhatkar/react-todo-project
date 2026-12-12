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
module.exports = { parseGoodreturns, parseGeneric, parseTanishq, parseMalabar, updatedMalabar };
