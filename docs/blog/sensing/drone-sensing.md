---
title: "Drone Detection and Parameter Estimation"
description: "Detecting drones and telling them from birds with radar micro-Doppler: rotor blade flashes, rotation rate, blade length and tip speed from a spectrogram. Interactive demo."
---

# Drone Detection and Parameter Estimation

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Sensing

!!! abstract "In this post"
    - Why drones are **hard targets**: small, slow, low
    - The **micro-Doppler** signature of rotating blades
    - Estimating **rotation rate, tip speed and blade length** from the spectrogram

    **Assumes:** [Estimating Transverse Velocity](transverse-velocity.md).

---

## 1. A difficult target

Small drones have an RCS of about 0.01 m², fly slowly and low among buildings and trees, and share the sky with birds of
similar size. Their body Doppler alone does not tell them apart. What does is the **rotors**: blades spinning at thousands
of rpm produce a distinctive **micro-Doppler** signature.

A blade is a line of scatterers whose velocities run from zero at the hub to the tip speed $v_\text{tip} = 2\pi\Omega L$.
Most of the time its echo is weak, but each time the blade is **perpendicular** to the line of sight all its points add in
phase and it gives a short, strong **flash** spanning Doppler shifts from zero up to

$$
f_\text{max} = \frac{2\,v_\text{tip}\cos\beta}{\lambda},
$$

with $\beta$ the elevation of the line of sight above the rotor plane.

<div class="nf-demo" data-demo="drone"></div>

Things to try:

- **Rotor speed.** The flash rate follows it. The flashes are a few hundred per second, so the radar needs a short spectrogram window (here 1.6 ms) to separate them.
- **Blade length.** Longer blades give a higher tip speed and a wider flash. From the flash rate and the maximum Doppler, the blade length follows.
- **Three blades.** An odd number flashes twice as often, because the approaching and receding flashes no longer coincide.
- **9000 rpm, 25 cm blades.** The tips exceed the unambiguous Doppler ($\pm f_s/2$) and alias: blade parameters need a high PRF or a CW radar.

## 2. From signature to decision

- **Detection.** Integrating the rotor energy in the Doppler band outside the body line raises a weak drone above clutter that a plain Doppler filter would leave in.
- **Classification.** Blade flashes, their rate and the cepstrum of the spectrogram separate multirotors, fixed-wing drones and birds (wing beats of a few hertz, no flashes).
- **Large apertures.** A near-field array adds position and the full [velocity vector](transverse-velocity.md) in one dwell, which helps track agile drones at short range.

??? note "The maths: the rotor blade model"
    For blade $k$ of length $L$ at angle $\varphi_k(t) = \Omega t + 2\pi k/N_b$, integrating the two-way phase along the blade gives

    $$
    s_k(t) = L\,\mathrm{sinc}\!\left(\frac{2L\cos\beta\cos\varphi_k(t)}{\lambda}\right)
    \exp\!\left(j\frac{2\pi L\cos\beta\cos\varphi_k(t)}{\lambda}\right),
    $$

    which peaks when $\cos\varphi_k = 0$ (blade perpendicular to the line of sight). The full rotor is the sum over
    blades, plus the body echo with Doppler $2v/\lambda$.

## Further reading

- V. C. Chen, F. Li, S.-S. Ho and H. Wechsler, "Micro-Doppler effect in radar: phenomenon, model, and simulation analysis," *IEEE Trans. Aerosp. Electron. Syst.*, vol. 42, no. 1, 2006.
- V. C. Chen, *The Micro-Doppler Effect in Radar*, 2nd ed., Artech House, 2019.
- J. J. M. de Wit, R. I. A. Harmanny and G. Prémel-Cabic, "Micro-Doppler analysis of small UAVs," *Proc. European Radar Conf.*, 2012.

---

:octicons-arrow-left-24: [Estimating Transverse Velocity](transverse-velocity.md) &nbsp;·&nbsp; [Vital-Sign Monitoring with Radar](vital-signs.md) :octicons-arrow-right-24:
