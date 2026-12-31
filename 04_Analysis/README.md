# UK customer analytics

[Decision brief](../06_Report/Executive_Brief.pdf) · [Aggregate data](../03_Data/Processed/analytics.json) · [Experiment](../05_AB_Testing/Experiment.md)

## Reproduce the published case

Run from the project root in a fresh Python 3.14 environment. The analysis requirements include the Excel reader, PDF writer and validation tools. The first build downloads the [source](../02_Sources/Source_Notes.md) if absent. Allow memory for both worksheets.

```sh
python -m pip install -r 04_Analysis/requirements.txt
python 04_Analysis/Python/build.py
python 04_Analysis/Python/brief.py
python 04_Analysis/Validation/check.py
shasum -a 256 -c 03_Data/Processed/SHA256SUMS
```

The last two commands also work against the published files without downloading transactions. The verification script checks the published case. The separate --seal option writes a new manifest only after numerical and content checks. To explore alternative assumptions, change scenarios.json in a separate working copy and run build.py alone. The editorial brief and published fingerprints refer to the fixed reference case.

## Measurement and files

Each analytics.json array has a CSV of the same name. Assumptions are a separate object. Rates and lifts are fractions, amounts are GBP, dates use the source calendar and null denotes an unavailable estimate. No account identifiers are exported.

- **audit** assigns one reason per input line in SQL priority order. Keep the second sheet in the overlap. Omit the incomplete 9 December 2011. Scope to United Kingdom, remove cancellations and nonpositive quantities, require ID, accept five digits with optional letter suffix and require positive price. This removes postage, manual charges, vouchers and adjustments but may discard atypical product codes. Retain repeated lines within each sheet because invoice lines have no unique key. **overlap** independently counts potentially coincident flags across all markets after resolving sheet coverage.
- **tail** describes first-day units. The 95th and 99th percentiles are 666 and 1,500. The round 1,000 threshold between them isolates bulk purchasing without selecting on future repeat behaviour. **sensitivity** excludes accounts at or above each cap, with zero retaining all. Frequency counts invoices per ID, AOV is gross sales per invoice and top shares round group size up. From all to screened accounts, frequency falls from 6.25 to 6.07 and top-fifth share from 75.6% to 73.1%. No business labels exist. Large later orders can remain. Credits are excluded without matching to originals, so sales and modelled returns can be overstated.
- **repeat**, **cohorts** and **baskets** count a second distinct purchase date by each horizon, grouped by first observed month or first-day spend. Eligibility requires that many full days by 8 December 2011. Partial cohorts use eligible members only. Estimates have different denominators and Wilson 95% intervals. **monthly** measures activity in each calendar month for the original cohort, including returns after skipped months. Complete months only, M0 equals one. **timing** is conditional on repeat, with a common 180-day window as a sensitivity. **robustness** drops early entry cohorts to examine left truncation.
- **association** gives one exploratory Pearson 3-by-2 test of first-day spend band versus repeat by day 90. The scientific p-value is stored as text to preserve precision. Each eligible ID contributes once. Independence across accounts is assumed. Shared seasonal shocks, account duplication and unobserved tenure can distort inference. The intervals and test do not account for these dependencies.
- **segments** uses the trailing 365 days ending 8 December 2011. R is days since last purchase, F counts active purchase dates and M sums gross sales. Scores use ordered business cutoffs. Wholesale takes precedence. Core needs F at least three and R at most 90. At risk needs F at least two and R above 90. New means first seen in the last 30 days with one purchase day. Large basket takes remaining buyers with at most two purchase days and AOV at least £300. Other includes the remainder. **reconciliation** gives active totals including wholesale.
- **baseline** applies identical rules at 9 September 2011 before observing the next 90 days. For four campaign audiences, p0 is the fraction returning and returning_basket is mean spend on the first returning day among returners. This seasonal proxy assumes the same response value for marginal orders. It does not measure incremental value. The large-basket segment can include dormant buyers with one order. Check returns, reach and margin against live records.

## Quarterly allocation

In **allocation**, for absolute lift d, basket A, margin m, contact cost c and voucher v, expected cost per contact is c + (p0 + d)v. Incremental contribution is dAm less that cost. ROI divides this gain by expected cost. Break-even lift is (c + p0 v)/(Am - v). With nonpositive denominator or a required lift above 1 - p0, no profitable feasible lift exists. Margin must cover variable product, fulfilment and return costs before the voucher. No further purchases or fixed costs are valued.

Use positive costs in pennies, valid conversion probabilities and a reachable fraction between zero and one. Reach rounds down. Reserve c + v for each offer, including possible organic redemptions. Equal maximum costs and disjoint audiences make descending positive unit gain optimal for this linear model. Remaining funds are cumulative after each row. Zero contacts means hold back spend. Half lift halves each assumed effect. Thin and high margin replace the margin with 25% and 45%. These are stress tests, with no assigned probabilities. **power** uses the leading campaign, equal allocation and an assumed weekly intake. See the experiment for the separate pilot decision.
