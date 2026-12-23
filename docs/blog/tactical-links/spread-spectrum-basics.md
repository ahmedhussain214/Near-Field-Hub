---
title: "Spread Spectrum: Trading Bandwidth for Robustness"
description: "Spread the data over a band far wider than it needs, with a code only the receiver knows. Despreading collects the signal and smears everything else: the processing gain."
---

# Spread Spectrum: Trading Bandwidth for Robustness

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Spread Spectrum and Tactical Links

!!! abstract "In this post"
    - Why anyone would use **100 to 1000 times** more bandwidth than the data needs
    - **Processing gain** N = chip rate / bit rate, and what it does to a jammer
    - What spreading does **not** help with (white noise)
    - The two families: **direct sequence** and **frequency hopping**

    **Assumes:** [Noise and SNR](../communication/noise-and-snr.md).

---

## 1. The idea

A conventional link puts its data into the narrowest band it can. A **spread-spectrum** link does the opposite: it multiplies
each data bit by a fast pseudo-random sequence of N **chips** (or hops its carrier over many channels), so the signal occupies
N times more bandwidth than the data needs. The receiver, which knows the sequence, multiplies by it again: the data snaps back
to its narrow band, while anything that does not carry the code, a jammer, another user, an interferer, is **spread out** over
the wide band. The data filter then keeps only about 1/N of it.

That ratio is the **processing gain**:

$$
G_p = \frac{\text{chip rate}}{\text{bit rate}} = N, \qquad G_p\,[\text{dB}] = 10\log_{10} N .
$$

<div class="nf-demo" data-demo="t-pg"></div>

Things to try:

- **N = 127, a tone jammer 20 dB stronger than the signal.** After despreading the effective Eb/(N0 + NJ) is +0.5 dB. Without
  spreading the same jammer would leave −20 dB: the 21 dB of processing gain is the whole difference.
- **N = 1023, J/S = 30 dB.** About 30 dB of gain against 30 dB of jammer: the link sits just at 0 dB. A jammer wins only by
  out-powering the signal by more than the processing gain (plus the Eb/N0 the modem needs), the **jamming margin**.
- **Broadband jammer.** Despreading does not concentrate it, but it was already spread: either way only J/N lands in the data
  band.
- **No jammer.** Spreading buys nothing against thermal noise: its density is the same before and after despreading.

## 2. Why spread?

| Reason | What the processing gain does |
|---|---|
| **Anti-jam** | a jammer of fixed power is diluted by N inside the data band |
| **Low probability of intercept (LPI)** | the signal's power density can sit below the noise floor; GPS arrives about 20 dB below it |
| **Multiple access (CDMA)** | users share the band with different codes; each sees the others diluted by N |
| **Multipath resolution** | echoes more than one chip apart are separate correlation peaks that a RAKE receiver can combine |
| **Precise ranging** | the correlation peak is one chip wide, so timing (and range) can be measured to a fraction of a chip |

## 3. Two ways to spread

- **Direct sequence (DSSS):** multiply the data by a fast ±1 chip sequence. The spectrum is wide **all the time**. Used by GPS,
  Wi-Fi (802.11b), 3G CDMA and, inside each pulse, Link 16. [Next post](dsss.md).
- **Frequency hopping (FHSS):** keep a narrowband signal but move its carrier over many channels in a pseudo-random pattern.
  The spectrum is wide **on average**. Used by Bluetooth, SINCGARS, HAVE QUICK and Link 16. [Post 3](fhss.md).

Military systems often combine both: Link 16 sends a direct-sequence-spread pulse on each hop.

??? note "The maths: what the despreader does to signal, noise and jammer"
    With data $d(t)$ at bit rate $R_b$ and chips $c(t)=\pm1$ at rate $R_c = N R_b$, the transmitted signal is $s(t)=d(t)c(t)$.
    The receiver forms $r(t)c(t)$. Because $c^2(t)=1$, the signal term becomes $d(t)$ again. A jammer $j(t)$ becomes $j(t)c(t)$,
    whose spectrum is the jammer's spectrum convolved with that of $c(t)$: a tone of power $J$ turns into a $\mathrm{sinc}^2$
    of width $R_c$ and the data filter (width $R_b$) keeps about $J/N$. Over a bit, the effective noise density is therefore
    $N_0 + N_J$ with $N_J = J/R_c$, and
    $$\frac{E_b}{N_0 + N_J} = \frac{S/R_b}{N_0 + J/(N R_b)} \;\xrightarrow{J\gg N_0 R_c}\; N\,\frac{S}{J}.$$
    White noise is unchanged by multiplication with $\pm1$, which is why spreading gives no gain against it.

## Further reading

- R. L. Pickholtz, D. L. Schilling and L. B. Milstein, "Theory of spread-spectrum communications: a tutorial," *IEEE Trans. Commun.*, vol. 30, no. 5, 1982.
- M. K. Simon, J. K. Omura, R. A. Scholtz and B. K. Levitt, *Spread Spectrum Communications Handbook*, revised ed., McGraw-Hill, 1994.
- D. Torrieri, *Principles of Spread-Spectrum Communication Systems*, 4th ed., Springer, 2018.

---

:octicons-arrow-left-24: [Spread Spectrum and Tactical Links](index.md) &nbsp;·&nbsp; [Direct Sequence: Chips, PN Codes and the Correlator](dsss.md) :octicons-arrow-right-24:
