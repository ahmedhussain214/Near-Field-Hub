---
title: "Space–Time Adaptive Processing (STAP)"
description: "Detecting slow ground targets from a moving aircraft: the clutter ridge in angle and Doppler, the adaptive space–time filter, training data, and why forward-looking radars need Doppler compensation. Interactive demo."
---

# Space–Time Adaptive Processing (STAP)

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 6 min read &nbsp; · &nbsp; **Category:** Sensing

!!! abstract "In this post"
    - Why airborne clutter forms a **ridge in angle–Doppler space**
    - The **optimum space–time filter** $\mathbf w = \mathbf R^{-1}\mathbf v$ and sample matrix inversion (SMI)
    - **Forward-looking** radar: clutter Doppler changes with range, and how **Doppler compensation** restores the training data

    **Assumes:** [FMCW Radar](fmcw-radar.md).

---

## 1. Clutter seen from a moving aircraft

From an aircraft, a stationary patch of ground at azimuth $\phi$ and depression angle $\theta$ has Doppler
$f_D = \frac{2v}{\lambda}\cos\phi\cos\theta$ (angle measured from the flight direction). Every direction has its own
Doppler, so ground clutter covers a wide Doppler band and a slow ground vehicle hides inside it, whatever the Doppler filter.

But clutter is **coupled**: each Doppler belongs to one direction. Plotted against angle and Doppler, it is not a smear but a
thin **ridge**. A target sits off the ridge, at its own direction and velocity. A two-dimensional filter across $N$ array
channels and $M$ pulses can place a notch along the ridge and keep the target: **space–time adaptive processing**.

## 2. The adaptive filter

Stack the $N \times M$ samples of one range cell into a vector $\mathbf x$. The filter that maximises the signal to
interference-plus-noise ratio (SINR) for a target with space–time steering vector $\mathbf v(\phi, f_D)$ is

$$
\mathbf w = \mathbf R^{-1}\mathbf v,
$$

with $\mathbf R$ the covariance of clutter, jamming and noise. $\mathbf R$ is unknown, so it is estimated from neighbouring
**training** range cells: $\hat{\mathbf R} = \frac1K\sum_k \mathbf x_k\mathbf x_k^\mathsf H$ (**sample matrix
inversion**, SMI). With $K = 2NM$ training cells that share the test cell's clutter statistics, SMI loses only about 3 dB
(the Reed–Mallett–Brennan rule).

## 3. Forward-looking radar: when the training data lie

For a **side-looking** array (array along the flight direction) the clutter ridge is the same at every range. For a
**forward-looking** array the ridge is an ellipse whose size depends on the depression angle, i.e. on **range**: at short
ranges the mainbeam clutter Doppler changes quickly from one range cell to the next. The training cells then describe a
smeared ridge, and the filter's notch becomes too wide, swallowing slow targets.

**Doppler compensation** shifts each training cell's spectrum so that its mainbeam clutter lines up with the test cell's
before estimating $\mathbf R$. **Doppler warping** computes the shifts from the geometry (velocity, altitude, beam direction);
an **adaptive** variant estimates each cell's clutter Doppler from the data itself, so it does not depend on accurate
navigation inputs.

<div class="nf-demo" data-demo="stap"></div>

Things to try:

- **Side-looking.** All four filters are close: the training data match the test cell.
- **Forward-looking at 2 km (altitude 1 km).** Without compensation (red) the notch is wide; warping and adaptive compensation restore most of the optimum.
- **Error in platform velocity.** With exact navigation data (0%) warping is the best of the three. Its shifts depend on that data, though, and at 30% error it falls behind the adaptive method, which estimates the shifts from the radar data itself.
- **Test range 10 km.** At long range the clutter Doppler hardly changes between cells and compensation matters little (the adaptive estimate even adds a little noise of its own): the problem is a near-range one.
- **Adapted pattern.** The deep notch follows the clutter ridge (white) and keeps unit gain at the target (red square).

## 4. Making it practical

$NM$ is often in the hundreds or thousands, far too many for inverting $\hat{\mathbf R}$ in real time and for finding $2NM$
homogeneous training cells. **Reduced-dimension STAP** first applies fixed filters (Doppler filters, beams) and then adapts
only a few degrees of freedom: element-space post-Doppler (extended factored), joint domain localised (JDL, a few beams × a
few Doppler bins), and others. They lose little performance for a large drop in computation and training data.

??? note "The maths: SINR loss"
    The performance measure in the demo is the SINR loss, the output SINR relative to a noise-only matched filter:

    $$
    L_\text{SINR}(f_D) = \frac{|\mathbf w^\mathsf H\mathbf v|^2}{(\mathbf w^\mathsf H\mathbf R\,\mathbf w)\, NM},
    $$

    evaluated with the **true** covariance $\mathbf R$ of the test cell. For the optimum filter it equals
    $\mathbf v^\mathsf H\mathbf R^{-1}\mathbf v/NM$. The Doppler compensation multiplies each training snapshot by
    $e^{j2\pi(f_0 - f_k)m}$ on pulse $m$, where $f_k$ is the mainbeam clutter Doppler of training cell $k$ and $f_0$
    that of the test cell.

!!! info "Lab simulator"
    The [STAP Lab Simulator](../isac/stap-lab-simulator.md) applies these ideas to a fixed 28 GHz base-station radar indoors, with
    the full hardware chain, clutter-spread factors, MTI versus STAP and downloadable datasets.

## Further reading

- J. Ward, "Space-time adaptive processing for airborne radar," MIT Lincoln Laboratory, Tech. Rep. 1015, 1994.
- R. Klemm, *Principles of Space-Time Adaptive Processing*, 3rd ed., IET, 2006.
- W. L. Melvin, "A STAP overview," *IEEE Aerosp. Electron. Syst. Mag.*, vol. 19, no. 1, 2004.
- I. S. Reed, J. D. Mallett and L. E. Brennan, "Rapid convergence rate in adaptive arrays," *IEEE Trans. Aerosp. Electron. Syst.*, vol. 10, no. 6, 1974.
- G. K. Borsari, "Mitigating effects on STAP processing caused by an inclined array," *Proc. IEEE Radar Conf.*, 1998.
- O. Kreyenkamp and R. Klemm, "Doppler compensation in forward-looking STAP radar," *IEE Proc. Radar Sonar Navig.*, vol. 148, no. 5, 2001.

---

:octicons-arrow-left-24: [FMCW Radar](fmcw-radar.md) &nbsp;·&nbsp; [The Ambiguity Function](ambiguity-function.md) :octicons-arrow-right-24:
