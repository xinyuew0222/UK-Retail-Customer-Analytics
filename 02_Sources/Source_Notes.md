# Primary Data Source Notes

- **Dataset Name:** Online Retail II (UCI Machine Learning Repository, Dataset ID 502)
- **Official URL:** https://archive.ics.uci.edu/dataset/502/online+retail+ii
- **Time Horizon:** 1 December 2009 – 9 December 2011 (two annual worksheets: `Year 2009-2010` and `Year 2010-2011`)
- **Entity Profile:** UK-based and registered non-store online retail business selling unique all-occasion giftware; many customers are wholesalers.
- **Currency:** British Pounds Sterling (GBP / £)

## Mandatory Disclosure Caveats
1. **Historical Period:** Data reflects 2009–2011 UK online retail transactions and must be framed as a transaction-level analytical case study rather than current 2026 market conditions.
2. **Wholesale Mix:** Raw customer totals include B2B wholesale buyers alongside individual retail shoppers; explicit B2B separation rules must be documented and sensitivity-tested.
3. **No Causal Experiment Data:** The dataset is purely observational; any marketing lift figures in Module 04 are explicit scenario assumptions requiring validation via the Module 05 A/B test.

## Release provenance

Chen, D. (2012). [Online Retail II](https://doi.org/10.24432/C5CG6D). UCI Machine Learning Repository. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). This case filters and aggregates the transactions. The [catalogue](https://archive.ics.uci.edu/api/dataset?id=502) gives 1,067,371 lines. Missing identifiers are measured from the workbook.

| Source file | SHA-256 measured on download |
| --- | --- |
| [Official archive](https://archive.ics.uci.edu/static/public/502/online+retail+ii.zip) | `572e36277c2390fbfde10664750731e0a86f55e33470d91919085f0408e67bfb` |
| online_retail_II.xlsx | `bcbe73b35f5b7babf197fb0cb983a11f5d9ff929078d4aa53d171b1f2df2e980` |

The hashes pin this release. They are locally measured, with no claim of a publisher signature. Sheets contain 525,461 and 541,910 rows. Invoice and StockCode are strings. Description is descriptive text. Quantity is signed units, Price is sterling per unit, InvoiceDate is a local timestamp, Customer ID is the account key and Country identifies the market. All eight fields and row multiplicities match across 22,523 overlapping lines on shared invoices from 1–9 December 2010.
