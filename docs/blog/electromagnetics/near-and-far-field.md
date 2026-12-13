---
title: "Near and Far Field from Maxwell's Equations"
description: "Solving Maxwell's equations for an oscillating dipole: the 1/r^3, 1/r^2 and 1/r field terms, how field lines detach, and where the near field ends."
---

# Near and Far Field from Maxwell's Equations

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 7 min read &nbsp; · &nbsp; **Category:** Electromagnetics

!!! abstract "In this post"
    - The exact fields of the simplest antenna, a short oscillating dipole
    - The three field terms ($1/r^3$, $1/r^2$, $1/r$) and what each one does
    - Field lines detaching from the antenna, and the near-field / far-field boundaries

    **Assumes:** [Electromagnetic Waves from Maxwell](em-waves.md).

---

## 1. The simplest antenna

Take a very short wire (length $l \ll \lambda$) carrying a current $I$ that oscillates at frequency $\omega$: a **Hertzian
dipole**. Charge sloshes from one end to the other, so the dipole is at once an oscillating pair of charges (which makes an
electric field, as in [Gauss's law](gauss-law.md)) and an oscillating current (which makes a magnetic field, as in
[Ampère's law](ampere-maxwell-law.md)). Solving Maxwell's equations exactly for this source gives, in spherical coordinates
(dipole along $z$, phasor notation):

$$
\begin{aligned}
E_r &= \frac{\eta I l\cos\theta}{2\pi r^2}\Big(1 + \frac{1}{jkr}\Big)e^{-jkr},\\[1mm]
E_\theta &= \frac{j\eta k I l \sin\theta}{4\pi r}\Big(1 + \frac{1}{jkr} - \frac{1}{(kr)^2}\Big)e^{-jkr},\\[1mm]
H_\phi &= \frac{j k I l \sin\theta}{4\pi r}\Big(1 + \frac{1}{jkr}\Big)e^{-jkr}.
\end{aligned}
$$

All other components are zero. Everything about near and far fields is contained in the brackets.

## 2. Three terms, three behaviours

Multiplying out, each field is a sum of terms that fall off as $1/r$, $1/r^2$ and $1/r^3$:

| Term | Name | What it is | Dominates when |
|---|---|---|---|
| $1/r^3$ | **quasi-static** | the field of the charges at the dipole ends, as if they were static | $kr \ll 1$ |
| $1/r^2$ | **induction** | the field of the current, as if it were steady (Biot–Savart) | around $kr \approx 1$ |
| $1/r$ | **radiation** | the part that carries energy away to infinity | $kr \gg 1$ |

The terms are equal in size at $kr = 1$, that is, at

$$
r = \frac{\lambda}{2\pi} \approx 0.16\,\lambda .
$$

Closer than this the fast-decaying terms win; further out the $1/r$ term wins.

**Why only $1/r$ radiates.** The power crossing a sphere of radius $r$ is the field squared times the area $4\pi r^2$. Only
fields falling as $1/r$ give a power that does not depend on $r$, so only they deliver energy to infinity. The $1/r^2$ and
$1/r^3$ terms store energy close to the antenna and return it every cycle.

## 3. See it

<div class="nf-demo" data-demo="dipole"></div>

Things to notice:

1. **Inside the dashed circle** ($r < \lambda/2\pi$) the field lines look like those of a static dipole: they leave one end and
   return to the other, growing and shrinking each cycle.
2. **Around the circle** the lines stretch, pinch off and form **closed loops** that are no longer attached to the antenna.
   This is radiation being born.
3. **Further out** the loops travel away at speed $c$, spaced by half a wavelength. Here the field is transverse and decays as
   $1/r$: the far field.
4. On the right, hover across the plot to see which term dominates at each distance.

## 4. Where the near field ends

The dipole gives the natural boundary $kr = 1$ for **small antennas**. For an antenna of size $D$ comparable to or larger than
$\lambda$, the boundaries also depend on $D$:

| Region | Distance | What dominates |
|---|---|---|
| Reactive near field | $r < 0.62\sqrt{D^3/\lambda}$ | stored (non-radiating) energy, $1/r^2$ and $1/r^3$ terms |
| Radiating near field (Fresnel) | $0.62\sqrt{D^3/\lambda} < r < 2D^2/\lambda$ | radiation, but the angular pattern still changes with $r$ |
| Far field (Fraunhofer) | $r > 2D^2/\lambda$ | radiation with a fixed pattern, decaying as $1/r$ |

For a small dipole the radiating near field effectively disappears: there is no aperture large enough to produce wavefront
curvature across it. For the large arrays of 6G it becomes the main region of interest (see
[Basics of the Radiative Near Field](../introduction/basics.md)).

## 5. Key takeaways

- An oscillating dipole has field terms in $1/r^3$, $1/r^2$ and $1/r$.
- Only the $1/r$ term radiates; the others store energy that returns to the antenna every cycle.
- Field lines detach from the antenna around $r = \lambda/2\pi$.
- For large antennas the boundaries are $0.62\sqrt{D^3/\lambda}$ (reactive) and $2D^2/\lambda$ (far field).

**Next:** [Near-Field Measurements in Anechoic Chambers](near-field-measurements.md).
