---
title: "Why OAM Modes Fade With Distance"
description: "Between two circular arrays, mode ℓ arrives with gain |J_ℓ(kab/d)|: every extra unit of ℓ costs a factor kab/2d. How many modes survive, and where OAM multiplexing ends."
---

# Why OAM Modes Fade With Distance

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Structured Waves

!!! abstract "In this post"
    - The OAM channel between two coaxial rings: gain **|J_ℓ(kab/d)|**
    - High modes die first: **(kab/2d)^|ℓ|**
    - The end of OAM multiplexing at **d ≈ kab**: the same limit as line-of-sight MIMO

    **Assumes:** [OAM: Helical Wavefronts and Topological Charge](oam-basics.md).

---

## 1. Mode gains

Put a receiving UCA of radius b coaxially at distance d from a transmitting UCA of radius a. Because both rings are symmetric,
mode ℓ sent from one arrives as mode ℓ at the other, with complex gain

$$
|\lambda_\ell| \propto \left|J_\ell\!\left(\frac{kab}{d}\right)\right| \;\approx\; \frac{1}{|\ell|!}\left(\frac{kab}{2d}\right)^{|\ell|} \quad (kab \ll d).
$$

When $kab/d$ is large (short range, large rings) many modes have comparable gains and can carry parallel streams. As d grows,
the argument shrinks and mode ℓ fades as $d^{-|\ell|}$ on top of the usual path loss: **mode 1 first, then 2, …, until only
ℓ = 0 is left**.

<div class="nf-demo" data-demo="w-diverge"></div>

Things to try (28 GHz, 16 elements, 15 cm rings):

- **2 m.** kab/d = 6.6: all 16 modes are within 20 dB of the strongest, and the exact gains (solid) follow the Bessel law
  (dashed).
- **10 m.** kab/d ≈ 1.3: only ℓ = 0, ±1 and ±2 are left within 20 dB.
- **30 m.** Essentially one mode: OAM multiplexing is over. The crossover sits at d ≈ kab = 13 m.
- **Receive ring 5 cm.** A small receiver loses the high modes much earlier: OAM needs large apertures at **both** ends.

## 2. Nothing special about OAM

The count of modes with useful gain, about $2kab/d$, is the number of **spatial degrees of freedom** between two apertures of
radii a and b at distance d: the same count that limits [line-of-sight MIMO](../communication/capacity.md) and that Miller
derived for any pair of volumes. OAM is one way to excite those degrees of freedom, not a way to get more of them.

??? note "The maths: the coaxial UCA channel"
    With elements at angles $2\pi n/N$, the distance between transmit element n and receive element m depends only on
    $m - n$: $r_{mn}^2 = d^2 + a^2 + b^2 - 2ab\cos(2\pi(m-n)/N)$. The channel matrix is therefore **circulant**; its eigenvalues
    are the DFT of its first row, $\lambda_\ell = \sum_n h_{0n}e^{i2\pi\ell n/N}$. Expanding $r \approx d + (a^2+b^2)/2d - (ab/d)\cos\varphi$
    and summing over the ring gives $\lambda_\ell \approx N\frac{e^{-ik(d + (a^2+b^2)/2d)}}{4\pi d}\,i^{\ell}J_\ell(kab/d)$.

**Related:** [The EBRD: Where Beamfocusing Ends](../communication/ebrd.md)

## Further reading

- O. Edfors and A. J. Johansson, "Is orbital angular momentum (OAM) based radio communication an unexploited area?," *IEEE Trans. Antennas Propag.*, vol. 60, no. 2, 2012.
- D. A. B. Miller, "Communicating with waves between volumes: evaluating orthogonal spatial channels and limits on coupling strengths," *Appl. Opt.*, vol. 39, no. 11, 2000.
- R. Chen, H. Zhou, M. Moretti, X. Wang and J. Li, "Orbital angular momentum waves: generation, detection, and emerging applications," *IEEE Commun. Surveys Tuts.*, vol. 22, no. 2, 2020.

---

:octicons-arrow-left-24: [OAM: Helical Wavefronts and Topological Charge](oam-basics.md) &nbsp;·&nbsp; [OAM Is a Special Case of MIMO](oam-is-mimo.md) :octicons-arrow-right-24:
