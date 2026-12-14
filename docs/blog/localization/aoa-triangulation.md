---
title: "Angle of Arrival and Triangulation"
description: "Direction finding with antenna arrays, the phase interferometer and its ambiguity, and locating a target from crossing bearings. Interactive demo."
---

# Angle of Arrival and Triangulation

<span class="nf-status ready">published</span> \&nbsp; :material-clock-outline: 5 min read \&nbsp; · \&nbsp; **Category:** Localization

!!! abstract "In this post"
    - Measuring direction with **two or more antennas**
    - The **phase interferometer** and its ambiguity when antennas are more than λ/2 apart
    - **Triangulation**, and why angle errors grow into position errors with distance

    **Assumes:** [Localization Basics](localization-basics.md).

---

## 1. Direction from phase

A plane wave arriving at angle $\theta$ reaches one antenna a little earlier than its neighbour, a distance $d$ away. The
extra path is $d\sin\theta$, so the phase difference is

$$
\Delta\phi = \frac{2\pi d}{\lambda}\sin\theta .
$$

Measuring $\Delta\phi$ gives $\theta$. Phase is only known modulo $2\pi$, so if $d > \lambda/2$ several angles produce the same
reading: wide spacing is more **precise** but **ambiguous**. Arrays with many elements resolve this, and beamforming or
subspace methods (MUSIC, ESPRIT) also separate several sources. Bluetooth 5.1 direction finding, 5G uplink AoA and
downlink AoD all build on this principle.

## 2. Position from crossing bearings

Each anchor's bearing is a line; two lines cross at the target. Unlike ranging, **no timing or synchronisation** is
needed, but an angle error $\sigma_\theta$ becomes a position error of about $r\,\sigma_\theta$ at distance $r$.

<div class="nf-demo" data-demo="aoa"></div>

Things to try:

- **Distance.** Drag the target far from both anchors: the wedges widen, and so does the cloud.
- **Shallow crossing.** Put the target near the line joining the two anchors: the bearings are almost parallel, and the error explodes along the line.
- **Interferometer spacing.** Above 0.5 λ the curve wraps: one phase reading maps to two or more angles.

??? note "The maths: least-squares triangulation"
    The bearing from anchor $\mathbf a_i$ is the line $\mathbf n_i^\mathsf T\mathbf p = \mathbf n_i^\mathsf T\mathbf a_i$ with normal
    $\mathbf n_i = (-\sin\theta_i, \cos\theta_i)$. Stacking all anchors gives a linear least-squares problem,

    $$
    \hat{\mathbf p} = \Big(\sum_i \mathbf n_i\mathbf n_i^\mathsf T\Big)^{-1}\sum_i \mathbf n_i\mathbf n_i^\mathsf T\mathbf a_i ,
    $$

    which the demo uses. A statistically better version weights each line by $1/(r_i\sigma_\theta)^2$, since far anchors are less reliable.

## 3. Pros and cons

- **For:** no clock sync, works passively (the target need not cooperate), a single multi-antenna anchor gives a full bearing.
- **Against:** needs calibrated arrays; accuracy falls with distance; multipath produces false bearings.
- **Near-field twist:** a large enough array also measures **range** from wavefront curvature, so one anchor can give a full position. See [Part 2](near-field-single-anchor.md).

## Further reading

- H. L. Van Trees, *Optimum Array Processing*, Wiley, 2002.
