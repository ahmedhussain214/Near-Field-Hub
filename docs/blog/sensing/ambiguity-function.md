---
title: "The Ambiguity Function"
description: "How a waveform responds to echoes that are offset in both delay and Doppler: reading the ambiguity function of a plain pulse, a chirp, phase codes and frequency hops. Interactive ambiguity-diagram explorer."
---

# The Ambiguity Function

<span class="nf-status ready">published</span> &nbsp; :material-clock-outline: 5 min read &nbsp; · &nbsp; **Category:** Sensing

!!! abstract "In this post"
    - What the **ambiguity function** shows: the matched-filter output for every delay and Doppler offset
    - Why a **chirp** tolerates Doppler but turns it into a range error
    - Why **phase codes** and **frequency hops** look like a thumbtack, and what that costs
    - The **volume rule**: ambiguity can be moved around, never removed

    **Assumes:** [Pulse Compression and the Matched Filter](pulse-compression.md), [Doppler Processing and the Range–Doppler Map](doppler-processing.md).

---

## 1. One filter, many echoes

The receiver's matched filter is built for one exact echo: the transmitted pulse with no Doppler shift. Real echoes are
delayed and Doppler shifted. The **ambiguity function** $|\chi(\tau,\nu)|$ is the matched-filter output for an echo offset by
delay $\tau$ and Doppler $\nu$ from the filter's reference. It is the radar's **point spread function in delay and Doppler**:

- its width along $\tau$ at $\nu = 0$ is the **range resolution**;
- its width along $\nu$ at $\tau = 0$ is the **Doppler resolution** of one pulse (about $1/T$);
- energy anywhere else is where a strong echo can **hide or fake** a weak one.

<div class="nf-demo" data-demo="ambiguity"></div>

Things to try:

- **Plain rectangular pulse.** A broad ridge: the −3 dB width in delay is 0.59 T, so resolution comes only from a short pulse.
- **Chirp, BT = 20.** The ridge is **tilted**. At a Doppler offset of 3/T the peak drops only 1.4 dB but moves by 0.15 T, i.e. by $\nu T/B$: Doppler is read as a small range shift (**range–Doppler coupling**). At 10 GHz a 300 m/s target on a 10 µs, 10 MHz chirp is placed 3 m off in range, a price usually worth paying because the echo is not lost.
- **Barker 13.** A sharp central peak with −22 dB sidelobes, but at a Doppler offset of only 0.5/T the peak has dropped 3.9 dB, and at 1/T by 7 dB.
- **Random code, 64 chips.** Close to a **thumbtack**: a very narrow peak in both delay and Doppler, sitting on a floor near −18 dB with peaks up to about −10 dB.
- **Costas 7.** Seven frequency hops in a special order: also a thumbtack, with its zero-Doppler sidelobes near −15 dB.
- **Widen the Doppler span.** Every waveform's ambiguity spreads somewhere; only *where* changes.

## 2. You cannot remove ambiguity, only move it

The total volume under $|\chi|^2$ is fixed by the pulse energy, whatever the modulation. A waveform designer chooses **where**
the unavoidable volume goes, to suit the scene:

| Waveform | Delay resolution | Doppler behaviour | Sidelobes | Typical use |
|---|---|---|---|---|
| Plain pulse | $\approx T$ | resolves $\approx 1/T$ | none in delay | simple, long-range search |
| Linear FM chirp | $\approx 1/B$ | tolerant; range–Doppler coupling | −13 dB (lower with windowing) | most pulsed and FMCW radars |
| Barker / binary codes | $\approx \tau_c$ (chip) | sensitive | $1/N$ for Barker | short codes, simple hardware |
| Polyphase codes (Frank, P4) | $\approx \tau_c$ | tolerant, coupling like a chirp | low | digital pulse compression |
| Random / noise codes | $\approx \tau_c$ | thumbtack | floor near $1/N$ | low probability of intercept, MIMO |
| Costas frequency hops | $\approx T/N^2$ | thumbtack | low, evenly spread | high-resolution delay and Doppler |

A chirp is the safe choice when targets move fast and the radar does not know how fast: the echo is never lost. A thumbtack is
the choice when range and Doppler must be measured together without coupling, and the scene is sparse enough that the floor
does not matter. [Phase-Coded Waveforms](phase-coded-waveforms.md) looks at the codes in more detail.

??? note "The maths: definition, volume and the chirp"
    For a pulse $u(t)$ of duration $T$ and unit energy,

    $$
    \chi(\tau,\nu) = \int u(t)\,u^*(t-\tau)\,e^{j2\pi\nu t}\,\mathrm dt,\qquad |\chi(\tau,\nu)| \le |\chi(0,0)| = 1 .
    $$

    **Volume rule.** $\displaystyle\iint |\chi(\tau,\nu)|^2\,\mathrm d\tau\,\mathrm d\nu = 1$ for every $u(t)$.

    **Chirp.** For $u(t) = e^{j\pi (B/T) t^2}$ on $|t| \le T/2$,

    $$
    |\chi(\tau,\nu)| = \left(1 - \frac{|\tau|}{T}\right)\left|\mathrm{sinc}\!\left[\left(\nu + \frac{B}{T}\tau\right)(T - |\tau|)\right]\right|,\qquad |\tau|\le T,
    $$

    a ridge along $\nu = -(B/T)\tau$. An echo with Doppler $\nu$ peaks at $\tau = -\nu T/B$, with its height reduced by
    $1 - |\nu|/B$.

## Further reading

- P. M. Woodward, *Probability and Information Theory, with Applications to Radar*, Pergamon, 1953.
- N. Levanon and E. Mozeson, *Radar Signals*, Wiley, 2004, ch. 3–5.
- J. P. Costas, "A study of a class of detection waveforms having nearly ideal range–Doppler ambiguity properties," *Proc. IEEE*, vol. 72, no. 8, 1984.

---

:octicons-arrow-left-24: [Space–Time Adaptive Processing (STAP)](stap.md) &nbsp;·&nbsp; [Phase-Coded Waveforms](phase-coded-waveforms.md) :octicons-arrow-right-24:
