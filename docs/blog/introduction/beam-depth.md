---
title: Beam Depth
description: How long the focal spot of a near-field beam is, a closed-form 3-dB beam depth for a ULA, and the distance beyond which focusing stops working.
---

# Beam Depth

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 12 min read &nbsp; · &nbsp; **Category:** Introduction

!!! abstract "In this post"
    - Definition of the **3-dB beam depth**
    - A short derivation for a ULA in the Fresnel approximation, with a **closed-form** result
    - The **maximum focusing distance** $F_{\max} \approx 0.144 \cdot 2D^2\cos^2\theta/\lambda$
    - Checks against exact simulation, the effect of angle, and what it means for multiplexing and sensing

    **Assumes:** [Beam Focusing](beam-focusing.md).

---

## 1. Definition

Focus a beam at distance $F$ and angle $\theta$, and move a receiver along the same direction. The
**normalised gain along range** is

$$
G(r) = \big|\mathbf{b}(r,\theta)^H\,\mathbf{b}(F,\theta)\big|^2, \qquad G(F) = 1.
$$

The **3-dB beam depth** is the length of the interval $[r_{\text{near}}, r_{\text{far}}]$ around $F$ where
$G(r) \ge 1/2$. A small beam depth means a sharp focal spot. An infinite beam depth means the beam never
loses half its power behind the focal point, so it behaves like a steered beam.

## 2. Derivation (ULA, Fresnel approximation)

Using the Fresnel form of the array response, the linear (angle) terms cancel because both vectors share
$\theta$. What remains is the quadratic term:

$$
\mathbf{b}(r,\theta)^H\mathbf{b}(F,\theta)
\approx \frac{1}{N}\sum_{n} \exp\!\Big(j\,\frac{k\,y_n^2\cos^2\theta}{2}\Big(\frac{1}{r} - \frac{1}{F}\Big)\Big).
$$

For a large array the sum becomes an integral over the normalised position $x = y/D \in [-\tfrac12, \tfrac12]$:

$$
G(r) \approx \Big|\int_{-1/2}^{1/2} e^{\,j\beta x^2}\,dx\Big|^2,
\qquad
\beta = \frac{\pi D^2\cos^2\theta}{\lambda}\,\Big|\frac{1}{r} - \frac{1}{F}\Big|.
$$

The gain is a function of a **single** number $\beta$. It is the intensity of a Fresnel integral, which
equals 1 at $\beta = 0$ and decreases as $\beta$ grows. Solving $G = 1/2$ numerically gives

$$
\beta_{3\text{dB}} \approx 10.92 .
$$

So the 3-dB region is the set of distances where

$$
\Big|\frac{1}{r} - \frac{1}{F}\Big| \;\le\; \frac{1}{F_{\max}},
\qquad
\boxed{\,F_{\max} = \frac{\pi D^2\cos^2\theta}{\beta_{3\text{dB}}\,\lambda}
\;\approx\; 0.144 \cdot \frac{2D^2\cos^2\theta}{\lambda}\,}
$$

Solving for $r$:

$$
r_{\text{near}} = \frac{F}{1 + F/F_{\max}},
\qquad
r_{\text{far}} =
\begin{cases}
\dfrac{F}{1 - F/F_{\max}}, & F < F_{\max}\\[2mm]
\infty, & F \ge F_{\max}
\end{cases}
$$

$$
\boxed{\;\mathrm{BD}_{3\text{dB}} = r_{\text{far}} - r_{\text{near}} = \frac{2F^2F_{\max}}{F_{\max}^2 - F^2}\;}
\qquad (F < F_{\max}).
$$

!!! note "Reading the result"
    - **Depth is quadratic in F for close focus.** For $F \ll F_{\max}$, $\mathrm{BD} \approx 2F^2/F_{\max}
      \approx 6.9\,F^2\lambda/(D^2\cos^2\theta)$. Doubling the focal distance makes the spot about 4× longer,
      and doubling the aperture makes it about 4× shorter.
    - **The spot is asymmetric.** $r_{\text{far}} - F > F - r_{\text{near}}$, so the beam extends further behind
      the focal point than in front of it. This is natural, since the variable that matters is $1/r$, not $r$.
    - **Focusing has a range limit.** Beyond $F_{\max}$, about 14% of the Rayleigh distance, the beam no
      longer drops 3 dB behind the target and behaves like a steered beam. The "useful" near field for
      focusing is therefore much smaller than $2D^2/\lambda$.
    - **Angle matters.** The effective aperture is $D\cos\theta$, so off-broadside beams are deeper and
      $F_{\max}$ shrinks by $\cos^2\theta$.

## 3. Check against exact simulation

The closed form uses two approximations, Fresnel phase and a continuous aperture. The figures compare it
with the exact spherical-wave model for a 256-element, 28 GHz array ($D = 1.37$ m,
$2D^2/\lambda \approx 348$ m, so $F_{\max} \approx 50$ m at broadside):

<figure markdown>
![Beam depth profiles](../../assets/figures/fig_beam_depth_profiles.png){ width="700" }
<figcaption>Exact gain along range for three focal distances. Shaded bands: the 3-dB interval predicted by the closed form. Code: <a href="../../../code/beam_depth.py">beam_depth.py</a>.</figcaption>
</figure>

| Focal distance F | Closed form $[r_{\text{near}}, r_{\text{far}}]$ | Exact simulation | 3-dB depth |
|---|---|---|---|
| 5 m | 4.55 – 5.55 m | 4.54 – 5.56 m | ≈ 1.0 m |
| 15 m | 11.5 – 21.4 m | 11.6 – 21.4 m | ≈ 10 m |
| 40 m | 22.2 – 199 m | 22.3 – 193 m | ≈ 170 m |

<figure markdown>
![Beam depth vs focal distance](../../assets/figures/fig_beam_depth_vs_focus.png){ width="700" }
<figcaption>3-dB beam depth against focal distance at broadside and at 45°. Lines: closed form. Circles: exact simulation. The depth diverges at F_max (dotted), which is halved at 45° because cos²45° = ½.</figcaption>
</figure>

The agreement is within a few per cent until $F$ gets very close to $F_{\max}$, where the far edge is
extremely sensitive. The one visible outlier (45°, very close focus) is where the focal point is closer to
the array than the aperture itself, so higher-order terms matter.

!!! info "Other array shapes"
    The constant 0.144 is specific to a **uniform linear array**. The same argument for other apertures gives
    different constants. For planar arrays, Björnson *et al.* report finite depth up to roughly one tenth of
    the Fraunhofer distance, and Kosasih & Björnson compare linear, circular and square arrays in detail
    (see the [reading list](../../papers.md#beam-focusing-beam-depth)).

## 4. What beam depth means in practice

**How many users fit along one direction?** The 3-dB region always spans a width of $2/F_{\max}$ in the
variable $1/r$. Distances from $r_{\min}$ out to infinity cover $1/r_{\min}$ in that variable, so the number of
non-overlapping focal "slots" along one direction is roughly

$$
N_{\text{slots}} \approx \frac{F_{\max}}{2\,r_{\min}}.
$$

For the 256-element 28 GHz array ($F_{\max} \approx 50$ m) and users no closer than 2 m, that is about
**12 slots** along each direction. They are packed densely near the array and sparsely far away.
This is the same "uniform in $\cos^2\theta/r$" rule as the polar codebook in [Beam Focusing](beam-focusing.md#4-near-field-codebooks-how-to-sample-distance),
now with a concrete spacing.

**Sensing and localization.** Beam depth is the range resolution a single narrowband array can achieve
without bandwidth. It is sub-metre for close targets and degrades quadratically with distance, which sets
the operating range of the [sensing](../sensing/index.md) and [localization](../localization/index.md)
applications later in the tutorial.

**Design rule of thumb.** To focus at distance $F$, the array needs $F \lesssim 0.144 \cdot 2D^2/\lambda$, that is
$D \gtrsim \sqrt{3.5\,F\lambda}$. At 28 GHz ($\lambda \approx 1.07$ cm), focusing at 20 m needs an aperture of at least
about 0.87 m. At 140 GHz the same goal needs only about 0.39 m.

## 5. Key takeaways

- The 3-dB beam depth of a focused ULA beam has the closed form $2F^2F_{\max}/(F_{\max}^2 - F^2)$.
- Focusing works only up to $F_{\max} \approx 0.144\cdot 2D^2\cos^2\theta/\lambda$, roughly a seventh of the Rayleigh distance at broadside.
- Depth grows quadratically with focal distance and shrinks quadratically with aperture. Off-broadside beams are deeper.
- The focal region is uniform in $1/r$. That sets how many users can share one direction and the range resolution for sensing.

This completes the **Introduction**. The next category, [Electromagnetics](../electromagnetics/index.md),
goes underneath the array model: how the fields themselves behave around a radiating source.
