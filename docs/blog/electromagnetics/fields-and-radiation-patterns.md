---
title: "Fields & Radiation Patterns"
description: "What a radiation pattern is, how directivity, gain and beamwidth are defined, and why a pattern only exists in the far field. Interactive wire dipole."
---

# Fields & Radiation Patterns

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 6 min read &nbsp; · &nbsp; **Category:** Electromagnetics

!!! abstract "In this post"
    - What a **radiation pattern** is, and why it is defined only in the far field
    - **Directivity, gain, beamwidth and side lobes**, the numbers every antenna datasheet quotes
    - How the pattern of a wire dipole changes with its length

    **Assumes:** [Near and Far Field from Maxwell's Equations](near-and-far-field.md).

---

## 1. From fields to a pattern

In the [previous posts](near-and-far-field.md) we saw that far from any antenna only the $1/r$ terms of the field survive.
There, every antenna field takes the same simple form:

$$
\mathbf{E}(r,\theta,\phi) \;\approx\; \underbrace{\frac{e^{-jkr}}{r}}_{\text{spherical wave}}\;\underbrace{\mathbf{F}(\theta,\phi)}_{\text{pattern}} .
$$

The first factor is the same for every antenna: a spherical wave that spreads out and weakens as $1/r$. The second factor,
the **pattern** $\mathbf{F}(\theta,\phi)$, depends only on direction. It tells you *where* the antenna sends its energy, and it
is all that distinguishes one antenna from another once you are far enough away.

This split only works in the far field. In the [radiating near field](field-regions-e-h.md) the angular shape still changes
with $r$, so "the pattern" is not a single function of angle. That is why datasheet patterns are always far-field patterns,
measured beyond $2D^2/\lambda$ or computed from a [near-field scan](near-field-measurements.md).

## 2. The numbers that describe a pattern

| Quantity | What it says | Definition |
|---|---|---|
| **Radiation intensity** $U(\theta,\phi)$ | power per unit solid angle (W/sr) | $U = r^2 S_r = \dfrac{\lvert\mathbf F\rvert^2}{2\eta}$ |
| **Directivity** $D$ | how much stronger the peak is than an isotropic source radiating the same power | $D = \dfrac{4\pi\,U_{\max}}{P_\text{rad}}$ |
| **Gain** $G$ | directivity after losses in the antenna | $G = e_\text{rad}\,D$ |
| **Half-power beamwidth** | angular width of the main lobe at −3 dB | from the pattern |
| **Side-lobe level** | strongest lobe outside the main lobe, relative to the peak | from the pattern |

An isotropic source spreads its power equally over $4\pi$ steradians, so $D = 1$ (0 dBi). Every real antenna concentrates
power somewhere and must take it away from somewhere else: **directivity is a redistribution, not an amplification**.
Narrow beams and high directivity go together; roughly, $D \approx 41\,000/(\theta_\text{HP}\,\phi_\text{HP})$ with the two
beamwidths in degrees.

## 3. Interactive: a wire dipole of any length

<div class="nf-demo" data-demo="wire-pattern"></div>

Things to try:

- **Short dipole → λ/2.** The doughnut barely changes (D from 1.5 to 1.64), but the input resistance jumps from a few ohms to
  about 73 Ω, which is why the half-wave dipole is so popular: it is easy to feed.
- **λ → 1.25λ.** The main lobe narrows and the directivity grows to about 3.3 (5.2 dBi). Small side lobes appear.
- **1.5λ and beyond.** The current on the wire now has parts flowing in opposite directions; their radiation cancels at
  broadside and the main lobe splits away from 90°. Longer is not automatically better.
- **Efficiency.** Lowering the radiation efficiency leaves the pattern and directivity unchanged but lowers the gain.

??? note "The maths: pattern and directivity of a wire dipole"
    For a thin, centre-fed wire of length $L$ along $z$ with the standing-wave current $I(z) = I_m \sin\!\big(k(L/2 - |z|)\big)$,
    the far field is

    $$
    E_\theta = j\eta \frac{I_m e^{-jkr}}{2\pi r}\;\underbrace{\frac{\cos\!\big(\tfrac{kL}{2}\cos\theta\big) - \cos\!\big(\tfrac{kL}{2}\big)}{\sin\theta}}_{F(\theta)} .
    $$

    The radiated power and the directivity follow by integrating $|F|^2$ over the sphere:

    $$
    P_\text{rad} = \frac{\eta |I_m|^2}{4\pi}\int_0^\pi F^2(\theta)\sin\theta\,d\theta, \qquad
    D = \frac{2\,F^2_{\max}}{\int_0^\pi F^2\sin\theta\,d\theta}.
    $$

    The radiation resistance seen at the feed is $R_\text{in} = 2P_\text{rad}/|I(0)|^2$ with $I(0) = I_m\sin(kL/2)$; it
    becomes very large when $L$ is close to a whole number of wavelengths, because the feed then sits at a current minimum.
    The demo evaluates these integrals numerically.

## 4. Why this matters for the near field

A pattern is a far-field idea. Large arrays, from 5G massive MIMO to the extremely large arrays of 6G, are often used at
distances **shorter than** $2D^2/\lambda$, where no single pattern describes them. There the beam has a finite **depth** as
well as a width, and the right tool is the near-field array response (see [Beam Focusing](../introduction/beam-focusing.md) and
[Antenna Arrays](antenna-arrays.md)).

## Further reading

- C. A. Balanis, *Antenna Theory: Analysis and Design*, 4th ed., Wiley, 2016, chapters 2 and 4.
- See the relevant section of the [reading list](../../papers.md).
