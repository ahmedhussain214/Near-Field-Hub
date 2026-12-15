---
title: "Spectral Efficiency and Power Scaling Laws"
description: "How massive MIMO trades antennas for power: SINR grows linearly with M, and transmit power can fall as 1/M with perfect CSI or 1/√M with estimated CSI."
---

# Spectral Efficiency and Power Scaling Laws

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 4 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - Why the SINR grows **linearly in M**
    - The **power scaling law**: p ∝ 1/M (perfect CSI) or 1/√M (estimated CSI)
    - Why estimation error changes the exponent
    - Energy efficiency and where the gains stop

    **Assumes:** [Uplink Combining: MR, ZF and MMSE](uplink-combining.md), [Pilot Contamination](pilot-contamination.md).

---

## 1. More antennas, less power

A single user with maximum-ratio combining over M antennas gets $\mathrm{SINR} = M\,p$: every doubling of M is worth 3 dB. Turned
around, the user can **halve its power** each time M doubles and keep the same rate. This is the power scaling law of
Ngo, Larsson and Marzetta.

With **estimated** channels there is a catch. The pilots are sent at the same reduced power, so the estimate gets worse too:
the estimation quality $\gamma \approx \tau_p\,p$ falls with $p$, and

$$
\mathrm{SINR} \approx M\,p\,\gamma \approx \tau_p\,M\,p^2 .
$$

Now the power can only fall as $1/\sqrt M$: double the antennas, cut the power by 1.5 dB.

<div class="nf-demo" data-demo="c-scaling"></div>

Things to try:

- **α = 0.5**: with estimated CSI the rate converges to a constant while the power falls by 15 dB at 1024 antennas. With
  perfect CSI the rate still grows.
- **α = 1**: with perfect CSI the rate converges to a constant at 30 dB less power. With estimated CSI it falls to zero.
- **α = 0** (constant power): both rates grow without bound, about one bit per user per doubling of M.

## 2. What this means in practice

| | Perfect CSI | Estimated CSI |
|---|---|---|
| SINR | $M p$ | $\approx \tau_p M p^2$ for small $p$ |
| Power for a fixed rate | $\propto 1/M$ | $\propto 1/\sqrt M$ |
| Doubling M saves | 3 dB | 1.5 dB |

The radiated energy per bit keeps falling with M, but the circuit power of each antenna's RF chain does not. Total energy
efficiency therefore peaks at a finite number of antennas, often in the hundreds. Beyond that, extra antennas cost more power
than they save. Antenna arrays that large, at high frequencies, are also physically large enough that users enter their
**near field**, which is where Part 5 begins.

??? note "The maths: uplink SINR with MMSE estimates"
    With $\tau_p$ pilot symbols at power $p$, the MMSE estimate has per-entry variance $\gamma = \frac{\tau_p p}{1 + \tau_p p}$.
    With MR combining $\mathbf v = \hat{\mathbf h}$, for a single user,

    $$
    \mathrm{SINR} = \frac{p\,M\gamma}{1 + p(1-\gamma)} .
    $$

    With $p = E/M^\alpha$: perfect CSI ($\gamma = 1$) gives $E\,M^{1-\alpha}$; estimated CSI gives, for large M,
    $\approx \tau_p E^2 M^{1-2\alpha}$. The SINR tends to a positive constant only for $\alpha = 1$ (perfect CSI) or
    $\alpha = 1/2$ (estimated CSI).

## Further reading

- H. Q. Ngo, E. G. Larsson and T. L. Marzetta, "Energy and spectral efficiency of very large multiuser MIMO systems," *IEEE Trans. Commun.*, vol. 61, no. 4, 2013.
- E. Björnson, L. Sanguinetti, J. Hoydis and M. Debbah, "Optimal design of energy-efficient multi-user MIMO systems: is massive MIMO the answer?," *IEEE Trans. Wireless Commun.*, vol. 14, no. 6, 2015.
- E. Björnson, J. Hoydis and L. Sanguinetti, *Massive MIMO Networks: Spectral, Energy, and Hardware Efficiency*, Now Publishers, 2017.

---

:octicons-arrow-left-24: [Pilot Contamination](pilot-contamination.md) &nbsp;·&nbsp; [PW, USW and NUSW: Three Near-Field Channel Models](nf-channel-models.md) :octicons-arrow-right-24:
