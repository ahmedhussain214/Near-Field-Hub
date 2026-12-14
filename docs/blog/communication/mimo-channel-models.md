---
title: "MIMO Channel Models"
description: "The channel matrix H between two arrays: i.i.d. Rayleigh, Kronecker correlation, geometric few-path models and line of sight, compared by their eigenvalues and capacity."
---

# MIMO Channel Models

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 7 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - The channel **matrix** H between N transmit and N receive antennas
    - Why its **eigenvalues** are the parallel data pipes, and what capacity they give
    - Four models: **i.i.d. Rayleigh**, **Kronecker**, **geometric** (few paths) and **line of sight**
    - How spherical wavefronts give a line-of-sight channel **full rank**

    **Assumes:** [Rayleigh and Rician Fading](rayleigh-rician-fading.md), [Clustered and Tapped-Delay-Line Models](clustered-tdl-models.md).

---

## 1. From a number to a matrix

With $N_t$ transmit and $N_r$ receive antennas, every pair has its own complex gain $h_{ij}$. Stacked, they form the channel
matrix, and the received vector is

$$
\mathbf y = \mathbf H\,\mathbf x + \mathbf n .
$$

What matters is not the individual entries but how **different** the columns are. If every transmit antenna produces the same
pattern at the receiver, the receiver cannot tell the streams apart. The singular value decomposition makes this exact:
$\mathbf H$ is equivalent to a set of independent parallel channels whose power gains are the eigenvalues $\lambda_i$ of
$\mathbf H^H\mathbf H$. Many strong eigenvalues mean many data streams.

## 2. Four models

| Model | Physical picture | H |
|---|---|---|
| **i.i.d. Rayleigh** | rich scattering, antennas far apart | independent $\mathcal{CN}(0,1)$ entries |
| **Kronecker** | scattering, but antennas close together or few directions | $\mathbf R_r^{1/2}\mathbf H_w\mathbf R_t^{1/2}$ |
| **Geometric** | a few clusters or paths, each with an angle at both ends | $\sum_l \alpha_l\,\mathbf a_r(\theta_l)\mathbf a_t^H(\phi_l)$ |
| **Line of sight** | one direct path, no scattering | $h_{ij} = e^{-j2\pi r_{ij}/\lambda}$ |

<div class="nf-demo" data-demo="c-mimoch"></div>

Things to try (8 × 8 at 10 dB):

- **i.i.d. Rayleigh**: seven of eight eigen-channels within 20 dB of the strongest, and **22.0 bit/s/Hz**, about six times what
  a single antenna gets on a clean link (3.5 bit/s/Hz).
- **Kronecker with ρ = 0.9**: the eigenvalues fall off steeply and the capacity drops to **10.1 bit/s/Hz**. The heat map shows
  why: neighbouring antennas look alike.
- **Geometric with L = 2 paths**: only two strong eigenvalues. Two paths can carry at most two streams, however many antennas.
- **Line of sight at λ/2 spacing**: rank 1. Capacity is **6.35 bit/s/Hz** = log₂(1 + 10 · 8): all the array gain, a single stream.
- **Line of sight at 12 λ spacing**: all eight eigenvalues come back and capacity reaches **25.4 bit/s/Hz**, more than
  i.i.d. Rayleigh.

## 3. Line of sight with full rank

The last result looks paradoxical: a single direct path carrying eight streams. With plane waves it is impossible, since all
antenna pairs see the same direction. But each antenna pair has its own distance $r_{ij}$, and when the arrays are large
enough the **curvature of the wavefront** across them changes the phases from column to column. For two parallel uniform
linear arrays with spacings $d_t$, $d_r$ at distance $D$, the columns become orthogonal when

$$
d_t\,d_r = \frac{\lambda D}{N}.
$$

At 28 GHz, 10 m and N = 8 this is 11.6 cm, about 11 wavelengths. This is the first glimpse of the **near field**: the arrays
are large enough that the distance $D$ is within their Rayleigh distance. It is the subject of Parts 5 and 6.

Two caveats for the demo: all models are normalised so that every entry has unit average power (path loss is left out), and
the line-of-sight model assumes perfectly parallel, aligned arrays.

??? note "The maths: SVD, capacity and the Kronecker model"
    With the SVD $\mathbf H = \mathbf U\boldsymbol\Sigma\mathbf V^H$, precoding with $\mathbf V$ and combining with $\mathbf U^H$
    gives $\tilde y_i = \sigma_i\tilde x_i + \tilde n_i$, with $\sigma_i^2 = \lambda_i$. With equal power over $N_t$ antennas and SNR
    $\rho$, the capacity (bit/s/Hz) is

    $$
    C = \log_2\det\!\left(\mathbf I + \frac{\rho}{N_t}\mathbf H^H\mathbf H\right) = \sum_{i}\log_2\!\left(1 + \frac{\rho}{N_t}\lambda_i\right).
    $$

    For i.i.d. Rayleigh at high SNR, $C \approx \min(N_t, N_r)\log_2\rho$: capacity grows linearly with the number of antennas.

    **Kronecker model**: $\mathbf H = \mathbf R_r^{1/2}\mathbf H_w\mathbf R_t^{1/2}$ with $\mathbf H_w$ i.i.d. $\mathcal{CN}(0,1)$.
    The demo uses the exponential correlation $[\mathbf R]_{ij} = \rho^{|i-j|}$ at both ends.

    **Geometric model** for half-wavelength ULAs: $\mathbf a(\theta) = [1, e^{j\pi\sin\theta}, \dots, e^{j\pi(N-1)\sin\theta}]^T$
    and $\mathbf H = \frac{1}{\sqrt L}\sum_{l=1}^{L}\alpha_l\,\mathbf a_r(\theta_l)\mathbf a_t^H(\phi_l)$, so
    $\mathrm{rank}(\mathbf H) \le \min(L, N_t, N_r)$.

    **Line of sight** between parallel ULAs at distance $D$, element positions $y_i = i\,d$:

    $$
    r_{ij} = \sqrt{D^2 + (y_i - y_j)^2} \approx D + \frac{(y_i - y_j)^2}{2D},
    $$

    and the quadratic term is what makes the columns differ. Orthogonality of the columns gives $d_t d_r = \lambda D/N$.

## Further reading

- I. E. Telatar, "Capacity of multi-antenna Gaussian channels," *Eur. Trans. Telecommun.*, vol. 10, no. 6, 1999.
- G. J. Foschini and M. J. Gans, "On limits of wireless communications in a fading environment when using multiple antennas," *Wireless Pers. Commun.*, vol. 6, no. 3, 1998.
- J. P. Kermoal et al., "A stochastic MIMO radio channel model with experimental validation," *IEEE J. Sel. Areas Commun.*, vol. 20, no. 6, 2002.
- F. Bøhagen, P. Orten and G. E. Øien, "Design of optimal high-rank line-of-sight MIMO channels," *IEEE Trans. Wireless Commun.*, vol. 6, no. 4, 2007.
- R. W. Heath Jr. and A. Lozano, *Foundations of MIMO Communication*, Cambridge University Press, 2018.

---

:octicons-arrow-left-24: [Clustered and Tapped-Delay-Line Models](clustered-tdl-models.md) &nbsp;·&nbsp; [Inter-Symbol Interference](isi.md) :octicons-arrow-right-24:
