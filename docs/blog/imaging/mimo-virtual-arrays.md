---
title: "MIMO Radar and Virtual Arrays"
description: "How Nt transmitters and Nr receivers act as NtNr virtual antennas, why this makes imaging radar affordable, and where the virtual-array model breaks in the near field."
---

# MIMO Radar and Virtual Arrays

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Imaging

!!! abstract "In this post"
    - How $N_t$ transmitters and $N_r$ receivers give $N_tN_r$ **virtual** antennas
    - Why this is how 4D imaging radars and security scanners get large apertures cheaply
    - The **near-field limit** of the virtual-array model

    **Assumes:** [The Radar Data Cube](radar-data-cube.md).

---

## 1. More aperture from fewer antennas

Cross-range resolution needs aperture, and a filled array of $\lambda/2$-spaced antennas is expensive: every element needs its
own RF chain. **MIMO radar** cheats: several transmitters send **separable** waveforms (different time slots, codes or
frequency offsets), so every receiver can tell which transmitter each echo came from. Each transmit–receive pair then gives a
separate measurement.

In the far field, the round-trip phase of the pair $(t, r)$ toward angle $\theta$ is $k(x_t + x_r)\sin\theta$. It is exactly the
phase a **single** antenna at $x_t + x_r$ would see on a one-way path: the pair acts as one **virtual element** at the sum of the
positions. With receivers spaced $\lambda/2$ and transmitters spaced $N_r\lambda/2$, the $N_tN_r$ sums fill a uniform array of
$N_tN_r$ elements, much larger than either physical array.

<div class="nf-demo" data-demo="mimo-va"></div>

Things to try:

- **Configurations.** 4 Tx × 8 Rx: 12 antennas give a 32-element virtual array and a beam four times narrower than the receive
  array alone. 8 × 16: 24 antennas, 128 virtual elements. Commercial 4D imaging radars use cascaded chips of this kind.
- **Distance.** Move the target close: the bars turn red. The virtual-array model is off by more than π/8, and an image formed
  with it will defocus.

??? note "The maths: when the virtual array fails"
    The exact round-trip path is $R_t + R_r$, the sum of the distances from the target to the transmitter and to the receiver.
    The virtual (monostatic) model replaces it with $2R_v$, twice the distance to the midpoint $x_v = (x_t + x_r)/2$. Expanding
    to second order in the element positions, at distance $r$ and angle $\theta$:

    $$
    k(R_t + R_r) - 2kR_v \;\approx\; \frac{k\,(x_t - x_r)^2\cos^2\theta}{4r}.
    $$

    The error depends on the **baseline** $x_t - x_r$ between the transmitter and receiver, not on the size of the virtual array.
    Keeping it below $\pi/8$ requires $r \gtrsim 2k(x_t - x_r)_{\max}^2\cos^2\theta/\pi$, which is comparable to the far-field
    distance of the physical array. Closer than that, image with the true bistatic paths: back-projection simply uses $R_t + R_r$
    for every pair.

## 2. MIMO in near-field imaging

Short-range MIMO imagers (body scanners, through-wall and NDT systems) are designed around this:

- **Sparse 2D layouts.** Transmitters along two edges of a square and receivers along the other two give a dense virtual
  aperture with $\mathcal O(N)$ antennas instead of $\mathcal O(N^2)$.
- **Multistatic image formation.** Back-projection (or a multistatic ω-k variant) with the exact $R_t + R_r$ removes the
  virtual-array error entirely.
- **Time vs. hardware.** Time-division MIMO takes $N_t$ snapshots; fast-moving targets then need motion compensation between them.

## Further reading

- J. Li and P. Stoica (eds.), *MIMO Radar Signal Processing*, Wiley, 2009.
- X. Zhuge and A. G. Yarovoy, "Study on two-dimensional sparse MIMO UWB arrays for high resolution near-field imaging,"
  *IEEE Trans. Antennas and Propagation*, vol. 60, no. 9, 2012.
