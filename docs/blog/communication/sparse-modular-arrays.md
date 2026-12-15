---
title: "Sparse and Modular Arrays: Grating Lobes in Angle and Range"
description: "Buying aperture with fewer elements: uniform sparse arrays replicate the focus in angle only, modular arrays of panels replicate it in angle and in range, and where those replicas land."
---

# Sparse and Modular Arrays: Grating Lobes in Angle and Range

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 6 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - Why the beamfocusing region needs **aperture**, not elements
    - Angular grating lobes: every **λ/pitch** in sin θ
    - Range grating lobes: every **λ/pitch²** in 1/r, visible only for **panel** pitches
    - Sparse, modular, coherent and non-coherent distributed arrays compared

    **Assumes:** [The EBRD: Where Beamfocusing Ends](ebrd.md), [Angle Versus Range Multiplexing (LDMA)](range-multiplexing.md).

---

## 1. Aperture is what buys the near field

The EBRD grows with $D^2$ but only linearly with frequency. A 0.75 × 0.45 m 5G panel at 3.5 GHz has an EBRD of about 1.6 m, below
2D, so it has [no beamfocusing region](regions-and-boundaries.md). A 1 m aperture at 15 GHz reaches about 13 m, a 3 m aperture
about 123 m. Filling 3 m with λ/2 elements at 15 GHz takes thousands of elements, so the obvious move is to spread fewer elements
over the same aperture. The price is **grating lobes**: points other than the focus where all element phases realign.

## 2. Where replicas appear

In the Fresnel approximation, an element at position $p$ contributes phase $k(p\,\Delta u - p^2\Delta\rho/2)$ at an offset
$(\Delta u, \Delta\rho)$ from the focus, with $u = \sin\theta$ and $\rho = \cos^2\theta/r$. With a regular pitch $P$:

| | Condition | Replicas at |
|---|---|---|
| **Angle** | linear phase, a full turn per element | $\Delta u = q\,\lambda/P$ |
| **Range** | quadratic phase, full turns per element | $\Delta(1/r) = m\,\lambda/P^2$ |

For a **sparse** array, P is a few wavelengths: λ/P² is huge (23 m⁻¹ at 28 GHz with P = 2λ), so range replicas fall inside the
array. Uniform sparse arrays have grating lobes **in angle only**. For **panels**, P is tens of wavelengths: λ/P² is small and
range replicas land where users are.

<div class="nf-demo" data-demo="c-sparse"></div>

Things to try (28 GHz, 32 elements, focus at 3 m on broadside):

- **Dense ULA.** One focal spot, no replicas.
- **Uniform sparse, 2λ.** The aperture grows four times and the spot shrinks; full-height replicas appear at sin θ = ±0.5
  (−3.3 dB here, with isotropic elements). The range cut shows none.
- **Modular, 4 panels of 8 at a 20λ pitch.** Angular replicas every 0.05 in sin θ, shaped by the panel pattern, and range
  replicas at **1.76 m and 10 m**, both within 1 dB of the focus, exactly where $1/r = 1/3 \pm \lambda/P^2$ predicts.
- **16 panels.** The range replicas weaken (to about −5 dB here): each panel sees the realignment point at a slightly different
  angle. For many panels the level drops by about 6 dB per doubling.
- **Larger pitch.** Both families move toward the focus: angle as 1/P, range as 1/P².

## 3. Four ways to extend the aperture

| Topology | Aperture | Grating lobes | Synchronisation |
|---|---|---|---|
| Uniform sparse | same elements, wider | angle only | one array |
| Modular (panels on one structure) | wide, fits around obstacles | angle, and range for few panels | common phase reference |
| Coherent distributed (separate sites) | widest | angle and range | tight carrier phase sync |
| Non-coherent distributed | widest | none (powers add) | none, but K-fold lower peak gain |

Irregular layouts (the next post) avoid replicas altogether at the cost of a higher sidelobe floor.

??? note "The maths: the replica lattice"
    The normalised gain of K elements (or panels) at positions $p_k$, focused at $(u_0, \rho_0)$, is

    $$
    G(\Delta u, \Delta\rho) = \frac{1}{K^2}\left|\sum_{k} e^{\,jk\left(p_k\Delta u - p_k^2\Delta\rho/2\right)}\right|^2 .
    $$

    For $p_k = kP$, $G = 1$ whenever $P\Delta u \in \lambda\mathbb Z$ and $P^2\Delta\rho/2 \in \lambda\mathbb Z$ (since
    $k^2 \equiv k \bmod 2$, half-integer steps also realign), which gives the angle replicas $q\lambda/P$ and the range replicas
    $m\lambda/P^2$ in $\rho$. A panel of M elements multiplies $G$ by its own (wide) pattern, which scales the angular replicas.

## Further reading

- A. Hussain et al., "Extending the near-field beamfocusing region: beam pattern control with array topologies," *IEEE Commun. Mag.*
- A. Hussain et al., "Sparse array design for near-field MU-MIMO: reconfigurable array thinning approach," *IEEE Wireless Commun. Lett.*, 2026.
- A. Kosasih et al., "Near-field beamfocusing, localization, and channel estimation with modular linear arrays," 2025. [arXiv:2505.07991](https://arxiv.org/abs/2505.07991)
- E. Björnson et al., "Enabling 6G performance in the upper mid-band by transitioning from massive to gigantic MIMO," 2024. [arXiv:2407.05630](https://arxiv.org/abs/2407.05630)

---

:octicons-arrow-left-24: [Near-Field Beam Training with a Far-Field Sweep (CI-DFT)](near-field-beam-training.md) &nbsp;·&nbsp; [Reconfigurable Array Thinning](array-thinning.md) :octicons-arrow-right-24:
