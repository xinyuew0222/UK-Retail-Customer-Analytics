# From First Order to Loyal Customer
## UK E-Commerce Retention, Customer Value & £10,000 Marketing Budget Allocation Strategy

**Project Type:** Independent Customer Analytics, Applied Statistics & Growth Strategy Case Study  
**Dataset:** UCI Online Retail II (UK-based non-store online retail transactions, Dec 2009 – Dec 2011; 1M+ transaction lines)  
**Target Decision:** Given a fixed **£10,000** quarterly marketing budget, which customer segments should be prioritized to maximize incremental profit — and how should the strategy be validated via an A/B experiment?

---

## Core Business Question

> **With a fixed £10,000 marketing budget, where should a UK online retailer allocate retention and reactivation spend to maximize incremental profit — while separating B2B wholesalers from individual retail consumers?**

---

## Directory Structure

```text
UK-Retail-Customer-Analytics/
├── 01_Research/            # Core business questions, 5-module analytical framework & definitions
├── 02_Sources/             # Official UCI dataset provenance, schema & data caveats
├── 03_Data/
│   ├── Raw/                # Raw downloaded dataset (ignored in git if oversized)
│   └── Processed/          # Audited, reproducible JSON/CSV exports for reporting & web dashboard
├── 04_Analysis/
│   ├── SQL/                # Reproducible SQL queries (DuckDB / SQLite) for cohort & RFM analysis
│   ├── Python/             # Cleaning, B2B/B2C segmentation, modeling & reproducible export scripts
│   └── Validation/         # Automated data reconciliation & test suite
├── 05_AB_Testing/          # Statistical power analysis, sample size & experiment design
├── 06_Report/              # English executive brief (PDF/Markdown) & structured web copy JSON
├── 07_Website/             # Interactive customer analytics dashboard & £10,000 budget simulator
├── requirements.txt
└── README.md
```

---

## Methodological & Integrity Standards
1. **Explicit Dataset Scope & Caveats:** The UCI Online Retail II dataset spans December 2009 – December 2011 and is used strictly as a rigorous methodological benchmark for transaction-level analytics, not as a proxy for 2026 UK e-commerce macro trends.
2. **B2B Wholesale Separation:** High-volume wholesale buyers are systematically identified and separated from individual B2C retail customers before estimating consumer retention and marketing ROI.
3. **Strict Separation of Historical Facts vs. Marketing Assumptions:** Historical transaction metrics (cohorts, repeat rates, order values) are kept strictly separate from forward-looking campaign lift and gross margin assumptions in the £10,000 budget simulator.
4. **Statistical Validation:** Recommended retention actions are paired with a formal A/B testing protocol (randomization unit, primary metric, guardrails, power analysis, and minimum detectable effect).
