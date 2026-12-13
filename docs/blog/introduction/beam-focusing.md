---
title: Beam Focusing
description: How a large array concentrates energy at a point instead of along a direction, and how focusing differs from steering.
---

# Beam Focusing

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 6 min read &nbsp; · &nbsp; **Category:** Introduction

!!! abstract "In this post"
    - How focusing works: the array behaves like a **lens**
    - **Steering vs focusing**, side by side in one interactive panel
    - Why a focused beam stops in range, and when it cannot

    **Assumes:** [Beam Steering](beam-steering.md).

---

## 1. From a direction to a point

[Beam steering](beam-steering.md) lines the waves up along a **direction** with a straight phase ramp. That
works because, far away, the waves arriving from one direction are flat.

Close to a large array the waves are **curved**. If we want all elements to arrive in step at one particular
**point**, each element must compensate for its own distance to that point. Elements at the edges are
further away than the centre, so their phases bend into a **curve**: a straight ramp (which still sets the
direction) plus a bowl-shaped part (which sets the distance).

This is exactly what a magnifying glass does with light: thicker in the middle, thinner at the edges, so all
rays meet at the focal point. A phased array can be a **prism** (steering) or a **lens** (focusing) with the
same phase shifters; only the phase pattern changes.

- The closer the focal point, the **stronger the curvature** of the phase.
- Pushing the focal point to infinity flattens the curve into a straight ramp: **a steered beam is a beam
  focused at infinity.**

??? note "The maths"
    For a user at $(r_0,\theta_0)$ the best unit-norm weights are the near-field array response,
    $\mathbf{w} = \mathbf{b}(r_0,\theta_0)$, with $w_n = \tfrac{1}{\sqrt N}e^{-jk(r_n-r_0)}$. In the Fresnel
    approximation the phase is

    $$
    \arg w_n \approx \underbrace{k\,y_n\sin\theta_0}_{\text{ramp: direction}} \;-\; \underbrace{k\,\frac{y_n^2\cos^2\theta_0}{2r_0}}_{\text{bowl: distance}},
    $$

    and the bowl vanishes as $r_0 \to \infty$, giving back the steering weights $\mathbf{a}(\theta_0)$.

## 2. Steering vs focusing: try it

The panel shows the gain of a 28 GHz array over the plane in front of it. Use the **angle** to aim and the
**focal distance** to choose between the two mechanisms:

- At **F = ∞** (right end of the slider) the array steers: the energy flows along the dashed ray and never stops.
- Bring **F closer** and the beam turns into a **focal spot** (white contour) that starts and ends in range.
- Press the buttons to watch a steered beam sweep in angle, or a focused beam sweep in distance.

<div class="nf-demo" data-demo="beamfocus"></div>

Things to try:

1. Put the focus at 3 m, then slide it out. The spot **gets longer** with distance, and beyond a certain
   point (F<sub>max</sub>) it never closes: the beam is effectively steered again.
2. Reduce the number of elements. A smaller array **cannot focus** except very close to itself.
3. Tilt the angle to ±50°. The array looks shorter from the side, so the spot grows in both angle and range.

## 3. Along the beam axis

The difference is clearest if we walk along the beam and measure the gain. A focused beam reaches full gain at
its target and falls off on both sides. A steered beam pointing the same way only reaches full gain far away.

<figure markdown>
![Gain along range](../../assets/figures/fig_focus_range.png){ width="680" }
<figcaption>Gain along the broadside axis of a 256-element array at 28 GHz. Each focused beam peaks at its focal distance F; the steered beam (dashed) is 10–17 dB weaker at those distances and only reaches full gain far away.</figcaption>
</figure>

## 4. At a glance

| | Beam steering | Beam focusing |
|---|---|---|
| Phase across the array | straight ramp | ramp + bowl (curved) |
| Like optics | prism | lens |
| Energy goes | along a direction | to a point |
| Spot size | narrow in angle, unlimited in range | narrow in angle **and** limited in range |
| Where it works | anywhere, best in the far field | near field of a large array |
| Hardware | phase shifters | the same phase shifters |

## 5. Key takeaways

- Focusing curves the phase across the array so that all elements arrive in step at **one point**.
- Steering is the special case of focusing at infinity.
- A focused spot is limited in angle **and** range; it lengthens with distance and disappears beyond F<sub>max</sub>.
- Bigger arrays focus further and more sharply.

**Next:** [Beam Depth](beam-depth.md) looks at the shape of the focal spot in 3D: how wide and how long it is.
