---
title: "Time of Arrival and Trilateration"
description: "Ranging from time of flight, the clock-offset problem, two-way ranging, and least-squares trilateration. Interactive demo with draggable anchors."
---

# Time of Arrival and Trilateration

<span class="nf-status ready">published</span> \&nbsp; :material-clock-outline: 5 min read \&nbsp; · \&nbsp; **Category:** Localization

!!! abstract "In this post"
    - Distance from **time of flight**: $d = c\,\Delta t$
    - Why one-way ranging needs **synchronised clocks**, and how **two-way ranging** avoids it
    - **Trilateration** by least squares, and what the error cloud looks like

    **Assumes:** [Localization Basics](localization-basics.md).

---

## 1. Distance from time

Radio travels 30 cm per nanosecond. If an anchor knows when a signal left the target and when it arrived, the distance
is $d = c\,(t_\text{rx} - t_\text{tx})$, and the target lies on a circle (a sphere in 3D) around the anchor. Three anchors
in 2D, or four in 3D, pin it down.

The catch is the clocks. A one-way measurement compares two different clocks, and a 1 ns offset between them is a 30 cm
error, added to **every** range. Two fixes:

- **Synchronise** the anchors and the target (expensive for a target).
- **Two-way ranging (round-trip time):** the anchor sends a message, the target replies after a known turnaround time, and
  the anchor times the round trip on its **own** clock: $d = c\,(t_\text{round} - t_\text{reply})/2$. Variants with
  three or four messages (double-sided TWR) also cancel clock-frequency errors. UWB, Wi-Fi FTM and 5G multi-RTT all work this way.

<div class="nf-demo" data-demo="toa"></div>

Things to try:

- **Clock offset.** Switch to "one-way, clock offset": every circle is too large by the same amount, and the cloud moves off the target.
  Two-way ranging brings it back.
- **Geometry.** Drag the target outside the anchors: the cloud stretches into a long ellipse. More on this in [DOP](dilution-of-precision.md).
- **More anchors.** With 5–6 anchors the cloud shrinks: least squares averages over redundant ranges.

??? note "The maths: trilateration by Gauss–Newton"
    With anchors $\mathbf a_i$ and measured ranges $r_i$, minimise $\sum_i\big(\lVert\mathbf p - \mathbf a_i\rVert - r_i\big)^2$.
    Linearising around the current guess $\mathbf p_k$ with unit vectors $\mathbf u_i = (\mathbf p_k - \mathbf a_i)/\lVert\mathbf p_k - \mathbf a_i\rVert$:

    $$
    \mathbf p_{k+1} = \mathbf p_k - (\mathbf J^\mathsf T\mathbf J)^{-1}\mathbf J^\mathsf T\boldsymbol\epsilon,\qquad
    \mathbf J = \begin{bmatrix}\mathbf u_1^\mathsf T\\ \vdots\\ \mathbf u_n^\mathsf T\end{bmatrix},\quad
    \epsilon_i = \lVert\mathbf p_k - \mathbf a_i\rVert - r_i .
    $$

    A few iterations converge from almost any starting point inside the anchors. The final covariance is
    $\sigma_r^2(\mathbf J^\mathsf T\mathbf J)^{-1}$; its size relative to $\sigma_r$ is the dilution of precision.

## 2. In practice

- **Bandwidth** sets the range precision and the ability to separate the direct path from reflections ([basics](localization-basics.md)).
- **Non-line-of-sight**: when the direct path is blocked, the first arriving path is a reflection, always *longer* than the
  truth. NLOS detection and mitigation is usually the largest accuracy factor indoors.
- **Calibration**: antenna and circuit delays add a fixed offset per device that must be measured and removed.

## Further reading

- A. Bensky, *Wireless Positioning Technologies and Applications*, 2nd ed., Artech House, 2016.
- IEEE 802.15.4z-2020 (UWB enhanced ranging) and IEEE 802.11az (next-generation positioning).
