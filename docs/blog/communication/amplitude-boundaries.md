---
title: "1.2D, 2D and the Uniform-Power Distance"
description: "Where amplitude differences across the array stop mattering: the 1.2D Fresnel limit, the Björnson distance 2D and the uniform-power distance, with the numbers behind each."
---

# 1.2D, 2D and the Uniform-Power Distance

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 6 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - **1.2D**: the Fresnel approximation is accurate and the amplitude ratio is at least cos(π/8) ≈ 0.92
    - **2D** (the Björnson distance): amplitude variations negligible for gain
    - The **uniform-power distance**: weakest/strongest power above a threshold
    - Why the power ratio is angle-sensitive but the array gain is not

    **Assumes:** [PW, USW and NUSW: Three Near-Field Channel Models](nf-channel-models.md).

---

## 1. Two effects of being close

Close to an array, the antennas are at different distances from the user. That changes two things:

- **Phase**: handled by the USW model, and the reason beamfocusing exists.
- **Amplitude**: the near antennas receive more power than the far ones. Only the NUSW model sees this.

The boundaries in this post are about the second effect. All three are a few array sizes D from the array: very close compared
with the Rayleigh distance $2D^2/\lambda$, which is hundreds of D for large arrays.

## 2. Three boundaries

| Boundary | Definition | Value (broadside) |
|---|---|---|
| **1.2D** | Lower limit of the Fresnel region: the second-order distance approximation is accurate | amplitude ratio edge/centre ≥ $\cos(\pi/8) \approx 0.92$; power ratio 0.85 |
| **UPD** (uniform-power distance) | Weakest/strongest antenna power ratio Γ is at least $\Gamma_{th}$ | $D\sqrt{\Gamma_{th}}/\big(2\sqrt{1-\Gamma_{th}}\big)$: 1.5D for $\Gamma_{th} = 0.9$ |
| **2D** (Björnson distance) | Array gain with optimal focusing is close to the uniform-amplitude prediction | ≥ 95 % for planar arrays; 98 % for a ULA |

The 1.2D figure comes from the Primer of Björnson, Demir and Sanguinetti: there the Taylor-approximation error is below
$3.5\cdot10^{-3}$ and the amplitude ratio is about cos(π/8), mirroring the π/8 phase criterion of the Rayleigh distance. It
needs $D \ge 0.6\lambda$ so that 1.2D is below the Rayleigh distance. The 2D boundary is twice the largest dimension of the array;
Kosasih et al. use it as the distance beyond which amplitude variations are negligible. The UPD was introduced by Lu and Zeng
with a threshold such as $\Gamma_{th} = 0.9$.

<div class="nf-demo" data-demo="c-amp"></div>

Things to try (128 antennas):

- **r = 1.2D, broadside.** Γ = 0.85 (amplitude ratio 0.92, the cos(π/8) of the table). The total received power is 0.95 of the
  uniform-amplitude prediction, and a uniform-amplitude (USW) beam still captures 0.999 of the optimal gain.
- **r = 2D.** Γ = 0.94, total power 0.98, beam match 1.000.
- **θ = 45° at 2D.** Γ drops to **0.50**: the array is tilted, so one end is much closer than the other, and the UPD moves
  beyond 10D. The total power (1.02) and the beam match (0.990) are hardly affected: the near antennas gain what the far ones
  lose.
- **r = 0.32D.** Now everything breaks: Γ = 0.29, total power 0.64 of the uniform prediction, beam match 0.965.

## 3. Which one to use

Use **2D** as the rule of thumb for where the USW model, and with it the whole beamfocusing literature, is safe. Use **1.2D**
as the inner edge of a polar codebook or a localisation grid: closer than that, even the Fresnel phase is inaccurate. Use the
**UPD** only when the power at each antenna matters by itself, for example for the dynamic range of each receiver or for
per-antenna power constraints. As the 45° case shows, Γ can be poor while the array gain is fine.

??? note "The maths: power ratio and total power on a ULA"
    For a broadside user the weakest antennas are the edges, at $\sqrt{r^2 + D^2/4}$, so

    $$
    \Gamma(r) = \frac{r^2}{r^2 + D^2/4},\qquad \Gamma(1.2D) = \frac{1.44}{1.69} = 0.852 \approx \cos^2\frac{\pi}{8},\qquad
    \Gamma(r_{\rm UPD}) = \Gamma_{th}\;\Leftrightarrow\; r_{\rm UPD} = \frac{D}{2}\sqrt{\frac{\Gamma_{th}}{1-\Gamma_{th}}} .
    $$

    The total power relative to the uniform-amplitude model is the average of $r^2/r_n^2$ across the aperture:

    $$
    \frac{1}{D}\int_{-D/2}^{D/2}\frac{r^2}{r^2+y^2}\,dy = \frac{2r}{D}\arctan\frac{D}{2r}
    \;=\; 0.947 \text{ at } 1.2D,\quad 0.980 \text{ at } 2D .
    $$

    For planar arrays the Primer includes the projected area and polarisation of each element and finds 93 % at 1.2D and
    at least 95 % beyond $d_B = 2D$, where D is the diagonal. Off broadside, $r_n \approx r - y_n\sin\theta$ to first order, so
    Γ ≈ $\big(\frac{r - (D/2)\sin\theta}{r + (D/2)\sin\theta}\big)^2$, while the average of $r^2/r_n^2$ stays close to one.

## Further reading

- E. Björnson, Ö. T. Demir and L. Sanguinetti, "A primer on near-field beamforming for arrays and reconfigurable intelligent surfaces," *Proc. Asilomar Conf. Signals, Systems, and Computers*, 2021. [arXiv:2110.06661](https://arxiv.org/abs/2110.06661)
- H. Lu and Y. Zeng, "Communicating with extremely large-scale array/surface: unified modelling and performance analysis," *IEEE Trans. Wireless Commun.*, 2022. [arXiv:2104.13162](https://arxiv.org/abs/2104.13162)
- A. Kosasih, Ö. T. Demir, N. Kolomvakis and E. Björnson, "The roles of spatial frequencies and degrees-of-freedom in near-field communications," 2024. [arXiv:2407.07448](https://arxiv.org/abs/2407.07448)
- P. Ramezani and E. Björnson, "Near-field beamforming and multiplexing using extremely large aperture arrays," in *Fundamentals of 6G Communications and Networking*, Springer, 2023. [arXiv:2209.03082](https://arxiv.org/abs/2209.03082)

---

:octicons-arrow-left-24: [The Reactive Near Field: λ/2π and 0.62√(D³/λ)](reactive-near-field.md) &nbsp;·&nbsp; [The Rayleigh Distance and the Effective Rayleigh Distance](rayleigh-distance.md) :octicons-arrow-right-24:
