---
title: "Electromagnetic Waves from Maxwell"
description: "How Faraday's law and the Ampere-Maxwell law combine into the wave equation: speed of light, transverse E and H, wave impedance and energy flow."
---

# Electromagnetic Waves from Maxwell

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 6 min read &nbsp; · &nbsp; **Category:** Electromagnetics

!!! abstract "In this post"
    - How two of Maxwell's equations combine into a **wave equation**
    - The properties of a plane wave: speed $c$, transverse fields, $E/H = \eta_0$
    - Energy flow (the Poynting vector) and the link to antennas

    **Assumes:** [Faraday's Law](faraday-law.md) and [The Ampère–Maxwell Law](ampere-maxwell-law.md).

---

## 1. Fields that create each other

Away from any charges and currents, two of Maxwell's equations remain coupled:

$$
\nabla\times\mathbf{E} = -\mu_0\frac{\partial\mathbf{H}}{\partial t}
\qquad\text{and}\qquad
\nabla\times\mathbf{H} = \varepsilon_0\frac{\partial\mathbf{E}}{\partial t}.
$$

A changing $\mathbf{H}$ creates a swirling $\mathbf{E}$; a changing $\mathbf{E}$ creates a swirling $\mathbf{H}$. Once started, the
two can keep regenerating each other and move away from the source together. That travelling pattern is an
**electromagnetic wave**.

## 2. The wave equation

Take the curl of the first equation, substitute the second, and use $\nabla\cdot\mathbf{E} = 0$ (no charges):

$$
\nabla^2\mathbf{E} \;=\; \mu_0\varepsilon_0\,\frac{\partial^2\mathbf{E}}{\partial t^2}.
$$

This has the standard form of a wave equation with speed

$$
c = \frac{1}{\sqrt{\mu_0\varepsilon_0}} \approx 2.998\times10^8\ \text{m/s}.
$$

The same equation holds for $\mathbf{H}$. For a single frequency $f$ (angular frequency $\omega = 2\pi f$) it becomes the
**Helmholtz equation** $\nabla^2\mathbf{E} + k^2\mathbf{E} = 0$ with **wavenumber** $k = \omega/c = 2\pi/\lambda$, the same $k$ used
throughout the [Introduction](../introduction/index.md).

## 3. A plane wave

The simplest solution is a **plane wave** travelling along $z$:

$$
\mathbf{E} = \hat{\mathbf{x}}\,E_0\cos(\omega t - kz), \qquad
\mathbf{H} = \hat{\mathbf{y}}\,\frac{E_0}{\eta_0}\cos(\omega t - kz), \qquad
\eta_0 = \sqrt{\frac{\mu_0}{\varepsilon_0}} \approx 377\ \Omega.
$$

<div class="nf-demo" data-demo="em-wave"></div>

What the equations, and the animation, tell us:

- **Transverse.** $\mathbf{E}$ and $\mathbf{H}$ are perpendicular to the direction of travel (and to each other). There is no field
  component along $z$.
- **In phase.** $\mathbf{E}$ and $\mathbf{H}$ reach their peaks at the same place and time.
- **Fixed ratio.** $|\mathbf{E}|/|\mathbf{H}| = \eta_0 \approx 377\ \Omega$, the **wave impedance of free space**.
- **One speed.** Every wavelength travels at $c$ in vacuum. The wavelength only sets how often the pattern repeats: $\lambda = c/f$.

## 4. Energy flow

The power carried per unit area is given by the **Poynting vector**

$$
\mathbf{S} = \mathbf{E}\times\mathbf{H}\quad(\text{W/m}^2).
$$

For a plane wave $\mathbf{S}$ points along the direction of travel and is never negative: energy only moves forward. Its time
average is $|E_0|^2/(2\eta_0)$. Close to an antenna this is no longer true: part of the energy sloshes back and forth
without leaving. That is the [reactive near field](near-and-far-field.md).

## 5. From plane waves to antennas

A real antenna radiates **spherical** waves, not plane ones. Far enough away, a small patch of a spherical wave looks like a
plane wave, with all the properties above, but its amplitude falls as $1/r$ and its phase fronts are curved. How close you
can get before the plane-wave picture breaks down is exactly the near-field question. The
[Wavefront Propagation](../introduction/wavefront-propagation.md) post looks at the curvature; the next post looks at the field
terms that decay faster than $1/r$.

## 6. Key takeaways

- Faraday's law plus the Ampère–Maxwell law give the wave equation, with speed $c = 1/\sqrt{\mu_0\varepsilon_0}$.
- A plane wave has transverse, in-phase $\mathbf{E}$ and $\mathbf{H}$ with $E/H = 377\ \Omega$.
- The Poynting vector $\mathbf{E}\times\mathbf{H}$ gives the power flow; in a plane wave it always points forward.

**Next:** [Near and Far Field from Maxwell's Equations](near-and-far-field.md).
