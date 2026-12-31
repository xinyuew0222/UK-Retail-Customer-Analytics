"""Run from any directory. Use --seal only after reviewing a new release."""

import hashlib
import json
import math
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from pypdf import PdfReader
from scipy.stats import chi2_contingency, norm

if not __debug__:
    raise RuntimeError("Assertions must be enabled")
root = Path(__file__).resolve().parents[2]
out = root / "03_Data/Processed"
entry = out / "analytics.json"
data = json.loads(entry.read_text())
cfg = data.pop("assumptions")
assert cfg == json.loads((root / "04_Analysis/scenarios.json").read_text())
assert set(data) == {f.stem for f in out.glob("*.csv")}
for name, rows in data.items():
    df = pd.read_csv(out / (name + ".csv"), dtype={"p_scientific": str})
    pd.testing.assert_frame_equal(
        df, pd.DataFrame(rows), check_dtype=False, atol=1e-9, rtol=0
    )
    if name != "cohorts":
        assert not df.isna().any().any()
    assert np.isfinite(df.select_dtypes("number").stack().dropna()).all()
assert sum(x["lines"] for x in data["audit"]) == 1067371
assert data["audit"][-1]["lines"] == 710655
assert (
    sum(x["customers"] for x in data["segments"])
    == data["reconciliation"][0]["active_buyers"]
)
assert math.isclose(
    sum(x["sales_gbp"] for x in data["segments"]), data["reconciliation"][0]["gross"]
)
for group in ["cohorts", "baskets"]:
    for total in data["repeat"]:
        cells = [x for x in data[group] if x["horizon"] == total["horizon"]]
        for field in ["entrants", "eligible", "repeats"]:
            assert sum(x[field] for x in cells) == total[field]
        for x in cells + [total]:
            assert 0 <= x["repeats"] <= x["eligible"] <= x["entrants"]
            if x["eligible"]:
                assert abs(x["repeats"] / x["eligible"] - x["rate"]) < 1e-8
                assert 0 <= x["low95"] <= x["rate"] <= x["high95"] <= 1
            else:
                assert x["rate"] is x["low95"] is x["high95"] is None
for x in data["monthly"]:
    assert 0 <= x["active"] <= x["eligible"]
    assert x["age_month"] or x["rate"] == 1
    assert abs(x["active"] / x["eligible"] - x["rate"]) < 1e-8
assert len(data["monthly"]) == 300
cross = [
    [x["repeats"], x["eligible"] - x["repeats"]]
    for x in data["baskets"]
    if x["horizon"] == 90
]
assert math.isclose(
    chi2_contingency(cross).pvalue,
    float(data["association"][0]["p_scientific"]),
    rel_tol=1e-6,
)
assert data["sensitivity"][2]["repeat90"] == data["repeat"][2]["rate"]
assert all(0 < x["top10"] <= x["top20"] <= 1 for x in data["sensitivity"])
for scenario, table in pd.DataFrame(data["allocation"]).groupby("scenario"):
    assert len(table) == 4 and table.unit_profit.is_monotonic_decreasing
    assert table.reserved.sum() + table.remaining.iloc[-1] == cfg["budget"] == 10000
    for x in table.itertuples():
        b = next(r for r in data["baseline"] if r["segment"] == x.segment)
        assert 0 <= x.contacts <= x.audience and 0 <= x.projected_cost <= x.reserved
        assert abs(x.reserved - x.contacts * (cfg["contact"] + cfg["voucher"])) < 0.001

        def gain(lift, b=b, x=x):
            return (
                lift * b["returning_basket"] * x.margin
                - cfg["contact"]
                - (b["p0"] + lift) * cfg["voucher"]
            )

        assert (
            abs(gain(x.break_even)) < 1e-6 and abs(gain(x.lift) - x.unit_profit) < 1e-6
        )
        assert abs(x.contacts * x.unit_profit - x.profit) < 0.001
        assert x.contacts == 0 or x.unit_profit > 0
for row in data["power"]:
    assert row["required"] == 2 * row["per_arm"]
    assert 0.8 <= row["planned_power"] < 0.801
    for lift, target in [(row["mde"], 0.8), (row["lift"], row["available_power"])]:
        n = row["available_per_arm"]
        p = row["p0"]
        q = p + lift
        m = (p + q) / 2
        crit = norm.ppf(0.975) * math.sqrt(2 * m * (1 - m) / n)
        law = norm(lift, math.sqrt((p * (1 - p) + q * (1 - q)) / n))
        assert abs(law.sf(crit) + law.cdf(-crit) - target) < 1e-6
web = root / "06_Report/Web_Copy.json"
pdf = root / "06_Report/Executive_Brief.pdf"
copy = json.loads(web.read_text())
pages = PdfReader(pdf).pages
assert len(pages) == len(copy["sections"]) == 4
for page, s in zip(pages, copy["sections"]):
    assert set(s) == {
        "topic",
        "title",
        "summary",
        "highlight",
        "caption",
        "table",
        "insights",
    }
    text = " ".join(page.extract_text().split())
    for val in [s["title"], s["summary"], s["highlight"]] + [
        n["text"] for n in s["insights"]
    ]:
        assert val in text, val
files = [entry, *sorted(out.glob("*.csv")), web, pdf]
manifest = "".join(
    hashlib.sha256(f.read_bytes()).hexdigest()
    + "  "
    + f.relative_to(root).as_posix()
    + "\n"
    for f in files
)
target = out / "SHA256SUMS"
if sys.argv[1:] == ["--seal"]:
    target.write_text(manifest)
assert target.read_text() == manifest
print(
    "PASS | audit, cohort denominators, segments, economics, power, copy and",
    len(files),
    "fingerprints",
)
