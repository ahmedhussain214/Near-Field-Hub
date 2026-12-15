---
title: "Favorable Propagation"
description: "When do two users' channels become orthogonal as the array grows? Rich scattering versus line of sight, beamwidth and the users' angular separation."
---

# Favorable Propagation

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 4 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - **Favorable propagation**: users' channel vectors become orthogonal
    - In rich scattering the correlation falls as **1/M**
    - In line of sight it depends on the **angle between users** compared with the beamwidth
    - Why users inside one beam remain hard to separate

    **Assumes:** [Channel Hardening](channel-hardening.md).

---

## 1. Orthogonal users for free

Two users' channel vectors $\mathbf h_1$ and $\mathbf h_2$ are **orthogonal** if $\mathbf h_1^H\mathbf h_2 = 0$. Then a beam
matched to user 1 delivers nothing to user 2, and simple maximum-ratio processing has no interference.
**Favorable propagation** is the property that

$$
\frac{|\mathbf h_1^H\mathbf h_2|^2}{\|\mathbf h_1\|^2\,\|\mathbf h_2\|^2} \to 0 \quad \text{as } M \text{ grows.}
$$

In rich scattering (i.i.d. Rayleigh) this normalised correlation has mean exactly $1/M$. In line of sight it is the
**array pattern** of a beam pointed at user 1, evaluated at user 2.

<div class="nf-demo" data-demo="c-fav"></div>

Things to try:

- **Defaults** (64 antennas, users 10° apart): user 2 receives −24.9 dB of the beam aimed at user 1, better than the
  −18.1 dB average of rich scattering.
- **Users 1° apart**: the beam (3.6° from null to null) covers both. The correlation is −5 dB and grows no smaller until M is
  large enough that the beam narrows below 1°.
- **Drag M**: the red curve falls in steps as nulls of the pattern sweep past user 2. Line-of-sight favorable propagation is
  real but depends on geometry.
- **Point user 1 at 60°**: the beam widens by 1/cos θ, so users near endfire are harder to separate.

## 2. Consequences

| Situation | Correlation | What works |
|---|---|---|
| Rich scattering, any users | ≈ 1/M | MR is close to optimal for M ≫ K |
| Line of sight, users > one beamwidth apart | small, sidelobe level | MR works; ZF cleans the sidelobes |
| Line of sight, users within one beam | close to 1 | ZF loses a lot of power; schedule them on different resources |

With very large arrays at short range, the beam also focuses in **distance**, and users at the same angle but different
ranges can become separable. That is the near field, in Parts 5 and 6.

??? note "The maths: the line-of-sight correlation"
    For a half-wavelength ULA, $\mathbf h_k = e^{j\phi_k}[1, e^{j\pi u_k}, \dots, e^{j\pi(M-1)u_k}]^T$ with $u_k = \sin\theta_k$:

    $$
    \frac{|\mathbf h_1^H\mathbf h_2|^2}{M^2} = \left|\frac{\sin\!\big(M\pi(u_2-u_1)/2\big)}{M\sin\!\big(\pi(u_2-u_1)/2\big)}\right|^2,
    $$

    with first nulls at $|u_2 - u_1| = 2/M$. The beam is $4/M$ wide in $u$ between nulls, about $4/(M\cos\theta)$ radians.
    For i.i.d. Rayleigh, $\mathbb E\{|\mathbf h_1^H\mathbf h_2|^2\} = M$ and $\mathbb E\{\|\mathbf h_k\|^2\} = M$, giving the
    $1/M$ law.

## Further reading

- H. Q. Ngo, E. G. Larsson and T. L. Marzetta, "Aspects of favorable propagation in massive MIMO," *Proc. EUSIPCO*, 2014.
- T. L. Marzetta, E. G. Larsson, H. Yang and H. Q. Ngo, *Fundamentals of Massive MIMO*, Cambridge University Press, 2016.
- E. Björnson, J. Hoydis and L. Sanguinetti, *Massive MIMO Networks: Spectral, Energy, and Hardware Efficiency*, Now Publishers, 2017.

---

:octicons-arrow-left-24: [Channel Hardening](channel-hardening.md) &nbsp;·&nbsp; [Linear Precoding: MRT, ZF and RZF](linear-precoders.md) :octicons-arrow-right-24:
