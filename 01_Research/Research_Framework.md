# Research Framework — 5-Module Architecture
**Project:** From First Order to Loyal Customer: UK E-Commerce Retention, Customer Value & £10,000 Marketing Budget Allocation Strategy

| Module | English Title | Core Analytical Focus | Key Technical & Statistical Methods |
| :--- | :--- | :--- | :--- |
| **01** | **Data Audit & B2B Separation** | Transaction cleaning (cancellations, missing IDs, non-SKU charges) and transparent separation of B2B wholesale accounts from B2C retail buyers. | SQL/Python cleaning rules, distribution tail diagnostics, sensitivity check on B2B threshold |
| **02** | **Retention & Repeat Diagnosis** | First-to-second order conversion, inter-purchase time distribution, monthly acquisition cohorts, and first-order predictors of repeat buying. | Cohort retention matrix, Kaplan-Meier / empirical repeat timing, chi-square / logistic feature check |
| **03** | **Customer Value & Segmentation** | RFM + revenue Pareto concentration, segment unit economics, and tailored commercial playbooks per customer tier. | RFM scoring, Lorenz/Pareto share, segment KPI table |
| **04** | **£10,000 Budget & ROI Simulator** | Interactive capital allocation across segments under explicit assumptions (budget, incentive, lift, margin) with breakeven lift calculation. | Deterministic unit-economics model, breakeven sensitivity, strict fact vs. assumption separation |
| **05** | **A/B Testing & Validation Plan** | Formal statistical experiment design to validate causal lift before full rollout (sample size, MDE, duration, guardrails, novelty/cannibalization risks). | Two-proportion z-test power analysis, SRM check, guardrail framework |
| **Appendix** | **Methodology, SQL & Reproducibility** | UCI dataset provenance, exact cleaning filters, schema documentation, and reproducible Python/SQL scripts. | Automated validation suite & SHA-256 dataset fingerprint |

## Results and decision

The [executive brief](../06_Report/Executive_Brief.pdf) recommends a limited feasibility pilot. The low-frequency, large-basket group has the lowest modelled break-even lift, but the reachable pool falls short of a decisive experiment.

| Question | Evidence | Interpretation |
| --- | --- | --- |
| How much does the wholesale rule matter? | [Thresholds](../03_Data/Processed/sensitivity.csv) | The 1,000-unit screen removes 2.0% of accounts and 14.3% of gross sales. |
| When do buyers return? | [Cumulative repeats](../03_Data/Processed/cohorts.csv) and [monthly activity](../03_Data/Processed/monthly.csv) | 44.0% return by day 90 among eligible buyers. Monthly activity measures a different outcome. |
| Who drives value? | [Trailing-year segments](../03_Data/Processed/segments.csv) | Core buyers account for £4.48m of £5.80m in screened annual sales. |
| Which offer clears its costs? | [Scenario comparison](../03_Data/Processed/allocation.csv) | At 35% margin only the large-basket offer clears its threshold under assumed lifts. |
| Can a pilot establish lift? | [Power](../03_Data/Processed/power.csv) and [trial design](../05_AB_Testing/Experiment.md) | The pilot detects roughly 11.1 percentage points at 80% power. The planning effect is five points. |

See the [measurement definitions and reproduction instructions](../04_Analysis/README.md) for denominators, screening limitations and cost assumptions.
