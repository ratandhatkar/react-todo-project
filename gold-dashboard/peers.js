'use strict';
// Compare each seller's 24K rate with the median of the sellers that are live (or demo).
// A seller far from that median is probably stale or on a different rate basis.
function median(xs) {
  const a = xs.slice().sort((x, y) => x - y), n = a.length;
  return n ? (n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2) : null;
}
function annotatePeers(retail, tolerancePct = 0.5, minPeers = 3) {
  const base = retail.filter(r => (r.status === 'live' || r.status === 'mock') && r.rates && r.rates['24K'] > 0)
    .map(r => r.rates['24K']);
  const med = base.length >= minPeers ? median(base) : null;
  for (const r of retail) {
    if (med == null || !(r.rates && r.rates['24K'] > 0)) { r.peerDeviationPct = null; r.peerOutlier = false; continue; }
    r.peerDeviationPct = (r.rates['24K'] / med - 1) * 100;
    r.peerOutlier = Math.abs(r.peerDeviationPct) > tolerancePct;
  }
  return med;
}
module.exports = { annotatePeers, median };
