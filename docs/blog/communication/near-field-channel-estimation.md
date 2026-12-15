---
title: "Near-Field Channel Estimation with a Hybrid Array"
description: "Estimating a near-field channel from few RF chains: why far-field (DFT) sparsity fails, sparse recovery on a polar dictionary with OMP, whitening and stopping at the noise level."
---

# Near-Field Channel Estimation with a Hybrid Array

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 6 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - Hybrid arrays see **N_RF combinations** per pilot slot, not N samples
    - Sparse recovery: the channel is sparse in the **polar** domain, not in DFT beams
    - Orthogonal matching pursuit: pick, project, subtract, stop at the noise level
    - Error against pilots: polar vs DFT dictionaries

    **Assumes:** [The Polar Codebook: Sampling Angle and Distance](polar-codebook.md), [Channel Estimation and Equalization](channel-estimation-equalization.md), [Types of Precoders: Linear, Nonlinear and Hybrid](precoder-types.md).

---

## 1. Too few samples

A fully digital array gets N samples per pilot slot. A [hybrid array](precoder-types.md) with $N_{RF}$ RF chains gets only
$N_{RF}$ combinations, through phase shifters $\mathbf W_q$:

$$
\mathbf y_q = \mathbf W_q \mathbf h + \mathbf n_q, \qquad q = 1,\dots,Q .
$$

Least squares needs $Q \ge N/N_{RF}$ slots: hundreds for an ultra-massive array. The way out is **sparsity**: if
$\mathbf h = \boldsymbol\Phi\mathbf x$ with a known dictionary $\boldsymbol\Phi$ and only L non-zero entries in $\mathbf x$
(one per propagation path), then $Q N_{RF}$ of order $L\log S$ measurements suffice.

In the far field, $\boldsymbol\Phi$ is the DFT matrix: each path is one beam. Inside the EBRD each path spreads over many DFT
beams, the representation is no longer sparse, and DFT-based estimators hit an error floor. A [polar
dictionary](polar-codebook.md) restores sparsity: one atom per path.

## 2. Orthogonal matching pursuit

OMP builds the support one atom at a time:

1. **Whiten.** The combined noise $\mathbf W_q\mathbf n_q$ is coloured; make each slot's combiner rows orthonormal (equivalently
   multiply by $\mathbf D^{-1}$) so the noise is white again.
2. **Correlate** the residual with every atom of $\boldsymbol\Psi = \mathbf W\boldsymbol\Phi$ and pick the strongest.
3. **Project.** Least squares on all atoms picked so far; subtract the fit from the measurements.
4. **Stop** when the residual energy reaches the noise level, so the number of paths is estimated rather than assumed.

With OFDM, the paths are shared across subcarriers, so the correlations are summed over subcarriers before picking
(simultaneous OMP); BF-SOMP is this algorithm on the beam-depth-spaced polar codebook.

<div class="nf-demo" data-demo="c-omp"></div>

Things to try (64 antennas, 4 RF chains, 28 GHz, 3 paths between 2D and the EBRD):

- **Defaults (Q = 6, 24 measurements for 64 unknowns, 10 dB).** The polar dictionary averages −3.5 dB NMSE; the DFT dictionary
  stays near 0 dB, no better than guessing zero.
- **Q = 16.** Polar about −12 dB, DFT about −5 dB. At 20 dB SNR the polar dictionary reaches −16.5 dB and the DFT one −5.9 dB:
  the DFT error floor.
- **The left panel.** The first-iteration correlation lights up the codewords around the strongest path in both angle and
  distance. With the DFT dictionary, only the angle axis exists.
- **Residual bars.** Each pick removes one path's energy; OMP stops at the dashed noise level, sometimes after an extra atom or
  two because the true paths lie between grid points.

## 3. What helps further

Off-grid paths are the main error source in this small example; finer (oversampled) dictionaries, a final gradient refinement of
each picked (θ, r), or more pilots all help. The cost of every correlation step scales with the dictionary size S, which is why the
polar codebook stops at the EBRD. In the URA study of Hussain et al. (540 antennas, 4 RF chains, 15 GHz, 64 subcarriers), the
far-field DFT dictionary stayed near −2.5 dB NMSE at every SNR, while the beam-depth-spaced polar codebook gained about 2 dB over
other polar codebooks of the same size and kept improving with more pilots.

??? note "The maths: OMP"
    With whitened measurements $\mathbf y$ and $\boldsymbol\Psi = \mathbf W\boldsymbol\Phi$ ($M = QN_{RF}$ rows, S columns):

    $$
    \begin{aligned}
    &\mathbf r_0 = \mathbf y,\quad \mathcal S_0 = \varnothing\\
    &s_i = \arg\max_s \frac{|\boldsymbol\psi_s^{\mathsf H}\mathbf r_{i-1}|}{\|\boldsymbol\psi_s\|},\quad \mathcal S_i = \mathcal S_{i-1}\cup\{s_i\}\\
    &\hat{\mathbf x}_{\mathcal S_i} = \big(\boldsymbol\Psi_{\mathcal S_i}^{\mathsf H}\boldsymbol\Psi_{\mathcal S_i}\big)^{-1}\boldsymbol\Psi_{\mathcal S_i}^{\mathsf H}\mathbf y,\quad
    \mathbf r_i = \mathbf y - \boldsymbol\Psi_{\mathcal S_i}\hat{\mathbf x}_{\mathcal S_i}\\
    &\text{stop when } \|\mathbf r_i\|^2 \le M\sigma^2, \qquad \hat{\mathbf h} = \boldsymbol\Phi_{\mathcal S}\hat{\mathbf x}_{\mathcal S}.
    \end{aligned}
    $$

    Each iteration costs $O(MS)$ for the correlations. Recovery guarantees improve as the coherence
    $\mu = \max_{s\ne t}|\boldsymbol\psi_s^{\mathsf H}\boldsymbol\psi_t|/(\|\boldsymbol\psi_s\|\|\boldsymbol\psi_t\|)$ falls,
    which is the second reason to keep polar codewords no closer than one beam depth.

## Further reading

- A. Hussain et al., "Analyzing URA geometry for enhanced near-field beamfocusing and spatial degrees of freedom," *IEEE Trans. Commun.*, 2026.
- A. Hussain et al., "Redefining polar boundaries for near-field channel estimation for ultra-massive MIMO antenna array," *IEEE Trans. Wireless Commun.*, 2025.
- A. Hussain et al., "Near-field channel estimation for ultra-massive MIMO antenna array with hybrid architecture," *Proc. IEEE WCNC*, 2024.
- M. Cui and L. Dai, "Channel estimation for extremely large-scale MIMO: far-field or near-field?," *IEEE Trans. Commun.*, vol. 70, no. 4, 2022.
- O. El Ayach, S. Rajagopal, S. Abu-Surra, Z. Pi and R. W. Heath, "Spatially sparse precoding in millimeter wave MIMO systems," *IEEE Trans. Wireless Commun.*, vol. 13, no. 3, 2014.
- J. A. Tropp and A. C. Gilbert, "Signal recovery from random measurements via orthogonal matching pursuit," *IEEE Trans. Inf. Theory*, vol. 53, no. 12, 2007.

---

:octicons-arrow-left-24: [The Polar Codebook: Sampling Angle and Distance](polar-codebook.md) &nbsp;·&nbsp; [Near-Field Beam Training with a Far-Field Sweep (CI-DFT)](near-field-beam-training.md) :octicons-arrow-right-24:
