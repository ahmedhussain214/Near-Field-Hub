---
title: Beam Depth
description: How long the focal spot of a near-field beam is, a closed-form 3-dB beam depth for a ULA, and the distance beyond which focusing stops working.
---

# Beam Depth

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 6 min read &nbsp; · &nbsp; **Category:** Introduction

!!! abstract "In this post"
    - Definition of the **3-dB beam depth**
    - A **closed-form** result for a ULA, and the **maximum focusing distance** $F_{\max}$
    - A check against exact simulation, and what beam depth means in practice

    **Assumes:** [Beam Focusing](beam-focusing.md).

---

## 1. Definition

Focus a beam at distance $F$ and angle $\theta$, and move a receiver along that direction. The normalised gain is

$$
G(r) = \big|\mathbf{b}(r,\theta)^H\,\mathbf{b}(F,\theta)\big|^2, \qquad G(F) = 1.
$$

The **3-dB beam depth** is the length of the range interval $[r_{\text{near}}, r_{\text{far}}]$ where $G(r) \ge 1/2$.
A small depth means a sharp focal spot. An infinite depth means the beam behaves like a steered beam.

## 2. Closed form (ULA, Fresnel approximation)

Both vectors share the angle, so their linear phase terms cancel and only the quadratic term remains. For a
large array the gain becomes a Fresnel integral of a **single** parameter:

$$
G(r) \approx \Big|\int_{-1/2}^{1/2} e^{\,j\beta x^2}\,dx\Big|^2,
\qquad
\beta = \frac{\pi D^2\cos^2\theta}{\lambda}\,\Big|\frac{1}{r} - \frac{1}{F}\Big| .
$$

$G$ drops to $1/2$ at $\beta_{3\text{dB}} \approx 10.92$. The 3-dB region is therefore
$|1/r - 1/F| \le 1/F_{\max}$, with

$$
\boxed{\,F_{\max} = \frac{\pi D^2\cos^2\theta}{\beta_{3\text{dB}}\,\lambda}\;\approx\; 0.144 \cdot \frac{2D^2\cos^2\theta}{\lambda}\,}
\qquad
\boxed{\;\mathrm{BD}_{3\text{dB}} = \frac{2F^2F_{\max}}{F_{\max}^2 - F^2}\;}\quad (F < F_{\max}),
$$

with edges $r_{\text{near}} = F/(1 + F/F_{\max})$ and $r_{\text{far}} = F/(1 - F/F_{\max})$ (infinite when $F \ge F_{\max}$).

What this says:

- **Depth grows as $F^2$ and shrinks as $D^2$.** For $F \ll F_{\max}$, $\mathrm{BD} \approx 2F^2/F_{\max}$: doubling
  the focal distance makes the spot about 4× longer; doubling the aperture makes it about 4× shorter.
- **Focusing has a range limit.** Beyond $F_{\max}$, about 14% of the Rayleigh distance, the gain never drops
  3 dB behind the target. The useful region for focusing is much smaller than $2D^2/\lambda$.
- **The spot is asymmetric** and extends further behind the focal point than in front, because the natural
  variable is $1/r$.
- **Angle matters.** The effective aperture is $D\cos\theta$, so $F_{\max}$ shrinks by $\cos^2\theta$ off broadside.

## 3. Check against exact simulation

For a 256-element array at 28 GHz ($D = 1.37$ m, $2D^2/\lambda \approx 348$ m, $F_{\max} \approx 50$ m at broadside):

| Focal distance F | Closed form | Exact simulation | 3-dB depth |
|---|---|---|---|
| 5 m | 4.55 – 5.55 m | 4.54 – 5.56 m | ≈ 1.0 m |
| 15 m | 11.5 – 21.4 m | 11.6 – 21.4 m | ≈ 10 m |
| 40 m | 22.2 – 199 m | 22.3 – 193 m | ≈ 170 m |

<figure markdown>
![Beam depth vs focal distance](../../assets/figures/fig_beam_depth_vs_focus.png){ width="700" }
<figcaption>3-dB beam depth against focal distance at broadside and at 45°. Lines: closed form. Circles: exact simulation. The depth diverges at F_max (dotted), which halves at 45° because cos²45° = ½.</figcaption>
</figure>

The closed form matches the exact model within a few per cent, except very close to $F_{\max}$ and for focal
points closer to the array than its own aperture. The constant 0.144 is specific to a linear array; planar and
circular arrays give different constants (see the [reading list](../../papers.md#beam-focusing-beam-depth)).

## 4. In practice

- **Users per direction.** Each focal spot spans $2/F_{\max}$ in $1/r$, so about $F_{\max}/(2r_{\min})$ users fit
  along one direction: around 12 for the array above with users beyond 2 m, packed densely near the array.
- **Range resolution.** Beam depth is the range resolution of a narrowband array, which matters for
  [sensing](../sensing/index.md) and [localization](../localization/index.md).
- **Sizing an array.** Focusing at distance $F$ needs $D \gtrsim \sqrt{3.5\,F\lambda}$: about 0.87 m at 28 GHz
  for $F = 20$ m, but only 0.39 m at 140 GHz.

## 5. Key takeaways

- The 3-dB beam depth of a focused ULA beam is $2F^2F_{\max}/(F_{\max}^2 - F^2)$.
- Focusing works only up to $F_{\max} \approx 0.144\cdot 2D^2\cos^2\theta/\lambda$, about a seventh of the Rayleigh distance.
- Depth grows quadratically with focal distance and shrinks quadratically with aperture.

This completes the **Introduction**. The next category, [Electromagnetics](../electromagnetics/index.md),
looks at how the fields themselves behave around a radiating source.
