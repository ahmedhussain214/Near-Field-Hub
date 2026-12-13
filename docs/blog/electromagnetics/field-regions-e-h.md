---
title: "E and H in Each Field Region"
description: "How the electric and magnetic fields behave in the reactive near field, the radiating near field and the far field: phase, ratio, direction, decay and pattern."
---

# E and H in Each Field Region

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 6 min read &nbsp; · &nbsp; **Category:** Electromagnetics

!!! abstract "In this post"
    - How $\mathbf{E}$ and $\mathbf{H}$ relate in the **reactive near field**, the **radiating near field** and the **far field**
    - Wave impedance and the phase between $\mathbf{E}$ and $\mathbf{H}$
    - Why the pattern still changes with distance in the radiating near field

    **Assumes:** [Near and Far Field from Maxwell's Equations](near-and-far-field.md).

---

## 1. Summary

| | Reactive near field | Radiating near field | Far field |
|---|---|---|---|
| Distance (antenna size $D$) | $r < 0.62\sqrt{D^3/\lambda}$ | up to $2D^2/\lambda$ | beyond $2D^2/\lambda$ |
| Phase between $\mathbf{E}$ and $\mathbf{H}$ | up to 90° apart | nearly in phase | in phase |
| Ratio $E/H$ | not 377 Ω; depends on the source | close to 377 Ω | 377 Ω |
| Field direction | includes a radial component | mostly transverse | transverse only |
| Energy | mostly stored, flows back and forth | flows outward | flows outward |
| Decay with distance | fast ($1/r^2$, $1/r^3$) | not a simple $1/r$ | $1/r$ |
| Angular pattern | depends strongly on $r$ | depends on $r$ | fixed |

The first two rows are best understood with a small dipole; the last two with a large aperture. The two demos below show each.

## 2. Reactive near field: E and H out of step

Close to a small antenna, the fields are dominated by the stored-energy terms (see
[Near and Far Field](near-and-far-field.md)). For a short **electric** dipole:

- $E_\theta$ is dominated by the quasi-static $1/(kr)^3$ term, $H_\phi$ by the $1/(kr)^2$ term. The two are **90° out of phase**.
- The **wave impedance** $Z_w = E_\theta/H_\phi$ is much larger than $\eta_0 = 377\ \Omega$ (about $\eta_0/kr$): the near field of an
  electric dipole is mostly **electric**. A small **loop** antenna is the opposite: its near field is mostly magnetic and $Z_w \ll \eta_0$.
- With $\mathbf{E}$ and $\mathbf{H}$ out of phase, the power flow $\mathbf{S} = \mathbf{E}\times\mathbf{H}$ changes sign twice per cycle: energy
  flows out and comes back. Only a small average remains, which is the radiated power.

<div class="nf-demo" data-demo="eh-dipole"></div>

Slide the distance from $kr = 0.05$ to $kr = 30$. The phase difference falls from 90° to 0, the wave impedance settles at
$\eta_0$, and the power flow stops reversing.

!!! tip "Why this matters"
    In the reactive near field, a nearby object (a hand, a metal plate, another antenna) **couples** to the stored energy and
    changes the antenna's impedance and current. This is the regime of NFC, wireless power transfer and near-field probes, and
    it is why near-field measurement probes are kept a few wavelengths away from the antenna under test.

## 3. Radiating near field: plane-wave-like locally, but not yet a fixed pattern

Further out, the radiation terms dominate. Locally the field already looks like a plane wave: $\mathbf{E}$ and $\mathbf{H}$ are
transverse, in phase and in the ratio 377 Ω. What is different from the far field is the **shape** of the field, because the
waves from different parts of a large antenna still arrive with distance-dependent phase differences:

- the **angular pattern changes with distance**: main lobe broader, nulls filled in;
- along the axis the field **does not decay as $1/r$**: it rises and falls as contributions from the aperture interfere;
- the wavefronts are **curved** (see [Wavefront Propagation](../introduction/wavefront-propagation.md)).

<div class="nf-demo" data-demo="aperture-regions"></div>

Slide the distance from a few wavelengths to beyond $2D^2/\lambda$. On the left, the on-axis field rises and falls close to the
aperture, where contributions from different parts of it interfere, and only joins the $1/r$ trend (dashed) towards the far
field. On the right, the main lobe narrows and the nulls deepen until the pattern matches the far-field pattern.

!!! note "How sharp are the boundaries?"
    The limits $0.62\sqrt{D^3/\lambda}$ and $2D^2/\lambda$ are rules of thumb, not physical walls. For a large aperture the
    truly reactive (stored-energy) fields are confined to within about a wavelength of its surface, so the $0.62\sqrt{D^3/\lambda}$
    bound is conservative; the interference ripples seen on the left belong to the radiating near field and fade out
    gradually towards $2D^2/\lambda$.

## 4. Far field: the textbook plane wave

Beyond $2D^2/\lambda$ every property of a plane wave holds, with an amplitude that falls as $1/r$:

$$
\mathbf{E}(r, \theta, \phi) \approx \frac{e^{-jkr}}{r}\,\mathbf{F}(\theta, \phi),\qquad
\mathbf{H} = \frac{1}{\eta_0}\,\hat{\mathbf{r}}\times\mathbf{E}.
$$

The pattern $\mathbf{F}(\theta, \phi)$ no longer depends on distance. This is why antenna patterns, gain and beamwidth are
defined in the far field, and why the beam-focusing ideas of the [Introduction](../introduction/beam-focusing.md) stop working there.

## 5. Key takeaways

- **Reactive near field:** E and H up to 90° out of phase, any ratio, energy stored and returned each cycle.
- **Radiating near field:** E and H in phase with ratio 377 Ω, but the pattern and decay still depend on distance.
- **Far field:** a local plane wave with a fixed pattern and $1/r$ decay.

**Next:** [Fields & Radiation Patterns](fields-and-radiation-patterns.md).
