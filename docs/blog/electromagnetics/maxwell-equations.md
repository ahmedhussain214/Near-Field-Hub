---
title: "Maxwell's Equations at a Glance"
description: "A one-page summary of Maxwell's four equations: what each says, in words, integral form and differential form, and how together they predict light and radio waves."
---

# Maxwell's Equations at a Glance

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 6 min read &nbsp; · &nbsp; **Category:** Electromagnetics

!!! abstract "In this post"
    - The four equations in plain words, with their integral and differential forms
    - The two **sources** (charge and current) and the two **couplings** (changing B ↔ changing E)
    - Why the four together predict electromagnetic waves, and therefore antennas, near fields and far fields

    **Next posts:** one law per page, each with an interactive demo.

---

## 1. The big picture

All of radio, optics and antenna theory rests on four equations written down by James Clerk Maxwell in the 1860s.
They describe two vector fields that fill space:

- the **electric field** $\mathbf{E}$ (volts per metre), which pushes on charges, and
- the **magnetic field** $\mathbf{B}$ (tesla), which pushes on moving charges.

Two of the equations say what **creates** the fields: charges create $\mathbf{E}$, and currents create $\mathbf{B}$. The other two
say how the fields **create each other**: a changing $\mathbf{B}$ creates an $\mathbf{E}$, and a changing $\mathbf{E}$ creates a $\mathbf{B}$.
That mutual creation is what lets a field leave its source and travel on its own as a wave.

## 2. The four equations

| Law | In words | Integral form | Differential form |
|---|---|---|---|
| [Gauss's law](gauss-law.md) | Electric field lines start and end on charges. | $\displaystyle\oint_S \mathbf{E}\cdot d\mathbf{A} = \frac{Q_{\text{enc}}}{\varepsilon_0}$ | $\nabla\cdot\mathbf{E} = \dfrac{\rho}{\varepsilon_0}$ |
| [Gauss's law for magnetism](gauss-law-magnetism.md) | Magnetic field lines never start or end: there are no magnetic charges. | $\displaystyle\oint_S \mathbf{B}\cdot d\mathbf{A} = 0$ | $\nabla\cdot\mathbf{B} = 0$ |
| [Faraday's law](faraday-law.md) | A changing magnetic field creates a circulating electric field. | $\displaystyle\oint_C \mathbf{E}\cdot d\mathbf{l} = -\frac{d}{dt}\int_S \mathbf{B}\cdot d\mathbf{A}$ | $\nabla\times\mathbf{E} = -\dfrac{\partial\mathbf{B}}{\partial t}$ |
| [Ampère–Maxwell law](ampere-maxwell-law.md) | Currents **and** changing electric fields create a circulating magnetic field. | $\displaystyle\oint_C \mathbf{B}\cdot d\mathbf{l} = \mu_0 I_{\text{enc}} + \mu_0\varepsilon_0\frac{d}{dt}\int_S \mathbf{E}\cdot d\mathbf{A}$ | $\nabla\times\mathbf{B} = \mu_0\mathbf{J} + \mu_0\varepsilon_0\dfrac{\partial\mathbf{E}}{\partial t}$ |

**How to read the two forms.** The *integral* form talks about a whole surface or loop: "count the field crossing
this closed surface" (flux, $\oint\mathbf{E}\cdot d\mathbf{A}$) or "add up the field along this loop" (circulation, $\oint\mathbf{E}\cdot d\mathbf{l}$).
The *differential* form says the same thing at a single point: the **divergence** $\nabla\cdot$ measures how much field
spreads out from a point, and the **curl** $\nabla\times$ measures how much it swirls around it.

!!! info "Constants and units"
    $\varepsilon_0 \approx 8.85\times10^{-12}$ F/m (permittivity of free space) and $\mu_0 \approx 4\pi\times10^{-7}$ H/m (permeability).
    $\rho$ is charge density (C/m³) and $\mathbf{J}$ current density (A/m²). In a material, $\varepsilon_0$ and $\mu_0$ become
    $\varepsilon = \varepsilon_r\varepsilon_0$ and $\mu = \mu_r\mu_0$. Antenna engineers often use $\mathbf{H} = \mathbf{B}/\mu_0$ (A/m) instead of $\mathbf{B}$.

## 3. Sources and couplings

It helps to sort the four laws into two pairs:

| | Electric field $\mathbf{E}$ | Magnetic field $\mathbf{B}$ |
|---|---|---|
| **Divergence** (where lines start/end) | starts and ends on charge $\rho$ | never starts or ends |
| **Curl** (what makes it swirl) | a changing $\mathbf{B}$ | a current $\mathbf{J}$ and a changing $\mathbf{E}$ |

The two "changing field" terms are the heart of electromagnetics. Faraday found the first experimentally (1831). Maxwell
added the second, $\varepsilon_0\,\partial\mathbf{E}/\partial t$ (the **displacement current**), on theoretical grounds,
to keep the equations consistent with conservation of charge.

## 4. What the four equations predict together

In empty space ($\rho = 0$, $\mathbf{J} = 0$) only the two coupling terms remain. Taking the curl of Faraday's law and
using the Ampère–Maxwell law gives the **wave equation**

$$
\nabla^2\mathbf{E} = \mu_0\varepsilon_0\,\frac{\partial^2\mathbf{E}}{\partial t^2},
\qquad\text{with speed}\qquad c = \frac{1}{\sqrt{\mu_0\varepsilon_0}} \approx 3\times10^8\ \text{m/s}.
$$

Maxwell noticed that this speed matched the measured speed of light, and concluded that light is an electromagnetic
wave. Radio waves, microwaves and light differ only in wavelength. The details are in
[Electromagnetic Waves from Maxwell](em-waves.md).

## 5. Where this leads for near-field work

- An oscillating current (an antenna) creates fields that fall off as $1/r^3$, $1/r^2$ and $1/r$. The fast-decaying terms
  dominate close to the antenna (the **reactive near field**); the $1/r$ term carries energy away (the **radiation**).
  See [Near and Far Field from Maxwell's Equations](near-and-far-field.md).
- How $\mathbf{E}$ and $\mathbf{H}$ relate to each other changes with distance: out of phase and in any ratio close to the
  source, in phase with $E/H = 377\ \Omega$ far away. See [E and H in Each Field Region](field-regions-e-h.md).
- Because the near field contains all the information about the antenna, it can be measured close up and transformed to
  the far field. See [Near-Field Measurements in Anechoic Chambers](near-field-measurements.md).

## 6. Key takeaways

- Four equations: two say what creates the fields (charges, currents), two say how changing fields create each other.
- Integral forms count flux through surfaces and circulation around loops; differential forms do the same at a point.
- The two coupling terms together give waves travelling at $c = 1/\sqrt{\mu_0\varepsilon_0}$.

**Next:** [Gauss's Law](gauss-law.md).
