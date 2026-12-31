# Releasing LiveWar

The public site runs on the `livewar` Worker at [livewar.org](https://livewar.org/). Its scheduled handler runs every minute. Queue consumers fetch and assess reports, write snapshots and deliver eligible alerts independently of a developer machine. The browser receives updates through a Durable Object.

## Existing deployment

Use Node.js 24 or later. Authenticate Wrangler in the account that owns the site. From the repository root, run the following checks and select the existing D1 database.

```sh
npm ci
npx playwright install chromium
npm run verify
npm run test:e2e
npm run cf:config -- --discover --mail
npm run cf:config -- --check
npx wrangler d1 migrations list livewar --config production.local.json --remote
npx wrangler deploy --config production.local.json --dry-run
```

The config command resolves `livewar` by name and writes a private, ignored `production.local.json` with the custom domain. It also accepts `LIVEWAR_D1_ID`. A later call to `npm run cf:config` reuses the saved ID and delivery mode. `--discover` checks the account again. The script refuses to silently switch an existing database. It never writes secrets.

Review pending migrations. Apply them before publishing the Worker and its built assets.

```sh
npx wrangler d1 migrations apply livewar --config production.local.json --remote
npm run cf:publish
LIVEWAR_TEST_ORIGIN=https://livewar.org npm run test:e2e
```

The publish command stages content-hashed scripts, stylesheets and WebAssembly in the private R2 bucket before changing the Worker. Only files under `web/assets/` matching a Vite asset name are available through this fallback. This keeps older tabs working during [Cloudflare deployment changes](https://developers.cloudflare.com/workers/versions-and-deployments/version-skew/). Rebuild the local upload record with `npm run cf:assets -- --refresh` if restoring deleted objects.

The browser tests block mail submissions. Check [health](https://livewar.org/api/health), [delivery mode](https://livewar.org/api/alerts/status), [the sitemap](https://livewar.org/sitemap.xml) and [poll status](https://livewar.org/api/state). A running poll has a null finish time. Compare the last completed priority and full polls with the query below. Open Reports → Source coverage to inspect individual feeds.

```sql
SELECT datetime(tick/1000,'unixepoch') AS utc, expected, errors,
       (finished-tick)/1000 AS elapsed_seconds
FROM ingest_runs WHERE finished IS NOT NULL ORDER BY tick DESC LIMIT 10;
```

### Live feed checks

An open conflict loads a full snapshot from `/api/conflicts/:id`. The WebSocket at `/api/stream` announces changed public article and event IDs. The browser combines bursts and requests up to 24 IDs of each kind from `/api/conflicts/:id/updates`. A missing row removes the corresponding report or event. The request returns only public fields for the selected conflict.

Poll completion refreshes the global scores. Each minute Cuba also refreshes its full snapshot. Other active views refresh the full snapshot at the five-minute rollup. Large imports, reconnects, returning to a hidden tab and failed incremental reads trigger a fresh snapshot. To check a live update, keep Reports open and inspect the WebSocket frames, the updates response and the rendered headline. Publication time and the time a browser receives an update are separate measurements.

### English news

The `AI` binding calls [Workers AI](https://developers.cloudflare.com/workers-ai/configuration/bindings/) from the queue. The production Worker uses `TRANSLATION_DAILY_LIMIT` to cap translation requests at 1,000 per UTC day. Each attempt counts, including retries. Set it to zero to pause inference. This limit is independent of email delivery and optional OpenAI extraction. Check [Cloudflare usage and pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/) when changing the limit.

Apply `0008_english.sql` before deploying. It queues existing non-English headlines. The scheduler checks stored articles in pages of 300 for mixed-language feeds. Fresh editions queue immediately. Repeated titles reuse the D1 result. Queue leases expire after two minutes and rejected results retry with backoff. An English-only status remains available while a job is pending. To inspect pending work without exposing source text, run this query against D1.

```sql
SELECT language, failure, COUNT(*) AS waiting, MIN(datetime(next_try/1000,'unixepoch')) AS next_utc
FROM headline_translations WHERE english IS NULL GROUP BY language, failure;
```

Local `npm run dev` disables inference. `npm run dev -- --translate` connects just the AI binding remotely and keeps D1, R2, the queue and email local. The simulation-only mode never calls Workers AI.

### UCDP releases

List the Candidate files in [ucdp-candidates.json](../data/conflicts/ucdp-candidates.json) and set the cutoff in [catalog.py](../scripts/catalog.py), always the last day of a month. Rebuild the catalog, then check it.

```sh
python3 scripts/catalog.py
npx tsx scripts/escalation-test.ts --check
```

The second command adds up the events and deaths of every conflict again with separate code and stops at the first difference. The unit tests hold the deaths of three conflicts only. Follow the next section for the packs.

### Historical packs

The loader reads bundled history and writes versioned copies to R2. When changing a pack, increment `edition` in [storage.ts](../worker/storage.ts), rebuild and verify the corresponding `/api/packs/history/:id` or `/api/packs/territory/:id` response after the next cycle. Preserve previous packs for rollback.

## First installation

The following resource names belong to this deployment. Only create resources that are missing. For a fork, change the domain, bindings, allowed sender, branding and canonical URLs first.

```sh
npx wrangler d1 create livewar
npx wrangler r2 bucket create livewar-snapshots
npx wrangler queues create livewar-dead
npx wrangler queues create livewar-poll
npm run cf:config -- --no-mail
```

Run the checks, migrations and deployment above with email disabled. The checked-in configuration uses a placeholder D1 ID. A new local production configuration defaults to disabled mail until the sender is set up. Follow the [sender and privacy notes](ALERTS.md), set the Worker secret once, then rebuild the configuration with `--mail` and deploy again.

```sh
openssl rand -hex 32 | npx wrangler secret put ALERT_SECRET --config production.local.json
npm run cf:config -- --mail
```

Keep the original production secret for as long as it protects existing addresses and unsubscribe tokens. Never rerun the generation command for an existing installation. The local development secret is separate.

## Optional providers

`OPENAI_MODEL` selects a model. Only a separate `OPENAI_API_KEY` secret enables direct OpenAI requests. The extraction and scenario services share the D1 request limit in `AI_DAILY_REQUEST_LIMIT`. Without a key, rules extract events and the scenario panel displays indicator weights. Optional ACLED ingestion requires both `ACLED_EMAIL` and `ACLED_PASSWORD`. Set optional credentials through Wrangler secrets. Keep local credentials in the ignored `.dev.vars` file.

