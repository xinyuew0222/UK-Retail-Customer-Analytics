"""Render the published case from its aggregate tables and editorial text."""

import json
from pathlib import Path

from reportlab.lib.utils import simpleSplit
from reportlab.pdfgen.canvas import Canvas

root = Path(__file__).resolve().parents[2]
d = json.loads((root / "03_Data/Processed/analytics.json").read_text())
report = root / "06_Report"
t = d["timing"][0]
a = d["allocation"][0]
p = d["power"][1]
r = d["repeat"][2]
assert (a["contacts"], round(a["profit"]), p["required"], r["repeats"]) == (
    593,
    2593,
    2806,
    2071,
), "Refresh the editorial figures for revised scenarios"
pages = []


def section(topic, title, lead, metric, caption, headers, rows, notes):
    pages.append(
        {
            "topic": topic,
            "title": title,
            "summary": lead,
            "highlight": metric,
            "caption": caption,
            "table": [dict(zip(headers, row, strict=True)) for row in rows],
            "insights": [{"heading": h, "text": v} for h, v in notes],
        }
    )


section(
    "Decision brief",
    "From First Order to Loyal Customer",
    "UK e-commerce retention, customer value and a £10,000 quarterly marketing decision. Start with an operational pilot for occasional buyers who place large orders.",
    "£3,256",
    "Maximum pilot cost for 296 offers, with 296 customers held out",
    ["Decision", "Offers", "Maximum cost", "Uncommitted"],
    [
        ["Pilot now", "296", "£3,256", "£6,744"],
        ["Conditional rollout", "593", "£6,523", "£3,477"],
    ],
    [
        (
            "Why start here?",
            "Among 663 occasional high-spend buyers in September, 207 returned within 90 days. Their first return day averaged £514 in purchases. A £10 voucher needs a 2.43 percentage point lift to cover costs at a 35% margin.",
        ),
        (
            "Why hold cash back?",
            "At an assumed five-point lift, a rollout could add £2,593 in contribution. Halve the lift and only £74 remains. The pilot and rollout are alternative uses of the same audience.",
        ),
        (
            "What would change the decision?",
            "The available pilot has only 25% power for a five-point effect. Use it to test delivery and tracking. Require fresh customers, a powered comparison and positive incremental contribution before scaling.",
        ),
        (
            "Scope",
            "This historical case covers one UK gift retailer in 2009–2011. Campaign effects, costs and reach are assumptions. The figures cannot establish current UK demand or a causal response.",
        ),
    ],
)

section(
    "Retention",
    "When do buyers come back?",
    "Count a return on a later shopping day. Combine same-day invoices and give every buyer in each estimate enough time to reach that horizon.",
    f"{r['rate']:.1%}",
    "90-day repeat rate   /   2,071 of 4,707 buyers   /   95% interval 42.6% to 45.4%",
    ["Window", "Eligible", "Returned", "Repeat rate"],
    [
        [
            f"{x['horizon']} days",
            f"{x['eligible']:,}",
            f"{x['repeats']:,}",
            f"{x['rate']:.1%}",
        ]
        for x in d["repeat"]
    ],
    [
        (
            "Timing depends on who is observed",
            f"Of {t['buyers']:,} retail buyers, {t['repeaters']:,} returned before the cut-off. Among returners the median gap was 63.5 days and the 75th percentile was 142 days. Among those returning within a fully observed 180 days, these fell to 51 and 96 days.",
        ),
        (
            "Basket size separates the groups",
            "At 90 days, repeat rates were 30.5% below £100, 37.9% from £100 to under £300 and 52.0% at £300 or more. The association is modest (Cramér’s V 0.158, p < 0.001). A larger basket may reflect prior loyalty.",
        ),
        (
            "The opening cohort matters",
            "June and August 2010 recorded 32.6% and 49.3% at 90 days. December 2009 may include existing customers. Excluding the opening 90 days reduces the overall estimate to 38.6%. Calendar mix also changes, so a seasonal cause remains uncertain.",
        ),
    ],
)

section(
    "Customer value",
    "Who accounts for the sales?",
    "Flag buyers taking at least 1,000 units on their first observed day. Removing 106 likely wholesale accounts lowers average invoice value from £425 to £382.",
    "57.9%",
    "Share of gross merchandise sales from the top tenth of retail buyers over the full period",
    ["December segment", "Customers", "Mean invoice", "Sales"],
    [
        [
            x["segment"],
            f"{x['customers']:,}",
            f"£{x['aov']:,.0f}",
            f"£{x['sales_gbp']:,.0f}",
        ]
        for x in d["segments"]
    ],
    [
        (
            "Protect the core",
            "The table covers the final 365 complete days. Give regular buyers early access and service support. Their September repeat baseline was already 78.3%, so a blanket voucher would subsidise many expected orders.",
        ),
        (
            "Match the offer to the occasion",
            "Test a reminder with a single voucher for low-frequency buyers averaging at least £300 per invoice. Try product guidance for new buyers, a reminder for lapsed regulars and routine service for others. Route bulk accounts to separate terms.",
        ),
        (
            "How sensitive is the split?",
            "Across 500 to 2,000 units, retail invoice value ranges from £331 to £398 and the 90-day repeat rate from 43.0% to 44.1%. Smaller wholesalers can remain. Sales exclude credit lines and may include purchases later refunded.",
        ),
    ],
)

section(
    "Campaign economics",
    "How much lift pays for the offer?",
    "Assume 80% reach, £1 per contact, a £10 voucher used by every returning buyer and a 35% contribution margin before the offer. Lift is an absolute change in percentage points.",
    "£4.37",
    "Modelled gain per large-basket contact   /   £2,741 expected rollout cost",
    ["Audience", "Assumed lift", "Break-even", "Gain per contact"],
    [
        [
            x["segment"],
            f"{100 * x['lift']:.1f} pp",
            f"{100 * x['break_even']:.2f} pp",
            f"£{x['unit_profit']:.2f}".replace("£-", "-£"),
        ]
        for x in d["allocation"][:4]
    ],
    [
        (
            "Do the arithmetic on incremental orders",
            "For 593 contacts, five extra conversions per hundred imply about 30 added purchases. Apply the margin to those purchases, then pay for all contacts and about 215 vouchers, including those used by buyers who would have returned anyway.",
        ),
        (
            "A second audience becomes viable at 45% margin",
            "At that margin, 316 at-risk buyers can follow the 593 large-basket buyers within the cap. At 35%, the at-risk offer loses about 55p per contact. Check actual fulfilment costs and refunds first.",
        ),
        (
            "The comparison that matters",
            "Randomise by customer and measure any purchase within 90 days. Detecting a rise from 31.2% to 36.2% requires 1,403 per arm at 80% power and two-sided 5% significance. At 50 eligible buyers a week, allow 70 weeks to read conversion. Check refunds, opt-outs and later sales displacement before rollout.",
        ),
    ],
)
copy = {
    "title": pages[0]["title"],
    "subtitle": "UK E-Commerce Retention, Customer Value & £10,000 Marketing Budget Allocation Strategy",
    "sections": pages,
    "source": "Daqing Chen, Online Retail II (2012), UCI Machine Learning Repository. CC BY 4.0. UK subset and calculations.",
    "doi": "https://doi.org/10.24432/C5CG6D",
}
(report / "Web_Copy.json").write_text(
    json.dumps(copy, ensure_ascii=False, indent=2) + "\n"
)
c = Canvas(str(report / "Executive_Brief.pdf"), pagesize=(595, 842), invariant=1)
c.setTitle(copy["title"])
c.setAuthor("Xinyue Wang")
ink = "#122E39"
green = "#006D62"


def box(x, y, w, h, col):
    c.setFillColor(col)
    c.rect(x, 842 - y - h, w, h, fill=1, stroke=0)


def line(x, y, text, size=11, font="Helvetica", colour=ink, right=False):
    assert c.stringWidth(text, font, size) <= 507
    c.setFillColor(colour)
    c.setFont(font, size)
    (c.drawRightString if right else c.drawString)(x, 842 - y, text)


def para(y, text, size=11):
    for s in simpleSplit(text, "Helvetica", size, 505):
        line(44, y, s, size)
        y += size + 4
    return y


for i, page in enumerate(pages, 1):
    box(44, 33, 507, 2, green)
    line(
        44,
        55,
        "UK RETAIL     /     " + page["topic"].upper(),
        9,
        "Helvetica-Bold",
        green,
    )
    line(551, 55, f"XINYUE WANG      /      0{i}", 9, "Helvetica-Bold", green, True)
    line(44, 100, page["title"], 28, "Times-Bold")
    assert para(126, page["summary"], 12) <= 179
    box(44, 180, 507, 82, ink)
    line(59, 221, page["highlight"], 32, "Helvetica-Bold", "#97E3C9")
    line(59, 245, page["caption"], 10, "Helvetica", "#FFFFFF")
    y = 293
    for j, row in enumerate(
        [list(page["table"][0])] + [list(z.values()) for z in page["table"]]
    ):
        if j % 2:
            box(44, y - 15, 507, 22, "#EAF4F1")
        for k, (x, v) in enumerate(zip([51, 292, 421, 544], row)):
            line(
                x,
                y,
                v,
                10,
                "Helvetica" if j else "Helvetica-Bold",
                ink if j else green,
                k > 0,
            )
        y += 22
    for note in page["insights"]:
        y += 16
        line(44, y, note["heading"], 13, "Helvetica-Bold", green)
        y = para(y + 19, note["text"])
    assert y < 789, y
    box(44, 794, 507, 1, "#B6D3CD")
    line(
        44,
        811,
        "D. Chen  /  Online Retail II  /  UCI  /  CC BY 4.0     •     UK transactions through 8 Dec 2011",
        8,
    )
    line(551, 811, "doi.org/10.24432/C5CG6D", 8, "Helvetica", green, True)
    c.linkURL(copy["doi"], (430, 24, 551, 44))
    c.showPage()
c.save()
