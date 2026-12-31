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
