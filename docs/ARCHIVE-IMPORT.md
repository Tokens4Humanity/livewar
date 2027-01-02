# Expanding the LiveWar archive

**Review 134 UCDP conflict IDs across 178 periods of fighting.** The app shows only reviewed wars with a closing date. All dates in Archive filter that same collection. The planning inventory and the private research index stay separate from the public map and the alert system. The [wall of days](DATA.md#wall-of-days) is the one page that reads the whole 1946–2025 inventory.

[1914–1945 candidates](archive-1914-1945.csv) · [1946–2025 episodes](archive-episodes.csv) · [Reproduce the counts](../scripts/archive_audit.py) · [Current sources and clocks](DATA.md)

## What qualifies

The [UCDP/PRIO Armed Conflict Dataset v26.1](https://ucdp.uu.se/downloads/#armedconflict) covers state-based fighting in 1946–2025. Of 303 IDs, **134** reach at least 1,000 battle-related deaths in a single calendar year. Use the annual `intensity_level = 2` flag. Cumulative deaths across years answer a different question. The definition and precision codes are in the [UCDP/PRIO codebook](https://ucdp.uu.se/downloads/ucdpprio/ucdp-prio-acd-261.pdf).

Group consecutive active years within each ID. Split at a missing year and check the break against `ep_end`. Retain the whole period when at least one of its years meets the threshold. This preserves the lower-intensity years on either side. It also keeps a restart separate when a previous period has ended. The audit found **700 qualifying conflict-years**. Of the 134 IDs, 33 have multiple qualifying periods.

| Work to review | Ended in the source | Open at the 2025 cutoff | Total |
| --- | ---: | ---: | ---: |
| Compare against the curated Vietnam and Gulf War replays | 3 | 0 | 3 |
| Reconcile IDs already used by monitored conflicts | 32 | 22 | 54 |
| Check for other overlaps and research new entries | 119 | 2 | 121 |
| **All qualifying periods** | **154** | **24** | **178** |

These are source records. Multiple IDs can describe one named war, and the same ID can cover different wars. The latest annual release cannot establish a 2026 end date or confirm continuing activity. Review those 24 periods against subsequent reporting before putting them in Active or Archive. The two open periods without an exact monitored ID match are `354-2015` and `14609-2018`. Review the parties and dates even where a country already appears in the app.

## How to enrich the records

1. **Resolve identity and coverage.** Map each `episode_key` to a reviewed war or a documented reason to hold it. Keep one stable LiveWar slug per war, separate source IDs and dated phases. Compare participants, place, disputed territory, dates and chronology. A monitored ID match alone only identifies a review candidate. Keep the existing World Wars, Falklands / Malvinas and one-day Venezuela operation under their own inclusion criteria.
2. **Verify the clock before placing a dot.** Record the opening event, the reason for the closing date, precision and direct sources for both. Preserve uncertainty when only a month or year is known. Show a date range for uncertain boundaries and keep those dates distinguishable from exact matches. Never infer a daily observation from a year-level record.
3. **Build the replay.** For each entry, research a plain-English name, aliases, parties by phase, geographic extent, opening, turning points and resolution. A source location can designate a government far from the battlefield. Review each marker against the theater. Link the original sources and distinguish reported claims from documented events. Use dated campaign maps for territory and fronts. Leave gaps visible wherever the sources run out.
4. **Stage and check.** Store versioned episode, alias and source relationships in D1, with event and territory packs in R2. Keep the globe index small. Load the detailed pack only after selection. Disable live scoring, subscriber delivery and alert queues for all historical backfills. Stage a versioned manifest, validate links, dates, duplicates, coverage and day-zero frames, then switch the manifest once the batch passes. Retain the prior version for rollback.
5. **Publish in batches.** Reconcile existing coverage first. Pilot a new pre-1989 war, a period spanning 1989 and a multi-ID case. Then work through every remaining row in the inventory. For the larger catalog, keep the exact date controls and use a compact count of overlapping wars by year with the matching list below. Retain direct replay links for individual wars. A selected date must drive both the map and list. Keep the historical index and individual slugs discoverable without JavaScript.

### Where event data exists

[UCDP GED v26.1](https://ucdp.uu.se/downloads/ged/ged261.pdf) starts in 1989. I matched state-based events on conflict ID and active calendar year. The join returned 260,305 unique event records for review, including records that may already be in LiveWar. They do not measure battle deaths or imply continuous reporting.

| Period | Episodes | First source to pursue |
| --- | ---: | --- |
| Ends before 1989 | 84 | Historical atlases, institutional histories, treaties and national archives |
| Starts before 1989 and continues into GED coverage | 24 | Research the opening separately, then check the handoff to the event series |
| Entirely inside the GED time range | 70 | Review the event sequence, geography and sources, then fill gaps |

All 94 overlapping periods have at least one exact-day record tied to a named place. Of 223,278 single-day records with `date_prec = 1`, 101,562 have a named location (`where_prec = 1`) and 61,447 refer to its vicinity (`where_prec = 2`, up to 25 km). Display the latter as an area. Keep coarser reports in the chronology at their actual precision. Event locations alone do not establish territorial control.

### Dates requiring attention

* `source_25th_death_date` is the release's `start_date2`, the point when a period reached the 25-death activity threshold. It is day-precise in 100 periods. Each opening needs a historical reference before publication. Codes 2–3 indicate an assigned or unknown day, 4–5 an assigned or unknown month, and 6–7 an uncertain year.
* Both the annual CSV and Excel releases leave `ep_end_prec` blank for all 154 ended periods. I compared the earlier [UCDP Conflict Termination Dataset v4-2024](https://ucdp.uu.se/downloads/monadterm/UCDPConflictTerminationDataset_v4_2024_Codebook.pdf) using the same ID and first active year. **115** end dates agree, **15** differ and **24** lack a matching closed record. Of the 115 matches, only 75 have day precision in the earlier release. Keep the older dates and precision separate. This cross-check uses two releases from the same project.
* **Colombia, `289-1964`.** The earlier series closes this episode in 2016, while the annual file continues through 2025. It contains 12 different primary party combinations. Preserve the [reviewed Colombia chronology](DATA.md#colombia), including the 1964 opening and 2016 FARC-EP accord. Resolve later groups separately.
* **Vietnam, `249-1955` and `293-1965`.** Two source periods overlap the existing replay. Preserve one public page and check the changes in parties and phase boundaries.
* **Gulf War, `371-1990`.** The annual source ends on 1 March 1991. LiveWar uses 28 February. Retain the current milestone until the two date conventions have been reconciled.

## First published import

The [replay register](../data/historical/imports.ts) maps six ended UCDP periods to three completed wars. Their 74 milestones and ten map observations have individual sources in [the historical data notes](DATA.md#historical-maps) and the replay files. No raw GED records are published by this step. The Spanish Civil War followed from the 1914 to 1945 inventory, described below.

| Replay | Closed period keys | Clock and grouping |
| --- | --- | --- |
| [Korean War](https://livewar.org/korean-war-207) | `235-1949` | 25 Jun 1950 to 27 Jul 1953. Earlier border fighting is part of the UCDP series. This clock runs from the invasion to the armistice. |
| [Angolan Civil War](https://livewar.org/angolan-civil-war-208) | `327-1975`, `327-1998` | 11 Nov 1975 to 4 Apr 2002. One replay from independence through the ceasefire covers both rounds of fighting and the peace process in between. |
| [Bosnian War](https://livewar.org/bosnian-war-209) | `389-1992`, `398-1992`, `397-1993` | 6 Apr 1992 to 14 Dec 1995. Overlapping conflicts in Bosnia and Herzegovina share one marker. The opening follows events in Sarajevo. The closing marks the signing of the Dayton agreement in Paris. |

All three clocks use day precision. The globe includes both endpoint dates in UTC. The map shows earlier events within the replay window and preserves gaps in the territorial series. The private source index remains unchanged, so the inventory can still be reproduced against its original releases.

| Replay | Source key | Clock and grouping |
| --- | --- | --- |
| [Spanish Civil War](https://livewar.org/spanish-civil-war-210) | COW `intra-state-718` | 17 Jul 1936 to 1 Apr 1939, day precision. From the army rising in Spanish Morocco to Franco declaring the war over. A Library of Congress study gives a surrender on 31 March. It has 38 milestones and [two dated maps](DATA.md#historical-maps). |

## The gap from 1914 through 1945

A separate [Correlates of War](https://correlatesofwar.org/data-sets/cow-war/) audit found **103 candidate source IDs** with at least one interval overlapping these years. The breakdown is 19 inter-state, 65 intra-state, 17 extra-state and 2 non-state. Count each `WarNum` once within its own series, including participant records and multiple intervals. Three began before 1914 and five extend into the UCDP period. Preserve original start dates and reconcile the overlaps.

The [early inventory](archive-1914-1945.csv) preserves the source's names, annual coverage and transition identifiers. Use the actual year fields for comparison. For instance, the label of intra-state 711.5 mentions 1931 while the first coded year is 1932. Check both the sources and its predecessor 711 before assigning the opening date. Keep the 1910 start of 652 in the research file even though only its last year appears on the 1914–present timeline.

COW applies its [own definition](https://correlatesofwar.org/wp-content/uploads/COW-Website-Typology-of-war.pdf), including a twelve-month threshold. Keep those classifications separate. The 103 include both world wars. Review transitions and related entries before deriving a public total. The Spanish Civil War is published. The Chaco War is still to do. Also review the transition into the Indonesian and Chinese conflicts across 1945–46. State-based UCDP alone also leaves out non-state fighting after 1945. That needs a separate scope decision.

The [wall of days](DATA.md#wall-of-days) now covers 32 of these IDs with 28 wars. Its [register](../data/days/early.ts) names the matching IDs and links a public source for each date. The other 71 have not been reviewed for it.

## Regenerating the inventory

From the repository root, cache the three public UCDP files and run the offline audit. The script checks release hashes, validates episode boundaries, rejects duplicate conflict-years and event IDs, and compares its result with the CSV. Omit `--check` to regenerate the planning file only.

```sh
mkdir -p work/ucdp
base=https://ucdp.uu.se/downloads
curl -fsSL "$base/ucdpprio/ucdp-prio-acd-261-csv.zip" -o work/ucdp/prio.zip
curl -fsSL "$base/ged/ged261-csv.zip" -o work/ucdp/ged.zip
curl -fsSL "$base/monadterm/UCDPConflictTerminationDataset_v4_2024_Conflict.csv" -o work/ucdp/termination.csv
python3 scripts/archive_audit.py --check
```

To check both inventories, add the four published COW files. The audit keeps the raw files out of the repository. Omit `--check` with `--early-dir` to regenerate both CSVs.

```sh
mkdir -p work/cow
for file in Inter-StateWarData_v4.0.csv Extra-StateWarData_v4.0.csv Intra-State-Wars-v5.1.zip Non-StateWarData_v4.0.csv
do
  curl -fsSL "https://correlatesofwar.org/wp-content/uploads/$file" -o "work/cow/$file"
done
python3 scripts/archive_audit.py --check --early-dir work/cow
```

## Staging the evidence

After both audits pass, run `python3 scripts/archive_stage.py` from the repository root. This checks both inventories, preserves the original GED dates and location precision, and writes a content-addressed gzip file under `work/archive-stage/`. The script runs the migration in memory and inserts the index twice to check that retries are safe.

The first staging release has 154 ended UCDP periods and 103 earlier COW records. It excludes the 24 periods open at the 2025 cutoff. Of the 154 ended periods, 70 overlap GED coverage, with 48,699 records including 17,030 exact-day records tied to a named location. These 257 entries include overlaps with existing replays and each other.

For a production research upload, first apply migration `0010_archive_sources.sql` as described in [Deployment](DEPLOYMENT.md). Run `python3 scripts/archive_stage.py --publish` with Wrangler authenticated. This verifies the production bindings, writes to the private R2 prefix `research/archive/`, reads back the bytes and indexes the verified object in D1's `archive_sources`. A repeat upload for the same indexed file only checks the stored bytes and rows. No public catalog entry, live event or alert is created by staging.

### Data credits

The [UCDP download center](https://ucdp.uu.se/downloads/) distributes these releases under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The 1946–2025 CSV is a LiveWar adaptation with filtered and grouped records, candidate matches, date comparisons and coverage counts. Source names for parties and places remain as coded. The opening pair is a reference for research. Consult the complete conflict-year data for later changes.

* Davies, Pettersson and Öberg (2026), [Organized violence 1989–2025, and violent political protests](https://doi.org/10.1093/jopres/xjag046).
* Gleditsch, Wallensteen, Eriksson, Sollenberg and Strand (2002), [Armed Conflict 1946–2001](https://doi.org/10.1177/0022343302039005007).
* Sundberg and Melander (2013), [Introducing the UCDP Georeferenced Event Dataset](https://doi.org/10.1177/0022343313484347).
* Kreutz (2010), [How and when armed conflicts end](https://doi.org/10.1177/0022343309353108).
* For the 1914–1945 inventory, LiveWar grouped and filtered [Correlates of War series v4.0 and intra-state v5.1](https://correlatesofwar.org/data-sets/cow-war/). Sources include Sarkees and Wayman (2010), *Resort to War*, and Dixon and Sarkees, *A Guide to Intra-state Wars*.
