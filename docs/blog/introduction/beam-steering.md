---
title: Beam Steering
description: How a far-field beam is formed with linear phase shifts, what controls its width and side lobes, and what happens when the target is in the near field.
---

# Beam Steering

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 12 min read &nbsp; · &nbsp; **Category:** Introduction

!!! abstract "In this post"
    - Phase-shift beamforming with a ULA and the closed-form **array factor**
    - Beamwidth, side lobes and **grating lobes**, and what sets each of them
    - **DFT codebooks** and beam sweeping, the far-field way of finding users
    - What a steered beam looks like to a user in the **near field**

    **Assumes:** [Array Response Vectors](array-response-vectors.md) (notation $\mathbf{a}(\theta)$, $\mathbf{b}(r,\theta)$, $y_n$, $\delta_n$).

---

## 1. Phase-shift beamforming

A transmitter with $N$ antennas sends the same symbol $s$ from every element, each multiplied by a
complex weight: $\mathbf{x} = \mathbf{w}\,s$ with $\|\mathbf{w}\| = 1$. A receiver at angle $\theta$ in the
far field sees the sum of all contributions, so the **normalised array gain** in that direction is

$$
G(\theta) \;=\; \big|\mathbf{a}(\theta)^H \mathbf{w}\big|^2 \;\le\; 1,
$$

where $G = 1$ corresponds to the full array gain $N$ (all elements adding coherently). By
Cauchy–Schwarz, the gain toward a chosen direction $\theta_0$ is maximised by

$$
\boxed{\;\mathbf{w} = \mathbf{a}(\theta_0)\;}
\qquad\Longleftrightarrow\qquad
w_n = \frac{1}{\sqrt{N}}\,e^{\,jk y_n\sin\theta_0}.
$$

Every weight has the same magnitude. Only the **phase** changes, and it changes **linearly** across the
array. That is why steering can be done with cheap analog **phase shifters**: element $n$ just
delays its signal by $y_n\sin\theta_0/c$, so that all wavefronts line up along the direction $\theta_0$.

## 2. The array factor

With $\mathbf{w} = \mathbf{a}(\theta_0)$, the sum is a geometric series that can be evaluated in closed form:

$$
\mathbf{a}(\theta)^H\mathbf{a}(\theta_0)
= \frac{1}{N}\sum_{n=0}^{N-1} e^{-j\delta_n\psi}
= \frac{\sin(N\psi/2)}{N\sin(\psi/2)},
\qquad
\psi = kd\,(\sin\theta - \sin\theta_0).
$$

This *array factor* depends on the angle only through $\sin\theta - \sin\theta_0$. Steering a beam
therefore **shifts** the same pattern in "sine space" ($u = \sin\theta$). In ordinary angle the shifted
pattern is stretched, because $u$ changes more slowly near endfire.

<figure markdown>
![Steering patterns](../../assets/figures/fig_steering_patterns.png)
<figcaption>Left: array factor in dB for N = 16 steered to 0° and 30°, and N = 64 steered to 30°. Right: N = 16 steered to 30° with λ/2 spacing (blue) and λ spacing (orange); the wider spacing produces a full-strength grating lobe at −30°. Code: <a href="../../../code/beam_steering.py">beam_steering.py</a>.</figcaption>
</figure>

### Beamwidth

The first nulls sit at $\psi = \pm 2\pi/N$, which is $\Delta u = \pm \lambda/(Nd)$ in sine space. For large $N$, the
**half-power (3-dB) beamwidth** is

$$
\Theta_{3\text{dB}} \;\approx\; \frac{0.886\,\lambda}{N d \cos\theta_0}\ \text{rad}
\;\approx\; \frac{0.886\,\lambda}{D\cos\theta_0}.
$$

The beamwidth is set by the aperture $D$ measured in wavelengths. Steering away from broadside widens
it by $1/\cos\theta_0$ because the array looks shorter from that direction (its *projected aperture*
is $D\cos\theta_0$). For example, a 64-element $\lambda/2$ array has a beamwidth of 1.59° at broadside
and 3.17° at 60°. Both values match a numerical check to within 0.01°.

### Side lobes

The first side lobe of a uniformly weighted array is about **−13.3 dB** below the main lobe, for any
$N$. Lower side lobes need **amplitude tapering** (Hamming, Chebyshev, Taylor windows). Tapering
trades side-lobe level against a wider main lobe and a slightly lower peak gain, just like windowing in
spectral analysis. The analogy is exact: the array factor is the DFT of the weights.

### Grating lobes

The array factor is periodic in $\psi$ with period $2\pi$. If the spacing is too large, another
period enters the visible region $-1 \le \sin\theta \le 1$, and a second main beam (a **grating lobe**)
appears with the same strength as the intended one. To avoid grating lobes for steering angles up to
$|\theta_0|$:

$$
d \;<\; \frac{\lambda}{1 + |\sin\theta_0|}.
$$

Scanning over the full half-space therefore needs $d \le \lambda/2$. Sparse and modular arrays
deliberately break this rule to get a larger aperture from fewer elements; we return to them in
[Array Geometries](../communication/array-geometries.md).

## 3. Codebooks and beam sweeping

In practice the base station does not know $\theta_0$ in advance. It picks beams from a
**codebook** and measures which one works best. For a $\lambda/2$ ULA, the natural choice is the
**DFT codebook**

$$
\mathcal{W}_{\text{DFT}} = \Big\{\mathbf{a}(\theta_m)\,:\; \sin\theta_m = \tfrac{2m - N + 1}{N},\; m = 0,\dots,N-1\Big\}.
$$

Adjacent codewords are spaced by $\Delta u = 2/N$, so $\psi$ differs by $2\pi/N$ and the array factor between
any two codewords is exactly zero: the $N$ beams are **orthogonal** and tile sine space. Two common
search strategies are:

- **Exhaustive sweep:** try all $N$ beams, which takes $N$ measurements.
- **Hierarchical search:** start with a few wide beams and refine, about $2\log_2 N$ measurements.

Both strategies search over **angle only**. In the far field this is enough, but in the near field it
is not, as the next section shows.

## 4. A steered beam seen from the near field

A steered beam is only a "beam" in the far field. Close to the array, a user at the target angle
$\theta_0$ sees the gain $|\mathbf{a}(\theta_0)^H\mathbf{b}(r,\theta)|^2$, which is **not** the array factor above:

<figure markdown>
![Steered beam in the near field](../../assets/figures/fig_steering_near.png){ width="640" }
<figcaption>A 128-element array at 28 GHz steers its beam to 20°. Observed at 20 m (about a quarter of the Rayleigh distance) the pattern is almost the far-field one, about 1 dB down. At 5 m the gain at 20° has dropped by about 11 dB and the energy has smeared into the side lobes. At 2 m there is no recognisable beam at all.</figcaption>
</figure>

The steered beam "comes into focus" only as $r$ grows toward the Rayleigh distance. For near-field
users this has three practical consequences:

1. **Gain loss.** The peak gain toward $\theta_0$ drops by several dB (quantified in
   [Array Response Vectors](array-response-vectors.md#4-what-happens-if-we-ignore-the-near-field)).
2. **Wrong winner in beam sweeping.** Energy is spread over several DFT beams, so the best codeword
   can be a neighbour of the true direction, or several codewords tie.
3. **No distance selectivity.** All users along the direction $\theta_0$ receive the same beam,
   whatever their distance.

The remedy is to replace the linear phase profile by the **spherical** one: beam focusing.

## 5. Hardware notes

- **Analog beamforming:** one RF chain and $N$ phase shifters, one beam at a time. Usually 2–6-bit
  phase resolution. Quantisation adds side-lobe energy but barely moves the main lobe.
- **Hybrid beamforming:** a few RF chains, each feeding an analog phase-shifter network. This allows
  several simultaneous beams.
- **Wideband caveat:** a phase shift is a delay at only **one** frequency. Over a wide band the beam
  direction drifts with frequency (*beam squint*). True-time-delay elements fix this; see
  [Wideband Near Field](../communication/wideband.md).

## 6. Key takeaways

- Steering uses weights $\mathbf{w} = \mathbf{a}(\theta_0)$: equal amplitudes and a **linear** phase across the array.
- The array factor is $\sin(N\psi/2)/(N\sin(\psi/2))$, which shifts in sine space as the beam is steered.
- The beamwidth is about $0.886\,\lambda/(D\cos\theta_0)$, the first side lobe is −13.3 dB, and $d \le \lambda/2$ avoids grating lobes.
- DFT codebooks give $N$ orthogonal beams and a search over **angle only**.
- Near the array, a steered beam is defocused: it loses gain, spreads in angle and cannot select a distance.

**Next:** [Beam Focusing](beam-focusing.md) replaces the linear phase with the spherical one.
