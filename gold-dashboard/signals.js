'use strict';
// Rule-based buy/sell signal from a daily price series: moving averages (trend),
// 1y percentile rank (mean reversion), and 30d momentum. No history (diamond/titanium) -> insufficient-data.

function sma(arr, n) {
  if (arr.length < n) return null;
  let sum = 0;
  for (let i = arr.length - n; i < arr.length; i++) sum += arr[i];
  return sum / n;
}

function pctRank(arr, v) {
  if (!arr.length) return null;
  return (arr.filter(x => x <= v).length / arr.length) * 100;
}

function trendSignal(asset, label, values, current) {
  const n = values.length;
  if (n < 30 || current == null) {
    return { asset, label, status: 'insufficient-data', reason: 'No price history available for this item (manual reference only) — a trend signal needs a daily series.' };
  }
  const haveLongMA = n >= 200;
  const sma50 = sma(values, Math.min(50, n));
  const sma200 = haveLongMA ? sma(values, 200) : null;
  const last30 = values.slice(-30);
  const momentum30dPct = ((current - last30[0]) / last30[0]) * 100;
  const year = values.slice(-252);
  const rank1y = pctRank(year.length >= 60 ? year : values, current);
  const distSma200Pct = haveLongMA ? ((current - sma200) / sma200) * 100 : null;
  const distSma50Pct = ((current - sma50) / sma50) * 100;
  const goldenCross = haveLongMA ? sma50 > sma200 : null;

  let score = 0;
  if (haveLongMA) {
    if (distSma200Pct <= -8) score += 2; else if (distSma200Pct <= -3) score += 1;
    else if (distSma200Pct >= 8) score -= 2; else if (distSma200Pct >= 3) score -= 1;
    score += goldenCross ? 1 : -1;
  } else {
    if (distSma50Pct <= -5) score += 1; else if (distSma50Pct >= 5) score -= 1;
  }
  if (rank1y != null) {
    if (rank1y <= 20) score += 2; else if (rank1y <= 40) score += 1;
    else if (rank1y >= 80) score -= 2; else if (rank1y >= 60) score -= 1;
  }
  if (momentum30dPct <= -5) score += 1; else if (momentum30dPct >= 5) score -= 1;

  let verdict = 'HOLD';
  if (score >= 3) verdict = 'STRONG BUY';
  else if (score >= 1) verdict = 'BUY';
  else if (score <= -3) verdict = 'STRONG SELL';
  else if (score <= -1) verdict = 'SELL';

  const reasons = [];
  reasons.push(haveLongMA
    ? `${distSma200Pct >= 0 ? '+' : ''}${distSma200Pct.toFixed(1)}% vs 200d avg`
    : `${distSma50Pct >= 0 ? '+' : ''}${distSma50Pct.toFixed(1)}% vs ${n}d avg (only ${n} days of history so far)`);
  if (rank1y != null) reasons.push(`${rank1y.toFixed(0)}th percentile of last ${year.length >= 60 ? '1y' : n + 'd'}`);
  reasons.push(`${momentum30dPct >= 0 ? '+' : ''}${momentum30dPct.toFixed(1)}% over 30d`);
  if (haveLongMA) reasons.push(goldenCross ? '50d avg above 200d avg (uptrend)' : '50d avg below 200d avg (downtrend)');

  return {
    asset, label, status: 'ok', verdict, score,
    current, sma50, sma200, distSma50Pct, distSma200Pct, momentum30dPct, rank1y,
    reason: reasons.join(' · '),
  };
}

module.exports = { sma, pctRank, trendSignal };
