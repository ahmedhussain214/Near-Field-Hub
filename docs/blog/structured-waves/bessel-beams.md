---
title: "Bessel Beams: A Core That Does Not Spread"
description: "An axicon sends every ring of the aperture toward the axis at the same angle; the cones interfere into a J₀ core whose width does not change. Core size, range, and the price in power."
---

# Bessel Beams: A Core That Does Not Spread

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Structured Waves

!!! abstract "In this post"
    - The **axicon**: a conical phase that tilts every ring by α
    - Core radius **2.405/(k sin α)**, range **a/tan α**
    - The catch: power is spread over **many rings**

    **Assumes:** [Beyond the Gaussian Beam: Bessel and Airy Beams at a Glance](structured-beams.md).

---

## 1. Conical waves

Give a circular aperture of radius a a phase that grows linearly with radius, $e^{-ik\sin\alpha\,r}$ (a glass cone, or a
radially linear phase on an array). Every annulus of the aperture then launches a conical wave toward the axis at angle α. On
the axis all these cones meet; behind the aperture they overlap in a diamond-shaped region of length

$$
z_{\max} = \frac{a}{\tan\alpha},
$$

and inside it they interfere into a field $\propto J_0(k\sin\alpha\,r)$: a bright core of radius $2.405/(k\sin\alpha)$
surrounded by rings, **the same at every z**.

<div class="nf-demo" data-demo="w-bessel"></div>

Things to try (30 GHz):

- **a = 20 cm, α = 4°.** Core 5.5 cm, range 2.9 m: three times the Rayleigh range of a Gaussian with the same waist.
- **α = 10°.** The core shrinks to 2.2 cm but the range falls to 1.1 m. Narrow and long cannot both come from one aperture.
- **a = 30 cm.** The range grows to 4.3 m with the same core.
- **Cross-section.** The computed profile matches $J_0^2$ almost exactly inside the Bessel zone.
- **On-axis intensity (top right).** The core keeps its *width*, not its *brightness*. Ideal stationary-phase theory says
  the on-axis intensity grows steadily up to z_max; with an aperture only 20 wavelengths in radius, edge diffraction turns
  that ramp into a hump that peaks near z_max/2 (about 1.4 m here) and fades by z_max. A smoother (apodised) aperture edge
  flattens it.

## 2. The price

A $J_0$ pattern has rings of roughly equal power out to the edge of the zone, so the core holds only a small fraction of the
transmitted power at any z. A Bessel beam trades **efficiency** for **depth**: it delivers moderate power over a long stretch
instead of high power at one point. That is useful when the receiver's distance is uncertain or when the beam must survive
partial blockage (next post).

??? note "The maths: stationary phase on the axicon"
    The field on the axis is $U(0,z) \propto \int_0^a e^{-ik\sin\alpha\,\rho}e^{ik\rho^2/2z}\rho\,d\rho$, stationary at
    $\rho_s = z\sin\alpha$ (approximately $z\tan\alpha$). The point z is fed by the ring at radius $\rho_s$, so on-axis intensity
    grows with z (larger rings carry more area) until $\rho_s$ reaches a: hence $z_{\max} = a/\tan\alpha$. This is the
    large-aperture limit; when $a$ is only tens of wavelengths the edge adds diffraction ripples and shifts the peak toward the
    middle of the zone, as the demo shows. Inside the zone the
    transverse profile is $J_0(k\sin\alpha\,r)$, the zeroth-order Bessel function, whose first zero is at 2.405.

## Further reading

- J. Durnin, J. J. Miceli and J. H. Eberly, "Diffraction-free beams," *Phys. Rev. Lett.*, vol. 58, no. 15, 1987.
- D. McGloin and K. Dholakia, "Bessel beams: diffraction in a new light," *Contemp. Phys.*, vol. 46, no. 1, 2005.
- J. Durnin, "Exact solutions for nondiffracting beams. I. The scalar theory," *J. Opt. Soc. Am. A*, vol. 4, no. 4, 1987.

---

:octicons-arrow-left-24: [Beyond the Gaussian Beam: Bessel and Airy Beams at a Glance](structured-beams.md) &nbsp;·&nbsp; [Self-Healing: Beams That Reform Behind Obstacles](self-healing-beams.md) :octicons-arrow-right-24:
