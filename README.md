# GRAVEYARD

[Open the live gallery](https://graveyard-solana.scentedbraid32.chatgpt.site/) · [Read PENGUIN’s story](https://graveyard-solana.scentedbraid32.chatgpt.site/#story=8Jx8AAHj86wbQgUTjGuj6GTTL5Ps3cqxKRTvpaJApump)

Which once-popular Solana meme pools are trading again, even while their monthly volume is far below its peak? GRAVEYARD gives researchers a way to spot that change and share the evidence for a single mint.

Powered by [CoinGecko API](https://www.coingecko.com/en/api) with onchain pool data from [GeckoTerminal](https://www.geckoterminal.com/solana).

## Quick start

Download or clone this repository and open `index.html` in a modern browser. The bundled snapshot works offline without a wallet, API key, server or build. Choose **Trending again**, open a card, then expand **Pool activity**. Use **Copy story link** from the hosted app to share a story across devices.

## Reading the gallery

The 14 December 2026 snapshot began collection at 12:56 UTC. The last complete trading day was 13 December UTC. Of 256 tracked pools, 204 qualified and 12 met the revival criteria. The gallery is a static snapshot. A refresh changes local files and requires a new deployment to reach visitors.

![Gallery showing the top revival scores](docs/gallery.png)

For example, PENGUIN traded $795,779 on 13 December, about 20.8 times its preceding daily average. Even so, its latest 30 days reached just 0.59% of its best observed month. Volume alone says nothing about buying versus selling or future returns.

<img src="docs/trending.png" width="320" alt="Trending again comparison on a phone">

![PENGUIN story with peak estimates, holder tribute and trading evidence](docs/story.png)

## How CoinGecko API is used

The server-side collector joins CoinGecko Pro coin listings and USD markets to GeckoTerminal pool and token endpoints. Daily USD OHLCV drives qualification and revival scores. Pool transactions supply the trader check and token info supplies holder counts. Price highs and supply are token-wide. The browser reads derived results from `activity.js` and never authenticates to the API.

## How Solana is used

Solana mint addresses identify tokens even when symbols repeat. Each story links to a fixed Solana liquidity pool. Solana mainnet RPC reads mint and metadata accounts for portraits. Token art belongs to its respective owners. Holder counts reflect the observation date and do not establish original ownership. The graveyard theme describes reduced activity in one pool, not the status of the entire token.

## Hackathon build

Built in December 2026 for the Long Tail analytics track. The work includes automatic discovery, daily volume history, the revival ranking, seven gallery sorts, animated stories and mint-based permalinks.

## Refresh the data

Use Node.js 24, Python 3, curl at `/usr/bin/curl`, network access and a CoinGecko Pro key with historical onchain access. Run from the repository root on macOS or Linux. Set `COINGECKO_PRO_API_KEY` in the process environment or copy `.env.example` to a private `.env` and fill it locally. Never serve the collector directory or commit that file.

```sh
node --test metrics.test.mjs
node collect.mjs
node verify.mjs
```

The first run backfills history and consumes API credits. Run daily after UTC midnight for incremental updates. Serve only index.html, style.css, activity.js, haunts.js, story.js and the art, fonts and tokens directories. The bundled fonts include their licenses.

## Daily discovery

1. Each run pages through CoinGecko's Solana Meme category and joins coin IDs to Solana contract addresses. A valid price high multiplied by reported total supply must exceed $35,000,000 before rounding. This estimates FDV at the high, and cannot prove actual historical FDV. Incomplete price records are skipped. Category removals or changed supply can change eligibility.
2. Deduplicate by mint. seeds.json initializes registry.json, which keeps the original curated pairings and pins the first verified GeckoTerminal top pool with the mint as base for new entries. Unmatched mints are retried. A pinned pool is never silently swapped for another pool. The registry preserves identity, while only passing mints receive active tracking.
3. Fetch USD daily pool candles from creation or Sep 2021, whichever is later. The creation day may be partial. Subsequent runs reuse history.json with overlap. An explicit zero counts. A missing latest day, internal gap, fewer than 30 days or no positive peak leaves the pool unclassified.
4. Compare the latest 30 complete UTC days against the strongest observed 30 consecutive days. At most 10% qualifies. Recently buried uses the most recent crossing into that range using only peaks known then. Exit removes the card. Recovery and subsequent re-entry use the same frozen pool.
5. Trending again uses yesterday's USD volume divided by the preceding 30-day daily average. Require positive baseline, 2×, $1,000 and 10 unique traders if available. The trader count is a rolling 24-hour proxy at collection. Only daily candles are requested.
6. Refresh holders for qualified pools. Last active day is the latest completed UTC day meeting max($10,000, 5% of the strongest 30-day window’s daily average). Recalculate against the full saved history on each refresh. Portraits use Solana mint metadata where accessible and CoinGecko artwork otherwise. Unavailable artwork has a text alternative. The snapshot is replaced atomically.

## Maintenance

Run `node --test metrics.test.mjs` and `node verify.mjs` for thresholds and snapshot checks. Use `node publish.mjs` to rebuild offline after collection. Use `node collect.mjs --backfill` for full history. A same-day interrupted fetch can resume with `node collect.mjs --resume` after discovery and pool selection. The cache is disposable. A daily run typically costs two API calls per tracked pool plus one per qualifying pool, category pages, new token lookups and any additional backfill or retries.
