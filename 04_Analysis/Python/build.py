import hashlib
import io
import json
import os
import sys
import urllib.request
import zipfile
from pathlib import Path

import duckdb
import numpy as np
import pandas as pd
from scipy.stats import binomtest, chi2_contingency

root = Path(__file__).resolve().parents[2]
os.chdir(root)
sys.path.insert(0, str(root / "05_AB_Testing"))
from power import plan

out = Path("03_Data/Processed")
raw = Path("03_Data/Raw/retail.zip")


def sha(b):
    return hashlib.sha256(b).hexdigest()


if not raw.exists():
    urllib.request.urlretrieve(
        "https://archive.ics.uci.edu/static/public/502/online+retail+ii.zip", raw
    )
assert (
    sha(raw.read_bytes())
    == "572e36277c2390fbfde10664750731e0a86f55e33470d91919085f0408e67bfb"
)
book = zipfile.ZipFile(raw).read("online_retail_II.xlsx")
assert sha(book) == "bcbe73b35f5b7babf197fb0cb983a11f5d9ff929078d4aa53d171b1f2df2e980"
sheets = pd.read_excel(
    io.BytesIO(book),
    sheet_name=None,
    engine="calamine",
    dtype={"Invoice": str, "StockCode": str},
)
a, b = sheets.values()
assert [len(a), len(b)] == [525461, 541910]
over = a[a.InvoiceDate >= "2010-12-01"]
pd.testing.assert_series_equal(
    over.value_counts(dropna=False).sort_index(),
    b[b.Invoice.isin(over.Invoice)].value_counts(dropna=False).sort_index(),
)
source_lines = pd.concat([a.assign(sheet=0), b.assign(sheet=1)])
db = duckdb.connect()
db.register("source_lines", source_lines)
db.execute(Path("04_Analysis/SQL/customers.sql").read_text())


def q(s):
    return db.sql(s).df()


data = {}


def save(name, df):
    df = df.round(9)
    df.to_csv(out / (name + ".csv"), index=False)
    data[name] = json.loads(df.to_json(orient="records", double_precision=9))
    return df


save(
    "audit",
    q("""select reason,count(*) as lines,count(*)/sum(count(*)) over() as share
from audit group by reason order by reason"""),
)
save(
    "sensitivity",
    q("""with totals as (
 select id,sum(gbp) revenue,sum(invoices) orders,count(*) visits from days group by id
), ranked as (
 select *, row_number() over(partition by cap order by revenue desc,id) pos,
 count(*) over(partition by cap) n from buyers join totals using(id)
 cross join (values(500),(1000),(2000),(0)) t(cap) where units<cap or cap=0
)
select cap,count(*) buyers,sum(orders)::bigint invoices,sum(revenue) sales_gbp,
 sum(revenue)/sum(orders) aov,avg(orders) frequency,
 sum(revenue) filter(pos<=ceil(n*.10))/sum(revenue) top10,
 sum(revenue) filter(pos<=ceil(n*.20))/sum(revenue) top20,
 avg((coalesce(gap,999)>0 and coalesce(gap,999)<=90)::int) filter(followup>=90) repeat90
from ranked group by cap order by cap"""),
)
save(
    "tail",
    q(
        "select quantile_disc(units,.5) median_units,quantile_disc(units,.95) p95,quantile_disc(units,.99) p99,max(units) peak from buyers"
    ),
)
db.execute("""create view retail as select *,strftime(first_day,'%Y-%m') cohort,
case when basket<100 then 'Under 100' when basket<300 then '100 to under 300' else '300 or more' end band from buyers where units<1000""")
for key in ["cohort", "band", "'All'"]:
    table = {"cohort": "cohorts", "band": "baskets", "'All'": "repeat"}[key]
    frame = q(f"""select {key} as category,h as horizon,count(*) as entrants,
 count(*) filter(followup>=h) eligible,count(*) filter(followup>=h and gap<=h) repeats
 from retail cross join (values(30),(60),(90),(180)) t(h) group by 1,2 order by 1,2""")
    frame["rate"] = frame.repeats / frame.eligible
    for i, r in frame[frame.eligible > 0].iterrows():
        ci = binomtest(r.repeats, r.eligible).proportion_ci(method="wilson")
        frame.loc[i, ["low95", "high95"]] = ci.low, ci.high
    save(table, frame)
save(
    "timing",
    q("""select count(*) buyers,count(gap) repeaters,median(gap) median_days,
quantile_cont(gap,.75) p75_days,median(gap) filter(followup>=180 and gap<=180) median_within180,
quantile_cont(gap,.75) filter(followup>=180 and gap<=180) p75_within180 from retail"""),
)
basket = pd.DataFrame(data["baskets"]).query("horizon==90")
test = chi2_contingency([basket.repeats, basket.eligible - basket.repeats])
save(
    "association",
    pd.DataFrame(
        [
            {
                "chi2": test.statistic,
                "df": test.dof,
                "p_scientific": f"{test.pvalue:.6e}",
                "cramers_v": np.sqrt(test.statistic / basket.eligible.sum()),
                "min_expected": test.expected_freq.min(),
            }
        ]
    ),
)
save(
    "segments",
    q("""select segment,count(*) customers,avg(r) recency_days,avg(f) purchase_days,
sum(m) sales_gbp,sum(m)/sum(orders) aov,avg(m) spend
from scores where cut=date '2011-12-08' group by segment order by segment"""),
)
base = save(
    "baseline",
    q("""with future as (
select s.id,segment,d.gbp from scores s left join days d on d.id=s.id and d.d>cut and d.d<=cut+90
where cut=date '2011-09-09' and segment not in ('Wholesale proxy','Other')
qualify row_number() over(partition by s.id order by d.d)=1)
select segment,count(*) customers,count(gbp) repeaters,avg(gbp) returning_basket,
count(gbp)/count(*) p0 from future group by segment order by segment"""),
)
save(
    "robustness",
    q("""select 'First 90 days omitted' as variant,count(*) eligible,count(*) filter(gap<=90) repeats,
avg((coalesce(gap,999)<=90)::int) rate from retail where followup>=90 and first_day>=date '2010-03-01'
union all select 'First 180 days omitted',count(*),count(*) filter(gap<=90),avg((coalesce(gap,999)<=90)::int)
from retail where followup>=90 and first_day>=date '2010-05-30' order by variant"""),
)
save(
    "overlap",
    q("""select count(*) raw_lines,count(*) filter(Invoice ilike 'C%' or Quantity<=0) cancelled_or_negative,
count(*) filter("Customer ID" is null) anonymous,count(*) filter(not regexp_full_match(StockCode,'[0-9]{5}[A-Za-z]*')) nonstandard
from audit where reason not like '01%'"""),
)
# Calendar-month activity uses complete months only. M0 is the entry month.
save(
    "monthly",
    q("""with entrants as (
 select id,cohort,date_trunc('month',first_day) as origin from retail
 where first_day<date '2011-12-01'
), activity as (
 select distinct e.id,date_diff('month',origin,d) as age from entrants e join days using(id)
 where d<date '2011-12-01'
)
select cohort,age_month,count(*) eligible,count(a.id) active,count(a.id)/count(*) rate
from entrants e cross join range(24) m(age_month)
left join activity a on e.id=a.id and age_month=a.age
where age_month<=date_diff('month',origin,date '2011-11-01')
group by 1,2 order by 1,2"""),
)
save(
    "reconciliation",
    q("""select count(distinct id) as active_buyers,sum(m) gross,
sum(orders)::bigint invoices from scores where cut=date '2011-12-08'"""),
)
assert q("select count(*) n from invoices").n[0] == 33328
assert (
    q(
        "select count(*) n from (select Invoice from invoices group by Invoice having count(*)>1)"
    ).n[0]
    == 0
)
assert q("select count(*) n from buyers where gap<=0 or gap>followup").n[0] == 0
assert (
    q("select count(*) n from scores").n[0]
    == q("select count(distinct (id,cut)) n from scores").n[0]
)
cfg = json.loads(Path("04_Analysis/scenarios.json").read_text())
data["assumptions"] = cfg
segments = {s["segment"]: s["customers"] for s in data["segments"]}
rows = []
from math import floor

for label, mult, margin in [
    ("Base", 1, cfg["margin"]),
    ("Half lift", 0.5, cfg["margin"]),
    ("Thin margin", 1, 0.25),
    ("High margin", 1, 0.45),
]:
    funds = round(cfg["budget"] * 100)
    cost, v = cfg["contact"], cfg["voucher"]
    cap = round((cost + v) * 100)
    offers = []
    for s in base.itertuples():
        n = floor(segments[s.segment] * cfg["reach"])
        lift = cfg["lift"][s.segment] * mult
        assert 0 <= lift <= 1 - s.p0 and cap > 0 and 0 <= n <= segments[s.segment]
        gross = s.returning_basket * margin
        spend = cost + (s.p0 + lift) * v
        unit = lift * gross - spend
        offers.append(
            {
                "scenario": label,
                "segment": s.segment,
                "audience": n,
                "margin": margin,
                "lift": lift,
                "break_even": (cost + s.p0 * v) / (gross - v) if gross > v else None,
                "expected_cost": spend,
                "unit_profit": unit,
                "roi": unit / spend,
            }
        )
    for offer in sorted(offers, key=lambda x: -x["unit_profit"]):
        count = min(offer["audience"], funds // cap) if offer["unit_profit"] > 0 else 0
        funds -= count * cap
        rows.append(
            dict(
                **offer,
                contacts=count,
                reserved=count * cap / 100,
                projected_cost=count * offer["expected_cost"],
                profit=count * offer["unit_profit"] if count else 0,
                remaining=funds / 100,
            )
        )
model = save("allocation", pd.DataFrame(rows))
winner = rows[0]
s = winner["segment"]
p = base.set_index("segment").loc[s, "p0"]
save(
    "power",
    pd.DataFrame(
        [
            dict(segment=s, **plan(p, d, winner["audience"], cfg["weekly_eligible"]))
            for d in sorted({0.03, winner["lift"], 0.08})
        ]
    ),
)
(out / "analytics.json").write_text(json.dumps(data, indent=2, allow_nan=False) + "\n")
