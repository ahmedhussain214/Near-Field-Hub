---
title: "The End-to-End Model of an Airborne Link"
description: "One message followed from bits to bits through an airborne link: coding and interleaving, constant-envelope modulation, hopping, a saturated amplifier, an air channel with Doppler and a ground echo, dehopping, Doppler removal and non-coherent detection, with waveforms and spectra at each stage and what differs from a ground radio."
---

# The End-to-End Model of an Airborne Link

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 9 min read &nbsp; · &nbsp; **Category:** Airborne Radios and Data Links

!!! abstract "In this post"
    - A **stage-by-stage** model of an airborne transmission with the signal and its **spectrum** at every step
    - Where the airborne chain **differs** from a ground or cellular chain, and why
    - How **hopping**, **interleaving** and **non-coherent detection** cope with Doppler and echoes
    - What the toy chain leaves out: network time, crypto, message validation and relays

    **Assumes:** [Inside an Airborne Radio: Blocks, Boxes and Standards](airborne-radio-interior.md), [The Communication Chain](../communication/communication-chain.md), [Designing Radios for Fast-Moving Aircraft](../tactical-links/airborne-radios.md).

---

## 1. One message, nine stages

The demo follows a 128-bit message through a deliberately simple airborne link. Step through the stages and watch the signal (left)
and its spectrum (right).

<div class="nf-demo" data-demo="a-e2e"></div>

Things to try:

- **Walk the stages at the defaults (Eb/N0 10 dB, Doppler 0.02 Rb, echo −10 dB, hopping on).** The message is coded and
  interleaved, an alternating preamble is attached, MSK turns it into a constant-envelope signal, hopping spreads it over eight
  frequencies, the saturated amplifier leaves it untouched (constant envelope), the channel adds Doppler, a ground echo and noise.
  The receiver dehops, estimates the Doppler from the preamble (**0.019** against the true **0.020** × bit rate), removes it, detects
  each bit differentially and combines the two coded copies: **15 raw errors in 256** become **4 in 128**.
- **Eb/N0 6 dB.** **34** raw errors become **11**: this simple repetition code is weak; a real link uses Reed–Solomon, convolutional
  or LDPC codes worth several dB more.
- **Echo −3 dB.** A strong ground reflection: with hopping, **29 → 8** errors; switch hopping **off** and it rises to **53 → 16**.
  Each hop sees a different echo phase, so a fade on one frequency hits only a fraction of the bits and the interleaver spreads them
  across codewords.
- **Doppler 0.12 × bit rate.** A large offset is removed by the preamble estimate before detection; without that step a
  differential detector would suffer (see [non-coherent modulation](noncoherent-modulation.md)).

## 2. What is different from a ground radio, stage by stage

| Stage | Ground / cellular practice | Airborne practice | Why |
|---|---|---|---|
| **Source and framing** | IP packets, long frames | short **formatted messages** (J-series, ACARS blocks, ADS-B squitters) in fixed slots | small, frequent, time-critical updates; deterministic access |
| **Coding and interleaving** | turbo / LDPC over one frame, short interleavers, HARQ | RS, convolutional, LDPC with **interleaving across hops and slots**; ARQ only where latency allows | manoeuvre blockages and jamming last milliseconds to seconds |
| **Modulation** | linear QAM / OFDM with dense pilots | **constant-envelope** MSK, GMSK, CPFSK, CCSK; OFDM in newer high-rate links | efficient saturated amplifiers, robust to phase noise and Doppler |
| **Spreading and hopping** | rarely (except GNSS, some IoT) | common in military links (**TRANSEC**) and in some civil links | anti-jam, low probability of intercept, frequency diversity |
| **Power amplifier** | backed off, with digital predistortion | **near saturation**, constant envelope | efficiency, heat, prime power |
| **Channel** | Rayleigh, small Doppler | **Rician**, large Doppler and Doppler rate, long echoes, airframe shadowing | speed, altitude, line of sight |
| **Synchronisation** | continuous signal, tracking loops, timing advance from the base station | **burst** acquisition from a preamble each time, wide Doppler pull-in, **network time** from GPS or the net itself | bursts are short, platforms move fast, no fixed infrastructure |
| **Detection** | coherent with pilots, MIMO | **non-coherent or differential** (MSK as FSK, CCSK), or coherent with short bursts | phase reference expensive when it rotates fast |
| **Access** | scheduled by the base station | **TDMA** with guard times for hundreds of km, CSMA (VDL2), or ALOHA-like squitters (ADS-B) | no central scheduler in air-to-air; long, varying propagation delays |
| **Security** | network authentication, user-plane encryption | **COMSEC and TRANSEC**, keys loaded before flight; civil links mostly unencrypted | military threat; legacy civil systems |
| **Delivery** | application on the handset | **mission computer**, track management, display; validation and correlation before use | data feed safety-critical decisions |

## 3. What the toy chain leaves out

- **Network time.** Hopping and TDMA need all participants to agree on time to within a fraction of a slot or hop; Link 16
  maintains a **network time reference** and refines each terminal's timing with round-trip messages.
- **Relays.** Beyond line of sight, another aircraft (or a satellite) receives and retransmits; latency and capacity are spent.
- **Crypto and message validation.** The decoded message is decrypted, authenticated, checked against the expected format and
  correlated with what the platform already knows before it reaches a display.
- **Multiple waveforms.** One radio may alternate between voice, data link and a satellite mode; the same hardware must re-tune,
  reload and re-synchronise.

??? note "The maths: MSK, differential detection and soft combining"
    MSK is continuous-phase FSK with modulation index $h = 1/2$: the phase changes by $\pm\pi/2$ per bit,
    $s(t) = \exp\{j(\phi_0 + \tfrac{\pi}{2}\sum_k a_k q(t - kT))\}$ with $a_k = \pm 1$. A one-bit differential detector forms
    $z_k = \operatorname{Im}\{r(kT)\, r^*((k-1)T)\}$, whose sign gives $a_k$ without any absolute phase reference. A residual
    frequency offset $\Delta f$ rotates every product by $2\pi\Delta f T$, hence the Doppler removal before detection. With a
    rate-1/2 repetition code, the soft values of the two copies are added before the decision, which gains up to 3 dB in
    $E_b/N_0$ over deciding each copy separately (less in practice because the copies see different noise and fades).

## Further reading

- J. G. Proakis and M. Salehi, *Digital Communications*, 5th ed., McGraw-Hill, 2008.
- G. F. Elmasry, *Tactical Wireless Communications and Networks: Design Concepts and Challenges*, Wiley, 2012.
- D. Stacey, *Aeronautical Radio Communication Systems and Networks*, Wiley, 2008.
- E. Haas, "Aeronautical channel modeling," *IEEE Trans. Veh. Technol.*, vol. 51, no. 2, pp. 254–264, 2002.
- Northrop Grumman, *Understanding Voice and Data Link Networking*, Northrop Grumman Mission Systems, 2014.

---

:octicons-arrow-left-24: [Inside an Airborne Radio: Blocks, Boxes and Standards](airborne-radio-interior.md) &nbsp;·&nbsp; [Why Airborne Links Favour Non-Coherent Modulation](noncoherent-modulation.md) :octicons-arrow-right-24:
