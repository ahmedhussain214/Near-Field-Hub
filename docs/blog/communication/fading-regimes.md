---
title: "Flat or Selective, Slow or Fast: The Four Fading Regimes"
description: "Delay spread, coherence bandwidth, Doppler spread and coherence time in one table and one animation, compared with the symbol duration and bandwidth of the signal."
---

# Flat or Selective, Slow or Fast: The Four Fading Regimes

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 6 min read &nbsp; · &nbsp; **Category:** Communication

!!! abstract "In this post"
    - The four channel numbers and their **inverse pairs**: στ ↔ Bc, f_D ↔ Tc
    - Why every verdict is a **comparison with the signal**: B against Bc, Ts against Tc
    - The four regimes: **flat or frequency-selective**, **slow or fast**
    - One animation that shows all of it on a time–frequency grid

    **Assumes:** [Delay Spread and Coherence Bandwidth](delay-spread-coherence-bandwidth.md), [Doppler Spread and Coherence Time](doppler-coherence-time.md).

---

## 1. Four numbers, two pairs

The last two posts introduced four quantities. They come in two pairs, and in each pair one number is roughly the inverse
of the other:

| Channel property | Symbol | What it measures | Its inverse | What the inverse means |
|---|---|---|---|---|
| **Delay spread** | $\sigma_\tau$ | how long the echoes last | **Coherence bandwidth** $B_c \approx \dfrac{1}{5\sigma_\tau}$ | the band over which $H(f)$ stays roughly constant |
| **Doppler spread** | $f_D$ (maximum Doppler shift) | how much the paths are shifted in frequency | **Coherence time** $T_c \approx \dfrac{0.423}{f_D}$ | the time over which $h(t)$ stays roughly constant |

The pattern is the same in both rows: a spread in one domain becomes a coherence in the other, because time and frequency are
Fourier pairs. Long echoes make the response wiggle quickly in frequency; fast Doppler makes it wiggle quickly in time.

## 2. Nothing is "flat" or "fast" on its own

None of these four numbers says whether a channel is flat or fast. A verdict always compares the **channel** with the
**signal**. A signal is characterised by its bandwidth $B$ and its symbol duration $T_s \approx 1/B$:

| | Compare | Regime | Condition | What the receiver sees |
|---|---|---|---|---|
| Frequency | $B$ with $B_c$, or $T_s$ with $\sigma_\tau$ | **Flat** | $B \ll B_c$, $T_s \gg \sigma_\tau$ | one complex gain multiplies the whole symbol |
| | | **Frequency-selective** | $B \gtrsim B_c$, $T_s \lesssim \sigma_\tau$ | different parts of the band fade differently; in time, echoes smear symbols into each other (ISI) |
| Time | $T_s$ with $T_c$, or $B$ with $f_D$ | **Slow** | $T_s \ll T_c$, $B \gg f_D$ | the gain is constant over a symbol (and often over many) |
| | | **Fast** | $T_s \gtrsim T_c$, $B \lesssim f_D$ | the gain changes during a symbol; the received pulse is distorted |

The two questions are independent, so there are **four regimes**: flat and slow, selective and slow, flat and fast,
selective and fast.

## 3. All of it in one picture

The animation draws the channel gain $|H(t, f)|^2$ over a grid of **time** (across) and **frequency** (up). The axes are in
units of the signal: 12 symbol durations wide and two bandwidths tall. Each rectangle is one symbol, $T_s$ long and $B$ tall,
and the white one is the symbol on air.

- If the colour changes **inside the rectangle along frequency**, the channel is frequency-selective.
- If it changes **inside the rectangle along time**, the channel is fast.
- The amber bar under the grid is $T_c$ and the teal bar on its right is $B_c$, both to scale.

<div class="nf-demo" data-demo="c-regimes"></div>

Things to try, with the *Example* menu:

- **Wi-Fi, 20 MHz, indoor walk** (στ = 50 ns, f_D = 23 Hz): horizontal stripes. $B/B_c$ = 5, so the band spans several fades:
  **selective**. $T_s$ = 50 ns against $T_c$ = 18 ms, so nothing changes in time: **slow**.
- **One 5G OFDM subcarrier, 30 kHz** (στ = 300 ns, f_D = 200 Hz): the rectangle is a uniform colour, $B/B_c$ = 0.05 and
  $T_s/T_c$ = 0.016: **flat and slow**. This is the regime OFDM is designed to reach.
- **200 Hz telemetry on a 300 km/h train**: vertical stripes. Each 5 ms symbol lasts almost seven coherence times: **flat and
  fast**. The received pulse is distorted, however good the receiver.
- **Both at once**: a checkerboard. Echoes of 2 ms and 1 kHz of Doppler on a 1 kHz signal: **selective and fast**, the hardest
  case. Underwater acoustic and some HF links come close to it.
- **Move only the bandwidth slider.** The dot travels diagonally: more bandwidth moves it right (more selective) and down
  (slower) at the same time. There is no bandwidth that avoids both problems when the echoes are long *and* the Doppler is large:
  you need $f_D \ll B \ll B_c$, which requires $f_D\,\sigma_\tau \ll 1/5$.

## 4. The design rule behind OFDM

The last point is the key to modern wideband systems. A 100 MHz signal over echoes of 300 ns is badly frequency-selective.
OFDM splits it into thousands of narrow subcarriers, each with a spacing $\Delta f$ chosen so that

$$
f_D \;\ll\; \Delta f \;\ll\; B_c
\qquad\Longleftrightarrow\qquad
\sigma_\tau \;\ll\; T_{\text{symbol}} \;\ll\; T_c .
$$

Each subcarrier then sits in the **flat and slow** corner: one complex gain per subcarrier and per symbol, which one pilot
can measure and one division can undo. That is [OFDM](ofdm.md), in Part 3.

Two common confusions:

- **Flat does not mean "no fading".** A flat channel is a single complex gain per symbol, but that gain is still
  [Rayleigh or Rician](rayleigh-rician-fading.md) and can be in a deep fade.
- **Slow is relative to what you compare.** A channel can be slow over a symbol but change over a long packet or codeword.
  Information-theory texts often call fading "slow" when it is constant over a whole codeword, and "fast" when a codeword
  sees many independent fades. Here the reference is the symbol.

??? note "The maths: the doubly selective channel"
    With paths of gain $a_l$, delay $\tau_l$ and Doppler shift $\nu_l = f_D\cos\theta_l$, the time-varying frequency response is

    $$
    H(t, f) = \sum_l a_l\,e^{j2\pi(\nu_l t - f\tau_l)} ,
    $$

    which is what the animation draws. Its correlation across frequency is set by the delay profile and across time by the
    Doppler spectrum (the scattering function of Bello's WSSUS model):

    $$
    \mathbb E[H(t, f)\,H^*(t + \Delta t, f + \Delta f)] \approx R_t(\Delta t)\,R_f(\Delta f),
    $$

    with $R_t(\Delta t) = J_0(2\pi f_D\Delta t)$ for Clarke's model and $R_f(\Delta f)$ the Fourier transform of the power-delay
    profile. $T_c$ and $B_c$ are the widths of these two correlation functions.

    The product $f_D\,\sigma_\tau$ is the **spread factor**. A channel with $f_D\,\sigma_\tau \ll 1$ is *underspread*: there is a
    bandwidth between the two spreads where it is both flat and slow. Almost all radio channels are underspread (for example
    200 Hz × 1 µs = 2·10⁻⁴); some underwater acoustic channels are not.

## Further reading

- P. A. Bello, "Characterization of randomly time-variant linear channels," *IEEE Trans. Commun. Syst.*, vol. 11, no. 4, 1963.
- T. S. Rappaport, *Wireless Communications: Principles and Practice*, 2nd ed., Prentice Hall, 2002, ch. 5.
- D. Tse and P. Viswanath, *Fundamentals of Wireless Communication*, Cambridge University Press, 2005, ch. 2.
- A. Goldsmith, *Wireless Communications*, Cambridge University Press, 2005, ch. 3.

---

:octicons-arrow-left-24: [Doppler Spread and Coherence Time](doppler-coherence-time.md) &nbsp;·&nbsp; [Clustered and Tapped-Delay-Line Models](clustered-tdl-models.md) :octicons-arrow-right-24:
