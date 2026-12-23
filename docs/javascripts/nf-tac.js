/*
 * nf-tac.js -- interactive demos for the "Spread Spectrum & Tactical Links" category of the Near-Field Hub.
 * Demo ids start with "t-". Uses the shared helpers exported by nf-comm.js (window.NFC).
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

  // ------------------------------------------------------------------ spreading codes
  // Fibonacci LFSR, register all ones, output = last stage. Returns 0/1 array.
  function lfsr(n, taps, len) {
    const r = new Array(n + 1).fill(1), out = new Array(len);
    for (let k = 0; k < len; k++) { out[k] = r[n]; let fb = 0; for (const t of taps) fb ^= r[t]; for (let i = n; i > 1; i--) r[i] = r[i - 1]; r[1] = fb; }
    return out;
  }
  const MSEQ = { 3: [3, 2], 4: [4, 3], 5: [5, 3], 6: [6, 5], 7: [7, 6], 8: [8, 6, 5, 4], 9: [9, 5], 10: [10, 7] };
  const GOLD2 = { 5: [5, 4, 3, 2], 6: [6, 5, 4, 1], 7: [7, 6, 5, 4], 9: [9, 7, 2, 1], 10: [10, 8, 3, 2] };
  const GOLD1 = { 5: [5, 3], 6: [6, 5], 7: [7, 6], 9: [9, 5], 10: [10, 3] };
  const bip = a => a.map(v => 1 - 2 * v);
  // GPS C/A code for PRN 1..10 (G2 phase selector taps)
  const CA_SEL = [[2, 6], [3, 7], [4, 8], [5, 9], [1, 9], [2, 10], [1, 8], [2, 9], [3, 10], [2, 3]];
  function caCode(prn) {
    const [s1, s2] = CA_SEL[prn - 1], g1 = new Array(11).fill(1), g2 = new Array(11).fill(1), c = new Array(1023);
    for (let k = 0; k < 1023; k++) {
      c[k] = g1[10] ^ g2[s1] ^ g2[s2];
      const f1 = g1[3] ^ g1[10], f2 = g2[2] ^ g2[3] ^ g2[6] ^ g2[8] ^ g2[9] ^ g2[10];
      for (let i = 10; i > 1; i--) { g1[i] = g1[i - 1]; g2[i] = g2[i - 1]; } g1[1] = f1; g2[1] = f2;
    }
    return c;
  }
  // periodic correlation of two +-1 arrays (same length), normalised by N
  function pcorr(a, b) {
    const N = a.length, R = new Float64Array(N);
    for (let k = 0; k < N; k++) { let c = 0; for (let i = 0; i < N; i++) c += a[i] * b[(i + k) % N]; R[k] = c / N; }
    return R;
  }

  // ================================================================== T1. processing gain: spreading versus a jammer
  function pgDemo(root) {
    const W0 = 760, H0 = 390;
    const st = { N: 127, jam: "tone", js: 20, ebn0: 10 };
    const c0 = selectCtrl("Spreading factor N (chips per bit)", [["1", "1 (no spreading)"], ["7", "7"], ["31", "31"], ["127", "127"], ["511", "511"], ["1023", "1023"]], v => { st.N = +v; upd(); });
    c0.sel.value = "127";
    const c1 = selectCtrl("Jammer", [["none", "none"], ["tone", "narrowband tone"], ["broad", "broadband noise over the whole spread band"]], v => { st.jam = v; upd(); });
    c1.sel.value = "tone";
    const s0 = sl("Jammer-to-signal power J/S", -10, 40, 1, st.js, v => v + " dB", v => { st.js = v; upd(); });
    const s1 = sl("Eb/N0 (thermal noise only)", 0, 20, 1, st.ebn0, v => v + " dB", v => { st.ebn0 = v; upd(); });
    const { ctx, readout } = setup(root, W0, H0, [c0.row, c1.row, s0.row, s1.row],
      "Power spectral densities in dB relative to the despread data signal's peak, frequency in units of the bit rate Rb. Left: what the receiver antenna sees, the data spread over N times its own bandwidth, plus the jammer and thermal noise. Right: after multiplying by the same chip sequence. The data collapses back to its narrow band, while anything not carrying the code is smeared over the wide band, so only about 1/N of it is left inside the data filter (shaded).");
    const R1 = { x: 58, y: 44, w: 300, h: 270 }, R2 = { x: 436, y: 44, w: 300, h: 270 }, upd = throttled(draw);
    function draw() {
      const T = theme(), N = st.N, Rc = N, J = st.jam === "none" ? 0 : lin(st.js), N0 = 1 / lin(st.ebn0);
      const span = Math.max(3, 1.4 * Rc), M = 1601, xs = Array.from({ length: M }, (_, i) => -span + 2 * span * i / (M - 1));
      const sig1 = xs.map(f => dB10(sincp(f / Rc) ** 2 / Rc)), sig2 = xs.map(f => dB10(sincp(f) ** 2));
      const toneW = 0.15, tone1 = xs.map(f => J ? dB10(J * sincp(f / toneW) ** 2 / toneW) : NaN), tone2 = xs.map(f => J ? dB10(J * sincp(f / Rc) ** 2 / Rc) : NaN);
      const broad = xs.map(f => J ? dB10(J * sincp(f / Rc) ** 2 / Rc) : NaN);
      const jam1 = st.jam === "tone" ? tone1 : broad, jam2 = st.jam === "tone" ? tone2 : broad;
      const noise = xs.map(() => dB10(N0));
      const top = Math.max(10, ...jam1.filter(isFinite), 0) + 5, bot = Math.min(-40, dB10(N0) - 10, -10 * Math.log10(N) - 15);
      const y1 = Math.ceil(top / 10) * 10, y0 = Math.floor(bot / 10) * 10;
      frame(ctx, T, W0, H0);
      [[R1, "At the antenna (before despreading)", sig1, jam1], [R2, "After despreading", sig2, jam2]].forEach(([R, ttl, s, j], k) => {
        title(ctx, T, ttl, R.x, 26);
        axes(ctx, T, R, -span, span, y0, y1, "frequency / Rb", k ? "" : "PSD (dB)", { nx: 4, fy: v => +v.toFixed(0), fx: v => +v.toFixed(0) });
        if (k) { const xa = mapX(R, -0.5, -span, span), xb = mapX(R, 0.5, -span, span); ctx.fillStyle = T.dark ? "rgba(255,179,71,.18)" : "rgba(224,123,0,.13)"; ctx.fillRect(xa, R.y, Math.max(2, xb - xa), R.h); }
        plotLines(ctx, R, xs, [{ y: noise, c: T.line, w: 1.2, dash: [4, 3] }, { y: j, c: T.H, w: 1.6 }, { y: s, c: T.E, w: 2 }], -span, span, y0, y1);
      });
      legend(ctx, T, R2.x + R2.w - 120, R2.y + 16, [[T.E, "data signal", "line"], [T.H, "jammer", "line"], [T.line, "thermal noise", "line"]]);
      // performance
      const NJ = J / Rc, sinr = 1 / (N0 + NJ), sinr1 = 1 / (N0 + J), ber = Qf(Math.sqrt(2 * sinr)), ber1 = Qf(Math.sqrt(2 * sinr1));
      label(ctx, T, `Processing gain 10·log10(N) = ${dB10(N).toFixed(1)} dB`, R1.x, H0 - 22, "left", T.acc, "600 11px Inter, sans-serif");
      readout.innerHTML = `Effective Eb/(N0 + NJ) after despreading: <b>${fmtDb(dB10(sinr))}</b>, bit error rate (BPSK) <b>${fmtE(ber)}</b>. ` +
        (N > 1 ? `Without spreading the same jammer would leave ${fmtDb(dB10(sinr1))} and a BER of ${fmtE(ber1)}. ` : "Set N above 1 to see spreading at work. ") +
        (st.jam === "none" ? "With no jammer, spreading neither helps nor hurts: thermal noise is white, so the despreader leaves its density inside the data band unchanged." :
          `The jammer's power density in the data band drops from J/Rb to J/(N·Rb): spreading buys ${dB10(N).toFixed(1)} dB against ${st.jam === "tone" ? "a tone" : "broadband noise"} of fixed total power. ` +
          `A jammer can only win by out-powering the signal by more than about the processing gain.`);
    }
    draw();
  }

  // ================================================================== T2. DSSS: codes and correlation
  function dsssDemo(root) {
    const W0 = 760, H0 = 410;
    const st = { kind: "mseq", n: 7, view: "auto", d: 3, a: -6, snr: -10, seed: 1 };
    const c0 = selectCtrl("Code family", [["mseq", "m-sequence (maximal-length LFSR)"], ["gold", "Gold codes"], ["rand", "random ±1 chips"]], v => { st.kind = v; upd(); });
    const c1 = selectCtrl("Show", [["auto", "autocorrelation"], ["cross", "cross-correlation with a second code"], ["multi", "correlator output with a multipath echo"]], v => { st.view = v; upd(); });
    const s0 = sl("LFSR degree n (code length 2^n − 1)", 3, 10, 1, st.n, v => v + " → N = " + (2 ** v - 1), v => { st.n = v; upd(); });
    const s1 = sl("Echo delay (multipath view)", 0, 8, 0.5, st.d, v => v + " chips", v => { st.d = v; upd(); });
    const s2 = sl("Echo level", -20, 0, 1, st.a, v => v + " dB", v => { st.a = v; upd(); });
    const s3 = sl("Chip SNR (multipath view)", -25, 10, 1, st.snr, v => v + " dB", v => { st.snr = v; upd(); });
    const { ctx, readout } = setup(root, W0, H0, [c0.row, c1.row, s0.row, s1.row, s2.row, s3.row],
      "Top: the first chips of the spreading code(s) as ±1 values. Bottom: periodic correlation normalised by the code length N, so a perfect match gives 1. In the multipath view the received signal is the code plus a delayed, weaker copy plus noise, sampled twice per chip; the correlator slides the reference code over it in half-chip steps.");
    const R1 = { x: 60, y: 36, w: 670, h: 70 }, R2 = { x: 60, y: 150, w: 670, h: 200 }, upd = throttled(draw);
    function codes() {
      let n = st.n, note = "";
      if (st.kind === "gold" && !GOLD2[n]) { const ok = [5, 6, 7, 9, 10]; n = ok.reduce((b, v) => Math.abs(v - st.n) < Math.abs(b - st.n) ? v : b, 5); note = `(Gold codes need n not divisible by 4 and a preferred pair: using n = ${n}) `; }
      const N = 2 ** n - 1;
      if (st.kind === "mseq") { const a = lfsr(n, MSEQ[n], N); const rev = MSEQ[n].map(t => n - t).filter(t => t > 0).concat([n]); return { n, N, A: bip(a), B: bip(lfsr(n, rev, N)), note: note + "The second code is the m-sequence of the reciprocal polynomial (the first one read backwards). " }; }
      if (st.kind === "gold") { const a = lfsr(n, GOLD1[n], N), b = lfsr(n, GOLD2[n], N); return { n, N, A: bip(a.map((v, i) => v ^ b[i])), B: bip(a.map((v, i) => v ^ b[(i + 1) % N])), note }; }
      const r = rng(17 + n); return { n, N, A: Array.from({ length: N }, () => r() < 0.5 ? 1 : -1), B: Array.from({ length: N }, () => r() < 0.5 ? 1 : -1), note };
    }
    function draw() {
      const T = theme(), C = codes(), N = C.N;
      frame(ctx, T, W0, H0);
      const show = Math.min(N, 96), cw = R1.w / show, two = st.view === "cross";
      title(ctx, T, `Spreading code${two ? "s A and B" : ""}: first ${show} of N = ${N} chips`, R1.x, 24);
      [[C.A, T.E, 0], [C.B, T.H, 1]].forEach(([a, c, k]) => {
        if (k && !two) return; const yb = R1.y + (two ? (k ? 0.75 : 0.25) : 0.5) * R1.h, hh = two ? R1.h * 0.22 : R1.h * 0.42;
        ctx.fillStyle = c; for (let i = 0; i < show; i++) ctx.fillRect(R1.x + i * cw + 0.5, a[i] > 0 ? yb - hh : yb, Math.max(1, cw - 1), hh);
      });
      let txt = "";
      if (st.view !== "multi") {
        const R = st.view === "auto" ? pcorr(C.A, C.A) : pcorr(C.A, C.B), xs = Array.from({ length: N }, (_, k) => k - Math.floor(N / 2));
        const ys = xs.map(k => R[(k + N) % N]);
        title(ctx, T, st.view === "auto" ? "Periodic autocorrelation R(k)/N" : "Periodic cross-correlation between A and B", R2.x, R2.y - 10);
        axes(ctx, T, R2, xs[0], xs[N - 1], -0.4, 1.05, "lag k (chips)", "correlation", { fy: v => +v.toFixed(1) });
        const Y0 = mapY(R2, 0, -0.4, 1.05); ctx.strokeStyle = T.grid; ctx.beginPath(); ctx.moveTo(R2.x, Y0); ctx.lineTo(R2.x + R2.w, Y0); ctx.stroke();
        ctx.fillStyle = st.view === "auto" ? T.E : T.violet;
        xs.forEach((k, i) => { const X = mapX(R2, k, xs[0], xs[N - 1]), Y = mapY(R2, ys[i], -0.4, 1.05); ctx.fillRect(X - Math.max(0.6, R2.w / N / 2), Math.min(Y, Y0), Math.max(1.2, R2.w / N), Math.abs(Y - Y0)); });
        let side = 0; for (let k = st.view === "auto" ? 1 : 0; k < N; k++) side = Math.max(side, Math.abs(R[k]));
        txt = st.view === "auto" ? `Peak 1 at k = 0, largest sidelobe ${(side * N).toFixed(0)}/${N} = ${fmtDb(20 * Math.log10(side))}. ` +
          (st.kind === "mseq" ? "An m-sequence is ideal here: every off-peak value is exactly −1/N, so a receiver can lock on unambiguously and resolve echoes one chip apart." :
            st.kind === "gold" ? "Gold codes trade a little autocorrelation quality (three-valued sidelobes) for a large family with bounded cross-correlation." :
              `Random chips give sidelobes of roughly 1/√N (${fmtDb(-10 * Math.log10(N))}), noticeably worse than structured codes.`)
          : `Largest cross-correlation ${(side * N).toFixed(0)}/${N} = ${fmtDb(20 * Math.log10(side))}. ` +
          (st.kind === "gold" ? `For Gold codes it takes only three values, bounded by t(n) = 2^⌊(n+2)/2⌋ + 1 = ${2 ** Math.floor((C.n + 2) / 2) + 1}: every user in a CDMA system (GPS uses Gold codes for its C/A signals) sees the others at least ${fmtDb(20 * Math.log10((2 ** Math.floor((C.n + 2) / 2) + 1) / N))} down.` :
            st.kind === "mseq" ? "Two m-sequences of the same length can correlate badly; only special (preferred) pairs combine into Gold families with a guaranteed bound." : "Random codes have cross-correlation of about 1/√N, with occasional larger values.");
      } else {
        const r = rng(st.seed * 7 + st.n), a = Math.pow(10, st.a / 20), sig = Math.sqrt(1 / lin(st.snr)), D = Math.round(2 * st.d), M = 2 * N;
        const rx = new Float64Array(M); for (let k = 0; k < M; k++) rx[k] = C.A[k >> 1] + a * C.A[(((k - D) % M + M) % M) >> 1] + sig * gauss(r);
        const lags = []; for (let h = -8; h <= 28; h++) lags.push(h / 2);
        const out = lags.map(L => { const s = Math.round(2 * L); let c = 0; for (let k = 0; k < M; k++) c += rx[k] * C.A[(((k - s) % M + M) % M) >> 1]; return c / M; });
        title(ctx, T, "Correlator output versus reference delay (half-chip steps)", R2.x, R2.y - 10);
        axes(ctx, T, R2, -4, 14, -0.6, 1.4, "delay (chips)", "output", { fy: v => +v.toFixed(1) });
        plotLines(ctx, R2, lags, [{ y: out, c: T.E, w: 2 }], -4, 14, -0.6, 1.4);
        ctx.fillStyle = T.E; lags.forEach((L, i) => { ctx.beginPath(); ctx.arc(mapX(R2, L, -4, 14), mapY(R2, clamp(out[i], -0.6, 1.4), -0.6, 1.4), 2.5, 0, 7); ctx.fill(); });
        mark(ctx, T, R2, mapX(R2, 0, -4, 14), T.acc, "direct path", 0); if (st.d > 0) mark(ctx, T, R2, mapX(R2, st.d, -4, 14), T.H, "echo", 1);
        const pg = dB10(N), post = st.snr + pg, resolved = st.d >= 1;
        txt = `Chip SNR ${st.snr} dB + processing gain ${pg.toFixed(1)} dB ≈ <b>${post.toFixed(1)} dB</b> at the correlator peak. ` +
          (st.d === 0 ? "With zero delay the echo just adds to (or, with a phase flip, subtracts from) the direct path." :
            resolved ? `The echo, ${st.d} chips late, shows up as its own peak: a DSSS receiver resolves multipath separated by more than one chip (1/Rc) and a RAKE receiver can add the peaks back together.` :
              "At less than one chip of delay the two correlation triangles overlap: the paths are not resolvable, the classic narrowband fading regime.");
      }
      readout.innerHTML = C.note + txt;
    }
    const b = button("New noise", () => { st.seed++; upd(); }); root.querySelector(".nf-controls").append(b);
    draw();
  }

  // ================================================================== T3. FHSS against a partial-band jammer
  function fhssDemo(root) {
    const W0 = 760, H0 = 400;
    const st = { nc: 64, rho: 0.2, ebnj: 15, ebn0: 18, code: "none", t: 0 };
    const s0 = sl("Hop channels", 8, 128, 8, st.nc, v => v, v => { st.nc = v; });
    const s1 = sl("Fraction of the band jammed ρ", 0.01, 1, 0.01, st.rho, v => (100 * v).toFixed(0) + " %", v => { st.rho = v; });
    const s2 = sl("Eb/NJ (jammer power spread over the whole hop band)", 0, 30, 1, st.ebnj, v => v + " dB", v => { st.ebnj = v; });
    const s3 = sl("Eb/N0 (thermal)", 8, 25, 1, st.ebn0, v => v + " dB", v => { st.ebn0 = v; });
    const c0 = selectCtrl("Coding across hops", [["none", "none"], ["rep", "repeat each bit on 3 hops (majority vote)"], ["rs", "block code over 7 hops, corrects 2"]], v => { st.code = v; });
    const { ctx, readout } = setup(root, W0, H0, [s0.row, s1.row, s2.row, s3.row, c0.row],
      "Left: the hop pattern over time (one column per hop), the jammed channels shaded red; hops that land in them turn red. Right: bit error rate of non-coherent binary FSK against the fraction ρ of the band that a jammer of fixed total power chooses to cover. Concentrating the power makes the hit hops hopeless but the others clean; the jammer's best choice is the ρ that maximises the error rate.");
    const R1 = { x: 56, y: 44, w: 300, h: 290 }, R2 = { x: 430, y: 44, w: 300, h: 260 };
    const pat = rng(5), hops = Array.from({ length: 400 }, () => pat());
    const pFSK = g => 0.5 * Math.exp(-g / 2);
    function pe(rho, ebnj, ebn0) { const N0 = 1 / lin(ebn0), NJ = 1 / lin(ebnj); return (1 - rho) * pFSK(1 / N0) + rho * pFSK(1 / (N0 + NJ / rho)); }
    function coded(p, kind) {
      if (kind === "rep") return 3 * p * p * (1 - p) + p ** 3;
      if (kind === "rs") { let s = 0; const C = [1, 7, 21, 35, 35, 21, 7, 1]; for (let i = 3; i <= 7; i++) s += C[i] * p ** i * (1 - p) ** (7 - i) * i / 7; return s; }
      return p;
    }
    function draw(dt) {
      st.t += dt * 8; const T = theme(), nc = st.nc, nj = Math.max(1, Math.round(st.rho * nc)), j0 = Math.floor((nc - nj) / 2);
      frame(ctx, T, W0, H0);
      title(ctx, T, "Hop pattern (time →)", R1.x, 26);
      ctx.strokeStyle = T.border; ctx.strokeRect(R1.x, R1.y, R1.w, R1.h);
      const rh = R1.h / nc, cols = 40, cwid = R1.w / cols, off = Math.floor(st.t), frac = st.t - off;
      ctx.fillStyle = T.dark ? "rgba(255,123,138,.16)" : "rgba(194,24,91,.10)"; ctx.fillRect(R1.x, R1.y + j0 * rh, R1.w, nj * rh);
      let hit = 0;
      for (let c = 0; c <= cols; c++) {
        const ch = Math.floor(hops[(c + off) % hops.length] * nc), jam = ch >= j0 && ch < j0 + nj, X = R1.x + (c - frac) * cwid;
        if (X < R1.x || X + cwid > R1.x + R1.w + 0.5) continue; if (jam) hit++;
        ctx.fillStyle = jam ? BAD : T.E; ctx.fillRect(X + 1, R1.y + ch * rh + 0.5, cwid - 2, Math.max(2, rh - 1));
      }
      label(ctx, T, "channel", R1.x - 8, R1.y + R1.h / 2, "right", T.muted);
      label(ctx, T, `${nj} of ${nc} channels jammed`, R1.x, R1.y + R1.h + 18, "left", T.H);
      // Pe vs rho
      const xs = [], u = [], cd = []; for (let i = 0; i <= 120; i++) { const r = Math.pow(10, -2 + 2 * i / 120); xs.push(Math.log10(r)); const p = pe(r, st.ebnj, st.ebn0); u.push(Math.log10(Math.max(p, 1e-12))); cd.push(Math.log10(Math.max(coded(p, st.code), 1e-12))); }
      title(ctx, T, "Bit error rate versus jammed fraction ρ", R2.x, 26);
      axes(ctx, T, R2, -2, 0, -7, 0, "ρ (log scale)", "BER", { nx: 2, ny: 7, fx: v => Math.abs(v - Math.round(v)) < 1e-6 ? (v === 0 ? "1" : "10^" + Math.round(v)) : "", fy: v => v === 0 ? "1" : "1e" + Math.round(v) });
      plotLines(ctx, R2, xs, [{ y: u, c: T.H, w: 2 }].concat(st.code !== "none" ? [{ y: cd, c: T.acc, w: 2 }] : []), -2, 0, -7, 0);
      let wi = 0; u.forEach((v, i) => { if (v > u[wi]) wi = i; });
      mark(ctx, T, R2, mapX(R2, xs[wi], -2, 0), T.H, "worst ρ", 0, [2, 3]);
      mark(ctx, T, R2, mapX(R2, Math.log10(st.rho), -2, 0), T.amber, "now", 1);
      legend(ctx, T, R2.x + 10, R2.y + R2.h - (st.code !== "none" ? 22 : 8), [[T.H, "uncoded", "line"]].concat(st.code !== "none" ? [[T.acc, st.code === "rep" ? "repetition over 3 hops" : "7-hop code, t = 2", "line"]] : []));
      const p = pe(st.rho, st.ebnj, st.ebn0), pw = Math.pow(10, u[wi]), pb = pe(1, st.ebnj, st.ebn0);
      readout.innerHTML = `At ρ = ${(100 * st.rho).toFixed(0)} %: BER <b>${fmtE(p)}</b> uncoded` + (st.code !== "none" ? `, <b>${fmtE(coded(p, st.code))}</b> with coding across hops` : "") + `. ` +
        `Broadband jamming (ρ = 100 %) gives ${fmtE(pb)}; the jammer's best choice, ρ ≈ ${(100 * Math.pow(10, xs[wi])).toFixed(0)} %, gives ${fmtE(pw)} uncoded` +
        (st.code !== "none" ? ` but only ${fmtE(Math.pow(10, cd[wi]))} coded` : "") + `. ` +
        (st.code === "none" ? "Without coding, partial-band jamming is devastating: the error rate falls only as 1/(Eb/NJ) instead of exponentially. Try coding: hopping turns jamming into erasures on a few hops, which a code across hops repairs." :
          "Each hop is an independent trial, so a code spread across hops sees a few bad hops rather than a long burst: this is why every practical hopper interleaves and codes across hops.");
    }
    runLoop(root, draw); draw(0);
  }

  // ================================================================== T4. GPS acquisition: delay-Doppler search
  function gpsDemo(root) {
    const W0 = 760, H0 = 420;
    const st = { prn: 1, cn0: 44, T: 1, K: 4, grid: "half", seed: 3 };
    const c0 = selectCtrl("Satellite (PRN)", Array.from({ length: 10 }, (_, i) => [String(i + 1), "PRN " + (i + 1)]), v => { st.prn = +v; codeR = null; upd(); });
    const s0 = sl("Carrier-to-noise density C/N0", 25, 50, 1, st.cn0, v => v + " dB-Hz", v => { st.cn0 = v; upd(); });
    const s1 = sl("Coherent integration T", 1, 10, 1, st.T, v => v + " ms", v => { st.T = v; upd(); });
    const s2 = sl("Non-coherent sums K", 1, 20, 1, st.K, v => v, v => { st.K = v; upd(); });
    const c1 = selectCtrl("Doppler bin spacing", [["half", "1/(2T) (matched to T)"], ["fixed", "500 Hz regardless of T"]], v => { st.grid = v; upd(); });
    const { ctx, readout } = setup(root, W0, H0, [c0.row, s0.row, s1.row, s2.row, c1.row],
      "Left: the acquisition search over all 1023 code phases and Doppler bins within ±5 kHz (each pixel column shows the largest of four adjacent code phases), correlator power in dB relative to the strongest cell; the colour floor sits near the average noise cell. Each cell correlates T milliseconds of signal coherently and adds K such results non-coherently. Right: the cut through the peak's Doppler bin around the peak, showing the one-chip-wide correlation triangle. White cross: the true delay and Doppler; amber ring: the strongest cell found.");
    const R1 = { x: 60, y: 40, w: 440, h: 300 }, R2 = { x: 560, y: 40, w: 170, h: 300 }, upd = throttled(draw);
    let codeR = null, truth = null;
    function newTruth() { const r = rng(99 + 31 * st.seed); truth = { tau: Math.floor(r() * 1023), frac: r(), fd: (r() * 2 - 1) * 4000, ph: r() }; }
    newTruth();
    function draw() {
      const T = theme(), N = 1023, Tc = st.T * 1e-3;
      if (!codeR) codeR = pcorr(bip(caCode(st.prn)), bip(caCode(st.prn)));
      const step = st.grid === "half" ? 1 / (2 * Tc) : 500, nb = Math.floor(5000 / step), D = 2 * nb + 1, A = Math.sqrt(lin(st.cn0) * Tc);
      const rrow = new Float64Array(N); for (let k = 0; k < N; k++) rrow[k] = (1 - truth.frac) * codeR[((k - truth.tau) % N + N) % N] + truth.frac * codeR[((k - truth.tau - 1) % N + N) % N];
      const P = new Float64Array(N * D), r = rng(1000 + st.seed * 13 + st.cn0 * 7 + st.T * 3 + st.K);
      let best = 0, bi = 0;
      for (let d = 0; d < D; d++) {
        const f = (nb - d) * step, s = sincp((f - truth.fd) * Tc), amp = A * s;
        for (let k = 0; k < N; k++) {
          const m = amp * rrow[k]; let acc = 0;
          for (let q = 0; q < st.K; q++) { const ph = TAU * (truth.ph + 0.37 * q), re = m * Math.cos(ph) + gauss(r) * Math.SQRT1_2, im = m * Math.sin(ph) + gauss(r) * Math.SQRT1_2; acc += re * re + im * im; }
          P[d * N + k] = acc; if (acc > best) { best = acc; bi = d * N + k; }
        }
      }
      const pk = bi % N, pd = Math.floor(bi / N), fpk = (nb - pd) * step;
      let mean = 0; for (let i = 0; i < P.length; i++) mean += P[i]; mean /= P.length;
      const G = 4, NC = Math.ceil(N / G), amp = new Float64Array(NC * D); for (let d = 0; d < D; d++) for (let c = 0; c < NC; c++) { let m = 0; for (let k = c * G; k < Math.min(N, c * G + G); k++) m = Math.max(m, P[d * N + k]); amp[d * NC + c] = Math.sqrt(m); }
      const fl = -Math.max(3, Math.round(dB10(best / mean)) + 2);
      frame(ctx, T, W0, H0);
      title(ctx, T, `Acquisition search: PRN ${st.prn}, ${D} Doppler bins × 1023 code phases`, R1.x, 26);
      heat(ctx, amp, NC, D, R1, 2 * fl / 2);
      axes(ctx, T, R1, 0, 1023, -5, 5, "code phase (chips)", "Doppler (kHz)", { nx: 5, fy: v => +v.toFixed(0) });
      const tx = mapX(R1, truth.tau + truth.frac, 0, 1023), ty = mapY(R1, truth.fd / 1000, -5, 5);
      { const px = mapX(R1, pk + 0.5, 0, 1023), py = mapY(R1, fpk / 1000, -5, 5); ctx.strokeStyle = T.amber; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(px, py, 11, 0, 7); ctx.stroke(); label(ctx, T, "strongest cell", px + 14, py - 8, "left", T.amber, "600 10.5px Inter, sans-serif"); }
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(tx - 7, ty); ctx.lineTo(tx + 7, ty); ctx.moveTo(tx, ty - 7); ctx.lineTo(tx, ty + 7); ctx.stroke();
      colorbar(ctx, T, R1.x + R1.w - 120, R1.y + R1.h + 40, 120, fl);
      // cut
      const xs = [], ys = []; for (let k = -30; k <= 30; k++) { xs.push(k); ys.push(P[pd * N + ((pk + k) % N + N) % N] / best); }
      title(ctx, T, "Cut through the peak", R2.x, 26);
      axes(ctx, T, R2, -30, 30, 0, 1.05, "chips from peak", "power / peak", { nx: 3, fy: v => +v.toFixed(1), ylOff: 34 });
      plotLines(ctx, R2, xs, [{ y: ys, c: T.E, w: 1.8 }], -30, 30, 0, 1.05);
      hline(ctx, R2, mapY(R2, mean / best, 0, 1.05), T.H, [4, 3]); label(ctx, T, "mean cell", R2.x + 4, mapY(R2, mean / best, 0, 1.05) + 12, "left", T.H);
      const dk = Math.min(Math.abs(pk - truth.tau), N - Math.abs(pk - truth.tau)), ok = (dk <= 1 || Math.abs(pk - truth.tau - 1) === 0) && Math.abs(fpk - truth.fd) <= step;
      const snr1 = st.cn0 + 10 * Math.log10(Tc), strad = 20 * Math.log10(Math.abs(sincp(step / 2 * Tc)));
      readout.innerHTML = `Peak at code phase ${pk}, Doppler ${fmtHz(fpk)} (truth: ${(truth.tau + truth.frac).toFixed(1)} chips, ${fmtHz(truth.fd)}): <b>${ok ? "correct acquisition" : "false peak, acquisition failed"}</b>. ` +
        `Peak / mean cell = ${fmtDb(dB10(best / mean))}. Each coherent block gives C/N0·T = ${fmtDb(snr1)}; K = ${st.K} non-coherent sums add roughly another ${fmtDb(5 * Math.log10(st.K))} of detectability. ` +
        `The signal arrives roughly 17 to 20 dB below the thermal noise in its 2 MHz band, so acquisition is entirely a matter of correlation gain. ` +
        (st.grid === "fixed" && st.T > 1 ? `With 500 Hz bins but ${st.T} ms integration the Doppler response (width ≈ 1/T = ${fmtHz(1 / Tc)}) falls between bins: up to ${fmtDb(Math.max(-40, 20 * Math.log10(Math.abs(sincp(250 * Tc)))))} straddle loss. Longer T needs finer bins.` :
          `Worst-case straddle loss with this bin spacing: ${fmtDb(strad)}.`);
    }
    const b = button("New signal and noise", () => { st.seed++; newTruth(); upd(); }); root.querySelector(".nf-controls").append(b);
    draw();
  }

  // ================================================================== T5. GPS spectra: BPSK versus BOC
  function gpsSpecDemo(root) {
    const W0 = 760, H0 = 380;
    const st = { bw: 24, span: 15 };
    const s0 = sl("Receiver front-end bandwidth (two-sided)", 2, 30, 1, st.bw, v => v + " MHz", v => { st.bw = v; upd(); });
    const s1 = sl("Plot span", 4, 25, 1, st.span, v => "±" + v + " MHz", v => { st.span = v; upd(); });
    const { ctx, readout } = setup(root, W0, H0, [s0.row, s1.row],
      "Power spectral densities of GPS ranging signals, each normalised to unit total power (dBW/Hz for 1 W). BPSK-R(n) is a ±1 code at n × 1.023 Mchip/s; BOC(m, n) multiplies the code by a square-wave subcarrier at m × 1.023 MHz, moving power away from the centre. The shaded band is the receiver's front end.");
    const R = { x: 70, y: 40, w: 660, h: 270 }, f0 = 1.023e6, upd = throttled(draw);
    const bpsk = (f, n) => { const fc = n * f0; return sincp(f / fc) ** 2 / fc; };
    const boc = (f, m, n) => { const fs = m * f0, fc = n * f0, k = Math.round(2 * fs / fc), a = Math.PI * f; const t = Math.tan(a / (2 * fs)); const s = k % 2 ? Math.cos(a / fc) : Math.sin(a / fc); const v = s * t / a; return fc * v * v; };
    const SIG = [["C/A (L1): BPSK-R(1)", f => bpsk(f, 1), "E"], ["L1C: MBOC (≈ BOC(1,1))", f => 10 / 11 * boc(f, 1, 1) + 1 / 11 * boc(f, 6, 1), "acc"], ["P(Y), L5: BPSK-R(10)", f => bpsk(f, 10), "amber"], ["M-code: BOC(10,5)", f => boc(f, 10, 5), "H"]];
    function draw() {
      const T = theme(), M = 1500, span = st.span * 1e6, xs = Array.from({ length: M }, (_, i) => (-span + 2 * span * (i + 0.5) / M + 0.37));
      frame(ctx, T, W0, H0);
      title(ctx, T, "GPS signal spectra around the carrier", R.x, 26);
      axes(ctx, T, R, -st.span, st.span, -100, -55, "frequency offset (MHz)", "PSD (dB/Hz)", { fy: v => +v.toFixed(0) });
      const bx0 = mapX(R, -Math.min(st.bw / 2, st.span), -st.span, st.span), bx1 = mapX(R, Math.min(st.bw / 2, st.span), -st.span, st.span);
      ctx.fillStyle = T.dark ? "rgba(124,180,255,.08)" : "rgba(29,78,216,.06)"; ctx.fillRect(bx0, R.y, bx1 - bx0, R.h);
      plotLines(ctx, R, xs.map(f => f / 1e6), SIG.map(([, g, c]) => ({ y: xs.map(f => dB10(g(f))), c: T[c], w: 1.7 })), -st.span, st.span, -100, -55);
      legend(ctx, T, R.x + R.w - 190, R.y + 16, SIG.map(([n, , c]) => [T[c], n, "line"]));
      // in-band power and Gabor bandwidth
      const B = st.bw * 1e6 / 2, K = 4000, df = 2 * B / K;
      const rows = SIG.map(([n, g]) => { let p = 0, p2 = 0; for (let i = 0; i < K; i++) { const f = -B + (i + 0.5) * df + 0.13, v = g(f); p += v * df; p2 += f * f * v * df; } return [n, p, Math.sqrt(p2 / p)]; });
      readout.innerHTML = `Within ±${(st.bw / 2).toFixed(1)} MHz: ` + rows.map(([n, p, b]) => `${n.split(":")[0]} keeps <b>${(100 * p).toFixed(0)} %</b> of its power, RMS bandwidth <b>${fmt(b / 1e6, "MHz")}</b>`).join("; ") +
        `. Code-tracking noise falls roughly as 1/(RMS bandwidth), which is why the modernised signals move power outwards (BOC) or clock faster (L5): sharper correlation peaks, better ranging and better multipath rejection, at the price of a wider front end.`;
    }
    draw();
  }

  // ================================================================== T6. waveform map: bandwidth versus data rate
  function wfMapDemo(root) {
    const W0 = 760, H0 = 430;
    const WF = [
      // name, family, instantaneous bandwidth (Hz), rate lo, rate hi (b/s), hop span (Hz or 0), note
      ["STANAG 4285", "HF", 2400, 75, 3600, 0, "HF serial-tone modem: 8-PSK at 2400 Bd on an 1800 Hz subcarrier, 256-symbol frames with known probe symbols for channel tracking. 75 to 3600 b/s depending on PSK order and coding."],
      ["MIL-STD-188-110 / STANAG 4539", "HF", 3000, 75, 9600, 0, "Serial-tone HF data modems; the high-rate modes use QAM and reach 9600 b/s coded in a 3 kHz channel when the ionosphere allows."],
      ["Link 11", "HF", 3000, 1364, 2250, 0, "Legacy tactical data link (TADIL A): a polled net on HF or UHF using parallel tones, 1364 or 2250 b/s."],
      ["SINCGARS", "VHF", 25e3, 16e3, 16e3, 58e6, "Combat net radio: 25 kHz FM channels anywhere in 30 to 88 MHz, hopping about 100 times a second, data up to 16 kb/s."],
      ["NATO NBWF (STANAG 5630)", "VHF/UHF", 25e3, 20e3, 96e3, 0, "Narrowband waveform for networked VHF/UHF: constant envelope, 20 to 96 kb/s coded in 25 kHz, designed for low SNR and long range."],
      ["Link 16", "L-band", 3e6, 28.8e3, 115.2e3, 237e6, "TDMA data link: MSK chips at 5 Mchip/s carrying 32-chip CCSK symbols, one pulse per hop over 51 frequencies in 969 to 1206 MHz. 28.8, 57.6 or 115.2 kb/s depending on packing."],
      ["GPS L1 C/A", "GNSS", 2.046e6, 50, 50, 0, "1.023 Mchip/s BPSK Gold code under a 50 b/s navigation message: about 43 dB of processing gain per bit."],
      ["GPS L5", "GNSS", 20.46e6, 50, 50, 0, "10.23 Mchip/s, data and pilot channels, 50 b/s message (100 symbols/s after rate-1/2 coding)."],
      ["LTE, 20 MHz", "commercial", 20e6, 1e6, 150e6, 0, "Commercial reference: adaptive OFDM in 20 MHz, from about 1 Mb/s at the cell edge to roughly 150 Mb/s with 2×2 MIMO."],
      ["Wi-Fi 6, 80 MHz", "commercial", 80e6, 6e6, 1.2e9, 0, "Commercial reference: 1024-QAM OFDM with two spatial streams, up to about 1.2 Gb/s."]
    ];
    const LBL = { "STANAG 4285": [1, "l"], "MIL-STD-188-110 / STANAG 4539": [0, "l"], "Link 11": [0.5, "r"], "LTE, 20 MHz": [0.5, "r"], "Wi-Fi 6, 80 MHz": [0.15, "r"] };
    const COL = { "HF": "amber", "VHF": "acc", "VHF/UHF": "acc", "L-band": "H", "GNSS": "violet", "commercial": "line" };
    let sel = 5;
    const { canvas, ctx, readout } = setup(root, W0, H0, [],
      "Each waveform is a vertical bar from its lowest to its highest data rate, placed at its instantaneous signal bandwidth (log scales). Dotted lines extend frequency hoppers to the span they hop over. Diagonals mark spectral efficiency in bits per second per hertz. Click a waveform for details. Figures are approximate, from public descriptions.");
    const R = { x: 80, y: 40, w: 640, h: 330 }, X0 = 2, X1 = 9, Y0 = 1, Y1 = 9.3, P = pointer(canvas, W0, H0);
    const lx = v => "10^" + Math.round(v);
    function draw() {
      const T = theme();
      frame(ctx, T, W0, H0);
      title(ctx, T, "Tactical and reference waveforms: bandwidth versus data rate", R.x, 26);
      axes(ctx, T, R, X0, X1, Y0, Y1, "instantaneous bandwidth (Hz)", "data rate (b/s)", { nx: 7, ny: 8, fx: v => ["100", "1k", "10k", "100k", "1M", "10M", "100M", "1G"][Math.round(v) - 2] || "", fy: v => ["10", "100", "1k", "10k", "100k", "1M", "10M", "100M", "1G"][Math.round(v) - 1] || "" });
      ctx.save(); ctx.beginPath(); ctx.rect(R.x, R.y, R.w, R.h); ctx.clip();
      const SUP = { "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷" };
      [-7, -6, -5, -4, -3, -2, -1, 0, 1].forEach(e => {
        ctx.strokeStyle = T.grid; ctx.lineWidth = 1; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(mapX(R, X0, X0, X1), mapY(R, X0 + e, Y0, Y1)); ctx.lineTo(mapX(R, X1, X0, X1), mapY(R, X1 + e, Y0, Y1)); ctx.stroke(); ctx.setLineDash([]);
        const xe = Y0 + 0.12 - e; if (xe > X0 + 0.2 && xe < X1 - 0.1) label(ctx, T, e === 0 ? "1" : e === 1 ? "10" : "10" + String(e).split("").map(c => SUP[c]).join(""), mapX(R, xe, X0, X1) + 3, mapY(R, Y0 + 0.12, Y0, Y1), "left", T.muted, "9.5px Inter, sans-serif");
      });
      label(ctx, T, "dotted diagonals: spectral efficiency in b/s/Hz (values along the bottom)", R.x + 6, R.y + 14, "left", T.muted, "9.5px Inter, sans-serif");
      ctx.restore();
      WF.forEach((w, i) => {
        const c = T[COL[w[1]]], X = mapX(R, Math.log10(w[2]), X0, X1), ya = mapY(R, Math.log10(w[3]), Y0, Y1), yb = mapY(R, Math.log10(w[4]), Y0, Y1);
        if (w[5]) { const Xh = mapX(R, Math.log10(w[5]), X0, X1); ctx.strokeStyle = c; ctx.setLineDash([2, 3]); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(X, (ya + yb) / 2); ctx.lineTo(Xh, (ya + yb) / 2); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = c; ctx.fillRect(Xh - 1, (ya + yb) / 2 - 4, 2, 8); }
        ctx.fillStyle = c; ctx.globalAlpha = i === sel ? 1 : 0.75; roundRect(ctx, X - 5, yb - 3, 10, Math.max(6, ya - yb + 6), 4); ctx.fill(); ctx.globalAlpha = 1;
        if (i === sel) { ctx.strokeStyle = T.fg; ctx.lineWidth = 1.5; roundRect(ctx, X - 7, yb - 5, 14, Math.max(10, ya - yb + 10), 5); ctx.stroke(); }
        const lb = LBL[w[0]] || [0.5, "l"], ly = yb + (ya - yb) * lb[0] + 4; label(ctx, T, w[0], lb[1] === "r" ? X - 9 : X + 9, ly, lb[1] === "r" ? "right" : "left", i === sel ? T.fg : T.muted, i === sel ? "600 10.5px Inter, sans-serif" : "10px Inter, sans-serif");
      });
      const w = WF[sel], eta = [w[3] / w[2], w[4] / w[2]];
      readout.innerHTML = `<b>${w[0]}</b> (${w[1]}): ${w[6]} Spectral efficiency ${eta[0] === eta[1] ? fmt(eta[0], "b/s/Hz") : fmt(eta[0], "") + " to " + fmt(eta[1], "b/s/Hz")}` +
        (w[5] ? `; counted over the whole hop span, ${fmt(w[4] / w[5], "b/s/Hz")}.` : ".") + " Tactical waveforms sit far below the commercial ones on purpose: they spend bandwidth and power on range, jam resistance and robustness instead of rate.";
    }
    canvas.addEventListener("click", ev => {
      const [x, y] = P(ev); let bi = sel, bd = 1e9;
      WF.forEach((w, i) => { const X = mapX(R, Math.log10(w[2]), X0, X1), Y = (mapY(R, Math.log10(w[3]), Y0, Y1) + mapY(R, Math.log10(w[4]), Y0, Y1)) / 2, d = Math.hypot(x - X, y - Y); if (d < bd) { bd = d; bi = i; } });
      sel = bi; draw();
    });
    draw();
  }

  // ================================================================== T7. Link 16: frame, slot, pulse
  function l16Demo(root) {
    const W0 = 760, H0 = 400;
    const st = { view: "slot", pack: "std", rrn: 9, range: "normal", seed: 1 };
    const PACK = { std: [3, 2, "standard, double pulse"], p2s: [6, 1, "packed-2, single pulse"], p2d: [6, 2, "packed-2, double pulse"], p4: [12, 1, "packed-4, single pulse"] };
    const c0 = selectCtrl("Zoom level", [["frame", "12 s frame: 1536 time slots"], ["slot", "one 7.8125 ms time slot"], ["pulse", "pulses and frequency hops"]], v => { st.view = v; upd(); });
    c0.sel.value = "slot";
    const c1 = selectCtrl("Packing", Object.entries(PACK).map(([k, v]) => [k, v[2] + " (" + v[0] + " words)"]), v => { st.pack = v; upd(); });
    const c2 = selectCtrl("Range mode", [["normal", "normal (300 nmi)"], ["ext", "extended (500 nmi)"]], v => { st.range = v; upd(); });
    const s0 = sl("Recurrence rate number RRN of a slot block", 0, 15, 1, st.rrn, v => v + " → 2^" + v + " slots per epoch", v => { st.rrn = v; upd(); });
    const { ctx, readout } = setup(root, W0, H0, [c0.row, c1.row, c2.row, s0.row],
      "A schematic of Link 16 timing from public descriptions. Frame: 1536 slots in 12 s, interleaved sets A, B, C; the highlighted slots belong to one block (set A, index 0) at the chosen recurrence rate. Slot: an approximate budget of the 7.8125 ms (jitter, synchronisation, header, data pulses, propagation guard). Pulses: 6.4 µs bursts every 13 µs, each on a new frequency among 51 channels in three sub-bands that leave gaps around 1030 and 1090 MHz.");
    const upd = throttled(draw);
    const FREQ = []; for (let f = 969; f <= 1008; f += 3) FREQ.push(f); for (let f = 1053; f <= 1065; f += 3) FREQ.push(f); for (let f = 1113; f <= 1206; f += 3) FREQ.push(f);
    function draw() {
      const T = theme(), [words, rep] = PACK[st.pack], slot = 7.8125, pul = 0.013;
      frame(ctx, T, W0, H0);
      const syncP = 40, hdrP = 16 * rep, dataP = words * 31 * rep, guard = st.range === "normal" ? 556e3 / C0 * 1e3 : 926e3 / C0 * 1e3;
      const tSync = syncP * pul, tHdr = hdrP * pul, tData = dataP * pul, used = tSync + tHdr + tData + guard, jit = slot - used;
      const rate = words * 75 / (slot * 1e-3), perEpoch = Math.pow(2, st.rrn), upd_s = 768 / perEpoch, blockRate = perEpoch * words * 70 / 768;
      if (st.view === "frame") {
        const R = { x: 40, y: 50, w: 680, h: 300 }, cols = 64, rows = 24, cw = R.w / cols, rh = R.h / rows, every = Math.pow(2, 15 - st.rrn);
        title(ctx, T, "One 12-second frame: 1536 slots (A0 B0 C0 A1 B1 C1 …), read left to right, top to bottom", R.x, 30);
        for (let s = 0; s < 1536; s++) {
          const set = s % 3, idx = Math.floor(s / 3), on = set === 0 && idx % every === 0, cx = R.x + (s % cols) * cw, cy = R.y + Math.floor(s / cols) * rh;
          ctx.fillStyle = on ? T.H : [T.E, T.acc, T.violet][set]; ctx.globalAlpha = on ? 1 : 0.18; ctx.fillRect(cx + 0.5, cy + 0.5, cw - 1, rh - 1); ctx.globalAlpha = 1;
        }
        legend(ctx, T, R.x, R.y + R.h + 22, [[T.E, "set A"]]); legend(ctx, T, R.x + 60, R.y + R.h + 22, [[T.acc, "set B"]]); legend(ctx, T, R.x + 120, R.y + R.h + 22, [[T.violet, "set C"]]);
        legend(ctx, T, R.x + 180, R.y + R.h + 22, [[T.H, `block A-0-${st.rrn}: ${perEpoch >= 64 ? perEpoch / 64 + " slot(s) per frame" : "fewer than one slot per frame (1 every " + (64 / perEpoch) + " frames)"}`]]);
      } else if (st.view === "slot") {
        const R = { x: 40, y: 120, w: 680, h: 60 }, sx = t => R.x + t / slot * R.w;
        title(ctx, T, `Inside one time slot (${PACK[st.pack][2]}, ${st.range} range): approximate budget`, R.x, 40);
        const segs = [["jitter", Math.max(0, jit), T.line], ["sync + refinement", tSync, T.acc], ["header", tHdr, T.violet], ["data pulses", tData, T.E], ["propagation guard", guard, T.amber]];
        let t = 0; segs.forEach(([n, d, c], i) => {
          ctx.fillStyle = c; ctx.globalAlpha = 0.85; ctx.fillRect(sx(t), R.y, Math.max(0, sx(t + d) - sx(t)), R.h); ctx.globalAlpha = 1;
          const xm = sx(t + d / 2); ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(xm, R.y + R.h); ctx.lineTo(xm, R.y + R.h + 20 + 18 * (i % 2)); ctx.stroke();
          label(ctx, T, `${n}: ${d.toFixed(2)} ms`, xm, R.y + R.h + 32 + 18 * (i % 2), "center", c === T.line ? T.muted : c, "600 10.5px Inter, sans-serif");
          t += d;
        });
        ctx.strokeStyle = T.border; ctx.strokeRect(R.x, R.y, R.w, R.h);
        axes(ctx, T, { x: R.x, y: R.y + R.h + 80, w: R.w, h: 0.01 }, 0, slot, 0, 1, "time within the slot (ms)", "", { ny: 1, fy: () => "" });
        if (jit < 0) label(ctx, T, "does not fit in 7.8125 ms: this packing cannot be combined with this range mode", R.x, R.y - 16, "left", BAD, "600 11px Inter, sans-serif");
        label(ctx, T, `${syncP + hdrP + dataP} pulses × 13 µs = ${((syncP + hdrP + dataP) * pul).toFixed(2)} ms on air; ${words} words × 31 RS symbols${rep > 1 ? ", each sent twice" : ""}`, R.x, R.y + R.h + 140, "left", T.muted);
      } else {
        const R = { x: 70, y: 50, w: 650, h: 290 }, np = 24, r = rng(st.seed * 11 + 3);
        title(ctx, T, "The first 24 message pulses: one hop per pulse", R.x, 30);
        axes(ctx, T, R, 0, np * 13, 960, 1215, "time (µs)", "frequency (MHz)", { fy: v => +v.toFixed(0) });
        ctx.fillStyle = T.dark ? "rgba(255,179,71,.14)" : "rgba(224,123,0,.10)";
        [[1008, 1053], [1065, 1113]].forEach(([a, b]) => { const ya = mapY(R, b, 960, 1215), yb = mapY(R, a, 960, 1215); ctx.fillRect(R.x, ya, R.w, yb - ya); });
        label(ctx, T, "gap protecting 1030 MHz (IFF)", R.x + R.w - 6, mapY(R, 1030, 960, 1215), "right", T.amber); label(ctx, T, "gap protecting 1090 MHz (IFF)", R.x + R.w - 6, mapY(R, 1089, 960, 1215), "right", T.amber);
        FREQ.forEach(f => { ctx.fillStyle = T.grid; ctx.fillRect(R.x, mapY(R, f, 960, 1215), R.w, 1); });
        for (let i = 0; i < np; i++) { const f = FREQ[Math.floor(r() * 51)], x0 = mapX(R, 13 * i, 0, np * 13), x1 = mapX(R, 13 * i + 6.4, 0, np * 13), y = mapY(R, f, 960, 1215); ctx.fillStyle = T.E; ctx.fillRect(x0, y - 3, x1 - x0, 6); }
      }
      readout.innerHTML = `${PACK[st.pack][2]}: ${words} words of 75 bits (70 data + 5 parity) per slot → <b>${fmtBps(rate)}</b> if a terminal owned every slot. ` +
        `A block with RRN ${st.rrn} gets 2^${st.rrn} = ${perEpoch} slots per 12.8-minute epoch: one transmission every <b>${upd_s >= 1 ? fmt(upd_s, "s") : fmtT(upd_s)}</b>, about <b>${fmtBps(blockRate)}</b> of message data. ` +
        (st.view === "slot" ? `The propagation guard (${guard.toFixed(2)} ms for ${st.range === "normal" ? "300" : "500"} nmi) lets the farthest receiver finish hearing the slot before the next one starts; ${jit >= 0 ? "what is left (" + jit.toFixed(2) + " ms) becomes random start jitter, which makes the transmission time unpredictable to an interceptor." : "no time is left, so this combination is not allowed."}` :
          st.view === "pulse" ? `Each 6.4 µs pulse carries one 32-chip CCSK symbol (5 bits) at 5 Mchip/s and lands on a different frequency: ${fmt(1 / 13e-6, "hops/s")}. A jammer must cover all 51 channels to hit every pulse, and Reed-Solomon coding repairs the ones it does hit.` :
            "Network design is the art of giving every platform's message types (NPGs) enough slots at the right recurrence rate without overlapping.");
    }
    const b = button("New hop pattern", () => { st.seed++; upd(); }); root.querySelector(".nf-controls").append(b);
    draw();
  }

  // ================================================================== T8. CCSK: 32 shifts of one sequence
  function ccskDemo(root) {
    const W0 = 760, H0 = 410;
    const st = { ec: -5, sym: 13, seed: 1 };
    // a 32-chip sequence with low periodic sidelobes (searched deterministically; the real Link 16 sequence is specified in the standard)
    const S0 = (() => { const r = rng(2024); let best = null, bv = 99; for (let t = 0; t < 4000; t++) { const s = Array.from({ length: 32 }, () => r() < 0.5 ? 1 : -1); let m = 0; for (let k = 1; k < 32; k++) { let c = 0; for (let i = 0; i < 32; i++) c += s[i] * s[(i + k) % 32]; m = Math.max(m, Math.abs(c)); } if (m < bv) { bv = m; best = s; } } return best; })();
    const shift = v => S0.map((_, i) => S0[(i + v) % 32]);
    const s0 = sl("Chip energy to noise Ec/N0", -15, 5, 0.5, st.ec, v => v + " dB → Eb/N0 = " + (v + 10 * Math.log10(32 / 5)).toFixed(1) + " dB", v => { st.ec = v; upd(); });
    const s1 = sl("Transmitted 5-bit symbol", 0, 31, 1, st.sym, v => v + " = " + v.toString(2).padStart(5, "0"), v => { st.sym = v; upd(); });
    const { ctx, readout } = setup(root, W0, H0, [s0.row, s1.row],
      "Cyclic code-shift keying: the 5-bit symbol v is sent as the base 32-chip sequence rotated by v chips. The receiver correlates the noisy chips with all 32 rotations and picks the largest. Top: base sequence and the transmitted rotation. Bottom left: the 32 correlator outputs for one noisy pulse. Bottom right: CCSK symbol error rate from simulation (coherent detection, 4000 pulses per point, shown down to where errors become too rare to count), with BPSK for reference.");
    const R0 = { x: 60, y: 36, w: 670, h: 60 }, R1 = { x: 60, y: 160, w: 330, h: 180 }, R2 = { x: 450, y: 160, w: 280, h: 180 }, upd = throttled(draw);
    const curve = (() => { const r = rng(7), xs = [], ys = []; for (let e = -15; e <= 0; e += 1) { const sg = Math.sqrt(1 / (2 * lin(e))); let err = 0; const n = 4000; for (let t = 0; t < n; t++) { const v = Math.floor(r() * 32), x = shift(v).map(c => c + sg * gauss(r)); let bi = 0, bv = -1e9; for (let u = 0; u < 32; u++) { let c = 0; for (let i = 0; i < 32; i++) c += x[i] * S0[(i + u) % 32]; if (c > bv) { bv = c; bi = u; } } if (bi !== v) err++; } if (err < 8) break; xs.push(e + 10 * Math.log10(32 / 5)); ys.push(Math.log10(err / n)); } return [xs, ys]; })();
    function draw() {
      const T = theme(), r = rng(st.seed * 97 + st.sym + 50 * st.ec), sg = Math.sqrt(1 / (2 * lin(st.ec))), tx = shift(st.sym), x = tx.map(c => c + sg * gauss(r));
      frame(ctx, T, W0, H0);
      title(ctx, T, "Base sequence (top) and transmitted rotation by " + st.sym + " chips (bottom)", R0.x, 24);
      const cw = R0.w / 32;
      [[S0, T.line, 0], [tx, T.E, 1]].forEach(([s, c, k]) => { const yb = R0.y + (k ? 0.75 : 0.25) * R0.h; ctx.fillStyle = c; s.forEach((v, i) => ctx.fillRect(R0.x + i * cw + 1, v > 0 ? yb - R0.h * 0.2 : yb, cw - 2, R0.h * 0.2)); });
      const out = []; for (let u = 0; u < 32; u++) { let c = 0; for (let i = 0; i < 32; i++) c += x[i] * S0[(i + u) % 32]; out.push(c / 32); }
      let bi = 0; out.forEach((v, i) => { if (v > out[bi]) bi = i; });
      title(ctx, T, "Correlation with each of the 32 rotations", R1.x, R1.y - 12);
      axes(ctx, T, R1, -0.5, 31.5, -0.6, 1.4, "hypothesis u", "output", { nx: 8, fx: v => Math.round(v), fy: v => +v.toFixed(1) });
      const Y0 = mapY(R1, 0, -0.6, 1.4);
      out.forEach((v, i) => { const X = mapX(R1, i, -0.5, 31.5), Y = mapY(R1, clamp(v, -0.6, 1.4), -0.6, 1.4); ctx.fillStyle = i === bi ? (bi === st.sym ? T.acc : BAD) : i === st.sym ? T.E : T.line; ctx.fillRect(X - 3.5, Math.min(Y, Y0), 7, Math.abs(Y - Y0)); });
      title(ctx, T, "Symbol error rate (32-ary CCSK)", R2.x, R2.y - 12);
      const ex0 = -7, ex1 = 14, bp = curve[0].map(x => Math.log10(Qf(Math.sqrt(2 * lin(x)))));
      axes(ctx, T, R2, ex0, ex1, -4, 0, "Eb/N0 (dB)", "error rate", { nx: 4, fx: v => +v.toFixed(0), fy: v => v === 0 ? "1" : "1e" + Math.round(v) });
      const bx = []; for (let e = ex0; e <= ex1; e += 0.25) bx.push(e);
      plotLines(ctx, R2, bx, [{ y: bx.map(x => Math.log10(Qf(Math.sqrt(2 * lin(x))))), c: T.line, w: 1.4, dash: [4, 3] }], ex0, ex1, -4, 0);
      plotLines(ctx, R2, curve[0], [{ y: curve[1], c: T.E, w: 2 }], ex0, ex1, -4, 0);
      legend(ctx, T, R2.x + 8, R2.y + R2.h - 24, [[T.E, "CCSK symbol error rate", "line"], [T.line, "BPSK bit error rate", "line"]]);
      mark(ctx, T, R2, mapX(R2, st.ec + 10 * Math.log10(32 / 5), ex0, ex1), T.amber, "now", 0);
      let side = 0; for (let k = 1; k < 32; k++) { let c = 0; for (let i = 0; i < 32; i++) c += S0[i] * S0[(i + k) % 32]; side = Math.max(side, Math.abs(c)); }
      readout.innerHTML = `Decided symbol <b>${bi}</b> (${bi.toString(2).padStart(5, "0")}): <b>${bi === st.sym ? "correct" : "error"}</b>. ` +
        `This base sequence's largest periodic sidelobe is ${side}/32, so the 31 wrong hypotheses stay well below the right one when noise is low. ` +
        `Each pulse carries 5 bits on 32 chips: Eb/N0 is Ec/N0 + ${(10 * Math.log10(32 / 5)).toFixed(1)} dB. CCSK behaves like near-orthogonal 32-ary signalling: it needs less Eb/N0 than BPSK for the same error rate and gives each pulse a built-in spreading gain. Chip errors caused by a jammer within one pulse are absorbed by the correlation, and lost pulses by the Reed-Solomon code.`;
    }
    const b = button("New noise", () => { st.seed++; upd(); }); root.querySelector(".nf-controls").append(b);
    draw();
  }

  // ================================================================== T9. automatic modulation classification with cumulants
  function amcDemo(root) {
    const W0 = 760, H0 = 420;
    const st = { mod: "QPSK", snr: 10, N: 1024, cfo: 0, norm: "corr", seed: 1 };
    const sq = M => { const m = Math.sqrt(M), pts = []; for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) pts.push([2 * i - m + 1, 2 * j - m + 1]); const p = pts.reduce((s, q) => s + q[0] ** 2 + q[1] ** 2, 0) / M; return pts.map(q => [q[0] / Math.sqrt(p), q[1] / Math.sqrt(p)]); };
    const psk = (M, o) => Array.from({ length: M }, (_, k) => [Math.cos(o + TAU * k / M), Math.sin(o + TAU * k / M)]);
    const MODS = { BPSK: psk(2, 0), QPSK: psk(4, Math.PI / 4), "8PSK": psk(8, 0), "16QAM": sq(16), "64QAM": sq(64) }, NAMES = Object.keys(MODS);
    function cum(re, im, s2) {
      const n = re.length; let c20r = 0, c20i = 0, c21 = 0, m40r = 0, m40i = 0, m42 = 0;
      for (let k = 0; k < n; k++) { const a = re[k], b = im[k], a2 = a * a - b * b, b2 = 2 * a * b, p = a * a + b * b; c20r += a2; c20i += b2; c21 += p; m40r += a2 * a2 - b2 * b2; m40i += 2 * a2 * b2; m42 += p * p; }
      c20r /= n; c20i /= n; c21 /= n; m40r /= n; m40i /= n; m42 /= n;
      const c40r = m40r - 3 * (c20r * c20r - c20i * c20i), c40i = m40i - 3 * 2 * c20r * c20i, c42 = m42 - (c20r * c20r + c20i * c20i) - 2 * c21 * c21;
      const d = Math.max(1e-9, c21 - s2); return [c42 / (d * d), Math.hypot(c40r, c40i) / (d * d)];
    }
    const THEO = NAMES.map(nm => { const P = MODS[nm]; return cum(P.map(p => p[0]), P.map(p => p[1]), 0); });
    function gen(nm, N, snr, cfo, r) {
      const P = MODS[nm], s = Math.sqrt(0.5 / lin(snr)), ph0 = TAU * r(), re = new Float64Array(N), im = new Float64Array(N);
      for (let k = 0; k < N; k++) { const q = P[Math.floor(r() * P.length)], ph = ph0 + TAU * cfo * k, c = Math.cos(ph), si = Math.sin(ph); re[k] = q[0] * c - q[1] * si + s * gauss(r); im[k] = q[0] * si + q[1] * c + s * gauss(r); }
      return [re, im];
    }
    const classify = f => { let bi = 0, bd = 1e9; THEO.forEach((t, i) => { const d = Math.hypot(f[0] - t[0], f[1] - t[1]); if (d < bd) { bd = d; bi = i; } }); return bi; };
    const c0 = selectCtrl("True modulation", NAMES.map(n => [n, n]), v => { st.mod = v; upd(); }); c0.sel.value = "QPSK";
    const s0 = sl("SNR (Es/N0)", -5, 25, 1, st.snr, v => v + " dB", v => { st.snr = v; upd(); });
    const c1 = selectCtrl("Symbols observed", [["128", "128"], ["256", "256"], ["512", "512"], ["1024", "1024"], ["4096", "4096"]], v => { st.N = +v; upd(); }); c1.sel.value = "1024";
    const s1 = sl("Residual frequency offset", 0, 0.01, 0.0005, st.cfo, v => (1000 * v).toFixed(1) + " × 10⁻³ cycles/symbol", v => { st.cfo = v; upd(); });
    const c2 = selectCtrl("Normalisation", [["corr", "subtract known noise power from C21"], ["raw", "raw C21 (noise power unknown)"]], v => { st.norm = v; upd(); });
    const { ctx, readout } = setup(root, W0, H0, [c0.row, s0.row, c1.row, s1.row, c2.row],
      "Left: received symbols (after timing recovery, unknown carrier phase). Middle: the two fourth-order cumulant features, C42 and |C40|, both divided by C21²; each modulation has a theoretical point (circles) and the classifier picks the nearest one. Gaussian noise has all higher-order cumulants zero, so noise pulls estimates towards the origin. Right: confusion matrix from 40 independent trials per modulation at the current settings.");
    const R1 = { x: 20, y: 40, w: 220, h: 220 }, R2 = { x: 300, y: 40, w: 220, h: 220 }, R3 = { x: 560, y: 60, w: 180, h: 180 }, upd = throttled(draw);
    function draw() {
      const T = theme(), r = rng(st.seed * 131 + st.snr * 7 + st.N), s2 = st.norm === "corr" ? 1 / lin(st.snr) : 0;
      const [re, im] = gen(st.mod, st.N, st.snr, st.cfo, r), f = cum(re, im, s2), dec = classify(f);
      frame(ctx, T, W0, H0);
      title(ctx, T, "Received symbols", R1.x, 26);
      ctx.strokeStyle = T.border; ctx.strokeRect(R1.x, R1.y, R1.w, R1.h); ctx.fillStyle = T.E; ctx.globalAlpha = 0.55;
      const lim = 1.9; for (let k = 0; k < Math.min(st.N, 1500); k++) { const X = R1.x + (re[k] / lim + 1) / 2 * R1.w, Y = R1.y + (1 - im[k] / lim) / 2 * R1.h; if (X > R1.x && X < R1.x + R1.w && Y > R1.y && Y < R1.y + R1.h) ctx.fillRect(X - 1, Y - 1, 2, 2); }
      ctx.globalAlpha = 1;
      title(ctx, T, "Feature plane", R2.x, 26);
      axes(ctx, T, R2, -2.3, 0.3, -0.1, 2.3, "C42 / C21²", "|C40| / C21²", { nx: 4, fy: v => +v.toFixed(1), fx: v => +v.toFixed(1), ylOff: 32 });
      THEO.forEach((t, i) => { const X = mapX(R2, t[0], -2.3, 0.3), Y = mapY(R2, t[1], -0.1, 2.3); ctx.strokeStyle = i === dec ? T.acc : T.line; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(X, Y, 6, 0, 7); ctx.stroke(); label(ctx, T, NAMES[i], X + 8, Y - 6, "left", T.muted); });
      const gx = mapX(R2, 0, -2.3, 0.3), gy = mapY(R2, 0, -0.1, 2.3); ctx.fillStyle = T.line; ctx.fillRect(gx - 2, gy - 2, 4, 4); label(ctx, T, "noise", gx - 4, gy - 6, "right", T.muted);
      const fx = mapX(R2, clamp(f[0], -2.3, 0.3), -2.3, 0.3), fy = mapY(R2, clamp(f[1], -0.1, 2.3), -0.1, 2.3);
      ctx.fillStyle = NAMES[dec] === st.mod ? T.acc : BAD; ctx.beginPath(); ctx.arc(fx, fy, 5, 0, 7); ctx.fill();
      // confusion matrix
      const M = NAMES.map(() => NAMES.map(() => 0)), rr = rng(st.seed * 7 + 3), nt = 40;
      NAMES.forEach((nm, i) => { for (let t = 0; t < nt; t++) { const [a, b] = gen(nm, st.N, st.snr, st.cfo, rr); M[i][classify(cum(a, b, s2))]++; } });
      title(ctx, T, "Confusion matrix (true → decided)", R3.x - 10, 26);
      const cs = R3.w / 5; let acc = 0;
      NAMES.forEach((nm, i) => {
        label(ctx, T, nm, R3.x - 4, R3.y + (i + 0.6) * cs, "right", T.muted); label(ctx, T, nm, R3.x + (i + 0.5) * cs, R3.y - 6, "center", T.muted, "9.5px Inter, sans-serif");
        NAMES.forEach((_, j) => { const v = M[i][j] / nt; if (i === j) acc += v; ctx.fillStyle = i === j ? T.acc : BAD; ctx.globalAlpha = 0.08 + 0.85 * v; ctx.fillRect(R3.x + j * cs + 1, R3.y + i * cs + 1, cs - 2, cs - 2); ctx.globalAlpha = 1; if (v > 0) label(ctx, T, (100 * v).toFixed(0), R3.x + (j + 0.5) * cs, R3.y + (i + 0.62) * cs, "center", T.fg, "10px Inter, sans-serif"); });
      });
      readout.innerHTML = `Estimated features (C42, |C40|)/C21² = (${f[0].toFixed(2)}, ${f[1].toFixed(2)}) → decided <b>${NAMES[dec]}</b> (${NAMES[dec] === st.mod ? "correct" : "wrong"}). Average accuracy over the matrix: <b>${(100 * acc / 5).toFixed(0)} %</b>. ` +
        (st.cfo > 0.001 ? "A residual frequency offset spins the constellation during the observation and averages C40 towards zero: QPSK starts to look like 8-PSK. Cumulant classifiers need good carrier-frequency recovery first (C42 does not care). " : "") +
        (st.norm === "raw" ? "Without subtracting the noise power, C21 is inflated by noise and every feature shrinks towards the origin at low SNR. " : "") +
        "16-QAM and 64-QAM sit close together (−0.68 and −0.62 for both features), so separating them needs many symbols or higher-order (sixth-order) cumulants.";
    }
    const b = button("New trial", () => { st.seed++; upd(); }); root.querySelector(".nf-controls").append(b);
    draw();
  }

  // ================================================================== T10. line of sight, relays and timing for an airborne data link
  function tdlDemo(root) {
    const W0 = 760, H0 = 420;
    const st = { h1: 9, h2: 0.03, d: 400, relay: "none", hr: 9, mode: "normal" };
    const KR = 4 / 3 * 6371e3;
    const s0 = sl("Altitude of unit A (left)", 0, 15, 0.1, st.h1, v => v.toFixed(1) + " km", v => { st.h1 = v; upd(); });
    const s1 = sl("Altitude of unit B (right)", 0, 15, 0.01, st.h2, v => v < 1 ? (v * 1000).toFixed(0) + " m" : v.toFixed(1) + " km", v => { st.h2 = v; upd(); });
    const s2 = sl("Ground distance between them", 20, 1200, 10, st.d, v => v + " km (" + (v / 1.852).toFixed(0) + " nmi)", v => { st.d = v; upd(); });
    const c0 = selectCtrl("Relay", [["none", "none"], ["air", "airborne relay half-way"]], v => { st.relay = v; upd(); });
    const s3 = sl("Relay altitude", 1, 15, 0.5, st.hr, v => v.toFixed(1) + " km", v => { st.hr = v; upd(); });
    const c1 = selectCtrl("Range mode", [["normal", "normal (300 nmi)"], ["ext", "extended (500 nmi)"]], v => { st.mode = v; upd(); });
    const { ctx, readout } = setup(root, W0, H0, [s0.row, s1.row, s2.row, c0.row, s3.row, c1.row],
      "Side view over a 4/3-Earth (standard refraction), with heights exaggerated relative to distance. A link at L-band needs an unobstructed line of sight. A relay aircraft can bridge two units that cannot see each other, at the cost of a second time slot. Below: path loss and received power at 1.1 GHz for 200 W and 0 dBi antennas, and the one-way propagation time against the slot's propagation guard.");
    const R = { x: 40, y: 40, w: 680, h: 230 }, upd = throttled(draw);
    const horizon = h => Math.sqrt(2 * KR * h * 1e3) / 1e3;
    function draw() {
      const T = theme(), D = st.d * 1e3, drop = s => s * (D - s) / (2 * KR);
      const zmax = Math.max(st.h1, st.h2, st.relay === "air" ? st.hr : 0) * 1e3 + drop(D / 2) * 0 + 2000, bul = drop(D / 2);
      const X = s => R.x + s / D * R.w, Z = z => R.y + R.h - (z + bul) / (zmax + bul) * R.h * 0.95;
      // earth surface heights relative to chord between ground points: surface = +drop(s) (bulge)
      frame(ctx, T, W0, H0);
      title(ctx, T, "Line of sight over the curved Earth (vertical scale exaggerated)", R.x, 26);
      ctx.beginPath(); ctx.moveTo(X(0), R.y + R.h); for (let i = 0; i <= 100; i++) { const s = D * i / 100; ctx.lineTo(X(s), Z(drop(s) - bul)); } ctx.lineTo(X(D), R.y + R.h); ctx.closePath();
      ctx.fillStyle = T.dark ? "rgba(61,214,198,.14)" : "rgba(15,157,148,.12)"; ctx.fill();
      const P = [[0, st.h1 * 1e3], [D, st.h2 * 1e3]], pt = ([s, h]) => [X(s), Z(drop(s) - bul + h)];
      const losClear = (a, b) => { for (let i = 1; i < 200; i++) { const u = i / 200, s = a[0] + (b[0] - a[0]) * u, zl = (drop(a[0]) + a[1]) + ((drop(b[0]) + b[1]) - (drop(a[0]) + a[1])) * u; if (zl < drop(s)) return false; } return true; };
      const seg = (a, b) => { const ok = losClear(a, b), [x0, y0] = pt(a), [x1, y1] = pt(b); ctx.strokeStyle = ok ? T.acc : BAD; ctx.lineWidth = 2; ctx.setLineDash(ok ? [] : [5, 4]); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.setLineDash([]); return ok; };
      let ok1, ok2 = true, direct = losClear(P[0], P[1]);
      const Rl = [D / 2, st.hr * 1e3];
      if (st.relay === "air") { ok1 = seg(P[0], Rl); ok2 = seg(Rl, P[1]); } else ok1 = seg(P[0], P[1]);
      [[P[0], "A", T.E], [P[1], "B", T.H]].concat(st.relay === "air" ? [[Rl, "relay", T.violet]] : []).forEach(([p, n, c]) => { const [x, y] = pt(p); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill(); label(ctx, T, n, x + (p[0] > D * 0.9 ? -8 : 8), y - 8, p[0] > D * 0.9 ? "right" : "left", c, "600 11px Inter, sans-serif"); });
      // budget
      const f = 1.1e9, lam = C0 / f, slant = (a, b) => Math.hypot(b[0] - a[0], (drop(b[0]) + b[1]) - (drop(a[0]) + a[1])) || 1, fspl = d => 20 * Math.log10(4 * Math.PI * d / lam);
      const hops = st.relay === "air" ? [[P[0], Rl], [Rl, P[1]]] : [[P[0], P[1]]], noise = -174 + 10 * Math.log10(5e6) + 6;
      const lines = hops.map(([a, b]) => { const d = slant(a, b); return [d, fspl(d), 53 - fspl(d) - noise, d / C0]; });
      const guard = (st.mode === "normal" ? 556e3 : 926e3) / C0, hz = horizon(st.h1) + horizon(st.h2);
      const Rb = { x: 40, y: 300, w: 680 };
      lines.forEach(([d, L, snr, t], i) => {
        const y = Rb.y + 22 * i; label(ctx, T, `${hops.length > 1 ? (i ? "relay → B" : "A → relay") : "A → B"}: ${(d / 1e3).toFixed(0)} km, path loss ${L.toFixed(1)} dB, chip SNR in 5 MHz ${fmtDb(snr)}, delay ${fmtT(t)}`, Rb.x, y, "left", T.fg);
        const bx = Rb.x + 520, bw = 160; ctx.strokeStyle = T.border; ctx.strokeRect(bx, y - 10, bw, 10); ctx.fillStyle = t <= guard ? T.acc : BAD; ctx.fillRect(bx, y - 10, Math.min(bw, bw * t / guard), 10);
      });
      label(ctx, T, `bars: one-way delay against the ${st.mode === "normal" ? "300" : "500"} nmi propagation guard (${fmtT(guard)})`, Rb.x + 680, Rb.y + 22 * lines.length + 8, "right", T.muted, "9.5px Inter, sans-serif");
      const allOk = ok1 && ok2 && lines.every(l => l[3] <= guard);
      readout.innerHTML = `Radio horizon: A sees ${horizon(st.h1).toFixed(0)} km, B sees ${horizon(st.h2).toFixed(0)} km, so a direct link reaches at most <b>${hz.toFixed(0)} km</b> (${(hz / 1.852).toFixed(0)} nmi); ` +
        `the direct path here is <b>${direct ? "clear" : "blocked by the Earth"}</b>. ` + (st.relay === "air" ? `Through the relay: <b>${ok1 && ok2 ? "both hops clear" : "a hop is blocked"}</b>, at the price of a relay slot pair (half the capacity on that message flow) and one extra slot of latency. ` : "") +
        (allOk ? "Within line of sight, path loss at L-band is modest: the range limit of a data link like Link 16 is geometry and timing, not power." : "Some hop fails: either the Earth blocks it or the propagation delay exceeds the guard of the selected range mode.") +
        ` This is why airborne platforms (AWACS, tankers, high-flying fighters) act as relays and network time references for units on the surface.`;
    }
    draw();
  }

  // ================================================================== T11. MANET: moving nodes, links and routes
  function manetDemo(root) {
    const W0 = 760, H0 = 430;
    const st = { n: 20, range: 5, speed: 30, routing: "pro", t: 0 };
    const L = 20; // km square
    const s0 = sl("Nodes", 6, 40, 1, st.n, v => v, v => { st.n = v; init(); });
    const s1 = sl("Radio range", 2, 10, 0.5, st.range, v => v + " km", v => { st.range = v; });
    const s2 = sl("Node speed", 0, 300, 5, st.speed, v => v + " m/s", v => { st.speed = v; });
    const c0 = selectCtrl("Routing protocol", [["pro", "proactive (OLSR-like): keep routes to everyone"], ["re", "reactive (AODV-like): find a route when needed"]], v => { st.routing = v; reset(); });
    const { ctx, readout } = setup(root, W0, H0, [s0.row, s1.row, s2.row, c0.row],
      "A mobile ad hoc network in a 20 km × 20 km area, simulated 10× faster than real time with random-waypoint motion. Grey lines: links (within radio range). Highlighted: the shortest-hop route from the source (green) to the destination (red). Right: the fraction of node pairs that can reach each other, the route's hop count, and a rough count of routing control messages per second for the two protocol families.");
    const R1 = { x: 20, y: 40, w: 340, h: 340 }, R2 = { x: 430, y: 50, w: 300, h: 130 }, R3 = { x: 430, y: 230, w: 300, h: 130 };
    let nodes = [], hist = [], prevAdj = null, changes = 0, breaks = 0, lastRoute = null, tAcc = 0, ctrl = 0;
    function init() { const r = rng(42 + st.n); nodes = Array.from({ length: st.n }, () => ({ x: r() * L, y: r() * L, tx: r() * L, ty: r() * L })); reset(); }
    function reset() { hist = []; changes = 0; breaks = 0; lastRoute = null; tAcc = 0; ctrl = 0; prevAdj = null; }
    const rr = rng(7);
    function bfs(adj, s, t) { const prev = new Array(adj.length).fill(-1), seen = new Array(adj.length).fill(false); const q = [s]; seen[s] = true; while (q.length) { const u = q.shift(); if (u === t) break; for (const v of adj[u]) if (!seen[v]) { seen[v] = true; prev[v] = u; q.push(v); } } if (!seen[t]) return null; const p = [t]; while (p[0] !== s) p.unshift(prev[p[0]]); return p; }
    function comps(adj) { const c = new Array(adj.length).fill(-1); let k = 0; for (let i = 0; i < adj.length; i++) if (c[i] < 0) { const q = [i]; c[i] = k; while (q.length) { const u = q.pop(); for (const v of adj[u]) if (c[v] < 0) { c[v] = k; q.push(v); } } k++; } return c; }
    function step(dt) {
      const T = theme(), sim = dt * 10, n = nodes.length;
      nodes.forEach(p => { const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy), m = st.speed / 1000 * sim; if (d < m) { p.x = p.tx; p.y = p.ty; p.tx = rr() * L; p.ty = rr() * L; } else { p.x += dx / d * m; p.y += dy / d * m; } });
      const adj = nodes.map(() => []), key = new Set();
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y) <= st.range) { adj[i].push(j); adj[j].push(i); key.add(i * 100 + j); }
      if (prevAdj) { let c = 0; key.forEach(k => { if (!prevAdj.has(k)) c++; }); prevAdj.forEach(k => { if (!key.has(k)) c++; }); changes += c; }
      prevAdj = key;
      const route = bfs(adj, 0, n - 1);
      if (lastRoute && (!route || lastRoute.some((u, i) => i && !key.has(Math.min(u, lastRoute[i - 1]) * 100 + Math.max(u, lastRoute[i - 1]))))) breaks++;
      lastRoute = route;
      const cp = comps(adj), sizes = {}; cp.forEach(c => sizes[c] = (sizes[c] || 0) + 1); let pairs = 0; Object.values(sizes).forEach(s => pairs += s * (s - 1)); const conn = pairs / (n * (n - 1));
      tAcc += sim;
      // rough control-message model (messages per second of simulated time)
      const hello = n / 2, pro = hello + n * Math.max(1, n / 4) / 5, re = hello + (breaks / Math.max(tAcc, 1)) * (n + (route ? route.length : 3));
      if (Math.floor(tAcc) !== Math.floor(tAcc - sim)) { hist.push([conn, route ? route.length - 1 : NaN, pro, re]); if (hist.length > 60) hist.shift(); }
      frame(ctx, T, W0, H0);
      title(ctx, T, `${n} nodes, ${st.range} km range`, R1.x, 26);
      ctx.strokeStyle = T.border; ctx.strokeRect(R1.x, R1.y, R1.w, R1.h);
      const px = p => [R1.x + p.x / L * R1.w, R1.y + p.y / L * R1.h];
      ctx.strokeStyle = T.grid; ctx.lineWidth = 1; ctx.strokeStyle = T.line; ctx.globalAlpha = 0.35;
      for (let i = 0; i < n; i++) for (const j of adj[i]) if (j > i) { const [a, b] = px(nodes[i]), [c, d] = px(nodes[j]); ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke(); }
      ctx.globalAlpha = 1;
      if (route) { ctx.strokeStyle = T.amber; ctx.lineWidth = 3; ctx.beginPath(); route.forEach((u, i) => { const [a, b] = px(nodes[u]); i ? ctx.lineTo(a, b) : ctx.moveTo(a, b); }); ctx.stroke(); }
      nodes.forEach((p, i) => { const [a, b] = px(p); ctx.fillStyle = i === 0 ? T.acc : i === n - 1 ? T.H : T.E; ctx.beginPath(); ctx.arc(a, b, i === 0 || i === n - 1 ? 6 : 4, 0, 7); ctx.fill(); });
      const xs = hist.map((_, i) => i), xm = Math.max(10, hist.length - 1);
      title(ctx, T, "Connectivity (green) and route hop count (amber)", R2.x, R2.y - 10);
      axes(ctx, T, R2, 0, xm, 0, 1, "", "pairs connected", { fx: () => "", fy: v => (100 * v).toFixed(0) + "%", ylOff: 42 });
      plotLines(ctx, R2, xs, [{ y: hist.map(h => h[0]), c: T.acc, w: 2 }, { y: hist.map(h => h[1] / 10), c: T.amber, w: 1.6 }], 0, xm, 0, 1);
      label(ctx, T, "hops: right scale ÷10", R2.x + R2.w, R2.y + R2.h + 14, "right", T.amber, "9.5px Inter, sans-serif");
      const ymax = Math.max(20, ...hist.map(h => Math.max(h[2], h[3]))) * 1.1;
      title(ctx, T, "Routing control messages per second (rough model)", R3.x, R3.y - 10);
      axes(ctx, T, R3, 0, xm, 0, ymax, "last minute of simulated time", "msg/s", { fx: () => "", fy: v => +v.toFixed(0), ylOff: 34 });
      plotLines(ctx, R3, xs, [{ y: hist.map(h => h[2]), c: T.violet, w: 2 }, { y: hist.map(h => h[3]), c: T.E, w: 2 }], 0, xm, 0, ymax);
      legend(ctx, T, R3.x + 8, R3.y + 14, [[T.violet, "proactive", "line"], [T.E, "reactive", "line"]]);
      readout.innerHTML = `${(100 * conn).toFixed(0)} % of node pairs connected; route source → destination: <b>${route ? (route.length - 1) + " hops" : "none (network partitioned)"}</b>. ` +
        `Link changes: ${(changes / Math.max(tAcc, 1)).toFixed(1)} per second, route breaks so far: ${breaks}. ` +
        `Proactive routing pays a steady overhead growing with N² to have every route ready at once; reactive routing is cheap when the topology is quiet but floods the network after every break, and the first packet waits for route discovery. Faster nodes (aircraft) favour designs that exploit position knowledge or broadcast, not route maintenance.`;
    }
    init(); runLoop(root, step); step(0);
  }

  // ================================================================== T12. airborne radio: Doppler, Doppler rate and pilot spacing
  function airDemo(root) {
    const W0 = 760, H0 = 420;
    const st = { f: 1.1e9, v1: 250, v2: 250, geo: "head", g: 3, rs: 100e3, np: 16, snr: 15, pre: "none", seed: 1 };
    const c0 = selectCtrl("Carrier", [["300e6", "300 MHz (UHF voice/data)"], ["1.1e9", "1.1 GHz (L-band data link)"], ["5e9", "5 GHz (C-band)"], ["15e9", "15 GHz (Ku-band)"]], v => { st.f = +v; upd(); }); c0.sel.value = "1.1e9";
    const s0 = sl("Speed of aircraft 1", 0, 700, 10, st.v1, v => v + " m/s (Mach " + (v / 300).toFixed(1) + ")", v => { st.v1 = v; upd(); });
    const s1 = sl("Speed of aircraft 2", 0, 700, 10, st.v2, v => v + " m/s", v => { st.v2 = v; upd(); });
    const c1 = selectCtrl("Geometry", [["head", "head-on (closing)"], ["cross", "crossing at 90°, 45° line of sight"], ["chase", "same direction (tail chase)"]], v => { st.geo = v; upd(); });
    const s2 = sl("Manoeuvre (radial acceleration)", 0, 9, 0.5, st.g, v => v + " g", v => { st.g = v; upd(); });
    const c2 = selectCtrl("Symbol rate", [["1e4", "10 ksym/s"], ["1e5", "100 ksym/s"], ["1e6", "1 Msym/s"], ["1e7", "10 Msym/s"]], v => { st.rs = +v; upd(); }); c2.sel.value = "1e5";
    const s3 = sl("Pilot spacing", 2, 256, 1, st.np, v => "1 pilot every " + v + " symbols", v => { st.np = v; upd(); });
    const s4 = sl("SNR", 0, 30, 1, st.snr, v => v + " dB", v => { st.snr = v; upd(); });
    const c3 = selectCtrl("Doppler pre-correction", [["none", "none"], ["nav", "from navigation data (5 % residual)"]], v => { st.pre = v; upd(); });
    const { ctx, readout } = setup(root, W0, H0, [c0.row, s0.row, s1.row, c1.row, s2.row, c2.row, s3.row, s4.row, c3.row],
      "A line-of-sight air-to-air channel is mostly a rotating phasor: the Doppler shift turns the phase steadily, and a manoeuvre changes the turning rate. Left: true channel phase over 160 symbols (line), noisy pilot measurements (dots) and the receiver's interpolated estimate (dashed). Right: QPSK symbols after dividing by that estimate (2000 symbols).");
    const R1 = { x: 60, y: 40, w: 400, h: 280 }, R2 = { x: 530, y: 50, w: 200, h: 200 }, upd = throttled(draw);
    function draw() {
      const T = theme(), vr = st.geo === "head" ? st.v1 + st.v2 : st.geo === "cross" ? (st.v1 + st.v2) * Math.SQRT1_2 : Math.abs(st.v1 - st.v2);
      const fd0 = vr * st.f / C0, fd = st.pre === "nav" ? 0.05 * fd0 : fd0, fr = st.g * 9.81 * st.f / C0, Ts = 1 / st.rs, Ns = 2000, r = rng(st.seed * 17 + st.np);
      const sg = Math.sqrt(0.5 / lin(st.snr)), phase = n => TAU * fd * n * Ts + Math.PI * fr * (n * Ts) ** 2 + 0.7;
      const pil = []; for (let n = 0; n <= Ns + st.np; n += st.np) { const p = phase(n); pil.push([n, Math.cos(p) + sg * gauss(r), Math.sin(p) + sg * gauss(r)]); }
      const est = n => { const k = Math.min(pil.length - 2, Math.floor(n / st.np)), a = pil[k], b = pil[k + 1], u = (n - a[0]) / (b[0] - a[0]); return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; };
      const pts = []; let err = 0, evm = 0;
      const QP = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(q => [q[0] * Math.SQRT1_2, q[1] * Math.SQRT1_2]);
      for (let n = 0; n < Ns; n++) {
        if (n % st.np === 0) continue;
        const s = QP[Math.floor(r() * 4)], p = phase(n), c = Math.cos(p), si = Math.sin(p), yr = s[0] * c - s[1] * si + sg * gauss(r), yi = s[0] * si + s[1] * c + sg * gauss(r);
        const [hr, hi] = est(n), m = hr * hr + hi * hi || 1e-9, zr = (yr * hr + yi * hi) / m, zi = (yi * hr - yr * hi) / m;
        pts.push([zr, zi]); if (Math.sign(zr) !== Math.sign(s[0]) || Math.sign(zi) !== Math.sign(s[1])) err++; evm += (zr - s[0]) ** 2 + (zi - s[1]) ** 2;
      }
      const ser = err / pts.length; evm = Math.sqrt(evm / pts.length);
      frame(ctx, T, W0, H0);
      title(ctx, T, "Channel phase: truth, pilots and interpolated estimate (wrapped to ±π)", R1.x, 26);
      axes(ctx, T, R1, 0, 160, -Math.PI, Math.PI, "symbol index", "phase (rad)", { fy: v => +v.toFixed(1) });
      const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), xs = Array.from({ length: 161 }, (_, i) => i);
      const brk = ys => ys.map((v, i) => i && Math.abs(v - ys[i - 1]) > Math.PI ? NaN : v);
      plotLines(ctx, R1, xs, [{ y: brk(xs.map(n => wrap(phase(n)))), c: T.E, w: 2 }, { y: brk(xs.map(n => { const [a, b] = est(n); return Math.atan2(b, a); })), c: T.amber, w: 1.6, dash: [5, 3] }], 0, 160, -Math.PI, Math.PI);
      ctx.fillStyle = T.amber; pil.filter(p => p[0] <= 160).forEach(p => { ctx.beginPath(); ctx.arc(mapX(R1, p[0], 0, 160), mapY(R1, Math.atan2(p[2], p[1]), -Math.PI, Math.PI), 3.5, 0, 7); ctx.fill(); });
      title(ctx, T, "Equalised QPSK symbols", R2.x, 26);
      ctx.strokeStyle = T.border; ctx.strokeRect(R2.x, R2.y, R2.w, R2.h); ctx.fillStyle = ser < 0.01 ? T.acc : BAD; ctx.globalAlpha = 0.5;
      pts.forEach(([a, b]) => { const X = R2.x + (a / 1.8 + 1) / 2 * R2.w, Y = R2.y + (1 - b / 1.8) / 2 * R2.h; if (X > R2.x && X < R2.x + R2.w && Y > R2.y && Y < R2.y + R2.h) ctx.fillRect(X - 1, Y - 1, 2, 2); }); ctx.globalAlpha = 1;
      const perPil = 2 * Math.PI * fd * st.np * Ts, nyq = 1 / (2 * Math.max(fd, 1e-9) * Ts);
      label(ctx, T, `phase step between pilots: ${(perPil * 180 / Math.PI).toFixed(0)}°`, R2.x, R2.y + R2.h + 24, "left", perPil > Math.PI ? BAD : T.fg);
      label(ctx, T, `pilot overhead: ${(100 / st.np).toFixed(1)} %`, R2.x, R2.y + R2.h + 42, "left", T.muted);
      label(ctx, T, `SER ${fmtE(ser)}, EVM ${(100 * evm).toFixed(0)} %`, R2.x, R2.y + R2.h + 60, "left", ser < 0.01 ? T.acc : BAD, "600 11px Inter, sans-serif");
      readout.innerHTML = `QPSK symbol error rate <b>${fmtE(ser)}</b> with this pilot spacing. Radial speed ${vr.toFixed(0)} m/s → Doppler shift <b>${fmtHz(fd0)}</b> at ${fmtHz(st.f)}` + (st.pre === "nav" ? ` (pre-corrected to ${fmtHz(fd)} from own and reported velocity)` : "") +
        `; a ${st.g} g manoeuvre changes it by <b>${fmtHz(fr)}/s</b>. At ${fmt(st.rs, "sym/s")} the phase advances ${(360 * fd * Ts).toFixed(1)}° per symbol, ` + (nyq < 2 ? `which is hopeless: the Doppler shift exceeds a quarter of the symbol rate, so no pilot pattern can follow it. The receiver must remove most of the shift first (pre-correction or a frequency-locked loop). ` : `so pilots must come at least every ${nyq >= 1e6 ? "∞" : Math.floor(nyq)} symbols (two per Doppler cycle) and in practice several times more often. `) +
        `Fast platforms push designers towards high symbol rates (the phase barely moves within a burst), short bursts with their own preamble, frequency-tracking loops with wide pull-in, Doppler pre-correction from navigation data, or non-coherent modulation (MSK, FSK, CCSK, differential PSK) that needs no phase reference at all.`;
    }
    const b = button("New noise", () => { st.seed++; upd(); }); root.querySelector(".nf-controls").append(b);
    draw();
  }

  // ================================================================== T13. two-ray lobing between an aircraft and a ground or ship station
  function twoRayDemo(root) {
    const W0 = 760, H0 = 380;
    const st = { h1: 20, h2: 6000, f: 300e6, gam: -0.9 };
    const s0 = sl("Ground or ship antenna height", 2, 100, 1, st.h1, v => v + " m", v => { st.h1 = v; upd(); });
    const s1 = sl("Aircraft altitude", 100, 12000, 100, st.h2, v => (v / 1000).toFixed(1) + " km", v => { st.h2 = v; upd(); });
    const c0 = selectCtrl("Carrier", [["300e6", "300 MHz"], ["1.1e9", "1.1 GHz"], ["5e9", "5 GHz"]], v => { st.f = +v; upd(); });
    const c1 = selectCtrl("Reflecting surface", [["-0.9", "calm sea (|Γ| ≈ 0.9)"], ["-0.5", "rough ground (|Γ| ≈ 0.5)"], ["-0.1", "very rough terrain"]], v => { st.gam = +v; upd(); });
    const { ctx, readout } = setup(root, W0, H0, [s0.row, s1.row, c0.row, c1.row],
      "Path gain between a low antenna and an aircraft when the direct ray and a ray reflected from the surface interfere (flat-Earth two-ray model, horizontal polarisation). Dashed: free space alone. The curve stops at the radio horizon. The deep nulls move as the aircraft flies: a data link sees periodic fades that last seconds.");
    const R = { x: 70, y: 40, w: 660, h: 270 }, upd = throttled(draw);
    function draw() {
      const T = theme(), lam = C0 / st.f, KR = 4 / 3 * 6371e3, hz = Math.sqrt(2 * KR * st.h1) + Math.sqrt(2 * KR * st.h2);
      const l0 = 3, l1 = Math.log10(Math.min(hz, 1e6)), xs = [], fs = [], tr = [];
      for (let i = 0; i <= 3000; i++) { const lx = l0 + (l1 - l0) * i / 3000, d = Math.pow(10, lx), fsp = (lam / (4 * Math.PI * d)) ** 2, dph = TAU * 2 * st.h1 * st.h2 / (lam * d), g = (1 + st.gam * Math.cos(dph)) ** 2 + (st.gam * Math.sin(dph)) ** 2; xs.push(lx); fs.push(dB10(fsp)); tr.push(dB10(fsp * g)); }
      const y1 = Math.ceil((Math.max(...fs) + 10) / 10) * 10, y0 = y1 - 70;
      frame(ctx, T, W0, H0);
      title(ctx, T, "Path gain versus distance (two-ray)", R.x, 26);
      logAx(ctx, T, R, l0, 6, y0, y1, "ground distance", "path gain (dB)", { lx: e => ["1 km", "10 km", "100 km", "1000 km"][e - 3] });
      plotLines(ctx, R, xs, [{ y: fs, c: T.line, w: 1.4, dash: [5, 3] }, { y: tr, c: T.E, w: 1.6 }], l0, 6, y0, y1);
      mark(ctx, T, R, mapX(R, Math.log10(hz), l0, 6), T.H, "radio horizon", 0);
      const db = 4 * st.h1 * st.h2 / lam; if (db < hz) mark(ctx, T, R, mapX(R, Math.log10(db), l0, 6), T.amber, "break point 4h₁h₂/λ", 1);
      const dl = 2 * st.h1 * st.h2 / lam; // last null at dph = 2pi
      readout.innerHTML = `Radio horizon ${fmtL(hz)}. The last (outermost) null sits at 2h₁h₂/λ = <b>${fmtL(dl)}</b>; ` +
        (db < hz ? `beyond the break point ${fmtL(db)} the two rays cancel more and more and the gain falls as 1/d⁴.` : `the break point ${fmtL(db)} lies beyond the horizon, so the whole line-of-sight range is in the lobing region.`) +
        ` Over a calm sea the nulls are deep; rough terrain scatters the reflected ray and fills them in. Airborne links fight these fades with antennas on top and bottom of the fuselage, space and frequency diversity, interleaving and coding over time, and frequency hopping (which moves the null pattern on every hop).`;
    }
    draw();
  }

  // ------------------------------------------------------------------ bootstrap
  const DEMOS = { "t-pg": pgDemo, "t-dsss": dsssDemo, "t-fhss": fhssDemo, "t-gps": gpsDemo, "t-gpsspec": gpsSpecDemo, "t-wfmap": wfMapDemo,
    "t-l16": l16Demo, "t-ccsk": ccskDemo, "t-amc": amcDemo, "t-tdl": tdlDemo, "t-manet": manetDemo, "t-air": airDemo, "t-tworay": twoRayDemo };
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
