---
title: Array Response Vectors
description: What the array response vector is, what each of its parts means, and how phase shifts and phase differences behave in the near and far field.
---

# Array Response Vectors

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 7 min read &nbsp; · &nbsp; **Category:** Introduction

!!! abstract "In this post"
    - The **array response vector** (ARV): what it is and what each part of it represents
    - **Phase shift** at each element vs **phase difference** between elements
    - How the phase differences behave in the **far field** (constant) and the **near field** (changing along the array)

    **Assumes:** [Wavefront Propagation](wavefront-propagation.md) (notation $y_n$, $r_n$, $\theta$, $D$).

---

## 1. What the array response vector is

An array does not see a single signal. It sees $N$ copies of the same wave, one per element, each arriving with a
slightly different phase. The **array response vector** collects these phases into one vector. It is the
"fingerprint" of a source location as seen by the array. Line-of-sight channels, beamformers and estimators are all
built from it.

A narrowband source at distance $r$ and angle $\theta$ transmits a symbol $s$. Element $n$, at height $y_n$, receives

$$
x_n \;=\; \underbrace{\frac{\alpha}{r_n}}_{\text{amplitude}}\;
\underbrace{e^{-jk r_n}}_{\text{phase shift}}\; s,
\qquad r_n = \sqrt{r^2 + y_n^2 - 2\,r\,y_n\sin\theta},\qquad k = \frac{2\pi}{\lambda}.
$$

Each part has a physical meaning:

| Symbol | Meaning |
|---|---|
| $r_n$ | distance travelled by the wave from the source to element $n$ |
| $k = 2\pi/\lambda$ | wavenumber: phase accumulated per metre travelled |
| $e^{-jkr_n}$ | **phase shift** at element $n$: total phase accumulated over the path $r_n$ |
| $\alpha/r_n$ | amplitude: path loss and antenna gain. Nearly equal for all elements unless the source is very close |
| $r$, $\theta$ | location of the source relative to the array centre |

## 2. From phase shifts to phase differences

The absolute phase shift $kr_n$ is huge (thousands of radians) and contains no useful information on its own. What matters is
how the phases **differ** from element to element. Taking the array centre as reference,

$$
e^{-jkr_n} \;=\; \underbrace{e^{-jkr}}_{\text{common to all elements}}\;\cdot\;
\underbrace{e^{-jk(r_n - r)}}_{\text{phase difference of element } n}.
$$

The common factor is the same for every element and is absorbed into the channel gain. The **phase difference**
$k(r_n - r)$ is what changes across the array. Collecting it for all elements, with a common amplitude and unit norm,
gives the **near-field array response vector**

$$
\boxed{\;
\mathbf{b}(r,\theta) = \frac{1}{\sqrt{N}}
\Big[e^{-jk(r_0 - r)},\; e^{-jk(r_1 - r)},\; \dots,\; e^{-jk(r_{N-1} - r)}\Big]^{T}
\;}
$$

- The factor $1/\sqrt{N}$ normalises the vector to unit length, so $\|\mathbf{b}\| = 1$.
- Each entry has the **same magnitude**. Only the phase changes from element to element.
- The vector depends on **both** $r$ and $\theta$, because $r_n$ does.

The received signal over the whole array is then $\mathbf{x} = \sqrt{N}\,\tfrac{\alpha}{r}\,e^{-jkr}\,\mathbf{b}(r,\theta)\,s$.

## 3. Far field: constant phase difference

With the planar approximation $r_n - r \approx -y_n\sin\theta$, the ARV reduces to the **far-field** vector

$$
\mathbf{a}(\theta) = \frac{1}{\sqrt{N}}\Big[e^{\,jky_n\sin\theta}\Big]_{n=0}^{N-1},
\qquad y_n = \Big(n - \tfrac{N-1}{2}\Big)d .
$$

The phase difference between **neighbouring** elements is

$$
\Delta\phi \;=\; k\,d\,\sin\theta \;\overset{d=\lambda/2}{=}\; \pi\sin\theta ,
$$

which is the **same for every pair** of neighbours. The phase grows linearly along the array. One number,
$\Delta\phi$, describes the whole vector and gives the angle directly. The distance $r$ does not appear at all: every
source on the same ray produces the same far-field ARV.

## 4. Near field: the phase difference changes along the array

In the near field the wavefront is curved, so neighbouring elements no longer see the same phase step. With the Fresnel
approximation the phase of element $n$ is

$$
\phi_n \;\approx\; \underbrace{k\,y_n\sin\theta}_{\text{linear: angle}} \;-\; \underbrace{k\,\frac{y_n^2\cos^2\theta}{2r}}_{\text{quadratic: distance}},
$$

and the phase difference between neighbours becomes

$$
\Delta\phi_n \;=\; \phi_{n+1} - \phi_n \;\approx\; k\,d\,\Big(\sin\theta \;-\; \frac{y_n\cos^2\theta}{r}\Big).
$$

- The first term is the far-field phase step. It sets the **angle**.
- The second term changes **linearly along the array**. Its slope, $kd^2\cos^2\theta/r$, is set by the **distance**.
  The closer the source, the faster the phase step changes.
- Equivalently, each element sees the source from a slightly different angle. The spread of these local angles is what
  carries the distance information. As $r$ grows the spread vanishes and $\mathbf{b}(r,\theta) \to \mathbf{a}(\theta)$.

<figure markdown>
![Phase and phase difference across the array](../../assets/figures/fig_arv_phase.png)
<figcaption>Left: phase of each element of the array response. The far-field phase is a straight line; the near-field phase bends because of the quadratic term. Right: phase difference between neighbouring elements. It is constant in the far field (61.6° = 180°·sin 20°), and it decreases along the array in the near field, more steeply for the closer source.</figcaption>
</figure>

## 5. Far field vs near field at a glance

| | Far field $\mathbf{a}(\theta)$ | Near field $\mathbf{b}(r,\theta)$ |
|---|---|---|
| Wavefront | planar | spherical |
| Phase across the array | linear | linear + quadratic (a spatial *chirp*) |
| Phase difference between neighbours | constant, $kd\sin\theta$ | changes along the array |
| Depends on | angle $\theta$ | angle $\theta$ **and** distance $r$ |
| Sources on the same ray | identical vectors | different vectors |

For other geometries the same rule applies: with element $m$ at position $\mathbf{p}_m$ and the source at $\mathbf{q}$, the
entry is $e^{-jk(\|\mathbf{q}-\mathbf{p}_m\| - \|\mathbf{q}\|)}/\sqrt{M}$. Planar arrays are covered in
[Array Geometries](../communication/array-geometries.md).

## 6. Key takeaways

- The ARV collects the phase of the incoming wave at every element. Its magnitude is the same for all elements; only the phase changes.
- The absolute **phase shift** $kr_n$ is not informative. The **phase differences** $k(r_n - r)$ between elements carry the location.
- In the **far field** the phase difference between neighbours is constant, so the ARV depends on angle only.
- In the **near field** the phase difference changes along the array, and the rate of change reveals the distance.

**Next:** [Beam Steering](beam-steering.md) uses the far-field ARV to point a beam in a direction.
