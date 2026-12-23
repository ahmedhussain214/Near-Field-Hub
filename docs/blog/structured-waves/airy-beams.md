---
title: "Airy Beams: Bending Without Steering"
description: "A cubic phase makes a beam whose main lobe follows a parabola, keeps its shape and heals itself. Trajectory, launch angle and the limits set by finite energy."
---

# Airy Beams: Bending Without Steering

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Structured Waves

!!! abstract "In this post"
    - The Airy beam: an **Ai(x/x₀)** profile from a **cubic** spectral phase
    - Main-lobe trajectory **x = z²/(4k²x₀³)** plus any launch tilt
    - Finite energy, self-healing, and **curved links**

    **Assumes:** [Self-Healing: Beams That Reform Behind Obstacles](self-healing-beams.md).

---

## 1. A lobe on a parabola

Berry and Balazs found in 1979 that the Airy function is a solution of the free-particle Schrödinger equation (the same as the
paraxial wave equation) that **does not spread and accelerates sideways**. For a beam with initial profile
$\mathrm{Ai}(x/x_0)$ the main lobe follows

$$
x(z) = -1.02\,x_0 + \frac{z^2}{4k^2x_0^3},
$$

a parabola, while the beam keeps its shape. Nothing pushes it: the bending comes from the interference of the waves in its long
tail, whose own centre of mass travels in a straight line. A real Airy beam is truncated by $e^{ax/x_0}$ (finite energy), so it
keeps its shape only for a while.

<div class="nf-demo" data-demo="w-airy"></div>

Things to try (30 GHz):

- **x₀ = 2 cm.** The main lobe drifts 71 cm sideways in 3 m; the dashed theory curve sits right on it.
- **x₀ = 4 cm.** Bending slows by a factor of 8 (it scales as $1/x_0^3$) but the lobe is wider and lasts longer.
- **Launch angle −8°.** The parabola tilts: the beam leaves heading one way and curves back the other way, which is how an Airy
  link can start toward one side of an obstacle and arrive on the other.
- **Block the main lobe.** It reforms within a short distance from the side lobes: Airy beams self-heal like Bessel beams.

## 2. Curved links

A receiver hidden behind an obstacle has no straight line of sight to the transmitter, but an Airy beam can launch past the
obstacle's edge and curve into it. THz experiments have shown data links whose main lobe bends around obstacles placed on the
straight line between transmitter and receiver. The cost is the same as for Bessel beams: a large aperture relative to the
geometry and only part of the power in the useful lobe.

??? note "The maths: the paraxial Airy solution"
    The paraxial equation $2ik\,\partial_zU + \partial_x^2U = 0$ has the solution
    $U(x,z) = \mathrm{Ai}\!\left(\frac{x}{x_0} - \frac{\xi^2}{4}\right)e^{i\left(\frac{x\xi}{2x_0} - \frac{\xi^3}{12}\right)}$ with
    $\xi = z/(kx_0^2)$. The argument shift $\xi^2/4$ gives the parabola $x = z^2/(4k^2x_0^3)$. Truncating with $e^{ax/x_0}$ keeps
    the energy finite; its angular spectrum is $e^{-ak_x^2x_0^2}e^{i(k_xx_0)^3/3}$, which is what the demo propagates.

## Further reading

- M. V. Berry and N. L. Balazs, "Nonspreading wave packets," *Am. J. Phys.*, vol. 47, no. 3, 1979.
- G. A. Siviloglou and D. N. Christodoulides, "Accelerating finite energy Airy beams," *Opt. Lett.*, vol. 32, no. 8, 2007.
- G. A. Siviloglou, J. Broky, A. Dogariu and D. N. Christodoulides, "Observation of accelerating Airy beams," *Phys. Rev. Lett.*, vol. 99, 213901, 2007.
- J. Broky, G. A. Siviloglou, A. Dogariu and D. N. Christodoulides, "Self-healing properties of optical Airy beams," *Opt. Express*, vol. 16, no. 17, 2008.
- H. Guerboukha, B. Zhao, Z. Fang, E. Knightly and D. M. Mittleman, "Curving THz wireless data links around obstacles," *Commun. Eng.*, vol. 3, 2024.

---

:octicons-arrow-left-24: [Self-Healing: Beams That Reform Behind Obstacles](self-healing-beams.md) &nbsp;·&nbsp; [Focusing, Bessel and Airy Beams from One Array](array-beam-shaping.md) :octicons-arrow-right-24:
