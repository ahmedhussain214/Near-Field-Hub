/*
 * nf-stap.js -- STAP lab simulator for the ISAC category of the Near-Field Hub (demo id "s-stap").
 * Simulates a monostatic OFDM radar built from Sivers EVK02004 phased arrays and USRP X310 radios,
 * generates the K x N x L data cube, and compares Doppler, MTI and STAP processing.
 * Needs nf-comm.js (window.NFC) for colour maps, FFT and drawing helpers.
 */
(function () {
  "use strict";
  const NFC = window.NFC; if (!NFC) return;
  const { el, theme, roundRect, rng, gauss, fft, parula, legend, plotLines, label, arrow, vline, hline, axes, title } = NFC;
  const C0 = 299792458, KB = 1.380649e-23, T0 = 290, TAU = 2 * Math.PI;
  const dB = x => 10 * Math.log10(x), lin = d => Math.pow(10, d / 10);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const fmtv = (x, d) => (isFinite(x) ? x.toFixed(d === undefined ? 2 : d) : "–");

  // Bessel J0 (Abramowitz-Stegun polynomial approximations)
  function J0(x) {
    const ax = Math.abs(x);
    if (ax < 8) {
      const y = x * x;
      const a = 57568490574.0 + y * (-13362590354.0 + y * (651619640.7 + y * (-11214424.18 + y * (77392.33017 + y * (-184.9052456)))));
      const b = 57568490411.0 + y * (1029532985.0 + y * (9494680.718 + y * (59272.64853 + y * (267.8532712 + y))));
      return a / b;
    }
    const z = 8 / ax, y = z * z, xx = ax - 0.785398164;
    const a = 1 + y * (-0.1098628627e-2 + y * (0.2734510407e-4 + y * (-0.2073370639e-5 + y * 0.2093887211e-6)));
    const b = -0.1562499995e-1 + y * (0.1430488765e-3 + y * (-0.6911147651e-5 + y * (0.7621095161e-6 - y * 0.934935152e-7)));
    return Math.sqrt(0.636619772 / ax) * (Math.cos(xx) * a - z * Math.sin(xx) * b);
  }

  // ------------------------------------------------------------------ complex linear algebra (split re/im, row-major)
  // Cholesky of a Hermitian positive-definite n x n matrix (in place on copies); returns lower L
  function chol(Ar, Ai, n) {
    const Lr = new Float64Array(n * n), Li = new Float64Array(n * n);
    for (let j = 0; j < n; j++) {
      let s = Ar[j * n + j];
      for (let k = 0; k < j; k++) s -= Lr[j * n + k] * Lr[j * n + k] + Li[j * n + k] * Li[j * n + k];
      const d = Math.sqrt(Math.max(s, 1e-300)); Lr[j * n + j] = d;
      for (let i = j + 1; i < n; i++) {
        let sr = Ar[i * n + j], si = Ai[i * n + j];
        for (let k = 0; k < j; k++) {   // L[i,k] * conj(L[j,k])
          const ar = Lr[i * n + k], ai = Li[i * n + k], br = Lr[j * n + k], bi = -Li[j * n + k];
          sr -= ar * br - ai * bi; si -= ar * bi + ai * br;
        }
        Lr[i * n + j] = sr / d; Li[i * n + j] = si / d;
      }
    }
    return { Lr, Li, n };
  }
  // solve (L L^H) x = b
  function cholSolve(C, br, bi) {
    const { Lr, Li, n } = C, yr = new Float64Array(n), yi = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      let sr = br[i], si = bi[i];
      for (let k = 0; k < i; k++) { const ar = Lr[i * n + k], ai = Li[i * n + k]; sr -= ar * yr[k] - ai * yi[k]; si -= ar * yi[k] + ai * yr[k]; }
      const d = Lr[i * n + i]; yr[i] = sr / d; yi[i] = si / d;
    }
    const xr = new Float64Array(n), xi = new Float64Array(n);
    for (let i = n - 1; i >= 0; i--) {
      let sr = yr[i], si = yi[i];
      for (let k = i + 1; k < n; k++) { const ar = Lr[k * n + i], ai = -Li[k * n + i]; sr -= ar * xr[k] - ai * xi[k]; si -= ar * xi[k] + ai * xr[k]; }
      const d = Lr[i * n + i]; xr[i] = sr / d; xi[i] = si / d;
    }
    return [xr, xi];
  }
  // x^H R x (real)
  function quad(Rr, Ri, n, xr, xi) {
    let s = 0;
    for (let i = 0; i < n; i++) {
      let tr = 0, ti = 0;
      for (let j = 0; j < n; j++) { const ar = Rr[i * n + j], ai = Ri[i * n + j]; tr += ar * xr[j] - ai * xi[j]; ti += ar * xi[j] + ai * xr[j]; }
      s += xr[i] * tr + xi[i] * ti;
    }
    return s;
  }
  // |a^H b|^2
  function ip2(ar, ai, br, bi) { let sr = 0, si = 0; for (let i = 0; i < ar.length; i++) { sr += ar[i] * br[i] + ai[i] * bi[i]; si += ar[i] * bi[i] - ai[i] * br[i]; } return sr * sr + si * si; }

  // ------------------------------------------------------------------ windows
  function windowVec(kind, n) {
    const w = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) / n;
      w[i] = kind === "hann" ? 0.5 - 0.5 * Math.cos(TAU * x)
        : kind === "bh" ? 0.35875 - 0.48829 * Math.cos(TAU * x) + 0.14128 * Math.cos(2 * TAU * x) - 0.01168 * Math.cos(3 * TAU * x)
          : kind === "hamming" ? 0.54 - 0.46 * Math.cos(TAU * x) : 1;
    }
    return w;
  }

  // ------------------------------------------------------------------ default state
  function defaults() {
    return {
      // hardware
      fc: 28e9, B: 80e6, eirp: 30, nf: 8, iso: 60, dsub: 10, dtr: 30, beam: 0,
      sync: "ref", pn: -95, ppm: 0.1, cal: 1, calPh: 2, calAmp: 0.5,
      // waveform and processing
      N: 64, pri: 0.5e-3, win: "hann", rwin: "hann", mti: 2, steer: "near", req: 13, train: "cpi", ntrain: 48, load: 0,
      // clutter spread
      wall: -10, side: 1, icm: 6, acdc: 0, vib: 0.05, vibf: 30,
      // objects (x lateral, y down-range in metres); v = radial speed towards the radar (m/s)
      room: { w: 6, d: 6 },
      obj: [
        { id: "plant1", kind: "plant", x: -1.0, y: 3.4, rcs: -6, on: 1 },
        { id: "plant2", kind: "plant", x: 1.6, y: 4.3, rcs: -6, on: 1 },
        { id: "cab", kind: "cabinet", x: 2.3, y: 5.3, rcs: 5, on: 1 },
        { id: "human", kind: "human", x: 0.9, y: 3.3, rcs: -3, v: 0.03, md: 1, on: 1 },
        { id: "drone", kind: "drone", x: -0.6, y: 2.2, rcs: -18, v: 0.15, md: 0, on: 1 }
      ],
      tgt: "human", seed: 7, cpi: 0, tab: "cube", ch: 0
    };
  }

  // ------------------------------------------------------------------ derived geometry
  function derive(st) {
    const lam = C0 / st.fc, k0 = TAU / lam, K = 4, Ne = 4, de = lam / 2;
    const dsub = Math.max(st.dsub / 100, Ne * de);
    const xrc = st.dtr / 200, xtx = -st.dtr / 200;
    const rx = [], elems = [];
    for (let k = 0; k < K; k++) {
      const xc = xrc + (k - (K - 1) / 2) * dsub; rx.push(xc);
      const e = []; for (let i = 0; i < Ne; i++) e.push(xc + (i - (Ne - 1) / 2) * de); elems.push(e);
    }
    const txe = []; for (let i = 0; i < Ne; i++) txe.push(xtx + (i - (Ne - 1) / 2) * de);
    const Nsc = 256, df = st.B / Nsc, L = 24, rres = C0 / (2 * st.B);
    const prf = 1 / st.pri, vmax = lam * prf / 4, dv = lam / (2 * st.N * st.pri);
    const D = (K - 1) * dsub + Ne * de, fraun = 2 * D * D / lam;
    const sb = Math.sin(st.beam * Math.PI / 180);
    return { lam, k0, K, Ne, de, dsub, xrc, xtx, rx, elems, txe, Nsc, df, L, rres, prf, vmax, dv, D, fraun, sb, N: st.N, KN: K * st.N };
  }
  const elPat = (s) => { const c = Math.sqrt(Math.max(0, 1 - s * s)); return Math.pow(c, 0.75); };   // amplitude, ~cos^1.5 power

  // Tx array gain toward a point (normalised to 1 at boresight of the steered beam), far field from the Tx centre
  function txGain(G, x, y) {
    const r = Math.hypot(x - G.xtx, y), s = (x - G.xtx) / r;
    let re = 0, im = 0;
    for (let i = 0; i < G.Ne; i++) { const ph = G.k0 * (G.txe[i] - G.xtx) * (s - G.sb); re += Math.cos(ph); im += Math.sin(ph); }
    return Math.hypot(re, im) / G.Ne * elPat(s);
  }
  // Rx subarray responses (complex, exact near-field path lengths) for a point; returns per-channel re/im and mean distances
  function rxResp(G, x, y) {
    const gr = new Float64Array(G.K), gi = new Float64Array(G.K);
    const rt = Math.hypot(x - G.xtx, y);
    let rr = 0;
    for (let k = 0; k < G.K; k++) {
      let sr = 0, si = 0;
      for (let i = 0; i < G.Ne; i++) {
        const xe = G.elems[k][i], re = Math.hypot(x - xe, y), s = (x - xe) / re;
        // analog phase shifter weight steers to the beam angle; carrier phase of the two-way path
        const ph = -G.k0 * (rt + re) - G.k0 * (xe - G.rx[k]) * G.sb;
        const a = elPat(s); sr += a * Math.cos(ph); si += a * Math.sin(ph);
      }
      gr[k] = sr / G.Ne; gi[k] = si / G.Ne; rr += Math.hypot(x - G.rx[k], y);
    }
    return { gr, gi, rt, rr: rr / G.K };
  }
  // received power relative to kTFB for unit-gain antennas pattern factors excluded (peak gains applied)
  function snrScale(st, G, rt, rr, rcsDb) {
    const eirp = lin(st.eirp - 30), Grx = lin(17), sig = lin(rcsDb);
    const pr = eirp * sig * G.lam * G.lam * Grx / (Math.pow(4 * Math.PI, 3) * rt * rt * rr * rr);
    const noise = KB * T0 * lin(st.nf) * st.B;
    return pr / noise;     // per-subcarrier-sample SNR
  }
  // range kernel: complex response at range bins l = 0..L-1 of a delay tau after a windowed IFFT normalised to unit noise
  function rangeKernel(G, tau, rw) {
    const kr = new Float64Array(G.L), ki = new Float64Array(G.L);
    let w2 = 0; for (let m = 0; m < G.Nsc; m++) w2 += rw[m] * rw[m];
    const nrm = 1 / Math.sqrt(w2);
    for (let l = 0; l < G.L; l++) {
      let sr = 0, si = 0; const a = TAU * (l / G.Nsc - G.df * tau);
      const ca = Math.cos(a), sa = Math.sin(a); let cr = 1, ci = 0;
      for (let m = 0; m < G.Nsc; m++) { sr += rw[m] * cr; si += rw[m] * ci; const t = cr * ca - ci * sa; ci = cr * sa + ci * ca; cr = t; }
      kr[l] = sr * nrm; ki[l] = si * nrm;
    }
    return { kr, ki };
  }

  // ------------------------------------------------------------------ scatterer list
  // each scatterer: {x, y, A (amplitude, sqrt per-sample SNR), kind: "static"|"plant"|"leak"|"target", g (Rx response), kern, fd, extra}
  function buildScene(st, G) {
    const rw = windowVec(st.rwin, G.Nsc), S = [], r = rng(st.seed * 7919 + 13);
    const add = (x, y, rcsDb, kind, o) => {
      const R = rxResp(G, x, y), gt = txGain(G, x, y);
      const amp = Math.sqrt(snrScale(st, G, R.rt, R.rr, rcsDb)) * gt;
      const tau = (R.rt + R.rr) / C0, kern = rangeKernel(G, tau, rw);
      S.push(Object.assign({ x, y, kind, A: amp, gr: R.gr, gi: R.gi, kern, tau, rng: (R.rt + R.rr) / 2, ph: TAU * r() }, o || {}));
    };
    const W = st.room.w, Dp = st.room.d;
    // back wall: diffuse patches, reflectivity sigma0 * area * cos^2(incidence)
    const ds = 0.2;
    for (let x = -W / 2 + ds / 2; x < W / 2; x += ds) {
      const R = Math.hypot(x, Dp), ci = Dp / R, h = Math.min(2.5, 0.44 * R);
      add(x, Dp, st.wall + dB(ds * h * ci * ci + 1e-12), "static");
    }
    if (st.side) for (const sx of [-W / 2, W / 2]) for (let y = 0.6 + ds / 2; y < Dp; y += ds) {
      const R = Math.hypot(sx, y), ci = Math.abs(sx) / R, h = Math.min(2.5, 0.44 * R);
      add(sx, y, st.wall + dB(ds * h * ci * ci + 1e-12), "static");
    }
    for (const o of st.obj) {
      if (!o.on) continue;
      if (o.kind === "plant") add(o.x, o.y, o.rcs, "plant");
      if (o.kind === "cabinet") add(o.x, o.y, o.rcs, "static");
    }
    // targets (radial velocity towards the radar centre)
    const tg = {};
    for (const o of st.obj) {
      if (!o.on || (o.kind !== "human" && o.kind !== "drone")) continue;
      const before = S.length;
      add(o.x, o.y, o.rcs, "target", { id: o.id });
      const s = S[before];
      // bistatic Doppler for a velocity pointing to the array centre (0,0)
      const ux = -o.x, uy = -o.y, un = Math.hypot(ux, uy), vx = o.v * ux / un, vy = o.v * uy / un;
      const rtx = Math.hypot(o.x - G.xtx, o.y), rrx = Math.hypot(o.x - G.xrc, o.y);
      const rdot = (vx * (o.x - G.xtx) + vy * o.y) / rtx + (vx * (o.x - G.xrc) + vy * o.y) / rrx;
      s.fd = -rdot / G.lam;
      // micro-Doppler: limbs (human) or rotor blades (drone) as weak extra components
      s.md = [];
      if (o.md) {
        if (o.kind === "human") for (let j = 0; j < 4; j++) s.md.push({ a: 0.35, fd: s.fd * (1 + 1.6 * (r() - 0.5) * 2), ph: TAU * r() });
        else for (let j = 0; j < 10; j++) s.md.push({ a: 0.08, fd: (r() - 0.5) * 2 * 2 * 25 / G.lam, ph: TAU * r() });
      }
      tg[o.id] = s;
    }
    // Tx -> Rx leakage at (almost) zero delay: conducted power minus isolation
    const pcond = st.eirp - 17, leakDb = pcond - st.iso - dB(KB * T0 * lin(st.nf) * st.B * 1000);
    const lk = { kind: "leak", A: Math.sqrt(lin(leakDb)), gr: new Float64Array(G.K), gi: new Float64Array(G.K), x: 0, y: 0, rng: 0, ph: TAU * r() };
    for (let k = 0; k < G.K; k++) { const d = Math.abs(G.rx[k] - G.xtx), p = -G.k0 * d + TAU * r() * 0.2; lk.gr[k] = Math.cos(p) * (0.6 + 0.4 * r()); lk.gi[k] = Math.sin(p) * (0.6 + 0.4 * r()); }
    lk.kern = rangeKernel(G, Math.abs(G.xrc - G.xtx) / C0, rw);
    S.push(lk);
    return { S, tg, leakDb };
  }

  // ------------------------------------------------------------------ hardware imperfections (fixed per setup seed)
  function hardware(st, G) {
    const r = rng(st.seed * 104729 + 3), K = G.K;
    const cr = new Float64Array(K), ci = new Float64Array(K), cfo = new Float64Array(K);
    const indep = st.sync !== "lo";      // separate synthesisers in the EVKs
    for (let k = 0; k < K; k++) {
      let ph = 0;
      if (indep && !st.cal) ph = TAU * r();                    // uncalibrated EVK synthesiser phase offsets
      if (st.sync === "pps" && !st.cal) ph += TAU * r();       // plus per-run IF LO phase of separate USRPs
      ph += gauss(r) * st.calPh * Math.PI / 180;
      const a = Math.pow(10, gauss(r) * st.calAmp / 20);
      cr[k] = a * Math.cos(ph); ci[k] = a * Math.sin(ph);
      cfo[k] = st.sync === "none" ? (r() - 0.5) * 2 * st.ppm * 1e-6 * st.fc : 0;
    }
    const cfoTx = st.sync === "none" ? (r() - 0.5) * 2 * st.ppm * 1e-6 * st.fc : 0;
    // white slow-time phase noise of each independent synthesiser: var = L(f) * PRF (flat in-loop plateau)
    const pnVar = indep ? lin(st.pn) * G.prf : 0;
    const beta = 4 * Math.PI * (st.vib / 1000) / G.lam;       // vibration modulation index (rad)
    return { cr, ci, cfo, cfoTx, pnVar, beta, indep };
  }

  // ------------------------------------------------------------------ data cube generation: X[k][n][l] (re, im)
  function genCube(st, G, scene, H, seed, withTargets, onlyBin) {
    const r = rng(seed), K = G.K, N = G.N, L = G.L, T = st.pri;
    const lo = onlyBin === undefined ? 0 : onlyBin, hi = onlyBin === undefined ? L : onlyBin + 1, Lw = hi - lo;
    const Xr = new Float64Array(K * N * Lw), Xi = new Float64Array(K * N * Lw);
    const idx = (k, n, l) => (k * N + n) * Lw + (l - lo);
    // per-pulse common phases: Tx phase noise, per-channel Rx phase noise, CFO ramps, vibration
    const ptx = new Float64Array(N), prx = new Float64Array(K * N), vph = new Float64Array(N);
    const sd = Math.sqrt(H.pnVar), v0 = TAU * r();
    for (let n = 0; n < N; n++) {
      ptx[n] = sd * gauss(r) + TAU * H.cfoTx * n * T;
      for (let k = 0; k < K; k++) prx[k * N + n] = sd * gauss(r) + TAU * H.cfo[k] * n * T;
      vph[n] = H.beta * Math.sin(TAU * st.vibf * n * T + v0);
    }
    const bAc = st.icm / 100 / Math.SQRT2;            // Laplace scale of the plant velocity spread (m/s)
    const dc = Math.sqrt(lin(st.acdc) / (1 + lin(st.acdc))), ac = Math.sqrt(1 / (1 + lin(st.acdc)));
    const sr = new Float64Array(N), si = new Float64Array(N);
    for (const s of scene.S) {
      if (s.kind === "target" && !withTargets) continue;
      // slow-time process of this scatterer
      if (s.kind === "plant") {
        const M = 12, comps = [];
        for (let j = 0; j < M; j++) { const u = r() - 0.5, v = -bAc * Math.sign(u) * Math.log(1 - 2 * Math.abs(u)); comps.push([2 * v / G.lam, TAU * r()]); }
        for (let n = 0; n < N; n++) {
          let a = dc, b = 0; for (const [f, p] of comps) { a += ac / Math.sqrt(M) * Math.cos(TAU * f * n * T + p); b += ac / Math.sqrt(M) * Math.sin(TAU * f * n * T + p); }
          sr[n] = a; si[n] = b;
        }
      } else if (s.kind === "target") {
        for (let n = 0; n < N; n++) {
          let a = Math.cos(TAU * s.fd * n * T), b = Math.sin(TAU * s.fd * n * T);
          for (const m of s.md) { a += m.a * Math.cos(TAU * m.fd * n * T + m.ph); b += m.a * Math.sin(TAU * m.fd * n * T + m.ph); }
          sr[n] = a; si[n] = b;
        }
      } else { for (let n = 0; n < N; n++) { sr[n] = 1; si[n] = 0; } }
      const leak = s.kind === "leak";
      for (let k = 0; k < K; k++) {
        // channel gain incl. calibration error
        const gr = s.gr[k] * H.cr[k] - s.gi[k] * H.ci[k], gi = s.gr[k] * H.ci[k] + s.gi[k] * H.cr[k];
        const ar = s.A * (gr * Math.cos(s.ph) - gi * Math.sin(s.ph)), ai = s.A * (gr * Math.sin(s.ph) + gi * Math.cos(s.ph));
        for (let n = 0; n < N; n++) {
          const p = ptx[n] - prx[k * N + n] + (leak ? 0 : vph[n]);
          const cp = Math.cos(p), sp = Math.sin(p);
          const tr = sr[n] * cp - si[n] * sp, ti = sr[n] * sp + si[n] * cp;
          const br = ar * tr - ai * ti, bi = ar * ti + ai * tr;
          for (let l = lo; l < hi; l++) {
            const q = idx(k, n, l), kr = s.kern.kr[l], ki = s.kern.ki[l];
            Xr[q] += br * kr - bi * ki; Xi[q] += br * ki + bi * kr;
          }
        }
      }
    }
    for (let q = 0; q < Xr.length; q++) { Xr[q] += gauss(r) * Math.SQRT1_2; Xi[q] += gauss(r) * Math.SQRT1_2; }
    return { Xr, Xi, lo, Lw };
  }

  // ------------------------------------------------------------------ clairvoyant space-time covariance at one range bin
  // The scene is fixed: static clutter, the DC part of the plants and the Tx->Rx leakage add up to deterministic
  // per-channel vectors c_s (affected by vibration) and c_l; only the AC part of the plants (sway), the phase noise,
  // the vibration phase and the receiver noise are random from CPI to CPI.
  //   R = Phi o [ (c_s c_s^H) o Fv + c_l c_l^H + J0(beta) (c_s c_l^H + c_l c_s^H) ] + Phi o Fv o (S_ac (x) T_ac) + I
  function covariance(st, G, scene, H, l) {
    const K = G.K, N = G.N, n2 = K * N, T = st.pri;
    const rdc = lin(st.acdc) / (1 + lin(st.acdc)), rac = 1 / (1 + lin(st.acdc));
    const csr = new Float64Array(K), csi = new Float64Array(K), clr = new Float64Array(K), cli = new Float64Array(K);
    const Sa = [new Float64Array(K * K), new Float64Array(K * K)];
    for (const s of scene.S) {
      if (s.kind === "target") continue;
      const kr = s.kern.kr[l], ki = s.kern.ki[l];
      for (let a = 0; a < K; a++) {
        const gr = s.gr[a] * H.cr[a] - s.gi[a] * H.ci[a], gi = s.gr[a] * H.ci[a] + s.gi[a] * H.cr[a];
        // amplitude * e^{j ph} * g * kern
        const ar = s.A * (gr * Math.cos(s.ph) - gi * Math.sin(s.ph)), ai = s.A * (gr * Math.sin(s.ph) + gi * Math.cos(s.ph));
        const vr = ar * kr - ai * ki, vi = ar * ki + ai * kr, sc = s.kind === "plant" ? Math.sqrt(rdc) : 1;
        if (s.kind === "leak") { clr[a] += vr; cli[a] += vi; } else { csr[a] += sc * vr; csi[a] += sc * vi; }
      }
      if (s.kind === "plant") {
        const P = s.A * s.A * (kr * kr + ki * ki) * rac;
        for (let a = 0; a < K; a++) {
          const ar = s.gr[a] * H.cr[a] - s.gi[a] * H.ci[a], ai = s.gr[a] * H.ci[a] + s.gi[a] * H.cr[a];
          for (let b = 0; b < K; b++) {
            const br = s.gr[b] * H.cr[b] - s.gi[b] * H.ci[b], bi = s.gr[b] * H.ci[b] + s.gi[b] * H.cr[b];
            Sa[0][a * K + b] += P * (ar * br + ai * bi); Sa[1][a * K + b] += P * (ai * br - ar * bi);
          }
        }
      }
    }
    const bAc = st.icm / 100 / Math.SQRT2, Tac = new Float64Array(N), Fv = new Float64Array(N);
    for (let d = 0; d < N; d++) { const w = 4 * Math.PI * d * T / G.lam * bAc; Tac[d] = 1 / (1 + w * w); Fv[d] = J0(2 * H.beta * Math.sin(Math.PI * st.vibf * d * T)); }
    const j0b = J0(H.beta), ePn = Math.exp(-H.pnVar);
    const Rr = new Float64Array(n2 * n2), Ri = new Float64Array(n2 * n2);
    const mul = (ar, ai, br, bi) => [ar * br + ai * bi, ai * br - ar * bi];     // a * conj(b)
    for (let a = 0; a < K; a++) for (let b = 0; b < K; b++) {
      const [ssr, ssi] = mul(csr[a], csi[a], csr[b], csi[b]), [llr, lli] = mul(clr[a], cli[a], clr[b], cli[b]);
      const [s1r, s1i] = mul(csr[a], csi[a], clr[b], cli[b]), [s2r, s2i] = mul(clr[a], cli[a], csr[b], csi[b]);
      const xr = (s1r + s2r) * j0b, xi = (s1i + s2i) * j0b, pr = Sa[0][a * K + b], pi = Sa[1][a * K + b];
      for (let n = 0; n < N; n++) for (let m = 0; m < N; m++) {
        const d = Math.abs(n - m);
        const ftx = d === 0 ? 1 : ePn, frx = (a === b && d === 0) ? 1 : ePn, fp = ftx * frx;
        const cph = TAU * ((H.cfoTx - H.cfo[a]) * n - (H.cfoTx - H.cfo[b]) * m) * T, cc = Math.cos(cph), cs = Math.sin(cph);
        const vr = fp * ((ssr + pr * Tac[d]) * Fv[d] + llr + xr), vi = fp * ((ssi + pi * Tac[d]) * Fv[d] + lli + xi);
        const q = (a * N + n) * n2 + (b * N + m);
        Rr[q] = vr * cc - vi * cs; Ri[q] = vr * cs + vi * cc;
      }
    }
    for (let i = 0; i < n2; i++) Rr[i * n2 + i] += 1;
    return { Rr, Ri, n: n2 };
  }

  // ------------------------------------------------------------------ steering vectors
  // far-field subarray-level response for azimuth angle th (rad): analog beam pattern x channel phase
  function ffResp(G, th) {
    const s = Math.sin(th), gr = new Float64Array(G.K), gi = new Float64Array(G.K);
    for (let k = 0; k < G.K; k++) {
      let sr = 0, si = 0;
      for (let i = 0; i < G.Ne; i++) { const xe = G.elems[k][i], ph = G.k0 * xe * s - G.k0 * (xe - G.rx[k]) * G.sb; sr += Math.cos(ph); si += Math.sin(ph); }
      const a = elPat(s) / G.Ne; gr[k] = sr * a; gi[k] = si * a;
    }
    return { gr, gi };
  }
  const tAng = (G, x, y) => Math.atan2(x - G.xrc, y);
  function nominalSpatial(st, G, t) {
    if (st.steer === "near") { const R = rxResp(G, t.x, t.y); return { gr: R.gr, gi: R.gi }; }
    return ffResp(G, tAng(G, t.x, t.y));
  }
  // space-time vector a (x) (win .* b(f)), index k*N + n
  function stVec(G, a, win, f, T) {
    const N = G.N, vr = new Float64Array(G.K * N), vi = new Float64Array(G.K * N);
    for (let n = 0; n < N; n++) {
      const c = Math.cos(TAU * f * n * T), s = Math.sin(TAU * f * n * T), w = win ? win[n] : 1;
      for (let k = 0; k < G.K; k++) { vr[k * N + n] = w * (a.gr[k] * c - a.gi[k] * s); vi[k * N + n] = w * (a.gr[k] * s + a.gi[k] * c); }
    }
    return [vr, vi];
  }
  const mtiTaps = o => o === 2 ? [1, -1] : o === 3 ? [1, -2, 1] : [1];

  // ------------------------------------------------------------------ Doppler filter bank of a cube: Z[k][d][l] (d = 0..N-1, natural FFT order)
  function dopplerBank(G, cube, win) {
    const K = G.K, N = G.N, Lw = cube.Lw, Zr = new Float64Array(K * N * Lw), Zi = new Float64Array(K * N * Lw);
    const re = new Float64Array(N), im = new Float64Array(N);
    for (let k = 0; k < K; k++) for (let l = 0; l < Lw; l++) {
      for (let n = 0; n < N; n++) { const q = (k * N + n) * Lw + l; re[n] = cube.Xr[q] * win[n]; im[n] = cube.Xi[q] * win[n]; }
      fft(re, im, false);
      for (let d = 0; d < N; d++) { const q = (k * N + d) * Lw + l; Zr[q] = re[d]; Zi[q] = im[d]; }
    }
    return { Zr, Zi, Lw };
  }
  // response of Doppler filter d (window win, bin frequency d/(N T)) to a tone of frequency f: sum_n win[n] e^{j 2 pi (f T - d/N) n}
  function filtResp(G, win, d, f, T) {
    let sr = 0, si = 0; const a = TAU * (f * T - d / G.N);
    for (let n = 0; n < G.N; n++) { sr += win[n] * Math.cos(a * n); si += win[n] * Math.sin(a * n); }
    return [sr, si];
  }
  const wrapBin = (d, N) => ((d % N) + N) % N;

  // small dense Hermitian solve via Cholesky with loading
  function smallSolve(Rr, Ri, n, sr, si) { const C = chol(Rr, Ri, n); return cholSolve(C, sr, si); }

  // ------------------------------------------------------------------ the full pipeline
  function run(st) {
    const G = derive(st), scene = buildScene(st, G), H = hardware(st, G), T = st.pri, N = G.N, K = G.K, KN = K * N;
    const winD = windowVec(st.win, N);
    const tgo = st.obj.find(o => o.id === st.tgt && o.on) || st.obj.find(o => (o.kind === "human" || o.kind === "drone") && o.on);
    const t = tgo ? scene.tg[tgo.id] : null;
    // target range bin = peak of its range kernel
    let lt = 0; if (t) { let m = -1; for (let l = 0; l < G.L; l++) { const p = t.kern.kr[l] ** 2 + t.kern.ki[l] ** 2; if (p > m) { m = p; lt = l; } } }
    else lt = Math.min(G.L - 1, Math.round(2 * 3 / C0 * st.B));
    const cube = genCube(st, G, scene, H, st.seed * 31 + st.cpi * 977 + 1, true);
    const R = covariance(st, G, scene, H, lt), Cr = chol(R.Rr, R.Ri, KN);
    const out = { G, scene, H, cube, lt, t, tgo, R, winD };
    // target amplitude at its bin and true spatial signature (with calibration errors)
    const tgx = tgo ? tgo : { x: 0, y: 3 };
    const aNom = nominalSpatial(st, G, tgx);
    let at2 = 0; const gtr = new Float64Array(K), gti = new Float64Array(K);
    if (t) {
      at2 = t.A * t.A * (t.kern.kr[lt] ** 2 + t.kern.ki[lt] ** 2);
      for (let k = 0; k < K; k++) { gtr[k] = t.gr[k] * H.cr[k] - t.gi[k] * H.ci[k]; gti[k] = t.gr[k] * H.ci[k] + t.gi[k] * H.cr[k]; }
    }
    out.at2 = at2; out.aNom = aNom; out.thT = tAng(G, tgx.x, tgx.y);
    // steering mismatch loss (nominal vs true spatial signature), excluding calibration
    { const R0 = rxResp(G, tgx.x, tgx.y); let sr = 0, si = 0, na = 0, nb = 0;
      for (let k = 0; k < K; k++) { sr += aNom.gr[k] * R0.gr[k] + aNom.gi[k] * R0.gi[k]; si += aNom.gr[k] * R0.gi[k] - aNom.gi[k] * R0.gr[k]; na += aNom.gr[k] ** 2 + aNom.gi[k] ** 2; nb += R0.gr[k] ** 2 + R0.gi[k] ** 2; }
      out.mismatch = dB((sr * sr + si * si) / (na * nb)); }

    // ---------- training data for the adaptive post-Doppler (extended factored, 3 Doppler bins x K) processor
    const nTr = st.train === "cpi" ? st.ntrain : 0, past = [], pastCubes = [];
    const nCm = Math.max(nTr, 24);   // clutter-free past CPIs (also used for the clutter-map CFAR of the FFT/MTI detectors)
    for (let m = 0; m < nCm; m++) { const cb = genCube(st, G, scene, H, st.seed * 31 + 50000 + m * 13 + st.cpi * 977, false); pastCubes.push(cb); if (m < nTr) past.push(dopplerBank(G, cb, winD)); }
    const Zc = dopplerBank(G, cube, winD);
    const J = 3, nr = K * J, ld = st.load > -30 ? lin(st.load) * winD.reduce((s, w) => s + w * w, 0) : 0;
    const zVec = (Z, d, l) => {   // reduced snapshot at Doppler bin d, range l
      const zr = new Float64Array(nr), zi = new Float64Array(nr);
      for (let k = 0; k < K; k++) for (let j = 0; j < J; j++) { const q = (k * N + wrapBin(d + j - 1, N)) * Z.Lw + l; zr[k * J + j] = Z.Zr[q]; zi[k * J + j] = Z.Zi[q]; }
      return [zr, zi];
    };
    const covEst = (d, l) => {
      const Ar = new Float64Array(nr * nr), Ai = new Float64Array(nr * nr); let M = 0;
      const acc = z => { for (let a = 0; a < nr; a++) for (let b = 0; b < nr; b++) { Ar[a * nr + b] += z[0][a] * z[0][b] + z[1][a] * z[1][b]; Ai[a * nr + b] += z[1][a] * z[0][b] - z[0][a] * z[1][b]; } M++; };
      if (st.train === "cpi") for (const Z of past) acc(zVec(Z, d, l));
      else for (let q = 0; q < G.L; q++) if (Math.abs(q - l) > 1) acc(zVec(Zc, d, q));
      for (let i = 0; i < nr * nr; i++) { Ar[i] /= M; Ai[i] /= M; }
      for (let i = 0; i < nr; i++) Ar[i * nr + i] += ld + 1e-9 * (Ar[i * nr + i] + 1);
      return { Ar, Ai, M };
    };
    out.nTrain = st.train === "cpi" ? nTr : G.L - 3;

    // ---------- SINR versus radial velocity for four processors (true covariance at the target bin)
    const vz = Math.min(G.vmax, 2), NV = N >= 128 ? 161 : 241, vs = [], sinr = { conv: [], mti: [], opt: [], efa: [] };
    out.vz = vz;
    const taps = mtiTaps(st.mti), no = taps.length - 1, winM = windowVec(st.win, N - no);
    const effCache = {};
    for (let i = 0; i < NV; i++) {
      const v = -vz + 2 * vz * i / (NV - 1), f = 2 * v / G.lam; vs.push(v);
      const [str, sti] = stVec(G, { gr: gtr, gi: gti }, null, f, T);              // true target signature
      if (H.cfoTx || H.cfo.some(x => x)) for (let k = 0; k < K; k++) for (let n = 0; n < N; n++) {   // CFO ramps also hit the target
        const p = TAU * (H.cfoTx - H.cfo[k]) * n * T, c = Math.cos(p), s = Math.sin(p), q = k * N + n, r0 = str[q];
        str[q] = r0 * c - sti[q] * s; sti[q] = r0 * s + sti[q] * c; }
      const evalW = (wr, wi) => at2 * ip2(wr, wi, str, sti) / Math.max(1e-30, quad(R.Rr, R.Ri, KN, wr, wi));
      // conventional: spatial beam x windowed Doppler filter
      const [cr, ci] = stVec(G, aNom, winD, f, T); sinr.conv.push(evalW(cr, ci));
      // MTI canceller, then windowed Doppler filter on the remaining N - order pulses
      { const wr = new Float64Array(KN), wi = new Float64Array(KN);
        for (let k = 0; k < K; k++) for (let n = 0; n < N; n++) {
          let sr = 0, si = 0;
          for (let j = 0; j <= no; j++) { const m = n - j; if (m < 0 || m >= N - no) continue; const ph = TAU * f * m * T, w = winM[m] * taps[j]; sr += w * Math.cos(ph); si += w * Math.sin(ph); }
          wr[k * N + n] = aNom.gr[k] * sr - aNom.gi[k] * si; wi[k * N + n] = aNom.gr[k] * si + aNom.gi[k] * sr;
        }
        sinr.mti.push(evalW(wr, wi)); }
      // optimum full-DOF STAP: clairvoyant covariance AND the true target signature (calibration errors, near field, CFO),
      // w = R^-1 s_true, so its SINR = at2 * s^H R^-1 s is an upper bound for every linear processor on the same data
      { const [wr, wi] = cholSolve(Cr, str, sti); sinr.opt.push(evalW(wr, wi)); }
      // adaptive extended-factored post-Doppler STAP (3 bins x K channels)
      { const d0 = wrapBin(Math.round(f * T * N), N);
        if (!effCache[d0]) effCache[d0] = covEst(d0, lt);
        const E = effCache[d0], sr = new Float64Array(nr), si = new Float64Array(nr), fr = [];
        for (let j = 0; j < J; j++) fr.push(filtResp(G, winD, d0 + j - 1, f, T));
        for (let k = 0; k < K; k++) for (let j = 0; j < J; j++) { const [a, b] = fr[j]; sr[k * J + j] = aNom.gr[k] * a - aNom.gi[k] * b; si[k * J + j] = aNom.gr[k] * b + aNom.gi[k] * a; }
        const [wr2, wi2] = smallSolve(E.Ar, E.Ai, nr, sr, si);
        const wr = new Float64Array(KN), wi = new Float64Array(KN);
        for (let k = 0; k < K; k++) for (let j = 0; j < J; j++) {
          const dd = wrapBin(d0 + j - 1, N), a = wr2[k * J + j], b = wi2[k * J + j];
          for (let n = 0; n < N; n++) { const ph = TAU * dd * n / N, c = winD[n] * Math.cos(ph), s = winD[n] * Math.sin(ph); wr[k * N + n] += a * c - b * s; wi[k * N + n] += a * s + b * c; }
        }
        sinr.efa.push(evalW(wr, wi)); }
    }
    for (const k in sinr) sinr[k] = sinr[k].map(x => dB(Math.max(x, 1e-12)));
    out.vs = vs; out.sinr = sinr;
    // minimum detectable velocity: smallest |v| beyond which SINR stays above the requirement for 3 grid points
    const mdv = arr => {
      const c = (NV - 1) / 2; let pos = NaN, neg = NaN;
      for (let i = c; i < NV - 3; i++) if (arr[i] >= st.req && arr[i + 1] >= st.req && arr[i + 2] >= st.req) { pos = vs[i]; break; }
      for (let i = c; i > 2; i--) if (arr[i] >= st.req && arr[i - 1] >= st.req && arr[i - 2] >= st.req) { neg = -vs[i]; break; }
      return Math.max(pos, neg);
    };
    out.mdv = { conv: mdv(sinr.conv), mti: mdv(sinr.mti), opt: mdv(sinr.opt), efa: mdv(sinr.efa) };
    // SINR at the actual target velocity
    if (tgo) { const i = Math.round((tgo.v + vz) / (2 * vz) * (NV - 1)); out.atT = {}; for (const k in sinr) out.atT[k] = sinr[k][clamp(i, 0, NV - 1)]; }

    // ---------- clutter-plus-noise Doppler spectrum at the target bin and angle (Fourier, normalised to noise)
    const NVs = 240, spec = [], specV = [];
    for (let i = 0; i < NVs; i++) {
      const v = -vz + 2 * vz * (i + 0.5) / NVs, [wr, wi] = stVec(G, aNom, winD, 2 * v / G.lam, T);
      let nn = 0; for (let q = 0; q < KN; q++) nn += wr[q] * wr[q] + wi[q] * wi[q];
      spec.push(dB(quad(R.Rr, R.Ri, KN, wr, wi) / nn)); specV.push(v);
    }
    out.spec = spec; out.specV = specV;
    // MTI frequency response
    out.mtiResp = specV.map(v => { let sr = 0, si = 0; taps.forEach((h, j) => { sr += h * Math.cos(TAU * 2 * v / G.lam * j * T); si -= h * Math.sin(TAU * 2 * v / G.lam * j * T); }); const g = taps.reduce((s, h) => s + h * h, 0); return dB((sr * sr + si * si) / g + 1e-12); });

    // ---------- angle-Doppler: clutter Fourier spectrum and optimum STAP pattern at the target bin
    const NA = 97, NVa = 96, ths = [], va = [];
    for (let i = 0; i < NA; i++) ths.push((-60 + 120 * i / (NA - 1)) * Math.PI / 180);
    for (let j = 0; j < NVa; j++) va.push(-vz + 2 * vz * (j + 0.5) / NVa);
    const AF = ths.map(th => ffResp(G, th));
    // block quadratic forms M_ab(v) = (win b)^H R_ab (win b)
    const Mab = [];
    for (let j = 0; j < NVa; j++) {
      const f = 2 * va[j] / G.lam, br = new Float64Array(N), bi = new Float64Array(N);
      for (let n = 0; n < N; n++) { br[n] = winD[n] * Math.cos(TAU * f * n * T); bi[n] = winD[n] * Math.sin(TAU * f * n * T); }
      const M = [new Float64Array(K * K), new Float64Array(K * K)];
      for (let a = 0; a < K; a++) for (let b = 0; b < K; b++) {
        let sr = 0, si = 0;
        for (let n = 0; n < N; n++) {
          let tr = 0, ti = 0; const row = (a * N + n) * KN + b * N;
          for (let m = 0; m < N; m++) { const rr = R.Rr[row + m], ri = R.Ri[row + m]; tr += rr * br[m] - ri * bi[m]; ti += rr * bi[m] + ri * br[m]; }
          sr += br[n] * tr + bi[n] * ti; si += br[n] * ti - bi[n] * tr;
        }
        M[0][a * K + b] = sr; M[1][a * K + b] = si;
      }
      Mab.push(M);
    }
    let w2 = 0; for (let n = 0; n < N; n++) w2 += winD[n] * winD[n];
    const ADs = new Float64Array(NA * NVa);
    for (let i = 0; i < NA; i++) for (let j = 0; j < NVa; j++) {
      const a = AF[i], M = Mab[j]; let s = 0, na = 0;
      for (let p = 0; p < K; p++) { na += a.gr[p] ** 2 + a.gi[p] ** 2; for (let q = 0; q < K; q++) {
        const mr = M[0][p * K + q], mi = M[1][p * K + q];
        // a_p^* M_pq a_q
        const tr = mr * a.gr[q] - mi * a.gi[q], ti = mr * a.gi[q] + mi * a.gr[q];
        s += a.gr[p] * tr + a.gi[p] * ti; } }
      ADs[j * NA + i] = s / Math.max(na * w2, 1e-12);
    }
    // optimum weight at the target velocity, pattern over the grid
    const fT = tgo ? 2 * tgo.v / G.lam : 0;
    const [sTr, sTi] = stVec(G, aNom, null, fT, T), [wOr, wOi] = cholSolve(Cr, sTr, sTi);
    const Bk = [];   // B[k](v) = sum_n conj(w[k,n]) b_n(v)
    for (let j = 0; j < NVa; j++) {
      const f = 2 * va[j] / G.lam, row = [new Float64Array(K), new Float64Array(K)];
      for (let k = 0; k < K; k++) { let sr = 0, si = 0; for (let n = 0; n < N; n++) { const c = Math.cos(TAU * f * n * T), s = Math.sin(TAU * f * n * T), wr = wOr[k * N + n], wi = -wOi[k * N + n]; sr += wr * c - wi * s; si += wr * s + wi * c; } row[0][k] = sr; row[1][k] = si; }
      Bk.push(row);
    }
    const ADw = new Float64Array(NA * NVa);
    for (let i = 0; i < NA; i++) for (let j = 0; j < NVa; j++) {
      const a = AF[i], b = Bk[j]; let sr = 0, si = 0;
      for (let k = 0; k < K; k++) { sr += b[0][k] * a.gr[k] - b[1][k] * a.gi[k]; si += b[0][k] * a.gi[k] + b[1][k] * a.gr[k]; }
      ADw[j * NA + i] = sr * sr + si * si;
    }
    out.ad = { ths, va, ADs, ADw, NA, NVa };

    // ---------- range-Doppler maps: conventional (beam + FFT), MTI + FFT, and adaptive post-Doppler STAP (AMF statistic)
    const L = G.L;
    const nb = aNom.gr.reduce((s, x, k) => s + x * x + aNom.gi[k] ** 2, 0);
    let wm2 = 0; for (let m = 0; m < N - no; m++) wm2 += winM[m] ** 2;
    const g2 = taps.reduce((s, h) => s + h * h, 0);
    // beam + Doppler FFT and beam + MTI + Doppler FFT maps of one cube (power re thermal noise)
    const fftMaps = X => {
      const Pc = new Float64Array(N * L), Pm = new Float64Array(N * L);
      const re = new Float64Array(N), im = new Float64Array(N), re2 = new Float64Array(N), im2 = new Float64Array(N), yr = new Float64Array(N), yi = new Float64Array(N);
      for (let l = 0; l < L; l++) {
        yr.fill(0); yi.fill(0);
        for (let n = 0; n < N; n++) for (let k = 0; k < K; k++) { const q = (k * N + n) * L + l; yr[n] += aNom.gr[k] * X.Xr[q] + aNom.gi[k] * X.Xi[q]; yi[n] += aNom.gr[k] * X.Xi[q] - aNom.gi[k] * X.Xr[q]; }
        for (let n = 0; n < N; n++) { re[n] = yr[n] * winD[n]; im[n] = yi[n] * winD[n]; }
        re2.fill(0); im2.fill(0);
        for (let m = 0; m < N - no; m++) { let a = 0, b = 0; taps.forEach((h, j) => { a += h * yr[m + no - j]; b += h * yi[m + no - j]; }); re2[m] = a * winM[m]; im2[m] = b * winM[m]; }
        fft(re, im, false); fft(re2, im2, false);
        for (let d = 0; d < N; d++) { const dd = (d + N / 2) % N;   // fftshift: row 0 = most negative velocity
          Pc[dd * L + l] = (re[d] ** 2 + im[d] ** 2) / (nb * w2); Pm[dd * L + l] = (re2[d] ** 2 + im2[d] ** 2) / (nb * wm2 * g2); }
      }
      return [Pc, Pm];
    };
    const [RDc, RDm] = fftMaps(cube), RDs = new Float64Array(N * L);
    // clutter-map CFAR for the FFT and MTI detectors: divide each cell by its mean power over the clutter-only past CPIs,
    // so that all three detectors are judged by the same statistic (output power over interference-plus-noise in that cell)
    const Mc = new Float64Array(N * L), Mm = new Float64Array(N * L);
    for (const cb of pastCubes) { const [a, b] = fftMaps(cb); for (let i = 0; i < N * L; i++) { Mc[i] += a[i] / nCm; Mm[i] += b[i] / nCm; } }
    const RDcN = RDc.map((x, i) => x / Math.max(Mc[i], 1e-30)), RDmN = RDm.map((x, i) => x / Math.max(Mm[i], 1e-30));
    for (let d = 0; d < N; d++) {
      const fd = (d / N) / T;
      const sr = new Float64Array(nr), si = new Float64Array(nr), fr = [];
      for (let j = 0; j < J; j++) fr.push(filtResp(G, winD, d + j - 1, fd, T));
      for (let k = 0; k < K; k++) for (let j = 0; j < J; j++) { const [a, b] = fr[j]; sr[k * J + j] = aNom.gr[k] * a - aNom.gi[k] * b; si[k * J + j] = aNom.gr[k] * b + aNom.gi[k] * a; }
      let Eshared = null;
      for (let l = 0; l < L; l++) {
        const E = st.train === "cpi" ? covEst(d, l) : (Eshared && false) || covEst(d, l);
        const C = chol(E.Ar, E.Ai, nr), [ur, ui] = cholSolve(C, sr, si);
        const [zr, zi] = zVec(Zc, d, l);
        let nr2 = 0, ni2 = 0, den = 0; for (let q = 0; q < nr; q++) { nr2 += ur[q] * zr[q] + ui[q] * zi[q]; ni2 += ur[q] * zi[q] - ui[q] * zr[q]; den += ur[q] * sr[q] + ui[q] * si[q]; }
        RDs[((d + N / 2) % N) * L + l] = (nr2 * nr2 + ni2 * ni2) / Math.max(den, 1e-30);
      }
    }
    out.rd = { RDc, RDm, RDs, RDcN, RDmN, Mm };
    return out;
  }

  // ------------------------------------------------------------------ drawing helpers
  const LUT = (() => { const L = new Uint8ClampedArray(256 * 3); for (let i = 0; i < 256; i++) { const c = parula(i / 255); L[3 * i] = c[0]; L[3 * i + 1] = c[1]; L[3 * i + 2] = c[2]; } return L; })();
  // dB image canvas from power values (row 0 = top); lo/hi in dB
  function imgCanvas(P, nx, ny, lo, hi) {
    const c = document.createElement("canvas"); c.width = nx; c.height = ny;
    const o = c.getContext("2d"), im = o.createImageData(nx, ny), d = im.data;
    for (let i = 0; i < nx * ny; i++) {
      const t = clamp(Math.round((dB(Math.max(P[i], 1e-30)) - lo) / (hi - lo) * 255), 0, 255);
      d[4 * i] = LUT[3 * t]; d[4 * i + 1] = LUT[3 * t + 1]; d[4 * i + 2] = LUT[3 * t + 2]; d[4 * i + 3] = 255;
    }
    o.putImageData(im, 0, 0); return c;
  }
  function drawImg(ctx, c, R, smooth) { ctx.save(); ctx.imageSmoothingEnabled = !!smooth; ctx.drawImage(c, R.x, R.y, R.w, R.h); ctx.restore(); }
  // draw image onto the parallelogram O + s*u + t*v
  function drawFace(ctx, c, O, u, v) {
    ctx.save(); ctx.transform(u[0] / c.width, u[1] / c.width, v[0] / c.height, v[1] / c.height, O[0], O[1]);
    ctx.imageSmoothingEnabled = false; ctx.drawImage(c, 0, 0); ctx.restore();
  }
  function cbar(ctx, T, x, y, w, lo, hi, unit) {
    for (let i = 0; i < w; i++) { const c = parula(i / (w - 1)); ctx.fillStyle = `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`; ctx.fillRect(x + i, y, 1.2, 7); }
    label(ctx, T, fmtv(lo, 0) + " dB", x, y - 3, "left", T.muted, "9.5px Inter, sans-serif");
    label(ctx, T, fmtv(hi, 0) + " dB" + (unit ? " " + unit : ""), x + w, y - 3, "right", T.muted, "9.5px Inter, sans-serif");
  }
  function box(ctx, T, x, y, w, h, fill, stroke, r) { roundRect(ctx, x, y, w, h, r || 5); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = stroke || T.border; ctx.lineWidth = 1; ctx.stroke(); }
  function cable(ctx, pts, color, dash, w) {
    ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = w || 1.8; ctx.setLineDash(dash || []); ctx.beginPath();
    pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); ctx.restore();
  }
  function txt(ctx, T, s, x, y, al, col, font) { label(ctx, T, s, x, y, al, col, font || "10px Inter, sans-serif"); }
  function patchGrid(ctx, x, y, w, h, n, col) {
    const sx = w / n, sy = h / n; ctx.fillStyle = col;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) ctx.fillRect(x + (i + 0.25) * sx, y + (j + 0.25) * sy, sx * 0.5, sy * 0.5);
  }
  // USRP X310 icon
  function usrp(ctx, T, x, y, w, h, title, sub, dbs) {
    box(ctx, T, x, y, w, h, T.dark ? "#2b3138" : "#3a4048", "#11151a", 4);
    ctx.fillStyle = "#1b1f24"; ctx.fillRect(x + 4, y + 4, w - 8, 13);
    txt(ctx, T, title, x + 8, y + 14, "left", "#e8edf2", "600 9.5px Inter, sans-serif");
    for (let i = 0; i < 3; i++) { ctx.fillStyle = "#9aa4ad"; ctx.beginPath(); ctx.arc(x + w - 12 - i * 9, y + 10, 2.5, 0, TAU); ctx.fill(); }
    if (sub) txt(ctx, T, sub, x + 8, y + h - 6, "left", "#c9d1d9", "9px Inter, sans-serif");
    (dbs || []).forEach((d, i) => { const yy = y + 22 + i * ((h - 34) / dbs.length); box(ctx, T, x + 8, yy, w - 16, (h - 38) / dbs.length, d.col, "#0d1117", 3); txt(ctx, T, d.t, x + 14, yy + 12, "left", "#ffffff", "9px Inter, sans-serif"); });
  }
  function evk(ctx, T, x, y, w, h, name, sub) {
    box(ctx, T, x, y, w, h, T.dark ? "#14532d" : "#1f6f43", "#0b3b22", 4);
    box(ctx, T, x + w - h + 4, y + 4, h - 8, h - 8, "#c58b2b", "#7a5418", 2);
    patchGrid(ctx, x + w - h + 6, y + 6, h - 12, h - 12, 4, "#f4d58d");
    txt(ctx, T, name, x + 5, y + 12, "left", "#e7f6ec", "600 9px Inter, sans-serif");
    if (sub) txt(ctx, T, sub, x + 5, y + h - 5, "left", "#bfe3cb", "8.5px Inter, sans-serif");
  }
  function beamIcon(ctx, x, y, dir, col) {
    ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 1.2;
    for (let i = 1; i <= 3; i++) { ctx.beginPath(); ctx.arc(x, y, 5 * i, dir - 0.6, dir + 0.6); ctx.stroke(); }
    ctx.restore();
  }
  function plantIcon(ctx, x, y, s, T) {
    ctx.fillStyle = "#8b5a2b"; ctx.fillRect(x - s * 0.35, y + s * 0.15, s * 0.7, s * 0.5);
    ctx.fillStyle = T.dark ? "#4ade80" : "#15803d";
    for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * 0.45; ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * s * 0.45, y + Math.sin(a) * s * 0.45, s * 0.32, s * 0.16, a, 0, TAU); ctx.fill(); }
  }
  function droneIcon(ctx, x, y, s, col) {
    ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - s, y - s); ctx.lineTo(x + s, y + s); ctx.moveTo(x + s, y - s); ctx.lineTo(x - s, y + s); ctx.stroke();
    ctx.lineWidth = 1.2; for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, s * 0.55, 0, TAU); ctx.stroke(); }
    ctx.fillStyle = col; ctx.fillRect(x - 3, y - 3, 6, 6);
  }
  function humanIcon(ctx, x, y, s, col) {
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, s * 0.9, s * 0.5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = "#f2c9a0"; ctx.beginPath(); ctx.arc(x, y, s * 0.38, 0, TAU); ctx.fill();
  }
  function npyBlob(f32, shape) {
    let h = "{'descr': '<f4', 'fortran_order': False, 'shape': (" + shape.join(", ") + (shape.length === 1 ? "," : "") + "), }";
    const pad = (64 - (10 + h.length + 1) % 64) % 64; h += " ".repeat(pad) + "\n";
    const buf = new Uint8Array(10 + h.length + f32.byteLength);
    buf.set([0x93, 78, 85, 77, 80, 89, 1, 0], 0); buf[8] = h.length & 255; buf[9] = h.length >> 8;
    for (let i = 0; i < h.length; i++) buf[10 + i] = h.charCodeAt(i);
    buf.set(new Uint8Array(f32.buffer), 10 + h.length);
    return new Blob([buf], { type: "application/octet-stream" });
  }
  // minimal ZIP writer (stored, no compression) so one click gives one file
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u8) { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  async function zipBlob(files) {   // files: [{name, blob}]
    const parts = [], cen = []; let off = 0;
    for (const f of files) {
      const data = new Uint8Array(await f.blob.arrayBuffer()), nm = new TextEncoder().encode(f.name), crc = crc32(data);
      const h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(8, 0, true); h.setUint32(14, crc, true);
      h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, nm.length, true);
      parts.push(h.buffer, nm, data);
      const c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint32(16, crc, true);
      c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, nm.length, true); c.setUint32(42, off, true);
      cen.push(c.buffer, nm); off += 30 + nm.length + data.length;
    }
    let cl = 0; cen.forEach(x => cl += x.byteLength);
    const e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cl, true); e.setUint32(16, off, true);
    return new Blob([...parts, ...cen, e.buffer], { type: "application/zip" });
  }
  function download(blob, name) { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }

  const CSS = `
.nf-stap .nf-stap-bar{display:flex;flex-wrap:wrap;gap:.4rem .6rem;align-items:center;margin-bottom:.5rem}
.nf-stap .nf-stap-status{font-size:.68rem;opacity:.8;margin-left:auto}
.nf-stap .nf-stap-grid{display:grid;grid-template-columns:1fr;gap:.8rem}
.nf-stap canvas{width:100%;height:auto;display:block}
.nf-stap details{border:1px solid var(--md-default-fg-color--lightest);border-radius:6px;padding:.25rem .6rem;margin:.35rem 0}
.nf-stap summary{font-size:.74rem;font-weight:600;cursor:pointer}
.nf-stap .nf-controls{margin:.4rem 0 .2rem}
.nf-stap .nf-ctrl input[type=range]{width:120px}
.nf-stap .nf-stap-tabs{display:flex;flex-wrap:wrap;gap:.3rem;margin-bottom:.4rem}
.nf-stap .nf-stap-tabs button{font-size:.66rem;padding:.25em .8em;border-radius:12px;border:1px solid var(--md-default-fg-color--lighter);background:transparent;color:var(--md-default-fg-color);cursor:pointer}
.nf-stap .nf-stap-tabs button.on{background:var(--md-accent-fg-color);color:#fff;border-color:var(--md-accent-fg-color)}
.nf-stap .nf-stap-sec{font-size:.68rem;font-weight:600;opacity:.75;margin:.2rem 0 .3rem;text-transform:uppercase;letter-spacing:.04em}
.nf-stap .nf-warn{color:#c2410c}
.nf-stap.nf-stap-full{position:fixed;inset:0;z-index:1000;overflow:auto;background:var(--md-default-bg-color);padding:.8rem 1.2rem;margin:0;border-radius:0;max-width:none}
.nf-stap.nf-stap-full .nf-stap-grid{grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:start}
.nf-stap.nf-stap-full .nf-stap-right{position:sticky;top:0}
.nf-stap:fullscreen{background:var(--md-default-bg-color,#fff);overflow:auto}
`;

  // ------------------------------------------------------------------ the simulator
  function stapDemo(root) {
    if (!document.getElementById("nf-stap-css")) { const s = document.createElement("style"); s.id = "nf-stap-css"; s.textContent = CSS; document.head.append(s); }
    root.classList.add("nf-stap");
    const st = defaults(); let out = null, busy = false, pend = false;
    const DPR = 2, mk = (W, H) => { const c = el("canvas", { width: W * DPR, height: H * DPR, class: "nf-canvas" }); const x = c.getContext("2d"); x.scale(DPR, DPR); return [c, x]; };
    const [cHW, xHW] = mk(800, 300), [cSc, xSc] = mk(800, 430), [cRs, xRs] = mk(800, 480);
    const status = el("span", { class: "nf-stap-status" }, ["ready"]);
    const readout = el("div", { class: "nf-readout" }), budgetOut = el("div", { class: "nf-readout" });
    // full screen: the browser's own full-screen mode when allowed (hides tabs and toolbars), otherwise a page-filling overlay
    const setFull = on => { root.classList.toggle("nf-stap-full", on); full.textContent = on ? "✕ Exit full screen (Esc)" : "⛶ Full screen"; drawAll(); };
    const full = NFC.button("⛶ Full screen", () => {
      const on = !root.classList.contains("nf-stap-full");
      if (on) { setFull(true); try { const p = root.requestFullscreen && root.requestFullscreen({ navigationUI: "hide" }); if (p && p.catch) p.catch(() => {}); } catch (e) {} }
      else { if (document.fullscreenElement === root) { try { document.exitFullscreen(); } catch (e) {} } setFull(false); }
    });
    document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement && root.classList.contains("nf-stap-full")) setFull(false); });
    document.addEventListener("keydown", e => { if (e.key === "Escape" && root.classList.contains("nf-stap-full") && !document.fullscreenElement) setFull(false); });
    const reseed = NFC.button("New realisation", () => { st.cpi++; schedule(); });
    const reset = NFC.button("Reset", () => { Object.assign(st, defaults()); rebuildControls(); schedule(); });
    const dl = NFC.button("Download cube (.zip)", () => {
      if (!out) return; const c = out.cube, f = new Float32Array(c.Xr.length * 2);
      for (let i = 0; i < c.Xr.length; i++) { f[2 * i] = c.Xr[i]; f[2 * i + 1] = c.Xi[i]; }
      zipBlob([{ name: "cube.npy", blob: npyBlob(f, [out.G.K, out.G.N, out.G.L, 2]) }, { name: "meta.json", blob: new Blob([JSON.stringify(meta(), null, 1)]) }]).then(z => download(z, "stap_cube.zip"));
    });
    const bsel = NFC.selectCtrl("Dataset size", [["50", "50 CPIs"], ["200", "200 CPIs"], ["500", "500 CPIs"]], () => {});
    const gen = NFC.button("Generate dataset", () => makeDataset(+bsel.sel.value));
    root.append(el("div", { class: "nf-stap-bar" }, [full, reseed, reset, dl, bsel.row, gen, status]));
    const tabs = el("div", { class: "nf-stap-tabs" });
    const TABS = [["cube", "1 · Data cube"], ["rd", "2 · Range–Doppler: FFT vs MTI"], ["mdv", "3 · Clutter spread & MDV"], ["ad", "4 · Angle–Doppler & STAP"], ["det", "5 · Detection after STAP"], ["budget", "6 · Link budget"]];
    const tabBtns = TABS.map(([id, t]) => { const b = el("button", { type: "button" }, [t]); b.addEventListener("click", () => { st.tab = id; tabBtns.forEach(x => x.classList.remove("on")); b.classList.add("on"); drawRes(); }); return b; });
    tabBtns[0].classList.add("on"); tabs.append(...tabBtns);
    const ctrlBox = el("div", {});
    const left = el("div", {}, [el("div", { class: "nf-stap-sec" }, ["Setup: hardware chain"]), cHW, el("div", { class: "nf-stap-sec" }, ["Setup: room (top view, drag the objects)"]), cSc, ctrlBox]);
    const right = el("div", { class: "nf-stap-right" }, [el("div", { class: "nf-stap-sec" }, ["Results"]), tabs, cRs, readout]);
    root.append(el("div", { class: "nf-stap-grid" }, [left, right]));
    root.append(el("div", { class: "nf-caption" }, ["A monostatic OFDM radar at 24–29.5 GHz: one EVK02004 array transmits, four EVK02004 arrays receive into four coherent USRP channels. Everything is computed in your browser from the parameters above; drag objects in the room, change the hardware and the clutter, and compare Doppler processing, MTI and STAP. The data cube and labelled datasets can be downloaded as NumPy arrays for deep-learning experiments."]));

    // ---------- controls
    function chk(lbl, get, set) {
      const i = el("input", { type: "checkbox" }); i.checked = !!get(); i.addEventListener("change", () => { set(i.checked ? 1 : 0); schedule(); });
      return el("label", { class: "nf-ctrl" }, [i, el("span", {}, [lbl])]);
    }
    const S = (lbl, a, b, s, get, show, set) => NFC.sl(lbl, a, b, s, get(), show, v => { set(v); schedule(); }).row;
    const SEL = (lbl, opts, get, set) => { const c = NFC.selectCtrl(lbl, opts, v => { set(v); schedule(); }); c.sel.value = String(get()); return c.row; };
    const O = id => st.obj.find(o => o.id === id);
    function group(t, open, items) { const d = el("details", open ? { open: "" } : {}, [el("summary", {}, [t]), el("div", { class: "nf-controls" }, items)]); return d; }
    function rebuildControls() {
      ctrlBox.innerHTML = "";
      ctrlBox.append(
        group("Scene: targets and clutter objects", true, [
          SEL("Target under test", [["human", "human"], ["drone", "drone"]], () => st.tgt, v => st.tgt = v),
          S("Human speed", -2, 2, 0.05, () => O("human").v, v => fmtv(v) + " m/s", v => O("human").v = v),
          S("Drone speed", -3, 3, 0.05, () => O("drone").v, v => fmtv(v) + " m/s", v => O("drone").v = v),
          S("Human RCS", -15, 5, 1, () => O("human").rcs, v => v + " dBsm", v => O("human").rcs = v),
          S("Drone RCS", -30, -5, 1, () => O("drone").rcs, v => v + " dBsm", v => O("drone").rcs = v),
          chk("human", () => O("human").on, v => O("human").on = v), chk("drone", () => O("drone").on, v => O("drone").on = v),
          chk("micro-Doppler", () => O("human").md, v => { O("human").md = v; O("drone").md = v; }),
          chk("plants", () => O("plant1").on, v => { O("plant1").on = v; O("plant2").on = v; }), chk("metal cabinet", () => O("cab").on, v => O("cab").on = v),
          chk("side walls", () => st.side, v => st.side = v),
          S("Back wall at", 3, 9, 0.1, () => st.room.d, v => fmtv(v, 1) + " m", v => { st.room.d = v; st.obj.forEach(o => o.y = Math.min(o.y, v - 0.3)); }),
          S("Wall reflectivity σ⁰", -25, 0, 1, () => st.wall, v => v + " dB", v => st.wall = v),
          S("Plant RCS", -20, 5, 1, () => O("plant1").rcs, v => v + " dBsm", v => { O("plant1").rcs = v; O("plant2").rcs = v; })
        ]),
        group("Hardware, geometry and synchronisation", true, [
          S("Carrier", 24.25, 29.5, 0.05, () => st.fc / 1e9, v => fmtv(v, 2) + " GHz", v => st.fc = v * 1e9),
          SEL("OFDM bandwidth", [["20", "20 MHz"], ["40", "40 MHz"], ["80", "80 MHz (TwinRX max)"]], () => st.B / 1e6, v => st.B = +v * 1e6),
          S("Tx EIRP", 0, 46, 1, () => st.eirp, v => v + " dBm", v => st.eirp = v),
          S("Rx noise figure", 4, 14, 0.5, () => st.nf, v => v + " dB", v => st.nf = v),
          S("Tx→Rx isolation", 25, 90, 1, () => st.iso, v => v + " dB", v => st.iso = v),
          S("Tx–Rx spacing", 5, 100, 1, () => st.dtr, v => v + " cm", v => st.dtr = v),
          S("Rx array spacing d", 2.2, 50, 0.1, () => st.dsub, v => fmtv(v, 1) + " cm", v => st.dsub = v),
          S("Analog beam angle", -40, 40, 1, () => st.beam, v => v + "°", v => st.beam = v),
          SEL("Synchronisation", [["lo", "ideal: one LO for all EVKs"], ["ref", "shared reference, 1×X310 + 2 TwinRX (LO shared)"], ["pps", "4 separate USRPs, shared 10 MHz/PPS"], ["none", "no shared reference"]], () => st.sync, v => st.sync = v),
          S("EVK phase noise (in-loop)", -115, -75, 1, () => st.pn, v => v + " dBc/Hz", v => st.pn = v),
          S("Reference accuracy", 0.01, 2, 0.01, () => st.ppm, v => fmtv(v, 2) + " ppm", v => st.ppm = v),
          SEL("Channel calibration", [["1", "calibrated"], ["0", "not calibrated"]], () => st.cal, v => st.cal = +v),
          S("Residual phase error", 0, 30, 0.5, () => st.calPh, v => fmtv(v, 1) + "° rms", v => st.calPh = v),
          S("Residual gain error", 0, 3, 0.1, () => st.calAmp, v => fmtv(v, 1) + " dB rms", v => st.calAmp = v)
        ]),
        group("Factors that spread the clutter", false, [
          S("Plant sway spread σv", 0, 30, 0.5, () => st.icm, v => fmtv(v, 1) + " cm/s", v => st.icm = v),
          S("Plant DC/AC ratio", -20, 20, 1, () => st.acdc, v => v + " dB", v => st.acdc = v),
          S("Mount vibration", 0, 0.5, 0.01, () => st.vib, v => fmtv(v, 2) + " mm", v => st.vib = v),
          S("Vibration frequency", 2, 200, 1, () => st.vibf, v => v + " Hz", v => st.vibf = v),
          SEL("Doppler window", [["rect", "rectangular"], ["hann", "Hann"], ["bh", "Blackman-Harris"]], () => st.win, v => st.win = v),
          SEL("Range window", [["rect", "rectangular"], ["hann", "Hann"]], () => st.rwin, v => st.rwin = v)
        ]),
        group("Waveform, MTI and STAP processing", false, [
          SEL("Pulses per CPI", [["32", "32"], ["64", "64"], ["128", "128"]], () => st.N, v => st.N = +v),
          SEL("Sensing symbol interval", [["0.125", "0.125 ms"], ["0.25", "0.25 ms"], ["0.5", "0.5 ms"], ["1", "1 ms"]], () => st.pri * 1e3, v => st.pri = +v / 1e3),
          SEL("MTI canceller", [["1", "none"], ["2", "2-pulse"], ["3", "3-pulse"]], () => st.mti, v => st.mti = +v),
          SEL("Steering model", [["near", "near field (spherical)"], ["far", "far field (plane wave)"]], () => st.steer, v => st.steer = v),
          SEL("STAP training data", [["cpi", "past CPIs, same range bin"], ["range", "neighbouring range bins"]], () => st.train, v => st.train = v),
          S("Training CPIs", 12, 128, 1, () => st.ntrain, v => String(v), v => st.ntrain = v),
          S("Diagonal loading", -30, 20, 1, () => st.load, v => v <= -30 ? "off" : v + " dB", v => st.load = v),
          S("Required SINR", 5, 20, 0.5, () => st.req, v => fmtv(v, 1) + " dB", v => st.req = v)
        ])
      );
    }
    rebuildControls();

    // ---------- scene geometry mapping
    const SC = { x0: 12, y0: 12, w: 520, h: 406 };
    const sm = () => { const W = st.room.w + 0.6, D = st.room.d + 1.3, s = Math.min(SC.w / W, SC.h / D); return { s, ox: SC.x0 + SC.w / 2, oy: SC.y0 + SC.h - 0.8 * s }; };
    const toPx = (x, y) => { const m = sm(); return [m.ox + x * m.s, m.oy - y * m.s]; };
    const toM = (X, Y) => { const m = sm(); return [(X - m.ox) / m.s, (m.oy - Y) / m.s]; };
    let drag = null; const ptr = NFC.pointer(cSc, 800, 430);
    cSc.style.touchAction = "none";
    cSc.addEventListener("pointerdown", ev => {
      const [X, Y] = ptr(ev); let best = null, bd = 18;
      for (const o of st.obj) { if (!o.on) continue; const [px, py] = toPx(o.x, o.y), d = Math.hypot(px - X, py - Y); if (d < bd) { bd = d; best = o; } }
      if (best) { drag = best; cSc.setPointerCapture(ev.pointerId); if (best.kind === "human" || best.kind === "drone") st.tgt = best.id; }
    });
    cSc.addEventListener("pointermove", ev => {
      if (!drag) return; const [X, Y] = ptr(ev); const [x, y] = toM(X, Y);
      drag.x = clamp(x, -st.room.w / 2 + 0.25, st.room.w / 2 - 0.25); drag.y = clamp(y, 0.6, st.room.d - 0.25); drawScene();
    });
    const endDrag = () => { if (drag) { drag = null; rebuildControls(); schedule(); } };
    cSc.addEventListener("pointerup", endDrag); cSc.addEventListener("pointercancel", endDrag);

    // ---------- hardware chain drawing
    function drawHW() {
      const T = theme(), c = xHW; NFC.frame(c, T, 800, 300);
      const IF = T.E, LOc = T.amber, REF = T.violet, DATA = T.muted;
      // host PC
      box(c, T, 14, 118, 74, 52, T.panel, T.line, 4); box(c, T, 20, 123, 62, 34, T.dark ? "#0b1220" : "#dbe7f5", T.line, 2);
      c.fillStyle = T.line; c.fillRect(10, 170, 82, 4); txt(c, T, "Host PC", 51, 186, "center", T.fg, "600 10px Inter, sans-serif");
      txt(c, T, "UHD / GNU Radio", 51, 198, "center", T.muted, "9px Inter, sans-serif");
      // Tx chain
      usrp(c, T, 120, 36, 150, 62, "USRP X310 (Tx)", "UBX-160 · 10 MHz–6 GHz", [{ t: "DAC → IF 3.5–5 GHz", col: "#1f4e8c" }]);
      evk(c, T, 360, 40, 140, 54, "EVK02004 · Tx", "up-conv. + PA");
      beamIcon(c, 508, 67, 0, T.H); txt(c, T, "Tx beam", 530, 70, "left", T.H, "9px Inter, sans-serif");
      cable(c, [[270, 67], [360, 67]], IF); txt(c, T, "IF cable", 315, 61, "center", IF, "9px Inter, sans-serif");
      cable(c, [[88, 135], [104, 135], [104, 67], [120, 67]], DATA, [], 1.4); txt(c, T, "10 GbE", 106, 110, "left", DATA, "8.5px Inter, sans-serif");
      // Rx EVKs
      const ys = [128, 170, 212, 254];
      ys.forEach((y, k) => { evk(c, T, 600, y - 18, 120, 36, "EVK02004 · Rx " + (k + 1), "4×4, analog beam"); beamIcon(c, 728, y, 0, T.E); });
      // Rx USRP(s)
      const one = st.sync === "lo" || st.sync === "ref";
      if (one) {
        usrp(c, T, 300, 120, 200, 155, "USRP X310 (Rx)", "4 coherent channels, one master clock", [{ t: "TwinRX A · ch 1, ch 2", col: "#3b2a6b" }, { t: "TwinRX B · ch 3, ch 4", col: "#3b2a6b" }]);
        cable(c, [[470, 170], [486, 170], [486, 225], [470, 225]], LOc, [], 2); txt(c, T, "LO share", 490, 200, "left", LOc, "9px Inter, sans-serif");
        ys.forEach((y, k) => cable(c, [[600, y], [560, y], [560, 152 + k * 26 + (k > 1 ? 18 : 0)], [500, 152 + k * 26 + (k > 1 ? 18 : 0)]], IF));
      } else {
        ys.forEach((y, k) => { usrp(c, T, 330, y - 19, 170, 38, "X310 #" + (k + 1), "", [{ t: "TwinRX · 1 ch", col: "#3b2a6b" }]); cable(c, [[500, y], [600, y]], IF); cable(c, [[330, y], [300, y]], DATA, [], 1.2); });
        cable(c, [[300, ys[0]], [300, ys[3]]], DATA, [], 1.2);
        if (st.sync === "pps") txt(c, T, "10 MHz + PPS to every X310", 415, 282, "center", REF, "9px Inter, sans-serif");
      }
      cable(c, [[300, 200], [100, 200], [100, 160], [88, 160]], DATA, [], 1.4);
      // reference / LO distribution
      const refT = { lo: "Common LO + reference (ideal)", ref: "Reference generator: 10 MHz/PPS + EVK ref", pps: "OctoClock-G: 10 MHz + PPS", none: "No shared reference" }[st.sync];
      box(c, T, 560, 6, 220, 26, T.panel, REF, 4); txt(c, T, refT, 670, 23, "center", REF, "600 9.5px Inter, sans-serif");
      if (st.sync !== "none") {
        cable(c, [[590, 32], [590, 262]], REF, [4, 3], 1.2);
        [128, 170, 212, 254].forEach(y => cable(c, [[590, y - 10], [600, y - 10]], REF, [4, 3], 1.2));
        cable(c, [[560, 19], [430, 19], [430, 40]], REF, [4, 3], 1.2);
        cable(c, [[430, 19], [195, 19], [195, 36]], REF, [4, 3], 1.2);
        cable(c, [[590, 112], [400, 112], [400, one ? 120 : 109]], REF, [4, 3], 1.2);
        txt(c, T, "ref", 594, 60, "left", REF, "8.5px Inter, sans-serif");
      }
      // coherence badge
      const coh = { lo: ["Coherent: one LO everywhere (reference case)", T.acc], ref: ["Coherent after calibration; EVK synthesiser noise independent", T.acc], pps: ["Phase-locked after per-run calibration; extra phase states", T.amber], none: ["Not coherent: frequency offsets between channels", T.H] }[st.sync];
      box(c, T, 14, 222, 270, 66, T.panel, coh[1], 5);
      txt(c, T, "Rx channel coherence", 24, 240, "left", coh[1], "600 10px Inter, sans-serif");
      const words = coh[0].split(" "); let line = "", yy = 256;
      for (const w of words) { if ((line + w).length > 46) { txt(c, T, line, 24, yy, "left", T.fg, "9.5px Inter, sans-serif"); yy += 13; line = ""; } line += w + " "; }
      txt(c, T, line, 24, yy, "left", T.fg, "9.5px Inter, sans-serif");
      legend(c, T, 300, 294, [[IF, "IF cable", "line"]]); legend(c, T, 390, 294, [[LOc, "LO sharing", "line"]]); legend(c, T, 490, 294, [[REF, "10 MHz / PPS / ref", "line"]]); legend(c, T, 620, 294, [[DATA, "10 GbE data", "line"]]);
    }

    // ---------- room scene drawing
    function drawScene() {
      const T = theme(), c = xSc; NFC.frame(c, T, 800, 430);
      const G = derive(st), m = sm(), W = st.room.w, Dp = st.room.d;
      // floor
      const [fx0, fy0] = toPx(-W / 2, Dp), [fx1, fy1] = toPx(W / 2, 0);
      c.fillStyle = T.dark ? "rgba(255,255,255,.025)" : "rgba(15,44,76,.03)"; c.fillRect(fx0, fy0, fx1 - fx0, fy1 - fy0);
      // range-bin rings (bistatic sum / 2 measured from the array centre)
      c.save(); c.beginPath(); c.rect(fx0, fy0, fx1 - fx0, fy1 - fy0); c.clip();
      for (let l = 1; l * G.rres < 12; l++) {
        const r = l * G.rres; c.strokeStyle = T.grid; c.lineWidth = 1; c.setLineDash([3, 4]); c.beginPath(); c.arc(m.ox, m.oy, r * m.s, Math.PI, TAU); c.stroke();
      }
      c.setLineDash([]);
      // beam fan of the analog subarray beam (-3 dB half width of a 4-element array ~ 0.886/(N d/lam) rad)
      const hb = Math.asin(Math.min(1, 0.886 / (G.Ne * 0.5))) / 2, b0 = st.beam * Math.PI / 180;
      c.fillStyle = T.dark ? "rgba(124,180,255,.07)" : "rgba(29,78,216,.06)"; c.beginPath(); c.moveTo(m.ox, m.oy);
      c.arc(m.ox, m.oy, 14 * m.s, -Math.PI / 2 + b0 - hb, -Math.PI / 2 + b0 + hb); c.closePath(); c.fill();
      c.restore();
      for (let l = 1; l * G.rres < Dp + 0.5; l++) { const [px, py] = toPx(0.05, l * G.rres); txt(c, T, "bin " + l, px + 2, py - 2, "left", T.muted, "8.5px Inter, sans-serif"); }
      // walls
      c.strokeStyle = T.fg; c.lineWidth = 4; c.beginPath(); c.moveTo(fx0, fy0); c.lineTo(fx1, fy0); c.stroke();
      c.lineWidth = st.side ? 4 : 1; c.strokeStyle = st.side ? T.fg : T.grid; c.beginPath(); c.moveTo(fx0, fy0); c.lineTo(fx0, fy1); c.moveTo(fx1, fy0); c.lineTo(fx1, fy1); c.stroke();
      txt(c, T, "back wall (" + fmtv(Dp, 1) + " m)", (fx0 + fx1) / 2, fy0 - 6, "center", T.fg, "600 10px Inter, sans-serif");
      // radar
      const [rx, ry] = toPx(0, 0); box(c, T, rx - 30, ry - 4, 60, 12, T.dark ? "#1f2937" : "#e5e7eb", T.line, 3);
      txt(c, T, "Tx + 4 Rx arrays", rx, ry + 22, "center", T.fg, "600 9.5px Inter, sans-serif");
      // objects
      for (const o of st.obj) {
        if (!o.on) continue; const [px, py] = toPx(o.x, o.y), sel = o.id === st.tgt;
        if (o.kind === "plant") plantIcon(c, px, py, 13, T);
        if (o.kind === "cabinet") { box(c, T, px - 12, py - 9, 24, 18, T.dark ? "#6b7280" : "#9ca3af", T.fg, 2); txt(c, T, "metal", px, py + 3, "center", "#111", "8px Inter, sans-serif"); }
        if (o.kind === "drone") droneIcon(c, px, py, 7, sel ? T.H : T.violet);
        if (o.kind === "human") humanIcon(c, px, py, 12, sel ? T.H : T.amber);
        if ((o.kind === "human" || o.kind === "drone") && Math.abs(o.v) > 1e-3) {
          const r = Math.hypot(o.x, o.y), ux = -o.x / r * Math.sign(o.v), uy = -o.y / r * Math.sign(o.v), L = 10 + 18 * Math.min(1, Math.abs(o.v));
          arrow(c, px, py, px + ux * L, py - uy * L, sel ? T.H : T.muted, 1.4);
        }
        const r = Math.hypot(o.x - G.xrc, o.y), th = Math.atan2(o.x - G.xrc, o.y) * 180 / Math.PI;
        txt(c, T, `${o.kind}  ${fmtv(r, 2)} m, ${fmtv(th, 0)}°`, px + 15, py - 10, "left", sel ? T.H : T.muted, (sel ? "600 " : "") + "9px Inter, sans-serif");
      }
      // right panel: zoomed antenna layout
      const px0 = 545, pw = 240; box(c, T, px0, 12, pw, 150, T.panel, T.border, 6);
      txt(c, T, "Antenna layout (to scale, front view)", px0 + 8, 27, "left", T.fg, "600 10px Inter, sans-serif");
      const xs = [G.xtx - 2 * G.de, G.xrc + 2 * G.dsub + 2 * G.de], sc = (pw - 30) / (xs[1] - xs[0] + 1e-9), X = x => px0 + 15 + (x - xs[0]) * sc, yA = 75;
      const sub = (xc, col) => { const w = G.Ne * G.de * sc; box(c, T, X(xc) - w / 2, yA - w / 2, w, w, col, T.line, 1); patchGrid(c, X(xc) - w / 2, yA - w / 2, w, w, 4, "#f4d58d"); };
      sub(G.xtx, T.dark ? "#7f1d1d" : "#fecaca"); G.rx.forEach(x => sub(x, T.dark ? "#1e3a8a" : "#bfdbfe"));
      const dim = (a, b, y, s) => { c.strokeStyle = T.fg; c.lineWidth = 1; c.beginPath(); c.moveTo(X(a), y); c.lineTo(X(b), y); c.moveTo(X(a), y - 3); c.lineTo(X(a), y + 3); c.moveTo(X(b), y - 3); c.lineTo(X(b), y + 3); c.stroke(); txt(c, T, s, (X(a) + X(b)) / 2, y + 12, "center", T.fg, "9px Inter, sans-serif"); };
      dim(G.xtx, G.xrc, 108, "Tx–Rx " + fmtv(st.dtr, 0) + " cm");
      dim(G.rx[1], G.rx[2], 132, "d = " + fmtv(G.dsub * 100, 1) + " cm = " + fmtv(G.dsub / G.lam, 1) + " λ");
      txt(c, T, "Tx", X(G.xtx), yA - 18, "center", T.H, "600 9px Inter, sans-serif"); txt(c, T, "Rx 1–4", X(G.xrc), yA - 18, "center", T.E, "600 9px Inter, sans-serif");
      txt(c, T, "subarray 4×4, " + fmtv(G.Ne * G.de * 1000, 1) + " mm wide", px0 + 8, 156, "left", T.muted, "9px Inter, sans-serif");
      // right panel: objects table
      box(c, T, px0, 170, pw, 248, T.panel, T.border, 6);
      txt(c, T, "Objects (range bin, angle, per-sample SNR)", px0 + 8, 186, "left", T.fg, "600 10px Inter, sans-serif");
      let yy = 204;
      const row = (s, col) => { txt(c, T, s, px0 + 8, yy, "left", col || T.fg, "9.5px Inter, sans-serif"); yy += 14; };
      if (out) {
        const sc2 = out.scene;
        const kernPk = s => { let m = 0, lb = 0; for (let l = 0; l < out.G.L; l++) { const p = s.kern.kr[l] ** 2 + s.kern.ki[l] ** 2; if (p > m) { m = p; lb = l; } } return [lb, dB(m * s.A * s.A)]; };
        const lk = sc2.S.find(s => s.kind === "leak"); { const [lb, p] = kernPk(lk); row(`Tx→Rx leakage: bin ${lb}, INR ${fmtv(p, 0)} dB`, T.H); }
        const groups = { wall: [], side: [] };
        sc2.S.forEach(s => { if (s.kind === "static" && Math.abs(s.y - st.room.d) < 1e-6) groups.wall.push(s); });
        let wl = 0; groups.wall.forEach(s => { const pk = kernPk(s); wl += lin(pk[1]); });
        row(`back wall: ${fmtv(st.room.d, 1)} m, sum CNR ${fmtv(dB(wl), 0)} dB`);
        for (const o of st.obj) {
          if (!o.on) continue; const s = o.kind === "human" || o.kind === "drone" ? sc2.tg[o.id] : sc2.S.find(q => Math.abs(q.x - o.x) < 1e-9 && Math.abs(q.y - o.y) < 1e-9);
          if (!s) continue; const [lb, p] = kernPk(s), th = Math.atan2(o.x - out.G.xrc, o.y) * 180 / Math.PI;
          row(`${o.id}: bin ${lb}, ${fmtv(th, 0)}°, ${o.kind === "human" || o.kind === "drone" ? "SNR" : "CNR"} ${fmtv(p, 0)} dB${o.v !== undefined ? ", " + fmtv(o.v) + " m/s" : ""}`, o.id === st.tgt ? T.H : null);
        }
        yy += 4;
        row(`Range bin ${fmtv(out.G.rres, 2)} m · Δv ${fmtv(out.G.dv, 3)} m/s · v_max ±${fmtv(out.G.vmax, 1)} m/s`, T.muted);
        row(`Rx aperture ${fmtv(out.G.D * 100, 1)} cm → 2D²/λ = ${fmtv(out.G.fraun, 1)} m`, T.muted);
        row(`Grating lobes every Δsinθ = λ/d = ${fmtv(out.G.lam / out.G.dsub, 3)}`, T.muted);
      } else row("computing…", T.muted);
    }

    // ---------- result tabs
    function drawRes() {
      const T = theme(), c = xRs; NFC.frame(c, T, 800, 480);
      if (!out) { txt(c, T, "computing…", 400, 240, "center", T.muted, "12px Inter, sans-serif"); return; }
      ({ cube: tabCube, rd: tabRD, mdv: tabMDV, ad: tabAD, det: tabDet, budget: tabBudget })[st.tab](c, T);
    }
    function tabCube(c, T) {
      const G = out.G, K = G.K, N = G.N, L = G.L, X = out.cube, ch = st.ch;
      const P = (k, n, l) => { const q = (k * N + n) * L + l; return X.Xr[q] ** 2 + X.Xi[q] ** 2; };
      let hi = 0; for (let q = 0; q < X.Xr.length; q++) hi = Math.max(hi, X.Xr[q] ** 2 + X.Xi[q] ** 2); hi = dB(hi); const lo = 0;
      title(c, T, "Radar data cube X[channel, pulse, range bin]  (|X|², dB re noise)", 14, 22);
      // faces
      const front = new Float64Array(L * N); for (let n = 0; n < N; n++) for (let l = 0; l < L; l++) front[n * L + l] = P(0, n, l);
      const top = new Float64Array(L * K); for (let k = 0; k < K; k++) for (let l = 0; l < L; l++) top[(K - 1 - k) * L + l] = P(k, 0, l);
      const side = new Float64Array(K * N); for (let n = 0; n < N; n++) for (let k = 0; k < K; k++) side[n * K + k] = P(k, n, out.lt);
      const O = [40, 150], u = [290, 0], v = [0, 270], d = [100, -70];
      drawFace(c, imgCanvas(top, L, K, lo, hi), [O[0] + d[0], O[1] + d[1]], u, [-d[0], -d[1]]);
      drawFace(c, imgCanvas(front, L, N, lo, hi), O, u, v);
      drawFace(c, imgCanvas(side, K, N, lo, hi), [O[0] + u[0], O[1]], d, v);
      c.strokeStyle = T.fg; c.lineWidth = 1;
      const P0 = (a, b, e) => [O[0] + a * u[0] + b * v[0] + e * d[0], O[1] + a * u[1] + b * v[1] + e * d[1]];
      [[[0, 0, 0], [1, 0, 0]], [[1, 0, 0], [1, 1, 0]], [[1, 1, 0], [0, 1, 0]], [[0, 1, 0], [0, 0, 0]], [[0, 0, 0], [0, 0, 1]], [[1, 0, 0], [1, 0, 1]], [[1, 1, 0], [1, 1, 1]], [[0, 0, 1], [1, 0, 1]], [[1, 0, 1], [1, 1, 1]]]
        .forEach(([a, b]) => { const p = P0(...a), q = P0(...b); c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke(); });
      // target slice marker on the top face
      const sx = (out.lt + 0.5) / L; { const p = P0(sx, 0, 0), q = P0(sx, 0, 1); c.strokeStyle = T.H; c.lineWidth = 2; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke(); }
      txt(c, T, "range bins (fast time, " + fmtv(G.rres, 2) + " m each) →", O[0] + u[0] / 2, O[1] + v[1] + 16, "center", T.fg, "10px Inter, sans-serif");
      c.save(); c.translate(O[0] - 10, O[1] + v[1] / 2); c.rotate(-Math.PI / 2); txt(c, T, "← pulses / OFDM symbols (slow time, " + N + ")", 0, 0, "center", T.fg, "10px Inter, sans-serif"); c.restore();
      txt(c, T, "Rx channels 1–4 ↗", O[0] + u[0] + d[0] + 4, O[1] + d[1] + 14, "left", T.fg, "10px Inter, sans-serif");
      txt(c, T, "front: channel 1 · top: first pulse · side: target range bin " + out.lt + " (red line)", 14, 470, "left", T.muted, "9.5px Inter, sans-serif");
      cbar(c, T, 300, 40, 140, lo, hi);
      // range profiles
      const R1 = { x: 520, y: 50, w: 255, h: 160 };
      title(c, T, "Range profile, first pulse (dB re noise)", R1.x, R1.y - 10);
      const xs = []; for (let l = 0; l < L; l++) xs.push(l * G.rres);
      const cols = [T.E, T.H, T.acc, T.amber];
      const ser = []; for (let k = 0; k < K; k++) { const y = []; for (let l = 0; l < L; l++) y.push(dB(P(k, 0, l))); ser.push({ y, c: cols[k], w: 1.3 }); }
      axes(c, T, R1, 0, (L - 1) * G.rres, -10, Math.ceil(hi / 10) * 10 + 5, "range (m)", "", { nx: 5, ny: 5 });
      plotLines(c, R1, xs, ser, 0, (L - 1) * G.rres, -10, Math.ceil(hi / 10) * 10 + 5);
      vline(c, R1, R1.x + out.lt * G.rres / ((L - 1) * G.rres) * R1.w, T.H, [3, 3], 1);
      legend(c, T, R1.x + R1.w - 50, R1.y + 12, [[cols[0], "ch 1", "line"], [cols[1], "ch 2", "line"], [cols[2], "ch 3", "line"], [cols[3], "ch 4", "line"]]);
      // slow-time phase at the target bin
      const R2 = { x: 520, y: 275, w: 255, h: 160 };
      title(c, T, "Phase at the target bin (rad): slope = Doppler", R2.x, R2.y - 10);
      const nx = []; for (let n = 0; n < N; n++) nx.push(n);
      const ser2 = []; for (let k = 0; k < K; k++) { const y = []; let prev = 0, off = 0; for (let n = 0; n < N; n++) { const q = (k * N + n) * L + out.lt; let p = Math.atan2(X.Xi[q], X.Xr[q]); if (n) { while (p + off - prev > Math.PI) off -= TAU; while (p + off - prev < -Math.PI) off += TAU; } prev = p + off; y.push(prev); } ser2.push({ y, c: cols[k], w: 1.3 }); }
      let ymin = Infinity, ymax = -Infinity; ser2.forEach(s => s.y.forEach(v => { ymin = Math.min(ymin, v); ymax = Math.max(ymax, v); }));
      if (ymax - ymin < 1) { ymin -= 1; ymax += 1; }
      axes(c, T, R2, 0, N - 1, ymin, ymax, "pulse index", "", { nx: 4, ny: 4, fy: v => v.toFixed(0) });
      plotLines(c, R2, nx, ser2, 0, N - 1, ymin, ymax);
    }
    function rdMap(c, T, A, R, lo, hi, ttl, thr) {
      const G = out.G, N = G.N, L = G.L, img = new Float64Array(N * L);
      for (let r = 0; r < N; r++) for (let l = 0; l < L; l++) img[r * L + l] = A[(N - 1 - r) * L + l];
      drawImg(c, imgCanvas(img, L, N, lo, hi), R, false);
      axes(c, T, R, 0, L * G.rres, -G.vmax, G.vmax, "range (m)", "radial velocity (m/s), + towards radar", { nx: 5, ny: 6 });
      title(c, T, ttl, R.x, R.y - 8);
      // detections
      let nd = 0;
      for (let r = 0; r < N; r++) for (let l = 0; l < L; l++) if (dB(A[r * L + l]) > thr) {
        nd++; const X = R.x + (l + 0.5) / L * R.w, Y = R.y + R.h - (r + 0.5) / N * R.h;
        c.strokeStyle = "#ffffff"; c.lineWidth = 1; c.strokeRect(X - 2.5, Y - 2.5, 5, 5);
      }
      if (out.tgo) { const X = R.x + (out.lt + 0.5) / L * R.w, Y = R.y + R.h - (out.tgo.v + G.vmax) / (2 * G.vmax) * R.h; c.strokeStyle = T.H; c.lineWidth = 2; c.beginPath(); c.arc(X, Y, 9, 0, TAU); c.stroke(); }
      return nd;
    }
    function tabRD(c, T) {
      const { RDc, RDm } = out.rd; let hi = 0; RDc.forEach(x => hi = Math.max(hi, x)); hi = Math.max(20, dB(hi)); const thr = st.req;
      const n1 = rdMap(c, T, RDc, { x: 60, y: 40, w: 320, h: 370 }, 0, hi, "Beam + Doppler FFT (no clutter filter)", thr);
      const n2 = rdMap(c, T, RDm, { x: 460, y: 40, w: 320, h: 370 }, 0, hi, (st.mti > 1 ? st.mti + "-pulse MTI" : "no MTI") + " + Doppler FFT", thr);
      cbar(c, T, 600, 458, 160, 0, hi, "re noise");
      txt(c, T, `cells above ${fmtv(thr, 1)} dB: ${n1} (FFT) · ${n2} (MTI) · red ring = true target · colour = power over thermal noise, not detectability (tab 5 compares detectors fairly)`, 60, 474, "left", T.muted, "9.5px Inter, sans-serif");
    }
    const PCOL = T => ({ conv: T.muted, mti: T.amber, efa: T.acc, opt: T.E });
    function tabMDV(c, T) {
      const G = out.G, vm = out.vz, col = PCOL(T);
      const R1 = { x: 64, y: 34, w: 700, h: 140 };
      title(c, T, "Clutter-plus-noise Doppler spectrum at the target range bin and look direction (dB re noise)", R1.x, R1.y - 10);
      const smax = Math.max(...out.spec), top = Math.ceil((smax + 5) / 10) * 10;
      axes(c, T, R1, -vm, vm, -5, top, "", "", { nx: 10, ny: 4 });
      plotLines(c, R1, out.specV, [{ y: out.spec, c: T.violet, w: 1.6 }, { y: out.mtiResp.map(x => x + 0), c: T.amber, w: 1.1, dash: [4, 3] }], -vm, vm, -5, top);
      legend(c, T, R1.x + R1.w - 230, R1.y + 14, [[T.violet, "clutter + noise spectrum", "line"], [T.amber, "MTI response (dB, same scale)", "line"]]);
      const R2 = { x: 64, y: 216, w: 700, h: 214 };
      title(c, T, "Output SINR versus target radial velocity", R2.x, R2.y - 10);
      const all = [].concat(out.sinr.opt, out.sinr.conv), ymax = Math.ceil((Math.max(...all) + 5) / 10) * 10, ymin = Math.max(-40, Math.floor((Math.min(...all) - 5) / 10) * 10);
      axes(c, T, R2, -vm, vm, ymin, ymax, "radial velocity (m/s)", "SINR (dB)", { nx: 10, ny: 5 });
      plotLines(c, R2, out.vs, [{ y: out.sinr.conv, c: col.conv, w: 1.4 }, { y: out.sinr.mti, c: col.mti, w: 1.6 }, { y: out.sinr.efa, c: col.efa, w: 1.8 }, { y: out.sinr.opt, c: col.opt, w: 2 }], -vm, vm, ymin, ymax);
      const Yr = R2.y + R2.h - (st.req - ymin) / (ymax - ymin) * R2.h; hline(c, R2, Yr, T.H, [5, 3], 1.2);
      txt(c, T, "required " + fmtv(st.req, 1) + " dB", R2.x + 4, Yr - 4, "left", T.H, "9px Inter, sans-serif");
      if (out.tgo) { const X = R2.x + (out.tgo.v + vm) / (2 * vm) * R2.w; vline(c, R2, X, T.H, [2, 3], 1); }
      legend(c, T, R2.x + R2.w - 250, R2.y + R2.h - 64, [[col.conv, "beam + Doppler FFT · MDV " + fmtv(out.mdv.conv, 2) + " m/s", "line"], [col.mti, "MTI + FFT · MDV " + fmtv(out.mdv.mti, 2) + " m/s", "line"], [col.efa, "adaptive STAP (3 bins × 4 ch) · MDV " + fmtv(out.mdv.efa, 2) + " m/s", "line"], [col.opt, "optimum STAP · MDV " + fmtv(out.mdv.opt, 2) + " m/s", "line"]]);
      txt(c, T, "MDV = smallest |v| above which the output SINR stays above the requirement (– = never)", R2.x, 474, "left", T.muted, "9.5px Inter, sans-serif");
    }
    function tabAD(c, T) {
      const G = out.G, A = out.ad, vm = out.vz;
      const map = (P, R, ttl, rel) => {
        const img = new Float64Array(A.NA * A.NVa); let mx = 0; for (let i = 0; i < P.length; i++) mx = Math.max(mx, P[i]);
        for (let j = 0; j < A.NVa; j++) for (let i = 0; i < A.NA; i++) img[(A.NVa - 1 - j) * A.NA + i] = rel ? P[j * A.NA + i] / mx : P[j * A.NA + i];
        const hi = rel ? 0 : Math.max(10, dB(mx)), lo = rel ? -60 : 0;
        drawImg(c, imgCanvas(img, A.NA, A.NVa, lo, hi), R, true);
        axes(c, T, R, -60, 60, -vm, vm, "azimuth (deg)", "radial velocity (m/s)", { nx: 6, ny: 6 });
        title(c, T, ttl, R.x, R.y - 8); return [lo, hi];
      };
      const R1 = { x: 60, y: 40, w: 320, h: 360 }, R2 = { x: 460, y: 40, w: 320, h: 360 };
      const s1 = map(A.ADs, R1, "Clutter + noise angle–Doppler spectrum (Fourier)", false);
      const s2 = map(A.ADw, R2, "Optimum STAP response (dB re peak)", true);
      // target and grating-lobe markers
      [R1, R2].forEach(R => {
        if (out.tgo) { const X = R.x + (out.thT * 180 / Math.PI + 60) / 120 * R.w, Y = R.y + R.h - (out.tgo.v + vm) / (2 * vm) * R.h; c.strokeStyle = T.H; c.lineWidth = 2; c.beginPath(); c.arc(X, Y, 8, 0, TAU); c.stroke(); }
        const u0 = Math.sin(out.thT), du = G.lam / G.dsub;
        for (let m = -40; m <= 40; m++) { if (!m) continue; const u = u0 + m * du; if (Math.abs(u) > Math.sin(Math.PI / 3)) continue; const X = R.x + (Math.asin(u) * 180 / Math.PI + 60) / 120 * R.w; c.fillStyle = T.H; c.beginPath(); c.moveTo(X, R.y); c.lineTo(X - 4, R.y - 6); c.lineTo(X + 4, R.y - 6); c.closePath(); c.fill(); }
      });
      cbar(c, T, 150, 458, 140, s1[0], s1[1], "re noise"); cbar(c, T, 560, 458, 140, s2[0], s2[1]);
      txt(c, T, "red ring = target · red ticks = grating-lobe (ambiguous) directions of the 4-subarray array", 60, 474, "left", T.muted, "9.5px Inter, sans-serif");
    }
    function tabDet(c, T) {
      // all three detectors judged by the same statistic: output power over the interference-plus-noise power of that cell
      // (clutter-map CFAR from the clutter-only past CPIs for FFT and MTI, the AMF statistic for adaptive STAP)
      const G = out.G, N = G.N, L = G.L, { RDcN, RDmN, RDs } = out.rd, thr = st.req, col = PCOL(T);
      let hi = 0; for (const A of [RDmN, RDs]) A.forEach(x => hi = Math.max(hi, x)); hi = Math.max(thr + 10, Math.min(70, dB(hi)));
      const R1 = { x: 60, y: 34, w: 320, h: 250 }, R2 = { x: 460, y: 34, w: 320, h: 250 };
      const n1 = rdMap(c, T, RDmN, R1, 0, hi, "MTI + FFT, clutter-map CFAR (dB over interference)", thr);
      const n2 = rdMap(c, T, RDs, R2, 0, hi, "Adaptive post-Doppler STAP, AMF (dB over interference)", thr);
      // velocity cut at the target range bin
      const l0 = out.lt, R3 = { x: 64, y: 334, w: 560, h: 92 }, vv = [], cut = A => { const y = []; for (let r = 0; r < N; r++) y.push(Math.max(-10, dB(A[r * L + l0]))); return y; };
      for (let r = 0; r < N; r++) vv.push((r - N / 2) / N / st.pri * G.lam / 2);
      const s3 = [cut(RDcN), cut(RDmN), cut(RDs)], ymax = Math.ceil((Math.max(thr + 5, ...s3[2], ...s3[1]) + 5) / 10) * 10;
      title(c, T, "At the person's range bin (" + fmtv(l0 * G.rres, 1) + " m): output over interference-plus-noise", R3.x, R3.y - 10);
      axes(c, T, R3, -G.vmax, G.vmax, -10, ymax, "radial velocity (m/s)", "dB", { nx: 8, ny: 4 });
      plotLines(c, R3, vv, [{ y: s3[0], c: col.conv, w: 1.2 }, { y: s3[1], c: col.mti, w: 1.6 }, { y: s3[2], c: col.efa, w: 1.8 }], -G.vmax, G.vmax, -10, ymax);
      const Yt = R3.y + R3.h - (thr + 10) / (ymax + 10) * R3.h; hline(c, R3, Yt, T.H, [5, 3], 1.2);
      if (out.tgo) vline(c, R3, R3.x + (out.tgo.v + G.vmax) / (2 * G.vmax) * R3.w, T.H, [2, 3], 1);
      // readout: the cell of the person (its range bin and Doppler bin)
      const rows = [["beam + Doppler FFT", RDcN, col.conv], ["MTI + FFT", RDmN, col.mti], ["adaptive STAP", RDs, col.efa]];
      let y = R3.y + 12; txt(c, T, out.tgo ? "the person (" + fmtv(out.tgo.v, 2) + " m/s):" : "no target selected", 640, y + 8, "left", T.H, "600 10.5px Inter, sans-serif");
      if (out.tgo) { const fb = Math.round(out.tgo.v * 2 / G.lam * st.pri * N), tb = ((fb % N) + N) % N, rb = (tb + N / 2) % N;
        rows.forEach(([nm, A, cc], i) => { const m = dB(A[rb * L + l0]);
          const ok = m >= thr; c.fillStyle = cc; c.fillRect(640, y + 22 + i * 30, 10, 3);
          txt(c, T, nm, 656, y + 26 + i * 30, "left", T.fg, "10px Inter, sans-serif");
          txt(c, T, fmtv(m, 1) + " dB · " + (ok ? "detected" : "missed"), 656, y + 39 + i * 30, "left", ok ? T.acc : T.H, "600 10px Inter, sans-serif"); }); }
      cbar(c, T, 640, 330, 130, 0, hi, "");
      txt(c, T, `threshold ${fmtv(thr, 1)} dB (red dashes) · cells above it: ${n1} (MTI) · ${n2} (STAP) · training: ${st.train === "cpi" ? out.nTrain + " past CPIs" : out.nTrain + " range bins"} · a strong mover also lights up its own range and Doppler sidelobes`, 60, 474, "left", T.muted, "9.5px Inter, sans-serif");
    }
    function tabBudget(c, T) {
      const G = out.G, rows = [];
      const kN = dB(KB * T0) + 30, nB = kN + st.nf + dB(st.B);
      rows.push(["Carrier, wavelength", fmtv(st.fc / 1e9, 2) + " GHz, λ = " + fmtv(G.lam * 1000, 2) + " mm"]);
      rows.push(["Tx EIRP (EVK02004 brief: close to +47 dBm)", st.eirp + " dBm"]);
      rows.push(["Rx subarray gain (16 patches)", "17 dBi (12 dB array + 5 dBi element)"]);
      rows.push(["Noise kTFB", fmtv(nB, 1) + " dBm (F = " + st.nf + " dB, B = " + st.B / 1e6 + " MHz)"]);
      rows.push(["OFDM grid simulated", G.Nsc + " subcarriers, Δf = " + fmtv(G.df / 1e3, 1) + " kHz, range gain " + fmtv(dB(G.Nsc), 1) + " dB"]);
      rows.push(["Range resolution / bins shown", fmtv(G.rres, 2) + " m / " + G.L + " bins (" + fmtv(G.L * G.rres, 1) + " m)"]);
      rows.push(["Slow time", "T = " + st.pri * 1e3 + " ms, PRF " + fmtv(G.prf, 0) + " Hz, CPI " + fmtv(G.N * st.pri * 1e3, 1) + " ms"]);
      rows.push(["Velocity span / resolution", "±" + fmtv(G.vmax, 2) + " m/s / " + fmtv(G.dv, 3) + " m/s"]);
      rows.push(["Rx aperture, Fraunhofer distance", fmtv(G.D * 100, 1) + " cm, 2D²/λ = " + fmtv(G.fraun, 1) + " m"]);
      rows.push(["Subarray spacing, grating lobes", fmtv(G.dsub * 100, 1) + " cm = " + fmtv(G.dsub / G.lam, 1) + " λ, Δsinθ = " + fmtv(G.lam / G.dsub, 3)]);
      rows.push(["Space-time DOF", G.K + " × " + G.N + " = " + G.KN + " (adaptive post-Doppler: 12)"]);
      rows.push(["Target per-sample SNR at its bin", out.t ? fmtv(dB(out.at2), 1) + " dB; integrated KN gain +" + fmtv(dB(G.KN), 1) + " dB" : "–"]);
      rows.push(["Phase noise per pulse (independent synths)", out.H.pnVar ? fmtv(Math.sqrt(out.H.pnVar) * 180 / Math.PI, 3) + "° rms" : "none (shared LO)"]);
      rows.push(["Vibration modulation index", fmtv(out.H.beta, 3) + " rad (sidebands at ±" + st.vibf + " Hz)"]);
      rows.push(["Steering mismatch (model vs true wavefront)", fmtv(out.mismatch, 2) + " dB"]);
      title(c, T, "Link budget and system numbers", 20, 26);
      let y = 50; rows.forEach(([a, b], i) => { if (i % 2) { c.fillStyle = T.panel; c.fillRect(16, y - 13, 768, 19); } txt(c, T, a, 24, y, "left", T.muted, "10.5px Inter, sans-serif"); txt(c, T, b, 380, y, "left", T.fg, "10.5px Inter, sans-serif"); y += 25; });
    }

    function meta() {
      const G = out.G;
      return { shape: "[K, N, L, 2] (real, imag); index (k*N + n)*L + l", K: G.K, N: G.N, L: G.L, fc_Hz: st.fc, bandwidth_Hz: st.B, pri_s: st.pri, range_bin_m: G.rres,
        lambda_m: G.lam, rx_subarray_x_m: G.rx, tx_x_m: G.xtx, noise_variance_per_sample: 1, sync: st.sync, target: out.tgo ? { id: out.tgo.id, x_m: out.tgo.x, y_m: out.tgo.y, v_mps: out.tgo.v, range_bin: out.lt } : null,
        objects: st.obj.filter(o => o.on).map(o => ({ id: o.id, kind: o.kind, x_m: o.x, y_m: o.y, rcs_dbsm: o.rcs, v_mps: o.v })) };
    }
    // labelled dataset: random target (human or drone) position, speed and presence; clutter scene and hardware fixed
    function makeDataset(B) {
      if (!out) return;
      const G = derive(st), K = G.K, N = G.N, L = G.L, sz = K * N * L * 2, f = new Float32Array(B * sz), labels = [];
      const H = hardware(st, G), r = rng(st.seed * 7 + 99991 + st.cpi);
      let b = 0; status.textContent = "generating 0/" + B;
      const step = () => {
        const t0 = performance.now();
        while (b < B && performance.now() - t0 < 60) {
          const s2 = JSON.parse(JSON.stringify(st));
          const kind = r() < 0.5 ? "human" : "drone", present = r() < 0.7;
          s2.obj.forEach(o => { if (o.kind === "human" || o.kind === "drone") o.on = 0; });
          const o = s2.obj.find(q => q.id === kind);
          o.on = present ? 1 : 0; o.x = (r() - 0.5) * (s2.room.w - 0.8); o.y = 0.9 + r() * (s2.room.d - 1.3);
          const slow = r() < 0.6; o.v = (slow ? r() * 0.5 : 0.5 + r() * 1.5) * (r() < 0.5 ? -1 : 1);
          const sc = buildScene(s2, G), cube = genCube(s2, G, sc, H, st.seed * 1000003 + b * 7919 + 17, true);
          for (let i = 0; i < cube.Xr.length; i++) { f[b * sz + 2 * i] = cube.Xr[i]; f[b * sz + 2 * i + 1] = cube.Xi[i]; }
          let lb = null; if (present) { const s = sc.tg[kind]; let m = -1; for (let l = 0; l < L; l++) { const p = s.kern.kr[l] ** 2 + s.kern.ki[l] ** 2; if (p > m) { m = p; lb = l; } } }
          labels.push({ index: b, present, kind: present ? kind : null, x_m: present ? o.x : null, y_m: present ? o.y : null, v_mps: present ? o.v : null,
            range_m: present ? Math.hypot(o.x - G.xrc, o.y) : null, azimuth_deg: present ? Math.atan2(o.x - G.xrc, o.y) * 180 / Math.PI : null, range_bin: lb,
            doppler_bin: present ? ((Math.round(2 * o.v / G.lam * st.pri * N) % N) + N) % N : null });
          b++;
        }
        status.textContent = "generating " + b + "/" + B;
        if (b < B) setTimeout(step, 0);
        else {
          // numeric labels: present, kind (0 human / 1 drone), x, y, v, range bin, Doppler bin, azimuth
          const y = new Float32Array(B * 8);
          labels.forEach((q, i) => { const r0 = [q.present ? 1 : 0, q.kind === "drone" ? 1 : 0, q.x_m, q.y_m, q.v_mps, q.range_bin, q.doppler_bin, q.azimuth_deg]; r0.forEach((v, j) => y[i * 8 + j] = v === null ? NaN : v); });
          zipBlob([{ name: "X.npy", blob: npyBlob(f, [B, K, N, L, 2]) }, { name: "y.npy", blob: npyBlob(y, [B, 8]) },
            { name: "labels.json", blob: new Blob([JSON.stringify({ columns_of_y: ["present", "kind(0 human,1 drone)", "x_m", "y_m", "v_mps", "range_bin", "doppler_bin", "azimuth_deg"], meta: meta(), labels }, null, 1)]) }])
            .then(z => { download(z, "stap_dataset_" + B + ".zip"); status.textContent = "dataset of " + B + " CPIs downloaded"; });
        }
      };
      step();
    }

    // ---------- readout with MDV and warnings
    function writeReadout() {
      if (!out) return; const G = out.G, w = [], T = theme();
      const m = out.mdv, f = x => !isFinite(x) ? "not reached within ±" + fmtv(out.vz, 1) + " m/s" : x < 1e-6 ? "0 (angle alone separates it)" : fmtv(x, 2) + " m/s";
      let h = `<b>Minimum detectable velocity</b> (required SINR ${fmtv(st.req, 1)} dB): beam + FFT <b>${f(m.conv)}</b> · MTI + FFT <b>${f(m.mti)}</b> · adaptive STAP <b>${f(m.efa)}</b> · optimum STAP <b>${f(m.opt)}</b>.`;
      if (out.atT) h += `<br>At the ${out.tgo.id}'s speed (${fmtv(out.tgo.v)} m/s) the output SINR is ${fmtv(out.atT.conv, 1)} / ${fmtv(out.atT.mti, 1)} / ${fmtv(out.atT.efa, 1)} / ${fmtv(out.atT.opt, 1)} dB.`;
      const nG = Math.floor((Math.sin(Math.PI / 4) * 2) / (G.lam / G.dsub));
      if (G.dsub > G.lam) w.push(`Rx arrays ${fmtv(G.dsub / G.lam, 1)} λ apart: the subarray-level array has grating lobes every Δsinθ = ${fmtv(G.lam / G.dsub, 3)} (about ${nG} ambiguous directions inside ±45°). Each subarray beam suppresses most of them, but clutter and targets inside the same subarray beam become angle-ambiguous.`);
      if (out.tgo) { const r = Math.hypot(out.tgo.x - G.xrc, out.tgo.y); if (r < G.fraun) w.push(`The ${out.tgo.id} at ${fmtv(r, 2)} m is inside the Fraunhofer distance (${fmtv(G.fraun, 1)} m) of the Rx aperture: the wavefront is spherical. ` + (st.steer === "near" ? "Near-field steering is used, so there is no model mismatch." : `Far-field (plane-wave) steering loses ${fmtv(-out.mismatch, 2)} dB on the target.`)); }
      if (st.sync === "none") w.push(`No shared reference: ±${st.ppm} ppm at ${fmtv(st.fc / 1e9, 1)} GHz is up to ±${fmtv(st.ppm * st.fc / 1e9, 1)} kHz of frequency offset between synthesisers, more than the PRF of ${fmtv(G.prf, 0)} Hz: clutter and targets smear over all Doppler bins.`);
      if (st.sync !== "lo" && !st.cal) w.push("Uncalibrated EVK synthesiser phases: the channel phases are random, so the spatial steering vector is wrong for both conventional and STAP processing.");
      if (out.tgo) { const same = out.scene.S.filter(s => (s.kind === "plant" || s.kind === "static") && s.A > 0).filter(s => { let m = 0, lb = 0; for (let l = 0; l < G.L; l++) { const p = s.kern.kr[l] ** 2 + s.kern.ki[l] ** 2; if (p > m) { m = p; lb = l; } } return lb === out.lt && s.kind === "plant"; }); if (same.length) w.push(`A plant shares range bin ${out.lt} with the target: only angle (STAP) or Doppler can separate them.`); }
      if (st.train === "range") w.push(`Range training: only ${out.nTrain} secondary range bins for 12 adaptive weights, and indoor clutter differs from bin to bin (walls, plants, leakage). Past CPIs at the same bin are usually better for a fixed base station.`);
      h += w.length ? "<br>" + w.map(x => `<span class="nf-warn">⚠ ${x}</span>`).join("<br>") : "";
      readout.innerHTML = h;
    }

    function drawAll() { drawHW(); drawScene(); drawRes(); }
    let tmr = 0;
    function schedule() {
      clearTimeout(tmr); status.textContent = "computing…"; drawHW(); drawScene();
      tmr = setTimeout(() => {
        if (busy) { pend = true; return; }
        busy = true;
        try { const t0 = performance.now(); out = run(st); status.textContent = "updated in " + fmtv(performance.now() - t0, 0) + " ms"; }
        catch (e) { status.textContent = "error: " + e.message; console.error(e); }
        busy = false; drawAll(); writeReadout();
        if (pend) { pend = false; schedule(); }
      }, 120);
    }
    NFC.onTheme(drawAll);
    drawAll(); schedule();
  }

  const DEMOS = { "s-stap": stapDemo };
  function init() {
    document.querySelectorAll(".nf-demo:not([data-ready])").forEach(root => { const fn = DEMOS[root.dataset.demo]; if (fn) { root.dataset.ready = "1"; fn(root); } });
  }
  window.NFSTAP = { defaults, derive, buildScene, hardware, genCube, covariance, run };
  if (window.document$ && window.document$.subscribe) window.document$.subscribe(init);
  else if (document.readyState !== "loading") init();
  else document.addEventListener("DOMContentLoaded", init);
})();
