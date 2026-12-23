---
title: "Focusing, Bessel and Airy Beams from One Array"
description: "With a large array the phase profile alone selects the beam: spherical for a focus, conical for a Bessel line focus, cubic for a curved Airy beam. Exact near-field simulation at 28 GHz."
---

# Focusing, Bessel and Airy Beams from One Array

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Structured Waves

!!! abstract "In this post"
    - One array, three phase profiles: **spherical, conical, cubic**
    - **Focus** (a spot), **Bessel** (a line), **Airy** (a curve) in the radiative near field
    - How each trades depth, power and robustness

    **Assumes:** [Airy Beams: Bending Without Steering](airy-beams.md), [Beam Focusing](../introduction/beam-focusing.md).

---

## 1. Phase is all you need

A phased array can impose any phase profile across its aperture. In the radiative near field three profiles stand out:

| Profile across the array | Beam | Shape in the near field |
|---|---|---|
| spherical, $k\sqrt{x^2 + F^2}$ | focused | a bright **spot** at distance F |
| linear in $|x|$ (conical), $k\sin\alpha\,|x|$ | Bessel-like | a narrow **ridge** along the axis, out to ≈ (D/2)/tan α |
| cubic, $c\,(2x/D)^3$ | Airy-like | a **curved** main lobe |
| uniform | plane wave | a broadside beam |

<div class="nf-demo" data-demo="w-array"></div>

Things to try (128 elements at 28 GHz, D = 68.5 cm):

- **Spherical, F = 2 m.** A spot that stays within 6 dB of its peak over about 84 cm of axis. Push F past about D²/(10λ) ≈ 4.4 m and the spot dissolves: this is
  the end of [beam focusing](../communication/ebrd.md).
- **Conical, α = 8°.** The two halves of the array cross their beams on the axis and a narrow **ridge** runs out to about
  (D/2)/tan α ≈ 2.4 m, much longer than the focal spot. Its level is not constant, though: on the axis it falls by about
  15 dB over that stretch (only 50 cm within 6 dB), because a line array leaks energy into the third dimension. Only a
  planar array with a radial phase gives the true J₀ Bessel beam with a steady core.
- **Cubic, 60 rad at the edge.** The peak (dashed white) curves away from the axis: an Airy-like beam.
- **256 elements.** Everything scales with the aperture: longer line foci, sharper spots, stronger bending.

## 2. Which one to use

- **Focusing** maximises power at a known point: best when the receiver position is known accurately.
- **Bessel** spreads moderate power along a line: tolerant to range errors and to partial blockage, useful for moving users
  along a known direction or for wireless power transfer over a corridor.
- **Airy** bends: useful when the straight path is blocked but the geometry is known.

All three exist only inside the radiative near field; far away, every phase profile ends up as an ordinary far-field beam.

??? note "The maths: stationary phase on a linear array"
    The field at $(x,z)$ is $\sum_n e^{i\phi(x_n)}e^{-ikr_n}/r_n$ with $r_n = \sqrt{(x-x_n)^2 + z^2}$. The dominant contribution
    comes from elements where $\phi'(x_n) = k(x_n - x)/r_n$, i.e. where the local phase gradient launches a ray toward
    $(x,z)$. A spherical φ sends every ray to one point; a conical φ sends each half's rays at ±α, which cross on the axis over
    $z \le (D/2)/\tan\alpha$; a cubic φ has a linearly varying gradient, so neighbouring rays cross on a curved caustic: the
    Airy lobe.

**Related:** [Near-Field Beam Training with a Far-Field Sweep (CI-DFT)](../communication/near-field-beam-training.md)

## Further reading

- H. Guerboukha, B. Zhao, Z. Fang, E. Knightly and D. M. Mittleman, "Curving THz wireless data links around obstacles," *Commun. Eng.*, vol. 3, 2024.
- I. V. A. K. Reddy, D. Bodet, A. Singh, V. Petrov, C. Liberale and J. M. Jornet, "Ultrabroadband terahertz-band communications with self-healing Bessel beams," *Commun. Eng.*, vol. 2, 2023.
- D. McGloin and K. Dholakia, "Bessel beams: diffraction in a new light," *Contemp. Phys.*, vol. 46, no. 1, 2005.

---

:octicons-arrow-left-24: [Airy Beams: Bending Without Steering](airy-beams.md) &nbsp;·&nbsp; [OAM: Helical Wavefronts and Topological Charge](oam-basics.md) :octicons-arrow-right-24:
