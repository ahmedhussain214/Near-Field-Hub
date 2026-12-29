/*
 * nf-air.js -- interactive demos for the "Airborne Radios and Data Links" category of the Near-Field Hub.
 * Demo ids start with "a-". Uses the shared helpers exported by nf-comm.js (window.NFC).
 */
(function () {
  "use strict";
  const NFC = window.NFC;
  if (!NFC) return;
  const { C0, el, fmt, fmtLen, selectCtrl, button, theme, roundRect, frame, setup, pointer, runLoop, throttled, axes, title, rng, gauss, legend,
    plotLines, mapX, mapY, vline, hline, label, sl, logAx, mark, fmtL, dB10, fmtDb, lg2, fmtT, heat, colorbar, erfc } = NFC;
  const lin = d => Math.pow(10, d / 10);
  const Qf = x => 0.5 * erfc(x / Math.SQRT2);
  const TAU = 2 * Math.PI;
  const fmtHz = f => { const a = Math.abs(f); return a >= 1e9 ? fmt(f / 1e9, "GHz") : a >= 1e6 ? fmt(f / 1e6, "MHz") : a >= 1e3 ? fmt(f / 1e3, "kHz") : fmt(f, "Hz"); };
  const fmtBps = r => r >= 1e6 ? fmt(r / 1e6, "Mb/s") : r >= 1e3 ? fmt(r / 1e3, "kb/s") : fmt(r, "b/s");
  const fmtE = p => p <= 0 ? "0" : p >= 0.01 ? p.toFixed(3) : p.toExponential(1);
  const sincp = x => { if (Math.abs(x) < 1e-12) return 1; const a = Math.PI * x; return Math.sin(a) / a; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const BAD = "#e5484d";

  const { spec, arrow } = NFC;
  const KR = 4 / 3 * 6371e3;
  const horizonKm = h => Math.sqrt(2 * KR * Math.max(h, 0)) / 1e3;
  const fspl = (dkm, fHz) => 20 * Math.log10(4 * Math.PI * dkm * 1e3 * fHz / C0);
  // Welch PSD of complex samples: Hann segments of K with 50 % overlap, fftshifted, linear power per bin (normalised so a unit-power signal sums to 1)
  function psd(re, im, K) {
    const n = re.length, P = new Float64Array(K), w = Array.from({ length: K }, (_, i) => 0.5 - 0.5 * Math.cos(TAU * i / K));
    let wp = 0; w.forEach(v => wp += v * v); let cnt = 0;
    for (let s = 0; s + K <= n; s += K >> 1) {
      const R = new Float64Array(K), I = new Float64Array(K);
      for (let i = 0; i < K; i++) { R[i] = re[s + i] * w[i]; I[i] = im[s + i] * w[i]; }
      NFC.fft(R, I);
      for (let k = 0; k < K; k++) { const j = (k + K / 2) % K; P[k] += (R[j] * R[j] + I[j] * I[j]) / wp; }
      cnt++;
    }
    for (let k = 0; k < K; k++) P[k] /= Math.max(cnt, 1) * K;
    return P;
  }
  // continuous-phase FSK baseband: bits (0/1), samples per symbol sps, modulation index h, optional Gaussian pre-filter BT
  function cpfsk(bits, sps, h, bt) {
    const n = bits.length * sps, f = new Float64Array(n);
    for (let i = 0; i < n; i++) f[i] = bits[Math.floor(i / sps)] ? 1 : -1;
    let g = f;
    if (bt) { const L = 3 * sps, s = Math.sqrt(Math.log(2)) / (TAU * bt) * sps, taps = []; let sum = 0; for (let k = -L; k <= L; k++) { const v = Math.exp(-k * k / (2 * s * s)); taps.push(v); sum += v; } g = new Float64Array(n); for (let i = 0; i < n; i++) { let a = 0; for (let k = -L; k <= L; k++) { const j = i + k; a += taps[k + L] * (j < 0 ? f[0] : j >= n ? f[n - 1] : f[j]); } g[i] = a / sum; } }
    const re = new Float64Array(n), im = new Float64Array(n); let ph = 0;
    for (let i = 0; i < n; i++) { ph += Math.PI * h * g[i] / sps; re[i] = Math.cos(ph); im[i] = Math.sin(ph); }
    return [re, im];
  }
  // root-raised-cosine pulse-shaped linear modulation (symbols as [re, im]), sps samples per symbol
  function rrcMod(syms, sps, beta) {
    const L = 6 * sps, taps = [];
    for (let k = -L; k <= L; k++) { const t = k / sps; let v; if (Math.abs(t) < 1e-9) v = 1 - beta + 4 * beta / Math.PI; else if (Math.abs(Math.abs(4 * beta * t) - 1) < 1e-9) v = beta / Math.SQRT2 * ((1 + 2 / Math.PI) * Math.sin(Math.PI / (4 * beta)) + (1 - 2 / Math.PI) * Math.cos(Math.PI / (4 * beta))); else v = (Math.sin(Math.PI * t * (1 - beta)) + 4 * beta * t * Math.cos(Math.PI * t * (1 + beta))) / (Math.PI * t * (1 - (4 * beta * t) ** 2)); taps.push(v); }
    let e = 0; taps.forEach(v => e += v * v); const sc = Math.sqrt(sps / e);
    const n = syms.length * sps, re = new Float64Array(n), im = new Float64Array(n);
    syms.forEach((s, m) => { const c = m * sps; for (let k = -L; k <= L; k++) { const i = c + k; if (i >= 0 && i < n) { re[i] += s[0] * taps[k + L] * sc / sps; im[i] += s[1] * taps[k + L] * sc / sps; } } });
    let p = 0; for (let i = 0; i < n; i++) p += re[i] * re[i] + im[i] * im[i]; p = Math.sqrt(p / n);
    for (let i = 0; i < n; i++) { re[i] /= p; im[i] /= p; }
    return [re, im];
  }
  // Rapp solid-state PA model: output amplitude A/(1+(A/Asat)^(2p))^(1/2p)
  function rapp(re, im, backoffDb, p) {
    const asat = Math.pow(10, backoffDb / 20), n = re.length, R = new Float64Array(n), I = new Float64Array(n);
    for (let i = 0; i < n; i++) { const a = Math.hypot(re[i], im[i]); const g = a > 0 ? 1 / Math.pow(1 + Math.pow(a / asat, 2 * p), 1 / (2 * p)) : 1; R[i] = re[i] * g; I[i] = im[i] * g; }
    return [R, I];
  }
  const dbArr = (P, ref) => Array.from(P, v => 10 * Math.log10(Math.max(v / ref, 1e-12)));

  // ================================================================== A1. airborne versus ground platforms
  function diffDemo(root) {
    const W0 = 760, H0 = 400;
    const st = { f: 1.1e9, metric: "dop" };
    const PL = [ // name, speed m/s, antenna height m, kind
      ["Pedestrian handset", 1.5, 1.5, "g"], ["Car", 33, 1.5, "g"], ["High-speed train", 97, 4, "g"], ["Helicopter", 70, 300, "a"],
      ["Medium-altitude UAV", 60, 7000, "a"], ["Airliner (cruise)", 250, 11000, "a"], ["Fighter", 550, 10000, "a"], ["Surveillance aircraft", 200, 9000, "a"]];
    const MET = { dop: "Worst-case Doppler shift (two platforms closing)", tc: "Coherence time 0.423/fD", hz: "Line-of-sight reach (to a 10 m ground mast)", del: "One-way delay at that reach", loss: "Free-space path loss at that reach" };
    const c0 = selectCtrl("Carrier", [["120e6", "120 MHz (VHF air band)"], ["300e6", "300 MHz (UHF)"], ["1.1e9", "1.1 GHz (L-band)"], ["5e9", "5 GHz (C-band)"], ["15e9", "15 GHz (Ku-band)"]], v => { st.f = +v; upd(); }); c0.sel.value = "1.1e9";
    const c1 = selectCtrl("Quantity", Object.entries(MET).map(([k, v]) => [k, v]), v => { st.metric = v; upd(); });
    const { ctx, readout } = setup(root, W0, H0, [c0.row, c1.row],
      "The same physics, very different numbers. Bars on a logarithmic scale for typical ground and airborne platforms (green: ground, blue: airborne). Doppler assumes two such platforms closing head-on; reach is the radio horizon between the platform's antenna and a 10 m mast; delay and path loss are evaluated at that reach.");
    const R = { x: 170, y: 40, w: 560, h: 300 }, upd = throttled(draw);
    const val = (p, m) => {
      const fd = 2 * p[1] * st.f / C0, hz = horizonKm(p[2]) + horizonKm(10);
      return m === "dop" ? fd : m === "tc" ? 0.423 / fd : m === "hz" ? hz * 1e3 : m === "del" ? hz * 1e3 / C0 : fspl(hz, st.f);
    };
    const fmtV = (v, m) => m === "dop" ? fmtHz(v) : m === "tc" || m === "del" ? fmtT(v) : m === "hz" ? fmtL(v) : v.toFixed(0) + " dB";
    function draw() {
      const T = theme(), m = st.metric, vs = PL.map(p => val(p, m)), isDb = m === "loss";
      const lo = isDb ? Math.floor(Math.min(...vs) / 10) * 10 - 10 : Math.floor(Math.log10(Math.min(...vs))) , hi = isDb ? Math.ceil(Math.max(...vs) / 10) * 10 : Math.ceil(Math.log10(Math.max(...vs)));
      frame(ctx, T, W0, H0);
      title(ctx, T, MET[m] + " at " + fmtHz(st.f), R.x - 150, 26);
      const bh = R.h / PL.length;
      PL.forEach((p, i) => {
        const v = vs[i], x = isDb ? (v - lo) / (hi - lo) : (Math.log10(v) - lo) / (hi - lo), y = R.y + i * bh;
        label(ctx, T, p[0], R.x - 8, y + bh * 0.62, "right", T.fg);
        ctx.fillStyle = p[3] === "g" ? T.acc : T.E; ctx.globalAlpha = 0.85; roundRect(ctx, R.x, y + bh * 0.18, Math.max(3, x * R.w), bh * 0.64, 4); ctx.fill(); ctx.globalAlpha = 1;
        label(ctx, T, fmtV(v, m), R.x + Math.max(3, x * R.w) + 6, y + bh * 0.62, "left", T.fg, "600 10.5px Inter, sans-serif");
      });
      ctx.strokeStyle = T.border; ctx.beginPath(); ctx.moveTo(R.x, R.y); ctx.lineTo(R.x, R.y + R.h); ctx.stroke();
      label(ctx, T, isDb ? "linear dB scale" : "logarithmic scale", R.x + R.w, R.y + R.h + 18, "right", T.muted);
      const car = val(PL[1], "dop"), ftr = val(PL[6], "dop");
      readout.innerHTML = `At ${fmtHz(st.f)}, two fighters closing see <b>${fmtHz(ftr)}</b> of Doppler, about ${(ftr / car).toFixed(0)} times more than two cars; their channel stays coherent for only ${fmtT(0.423 / ftr)}. ` +
        `An airliner at cruise sees a 10 m mast out to <b>${fmtL(val(PL[5], "hz"))}</b>, whereas a handset's horizon is a few kilometres (and in practice buildings end the link much sooner). ` +
        `So airborne radios face much larger Doppler and delay, much longer line-of-sight ranges with free-space-like loss, and channels dominated by one strong path: design choices that suit a cellular handset (dense pilots, OFDM tuned to urban delay spread, short cells) do not carry over.`;
    }
    draw();
  }

  // ================================================================== A2. air-to-ground link budget with horizon
  function budgetDemo(root) {
    const W0 = 760, H0 = 400;
    const st = { f: 1.1e9, pt: 47, ga: 0, gg: 3, loss: 4, nf: 5, rb: 100e3, mod: "ncfsk", cg: 5, fade: 6, h: 6000, hg: 10 };
    const REQ = { ncfsk: [13.4, "non-coherent BFSK"], dpsk: [10.4, "DBPSK"], msk: [9.6, "coherent MSK / BPSK"], ccsk: [7.0, "32-ary orthogonal (non-coherent)"] };
    const c0 = selectCtrl("Carrier", [["120e6", "120 MHz"], ["300e6", "300 MHz"], ["1.1e9", "1.1 GHz"], ["5e9", "5 GHz"], ["15e9", "15 GHz"]], v => { st.f = +v; upd(); }); c0.sel.value = "1.1e9";
    const s0 = sl("Transmit power", 30, 53, 1, st.pt, v => v + " dBm (" + fmt(Math.pow(10, (v - 30) / 10), "W") + ")", v => { st.pt = v; upd(); });
    const s1 = sl("Aircraft antenna gain", -6, 6, 1, st.ga, v => v + " dBi", v => { st.ga = v; upd(); });
    const s2 = sl("Ground antenna gain", 0, 20, 1, st.gg, v => v + " dBi", v => { st.gg = v; upd(); });
    const s3 = sl("Cable, radome and airframe losses", 0, 10, 0.5, st.loss, v => v + " dB", v => { st.loss = v; upd(); });
    const s4 = sl("Receiver noise figure", 1, 10, 0.5, st.nf, v => v + " dB", v => { st.nf = v; upd(); });
    const c1 = selectCtrl("Data rate", [["2400", "2.4 kb/s"], ["31500", "31.5 kb/s"], ["100000", "100 kb/s"], ["1e6", "1 Mb/s"], ["1e7", "10 Mb/s"]], v => { st.rb = +v; upd(); }); c1.sel.value = "100000";
    const c2 = selectCtrl("Modulation (uncoded Eb/N0 for BER 10⁻⁵)", Object.entries(REQ).map(([k, v]) => [k, v[1] + " (" + v[0] + " dB)"]), v => { st.mod = v; upd(); });
    const s5 = sl("Coding gain", 0, 8, 0.5, st.cg, v => v + " dB", v => { st.cg = v; upd(); });
    const s6 = sl("Fade margin", 0, 20, 1, st.fade, v => v + " dB", v => { st.fade = v; upd(); });
    const s7 = sl("Aircraft altitude", 100, 15000, 100, st.h, v => (v / 1000).toFixed(1) + " km", v => { st.h = v; upd(); });
    const { ctx, readout } = setup(root, W0, H0, [c0.row, s0.row, s1.row, s2.row, s3.row, s4.row, c1.row, c2.row, s5.row, s6.row, s7.row],
      "Link margin against range for an aircraft talking to a ground station with a 10 m mast, assuming free-space propagation within line of sight. Margin = received Eb/N0 − (required Eb/N0 − coding gain) − fade margin. Beyond the radio horizon (red) the Earth blocks the path regardless of power.");
    const R = { x: 70, y: 40, w: 660, h: 280 }, upd = throttled(draw);
    function draw() {
      const T = theme(), hz = horizonKm(st.h) + horizonKm(st.hg), req = REQ[st.mod][0] - st.cg + st.fade;
      const marg = d => st.pt - 30 + st.ga + st.gg - st.loss - fspl(d, st.f) - (-204 + st.nf + 10 * Math.log10(st.rb)) - req;
      const xs = [], ys = []; for (let i = 0; i <= 300; i++) { const l = Math.log10(1) + 3 * i / 300; xs.push(l); ys.push(marg(Math.pow(10, l))); }
      let rmax = 0; for (let i = 0; i < xs.length; i++) if (ys[i] >= 0) rmax = Math.pow(10, xs[i]);
      const y1 = Math.ceil((ys[0] + 5) / 10) * 10, y0 = Math.min(-20, Math.floor((ys[ys.length - 1] - 5) / 10) * 10);
      frame(ctx, T, W0, H0);
      title(ctx, T, `Link margin, ${fmtBps(st.rb)} at ${fmtHz(st.f)}, aircraft at ${(st.h / 1000).toFixed(1)} km`, R.x, 26);
      logAx(ctx, T, R, 0, 3, y0, y1, "ground range (km)", "margin (dB)", { lx: e => ["1", "10", "100", "1000"][e] });
      const X = mapX(R, Math.log10(hz), 0, 3);
      ctx.fillStyle = T.dark ? "rgba(229,72,77,.14)" : "rgba(229,72,77,.10)"; if (X < R.x + R.w) ctx.fillRect(X, R.y, R.x + R.w - X, R.h);
      hline(ctx, R, mapY(R, 0, y0, y1), T.line, [4, 3]);
      plotLines(ctx, R, xs, [{ y: ys, c: T.E, w: 2.2 }], 0, 3, y0, y1);
      mark(ctx, T, R, X, BAD, "radio horizon " + hz.toFixed(0) + " km", 0);
      const lim = Math.min(rmax, hz), byPow = rmax < hz;
      readout.innerHTML = `Power-limited range (margin ≥ 0): <b>${rmax >= 1000 ? "> 1000 km" : rmax.toFixed(0) + " km"}</b>; radio horizon: <b>${hz.toFixed(0)} km</b>. ` +
        `The link closes to about <b>${lim.toFixed(0)} km</b>, limited by <b>${byPow ? "the power budget" : "the Earth's curvature"}</b>. ` +
        `Required Eb/N0 here: ${REQ[st.mod][0]} dB − ${st.cg} dB coding + ${st.fade} dB fade margin. ` +
        (byPow ? "Each factor of 10 in data rate costs 10 dB, i.e. about a factor of 3 in range: airborne links trade rate for reach." : "More power will not help: only altitude (or a relay or satellite) extends the reach.");
    }
    draw();
  }

  // ================================================================== A3. inside an airborne radio
  function interiorDemo(root) {
    const W0 = 760, H0 = 470;
    // id, label, x, y, w, h, zone, description
    const B = [
      ["ant", "Antennas (blade, top/bottom)", 14, 70, 110, 44, "rf", "Blade or conformal antennas on the fuselage, usually one on top and one underneath, connected by low-loss coax. Their patterns are shaped (and shadowed) by the airframe. Typical gain −5 to +3 dBi. Placement is a certification item: separation from other antennas sets co-site isolation."],
      ["lp", "Lightning / ESD protector", 14, 150, 110, 40, "rf", "A DC-grounded stub, gas tube or PIN-diode limiter where the coax enters. Antennas are lightning attachment points; DO-160 Sections 22–23 (indirect and direct effects) and MIL-STD-461 define the transients the unit must survive. Adds 0.1–0.5 dB of loss before the LNA."],
      ["dip", "Diplexer / harmonic filter", 140, 70, 120, 44, "rf", "Low-pass and band-pass filters that keep transmitter harmonics out of other aircraft bands (e.g. a UHF radio's 4th harmonic near 1 GHz) and keep strong co-site signals out of the receiver."],
      ["trs", "T/R switch", 140, 150, 120, 40, "rf", "Switches the antenna between PA and LNA (half duplex) in microseconds for TDMA and hopping waveforms; must survive full transmit power and recover quickly so the receiver is not blinded."],
      ["pa", "Power amplifier", 280, 70, 120, 44, "rf", "5 W to 100 W (Link 16 terminals up to about 200 W). Usually run near saturation for efficiency, which is why constant-envelope modulation is favoured. Major heat source: efficiency, cooling and derating dominate its design."],
      ["lna", "Preselector + LNA", 280, 150, 120, 40, "rf", "Tracking or switched preselector filters, then a low-noise amplifier (NF 1–3 dB). Must tolerate strong co-site signals from transmitters on the same airframe without compressing (high IP3, fast recovery)."],
      ["syn", "Synthesiser / LO", 420, 110, 110, 44, "rf", "Generates the carrier; for hoppers it must settle to a new frequency in microseconds (Link 16: a new frequency every 13 µs) with low phase noise. Its phase noise sets reciprocal mixing and transmit noise that falls into co-located receivers."],
      ["adc", "ADC / DAC (direct RF or IF sampling)", 420, 180, 110, 44, "dig", "Modern SDRs sample at IF or directly at RF. Converter dynamic range must cover weak distant signals next to strong nearby ones; clock jitter limits SNR at high frequencies."],
      ["fpga", "FPGA: DDC/DUC, filters, hop control", 550, 110, 190, 44, "dig", "Digital down/up-conversion, channel filtering, fast AGC, TDMA timing and hop sequencing. Deterministic timing at microsecond scale lives here, not in software."],
      ["dsp", "Modem / waveform processor (SDR)", 550, 180, 190, 44, "dig", "Synchronisation, Doppler correction, demodulation, decoding. Software-defined radios host several waveforms (SCA/FACE portability), each certified as a separate configuration item under DO-178C or military equivalents."],
      ["cry", "Crypto / TRANSEC (red-black boundary)", 550, 250, 190, 44, "red", "Separates plaintext (red) from ciphertext (black) domains. Generates hop patterns and keystreams (TRANSEC) and encrypts traffic (COMSEC). Physically and electrically isolated (TEMPEST), with zeroise on demand."],
      ["host", "Host interfaces: 1553B, ARINC 429, Ethernet/AFDX, audio", 550, 320, 190, 54, "red", "Connects to mission computers and cockpit: MIL-STD-1553B (1 Mb/s command/response bus), ARINC 429 (point-to-point, 100 or 12.5 kb/s), ARINC 664/AFDX or Ethernet, discretes and audio to the intercom."],
      ["bit", "Control, BIT and health monitoring", 300, 250, 230, 44, "dig", "Power-on, periodic and initiated built-in test; fault logging for maintenance (line-replaceable-unit isolation); reports status to the crew and the maintenance computer."],
      ["psu", "Power supply (28 V DC, MIL-STD-704 / DO-160 §16)", 14, 330, 260, 44, "pwr", "Converts aircraft 28 V DC (or 115 V 400 Hz AC) and rides through transients, dropouts (hold-up capacitors) and engine-start sags; filters conducted emissions."],
      ["cool", "Chassis and cooling (ATR / ARINC 600 or conduction-cooled)", 300, 320, 230, 54, "pwr", "Standard rack box (ATR/ARINC 600 sizes) with forced-air or conduction cooling to the airframe; sealed against humidity, sand, fluids; qualified for vibration, shock, altitude decompression and temperature (DO-160 / MIL-STD-810)."]];
    const ZC = { rf: "E", dig: "violet", red: "H", pwr: "amber" };
    let sel = "pa";
    const { canvas, ctx, readout } = setup(root, W0, H0, [],
      "A generic airborne radio (software-defined, half duplex) as a block diagram: RF front end (blue), digital and control (violet), red side / crypto and host interfaces (pink), power and mechanics (amber). Click any block to read what it does and what is specific to airborne use. Arrows: transmit path (top row, left to right towards the antenna) and receive path (second row).");
    const P = pointer(canvas, W0, H0);
    function draw() {
      const T = theme();
      frame(ctx, T, W0, H0);
      title(ctx, T, "Inside an airborne radio (click a block)", 14, 26);
      ctx.strokeStyle = T.border; ctx.setLineDash([5, 4]); roundRect(ctx, 6, 50, 748, 340, 10); ctx.stroke(); ctx.setLineDash([]);
      label(ctx, T, "line-replaceable unit (LRU)", 744, 64, "right", T.muted);
      // flows
      const ctr = id => { const b = B.find(q => q[0] === id); return [b[2] + b[4] / 2, b[3] + b[5] / 2, b]; };
      const link = (a, b, c) => { const [x0, y0, A] = ctr(a), [x1, y1, Bb] = ctr(b); const sx = x0 + Math.sign(x1 - x0) * A[4] / 2 * (Math.abs(y1 - y0) < 30 ? 1 : 0), sy = y0 + (Math.abs(y1 - y0) >= 30 ? Math.sign(y1 - y0) * A[5] / 2 : 0); const ex = x1 - Math.sign(x1 - x0) * Bb[4] / 2 * (Math.abs(y1 - y0) < 30 ? 1 : 0), ey = y1 - (Math.abs(y1 - y0) >= 30 ? Math.sign(y1 - y0) * Bb[5] / 2 : 0); arrow(ctx, sx, sy, ex, ey, c, 1.6); };
      ctx.globalAlpha = 0.8;
      link("fpga", "syn", T.muted); link("pa", "dip", T.H); link("dip", "ant", T.H); link("ant", "lp", T.E); link("lp", "trs", T.E); link("trs", "lna", T.E); link("lna", "adc", T.E); link("adc", "fpga", T.E); link("fpga", "dsp", T.violet); link("dsp", "cry", T.violet); link("cry", "host", T.H); link("syn", "pa", T.muted);
      ctx.globalAlpha = 1;
      B.forEach(b => {
        const c = T[ZC[b[6]]], on = b[0] === sel;
        ctx.fillStyle = c; ctx.globalAlpha = on ? 0.32 : 0.14; roundRect(ctx, b[2], b[3], b[4], b[5], 7); ctx.fill(); ctx.globalAlpha = 1;
        ctx.strokeStyle = c; ctx.lineWidth = on ? 2.4 : 1.2; roundRect(ctx, b[2], b[3], b[4], b[5], 7); ctx.stroke();
        const words = b[1].split(" "), lines = []; let cur = "";
        words.forEach(w => { if ((cur + " " + w).trim().length * 5.6 > b[4] - 10) { lines.push(cur.trim()); cur = w; } else cur += " " + w; }); lines.push(cur.trim());
        lines.forEach((l, i) => label(ctx, T, l, b[2] + b[4] / 2, b[3] + b[5] / 2 + 4 + (i - (lines.length - 1) / 2) * 12, "center", T.fg, (on ? "600 " : "") + "10px Inter, sans-serif"));
      });
      label(ctx, T, "TX →", 270, 62, "center", T.H, "600 10px Inter, sans-serif"); label(ctx, T, "← RX", 270, 205, "center", T.E, "600 10px Inter, sans-serif");
      const b = B.find(q => q[0] === sel);
      readout.innerHTML = `<b>${b[1]}.</b> ${b[7]}`;
    }
    canvas.addEventListener("click", ev => { const [x, y] = P(ev); const b = B.find(q => x >= q[2] && x <= q[2] + q[4] && y >= q[3] && y <= q[3] + q[5]); if (b) { sel = b[0]; draw(); } });
    draw();
  }

  // ================================================================== A4. receiver cascade (Friis) and sensitivity
  function cascadeDemo(root) {
    const W0 = 760, H0 = 380;
    const st = { cable: 3, lna: 1.5, glna: 20, filt: 2, mix: 10, adc: 25, bw: 25e3 };
    const s0 = sl("Cable + protector loss before the LNA", 0, 8, 0.5, st.cable, v => v + " dB", v => { st.cable = v; upd(); });
    const s1 = sl("LNA noise figure", 0.5, 5, 0.1, st.lna, v => v + " dB", v => { st.lna = v; upd(); });
    const s2 = sl("LNA gain", 6, 30, 1, st.glna, v => v + " dB", v => { st.glna = v; upd(); });
    const s3 = sl("Filter loss after the LNA", 0, 6, 0.5, st.filt, v => v + " dB", v => { st.filt = v; upd(); });
    const s4 = sl("Mixer / IF stage noise figure", 5, 15, 0.5, st.mix, v => v + " dB", v => { st.mix = v; upd(); });
    const s5 = sl("ADC equivalent noise figure", 15, 40, 1, st.adc, v => v + " dB", v => { st.adc = v; upd(); });
    const c0 = selectCtrl("Channel bandwidth", [["8330", "8.33 kHz (VHF voice)"], ["25000", "25 kHz"], ["3e6", "3 MHz (L-band data link)"], ["20e6", "20 MHz"]], v => { st.bw = +v; upd(); }); c0.sel.value = "25000";
    const { ctx, readout } = setup(root, W0, H0, [s0.row, s1.row, s2.row, s3.row, s4.row, s5.row, c0.row],
      "Friis cascade of a receiver chain: each bar is the system noise figure seen up to and including that stage. Losses ahead of the LNA add to the noise figure decibel for decibel; once the LNA has enough gain, later stages hardly matter. On an aircraft, long coax runs from a fuselage antenna to an avionics bay are exactly such losses.");
    const R = { x: 70, y: 40, w: 420, h: 270 }, upd = throttled(draw);
    function draw() {
      const T = theme();
      const stages = [["cable + protector", -st.cable, st.cable], ["LNA", st.glna, st.lna], ["filter", -st.filt, st.filt], ["mixer / IF (G = 10 dB)", 10, st.mix], ["ADC", 0, st.adc]];
      let F = 1, G = 1; const cum = [];
      stages.forEach(([n, g, nf]) => { F += (lin(nf) - 1) / G; G *= lin(g); cum.push(dB10(F)); });
      const nfs = cum[cum.length - 1], sens = -174 + nfs + 10 * Math.log10(st.bw);
      frame(ctx, T, W0, H0);
      title(ctx, T, "Cumulative noise figure along the receive chain", R.x, 26);
      const ym = Math.max(10, Math.ceil(Math.max(...cum) + 2));
      axes(ctx, T, R, -0.5, stages.length - 0.5, 0, ym, "", "system NF (dB)", { nx: stages.length - 1, fx: () => "", fy: v => +v.toFixed(0) });
      stages.forEach((s, i) => { const X = mapX(R, i, -0.5, stages.length - 0.5), Y = mapY(R, cum[i], 0, ym); ctx.fillStyle = i === 1 ? T.E : T.violet; ctx.globalAlpha = 0.8; ctx.fillRect(X - 26, Y, 52, R.y + R.h - Y); ctx.globalAlpha = 1; label(ctx, T, cum[i].toFixed(1) + " dB", X, Y - 5, "center", T.fg, "600 10.5px Inter, sans-serif"); label(ctx, T, s[0], X, R.y + R.h + 16, "center", T.muted, "9.5px Inter, sans-serif"); });
      // what-if: LNA at the antenna
      let F2 = 1, G2 = 1; [["LNA", st.glna, st.lna], ["cable", -st.cable, st.cable], ["filter", -st.filt, st.filt], ["mixer", 10, st.mix], ["ADC", 0, st.adc]].forEach(([n, g, nf]) => { F2 += (lin(nf) - 1) / G2; G2 *= lin(g); });
      const x2 = 530;
      title(ctx, T, "Sensitivity", x2, 60);
      [["System noise figure", nfs.toFixed(1) + " dB"], ["Noise floor kTBF", sens.toFixed(1) + " dBm"], ["Sensitivity for 10 dB SNR", (sens + 10).toFixed(1) + " dBm"], ["NF with the LNA at the antenna", dB10(F2).toFixed(1) + " dB"]].forEach(([a, b], i) => {
        label(ctx, T, a, x2, 90 + 38 * i, "left", T.muted); label(ctx, T, b, x2, 108 + 38 * i, "left", i === 3 ? T.acc : T.fg, "600 13px Inter, sans-serif");
      });
      readout.innerHTML = `System noise figure <b>${nfs.toFixed(1)} dB</b>, of which ${st.cable} dB is simply the loss in front of the LNA. Moving the LNA to the antenna (a mast-head or antenna-mounted preamplifier) would give ${dB10(F2).toFixed(1)} dB: ` +
        `${(nfs - dB10(F2)).toFixed(1)} dB of free link margin, worth ${(Math.pow(10, (nfs - dB10(F2)) / 20)).toFixed(2)}× the free-space range. ` +
        (st.glna < 12 ? "With so little LNA gain the mixer and ADC noise start to show: raise the gain (at the cost of linearity against co-site transmitters)." : "With enough LNA gain, the later stages barely matter; the remaining trade is gain versus linearity, because a strong co-located transmitter must not drive the LNA into compression.");
    }
    draw();
  }

  // ================================================================== A5. end-to-end model, stage by stage
  function e2eDemo(root) {
    const W0 = 760, H0 = 420;
    const STG = ["1. Message bits", "2. FEC + interleaving", "3. MSK baseband (I/Q)", "4. Frequency hopping", "5. Saturated power amplifier", "6. Air channel: Doppler, echo, noise", "7. Receiver: dehop, filter, Doppler removal", "8. Non-coherent detection", "9. De-interleave + decode"];
    const st = { stage: 2, snr: 10, fd: 0.02, echo: -10, hop: 1, seed: 1 };
    const c0 = selectCtrl("Stage", STG.map((s, i) => [String(i), s]), v => { st.stage = +v; upd(); }); c0.sel.value = "2";
    const s0 = sl("SNR per bit after despreading (Eb/N0)", -2, 16, 0.5, st.snr, v => v + " dB", v => { st.snr = v; upd(); });
    const s1 = sl("Doppler shift (fraction of bit rate)", 0, 0.2, 0.005, st.fd, v => v.toFixed(3) + " Rb", v => { st.fd = v; upd(); });
    const s2 = sl("Ground-reflection echo level", -30, -1, 1, st.echo, v => v + " dB", v => { st.echo = v; upd(); });
    const c1 = selectCtrl("Hopping", [["1", "on (8 frequencies)"], ["0", "off"]], v => { st.hop = +v; upd(); });
    const { ctx, readout } = setup(root, W0, H0, [c0.row, s0.row, s1.row, s2.row, c1.row],
      "One message followed through a simplified airborne link: rate-1/2 repetition code with a block interleaver, MSK at 8 samples per bit, hopping over 8 frequencies, a saturating PA, an air channel with Doppler, a delayed ground reflection and noise, then dehopping, Doppler removal from a preamble estimate, one-bit differential (non-coherent) detection and decoding. The receiver is deliberately simple (no matched filter), so it needs about 3 dB more than an optimal one. Left: the signal in time; right: its spectrum.");
    const R1 = { x: 60, y: 44, w: 320, h: 260 }, R2 = { x: 430, y: 44, w: 300, h: 260 }, upd = throttled(draw);
    const NB = 256, SPS = 8;
    function sim() {
      const r = rng(st.seed * 31 + 7), msg = Array.from({ length: NB / 2 }, () => r() < 0.5 ? 1 : 0);
      const cod = []; msg.forEach(b => { cod.push(b, b); });
      const rows = 16, cols = NB / rows, il = new Array(NB); for (let i = 0; i < NB; i++) { const rr = i % rows, cc = Math.floor(i / rows); il[i] = cod[rr * cols + cc]; }
      const pre = Array.from({ length: 32 }, (_, i) => i % 2), bits = pre.concat(il);
      // differential precoding so that 1-bit differential detection recovers bits: MSK phase step +-pi/2, detector looks at sign of Im(r[n]r*[n-sps])
      const [bre, bim] = cpfsk(bits, SPS, 0.5, 0), N = bre.length;
      const hopF = [-0.42, -0.3, -0.18, -0.06, 0.06, 0.18, 0.3, 0.42], hopLen = 36 * SPS, hops = [];
      const hre = new Float64Array(N), him = new Float64Array(N);
      for (let i = 0; i < N; i++) { const k = Math.floor(i / hopLen); if (!hops[k]) hops[k] = st.hop ? hopF[Math.floor(r() * 8)] : 0; const ph = TAU * hops[k] * i; const c = Math.cos(ph), s = Math.sin(ph); hre[i] = bre[i] * c - bim[i] * s; him[i] = bre[i] * s + bim[i] * c; }
      const [pre5, pim5] = rapp(hre, him, 0, 2);
      // channel: Doppler (fraction of bit rate -> per sample fd/SPS), echo delayed 3 samples, AWGN with Es/N0 per sample from Eb/N0
      const a = Math.pow(10, st.echo / 20), fdS = st.fd / SPS, sg = Math.sqrt(SPS / (2 * lin(st.snr))), cre = new Float64Array(N), cim = new Float64Array(N);
      for (let i = 0; i < N; i++) { const j = Math.max(0, i - 3), xr = pre5[i] + a * (pre5[j] * Math.cos(2.2) - pim5[j] * Math.sin(2.2)), xi = pim5[i] + a * (pre5[j] * Math.sin(2.2) + pim5[j] * Math.cos(2.2)); const ph = TAU * fdS * i, c = Math.cos(ph), s = Math.sin(ph); cre[i] = xr * c - xi * s + sg * gauss(r); cim[i] = xr * s + xi * c + sg * gauss(r); }
      // receiver: dehop, low-pass (moving average over 4 samples), Doppler estimate from preamble (average phase advance), removal
      const dre = new Float64Array(N), dim = new Float64Array(N);
      for (let i = 0; i < N; i++) { const ph = -TAU * hops[Math.floor(i / hopLen)] * i, c = Math.cos(ph), s = Math.sin(ph); dre[i] = cre[i] * c - cim[i] * s; dim[i] = cre[i] * s + cim[i] * c; }
      const fre = new Float64Array(N), fim = new Float64Array(N); for (let i = 0; i < N; i++) { let ar = 0, ai = 0; for (let k = 0; k < 4; k++) { const j = Math.max(0, i - k); ar += dre[j]; ai += dim[j]; } fre[i] = ar / 4; fim[i] = ai / 4; }
      // preamble alternates 0101: MSK phase goes +pi/2,-pi/2,... -> estimate Doppler from 2-bit lag product (net phase 0 + 2*pi*fd*2*SPS)
      let er = 0, ei = 0; for (let i = 2 * SPS; i < 32 * SPS; i++) { const xr = fre[i], xi = fim[i], yr = fre[i - 2 * SPS], yi = -fim[i - 2 * SPS]; er += xr * yr - xi * yi; ei += xr * yi + xi * yr; }
      const fest = Math.atan2(ei, er) / (TAU * 2 * SPS);
      for (let i = 0; i < N; i++) { const ph = -TAU * fest * i, c = Math.cos(ph), s = Math.sin(ph), x = fre[i], y = fim[i]; fre[i] = x * c - y * s; fim[i] = x * s + y * c; }
      // 1-bit differential detection at symbol ends
      const dec = [], stat = [];
      for (let m = 0; m < bits.length; m++) { const i = (m + 1) * SPS - 1, j = i - SPS; const v = j >= 0 ? fim[i] * fre[j] - fre[i] * fim[j] : 0; stat.push(v); dec.push(v > 0 ? 1 : 0); }
      const rawD = dec.slice(32), rawErr = rawD.reduce((s, b, i) => s + (b !== il[i]), 0);
      const deil = new Array(NB), soft = new Array(NB); for (let i = 0; i < NB; i++) { const rr = i % rows, cc = Math.floor(i / rows); deil[rr * cols + cc] = rawD[i]; soft[rr * cols + cc] = stat[32 + i]; }
      const out = msg.map((_, k) => (soft[2 * k] + soft[2 * k + 1]) > 0 ? 1 : 0), outErr = out.reduce((s, b, i) => s + (b !== msg[i]), 0);
      return { msg, cod, il, bits, bre, bim, hre, him, pre5, pim5, cre, cim, fre, fim, stat, rawErr, outErr, out, fest, N };
    }
    function draw() {
      const T = theme(), S = sim(), k = st.stage;
      frame(ctx, T, W0, H0);
      title(ctx, T, STG[k], R1.x, 26);
      const bars = (arr, cmp, n) => { const m = Math.min(arr.length, n), w = R1.w / m; ctx.strokeStyle = T.border; ctx.strokeRect(R1.x, R1.y, R1.w, R1.h); for (let i = 0; i < m; i++) { ctx.fillStyle = cmp && cmp[i] !== undefined && cmp[i] !== arr[i] ? BAD : arr[i] ? T.E : T.line; ctx.fillRect(R1.x + i * w + 0.5, R1.y + R1.h / 2 - (arr[i] ? 50 : -50 + 0) * 0 - 50, Math.max(1, w - 1), arr[i] ? 50 : 18); } };
      const wave = (re, im, n0, n) => { const xs = [], a = [], b = []; for (let i = n0; i < n0 + n; i++) { xs.push(i - n0); a.push(re[i]); b.push(im[i]); } const ym = Math.max(1.6, ...a.map(Math.abs), ...b.map(Math.abs)) * 1.05; axes(ctx, T, R1, 0, n, -ym, ym, "samples (8 per bit)", "amplitude", { fy: v => +v.toFixed(1) }); plotLines(ctx, R1, xs, [{ y: a, c: T.E, w: 1.4 }, { y: b, c: T.H, w: 1.4 }], 0, n, -ym, ym); legend(ctx, T, R1.x + 8, R1.y + 14, [[T.E, "I", "line"], [T.H, "Q", "line"]]); };
      const spc = (re, im, note) => { const K = 256, P = psd(re, im, K), mx = Math.max(...P), ys = dbArr(P, mx), xs = Array.from({ length: K }, (_, i) => (i - K / 2) / K * SPS); title(ctx, T, "Spectrum" + (note ? " (" + note + ")" : ""), R2.x, 26); axes(ctx, T, R2, -SPS / 2, SPS / 2, -60, 3, "frequency / bit rate", "PSD (dB)", { fy: v => +v.toFixed(0) }); plotLines(ctx, R2, xs, [{ y: ys, c: T.violet, w: 1.5 }], -SPS / 2, SPS / 2, -60, 3); };
      let txt = "";
      if (k === 0) { bars(S.msg, null, 128); txt = "128 message bits from the mission computer (in a real data link, a formatted message such as a J-series track report, first encrypted). Airborne messages are short, periodic and time-critical: latency and update rate matter more than throughput."; title(ctx, T, "(no RF yet)", R2.x, 26); }
      else if (k === 1) { bars(S.il, null, 256); txt = "Each bit is repeated (a stand-in for a real FEC code) and the 256 coded bits are written into a 16 × 16 block row by row and read out column by column. A burst of lost bits, from a hop that lands on a jammer or an antenna shadowed during a turn, is spread over many codewords after de-interleaving."; title(ctx, T, "(no RF yet)", R2.x, 26); }
      else if (k === 2) { wave(S.bre, S.bim, 0, 160); spc(S.bre, S.bim, "MSK"); txt = "MSK: continuous phase, constant envelope, the phase moving ±90° per bit. A 32-bit 0101… preamble is prepended for synchronisation. Main lobe ±0.75 Rb, sidelobes falling fast: a compact spectrum that a saturated amplifier cannot distort."; }
      else if (k === 3) { wave(S.hre, S.him, 0, 400); spc(S.hre, S.him, "averaged over all hops"); txt = st.hop ? "Every 36 bits the carrier jumps to one of 8 frequencies. The instantaneous signal is still narrow, but averaged over the burst it covers the whole hop band: a jammer or an interceptor must cover all of it. The hop pattern comes from the TRANSEC key." : "Hopping off: the signal stays at one frequency."; }
      else if (k === 4) { const env = []; for (let i = 0; i < 400; i++) env.push(Math.hypot(S.pre5[i], S.pim5[i])); const xs = env.map((_, i) => i); axes(ctx, T, R1, 0, 400, 0, 1.5, "samples", "envelope |s|", { fy: v => +v.toFixed(1) }); plotLines(ctx, R1, xs, [{ y: env, c: T.amber, w: 2 }], 0, 400, 0, 1.5); spc(S.pre5, S.pim5, "after the PA"); txt = "The power amplifier runs in saturation for efficiency (heat is a first-class constraint in an avionics bay). Because MSK has a constant envelope, saturation leaves it untouched: the envelope is flat and the spectrum is unchanged. A filtered QPSK or OFDM signal would grow sidelobes here (see the spectra post)."; }
      else if (k === 5) { wave(S.cre, S.cim, 0, 160); spc(S.cre, S.cim, "received"); txt = `Line of sight plus a ground reflection ${st.echo} dB down and 3 samples late, a Doppler shift of ${st.fd.toFixed(3)} × bit rate (the phase now rotates ${(360 * st.fd).toFixed(0)}° per bit), and thermal noise at Eb/N0 = ${st.snr} dB. The spectrum is shifted by the Doppler and sits on a noise floor.`; }
      else if (k === 6) { wave(S.fre, S.fim, 0, 160); spc(S.fre, S.fim, "after dehop and filter"); txt = `The receiver, synchronised to network time, applies the same hop pattern in reverse, filters to the signal band, estimates the Doppler from the preamble (estimate ${(S.fest * SPS).toFixed(3)} × Rb, true ${st.fd.toFixed(3)}) and removes it. Ground receivers rarely need such a wide Doppler pull-in.`; }
      else if (k === 7) { const xs = S.stat.map((_, i) => i), ym = Math.max(...S.stat.map(Math.abs)) * 1.05; axes(ctx, T, R1, 0, S.stat.length, -ym, ym, "bit index", "detector output", { fy: v => +v.toFixed(1) }); S.stat.forEach((v, i) => { const tx = S.bits[i]; ctx.fillStyle = (v > 0) === !!tx ? T.acc : BAD; ctx.fillRect(mapX(R1, i, 0, S.stat.length) - 1, mapY(R1, v, -ym, ym) - 1, 3, 3); }); hline(ctx, R1, mapY(R1, 0, -ym, ym), T.line); spc(S.fre, S.fim, "detector input"); txt = `One-bit differential detection compares the phase at the end of each bit with that one bit earlier: no carrier phase reference is needed, only a roughly removed Doppler. Raw bit errors: <b>${S.rawErr} / 256</b> (red dots).`; }
      else { bars(S.out, S.msg, 128); spc(S.fre, S.fim, "detector input"); txt = `After de-interleaving and soft combining of the two copies of each bit: <b>${S.outErr} errors in 128 message bits</b> (red bars), from ${S.rawErr} raw errors in 256 coded bits. Then decryption and message validation before the picture is updated.`; }
      readout.innerHTML = txt + ` <span style="opacity:.7">Raw errors ${S.rawErr}/256, decoded ${S.outErr}/128.</span>`;
    }
    const b = button("New message and noise", () => { st.seed++; upd(); }); root.querySelector(".nf-controls").append(b);
    draw();
  }

  // ================================================================== A6. coherent versus non-coherent detection
  function ncDemo(root) {
    const W0 = 760, H0 = 400;
    const st = { phi: 0, dfT: 0, show: "all" };
    const s0 = sl("Residual carrier phase error (coherent receivers), RMS", 0, 40, 1, st.phi, v => v + "°", v => { st.phi = v; upd(); });
    const s1 = sl("Residual frequency offset × symbol time (differential receivers)", 0, 0.12, 0.005, st.dfT, v => v.toFixed(3), v => { st.dfT = v; upd(); });
    const { ctx, readout } = setup(root, W0, H0, [s0.row, s1.row],
      "Bit error rate against Eb/N0 in white noise. Coherent detection (BPSK, MSK) is best when the receiver has a perfect phase reference; every bit of phase error costs. Differential (DBPSK) and non-coherent (FSK, M-ary orthogonal) detection need no phase reference: they lose 1 to 4 dB in ideal conditions but degrade gracefully when the phase is moving. Larger M (orthogonal signalling, like Link 16's 32-ary CCSK) more than recovers the loss.");
    const R = { x: 70, y: 40, w: 500, h: 290 }, upd = throttled(draw);
    const binom = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return r; };
    const mfsk = (M, g) => { const k = Math.log2(M); let ps = 0; for (let j = 1; j < M; j++) ps += Math.pow(-1, j + 1) * binom(M - 1, j) / (j + 1) * Math.exp(-j / (j + 1) * k * g); return Math.max(ps * (M / 2) / (M - 1), 1e-15); };
    const cohPhi = (g, s) => { if (s <= 0) return Qf(Math.sqrt(2 * g)); let a = 0, w = 0; for (let i = -40; i <= 40; i++) { const p = i / 10 * s, wt = Math.exp(-((i / 10) ** 2) / 2); a += wt * Qf(Math.sqrt(2 * g) * Math.cos(p)); w += wt; } return a / w; };
    let mcKey = "", mc = null;
    const dpsk = (g, th) => {
      if (th <= 0) return 0.5 * Math.exp(-g);
      if (mcKey !== String(th)) { // Monte Carlo of differential detection with a phase rotation th between consecutive symbols
        mcKey = String(th); mc = []; const r = rng(91);
        for (let e = 0; e <= 20.001; e += 0.5) { const gg = lin(e), s = Math.sqrt(0.5 / gg), n = 40000; let err = 0, pr = 1 + s * gauss(r), pi = s * gauss(r), ph = 0, prev = 1;
          for (let k = 0; k < n; k++) { const b = Math.random() < 0.5 ? 1 : -1, sym = prev * b; ph += th; const cr = sym * Math.cos(ph) + s * gauss(r), ci = sym * Math.sin(ph) + s * gauss(r); const z = cr * pr + ci * pi; if ((z > 0 ? 1 : -1) !== b) err++; pr = cr; pi = ci; prev = sym; }
          mc.push(err >= 20 ? err / n : Math.max(1e-9, 0.5 * Math.exp(-gg * Math.cos(th) ** 2))); } // too few errors to count: high-SNR approximation
      }
      const e = 10 * Math.log10(g), i = Math.min(mc.length - 2, Math.max(0, Math.floor(e / 0.5))), u = (e - i * 0.5) / 0.5;
      return Math.pow(10, Math.log10(mc[i]) * (1 - u) + Math.log10(mc[i + 1]) * u);
    };
    function draw() {
      const T = theme(), xs = []; for (let e = 0; e <= 20; e += 0.1) xs.push(e);
      const g = e => lin(e), phi = st.phi * Math.PI / 180, th = TAU * st.dfT;
      const curves = [
        ["coherent BPSK / MSK" + (st.phi ? ` (${st.phi}° RMS phase error)` : ""), e => cohPhi(g(e), phi), T.E, []],
        ["differential DBPSK" + (st.dfT ? ` (offset ${st.dfT.toFixed(3)}/T)` : ""), e => dpsk(g(e), th), T.amber, []],
        ["non-coherent binary FSK", e => 0.5 * Math.exp(-g(e) / 2), T.H, []],
        ["non-coherent 8-ary FSK", e => mfsk(8, g(e)), T.violet, [5, 3]],
        ["non-coherent 32-ary orthogonal", e => mfsk(32, g(e)), T.acc, [5, 3]]];
      if (st.phi || st.dfT) curves.push(["ideal coherent (reference)", e => Qf(Math.sqrt(2 * g(e))), T.line, [2, 3]]);
      frame(ctx, T, W0, H0);
      title(ctx, T, "Bit error rate: coherent, differential and non-coherent detection", R.x, 26);
      axes(ctx, T, R, 0, 20, -6, 0, "Eb/N0 (dB)", "BER", { nx: 4, ny: 6, fy: v => v === 0 ? "1" : "1e" + Math.round(v) });
      plotLines(ctx, R, xs, curves.map(c => ({ y: xs.map(e => Math.log10(Math.max(c[1](e), 1e-9))), c: c[2], w: 2, dash: c[3] })), 0, 20, -6, 0);
      legend(ctx, T, R.x + R.w + 12, R.y + 14, curves.map(c => [c[2], c[0].replace(/ \(.*\)/, "").replace("non-coherent ", "").replace("coherent ", "").replace("differential ", "").replace("ideal ", "ideal "), "line"]));
      const need = f => { for (const e of xs) if (f(e) <= 1e-5) return e; return Infinity; };
      readout.innerHTML = "Eb/N0 for a BER of 10⁻⁵: " + curves.map(c => `${c[0]}: <b>${isFinite(need(c[1])) ? need(c[1]).toFixed(1) + " dB" : "never"}</b>`).join("; ") + ". " +
        (st.phi >= 20 ? "With large phase jitter the coherent receiver hits an error floor: a fast-moving, manoeuvring platform makes a clean phase reference expensive (dense pilots, narrow loops that cannot follow Doppler rate). " : "") +
        (st.dfT >= 0.06 ? "A residual frequency offset rotates the reference used by the differential detector; airborne receivers therefore remove most of the Doppler first and keep symbols short. " : "") +
        "This is the airborne trade: accept 1 to 3 dB in ideal conditions in exchange for robustness to Doppler, phase noise and short bursts, and buy the dB back with M-ary orthogonal signalling and coding.";
    }
    draw();
  }

  // ================================================================== A7. spectra of airborne modulations and PA saturation
  function specDemo(root) {
    const W0 = 760, H0 = 400;
    const MODS = { msk: "MSK", gmsk3: "GMSK, BT = 0.3", gmsk5: "GMSK, BT = 0.5", cpfsk6: "binary CPFSK, h = 0.6 (UAT-like)", bpsk: "BPSK, rectangular pulses", qpsk: "QPSK, root-raised-cosine α = 0.35", d8psk: "D8PSK, RRC α = 0.6 (VDL Mode 2-like)", oqpsk: "OQPSK, root-raised-cosine α = 0.35" };
    const st = { a: "msk", b: "qpsk", bo: 2, seed: 1 };
    const c0 = selectCtrl("Modulation A", Object.entries(MODS), v => { st.a = v; upd(); });
    const c1 = selectCtrl("Modulation B", Object.entries(MODS), v => { st.b = v; upd(); }); c1.sel.value = "qpsk";
    const s0 = sl("Power amplifier input back-off from saturation", -3, 12, 0.5, st.bo, v => v + " dB", v => { st.bo = v; upd(); });
    const { ctx, readout } = setup(root, W0, H0, [c0.row, c1.row, s0.row],
      "Simulated power spectral densities (Welch, 1024 random bits, 8 samples per bit) after a solid-state power amplifier (Rapp model, smoothness 2). Frequency is in units of the bit rate; each curve is normalised to its own peak. Small back-off means high efficiency but a nonlinear amplifier: constant-envelope signals do not care, filtered linear modulations grow sidelobes that spill into neighbouring channels.");
    const R = { x: 70, y: 40, w: 660, h: 280 }, upd = throttled(draw);
    function gen(k, r) {
      const nb = 1024, bits = Array.from({ length: nb }, () => r() < 0.5 ? 1 : 0), sps = 8;
      if (k === "msk") return cpfsk(bits, sps, 0.5, 0);
      if (k === "gmsk3") return cpfsk(bits, sps, 0.5, 0.3);
      if (k === "gmsk5") return cpfsk(bits, sps, 0.5, 0.5);
      if (k === "cpfsk6") return cpfsk(bits, sps, 0.6, 0);
      if (k === "bpsk") { const re = new Float64Array(nb * sps), im = new Float64Array(nb * sps); for (let i = 0; i < nb * sps; i++) re[i] = bits[Math.floor(i / sps)] ? 1 : -1; return [re, im]; }
      if (k === "qpsk" || k === "oqpsk") { const n = nb / 2, sy = []; for (let m = 0; m < n; m++) sy.push([bits[2 * m] ? 1 : -1, bits[2 * m + 1] ? 1 : -1]); const [re, im] = rrcMod(sy, 2 * sps, 0.35); if (k === "oqpsk") { const sh = sps, im2 = new Float64Array(im.length); for (let i = 0; i < im.length; i++) im2[i] = im[(i - sh + im.length) % im.length]; return [re, im2]; } return [re, im]; }
      // D8PSK: 3 bits per symbol, differential phase
      const n = Math.floor(nb / 3), sy = []; let ph = 0; for (let m = 0; m < n; m++) { ph += Math.PI / 4 * (bits[3 * m] * 4 + bits[3 * m + 1] * 2 + bits[3 * m + 2]); sy.push([Math.cos(ph), Math.sin(ph)]); }
      return rrcMod(sy, 3 * sps, 0.6);
    }
    function metrics(re, im, P) {
      const K = P.length, tot = P.reduce((s, v) => s + v, 0); let c = 0, lo = 0, hi = K - 1; const srt = P.map((v, i) => [v, i]);
      // 99 % occupied bandwidth (symmetric integration from the centre outward)
      let acc = P[K / 2], w = 0; while (acc < 0.99 * tot && w < K / 2 - 1) { w++; acc += P[K / 2 + w] + P[K / 2 - w]; }
      let out = 0; for (let k = 0; k < K; k++) { const f = (k - K / 2) / K * 8; if (Math.abs(f) > 1.5) out += P[k]; }
      let pk = 0, mean = 0; for (let i = 0; i < re.length; i++) { const p = re[i] * re[i] + im[i] * im[i]; pk = Math.max(pk, p); mean += p; } mean /= re.length;
      return { obw: 2 * w / K * 8, acp: dB10(out / tot), papr: dB10(pk / mean) };
    }
    function draw() {
      const T = theme(), K = 512, out = [];
      [st.a, st.b].forEach((k, j) => { const r = rng(st.seed * 11 + j), [re, im] = gen(k, r), papr = metrics(re, im, [1]).papr, [ar, ai] = rapp(re, im, st.bo, 2), P = psd(ar, ai, K), mx = Math.max(...P); out.push({ k, ys: dbArr(P, mx), m: metrics(ar, ai, P), papr }); });
      const xs = Array.from({ length: K }, (_, i) => (i - K / 2) / K * 8);
      frame(ctx, T, W0, H0);
      title(ctx, T, `Spectra after the power amplifier (back-off ${st.bo} dB)`, R.x, 26);
      axes(ctx, T, R, -4, 4, -70, 3, "frequency offset / bit rate", "PSD (dB)", { fy: v => +v.toFixed(0) });
      [-1.5, 1.5].forEach(f => vline(ctx, R, mapX(R, f, -4, 4), T.line, [3, 4]));
      label(ctx, T, "adjacent-channel region", mapX(R, 2.75, -4, 4), R.y + 14, "center", T.muted);
      plotLines(ctx, R, xs, [{ y: out[0].ys, c: T.E, w: 1.8 }, { y: out[1].ys, c: T.H, w: 1.8 }], -4, 4, -70, 3);
      legend(ctx, T, R.x + 10, R.y + 14, [[T.E, "A: " + MODS[st.a], "line"], [T.H, "B: " + MODS[st.b], "line"]]);
      const d = o => `${MODS[o.k]}: peak-to-average ${o.papr.toFixed(1)} dB before the PA, 99 % bandwidth <b>${o.m.obw.toFixed(2)} Rb</b>, power beyond ±1.5 Rb <b>${o.m.acp.toFixed(1)} dB</b>`;
      readout.innerHTML = d(out[0]) + ". " + d(out[1]) + ". " +
        (st.bo <= 2 ? "Near saturation the linear modulations' sidelobes regrow (spectral regrowth), raising adjacent-channel interference; backing off restores the spectrum but wastes PA efficiency, which on an aircraft means more heat and more prime power. Constant-envelope CPM keeps its shape at any drive level." : "With generous back-off even linear modulations stay clean, at the cost of efficiency.");
    }
    const b = button("New random bits", () => { st.seed++; upd(); }); root.querySelector(".nf-controls").append(b);
    draw();
  }

  // ================================================================== A8. burst synchronisation: frequency from the preamble
  function syncDemo(root) {
    const W0 = 760, H0 = 400;
    const st = { L: 64, snr: 5, df: 0.13, pad: 8, seed: 1 };
    const s0 = sl("Preamble length", 8, 256, 8, st.L, v => v + " symbols", v => { st.L = v; upd(); });
    const s1 = sl("SNR per symbol", -10, 20, 1, st.snr, v => v + " dB", v => { st.snr = v; upd(); });
    const s2 = sl("True frequency offset (Doppler + oscillator)", -0.45, 0.45, 0.005, st.df, v => v.toFixed(3) + " × symbol rate", v => { st.df = v; upd(); });
    const c0 = selectCtrl("FFT zero-padding", [["1", "×1"], ["4", "×4"], ["8", "×8"], ["32", "×32"]], v => { st.pad = +v; upd(); }); c0.sel.value = "8";
    const { ctx, readout } = setup(root, W0, H0, [s0.row, s1.row, s2.row, c0.row],
      "Each burst starts with a known preamble. After removing the known modulation, what remains is a tone at the frequency offset; an FFT of it finds the offset over the full ±0.5 symbol-rate range in one shot, no loop pull-in needed. Left: one periodogram (truth in red). Right: RMS estimation error against SNR over 300 bursts, compared with the Cramér–Rao bound; below a threshold SNR, outliers (picking a noise peak) take over.");
    const R1 = { x: 60, y: 44, w: 320, h: 270 }, R2 = { x: 440, y: 44, w: 290, h: 270 }, upd = throttled(draw);
    function est(L, snr, df, pad, r) {
      const sg = Math.sqrt(0.5 / lin(snr)), K = 1 << Math.ceil(Math.log2(L * pad)), re = new Float64Array(K), im = new Float64Array(K);
      for (let n = 0; n < L; n++) { re[n] = Math.cos(TAU * df * n) + sg * gauss(r); im[n] = Math.sin(TAU * df * n) + sg * gauss(r); }
      NFC.fft(re, im); let bk = 0, bv = -1; const P = new Float64Array(K);
      for (let k = 0; k < K; k++) { P[k] = re[k] * re[k] + im[k] * im[k]; if (P[k] > bv) { bv = P[k]; bk = k; } }
      let f = bk / K; if (f >= 0.5) f -= 1; return { f, P, K };
    }
    function draw() {
      const T = theme(), r = rng(st.seed * 13 + st.L), one = est(st.L, st.snr, st.df, st.pad, r);
      frame(ctx, T, W0, H0);
      title(ctx, T, "Periodogram of the de-modulated preamble", R1.x, 26);
      const K = one.K, xs = [], ys = [], mx = Math.max(...one.P); for (let k = 0; k < K; k++) { let f = k / K; if (f >= 0.5) f -= 1; xs.push(f); ys.push(dB10(one.P[k] / mx)); }
      const ord = xs.map((x, i) => [x, ys[i]]).sort((a, b) => a[0] - b[0]);
      axes(ctx, T, R1, -0.5, 0.5, -40, 2, "frequency / symbol rate", "power (dB)", { fy: v => +v.toFixed(0) });
      plotLines(ctx, R1, ord.map(p => p[0]), [{ y: ord.map(p => p[1]), c: T.E, w: 1.4 }], -0.5, 0.5, -40, 2);
      mark(ctx, T, R1, mapX(R1, st.df, -0.5, 0.5), BAD, "truth", 0); mark(ctx, T, R1, mapX(R1, one.f, -0.5, 0.5), T.acc, "estimate", 1, [2, 3]);
      // RMS error curve
      const snrs = [], rm = [], crb = []; const rr = rng(77 + st.L * 3 + st.pad);
      for (let s = -10; s <= 20; s += 2) { let e2 = 0; const n = 300; for (let t = 0; t < n; t++) { const d = (rr() - 0.5) * 0.8, e = est(st.L, s, d, st.pad, rr).f - d; const w = ((e + 0.5) % 1 + 1) % 1 - 0.5; e2 += w * w; } snrs.push(s); rm.push(Math.log10(Math.sqrt(e2 / n))); crb.push(Math.log10(Math.sqrt(6 / (TAU * TAU * lin(s) * st.L * (st.L * st.L - 1))))); }
      title(ctx, T, "RMS frequency error (fraction of symbol rate)", R2.x, 26);
      axes(ctx, T, R2, -10, 20, -5, 0, "SNR per symbol (dB)", "RMS error", { nx: 3, ny: 5, fy: v => "1e" + Math.round(v), ylOff: 36 });
      plotLines(ctx, R2, snrs, [{ y: rm, c: T.E, w: 2 }, { y: crb, c: T.line, w: 1.4, dash: [4, 3] }], -10, 20, -5, 0);
      mark(ctx, T, R2, mapX(R2, st.snr, -10, 20), T.amber, "now", 0);
      legend(ctx, T, R2.x + 8, R2.y + R2.h - 22, [[T.E, "FFT estimator", "line"], [T.line, "Cramér–Rao bound", "line"]]);
      const err = one.f - st.df;
      readout.innerHTML = `Estimate ${one.f.toFixed(4)} vs truth ${st.df.toFixed(4)} (error ${(err).toExponential(1)} × symbol rate). ` +
        `A ${st.L}-symbol preamble gives an FFT bin of 1/${st.L} = ${(1 / st.L).toFixed(4)}; zero-padding ×${st.pad} interpolates the peak towards the Cramér–Rao bound, which falls as L⁻³ᐟ²: doubling the preamble improves accuracy by 2.8×. ` +
        `With finite zero-padding the estimate is quantised to 1/(L × padding), the flat floor at high SNR; more padding or interpolating between the bins around the peak removes it. Below a threshold SNR (lower for longer preambles) the largest bin is sometimes a noise peak and the error jumps to the whole range. A burst-mode airborne receiver trades preamble length (overhead) against acquisition range and reliability; with ±0.45 symbol-rate pull-in, a 1 Msym/s link tolerates ±450 kHz of Doppler plus oscillator error.`;
    }
    const b = button("New burst", () => { st.seed++; upd(); }); root.querySelector(".nf-controls").append(b);
    draw();
  }

  // ================================================================== A9. aeronautical channel by flight phase (after Haas)
  function chanDemo(root) {
    const W0 = 760, H0 = 400;
    const PH = { park: ["Parked at the gate", -99, 5.5, 360, 7e-6], taxi: ["Taxiing", 6.9, 15, 360, 0.7e-6], arr: ["Take-off / arrival", 15, 120, 180, 7e-6], enr: ["En route (air to ground)", 15, 250, 3.5, 66e-6], a2a: ["En route (air to air)", 15, 500, 3.5, 66e-6] };
    const st = { ph: "enr", f: 1.1e9, seed: 1 };
    const c0 = selectCtrl("Flight phase", Object.entries(PH).map(([k, v]) => [k, v[0]]), v => { st.ph = v; upd(); }); c0.sel.value = "enr";
    const c1 = selectCtrl("Carrier", [["120e6", "120 MHz (VHF)"], ["1.1e9", "1.1 GHz (L-band)"], ["5e9", "5 GHz (C-band)"]], v => { st.f = +v; upd(); }); c1.sel.value = "1.1e9";
    const { ctx, readout } = setup(root, W0, H0, [c0.row, c1.row],
      "Simulated narrowband channel gain for each flight phase, with parameters after Haas (2002): Rice factor K (direct versus scattered power), speed, the angular spread of the scattered paths (which sets the Doppler spread) and the maximum excess delay. The direct path arrives at 53° from the flight direction (Doppler 0.6 × the maximum); on the ground scattering comes from all around, in flight from a narrow beam around the ground station. Left: envelope in dB over half a second. Right: the Doppler spectrum.");
    const R1 = { x: 60, y: 44, w: 330, h: 270 }, R2 = { x: 450, y: 44, w: 280, h: 270 }, upd = throttled(draw);
    function draw() {
      const T = theme(), p = PH[st.ph], K = p[1] < -50 ? 0 : lin(p[1]), v = p[2], beam = p[3] * Math.PI / 180, fd = v * st.f / C0, r = rng(st.seed * 7 + st.ph.length);
      const a0 = Math.acos(0.6), Ns = 64, paths = Array.from({ length: Ns }, () => { const a = p[3] >= 360 ? TAU * r() : a0 + (r() - 0.5) * beam; return [fd * Math.cos(a), TAU * r()]; });
      // direct path at 53 degrees from the velocity vector (Doppler 0.6 fd); scattered paths arrive from a beam around the same direction (reflections near the ground station)
      const N = 4096, Tt = 0.5, dt = Tt / N, gre = new Float64Array(N), gim = new Float64Array(N), sc = Math.sqrt(1 / (Ns * (K + 1))), dc = Math.sqrt(K / (K + 1));
      for (let i = 0; i < N; i++) { const t = i * dt; let a = dc * Math.cos(TAU * fd * 0.6 * t), b = dc * Math.sin(TAU * fd * 0.6 * t); paths.forEach(([f, ph]) => { a += sc * Math.cos(TAU * f * t + ph); b += sc * Math.sin(TAU * f * t + ph); }); gre[i] = a; gim[i] = b; }
      const env = Array.from(gre, (x, i) => 10 * Math.log10(x * x + gim[i] * gim[i] + 1e-9)); let below = 0; env.forEach(e => { if (e < -10) below++; });
      frame(ctx, T, W0, H0);
      title(ctx, T, `${p[0]}: K = ${p[1] < -50 ? "−∞ (Rayleigh)" : p[1] + " dB"}, ${v} m/s`, R1.x, 26);
      const xs = Array.from({ length: N }, (_, i) => i * dt * 1000);
      axes(ctx, T, R1, 0, Tt * 1000, -35, 10, "time (ms)", "envelope (dB)", { fy: v => +v.toFixed(0) });
      plotLines(ctx, R1, xs, [{ y: env, c: T.E, w: 1.2 }], 0, Tt * 1000, -35, 10);
      hline(ctx, R1, mapY(R1, -10, -35, 10), BAD, [4, 3]);
      const fs = 1 / dt, P = psd(gre, gim, 1024), mx = Math.max(...P), span = Math.max(1.3 * fd, 5);
      const fx = Array.from({ length: 1024 }, (_, i) => (i - 512) / 1024 * fs), sel = fx.map((f, i) => [f, P[i]]).filter(q => Math.abs(q[0]) <= span);
      title(ctx, T, "Doppler spectrum", R2.x, 26);
      axes(ctx, T, R2, -span, span, -50, 2, "Doppler (Hz)", "PSD (dB)", { nx: 4, fy: v => +v.toFixed(0), fx: v => fmt(v, "").replace(/ $/, "") });
      plotLines(ctx, R2, sel.map(q => q[0]), [{ y: sel.map(q => dB10(q[1] / mx)), c: T.violet, w: 1.4 }], -span, span, -50, 2);
      [-fd, fd].forEach(f => vline(ctx, R2, mapX(R2, f, -span, span), T.line, [3, 3]));
      const ds = p[3] >= 360 ? 2 * fd : Math.min(2 * fd, fd * Math.sin(a0) * beam);
      readout.innerHTML = `Maximum Doppler v·f/c = <b>${fmtHz(fd)}</b>. ${(100 * below / N).toFixed(1)} % of the time the signal is more than 10 dB below its mean. ` +
        (K > 10 ? `A strong direct path (K = ${p[1]} dB) keeps fades shallow: the channel is mostly a Doppler-shifted line of sight, plus weak scattered echoes up to ${fmtT(p[4])} late, which at high symbol rates can still cause intersymbol interference.` :
          K > 0 ? "On the ground, buildings and other aircraft scatter strongly; fades are deep but slow because the aircraft moves slowly." : "Parked, there is no direct path to rely on: Rayleigh fading, but nearly static, so a short burst sees an almost constant (if possibly faded) channel.") +
        (p[3] >= 90 ? ` Scattering arrives from a ${p[3]}° spread of directions, so the scattered power spreads over about ${fmtHz(ds)} of Doppler: the channel changes within roughly ${fmtT(0.4 / Math.max(ds, 1e-9))}.` :
          ` The scattered energy arrives in a ${p[3]}° beam, so its Doppler spread (about ${fmtHz(ds)}) is much smaller than the Doppler shift: correct the shift once and the remaining channel changes slowly.`);
    }
    const b = button("New realisation", () => { st.seed++; upd(); }); root.querySelector(".nf-controls").append(b);
    draw();
  }

  // ================================================================== A10. interleaving against airframe blockage
  function ilvDemo(root) {
    const W0 = 760, H0 = 450;
    const st = { out: 40, depth: 16, rate: 10e3, seed: 1 };
    const s0 = sl("Blockage duration (antenna shadowed in a turn, or a hop jammed)", 0, 300, 5, st.out, v => v + " ms", v => { st.out = v; upd(); });
    const s1 = sl("Interleaver depth (codewords interleaved)", 1, 256, 1, st.depth, v => v, v => { st.depth = v; upd(); });
    const c0 = selectCtrl("Symbol rate (5-bit RS symbols)", [["2000", "2 k symbols/s"], ["10000", "10 k symbols/s"], ["100000", "100 k symbols/s"]], v => { st.rate = +v; upd(); }); c0.sel.value = "10000";
    const { ctx, readout } = setup(root, W0, H0, [s0.row, s1.row, c0.row],
      "Reed–Solomon (31,15) codewords can repair up to 16 erased symbols each. A blockage erases a contiguous run of transmitted symbols. Left: 24 codewords (rows) of 31 symbols after de-interleaving, erased symbols in red; codewords with more than 16 erasures are lost (marked). Right: the fraction of codewords lost against interleaver depth, and the latency the interleaver adds.");
    const R1 = { x: 20, y: 44, w: 330, h: 300 }, R2 = { x: 430, y: 44, w: 300, h: 270 }, upd = throttled(draw);
    function lostFrac(D, B, nCw) {
      // block interleaver: D codewords x 31 symbols, transmitted column-wise; burst of B symbols starting at a random place in a long stream
      let lost = 0, tot = 0;
      for (let st0 = 0; st0 < 31 * D; st0 += Math.max(1, Math.floor(31 * D / 16))) {
        const er = new Array(D).fill(0); for (let s = st0; s < st0 + B && s < 31 * D; s++) er[s % D]++;
        const spill = Math.max(0, st0 + B - 31 * D); // burst continuing into the next block
        er.forEach(e => { tot++; if (e > 16) lost++; });
        if (spill > 0) { const er2 = new Array(D).fill(0); for (let s = 0; s < spill && s < 31 * D; s++) er2[s % D]++; er2.forEach(e => { tot++; if (e > 16) lost++; }); }
      }
      return lost / Math.max(tot, 1);
    }
    function draw() {
      const T = theme(), B = Math.round(st.out * 1e-3 * st.rate), D = st.depth, r = rng(st.seed * 5 + D);
      frame(ctx, T, W0, H0);
      title(ctx, T, `After de-interleaving (depth ${D}), burst of ${B} symbols`, R1.x, 26);
      const rows = 24, cw = R1.w / 31, rh = R1.h / rows, start = Math.floor(r() * Math.max(1, 31 * Math.max(D, rows) - B * 0.5));
      // map transmitted index -> (codeword, symbol) for a sequence of blocks of D codewords
      const erased = Array.from({ length: rows }, () => new Array(31).fill(false));
      for (let s = start; s < start + B; s++) { const blk = Math.floor(s / (31 * D)), w = s % (31 * D), cwi = blk * D + (w % D), sym = Math.floor(w / D); if (cwi < rows) erased[cwi][sym] = true; }
      let lostShown = 0;
      erased.forEach((row, i) => { const n = row.filter(Boolean).length, bad = n > 16; if (bad) lostShown++; row.forEach((e, j) => { ctx.fillStyle = e ? BAD : T.acc; ctx.globalAlpha = e ? 0.9 : 0.25; ctx.fillRect(R1.x + j * cw + 0.5, R1.y + i * rh + 0.5, cw - 1, rh - 1); }); ctx.globalAlpha = 1; label(ctx, T, bad ? "✗" : n ? "✓" : "", R1.x + R1.w + 10, R1.y + (i + 0.75) * rh, "left", bad ? BAD : T.acc, "600 10px Inter, sans-serif"); });
      // curve
      const xs = [], ys = [], lat = []; for (let k = 0; k <= 8; k += 0.25) { const d = Math.max(1, Math.round(Math.pow(2, k))); xs.push(k); ys.push(lostFrac(d, B, 0)); lat.push(31 * d / st.rate * 1000); }
      title(ctx, T, "Codewords lost vs interleaver depth", R2.x, 26);
      axes(ctx, T, R2, 0, 8, 0, 1, "depth (codewords, log2)", "fraction lost", { nx: 8, fx: v => Math.pow(2, Math.round(v)), fy: v => +v.toFixed(1), ylOff: 34 });
      plotLines(ctx, R2, xs, [{ y: ys, c: BAD, w: 2 }], 0, 8, 0, 1);
      const lm = Math.max(...lat); plotLines(ctx, R2, xs, [{ y: lat.map(l => l / lm), c: T.violet, w: 1.6, dash: [4, 3] }], 0, 8, 0, 1);
      mark(ctx, T, R2, mapX(R2, Math.log2(D), 0, 8), T.amber, "now", 0);
      legend(ctx, T, R2.x + 8, R2.y + R2.h + 50, [[BAD, "fraction of codewords lost", "line"], [T.violet, `interleaver latency (max ${fmt(lm, "ms")})`, "line"]]);
      const need = Math.ceil(B / 16), latNow = 31 * D / st.rate * 1000;
      readout.innerHTML = `A ${st.out} ms blockage at ${fmt(st.rate, "symbols/s")} erases <b>${B}</b> consecutive symbols. Each codeword survives up to 16 erasures, so the burst must be spread over at least <b>${need}</b> codewords: depth ≥ ${need}. ` +
        `Current depth ${D}: about ${(100 * lostFrac(D, B, 0)).toFixed(0)} % of the affected codewords are lost, and the interleaver adds about <b>${fmt(latNow, "ms")}</b> of delay at each end. ` +
        `Airborne links face blockages of tens to hundreds of milliseconds during manoeuvres, so they need deep interleaving, which collides with latency requirements; the alternatives are antenna diversity (top and bottom) and retransmission where latency allows.`;
    }
    const b = button("Move the burst", () => { st.seed++; upd(); }); root.querySelector(".nf-controls").append(b);
    draw();
  }

  // ================================================================== A11. antennas on the airframe: banking and diversity
  function antDemo(root) {
    const W0 = 760, H0 = 420;
    const st = { bank: -30, h: 3000, d: 60, side: "away" };
    const s0 = sl("Bank angle", -75, 75, 1, st.bank, v => v + "°", v => { st.bank = v; upd(); });
    const s1 = sl("Aircraft altitude", 300, 12000, 100, st.h, v => (v / 1000).toFixed(1) + " km", v => { st.h = v; upd(); });
    const s2 = sl("Ground distance to the station (abeam)", 5, 300, 5, st.d, v => v + " km", v => { st.d = v; upd(); });
    const { ctx, readout } = setup(root, W0, H0, [s0.row, s1.row, s2.row],
      "View from behind the aircraft. A top-mounted and a bottom-mounted blade antenna each radiate into their own hemisphere; the fuselage and wings shadow the other one (here modelled as a smooth roll-off to −25 dB below the antenna's horizon). The ground station is abeam. Right: gain towards the station for each antenna and for diversity selection, as the aircraft rolls from −75° to +75°.");
    const R2 = { x: 450, y: 44, w: 280, h: 280 }, upd = throttled(draw);
    const gainAt = el => el >= 5 ? 0 : el <= -15 ? -25 : -25 * (5 - el) / 20; // el: elevation of target above the antenna's ground plane (deg)
    function draw() {
      const T = theme(), elev = Math.atan2(st.h / 1000, st.d) * 180 / Math.PI; // station is below the horizon by elev
      const gains = b => { const top = gainAt(-elev + b), bot = gainAt(elev - b); return [top, bot, Math.max(top, bot)]; };
      const [gt, gb, gd] = gains(st.bank);
      frame(ctx, T, W0, H0);
      title(ctx, T, `Rear view: bank ${st.bank}°, station ${elev.toFixed(1)}° below the horizon (to the right)`, 20, 26);
      const cx = 210, cy = 190, rad = st.bank * Math.PI / 180;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(rad);
      ctx.fillStyle = T.line; ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.ellipse(0, 0, 26, 26, 0, 0, TAU); ctx.fill(); ctx.fillRect(-170, -4, 340, 8); ctx.fillRect(-6, -60, 12, 40); ctx.globalAlpha = 1;
      ctx.fillStyle = T.E; ctx.fillRect(-3, -40, 6, 14); ctx.fillStyle = T.H; ctx.fillRect(-3, 26, 6, 14);
      // hemispheres
      ctx.strokeStyle = T.E; ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.arc(0, -26, 90, Math.PI, TAU); ctx.stroke(); ctx.strokeStyle = T.H; ctx.beginPath(); ctx.arc(0, 26, 90, 0, Math.PI); ctx.stroke(); ctx.globalAlpha = 1;
      ctx.restore();
      // line to station (right, below)
      const ang = elev * Math.PI / 180, L = 190; ctx.strokeStyle = T.amber; ctx.setLineDash([5, 4]); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + L * Math.cos(ang), cy + L * Math.sin(ang)); ctx.stroke(); ctx.setLineDash([]);
      label(ctx, T, "to ground station", cx + L * Math.cos(ang) - 4, cy + L * Math.sin(ang) + 14, "right", T.amber);
      ctx.strokeStyle = T.grid; ctx.beginPath(); ctx.moveTo(20, cy); ctx.lineTo(400, cy); ctx.stroke(); label(ctx, T, "horizon", 24, cy - 4, "left", T.muted);
      [["top antenna", gt, T.E], ["bottom antenna", gb, T.H], ["diversity (best of two)", gd, T.acc]].forEach(([n, g, c], i) => { label(ctx, T, `${n}: ${g.toFixed(1)} dB`, 30, 330 + 20 * i, "left", c, "600 11px Inter, sans-serif"); });
      // sweep
      const xs = [], a = [], b = [], d = []; for (let k = -75; k <= 75; k++) { const g = gains(k); xs.push(k); a.push(g[0]); b.push(g[1]); d.push(g[2]); }
      title(ctx, T, "Gain towards the station vs bank angle", R2.x, 26);
      axes(ctx, T, R2, -75, 75, -27, 3, "bank angle (° , + = right wing down)", "gain (dB)", { nx: 6, fy: v => +v.toFixed(0) });
      plotLines(ctx, R2, xs, [{ y: a, c: T.E, w: 1.6 }, { y: b, c: T.H, w: 1.6 }, { y: d, c: T.acc, w: 2.6, dash: [6, 3] }], -75, 75, -27, 3);
      mark(ctx, T, R2, mapX(R2, st.bank, -75, 75), T.amber, "now", 0);
      let outT = 0, outD = 0; a.forEach((v, i) => { if (v < -10) outT++; if (d[i] < -10) outD++; });
      readout.innerHTML = `The station is ${elev.toFixed(1)}° below the horizon. Single top antenna: <b>${gt.toFixed(1)} dB</b>; with top/bottom diversity: <b>${gd.toFixed(1)} dB</b>. ` +
        `Over the ±75° bank sweep the top antenna alone is shadowed by more than 10 dB for ${(100 * outT / a.length).toFixed(0)} % of bank angles, the diversity pair for ${(100 * outD / a.length).toFixed(0)} %. ` +
        `This is why military aircraft carry top and bottom antennas for each critical radio and switch (or combine) between them, and why a turn towards or away from the station shows up as a fade lasting as long as the manoeuvre, tens of milliseconds to seconds, which coding alone cannot bridge.`;
    }
    draw();
  }

  // ================================================================== A12. co-site interference on one airframe
  function cositeDemo(root) {
    const W0 = 760, H0 = 400;
    const st = { pt: 43, iso: 35, sep: 5, pnf: -150, nf: 6, bw: 25e3, filt: 0 };
    const s0 = sl("Transmitter power", 30, 50, 1, st.pt, v => v + " dBm (" + fmt(Math.pow(10, (v - 30) / 10), "W") + ")", v => { st.pt = v; upd(); });
    const s1 = sl("Antenna-to-antenna isolation", 15, 70, 1, st.iso, v => v + " dB", v => { st.iso = v; upd(); });
    const s2 = sl("Frequency separation between the two radios", 0.05, 50, 0.05, st.sep, v => v + " MHz", v => { st.sep = v; upd(); });
    const s3 = sl("Transmitter far-out noise floor", -170, -130, 1, st.pnf, v => v + " dBc/Hz", v => { st.pnf = v; upd(); });
    const c0 = selectCtrl("Transmit filter (cavity / tracking)", [["0", "none"], ["30", "30 dB beyond 2 % offset"], ["50", "50 dB beyond 2 % offset"]], v => { st.filt = +v; upd(); });
    const { ctx, readout } = setup(root, W0, H0, [s0.row, s1.row, s2.row, s3.row, c0.row],
      "Two UHF radios (around 300 MHz) on the same airframe: one transmits while the other tries to receive a weak signal. Curve: the transmitter's spectrum as it arrives at the victim receiver's input after the antenna isolation (dBm per Hz) against frequency offset, including phase noise and the broadband noise floor. Dashed: the victim's own noise floor (kT + 6 dB NF). Where the curve sits above the line, the victim is desensitised.");
    const R = { x: 70, y: 40, w: 660, h: 280 }, upd = throttled(draw);
    function draw() {
      const T = theme(), fc = 300e6;
      const L = df => { // single-sideband phase noise model dBc/Hz: -90 at 1 kHz falling 20 dB/decade to the floor
        const pn = -90 - 20 * Math.log10(Math.max(df, 1e3) / 1e3); let v = Math.max(pn, st.pnf); if (df > 0.02 * fc) v -= st.filt; return v; };
      const xs = [], ys = []; for (let l = 3; l <= 8; l += 0.02) { const df = Math.pow(10, l); xs.push(l); ys.push(st.pt - st.iso + L(df)); }
      const floor = -174 + st.nf, y1 = -60, y0 = -200;
      frame(ctx, T, W0, H0);
      title(ctx, T, "Transmitter noise at the victim receiver input", R.x, 26);
      logAx(ctx, T, R, 3, 8, y0, y1, "offset from the transmitter (Hz)", "dBm/Hz", { lx: e => ["1 kHz", "10 kHz", "100 kHz", "1 MHz", "10 MHz", "100 MHz"][e - 3] });
      plotLines(ctx, R, xs, [{ y: ys, c: T.H, w: 2 }], 3, 8, y0, y1);
      hline(ctx, R, mapY(R, floor, y0, y1), T.acc, [5, 3]); label(ctx, T, "victim noise floor (kT + NF)", R.x + 6, mapY(R, floor, y0, y1) - 5, "left", T.acc);
      const X = mapX(R, Math.log10(st.sep * 1e6), 3, 8); mark(ctx, T, R, X, T.amber, "victim channel", 0);
      const nTx = st.pt - st.iso + L(st.sep * 1e6), desense = dB10(1 + lin(nTx - floor)), carrier = st.pt - st.iso;
      readout.innerHTML = `At ${st.sep} MHz separation the transmitter's noise reaches the victim at <b>${nTx.toFixed(0)} dBm/Hz</b> against a floor of ${floor} dBm/Hz: desensitisation <b>${desense.toFixed(1)} dB</b> (the victim's range shrinks by ${(Math.pow(10, desense / 20)).toFixed(1)}×). ` +
        `The transmitter's carrier itself arrives at <b>${carrier} dBm</b>; ${carrier > 0 ? "enough to overload most receiver front ends (blocking) unless the preselector rejects it." : carrier > -20 ? "strong enough to cause blocking or intermodulation if the preselector is broad." : "manageable for a good front end."} ` +
        `On aircraft the antennas sit metres apart (isolation 20–50 dB), so co-site interference is handled by antenna placement, transmit filters (cavity or tracking), low-noise synthesizers, frequency planning, blanking/inhibit signals between radios and, ultimately, EMC tests (MIL-STD-461, DO-160 Sections 20–21) on the integrated aircraft.`;
    }
    draw();
  }

  // ================================================================== A13. the aeronautical radio spectrum
  function bandsDemo(root) {
    const W0 = 760, H0 = 470;
    const BANDS = [ // lane, name, f0 Hz, f1 Hz, desc
      [0, "HF voice/data (HFDL)", 2.85e6, 22e6, "HF voice and HF data link (HFDL, 300 to 1800 b/s) over the oceans and polar regions via the ionosphere."],
      [0, "VHF COM (voice, ACARS, VDL2)", 117.975e6, 137e6, "VHF air-ground voice (AM, 25 or 8.33 kHz channels) and data: ACARS (2400 b/s MSK on AM) and VDL Mode 2 (D8PSK, 31.5 kb/s)."],
      [1, "VOR / ILS localiser", 108e6, 117.975e6, "VHF omnidirectional range and ILS localiser."],
      [1, "ILS glide slope", 328.6e6, 335.4e6, "Glide slope signals for instrument landing."],
      [1, "DME / TACAN", 960e6, 1215e6, "Distance measuring equipment and military TACAN: pulse pairs across 962 to 1213 MHz."],
      [1, "GNSS (L5, L2, L1)", 1164e6, 1610e6, "GPS, Galileo and other GNSS signals (L5/E5 1164–1215, L2 1215–1240, L1/E1 1559–1610 MHz)."],
      [1, "Radar altimeter", 4.2e9, 4.4e9, "FMCW radar altimeters measuring height above ground."],
      [1, "Weather radar (X-band)", 9.3e9, 9.5e9, "Airborne weather radar."],
      [2, "SSR / IFF / ADS-B 1090", 1029e6, 1091e6, "Secondary surveillance radar interrogations at 1030 MHz and replies, Mode S extended squitter (ADS-B) and IFF at 1090 MHz."],
      [2, "UAT (ADS-B)", 977e6, 979e6, "Universal Access Transceiver at 978 MHz: 1.04 Mb/s binary CPFSK, used for ADS-B in the United States."],
      [3, "Inmarsat / satcom L-band", 1525e6, 1660.5e6, "Mobile satellite service: downlinks around 1525–1559 MHz, uplinks around 1626.5–1660.5 MHz."],
      [3, "Iridium", 1616e6, 1626.5e6, "LEO satellite voice and data, used for oceanic CPDLC and cockpit voice."],
      [3, "Ku-band satcom", 10.7e9, 14.5e9, "Broadband cabin connectivity and military wideband satellite links (downlink 10.7–12.75, uplink 14–14.5 GHz)."],
      [3, "Ka-band satcom", 19.7e9, 30e9, "High-throughput satellite connectivity (downlink around 20 GHz, uplink around 30 GHz)."],
      [4, "Military VHF (combat net)", 30e6, 88e6, "SINCGARS and other VHF FM combat net radios, frequency hopping."],
      [4, "Military UHF (HAVE QUICK, SATURN, UHF satcom)", 225e6, 400e6, "Air-ground and air-air UHF voice and data, anti-jam hopping, narrowband UHF satcom."],
      [4, "Link 16 (969–1206 MHz)", 969e6, 1206e6, "TDMA, frequency-hopped tactical data link sharing the DME/TACAN band, with gaps around 1030 and 1090 MHz."],
      [4, "CDL (Ku-band)", 14.4e9, 15.35e9, "Common Data Link: wideband ISR sensor downlinks from aircraft and UAVs."],
      [5, "UAS C2 L-band (AM(R)S)", 960e6, 1164e6, "Allocation for aeronautical mobile (route) service, usable for UAS command and control and future digital aeronautical communication (LDACS)."],
      [5, "UAS C2 C-band (5030–5091 MHz)", 5030e6, 5091e6, "Allocated to aeronautical mobile (route) and mobile-satellite (route) services; used for terrestrial and satellite UAS command-and-control links (RTCA DO-362)."]];
    const LANES = ["Civil communication", "Navigation", "Surveillance", "Satellite communication", "Military", "UAS command & control"];
    let sel = 16;
    const { canvas, ctx, readout } = setup(root, W0, H0, [],
      "The radio spectrum around an aircraft, on a logarithmic frequency axis from 2 MHz to 40 GHz. Each lane is a family of services; every bar is a band in use on or around aircraft. Click a band for details. One airframe may carry radios in a dozen of these bands, all of which must coexist (co-site) and be certified together. Band edges are approximate.");
    const R = { x: 150, y: 50, w: 580, h: 360 }, P = pointer(canvas, W0, H0), l0 = Math.log10(2e6), l1 = Math.log10(40e9);
    const X = f => mapX(R, Math.log10(f), l0, l1), lh = R.h / LANES.length;
    function draw() {
      const T = theme();
      frame(ctx, T, W0, H0);
      title(ctx, T, "Where airborne radios live in the spectrum", 20, 26);
      [1e7, 1e8, 1e9, 1e10].forEach((f, i) => { const x = X(f); ctx.strokeStyle = T.grid; ctx.beginPath(); ctx.moveTo(x, R.y); ctx.lineTo(x, R.y + R.h); ctx.stroke(); label(ctx, T, ["10 MHz", "100 MHz", "1 GHz", "10 GHz"][i], x, R.y + R.h + 16, "center", T.muted); });
      LANES.forEach((n, i) => { label(ctx, T, n, R.x - 8, R.y + (i + 0.55) * lh, "right", T.fg, "600 10.5px Inter, sans-serif"); ctx.strokeStyle = T.grid; ctx.beginPath(); ctx.moveTo(R.x, R.y + (i + 1) * lh); ctx.lineTo(R.x + R.w, R.y + (i + 1) * lh); ctx.stroke(); });
      const cols = [T.E, T.acc, T.amber, T.violet, T.H, T.E];
      const placed = {};
      BANDS.forEach((b, i) => {
        const x0 = X(b[2]), x1 = Math.max(X(b[3]), x0 + 4), k = b[0];
        ctx.font = "9.5px Inter, sans-serif"; const tw = ctx.measureText(b[1]).width;
        const occ = placed[k] = placed[k] || [[], [], []], free = (r, a0, a1) => occ[r].every(([u, v]) => a1 < u - 3 || a0 > v + 3);
        let row = 0, right = true;
        for (const [r, rt] of [[0, 1], [1, 1], [2, 1], [0, 0], [1, 0], [2, 0]]) {
          const a0 = rt ? x0 : x0 - 4 - tw, a1 = rt ? x1 + 4 + tw : x1;
          if ((rt ? a1 < W0 - 6 : a0 > R.x) && free(r, a0, a1)) { row = r; right = !!rt; break; }
        }
        occ[row].push(right ? [x0, x1 + 4 + tw] : [x0 - 4 - tw, x1]);
        const y = R.y + k * lh + 6 + row * (lh - 12) / 3;
        ctx.fillStyle = cols[k]; ctx.globalAlpha = i === sel ? 1 : 0.6; roundRect(ctx, x0, y, x1 - x0, (lh - 12) / 3 - 2, 3); ctx.fill(); ctx.globalAlpha = 1;
        if (i === sel) { ctx.strokeStyle = T.fg; ctx.lineWidth = 1.6; roundRect(ctx, x0 - 2, y - 2, x1 - x0 + 4, (lh - 12) / 3 + 2, 4); ctx.stroke(); }
        b.hit = [x0 - 2, y - 2, x1 + 2, y + (lh - 12) / 3];
        label(ctx, T, b[1], right ? x1 + 4 : x0 - 4, y + 8, right ? "left" : "right", i === sel ? T.fg : T.muted, "9.5px Inter, sans-serif");
      });
      const b = BANDS[sel];
      readout.innerHTML = `<b>${b[1]}</b> (${fmtHz(b[2])} to ${fmtHz(b[3])}): ${b[4]}`;
    }
    canvas.addEventListener("click", ev => { const [x, y] = P(ev); const i = BANDS.findIndex(b => b.hit && x >= b.hit[0] && x <= b.hit[2] && y >= b.hit[1] && y <= b.hit[3]); if (i >= 0) { sel = i; draw(); } });
    draw();
  }

  // ================================================================== A14. ADS-B 1090 MHz extended squitter: waveform, spectrum, decoding
  function adsbDemo(root) {
    const W0 = 760, H0 = 420;
    const st = { snr: 15, off: 0, lev: -3, seed: 1 };
    const s0 = sl("SNR (pulse peak to noise)", 0, 30, 1, st.snr, v => v + " dB", v => { st.snr = v; upd(); });
    const s1 = sl("Overlapping second squitter: delay", 0, 110, 1, st.off, v => v ? v + " µs" : "none", v => { st.off = v; upd(); });
    const s2 = sl("Its level relative to the wanted one", -12, 6, 1, st.lev, v => v + " dB", v => { st.lev = v; upd(); });
    const { ctx, readout } = setup(root, W0, H0, [s0.row, s1.row, s2.row],
      "A 1090 MHz Mode S extended squitter as seen by an envelope-detecting receiver: an 8 µs preamble of four 0.5 µs pulses (at 0, 1, 3.5 and 4.5 µs), then 112 bits in pulse-position modulation, 1 µs per bit (a pulse in the first half means 1, in the second half 0). Left: the received envelope (10 samples per µs). Right: the spectrum of the pulse train. The receiver needs no carrier phase: it compares pulse energies in the two half-bits.");
    const R1 = { x: 60, y: 44, w: 400, h: 270 }, R2 = { x: 510, y: 44, w: 220, h: 270 }, upd = throttled(draw), FS = 10;
    function squitter(bits) { const n = 120 * FS, a = new Float64Array(n); [0, 1, 3.5, 4.5].forEach(t => { for (let i = 0; i < FS / 2; i++) a[Math.round(t * FS) + i] = 1; }); bits.forEach((b, k) => { const s = Math.round((8 + k + (b ? 0 : 0.5)) * FS); for (let i = 0; i < FS / 2; i++) a[s + i] = 1; }); return a; }
    function draw() {
      const T = theme(), r = rng(st.seed * 17 + 3), bits = [1, 0, 0, 0, 1].concat(Array.from({ length: 107 }, () => r() < 0.5 ? 1 : 0)), bits2 = [1, 0, 0, 0, 1].concat(Array.from({ length: 107 }, () => r() < 0.5 ? 1 : 0));
      const n = 230 * FS, re = new Float64Array(n), im = new Float64Array(n), s1 = squitter(bits), s2 = squitter(bits2), a2 = Math.pow(10, st.lev / 20), ph2 = TAU * r(), df2 = 0.013;
      for (let i = 0; i < s1.length; i++) re[i] += s1[i];
      if (st.off) for (let i = 0; i < s2.length; i++) { const j = i + st.off * FS; if (j < n) { re[j] += a2 * s2[i] * Math.cos(ph2 + TAU * df2 * i); im[j] += a2 * s2[i] * Math.sin(ph2 + TAU * df2 * i); } }
      const sg = Math.sqrt(0.5 / lin(st.snr)); for (let i = 0; i < n; i++) { re[i] += sg * gauss(r); im[i] += sg * gauss(r); }
      const env = Array.from(re, (x, i) => Math.hypot(x, im[i]));
      // decode: compare energy in the two half-bits
      let err = 0; const dec = bits.map((b, k) => { let e1 = 0, e0 = 0; const s = Math.round((8 + k) * FS); for (let i = 0; i < FS / 2; i++) { e1 += env[s + i] ** 2; e0 += env[s + FS / 2 + i] ** 2; } const d = e1 > e0 ? 1 : 0; if (d !== b) err++; return d; });
      frame(ctx, T, W0, H0);
      const show = Math.min(n, (st.off ? 130 + st.off : 128) * FS), xs = Array.from({ length: show }, (_, i) => i / FS), ym = Math.max(2, ...env.slice(0, show)) * 1.05;
      title(ctx, T, "Received envelope", R1.x, 26);
      axes(ctx, T, R1, 0, show / FS, 0, ym, "time (µs)", "amplitude", { fy: v => +v.toFixed(1) });
      ctx.fillStyle = T.dark ? "rgba(255,179,71,.14)" : "rgba(224,123,0,.10)"; ctx.fillRect(R1.x, R1.y, mapX(R1, 8, 0, show / FS) - R1.x, R1.h);
      label(ctx, T, "preamble", mapX(R1, 4, 0, show / FS), R1.y + 12, "center", T.amber);
      plotLines(ctx, R1, xs, [{ y: env.slice(0, show), c: T.E, w: 1 }], 0, show / FS, 0, ym);
      bits.forEach((b, k) => { if (dec[k] !== b) { const x = mapX(R1, 8 + k + 0.5, 0, show / FS); ctx.fillStyle = BAD; ctx.fillRect(x - 1, R1.y + R1.h - 8, 3, 8); } });
      // spectrum of the clean wanted squitter (complex baseband, centred on 1090 MHz)
      const K = 2048, sr = new Float64Array(K), si = new Float64Array(K); for (let i = 0; i < s1.length && i < K; i++) sr[i] = s1[i]; NFC.fft(sr, si);
      const P = []; for (let k = 0; k < K; k++) { const j = (k + K / 2) % K; P.push(sr[j] * sr[j] + si[j] * si[j]); } const mx = Math.max(...P);
      const fx = P.map((_, k) => (k - K / 2) / K * FS);
      title(ctx, T, "Spectrum around 1090 MHz", R2.x, 26);
      axes(ctx, T, R2, -5, 5, -50, 2, "offset (MHz)", "PSD (dB)", { nx: 4, fy: v => +v.toFixed(0) });
      plotLines(ctx, R2, fx, [{ y: P.map(v => dB10(v / mx)), c: T.violet, w: 1.2 }], -5, 5, -50, 2);
      readout.innerHTML = `Bit errors in the 112-bit message: <b>${err}</b>${err ? " (red ticks)" : ""}. The 24-bit CRC at the end of every Mode S message detects these, and receivers can correct one or two low-confidence bits. ` +
        (st.off && st.off < 120 ? `With a second squitter ${st.off} µs later at ${st.lev} dB, the pulses overlap (garble). ` + (st.lev > -3 ? "When the interferer is comparable in strength, half-bit energy comparisons fail: the busy 1090 MHz channel, shared by radar replies, TCAS and every ADS-B aircraft, is a capacity limit of the system. " : "A weaker overlapping squitter is tolerated: the stronger signal wins (capture). ") : "") +
        `The waveform is pulse-position modulation of a 1090 MHz carrier at 1 Mb/s: about 2 MHz of main-lobe bandwidth, detected non-coherently, so a cheap receiver works without phase tracking and with any Doppler an aircraft can produce.`;
    }
    const b = button("New message", () => { st.seed++; upd(); }); root.querySelector(".nf-controls").append(b);
    draw();
  }

  // ================================================================== A15. latency budget of airborne data links
  function latDemo(root) {
    const W0 = 760, H0 = 420;
    const st = { upd: 1.5, ilv: 20, d: 300, slot: 7.8125 };
    const s0 = sl("TDMA reporting interval (time between own slots)", 0.1, 12, 0.1, st.upd, v => v + " s", v => { st.upd = v; upd(); });
    const s1 = sl("Interleaver span", 0, 200, 5, st.ilv, v => v + " ms", v => { st.ilv = v; upd(); });
    const s2 = sl("Line-of-sight distance", 10, 900, 10, st.d, v => v + " km", v => { st.d = v; upd(); });
    const { ctx, readout } = setup(root, W0, H0, [s0.row, s1.row, s2.row],
      "Approximate one-way latency from a message becoming ready on one platform to its delivery at another, broken into components, for five ways of carrying it. TDMA access waits on average half a reporting interval for the next own slot; satellite paths add the up-and-down propagation and ground-network delay; HF adds retransmissions. Values are illustrative orders of magnitude.");
    const R = { x: 190, y: 50, w: 540, h: 280 }, upd = throttled(draw);
    function draw() {
      const T = theme(), c = C0 / 1e3; // km per s
      const rows = [
        ["LOS TDMA (Link 16-like)", [["access wait", st.upd / 2], ["interleave + frame", st.ilv / 1000 + st.slot / 1000], ["propagation", st.d / c], ["processing", 0.01]]],
        ["LOS via airborne relay", [["access wait", st.upd / 2], ["interleave + frame", 2 * (st.ilv / 1000 + st.slot / 1000)], ["relay slot wait", 0.06], ["propagation", st.d / c], ["processing", 0.02]]],
        ["LEO satcom (Iridium-like)", [["access wait", 0.09], ["interleave + frame", 0.09], ["propagation", (2 * 1500 + 3000) / c], ["ground network", 0.15], ["processing", 0.05]]],
        ["GEO satcom", [["access wait", 0.05], ["interleave + frame", 0.05], ["propagation", 4 * 36000 / c / 2], ["ground network", 0.1], ["processing", 0.05]]],
        ["HF data link with ARQ", [["access wait", 1], ["interleave + frame", 1.8], ["propagation", 0.01], ["retransmissions", 4], ["processing", 0.05]]]];
      const COMP = { "access wait": T.amber, "interleave + frame": T.violet, "propagation": T.E, "processing": T.line, "relay slot wait": T.H, "ground network": T.acc, "retransmissions": BAD };
      const tot = rows.map(r => r[1].reduce((s, q) => s + q[1], 0)), xm = Math.log10(Math.max(...tot) * 1.5), x0 = -3;
      frame(ctx, T, W0, H0);
      title(ctx, T, "One-way message latency (log scale)", 20, 28);
      logAx(ctx, T, R, x0, Math.ceil(xm), 0, 1, "seconds", "", { ny: 1, fy: () => "", lx: e => ["1 ms", "10 ms", "100 ms", "1 s", "10 s", "100 s"][e + 3] });
      const bh = R.h / rows.length;
      rows.forEach((r, i) => {
        const y = R.y + i * bh + bh * 0.22, h = bh * 0.56; label(ctx, T, r[0], R.x - 8, y + h * 0.65, "right", T.fg);
        let acc = 0; r[1].forEach(([n, v]) => { const a = mapX(R, Math.log10(Math.max(acc, 1e-3)), x0, Math.ceil(xm)), b = mapX(R, Math.log10(Math.max(acc + v, 1e-3)), x0, Math.ceil(xm)); ctx.fillStyle = COMP[n]; ctx.globalAlpha = 0.85; ctx.fillRect(a, y, Math.max(0, b - a), h); ctx.globalAlpha = 1; acc += v; });
        label(ctx, T, fmtT(tot[i]), mapX(R, Math.log10(tot[i]), x0, Math.ceil(xm)) + 6, y + h * 0.65, "left", T.fg, "600 10.5px Inter, sans-serif");
      });
      const ents = Object.entries(COMP); [0, 2, 4, 6].forEach((k, j) => legend(ctx, T, 30 + 180 * j, H0 - 40, ents.slice(k, k + 2).map(([n, c]) => [c, n])));
      readout.innerHTML = `Direct line-of-sight TDMA: <b>${fmtT(tot[0])}</b>, dominated by waiting for the next own slot (half of ${st.upd} s): latency is set by the network plan, not the speed of light. GEO satellite: <b>${fmtT(tot[3])}</b>, of which ${fmtT(4 * 36000 / c / 2)} is unavoidable propagation. ` +
        `Requirements decide the architecture: weapons coordination and air-to-air situational awareness need sub-second, deterministic delivery (line-of-sight TDMA, short interleavers); UAS command and control needs bounded latency and continuity (line of sight where possible, satellite beyond); airline operational messages tolerate seconds to minutes (HF, VDL2, satcom).`;
    }
    draw();
  }

  // ================================================================== A16. failure conditions, DAL and redundancy
  function dalDemo(root) {
    const W0 = 760, H0 = 400;
    const SEV = { cat: ["Catastrophic", 1e-9, "A"], haz: ["Hazardous / severe-major", 1e-7, "B"], maj: ["Major", 1e-5, "C"], min: ["Minor", 1e-3, "D"], none: ["No safety effect", 1, "E"] };
    const st = { sev: "maj", mtbf: 5000, n: 2, beta: 2, t: 3 };
    const c0 = selectCtrl("Effect of losing the function (all radios)", Object.entries(SEV).map(([k, v]) => [k, v[0]]), v => { st.sev = v; upd(); }); c0.sel.value = "maj";
    const s0 = sl("MTBF of one radio", 1000, 100000, 500, st.mtbf, v => fmt(v, "h"), v => { st.mtbf = v; upd(); });
    const s1 = sl("Number of independent radios", 1, 3, 1, st.n, v => v, v => { st.n = v; upd(); });
    const s2 = sl("Common-cause fraction β (shared power, antenna, software)", 0, 10, 0.5, st.beta, v => v + " %", v => { st.beta = v; upd(); });
    const s3 = sl("Flight duration", 0.5, 15, 0.5, st.t, v => v + " h", v => { st.t = v; upd(); });
    const { ctx, readout } = setup(root, W0, H0, [c0.row, s0.row, s1.row, s2.row, s3.row],
      "Civil safety assessment (ARP4761 / AC 25.1309-style) assigns each failure condition a maximum average probability per flight hour, and the same classification sets the design assurance level (DAL) for software (DO-178C) and complex hardware (DO-254). Bars: probability per flight hour of losing the function with 1, 2 or 3 radios, including common-cause failures that defeat redundancy. Dashed: the target for the chosen severity.");
    const R = { x: 70, y: 40, w: 380, h: 280 }, upd = throttled(draw);
    function draw() {
      const T = theme(), lam = 1 / st.mtbf, tg = SEV[st.sev][1], b = st.beta / 100;
      const pfh = n => { const q = 1 - Math.exp(-lam * (1 - b) * st.t), ind = Math.pow(q, n), cc = n > 1 ? 1 - Math.exp(-lam * b * st.t) : 0; return (ind + cc) / st.t; };
      const ps = [1, 2, 3].map(pfh);
      frame(ctx, T, W0, H0);
      title(ctx, T, "Probability of losing the function, per flight hour", R.x, 26);
      axes(ctx, T, R, 0.5, 3.5, -11, 0, "number of radios", "P per flight hour", { nx: 1, fx: () => "", fy: v => "1e" + Math.round(v), ny: 11 });
      [1, 2, 3].forEach(n => label(ctx, T, String(n), mapX(R, n, 0.5, 3.5), R.y + R.h + 14, "center", T.fg, "600 11px Inter, sans-serif"));
      ps.forEach((p, i) => { const X = mapX(R, i + 1, 0.5, 3.5), Y = mapY(R, Math.log10(p), -11, 0); ctx.fillStyle = p <= tg ? T.acc : BAD; ctx.globalAlpha = i + 1 === st.n ? 0.95 : 0.45; ctx.fillRect(X - 40, Y, 80, R.y + R.h - Y); ctx.globalAlpha = 1; label(ctx, T, p.toExponential(1), X, Y - 5, "center", T.fg, "600 10.5px Inter, sans-serif"); });
      if (tg < 1) { hline(ctx, R, mapY(R, Math.log10(tg), -11, 0), T.amber, [6, 3], 2); label(ctx, T, "target " + tg.toExponential(0) + " /fh", R.x + R.w - 4, mapY(R, Math.log10(tg), -11, 0) - 5, "right", T.amber, "600 10.5px Inter, sans-serif"); }
      const x2 = 490;
      title(ctx, T, "Classification", x2, 60);
      [["Catastrophic", "≤ 1e-9 /fh (extremely improbable)", "DAL A"], ["Hazardous", "≤ 1e-7 /fh (extremely remote)", "DAL B"], ["Major", "≤ 1e-5 /fh (remote)", "DAL C"], ["Minor", "≤ 1e-3 /fh (probable)", "DAL D"], ["No safety effect", "no requirement", "DAL E"]].forEach((row, i) => {
        const on = row[2] === "DAL " + SEV[st.sev][2], y = 86 + 46 * i;
        ctx.fillStyle = on ? T.E : T.panel; ctx.globalAlpha = on ? 0.18 : 1; roundRect(ctx, x2 - 6, y - 14, 250, 40, 6); ctx.fill(); ctx.globalAlpha = 1;
        label(ctx, T, row[0] + " — " + row[2], x2, y, "left", T.fg, "600 11px Inter, sans-serif"); label(ctx, T, row[1], x2, y + 16, "left", T.muted, "10px Inter, sans-serif");
      });
      const ok = ps[st.n - 1] <= tg;
      readout.innerHTML = `With ${st.n} radio${st.n > 1 ? "s" : ""} of MTBF ${fmt(st.mtbf, "h")}: <b>${ps[st.n - 1].toExponential(1)}</b> per flight hour against a target of ${tg < 1 ? tg.toExponential(0) : "none"}: <b>${ok ? "meets" : "does not meet"}</b> the objective. ` +
        (st.n > 1 && st.beta > 0 ? `Common-cause failures (${st.beta} % of the failure rate) set a floor of about ${(lam * b).toExponential(1)} per hour that no amount of redundancy removes: independence (separate power buses, antennas, wiring routes, dissimilar designs) matters as much as the number of boxes. ` : "") +
        `The severity also fixes the development assurance: a ${SEV[st.sev][0].toLowerCase()} failure condition implies DAL ${SEV[st.sev][2]} for the radio's software and complex hardware, which drives the cost of certification far more than the RF design does.`;
    }
    draw();
  }

  // ================================================================== A17. reliability: temperature, redundancy, mission success
  function relDemo(root) {
    const W0 = 760, H0 = 400;
    const st = { mtbf: 8000, temp: 40, ea: 0.7, mission: 6, cfg: "1oo2", fleet: 50, hours: 600, mttr: 2 };
    const s0 = sl("MTBF at 40 °C (from prediction or field data)", 1000, 50000, 500, st.mtbf, v => fmt(v, "h"), v => { st.mtbf = v; upd(); });
    const s1 = sl("Equipment operating temperature", 20, 100, 1, st.temp, v => v + " °C", v => { st.temp = v; upd(); });
    const s2 = sl("Mission length", 1, 24, 0.5, st.mission, v => v + " h", v => { st.mission = v; upd(); });
    const c0 = selectCtrl("Architecture", [["1oo1", "single radio"], ["1oo2", "two radios, one needed (1oo2)"], ["2oo3", "three radios, two needed (2oo3)"]], v => { st.cfg = v; upd(); }); c0.sel.value = "1oo2";
    const s3 = sl("Fleet size", 1, 200, 1, st.fleet, v => v + " aircraft", v => { st.fleet = v; upd(); });
    const s4 = sl("Flight hours per aircraft per year", 100, 3000, 50, st.hours, v => v + " h", v => { st.hours = v; upd(); });
    const { ctx, readout } = setup(root, W0, H0, [s0.row, s1.row, s2.row, c0.row, s3.row, s4.row],
      "Constant-failure-rate reliability with an Arrhenius temperature acceleration (activation energy 0.7 eV, a common assumption for electronics). Curves: probability that the radio function survives a mission of a given length for the three architectures, at the chosen temperature. Heat is the main enemy of avionics reliability: losing cooling in a closed bay can multiply the failure rate several times.");
    const R = { x: 70, y: 40, w: 420, h: 280 }, upd = throttled(draw);
    function draw() {
      const T = theme(), kB = 8.617e-5, AF = Math.exp(st.ea / kB * (1 / (273.15 + 40) - 1 / (273.15 + st.temp))), lam = AF / st.mtbf;
      const Rs = (t, c) => { const r = Math.exp(-lam * t); return c === "1oo1" ? r : c === "1oo2" ? 1 - (1 - r) ** 2 : 3 * r * r - 2 * r ** 3; };
      const tmax = 24, xs = []; for (let t = 0; t <= tmax; t += 0.2) xs.push(t);
      frame(ctx, T, W0, H0);
      title(ctx, T, `Mission reliability at ${st.temp} °C (failure rate × ${AF.toFixed(2)})`, R.x, 26);
      const ymin = Math.min(0.9, Math.floor(Rs(tmax, "1oo1") * 100) / 100);
      axes(ctx, T, R, 0, tmax, ymin, 1, "mission time (h)", "P(function survives)", { fy: v => v.toFixed(3) });
      plotLines(ctx, R, xs, [["1oo1", T.H], ["1oo2", T.acc], ["2oo3", T.violet]].map(([c, col]) => ({ y: xs.map(t => Rs(t, c)), c: col, w: c === st.cfg ? 2.8 : 1.4, dash: c === st.cfg ? [] : [5, 3] })), 0, tmax, ymin, 1);
      mark(ctx, T, R, mapX(R, st.mission, 0, tmax), T.amber, "mission", 0);
      legend(ctx, T, R.x + 10, R.y + R.h - 34, [[T.H, "single", "line"], [T.acc, "1oo2", "line"], [T.violet, "2oo3", "line"]]);
      const n = st.cfg === "1oo1" ? 1 : st.cfg === "1oo2" ? 2 : 3, fails = st.fleet * st.hours * n * lam, rm = Rs(st.mission, st.cfg);
      const x2 = 520;
      title(ctx, T, "Fleet view (per year)", x2, 60);
      [["Failure rate per radio", fmt(lam * 1e6, "per 10⁶ h")], ["Effective MTBF", fmt(1 / lam, "h")], ["Mission success", (100 * rm).toFixed(3) + " %"], ["Radio removals per year", fails.toFixed(0)], ["Spares pipeline (30-day repair)", Math.ceil(fails * 30 / 365) + " units"]].forEach(([a, b], i) => {
        label(ctx, T, a, x2, 88 + 40 * i, "left", T.muted); label(ctx, T, b, x2, 105 + 40 * i, "left", T.fg, "600 13px Inter, sans-serif");
      });
      readout.innerHTML = `At ${st.temp} °C the failure rate is ${AF.toFixed(2)}× its 40 °C value (effective MTBF ${fmt(1 / lam, "h")}). A ${st.mission} h mission succeeds with probability <b>${(100 * rm).toFixed(3)} %</b> (${st.cfg}). ` +
        `The fleet of ${st.fleet} aircraft would remove about <b>${fails.toFixed(0)}</b> radios a year: reliability drives spares, maintenance cost and availability as much as safety. ` +
        `Redundancy raises mission reliability but multiplies removals; derating components, keeping junctions cool, built-in test that isolates the faulty unit, and avoiding no-fault-found removals are what make avionics affordable to own.`;
    }
    draw();
  }

  // ------------------------------------------------------------------ bootstrap
  const DEMOS = { "a-diff": diffDemo, "a-budget": budgetDemo, "a-interior": interiorDemo, "a-cascade": cascadeDemo, "a-e2e": e2eDemo, "a-nc": ncDemo, "a-spec": specDemo,
    "a-sync": syncDemo, "a-chan": chanDemo, "a-ilv": ilvDemo, "a-ant": antDemo, "a-cosite": cositeDemo, "a-bands": bandsDemo, "a-adsb": adsbDemo, "a-lat": latDemo, "a-dal": dalDemo, "a-rel": relDemo };
  function init() {
    document.querySelectorAll(".nf-demo:not([data-ready])").forEach(root => {
      const fn = DEMOS[root.dataset.demo];
      if (fn) { root.dataset.ready = "1"; fn(root); }
    });
  }
  if (window.document$ && window.document$.subscribe) window.document$.subscribe(init);
  else if (document.readyState !== "loading") init();
  else document.addEventListener("DOMContentLoaded", init);
})();
