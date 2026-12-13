---
title: "Image Formation Methods"
description: "Back-projection, far-field FFT processing and the omega-k (range migration) algorithm compared on the same data, plus where compressed sensing and learning fit."
---

# Image Formation Methods

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 6 min read &nbsp; · &nbsp; **Category:** Imaging

!!! abstract "In this post"
    - The three workhorse algorithms: **back-projection**, **far-field FFT** and **ω-k (range migration)**
    - What each assumes about the wavefront, and what it costs
    - Where **compressed sensing** and **learning-based** imaging fit in

    **Assumes:** [Radar Imaging Basics](radar-imaging-basics.md), [SAR](sar.md).

---

## 1. One problem, several shortcuts

Every radar imaging algorithm solves the same problem: given echoes measured at many positions and frequencies, find the
reflectivity that produced them. The exact answer (for point-like scatterers, ignoring multiple bounces) is to **match the
data against the exact path length to every pixel**. The algorithms differ in which shortcuts they take to do that faster.

| Method | Wavefront model | Cost (N×N image, N×N data) | Works in the near field? |
|---|---|---|---|
| **Back-projection** | exact spherical, any geometry | $\mathcal O(N^3)$ | yes |
| **Far-field FFT** (range–angle) | plane wave | $\mathcal O(N^2\log N)$ | **no**: blurs inside $2D^2/\lambda$ |
| **ω-k / range migration** | exact spherical, linear or planar scan | $\mathcal O(N^2\log N)$ + interpolation | yes |
| Polar format | plane wave per pulse | $\mathcal O(N^2\log N)$ + interpolation | approximately |

<div class="nf-demo" data-demo="img-methods"></div>

Things to try:

- **Short range.** At 0.5–1 m, the far-field FFT image is a smear, while back-projection and ω-k place every target correctly.
- **Small aperture.** Switch to the 0.19 m aperture at 4 m: the scene is now close to the far field of the smaller array, and
  all three images agree (with coarser cross-range resolution).
- **Run time.** The numbers in the corners are measured in your browser. ω-k focuses exactly, like back-projection, but at
  close to FFT cost.

## 2. The three methods

**Back-projection** takes each aperture position, range-compresses its echo, and adds the echo's value at each pixel's
exact range into that pixel. It is simple, exact for any geometry (irregular flight paths, sparse or MIMO arrays,
non-planar apertures) and easy to parallelise on a GPU. Its cost grows with (pixels × aperture positions).

**Far-field FFT** processing assumes plane waves: range by an FFT over frequency, angle by an FFT across the array, then a
polar-to-Cartesian map. It is what automotive radars do in their [data cube](radar-data-cube.md). The plane-wave assumption
ignores the quadratic phase across the aperture, so it fails once the scene is inside $2D^2/\lambda$.

**ω-k (range migration)** does the same job as back-projection in the wavenumber domain. A spatial FFT along the aperture
decomposes the data into plane waves, each of which can then be propagated exactly; a change of variables (**Stolt
interpolation**) maps the measured frequencies onto a regular grid of range wavenumbers, and a 2D inverse FFT gives the image.
It is exact for a straight-line (or planar) scan and is the standard algorithm for near-field security scanners.

??? note "The maths: the ω-k algorithm in four lines"
    With monostatic data $s(x, k) = \sum_t \sigma_t e^{-j2k\sqrt{(x-x_t)^2 + y_t^2}}$ on a line $y = 0$:

    1. Spatial FFT along the aperture: $S(k_x, k) = \mathcal F_x\{s\}$. By the stationary-phase principle,
       $S(k_x, k) \approx \sum_t \sigma_t\, e^{-jk_x x_t}\, e^{-j\sqrt{4k^2 - k_x^2}\,y_t}$.
    2. Stolt mapping: define $k_y = \sqrt{4k^2 - k_x^2}$ and interpolate $S$ onto a uniform $k_y$ grid.
    3. Now $S(k_x, k_y) \approx \sum_t \sigma_t e^{-j(k_x x_t + k_y y_t)}$, a sum of 2D plane waves.
    4. A 2D inverse FFT gives $I(x, y)$, with a peak at each $(x_t, y_t)$.

    Applied to a 2D planar scan with $k_z = \sqrt{4k^2 - k_x^2 - k_y^2}$, the same steps give a 3D image. This is the algorithm in
    Sheen et al. (2001) for millimetre-wave body scanners.

## 3. Beyond matched filtering

The three methods above are **matched filters**: their resolution is set by bandwidth and aperture, and their side lobes come
from the PSF. Two newer families go further:

- **Sparse reconstruction / compressed sensing.** If the scene has few strong scatterers, solving
  $\min\lVert\boldsymbol\sigma\rVert_1$ subject to $\lVert\mathbf y - \mathbf A\boldsymbol\sigma\rVert \le \epsilon$ can resolve targets
  closer than the PSF width and tolerate fewer measurements, for example sparse arrays or missing pulses. The cost is iterative
  computation and sensitivity to model errors.
- **Learning-based imaging.** Neural networks are trained to map raw data or matched-filter images to cleaner images,
  often by "unrolling" a sparse-recovery algorithm. They are fast once trained but tied to their training distribution.

In both, the **model matrix** $\mathbf A$ must use the exact spherical wavefront when the scene is in the near field, exactly as
back-projection does.

## Further reading

- D. M. Sheen, D. L. McMakin and T. E. Hall, "Three-dimensional millimeter-wave imaging for concealed weapon detection,"
  *IEEE Trans. Microwave Theory and Techniques*, vol. 49, no. 9, 2001.
- J. M. Lopez-Sanchez and J. Fortuny-Guasch, "3-D radar imaging using range migration techniques,"
  *IEEE Trans. Antennas and Propagation*, vol. 48, no. 5, 2000.
- M. Soumekh, *Synthetic Aperture Radar Signal Processing*, Wiley, 1999.
