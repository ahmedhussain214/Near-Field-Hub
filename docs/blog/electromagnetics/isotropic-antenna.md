---
title: "Fields of an Isotropic Antenna"
description: "The idealised point source: its spherical wave, the 1/r^2 power law, why no real antenna can be isotropic, and how point sources build arrays."
---

# Fields of an Isotropic Antenna

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Electromagnetics

!!! abstract "In this post"
    - The isotropic radiator: the reference behind every **dBi**
    - Its field, a **scalar spherical wave**, and the $1/r^2$ power law
    - Why a real isotropic *electromagnetic* antenna **cannot exist**, and why we use it anyway
    - How adding point sources gives interference, and then arrays

    **Assumes:** [Fields & Radiation Patterns](fields-and-radiation-patterns.md).

---

## 1. The reference antenna

An **isotropic radiator** is an imaginary point that radiates the same power in every direction. If it radiates a power
$P_t$, that power passes through every sphere around it, so the power density at distance $r$ is

$$
S(r) = \frac{P_t}{4\pi r^2}.
$$

Double the distance and the same power covers four times the area: the power density drops to a quarter, the field amplitude
to half. Every other antenna is compared with this one. A gain of $G$ dBi means "$G$ dB more power density in the best
direction than an isotropic radiator fed with the same power".

## 2. The field: a spherical wave

The field of a point source is the simplest solution of the wave equation that spreads out from one point:

$$
u(r,t) = \frac{A}{r}\cos(\omega t - kr) \qquad\Longleftrightarrow\qquad u(r) = A\,\frac{e^{-jkr}}{r}.
$$

Two things are in this formula, and both matter for the near field:

- **Amplitude** falls as $1/r$.
- **Phase** grows as $kr$: the wavefronts are spheres centred on the source. Seen from far away, a small patch of a sphere
  looks flat (the plane-wave approximation); seen from close by, it is visibly curved. This curvature is the root of
  [near-field beamforming](../introduction/wavefront-propagation.md).

<div class="nf-demo" data-demo="iso-sources"></div>

Things to try:

- With **one source**, hover at different distances: the amplitude follows $1/R$, and the phase advances by 360° per wavelength.
- Choose **two sources λ/2 apart** and switch to **Intensity**. The waves add in some directions and cancel in others: a
  pattern appears even though each source on its own has none.
- Choose **two sources 3λ apart**. Many more fringes appear, because a larger separation means the path difference changes
  faster with angle.
- Choose **8 sources** and look at the intensity. Close to the line of sources the field is complicated; further away it
  settles into a beam. That transition is the near field of the array.

??? note "The maths: the free-space Green's function"
    $e^{-jkr}/(4\pi r)$ is the **Green's function** of the scalar Helmholtz equation: it solves

    $$
    \nabla^2 G + k^2 G = -\delta(\mathbf r) .
    $$

    For any source distribution $s(\mathbf r')$, the field is a superposition of these point responses,
    $u(\mathbf r) = \int s(\mathbf r')\,\dfrac{e^{-jk|\mathbf r - \mathbf r'|}}{4\pi|\mathbf r - \mathbf r'|}\,d^3r'$.
    This is the same structure as the vector potential of an antenna, which is why the isotropic point source is the natural
    building block of array and aperture models.

## 3. Why a true isotropic EM antenna cannot exist

Sound can be isotropic: a pulsating sphere pushes air equally in every direction, because pressure is a **scalar**. An
electromagnetic far field is different. It is a **vector** that must be tangent to the sphere around the antenna (transverse
to the direction of travel), and it must vary smoothly with direction.

The **hairy-ball theorem** of topology says that a continuous tangent vector field on a sphere must vanish somewhere: you
cannot comb a hairy ball flat without a cowlick. So every real antenna has at least one direction with a null (or a point
where the polarisation is undefined). The short dipole, with its nulls along the wire axis, is the familiar example.

!!! tip "So why use it?"
    The isotropic source is a **model**, not a device. Its two useful features, the $1/r$ amplitude and the $kr$ phase,
    describe the field of *any* small element well. The direction-dependent part is handled separately as an
    **element pattern**, multiplied in afterwards (see [Antenna Arrays](antenna-arrays.md)).

## 4. From one source to an array

Put $N$ isotropic sources at positions $\mathbf p_n$ and drive them with complex weights $w_n$. By superposition, the field at
a point $\mathbf r$ is

$$
u(\mathbf r) = \sum_{n=1}^{N} w_n\,\frac{e^{-jk\lVert\mathbf r - \mathbf p_n\rVert}}{\lVert\mathbf r - \mathbf p_n\rVert}.
$$

Collect the terms $e^{-jk\lVert\mathbf r - \mathbf p_n\rVert}/\lVert\mathbf r - \mathbf p_n\rVert$ into a vector and you have the
**near-field array response vector**, the starting point of the [Introduction](../introduction/array-response-vectors.md).
When the observation point is far away, the distances can be approximated linearly and it reduces to the familiar far-field
steering vector.

## Further reading

- C. A. Balanis, *Antenna Theory: Analysis and Design*, 4th ed., Wiley, 2016, section 2.5.
- See the relevant section of the [reading list](../../papers.md).
