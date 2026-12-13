---
title: Wavefront Propagation
description: How a wave propagates from a source to an array, and the exact, Fresnel and planar models used to approximate it.
---

# Wavefront Propagation

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 8 min read &nbsp; · &nbsp; **Category:** Introduction

!!! abstract "In this post"
    - How a wave propagates from a point source, and why its wavefront flattens with distance
    - The exact source-to-element distance, and how approximating it gives the **planar**, **Fresnel** and **exact** models
    - Where each model is accurate, including the origin of the Rayleigh distance $2D^2/\lambda$

    **Assumes:** [Basics of the Radiative Near Field](basics.md).

---

## 1. A point source radiates spherical waves

A small antenna radiating at frequency $f$ launches a wave that spreads out equally in all directions.
Far enough from the source to ignore reactive effects, the field at distance $r$ is

$$
E(r) \;\propto\; \frac{e^{-jkr}}{r}, \qquad k = \frac{2\pi}{\lambda}.
$$

- The **phase** $e^{-jkr}$ is the same everywhere on a sphere of radius $r$. These surfaces of constant phase are the **wavefronts**. Neighbouring wavefronts are one wavelength $\lambda$ apart.
- The **amplitude** $1/r$ falls as the energy spreads over a larger sphere.

A sphere of radius $r$ has curvature $1/r$. As the wave travels, its wavefront becomes **flatter**.
Whether the wavefront looks curved or flat to a receiver depends on how large the receiver is
compared with the radius of the sphere. A small antenna sees an almost flat wave at almost any distance.
A large array spans a wide patch of the sphere, so it can still see the curvature many metres away.

## 2. What the array sees

Place a uniform linear array along the $y$-axis, centred at the origin. Element $n$ sits at height $y_n$,
and the aperture is $D$. A source at distance $r$ and angle $\theta$ from broadside reaches element $n$
after travelling

$$
r_n \;=\; \sqrt{r^2 + y_n^2 - 2\,r\,y_n \sin\theta}.
$$

Each element receives the wave with phase $e^{-jkr_n}$. Signal processing at the array depends only on the
**differences** $r_n - r$, because a common phase can be removed. The three wave models differ only in
how they approximate $r_n - r$.

## 3. Three models of the same wave

Expanding $r_n$ in powers of $y_n/r$ gives

$$
r_n - r \;=\; \underbrace{-\,y_n \sin\theta}_{\text{angle}}
\;+\; \underbrace{\frac{y_n^2\cos^2\theta}{2r}}_{\text{curvature}}
\;+\; \underbrace{\frac{y_n^3 \sin\theta\cos^2\theta}{2r^2}}_{\text{3rd order}} \;+\;\cdots
$$

Each model keeps a different number of terms:

| Model | Path difference $r_n - r$ | Depends on | Treats the wavefront as |
|---|---|---|---|
| **Planar** (far field) | $-\,y_n\sin\theta$ | angle | a flat plane |
| **Fresnel** (parabolic) | $-\,y_n\sin\theta + \dfrac{y_n^2\cos^2\theta}{2r}$ | angle **and** distance | a parabola |
| **Exact** (spherical) | $\sqrt{r^2+y_n^2-2ry_n\sin\theta}\,-\,r$ | angle **and** distance | a sphere |

- The **planar** model keeps only the linear term. The phase across the array is then a straight line whose slope gives the direction. Distance has disappeared, so the array cannot tell two users at the same angle apart.
- The **Fresnel** model adds the quadratic term. The phase becomes a *chirp* whose curvature encodes the distance $r$. This is the standard model for near-field beamforming, channel estimation and localization.
- The **exact** model uses no approximation. It is needed very close to the array, and it is the reference against which the other two are judged.

!!! info "Why a tiny curvature matters"
    The quadratic term is often a small fraction of the total path difference. But arrays combine signals by
    **phase**, and an error of only $\lambda/2$ in path length is a 180° phase error. That is enough
    to turn constructive combining into destructive combining at the array edges.

## 4. Where each model is accurate

A model is accurate when the terms it drops cause a phase error below a tolerance, conventionally $\pi/8$ (22.5°).

**Planar model: the Rayleigh distance.** At broadside ($\theta = 0$) the planar model drops the
term $y_n^2/(2r)$. Its phase error is largest at the array edges, $y_n = \pm D/2$:

$$
\Delta\phi_{\max} \;=\; k\,\frac{(D/2)^2}{2r} \;=\; \frac{\pi D^2}{4\lambda r} \;\le\; \frac{\pi}{8}
\quad\Longleftrightarrow\quad
\boxed{\,r \;\ge\; \frac{2D^2}{\lambda}\,}
$$

Beyond the Rayleigh distance the wavefront is flat enough across the array to be treated as a plane.
Off broadside the curvature term is scaled by $\cos^2\theta$, so the planar model holds from
$2D^2\cos^2\theta/\lambda$ onward.

**Fresnel model.** The Fresnel model drops the third-order term instead. Requiring that term to stay below
$\pi/8$ gives the classical bound $r \ge 0.62\sqrt{D^3/\lambda}$ for aperture antennas. Recent analyses
of phased arrays steered off-axis report about $1.75\sqrt{D^3/\lambda}$. These bounds only say where the
*approximation* is accurate; they do not mark the start of the radiative near field. For arrays the radiative near field starts at about
$\lambda/2$ ([Basics](basics.md)).

**Exact model.** The exact model is valid throughout the radiative near field. Very close to a large array
the amplitude $1/r_n$ also changes noticeably from element to element. Models that keep one common
amplitude are called *uniform spherical wave* (USW) models. Models that keep a per-element amplitude
are called *non-uniform spherical wave* (NUSW) models.

| Distance from the array | Accurate models |
|---|---|
| $\lambda/2 \;\lesssim\; r \;\lesssim$ Fresnel bound | exact only |
| Fresnel bound $\;\lesssim\; r \;<\; 2D^2/\lambda$ | exact, Fresnel |
| $r \;\ge\; 2D^2/\lambda$ | exact, Fresnel, planar |

The tolerance $\pi/8$ is a convention. Communication-oriented works often define the boundary through a
performance metric such as beamforming gain loss instead (see [Regions & Boundaries](../communication/regions-and-boundaries.md)).

## 5. See it

The top panel draws the wavefronts of a point source **to scale**, one ring per wavelength. Move the array away
from the source and watch the arc across it (bold) approach the straight line of the planar model (dashed).
The bottom panel shows the phase of the arriving wave across the aperture according to each model.

- Close to the source, the exact phase is strongly curved. The planar model is wrong by hundreds of degrees, and even the Fresnel model shows a visible error at the edges.
- At moderate distances the Fresnel curve sits on top of the exact one, but the planar error is still well above 22.5°.
- Beyond $2D^2/\lambda$ (shaded region) all three agree within the 22.5° tolerance.

<div class="nf-demo" data-demo="wavefront"></div>

The animation uses a small aperture ($D$ of a few wavelengths) so the whole picture fits on screen.
The geometry is identical for a real array: what matters is the ratio $D/\lambda$. A 0.5 m array at 28 GHz has
$D \approx 47\lambda$, so its Rayleigh distance is about 47 m.

## 6. Key takeaways

- A point source radiates spherical wavefronts whose curvature $1/r$ decreases with distance.
- The array sees this curvature through the path differences $r_n - r$. The **planar**, **Fresnel** and **exact** models keep the linear term, the linear and quadratic terms, and the full expression, respectively.
- Dropping the curvature term is accurate only beyond the Rayleigh distance $2D^2/\lambda$. Closer in, the distance information carried by the curvature is what near-field systems exploit.

**Next:** [Array Response Vectors](array-response-vectors.md) turns these path differences into the
vectors used for beamforming, channel estimation and sensing.
