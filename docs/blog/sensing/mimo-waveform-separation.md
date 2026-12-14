---
title: "Separating the Transmitters: TDM, DDM and CDM"
description: "How a MIMO radar keeps its transmitters apart: time-division, Doppler-division and code-division multiplexing, and what each costs in unambiguous velocity, motion errors and sidelobe floor. Interactive 77 GHz demo."
---

# Separating the Transmitters: TDM, DDM and CDM

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Sensing

!!! abstract "In this post"
    - **TDM**: transmitters take turns, and the target moves in between
    - **DDM**: a phase ramp per transmitter separates them in Doppler
    - **CDM**: a code per transmitter, and the floor it leaves
    - What each scheme does to the **unambiguous velocity** and the **angle**

    **Assumes:** [MIMO Radar and the Virtual Array](mimo-radar.md).

---

## 1. Three ways to be separable

The [virtual array](mimo-radar.md) needs every receiver to know which transmitter each echo came from. Automotive FMCW
radars use one of three tricks, all acting from **chirp to chirp**:

- **Time division (TDM).** Transmitters fire in turn. Simple and perfectly separable, but each transmitter repeats only every
  $N_t$ chirps, so the unambiguous velocity shrinks by $N_t$, and the target **moves between** transmissions.
- **Doppler division (DDM).** All transmitters fire every chirp, each with its own phase ramp from chirp to chirp. The ramp
  shifts each transmitter's echoes to a different part of the Doppler spectrum, where they are picked apart.
- **Code division (CDM).** All transmitters fire every chirp, each multiplied by its own random ±1 code. Decoding with one
  code adds that transmitter's echoes coherently; the others spread into a noise-like floor.

<div class="nf-demo" data-demo="mimo-sep"></div>

Things to try:

- **TDM, 3 transmitters, 4 m/s.** The unambiguous velocity drops from ±19.5 to ±6.5 m/s. Turn the motion compensation **off**: the target moves between the transmit slots, adding a 37° phase step from one transmitter to the next, and the angle is off by 2.8°. With compensation the error is 0.1°.
- **TDM at 10 m/s.** Beyond ±6.5 m/s the Doppler aliases (it is read as −3 m/s), the compensation uses the wrong value, and the angle is off by 9°: velocity ambiguity becomes an **angle error**.
- **DDM at 10 m/s.** Three copies of the target, 9.7 m/s apart. One of the four Doppler bands is left **empty**, which tells which copy belongs to the first transmitter: the full ±19.5 m/s is kept and the angle is right.
- **CDM.** Full velocity range, but after decoding, the other transmitters leave a floor about 17.5 dB below the peak (3 transmitters, 192 chirps). Add transmitters and the floor rises.

## 2. Choosing a scheme

| Scheme | Unambiguous velocity | Transmit power on target | Main cost |
|---|---|---|---|
| TDM | $v_\text{max}/N_t$ | one transmitter at a time | motion between slots, velocity ambiguity |
| DDM (with empty band) | $v_\text{max}$ (one band lost) | all transmitters | needs phase shifters; dense scenes fill the empty band |
| CDM | $v_\text{max}$ | all transmitters | residual floor ≈ $N_\text{chirps}/(N_t - 1)$ below the peak |

TDM dominates low-cost radar chips. DDM is attractive when the transmitters can all run at full power together (more energy
on the target for the same frame). Code-based schemes are the natural choice for digital **PMCW** radars
([Phase-Coded Waveforms](phase-coded-waveforms.md)) and also help against interference from other radars.

??? note "The maths: each scheme in one line"
    Chirp $m$ at receiver $r$, for a target with Doppler $f_D$ and angle $\theta$ ($T_c$ = chirp interval):

    $$
    x_r[m] = \sum_{t} w_t[m]\, e^{j2\pi f_D m T_c}\, e^{jk(x_t + x_r)\sin\theta}.
    $$

    **TDM**: $w_t[m] = 1$ if $m \bmod N_t = t$. Transmitter $t$'s samples are at $m = t + N_t\ell$, so they carry an extra phase
    $2\pi f_D tT_c$, a linear phase across the transmitters that mimics an angle; compensate with the estimated $f_D$ (correct
    only if $|f_D| < 1/2N_tT_c$).

    **DDM**: $w_t[m] = e^{j2\pi tm/(N_t + 1)}$ shifts transmitter $t$ by $t/(N_t + 1)$ of the chirp rate in Doppler; band
    $N_t$ stays empty.

    **CDM**: $w_t[m] = c_t[m] \in \{\pm 1\}$ random. Decoding with $c_t$ leaves each other transmitter multiplied by the random
    sequence $c_t c_{t'}$, whose energy spreads evenly over all $N$ Doppler bins: a floor about $N$ below the peak per interferer.

## Further reading

- S. Sun, A. P. Petropulu and H. V. Poor, "MIMO radar for advanced driver-assistance systems and autonomous driving," *IEEE Signal Process. Mag.*, vol. 37, no. 4, 2020.
- C. Waldschmidt, J. Hasch and W. Menzel, "Automotive radar — from first efforts to future systems," *IEEE J. Microwaves*, vol. 1, no. 1, 2021.
- F. Jansen, "Automotive radar Doppler division MIMO with velocity ambiguity resolving capabilities," *Proc. European Radar Conf. (EuRAD)*, 2019.

---

:octicons-arrow-left-24: [MIMO Radar and the Virtual Array](mimo-radar.md) &nbsp;·&nbsp; [Near-Field Radar: Range from Wavefront Curvature](near-field-radar.md) :octicons-arrow-right-24:
