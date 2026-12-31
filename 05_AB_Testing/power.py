"""Fixed horizon, equal arms, pooled null and unpooled alternative."""

from math import ceil, sqrt

from scipy.optimize import brentq
from scipy.stats import norm


def plan(p, delta, available, weekly):
    z = norm.ppf(0.975)

    def terms(d):
        m = p + d / 2
        return sqrt(2 * m * (1 - m)), sqrt(p * (1 - p) + (p + d) * (1 - p - d))

    def power(d, n):
        null, alt = terms(d)
        return norm.sf((z * null - d * sqrt(n)) / alt) + norm.cdf(
            (-z * null - d * sqrt(n)) / alt
        )

    null, alt = terms(delta)
    n = ceil(((z * null + norm.ppf(0.8) * alt) / delta) ** 2)
    arm = available // 2
    return {
        "p0": p,
        "lift": delta,
        "per_arm": n,
        "required": 2 * n,
        "planned_power": power(delta, n),
        "available_per_arm": arm,
        "available_power": power(delta, arm),
        "mde": brentq(lambda d: power(d, arm) - 0.8, 0, 1 - p),
        "weekly": weekly,
        "weeks": ceil(2 * n / weekly) + ceil(90 / 7),
    }
