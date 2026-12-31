# Testing the archive part of the escalation index

This file is a plan first and a result second.
The plan was written and committed on 31 December 2026, before the test ran with the project's own code.
Results are added below it in later commits, and the plan itself stays as it is.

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

The archive part of the index is `baseline()` in [escalation.ts](../worker/intelligence/escalation.ts).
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

First run, 31 December 2026, with `npx tsx scripts/escalation-test.ts`.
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

# Result

January 2025 to November 2026, 23 month starts.
"Former formula" is the one in use until 31 December 2026.

| Order given by | Mean rank correlation | Minus the former formula, 95% interval over months | Better in |
| --- | --- | --- | --- |
| Former formula | 0.787 | | |
| No points for a rise | 0.810 | +0.023 (+0.013 to +0.032) | 19 of 23 |
| Last month | 0.816 | +0.029 (+0.017 to +0.042) | 18 of 23 |
| Average of deaths, share 0.6 | 0.820 | +0.033 (+0.009 to +0.057) | 16 of 23 |
| **Average of the log of deaths, share 0.5** | **0.845** | **+0.057 (+0.041 to +0.075)** | **20 of 23** |

In 2023 and 2024, where the share was chosen, the former formula had 0.760 and the average of the log had 0.867.

The four conditions for the average of the log:

1. Its gain is above zero over months, and also when conflicts are drawn instead: +0.027 to +0.095.
2. Leaving out one conflict, the gain stays between +0.049 and +0.063. Without Ukraine, Sudan and Gaza, which hold 72% of the deaths, it is +0.060. Without Mexico as well (76%), it is +0.065 (+0.042 to +0.091), with 0.730 for the former formula and 0.795 for the average.
3. It is above last month's deaths by 0.029 (+0.014 to +0.043).
4. The levels put 79.8% of pairs in order, against 77.8%. The difference is 2.0 points (1.3 to 2.7).

The result does not come from the largest wars.
They make every rule look better, by about 0.05.

## Do the levels separate conflicts?

Deaths of the next 30 days, by the level at the start of the month, January 2025 to November 2026:

| Level | Former formula: conflict-months, median deaths, middle half | Average of the log: conflict-months, median deaths, middle half |
| --- | --- | --- |
| Critical | 115, 306 deaths (172 to 1,693) | 51, 2,038 deaths (655 to 6,226) |
| High | 253, 124 deaths (41 to 231) | 229, 191 deaths (124 to 295) |
| Elevated | 228, 17 deaths (6 to 33) | 290, 25 deaths (13 to 46) |
| Low | 212, 4 deaths (0 to 13) | 238, 4 deaths (1 to 10) |

With the former formula, 60% of conflict-months at High went on at a rate of 1,000 deaths a year or more.
With the average it is 87%.
Ukraine and Mexico were Critical in all 47 months under the former formula, because it stops counting at 230 events and 320 sources in 30 days.
With the average only Ukraine is.

## Does a rise in the score say that deaths will rise?

No, with either rule.
In the months with at least 25 deaths around the date, January 2025 to November 2026, deaths then went up:

| | Former formula | Average of the log |
| --- | --- | --- |
| After a rise of 5 points or more | 95 of 212 (45%) | 34 of 118 (29%) |
| After a fall of 5 points or more | 115 of 192 (60%) | 67 of 82 (82%) |
| After neither | 92 of 160 (57%) | 201 of 364 (55%) |

A month with many deaths is more often followed by a month with fewer.
The former formula added up to 9 points for such a rise, which is why it does better without them.
A change in this score describes what was recorded. It is not a warning.

## Other checks

| Mean rank correlation | Former formula | Last month | Average of deaths, 0.6 | Average of the log, 0.5 | The last minus the former |
| --- | --- | --- | --- | --- | --- |
| Input as first published, 2023-2024 | 0.741 | 0.797 | 0.832 | 0.829 | +0.089 (+0.068 to +0.108) |
| Input as first published, 2025-2026 | 0.769 | 0.791 | 0.794 | 0.813 | +0.044 (+0.027 to +0.061) |
| Chosen without hindsight, 2023-2024 | 0.684 | 0.715 | 0.731 | 0.769 | +0.085 (+0.069 to +0.102) |
| Chosen without hindsight, 2025-2026 | 0.712 | 0.715 | 0.686 | 0.746 | +0.034 (+0.014 to +0.056) |
| Deaths of days 31 to 60, 2025-2026 | 0.745 | 0.788 | 0.797 | 0.822 | +0.077 (+0.051 to +0.108) |

- **Sudden rises.** No rule sees them coming. In 133 cases deaths in the next 30 days were at least three times those of the last 30. Those conflicts then stood at place 74 of 100 in the monthly order. The former formula had them at 47, last month's deaths at 46 and the average at 52.
- **After a sudden rise.** In 73 cases the last 30 days had at least three times the deaths of the months before. Most fell back, to place 51. The former formula had them at 61, last month's deaths at 69 and the average at 55.
- **Source counts.** Giving 36% of the score to the number of sources, as the former formula did, lowers the average from 0.845 to 0.840. Nothing is lost without them.

## Limits

- Only the archive part was tested. It is about a third of a live score when news coverage is full, and up to about three quarters when there is little. Nobody has tested the news part over time.
- The order of conflicts was tested, not the number of deaths to expect.
- Deaths are not the only meaning of escalation. Displacement, hunger, attacks on civilians and threats are not in this measure.
- UCDP revises its figures and records some places better than others. A conflict with few reports can score low while people are dying.
- Neighboring months and the same 36 conflicts repeat, so there is less independent information here than 808 conflict-months suggest.

# Scores saved for the blind test

[escalation-scores-2026-12-31.json](escalation-scores-2026-12-31.json) holds, for 36 conflicts and from data through 30 November 2026, the scores of the average of the log, the plain average and the former formula, and the deaths of the last 30 days.
Cuba is not in it, because the archive has no record of it.

When UCDP publishes December, around 21 January 2027, this command downloads the file and prints the four rank correlations:

```sh
npx tsx scripts/escalation-test.ts --score docs/escalation-scores-2026-12-31.json 2026-12
```

For later months, change the last word to `2027-01`, `2027-02` and so on.
One month says little: the 95% interval of the gain above comes from 23.
The same command on scores saved for 1 November and the deaths of November gives the figures of that month in the comparison.

# Repeat the comparison

```sh
npx tsx scripts/escalation-test.ts
```

The first run downloads about 120 MB from UCDP into `work/ucdp`, and each run takes about 15 seconds.
It stops if the rebuilt input differs from the committed catalog, or if the choice period no longer gives the rules named here.
