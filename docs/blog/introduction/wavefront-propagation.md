---
title: Wavefront Propagation
description: Spherical vs Fresnel vs planar wavefront models, and a derivation of the Rayleigh distance.
---

# Wavefront Propagation

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 12 min read &nbsp; · &nbsp; **Category:** Introduction

!!! abstract "In this post"
    - The spherical wave radiated by a point source
    - Exact distance from a source to each element of an array, and its Taylor expansion
    - Three wavefront models: **exact (spherical)**, **Fresnel (parabolic)**, **planar (far-field)**
    - A derivation of the Rayleigh distance $2D^2/\lambda$ from a phase-error tolerance
    - An interactive animation of wavefront curvature across an array

    **Assumes:** [Basics of the Radiative Near Field](basics.md).

---

## 1. A point source radiates spherical waves

A time-harmonic point source at the origin in free space radiates a scalar field that, away from the
source, has the form of the free-space Green's function

$$
E(r) \;\propto\; \frac{e^{-jkr}}{4\pi r}, \qquad k = \frac{2\pi}{\lambda},
$$

with the $e^{j\omega t}$ time convention. Two things matter here:

- **Phase** $e^{-jkr}$: surfaces of constant phase (wavefronts) are **spheres** centred on the source.
- **Amplitude** $1/r$: the field weakens with distance.

Close to the source the sphere is visibly curved. Far away, any small patch of it looks flat, which
is exactly the planar-wave approximation. The question is when a patch the size of our array
counts as "small".

## 2. Geometry and notation

We use the following convention throughout the site:

- A **uniform linear array (ULA)** of $N$ elements lies on the $y$-axis, centred at the origin, with spacing $d$ (usually $\lambda/2$).
- Element $n$ is at $y_n = \delta_n d$, with $\delta_n = n - \frac{N-1}{2}$, $n = 0,\dots,N-1$.
- The aperture is $D = (N-1)d$.
- A source (user, target, scatterer) is at distance $r$ from the array centre and angle $\theta$ from **broadside** (the $x$-axis).

By the law of cosines, the **exact** distance from the source to element $n$ is

$$
r_n \;=\; \sqrt{r^2 + y_n^2 - 2\,r\,y_n \sin\theta}.
$$

All near-field effects come from this one expression.

## 3. Taylor expansion: three wavefront models

Write $r_n = r\sqrt{1 + x}$ with $x = -\frac{2y_n\sin\theta}{r} + \frac{y_n^2}{r^2}$, and expand
$\sqrt{1+x} \approx 1 + \frac{x}{2} - \frac{x^2}{8}$. Keeping terms up to second order in $y_n/r$ gives

$$
r_n \;\approx\; r \;\underbrace{-\; y_n \sin\theta}_{\text{1st order: angle}} \;+\; \underbrace{\frac{y_n^2\cos^2\theta}{2r}}_{\text{2nd order: curvature}} \;+\; \mathcal{O}\!\left(\frac{y_n^3}{r^2}\right).
$$

Truncating at different orders gives the three standard models:

=== "Exact (spherical)"

    $$ r_n - r = \sqrt{r^2 + y_n^2 - 2 r y_n \sin\theta} \;-\; r $$

    No approximation. Valid everywhere beyond about $\lambda/2$ from the elements (up to amplitude effects, see §6).

=== "Fresnel (parabolic)"

    $$ r_n - r \approx -\,y_n\sin\theta + \frac{y_n^2\cos^2\theta}{2r} $$

    A linear term (angle) plus a quadratic term (distance). This is the workhorse of
    near-field signal processing: the phase across the array looks like a **chirp**.

=== "Planar (far-field)"

    $$ r_n - r \approx -\,y_n\sin\theta $$

    Linear in $y_n$: every element sees the same wave with a direction-dependent delay. The
    distance $r$ has disappeared.

The figure compares the three models for a 128-element half-wavelength array at 28 GHz
($D = 68$ cm) with a user at $r = 5$ m, $\theta = 30^\circ$:

<figure markdown>
![Phase across the aperture](../../assets/figures/fig_wavefront_phase.png)
<figcaption>Left: path difference $r_n - r$ in wavelengths. The three curves look almost identical because the linear term dominates. Right: the residual phase error. The planar model is wrong by up to ~300° at the array edges; the Fresnel model by only ~10°. Code: <a href="../../../code/wavefront_phase.py">wavefront_phase.py</a>.</figcaption>
</figure>

!!! info "Why the left plot is misleading"
    In absolute terms the curvature is tiny: a fraction of a wavelength on top of a path difference of
    ±16 λ. But array processing works on **phase**, and an error of $\lambda/2$ is a 180° phase error.
    That is enough to turn constructive combining into destructive combining at the array edges.

## 4. Deriving the Rayleigh distance

How far away must the source be for the planar model to be "good enough"? The classical criterion
asks that the **maximum phase error** caused by dropping the quadratic term stay below $\pi/8$ (22.5°).

For a broadside source ($\theta = 0$), the planar model predicts $r_n - r = 0$, while the quadratic
term gives $y_n^2/(2r)$. The error is largest at the array edges, $y_n = \pm D/2$:

$$
\Delta\phi_{\max} \;=\; k\,\frac{(D/2)^2}{2r} \;=\; \frac{\pi D^2}{4\lambda r}.
$$

Requiring $\Delta\phi_{\max} \le \pi/8$:

$$
\frac{\pi D^2}{4\lambda r} \le \frac{\pi}{8}
\quad\Longleftrightarrow\quad
\boxed{\,r \;\ge\; \frac{2D^2}{\lambda}\,}
$$

This is the **Rayleigh** (or Fraunhofer) distance. The figure checks it numerically:

<figure markdown>
![Phase error vs distance](../../assets/figures/fig_phase_error_vs_distance.png){ width="600" }
<figcaption>Maximum phase error of the planar model against distance (broadside user). The exact error (solid) matches $\pi D^2/(4\lambda r)$ (dashed) and crosses $\pi/8$ exactly at $2D^2/\lambda$.</figcaption>
</figure>

!!! note "Angle dependence and the inner boundary"
    - For an off-broadside source the quadratic term is scaled by $\cos^2\theta$, so with the same
      tolerance the planar model already holds beyond $2D^2\cos^2\theta/\lambda$. Toward endfire
      the curvature seen by the array shrinks, and the higher-order terms take over.
    - Similarly, the **Fresnel** model is accurate as long as the *third-order* term causes less than
      $\pi/8$ of phase error. For a classical aperture antenna this gives the textbook
      $0.62\sqrt{D^3/\lambda}$; for phased arrays steered off-axis, recent analyses report about
      $1.75\sqrt{D^3/\lambda}$. This *Fresnel distance* only says where the **approximation** becomes
      accurate. For arrays the radiative near field itself starts at about $\lambda/2$ (see
      [Basics](basics.md#2-the-three-field-regions)), so closer in we use the exact model.
    - The tolerance $\pi/8$ is a convention. Communication-oriented works define boundaries from
      *performance* metrics such as beamforming gain loss instead (see
      [Regions & Boundaries](../communication/regions-and-boundaries.md)).

## 5. See it move

The animation shows wavefronts arriving at the array from a point source at broadside. The vertical axis is the
real aperture. The horizontal axis is **stretched so that one grid step is one wavelength**, so
curvature of a fraction of $\lambda$ is visible. Try:

- **28 GHz, D = 0.5 m:** slide $r$ from 2 m to 100 m and watch the deviation fall below 22.5° near 47 m.
- **Fixed $r$ = 10 m:** switch from 3.5 GHz to 300 GHz. The same geometry goes from far field to deep near field.

<div class="nf-demo" data-demo="wavefront"></div>

## 6. A note on amplitude

So far we kept only the **phase** of $e^{-jkr_n}/r_n$. The amplitude $1/r_n$ also varies across
the array, but much more gently: the ratio between the nearest and farthest element is
$r_{\max}/r_{\min}$, which stays close to 1 unless the source is within a few apertures of the array.
This gives two channel models used in the literature:

- **Uniform spherical wave (USW):** exact phase, common amplitude $1/r$. Accurate in most of the radiative near field.
- **Non-uniform spherical wave (NUSW):** exact phase *and* per-element amplitude $1/r_n$ (and, for
  directive elements or very large surfaces, per-element projected aperture and polarization effects).
  Needed very close to large arrays.

## 7. Key takeaways

- The exact source–element distance is $r_n = \sqrt{r^2 + y_n^2 - 2ry_n\sin\theta}$.
- Its expansion gives a linear (angle) term and a quadratic (curvature, distance) term.
- Dropping the quadratic term (planar model) causes phase error $\pi D^2/(4\lambda r)$ at broadside, and setting it to $\pi/8$ gives $r = 2D^2/\lambda$.
- The **Fresnel** model (linear + quadratic) is the standard near-field approximation; the **exact** model is used when accuracy matters.

**Next:** [Array Response Vectors](array-response-vectors.md) turns these path differences into the
vectors used in beamforming, channel estimation and sensing.
