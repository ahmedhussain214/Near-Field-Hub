---
title: "Antenna Arrays"
description: "Array factor and pattern multiplication, spacing and grating lobes, element patterns and mutual coupling, and the near-field array factor of large arrays."
---

# Antenna Arrays

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 7 min read &nbsp; · &nbsp; **Category:** Electromagnetics

!!! abstract "In this post"
    - **Array factor** and **pattern multiplication**
    - Element spacing, **grating lobes** and **mutual coupling**
    - The **near-field array factor**: what happens to a far-field beam when you look inside $2D^2/\lambda$

    **Assumes:** [Fields of an Isotropic Antenna](isotropic-antenna.md), [Fields & Radiation Patterns](fields-and-radiation-patterns.md).

---

## 1. Many small antennas, one big one

A single small antenna has a broad pattern and a fixed one. Put $N$ of them side by side, feed each with its own amplitude and
phase, and their fields interfere: in some directions they add up, in others they cancel. Changing the phases moves the
direction where they add up, **with no moving parts**. That is an antenna array.

In the far field, the array pattern separates into two factors:

$$
\underbrace{F_\text{array}(\theta)}_{\text{what you measure}} \;=\; \underbrace{F_\text{el}(\theta)}_{\text{one element}} \;\times\; \underbrace{AF(\theta)}_{\text{array factor}} .
$$

The **array factor** depends only on where the elements are and how they are fed, as if each element were
[isotropic](isotropic-antenna.md). The **element pattern** says how each element radiates on its own. This is **pattern
multiplication**, and it lets you design the geometry and the element separately.

For a uniform linear array (ULA) with spacing $d$, steered towards $\theta_0$:

$$
AF(\theta) = \sum_{n=0}^{N-1} e^{\,jknd(\sin\theta - \sin\theta_0)}
\quad\Rightarrow\quad
|AF(\theta)| = \left|\frac{\sin\!\big(\tfrac{N}{2}kd(\sin\theta - \sin\theta_0)\big)}{\sin\!\big(\tfrac12 kd(\sin\theta - \sin\theta_0)\big)}\right| .
$$

The peak is $N$ (an array gain of $N$ in power over one element), the beamwidth shrinks as $1/(Nd)$, and the first side
lobe of a uniformly fed array sits at about −13.3 dB.

## 2. Interactive: array factor, element pattern and distance

<div class="nf-demo" data-demo="array-factor"></div>

Things to try:

- **More elements.** Go from N = 4 to N = 64 with d = λ/2. The beam narrows roughly in proportion; the side lobes stay near −13 dB.
- **Steering.** Move θ₀ towards 60°. The beam widens, because the array looks shorter from that direction (its projected length is $D\cos\theta_0$).
- **Spacing and grating lobes.** Set d = 1λ and steer away from 0°: a second full-size beam, a **grating lobe**, appears. Grating lobes
  are avoided for every steering angle if $d \le \lambda/2$.
- **Element pattern.** Switch to the patch-like element: the array pattern is pulled down towards ±90°. This is the
  **scan loss** of real arrays.
- **Distance.** Pull the observation distance inside $2D^2/\lambda$. With far-field (steering) phases the beam widens, the nulls fill in and the
  peak drops: the near-field effect described in the [Introduction](../introduction/beam-focusing.md).

??? note "The maths: the near-field array factor"
    With elements at $x_n$ along the array and an observation point at distance $r$ and angle $\theta$, the exact distance is
    $R_n = \sqrt{r^2 + x_n^2 - 2 r x_n \sin\theta}$, and the array field is

    $$
    AF(r,\theta) = \sum_n w_n\,\frac{r}{R_n}\,e^{-jk(R_n - r)} .
    $$

    Expanding $R_n \approx r - x_n\sin\theta + \dfrac{x_n^2\cos^2\theta}{2r}$ shows the extra **quadratic phase**
    $kx_n^2\cos^2\theta/(2r)$ that the far-field model ignores. It is at most $\pi/8$ at the edge of the array when
    $r = 2D^2/\lambda$, which is where the far-field boundary comes from. The demo evaluates the exact sum with
    $w_n = e^{-jkx_n\sin\theta_0}$. Choosing $w_n = e^{\,jkR_n(r_0,\theta_0)}$ instead **focuses** the array on a point.

## 3. Element patterns and coupling

The pattern multiplication above assumes every element behaves identically and independently. Real arrays bend both
assumptions:

- **Element pattern in the array.** An element's pattern inside the array differs from its pattern on its own, because its
  neighbours scatter its field. Array designers therefore use the **embedded element pattern**, measured or simulated with
  all the other elements present and terminated.
- **Mutual coupling.** Part of the power fed into one element is picked up by its neighbours. This changes each element's input
  impedance as the beam is steered (**active impedance**) and can cause **scan blindness** at some angles. Coupling grows as
  the spacing shrinks.
- **Spacing.** λ/2 is the usual compromise: no grating lobes, moderate coupling. Much denser arrays (holographic or
  "continuous-aperture" surfaces) cannot beat the directivity of a filled aperture of the same size, except through
  **superdirectivity**, which needs very large, very precise currents and is narrowband and lossy in practice.
- **Projected aperture of large arrays.** In an extremely large array, a user in the near field sees each element from a
  different angle and distance. The edge elements may contribute much less than the centre ones because of their element
  patterns, which effectively shrinks the useful aperture. Near-field channel models include this through the per-element
  $1/R_n$ and the element pattern evaluated at each element's own angle (as the demo does).

## 4. Beyond the linear array

| Geometry | Steers in | Notes |
|---|---|---|
| **Uniform linear array (ULA)** | one plane | pattern is a cone around the array axis |
| **Uniform planar array (UPA)** | azimuth and elevation | $AF = AF_x \times AF_y$ for a rectangular grid; the workhorse of 5G/6G |
| **Uniform circular array (UCA)** | full 360° azimuth | same beamwidth in every azimuth direction; used for direction finding |

All of them follow the same recipe: the array factor is a sum of [isotropic point-source](isotropic-antenna.md) fields with
weights, multiplied by the element pattern. Inside $2D^2/\lambda$ the sum has to use the exact distances, which is what makes
the near field both harder to model and more useful: beams that can be focused in **distance** as well as angle.

## Further reading

- C. A. Balanis, *Antenna Theory: Analysis and Design*, 4th ed., Wiley, 2016, chapter 6.
- R. J. Mailloux, *Phased Array Antenna Handbook*, 3rd ed., Artech House, 2017.
- See the relevant section of the [reading list](../../papers.md).
