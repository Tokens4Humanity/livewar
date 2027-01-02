# LiveWar data notes

## Scope and clocks

The catalog combines recent organized violence series with separately reviewed developing episodes. The UCDP selection groups related state-based conflicts with at least 25 recorded fatalities in the current selection year and activity in the closing months of the available release, plus selected non-state campaigns. See [selection logic](../scripts/catalog.py), the [catalog](../data/conflicts/catalog.json), [developing episodes](../data/conflicts/emerging.json) and [coverage gaps](../public/history/coverage.json). This is a monitored set. Omitted episodes and late reporting remain possible.

The clock uses a sourced UTC anchor. Day-only anchors begin at 00:00 UTC. An approximate start reflects a dataset convention or a selected phase of conflict. Replay never fills a gap in the reporting with simulated attacks.

- [Cuba](../public/history/cuba.json) uses the [US briefing](https://www.airandspaceforces.com/us-strikes-cuba-drone-site/) for the order at 06:25 UTC, bomb release at 06:48 and impact at 06:57 on 28 December 2026. [The departure point was undisclosed](https://www.straitstimes.com/world/united-states/us-prepared-for-cuba-retaliation-that-never-came/). The [replay](https://livewar.org/usa-cuba-101?event=cuba-onset) illustrates the approach and turn with four F-35As and a single symbol for the bombs. Only the impact has a city-level location. The two earlier milestones are excluded from scoring and alerts. The [Cuban account](https://www.canalcaribe.icrt.cu/cuba-denuncia-ataque-de-aviones-militares-estadounidenses-contra-instalacion-de-las-far/) and [Associated Press](https://apnews.com/article/31f06da8fbbb543007301cf1b18bf8d1) provide separate perspectives. [The US contact claim](https://abcnews.com/International/live-updates/cuba-strike-live-updates-trump-us-targeted-cuban?entryId=139205686&id=139205514) and [Cuba’s denial](https://elcomercio.pe/mundo/centroamerica/cuba-niega-cualquier-contacto-con-estados-unidos-antes-durante-o-despues-del-ataque-en-la-habana-noticia/) have separate dates in Replay. The [US assessment](https://abcnews.com/International/live-updates/cuba-strike-live-updates-trump-us-targeted-cuban/?id=139205514&entryId=139212039) is a statement. A reference to possible further strikes adds no observed attack.
- [Venezuela](../data/historical/venezuela.ts) covers one UTC calendar day, 3 January 2026. The US operational window runs from authorization to departure over water, 03:46–08:29 UTC. It is not a measure of continuous combat or of the broader political crisis. See the [US briefing](https://www.govinfo.gov/content/pkg/DCPD-202600003/html/DCPD-202600003.htm), [RTVE](https://www.rtve.es/noticias/20260103/mapas-imagenes-asi-fue-operacion-captura-maduro-ataque-venezuela/16881734.shtml) and [United Nations](https://venezuela.un.org/es/307995-declaraciones-del-secretario-general-ante-el-consejo-de-seguridad-sobre-venezuela).
- [Gulf War and Falklands / Malvinas War](../data/historical/campaigns.ts) use selected milestones with sources attached to each event. Campaign paths and control polygons are generalized reconstructions. Orion Strait is fictional.

Reviewed [opening events](../data/conflicts/openings.ts) bridge short gaps before the first UCDP entry in nine other series. Haiti uses the [29 February 2024 attacks](https://digitallibrary.un.org/record/4064700/files/S_2024_704-EN.pdf#page=8) for the monitored episode. Each UCDP pack keeps its original date origin. Empty bars represent missing observations. After 30 days without a record, the timeline offers a jump to the next available event.

## Colombia

The replay begins at the [Marquetalia operation](https://www.govinfo.gov/content/pkg/GOVPUB-D101-PURL-gpo72762/pdf/GOVPUB-D101-PURL-gpo72762.pdf#page=29) on 27 May 1964. Violence predates this reference point. The [FARC name](https://www.comisiondelaverdad.co/operacion-soberania-en-marquetalia) dates to the 1966 conference. The [2016 peace accord](https://dppa.un.org/en/news/eight-years-of-building-peace-in-colombia) covered the FARC-EP. Later records cover other groups, including [dissident factions](https://digitallibrary.un.org/record/4071880/files/FARCdissidentColombia_FINAL.pdf#page=4).

[CNMH, Observatorio de Memoria y Conflicto, SIEVCAC, Acciones Bélicas](https://serviciosgiscnmh.centrodememoriahistorica.gov.co/agccnmh/rest/services/OMC/Acciones_Belicas/FeatureServer/1) supplies 3,496 historical records through 1988, from the 31 March 2026 release. Of 3,566 records queried, 67 predate the reference event and three undated within 1964 could fall on either side. Each entry links to its case. Categories are translated to English and retain broad actor labels. Locations are rounded to 0.25 degrees. The list retains 235 cases without a usable municipality, 146 with month precision and 73 with year precision. Partial dates sort at the start of their stated period and stay off the daily map. UCDP takes over in 1989. The sources use different inclusion criteria, so bar heights measure records rather than intensity.

Run `python3 scripts/colombia.py` to refresh the regional section of the existing pack. The full catalog build also calls it. Remove the local `work/coverage/colombia-early.json` cache to refetch the public records.

## Attacks on civilians

UCDP splits its records into state-based conflict, non-state conflict and one-sided violence (`type_of_violence` 1, 2 and 3). [One-sided violence](https://www.uu.se/en/department/peace-and-conflict-research/research/ucdp/ucdp-definitions) is the deliberate use of armed force against civilians by a government or a formally organized group. UCDP excludes extrajudicial killings in government facilities. The final data include a group once it causes at least 25 such deaths in a year. The replays show it as attacks on civilians, and only the Haiti replay includes it so far. Its 205 records join 179 records of fighting. The other 35 replays built on UCDP leave these records out.

The share of deaths this hides varies by country. [coverage.json](../public/history/coverage.json) lists it for each replay, and the Coverage panel shows the same figures. Each share divides the deaths in attacks on civilians by all deaths UCDP records in the country from the date shown, once for each UCDP estimate.

| Country | Records | Deaths, best (low–high) | Low | Best | High |
| --- | --- | --- | --- | --- | --- |
| Sudan, since 15 April 2023 | 602 | 68,153 (13,717–84,972) | 29.3% | 66.6% | 67.3% |
| DR Congo, since 8 August 2016 | 4,359 | 23,491 (21,168–26,666) | 47.8% | 47.7% | 31.7% |
| Iran, since 15 December 2023 | 59 | 20,017 (20,008–20,017) | 79.7% | 79.3% | 79.0% |
| Mozambique, since 7 August 2019 | 766 | 2,983 (2,496–3,485) | 53.2% | 46.7% | 42.8% |
| Thailand, since 27 October 2003 | 1,458 | 1,948 (1,921–2,042) | 46.8% | 46.0% | 46.4% |
| Haiti, since 6 March 2024 (included) | 205 | 2,360 (2,264–2,422) | 57.4% | 55.8% | 53.5% |
| Ukraine, since 24 February 2022 | 246 | 1,511 (736–2,175) | 0.2% | 0.3% | 0.3% |

- Two records from El Fasher that begin on 25 October 2025 hold 56,678 of the 68,153 deaths in Sudan. One has a low estimate of zero. Without them the share is 24–25%.
- 19,880 of the 20,017 deaths in Iran date from January 2026, in records that name the Government of Iran as the attacker. UCDP does not link attacks on civilians to a conflict, so every count covers the whole country.
- These are not all civilian deaths. Civilians killed in fighting stay in the fighting records. [Broache, Cronin-Furman, Lake and Yu (2025)](https://doi.org/10.1093/jogss/ogaf013) find that UCDP tends to code civilians killed by governments as battle deaths.
- The 2026 records are provisional. UCDP includes them [regardless of the threshold](https://ucdp.uu.se/downloads/candidateged/ucdp-candidate-codebook1.5.pdf) and may recode them. It has not marked 21 of the records in Haiti as clear yet. In 4 of those the type of violence is still open, and in 2 the group named is only the most probable attacker.
- 38 of the 205 records in Haiti cover two to three months, 37 of them from reports by the UN office in Haiti (BINUH). They sit on the first day of their period, like the long fighting records, so 1 July 2025 alone holds 11 of them.
- 27 records in Haiti stay outside the replay: 10 of fighting between gangs and 17 of government fighting that UCDP has not assigned to a conflict yet. They hold 153 deaths.
- The Haiti replay opens on 29 February 2024, but its UCDP records start on 6 March, the date of the UCDP episode threshold. Five records of fighting and one attack on civilians before that date stay outside.

Each record keeps the UCDP type in the pack, in a separate `attacks` list with the same columns as `rows` and the type last. It never comes from a headline. The `trend`, `mentions` and `types` arrays in the catalog count fighting only, so attacks on civilians do not change the escalation baseline or the sparklines.

To add a country, append `@` and its UCDP name to the conflict IDs in [theaters.tsv](../data/conflicts/theaters.tsv), for example `309,@Sudan`. Then run `python3 scripts/catalog.py` and raise the pack edition as described in [DEPLOYMENT.md](DEPLOYMENT.md). Ukraine is the one replay that also has a territorial key in the corner where this filter sits, so it needs a layout for both first.

## Historical maps

The [archive expansion plan](ARCHIVE-IMPORT.md) lists potential additions and their source coverage separately from the published replays.

Each event includes its references. The date for a battle or political decision follows its source's calendar. Local dates can differ across the international date line. The archive highlights milestones. Event counts measure selected records.

| Replay | Clock and coverage | References |
| --- | --- | --- |
| [World War I](../data/historical/ww1.ts) | 28 July 1914 to 11 November 1918. The clock stops at the Western Front armistice. Fighting in East Africa continued after that date. | [National WWI Museum](https://www.theworldwar.org/learn/about-wwi/key-dates) and [West Point atlases](https://dhc.westpoint.edu/atlases/) |
| [World War II](../data/historical/ww2.ts) | 1 September 1939 to 2 September 1945. The clock follows the invasion of Poland in Europe. The war between Japan and China had already begun. | [Holocaust Encyclopedia](https://encyclopedia.ushmm.org/content/en/article/world-war-ii-key-dates) and [West Point atlases](https://dhc.westpoint.edu/atlases/) |
| [Korean War](../data/historical/korea.ts) | 25 June 1950 to 27 July 1953. Earlier border fighting predates this clock. The armistice suspended hostilities. There is no peace treaty. | [Australian Department of Veterans’ Affairs](https://anzacportal.dva.gov.au/wars-and-missions/korean-war/strategic-map), [US National Archives](https://www.archives.gov/milestone-documents/armistice-agreement-restoration-south-korean-state), [Pusan perimeter](https://www.govinfo.gov/content/pkg/GOVPUB-D103-PURL-gpo64057/pdf/GOVPUB-D103-PURL-gpo64057.pdf#page=104) and [central front](https://www.govinfo.gov/content/pkg/GOVPUB-D103-PURL-gpo64057/pdf/GOVPUB-D103-PURL-gpo64057.pdf#page=348) |
| [Vietnam War](../data/historical/vietnam.ts) | 1 November 1955 to 30 April 1975. The advisory mission provides a reproducible US anchor. The US ground combat shortcut opens 8 March 1965. | [US commemoration program](https://www.vietnamwar50th.com/assets/1/7/When_Did_the_Vietnam_War_Start_for_the_United_States.pdf), [National Archives](https://www.archives.gov/exhibits/remembering-vietnam-online-exhibit-episodes-1-4), [Last Battles](https://www.govinfo.gov/content/pkg/GOVPUB-D114-PURL-gpo247397/pdf/GOVPUB-D114-PURL-gpo247397.pdf#page=60) and [The Final Collapse](https://www.govinfo.gov/content/pkg/GOVPUB-D114-PURL-gpo82049/pdf/GOVPUB-D114-PURL-gpo82049.pdf) |
| [Angolan Civil War](../data/historical/angola.ts) | 11 November 1975 to 4 April 2002. One clock covers both rounds of fighting from independence through the ceasefire signed in Luanda. The first map shows broad zones. Later maps cover only Huambo. | [South African History Online](https://sahistory.org.za/article/angolan-civil-war-1975-2002-timeline-events), [November 1975 briefing](https://www.fordlibrarymuseum.gov/sites/default/files/pdf_documents/library/document/0358/035800369.pdf#page=18), [March 1993](https://digitallibrary.un.org/record/197215/files/S_25840-EN.pdf#page=3), [November 1994](https://digitallibrary.un.org/record/165974/files/S_1994_1376-EN.pdf#page=3) and [Luena agreement](https://peacemaker.un.org/sites/default/files/document/files/2024/05/angola20luenaagreement28en29.pdf) |
| [Bosnian War](../data/historical/bosnia.ts) | 6 April 1992 to 14 December 1995. Fighting in Sarajevo and international recognition through the signing of the Dayton agreement. Violence had begun earlier elsewhere. The two dated fronts cover western Bosnia near Jajce. | [ICTY judgment](https://www.icty.org/x/cases/galic/tjug/en/gal-tj031205e.pdf#page=69), [Balkan Battlegrounds, map 51](https://commons.wikimedia.org/wiki/File:Western_Bosnia,_September-October_1995.jpg) and [Office of the High Representative](https://www.ohr.int/dayton-peace-agreement/) |

The two world wars use one shared clock, with a separate series of map observations on each front. Select **Sources** to open the corresponding atlas sheet, map or text. The 1914 and 1938 reference borders come from [André Ourednik and contributors](../public/maps/historical/NOTICE.md) under [GPL 3.0](../public/maps/historical/LICENSE.txt). They remain fixed as the front moves. Vietnam uses a Natural Earth mainland outline and an opening [military demarcation line](https://library.law.fsu.edu/Digital-Collections/LimitsinSeas/pdf/ibs019.pdf#page=7). At street scale, roads and terrain give present-day geographic context.

[Legacy map preparation](../scripts/legacy.py) generalizes documented positions by hand. Colored bands only identify which side of a front an area lies on. Their outer edges do not indicate a second front. Where the source maps areas of control, only the documented areas are filled. Blank space has no estimate. An observation can have an exclusive end date. No shapes are interpolated across gaps. The optional `tint` array shades a sector for display. Analysis should use `features` alone.

[The three new map series](../scripts/archive_maps.py) use the same dated bands and area reconstruction rules. Korea opens with the 38th parallel as a reference. Later maps near Taegu and Yanggu and both maps near Jajce expire at the end of their observation day. A gap in coverage leaves the map unshaded. In multi-front archive replays, event markers expire after 120 days. The timeline still covers every day and offers a jump to the next recorded milestone.

### Comparing two dates

Select **Compare maps** to hold the camera still while switching between two observations on the same front. The full replay shows each dated position on its own. Click the legend for both sources. A highlighted town and a regional inset locate the campaign. The town can lie outside the stripes. For example, at [Amiens](https://livewar.org/world-war-i-204?compare=amiens) the advance stopped short of the [rail junction](https://www.awm.gov.au/visit/exhibitions/1918/battles/michael).

- For 28 pairs of fronts, the [comparison script](../scripts/comparisons.py) clips both observations to common land, separates the two sides using reference points and checks them against the original bands. The stripes mark the main connected area on opposite sides of the two lines. A place or test point must fall inside that area. The pattern fades at the limits of shared coverage.
- For six Gulf War and Falklands / Malvinas pairs, stripes mark land assigned to one side on the earlier map and the other on the later map.
- [Huambo](https://livewar.org/angolan-civil-war-208?compare=huambo) compares the government withdrawal announced on 7 March 1993 with the return reported on 6 November 1994. The same city outline marks both observations. It covers the connected built-up core through 1992, adapted from [DLR World Settlement Footprint Evolution v1](https://geoservice.dlr.de/web/datasets/wsf_evo), © 2024 DLR, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The script fills holes, smooths edges and excludes separate settlements. The reports establish who held the city. Street positions and the surrounding province remain unresolved.
- Six Vietnamese maps from 1975 document only one side. Gray stripes on the first date show the area added on the next map. The earlier holder is unknown from those maps.
- [Caracas](https://livewar.org/usa-venezuela-201?compare=caracas) compares two times in the [US briefing](https://www.govinfo.gov/content/pkg/DCPD-202600003/html/DCPD-202600003.htm). Its event replay has no territorial boundary.

These are generalized reconstructions. The stripes describe the difference between observations. They cannot establish exact boundaries or the route or timing of a movement. A mismatch in theater or time between the two [comparison entries](../data/historical/replay) and the original observations disables that comparison.

[Place coordinates](../data/historical/places.json) include selected and rounded entries from the [GeoNames cities5000 gazetteer](https://download.geonames.org/export/dump/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Some names reflect historical usage. [Natural Earth](https://www.naturalearthdata.com/) supplies public domain land, river and country geometry. [Regional insets](../public/maps/historical/locators.json) also use the historical borders and follow the [dataset notice](../public/maps/historical/NOTICE.md).

To rebuild the display files from the repository root, edit the dated [notes and comparisons](../scripts/replay_notes.py) and run the following commands. The scripts cache Natural Earth files and the DLR reference tile under `work/geo`. The app uses the generated files directly. The original D1 and R2 observations stay unchanged.

```sh
python3 -m venv work/geopy
work/geopy/bin/python -m pip install geopandas==1.2.1 shapely==2.2.0 pandas==3.1.2 rasterio==1.5.2
work/geopy/bin/python scripts/archive_maps.py
work/geopy/bin/python scripts/comparisons.py
work/geopy/bin/python scripts/replay_insets.py
node scripts/relief.mjs --story
npx vitest run tests/archive.test.ts tests/comparisons.test.ts
npx playwright test comparisons.pw.ts
```

### Adding an archive pack

1. Give the campaign a permanent slug in [routes](../shared/routes.ts) and an entry in the [reviewed import register](../data/historical/imports.ts). Include each matching closed source period key. List its source, date convention, parties, theater bounds and shortcuts.
2. Add dated events to a separate file in [data/historical](../data/historical). Include the original source URLs and precision. Leave unresolved positions empty. Register the pack in [campaigns](../data/historical/campaigns.ts).
3. For mapped campaigns, add a dated series in [public/territory](../public/territory) and register the ID in [shared/territory](../shared/territory.ts). Keep a unique date and theater pair. Set an end date where a later map would otherwise imply continuous coverage. New period maps need a corresponding reference outline in the map layer.
4. Add place coordinates, a locator and context for each dated map. Create a comparison only where two observations support it. Rebuild and test as described above.
5. For a new campaign or changed source observations, bump the dataset edition in [storage](../worker/storage.ts), run `npm run verify`, check the replay visually and inspect the sources for each newly mapped stage. The Worker writes the new pack to R2 and its frame index to D1 on the next scheduled run.

## Wall of days

[Every day since 1914](https://livewar.org/archive/days) counts the days without a war on record from 1 January 1914 to 31 December 2025. The answer is 0 of 40,908. The page lists every war on record for the chosen day and shows what is left when one of them is not counted. Without the Chinese Civil War, the 110 days from 15 June to 2 October 1935 have no war in these records. No other single war opens a gap.

With certain days alone, two more wars stand by themselves for a while: the Second Sino-Japanese War for 60 days, from 1 April to 30 May 1939, and the Mau Mau Uprising for 164 days, from 21 July to 31 December 1954. Without one of them, those days turn uncertain on the page, not blue.

A war is here once it reached 1,000 battle deaths in a year. A day of war is any day between its first and its last, with or without fighting. A day with no war here is not a day of peace.

UCDP's [event file](https://ucdp.uu.se/downloads/), which is not in this repository, shows how much that rule matters. From 1989 to 2025, 12,908 of 13,514 days have at least one death with an exact date (`date_prec = 1`, `best` of 1 or more) in a war this page counts that day. The other 606 days, most of them before 2002, have no such record. They count here because a war had not ended.

### Which dates count

- **1914 to 1945.** The [early register](../data/days/early.ts) has 28 wars. Each opening and closing date links to a public source, mostly the Library of Congress country studies and the US Office of the Historian. The register is a selection from the [103 candidates](archive-1914-1945.csv), so days before 1946 can have more wars than the page lists. That cannot break the zero. It can break the claim about 1935. The candidate list has three wars with 1935 among their years, and all three are in the register. The register gives no death counts. Its wars are on that list, whose bar is [1,000 battle deaths in twelve months](https://correlatesofwar.org/wp-content/uploads/COW-Website-Typology-of-war.pdf).
- **Sources that disagree.** The 110 days begin when the Chaco War stops. The [peace treaty](https://history.state.gov/historicaldocuments/frus1938v05/d153) puts the suspension of fire on 14 June 1935, and the page follows it. The [country study](https://countrystudies.us/paraguay/15.htm) cited for the opening of the same war says it continued until July 1935. With that month the gap would have 63 certain days. The source for the Central Asian revolt names no opening year, so the register uses 1921, the first year it describes.
- **1946 to 2025.** The [UCDP inventory](archive-episodes.csv) supplies the 178 periods that reached 1,000 battle deaths in at least one calendar year. Only those years count, so many wars start or stop on 1 January. The first day is the date of the 25th death. Unlike the register, this half leaves out the quiet years inside a war. It is stricter than the inventory, which keeps every year of a period.
- **From 1945 to 1946.** The Ukrainian and Lithuanian wars run on, for the years UCDP puts above the bar. The Chinese Civil War starts again with UCDP. The Indonesian National Revolution lasted until 1949, but stops here on 31 December 1945 because UCDP keeps it below the bar from 1946.
- **LiveWar pages.** World War I, World War II, Korea, Vietnam, the Gulf War and Bosnia use the clock of their replay. Angola opens with its replay and stops on 31 December 2001, the last year UCDP puts above the bar. An active conflict uses the opening date of its page only when its years on record start in the same year, such as Ukraine. The page on Colombia opens in 1964, but the years on record start in 1985.
- **Dates in doubt.** A source may give only a month or a year. Days that every reading of the date includes are certain. The others are uncertain and look faded. For the last day of a UCDP period, the day counts as certain only when the older UCDP termination file agrees with it or gives an earlier exact day. The zero holds with certain days alone. 15 wars have no certain day, such as the Sino-Indian War. Each has a single year above the bar.
- **One correction.** UCDP dates the opening of the 1974 Cyprus war to 20 June. The page uses [20 July](https://countrystudies.us/cyprus/15.htm), the day of the Turkish landing.

The evidence is thinnest from January to November 1946. Until 19 November the certain days rest on two wars, the Lithuanian partisan war and the Ukrainian insurgency, because UCDP starts that year and its first exact dates come late. Their sources give only years, 1944 to 1952 and 1942 to 1949. Removing either one still leaves no gap. UCDP alone would leave those 323 days uncertain.

### Names

UCDP codes a place and two sides, never the name of a war. [The names](../data/days/names.ts) and the short descriptions of the sides are LiveWar's. In a war with three or more counted years, a side also names the states whose troops UCDP records there in at least half of them. Korea, Vietnam, Angola, Bosnia, Gaza and Ukraine keep the parties of their LiveWar page. A place with a well-known war has that name, so "Kenya" is the Mau Mau Uprising. Elsewhere the name says what the fighting was, such as "1948 coup in Yemen". 18 entries join two or more UCDP periods of the same war. **Sources** on the page gives the coded place beside every name.

### One war per day

The wall has room for one war per day, while a day has 6.4 on average and 16 on 1 January 1988. A war keeps the wall until it ends. Then the one with the most days ahead takes over. The world wars keep all their days. This rule chooses a color and says nothing about which war was worse. The full list for the day is beside the wall.

### What is left out

- Wars below the bar. The Falklands / Malvinas War has a replay and is not here.
- After 1945, fighting between groups with no government on either side, and one-sided killing of civilians. UCDP counts both in other datasets.
- Everything after 31 December 2025, where the annual UCDP release stops.

### Terms

- UCDP says that ["All datasets are free of charge and licensed under CC BY 4.0"](https://ucdp.uu.se/downloads/). The credits are in [Expanding the archive](ARCHIVE-IMPORT.md#data-credits).
- The Correlates of War project publishes exact war dates for 1914 to 1945. Its [terms](https://correlatesofwar.org/data-sets/) say: "Users agree not to distribute the dataset to any third party without written permission of the COW director and data host. Users agree to ask permission for any dissemination, posting, or other use of the data that is not covered by the above restrictions." This repository records no such permission, so no Correlates of War day date is stored in the register or shown on the page.

### Changing the records

Edit [early.ts](../data/days/early.ts) or [names.ts](../data/days/names.ts), then rebuild [wars.json](../data/days/wars.json). The build stops when a UCDP period is missing, repeated or has no name.

```sh
npx tsx scripts/days.ts
npx vitest run tests/days.test.ts
npx playwright test days.pw.ts
```

## Event records

[Uppsala Conflict Data Program](https://ucdp.uu.se/downloads/) GED and UCDP/PRIO Armed Conflict Dataset 26.1, with provisional UCDP Candidate records for January–November 2026. Data licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The [builder](../scripts/catalog.py) groups conflicts, codes event labels, rounds locations to a quarter degree and compresses records. No endorsement is implied. Cite the applicable release and publications when reusing the files under public/history.

- Sundberg, Ralph and Erik Melander (2013). Introducing the UCDP Georeferenced Event Dataset. Journal of Peace Research 50(4).
- Hegre, Håvard, Mihai Croicu, Kristine Eck and Stina Högbladh (2020). Introducing the UCDP Candidate Events Dataset. Research & Politics.
- Gleditsch, Nils Petter, Peter Wallensteen, Mikael Eriksson, Margareta Sollenberg and Håvard Strand (2002). Armed Conflict 1946–2001. A New Dataset. Journal of Peace Research 39(5).
- Davies, Shawn, Therése Pettersson and Magnus Öberg (2026). [Organized violence 1989–2025, and violent political protests](https://doi.org/10.1093/jopres/xjag046). Journal of Peace Research.

### Models named in a report

A news record keeps its event type. The map uses a neutral pin for reports that match warning or denial phrases, such as “braces for a missile strike” or “no rocket fire.” These language checks are heuristic. A model illustrates the wording of a report and carries no independent verification. For other reports, [the rule](../shared/models.ts) checks the event type and words in the title or summary in this order.

| Model | Event types | Words |
|---|---|---|
| Humanitarian convoy | humanitarian | convoy, aid trucks |
| Submarine | naval activity | submarine |
| Air defence | airstrike, drone, base | air defence, surface-to-air, anti-aircraft, intercept |
| Fortification | troop movement, change of control, fighting, base | trench, fortification, bunker, defensive line, dragon's teeth |
| Rocket launcher | shelling, airstrike | rocket launcher, multiple rocket, MLRS, HIMARS, Grad, rocket fire or salvo |
| Missile | airstrike | missile |
| Smoke | airstrike, shelling, drone | smoke, blaze, on fire, burning |

The first match wins, so a named weapon is drawn before the smoke it leaves. Datasets, archive packs and simulations are never reread: their labels are generic or their model is chosen by hand. The words are English, so a record whose title stays untranslated keeps the generic model. A humanitarian convoy is drawn without a red cross, red crescent or United Nations emblem, which are protected.

## Territory and cartography

[VIINA 2.0](https://github.com/zhukovyuri/VIINA) by Yuri Zhukov and Natalie Ayers (2023) provides dated estimates of territorial control in Ukraine. The independent [derived database](../public/territory/ukraine.json) is available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Cells are grouped, generalized and sampled by [the build script](../scripts/viina.py). Unobserved intervals hold the prior frame. Estimates imply no legal determination or recognition of a boundary.

Earth imagery combines NASA Earth Observatory Blue Marble Next Generation (July 2004) and Black Marble (2016). [Image sources and reprojection](../scripts/tiles.mjs). Boundaries and city data use [Natural Earth](https://www.naturalearthdata.com/), public domain. Regional shaded relief uses [Mapzen terrain tiles](https://registry.opendata.aws/terrain-tiles/). See [full provider credits](../public/licenses/terrain.md). Elevations, light patterns and city positions are visual context.

Modern street detail uses [OpenFreeMap](https://openfreemap.org/), [© OpenMapTiles](https://openmaptiles.org/) and [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Browsers request visible vector tiles directly from OpenFreeMap when zoomed into a region. Present-day streets provide orientation only. An event marker represents a reported area even at block-level zoom.

[Inter](../public/fonts/OFL.txt) is under the SIL Open Font License. [Flag icons](../public/licenses/flag-icons.txt) retain their MIT license. See [Geowatch notices](../public/licenses/Geowatch-NOTICE.txt) and [Apache 2.0](../public/licenses/geowatch-Apache-2.0.txt) for sibling project assets. The military models and sprite sheets are generated from the Blender sources in this project.

## News

[The source registry](../worker/ingestion/sources.ts) identifies original feeds, languages and publisher perspectives. A perspective label describes the outlet. It does not imply the outlet speaks for every party. Feed headlines remain attributable to their publishers. R2 holds normalized records and source links. Full articles and private subscription addresses are excluded from those snapshots.

News appears in English. A [per-headline check](../worker/translation/language.ts) catches mixed-language feeds. The Worker sends only the headline to [Cloudflare Workers AI](https://developers.cloudflare.com/workers-ai/models/gemma-4-26b-a4b-it/) for translation and validates the reply before saving it in D1. It checks numbers, questions, denials, script and formatting. Names and wording can still be mistranslated. Links open the original report.

The [display layer](../worker/translation/display.ts) applies English text after matching and attribution. Live updates, replay, evidence pages, search-indexable HTML and alert messages use the same cached edition. A missing translation leaves the event type or a brief English status while the job retries. Translation never supplies new corroboration.

The fast group runs once per minute. All RSS feeds are scheduled every five minutes. Publisher delays and errors appear under **Source coverage**. Revised editions keep the original publication time. A correction can retire a generated event and withdraw its eligibility for alerts.

The event panel shows the most relevant references first. **More reports** loads the rest of the linked coverage in batches of 20. The [claim judge](../worker/ingestion/judging.ts) groups publishers and shared attributions. A speaker or news agency may be quoted by many outlets. The independent account count is a conservative estimate based on available headline, byline and feed excerpts. The word “corroborated” refers to the matched event, not to every detail in an article.

The [briefing](../shared/briefing.ts) shows explicit counts and qualifiers such as “at least” when the [language rules](../shared/counts.ts) recognize them. Counts come from the original text. Unclear figures stay out of the totals. LiveWar never sums headlines into a casualty total.

**Reports** groups coverage of one attributed claim on the same UTC day. Different counts and speakers stay separate. **Editions** groups matching copies from one publisher family. National and regional headlines with small edits can share a row when the story slug, revision time, attribution and subject match. Filtering by perspective takes place before grouping. Expand any group for the full English headlines and original links.

The [indicator model](../worker/intelligence/predictions.ts) samples up to 100 distinct recent headlines from the previous seven days. The numbers add to 100 and describe relative scenario weights. Headlines with broken ties and failed talks are excluded from positive negotiation signals. Citations link to matching reports when available. Model-generated scenarios are labeled separately.

GDELT event exports are secondary signals. Their events appear on the map, but the kinetic part of the escalation index leaves them out. In a sample of 200 taken on 30 December 2026 and judged by one AI model, 19 were separate acts of combat, 56 repeated an event that press reports already count, 17 repeated another GDELT event, 95 were not combat and 13 could not be checked. The index can read low where press coverage is thin. ACLED access requires separately approved credentials and appropriate publication rights. Structured data does not independently confirm an underlying news article. Source checks, extracted events, and forecasts have separate timestamps.

## Brand credit

The [Tokens4Humanity](https://tokens4humanity.com/) wordmark in `public/tokens.webp` comes from the organization's Geowatch project. The software license does not grant rights to the wordmark.

## Country cards

The Countries tab of a monitored conflict shows facts collected once a day by the Worker and kept in D1. Each value shows its source and the date it was checked, and a source that fails keeps its last value and check date. The card withdraws an officeholder when Wikidata reports an unresolved name, a future or ended term, a death or a dissolved governing body. Zero values are treated as missing.

| Fact | Source | Terms |
| --- | --- | --- |
| Population | [World Bank](https://data.worldbank.org/indicator/SP.POP.TOTL) | [CC BY 4.0](https://datacatalog.worldbank.org/public-licenses#cc-by) |
| Military spending | [SIPRI, via World Bank](https://data.worldbank.org/indicator/MS.MIL.XPND.GD.ZS) | [SIPRI terms and conditions](https://www.sipri.org/about/terms-and-conditions) |
| Active personnel | [IISS, via World Bank](https://data.worldbank.org/indicator/MS.MIL.TOTL.P1) | Listed by the World Bank as CC BY 4.0 |
| Refugees and internally displaced | [UNHCR](https://www.unhcr.org/refugee-statistics/) | UNHCR terms. Palestine excludes refugees registered with UNRWA |
| Establishment, capital and head of state | [Wikidata](https://www.wikidata.org/) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |

Alliances and blocs come from the list described under Blocs, not from the daily collection. The Global Peace Index is not shown yet. [TaxDAQ](https://taxdaq.org) is linked where it has a country page.

## Forces

The comparison shows **Unavailable** when a country has no ranking for a measure or the data could not be loaded. Missing data gives no basis for a count of zero. If a scheduled source update fails, the last successful readings keep their original dates.

The Forces page ranks countries by three measures, each on its own: military spending, active personnel and nuclear warheads in stockpile. There is no overall score, because it would need weights nobody can source. The Worker collects the World Bank series for every country with the country card data, once a day, and keeps them in the same D1 table; World Bank regions and income groups are left out with the list in [shared/forces.ts](../shared/forces.ts). Each value keeps its own year, so a country whose latest figure is older shows that year next to its name.

| Measure | Source | Terms |
| --- | --- | --- |
| Military spending, US$ and share of GDP | [SIPRI, via World Bank](https://data.worldbank.org/indicator/MS.MIL.XPND.CD) | [SIPRI terms and conditions](https://www.sipri.org/about/terms-and-conditions) |
| Active personnel | [IISS, via World Bank](https://data.worldbank.org/indicator/MS.MIL.TOTL.P1) | Listed by the World Bank as CC BY 4.0. Includes paramilitary forces; the series stops in 2020 |
| Nuclear warheads | [Federation of American Scientists, via Our World in Data](https://ourworldindata.org/grapher/nuclear-warhead-stockpiles) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Estimates; stockpile only, not warheads awaiting dismantlement |

The World Bank does not carry SIPRI's flags for estimated values, so spending is not marked value by value. Personnel and warheads are estimates by their sources, and the page says so for the whole measure. Tanks, aircraft, ships and reserve personnel are left out: no open, official and current source covers every country.

## Blocs

Membership of the blocs on the map lives in [shared/blocs.ts](../shared/blocs.ts), with one official source and check date per bloc: the organisation's own page where it could be read (NATO, European Union, CSTO, ECOWAS, SCO, African Union), otherwise a government or United Nations page. These pages state the current members. Many joining and leaving years were compiled earlier from secondary sources and still need an official citation. A conflict is linked to a bloc only when a member is named as a party in the conflict's own party list, which the conflict panel shows; a flag alone does not count. Blocs appear on the Active and Forces pages with current members, and in the Archive for a chosen date with that year's members. On Forces a bloc filters the ranking to its members and only outlines them on the globe. India's 2026 BRICS presidency also lists Saudi Arabia, which is left out until a second source confirms it. Membership is not yet refreshed automatically.

### Blocs in the Archive

With a date chosen on the era bar (`/archive?date=1955-06-01&blocs=nato`), the chosen blocs show the members of that year. The rules:

- A member counts from the year it joined to the year before it left. Published changes from the daily check count too.
- A bloc shows nobody before its founding year. That is the first year on its list, except for the African Union (2002, from [its own overview](https://au.int/en/overview)), the Arab League (1945, from [the EEAS page](https://www.eeas.europa.eu/eeas/league-arab-states-las-and-eu_en)) and the G20 (1999, from the [IMF](https://www.imf.org/external/np/exr/facts/groups.htm)).
- A member with no recorded joining year is never assumed for a past year. It is outlined with dashes and counted apart as "undated". This covers most of the Arab League, the G20, the OAS and ECOWAS, and Australia in the Quad.
- African Union years come from the member table on its own page. Before 2002 they are the years of joining the Organisation of African Unity.
- The map uses today's borders, so a state that no longer exists, such as the USSR, is not drawn.
- The list records one spell per membership, so a member that left and later came back is shown as a member throughout. In OPEC this affects Gabon and Ecuador.
- Archive links without a date ignore blocs.

### Bloc card

On Active, a bloc opens as a card in the side panel (`/?blocs=brics&card=brics`). It shows:

- The members.
- The bloc's share of world population, GDP and military spending.
- Membership changes by year.
- The monitored conflicts in which a member is a party.

The shares add up each member's latest World Bank value and divide the sum by the World Bank's world total for the same series: `SP.POP.TOTL`, `NY.GDP.MKTP.CD`, and `MS.MIL.XPND.CD` from SIPRI. The daily country job stores the world total under the code `world`, and `GET /api/world` serves it with the member values. The card names any member with no value, or with a value older than the world total's year.

Resources and influence are counted the same way:

- **Oil, gas and coal production**, in terawatt-hours, from the Energy Institute's Statistical Review and the EIA as republished by [Our World in Data](https://ourworldindata.org/fossil-fuels). The world total is that series' own World row. Some countries lag a year, and the card says so.
- **Exports of goods and services** (`NE.EXP.GNFS.CD`), trade between members included.
- **Exports of major arms** (`MS.MIL.XPRT.KD`, SIPRI trend-indicator values, which measure volume and are not prices). Only figures from the same year as the world total are added.
- **Nuclear warheads**: the FAS estimates. The world total is the sum of the nine states that have any.
- **Permanent seats on the UN Security Council**: the five named by the [UN](https://main.un.org/securitycouncil/en/content/current-members).

A member absent from the production, arms or warhead series is counted as zero there; in the other series it is named as having no data. Minerals, reserves and voting shares in financial institutions are not in the card.

Membership changes come from the years on the membership list, so they carry the same caveat as those years. Members listed without a year are left out of the changes.

The card shows only direct participation, by the rule above. Support such as arms or funding is not in the card yet.

### Daily membership check

Once a day a queue job (`kind: 'blocs'`) compares each list with two sources:

- **The official page the bloc already cites.** The job reads the page and finds the country names on it. PDFs and pages that refuse automated requests cannot be read; OPEC, the OAS, the Alliance of Sahel States and the Quad are in that case today.
- **Wikidata**, only to cross-check: the "member of" statements (P463) of each country, with their start (P580) and end (P582) dates. The bloc items are listed in `shared/membership.ts`.

The rule:

- **Join.** Wikidata lists a current member that is not on our list. The official page must also name the country. The page alone never adds a member, because pages also name partners, observers and summit hosts.
- **Departure.** Wikidata gives the member an end date, and the official page is a full list that leaves it out. A page counts as a full list only if it names at least 80% of the current members. A member simply missing from Wikidata is not a departure.
- **Publication.** A change is published when both sources agree on two checks at least a day apart, so a Wikidata edit reverted within a day is never published.
- **Pending.** A change backed by one source stays pending. This includes a full official list that leaves out a member Wikidata still lists. A pending change is shown on the card as pending and is never applied.

Changes are stored in `bloc_changes` with the year, the sources, when they were first found and when both sources first agreed. Rows are never deleted: a published change stays even if a source later drops it. A pending change that the latest check no longer reports is hidden. `GET /api/blocs` serves the published changes, the pending ones from the latest check, and when each bloc was checked. The site applies published changes to the lists in `shared/blocs.ts` when they arrive, so the map, the card, the Forces page and the country panel count the same members. The lists in the code remain the reviewed baseline: a published change should later be written into them, with its source.

Country shapes in [countries.geojson](../public/maps/countries.geojson) are [Natural Earth](https://www.naturalearthdata.com/) 1:50m, public domain, built with [countries-map.mjs](../scripts/countries-map.mjs). Borders follow that dataset and are not a statement on any territorial claim.
