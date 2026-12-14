# India Gold & Silver Live Dashboard

Zero-dependency Node server (Node >= 18) + single-page UI. Pushes updates to the browser over Server-Sent Events.

```bash
cd gold-dashboard
node server.js            # http://localhost:4000
MOCK=1 node server.js     # synthetic data for UI testing
```

## What it shows
- **Spot**: XAU/XAG in USD/oz (api.gold-api.com) and USD/INR (open.er-api.com), polled every 15s, with tick change and a sparkline.
- **India parity**: spot ÷ 31.1035 × USD/INR × (1 + `IMPORT_DUTY`, default 0.06). Retail will sit above it (making charges, margins, local premium); the "vs parity" column tracks that gap live.
- **Jewellers**: Goodreturns India average (verified parser), plus Tanishq, Malabar, Kalyan, Joyalukkas, PNG, polled every 5 min.

## History (5 years, then daily)
On first start the server backfills ~5 years of daily gold, silver and USD/INR into `data/history.json` (Yahoo Finance: COMEX `GC=F`/`SI=F` daily closes + `INR=X`). From then on it records each day (IST) from live spot, plus every jeweller's rates, so jeweller history builds up from day one (no free source exists for 5 years of Tanishq/PNG/Malabar retail rates).
- The day's last poll becomes that day's close; live data is never overwritten by a backfill.
- If the server was off for a while, it fills the gap on the next start (and re-checks every 6 h).
- The file is written every 5 min and on shutdown. **Keep the server running and `data/` on persistent disk** (e.g. a small VPS/Raspberry Pi with `systemd` or `pm2`; not an ephemeral container). Set `DATA_FILE` to move it.
- Caveats: backfilled gold/silver are futures closes (a slight premium to spot, with contract-roll jumps); the ₹/g history is spot x USD/INR with no duty/GST/making, because India's import duty changed during the period.

## Jeweller feeds
| Seller | Source | Status |
|---|---|---|
| Goodreturns | goodreturns.in/gold-rates (intro sentence: price comes before its karat label) | verified against the live page, 12 Dec 2026 |
| Tanishq | tanishq.co.in/gold-rate.html (`data-goldrate24kt/22kt/18kt` attributes) | parser tested on captured markup (9 Nov 2026) |
| Malabar | JSON GraphQL GET `malabargoldanddiamonds.com/graphql-magento` (`getMetalRate`, the call the rates page makes; no browser needed). Gives 24K/22K/21K/18K/14K; rows older than the newest date are dropped | verified live 12 Dec 2026 (24K 12944, 22K 11865) |
| Kalyan | store.kalyanjewellers.net/gold-rate/india/en (server-rendered per-10g table, converted to per gram; gives 24K/22K/18K/14K; page has a date but no time) | verified live 12 Dec 2026 (24K 12944) |
| Joyalukkas | JSON GraphQL GET `joyalukkas.in/graphql` `getgoldrates` (the call the rates page makes): the **online store** rate incl. 24K/22K/18K/14K, silver and platinum, with the site's timestamp | verified live 12 Dec 2026 (24K 12944) |
| PNG Jewellers | pngjewellers.com/pages/metal-rates (server-rendered Shopify page; **online-purchase** rate: 24K/22K/18K/14K/9K, platinum, silver, with the site's own IST timestamp) | verified live 12 Dec 2026 (24K 12787) |

**Tanishq** sits behind bot/WAF protection, not a geo-restriction: a plain `fetch` from a residential Indian IP (Maharashtra, confirmed via the block page's own `Geo Location: IN`) still gets `403 Access Blocked ("blocked due to security reasons")` (verified 14 Dec 2026) — the challenge is keyed on request fingerprint (TLS/headers/cookies/JS), not country, so moving the server to India won't fix it; it needs a real browser session. **Malabar** works from anywhere: its rates page is script-rendered, so the server reads the JSON API behind it. If a feed shows `no feed`, hover the badge for the error. Parser tests: `node test/parsers.test.js`.

## Behind a proxy
Node's built-in `fetch` ignores `HTTP(S)_PROXY` by default. If you run the server somewhere that needs a proxy (corporate network, cloud sandbox), start it with `NODE_USE_ENV_PROXY=1 node server.js` (Node 22.21+/24+).

## Data honesty
Jeweller sites have no public API and many render rates with JavaScript or block bots. Each seller shows one badge:
`live` (parsed from the site) · `manual` (from `manual-rates.json`) · `stale` (last good value, feed now failing) · `no feed` (nothing available). No numbers are invented.
To fill gaps, edit `manual-rates.json` (reloaded each poll). A manual row is only used while a seller's live feed is unavailable. The file currently holds only the diamond/titanium reference prices; add a seller entry (e.g. `"png": {name, updatedAt, rates}`) as a fallback if you want one. To fix a feed, change its URL with `FEED_TANISHQ=<url>` etc. or edit the `FEEDS` list / parser in `server.js`.

Env: `PORT`, `DATA_FILE`, `SPOT_INTERVAL_MS`, `RETAIL_INTERVAL_MS`, `IMPORT_DUTY`.

## Freshness and outlier flags

- **"checked 5 min ago"** in the Updated column means the seller's page carries no publish time (Goodreturns, Kalyan, Tanishq), so the time shown is when this server last read it. Sellers with a real site timestamp (Malabar, Joyalukkas, PNG) show that time.
- **"off peers ±x%"** is shown when a seller's 24K rate differs from the median of the live sellers (at least 3 needed) by more than `PEER_TOLERANCE_PCT` (default 0.5). It usually means the seller's page is stale or uses a different rate basis. Test: `node test/peers.test.js`.
