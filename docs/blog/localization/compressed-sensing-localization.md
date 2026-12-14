---
title: "Compressed Sensing for Localization"
description: "Sparse recovery for direction finding and localization: why it resolves sources inside a beamwidth and works with fewer antennas, and when it fails. Interactive OMP demo."
---

# Compressed Sensing for Localization

<span class="nf-status ready">published</span> \&nbsp; :material-clock-outline: 6 min read \&nbsp; · \&nbsp; **Category:** Localization

!!! abstract "In this post"
    - Localization as a **sparse** problem: few sources, many candidate positions
    - **Orthogonal matching pursuit (OMP)** and ℓ1 recovery, compared with the classical beamscan
    - What sparsity buys (resolution, fewer sensors) and what it costs

    **Assumes:** [AoA](aoa-triangulation.md).

---

## 1. Few sources, many candidates

Lay a fine grid over all the places (or directions) a source could be: thousands of candidates. Only a handful are
occupied. Writing the measurements as

$$
\mathbf y = \mathbf A\,\mathbf x + \mathbf n ,
$$

where each column of $\mathbf A$ is the array response for one candidate and $\mathbf x$ is mostly zeros, turns localization
into **sparse recovery**: find the few non-zero entries of $\mathbf x$. Compressed sensing says this is possible even with fewer
measurements than candidates, provided the columns are not too similar and the sources are few.

The classical **beamscan** correlates $\mathbf y$ with every column and picks peaks. It is robust but cannot separate sources
closer than about a beamwidth. Sparse methods ask instead: *which few columns explain the data?*

<div class="nf-demo" data-demo="cs-loc"></div>

Things to try:

- **Inside a beamwidth.** With 8 antennas (about 14° beamwidth) and 8° separation, the beamscan shows one blob; OMP with refinement finds both sources.
- **Low SNR or one snapshot.** OMP starts picking wrong atoms; sparse recovery needs SNR to beat the beamwidth.
- **Random array.** Choose 8 antennas spread at random over a 32-slot aperture: the beamscan has high side lobes, yet OMP still finds the sources with a 16λ aperture's sharpness.
- **K.** OMP needs to know (or estimate) how many sources there are.

??? note "The maths: OMP and the ℓ1 alternative"
    **OMP** (simultaneous version for $L$ snapshots $\mathbf Y$): start with residual $\mathbf R = \mathbf Y$ and support $S = \emptyset$. Repeat $K$ times:

    1. pick the column $g = \arg\max_g \lVert\mathbf a_g^\mathsf H\mathbf R\rVert^2$;
    2. add $g$ to $S$ and solve $\mathbf X_S = \mathbf A_S^\dagger\mathbf Y$ (least squares on the chosen columns);
    3. update $\mathbf R = \mathbf Y - \mathbf A_S\mathbf X_S$.

    Plain OMP can be fooled by two close sources: its first pick lands between them, where their responses add. The demo
    therefore adds a **refinement pass**: each selected angle is moved, one at a time, to wherever the joint least-squares fit of all K angles is best, until nothing changes.

    **ℓ1 relaxation** (basis pursuit / LASSO): $\min_{\mathbf x}\tfrac12\lVert\mathbf y - \mathbf A\mathbf x\rVert^2 + \lambda\lVert\mathbf x\rVert_1$,
    solved iteratively (ISTA, ADMM). It does not need $K$ but needs $\lambda$. Recovery is guaranteed when the columns are
    sufficiently incoherent; neighbouring grid points of a fine grid are not, which is why resolution still depends on SNR.

## 2. Where it helps in localization

- **Multiple targets and multipath**: estimating several paths' angles and delays jointly (sparse channel estimation in mmWave and near-field XL-MIMO).
- **Fewer RF chains**: random or hybrid analog/digital arrays take fewer measurements than antennas.
- **Grid-based positioning**: a 2D or 3D grid of positions with ToA/AoA/near-field dictionaries; the same machinery applies with polar grids for [near-field](near-field-single-anchor.md) arrays.
- **Limits**: off-grid errors (true sources between grid points), coherent sources, model mismatch (calibration), and higher computation.

## Further reading

- D. Malioutov, M. Çetin and A. S. Willsky, "A sparse signal reconstruction perspective for source localization with sensor arrays,"
  *IEEE Trans. Signal Processing*, vol. 53, no. 8, 2005.
- J. A. Tropp and A. C. Gilbert, "Signal recovery from random measurements via orthogonal matching pursuit,"
  *IEEE Trans. Information Theory*, vol. 53, no. 12, 2007.
