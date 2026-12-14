---
title: "Localization Basics: Measurements, Geometry and Resolution"
description: "What a positioning system measures, how measurements become a position, and why bandwidth, multipath and averaging set the accuracy. Interactive ranging demo."
---

# Localization Basics: Measurements, Geometry and Resolution

<span class="nf-status ready">published</span> \&nbsp; :material-clock-outline: 5 min read \&nbsp; · \&nbsp; **Category:** Localization

!!! abstract "In this post"
    - The four things a radio can measure: **time, angle, power and phase**
    - How measurements become a position: **trilateration, multilateration, triangulation**
    - Why **bandwidth** sets time resolution, why **multipath** biases it, and what **averaging** can and cannot fix

---

## 1. What can a radio measure?

Every radio positioning system, from GPS to a Bluetooth tag, turns one or more of four physical quantities into geometry:

| Measurement | Physical quantity | Geometry it gives | Typical systems |
|---|---|---|---|
| **Time of arrival (ToA / ToF)** | propagation delay | a circle (sphere) around the anchor | UWB, Wi-Fi FTM, 5G multi-RTT |
| **Time difference (TDoA)** | delay difference between two anchors | a hyperbola | GNSS-like systems, LTE/NR OTDOA |
| **Angle of arrival / departure (AoA / AoD)** | direction of the wavefront | a line (bearing) | BLE direction finding, 5G AoA/AoD |
| **Received signal strength (RSS)** | power | a (very fuzzy) circle, or a fingerprint | Wi-Fi, BLE beacons |
| **Phase** | carrier phase at several frequencies | a distance, modulo an ambiguity | BLE Channel Sounding, RFID |

A position is where these shapes intersect: **trilateration** for circles, **multilateration** for hyperbolas and
**triangulation** for lines. In 2D you need two independent measurements of a point; noise makes you want more.

## 2. Time resolution comes from bandwidth

Timing a signal precisely needs sharp edges, and sharp edges need bandwidth: a pulse with bandwidth $B$ lasts about
$1/B$. Two echoes closer than about $c/B$ in path length merge into one, and the peak of the merged pulse lands somewhere
in between. That is the main reason why **multipath** biases indoor ranging: the reflection is real signal, and noise has nothing to do with it.

<div class="nf-demo" data-demo="ranging-res"></div>

Things to try:

- **Narrow bandwidth (20 MHz).** The reflection 4 m behind the direct path merges with it, and the estimate is pulled late.
- **Wide bandwidth (1 GHz).** Two clean peaks; the first one is the true distance. This is why UWB (≥ 500 MHz) ranges to centimetres indoors.
- **Averaging.** More measurements shrink the noise (the grey ticks cluster), but **not** the multipath bias, which is the same every time.

??? note "The maths: how precise can a time measurement be?"
    For a single path in white noise, the Cramér–Rao bound on the delay is

    $$
    \operatorname{var}(\hat\tau) \;\ge\; \frac{1}{8\pi^2\,\beta^2\,\mathrm{SNR}},
    $$

    where $\beta$ is the RMS (Gabor) bandwidth of the signal: precision improves with both bandwidth and SNR. Averaging
    $N$ independent measurements divides the variance by $N$, so the standard deviation falls as $1/\sqrt N$. A bias, such
    as unresolved multipath or a non-line-of-sight path, is not reduced at all.

## 3. Map of this category

**Part 1, traditional methods:** [ToA](toa-trilateration.md) · [TDoA](tdoa-multilateration.md) · [AoA](aoa-triangulation.md) ·
[RSS and fingerprinting](rss-fingerprinting.md) · [phase-based ranging](phase-based-ranging.md) · [geometry (DOP)](dilution-of-precision.md) ·
[GNSS and positioning systems](gnss-positioning.md) · [compressed sensing](compressed-sensing-localization.md) · [all methods compared](comparing-methods.md).

**Part 2, near field:** [single-anchor localization](near-field-single-anchor.md) · [accuracy limits](near-field-accuracy.md) · [tracking](near-field-tracking.md) · [applications](applications.md).

**Part 3, sensor fusion:** [Kalman filter](kalman-filter.md) · [inertial + radio](inertial-radio-fusion.md) · [particle filter](particle-filter.md).

## Further reading

- A. Bensky, *Wireless Positioning Technologies and Applications*, 2nd ed., Artech House, 2016.
- S. Gezici et al., "Localization via ultra-wideband radios," *IEEE Signal Processing Magazine*, vol. 22, no. 4, 2005.
