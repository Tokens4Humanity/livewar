# Testing the archive part of the escalation index

## Summary

- **In use.** The archive part of the index averages the log of the deaths recorded in fighting over six calendar months. Each month counts half as much as the month after it.
- **Result.** From January 2025 to November 2026 the order it gives has a mean rank correlation of 0.849 with the deaths of the next month. The former formula has 0.792.
- **Not a blind test.** The rule was chosen after these months had been seen. The months from December 2026 will judge it, by a [rule written before them](#how-new-months-will-judge-the-rule).
- **Not tested.** The part that reads the news. It is about three quarters of a live score when news coverage is full.
- **What it does not do.** It does not see sudden rises coming, and it does not follow the rises and falls of one conflict better than the former formula did. A low or falling score does not mean that people are safe: after most falls of 5 points or more, deaths rose.

The rest of this file is the plan, the first run, what changed after it, and the results in full.

# Plan

The plan was written and committed on 31 December 2026, before the test ran with the project's own code.
Results are added below it in later commits, and the plan itself stays as it is.
Only the wording of one sentence, the first under "Question", changed later.
Three points in it did not hold and are corrected under [Corrections after review](#corrections-after-review).

## Not a blind test

Two earlier rebuilds of the same formula, made outside this repository, already looked at these months.
They covered 36 conflicts at 46 month starts from January 2023 to October 2026, and compared each order with the deaths of the next 30 days.

| Order given by | Mean monthly rank correlation, two rebuilds |
| --- | --- |
| Current formula | 0.784 and 0.788 |
| Current formula without the points for a rise | 0.814 and 0.818 |
| Deaths of the last 30 days | 0.829 and 0.833 |
| Six-month average of the log of deaths, each month counting 0.6 of the next | 0.861 and 0.861 |

Whoever wrote this plan had read those figures.
The run below repeats them with the project's code, so agreement shows that the rebuilds were right and says little that is new.
The only blind test is the future, and the last section of the plan prepares it.

## Question

The function `baseline()` in [escalation.ts](../worker/intelligence/escalation.ts) gives the archive part of the index.
It scores a conflict from UCDP records alone: event counts of the last 30 days against the 30 before, and the same for the number of sources.
`measure()` then blends that score with three days of news.

Does the order that `baseline()` gives to the conflicts match the order of deaths in the 30 days that follow?
Would a simpler rule match it better?

Only the archive part is tested.
The news part has no archive to test on.

## Input

- Public UCDP files: GED 26.1 for 2022 to 2025 and the Candidate releases for January to November 2026.
- The conflicts of [theaters.tsv](../data/conflicts/theaters.tsv), with the UCDP codes and start dates the catalog uses.
- Fighting only, as in the index: state-based and non-state violence. Attacks on civilians are left out of the scores and of the later deaths.
- Deaths are UCDP's best estimate, dated by the first day of the event.
- At each month start the script builds `trend`, `mentions` and monthly deaths from events dated before that day. A conflict enters 30 days after its start date.
- The input rebuilt for 1 December 2026 must equal the committed catalog for every conflict. If it does not, the script stops.

## Rules compared

1. **Current formula.** The real `baseline()`, imported.
2. **No points for a rise.** The same formula with the part for change set to zero.
3. **Last month.** Deaths of the last 30 days.
4. **Average of deaths.** The mean of six 30-day months, each month counting a fixed share of the month after it.
5. **Average of the log of deaths.** The same, on log(1 + deaths).

Shares from 0.3 to 0.9 in steps of 0.1 are tried for rules 4 and 5.
Months before a conflict began do not enter the average.

For the page, rules 4 and 5 become a score from 0 to 100 on a log scale with one constant, fixed here and not tuned.
A rate of 1,000 deaths a year, which is where UCDP begins to call a conflict a war, scores 55, where the level High begins.
On that scale Elevated (30) begins near 10 deaths a month and Critical (80) near 630.
Each rule is judged by the whole number a reader would see.

As a check on what is lost, the script also tries rule 4 or 5 for 64% of the score with today's source count for the other 36%.

## Measure

- **Main:** at each month start, the Spearman rank correlation between the score and the deaths of the next 30 days, across the conflicts. The result is the mean over months.
- **Levels:** for every pair of conflicts in the same month with different later deaths, whether the one with more deaths had the higher level. Two conflicts on the same level count as half. This punishes a rule that puts everything on one level.

Intervals are 95% bootstrap intervals over months, drawn in blocks of three because neighboring months share data.
A second interval draws conflicts instead of months.

## Periods

- **Choice:** the 24 month starts of 2023 and 2024. The share, and the choice between rules 4 and 5, come from here only.
- **Judgment:** the 23 month starts from January 2025 to November 2026.

Several settings will probably come out nearly equal.
Among those within 0.005 of the best, rule 4 comes before rule 5, because its result can be read as deaths a month, and the share closest to one half comes first, because it is the easiest to explain.

## What decides

`baseline()` changes only if all four hold in the judgment period:

1. The chosen average beats the current formula on the main measure, and the interval of the difference over months lies above zero.
2. The difference stays above zero without any single conflict, and without the four conflicts with most deaths together.
3. The chosen average does at least as well as last month's deaths. If it does not, last month's deaths takes its place and must pass 1 and 2.
4. The levels put pairs in the right order at least as often as today.

If any of these fails, the current formula stays and this test is all that is delivered.

## Other checks

These are reported whatever they show and do not decide.

- **As first published.** The same scores built from the monthly Candidate files as UCDP first published them, since later revisions can flatter every rule.
- **No hindsight in the list.** The catalog was chosen in 2026, so wars that ended earlier are missing. The script repeats the comparison on every UCDP conflict that had 25 deaths in the 12 months before each date.
- **One month later.** The archive is three to seven weeks old when it is read, so the scores are also compared with the deaths of days 31 to 60.
- **Rises.** When a score goes up by 5 points or more from one month to the next, how often do deaths then go up?
- **Sudden rises in deaths.** How each rule scores the conflicts whose deaths then multiply, because an average reacts more slowly.
- **The largest wars.** Every result again without the three and the four with most deaths.

## The blind test

On 31 December 2026 the scores of the chosen rule, of the formula in use before this test and of last month's deaths are saved for each monitored conflict, from data through 30 November.
UCDP usually publishes December around 21 January 2027.
The same script then compares the saved scores with the deaths of December 2026 and of each later month.
Whatever this test decides, that comparison is reported here.

# Result of the plan as written

First run, 31 December 2026, in commit `5711d7d`.
Its figures use the 30-day months of the plan. The section [Result](#result) has the corrected ones.
The rebuilt input equals the committed catalog for all 36 conflicts.
There are 1,533 conflict-months: 47 month starts with 27 to 36 conflicts in each.

In 2023 and 2024 every average of deaths came out between 0.859 and 0.868.
The plan's rule for near ties chose rule 4, the average of deaths, with a share of 0.6.

January 2025 to November 2026, 23 month starts:

| Order given by | Mean rank correlation | Minus the current formula, 95% interval over months |
| --- | --- | --- |
| Current formula | 0.787 | |
| No points for a rise | 0.810 | +0.023 (+0.013 to +0.032) |
| Last month | 0.816 | +0.029 (+0.017 to +0.042) |
| Average of deaths, share 0.6 | 0.820 | +0.033 (+0.009 to +0.057) |

The four conditions hold:

1. The gain is +0.033 and its interval over months is above zero. Drawing conflicts instead of months, the interval is wider and includes zero: -0.013 to +0.084.
2. Leaving out one conflict, the gain stays between +0.023 and +0.044. Without Ukraine, Sudan, Gaza and Mexico, which hold 76% of the deaths, it is +0.035 (+0.001 to +0.070).
3. It is 0.004 above last month's deaths, which is no real difference (-0.020 to +0.027).
4. The levels put 79.0% of pairs in order, against 77.8%.

One of the checks that do not decide went the other way.
On the UCDP conflicts chosen without hindsight, about 64 in each month, the average of deaths did worse than the current formula in the judgment period: 0.686 against 0.712, a difference of -0.025 (-0.062 to +0.010).

# Change to the plan

The first run passed its own conditions, and the rule it chose is still not good enough to use.
A plain average is ruled by its largest month.
The fighting between Iran and Israel in June 2025 left 1,218 deaths, and almost none followed.
The plain average still put that conflict at High on 1 October, and the average of the log put it at Low.
On conflicts chosen without hindsight, the plain average did worse than the formula it would replace.
New short wars will enter this site, so that check matters more than the plan assumed.

The plan preferred the plain average among near ties only because it is easier to read.
That preference is dropped.
Nothing else changes: the same choice period and the same rule for near ties now give the average of the log of deaths, with a share of 0.5.
It was already one of the plan's candidates, and the two earlier rebuilds had used the same average with a share of 0.6.

This was decided after seeing the judgment period, so the figures below are a description and not a confirmation.
Both averages are in the saved scores, and new months will judge them.

# Corrections after review

Two reviewers read this test on 31 December 2026, before anything was published.
Their findings changed the points below.
The choice was made again on 2023 and 2024 alone.

- **Calendar months instead of 30-day months.** UCDP dates many monthly totals to the 1st of the month: 59% of the deaths in Ukraine since July 2022, and 57% of those in Mexico. A 30-day month that ran from 2 to 31 October left out the 5,640 deaths in Ukraine dated 1 October, and showed 582. Every month of deaths here is now a calendar month, and so is the month that follows each date.
- **The first month of a conflict** counts only for the days the conflict lasted. Before, a war that began on the last day of a month was averaged with an almost empty month.
- **The share.** The averages again came out close to each other in 2023 and 2024, between 0.859 and 0.869. The rule in use stays the same, the average of the log with a share of 0.5. For the plain average, the plan's rule for near ties now gives a share of 0.5 instead of 0.6, so the tables below use 0.5.
- **What the index counts.** The plan says state-based and non-state violence. That is true only for Mexico and Ecuador. In the other entries, fighting between armed groups without a government is not counted.
- **No hindsight in the list.** The plan promised every UCDP conflict with 25 deaths, and the first run used state-based conflicts alone. Both versions are below.

# Result

January 2025 to November 2026, 23 month starts, against the deaths of the calendar month that follows.
The rebuilt input equals the committed catalog for all 36 conflicts, in 1,533 conflict-months.
"Former formula" is the one in use until 31 December 2026.

| Order given by | Mean rank correlation | Minus the former formula, 95% interval over months | Better in |
| --- | --- | --- | --- |
| Former formula | 0.792 | | |
| Usual size of each conflict since December 2021 | 0.792 | 0.000 (-0.033 to +0.034) | 11 of 23 |
| No points for a rise | 0.815 | +0.023 (+0.013 to +0.032) | 19 of 23 |
| Last month | 0.827 | +0.035 (+0.022 to +0.048) | 20 of 23 |
| Average of deaths, share 0.5 | 0.833 | +0.041 (+0.017 to +0.064) | 17 of 23 |
| **Average of the log of deaths, share 0.5** | **0.849** | **+0.057 (+0.039 to +0.076)** | **19 of 23** |

In 2023 and 2024, where the share was chosen, the former formula has 0.760 and the average of the log has 0.867.

**Most of each figure comes from which conflicts are usually large.**
The second row shows it: the mean of the log of all months since December 2021, which hardly changes from one month to the next.
It has 0.853 in 2023 and 2024, and 0.792 in 2025 and 2026, the same as the former formula.
The rule in use is above it by 0.014 (+0.001 to +0.030) in the first period and by 0.057 (+0.032 to +0.083) in the second.

The four conditions for the average of the log:

1. Its gain is above zero over months, and also when conflicts are drawn instead: +0.025 to +0.096.
2. Leaving out one conflict, the gain stays between +0.048 and +0.061. Without Ukraine, Sudan and Gaza, which hold 72% of the deaths, it is +0.059. Without Mexico as well (75%), it is +0.065 (+0.040 to +0.094), with 0.736 for the former formula and 0.801 for the average.
3. It is above last month's deaths by 0.022 (+0.008 to +0.038).
4. The levels put 80.1% of pairs in order, against 78.1%. The difference is 2.1 points (1.2 to 2.9).

The gain does not come from the largest wars.
They make every rule look better, by about 0.05.

## Do the levels separate conflicts?

Deaths of the next month, by the level at the start of the month, January 2025 to November 2026:

| Level | Former formula: conflict-months, median deaths, middle half | Average of the log: conflict-months, median deaths, middle half |
| --- | --- | --- |
| Critical | 115, 317 deaths (175 to 1,709) | 52, 1,966 deaths (661 to 6,232) |
| High | 253, 124 deaths (43 to 235) | 229, 189 deaths (124 to 300) |
| Elevated | 228, 17 deaths (6 to 33) | 291, 26 deaths (13 to 47) |
| Low | 212, 4 deaths (0 to 13) | 236, 4 deaths (0 to 10) |

The change has two sides:

- **Fewer conflicts at High that did not go on.** With the former formula, 60% of conflict-months at High went on at a rate of 1,000 deaths a year or more. With the average it is 87%.
- **More that went on below High.** 289 conflict-months went on at that rate. The former formula had 28 of them below High (10%), and the average has 39 (13%). Over all 47 months it is 66 against 73, of 534.

UCDP uses 1,000 deaths a year for state-based conflicts, one at a time.
This site borrows the number and applies it to all the fighting in an entry, which can join several conflicts.

Ukraine and Mexico were Critical in all 47 months under the former formula, because it stops counting at 230 events and 320 sources in 30 days.
With the average only Ukraine is.

## Does the score follow one conflict over time?

Not better than before.
This is the rank correlation between the scores of one conflict and the deaths of the month after each score, averaged over 34 conflicts:

| | Former formula | Average of the log | Difference, 95% interval over conflicts |
| --- | --- | --- | --- |
| January 2025 to November 2026 | 0.253 | 0.177 | -0.076 (-0.136 to -0.016), better in 10 |
| All 47 months | 0.308 | 0.306 | -0.002 (-0.057 to +0.049), better in 18 |

In the last two years the former formula did a little better here, and both figures are low.
The war with Iran is left out because it has 8 months, and Ukraine because its score never changes.
The score says how a conflict stands next to the others. It says little about where one conflict is going.

## Does a rise in the score say that deaths will rise?

No, with either rule, and a fall does not say that they will fall.
In the cases with at least 25 deaths in the month before and the month after together, January 2025 to November 2026, deaths then went up:

| | Former formula | Average of the log |
| --- | --- | --- |
| After a rise of 5 points or more | 89 of 213 (42%) | 30 of 119 (25%) |
| After a fall of 5 points or more | 114 of 196 (58%) | 65 of 81 (80%) |
| After neither | 87 of 162 (54%) | 195 of 371 (53%) |

A month with many deaths is more often followed by a month with fewer, and a quiet month by a worse one.
The former formula added up to 9 points for a rise, which is why it does better without them.
A change in this score describes what was recorded.
A low or falling score is not a sign of safety.

## Other checks

Mean rank correlation. The last column is the average of the log minus the former formula.

| | Former formula | Last month | Average of deaths, 0.5 | Average of the log, 0.5 | Difference |
| --- | --- | --- | --- | --- | --- |
| Input as first published, 2023-2024 | 0.741 | 0.803 | 0.835 | 0.829 | +0.088 (+0.067 to +0.108) |
| Input as first published, 2025-2026 | 0.774 | 0.797 | 0.804 | 0.817 | +0.044 (+0.024 to +0.062) |
| Input and later deaths as first published, 2023-2024 | 0.764 | 0.828 | 0.867 | 0.863 | +0.099 (+0.083 to +0.117) |
| Input and later deaths as first published, 2025-2026 | 0.794 | 0.817 | 0.822 | 0.840 | +0.046 (+0.035 to +0.058) |
| Deaths of the month after next, 2025-2026 | 0.743 | 0.791 | 0.800 | 0.819 | +0.077 (+0.054 to +0.103) |
| The same, input as first published | 0.719 | 0.756 | 0.773 | 0.786 | +0.067 (+0.041 to +0.089) |
| State-based conflicts without hindsight, 2023-2024 | 0.683 | 0.714 | 0.735 | 0.767 | +0.084 (+0.067 to +0.102) |
| State-based conflicts without hindsight, 2025-2026 | 0.711 | 0.715 | 0.700 | 0.748 | +0.037 (+0.017 to +0.059) |
| The same with non-state violence by country, 2023-2024 | 0.682 | 0.687 | 0.698 | 0.745 | +0.063 (+0.049 to +0.076) |
| The same with non-state violence by country, 2025-2026 | 0.708 | 0.705 | 0.695 | 0.743 | +0.035 (+0.021 to +0.050) |

- **First-published figures.** The site always reads UCDP's monthly files, and the final file can count a conflict very differently. The rows with first-published figures on both sides are the closest to what new months will measure.
- **The delay.** UCDP publishes a month about three weeks after it ends. A reader sees the archive when it is three to seven weeks old, so the month after next, with the input as first published, is the closest to what a reader has.
- **Conflicts without hindsight.** There are about 58 state-based conflicts in each month of 2023 and 2024 and 64 in 2025 and 2026. With non-state violence there are 81 and 87.
- **Sudden rises.** No rule sees them coming. In 116 cases the deaths of the next month were at least three times those of the last. By those later deaths, the conflicts stood on average at place 70 of 100 in the monthly order. The former formula had them at 40, last month's deaths at 39 and the average at 45.
- **After a sudden rise.** In 79 cases the last month had at least three times the deaths of the months before. By the deaths that followed, they stood on average at place 54. The former formula had them at 63, last month's deaths at 70 and the average at 58.
- **Source counts.** Giving 36% of the score to the number of sources, as the former formula did, changes the average from 0.849 to 0.846. Nothing is lost without them.

## Limits

- Only the archive part was tested. It is about a quarter of a live score when news coverage is full and more than half when there is little. In the public readings of 31 December 2026 its share was 26% or 27% in 27 of 36 conflicts, 32% in Burkina Faso and 56% in Thailand. Nobody has tested the news part over time.
- The order of conflicts was tested, not the number of deaths to expect, and not the course of a single conflict.
- Deaths are not the only meaning of escalation. Displacement, hunger, attacks on civilians and threats are not in this measure.
- **Some fighting is left out.** Except in Mexico and Ecuador, fighting between armed groups without a government is not counted. From June to November 2026 UCDP recorded 1,364 deaths in such fighting in Colombia, 1,186 in Nigeria, 311 in South Sudan, 244 in Sudan, 238 in DR Congo, 163 in Burkina Faso, 110 in Ethiopia and 99 in Mali. With them the archive score of Colombia would be 70, High, instead of 10, Low.
- **One empty month weighs a lot.** A steady war with about 81 to 124 deaths a month falls from High straight to Low after one month without records. No conflict here did that in the 47 months.
- **A sudden first month weighs little.** A quiet conflict that jumps to 1,218 deaths in a month reads 45, Elevated.
- UCDP revises its figures and records some places better than others. A conflict with few reports can score low while people are dying.
- Neighboring months and the same 36 conflicts repeat, so there is less independent information here than 808 conflict-months suggest.

# Effect on the site

`baseline()` now returns the average of the log.
In all 1,533 conflict-months it gives exactly the score of the rule tested above.

`measure()` blends that score into two readings, kinetic activity and news velocity, with the same weights as before.
Until now the page showed the two after the blend, so a count of deaths would have appeared as "News velocity".
The page and the API now give both as the news alone gives them, and the archive has its own row, "UCDP baseline".
The live scores do not change with this.

The table has every conflict in the archive.
Deaths are in fighting, for the UCDP conflicts of each entry.
The live scores are the site's own readings of 31 December 2026 at 14:51 UTC, worked out again with each formula from the same news.
Changes of level are in bold.

| Conflict | Deaths by month, June to November 2026 | Archive score | Live score |
| --- | --- | --- | --- |
| Ukraine | 4,891 · 5,044 · 5,705 · 6,232 · 6,236 · 4,734 | 98 to 100, Critical | 87 to 87, Critical |
| Yemen | 42 · 239 · 1,466 · 3,088 · 1,558 · 898 | 99 to 87, Critical | 90 to 87, Critical |
| Sudan | 188 · 235 · 205 · 128 · 697 · 317 | 74 to 72, High | 83 to 82, Critical |
| Pakistan | 284 · 341 · 304 · 417 · 288 · 367 | **82 to 72, Critical to High** | 68 to 65, High |
| Nigeria | 234 · 238 · 609 · 162 · 659 · 206 | 72 to 70, High | 77 to 76, High |
| Somalia | 337 · 320 · 138 · 188 · 154 · 365 | 63 to 69, High | 44 to 45, Elevated |
| Ethiopia | 319 · 189 · 227 · 563 · 490 · 172 | 76 to 69, High | 77 to 75, High |
| Balochistan | 150 · 265 · 207 · 257 · 207 · 278 | 78 to 68, High | 77 to 74, High |
| Mexico | 229 · 223 · 200 · 245 · 247 · 172 | **92 to 66, Critical to High** | 61 to 55, High |
| Gaza | 126 · 175 · 102 · 130 · 147 · 156 | **85 to 62, Critical to High** | 64 to 58, High |
| Myanmar | 87 · 79 · 114 · 168 · 129 · 170 | 71 to 62, High | 52 to 50, Elevated |
| DR Congo | 96 · 89 · 64 · 59 · 165 · 130 | **83 to 59, Critical to High** | 63 to 57, High |
| Mali | 62 · 254 · 85 · 178 · 62 · 118 | **83 to 58, Critical to High** | 65 to 58, High |
| Burkina Faso | 270 · 172 · 117 · 24 · 29 · 126 | **84 to 53, Critical to Elevated** | **57 to 47, High to Elevated** |
| Ecuador | 25 · 38 · 85 · 61 · 93 · 61 | **67 to 52, High to Elevated** | 43 to 39, Elevated |
| Haiti | 3 · 9 · 0 · 13 · 50 · 142 | 48 to 49, Elevated | 39 to 40, Elevated |
| Syria | 17 · 24 · 13 · 32 · 36 · 26 | 52 to 42, Elevated | 62 to 59, High |
| Mozambique | 34 · 31 · 17 · 8 · 10 · 60 | 46 to 41, Elevated | 65 to 63, High |
| Cameroon | 33 · 29 · 15 · 17 · 26 · 21 | 42 to 39, Elevated | 52 to 52, Elevated |
| Niger | 214 · 59 · 27 · 61 · 19 · 13 | 43 to 38, Elevated | 44 to 43, Elevated |
| Iran, insurgencies in the south-east | 32 · 27 · 11 · 23 · 25 · 7 | 31 to 32, Elevated | 34 to 34, Elevated |
| South Sudan | 0 · 2 · 0 · 0 · 23 · 28 | **8 to 32, Low to Elevated** | 39 to 45, Elevated |
| Central African Republic | 28 · 2 · 9 · 4 · 10 · 9 | 19 to 28, Low | 44 to 47, Elevated |
| Lebanon | 300 · 21 · 25 · 40 · 4 · 5 | 23 to 27, Low | 55 to 56, High |
| Afghanistan | 2 · 9 · 32 · 71 · 8 · 3 | 25 to 26, Low | 43 to 43, Elevated |
| Iraq | 9 · 7 · 2 · 6 · 7 · 4 | 15 to 22, Low | 44 to 45, Elevated |
| Iran, war with Israel and the US | 12 · 68 · 4 · 22 · 0 · 5 | **38 to 20, Elevated to Low** | 67 to 62, High |
| Afghanistan-Pakistan border | 0 · 0 · 0 · 26 · 23 · 1 | 7 to 20, Low | 24 to 29, Low |
| Kenya | 0 · 16 · 0 · 0 · 0 · 16 | **43 to 19, Elevated to Low** | 38 to 31, Elevated |
| Philippines | 6 · 8 · 10 · 13 · 6 · 1 | 13 to 18, Low | 24 to 26, Low |
| Kashmir | 1 · 2 · 1 · 4 · 4 · 2 | 10 to 16, Low | 41 to 42, Elevated |
| West Papua | 4 · 6 · 6 · 11 · 8 · 0 | 0 to 13, Low | 20 to 25, Low |
| Thailand (Patani) | 6 · 6 · 4 · 5 · 6 · 0 | 0 to 11, Low | 15 to 21, Low |
| Colombia | 34 · 17 · 58 · 19 · 0 · 0 | 0 to 10, Low | 57 to 60, High |
| India, Maoist insurgency | 0 · 0 · 0 · 2 · 0 · 0 | 0 to 2, Low | 21 to 22, Low |
| Benin | 0 · 6 · 0 · 0 · 0 · 0 | 0 to 1, Low | 11 to 12, Low |

In the archive score ten conflicts change level, and in the live score one does.
Cuba keeps its score, because it has no archive.

- **Gaza, Mexico, DR Congo, Pakistan and Mali** had between 82 and 92 from the number of events and sources. UCDP recorded between 118 and 367 deaths in fighting there in the last month. That is a rate above 1,000 a year and far from the 630 a month where Critical begins. As everywhere in this index, attacks on civilians are not in that count.
- **Burkina Faso** goes from High to Elevated on the page. The entry counts 24 deaths in September, 29 in October and 126 in November. UCDP also recorded 145 deaths there in October in fighting between IS and JNIM, which the entry does not count although it names both groups. With all fighting between armed groups the archive score would be 59, High, instead of 53, and the live score 48 instead of 47.
- **Ecuador** averages 67 deaths a month with these weights, below the 83 where High begins.
- **South Sudan** goes up. Its last two months had two events and then one, with 23 and 28 deaths. The former formula scored the number of events and took points away for the fall.
- **Iran and Kenya** go down in the archive. The war with Iran has 5 recorded deaths since the end of September. Kenya had two months with 16 deaths and four with none.
- **Colombia, Thailand and West Papua** no longer fall to zero when the last month has no counted record. In Colombia UCDP recorded 298 deaths that month in fighting between armed groups, which the entry does not count.

# How new months will judge the rule

Written on 31 December 2026, before UCDP published December.

- **How long.** Six months, December 2026 to May 2027. UCDP should publish the last one around 21 June 2027. Until then nothing changes because of this test. One month cannot decide: with first-published figures, the monthly gain over the former formula had a mean of 0.046 and a standard deviation of 0.041 in 2025 and 2026, and the former formula was ahead in 3 of 23 months.
- **What is compared.** At each month start, scores from the monthly files of the months before it, against the deaths of that month. Both sides are as UCDP first published them. The conflicts and the four rules are those of the saved file below.
- **What brings another rule back.** If the former formula has the higher mean over the six months, it returns. If the plain average or last month's deaths has a higher mean than the rule in use, and is ahead of it in at least five of the six months, that one takes its place. Otherwise the rule stays.
- **What the past would have said.** Of the 42 overlapping runs of six months already seen, 36 keep the rule and 6 give its place to the plain average. The former formula never returns.

This command downloads the monthly files, prints the figures and says what the rule above decides.
Run it at the commit that added the saved scores, so that the conflicts and their codes stay the same:

```sh
git checkout "$(git log -1 --format=%h -- docs/escalation-scores-2026-12-31.json)"
npm ci
npx tsx scripts/escalation-test.ts --new 2027-05
```

## Scores saved for December

[escalation-scores-2026-12-31.json](escalation-scores-2026-12-31.json) holds, for 36 conflicts and from data through 30 November 2026, the scores of the average of the log, the plain average and the former formula, and the deaths of the last month.
Cuba is not in it, because the archive has no record of it.

When UCDP publishes December, around 21 January 2027, this command downloads the file and prints the four rank correlations:

```sh
npx tsx scripts/escalation-test.ts --score docs/escalation-scores-2026-12-31.json 2026-12
```

It also lists the conflicts without any record in that month, and the temporary codes (XXX) without one.
UCDP can replace a temporary code, and the conflict would then count as zero deaths.
Seven of the saved conflicts use such codes: Nigeria, Niger, Syria, Colombia, Iraq, Central African Republic and Mexico.

The same command on scores saved for 1 November and the deaths of November gives 0.878 for the average of the log, 0.888 for the plain average, 0.839 for the former formula and 0.911 for last month's deaths.
December can come out in the same order without saying anything against the rule.

# Repeat the comparison

Use Node 24.

```sh
npm ci
npx tsx scripts/escalation-test.ts
```

The first run downloads about 120 MB from UCDP into `work/ucdp`, and each run takes less than a minute.
`scripts/escalation-chart.mjs` draws the monthly figures.
The run stops if the rebuilt input differs from the committed catalog, or if the choice period no longer gives the rules named here.
Once the catalog moves past 30 November 2026 the figures will differ from these, so check out the commit above first.
