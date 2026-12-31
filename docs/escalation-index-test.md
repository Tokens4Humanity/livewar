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
