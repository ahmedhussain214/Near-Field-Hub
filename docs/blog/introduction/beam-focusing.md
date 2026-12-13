---
title: Beam Focusing
description: Concentrating energy at a point rather than along a direction, distance-domain multiplexing, and near-field codebooks.
---

# Beam Focusing

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 13 min read &nbsp; · &nbsp; **Category:** Introduction

!!! abstract "In this post"
    - Focusing weights $\mathbf{w} = \mathbf{b}(r_0,\theta_0)$ and why they are optimal for a line-of-sight user
    - What a focused beam looks like **in range** as well as in angle
    - **Distance-domain multiplexing:** separating users who share the same direction
    - Near-field **codebooks**: why distance should be sampled uniformly in $\cos^2\theta/r$
    - Beam training and hardware

    **Assumes:** [Array Response Vectors](array-response-vectors.md) and [Beam Steering](beam-steering.md).

---

## 1. Focusing weights

For a line-of-sight user at $(r_0,\theta_0)$ the channel is proportional to the near-field array response
$\mathbf{b}(r_0,\theta_0)$. By Cauchy–Schwarz, the unit-norm weight vector that maximises the received gain is

$$
\boxed{\;\mathbf{w} = \mathbf{b}(r_0,\theta_0)\;}
\qquad\Longleftrightarrow\qquad
w_n = \frac{1}{\sqrt{N}}\,e^{-jk\,(r_n - r_0)},\quad r_n = \sqrt{r_0^2 + y_n^2 - 2r_0y_n\sin\theta_0}.
$$

Each element pre-compensates its own path length to the target, so all contributions arrive
**in phase at that point**: the array acts like a lens. Two properties carry over from steering:

- **Unit modulus.** Only the phases change, so focusing needs no new hardware. The same phase
  shifters that steer a beam can focus it, given the right phase profile.
- **Steering is a special case.** As $r_0 \to \infty$ the phase profile becomes linear and
  $\mathbf{b}(r_0,\theta_0) \to \mathbf{a}(\theta_0)$ (up to a common phase). A steered beam is a beam
  focused at infinity.

In the Fresnel approximation the phase profile is

$$
\arg w_n \approx k\,y_n\sin\theta_0 \;-\; k\,\frac{y_n^2\cos^2\theta_0}{2r_0},
$$

which is a linear part that **steers** plus a quadratic part that **focuses**, like a prism followed by a
lens. The focusing term has curvature $\cos^2\theta_0/r_0$, a quantity that appears again in §4.

## 2. The focal spot: angle *and* range

The heat maps in [Array Response Vectors](array-response-vectors.md#5-beam-steering-vs-beam-focusing)
show the focal spot in the plane. Here we look along the beam axis, where steering and focusing
differ most. The array has 256 elements at 28 GHz ($D = 1.37$ m, $2D^2/\lambda \approx 348$ m):

<figure markdown>
![Gain along range](../../assets/figures/fig_focus_range.png){ width="680" }
<figcaption>Normalised gain along the broadside axis. Each focused beam peaks at its focal distance F and falls off on both sides. The steered beam (dashed) only reaches full gain far away. Code: <a href="../../../code/beam_focusing.py">beam_focusing.py</a>.</figcaption>
</figure>

Three things to notice:

1. **Full gain at the target.** All three focused beams reach 0 dB at their focal distance, while the
   steered beam is 10–17 dB lower at those distances.
2. **Finite extent in range.** Behind the focal point the gain falls again, by 10–17 dB far away.
   Energy is delivered *to a point*, not along a ray.
3. **The spot lengthens with distance.** The focal region is sub-metre at 3 m, several metres at 8 m
   and tens of metres at 25 m. This *beam depth* is the subject of the [next post](beam-depth.md).

Try it in the interactive demo: put the target close to the array, then far away, and compare focusing with steering.

<div class="nf-demo" data-demo="beamfocus"></div>

## 3. Distance-domain multiplexing

In the far field, two users in the **same direction** have identical array responses ($\mathbf{a}(\theta)$ does
not depend on $r$). No precoder can separate them, and they must be split in time or frequency. In the near field their responses
differ, and how much they differ is measured by the correlation $|\mathbf{b}(r_1,\theta)^H\mathbf{b}(r_2,\theta)|^2$:

<figure markdown>
![Distance multiplexing](../../assets/figures/fig_distance_multiplexing.png){ width="680" }
<figcaption>Correlation between a user at 4 m and a second user at the same angle (broadside), for three array sizes at 28 GHz. The far-field model predicts 0 dB (fully correlated) everywhere.</figcaption>
</figure>

- With **256 elements**, a second user beyond about 6 m (or closer than about 3 m) is more than 10 dB
  decorrelated from the first. A focused beam on one user leaks little energy to the other, and
  zero-forcing or MMSE precoding removes the rest.
- With **64 elements** the two users stay highly correlated at all distances: the array is too small
  relative to the distances involved.
- This is a new **spatial dimension**, useful for users along a corridor, a street or a train
  platform that a far-field system would see as one direction.

## 4. Near-field codebooks: how to sample distance

A far-field codebook samples angles uniformly in $\sin\theta$. How should distance be sampled? In the
Fresnel approximation, the correlation between two responses at the **same angle** is

$$
\big|\mathbf{b}(r_1,\theta)^H\mathbf{b}(r_2,\theta)\big|
\approx \Big|\frac{1}{N}\sum_{n} \exp\!\Big(-j\frac{k\,y_n^2}{2}\Big(\frac{\cos^2\theta}{r_1} - \frac{\cos^2\theta}{r_2}\Big)\Big)\Big|,
$$

because the linear (angle) terms cancel. It depends on the two distances **only through the difference of
$\cos^2\theta/r$**. The figure confirms this with the exact model:

<figure markdown>
![Sampling in cos2/r](../../assets/figures/fig_focus_sampling.png){ width="680" }
<figcaption>Exact correlation plotted against the difference in cos²θ/r, for three angles and reference distances. The curves nearly coincide. The 60° curve, whose reference point is only 1.25 m from a 1.37 m array, deviates where higher-order terms matter.</figcaption>
</figure>

This gives the design rule behind **polar-domain codebooks**:

- sample **angle** uniformly in $\sin\theta$, as in the DFT codebook;
- sample **distance** uniformly in $\cos^2\theta/r$, which places codewords **densely near the array and
  sparsely far away**, ending with a codeword at $r = \infty$ (the far-field beam).

A codeword spacing that keeps the correlation between neighbours above a chosen threshold (for example 0.5)
fixes the number of distance rings. The [Beam Depth](beam-depth.md) post derives that spacing in closed form.

!!! info "Channel estimation"
    The same observation explains why near-field channels are sparse in a **polar** (angle × $\cos^2\theta/r$)
    dictionary but not in the DFT (angle-only) dictionary. That is the basis of polar-domain compressed-sensing
    channel estimators. See Cui & Dai in the [reading list](../../papers.md#channel-modelling-regions).

## 5. Beam training in the near field

Searching a two-dimensional (angle × distance) codebook exhaustively is expensive. Common shortcuts include:

- **Two-stage search:** sweep DFT beams to find the angle (a near-field user still lights up the
  right *region* of angles), then sweep distance rings at that angle.
- **Hierarchical search:** start with wide, shallow beams and refine in both angle and distance.
- **Wideband tricks:** with true-time-delay hardware the focal point moves with frequency, so one
  OFDM symbol can probe many angle–distance pairs at once (see [Wideband Near Field](../communication/wideband.md)).

## 6. Steering vs focusing at a glance

| | Beam steering | Beam focusing |
|---|---|---|
| Weights | $\mathbf{a}(\theta_0)$, linear phase | $\mathbf{b}(r_0,\theta_0)$, linear + quadratic phase |
| Energy goes | along a direction | to a point |
| Peak gain on a near-field user | reduced (defocused) | full array gain |
| Separates users at the same angle | no | yes, if far enough apart in $\cos^2\theta/r$ |
| Codebook | angle only (DFT) | angle × distance (polar) |
| Hardware | phase shifters | the same phase shifters |

## 7. Key takeaways

- Focusing weights $\mathbf{b}(r_0,\theta_0)$ are unit-modulus and optimal for a line-of-sight user. Steering is focusing at infinity.
- A focused beam has a finite extent in range. Users at the same angle but different distances can be separated.
- In the Fresnel approximation, distance selectivity depends only on $\cos^2\theta/r$, so near-field codebooks sample distance uniformly in that variable.
- Focusing needs no extra hardware, but beam training and channel estimation must search over distance as well as angle.

**Next:** [Beam Depth](beam-depth.md) derives exactly how long the focal spot is, and the distance beyond which focusing stops working.
