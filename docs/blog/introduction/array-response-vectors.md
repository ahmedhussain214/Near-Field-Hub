---
title: Array Response Vectors
description: Near-field and far-field array response vectors, their mismatch, and a first look at beam focusing.
---

# Array Response Vectors

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 12 min read &nbsp; · &nbsp; **Category:** Introduction

!!! abstract "In this post"
    - From path differences to the **array response vector** (ARV), also called the steering vector
    - Far-field ARV $\mathbf{a}(\theta)$ vs near-field ARV $\mathbf{b}(r,\theta)$, and the Fresnel "chirp" view
    - How much gain a far-field beam loses on a near-field user
    - Beam steering vs beam focusing, with an interactive demo
    - Extension to planar arrays, and Python code

    **Assumes:** [Wavefront Propagation](wavefront-propagation.md) (notation $y_n$, $r_n$, $\theta$, $D$).

---

## 1. From path differences to a vector

Let a narrowband source at $(r,\theta)$ transmit symbol $s$. Keeping the common amplitude $1/r$
(the uniform-spherical-wave model), element $n$ receives

$$
x_n \;=\; \frac{\alpha}{r}\, e^{-jk r_n}\, s \;=\; \underbrace{\frac{\alpha}{r} e^{-jkr}}_{\text{common}}\; e^{-jk(r_n - r)}\, s .
$$

The common factor is the same for every element. The **spatial signature** of the source is the
per-element phase $e^{-jk(r_n - r)}$. Stacking it over the array and normalising to unit norm gives
the **near-field array response vector**

$$
\boxed{\;
\mathbf{b}(r,\theta) = \frac{1}{\sqrt{N}}
\Big[e^{-jk(r_0 - r)},\; e^{-jk(r_1 - r)},\; \dots,\; e^{-jk(r_{N-1} - r)}\Big]^{T}
\;}
\qquad r_n = \sqrt{r^2 + y_n^2 - 2ry_n\sin\theta}.
$$

The whole array then receives $\mathbf{x} = \sqrt{N}\,\frac{\alpha}{r}e^{-jkr}\, \mathbf{b}(r,\theta)\, s + \mathbf{n}$.
A line-of-sight channel is a scaled ARV, and a multipath channel is a sum of ARVs, one per path or
scatterer. Everything in near-field beamforming, channel estimation and sensing is built on this vector.

## 2. The far-field special case

With the planar approximation $r_n - r \approx -y_n\sin\theta$, the ARV loses its dependence on $r$:

$$
\mathbf{a}(\theta) = \frac{1}{\sqrt{N}}\Big[e^{\,jky_n\sin\theta}\Big]_{n=0}^{N-1}
\;\overset{d=\lambda/2}{=}\;
\frac{1}{\sqrt{N}}\Big[e^{\,j\pi\delta_n\sin\theta}\Big]_{n=0}^{N-1}.
$$

This is the familiar Vandermonde (DFT-like) steering vector. Its phase is **linear** in the element
index, with one spatial frequency $\sin\theta/\lambda$ across the whole array. This structure is why
far-field codebooks are DFT matrices and why angle estimation reduces to spectral estimation.

## 3. The Fresnel view: the ARV is a spatial chirp

Using the second-order (Fresnel) model,

$$
b_n(r,\theta) \approx \frac{1}{\sqrt{N}}
\exp\!\Big(\,jk\,y_n\sin\theta \;-\; jk\,\frac{y_n^2\cos^2\theta}{2r}\Big).
$$

The phase is **linear + quadratic** in $y_n$, the spatial analogue of a linear-FM chirp.
The *local* spatial frequency at element $n$ is

$$
\frac{1}{2\pi}\frac{\partial \phi_n}{\partial y_n} = \frac{1}{\lambda}\Big(\sin\theta - \frac{y_n\cos^2\theta}{r}\Big),
$$

so **each element sees the source from a slightly different angle**. Elements at the top of the
array look "down" toward the source, and elements at the bottom look "up". The spread of these local
angles carries the distance information. It shrinks as $D/r$ shrinks, so far away all elements
agree and only the angle remains.

!!! tip "Two consequences you will meet again"
    - **Codebooks.** Near-field codebooks must sample both angle and distance. A common choice is the
      *polar-domain* codebook: angles sampled uniformly in $\sin\theta$, distances sampled
      non-uniformly, densely near the array and sparsely far away.
    - **Energy spread.** A near-field ARV is *not* sparse in the angular (DFT) domain. Its energy leaks
      over many DFT beams, which is why far-field compressed-sensing channel estimators degrade in the near field.

## 4. What happens if we ignore the near field?

Suppose a base station points a far-field beam $\mathbf{w} = \mathbf{a}(\theta)$ at a user whose true
response is $\mathbf{b}(r,\theta)$, with the *correct angle*, just ignoring curvature.
The normalised beamforming gain is $|\mathbf{a}(\theta)^H\mathbf{b}(r,\theta)|^2 \le 1$.

<figure markdown>
![Far-field beam on a near-field user](../../assets/figures/fig_arv_correlation.png){ width="620" }
<figcaption>Normalised gain of a far-field beam aimed at the correct angle, against user distance. N = 128, d = λ/2, 28 GHz (D = 68 cm, 2D²/λ ≈ 86 m). Code: <a href="../../../code/array_response.py">array_response.py</a>.</figcaption>
</figure>

Observations:

- Beyond about $2D^2/\lambda$ the loss is negligible: far-field beamforming is fine.
- At **10 m** a broadside user already loses about **5 dB**, and at a few metres more than 10 dB.
- The loss is smaller toward endfire ($\theta = 60^\circ$) because the curvature term scales with
  $\cos^2\theta$. The array's *effective* aperture seen from that direction is smaller.
- Significant loss sets in well **inside** $2D^2/\lambda$. This motivates the performance-based
  boundaries discussed in [Regions & Boundaries](../communication/regions-and-boundaries.md).

## 5. Beam steering vs beam focusing

The remedy is to match the weights to the near-field ARV: $\mathbf{w} = \mathbf{b}(r_0,\theta_0)$.
The beam then concentrates energy around the **point** $(r_0,\theta_0)$ instead of along a
**direction**. This is called beam focusing.

<figure markdown>
![Beam steering vs focusing](../../assets/figures/fig_beam_patterns.png)
<figcaption>Normalised array gain $|\mathbf{w}^H\mathbf{b}(r,\theta)|^2$ over the x–y plane. Left: far-field weights $\mathbf{a}(20^\circ)$ produce a ray that only becomes "focused" far away. Right: near-field weights $\mathbf{b}(4\,\text{m}, 20^\circ)$ concentrate energy around the target, with gain falling off *in range* as well as in angle.</figcaption>
</figure>

Try it yourself: click to move the target, change the number of elements, and switch between steering and focusing.
With few elements (small $D$) or a distant target, the two beams look the same. With many elements
and a close target, focusing gives a spot of finite **beam depth**.

<div class="nf-demo" data-demo="beamfocus"></div>

The posts on [Beam Steering](beam-steering.md), [Beam Focusing](beam-focusing.md) and
[Beam Depth](beam-depth.md) quantify these patterns.

## 6. Beyond the ULA: planar arrays

For any array geometry, with element $m$ at position $\mathbf{p}_m$ and a source at $\mathbf{q}$,
the near-field ARV is simply

$$
[\mathbf{b}(\mathbf{q})]_m = \frac{1}{\sqrt{M}}\, e^{-jk\left(\|\mathbf{q}-\mathbf{p}_m\| - \|\mathbf{q}\|\right)} .
$$

For a uniform planar array (UPA) in the $y$–$z$ plane, with the source at distance $r$, azimuth
$\theta$ and elevation $\phi$, this depends on **three** parameters $(r,\theta,\phi)$. The far-field
limit factorises into a Kronecker product of two ULA vectors, while the near-field vector
generally does not. That matters for codebook and estimator design and is covered in
[Array Geometries](../communication/array-geometries.md).

## 7. Code

The helper module used by every script on this site:

```python title="docs/code/nf_common.py (excerpt)"
import numpy as np

def element_positions(N, d):
    delta = np.arange(N) - (N - 1) / 2
    return delta * d

def nf_response(r, theta, y, lam):
    """Exact near-field ARV b(r, theta), unit norm."""
    k = 2 * np.pi / lam
    rn = np.sqrt(r**2 + y**2 - 2 * r * y * np.sin(theta))
    return np.exp(-1j * k * (rn - r)) / np.sqrt(len(y))

def ff_response(theta, y, lam):
    """Far-field ARV a(theta), unit norm."""
    k = 2 * np.pi / lam
    return np.exp(1j * k * y * np.sin(theta)) / np.sqrt(len(y))

# gain of a far-field beam on a user at 10 m broadside, N = 128 at 28 GHz
lam = 3e8 / 28e9
y = element_positions(128, lam / 2)
g = abs(np.vdot(ff_response(0.0, y, lam), nf_response(10.0, 0.0, y, lam)))**2
print(f"{10*np.log10(g):.1f} dB")
```

Full scripts: [Simulation Codes](../../codes.md).

## 8. Key takeaways

- The near-field ARV $\mathbf{b}(r,\theta)$ collects the per-element phases $e^{-jk(r_n-r)}$ and depends on **angle and distance**.
- The far-field ARV $\mathbf{a}(\theta)$ is its planar limit: linear phase, Vandermonde structure, no distance.
- In the Fresnel approximation the ARV is a **spatial chirp**: each element sees a slightly different angle, and the spread encodes distance.
- Using far-field beams on near-field users costs several dB, well inside $2D^2/\lambda$.
- Matching the weights to $\mathbf{b}(r,\theta)$ gives **beam focusing**: energy concentrated at a point.

**Next:** [Beam Steering](beam-steering.md).
