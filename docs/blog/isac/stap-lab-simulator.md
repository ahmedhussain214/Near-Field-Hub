---
title: "STAP Lab Simulator: Finding Slow Humans Next to Clutter with a 28 GHz Base-Station Radar"
description: "An interactive simulator of a monostatic OFDM radar built from Sivers EVK02004 phased arrays and USRP X310 radios: the hardware chain, the room, the K x N x L data cube, Doppler and MTI processing, the minimum detectable velocity, the factors that spread clutter, STAP, and labelled datasets for deep learning."
---

# STAP Lab Simulator: Finding Slow Humans Next to Clutter with a 28 GHz Base-Station Radar

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 18 min read &nbsp; · &nbsp; **Category:** ISAC

!!! abstract "In this post"
    - A **simulator of the lab setup**: one EVK02004 array transmitting OFDM, four EVK02004 arrays feeding four coherent USRP
      channels, a room with walls, plants, a metal cabinet, a person and a small drone
    - The **radar data cube**, **range–Doppler maps** with and without **MTI**, and the **minimum detectable velocity (MDV)**
    - The **factors that spread clutter** in Doppler: plant sway, independent synthesiser phase noise, frequency offsets,
      mount vibration, Tx→Rx leakage, windows, calibration errors
    - **STAP** (optimum and adaptive post-Doppler) and why it can find a slow person that MTI removes
    - **Design answers** for the setup: is the receiver coherent, what the spacing between arrays does, why the room is in the near field
    - **Downloadable labelled datasets** (NumPy) to start the deep-learning STAP work before the hardware is running

    **Assumes:** [Space–Time Adaptive Processing (STAP)](../sensing/stap.md), [Clutter and MTI Filtering](../sensing/clutter-and-mti.md),
    [OFDM Radar](../sensing/ofdm-radar.md) and [Monostatic, Bistatic and Networked ISAC](isac-architectures.md).

---

## 1. The problem: slow people live in the clutter notch

A base station that senses its surroundings sees the same scene again and again: walls, furniture, plants, poles. Everything that
does not move returns at zero Doppler, so the classic remedy is a **moving-target indicator (MTI)**: subtract consecutive pulses
(or OFDM symbols), which places a notch at zero Doppler. Fast targets pass; **slow targets do not**. A person standing and swaying,
turning slowly, or walking towards the radar at a shallow angle has a radial velocity of a few centimetres per second, which falls
inside the notch together with the clutter. At 28 GHz a radial speed of 5 cm/s is a Doppler shift of only about 9 Hz.

The clutter notch is also not a thin line. Plants sway in the airflow of an air conditioner, the radar mount vibrates, independent
synthesisers add phase noise, and windows leak power between Doppler bins. All of this **spreads the clutter in Doppler** and widens
the region where a slow target is lost.

**Space–time adaptive processing (STAP)** uses the array as well: a person at a different *angle* from the plant in the same range
cell can be separated even when both have almost the same Doppler. For a fixed base station there is no airborne clutter ridge
(every clutter patch sits near zero Doppler whatever its angle), so the gain of STAP here comes from nulling the *directions* of the
clutter sources that share the target's range cell and Doppler region, while keeping the target's direction.

## 2. The simulator

Everything below is computed in your browser. Drag the person, the drone, the plants or the cabinet in the room; change the hardware,
the synchronisation, the clutter spread and the processing; the results update in about a second. **Full screen** fills the whole screen
with the setup on the left and the results on the right; the results stay in view while you scroll through the controls, and Esc
leaves full screen.

<div class="nf-demo" data-demo="s-stap"></div>

**Things to try** (default numbers: person at 3.4 m, 13°, swaying towards the radar at 0.03 m/s; plant in the same 1.87 m range bin at −19°):

- **Tab 3 at the defaults.** The required output SINR is 13 dB. Beam + Doppler FFT gives **6.2 dB**, MTI + FFT **6.5 dB**: both
  miss the person. Adaptive post-Doppler STAP gives **37.7 dB** and the clairvoyant optimum **50.9 dB**. The MDV is about
  **0.20 m/s** for the FFT and **0.08 m/s** for MTI; for STAP the person is separated by angle alone, so even zero Doppler would be
  detectable.
- **Tab 5 at the defaults.** All three detectors are judged by the same statistic: output power over the interference-plus-noise
  power of that cell. For the FFT and MTI that power comes from a clutter map (the same cell averaged over clutter-only past CPIs);
  for STAP it is the adaptive matched filter (AMF). The person stands out by about **50 dB** after STAP, while after MTI it sits
  near the threshold, at about the same level as the clutter left over at zero Doppler. The person's arms and legs move faster than
  the torso, so MTI sometimes catches them: press **New realisation** a few times to see MTI flicker between detected and missed
  while STAP stays about 35 dB above the threshold. At 0.06 m/s MTI reaches 12.6 dB and is still marginal.
- **Human speed 0.3 m/s.** Now MTI works too (**31 dB**): STAP matters for the *slow* movers, which is exactly the case MTI cannot
  handle.
- **Plant sway spread 15 cm/s** (a strong fan). The clutter spectrum widens and the MTI MDV grows from 0.08 to **0.12 m/s**.
- **128 pulses per CPI.** Finer Doppler resolution helps every processor: FFT MDV **0.10 m/s**, MTI **0.05 m/s**.
- **Synchronisation: no shared reference.** A ±0.1 ppm reference error is up to ±2.8 kHz at 28 GHz, more than the 2 kHz PRF: every
  channel drifts differently, clutter smears over all Doppler bins and the MDV of FFT, MTI and adaptive STAP jumps to **1.2–1.4 m/s**.
- **Channel calibration off.** Random synthesiser phases on the four Rx arrays: the conventional beam loses gain (**3.8 dB** at
  the person's speed). Adaptive STAP is less affected here because it learns the clutter from data, but its target steering vector
  is still wrong; calibration is not optional.
- **STAP training: neighbouring range bins.** Indoors there are only 21 other bins, and each holds different clutter (wall, plant,
  leakage) or the target itself. The adaptive STAP SINR drops from 37.7 to **2.5 dB**. Training on **past CPIs at the same range
  bin** works far better for a fixed base station, because its clutter is stationary in time, not homogeneous in range.
- **Rx array spacing 2.2 cm** (arrays touching) **with the person dragged next to a plant** (same angle): the adaptive SINR falls
  to **22 dB**. When target and clutter share range, angle *and* Doppler, nothing separates them.
- **Steering model: far field.** The four arrays span 32 cm, so the Fraunhofer distance is about 19 m and the whole room is in the
  radiating near field. Plane-wave steering loses **3.4 dB** on the person at 3.4 m.
- **Tab 4.** The clutter angle–Doppler spectrum is spread over all angles: the side walls surround the radar, and with four
  subarrays 9.3 λ apart the subarray-level array has grating lobes every 6° (red ticks). The STAP response puts a deep, narrow
  notch along zero velocity and keeps the person's direction.
- **Generate dataset.** Downloads a ZIP with `X.npy` (CPIs × 4 × N × 24 × 2), `y.npy` and `labels.json` (presence, kind, position,
  velocity, range and Doppler bins, azimuth) for training a network.

## 3. The lab setup and how the simulator models it

| Block | Lab hardware | What the simulator assumes |
|---|---|---|
| Tx radio | USRP X310 with a transmit daughterboard (e.g. UBX-160; the TwinRX is receive-only) | OFDM symbols at an IF that the EVK accepts |
| Tx array | Sivers EVK02004: TRB02801 RFIC on a BFM02801 module, 24–29.5 GHz, 4×4 dual-polarised patch array, analog beam steering, IF or zero-IF interface, integrated synthesiser | 4×4 array, element spacing λ/2, steered with the same angle as the receivers; EIRP is a slider (the product brief quotes transmit power close to +47 dBm) |
| Rx arrays | four EVK02004, each down-converting to IF | four subarrays of 4 columns, exact near-field path lengths to every element, analog combining to one channel per array |
| Rx radio | USRP X310 with two TwinRX daughterboards (2 channels each, 10 MHz–6 GHz, 80 MHz per channel, LO sharing) | four channels sampled synchronously; OFDM bandwidth up to 80 MHz |
| Sync | shared reference/LO options | four cases: ideal shared LO; shared reference with independent EVK synthesisers; four USRPs with shared 10 MHz/PPS; no shared reference |
| Scene | room with back and side walls, plants, objects, a person, a drone | 2-D top view; diffuse wall patches every 20 cm; plants with intrinsic motion; point targets with micro-Doppler |

**Waveform and data cube.** The radar uses 256 subcarriers spread over the OFDM bandwidth, one sensing symbol every PRI
(0.125–1 ms), N symbols per CPI. After dividing out the transmitted symbols and taking an IFFT over subcarriers, each channel gives a
range profile: the data cube is **X[k, n, l]** for channel k = 1…4, symbol n = 1…N and range bin l = 0…23 (range resolution
c/2B = 1.87 m at 80 MHz). Noise is normalised to unit variance per cell, so every map reads directly in dB above noise.

**Link budget.** For each scatterer the received power follows the radar equation with the Tx EIRP, the Rx subarray gain (16 patches,
about 17 dBi at the peak), the Tx and Rx patterns towards it, the noise figure and the bandwidth. Indoors at 30 dBm EIRP the per-cell
SNR of a person is around 50 dB: detection is limited by **clutter**, not by noise.

## 4. Is the receiver coherent?

**At IF, yes, if it is built as one X310 with two TwinRX boards.** The TwinRX is a two-channel superheterodyne receiver that can share
its local oscillators across channels and boards for phase-aligned, multichannel operation. The X310 has one master clock for both
daughterboards. Four separate X310s can also be made coherent with a shared 10 MHz/PPS reference and LO sharing, but they bring extra
phase states that must be calibrated at every start-up or retune.

**At 28 GHz, not automatically.** Each EVK02004 has its own integrated synthesiser. Even with a shared reference:

- every power-up, retune or relock gives each Rx array a **different, random phase** → the four channels need **phase calibration**
  (a corner reflector at a known position, or a known direct path);
- each synthesiser adds its own **phase noise**, which is independent between arrays and between Tx and Rx. A single-LO radar
  cancels most phase noise for nearby targets (range correlation); with separate Tx and Rx synthesisers that cancellation is lost,
  and strong close returns (leakage, wall) get a phase-noise skirt in Doppler;
- without any shared reference, the frequency offsets between synthesisers (ppm × 28 GHz = kHz) are larger than the Doppler of
  people: the data are useless for Doppler processing.

!!! tip "What to check before building"
    Whether the EVK02004 accepts an **external reference clock or LO** (the product brief lists an integrated synthesiser with Tx/Rx
    LO frequency control but no reference details: check the user manual). If it does, feed all five EVKs from one reference, use
    one X310 with two TwinRX for the receivers, and plan a calibration step at every start. Set "shared reference" in the simulator
    and move the phase-noise slider to the value in the EVK documentation.

## 5. What the spacing between the arrays does

- **Grating lobes.** Four subarrays d apart form a sparse array with ambiguous directions every Δ(sin θ) = λ/d. At 10 cm (9.3 λ) that
  is every 6°. Each subarray's own beam (4 columns, about 26° wide) suppresses lobes far from the beam centre, but inside the beam
  angles are ambiguous: a target and a clutter source separated by exactly a grating-lobe step look the same to STAP. The red ticks in
  tab 4 show these directions.
- **Touching arrays are a good default.** With the four arrays side by side (d = 4 × λ/2 = 2λ ≈ 2.1 cm), the grating lobes fall at
  Δ(sin θ) = 0.5, which is exactly where the 4-column subarray pattern has its nulls; both move together when the analog beam is
  steered. Larger spacing gives finer angle resolution but more ambiguity; non-uniform spacings break the periodicity (see
  [Sparse and Modular Arrays](../communication/sparse-modular-arrays.md)).
- **Near field.** The Rx aperture D and the Fraunhofer distance 2D²/λ grow quickly: 32 cm → 19 m at 28 GHz. Every object in the room is
  in the radiating near field, so steering vectors should use spherical wavefronts (tab 6 lists the loss of plane-wave steering).
  This also means angle *and* range can be estimated from the wavefront curvature (see
  [Near-Field Radar](../sensing/near-field-radar.md)).
- **Tx–Rx spacing** sets the **isolation** between the Tx array and the receivers. The direct coupling arrives in range bin 0 at zero
  Doppler; its range sidelobes leak into the first bins, and with independent synthesisers it carries a phase-noise skirt. 50–60 dB
  of isolation is a reasonable start for separate arrays 30 cm apart; measure it, because it often sets the dynamic range.

## 6. The factors that spread clutter

| Factor | Physics | In the simulator |
|---|---|---|
| Intrinsic clutter motion | leaves and stems sway; the Doppler spectrum has a zero-Doppler (DC) line and an exponential (Billingsley-type) AC part | plant sway spread σv and DC/AC ratio; each plant is a sum of moving scatterers |
| Independent synthesiser phase noise | phase changes from symbol to symbol; strong returns get a noise pedestal across Doppler | white slow-time phase noise per synthesiser from the in-loop level (dBc/Hz) × PRF |
| Frequency offsets | different references → each channel rotates at its own offset frequency | ±ppm × carrier, only without a shared reference |
| Mount vibration | the radar moves by a fraction of λ (0.1 mm is 1/100 λ) → phase modulation → Doppler sidelobes at the vibration frequency | amplitude and frequency |
| Tx→Rx leakage | strongest return in the system, at zero range and zero Doppler | isolation slider |
| Windows | Doppler and range sidelobes spread strong returns | rectangular, Hann, Blackman-Harris |
| Calibration errors | spatial signatures differ from the model → poorer nulls and target mismatch | residual phase and gain errors |

## 7. MTI, MDV and STAP in the simulator

- **Beam + Doppler FFT:** the four channels are beamformed towards the target (near- or far-field model), then a windowed FFT over
  the N symbols.
- **MTI + FFT:** a 2- or 3-pulse canceller before the FFT.
- **Optimum STAP:** w = R⁻¹s with the exact clutter-plus-noise covariance R of the target's range bin (KN × KN, 256 × 256 at the
  defaults) *and* the exact target signature s, including the calibration errors, the near-field response and any frequency
  offsets. It is the bound that no processor can beat. (With the nominal steering vector instead, the deep adaptive nulls can
  partly cancel a mismatched target, and the "optimum" curve could fall below the conventional beam; the other processors use the
  nominal vector, as a real receiver must.)
- **Adaptive post-Doppler STAP (extended factored):** three adjacent Doppler bins × four channels = 12 adaptive weights, covariance
  estimated from training snapshots with optional diagonal loading. This is a practical processor: with only 12 weights it needs
  only a few dozen training snapshots, against the 500 or so that full 256-weight STAP would need by the Reed–Mallett–Brennan rule.
- **MDV:** the smallest radial speed beyond which the output SINR stays above the required value (13 dB corresponds to roughly
  P<sub>d</sub> = 0.9 at P<sub>fa</sub> = 10⁻⁶ for a steady target).
- **Detection maps (tab 5):** comparing a thermal-noise-normalised MTI map with the AMF statistic would be unfair: a strong person
  looks bright after MTI even when it barely clears the clutter left in its cell. So the FFT and MTI outputs are divided, cell by
  cell, by their mean power over clutter-only past CPIs (a clutter-map CFAR), which is the same quantity the AMF reports for STAP.

??? note "The maths: data model, covariance and SINR"
    For channel k, symbol n and range bin l, each scatterer p contributes
    $$ x_{k,n,l} = A_p\, g_{k,p}\, \kappa_l(\tau_p)\, c_p[n]\, e^{j(\phi^{tx}_n - \phi^{rx}_{k,n} + \psi_n)} + w_{k,n,l}, $$
    with $A_p$ from the radar equation, $g_{k,p}$ the near-field response of subarray k (sum over its elements of the two-way phase
    $-k_0(R_{tx} + R_{e})$ with the analog steering weights), $\kappa_l$ the windowed range kernel, $c_p[n]$ the slow-time process
    (a constant for static clutter, DC + AC with a Laplace velocity distribution for plants, $e^{j2\pi f_D nT}$ for targets),
    phase noise $\phi$, vibration $\psi_n = \beta\sin(2\pi f_v nT + \vartheta)$ with $\beta = 4\pi a/\lambda$, and unit-variance noise $w$.
    For a fixed scene the static clutter, the DC part of the plants and the leakage add to deterministic vectors $\mathbf c_s$ and
    $\mathbf c_l$, so the space–time covariance of bin l is
    $$ \mathbf R = \boldsymbol\Phi \circ \Big[ (\mathbf c_s\mathbf c_s^H \otimes \mathbf 1)\circ\mathbf F_v + \mathbf c_l\mathbf c_l^H\otimes\mathbf 1
    + J_0(\beta)(\mathbf c_s\mathbf c_l^H + \mathbf c_l\mathbf c_s^H)\otimes\mathbf 1 + (\mathbf S_{ac}\otimes \mathbf T_{ac})\circ\mathbf F_v \Big] + \mathbf I, $$
    where $[\mathbf F_v]_{nm} = J_0\!\big(2\beta \sin(\pi f_v |n-m| T)\big)$, $[\mathbf T_{ac}]_{nm} = 1/(1 + (4\pi b |n-m| T/\lambda)^2)$ for a Laplace velocity
    scale b, and $\boldsymbol\Phi$ holds the phase-noise coherence ($e^{-\sigma^2}$ off the diagonal) and the frequency-offset ramps.
    For a weight vector $\mathbf w$ and target signature $\mathbf s(v)$, $\mathrm{SINR}(v) = \sigma_t^2 |\mathbf w^H\mathbf s(v)|^2 / \mathbf w^H\mathbf R\mathbf w$; the optimum
    is $\mathbf w = \mathbf R^{-1}\mathbf s$, giving $\sigma_t^2\, \mathbf s^H\mathbf R^{-1}\mathbf s$.

## 8. Training data, and where deep learning comes in

STAP lives or dies by its training data. Three observations from the simulator shape the deep-learning plan:

1. **Range training does not work indoors.** With 1.87 m bins the room holds three or four bins, each with different clutter, and the
   target leaks into its neighbours. **Time training** (past CPIs at the same range bin) is natural for a fixed base station, but it
   assumes the background does not change and that the person was not standing in the same cell during training.
2. **Few snapshots, many weights.** Full-DOF STAP has 4N weights. Reduced-rank and post-Doppler versions need fewer snapshots but give
   up part of the optimum.
3. **The interference is structured**: rank-one static clutter per bin, plants with heavy-tailed Doppler spectra, phase-noise
   pedestals around the strongest returns, calibration errors. A network can learn this structure from data: estimate the clutter
   covariance or the weights from a few CPIs, map the data cube directly to a detection map, or clean range–Doppler–angle maps.

The **Generate dataset** button writes a ZIP: `X.npy` with shape (B, 4, N, 24, 2) as float32 (real and imaginary parts), `y.npy` with
eight numbers per CPI (present, kind, x, y, v, range bin, Doppler bin, azimuth) and `labels.json` with the same labels and the
simulation settings. The clutter scene and the hardware are kept fixed (as in the lab), and the target's presence, kind, position and
speed are random, with most speeds below 0.5 m/s. In Python: `d = numpy.load("stap_dataset_200.zip"); X, y = d["X"], d["y"]`.

## 9. From simulation to the lab

- **Calibrate** the four Rx channels at every start (corner reflector at a known position; check the phase stability over minutes).
- **Measure the leakage** with nothing in the room, and the **phase noise** of the strongest return; enter both in the simulator.
- **Record clutter-only CPIs** (no person) with plants and with a fan on and off to measure the real sway spectrum, and set the
  simulator's DC/AC ratio and spread to match.
- **Ground truth**: mark the person's and the drone's positions (tape on the floor, a camera, or the drone's own logs) so that
  measured cubes carry the same labels as the simulated ones.
- **Compare**: train on simulated data, test on measured data, then fine-tune.

**Limits of the simulator.** It is a 2-D top view with point scatterers and diffuse walls: there is no specular reflection or
multipath between objects, no elevation, no ADC quantisation or dynamic-range limit, no range sidelobes from random OFDM data
(the transmitted symbols are divided out ideally), and the phase noise is white from symbol to symbol (a good model inside a PLL loop
bandwidth). Human and drone micro-Doppler are crude. The optimum STAP curve assumes perfect knowledge of the clutter covariance and of the target's signature,
so it is a bound.

**Related:** [Space–Time Adaptive Processing (STAP)](../sensing/stap.md) · [Clutter and MTI Filtering](../sensing/clutter-and-mti.md) ·
[Doppler Processing and the Range–Doppler Map](../sensing/doppler-processing.md) · [CFAR Detection](../sensing/cfar-detection.md) ·
[Duty Cycle and Full Duplex: Listening While Transmitting](full-duplex-duty-cycle.md)

## Further reading

- J. Ward, *Space-Time Adaptive Processing for Airborne Radar*, Technical Report 1015, MIT Lincoln Laboratory, 1994.
- R. Klemm, *Principles of Space-Time Adaptive Processing*, 3rd ed., IET, 2006.
- W. L. Melvin, "A STAP overview," *IEEE Aerosp. Electron. Syst. Mag.*, vol. 19, no. 1, 2004.
- I. S. Reed, J. D. Mallett and L. E. Brennan, "Rapid convergence rate in adaptive arrays," *IEEE Trans. Aerosp. Electron. Syst.*, vol. 10, no. 6, 1974.
- J. B. Billingsley, *Low-Angle Radar Land Clutter: Measurements and Empirical Models*, William Andrew / SciTech, 2002 (windblown clutter spectra).
- R. C. DiPietro, "Extended factored space-time processing for airborne radar systems," *Proc. 26th Asilomar Conf. Signals, Systems and Computers*, 1992.
- M. Krueckemeier, F. Schwartau, C. Monka-Ewe and J. Schoebel, "Synchronization of multiple USRP SDRs for coherent receiver applications," preprint, TU Braunschweig, 2019 (Zenodo record 3522157).
- Ettus Research, *TwinRX daughterboard* (knowledge base and UHD manual); Sivers Semiconductors, *EVK02004 and BFM02801 product briefs*.
- C. Sturm and W. Wiesbeck, "Waveform design and signal processing aspects for fusion of wireless communications and radar sensing," *Proc. IEEE*, vol. 99, no. 7, 2011.

---

:octicons-arrow-left-24: [Radar Versus Communication: 24 Ideas on Convergence, Divergence and Synergy](radar-vs-comm-ideas.md)
