---
title: Beam Depth
description: The shape of a near-field focal spot in 3D: beamwidth across the beam, beam depth along it, and the distance beyond which focusing stops working.
---

# Beam Depth

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 6 min read &nbsp; · &nbsp; **Category:** Introduction

!!! abstract "In this post"
    - The 3D shape of a focused beam: **beamwidth** across it, **beam depth** along it
    - Why the spot is longer behind the focus than in front
    - How far an array can focus: the limit $F_{\max}$

    **Assumes:** [Beam Focusing](beam-focusing.md).

---

## 1. The focal spot in 3D

<figure markdown>
![3D focused beam](../../assets/figures/fig_beam_depth_3d.png)
<figcaption>A focused beam in 3D. The cone is set by the beamwidths in azimuth (φ<sub>BW</sub>) and elevation (θ<sub>BW</sub>). Along the cone, the energy gathers around the focal distance r<sub>F</sub>; the beam depth is the stretch between r<sub>min</sub> and r<sub>max</sub> where the gain stays within 3 dB of its peak. The glow is computed from the exact focusing profile.</figcaption>
</figure>

A focused beam has two kinds of size:

- **Beamwidth (across the beam).** As for a steered beam, the energy stays inside a cone whose opening angles
  are the beamwidths in azimuth, $\varphi_{\text{BW}}$, and elevation, $\theta_{\text{BW}}$. Each is about
  $0.886\,\lambda/D$ for an aperture $D$ in that plane. At distance $r$ the beam is therefore about
  $\Delta r_{\text{az}} \approx r\,\varphi_{\text{BW}}$ wide and $\Delta r_{\text{el}} \approx r\,\theta_{\text{BW}}$ tall.
- **Beam depth (along the beam).** This is new in the near field. The gain rises towards the focal distance
  $r_F$ and falls again behind it. The **3-dB beam depth** is the length of the region where the gain stays
  within half of its peak:
  $$
  r_{\text{BD}} = r_{\max} - r_{\min}.
  $$

So the focal spot is a small 3D volume: narrow across, limited along. A steered beam has the same width but
**no** limit along the ray.

## 2. Three things to know about beam depth

**It grows quickly with distance.** Close to the array the phase curvature is strong, so a small step in
distance already breaks the alignment and the spot is short. Further out the curvature is weak and the
spot stretches. Roughly, doubling the focal distance makes the spot **four times longer**, and doubling the
aperture makes it **four times shorter**.

**It is asymmetric.** The spot reaches further behind the focus than in front of it,
$r_F - r_{\min} < r_{\max} - r_F$. The reason is that what matters to the array is the *curvature* of the
wave, which changes like $1/r$: it changes fast close to the array and slowly far away.

**There is a limit, $F_{\max}$.** Beyond a certain focal distance the gain never drops by half behind the
target, so the spot never closes and the beam behaves like a steered beam. For a linear array

$$
F_{\max} \approx 0.144\cdot\frac{2D^2\cos^2\theta}{\lambda},
$$

about **one seventh of the Rayleigh distance**. The useful region for focusing is much smaller than the
near field itself.

??? note "The maths: closed-form beam depth for a ULA"
    Moving along the focusing direction, the linear phase terms cancel and only the quadratic one remains.
    For a large array the normalised gain becomes a Fresnel integral of one parameter,
    $$
    G(r) \approx \Big|\int_{-1/2}^{1/2} e^{\,j\beta x^2}dx\Big|^2,\qquad
    \beta = \frac{\pi D^2\cos^2\theta}{\lambda}\Big|\frac1r - \frac1{r_F}\Big|,
    $$
    which drops to $1/2$ at $\beta \approx 10.92$. The 3-dB region is $|1/r - 1/r_F| \le 1/F_{\max}$, so
    $$
    r_{\min} = \frac{r_F}{1 + r_F/F_{\max}},\qquad r_{\max} = \frac{r_F}{1 - r_F/F_{\max}},\qquad
    r_{\text{BD}} = \frac{2r_F^2F_{\max}}{F_{\max}^2 - r_F^2}\quad(r_F < F_{\max}).
    $$
    Check against exact simulation (256 elements, 28 GHz, $D = 1.37$ m, $F_{\max} \approx 50$ m):

    | Focal distance | Closed form | Exact | Beam depth |
    |---|---|---|---|
    | 5 m | 4.55 – 5.55 m | 4.54 – 5.56 m | ≈ 1.0 m |
    | 15 m | 11.5 – 21.4 m | 11.6 – 21.4 m | ≈ 10 m |
    | 40 m | 22.2 – 199 m | 22.3 – 193 m | ≈ 170 m |

## 3. How it scales

<figure markdown>
![Beam depth vs focal distance](../../assets/figures/fig_beam_depth_vs_focus.png){ width="680" }
<figcaption>Beam depth against focal distance for a 256-element array at 28 GHz. Lines: closed form. Circles: exact simulation. The depth explodes as the focus approaches F<sub>max</sub> (dotted), which halves at 45° because the array looks shorter from the side.</figcaption>
</figure>

## 4. Why it matters

- **Serving users along the same direction.** Two users on the same ray can be served separately only if
  their spots do not overlap. Because spots are short near the array and long far away, many users fit close
  by and few far out: around 12 along one direction for the array above, with users beyond 2 m.
- **Range resolution.** For sensing and localization, beam depth tells how well a single narrowband array can
  tell distances apart. See [Sensing](../sensing/index.md) and [Localization](../localization/index.md).
- **Sizing an array.** To focus at 20 m, a 28 GHz array needs an aperture of about 0.9 m; at 140 GHz,
  about 0.4 m is enough.

## 5. Key takeaways

- A focused beam is limited **across** (beamwidth ≈ $\lambda/D$) and **along** (beam depth) the beam.
- Beam depth grows quickly with distance, shrinks quickly with aperture, and is longer behind the focus than in front.
- Focusing works only up to $F_{\max}$, about one seventh of the Rayleigh distance.

This completes the **Introduction**. The next category, [Electromagnetics](../electromagnetics/index.md),
looks at how the fields themselves behave around a radiating source.
