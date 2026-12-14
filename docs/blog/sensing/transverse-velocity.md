---
title: "Estimating Transverse Velocity"
description: "Turning the Doppler profile across a large array into the full velocity vector of a target, both radial and sideways, and how the accuracy depends on distance and aperture. Interactive Monte Carlo demo."
---

# Estimating Transverse Velocity

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 4 min read &nbsp; · &nbsp; **Category:** Sensing

!!! abstract "In this post"
    - A **linear estimator** for the full velocity vector from per-element Doppler
    - How accurate it is: the **Cramér–Rao bound** versus distance and aperture
    - Where it helps: tracking, beam prediction and collision warning

    **Assumes:** [Doppler Across the Aperture](doppler-across-aperture.md).

---

## 1. From a Doppler profile to a velocity vector

Split the array into subarrays (here 16). Each subarray estimates its own Doppler shift $\hat f_n$ from the pulses of a CPI.
If the target's position is known (from near-field localization or from the range and angle of the detection), every
measurement is a **linear** function of the velocity:

$$
\hat f_n = \frac{2}{\lambda}\,\hat{\mathbf u}_n^\mathsf T\mathbf v + \text{noise},
$$

so the velocity vector follows from ordinary least squares,
$\hat{\mathbf v} = (\mathbf A^\mathsf T\mathbf A)^{-1}\mathbf A^\mathsf T\hat{\mathbf f}$ with rows
$\mathbf a_n = \frac{2}{\lambda}\hat{\mathbf u}_n$.

<div class="nf-demo" data-demo="nf-vel"></div>

Things to try:

- **Distance.** The radial error barely changes, but the transverse error grows in proportion to distance. The lines of sight become nearly parallel and the matrix $\mathbf A^\mathsf T\mathbf A$ loses its second dimension.
- **Aperture.** Doubling it halves the transverse error.
- **Pulses.** Doppler precision improves as $M^{-3/2}$: longer CPIs help a lot, as long as the target stays in its range cell.
- **SNR.** Below about −5 dB per pulse the per-subarray Doppler estimates start to fail (outliers), and the cloud spreads well beyond the bound.

## 2. Why it matters

- **Tracking.** A single radar dwell gives the full velocity vector, so a tracker converges in one or two updates instead of waiting for position changes.
- **Beam and link prediction.** In near-field communication, knowing where a user is heading predicts the next focusing point ([Communication](../communication/index.md)).
- **Safety.** Crossing pedestrians and cyclists, which a conventional radar sees with near-zero Doppler, are exactly the targets with large transverse velocity.

??? note "The maths: Cramér–Rao bound"
    If each subarray's Doppler estimate has variance $\sigma_f^2$ (for a tone in white noise, about
    $\sigma_f^2 = \frac{6}{(2\pi)^2\,\mathrm{SNR}\,M(M^2-1)\,T_r^2}$), the velocity covariance is

    $$
    \mathrm{Cov}(\hat{\mathbf v}) = \sigma_f^2\,(\mathbf A^\mathsf T\mathbf A)^{-1}.
    $$

    At broadside and $D \ll r$, $\mathbf A^\mathsf T\mathbf A \approx \frac{4}{\lambda^2}\,\mathrm{diag}\!\left(\frac{\sum x_n^2}{r^2},\, N_s\right)$,
    so $\sigma_{v_t} \approx \frac{\lambda\sigma_f}{2}\,\frac{r}{\sqrt{\sum x_n^2}} \propto \frac{r}{D}$, while $\sigma_{v_r} \approx \frac{\lambda\sigma_f}{2\sqrt{N_s}}$.

## Further reading

- S. M. Kay, *Fundamentals of Statistical Signal Processing: Estimation Theory*, Prentice Hall, 1993 (frequency estimation bounds).
- The [Doppler Across the Aperture](doppler-across-aperture.md) and [Near-Field Tracking](../localization/near-field-tracking.md) posts on this site.

---

:octicons-arrow-left-24: [Doppler Across the Aperture](doppler-across-aperture.md) &nbsp;·&nbsp; [Drone Detection and Parameter Estimation](drone-sensing.md) :octicons-arrow-right-24:
