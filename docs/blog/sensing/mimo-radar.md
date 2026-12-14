---
title: "MIMO Radar and the Virtual Array"
description: "How several transmitters and receivers act as one large virtual array: transmit–receive pairs, the virtual positions, angular resolution, and how MIMO differs from a phased array. Interactive layout and beam-pattern demo."
---

# MIMO Radar and the Virtual Array

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Sensing

!!! abstract "In this post"
    - Why separable transmitters give $N_t N_r$ **channels** from $N_t + N_r$ antennas
    - The **virtual array**: each pair acts like an element at the sum of the positions
    - How the transmitter spacing decides whether the virtual array is **filled, overlapping or sparse**
    - **MIMO versus phased array**: where the transmit power goes

    **Assumes:** [Angle Estimation with Arrays](angle-estimation.md).

---

## 1. Pairs, not antennas

A [receive array](angle-estimation.md) measures angle from the phase across its elements, and its resolution is set by its
length. A **MIMO radar** adds several transmitters that send **separable** signals (taking turns, or with different phase
ramps or codes; see [the next post](mimo-waveform-separation.md)). Each receiver can then tell which transmitter every echo
came from, so $N_t$ transmitters and $N_r$ receivers give $N_tN_r$ separate channels.

In the far field, the path from transmitter $t$ to the target and back to receiver $r$ has the phase
$k(x_t + x_r)\sin\theta$. That is the phase a single element at $x_t + x_r$ would see: every pair is a **virtual element** at
the sum of the two positions. With receivers $\lambda/2$ apart and transmitters $N_r\lambda/2$ apart, the virtual elements fill a
uniform array of $N_tN_r$ elements.

<div class="nf-demo" data-demo="mimo-virtual"></div>

Things to try:

- **3 transmitters × 4 receivers.** 12 virtual elements and a 6λ aperture: the beam narrows from 25° to 8.5° and the two targets 8° apart are resolved. The receivers alone cannot separate them.
- **Transmitters λ/2 apart.** Most virtual elements coincide: only 6 distinct positions, a 3λ aperture, and the targets merge.
- **Sparse spacing.** A longer aperture (8λ, 6.4° beam) but with gaps, which raise the sidelobes. Sparse arrays trade sidelobes for resolution.
- **One transmitter.** The virtual array is just the receive array.

## 2. MIMO versus phased array

| | Phased array | MIMO radar |
|---|---|---|
| Transmitters send | the same signal, phased to form a beam | separable signals |
| Transmit pattern | narrow beam, scanned | wide, the whole field of view at once |
| Angle information | from the receive array (and the scan) | from the $N_tN_r$ virtual array |
| Cost | many phase shifters, scanning time | orthogonal waveforms and more processing |

For the same total power and observation time, both reach about the same SNR after processing: the phased array concentrates
its power in one direction at a time, MIMO spreads it over the whole field of view and integrates longer on every direction.
MIMO wins on angular resolution per antenna, which is why automotive radars use it: a single chip with 3 transmitters and 4
receivers gives 12 virtual channels, and cascades of four such chips give 12 × 16 = 192. The [Imaging](../imaging/mimo-virtual-arrays.md)
category shows how the same idea builds 2D apertures for imaging.

The virtual-array picture is a **far-field** approximation. Up close it breaks down; see [Near-Field MIMO Radar](near-field-mimo-radar.md).

??? note "The maths: the virtual steering vector"
    The echo at receiver $r$ from transmitter $t$ of a far-field target at angle $\theta$ is

    $$
    y_{t,r} = a\, e^{jk(x_t + x_r)\sin\theta}, \qquad
    \mathbf y = a\;\mathbf a_t(\theta)\otimes \mathbf a_r(\theta),
    $$

    the Kronecker product of the transmit and receive steering vectors: the steering vector of an array with elements at all
    sums $x_t + x_r$. The angle spectrum is $|\mathbf v(\theta)^H\mathbf y|^2$ with $\mathbf v = \mathbf a_t\otimes\mathbf a_r$.
    For $x_r = r\lambda/2$ and $x_t = tN_r\lambda/2$, the sums are $n\lambda/2$, $n = 0,\dots,N_tN_r - 1$, each exactly once.

## Further reading

- J. Li and P. Stoica, "MIMO radar with colocated antennas," *IEEE Signal Process. Mag.*, vol. 24, no. 5, 2007.
- D. W. Bliss and K. W. Forsythe, "Multiple-input multiple-output (MIMO) radar and imaging: degrees of freedom and resolution," *Proc. Asilomar Conf.*, 2003.
- S. Sun, A. P. Petropulu and H. V. Poor, "MIMO radar for advanced driver-assistance systems and autonomous driving," *IEEE Signal Process. Mag.*, vol. 37, no. 4, 2020.

---

:octicons-arrow-left-24: [OFDM Radar](ofdm-radar.md) &nbsp;·&nbsp; [Separating the Transmitters: TDM, DDM and CDM](mimo-waveform-separation.md) :octicons-arrow-right-24:
