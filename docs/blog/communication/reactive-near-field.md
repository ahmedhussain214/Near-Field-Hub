---
title: "The Reactive Near Field: λ/2π and 0.62√(D³/λ)"
description: "Where stored energy dominates radiation: the λ/2π boundary of a small antenna, the 0.62√(D³/λ) bound of an aperture, and why neither limits a communication array."
---

# The Reactive Near Field: λ/2π and 0.62√(D³/λ)

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - Why the reactive boundary of a small antenna is **r = λ/2π**
    - E and H in quadrature, |E/H| ≠ 377 Ω, and reactive power
    - Where **0.62√(D³/λ)** comes from, and why it is pessimistic for large arrays
    - Why users are never in the reactive near field of a base-station array

    **Assumes:** [PW, USW and NUSW: Three Near-Field Channel Models](nf-channel-models.md).

---

## 1. Three terms, one crossing point

A short dipole has three electric-field terms that fall off as $1/r$, $1/r^2$ and $1/r^3$
([Near and Far Field](../electromagnetics/near-and-far-field.md)). Written relative to the radiating term they are

$$
E_\theta \propto \frac{1}{kr}\left[\,1 \;+\; \frac{1}{jkr} \;-\; \frac{1}{(kr)^2}\,\right] e^{-jkr},
\qquad k = \frac{2\pi}{\lambda}.
$$

All three have the same size when $kr = 1$:

$$
\boxed{\,r = \frac{\lambda}{2\pi} \approx 0.16\,\lambda\,}
$$

Closer than this, the $1/r^3$ term dominates: the field is a quasi-static charge field that stores energy and returns it to the
antenna every cycle. Farther away, the $1/r$ term dominates and energy flows outwards.

<div class="nf-demo" data-demo="c-reactive"></div>

Things to try:

- **r = λ/2π.** The three terms are equal, E lags H by 45° and |E/H| = 0.71 η = 267 Ω. The reactive power flow equals the
  real one.
- **r = 0.03 λ (kr = 0.2).** E lags H by 89.6°, almost quadrature, |E/H| = 4.8 η: a high-impedance, mostly electric field, with
  127 times more reactive than real power.
- **r = 10 λ.** |E/H| = 377 Ω, E and H in phase, reactive power 4·10⁻⁶ of the real power: a plane wave locally.

## 2. Apertures: 0.62√(D³/λ)

For an antenna of size D, textbooks place the reactive/radiating boundary at

$$
r = 0.62\sqrt{\frac{D^3}{\lambda}} .
$$

This number is not a field-energy boundary. It is where the **cubic** term of the distance expansion,
$\frac{y^3\sin\theta\cos^2\theta}{2r^2}$, causes at most π/8 of phase error. The worst angle is $\sin\theta = 1/\sqrt3$, and
with $y = D/2$ this gives $r^2 \ge \frac{2}{3\sqrt3}\,\frac{D^3}{\lambda}$, hence 0.62. So it marks where the Fresnel (second-order)
approximation becomes accurate, which is why it is also called the inner Fresnel boundary.

| | Small antenna (D ≪ λ) | λ/2 element | Array, D = 1 m at 15 GHz |
|---|---|---|---|
| λ/2π | 3.2 mm at 15 GHz | 3.2 mm | 3.2 mm |
| 0.62√(D³/λ) | not meaningful | 4.4 mm | 4.4 m |

For an array, each λ/2 element has its own reactive region of a few millimetres. The 4.4 m figure is a statement about the
phase approximation, and it is overly cautious: for large arrays the Fresnel approximation is already accurate at 1.2D
(1.2 m here, see [the next post](amplitude-boundaries.md)), which is where the Primer of Björnson et al. starts the Fresnel
region. The 0.62 bound exceeds 1.2D whenever D > 3.75λ.

## 3. What this means for communication

Users stand at least decimetres from a base-station array, hundreds of wavelengths at mmWave. They are always in the
**radiating** near field. The reactive region matters for mutual coupling between neighbouring elements, for wireless power
transfer and for on-body links, not for cellular users.

??? note "The maths: complex Poynting vector of a short dipole"
    For a dipole of length $\ell \ll \lambda$ carrying current $I$,

    $$
    H_\varphi = \frac{jkI\ell\sin\theta}{4\pi r}\Big[1 + \frac{1}{jkr}\Big]e^{-jkr},\qquad
    E_\theta = \eta\,\frac{jkI\ell\sin\theta}{4\pi r}\Big[1 + \frac{1}{jkr} - \frac{1}{(kr)^2}\Big]e^{-jkr},
    $$

    and the radial component of $\tfrac12 \mathbf E\times\mathbf H^*$ is

    $$
    W_r = \frac{\eta}{8}\left|\frac{I\ell}{\lambda}\right|^2\frac{\sin^2\theta}{r^2}\left[1 - \frac{j}{(kr)^3}\right].
    $$

    The ratio of reactive to real power flow is exactly $1/(kr)^3$. The wave impedance is
    $E_\theta/H_\varphi = \eta\,\frac{1 + 1/(jkr) - 1/(kr)^2}{1 + 1/(jkr)}$, which equals $\eta(1-j)/2$ at $kr = 1$.

## Further reading

- C. A. Balanis, *Antenna Theory: Analysis and Design*, 4th ed., Wiley, 2016, Ch. 4.
- K. T. Selvan and R. Janaswamy, "Fraunhofer and Fresnel distances: unified derivation for aperture antennas," *IEEE Antennas Propag. Mag.*, vol. 59, no. 4, 2017.
- E. Björnson, Ö. T. Demir and L. Sanguinetti, "A primer on near-field beamforming for arrays and reconfigurable intelligent surfaces," *Proc. Asilomar Conf. Signals, Systems, and Computers*, 2021. [arXiv:2110.06661](https://arxiv.org/abs/2110.06661)

---

:octicons-arrow-left-24: [PW, USW and NUSW: Three Near-Field Channel Models](nf-channel-models.md) &nbsp;·&nbsp; [1.2D, 2D and the Uniform-Power Distance](amplitude-boundaries.md) :octicons-arrow-right-24:
