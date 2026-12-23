/*
 * nf-isac.js -- interactive demos for the ISAC category of the Near-Field Hub.
 * Demo ids start with "i-". Uses the shared helpers exported by nf-comm.js (window.NFC).
 */
(function () {
  "use strict";
  const NFC = window.NFC;
  if (!NFC) return;
  const { C0, el, fmt, fmtLen, selectCtrl, button, theme, roundRect, frame, setup, pointer, onTheme, runLoop, throttled, axes, title, rng, gauss, legend,
    plotLines, mapX, mapY, vline, hline, label, arrow, fft, sl, logAx, mark, fmtL, dB10, fmtDb, lg2, fmtT } = NFC;
  const KB = 1.380649e-23, T0 = 290;
  const lin = d => Math.pow(10, d / 10);
  const fmtHz = f => { const a = Math.abs(f); return a >= 1e9 ? fmt(f / 1e9, "GHz") : a >= 1e6 ? fmt(f / 1e6, "MHz") : a >= 1e3 ? fmt(f / 1e3, "kHz") : fmt(f, "Hz"); };
  const fmtBps = r => r >= 1e9 ? fmt(r / 1e9, "Gb/s") : r >= 1e6 ? fmt(r / 1e6, "Mb/s") : fmt(r / 1e3, "kb/s");
  const sinc2 = x => { if (Math.abs(x) < 1e-9) return 1; const a = Math.PI * x; return (Math.sin(a) / a) ** 2; };

  // ================================================================== I1. levels of integration: separate, FDM, TDM, integrated
  function levelsDemo(root) {
    const W0 = 760, H0 = 400;
    const st = { mode: "isac", a: 0.3, B: 100, snr: 15, t: 0 };
    const p0 = selectCtrl("How radar and communication share", [["isac", "one integrated waveform (ISAC)"], ["tdm", "time sharing"], ["fdm", "separate frequency bands"]], v => { st.mode = v; });
    const s0 = sl("Share given to sensing (time or band)", 0.05, 0.95, 0.05, st.a, v => (100 * v).toFixed(0) + " %", v => { st.a = v; });
    const s1 = sl("Total bandwidth", 10, 400, 10, st.B, v => v + " MHz", v => { st.B = v; });
    const { ctx, readout } = setup(root, W0, H0, [p0.row, s0.row, s1.row],
      "Left: one base station serves a user (blue waves) and watches a car (red waves and their echo). Right: what each option gives, relative to two dedicated systems that each own the full band and the full time: data rate, range resolution (needs bandwidth) and integration time for velocity and SNR (needs time). The share slider is ignored by the integrated waveform, which uses everything for both jobs.");
    const R1 = { x: 470, y: 50, w: 260, h: 280 };
    function metrics(mode, a) {
      if (mode === "fdm") return { rate: 1 - a, res: a, time: 1 };
      if (mode === "tdm") return { rate: 1 - a, res: 1, time: a };
      return { rate: 1, res: 1, time: 1 };
    }
    function draw(dt) {
      st.t += dt; const T = theme(), m = metrics(st.mode, st.a), B = st.B * 1e6;
      frame(ctx, T, W0, H0);
      // scene
      const bs = [70, 220], ue = [330, 110], car = [330, 320];
      title(ctx, T, "One transmitter, two jobs", 20, 24);
      ctx.fillStyle = T.fg; ctx.fillRect(bs[0] - 6, bs[1] - 28, 12, 56); label(ctx, T, "base station", bs[0], bs[1] + 46, "center", T.muted);
      roundRect(ctx, ue[0] - 9, ue[1] - 16, 18, 32, 4); ctx.fillStyle = T.E; ctx.fill(); label(ctx, T, "user", ue[0], ue[1] + 32, "center", T.E);
      roundRect(ctx, car[0] - 22, car[1] - 10, 44, 20, 6); ctx.fillStyle = T.H; ctx.fill(); label(ctx, T, "target", car[0], car[1] + 26, "center", T.H);
      const showComm = st.mode !== "tdm" || (st.t % 2) / 2 > st.a, showRad = st.mode !== "tdm" || (st.t % 2) / 2 <= st.a;
      const waves = (from, to, color, phase, on, back) => {
        if (!on) return; const dx = to[0] - from[0], dy = to[1] - from[1], L = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
        for (let i = 0; i < 4; i++) {
          const s = ((st.t * 0.6 + phase + i / 4) % 1) * L; ctx.strokeStyle = color; ctx.globalAlpha = back ? 0.45 : 0.85; ctx.lineWidth = back ? 1.4 : 2;
          ctx.beginPath(); ctx.arc(from[0] + Math.cos(ang) * s, from[1] + Math.sin(ang) * s, 12, ang - 0.6, ang + 0.6); ctx.stroke(); ctx.globalAlpha = 1;
        }
      };
      const cc = st.mode === "isac" ? T.violet : T.E, rc = st.mode === "isac" ? T.violet : T.H;
      waves(bs, ue, cc, 0, showComm, false); waves(bs, car, rc, 0.3, showRad, false); waves(car, bs, rc, 0.1, showRad, true);
      if (st.mode === "isac") label(ctx, T, "the same waveform carries data and lights up the target", 20, 384, "left", T.violet);
      else if (st.mode === "tdm") label(ctx, T, "radar and data take turns: now " + (showRad ? "sensing" : "communicating"), 20, 384, "left", T.muted);
      else label(ctx, T, "two waveforms in separate bands, transmitted together", 20, 384, "left", T.muted);
      // bar chart
      title(ctx, T, "Fraction of a dedicated system's performance", R1.x, 24);
      axes(ctx, T, R1, 0, 3, 0, 1, "", "", { nx: 3, fx: () => "", fy: v => (100 * v).toFixed(0) + "%" });
      [["data rate", m.rate, T.E], ["range resolution", m.res, T.H], ["integration time", m.time, T.amber]].forEach(([nm, v, c], i) => {
        const x = R1.x + (i + 0.2) * R1.w / 3, w = R1.w / 3 * 0.6, Y = mapY(R1, v, 0, 1);
        ctx.fillStyle = c; ctx.globalAlpha = 0.85; ctx.fillRect(x, Y, w, R1.y + R1.h - Y); ctx.globalAlpha = 1;
        label(ctx, T, (100 * v).toFixed(0) + " %", x + w / 2, Y - 5, "center", T.fg, "600 11px Inter, sans-serif");
        label(ctx, T, nm, x + w / 2, R1.y + R1.h + 14, "center", T.muted);
      });
      const rate = m.rate * B * Math.log2(1 + lin(st.snr)), dr = C0 / (2 * m.res * B);
      readout.innerHTML = `Data rate <b>${fmtBps(rate)}</b> (at ${st.snr} dB SNR), range resolution <b>${fmtLen(dr)}</b>, and the radar integrates over <b>${(100 * m.time).toFixed(0)} %</b> of the time. ` +
        (st.mode === "isac" ? "The integrated waveform keeps all three at 100 %; what it pays instead is that the radar must work with random data symbols and with beams aimed at users, which later posts quantify." :
          st.mode === "tdm" ? "Time sharing keeps the full bandwidth for both, but every second spent sensing is a second without data, and the radar integrates less energy." :
            "Separate bands keep both running all the time, but each gets only part of the bandwidth: the radar's range resolution and the data rate both shrink.");
    }
    runLoop(root, draw); draw(0);
  }

  // ================================================================== I2. two link budgets from one signal: 1/d^2 against 1/d^4
  function budgetDemo(root) {
    const W0 = 760, H0 = 400;
    const st = { f: 28, pt: 30, g: 25, rcs: 10, B: 100, cpi: 1, d: 100, nf: 7 };
    const s0 = sl("Carrier frequency", 3, 140, 1, st.f, v => v + " GHz", v => { st.f = v; upd(); });
    const s1 = sl("Transmit power", 0, 50, 1, st.pt, v => v + " dBm", v => { st.pt = v; upd(); });
    const s2 = sl("Antenna gain (each end)", 0, 40, 1, st.g, v => v + " dBi", v => { st.g = v; upd(); });
    const s3 = sl("Target radar cross-section", -20, 30, 1, st.rcs, v => v + " dBsm", v => { st.rcs = v; upd(); });
    const s4 = sl("Bandwidth", 10, 1000, 10, st.B, v => v + " MHz", v => { st.B = v; upd(); });
    const s5 = sl("Radar integration time", 0.01, 100, 0.01, st.cpi, v => fmt(v, "ms"), v => { st.cpi = v; upd(); });
    const s6 = sl("Distance", 1, 2000, 1, st.d, v => fmtL(v), v => { st.d = v; upd(); });
    const { ctx, readout } = setup(root, W0, H0, [s0.row, s1.row, s2.row, s3.row, s4.row, s5.row, s6.row],
      "The same transmission reaches a user at distance d (one way, falls as 1/d²) and bounces off a target at distance d (two ways, 1/d⁴). The radar wins back part of the gap by integrating the echo coherently over many samples: its processing gain is B × integration time. Dashed: the radar echo before integration.");
    const R = { x: 70, y: 40, w: 660, h: 290 }, upd = throttled(draw);
    function draw() {
      const T = theme(), lam = C0 / (st.f * 1e9), B = st.B * 1e6, N0 = 10 * Math.log10(KB * T0 * B) + 30 + st.nf;
      const comm = d => st.pt + 2 * st.g + 20 * Math.log10(lam / (4 * Math.PI * d)) - N0;
      const rad0 = d => st.pt + 2 * st.g + 20 * Math.log10(lam) + st.rcs - 30 * Math.log10(4 * Math.PI) - 40 * Math.log10(d) - N0;
      const pg = 10 * Math.log10(B * st.cpi * 1e-3), rad = d => rad0(d) + pg;
      const ld = Array.from({ length: 241 }, (_, i) => i / 240 * Math.log10(2000) + 0), y0 = -60, y1 = 120;
      frame(ctx, T, W0, H0);
      title(ctx, T, "SNR versus distance: same transmitter, user versus target", R.x, 24);
      logAx(ctx, T, R, 0, Math.log10(2000), y0, y1, "distance", "SNR (dB)");
      plotLines(ctx, R, ld, [{ y: ld.map(l => comm(Math.pow(10, l))), c: T.E, w: 2.2 }, { y: ld.map(l => rad(Math.pow(10, l))), c: T.H, w: 2.2 }, { y: ld.map(l => rad0(Math.pow(10, l))), c: T.H, w: 1.2, dash: [5, 4] }], 0, Math.log10(2000), y0, y1);
      hline(ctx, R, mapY(R, 13, y0, y1), T.amber, [4, 3]); label(ctx, T, "13 dB: radar detection (Pd 0.9, Pfa 10⁻⁶)", R.x + R.w - 4, mapY(R, 13, y0, y1) - 4, "right", T.amber);
      mark(ctx, T, R, mapX(R, Math.log10(st.d), 0, Math.log10(2000)), T.muted, fmtL(st.d), 0, [2, 3]);
      legend(ctx, T, R.x + 12, R.y + R.h - 40, [[T.E, "user: one-way, 1/d²", "line"], [T.H, "target echo after integration, 1/d⁴", "line"]]);
      let dmax = 0; for (let l = 0; l <= 6; l += 0.002) if (rad(Math.pow(10, l)) >= 13) dmax = Math.pow(10, l);
      readout.innerHTML = `At ${fmtL(st.d)}: the user receives <b>${fmtDb(comm(st.d))}</b> SNR; the echo arrives at <b>${fmtDb(rad0(st.d))}</b> per sample and <b>${fmtDb(rad(st.d))}</b> after integrating ${fmt(B * st.cpi * 1e-3)} samples (processing gain ${fmt(pg)} dB). ` +
        `The gap between the two curves grows by <b>20 dB per decade</b> of distance. Detection range at 13 dB: <b>${dmax >= 1e6 ? "> 1000 km" : fmtL(dmax)}</b>.`;
    }
    draw(); onTheme(draw);
  }

  // ================================================================== I3. time scales: communication versus radar
  function timesDemo(root) {
    const W0 = 760, H0 = 350;
    const st = { mu: 3, B: 400, f: 28, v: 60, R: 50, slots: 80 };
    const p0 = selectCtrl("5G NR numerology μ", [0, 1, 2, 3, 4].map(m => [String(m), "μ = " + m + " (Δf = " + 15 * Math.pow(2, m) + " kHz)"]), v => { st.mu = +v; upd(); });
    p0.sel.value = "3";
    const s0 = sl("Bandwidth", 5, 800, 5, st.B, v => v + " MHz", v => { st.B = v; upd(); });
    const s1 = sl("Carrier frequency", 1, 100, 1, st.f, v => v + " GHz", v => { st.f = v; upd(); });
    const s2 = sl("Speed (user or target)", 1, 300, 1, st.v, v => v + " km/h", v => { st.v = v; upd(); });
    const s3 = sl("Target range", 1, 2000, 1, st.R, v => fmtL(v), v => { st.R = v; upd(); });
    const s4 = sl("Radar integration (slots)", 1, 640, 1, st.slots, v => v, v => { st.slots = v; upd(); });
    const { ctx, readout } = setup(root, W0, H0, [p0.row, s0.row, s1.row, s2.row, s3.row, s4.row],
      "Every time scale of an OFDM link on one logarithmic axis, communication on top, radar below. Teal entries are the same physical quantity seen from both sides: the sample period is also the range-bin time, the OFDM symbol is the radar's pulse repetition interval, and a run of slots is its coherent processing interval.");
    const R = { x: 30, y: 44, w: 700, h: 270 }, upd = throttled(draw);
    function draw() {
      const T = theme(), df = 15e3 * Math.pow(2, st.mu), B = st.B * 1e6, fc = st.f * 1e9, lam = C0 / fc, v = st.v / 3.6;
      const Tu = 1 / df, Tcp = 144 / 2048 * Tu, Tsym = Tu + Tcp, Tslot = 14 * Tsym, Tcpi = st.slots * Tslot, fD = v / lam, Tc = 0.423 / fD;
      const items = [
        ["comm", "sample 1/B", 1 / B, "acc"], ["comm", "cyclic prefix", Tcp, "E"], ["comm", "OFDM symbol", Tsym, "acc"], ["comm", "slot (14 symbols)", Tslot, "E"],
        ["comm", "subframe", 1e-3, "E"], ["comm", "frame", 10e-3, "E"], ["comm", "channel coherence time", Tc, "E"], ["comm", "Doppler period 1/f_D", 1 / fD, "E"],
        ["radar", "range-bin time 1/B", 1 / B, "acc"], ["radar", "round trip 2R/c", 2 * st.R / C0, "H"], ["radar", "PRI = OFDM symbol", Tsym, "acc"],
        ["radar", "coherent processing interval", Tcpi, "acc"], ["radar", "time to cross one range bin", C0 / (2 * B) / v, "H"], ["radar", "max round trip inside the CP", Tcp, "H"]];
      const l0 = -10, l1 = 1;
      frame(ctx, T, W0, H0);
      title(ctx, T, "Time scales from 0.1 ns to 10 s (log axis)", R.x, 24);
      const X = t => mapX(R, Math.log10(t), l0, l1), mid = R.y + R.h / 2;
      ctx.strokeStyle = T.border; ctx.beginPath(); ctx.moveTo(R.x, mid); ctx.lineTo(R.x + R.w, mid); ctx.stroke();
      for (let e = l0; e <= l1; e++) { const x = mapX(R, e, l0, l1); ctx.fillStyle = T.muted; ctx.fillRect(x, mid - 4, 1, 8); label(ctx, T, fmtT(Math.pow(10, e)).replace(".00", ""), x, mid + 16, "center", T.muted, "9.5px Inter, sans-serif"); }
      label(ctx, T, "COMMUNICATION", R.x, R.y + 4, "left", T.E, "700 10.5px Inter, sans-serif"); label(ctx, T, "RADAR", R.x, R.y + R.h + 20, "left", T.H, "700 10.5px Inter, sans-serif");
      const rows = { comm: [], radar: [] };
      items.forEach(([side, nm, t, c]) => {
        if (!isFinite(t) || t <= 0) return; const x = Math.max(R.x, Math.min(R.x + R.w, X(t))), up = side === "comm";
        let r = 0; while (rows[side].some(([xx, rr]) => rr === r && Math.abs(xx - x) < 150)) r++; rows[side].push([x, r]);
        const yl = up ? mid - 26 - r * 24 : mid + 36 + r * 24, col = T[c];
        ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, mid); ctx.lineTo(x, yl + (up ? 4 : -12)); ctx.stroke();
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, mid, 3.5, 0, 2 * Math.PI); ctx.fill();
        label(ctx, T, nm + ": " + fmtT(t), x, yl, x > R.x + R.w - 90 ? "right" : x < R.x + 90 ? "left" : "center", col, "600 10px Inter, sans-serif");
      });
      const rRes = C0 / (2 * B), rMax = C0 / (2 * df), rCp = C0 * Tcp / 2, vMax = lam / (4 * Tsym), vRes = lam / (2 * Tcpi);
      readout.innerHTML = `<table><tr><th>radar quantity</th><th>set by</th><th>value</th></tr>` +
        `<tr><td>range resolution c/2B</td><td>bandwidth</td><td><b>${fmtLen(rRes)}</b></td></tr>` +
        `<tr><td>max unambiguous range c/2Δf</td><td>subcarrier spacing</td><td><b>${fmtL(rMax)}</b></td></tr>` +
        `<tr><td>max range without ISI cT<sub>CP</sub>/2</td><td>cyclic prefix</td><td><b>${fmtL(rCp)}</b>${st.R > rCp ? " (target beyond: echo spills into the next symbol)" : ""}</td></tr>` +
        `<tr><td>max unambiguous speed λ/4T<sub>sym</sub></td><td>OFDM symbol</td><td><b>${fmt(vMax * 3.6, "km/h")}</b></td></tr>` +
        `<tr><td>velocity resolution λ/2T<sub>CPI</sub></td><td>integration time</td><td><b>${fmt(vRes * 3.6, "km/h")}</b></td></tr>` +
        `<tr><td>Doppler / subcarrier spacing</td><td>ICI if above ~10 %</td><td><b>${(100 * fD / df).toFixed(2)} %</b></td></tr></table>` +
        `Communication must refresh its channel estimate every ~${fmtT(Tc)} (coherence time); the radar integrates for ${fmtT(Tcpi)}, ${Tcpi > Tc ? "<b>longer</b> than the channel stays coherent: the radar must track the Doppler phase across the CPI, which it does because Doppler is what it measures" : "shorter than the coherence time"}.`;
    }
    draw(); onTheme(draw);
  }

  // ================================================================== I4. architectures: monostatic, bistatic and the iso-range ellipses
  function archDemo(root) {
    const W0 = 760, H0 = 440;
    const st = { L: 120, B: 50, tgt: [30, 70], dt: 0, df: 0, f: 28, drag: false };
    const s0 = sl("Baseline Tx–Rx (0 = monostatic)", 0, 200, 1, st.L, v => fmtL(v), v => { st.L = v; upd(); });
    const s1 = sl("Bandwidth", 10, 200, 5, st.B, v => v + " MHz", v => { st.B = v; upd(); });
    const s2 = sl("Clock offset Tx–Rx", 0, 100, 1, st.dt, v => v + " ns", v => { st.dt = v; upd(); });
    const s3 = sl("Carrier frequency offset", 0, 2000, 10, st.df, v => v + " Hz", v => { st.df = v; upd(); });
    const { canvas, ctx, readout } = setup(root, W0, H0, [s0.row, s1.row, s2.row, s3.row],
      "Transmitter (T) and receiver (R) on a baseline; drag the target. A bistatic radar measures the path length T → target → R, so equal measurements lie on ellipses with T and R as foci (circles when monostatic). The ellipses are drawn one range-resolution cell (c/B in path length) apart. A clock offset between T and R shifts every ellipse; a frequency offset adds a false velocity.");
    canvas.classList.add("nf-click"); canvas.style.touchAction = "none";
    const R = { x: 20, y: 30, w: 500, h: 390 }, S = 1.6, pt = pointer(canvas, W0, H0), upd = throttled(draw);
    const sx = x => R.x + R.w / 2 + x * S, sy = y => R.y + R.h - 20 - y * S, wx = X => (X - R.x - R.w / 2) / S, wy = Y => (R.y + R.h - 20 - Y) / S;
    canvas.addEventListener("pointerdown", ev => { const [X, Y] = pt(ev); if (X < R.x + R.w) { st.drag = true; canvas.setPointerCapture(ev.pointerId); st.tgt = [wx(X), Math.max(2, wy(Y))]; upd(); } });
    canvas.addEventListener("pointermove", ev => { if (!st.drag) return; const [X, Y] = pt(ev); st.tgt = [Math.max(-150, Math.min(150, wx(X))), Math.max(2, Math.min(230, wy(Y)))]; upd(); });
    canvas.addEventListener("pointerup", () => { st.drag = false; });
    function draw() {
      const T = theme(), Tx = [-st.L / 2, 0], Rx = [st.L / 2, 0], tg = st.tgt, B = st.B * 1e6, cell = C0 / B, lam = C0 / (st.f * 1e9);
      const Rt = Math.hypot(tg[0] - Tx[0], tg[1] - Tx[1]), Rr = Math.hypot(tg[0] - Rx[0], tg[1] - Rx[1]), sum = Rt + Rr;
      const beta = Math.acos(Math.max(-1, Math.min(1, ((tg[0] - Tx[0]) * (tg[0] - Rx[0]) + tg[1] * tg[1]) / (Rt * Rr || 1))));
      frame(ctx, T, W0, H0);
      title(ctx, T, st.L ? "Bistatic geometry (to scale)" : "Monostatic geometry (to scale)", R.x, 20);
      ctx.save(); ctx.beginPath(); ctx.rect(R.x, R.y, R.w, R.h); ctx.clip();
      const a0 = Math.ceil((st.L + 1e-6) / cell), ofs = st.L ? C0 * st.dt * 1e-9 : 0;
      for (let n = a0; n < a0 + 80; n++) {
        const s = n * cell, a = s / 2, b2 = a * a - (st.L / 2) ** 2; if (b2 <= 0) continue; const b = Math.sqrt(b2);
        ctx.strokeStyle = T.grid; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(sx(0), sy(0), a * S, b * S, 0, 0, 2 * Math.PI); ctx.stroke();
      }
      const ell = (s, color, dash) => { const a = s / 2, b2 = a * a - (st.L / 2) ** 2; if (b2 <= 0) return; ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.setLineDash(dash || []); ctx.beginPath(); ctx.ellipse(sx(0), sy(0), a * S, Math.sqrt(b2) * S, 0, 0, 2 * Math.PI); ctx.stroke(); ctx.setLineDash([]); };
      ell(sum, T.acc); if (st.dt) ell(sum + ofs, T.amber, [5, 4]);
      ctx.restore();
      ctx.strokeStyle = T.H; ctx.lineWidth = 1.5; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(sx(Tx[0]), sy(0)); ctx.lineTo(sx(tg[0]), sy(tg[1])); ctx.lineTo(sx(Rx[0]), sy(0)); ctx.stroke(); ctx.setLineDash([]);
      [[Tx, "T", T.E], [Rx, "R", T.H]].forEach(([p, t, c]) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(sx(p[0]), sy(p[1]), 7, 0, 2 * Math.PI); ctx.fill(); label(ctx, T, t, sx(p[0]), sy(p[1]) + 4, "center", "#fff", "700 10px Inter, sans-serif"); });
      ctx.fillStyle = T.amber; ctx.beginPath(); ctx.arc(sx(tg[0]), sy(tg[1]), 6, 0, 2 * Math.PI); ctx.fill(); label(ctx, T, "target", sx(tg[0]) + 9, sy(tg[1]) - 6, "left", T.amber);
      label(ctx, T, "50 m", R.x + 12 + 25 * S, R.y + R.h - 6, "center", T.muted); ctx.fillStyle = T.muted; ctx.fillRect(R.x + 12, R.y + R.h - 16, 50 * S, 2);
      // side panel: numbers
      const x0 = 545; let y = 50;
      const line = (k, v, c) => { label(ctx, T, k, x0, y, "left", T.muted); label(ctx, T, v, x0 + 195, y, "right", c || T.fg, "600 11px Inter, sans-serif"); y += 22; };
      title(ctx, T, "What the receiver measures", x0, 24);
      line("Tx → target", fmtL(Rt)); line("target → Rx", fmtL(Rr)); line("path length (measured)", fmtL(sum), T.acc);
      line("bistatic angle β", (beta * 180 / Math.PI).toFixed(1) + "°");
      const res = C0 / (2 * B * Math.max(0.02, Math.cos(beta / 2)));
      line("bistatic resolution", fmtLen(res), res > 2 * C0 / (2 * B) ? T.H : T.fg);
      line("monostatic resolution c/2B", fmtLen(C0 / (2 * B)));
      y += 8; title(ctx, T, "Synchronisation errors", x0, y); y += 22;
      line("clock offset → path error", fmtLen(ofs), st.dt ? T.amber : T.fg); line("in range cells", fmt(ofs / cell), st.dt ? T.amber : T.fg);
      const vErr = st.L ? lam * st.df / (2 * Math.max(0.02, Math.cos(beta / 2))) : 0;
      line("CFO → false velocity", fmt(vErr * 3.6, "km/h"), st.df ? T.amber : T.fg);
      readout.innerHTML = st.L ? `Bistatic: the receiver needs the transmitter's timing and frequency, which a monostatic radar gets for free from its own oscillator. A ${st.dt} ns clock error moves the measured path by ${fmtLen(ofs)}; near the baseline (β → 180°) the ellipses crowd together and resolution is lost entirely.`
        : `Monostatic: transmitter and receiver share one clock, so timing and frequency offsets vanish, but the receiver must listen while the transmitter is on (full duplex). Iso-range curves are circles.`;
    }
    draw(); onTheme(draw);
  }

  // ------------------------------------------------------------------ constellations (unit average power)
  function constel(kind, r) {
    if (kind === "zc") return null;
    if (kind === "psk") { const k = Math.floor(r() * 4); return [Math.cos(Math.PI / 4 + k * Math.PI / 2), Math.sin(Math.PI / 4 + k * Math.PI / 2)]; }
    if (kind === "gauss") return [gauss(r) / Math.SQRT2, gauss(r) / Math.SQRT2];
    const M = kind === "q16" ? 4 : 8, nrm = Math.sqrt(2 * (M * M - 1) / 3), lv = () => (2 * Math.floor(r() * M) - (M - 1)) / nrm;
    return [lv(), lv()];
  }
  const KURT = { zc: 1, psk: 1, q16: 1.32, q64: 1.381, gauss: 2 }, BITS = { zc: 0, psk: 2, q16: 4, q64: 6, gauss: Infinity };
  const INVP = { zc: 1, psk: 1, q16: 1.889, q64: 2.69, gauss: Infinity };     // E[1/|x|^2], the reciprocal filter's noise penalty

  // ================================================================== I5. deterministic versus random waveforms
  function detRandDemo(root) {
    const W0 = 760, H0 = 420, N = 256;
    const st = { kind: "q16", filt: "mf", M: 1, snr: 30, seed: 1 };
    const p0 = selectCtrl("Symbols on the subcarriers", [["zc", "deterministic (Zadoff–Chu, no data)"], ["psk", "random QPSK (2 bits)"], ["q16", "random 16-QAM (4 bits)"], ["q64", "random 64-QAM (6 bits)"], ["gauss", "random Gaussian (capacity-achieving)"]], v => { st.kind = v; upd(); });
    p0.sel.value = "q16";
    const p1 = selectCtrl("Radar receiver", [["mf", "matched filter (correlate with the data)"], ["rf", "reciprocal filter (divide out the data)"]], v => { st.filt = v; upd(); });
    const s0 = sl("OFDM symbols integrated", 1, 64, 1, st.M, v => v, v => { st.M = v; upd(); });
    const s1 = sl("Echo SNR per subcarrier (strongest target)", -10, 40, 1, st.snr, v => v + " dB", v => { st.snr = v; upd(); });
    const b0 = button("New data", () => { st.seed++; upd(); });
    const { ctx, readout } = setup(root, W0, H0, [p0.row, p1.row, s0.row, s1.row, b0],
      "An OFDM radar with 256 subcarriers sees three targets at 0, −25 and −40 dB. The transmitter knows the data it sent, so the radar can correlate with it (matched filter) or divide it out (reciprocal filter). Left: the range profile. Right: the transmitted constellation. Random data raise a sidelobe floor (matched filter) or amplify the noise (reciprocal filter); deterministic sequences do neither, and carry no bits.");
    const R1 = { x: 60, y: 40, w: 450, h: 320 }, R2 = { x: 545, y: 60, w: 170, h: 170 }, upd = throttled(draw);
    const tg = [[40, 0], [90, -25], [150, -40]];
    function draw() {
      const T = theme(), r = rng(st.seed * 7919 + 1), nsd = Math.pow(10, -st.snr / 20) / Math.SQRT2, accR = new Float64Array(N), accI = new Float64Array(N), pts = [];
      for (let m = 0; m < st.M; m++) {
        const Zr = new Float64Array(N), Zi = new Float64Array(N);
        for (let k = 0; k < N; k++) {
          let x = constel(st.kind, r); if (!x) { const ph = Math.PI * k * k / N + 0.7 * m; x = [Math.cos(ph), Math.sin(ph)]; }
          if (m === 0 && pts.length < 600) pts.push(x);
          let hr = 0, hi = 0; tg.forEach(([d, a]) => { const g = Math.pow(10, a / 20), ph = -2 * Math.PI * k * d / N; hr += g * Math.cos(ph); hi += g * Math.sin(ph); });
          const yr = x[0] * hr - x[1] * hi + nsd * gauss(r), yi = x[0] * hi + x[1] * hr + nsd * gauss(r);
          const p = st.filt === "mf" ? 1 : (x[0] ** 2 + x[1] ** 2 || 1e-12);
          Zr[k] = (yr * x[0] + yi * x[1]) / p; Zi[k] = (yi * x[0] - yr * x[1]) / p;
        }
        fft(Zr, Zi, true);                                   // back to delay: target d appears in bin d
        for (let n = 0; n < N; n++) { accR[n] += Zr[n] / N; accI[n] += Zi[n] / N; }
      }
      const prof = Array.from(accR, (v, n) => 20 * Math.log10(Math.hypot(v, accI[n]) / st.M + 1e-9)), xs = prof.map((_, n) => n);
      frame(ctx, T, W0, H0);
      const y0 = -70, y1 = 5;
      title(ctx, T, "Range profile (dB relative to the strongest target)", R1.x, 24);
      axes(ctx, T, R1, 0, N - 1, y0, y1, "range bin", "dB");
      plotLines(ctx, R1, xs, [{ y: prof, c: T.E, w: 1.4 }], 0, N - 1, y0, y1);
      tg.forEach(([d, a]) => { label(ctx, T, "▼", mapX(R1, d, 0, N - 1), mapY(R1, a, y0, y1) - 6, "center", T.H, "10px Inter, sans-serif"); });
      // floor estimate away from the targets
      const fl = []; for (let n = 0; n < N; n++) if (tg.every(([d]) => Math.abs(n - d) > 3)) fl.push(Math.pow(10, prof[n] / 10));
      const floor = 10 * Math.log10(fl.reduce((a, b) => a + b, 0) / fl.length);
      hline(ctx, R1, mapY(R1, floor, y0, y1), T.amber, [5, 4]); label(ctx, T, "floor " + floor.toFixed(1) + " dB", R1.x + R1.w - 4, mapY(R1, floor, y0, y1) - 4, "right", T.amber);
      // constellation
      title(ctx, T, "Transmitted symbols", R2.x, 44);
      ctx.strokeStyle = T.border; ctx.strokeRect(R2.x, R2.y, R2.w, R2.h);
      ctx.strokeStyle = T.grid; ctx.beginPath(); ctx.moveTo(R2.x + R2.w / 2, R2.y); ctx.lineTo(R2.x + R2.w / 2, R2.y + R2.h); ctx.moveTo(R2.x, R2.y + R2.h / 2); ctx.lineTo(R2.x + R2.w, R2.y + R2.h / 2); ctx.stroke();
      ctx.fillStyle = T.violet; pts.forEach(([a, b]) => { const X = R2.x + R2.w / 2 + a * R2.w / 4.4, Y = R2.y + R2.h / 2 - b * R2.h / 4.4; if (X > R2.x && X < R2.x + R2.w && Y > R2.y && Y < R2.y + R2.h) ctx.fillRect(X - 1.5, Y - 1.5, 3, 3); });
      const kap = KURT[st.kind], y = R2.y + R2.h + 22;
      label(ctx, T, "bits per subcarrier: " + (isFinite(BITS[st.kind]) ? BITS[st.kind] : "∞ (ideal)"), R2.x, y, "left", T.fg, "600 10.5px Inter, sans-serif");
      label(ctx, T, "kurtosis E|x|⁴/(E|x|²)²: " + kap.toFixed(2), R2.x, y + 18, "left", T.fg);
      label(ctx, T, "MF floor ≈ (κ−1)/NM: " + (kap > 1 ? fmt(10 * Math.log10((kap - 1) / (N * st.M))) + " dB" : "none"), R2.x, y + 36, "left", T.muted);
      label(ctx, T, "RF noise penalty E[1/|x|²]: " + (isFinite(INVP[st.kind]) ? fmt(10 * Math.log10(INVP[st.kind])) + " dB" : "unbounded"), R2.x, y + 54, "left", T.muted);
      const weakSeen = prof[150] - floor > 6;
      readout.innerHTML = `Measured floor <b>${floor.toFixed(1)} dB</b>; the −40 dB target is <b>${weakSeen ? "visible" : "buried"}</b>. ` +
        (st.filt === "mf" ? (kap > 1 ? `With the matched filter, each target's response is multiplied by the random power |x_k|², whose fluctuation spreads energy over all range bins: a floor about (κ − 1)/(N·M) below each target. Integrating more symbols lowers it.` : `Constant-modulus symbols make |x_k|² = 1, so the matched filter leaves no data-induced floor: only noise remains.`)
          : (isFinite(INVP[st.kind]) && INVP[st.kind] > 1 ? `Dividing out the data removes the floor exactly, but subcarriers that carried low-amplitude symbols amplify the noise: on average by E[1/|x|²] = ${INVP[st.kind].toFixed(2)}.` : st.kind === "gauss" ? `Gaussian symbols can be arbitrarily close to zero, so dividing by them can blow up the noise without bound.` : `With constant modulus, dividing out the data costs nothing.`));
    }
    draw(); onTheme(draw);
  }

  // ================================================================== I6. two water-fillings: known channel vs known data
  function twoWfDemo(root) {
    const W0 = 760, H0 = 450, K = 32;
    const st = { w: 0.5, snr: 0, seed: 4 };
    const s0 = sl("Weight on communication w", 0, 1, 0.05, st.w, v => v.toFixed(2), v => { st.w = v; upd(); });
    const s1 = sl("Total SNR (all subcarriers)", -10, 30, 1, st.snr, v => v + " dB", v => { st.snr = v; upd(); });
    const b0 = button("New channel and target", () => { st.seed++; upd(); });
    const { ctx, readout } = setup(root, W0, H0, [s0.row, s1.row, b0],
      "32 subcarriers. Communication sees a frequency-selective channel |H_k|² (blue) and must learn the data; sensing knows the data and must learn the target's frequency response, whose strength is σ_k² (red). Each prefers to put power where its own gain is high. Top: the two gains. Middle: power allocations for communication only, sensing only, and the weighted ISAC compromise. Right: the trade-off between the two information rates.");
    const R1 = { x: 60, y: 40, w: 400, h: 150 }, R2 = { x: 60, y: 258, w: 400, h: 150 }, R3 = { x: 530, y: 40, w: 200, h: 368 }, upd = throttled(draw);
    function alloc(a, b, w, P) {
      const f = (p, k) => w * a[k] / (1 + p * a[k]) + (1 - w) * b[k] / (1 + p * b[k]);
      const pk = (lam, k) => { if (f(0, k) <= lam) return 0; let lo = 0, hi = P; if (f(hi, k) >= lam) return hi; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (f(m, k) > lam) lo = m; else hi = m; } return (lo + hi) / 2; };
      let lo = 1e-9, hi = 1e6; for (let i = 0; i < 80; i++) { const lam = Math.sqrt(lo * hi), s = a.reduce((acc, _, k) => acc + pk(lam, k), 0); if (s > P) lo = lam; else hi = lam; }
      return a.map((_, k) => pk(Math.sqrt(lo * hi), k));
    }
    const mi = (g, p) => g.reduce((s, v, k) => s + Math.log2(1 + p[k] * v), 0);
    function draw() {
      const T = theme(), r = rng(st.seed * 31 + 5), P = lin(st.snr) * K;
      // comm: 4-tap Rayleigh channel; sensing: target spectrum with two resonances
      const taps = Array.from({ length: 4 }, (_, i) => [gauss(r) * Math.exp(-i / 2), gauss(r) * Math.exp(-i / 2)]);
      const a = Array.from({ length: K }, (_, k) => { let hr = 0, hi = 0; taps.forEach(([x, y], i) => { const ph = -2 * Math.PI * k * i / K; hr += x * Math.cos(ph) - y * Math.sin(ph); hi += x * Math.sin(ph) + y * Math.cos(ph); }); return hr * hr + hi * hi; });
      const c1 = r() * K, c2 = r() * K, b = Array.from({ length: K }, (_, k) => 0.05 + 2 * Math.exp(-(((k - c1) / 3) ** 2)) + 1.2 * Math.exp(-(((k - c2) / 2.5) ** 2)));
      const ma = a.reduce((s, v) => s + v, 0) / K, mb = b.reduce((s, v) => s + v, 0) / K; for (let k = 0; k < K; k++) { a[k] /= ma; b[k] /= mb; }
      const pc = alloc(a, b, 1, P), ps = alloc(a, b, 0, P), pw = alloc(a, b, st.w, P);
      frame(ctx, T, W0, H0);
      const ks = Array.from({ length: K }, (_, k) => k), gmax = Math.max(...a, ...b) * 1.1;
      title(ctx, T, "Gains per subcarrier (mean 1)", R1.x, 24);
      axes(ctx, T, R1, 0, K - 1, 0, gmax, "", "gain", { fy: v => +v.toFixed(1) });
      const bw = R1.w / K;
      ks.forEach(k => { const x = mapX(R1, k, -0.5, K - 0.5); [[a[k], T.E, 0], [b[k], T.H, 1]].forEach(([v, c, q]) => { const Y = mapY(R1, v, 0, gmax); ctx.fillStyle = c; ctx.globalAlpha = 0.75; ctx.fillRect(x - bw * 0.4 + q * bw * 0.4, Y, bw * 0.38, R1.y + R1.h - Y); ctx.globalAlpha = 1; }); });
      legend(ctx, T, R1.x + R1.w - 160, R1.y + 14, [[T.E, "channel |H_k|² (comm)"], [T.H, "target σ_k² (sensing)"]]);
      const pmax = Math.max(...pc, ...ps, ...pw) * 1.1 || 1;
      title(ctx, T, "Power per subcarrier", R2.x, 244);
      axes(ctx, T, R2, 0, K - 1, 0, pmax, "subcarrier", "power", { fy: v => +v.toFixed(1) });
      plotLines(ctx, R2, ks, [{ y: pc, c: T.E, w: 1.4, dash: [4, 3] }, { y: ps, c: T.H, w: 1.4, dash: [4, 3] }, { y: pw, c: T.violet, w: 2.4 }], 0, K - 1, 0, pmax);
      legend(ctx, T, R2.x + R2.w - 160, R2.y + 14, [[T.E, "comm only", "line"], [T.H, "sensing only", "line"], [T.violet, "ISAC, w = " + st.w.toFixed(2), "line"]]);
      // Pareto
      const ws = Array.from({ length: 21 }, (_, i) => i / 20), fr = ws.map(w => { const p = alloc(a, b, w, P); return [mi(a, p), mi(b, p)]; });
      const xm = Math.max(...fr.map(q => q[1])) * 1.08, ym = Math.max(...fr.map(q => q[0])) * 1.08;
      title(ctx, T, "Trade-off (bits per OFDM symbol)", R3.x - 30, 24);
      axes(ctx, T, R3, 0, xm, 0, ym, "sensing information", "communication rate", { nx: 3, fx: v => +v.toFixed(0), fy: v => +v.toFixed(0) });
      plotLines(ctx, R3, fr.map(q => q[1]), [{ y: fr.map(q => q[0]), c: T.violet, w: 2.2 }], 0, xm, 0, ym);
      plotLines(ctx, R3, [fr[0][1], fr[20][1]], [{ y: [fr[0][0], fr[20][0]], c: T.muted, w: 1.2, dash: [4, 3] }], 0, xm, 0, ym);
      const cur = [mi(a, pw), mi(b, pw)];
      ctx.fillStyle = T.amber; ctx.beginPath(); ctx.arc(mapX(R3, cur[1], 0, xm), mapY(R3, cur[0], 0, ym), 5, 0, 2 * Math.PI); ctx.fill();
      label(ctx, T, "dashed: time sharing", R3.x + 4, R3.y + R3.h - 6, "left", T.muted);
      readout.innerHTML = `Communication only: <b>${mi(a, pc).toFixed(1)}</b> bits of data and ${mi(b, pc).toFixed(1)} bits about the target per OFDM symbol. Sensing only: ${mi(a, ps).toFixed(1)} and <b>${mi(b, ps).toFixed(1)}</b>. ` +
        `At w = ${st.w.toFixed(2)}: ${cur[0].toFixed(1)} and ${cur[1].toFixed(1)}. Both problems are water-filling, but over <b>different gains</b>: communication pours power where the channel is strong, sensing where the target reflects strongly. The curved front lies above the time-sharing line: sharing one waveform beats taking turns.`;
    }
    draw(); onTheme(draw);
  }

  // ================================================================== I7. one beam, two jobs
  function beamDemo(root) {
    const W0 = 760, H0 = 420;
    const st = { N: 16, tu: -20, tt: 30, rho: 0.5, snr: 0 };
    const s0 = sl("Antennas N", 4, 64, 1, st.N, v => v, v => { st.N = v; upd(); });
    const s1 = sl("User direction", -80, 80, 1, st.tu, v => v + "°", v => { st.tu = v; upd(); });
    const s2 = sl("Target direction", -80, 80, 1, st.tt, v => v + "°", v => { st.tt = v; upd(); });
    const s3 = sl("Priority to sensing ρ", 0, 1, 0.01, st.rho, v => v.toFixed(2), v => { st.rho = v; upd(); });
    const s4 = sl("SNR per antenna at the user", -20, 20, 1, st.snr, v => v + " dB", v => { st.snr = v; upd(); });
    const { ctx, readout } = setup(root, W0, H0, [s0.row, s1.row, s2.row, s3.row, s4.row],
      "A uniform linear array forms one beam w that maximises ρ·(power toward the target) + (1 − ρ)·(power toward the user). Left: the beam pattern. Right: the trade-off between the user's rate and the power illuminating the target (fraction of a beam aimed straight at it), traced as ρ goes from 0 to 1; dashed: time sharing between the two pure beams.");
    const R1 = { x: 60, y: 40, w: 380, h: 320 }, R2 = { x: 520, y: 40, w: 210, h: 320 }, upd = throttled(draw);
    const steer = (N, th) => { const s = Math.sin(th * Math.PI / 180); return [Array.from({ length: N }, (_, n) => Math.cos(Math.PI * n * s)), Array.from({ length: N }, (_, n) => Math.sin(Math.PI * n * s))]; };
    const gain = (a, w) => { let r = 0, i = 0; for (let n = 0; n < a[0].length; n++) { r += a[0][n] * w[0][n] + a[1][n] * w[1][n]; i += a[0][n] * w[1][n] - a[1][n] * w[0][n]; } return r * r + i * i; };
    function beam(N, at, au, rho) {        // principal eigenvector of rho a_t a_t^H + (1 - rho) a_u a_u^H, by power iteration
      let w = [at[0].map((v, n) => v + au[0][n]), at[1].map((v, n) => v + au[1][n])];
      for (let it = 0; it < 60; it++) {
        const proj = a => { let r = 0, i = 0; for (let n = 0; n < N; n++) { r += a[0][n] * w[0][n] + a[1][n] * w[1][n]; i += a[0][n] * w[1][n] - a[1][n] * w[0][n]; } return [r, i]; };
        const [tr, ti] = proj(at), [ur, ui] = proj(au), nw = [new Array(N).fill(0), new Array(N).fill(0)];
        for (let n = 0; n < N; n++) {
          nw[0][n] = rho * (at[0][n] * tr - at[1][n] * ti) + (1 - rho) * (au[0][n] * ur - au[1][n] * ui);
          nw[1][n] = rho * (at[0][n] * ti + at[1][n] * tr) + (1 - rho) * (au[0][n] * ui + au[1][n] * ur);
        }
        let nrm = 0; for (let n = 0; n < N; n++) nrm += nw[0][n] ** 2 + nw[1][n] ** 2; nrm = Math.sqrt(nrm) || 1;
        w = [nw[0].map(v => v / nrm), nw[1].map(v => v / nrm)];
      }
      return w;
    }
    function draw() {
      const T = theme(), N = st.N, at = steer(N, st.tt), au = steer(N, st.tu), w = beam(N, at, au, st.rho), snr = lin(st.snr);
      const angs = Array.from({ length: 361 }, (_, i) => -90 + i / 2), pat = angs.map(t => dB10(gain(steer(N, t), w) / N));
      frame(ctx, T, W0, H0);
      title(ctx, T, "Beam pattern (dB relative to a full beam)", R1.x, 24);
      axes(ctx, T, R1, -90, 90, -40, 2, "angle (deg)", "dB");
      plotLines(ctx, R1, angs, [{ y: pat, c: T.violet, w: 2 }], -90, 90, -40, 2);
      mark(ctx, T, R1, mapX(R1, st.tu, -90, 90), T.E, "user", 0); mark(ctx, T, R1, mapX(R1, st.tt, -90, 90), T.H, "target", 1);
      const fr = Array.from({ length: 41 }, (_, i) => { const r = i / 40, ww = beam(N, at, au, r); return [gain(at, ww) / N, Math.log2(1 + snr * gain(au, ww))]; });
      const gt = gain(at, w) / N, ru = Math.log2(1 + snr * gain(au, w)), ym = Math.log2(1 + snr * N) * 1.08;
      title(ctx, T, "Rate versus target illumination", R2.x - 30, 24);
      axes(ctx, T, R2, 0, 1, 0, ym, "power toward target", "user rate (b/s/Hz)", { nx: 4, fx: v => (100 * v).toFixed(0) + "%", fy: v => +v.toFixed(1) });
      plotLines(ctx, R2, fr.map(q => q[0]), [{ y: fr.map(q => q[1]), c: T.violet, w: 2.2 }], 0, 1, 0, ym);
      plotLines(ctx, R2, [fr[0][0], fr[40][0]], [{ y: [fr[0][1], fr[40][1]], c: T.muted, w: 1.2, dash: [4, 3] }], 0, 1, 0, ym);
      ctx.fillStyle = T.amber; ctx.beginPath(); ctx.arc(mapX(R2, gt, 0, 1), mapY(R2, ru, 0, ym), 5, 0, 2 * Math.PI); ctx.fill();
      const cor = Math.sqrt(gain(at, [au[0].map(v => v / Math.sqrt(N)), au[1].map(v => v / Math.sqrt(N))]) / N);
      readout.innerHTML = `Power toward the target: <b>${(100 * gt).toFixed(0)} %</b> of a dedicated radar beam; user rate <b>${ru.toFixed(2)}</b> b/s/Hz (a dedicated user beam gives ${Math.log2(1 + snr * N).toFixed(2)}). ` +
        `The two steering vectors overlap by |a_tᴴa_u|/N = <b>${cor.toFixed(2)}</b>. ` + (cor > 0.5 ? "Target and user are within one beamwidth: one beam serves both and the trade-off nearly vanishes." : "Far apart: the beam splits its power between two lobes, and the curved front shows how much better that is than switching between two beams.");
    }
    draw(); onTheme(draw);
  }

  // ================================================================== I8. duty cycle and full duplex: the self-interference problem
  function siDemo(root) {
    const W0 = 760, H0 = 430;
    const st = { pt: 30, g: 20, f: 28, R: 50, rcs: 0, B: 400, iso: 40, bits: 10, cpi: 1, tau: 1 };
    const s0 = sl("Transmit power", 0, 46, 1, st.pt, v => v + " dBm", v => { st.pt = v; upd(); });
    const s1 = sl("Antenna gain (Tx and Rx)", 0, 35, 1, st.g, v => v + " dBi", v => { st.g = v; upd(); });
    const s2 = sl("Target range", 1, 500, 1, st.R, v => fmtL(v), v => { st.R = v; upd(); });
    const s3 = sl("Target RCS", -20, 20, 1, st.rcs, v => v + " dBsm", v => { st.rcs = v; upd(); });
    const s4 = sl("Tx–Rx isolation", 20, 140, 1, st.iso, v => v + " dB", v => { st.iso = v; upd(); });
    const s5 = sl("ADC resolution", 6, 16, 1, st.bits, v => v + " bits", v => { st.bits = v; upd(); });
    const s6 = sl("Pulse length (pulsed radar)", 0.01, 10, 0.01, st.tau, v => fmt(v, "µs"), v => { st.tau = v; upd(); });
    const { ctx, readout } = setup(root, W0, H0, [s0.row, s1.row, s2.row, s3.row, s4.row, s5.row, s6.row],
      "A monostatic ISAC node at 28 GHz with 400 MHz bandwidth transmits continuously, like a communication link, and listens to its own echo at the same time. Its own transmitter leaks into the receiver, attenuated only by the isolation. The receiver gain is set so the strongest signal fills the ADC, so the ADC's quantisation floor sits a fixed distance below the leakage. A pulsed radar avoids the problem by not listening while it transmits, at the price of a blind zone.");
    const R = { x: 70, y: 40, w: 400, h: 350 }, upd = throttled(draw);
    function draw() {
      const T = theme(), lam = C0 / (st.f * 1e9), B = st.B * 1e6;
      const echo = st.pt + 2 * st.g + 20 * Math.log10(lam) + st.rcs - 30 * Math.log10(4 * Math.PI) - 40 * Math.log10(st.R);
      const noise = 10 * Math.log10(KB * T0 * B) + 30 + 7, leak = st.pt - st.iso, top = Math.max(leak, echo, noise), sqnr = 6.02 * st.bits + 1.76, qfl = top - sqnr;
      const floor = 10 * Math.log10(lin(noise) + lin(qfl)), pg = 10 * Math.log10(B * 1e-3), snrOut = echo - floor + pg;
      const y0 = -140, y1 = 50;
      frame(ctx, T, W0, H0);
      title(ctx, T, "Power levels at the receiver input (dBm)", R.x, 24);
      axes(ctx, T, R, 0, 1, y0, y1, "", "dBm", { nx: 1, fx: () => "", fy: v => +v.toFixed(0) });
      const bars = [["transmit power", st.pt, T.muted], ["leakage (Tx − isolation)", leak, T.H], ["ADC quantisation floor", qfl, T.amber], ["thermal noise", noise, T.violet], ["target echo", echo, T.acc]];
      bars.forEach(([nm, v, c], i) => {
        const Y = mapY(R, Math.max(y0, Math.min(y1, v)), y0, y1), x = R.x + 20 + i * 76;
        ctx.fillStyle = c; ctx.globalAlpha = 0.85; ctx.fillRect(x, Y, 50, R.y + R.h - Y); ctx.globalAlpha = 1;
        label(ctx, T, v.toFixed(0), x + 25, Y - 5, "center", T.fg, "600 11px Inter, sans-serif");
        nm.split(" (")[0].split(" ").reduce((rows, wd) => { const l = rows[rows.length - 1]; if ((l + " " + wd).length > 11) rows.push(wd); else rows[rows.length - 1] = (l + " " + wd).trim(); return rows; }, [""]).forEach((t, j) => label(ctx, T, t, x + 25, R.y + R.h + 14 + 12 * j, "center", T.muted, "9.5px Inter, sans-serif"));
      });
      // pulsed alternative
      const x0 = 510; let y = 60;
      const line = (k, v, c) => { label(ctx, T, k, x0, y, "left", T.muted); label(ctx, T, v, x0 + 220, y, "right", c || T.fg, "600 11px Inter, sans-serif"); y += 22; };
      title(ctx, T, "Full duplex (continuous, like comm)", x0, 40);
      line("echo below leakage", (leak - echo).toFixed(0) + " dB");
      line("isolation needed (ADC floor = noise)", Math.max(0, st.pt - noise - sqnr).toFixed(0) + " dB", st.iso >= st.pt - noise - sqnr ? T.acc : T.H);
      line("SNR after 1 ms integration", fmtDb(snrOut), snrOut > 13 ? T.acc : T.H);
      line("limited by", qfl > noise ? "ADC (self-interference)" : "thermal noise", qfl > noise ? T.H : T.acc);
      y += 10; title(ctx, T, "Pulsed (radar style)", x0, y); y += 22;
      const blind = C0 * st.tau * 1e-6 / 2;
      line("blind range cτ/2", fmtL(blind), st.R < blind ? T.H : T.fg);
      line("target " + fmtL(st.R) + " is", st.R < blind ? "inside the blind zone" : "visible", st.R < blind ? T.H : T.acc);
      line("max duty cycle for this target", Math.min(100, 100 * st.tau * 1e-6 / (2 * st.R / C0 + st.tau * 1e-6)).toFixed(0) + " %");
      readout.innerHTML = `The echo is <b>${(leak - echo).toFixed(0)} dB</b> weaker than the leakage of the node's own transmitter. With ${st.bits}-bit ADCs the quantisation floor sits ${sqnr.toFixed(0)} dB below the strongest input, so ${qfl > noise ? `<b>self-interference, not thermal noise, limits the radar</b>; ${Math.max(0, st.pt - noise - sqnr - st.iso).toFixed(0)} dB more isolation (antenna separation, analogue and digital cancellation) would make it noise-limited` : "the radar is noise-limited: isolation is sufficient"}. ` +
        `A communication transceiver has no such problem because it never listens on the band it is transmitting in (TDD or FDD); the ISAC monostatic node has to.`;
    }
    draw(); onTheme(draw);
  }

  // ================================================================== I9. sensing-assisted beam tracking
  function assistDemo(root) {
    const W0 = 760, H0 = 420;
    const st = { N: 32, v: 60, Ttr: 100, sig: 1, snr: 20, seed: 1 };
    const s0 = sl("Antennas N", 8, 128, 1, st.N, v => v, v => { st.N = v; upd(); });
    const s1 = sl("Vehicle speed", 10, 200, 5, st.v, v => v + " km/h", v => { st.v = v; upd(); });
    const s2 = sl("Beam-training period (comm only)", 10, 500, 10, st.Ttr, v => v + " ms", v => { st.Ttr = v; upd(); });
    const s3 = sl("Radar angle error (1σ)", 0.1, 5, 0.1, st.sig, v => v.toFixed(1) + "°", v => { st.sig = v; upd(); });
    const s4 = sl("SNR with a perfectly aligned beam", 0, 30, 1, st.snr, v => v + " dB", v => { st.snr = v; upd(); });
    const { ctx, readout } = setup(root, W0, H0, [s0.row, s1.row, s2.row, s3.row, s4.row],
      "A vehicle drives past a base station on a road 20 m away. Communication only: sweep N beams (0.125 ms each) every training period, then hold the best beam until the next sweep. Sensing-assisted: the downlink echo itself gives the vehicle's angle every 10 ms frame, so the beam follows it with no training, up to the radar's angle error and one frame of lag. Top: the beam gain the user sees. Bottom: the geometry.");
    const R1 = { x: 60, y: 40, w: 660, h: 200 }, R2 = { x: 60, y: 285, w: 660, h: 110 }, upd = throttled(draw);
    function draw() {
      const T = theme(), N = st.N, v = st.v / 3.6, d0 = 20, tEnd = 120 / v, r = rng(st.seed * 101 + N);
      const ang = t => Math.atan2(-60 + v * t, d0);
      const g = (th, b) => { const x = N * (Math.sin(th) - Math.sin(b)) / 2, s = Math.sin(Math.PI * x), q = N * Math.sin(Math.PI * x / N); return Math.abs(q) < 1e-9 ? 1 : (s / q) ** 2; };
      const grid = Array.from({ length: N }, (_, i) => Math.asin(-1 + (2 * i + 1) / N));
      const dt = 1e-3, ts = [], gC = [], gS = []; let bC = 0, bS = ang(0), nextTr = 0, sumC = 0, sumS = 0, nT = 0;
      const ovh = Math.min(0.95, N * 0.125 / st.Ttr), snr = lin(st.snr);
      for (let t = 0, k = 0; t <= tEnd; t += dt, k++) {
        const th = ang(t);
        if (t >= nextTr) { let best = 0, bv = -1; grid.forEach((b, i) => { const vv = g(th, b); if (vv > bv) { bv = vv; best = i; } }); bC = grid[best]; nextTr += st.Ttr * 1e-3; }
        if (k % 10 === 0) bS = ang(Math.max(0, t - 0.01)) + gauss(r) * st.sig * Math.PI / 180;
        const a = g(th, bC), b = g(th, bS); sumC += (1 - ovh) * Math.log2(1 + snr * a); sumS += Math.log2(1 + snr * b); nT++;
        if (k % 4 === 0) { ts.push(t); gC.push(dB10(a)); gS.push(dB10(b)); }
      }
      frame(ctx, T, W0, H0);
      title(ctx, T, "Beam gain seen by the vehicle (dB relative to perfect alignment)", R1.x, 24);
      axes(ctx, T, R1, 0, tEnd, -30, 1, "time (s)", "dB");
      plotLines(ctx, R1, ts, [{ y: gC, c: T.E, w: 1.4 }, { y: gS, c: T.acc, w: 1.6 }], 0, tEnd, -30, 1);
      legend(ctx, T, R1.x + 12, R1.y + R1.h - 24, [[T.E, "communication only (periodic beam training)", "line"], [T.acc, "sensing-assisted tracking", "line"]]);
      // geometry strip
      const X = x => R2.x + (x + 60) / 120 * R2.w, Y = y => R2.y + R2.h - 10 - y / 25 * (R2.h - 20);
      ctx.strokeStyle = T.border; ctx.strokeRect(R2.x, R2.y, R2.w, R2.h);
      ctx.strokeStyle = T.muted; ctx.setLineDash([8, 6]); ctx.beginPath(); ctx.moveTo(R2.x, Y(d0)); ctx.lineTo(R2.x + R2.w, Y(d0)); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = T.fg; ctx.fillRect(X(0) - 10, Y(0) - 4, 20, 6); label(ctx, T, "base station", X(0), Y(0) - 8, "center", T.muted);
      [0.15, 0.5, 0.85].forEach(f => { const x = -60 + 120 * f; ctx.fillStyle = T.H; ctx.fillRect(X(x) - 9, Y(d0) - 5, 18, 10); });
      label(ctx, T, "road, 20 m from the array; vehicle shown at three instants", R2.x + 6, R2.y + 14, "left", T.muted);
      const rc = sumC / nT, rs = sumS / nT;
      readout.innerHTML = `Average rate: communication only <b>${rc.toFixed(2)}</b> b/s/Hz (training costs ${(100 * ovh).toFixed(1)} % of the time and the beam goes stale between sweeps); sensing-assisted <b>${rs.toFixed(2)}</b> b/s/Hz (${rs >= rc ? "+" : ""}${(100 * (rs / rc - 1)).toFixed(0)} %). ` +
        `Sensing helps most when the beams are narrow (large N), the vehicle is fast and close, and the radar's angle error is well below the beamwidth (≈ ${(102 / N).toFixed(1)}° here). Turn the radar error up to a beamwidth and the advantage disappears.`;
    }
    draw(); onTheme(draw);
  }

  // ================================================================== I10. the brainstorm explorer
  const IDEAS = [
    ["Deterministic vs random waveforms", "dt", "waveform", "Wants a known, repeatable waveform with a clean autocorrelation: it carries no information.", "Wants random, maximum-entropy symbols: the randomness is what carries the bits.", "Random data raise sidelobes or noise in the radar. Constant-modulus constellations (PSK) are a sweet spot; Gaussian signalling, ideal for comm, is the worst for sensing."],
    ["What is unknown", "c", "theory", "Knows the transmitted signal x; estimates the channel (the targets).", "Knows (estimates) the channel; decodes the transmitted signal x.", "The same equation y = Hx + n read in two directions. Pilots are a tiny radar; a radar is a receiver whose message is the channel."],
    ["Multipath: signal or clutter", "d", "channel", "The direct echo from the target is the signal; other scatterers are clutter to be cancelled.", "Every path delivers energy: rich scattering adds diversity and spatial rank.", "The scattering a comm link loves is what a radar must suppress, and the clutter map a radar builds is a free channel map for comm."],
    ["Path loss: 1/d² vs 1/d⁴", "d", "link budget", "Two-way propagation: echo power falls as 1/d⁴ and depends on the target's RCS.", "One-way propagation: power falls as 1/d².", "With the same power a radar reaches roughly the square root of the comm range; ISAC sensing leans on integration gain and large arrays."],
    ["Time scales", "t", "time", "Wants long coherent processing intervals for velocity resolution and SNR.", "Wants short frames for latency and frequent channel updates within the coherence time.", "OFDM numerology sets both: subcarrier spacing fixes the radar's unambiguous range, the CP its maximum ISI-free range, the frame its velocity resolution."],
    ["Bandwidth", "c", "spectrum", "Bandwidth buys range resolution c/2B.", "Bandwidth buys data rate.", "Both pull towards wide mmWave and sub-THz bands: the same bandwidth serves both jobs at once."],
    ["Doppler: measurement or impairment", "d", "time", "Doppler is the velocity, a key output.", "Doppler causes inter-carrier interference and channel ageing.", "The ISAC receiver turns a comm impairment into a sensing output, and sensing-estimated Doppler can pre-compensate the comm link."],
    ["Beams: point vs scan", "t", "space", "Scans a sector or tracks targets wherever they are.", "Locks beams on its users.", "Energy must be split between directions; multi-beam designs and beams that cover user and target at once trade rate against illumination."],
    ["Duty cycle and full duplex", "d", "hardware", "Pulsed radars transmit briefly and listen in between; FMCW radars need high Tx–Rx isolation.", "Transmits continuously but never listens on its own band (TDD or FDD).", "A monostatic ISAC node must listen while transmitting: self-interference cancellation of 100 dB or more, or a bistatic geometry."],
    ["Synchronisation", "d", "hardware", "Monostatic: transmitter and receiver share one oscillator, so timing and frequency are free.", "Separate oscillators: timing, frequency and phase must be acquired and tracked.", "Bistatic and networked sensing inherit comm's synchronisation problem: 1 ns of clock error is 30 cm of path error."],
    ["Success metrics", "d", "theory", "Detection probability, false alarms, resolution, CRB, ambiguity.", "Rate, BER, outage, latency, reliability.", "Common currencies exist: sensing mutual information, or Pareto fronts between rate and CRB or detection probability."],
    ["Resource allocation", "t", "theory", "Water-fills power over the target's spectral response.", "Water-fills power over the channel gains.", "Same mathematics, different gains: the ISAC optimum sits on a curved front above time sharing."],
    ["Interference", "h", "spectrum", "Comm signals in a radar band are interference to detect around.", "Radar pulses in a comm band are interference to code around.", "Coexistence manages interference; integration turns it into signal: the comm transmission illuminates the targets."],
    ["Shared hardware", "c", "hardware", "Phased arrays, wideband ADCs, linear receivers with high dynamic range.", "Phased arrays, wideband ADCs, linear transmitters for high-order QAM.", "A 5G mmWave panel is already most of a radar; the remaining gap is full-duplex isolation and receive dynamic range."],
    ["Peak-to-average power", "t", "waveform", "Prefers constant envelope (chirps, phase codes) so the power amplifier runs saturated and efficient.", "OFDM has high PAPR, forcing back-off.", "DFT-spread OFDM, OFDM-chirp hybrids and phase-coded data waveforms sit between the two."],
    ["Sensing helps communication", "h", "synergy", "Echoes reveal user positions, speeds and blockers.", "Beam training, handover and blockage cost overhead and outages.", "Radar-assisted beam tracking, blockage prediction and channel prediction cut training overhead and keep narrow beams aligned."],
    ["Communication helps sensing", "h", "synergy", "A single radar sees one aspect and has blind spots.", "A network already has many nodes, backhaul and time sync.", "Networked (multistatic) sensing: share detections over the backhaul, fuse views, and use every transmission as illumination."],
    ["Security and privacy", "t", "security", "Must illuminate the target strongly.", "Must keep data away from eavesdroppers.", "In ISAC the target may be the eavesdropper: the stronger the illumination, the better it can listen. Artificial noise helps secrecy but hurts sensing."],
    ["Cooperative vs non-cooperative targets", "d", "theory", "Targets never cooperate: no feedback, unknown RCS.", "Users cooperate: they send pilots, feedback and ACKs.", "Devices can act as cooperative sensing tags, and uplink pilots are bistatic radar measurements of the user and its surroundings."],
    ["Spatial degrees of freedom", "c", "space", "MIMO radar: virtual array, angular resolution, number of resolvable targets.", "MIMO comm: spatial multiplexing streams.", "Both come from the rank of the array response. In the near field, distance becomes a resolvable dimension for both: focusing users and ranging targets."],
    ["Overhead and pilots", "t", "time", "More known symbols mean better estimates.", "More pilots mean less data.", "Pilots serve channel estimation and sensing alike; data symbols can also be used for sensing once decoded or known at the transmitter."],
    ["Handling uncertainty", "d", "theory", "Accepts a controlled false-alarm rate with a CFAR threshold.", "Drives errors towards zero with coding and retransmission.", "Two philosophies of error: radar decides under uncertainty in real time, comm buys reliability with redundancy and delay."],
    ["Spectrum regulation", "d", "spectrum", "Owns dedicated bands (e.g. 77 GHz automotive, S-band surveillance).", "Licensed cellular and unlicensed Wi-Fi bands.", "ISAC pushes for shared allocations, and for sensing in comm bands (Wi-Fi sensing, 5G-Advanced and 6G)."],
    ["Near field", "c", "space", "Large arrays resolve range and angle together; transverse velocity becomes measurable.", "Beam focusing serves users at the same angle but different distances.", "The same spherical wavefront that enables range multiplexing in comm enables range-angle imaging in radar."]];
  const CATS = { c: "converge", d: "diverge", h: "complement", t: "trade-off" };
  function ideasDemo(root) {
    const st = { cat: "all", dim: "all" };
    const catSel = selectCtrl("Relationship", [["all", "all"], ["c", "where they converge"], ["d", "where they diverge"], ["h", "how they help each other"], ["t", "where they trade off"]], v => { st.cat = v; render(); });
    const dims = ["all", ...Array.from(new Set(IDEAS.map(x => x[2])))];
    const dimSel = selectCtrl("Dimension", dims.map(d => [d, d]), v => { st.dim = v; render(); });
    const grid = el("div", { style: "display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px;margin-top:6px" });
    const count = el("div", { class: "nf-readout" });
    root.append(el("div", { class: "nf-controls" }, [catSel.row, dimSel.row]), count, grid);
    function render() {
      const T = theme(), col = { c: T.acc, d: T.H, h: T.E, t: T.amber };
      grid.innerHTML = "";
      const sel = IDEAS.filter(x => (st.cat === "all" || x[1].includes(st.cat)) && (st.dim === "all" || x[2] === st.dim));
      count.innerHTML = `<b>${sel.length}</b> of ${IDEAS.length} ideas. Colour: <span style="color:${col.c}">converge</span>, <span style="color:${col.d}">diverge</span>, <span style="color:${col.h}">complement</span>, <span style="color:${col.t}">trade-off</span>.`;
      sel.forEach(([ttl, cats, dim, rad, com, ins]) => {
        const c = col[cats[0]];
        const card = el("div", { style: `border:1px solid ${T.border};border-left:4px solid ${c};border-radius:8px;padding:8px 10px;font-size:.68rem;line-height:1.45;background:${T.panel}` });
        card.innerHTML = `<div style="font-weight:700;font-size:.74rem;margin-bottom:2px">${ttl}</div><div style="color:${c};font-weight:600;margin-bottom:4px">${cats.split("").map(k => CATS[k]).join(" · ")} · ${dim}</div>` +
          `<div><b style="color:${T.H}">Radar:</b> ${rad}</div><div><b style="color:${T.E}">Comm:</b> ${com}</div><div style="margin-top:4px"><b>Idea:</b> ${ins}</div>`;
        grid.append(card);
      });
    }
    render(); onTheme(render);
  }

  // ------------------------------------------------------------------ bootstrap
  const DEMOS = { "i-levels": levelsDemo, "i-budget": budgetDemo, "i-times": timesDemo, "i-arch": archDemo,
    "i-detrand": detRandDemo, "i-twowf": twoWfDemo, "i-beam": beamDemo, "i-si": siDemo, "i-assist": assistDemo, "i-ideas": ideasDemo };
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
