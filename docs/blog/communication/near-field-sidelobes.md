---
title: "Near-Field Sidelobes: Lateral, Axial and How to Suppress Both"
description: "Focused beams have two sidelobe families. Far-field windows lower the lateral ones only; near-field windows lower the axial ones only; the Hybrid taper and Slepian weights handle both."
---

# Near-Field Sidelobes: Lateral, Axial and How to Suppress Both

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 6 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - **Lateral** sidelobes (on the focal ring) and **axial** sidelobes (along the beam)
    - Why Hamming lowers one family and not the other
    - **NF-windows**: a transform that maps any window to an axial window
    - The **Hybrid taper** on a URA, and optimal **Slepian** weights

    **Assumes:** [Array Geometry: ULA, URA and Circular Arrays](array-geometries.md), [Linear Precoding: MRT, ZF and RZF](linear-precoders.md).

---

## 1. Two families

In offsets from the focus, $\Delta u$ in angle and $\Delta\rho$ in inverse range, the focused pattern has the same shape for every
focal point. Its two cuts behave differently:

| | Lateral cut (constant range) | Axial cut (along the beam) |
|---|---|---|
| Physics | linear phase: a DFT of the taper | quadratic phase: a Fresnel function |
| ULA, uniform | −13.3 dB, exact nulls | −8.8 dB, no nulls (forelobes and aftlobes) |
| Who it hurts | users at the same range, other angle | **co-angular** users and weak co-angular targets |

The axial sidelobes are confined to a cone bounded by rays from the aperture edges, whose width grows with the range offset.

## 2. One taper cannot do both on a line

A far-field window such as Hamming attenuates the aperture **edges** and lowers the lateral sidelobes. The axial pattern is a
Fourier transform in $y^2$, not in $y$, so the same taper barely helps it. Substituting $s = y^2$ gives a transform that maps any
far-field window $a(t)$ into a near-field one,

$$
w(y) = |t|\;a(2t^2 - 1), \qquad t = \frac{2y}{D},
$$

whose **axial** pattern equals the **lateral** pattern of $a$. NF-Hamming attenuates the **centre**: the axial sidelobes drop and
the lateral ones rise.

<div class="nf-demo" data-demo="c-sll"></div>

Things to try:

- **ULA, 257 elements, Hamming.** Lateral −42.7 dB, but the axial cut has no sidelobe structure at all: it just decays slowly,
  still around −6 dB at twice the uniform pattern's first-minimum offset.
- **NF-Hamming.** Axial −44 dB; lateral sidelobes rise to −2 dB. **NF-Blackman:** axial −60 dB, lateral −1.2 dB.
- **URA 127 × 127, uniform.** Azimuth −12.8 dB, axial −17.7 dB.
- **Hybrid taper.** Hamming along the horizontal axis and NF-Hamming along the vertical one. Since the axial cut of a URA is the
  product of the two axes' axial factors while the azimuth cut sees only the horizontal one: azimuth −37.9 dB, axial **−52.4 dB**,
  and the price moves to elevation (−1.9 dB), where terrestrial users are less spread. Focal gain cost 4.2 dB.

## 3. Optimal weights: near-field Slepian

Instead of a fixed window, maximise the energy in the mainlobe region relative to the weighted energy in the lateral and axial
sidelobe regions. That Rayleigh quotient is a generalised eigenvalue problem, the near-field version of Slepian's concentration
problem, solved by alternating over the two axes of the URA. Because the regions are defined by offsets from the focus, the design
is computed once and steered anywhere by changing the phases only. On the 127 × 127 URA, relative to uniform weights, the 2D
lateral integrated sidelobe level falls by 22 dB and the axial one by 66 dB for about 4 dB of focal gain; compared with the Hybrid
taper, the azimuth peak sidelobe is 5.5 dB lower and the axial one 28 dB lower. For two co-angular users with uncertain positions,
Slepian beams reach 45.7 bit/s/Hz at 40 dB, against 15.5 for MRT and 21.2 for MMSE.

??? note "The maths: why the NF transform works"
    On the axis, the Fresnel gain of a continuous taper $w(y)$ is
    $\int w(y)\,e^{\,jk y^2\delta/2}dy$. With $s = y^2$ on each half of the aperture,
    $dy = ds/(2\sqrt s)$, so it becomes $\int_0^{D^2/4} \frac{w(\sqrt s)}{\sqrt s}\, e^{\,jks\delta/2}\,ds$: a Fourier transform in s.
    Choosing $w(\sqrt s)/\sqrt s \propto a(t)$ with $t$ linear in s ($t = 8s/D^2 - 1$) makes the axial pattern the Fourier
    transform of $a$, which is the lateral pattern of $a$. Hence $w(y) \propto |y|\,a(8y^2/D^2 - 1)$.

## Further reading

- A. Hussain et al., "Near-field tapering with Slepian window: balancing the range–angle sidelobe trade-off," 2025. [arXiv:2511.12733](https://arxiv.org/abs/2511.12733)
- A. Hussain, "Near-field beamfocusing: beam pattern analysis and joint axial–lateral sidelobe suppression," KAUST PhD thesis, Ch. 4.
- A. Hussain et al., "Array geometry-centric axial sidelobe interference analysis for near-field multi-user MIMO," *Proc. IEEE ICC Workshops*, 2026.
- A. Hussain et al., "Extending the near-field beamfocusing region: beam pattern control with array topologies," *IEEE Commun. Mag.*

---

:octicons-arrow-left-24: [Array Geometry: ULA, URA and Circular Arrays](array-geometries.md) &nbsp;·&nbsp; [Nulling a Near-Field Jammer (PINNS-Net)](jammer-nulling.md) :octicons-arrow-right-24:
