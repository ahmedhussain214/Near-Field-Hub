---
title: "TDoA and Multilateration"
description: "Locating a target from arrival-time differences at synchronised anchors: hyperbolas, the cancelled target clock, and how many anchors you need. Interactive demo."
---

# TDoA and Multilateration

<span class="nf-status ready">published</span> \&nbsp; :material-clock-outline: 4 min read \&nbsp; · \&nbsp; **Category:** Localization

!!! abstract "In this post"
    - **Time difference of arrival**: why the target's clock drops out
    - Each difference defines a **hyperbola**; their crossing is the position
    - Anchor count, synchronisation and where TDoA is used

    **Assumes:** [Time of Arrival](toa-trilateration.md).

---

## 1. Differences cancel the unknown clock

If the target transmits at an unknown time $t_0$, each synchronised anchor $i$ records $t_i = t_0 + d_i/c$. The target's
clock is unknown, but subtracting two arrival times removes it:

$$
c\,(t_i - t_1) = d_i - d_1 = \lVert\mathbf p - \mathbf a_i\rVert - \lVert\mathbf p - \mathbf a_1\rVert .
$$

A constant difference of distances to two fixed points is a **hyperbola** with the anchors as foci. Each additional anchor
adds one hyperbola; the target is where they cross. The target only transmits (uplink TDoA) or only listens (downlink TDoA,
as in GNSS and LTE/NR OTDOA), so it needs no two-way link and no synchronisation of its own.

<div class="nf-demo" data-demo="tdoa"></div>

Things to try:

- **Target clock offset.** Move it: nothing changes. That is the whole point of TDoA.
- **Three anchors** give exactly two hyperbolas, enough in 2D. Note that 2D needs **one more anchor than coordinates**.
- **Outside the anchors.** Drag the target away: the hyperbolas become nearly parallel and the cloud stretches radially. TDoA is
  more sensitive to geometry than ToA.

??? note "The maths: TDoA least squares"
    With measured differences $\Delta d_i$ ($i = 2, \dots, n$), minimise $\sum_i\big(\lVert\mathbf p - \mathbf a_i\rVert - \lVert\mathbf p - \mathbf a_1\rVert - \Delta d_i\big)^2$.
    The Jacobian rows are $(\mathbf u_i - \mathbf u_1)^\mathsf T$. All differences share the reference anchor's noise, so
    their errors are correlated with covariance $\sigma^2(\mathbf I + \mathbf 1\mathbf 1^\mathsf T)$, which a weighted
    solution accounts for. Closed-form alternatives (Chan's method, spherical interpolation) avoid iteration.

## 2. Where TDoA is used

- **Downlink**: GNSS (with the receiver clock as an extra unknown, [see GNSS](gnss-positioning.md)), LTE/NR observed TDoA with positioning reference signals.
- **Uplink**: network-side location of phones (U-TDOA, UL-TDOA) and of UWB tags in industrial real-time location systems.
- **Requirement**: anchors synchronised to a fraction of a nanosecond (cables, GNSS-disciplined clocks, or over-the-air sync).

## Further reading

- Y. T. Chan and K. C. Ho, "A simple and efficient estimator for hyperbolic location," *IEEE Trans. Signal Processing*, vol. 42, no. 8, 1994.
