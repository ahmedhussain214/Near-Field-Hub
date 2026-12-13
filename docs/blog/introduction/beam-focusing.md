---
title: Beam Focusing
description: Concentrating energy at a point rather than along a direction: focusing weights and the focal spot in angle and range.
---

# Beam Focusing

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 6 min read &nbsp; · &nbsp; **Category:** Introduction

!!! abstract "In this post"
    - Focusing weights $\mathbf{w} = \mathbf{b}(r_0,\theta_0)$ and why they are optimal for a line-of-sight user
    - What a focused beam looks like **in range** as well as in angle
    - How the array size controls the focal spot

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
lens. The focusing term has curvature $\cos^2\theta_0/r_0$: the closer the target, the stronger the curvature.

## 2. The focal spot: angle *and* range

A steered beam spreads energy along a ray. A focused beam concentrates it in a spot that is limited in
angle **and** in range. The figure shows the gain along the beam axis, where the two differ most, for a 256-element array at 28 GHz
($D = 1.37$ m, $2D^2/\lambda \approx 348$ m):

<figure markdown>
![Gain along range](../../assets/figures/fig_focus_range.png){ width="680" }
<figcaption>Normalised gain along the broadside axis. Each focused beam peaks at its focal distance F and falls off on both sides. The steered beam (dashed) only reaches full gain far away.</figcaption>
</figure>

Three things to notice:

1. **Full gain at the target.** All three focused beams reach 0 dB at their focal distance, while the
   steered beam is 10–17 dB lower at those distances.
2. **Finite extent in range.** Behind the focal point the gain falls again, by 10–17 dB far away.
   Energy is delivered *to a point*, not along a ray.
3. **The spot lengthens with distance.** The focal region is sub-metre at 3 m, several metres at 8 m
   and tens of metres at 25 m. This *beam depth* is the subject of the [next post](beam-depth.md).

**How big is the spot?** For an aperture $D$ the spot width in angle is about the far-field beamwidth
$0.886\,\lambda/(D\cos\theta_0)$, so it shrinks as $1/N$. Its length in range shrinks much faster, roughly as
$1/D^2 \propto 1/N^2$, because distance is encoded in the quadratic phase term. A large array therefore
gives a compact spot; a small one only focuses very close to itself.

Try it in the demo: click to move the focal point and change the number of elements. The white contour marks
the −3 dB spot. With 128 elements the spot closes a few metres from the array; with 16 or 32 elements it never
closes beyond about half a metre, and the "focused" beam is just a steered beam.

<div class="nf-demo" data-demo="beamfocus"></div>

## 3. Steering vs focusing at a glance

| | Beam steering | Beam focusing |
|---|---|---|
| Weights | $\mathbf{a}(\theta_0)$, linear phase | $\mathbf{b}(r_0,\theta_0)$, linear + quadratic phase |
| Energy goes | along a direction | to a point |
| Peak gain on a near-field user | reduced (defocused) | full array gain |
| Spot size | narrow in angle, unlimited in range | narrow in angle **and** limited in range |
| Hardware | phase shifters | the same phase shifters |

## 4. Key takeaways

- Focusing weights $\mathbf{b}(r_0,\theta_0)$ are unit-modulus and optimal for a line-of-sight user. Steering is focusing at infinity.
- Its phase profile is linear (steers) plus quadratic (focuses); the curvature grows as the target comes closer.
- The focal spot is limited in angle ($\propto 1/N$) and in range ($\propto 1/N^2$), and lengthens with distance.
- Focusing needs no extra hardware: the same phase shifters do it.

**Next:** [Beam Depth](beam-depth.md) derives exactly how long the focal spot is, and the distance beyond which focusing stops working.
