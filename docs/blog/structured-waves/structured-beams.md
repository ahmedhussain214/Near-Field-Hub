---
title: "Beyond the Gaussian Beam: Bessel and Airy Beams at a Glance"
description: "Every finite beam diffracts, but not every beam spreads the same way. Gaussian, Bessel and Airy beams side by side, and why they matter for near-field links."
---

# Beyond the Gaussian Beam: Bessel and Airy Beams at a Glance

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Structured Waves

!!! abstract "In this post"
    - Why ordinary beams **spread**: the Rayleigh range πw₀²/λ
    - **Bessel beams**: a narrow core that keeps its width over a long distance
    - **Airy beams**: a lobe that bends along a parabola without being steered
    - Why both live naturally in the **radiative near field** of large apertures

    **Assumes:** [Beam Depth](../introduction/beam-depth.md).

---

## 1. Diffraction is a choice of spectrum

A beam is a bundle of plane waves travelling in slightly different directions. A Gaussian beam of waist $w_0$ contains
directions spread over about $\lambda/(\pi w_0)$, so after its **Rayleigh range** $z_R = \pi w_0^2/\lambda$ its width grows
linearly with distance. That is the familiar behaviour of a focused beam, and it is not a law of nature: **change the angular
spectrum and you change how the beam propagates**.

- A **Bessel beam** uses plane waves that all travel at the **same angle α** to the axis, on a cone. Their interference
  pattern, $J_0(k\sin\alpha\,r)$, does not depend on z at all: an ideal Bessel beam never spreads.
- An **Airy beam** gives its plane waves a **cubic phase** $(k_xx_0)^3/3$. The resulting Airy-function profile keeps its shape
  while its main lobe slides sideways along a parabola.

Both ideal beams carry infinite energy; real ones are cut off by a finite aperture, so they keep their special behaviour only
over a finite distance.

<div class="nf-demo" data-demo="w-compare"></div>

Things to try (30 GHz, λ = 1 cm):

- **Bessel, 20 cm aperture, α = 4°.** A 5.5 cm core holds its width out to $a/\tan\alpha$ = 2.9 m.
- **Gaussian with the same 5.5 cm waist.** Its Rayleigh range is only 0.95 m, a third of the Bessel range.
- **Airy, x₀ = 2 cm.** The main lobe drifts 1.3 m sideways in 4 m, although nothing is steering it.

## 2. Why communication engineers care

The special propagation of Bessel and Airy beams happens over the distance where the aperture still "sees" the receiver at a
range of angles: the **radiative near field**. Extremely large arrays at mmWave and THz put most users there, so the same
phase-only control that produces [beam focusing](../introduction/beam-focusing.md) can produce Bessel and Airy beams: long
line foci that tolerate distance uncertainty and partial blockage, and curved beams that bend around obstacles.

??? note "The maths: three angular spectra"
    In the paraxial approximation a field $U(x,0)$ with angular spectrum $A(k_x)$ propagates as
    $U(x,z) = \int A(k_x)\,e^{ik_xx}\,e^{-ik_x^2z/2k}\,dk_x$. A Gaussian has $A \propto e^{-k_x^2w_0^2/4}$. A Bessel beam has all
    its spectrum on the ring $k_r = k\sin\alpha$, so the propagation phase is the same for every component and the profile is
    z-independent. An Airy beam has $A \propto e^{i(k_xx_0)^3/3}$; combined with the quadratic propagation phase this shifts the
    profile, $U(x,z) = \mathrm{Ai}\big(x/x_0 - (z/2kx_0^2)^2\big)$ up to a phase.

## Further reading

- J. Durnin, "Exact solutions for nondiffracting beams. I. The scalar theory," *J. Opt. Soc. Am. A*, vol. 4, no. 4, 1987.
- M. V. Berry and N. L. Balazs, "Nonspreading wave packets," *Am. J. Phys.*, vol. 47, no. 3, 1979.
- G. A. Siviloglou and D. N. Christodoulides, "Accelerating finite energy Airy beams," *Opt. Lett.*, vol. 32, no. 8, 2007.
- J. W. Goodman, *Introduction to Fourier Optics*, 4th ed., W. H. Freeman, 2017.

---

:octicons-arrow-left-24: [Structured Waves](index.md) &nbsp;·&nbsp; [Bessel Beams: A Core That Does Not Spread](bessel-beams.md) :octicons-arrow-right-24:
