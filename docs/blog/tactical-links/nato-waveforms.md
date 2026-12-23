---
title: "A Field Guide to NATO and Tactical Waveforms"
description: "HF modems, VHF combat-net radio, UHF air-ground anti-jam radio, networking waveforms and L-band data links: what each NATO waveform is for, and why they all trade rate for robustness."
---

# A Field Guide to NATO and Tactical Waveforms

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 6 min read &nbsp; · &nbsp; **Category:** Spread Spectrum and Tactical Links

!!! abstract "In this post"
    - The bands and their jobs: **HF** beyond line of sight, **VHF/UHF** combat net and air-ground, **L-band** data links
    - HF: **STANAG 4285, MIL-STD-188-110 / STANAG 4539, STANAG 5066, ALE**
    - VHF/UHF: **SINCGARS, HAVE QUICK, SATURN, NBWF, ESSOR**
    - Why tactical waveforms sit **orders of magnitude** below commercial spectral efficiency

    **Assumes:** [Spread Spectrum: Trading Bandwidth for Robustness](spread-spectrum-basics.md), [Frequency Hopping: Moving Away from the Jammer](fhss.md).

---

## 1. Why so many waveforms

A military waveform is a complete air interface (modulation, coding, framing, synchronisation, hopping, security) designed for
one operating niche. NATO standardises them as **STANAGs** so that radios from different nations interoperate. The niches
differ mostly by band:

| Band | Propagation | Typical job |
|---|---|---|
| **HF** (2 to 30 MHz) | ground wave, sky wave off the ionosphere | beyond-line-of-sight voice and data without satellites |
| **VHF** (30 to 88 MHz) | line of sight plus diffraction over terrain | land combat net radio |
| **UHF** (225 to 400 MHz) | line of sight | air-ground and air-air voice, tactical satellite |
| **L-band** (960 to 1215 MHz) | line of sight | tactical data links (Link 16) |

## 2. The main waveforms

**HF**

- **STANAG 4285:** a single-tone serial modem. 8-PSK at 2400 Bd on an 1800 Hz subcarrier in a 3 kHz voice channel; each
  256-symbol frame contains an 80-symbol synchronisation sequence and blocks of 32 data symbols separated by 16 known **probe**
  symbols that let the receiver track the fast-fading, multipath ionospheric channel. 75 to 3600 b/s.
- **MIL-STD-188-110 / STANAG 4539:** the US/NATO serial-tone family; the high-rate modes reach 9600 b/s coded in 3 kHz using QAM.
- **STANAG 5066:** the link and subnetwork protocols (ARQ, IP and e-mail over HF) that run above these modems.
- **ALE** (MIL-STD-188-141, STANAG 4538): automatic link establishment, choosing the frequency that the ionosphere currently
  supports.

**VHF and UHF**

- **SINCGARS:** VHF FM combat net radio, 2320 channels of 25 kHz in 30 to 88 MHz, hopping about 100 times a second, data up to
  16 kb/s.
- **HAVE QUICK I/II** (STANAG 4246): UHF air-ground frequency hopping, with time of day distributed to synchronise the hop
  patterns.
- **SATURN** (STANAG 4372): the second-generation UHF anti-jam waveform replacing HAVE QUICK, also able to carry J-series
  data-link messages.
- **NBWF** (NATO Narrowband Waveform, STANAG 5630): a networking VHF/UHF waveform with a constant envelope, 20 to 96 kb/s coded in
  25 kHz, built for low SNR and long range on software-defined radios.
- **ESSOR** (European Secure Software Defined Radio): a family of networking waveforms, including a high-data-rate waveform
  (HDRWF) for wideband mobile ad hoc networking, now being brought into NATO standardisation.

**L-band and data links**

- **Link 16** (STANAG 5516): TDMA, frequency-hopped, CCSK-spread pulses; 28.8 to 115.2 kb/s per net. [Next post](link-16.md).
- **Link 11** (HF/UHF, polled, 1364 or 2250 b/s) and **Link 22** (its HF/UHF successor) serve naval command and control.

## 3. Rate versus robustness

<div class="nf-demo" data-demo="t-wfmap"></div>

Click through the map: the HF modems run at 0.03 to 3 b/s/Hz, SINCGARS at under 1 b/s/Hz in its 25 kHz channel and only about
3 × 10⁻⁴ b/s/Hz counted over its hop span, Link 16 at about 10⁻² b/s/Hz per pulse and 5 × 10⁻⁴ over its 237 MHz hop band, and
GPS at 2.4 × 10⁻⁵ b/s/Hz. Commercial LTE and Wi-Fi sit two to five orders of magnitude higher. The difference is deliberate:
tactical waveforms spend bandwidth and power on **range, jam resistance, low probability of intercept, robustness to fading and
Doppler**, and simple, reliable synchronisation, not on peak rate.

!!! note "A note on sources"
    The STANAGs themselves are NATO documents with restricted distribution, and the security layers (TRANSEC and COMSEC) are
    classified. This post uses only openly published descriptions; the figures are approximate.

## Further reading

- V. Jodalen, R. Otnes and B. Solberg, *NATO Standards for HF Communications: An Overview and Technical Description*, FFI/RAPPORT-2004/02015, Norwegian Defence Research Establishment, 2004.
- NATO RTO, "SDR-ready standardized waveforms for tactical VHF and UHF communications for NATO," RTO-MP-IST-092, paper 8 (DTIC ADA584157).
- G. F. Elmasry, *Tactical Wireless Communications and Networks: Design Concepts and Challenges*, Wiley, 2012.

---

:octicons-arrow-left-24: [GPS Signals: Spread Spectrum Below the Noise](gps-signals.md) &nbsp;·&nbsp; [Link 16: TDMA, CCSK and 77 000 Hops per Second](link-16.md) :octicons-arrow-right-24:
