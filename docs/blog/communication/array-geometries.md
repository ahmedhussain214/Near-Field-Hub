---
title: "Array Geometry: ULA, URA and Circular Arrays"
description: "With the same aperture, why a line focuses deeper than a filled square, why a ring on a wall cannot focus at all, which geometries have axial nulls, and the rule EBRD ≈ 3.86 σ/λ."
---

# Array Geometry: ULA, URA and Circular Arrays

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 6 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - Fixed elements or fixed aperture: two very different comparisons
    - Beam depth and axial sidelobes of ULA, square, disc, concentric and ring arrays
    - The **spread of squared distances σ** decides the EBRD: **EBRD ≈ 3.86 σ/λ**
    - Coplanar rings: azimuth-invariant focusing

    **Assumes:** [The EBRD: Where Beamfocusing Ends](ebrd.md), [Sparse and Modular Arrays: Grating Lobes in Angle and Range](sparse-modular-arrays.md).

---

## 1. Two comparisons

**Fixed number of elements.** For a given element budget, the square array has the smallest aperture, hence the smallest
Rayleigh distance and the widest beam depth. Spreading the same elements along a line narrows the beam depth by orders of
magnitude: spend the budget on length.

**Fixed aperture.** Now the Rayleigh distance is the same for every shape, and what matters is how the elements are distributed
inside the aperture. That is the comparison in the demo.

## 2. What sets the beam depth

Along the beam axis, the distance from element n to a point at range r has a linear term (the projection of the element on the
axis) and a quadratic term that depends only on $d_n$, the element's distance from the axis. The axial gain is therefore an
average of quadratic phases $e^{-jk d_n^2/(2r)}$, and how fast it decays with range depends on how widely the $d_n^2$ are
spread. With σ the standard deviation of $d_n^2$, every layout follows

$$
\boxed{\,\text{EBRD} \approx 3.86\,\frac{\sigma}{\lambda}\,}
$$

For a ULA, $\sigma = D^2\cos^2\theta/\sqrt{180}$, and this returns the familiar $d_F\cos^2\theta/7$.

<div class="nf-demo" data-demo="c-geom"></div>

Things to try (D = 1.26 m at 15 GHz, focus at d_F/40 = 4 m):

- **ULA (127 elements).** Beam depth 1.5 m, axial peak sidelobe −8.8 dB, no axial nulls, EBRD ≈ 23 m.
- **Filled square (8100 elements, D = diagonal).** The widest beam depth (2.2 m) but the lowest axial sidelobes (−17.7 dB):
  few elements sit near the corners, so σ is small (EBRD ≈ 16.5 m).
- **Filled disc and concentric rings (≈12,500 elements).** Axial sidelobes near −13 dB with true axial nulls.
- **Ring on a wall.** At broadside every element is at the same distance from the axis: σ = 0, **no beamfocusing at all**,
  despite a 1.26 m aperture.
- **Ring in the users' plane (396 elements).** The largest σ and EBRD (≈ 27 m) and the narrowest beam depth (1.2 m), but the
  highest axial sidelobes (−7.9 dB).
- **θ = 60°.** The ULA's EBRD drops to 5.8 m and its beam depth grows to 9.7 m; the coplanar ring does not change at all:
  azimuth-invariant focusing.

## 3. Take-aways

- The sharpest range focus comes with the strongest axial sidelobes; the filled square is the opposite extreme.
- Only circular apertures produce true axial nulls, useful for isolating co-angular users and for jammer nulling.
- Omnidirectional coverage (UCA) does not by itself mean more capacity: with the same number of elements a line has a much
  longer aperture and a larger sum rate. The aperture decides.

??? note "The maths: axial gain of each geometry"
    On the axis at range r, with the focus at F and $\delta = 1/r - 1/F$, the Fresnel axial gain is
    $G(\delta) = \big|\tfrac1N\sum_n e^{\,jk d_n^2\delta/2}\big|^2$:

    - **ULA:** a Fresnel integral (no zeros), peak sidelobe ≈ −8.7 dB.
    - **URA:** a product of two Fresnel factors, one per axis; the square reaches ≈ −17.6 dB.
    - **UCA in its plane:** a zeroth-order Bessel function $J_0$; **disc (UPCA):** a sinc in $R^2\delta$, with nulls;
      **concentric rings:** a sum of Bessel terms.

    Expanding $G$ around $\delta = 0$ gives $1 - (k\delta/2)^2\sigma^2 + \dots$, so the half-power width in δ scales as $\lambda/\sigma$
    and the EBRD, where that width reaches $1/F$, scales as $\sigma/\lambda$.

## Further reading

- A. Hussain et al., "Analyzing URA geometry for enhanced near-field beamfocusing and spatial degrees of freedom," *IEEE Trans. Commun.*, 2026.
- A. Hussain et al., "Extending the near-field beamfocusing region: beam pattern control with array topologies," *IEEE Commun. Mag.*
- A. Hussain et al., "Array geometry-centric axial sidelobe interference analysis for near-field multi-user MIMO," *Proc. IEEE ICC Workshops*, 2026.
- A. Hussain et al., "Analyzing URA geometry for enhanced spatial multiplexing and extended near-field coverage," *Proc. IEEE PIMRC*, 2025.
- A. Kosasih, Ö. T. Demir and E. Björnson, "Finite beam depth analysis for large arrays," *IEEE Trans. Wireless Commun.*, 2024.

---

:octicons-arrow-left-24: [Reconfigurable Array Thinning](array-thinning.md) &nbsp;·&nbsp; [Near-Field Sidelobes: Lateral, Axial and How to Suppress Both](near-field-sidelobes.md) :octicons-arrow-right-24:
