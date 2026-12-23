/*
 * nf-waves.js -- interactive demos for the Structured Waves category (Bessel, Airy, OAM vs MIMO).
 * Demo ids start with "w-". Uses the shared helpers exported by nf-comm.js (window.NFC).
 */
(function () {
  "use strict";
  const NFC = window.NFC;
  if (!NFC) return;
  const { C0, el, fmt, fmtLen, selectCtrl, button, theme, frame, setup, pointer, onTheme, throttled, axes, title, legend, heat, colorbar,
    plotLines, mapX, mapY, vline, hline, label, fft, sl, logAx, mark, fmtL, dB10, fmtDb, lg2 } = NFC;
  const TAU = 2 * Math.PI;

  // ------------------------------------------------------------------ Bessel functions
  function bj0(x) {                      // Numerical Recipes bessj0, |error| < 1e-7
    const ax = Math.abs(x);
    if (ax < 8) {
      const y = x * x;
      return (57568490574.0 + y * (-13362590354.0 + y * (651619640.7 + y * (-11214424.18 + y * (77392.33017 + y * (-184.9052456)))))) /
        (57568490411.0 + y * (1029532985.0 + y * (9494680.718 + y * (59272.64853 + y * (267.8532712 + y)))));
    }
    const z = 8 / ax, y = z * z, xx = ax - 0.785398164;
    const p = 1 + y * (-0.1098628627e-2 + y * (0.2734510407e-4 + y * (-0.2073370639e-5 + y * 0.2093887211e-6)));
    const q = -0.1562499995e-1 + y * (0.1430488765e-3 + y * (-0.6911147651e-5 + y * (0.7621095161e-6 - y * 0.934935152e-7)));
    return Math.sqrt(0.636619772 / ax) * (Math.cos(xx) * p - z * Math.sin(xx) * q);
  }
  function besselJ(n, x) {               // J_n(x) = (1/2π) ∫ cos(nτ − x sin τ) dτ over one period (trapezoid, spectrally accurate)
    const M = Math.max(64, Math.ceil(Math.abs(x) + Math.abs(n)) + 48); let s = 0;
    for (let i = 0; i < M; i++) { const t = TAU * i / M; s += Math.cos(n * t - x * Math.sin(t)); }
    return s / M;
  }
  // ------------------------------------------------------------------ radial (cylindrically symmetric) angular-spectrum propagator
  function radialProp(k, R, N, kmax, Nk) {
    const dr = R / N, dk = kmax / Nk, r = Float64Array.from({ length: N }, (_, j) => (j + 0.5) * dr), kr = Float64Array.from({ length: Nk }, (_, i) => (i + 0.5) * dk);
    const M = new Float64Array(Nk * N); for (let i = 0; i < Nk; i++) for (let j = 0; j < N; j++) M[i * N + j] = bj0(kr[i] * r[j]);
    const kz = Float64Array.from(kr, v => Math.sqrt(Math.max(0, k * k - v * v)));
    return {
      r, N, Nk,
      spec(Ur, Ui) { const Ar = new Float64Array(Nk), Ai = new Float64Array(Nk); for (let i = 0; i < Nk; i++) { let sr = 0, si = 0; for (let j = 0; j < N; j++) { const w = M[i * N + j] * r[j] * dr; sr += Ur[j] * w; si += Ui[j] * w; } Ar[i] = sr; Ai[i] = si; } return [Ar, Ai]; },
      field(Ar, Ai, z) {
        const Br = new Float64Array(Nk), Bi = new Float64Array(Nk);
        for (let i = 0; i < Nk; i++) { const c = Math.cos(kz[i] * z), s = Math.sin(kz[i] * z), w = kr[i] * dk; Br[i] = (Ar[i] * c - Ai[i] * s) * w; Bi[i] = (Ar[i] * s + Ai[i] * c) * w; }
        const Ur = new Float64Array(N), Ui = new Float64Array(N);
        for (let j = 0; j < N; j++) { let sr = 0, si = 0; for (let i = 0; i < Nk; i++) { const m = M[i * N + j]; sr += Br[i] * m; si += Bi[i] * m; } Ur[j] = sr; Ui[j] = si; }
        return [Ur, Ui];
      }
    };
  }
  // fill an x-z amplitude map (rows: x from +X to -X, columns: z) from radial fields
  function radialMap(P, getField, zs, X, ny) {
    const nx = zs.length, A = new Float64Array(nx * ny), dr = P.r[1] - P.r[0];
    zs.forEach((z, c) => {
      const [Ur, Ui] = getField(z);
      for (let row = 0; row < ny; row++) {
        const x = X - 2 * X * (row + 0.5) / ny, t = Math.abs(x) / dr - 0.5, j = Math.max(0, Math.min(P.N - 2, Math.floor(t))), f = Math.max(0, Math.min(1, t - j));
        const re = Ur[j] * (1 - f) + Ur[j + 1] * f, im = Ui[j] * (1 - f) + Ui[j + 1] * f; A[row * nx + c] = Math.hypot(re, im);
      }
    });
    return A;
  }
  function drawMapFrame(ctx, T, R, z0, z1, X, xl, yl) {
    axes(ctx, T, R, z0, z1, -X, X, xl || "distance z (m)", yl || "transverse x (m)", { fy: v => +v.toFixed(2) });
  }
  // cyclic colour for phase, brightness for amplitude
  function hsv(h, s, v) { const i = Math.floor(h * 6), f = h * 6 - i, p = v * (1 - s), q = v * (1 - f * s), t = v * (1 - (1 - f) * s); const m = i % 6; return [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][m].map(c => c * 255); }
  const offc = document.createElement("canvas");
  function drawRGB(ctx, rgb, nx, ny, R) {
    offc.width = nx; offc.height = ny; const o = offc.getContext("2d"), img = o.createImageData(nx, ny);
    for (let i = 0; i < nx * ny; i++) { img.data[4 * i] = rgb[3 * i]; img.data[4 * i + 1] = rgb[3 * i + 1]; img.data[4 * i + 2] = rgb[3 * i + 2]; img.data[4 * i + 3] = 255; }
    o.putImageData(img, 0, 0); ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(offc, R.x, R.y, R.w, R.h); ctx.restore();
  }
  // real symmetric eigenvalues (cyclic Jacobi)
  function jacobiEig(A0, n) {
    const A = Float64Array.from(A0);
    for (let sweep = 0; sweep < 60; sweep++) {
      let off = 0; for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += A[p * n + q] ** 2;
      if (off < 1e-22) break;
      for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
        const apq = A[p * n + q]; if (Math.abs(apq) < 1e-300) continue;
        const th = (A[q * n + q] - A[p * n + p]) / (2 * apq), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
        for (let k = 0; k < n; k++) { const akp = A[k * n + p], akq = A[k * n + q]; A[k * n + p] = c * akp - s * akq; A[k * n + q] = s * akp + c * akq; }
        for (let k = 0; k < n; k++) { const apk = A[p * n + k], aqk = A[q * n + k]; A[p * n + k] = c * apk - s * aqk; A[q * n + k] = s * apk + c * aqk; }
      }
    }
    return Array.from({ length: n }, (_, i) => A[i * n + i]);
  }
  // eigenvalues of HᴴH for a complex N x N (row-major) matrix, via the real 2N x 2N embedding (each value appears twice)
  function gramEig(Hr, Hi, N) {
    const Gr = new Float64Array(N * N), Gi = new Float64Array(N * N);
    for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) { let sr = 0, si = 0; for (let m = 0; m < N; m++) { const ar = Hr[m * N + a], ai = -Hi[m * N + a], br = Hr[m * N + b], bi = Hi[m * N + b]; sr += ar * br - ai * bi; si += ar * bi + ai * br; } Gr[a * N + b] = sr; Gi[a * N + b] = si; }
    const n2 = 2 * N, E = new Float64Array(n2 * n2);
    for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) { E[a * n2 + b] = Gr[a * N + b]; E[(a + N) * n2 + b + N] = Gr[a * N + b]; E[a * n2 + b + N] = -Gi[a * N + b]; E[(a + N) * n2 + b] = Gi[a * N + b]; }
    const ev = jacobiEig(E, n2).sort((x, y) => y - x); return ev.filter((_, i) => i % 2 === 0).map(v => Math.max(0, v));
  }
  function waterfill(mu, P) {           // maximise Σ log2(1 + p μ), Σ p = P
    const s = mu.filter(v => v > 1e-12).sort((a, b) => b - a);
    for (let n = s.length; n >= 1; n--) { const lev = (P + s.slice(0, n).reduce((a, v) => a + 1 / v, 0)) / n; if (lev > 1 / s[n - 1]) return s.slice(0, n).reduce((a, v) => a + Math.log2(lev * v), 0); }
    return 0;
  }

  const LAM = 0.01, K0 = TAU / LAM;          // 30 GHz, λ = 1 cm, used throughout Part 1

  // radial launch fields on the propagator's grid
  function launch(P, kind, o) {
    const Ur = new Float64Array(P.N), Ui = new Float64Array(P.N);
    P.r.forEach((r, j) => {
      const win = r > o.a ? 0 : (r > o.a * 0.9 ? 0.5 + 0.5 * Math.cos(Math.PI * (r - o.a * 0.9) / (o.a * 0.1)) : 1);
      if (kind === "gauss") { Ur[j] = Math.exp(-((r / o.w0) ** 2)); }
      else { const ph = -K0 * Math.sin(o.alpha) * r; Ur[j] = win * Math.cos(ph); Ui[j] = win * Math.sin(ph); }   // axicon: converging cone
    });
    return [Ur, Ui];
  }

  // ================================================================== W1. Gaussian, Bessel and Airy side by side
  function compareDemo(root) {
    const W0 = 760, H0 = 430;
    const st = { kind: "bessel", a: 0.2, alpha: 4, x0: 2 };
    const p0 = selectCtrl("Beam", [["bessel", "Bessel (axicon, cone angle α)"], ["gauss", "Gaussian with the same core width"], ["airy", "Airy (cubic phase)"]], v => { st.kind = v; upd(); });
    const s0 = sl("Aperture radius", 0.05, 0.3, 0.01, st.a, v => fmtLen(v), v => { st.a = v; upd(); });
    const s1 = sl("Bessel cone angle α", 1, 15, 0.5, st.alpha, v => v + "°", v => { st.alpha = v; upd(); });
    const s2 = sl("Airy scale x₀", 1, 5, 0.1, st.x0, v => v + " cm", v => { st.x0 = v; upd(); });
    const { ctx, readout } = setup(root, W0, H0, [p0.row, s0.row, s1.row, s2.row],
      "Side view of a beam at 30 GHz (λ = 1 cm) leaving an aperture at z = 0: field strength in the x–z plane (dB, parula). A Gaussian beam spreads after its Rayleigh range; a Bessel beam keeps a narrow core over a long distance; an Airy beam keeps its shape while its main lobe bends along a parabola.");
    const R = { x: 60, y: 34, w: 560, h: 330 }, upd = throttled(draw), zs = Array.from({ length: 150 }, (_, i) => 0.02 + i * 4 / 149);
    function draw() {
      const T = theme(), X = 0.4, ny = 140; let A, info;
      const alpha = st.alpha * Math.PI / 180, core = 2.405 / (K0 * Math.sin(alpha));
      if (st.kind === "airy") { const q = airyMap(st.x0 / 100, 0.08, 0, false, zs, -X, X, ny); A = q.A; info = q; }
      else {
        const P = radialProp(K0, 0.5, 170, Math.min(0.45 * K0, Math.max(6 / core, 3 * K0 * Math.sin(alpha))), 110);
        const o = { a: st.a, alpha, w0: core };
        const [Ar, Ai] = P.spec(...launch(P, st.kind, o)); A = radialMap(P, z => P.field(Ar, Ai, z), zs, X, ny);
      }
      frame(ctx, T, W0, H0);
      title(ctx, T, st.kind === "airy" ? "Airy beam: shape-preserving and bending" : st.kind === "gauss" ? "Gaussian beam: spreads beyond its Rayleigh range" : "Bessel beam: a long, narrow non-diffracting core", R.x, 22);
      heat(ctx, A, zs.length, ny, R, -25); drawMapFrame(ctx, T, R, zs[0], zs[zs.length - 1], X);
      colorbar(ctx, T, R.x + R.w + 18, R.y + 16, 100, -25);
      const zR = Math.PI * core * core / LAM, zmax = st.a / Math.tan(alpha);
      if (st.kind === "bessel") { mark(ctx, T, R, mapX(R, Math.min(zmax, 4), zs[0], 4), T.acc, "z_max = a/tan α = " + fmtL(zmax)); }
      if (st.kind === "gauss") { mark(ctx, T, R, mapX(R, Math.min(zR, 4), zs[0], 4), T.acc, "Rayleigh range " + fmtL(zR)); }
      if (st.kind === "airy") { const x0 = st.x0 / 100, pts = zs.map(z => -1.02 * x0 + z * z / (4 * K0 * K0 * x0 ** 3)); plotLines(ctx, R, zs, [{ y: pts, c: "#fff", w: 1.2, dash: [4, 4] }], zs[0], 4, -X, X); }
      readout.innerHTML = st.kind === "bessel" ? `Core radius (first zero) 2.405/(k sin α) = <b>${fmtLen(core)}</b>, kept up to z_max = a/tan α = <b>${fmtL(zmax)}</b> (the core's brightness is not constant along the way: it peaks near z_max/2). A Gaussian beam with the same waist spreads after only ${fmtL(zR)}.`
        : st.kind === "gauss" ? `Waist ${fmtLen(core)} (equal to the Bessel core). Rayleigh range πw₀²/λ = <b>${fmtL(zR)}</b>: beyond it the beam widens linearly with z.`
          : `The main lobe follows x = −1.02x₀ + z²/(4k²x₀³) (dashed): at 4 m it has moved ${fmtLen(16 / (4 * K0 * K0 * (st.x0 / 100) ** 3))} sideways without any steering. Smaller x₀ bends faster but the beam is narrower and decays sooner.`;
    }
    draw(); onTheme(draw);
  }

  // ------------------------------------------------------------------ 1-D Airy propagation by FFT (paraxial)
  function airyMap(x0, a, tilt, block, zs, Xlo, Xhi, ny) {
    const Nx = 1024, L = 4, dx = L / Nx, Xs = -L / 2, re = new Float64Array(Nx), im = new Float64Array(Nx), kx = new Float64Array(Nx);
    for (let m = 0; m < Nx; m++) { kx[m] = TAU * (m < Nx / 2 ? m : m - Nx) / L; const s = kx[m] * x0, amp = Math.exp(-a * s * s), ph = s * s * s / 3 - kx[m] * Xs; re[m] = amp * Math.cos(ph); im[m] = amp * Math.sin(ph); }
    fft(re, im, true);                     // initial field, x = Xs + m dx
    for (let m = 0; m < Nx; m++) {
      const x = Xs + m * dx; let g = 1; if (block && Math.abs(x + 1.02 * x0) < 0.9 * x0) g = 0;
      const ph = K0 * Math.sin(tilt) * x, c = Math.cos(ph) * g, s = Math.sin(ph) * g, r0 = re[m], i0 = im[m]; re[m] = (r0 * c - i0 * s) / Nx; im[m] = (r0 * s + i0 * c) / Nx;
    }
    fft(re, im, false);
    const nx = zs.length, A = new Float64Array(nx * ny), peak = [];
    zs.forEach((z, c) => {
      const R2 = new Float64Array(Nx), I2 = new Float64Array(Nx);
      for (let m = 0; m < Nx; m++) { const ph = -kx[m] * kx[m] * z / (2 * K0), cs = Math.cos(ph), sn = Math.sin(ph); R2[m] = re[m] * cs - im[m] * sn; I2[m] = re[m] * sn + im[m] * cs; }
      fft(R2, I2, true);
      let best = 0, bx = 0;
      for (let row = 0; row < ny; row++) {
        const x = Xhi - (Xhi - Xlo) * (row + 0.5) / ny, t = (x - Xs) / dx, m = Math.max(0, Math.min(Nx - 2, Math.floor(t))), f = t - m;
        const v = Math.hypot(R2[m] * (1 - f) + R2[m + 1] * f, I2[m] * (1 - f) + I2[m + 1] * f); A[row * nx + c] = v; if (v > best) { best = v; bx = x; }
      }
      peak.push(bx);
    });
    return { A, peak };
  }

  // ================================================================== W2. Bessel beams from an axicon: core size and range
  function besselDemo(root) {
    const W0 = 760, H0 = 430;
    const st = { a: 0.2, alpha: 4, zc: 1.5 };
    const s0 = sl("Aperture radius a", 0.05, 0.3, 0.01, st.a, v => fmtLen(v), v => { st.a = v; upd(); });
    const s1 = sl("Cone angle α", 1, 15, 0.5, st.alpha, v => v + "°", v => { st.alpha = v; upd(); });
    const s2 = sl("Cross-section at z", 0.1, 4, 0.05, st.zc, v => fmtL(v), v => { st.zc = v; upd(); });
    const { ctx, readout } = setup(root, W0, H0, [s0.row, s1.row, s2.row],
      "An axicon (a conical phase, as from a cone-shaped lens or a radially linear phase on an array) bends every ring of the aperture toward the axis at the same angle α. Where the cones overlap, they interfere into a J₀ pattern whose core does not spread. Left: side view (dB). Right, top: on-axis intensity versus z. Right, bottom: the cross-section at the chosen z against J₀²(k sin α · r).");
    const R = { x: 50, y: 34, w: 400, h: 330 }, R2 = { x: 520, y: 40, w: 210, h: 140 }, R3 = { x: 520, y: 230, w: 210, h: 134 }, upd = throttled(draw);
    const zs = Array.from({ length: 140 }, (_, i) => 0.02 + i * 4 / 139);
    function draw() {
      const T = theme(), alpha = st.alpha * Math.PI / 180, X = 0.35, ny = 130, kr = K0 * Math.sin(alpha);
      const P = radialProp(K0, 0.45, 160, Math.min(0.45 * K0, 3 * kr + 40), 110), [Ar, Ai] = P.spec(...launch(P, "bessel", { a: st.a, alpha }));
      const A = radialMap(P, z => P.field(Ar, Ai, z), zs, X, ny);
      const onAx = zs.map(z => { const [u, v] = P.field(Ar, Ai, z); return u[0] ** 2 + v[0] ** 2; }), mx = Math.max(...onAx);
      const [cr, ci] = P.field(Ar, Ai, st.zc), I = Array.from(cr, (v, j) => v * v + ci[j] ** 2), mI = Math.max(...I) || 1;
      frame(ctx, T, W0, H0);
      title(ctx, T, "Side view (dB)", R.x, 22);
      heat(ctx, A, zs.length, ny, R, -25); drawMapFrame(ctx, T, R, zs[0], 4, X);
      const zmax = st.a / Math.tan(alpha); mark(ctx, T, R, mapX(R, Math.min(4, zmax), zs[0], 4), "#fff", "z_max " + fmtL(zmax));
      vline(ctx, R, mapX(R, st.zc, zs[0], 4), T.amber, [3, 3]);
      title(ctx, T, "On-axis intensity", R2.x, R2.y - 8);
      axes(ctx, T, R2, 0, 4, 0, 1.1, "z (m)", "", { nx: 4, fy: v => +v.toFixed(1) });
      plotLines(ctx, R2, zs, [{ y: onAx.map(v => v / mx), c: T.acc, w: 2 }], 0, 4, 0, 1.1);
      vline(ctx, R2, mapX(R2, Math.min(4, zmax), 0, 4), T.muted, [3, 3]);
      title(ctx, T, "Cross-section at z = " + fmtL(st.zc), R3.x, R3.y - 8);
      const rr = Array.from(P.r), rmax = 0.2;
      axes(ctx, T, R3, 0, rmax, 0, 1.1, "radius r (m)", "", { nx: 4, fx: v => +v.toFixed(2), fy: v => +v.toFixed(1) });
      plotLines(ctx, R3, rr, [{ y: I.map(v => v / mI), c: T.E, w: 2 }, { y: rr.map(r => bj0(kr * r) ** 2), c: T.H, w: 1.3, dash: [4, 3] }], 0, rmax, 0, 1.1);
      legend(ctx, T, R3.x + 90, R3.y + 14, [[T.E, "computed", "line"], [T.H, "J₀²(k sin α r)", "line"]]);
      const core = 2.405 / kr, zR = Math.PI * core * core / LAM;
      readout.innerHTML = `Core radius 2.405/(k sin α) = <b>${fmtLen(core)}</b>; non-diffracting range a/tan α = <b>${fmtL(zmax)}</b>, ${fmt(zmax / zR)} times the Rayleigh range of a Gaussian with that waist (${fmtL(zR)}). ` +
        `The core keeps its width, but its brightness rises and falls along z (top right): with an aperture only ${fmt(st.a / LAM)} wavelengths in radius, diffraction from the edge turns the geometric "grows up to z_max" into a hump that peaks near z_max/2. And every ring of the J₀ pattern carries about as much power as the core, so only a small fraction of the transmitted power is in the core. Larger α: narrower core, shorter range. Larger aperture: longer range.`;
    }
    draw(); onTheme(draw);
  }

  // ================================================================== W3. self-healing: an obstacle in the beam
  function healDemo(root) {
    const W0 = 760, H0 = 400;
    const st = { kind: "bessel", zo: 0.8, ro: 0.04, alpha: 5 };
    const p0 = selectCtrl("Beam", [["bessel", "Bessel"], ["gauss", "Gaussian (same core width)"]], v => { st.kind = v; upd(); });
    const s0 = sl("Obstacle position", 0.2, 2.5, 0.05, st.zo, v => fmtL(v), v => { st.zo = v; upd(); });
    const s1 = sl("Obstacle radius", 0, 0.12, 0.005, st.ro, v => fmtLen(v), v => { st.ro = v; upd(); });
    const s2 = sl("Cone angle α", 2, 12, 0.5, st.alpha, v => v + "°", v => { st.alpha = v; upd(); });
    const { ctx, readout } = setup(root, W0, H0, [p0.row, s0.row, s1.row, s2.row],
      "An absorbing disc (white) blocks the centre of the beam. A Bessel core is fed from the side by the conical waves of its outer rings, so it reforms behind the obstacle after a shadow of length ≈ r_obstacle/tan α. A Gaussian beam has nothing to refill its centre. Right: on-axis intensity with (solid) and without (dashed) the obstacle.");
    const R = { x: 50, y: 34, w: 460, h: 310 }, R2 = { x: 560, y: 50, w: 170, h: 290 }, upd = throttled(draw), zs = Array.from({ length: 140 }, (_, i) => 0.02 + i * 3.5 / 139);
    function draw() {
      const T = theme(), alpha = st.alpha * Math.PI / 180, kr = K0 * Math.sin(alpha), core = 2.405 / kr, X = 0.3, ny = 120;
      const P = radialProp(K0, 0.45, 170, Math.min(0.45 * K0, 3 * kr + 60), 120), [Ar, Ai] = P.spec(...launch(P, st.kind, { a: 0.25, alpha, w0: core }));
      const [ur, ui] = P.field(Ar, Ai, st.zo); for (let j = 0; j < P.N; j++) if (P.r[j] < st.ro) { ur[j] = 0; ui[j] = 0; }
      const [Br, Bi] = P.spec(ur, ui);
      const fld = z => z < st.zo ? P.field(Ar, Ai, z) : P.field(Br, Bi, z - st.zo);
      const A = radialMap(P, fld, zs, X, ny);
      const ax1 = zs.map(z => { const [u, v] = fld(z); return u[0] ** 2 + v[0] ** 2; }), ax0 = zs.map(z => { const [u, v] = P.field(Ar, Ai, z); return u[0] ** 2 + v[0] ** 2; }), m = Math.max(...ax0);
      frame(ctx, T, W0, H0);
      title(ctx, T, (st.kind === "bessel" ? "Bessel" : "Gaussian") + " beam hitting an obstacle (dB)", R.x, 22);
      heat(ctx, A, zs.length, ny, R, -25); drawMapFrame(ctx, T, R, zs[0], 3.5, X);
      const xo = mapX(R, st.zo, zs[0], 3.5); ctx.fillStyle = "#fff"; ctx.fillRect(xo - 2, mapY(R, st.ro, -X, X), 4, mapY(R, -st.ro, -X, X) - mapY(R, st.ro, -X, X));
      title(ctx, T, "On-axis intensity", R2.x, 40);
      axes(ctx, T, R2, 0, 3.5, 0, 1.2, "z (m)", "", { nx: 3, fy: v => +v.toFixed(1) });
      plotLines(ctx, R2, zs, [{ y: ax0.map(v => v / m), c: T.muted, w: 1.2, dash: [4, 3] }, { y: ax1.map(v => v / m), c: T.acc, w: 2 }], 0, 3.5, 0, 1.2);
      const shadow = st.ro / Math.tan(alpha), iz = zs.findIndex(z => z > st.zo + 1.5 * shadow), rec = iz > 0 ? ax1[iz] / (ax0[iz] || 1) : NaN;
      readout.innerHTML = st.kind === "bessel" ? `Predicted shadow length r/tan α = <b>${fmtL(shadow)}</b>. At ${fmtL(1.5 * shadow)} behind the obstacle the on-axis intensity is back to <b>${isFinite(rec) ? (100 * rec).toFixed(0) + " %" : "–"}</b> of the unobstructed value, as long as the obstacle is small compared with the aperture.`
        : `The Gaussian beam's centre stays dark: energy that diffracts into the shadow comes only from the beam's own edges, so the hole fills in slowly and imperfectly. Its on-axis intensity at ${fmtL(st.zo + 1.5 * shadow)} is ${isFinite(rec) ? (100 * rec).toFixed(0) + " %" : "–"} of the unobstructed value.`;
    }
    draw(); onTheme(draw);
  }

  // ================================================================== W4. Airy beams: bending, launch angle, self-healing
  function airyDemo(root) {
    const W0 = 760, H0 = 410;
    const st = { x0: 2, a: 0.08, tilt: 0, block: false };
    const s0 = sl("Scale x₀", 1, 5, 0.1, st.x0, v => v + " cm", v => { st.x0 = v; upd(); });
    const s1 = sl("Truncation a (finite energy)", 0.02, 0.3, 0.01, st.a, v => v.toFixed(2), v => { st.a = v; upd(); });
    const s2 = sl("Launch angle", -8, 8, 0.5, st.tilt, v => v + "°", v => { st.tilt = v; upd(); });
    const p0 = selectCtrl("Main lobe", [["0", "open"], ["1", "blocked at z = 0"]], v => { st.block = v === "1"; upd(); });
    const { ctx, readout } = setup(root, W0, H0, [s0.row, s1.row, s2.row, p0.row],
      "A one-dimensional Airy beam at 30 GHz, generated by a cubic phase in the spectrum. Its main lobe follows a parabola (dashed: theory) although the beam's centre of mass moves in a straight line; a launch angle tilts the parabola; blocking the main lobe at the start shows the lobe reforming from the tail.");
    const R = { x: 60, y: 34, w: 560, h: 320 }, upd = throttled(draw), zs = Array.from({ length: 150 }, (_, i) => 0.02 + i * 3 / 149);
    function draw() {
      const T = theme(), x0 = st.x0 / 100, tilt = st.tilt * Math.PI / 180, Xlo = -0.35, Xhi = 0.85, ny = 150;
      const q = airyMap(x0, st.a, tilt, st.block, zs, Xlo, Xhi, ny);
      frame(ctx, T, W0, H0);
      title(ctx, T, "Airy beam, side view (dB)", R.x, 22);
      heat(ctx, q.A, zs.length, ny, R, -25);
      axes(ctx, T, R, zs[0], 3, Xlo, Xhi, "distance z (m)", "transverse x (m)", { fy: v => +v.toFixed(2) });
      const th = zs.map(z => -1.02 * x0 + z * z / (4 * K0 * K0 * x0 ** 3) + Math.tan(tilt) * z);
      plotLines(ctx, R, zs, [{ y: th, c: "#fff", w: 1.3, dash: [5, 4] }], zs[0], 3, Xlo, Xhi);
      plotLines(ctx, R, zs, [{ y: zs.map(z => Math.tan(tilt) * z - x0 * 0), c: T.amber, w: 1, dash: [2, 4] }], zs[0], 3, Xlo, Xhi);
      colorbar(ctx, T, R.x + R.w + 18, R.y + 16, 100, -25);
      const z3 = 3, dev = z3 * z3 / (4 * K0 * K0 * x0 ** 3);
      readout.innerHTML = `Over 3 m the main lobe drifts <b>${fmtLen(dev)}</b> sideways (on top of the launch tilt), with no change of shape until the truncation catches up. Main-lobe width ≈ ${fmtLen(1.4 * x0)}. ` +
        (st.block ? "With the main lobe blocked, the side lobes (which travel along their own parabolas) refill it within a short distance: Airy beams are self-healing too." : "The orange dotted line is the launch direction: the lobe curves away from it, which is what lets an Airy beam bend around an obstacle on a straight path.");
    }
    draw(); onTheme(draw);
  }

  // ================================================================== W5. near-field arrays: focusing, Bessel and Airy from phase profiles
  function arrayDemo(root) {
    const W0 = 760, H0 = 450;
    const st = { kind: "bessel", N: 128, F: 2, alpha: 8, c3: 60 };
    const p0 = selectCtrl("Phase profile across the array", [["bessel", "linear-conical |x| (Bessel-like)"], ["focus", "spherical (beam focusing)"], ["airy", "cubic (Airy-like, curved)"], ["plane", "uniform (plane wave)"]], v => { st.kind = v; upd(); });
    const s0 = sl("Antennas N (λ/2 spacing, 28 GHz)", 32, 256, 8, st.N, v => v + " (" + fmtLen(v * C0 / 28e9 / 2) + ")", v => { st.N = v; upd(); });
    const s1 = sl("Focal distance F", 0.3, 6, 0.1, st.F, v => fmtL(v), v => { st.F = v; upd(); });
    const s2 = sl("Cone angle α (Bessel)", 1, 30, 0.5, st.alpha, v => v + "°", v => { st.alpha = v; upd(); });
    const s3 = sl("Cubic phase at the edge (Airy)", 0, 300, 5, st.c3, v => v + " rad", v => { st.c3 = v; upd(); });
    const { ctx, readout } = setup(root, W0, H0, [p0.row, s0.row, s1.row, s2.row, s3.row],
      "A linear array at 28 GHz (exact spherical-wave sum, no approximations). The phase profile alone decides the beam: spherical for a focus, linear in |x| for a Bessel-like line focus, cubic for an Airy-like curved beam. Left: field strength (dB). Right, top: phase across the array. Right, bottom: intensity along the beam (on axis, or at the peak for Airy).");
    const R = { x: 50, y: 34, w: 440, h: 370 }, R2 = { x: 560, y: 40, w: 170, h: 120 }, R3 = { x: 560, y: 230, w: 170, h: 170 }, upd = throttled(draw);
    function draw() {
      const T = theme(), lam = C0 / 28e9, k = TAU / lam, N = st.N, D = N * lam / 2, xs = Array.from({ length: N }, (_, n) => (n - (N - 1) / 2) * lam / 2);
      const al = st.alpha * Math.PI / 180;
      const ph = xs.map(x => st.kind === "focus" ? k * Math.hypot(x, st.F) : st.kind === "bessel" ? -k * Math.sin(al) * Math.abs(x) * -1 : st.kind === "airy" ? st.c3 * (2 * x / D) ** 3 : 0);
      const cw = ph.map(Math.cos), sw = ph.map(Math.sin);
      const zmax = Math.max(1.5, Math.min(8, st.kind === "focus" ? 2 * st.F : st.kind === "bessel" ? 1.6 * (D / 2) / Math.tan(al) : 2 * D * D / lam / 4)), X = Math.max(0.6 * D, 0.5), nz = 170, ny = 130;
      const z0 = 0.25, zs = Array.from({ length: nz }, (_, i) => z0 + i * (zmax - z0) / (nz - 1)), A = new Float64Array(nz * ny), along = [], peak = [];
      zs.forEach((z, c) => {
        let best = 0, bx = 0;
        for (let row = 0; row < ny; row++) {
          const x = X - 2 * X * (row + 0.5) / ny; let re = 0, im = 0;
          for (let n = 0; n < N; n++) { const r = Math.hypot(x - xs[n], z), p = -k * r, a = 1 / r, cp = Math.cos(p), sp = Math.sin(p); re += a * (cw[n] * cp - sw[n] * sp); im += a * (cw[n] * sp + sw[n] * cp); }
          const v = Math.hypot(re, im); A[row * nz + c] = v; if (v > best) { best = v; bx = x; }
        }
        const r0 = Math.round((ny - 1) / 2); along.push(st.kind === "airy" ? best * best : A[r0 * nz + c] ** 2); peak.push(bx);
      });
      frame(ctx, T, W0, H0);
      title(ctx, T, "Field strength, array along x at z = 0 (dB)", R.x, 22);
      heat(ctx, A, nz, ny, R, -25); drawMapFrame(ctx, T, R, zs[0], zmax, X);
      ctx.fillStyle = T.amber; ctx.fillRect(R.x - 2, mapY(R, D / 2, -X, X), 4, mapY(R, -D / 2, -X, X) - mapY(R, D / 2, -X, X));
      if (st.kind === "airy") plotLines(ctx, R, zs, [{ y: peak, c: "#fff", w: 1, dash: [3, 4] }], zs[0], zmax, -X, X);
      title(ctx, T, "Phase across the array (wrapped)", R2.x - 10, R2.y - 8);
      axes(ctx, T, R2, 0, N - 1, -Math.PI, Math.PI, "element", "", { nx: 3, fx: v => +v.toFixed(0), fy: v => +v.toFixed(1) });
      plotLines(ctx, R2, xs.map((_, n) => n), [{ y: ph.map(p => Math.atan2(Math.sin(p), Math.cos(p))), c: T.violet, w: 1.2 }], 0, N - 1, -Math.PI, Math.PI);
      const am = Math.max(...along);
      title(ctx, T, st.kind === "airy" ? "Peak intensity vs z" : "On-axis intensity vs z", R3.x - 10, R3.y - 8);
      axes(ctx, T, R3, z0, zmax, -20, 1, "z (m)", "dB", { nx: 3 });
      plotLines(ctx, R3, zs, [{ y: along.map(v => dB10(v / am)), c: T.acc, w: 2 }], z0, zmax, -20, 1);
            const i3 = along.map(v => dB10(v / am)), ipk = i3.indexOf(Math.max(...i3)); let lo = ipk, hi = ipk; while (lo > 0 && i3[lo - 1] > -6) lo--; while (hi < i3.length - 1 && i3[hi + 1] > -6) hi++; const span = zs[hi] - zs[lo];
      readout.innerHTML = (st.kind === "focus" ? `Spherical phase: one bright spot at F = ${fmtL(st.F)}; on the axis it stays within 6 dB of its peak over <b>${fmtL(span)}</b>. Push F beyond about D²/(10λ) ≈ ${fmtL(D * D / (10 * lam))} and the focus dissolves into the far field.`
        : st.kind === "bessel" ? `Conical phase: the two halves of the array tilt their beams toward the axis by α, creating a ridge along the axis instead of a single spot: on the axis the field stays within 6 dB of its peak over <b>${fmtL(span)}</b> (geometric limit of the overlap (D/2)/tan α = ${fmtL((D / 2) / Math.tan(al))}). A line array spreads its energy in the third dimension, so the ridge fades gradually rather than holding a constant level. In two dimensions (a planar array with a radial phase) this becomes a true J₀ Bessel beam.`
          : st.kind === "airy" ? `Cubic phase: the main lobe curves (dashed white: where the field peaks), so the beam can reach a receiver that is not on the straight line from the array: the idea behind curving mmWave and THz links around obstacles.`
            : `Uniform phase: a broadside beam whose radiating near field ends around the Rayleigh distance 2D²/λ = ${fmtL(2 * D * D / lam)}.`) + ` Aperture D = ${fmtLen(D)}.`;
    }
    draw(); onTheme(draw);
  }

  // ------------------------------------------------------------------ uniform circular arrays and their channel
  const F28 = 28e9, LAM28 = C0 / F28, K28 = TAU / LAM28;
  function uca(N, a, z, dx, rot) { return Array.from({ length: N }, (_, n) => { const p = TAU * n / N + (rot || 0); return [a * Math.cos(p) + (dx || 0), a * Math.sin(p), z]; }); }
  function ula(N, a, z) { return Array.from({ length: N }, (_, n) => [N > 1 ? -a + 2 * a * n / (N - 1) : 0, 0, z]); }
  // H[m][n] from Tx element n to Rx element m, normalised so that a single on-axis link at distance d has gain 1
  function chanMat(tx, rx, d) {
    const N = rx.length, M = tx.length, Hr = new Float64Array(N * M), Hi = new Float64Array(N * M);
    for (let m = 0; m < N; m++) for (let n = 0; n < M; n++) { const r = Math.hypot(rx[m][0] - tx[n][0], rx[m][1] - tx[n][1], rx[m][2] - tx[n][2]), g = d / r, p = -K28 * r; Hr[m * M + n] = g * Math.cos(p); Hi[m * M + n] = g * Math.sin(p); }
    return [Hr, Hi];
  }
  // OAM (DFT) crosstalk matrix G = Fᴴ H F with unitary DFT F[n][l] = e^{i 2π n l / N}/√N
  function oamMat(Hr, Hi, N) {
    const Fr = new Float64Array(N * N), Fi = new Float64Array(N * N);
    for (let n = 0; n < N; n++) for (let l = 0; l < N; l++) { const p = TAU * n * l / N; Fr[n * N + l] = Math.cos(p) / Math.sqrt(N); Fi[n * N + l] = Math.sin(p) / Math.sqrt(N); }
    const mul = (Ar, Ai, Br, Bi, conjA) => { const Cr = new Float64Array(N * N), Ci = new Float64Array(N * N); for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { let sr = 0, si = 0; for (let k = 0; k < N; k++) { const ar = conjA ? Ar[k * N + i] : Ar[i * N + k], ai = conjA ? -Ai[k * N + i] : Ai[i * N + k], br = Br[k * N + j], bi = Bi[k * N + j]; sr += ar * br - ai * bi; si += ar * bi + ai * br; } Cr[i * N + j] = sr; Ci[i * N + j] = si; } return [Cr, Ci]; };
    const [Tr, Ti] = mul(Hr, Hi, Fr, Fi, false); return mul(Fr, Fi, Tr, Ti, true);
  }
  const lmode = (l, N) => (l <= N / 2 ? l : l - N);      // DFT index → OAM charge in (−N/2, N/2]

  // ================================================================== W6. what OAM looks like: helical phase from a UCA
  function helixDemo(root) {
    const W0 = 760, H0 = 420;
    const st = { l: 2, N: 16, a: 0.025, d: 0.5 };
    const s0 = sl("OAM mode ℓ (topological charge)", -8, 8, 1, st.l, v => v, v => { st.l = v; upd(); });
    const s1 = sl("Elements on the ring N", 4, 32, 1, st.N, v => v, v => { st.N = v; upd(); });
    const s2 = sl("Ring radius a", 0.02, 0.3, 0.01, st.a, v => fmtLen(v), v => { st.a = v; upd(); });
    const s3 = sl("Observation distance", 0.1, 5, 0.05, st.d, v => fmtL(v), v => { st.d = v; upd(); });
    const { ctx, readout } = setup(root, W0, H0, [s0.row, s1.row, s2.row, s3.row],
      "A uniform circular array at 28 GHz feeds element n with phase 2πℓn/N, so the phase winds ℓ times around the ring. The field on a plane facing the array (exact spherical-wave sum): left, intensity (dB); right, phase as colour (brightness follows amplitude). For ℓ ≠ 0 the phase spirals ℓ times around a dark centre.");
    const R1 = { x: 58, y: 40, w: 310, h: 310 }, R2 = { x: 428, y: 40, w: 310, h: 310 }, upd = throttled(draw);
    function draw() {
      const T = theme(), N = st.N, tx = uca(N, st.a, 0), n = 120, W = Math.max(1.4 * st.a, 0.25 * st.d + st.a), amp = new Float64Array(n * n), ph = new Float64Array(n * n);
      for (let iy = 0; iy < n; iy++) for (let ix = 0; ix < n; ix++) {
        const x = -W + 2 * W * (ix + 0.5) / n, y = W - 2 * W * (iy + 0.5) / n; let re = 0, im = 0;
        tx.forEach((p, k) => { const r = Math.hypot(x - p[0], y - p[1], st.d), q = TAU * st.l * k / N - K28 * r; re += Math.cos(q) / r; im += Math.sin(q) / r; });
        amp[iy * n + ix] = Math.hypot(re, im); ph[iy * n + ix] = Math.atan2(im, re);
      }
      const mx = Math.max(...amp), rgb = new Uint8ClampedArray(n * n * 3);
      for (let i = 0; i < n * n; i++) { const c = hsv((ph[i] / TAU + 1) % 1, 0.85, Math.sqrt(amp[i] / mx)); rgb[3 * i] = c[0]; rgb[3 * i + 1] = c[1]; rgb[3 * i + 2] = c[2]; }
      frame(ctx, T, W0, H0);
      title(ctx, T, "Intensity (dB) at " + fmtL(st.d), R1.x, 26); heat(ctx, amp, n, n, R1, -25);
      axes(ctx, T, R1, -W, W, -W, W, "x (m)", "y (m)", { fx: v => +v.toFixed(2), fy: v => +v.toFixed(2) });
      title(ctx, T, "Phase (colour wheel), brightness ∝ amplitude", R2.x, 26); drawRGB(ctx, rgb, n, n, R2);
      ctx.strokeStyle = T.border; ctx.strokeRect(R2.x, R2.y, R2.w, R2.h);
      ctx.strokeStyle = "#fff"; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.arc(R1.x + R1.w / 2, R1.y + R1.h / 2, st.a / W * R1.w / 2, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      const alias = Math.abs(st.l) >= N / 2, eff = ((st.l % N) + N) % N, le = lmode(eff, N);
      readout.innerHTML = `Mode ℓ = <b>${st.l}</b>: phase ${st.l ? "winds " + Math.abs(st.l) + (st.l > 0 ? " time(s) anticlockwise" : " time(s) clockwise") + " around a null on the axis" : "is flat: an ordinary broadside beam with its maximum on the axis"}. ` +
        (alias ? `With only ${N} elements the ring samples the helix too coarsely: |ℓ| ≥ N/2, so this mode is the same set of element phases as ℓ = ${le} (aliasing). A UCA of N elements supports N distinct modes, no more. ` : "") +
        `Element spacing ${fmtLen(TAU * st.a / N)} (${fmt(TAU * st.a / N / LAM28)} λ)${TAU * st.a / N > LAM28 ? ": more than a wavelength, so grating lobes fill the plane around the main ring" : ""}. Dashed circle: the array's radius. The bright ring widens with |ℓ| and with distance: high modes diverge faster.`;
    }
    draw(); onTheme(draw);
  }

  // ================================================================== W7. OAM mode gains versus distance
  function divergeDemo(root) {
    const W0 = 760, H0 = 420;
    const st = { N: 16, a: 0.15, b: 0.15, d: 2 };
    const s0 = sl("Elements per ring N", 4, 32, 1, st.N, v => v, v => { st.N = v; upd(); });
    const s1 = sl("Transmit ring radius a", 0.02, 0.5, 0.01, st.a, v => fmtLen(v), v => { st.a = v; upd(); });
    const s2 = sl("Receive ring radius b", 0.02, 0.5, 0.01, st.b, v => fmtLen(v), v => { st.b = v; upd(); });
    const s3 = sl("Distance", 0.2, 50, 0.1, st.d, v => fmtL(v), v => { st.d = v; upd(); });
    const { ctx, readout } = setup(root, W0, H0, [s0.row, s1.row, s2.row, s3.row],
      "Two coaxial uniform circular arrays at 28 GHz. The channel between them is circulant, so each OAM mode ℓ passes through on its own, with gain |λ_ℓ|. Left: every mode's gain relative to the strongest, versus distance (solid: exact; dashed: the Bessel law |J_ℓ(kab/d)|). Right: the gains at the chosen distance.");
    const R1 = { x: 60, y: 40, w: 420, h: 320 }, R2 = { x: 540, y: 40, w: 190, h: 320 }, upd = throttled(draw);
    function gains(N, a, b, d) {
      const tx = uca(N, a, 0), rx = uca(N, b, d), [Hr, Hi] = chanMat(tx, rx, d), out = [];
      for (let l = 0; l < N; l++) { let re = 0, im = 0; for (let n = 0; n < N; n++) { const p = TAU * l * n / N; re += Hr[n] * Math.cos(p) - Hi[n] * Math.sin(p); im += Hr[n] * Math.sin(p) + Hi[n] * Math.cos(p); } out.push(Math.hypot(re, im)); }
      return out;
    }
    function draw() {
      const T = theme(), N = st.N, ld = Array.from({ length: 90 }, (_, i) => Math.log10(0.2) + i * (Math.log10(50) - Math.log10(0.2)) / 89);
      const L = Math.floor(N / 2), cols = [T.E, T.H, T.acc, T.amber, T.violet, T.muted, T.E, T.H, T.acc];
      const all = ld.map(l => { const g = gains(N, st.a, st.b, Math.pow(10, l)), m = Math.max(...g); return g.map(v => 20 * Math.log10(v / m + 1e-12)); });
      frame(ctx, T, W0, H0);
      title(ctx, T, "Gain of OAM mode ℓ relative to the strongest mode", R1.x, 24);
      logAx(ctx, T, R1, Math.log10(0.2), Math.log10(50), -50, 3, "distance", "dB");
      const series = [];
      for (let l = 0; l <= Math.min(L, 8); l++) {
        const c = cols[l % cols.length];
        series.push({ y: all.map(g => g[l]), c, w: 1.8 });
        series.push({ y: ld.map(lg => { const d = Math.pow(10, lg), x = K28 * st.a * st.b / d, js = Array.from({ length: L + 1 }, (_, q) => Math.abs(besselJ(q, x))), m = Math.max(...js); return 20 * Math.log10(Math.abs(besselJ(l, x)) / m + 1e-12); }), c, w: 1, dash: [3, 4] });
      }
      plotLines(ctx, R1, ld, series, Math.log10(0.2), Math.log10(50), -50, 3);
      mark(ctx, T, R1, mapX(R1, Math.log10(st.d), Math.log10(0.2), Math.log10(50)), T.muted, fmtL(st.d), 0, [2, 3]);
      legend(ctx, T, R1.x + R1.w - 70, R1.y + R1.h - 15 - 15 * Math.min(L, 8), Array.from({ length: Math.min(L, 8) + 1 }, (_, l) => [cols[l % cols.length], "|ℓ| = " + l, "line"]));
      const g = gains(N, st.a, st.b, st.d), m = Math.max(...g), gd = g.map(v => 20 * Math.log10(v / m + 1e-12));
      title(ctx, T, "All " + N + " modes at " + fmtL(st.d), R2.x - 20, 24);
      axes(ctx, T, R2, -0.5, N - 0.5, -50, 3, "mode ℓ", "", { nx: 4, fx: v => (Math.abs(v - Math.round(v)) < 1e-6 ? lmode(Math.round(v), N) : "") });
      gd.forEach((v, l) => { const X = mapX(R2, l, -0.5, N - 0.5), Y = mapY(R2, Math.max(-50, v), -50, 3); ctx.fillStyle = cols[Math.abs(lmode(l, N)) % cols.length]; ctx.fillRect(X - R2.w / N * 0.35, Y, R2.w / N * 0.7, R2.y + R2.h - Y); });
      hline(ctx, R2, mapY(R2, -20, -50, 3), T.amber, [4, 3]);
      const usable = gd.filter(v => v > -20).length, x = K28 * st.a * st.b / st.d;
      readout.innerHTML = `kab/d = <b>${fmt(x)}</b>. Modes within 20 dB of the strongest: <b>${usable}</b> of ${N}. Mode ℓ's gain follows |J_ℓ(kab/d)|, which for small kab/d falls as (kab/2d)^|ℓ|: every extra unit of ℓ costs another factor kab/2d. ` +
        `Beyond d ≈ kab (= ${fmtL(K28 * st.a * st.b)} here) only ℓ = 0 survives: OAM multiplexing, like any line-of-sight MIMO, is a short-range, large-aperture technique.`;
    }
    draw(); onTheme(draw);
  }

  // ================================================================== W8. OAM is a subset of MIMO: circulant channel, DFT, misalignment
  function circDemo(root) {
    const W0 = 760, H0 = 420;
    const st = { N: 8, a: 0.15, d: 1.5, off: 0, snr: 25 };
    const s0 = sl("Elements per ring N", 4, 16, 1, st.N, v => v, v => { st.N = v; upd(); });
    const s1 = sl("Ring radius (Tx and Rx)", 0.05, 0.4, 0.01, st.a, v => fmtLen(v), v => { st.a = v; upd(); });
    const s2 = sl("Distance", 0.3, 10, 0.1, st.d, v => fmtL(v), v => { st.d = v; upd(); });
    const s3 = sl("Lateral misalignment of the receiver", 0, 0.3, 0.005, st.off, v => fmtLen(v), v => { st.off = v; upd(); });
    const s4 = sl("SNR of a single-antenna link", 0, 40, 1, st.snr, v => v + " dB", v => { st.snr = v; upd(); });
    const { ctx, readout } = setup(root, W0, H0, [s0.row, s1.row, s2.row, s3.row, s4.row],
      "Two N-element circular arrays at 28 GHz. OAM transmits mode ℓ on DFT column ℓ and receives it by projecting on the same DFT column; MIMO uses the channel's own singular vectors. Left: the OAM crosstalk matrix |Fᴴ H F| (dB): diagonal when the arrays are aligned. Right: the OAM mode gains |G_ℓℓ| (bars) against the channel's singular values (dots).");
    const R1 = { x: 50, y: 50, w: 300, h: 300 }, R2 = { x: 440, y: 50, w: 290, h: 300 }, upd = throttled(draw);
    function draw() {
      const T = theme(), N = st.N, tx = uca(N, st.a, 0), rx = uca(N, st.a, st.d, st.off), [Hr, Hi] = chanMat(tx, rx, st.d), [Gr, Gi] = oamMat(Hr, Hi, N);
      const mag = Array.from(Gr, (v, i) => Math.hypot(v, Gi[i])), mx = Math.max(...mag), snr = Math.pow(10, st.snr / 10);
      frame(ctx, T, W0, H0);
      title(ctx, T, "OAM crosstalk |Fᴴ H F| (dB, −40 to 0)", R1.x, 30);
      heat(ctx, mag, N, N, R1, -40, mx);
      axes(ctx, T, R1, -0.5, N - 0.5, -0.5, N - 0.5, "transmitted mode", "received mode", { nx: Math.min(N, 8), fx: v => Math.abs(v - Math.round(v)) < 1e-6 ? lmode(Math.round(v), N) : "", fy: v => Math.abs(v - Math.round(v)) < 1e-6 ? lmode(N - 1 - Math.round(v), N) : "" });
      const sv = gramEig(Hr, Hi, N).map(Math.sqrt), diag = Array.from({ length: N }, (_, l) => mag[l * N + l]).sort((x, y) => y - x), top = Math.max(sv[0], diag[0]) * 1.1;
      title(ctx, T, "Mode gains vs singular values (sorted)", R2.x, 30);
      axes(ctx, T, R2, -0.5, N - 0.5, 0, top, "index (strongest first)", "gain (× single link)", { nx: Math.min(N, 8), fx: v => (Math.abs(v - Math.round(v)) < 1e-6 ? Math.round(v) + 1 : ""), fy: v => +v.toFixed(1) });
      diag.forEach((v, i) => { const X = mapX(R2, i, -0.5, N - 0.5), Y = mapY(R2, v, 0, top); ctx.fillStyle = T.E; ctx.globalAlpha = 0.6; ctx.fillRect(X - R2.w / N * 0.35, Y, R2.w / N * 0.7, R2.y + R2.h - Y); ctx.globalAlpha = 1; });
      sv.forEach((v, i) => { ctx.fillStyle = T.H; ctx.beginPath(); ctx.arc(mapX(R2, i, -0.5, N - 0.5), mapY(R2, v, 0, top), 4, 0, TAU); ctx.fill(); });
      legend(ctx, T, R2.x + R2.w - 150, R2.y + 14, [[T.E, "OAM mode gain"], [T.H, "MIMO singular value"]]);
      // capacities
      const mu = sv.map(s => s * s), cMimoEq = mu.reduce((s, v) => s + lg2(snr / N * v), 0), cMimoWf = waterfill(mu, snr);
      let cOam = 0; for (let l = 0; l < N; l++) { let i = 0; for (let m = 0; m < N; m++) if (m !== l) i += mag[l * N + m] ** 2; cOam += lg2(snr / N * mag[l * N + l] ** 2 / (1 + snr / N * i)); }
      let leak = 0, tot = 0; mag.forEach((v, i) => { tot += v * v; if (Math.floor(i / N) !== i % N) leak += v * v; });
      readout.innerHTML = `Capacity: <b>OAM with DFT processing ${cOam.toFixed(2)}</b> b/s/Hz (equal power, crosstalk treated as noise); <b>MIMO ${cMimoEq.toFixed(2)}</b> (equal power) and <b>${cMimoWf.toFixed(2)}</b> (water-filling); single link ${lg2(snr).toFixed(2)}. ` +
        `Crosstalk: ${(100 * leak / tot).toFixed(1)} % of the received power lands in the wrong mode. ` +
        (st.off < 0.002 ? "Aligned: the channel is circulant, the DFT is its exact eigenbasis, and OAM equals MIMO with SVD. The OAM modes simply are the singular vectors." : "Misaligned: the channel is no longer circulant, the DFT no longer diagonalises it, and fixed OAM processing loses capacity that SVD-based MIMO, which adapts to the actual channel, keeps.");
    }
    draw(); onTheme(draw);
  }

  // ================================================================== W9. capacity versus distance: OAM/UCA versus ULA MIMO
  function oamCapDemo(root) {
    const W0 = 760, H0 = 420;
    const st = { N: 8, a: 0.15, snr10: 20, off: 0 };
    const s0 = sl("Elements per array N", 4, 16, 1, st.N, v => v, v => { st.N = v; upd(); });
    const s1 = sl("Array radius (UCA) = half-length (ULA)", 0.05, 0.5, 0.01, st.a, v => fmtLen(v), v => { st.a = v; upd(); });
    const s2 = sl("Single-link SNR at 10 m", 0, 40, 1, st.snr10, v => v + " dB", v => { st.snr10 = v; upd(); });
    const s3 = sl("Receiver misalignment", 0, 0.2, 0.005, st.off, v => fmtLen(v), v => { st.off = v; upd(); });
    const { ctx, readout } = setup(root, W0, H0, [s0.row, s1.row, s2.row, s3.row],
      "Capacity versus distance at 28 GHz for N transmit and N receive antennas: OAM over two uniform circular arrays (DFT processing), MIMO over the same circular arrays (SVD, water-filling), MIMO over two linear arrays of the same span, and a single link. The SNR falls as 1/d².");
    const R = { x: 70, y: 40, w: 640, h: 320 }, upd = throttled(draw);
    function draw() {
      const T = theme(), N = st.N, ld = Array.from({ length: 60 }, (_, i) => Math.log10(0.3) + i * (Math.log10(100) - Math.log10(0.3)) / 59);
      const res = ld.map(l => {
        const d = Math.pow(10, l), snr = Math.pow(10, st.snr10 / 10) * (10 / d) ** 2;
        const [Hr, Hi] = chanMat(uca(N, st.a, 0), uca(N, st.a, d, st.off), d), [Gr, Gi] = oamMat(Hr, Hi, N), mag = Array.from(Gr, (v, i) => Math.hypot(v, Gi[i]));
        let oam = 0; for (let q = 0; q < N; q++) { let i = 0; for (let m = 0; m < N; m++) if (m !== q) i += mag[q * N + m] ** 2; oam += lg2(snr / N * mag[q * N + q] ** 2 / (1 + snr / N * i)); }
        const mu = gramEig(Hr, Hi, N), [Lr, Li] = chanMat(ula(N, st.a, 0), ula(N, st.a, d).map(p => [p[0] + st.off, p[1], p[2]]), d), muL = gramEig(Lr, Li, N);
        return [oam, waterfill(mu, snr), waterfill(muL, snr), lg2(snr * N * N > 0 ? snr * N * N : 0)];
      });
      frame(ctx, T, W0, H0);
      const top = Math.max(...res.flat()) * 1.08;
      title(ctx, T, "Capacity versus distance (b/s/Hz)", R.x, 24);
      logAx(ctx, T, R, Math.log10(0.3), 2, 0, top, "distance", "b/s/Hz");
      plotLines(ctx, R, ld, [{ y: res.map(q => q[3]), c: T.muted, w: 1.4, dash: [5, 4] }, { y: res.map(q => q[2]), c: T.acc, w: 2 }, { y: res.map(q => q[1]), c: T.H, w: 2.2 }, { y: res.map(q => q[0]), c: T.E, w: 2, dash: [6, 3] }], Math.log10(0.3), 2, 0, top);
      const dk = K28 * st.a * st.a; mark(ctx, T, R, mapX(R, Math.log10(Math.min(100, Math.max(0.3, dk))), Math.log10(0.3), 2), T.amber, "d = ka² = " + fmtL(dk));
      legend(ctx, T, R.x + R.w - 230, R.y + 16, [[T.H, "MIMO, circular arrays (SVD)", "line"], [T.E, "OAM, circular arrays (DFT, equal power)", "line"], [T.acc, "MIMO, linear arrays (SVD)", "line"], [T.muted, "one stream with full array gain", "line"]]);
      const i5 = ld.findIndex(l => Math.pow(10, l) >= 2);
      readout.innerHTML = `At 2 m: OAM ${res[i5][0].toFixed(1)}, circular-array MIMO ${res[i5][1].toFixed(1)}, linear-array MIMO ${res[i5][2].toFixed(1)}, one beamformed stream ${res[i5][3].toFixed(1)} b/s/Hz. ` +
        `All multi-stream schemes collapse onto the single-stream curve beyond d ≈ ka² (≈ ${fmtL(dk)}), where only one spatial mode survives. ` + (st.off ? "With misalignment, fixed OAM processing falls below SVD-MIMO, which keeps adapting." : "Aligned and close, OAM coincides with circular-array MIMO (far away it falls slightly below only because it spreads power equally over dying modes), and a linear array of the same span performs about as well: the gain comes from the aperture, not from the helical phase.");
    }
    draw(); onTheme(draw);
  }

  // ================================================================== W10. myths and facts explorer
  const CLAIMS = [
    ["OAM gives an unlimited number of channels.", "myth", "A UCA of N elements supports N distinct modes, and in practice only those with |ℓ| ≲ kab/d carry useful power. The number of usable modes is the same degrees-of-freedom count as line-of-sight MIMO."],
    ["OAM is a new dimension, independent of MIMO.", "myth", "For radio, OAM modes are a particular set of spatial modes of the antenna array. Between coaxial circular arrays they are exactly the SVD modes of the channel, so OAM multiplexing is a special case of MIMO."],
    ["OAM needs no channel state information.", "partly", "When the arrays are aligned and coaxial, the DFT diagonalises the channel without estimation. Any misalignment or multipath breaks this, and then CSI and equalisation are needed, as in MIMO."],
    ["Higher OAM modes diverge faster.", "fact", "The ring of mode ℓ widens with |ℓ|, and its gain between two apertures falls as (kab/2d)^|ℓ|. High modes need large apertures or short distances."],
    ["OAM works well over long distances.", "myth", "Beyond d ≈ kab only ℓ = 0 survives, exactly where line-of-sight MIMO loses its rank. Kilometre links would need enormous apertures."],
    ["OAM can deliver very high rates over short, fixed links.", "fact", "Short-range, aligned backhaul and fronthaul links have demonstrated tens of Gb/s by combining OAM modes with polarisation. MIMO over the same apertures achieves the same in principle."],
    ["OAM processing is cheap.", "fact", "For aligned circular arrays the mode separation is an FFT, independent of the channel, which can be done in analogue (Butler matrix) or digitally with no per-link adaptation."],
    ["OAM is robust to misalignment.", "myth", "Lateral offset or tilt introduces strong inter-mode crosstalk; fixed DFT processing loses capacity quickly, while SVD-based MIMO adapts."],
    ["Photon OAM and radio OAM are the same thing.", "partly", "Both describe a helical phase exp(iℓφ). Optical OAM can carry quantum states and use very large apertures in wavelengths; radio OAM is a classical array mode bounded by the aperture."],
    ["OAM helps radar.", "fact", "Helical beams create a rotational Doppler shift on spinning targets and give extra angular diversity for imaging, a sensing use beyond multiplexing."],
    ["The near field is where OAM shines.", "fact", "OAM mode separation needs kab/d to be large, which is exactly the radiative near field of large apertures, the same regime that enables near-field MIMO."],
    ["Rich multipath makes OAM better.", "myth", "Scattering mixes the modes; OAM's simple DFT receiver then needs full MIMO equalisation, at which point the OAM structure no longer helps."]];
  function mythsDemo(root) {
    const st = { f: "all" };
    const sel = selectCtrl("Show", [["all", "all claims"], ["myth", "myths"], ["partly", "partly true"], ["fact", "facts"]], v => { st.f = v; render(); });
    const grid = el("div", { style: "display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px;margin-top:6px" });
    root.append(el("div", { class: "nf-controls" }, [sel.row]), grid);
    function render() {
      const T = theme(), col = { myth: T.H, partly: T.amber, fact: T.acc }; grid.innerHTML = "";
      CLAIMS.filter(c => st.f === "all" || c[1] === st.f).forEach(([cl, v, why]) => {
        const card = el("div", { style: `border:1px solid ${T.border};border-left:4px solid ${col[v]};border-radius:8px;padding:8px 10px;font-size:.68rem;line-height:1.45;background:${T.panel};cursor:pointer` });
        card.innerHTML = `<div style="font-weight:700;font-size:.74rem">“${cl}”</div><div class="ans" style="display:none;margin-top:6px"><b style="color:${col[v]}">${v === "partly" ? "Partly true" : v === "myth" ? "Myth" : "Fact"}.</b> ${why}</div><div class="hint" style="margin-top:4px;opacity:.6">click to reveal</div>`;
        card.addEventListener("click", () => { const a = card.querySelector(".ans"), h = card.querySelector(".hint"); const on = a.style.display === "none"; a.style.display = on ? "block" : "none"; h.style.display = on ? "none" : "block"; });
        grid.append(card);
      });
    }
    render(); onTheme(render);
  }

  // ------------------------------------------------------------------ bootstrap
  const DEMOS = { "w-compare": compareDemo, "w-bessel": besselDemo, "w-heal": healDemo, "w-airy": airyDemo, "w-array": arrayDemo,
    "w-helix": helixDemo, "w-diverge": divergeDemo, "w-circ": circDemo, "w-oamcap": oamCapDemo, "w-myths": mythsDemo };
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
