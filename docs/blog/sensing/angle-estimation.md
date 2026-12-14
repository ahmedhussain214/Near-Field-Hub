---
title: "Angle Estimation with Arrays"
description: "How an antenna array measures direction: phase across the elements, beamforming, beamwidth, grating lobes, and adaptive (MVDR) spectra that resolve close sources. Interactive demo."
---

# Angle Estimation with Arrays

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Sensing

!!! abstract "In this post"
    - Direction as a **phase ramp across the array**
    - **Beamforming**, beamwidth $\approx \lambda/D$ and **grating lobes**
    - **Adaptive** spectra (MVDR) and super-resolution

    **Assumes:** [CFAR Detection](cfar-detection.md).

---

## 1. Phase across the array

A plane wave arriving from angle $\theta$ reaches neighbouring elements of a uniform linear array at slightly different
times. With spacing $d$, element $n$ sees a phase $2\pi n\, d\sin\theta/\lambda$: a linear phase ramp whose slope encodes
the direction. Compensating that ramp and summing (a **beamformer**, or an FFT across the elements) gives a peak at the
source's direction, with a beamwidth of about

$$
\theta_{3\,\text{dB}} \approx 0.886\,\frac{\lambda}{N d}\ \text{rad}.
$$

Angular resolution needs **aperture** $D = Nd$ measured in wavelengths, just as range resolution needs bandwidth.

<div class="nf-demo" data-demo="doa"></div>

Things to try:

- **Two sources 12° apart, 8 elements.** The beamformer barely separates them (beamwidth 12.7°); MVDR separates them clearly.
- **Lower the SNR to 0 dB.** MVDR loses its advantage: super-resolution needs SNR and many snapshots.
- **Spacing 1λ.** Grating lobes appear: the phase ramp of one direction is indistinguishable from that of another, because the array samples space too sparsely. Keep $d \le \lambda/2$, or use the extra spacing deliberately with [MIMO virtual arrays](../imaging/mimo-virtual-arrays.md).
- **64 elements.** The beam is under 2° wide. For a monostatic radar, angle resolution and range resolution together give a 2D picture of the scene.

## 2. Methods

| Method | Idea | Resolution |
|---|---|---|
| Beamforming (FFT) | match a plane wave in each direction | $\approx\lambda/D$, robust |
| MVDR (Capon) | minimise everything except the look direction | better at high SNR |
| MUSIC, ESPRIT | use the signal subspace of the covariance | super-resolution; needs the number of sources |
| Monopulse | compare two overlapping beams | fine angle within one beam, used in tracking radars |

In the near field the phase across the array is no longer linear, and the same machinery also measures **range**:
see [Near-Field Radar](near-field-radar.md).

??? note "The maths: conventional and MVDR spectra"
    With steering vector $\mathbf a(\theta)$ and sample covariance $\hat{\mathbf R} = \frac1K\sum_k \mathbf x_k\mathbf x_k^\mathsf H$:

    $$
    P_\text{BF}(\theta) = \frac{\mathbf a^\mathsf H\hat{\mathbf R}\,\mathbf a}{N^2},\qquad
    P_\text{MVDR}(\theta) = \frac{1}{\mathbf a^\mathsf H\hat{\mathbf R}^{-1}\mathbf a}.
    $$

    MVDR is the output power of the filter $\mathbf w \propto \hat{\mathbf R}^{-1}\mathbf a$ that passes $\theta$ with unit
    gain and minimises everything else; the same filter, in space and time, is [STAP](stap.md).

## Further reading

- H. L. Van Trees, *Optimum Array Processing*, Wiley, 2002.
- J. Capon, "High-resolution frequency-wavenumber spectrum analysis," *Proc. IEEE*, vol. 57, no. 8, 1969.
- R. O. Schmidt, "Multiple emitter location and signal parameter estimation," *IEEE Trans. Antennas Propag.*, vol. 34, no. 3, 1986.

---

:octicons-arrow-left-24: [CFAR Detection](cfar-detection.md) &nbsp;·&nbsp; [FMCW Radar](fmcw-radar.md) :octicons-arrow-right-24:
