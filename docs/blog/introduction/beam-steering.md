---
title: Beam Steering
description: How an array points its energy in a direction with a linear phase ramp, and what sets the beam's width, side lobes and grating lobes.
---

# Beam Steering

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 6 min read &nbsp; · &nbsp; **Category:** Introduction

!!! abstract "In this post"
    - How a **linear phase ramp** across the array points a beam in a direction
    - What sets the **beamwidth**, the **side lobes** and the **grating lobes**
    - Why a steered beam is a far-field tool: it selects a direction, not a distance

    **Assumes:** [Array Response Vectors](array-response-vectors.md).

---

## 1. The idea: line the waves up in one direction

Every antenna of the array sends the same signal. In most directions the copies arrive with mixed phases and
partly cancel. In one direction they arrive **in step** and add up, giving $N$ times the power of a single
antenna. Beam steering chooses that direction.

How? A wave leaving at angle $\theta_0$ travels a slightly different distance from each element. Seen from
far away, that extra distance grows **linearly** along the array (the wavefront is planar). So each element
just delays its signal by an amount that grows linearly from one end of the array to the other: a
**phase ramp**. A steeper ramp tilts the beam further from broadside.

- Only the phases change, never the amplitudes, so cheap **phase shifters** are enough.
- The weights are simply the far-field array response, $\mathbf{w} = \mathbf{a}(\theta_0)$: the array
  "plays back" the phase pattern it would receive from that direction.

??? note "The maths"
    With weights $\mathbf{w}$ ($\|\mathbf{w}\|=1$), the normalised gain toward angle $\theta$ is
    $G(\theta) = |\mathbf{a}(\theta)^H\mathbf{w}|^2 \le 1$. It is maximised at $\theta_0$ by
    $w_n = \tfrac{1}{\sqrt N}e^{\,jky_n\sin\theta_0}$, and then

    $$
    G(\theta) = \left|\frac{\sin(N\psi/2)}{N\sin(\psi/2)}\right|^2,\qquad \psi = kd(\sin\theta-\sin\theta_0).
    $$

    The pattern depends only on $\sin\theta - \sin\theta_0$: steering slides the same pattern along
    $\sin\theta$.

## 2. What the beam looks like

<figure markdown>
![Steering patterns](../../assets/figures/fig_steering_patterns.png)
<figcaption>Left: gain pattern for N = 16 steered to 0° and 30°, and N = 64 steered to 30°. Right: N = 16 steered to 30° with λ/2 spacing (blue) and λ spacing (orange); the wider spacing creates a full-strength grating lobe at −30°.</figcaption>
</figure>

**Beamwidth: bigger arrays make narrower beams.** The half-power beamwidth is about

$$
\Theta_{3\text{dB}} \approx \frac{0.886\,\lambda}{D\cos\theta_0}\quad\text{(radians)}.
$$

It depends on the aperture $D$ measured in wavelengths. Steering away from broadside widens the beam,
because the array looks shorter from the side ($D\cos\theta_0$). A 64-element array has a 1.6° beam at
broadside and 3.2° at 60°.

**Side lobes: the price of uniform weights.** Smaller lobes surround the main beam. The first is about
13 dB weaker, whatever the array size. Tapering the amplitudes towards the edges lowers them, at the cost of
a slightly wider main beam.

**Grating lobes: keep elements close.** If the elements are too far apart, a second full-strength beam
appears in another direction, so energy goes where it should not. Spacing of $d \le \lambda/2$ prevents this
for any steering angle.

## 3. What steering cannot do

A steered beam is aimed at a **direction**. Everything along that ray, near or far, gets the same treatment.
In the far field this is exactly right. Close to a large array, however, the waves are curved and a linear
phase ramp can no longer line them up perfectly at a nearby user. That is the job of
[beam focusing](beam-focusing.md).

??? info "Hardware notes"
    - **Analog beamforming:** one RF chain and $N$ phase shifters; one beam at a time.
    - **Hybrid beamforming:** a few RF chains, each with its own phase-shifter network, for several beams at once.
    - **Wideband caveat:** a phase shift equals a delay at only one frequency, so over a wide band the beam
      direction drifts (*beam squint*). True-time-delay elements fix this; see [Wideband Near Field](../communication/wideband.md).

## 4. Key takeaways

- Steering applies a **linear phase ramp** across the array, so the waves add up in one direction.
- Beamwidth ≈ $0.886\,\lambda/(D\cos\theta_0)$: larger apertures give sharper beams.
- Keep $d \le \lambda/2$ to avoid grating lobes; taper the amplitudes to lower the side lobes.
- A steered beam selects a direction, not a distance.

**Next:** [Beam Focusing](beam-focusing.md) bends the phase ramp into a curve, so the beam can target a point.
