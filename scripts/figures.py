"""Static figures for the main publication pages. No dependencies; run from the repository root:

    python3 scripts/figures.py

Writes inline-able SVG to _svg/fig-*.svg. Pages include them with {{INCLUDE:_svg/fig-name.svg}} so the
figures use the page's own colours (light and dark) through CSS variables. Every number is either
computed here from a formula printed in the essay, or copied from a source named in the caption.
"""
from __future__ import annotations

import zlib
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "_svg"


def f(x: float) -> str:
    return f"{x:.1f}".rstrip("0").rstrip(".")


def svg(w: int, h: int, body: str, label: str, desc: str, cls: str = "fig") -> str:
    uid = "f" + format(zlib.crc32(label.encode()) % 100000, "05d")  # unique per figure so several can share a page
    return (f'<svg class="{cls}" viewBox="0 0 {w} {h}" role="img" aria-labelledby="{uid}t {uid}d" '
            f'xmlns="http://www.w3.org/2000/svg"><title id="{uid}t">{label}</title><desc id="{uid}d">{desc}</desc>{body}</svg>\n')


def text(x, y, s, cls="", anchor="start", size=None, weight=None, extra=""):
    st = ""
    if size:
        st += f"font-size:{size}px;"
    if weight:
        st += f"font-weight:{weight};"
    return (f'<text x="{f(x)}" y="{f(y)}" text-anchor="{anchor}" class="{cls}"'
            f'{(" style=" + chr(34) + st + chr(34)) if st else ""} {extra}>{s}</text>')


# ------------------------------------------------------------------ 1. The fifth miss
def fifth_miss() -> str:
    d, fl = 0.8, 0.2                    # the note's toy parameters
    prior = 0.5

    def post(L):                        # even prior odds: P = L / (1 + L)
        return L / (1 + L)

    ind = [post((1 - (1 - fl) * d) ** n) for n in range(13)]
    sh = [post(fl + (1 - fl) * (1 - d) ** n) for n in range(13)]
    floor = fl / (1 + fl)
    W, H = 430, 420
    L, R, T, B = 46, 14, 34, 56
    pw, ph = W - L - R, H - T - B
    X = lambda n: L + pw * n / 12
    Y = lambda p: T + ph * (1 - p / 0.55)
    o = []
    for p in (0, 0.1, 0.2, 0.3, 0.4, 0.5):
        o.append(f'<line x1="{L}" x2="{L + pw}" y1="{f(Y(p))}" y2="{f(Y(p))}" class="fs-grid"/>')
        o.append(text(L - 8, Y(p) + 5, f"{int(p * 100)}%", "fg-mute", "end", 14))
    for n in (0, 2, 4, 6, 8, 10, 12):
        o.append(text(X(n), T + ph + 24, str(n), "fg-mute", "middle", 14))
    o.append(text(L + pw / 2, H - 10, "consecutive passes that found nothing", "fg-mute", "middle", 14))
    o.append(text(4, 18, "probability the instrument is there", "fg-ink", "start", 14.5, 500))
    o.append(f'<line x1="{L}" x2="{L + pw}" y1="{f(Y(floor))}" y2="{f(Y(floor))}" class="fs-acc dash"/>')
    pts = lambda ys: " ".join(f"{f(X(n))},{f(Y(p))}" for n, p in enumerate(ys))
    o.append(f'<polyline points="{pts(ind)}" class="fs-ink line"/>')
    o.append(f'<polyline points="{pts(sh)}" class="fs-acc line"/>')
    for n in range(13):
        o.append(f'<circle cx="{f(X(n))}" cy="{f(Y(ind[n]))}" r="3" class="fg-ink"/>')
        o.append(f'<circle cx="{f(X(n))}" cy="{f(Y(sh[n]))}" r="3" class="fg-acc"/>')
    n = 5
    o.append(f'<line x1="{f(X(n))}" x2="{f(X(n))}" y1="{f(Y(ind[n]) - 4)}" y2="{f(Y(sh[n]) + 4)}" class="fs-ink thin"/>')
    o.append(text(X(n) - 8, Y(sh[n]) + 26, f"{sh[n] * 100:.1f}%", "fg-acc", "end", 17, 600))
    o.append(text(X(n) + 9, Y(ind[n]) - 10, f"{ind[n] * 100:.1f}%", "fg-ink", "start", 17, 600))
    # direct labels, inside the plot
    xl = X(3.4)
    o.append(text(xl, Y(0.40), "Sensor may be blind on every pass", "fg-acc", "start", 14.5))
    o.append(text(xl, Y(0.40) + 19, "(20% chance): the curve levels", "fg-acc", "start", 14.5))
    o.append(text(xl, Y(0.40) + 38, "off at f/(1+f), here 16.7%", "fg-acc", "start", 14.5))
    o.append(f'<line x1="{f(xl + 110)}" x2="{f(xl + 110)}" y1="{f(Y(0.40) + 46)}" y2="{f(Y(floor) - 8)}" class="fs-acc thin"/>')
    o.append(text(X(6.4), Y(0.085), "Each pass treated as an", "fg-ink", "start", 14.5))
    o.append(text(X(6.4), Y(0.085) + 19, "independent chance", "fg-ink", "start", 14.5))
    return svg(W, H, "".join(o), "After repeated misses, two accounts of the sensor diverge",
               "Line chart of the probability an instrument is present after 0 to 12 consecutive misses, starting at 50 per cent. "
               "If each pass is an independent chance the probability falls to 0.6 per cent after five misses. If the sensor can be "
               "blind on every pass it levels off near 16.7 per cent and never goes lower.")


# ------------------------------------------------------------------ 2. Put-call skew
def skew() -> str:
    # 10% OTM put IV minus 10% OTM call IV, percentage points. Author's workbook, sheet "6. Options & Skew".
    rows = [("S&P 500 (SPY)", 14.92, True), ("GE Vernova", 2.81, False), ("Vistra", 1.32, False), ("Constellation", 0.89, False)]
    W, H = 520, 276
    L, T = 150, 22
    bw = W - L - 70
    sc = bw / 16
    o = []
    for i, (name, v, bench) in enumerate(rows):
        y = T + i * 52
        o.append(text(L - 12, y + 25, name, "fg-ink", "end", 15, 500 if not bench else 400))
        o.append(f'<rect x="{L}" y="{y + 6}" width="{f(v * sc)}" height="26" class="{"fg-mute2" if bench else "fg-acc"}"/>')
        o.append(text(L + v * sc + 8, y + 25, f"{v:.1f}", "fg-ink", "start", 16, 600))
    o.append(f'<line x1="{L}" x2="{L}" y1="{T}" y2="{T + 4 * 52 - 14}" class="fs-ink thin"/>')
    o.append(text(20, H - 26, "points of implied volatility:", "fg-mute", "start", 13))
    o.append(text(20, H - 9, "10% out-of-the-money put minus call", "fg-mute", "start", 13))
    return svg(W, H, "".join(o), "Downside skew: the index versus three power operators",
               "Bar chart of implied-volatility skew. The S&P 500 shows 14.9 points; GE Vernova 2.8, Vistra 1.3, Constellation 0.9.")


# ------------------------------------------------------------------ 3. Capacity and transmission
def build_race() -> str:
    # Annual power capacity added, 2024 (GW) and annual grid transmission investment ($bn).
    # Author's workbook, sheet "3. US vs China" (Utility Dive; Ember China Energy Transition Review 2025).
    W, H = 520, 270
    o = []
    panels = [("Capacity added, 2024", "GW", 51, 429, 40), ("Grid transmission investment", "$bn a year", 30, 85, 40)]
    for k, (title, unit, us, cn, y0) in enumerate(panels):
        x0 = 20 + k * 255
        mx = max(us, cn)
        bh = 150
        o.append(text(x0, 24, title, "fg-ink", "start", 15, 500))
        o.append(text(x0, 42, unit, "fg-mute", "start", 13))
        for j, (lab, v) in enumerate((("US", us), ("China", cn))):
            bx = x0 + 20 + j * 95
            hh = bh * v / mx
            cls = "fg-mute2" if lab == "US" else "fg-acc"
            o.append(f'<rect x="{bx}" y="{f(y0 + 20 + bh - hh)}" width="64" height="{f(hh)}" class="{cls}"/>')
            o.append(text(bx + 32, y0 + 14 + bh - hh, str(v), "fg-ink", "middle", 17, 600))
            o.append(text(bx + 32, y0 + 20 + bh + 22, lab, "fg-mute", "middle", 14))
        o.append(f'<line x1="{x0 + 8}" x2="{x0 + 220}" y1="{y0 + 20 + bh}" y2="{y0 + 20 + bh}" class="fs-ink thin"/>')
    return svg(W, H, "".join(o), "Capacity and transmission built in 2024: United States and China",
               "Two bar panels. Power capacity added in 2024: United States 51 gigawatts, China 429. Grid transmission investment per year: "
               "United States 30 billion dollars, China 85.")


# ------------------------------------------------------------------ 4. Clocks that disagree
def clocks() -> str:
    # months. Author's workbook sheets "1. AI Power Demand" and "2. Grid Bottleneck".
    rows = [
        ("Build a large data centre", 12, 18, "12–18 months", False),
        ("Large power transformer, lead time", 33, 33, "~143 weeks", False),
        ("Median wait, grid request to operation", 60, 60, "over 5 years", True),
        ("PJM projects that came online in 2025, average", 96, 96, "8 years", False),
    ]
    W, H = 520, 270
    L, T = 20, 26
    sc = (W - L - 130) / 96
    o = []
    for g in (0, 24, 48, 72, 96):
        x = L + g * sc
        o.append(f'<line x1="{f(x)}" x2="{f(x)}" y1="{T + 8}" y2="{H - 34}" class="fs-grid"/>')
        o.append(text(x, H - 14, f"{g // 12}y" if g else "0", "fg-mute", "middle", 13))
    for i, (name, a, b, lab, open_end) in enumerate(rows):
        y = T + 14 + i * 56
        o.append(text(L, y, name, "fg-ink", "start", 15, 500))
        if a != b:
            o.append(f'<rect x="{L}" y="{y + 10}" width="{f(a * sc)}" height="20" class="fg-mute2"/>')
            o.append(f'<rect x="{f(L + a * sc)}" y="{y + 10}" width="{f((b - a) * sc)}" height="20" class="fg-acc"/>')
            xe = L + b * sc
        else:
            o.append(f'<rect x="{L}" y="{y + 10}" width="{f(a * sc)}" height="20" class="fg-mute2"/>')
            xe = L + a * sc
        if open_end:
            o.append(f'<path d="M{f(xe)} {y + 10} l10 10 l-10 10" class="fs-ink thin" fill="none"/>')
            xe += 10
        o.append(text(xe + 10, y + 26, lab, "fg-ink", "start", 15, 600))
    return svg(W, H, "".join(o), "Two clocks: building the load, and connecting it",
               "Horizontal bars in years. A large data centre takes 12 to 18 months to build; a large power transformer has a lead time of about "
               "143 weeks; the median wait from grid request to operation is over five years; PJM projects that came online in 2025 waited eight years on average.")


# ------------------------------------------------------------------ 5. Nozzle uniformity
def nozzle() -> str:
    # Total exit Mach non-uniformity, x1e-3, final viscous evaluation. Paper GPPS-TC-2026-0094, Table 5.
    data = {
        "Mach 1.5": [("M1", 4.65), ("M2", 3.50), ("M3", 3.51), ("M4", 1.28)],
        "Mach 2.5": [("M1", 6.33), ("M2", 6.94), ("M3", 3.14), ("M4", 2.34)],
    }
    notes = {"Mach 1.5": ("M4 is 63% below M2,", "64% below M3"), "Mach 2.5": ("M4 is 66% below M2,", "25% below M3")}
    W, H = 520, 372
    o = []
    for k, (mach, rows) in enumerate(data.items()):
        x0 = 20 + k * 255
        bh = 190
        mx = 7.5
        o.append(text(x0, 24, mach, "fg-ink", "start", 17, 600))
        for j, (m, v) in enumerate(rows):
            bx = x0 + 8 + j * 58
            hh = bh * v / mx
            cls = "fg-acc" if m == "M4" else "fg-mute2"
            o.append(f'<rect x="{bx}" y="{f(52 + bh - hh)}" width="44" height="{f(hh)}" class="{cls}"/>')
            o.append(text(bx + 22, 46 + bh - hh, f"{v:.2f}", "fg-ink", "middle", 14, 600))
            o.append(text(bx + 22, 52 + bh + 20, m, "fg-mute", "middle", 14))
        o.append(f'<line x1="{x0}" x2="{x0 + 240}" y1="{52 + bh}" y2="{52 + bh}" class="fs-ink thin"/>')
        o.append(text(x0, H - 62, notes[mach][0], "fg-ink", "start", 13.5, 500))
        o.append(text(x0, H - 44, notes[mach][1], "fg-ink", "start", 13.5, 500))
    o.append(text(20, H - 20, "total exit-plane Mach non-uniformity, ×10⁻³,", "fg-mute", "start", 12.5))
    o.append(text(20, H - 5, "each nozzle re-evaluated in viscous RANS", "fg-mute", "start", 12.5))
    return svg(W, H, "".join(o), "Exit-flow non-uniformity by design method at Mach 1.5 and 2.5",
               "Bar charts of total exit Mach non-uniformity in units of 10 to the minus 3. Mach 1.5: M1 4.65, M2 3.50, M3 3.51, M4 1.28. "
               "Mach 2.5: M1 6.33, M2 6.94, M3 3.14, M4 2.34.")


# ------------------------------------------------------------------ 6. Low Earth orbit, to scale
def shell_limb(mobile: bool = False) -> str:
    """The limb of the Earth at true scale (R = 6,371 km), with the orbits people talk about as rings."""
    import math, random
    W, H = (420, 500) if mobile else (900, 520)
    R = 6371.0
    Rpx = 1500.0                       # pixels for one Earth radius
    k = Rpx / R                        # px per km
    cx, cy0 = W / 2, (330 if mobile else 340) + Rpx   # Earth's centre; surface at y = 340 directly above it
    o = []
    # sky gradient lines: faint altitude rings
    rings = [(100, "Kármán line, 100 km", "left"), (420, "ISS, about 420 km", "left"),
             (550, "Starlink shell, 540–570 km", "right"), (1200, "1,200 km", "left")]
    # earth
    o.append(f'<defs><radialGradient id="eg{"m" if mobile else ""}" cx="50%" cy="0%" r="100%"><stop offset="0" stop-color="#16315a"/><stop offset="1" stop-color="#070d1a"/></radialGradient></defs>')
    o.append(f'<circle cx="{f(cx)}" cy="{f(cy0)}" r="{f(Rpx)}" fill="url(#eg{"m" if mobile else ""})"/>')
    o.append(f'<circle cx="{f(cx)}" cy="{f(cy0)}" r="{f(Rpx + 100 * k)}" fill="none" stroke="#5d8fd0" stroke-opacity=".55" stroke-width="{f(100 * k)}"/>')
    random.seed(11)
    for h, label, side in rings:
        r = Rpx + h * k
        o.append(f'<circle cx="{f(cx)}" cy="{f(cy0)}" r="{f(r)}" fill="none" class="fs-acc" stroke-opacity="{0.9 if h == 550 else 0.45}" stroke-width="{1.6 if h == 550 else 0.9}" {"" if h == 550 else "stroke-dasharray=\"3 5\""}/>')
        y = cy0 - r
        if mobile:
            lx = 14
            yy = cy0 - math.sqrt(r * r - (cx - lx) ** 2)
            o.append(text(lx, yy - (15 if h == 550 else 7), label, "fg-acc" if h == 550 else "fg-mute", "start", 15 if h == 550 else 13.5, 600 if h == 550 else None))
            continue
        if side == "right":
            o.append(text(cx + 24, y - 6, label, "fg-acc" if h == 550 else "fg-mute", "start", 15 if h == 550 else 13.5, 600 if h == 550 else None))
        else:
            o.append(text(cx - 24, y - 6, label, "fg-mute", "end", 13.5))
    # the Starlink band, 540 to 570 km, as a thicker band with scattered points
    r0, r1 = Rpx + 540 * k, Rpx + 570 * k
    o.append(f'<circle cx="{f(cx)}" cy="{f(cy0)}" r="{f((r0 + r1) / 2)}" fill="none" class="fs-acc" stroke-opacity=".28" stroke-width="{f(r1 - r0)}"/>')
    for _ in range(90 if mobile else 190):
        a = random.uniform(-0.15, 0.15) if mobile else random.uniform(-0.62, 0.62)
        rr = random.uniform(r0, r1)
        o.append(f'<circle cx="{f(cx + rr * math.sin(a))}" cy="{f(cy0 - rr * math.cos(a))}" r="1.5" class="fg-acc"/>')
    # a scale bar
    o.append(f'<line x1="40" x2="{f(40 + 1000 * k)}" y1="{H - 34}" y2="{H - 34}" class="fs-ink thin"/>')
    o.append(f'<line x1="40" x2="40" y1="{H - 40}" y2="{H - 28}" class="fs-ink thin"/><line x1="{f(40 + 1000 * k)}" x2="{f(40 + 1000 * k)}" y1="{H - 40}" y2="{H - 28}" class="fs-ink thin"/>')
    o.append(text(40, H - 46, "1,000 km, drawn to the same scale as the Earth" if not mobile else "1,000 km, same scale as the Earth", "fg-mute", "start", 13))
    o.append(text(W - 24 if not mobile else 40, H - 12, "Points are illustrative; they are not tracked objects", "fg-mute", "end" if not mobile else "start", 12.5 if not mobile else 12))
    return svg(W, H, "".join(o), "Low Earth orbit drawn to scale" + (" (narrow layout)" if mobile else ""),
               "The limb of the Earth drawn at true scale, with rings at 100, 420, 550 and 1,200 kilometres. The Starlink shell at 540 to 570 kilometres "
               "sits about 8.6 per cent of an Earth radius above the surface, and is only 30 kilometres deep: a thin skin, not a volume.")



# ------------------------------------------------------------------ 7. Propulsion map (MDO monograph)
def isp_map(mobile: bool = False) -> str:
    import math
    W, H = (420, 470) if mobile else (760, 430)
    L, R, T, B = (56, 12, 40, 58) if mobile else (66, 16, 40, 58)
    fs = 13.5 if mobile else 14
    pw, ph = W - L - R, H - T - B
    lo, hi = math.log10(150), math.log10(4000)
    X = lambda m: L + pw * (m - 0.5) / 5.5
    Y = lambda v: T + ph * (1 - (math.log10(v) - lo) / (hi - lo))
    ink, mute, acc, line = "var(--ink)", "var(--muted)", "var(--accent)", "var(--line)"
    o = []
    for v in (200, 500, 1000, 2000, 4000):
        o.append(f'<line x1="{L}" x2="{L + pw}" y1="{f(Y(v))}" y2="{f(Y(v))}" stroke="{line}"/>')
        o.append(f'<text x="{L - 8}" y="{f(Y(v) + 5)}" text-anchor="end" fill="{mute}" font-size="{fs}">{v:,}</text>')
    for m in range(1, 6):
        o.append(f'<line x1="{f(X(m))}" x2="{f(X(m))}" y1="{T}" y2="{T + ph}" stroke="{line}"/>')
        o.append(f'<text x="{f(X(m))}" y="{T + ph + 22}" text-anchor="middle" fill="{mute}" font-size="{fs}">{m}</text>')
    o.append(f'<text x="{L + pw / 2}" y="{H - 10}" text-anchor="middle" fill="{mute}" font-size="{fs}">cruise Mach number</text>')
    o.append(f'<text x="4" y="22" fill="{ink}" font-size="14.5" font-weight="500">effective I<tspan font-size="10" dy="3">sp</tspan><tspan dy="-3"> (s), log scale</tspan></text>')
    # (name, mach lo, mach hi, isp lo, isp hi, open_right, lbl_dx, lbl_dy, anchor, warn)
    rows = [
        ("Micro-turbojet", 0.75, 0.85, 2800, 2800, False, 10, -12, "start", False),
        ("Solid rocket (boost-sustain)", 1.4, 2.1, 234, 242, False, 0, 26, "start", False),
        ("Solid-fuel ducted ramjet", 2.0, 2.8, 560, 820, False, -8, "mid", "end", False),
        ("Liquid-fuel ramjet", 1.9, 2.6, 850, 1050, False, -8, -9, "end", False),
        ("Rotating-detonation engine*", 2.0, 3.0, 700, 950, False, 8, "mid", "end", True),
        ("Scramjet*", 4.5, 5.5, 1100, 1100, True, 0, -12, "end", True),
    ]
    for name, m0, m1, i0, i1, op, dx, dy, an, warn in rows:
        col = acc if warn else ink
        mid_x = None
        x0, x1 = X(m0), X(m1)
        if i0 == i1:
            y = Y(i0)
            o.append(f'<line x1="{f(x0)}" x2="{f(x1)}" y1="{f(y)}" y2="{f(y)}" stroke="{col}" stroke-width="5" stroke-linecap="round"/>')
            ty = y
        else:
            y0, y1 = Y(i1), Y(i0)
            o.append(f'<rect x="{f(x0)}" y="{f(y0)}" width="{f(x1 - x0)}" height="{f(y1 - y0)}" fill="{col}" fill-opacity="{0.16 if warn else 0.14}" stroke="{col}" stroke-width="1.6"{" stroke-dasharray=" + chr(34) + "5 4" + chr(34) if warn else ""}/>')
            ty = y0 if dy == "up" or (dy != "mid" and dy < 0) else y1
            if dy == "mid":
                ty, dy = (y0 + y1) / 2 + 5, 0
                an, mid_x = ("start", x1 + 8) if warn else ("end", x0 - 8)
        if op:
            o.append(f'<path d="M{f(x1)} {f(Y(i0))} l9 0 m-5 -5 l5 5 l-5 5" fill="none" stroke="{col}" stroke-width="1.6"/>')
        tx = mid_x if mid_x is not None else (x0 if an == "start" else x1) + dx
        lx, ly, lan, lines = tx, ty + dy, an, [name]
        if mobile:
            if name.startswith("Micro"): lx, ly, lan = x1 + 10, Y(i0) + 5, "start"
            elif name.startswith("Solid rocket"): lx, ly, lan = x0, Y(i1) - 9, "start"
            elif name.startswith("Solid-fuel"): lx, ly, lan = x0, Y(i0) + 20, "start"
            elif name.startswith("Liquid"): lx, ly, lan = x0, Y(i1) - 9, "start"
            elif name.startswith("Rotating"): lx, ly, lan, lines = x1 + 8, (Y(i1) + Y(i0)) / 2 - 2, "start", ["Rotating-detonation", "engine*"]
            elif name.startswith("Scramjet"): lx, ly, lan = x1, Y(i0) - 12, "end"
        for li, ln in enumerate(lines):
            o.append(f'<text x="{f(lx)}" y="{f(ly + li * 16)}" text-anchor="{lan}" fill="{col}" font-size="{fs}" font-weight="500">{ln}</text>')
    return svg(W, H, "".join(o), "Effective specific impulse against cruise Mach number for six architectures" + (" (narrow layout)" if mobile else ""),
               "Ranges from the monograph's own architecture table for a 150 millimetre diameter envelope: solid rocket 234 to 242 seconds at Mach 1.4 to 2.1; solid-fuel ducted ramjet 560 to 820 at Mach 2.0 to 2.8; liquid-fuel ramjet 850 to 1,050 at Mach 1.9 to 2.6; micro-turbojet about 2,800 at Mach 0.75 to 0.85; rotating detonation engine 700 to 950 at Mach 2 to 3, starred; scramjet about 1,100 at Mach 4.5 and above, starred.")

FIGS = {"fig-fifth-miss": fifth_miss, "fig-skew": skew, "fig-build-race": build_race, "fig-clocks": clocks, "fig-nozzle": nozzle, "fig-shell-limb": shell_limb, "fig-isp-map": isp_map, "fig-shell-limb-m": lambda: shell_limb(True), "fig-isp-map-m": lambda: isp_map(True)}

if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    for name, fn in FIGS.items():
        (OUT / f"{name}.svg").write_text(fn(), encoding="utf-8")
        print("wrote", f"_svg/{name}.svg")
