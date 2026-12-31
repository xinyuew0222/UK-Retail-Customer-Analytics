# Research Questions — UK Retail Customer Analytics

## Master Business Question
**Given a constrained £10,000 marketing budget, which customer segments should a UK online retailer prioritize to maximize incremental contribution profit — and how should the intervention be tested before scaling?**

## Five Analytical Sub-Questions

1. **Data Hygiene & B2B/B2C Separation (Module 01):**
   - What share of transactions represent cancellations/returns, missing customer IDs, non-product adjustments (postage/manual/bank charges), or likely **B2B wholesale accounts**?
   - How dramatically do average order value (AOV), order frequency, and revenue concentration change once B2B wholesalers are separated from B2C retail customers?

2. **Repeat-Purchase & Cohort Retention Diagnosis (Module 02):**
   - What percentage of first-time B2C customers place a second order, and within how many days does the second purchase typically occur (median & 75th percentile inter-purchase interval)?
   - How do 30 / 60 / 90 / 180-day cohort retention curves vary by acquisition month (seasonality) and first-order basket characteristics?

3. **Customer Value & Profitability Segmentation (Module 03):**
   - Using RFM (Recency, Frequency, Monetary) and Pareto concentration, how much revenue is concentrated in the top 10%–20% of customers?
   - Which operational segments emerge cleanly (High-Frequency Core, High-Potential New Buyers, Low-Frequency High-AOV, At-Risk / Lapsed Regulars, and Separated B2B Wholesalers)?

4. **£10,000 Marketing Budget Allocation & ROI Simulation (Module 04):**
   - Under explicit, user-adjustable assumptions for voucher/incentive cost, incremental conversion lift, targetable audience size, and gross margin, which segment yields the highest incremental net profit and lowest breakeven lift?
   - What is the minimum incremental conversion lift required for each campaign to break even?

5. **Statistical Experiment Design (Module 05):**
   - Because historical observational data cannot prove causal lift, how should an A/B test be structured (randomization unit, primary KPI, guardrail metrics, significance level $\alpha = 0.05$, power $1-\beta = 0.80$, required sample size, and test duration) to validate the top-ranked campaign?
