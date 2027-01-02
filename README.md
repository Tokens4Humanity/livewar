# LiveWar

[**Explore livewar.org**](https://livewar.org/) · [Iran](https://livewar.org/iran-israel-usa-106) · [Cuba](https://livewar.org/usa-cuba-101) · [Replay the Havana approach](https://livewar.org/usa-cuba-101?event=cuba-onset) · [Ukraine](https://livewar.org/russia-ukraine-102) · [Colombia](https://livewar.org/colombia-122?t=569801040000) · [Venezuela replay](https://livewar.org/usa-venezuela-201) · [Archive](https://livewar.org/archive) · [Simulation](https://livewar.org/orion-strait-simulation)

[![LiveWar showing the global conflict map, escalation readings, and the developing Cuba episode](docs/livewar.png)](https://livewar.org/)

LiveWar is a public map for following conflict reporting and replaying historical events. Pick a marker to see a timeline, inspect where the reporting came from, or compare the accounts of different parties.

**Topics** · open-source intelligence · conflict data · geospatial analysis · historical replay · RSS · WebGL · MapLibre · deck.gl · Cloudflare Workers

## [Ukraine](https://livewar.org/russia-ukraine-102)

Follow the ongoing Russia–Ukraine war. The replay starts with the full-scale invasion on 24 February 2022. Scrub through the [VIINA](https://github.com/zhukovyuri/VIINA) control estimates, compare contested areas across dates, and open the Reports tab for current Ukrainian, Russian and international coverage. The map legend dates each territorial observation separately from the news feed.

[![Ukraine in LiveWar with dated control zones, a generalized frontline and links to current reports](docs/ukraine.png)](https://livewar.org/russia-ukraine-102)

## [Colombia](https://livewar.org/colombia-122?t=-176688000000)

Start at Marquetalia in 1964, inspect a [January 1988 record](https://livewar.org/colombia-122?t=569801040000), or search for the [2016 peace accord](https://livewar.org/colombia-122?t=1479945600000). The replay covers the wider Colombian conflict. [Coverage notes](docs/DATA.md#colombia) explain the change of sources in 1989.

## [Historical archive](https://livewar.org/archive)

Archive shows only completed campaigns. Select a date to filter the globe and list together. On [1 May 1982](https://livewar.org/archive?date=1982-05-01) you can open Angola or the Falklands. [6 November 1994](https://livewar.org/archive?date=1994-11-06) shows Angola and Bosnia. Ongoing conflicts stay in [Active](https://livewar.org/).

Choose **Compare maps** and switch between two dates without moving the camera. The gold line marks the front. Stripes show the approximate ground crossed between observations. On maps with only one side documented, the stripes show where coverage expanded. Select the key to open both sources.

[![First Battle of the Marne in LiveWar. Stripes show the Allied advance east of Paris between 5 and 12 September 1914.](docs/marne.png)](https://livewar.org/world-war-i-204?compare=marne)

The ten replays include 42 map comparisons and one timed operation. Scrub or play the timeline to return to the full replay. See [coverage and reconstruction notes](docs/DATA.md#historical-maps).

| Campaign | Events | Dated maps | Try a comparison |
| --- | ---: | ---: | --- |
| [World War I](https://livewar.org/world-war-i-204) | 64 | 33 | [Marne](https://livewar.org/world-war-i-204?compare=marne) · [Amiens](https://livewar.org/world-war-i-204?compare=amiens) |
| [World War II](https://livewar.org/world-war-ii-205) | 76 | 46 | [Paris](https://livewar.org/world-war-ii-205?compare=paris) · [Normandy](https://livewar.org/world-war-ii-205?compare=normandy) |
| [Korean War](https://livewar.org/korean-war-207) | 29 | 5 | [Taegu](https://livewar.org/korean-war-207?compare=taegu) · [Yanggu](https://livewar.org/korean-war-207?compare=yanggu) |
| [Vietnam War](https://livewar.org/vietnam-war-206) | 54 | 13 | [Quảng Trị](https://livewar.org/vietnam-war-206?compare=quang-tri) · [Huế](https://livewar.org/vietnam-war-206?compare=hue) |
| [Angolan Civil War](https://livewar.org/angolan-civil-war-208) | 25 | 3 | [Huambo](https://livewar.org/angolan-civil-war-208?compare=huambo) |
| [Falklands / Malvinas War](https://livewar.org/falklands-malvinas-203) | 21 | 8 | [Goose Green](https://livewar.org/falklands-malvinas-203?compare=goose-green) · [Stanley](https://livewar.org/falklands-malvinas-203?compare=stanley) |
| [Gulf War](https://livewar.org/gulf-war-202) | 18 | 6 | [Invasion](https://livewar.org/gulf-war-202?compare=invasion) · [Liberation](https://livewar.org/gulf-war-202?compare=kuwait) |
| [Bosnian War](https://livewar.org/bosnian-war-209) | 20 | 2 | [Jajce](https://livewar.org/bosnian-war-209?compare=jajce) |
| [Spanish Civil War](https://livewar.org/spanish-civil-war-210) | 38 | 2 | [The north](https://livewar.org/spanish-civil-war-210?compare=north) |
| [US operation in Venezuela](https://livewar.org/usa-venezuela-201) | 6 | Events only | [Caracas, 03:46–08:29 UTC](https://livewar.org/usa-venezuela-201?compare=caracas) |

[Every day since 1914](https://livewar.org/archive/days) puts one war on each of 40,908 days and lists every war on record for the day you select. No day is empty. See [how the days are counted](docs/DATA.md#wall-of-days).

See the [archive inventory and review process](docs/ARCHIVE-IMPORT.md) for the other periods under study. Only reviewed entries appear on the map.

## Explore

- **[Forces](https://livewar.org/forces?compare=us,cn)** compares two countries by military spending, active personnel and estimated nuclear stockpiles. Filter by bloc or pick a country on the globe. Each measure links to its source and year.
- **Event sharing** lets you copy an event link or download a 1200 × 630 PNG with a locator map, date and reporting status. Open the embed button on a conflict page to copy the code for an [interactive map](https://livewar.org/embed/russia-ukraine-102).
- **Feed filters** narrow reports by period and evidence status. The active list shows 30-day trends. Changes since your last visit use scores stored in your browser.
- **Active conflicts** shows a globe with opening dates, elapsed time, and an escalation index. The index combines reporting volume, kinetic events and rhetoric. Missing data can depress a score.
- **Reports** leads with explicit injury and death counts when the headline gives them. Headlines appear in English, including reports from mixed-language feeds. Expand a row for the full headline, attribution and timing. The source link opens the original article. The Worker schedules 60 priority feeds every minute and a wider poll every five minutes. Coverage shows the last check separately from the publisher’s latest timestamp.
- **Evidence** groups repeated headlines, common wire reports, publisher editions and shared official statements. Conflicting accounts stay visible. The overview keeps the newest development for each UTC day. Replay retains the full event record.
- **Outlook** shows relative scenario weights for the next 72 hours. Expand a scenario for the figures behind it and the matching headlines.
- **Drone replay** plays the selected mapped report in a short 3D view. Pause, scrub, replay or switch to the full timeline. An illustrative approach shows a reported area without claiming a tracked route.
- **Replay** lets you drag the time slider, jump to a UTC date, step between events and copy a moment. At 1×, an overview takes three minutes for a war or 12 seconds for a short operation like [Venezuela](https://livewar.org/usa-venezuela-201). Real time follows elapsed seconds. Both scales support 1×, 5×, 10× and 50×. The Haiti replay marks [attacks on civilians](docs/DATA.md#attacks-on-civilians) apart from fighting and can show either one.
- **[Orion Strait](https://livewar.org/orion-strait-simulation)** is a fictional one-minute campaign. Follow the ferry crossing, jump to any of 13 stages, or watch the front shift as units advance and withdraw. After the ceasefire the simulation updates every five minutes. Only new developments enter the log.
- **[Alert me](https://livewar.org/alerts)** lets you search for conflicts and cities. Choose major developments in selected conflicts or corroborated reports near major cities. A single-use email code verifies mailbox ownership before preferences take effect. No alerts go to an unconfirmed address. See [delivery and privacy](docs/ALERTS.md).

Read [data sources and attribution](docs/DATA.md) for coverage, licenses and precision. Positions are approximate. Reporting can be incomplete, disputed or delayed. Scenario weights describe speculation. For safety decisions, follow local authorities and official emergency channels.

## Run locally

Use Node.js 24 or later with npm. Local D1, R2, Queues, WebSockets and email capture are provided by Wrangler.

```sh
npm ci
npm run dev
```

Open [127.0.0.1:5173](http://127.0.0.1:5173/). To run the bundled history and simulation without polling news publishers, use `npm run dev -- --seed`. Verification email is captured in Wrangler’s local development environment. The local alert secret is generated on first run. Keep both local mail and secrets out of Git.

To translate new local reports using the remote Cloudflare Workers AI binding, sign in with Wrangler and run `npm run dev -- --translate`. This uses the Cloudflare account’s inference allowance. The default local command uses cached translations and keeps new untranslated reports pending. No OpenAI key is required for translation.

Run `npm run verify` for type checks, the production build, unit tests and a Worker dry run. Run `npx playwright install chromium` once and `npm run test:e2e` to exercise the interface. These tests block email submissions.

See the [Cloudflare deployment guide](docs/DEPLOYMENT.md) for D1, R2, Queues, email and release checks. The checked-in configuration uses a placeholder D1 ID and disabled email delivery. OpenAI and ACLED credentials are [optional](.dev.vars.example).

## How it fits together

| Path | Responsibility |
| --- | --- |
| `src/globe` | MapLibre globe, local Earth tiles, deck.gl regional layers and animated models |
| `src/components`, `src/simulation` | React interface, replay engine, evidence, alert signup |
| `worker/ingestion`, `worker/intelligence` | RSS, structured feeds, event extraction, source matching, scoring and scenarios |
| `worker/translation` | Language detection, English headline translation, validation and the D1 translation cache |
| `worker/api`, `worker/realtime`, `worker/alerts` | HTTP, Durable Object WebSockets and verified subscriptions |
| `worker/migrations` | D1 schema for conflicts, events, territory snapshots, articles, predictions and delivery state |
| `public`, `data`, `art`, `scripts` | Static packs, curated chronology, Blender sources and data preparation |

Created by [Tokens4Humanity](https://tokens4humanity.com/)
