---
title: "The Communication Chain, End to End"
description: "Follow two letters through a complete digital radio link: channel coding, symbol mapping, pulse shaping, up-conversion, noise, matched filtering, detection and decoding. Interactive block diagram."
---

# The Communication Chain, End to End

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - The **blocks** of a digital radio link, transmitter to receiver
    - What the **signal looks like** at every block, for one short message
    - How the blocks pair up: every transmitter step is **undone** by a receiver step
    - A map of the series: one post per block

---

## 1. Bits in, bits out

Every digital link, Wi-Fi, 5G or a satellite modem, has the same job: deliver a string of bits through a noisy, distorting
medium with as few errors as possible, using little power and little bandwidth. It does this with a chain of blocks, and
almost every transmitter block has a mirror image at the receiver:

| Transmitter | What it does | Receiver | What it undoes |
|---|---|---|---|
| Channel encoder | adds structured redundancy | Channel decoder | corrects errors with it |
| Symbol mapper | groups bits into constellation points | Detector | picks the nearest point |
| Pulse shaping | turns symbols into a smooth, band-limited waveform | Matched filter | collects the pulse energy, rejects noise |
| Up-conversion | moves the waveform to the carrier | Down-conversion | brings it back to baseband |
| | | Synchronization, estimation, equalization | measure and undo what the channel did |

Between them sits the **channel**: path loss, multipath, Doppler and noise.

<div class="nf-demo" data-demo="c-chain"></div>

Things to try:

- **Click through the blocks in order.** The message "NF" is 16 bits. The encoder turns them into 28, the mapper into 14 QPSK symbols, the pulse shaper into two smooth waveforms I(t) and Q(t), and the up-converter into one real signal on the carrier.
- **Channel, then down-conversion.** The received passband signal is visibly noisy. After the matched filter, the samples taken once per symbol (dots) sit close to the noise-free curve.
- **Detector.** Each sample is assigned to the nearest constellation point.
- **Lower Eb/N0 to 1 dB.** Three coded bits arrive wrong. The decoder repairs some of them, but one message bit stays wrong and the text reads "NB". Press *New noise* to draw another noise realization.

## 2. The series

The posts that follow take one block at a time, in the order of the chain:

1. [Channel coding](channel-coding.md): why redundancy helps, and when it does not.
2. [Symbol mapping](symbol-mapping.md): bits to constellation points, Gray labels.
3. [Pulse shaping](pulse-shaping.md): band-limited pulses without inter-symbol interference.
4. [I/Q modulation](iq-modulation.md): from baseband to the carrier and back.
5. [Noise, SNR and Eb/N0](noise-and-snr.md): what sets the noise floor.
6. [Detection and bit error rate](detection-and-ber.md): decision regions and BER curves.
7. [Synchronization](synchronization.md): timing, frequency and phase.
8. [Channel estimation and equalization](channel-estimation-equalization.md): pilots and undoing the channel.

Later parts add the wireless channel models, OFDM, MIMO and massive MIMO, and finally the near field.

??? note "The maths: the chain as equations"
    Bits $\mathbf b$ are encoded into $\mathbf c = \mathbf b\mathbf G$ (rate $R = k/n$), mapped to symbols
    $s_m \in \mathcal S$ (each carrying $\log_2 M$ coded bits) and shaped into the complex baseband signal

    $$
    x(t) = \sum_m s_m\, p(t - mT).
    $$

    The transmitted passband signal is $x_{\text{RF}}(t) = \sqrt2\,\mathrm{Re}\{x(t)\,e^{j2\pi f_c t}\}$.
    After the channel, down-conversion and the matched filter $p^*(-t)$, the sample at $t = mT$ is

    $$
    y_m = h\, s_m + n_m,\qquad n_m \sim \mathcal{CN}(0, N_0),
    $$

    for a flat channel $h$ and a Nyquist pulse. The detector picks $\hat s_m = \arg\min_{s\in\mathcal S}|y_m - h s|$
    and the decoder maps the detected coded bits back to $\hat{\mathbf b}$.

## Further reading

- J. G. Proakis and M. Salehi, *Digital Communications*, 5th ed., McGraw-Hill, 2008, ch. 1.
- A. Goldsmith, *Wireless Communications*, Cambridge University Press, 2005, ch. 1 and 5.
- U. Madhow, *Fundamentals of Digital Communication*, Cambridge University Press, 2008.

---

:octicons-arrow-left-24: [Communication](index.md) &nbsp;·&nbsp; [Channel Coding: Redundancy on Purpose](channel-coding.md) :octicons-arrow-right-24:
