# Can a £10 voucher change 90-day repurchase?

## Enrolment and treatment

Freeze the segment on each weekly intake date using the preceding 365 days and first observed UK purchase day. Require the Large basket rule, a stable customer ID, contact permission and a deliverable address. Suppress prior participants, staff, suspected fraud and conflicting campaigns before randomisation. Deduplicate across weeks and linked accounts. Log eligibility, assignment, delivery, orders, returns and costs separately.

Use independent fair coin assignment per customer from a seeded generator with an immutable assignment table. Keep assignment across devices. Control receives usual communications only. Treatment adds one £1 contact with a single non-transferable £10 code on the next merchandise purchase, expiring after day 90. Block stacking and keep other promotions identical. Compare all assigned customers including non-openers and failed deliveries. Never restrict to redeemers.

## Decision and measurement

Primary outcome is any qualifying purchase on days 1–90 after assignment, using UK merchandise rules and purchase dates. Count a zero only with complete order tracking. Freeze the data after 90 days plus 30 days for refund reconciliation. Report the treatment minus control risk difference, a 95% Newcombe interval and one two-sided pooled two-proportion z test of zero difference at 5%. No interim efficacy looks. Document missing outcomes, bound them as all successes versus all failures by arm and withhold a decision if tracking is incomplete.

Measure all 90-day contribution per assigned customer after cost of goods, fulfilment, refunds, contact and discounts counted once. Bootstrap customers within arm (10,000 draws, seed 502) for a percentile 95% interval. Scale only if the primary test succeeds in the positive direction, lift exceeds the refreshed economic threshold and the lower contribution bound exceeds zero. The conversion calculation does not guarantee power for profit. Treat other analyses as exploratory.

Check assignment counts daily against 1:1 with an exact binomial test. Pause for investigation at p < 0.001, duplicated assignments, cross-arm code use or missing order feeds. This is an operational alarm. Review opt-outs (+0.5 pp), complaints (+0.2 pp) and return incidence (+2 pp), each per assigned customer versus control. Pause if a limit is crossed. These are proposed risk limits. Inspect days 91–180 for displaced purchases and weekly intake effects for novelty or holiday dependence before broad rollout.

## Recruitment constraint

The September snapshot gives 207/663 over a holiday-heavy window. Refresh that proxy with a recent untreated cohort before locking the sample. At 31.22% versus 36.22%, equal arms, 80% power and two-sided 5% alpha, target 1,403 per arm. For probabilities p and q and midpoint m, round up the square of

    [1.96 sqrt(2m(1-m)) + 0.842 sqrt(p(1-p)+q(1-q))] / (q-p)

The script uses full normal quantiles, solves the two-tail power curve for MDE and reports sensitivity. Allow for realised arm imbalance. At an assumed 50 unique eligible customers per week, allow 57 weeks of intake plus 13 weeks for conversion, then refund and displacement checks. Throughput is unverified. The full test needs £15,433 maximum treatment cover over multiple quarters. Check each quarter's outstanding liabilities before enrolment.

For a standalone feasibility pilot, sample 592 of 593 reachable customers at random and use a shuffled balanced split of 296 each. Check balance against the allocation log, since fixed counts make an SRM test uninformative. Reserve £3,256 and retain £6,744. At 25.1% power for five points this pilot can check delivery and measurement only. Keep pilot observations separate from any newly registered confirmatory trial. If sufficient fresh entrants cannot accrue under stable conditions, defer the claim.
