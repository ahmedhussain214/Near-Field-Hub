/*
 * nf-sens.js -- interactive demos for the Sensing category of the Near-Field Hub.
 *
 *   radar-intro, radar-chain, radar-eq, prf, iq, pulse-comp, rd-map, mti, cfar, doa, fmcw, stap   (radar basics)
 *   nf-radar, nf-doppler, nf-vel                                                              (near-field radar)
 *   drone, vitals, cabin                                                                      (applications)
 *   ambiguity, phase-codes, ofdm, mimo-virtual, mimo-sep, nf-mimo                             (waveforms and MIMO)
 *
 * Self-contained: shares only the CSS classes of nf-animations.js.
 */
(function () {
  "use strict";
  const C0 = 299792458;

  // ------------------------------------------------------------------ helpers
  function el(tag, attrs, children) {
    const e = document.createElement(tag);
    if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]);
    (children || []).forEach(c => e.append(c));
    return e;
  }
  function fmt(x, unit) {
    if (!isFinite(x)) return "–";
    const a = Math.abs(x);
    const s = a >= 100 ? x.toFixed(0) : a >= 10 ? x.toFixed(1) : a >= 1 ? x.toFixed(2) : a === 0 ? "0" : x.toPrecision(2);
    return s + (unit ? " " + unit : "");
  }
  function fmtLen(m) {               // metres to a readable length
    const a = Math.abs(m);
    if (!isFinite(m)) return "–";
    if (a >= 1) return fmt(m, "m");
    if (a >= 0.01) return fmt(m * 100, "cm");
    return fmt(m * 1000, "mm");
  }
  function slider(label, min, max, step, value, oninput) {
    const out = el("span", { class: "nf-val" });
    const inp = el("input", { type: "range", min, max, step, value });
    inp.addEventListener("input", () => oninput(+inp.value, out));
    return { row: el("label", { class: "nf-ctrl" }, [el("span", {}, [label]), inp, out]), inp, out };
  }
  function selectCtrl(label, options, onchange) {
    const sel = el("select", {}, []);
    options.forEach(([v, t]) => sel.append(el("option", { value: v }, [t])));
    sel.addEventListener("change", () => onchange(sel.value));
    return { row: el("label", { class: "nf-ctrl" }, [el("span", {}, [label]), sel]), sel };
  }
  function button(text, onclick) {
    const b = el("button", { class: "md-button nf-btn", type: "button" }, [text]);
    b.addEventListener("click", onclick);
    return b;
  }
  function theme() {
    const dark = document.body.getAttribute("data-md-color-scheme") === "slate";
    return dark ? {
      dark, fg: "#e6edf3", muted: "rgba(230,237,243,.6)", grid: "rgba(230,237,243,.10)", panel: "rgba(255,255,255,.035)",
      border: "rgba(255,255,255,.12)", E: "#7cb4ff", H: "#ff7b8a", acc: "#3dd6c6", amber: "#ffb347", violet: "#c39bff", line: "rgba(230,237,243,.45)"
    } : {
      dark, fg: "#1f2933", muted: "rgba(31,41,51,.6)", grid: "rgba(15,44,76,.08)", panel: "rgba(15,44,76,.025)",
      border: "rgba(15,44,76,.14)", E: "#1d4ed8", H: "#c2185b", acc: "#0f9d94", amber: "#e07b00", violet: "#6a1b9a", line: "rgba(15,44,76,.42)"
    };
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function frame(ctx, T, W, H) {
    ctx.clearRect(0, 0, W, H);
    roundRect(ctx, 1, 1, W - 2, H - 2, 8); ctx.fillStyle = T.panel; ctx.fill(); ctx.strokeStyle = T.border; ctx.lineWidth = 1; ctx.stroke();
  }
  function setup(root, W, H, controls, caption) {
    const DPR = 2;
    const canvas = el("canvas", { width: W * DPR, height: H * DPR, class: "nf-canvas" });
    const readout = el("div", { class: "nf-readout" });
    if (controls && controls.length) root.append(el("div", { class: "nf-controls" }, controls));
    root.append(canvas, readout);
    if (caption) root.append(el("div", { class: "nf-caption" }, [caption]));
    const ctx = canvas.getContext("2d"); ctx.scale(DPR, DPR);
    return { canvas, ctx, readout };
  }
  function pointer(canvas, W, H) {
    return ev => { const r = canvas.getBoundingClientRect(); return [(ev.clientX - r.left) / r.width * W, (ev.clientY - r.top) / r.height * H]; };
  }
  function onTheme(fn) { new MutationObserver(fn).observe(document.body, { attributes: true, attributeFilter: ["data-md-color-scheme"] }); }
  function runLoop(root, step) {
    let visible = true, last = performance.now();
    if ("IntersectionObserver" in window) new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(root);
    function f(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (visible) step(dt); if (root.isConnected) requestAnimationFrame(f); }
    requestAnimationFrame(f);
  }
  function throttled(fn) {           // run fn at most once per animation frame
    let q = 0; return () => { if (!q) q = requestAnimationFrame(() => { q = 0; fn(); }); };
  }
  const sinc = x => { if (Math.abs(x) < 1e-9) return 1; const a = Math.PI * x; return Math.sin(a) / a; };

  const PARULA = [[0.2422, 0.1504, 0.6603], [0.2803, 0.2782, 0.9221], [0.2440, 0.4358, 0.9988], [0.1540, 0.5902, 0.9218],
    [0.0297, 0.7082, 0.8163], [0.1938, 0.7758, 0.6251], [0.5044, 0.7993, 0.3480], [0.8634, 0.7406, 0.1596],
    [0.9892, 0.8136, 0.1885], [0.9769, 0.9839, 0.0805]].map(c => c.map(v => v * 255));
  function parula(t) {
    t = Math.min(1, Math.max(0, t)) * (PARULA.length - 1);
    const i = Math.min(PARULA.length - 2, Math.floor(t)), u = t - i, a = PARULA[i], b = PARULA[i + 1];
    return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
  }
  const LUT = (() => { const L = new Uint8ClampedArray(256 * 3); for (let i = 0; i < 256; i++) { const c = parula(i / 255); L[3 * i] = c[0]; L[3 * i + 1] = c[1]; L[3 * i + 2] = c[2]; } return L; })();

  // draw a magnitude array (row 0 at the top) into rect R, in dB relative to its max (or to vmax)
  const offc = document.createElement("canvas");
  function heat(ctx, A, nx, ny, R, floorDb, vmax) {
    if (offc.width !== nx || offc.height !== ny) { offc.width = nx; offc.height = ny; }
    const o = offc.getContext("2d"), img = o.createImageData(nx, ny), d = img.data;
    let mx = vmax || 0; if (!vmax) for (let i = 0; i < A.length; i++) if (A[i] > mx) mx = A[i];
    mx = mx || 1;
    for (let i = 0; i < nx * ny; i++) {
      const db = 20 * Math.log10(A[i] / mx + 1e-12);
      const t = Math.max(0, Math.min(255, Math.round((1 - db / floorDb) * 255)));
      d[4 * i] = LUT[3 * t]; d[4 * i + 1] = LUT[3 * t + 1]; d[4 * i + 2] = LUT[3 * t + 2]; d[4 * i + 3] = 255;
    }
    o.putImageData(img, 0, 0);
    ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(offc, R.x, R.y, R.w, R.h); ctx.restore();
    return mx;
  }
  // diverging map for signed data in [-1, 1]
  function heatSigned(ctx, A, nx, ny, R, T) {
    if (offc.width !== nx || offc.height !== ny) { offc.width = nx; offc.height = ny; }
    const o = offc.getContext("2d"), img = o.createImageData(nx, ny), d = img.data;
    let mx = 0; for (let i = 0; i < A.length; i++) mx = Math.max(mx, Math.abs(A[i])); mx = mx || 1;
    const lo = T.dark ? [14, 17, 22] : [250, 251, 253], pos = T.dark ? [255, 123, 138] : [214, 51, 108], neg = T.dark ? [124, 180, 255] : [29, 78, 216];
    for (let i = 0; i < nx * ny; i++) {
      const v = A[i] / mx, a = Math.abs(v), t = v >= 0 ? pos : neg;
      d[4 * i] = lo[0] + (t[0] - lo[0]) * a; d[4 * i + 1] = lo[1] + (t[1] - lo[1]) * a; d[4 * i + 2] = lo[2] + (t[2] - lo[2]) * a; d[4 * i + 3] = 255;
    }
    o.putImageData(img, 0, 0);
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(offc, R.x, R.y, R.w, R.h); ctx.restore();
  }
  function niceStep(span, n) {
    const raw = span / (n || 5), p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p;
    return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * p;
  }
  // axes around rect R: x from x0..x1 (left to right), y from y0 (bottom) .. y1 (top)
  function axes(ctx, T, R, x0, x1, y0, y1, xl, yl, opt) {
    opt = opt || {};
    ctx.strokeStyle = T.border; ctx.lineWidth = 1; ctx.strokeRect(R.x, R.y, R.w, R.h);
    ctx.fillStyle = T.muted; ctx.font = "10px Inter, sans-serif";
    const sx = niceStep(x1 - x0, opt.nx || 5), sy = niceStep(y1 - y0, opt.ny || 5), fx = opt.fx || (v => +v.toFixed(6)), fy = opt.fy || fx;
    ctx.textAlign = "center"; ctx.textBaseline = "top";
    for (let v = Math.ceil(x0 / sx) * sx; v <= x1 + 1e-9; v += sx) {
      const X = R.x + (v - x0) / (x1 - x0) * R.w; ctx.fillRect(X, R.y + R.h, 1, 3); ctx.fillText(String(fx(v)), X, R.y + R.h + 5);
    }
    ctx.textAlign = "right"; ctx.textBaseline = "middle";
    for (let v = Math.ceil(y0 / sy) * sy; v <= y1 + 1e-9; v += sy) {
      const Y = R.y + R.h - (v - y0) / (y1 - y0) * R.h; ctx.fillRect(R.x - 3, Y, 3, 1); ctx.fillText(String(fy(v)), R.x - 5, Y);
    }
    ctx.textBaseline = "alphabetic"; ctx.fillStyle = T.fg; ctx.font = "11px Inter, sans-serif";
    if (xl) { ctx.textAlign = "center"; ctx.fillText(xl, R.x + R.w / 2, R.y + R.h + 30); }
    if (yl) { ctx.save(); ctx.translate(R.x - (opt.ylOff || 38), R.y + R.h / 2); ctx.rotate(-Math.PI / 2); ctx.textAlign = "center"; ctx.fillText(yl, 0, 0); ctx.restore(); }
  }
  function title(ctx, T, text, x, y) { ctx.fillStyle = T.fg; ctx.font = "600 11.5px Inter, sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic"; ctx.fillText(text, x, y); }
  function colorbar(ctx, T, x, y, w, floorDb) {
    for (let i = 0; i < w; i++) { const c = parula(i / (w - 1)); ctx.fillStyle = `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`; ctx.fillRect(x + i, y, 1.2, 7); }
    ctx.fillStyle = T.muted; ctx.font = "10px Inter, sans-serif"; ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left"; ctx.fillText(floorDb + " dB", x, y - 3); ctx.textAlign = "right"; ctx.fillText("0 dB", x + w, y - 3);
  }
  // in-place radix-2 FFT; n must be a power of two. inv = true gives the unnormalised inverse.
  function fft(re, im, inv) {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) {
      let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b;
      if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
    }
    for (let len = 2; len <= n; len <<= 1) {
      const ang = (inv ? 2 : -2) * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang);
      for (let i = 0; i < n; i += len) {
        let cr = 1, ci = 0;
        for (let j = 0; j < len / 2; j++) {
          const a = i + j, b = a + len / 2, tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr;
          re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
          const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr;
        }
      }
    }
  }
  const hann = (i, n) => 0.5 - 0.5 * Math.cos(2 * Math.PI * (i + 0.5) / n);
  // -3 dB width of a sampled magnitude curve around its maximum
  function width3(v, xs) {
    let im = 0; for (let i = 1; i < v.length; i++) if (v[i] > v[im]) im = i;
    const h = v[im] / Math.SQRT2;
    let a = im; while (a > 0 && v[a] > h) a--;
    let b = im; while (b < v.length - 1 && v[b] > h) b++;
    if ((a === 0 && v[0] > h) || (b === v.length - 1 && v[b] > h)) return Infinity;
    const xa = xs[a] + (xs[a + 1] - xs[a]) * (h - v[a]) / ((v[a + 1] - v[a]) || 1);
    const xb = xs[b] + (xs[b - 1] - xs[b]) * (h - v[b]) / ((v[b - 1] - v[b]) || 1);
    return Math.abs(xb - xa);
  }

  // ------------------------------------------------------------------ localization helpers
  function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return (s + 0.5) / 4294967296; }; }
  function gauss(r) { const u = r(), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  function legend(ctx, T, x, y, items) {
    ctx.font = "10.5px Inter, sans-serif"; ctx.textAlign = "left";
    items.forEach(([c, t, kind], i) => {
      const yy = y + i * 15; ctx.fillStyle = c; ctx.strokeStyle = c;
      if (kind === "line") { ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, yy - 4); ctx.lineTo(x + 14, yy - 4); ctx.stroke(); } else ctx.fillRect(x + 3, yy - 7, 7, 7);
      ctx.fillStyle = T.fg; ctx.fillText(t, x + 20, yy);
    });
  }

  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  // lightweight world->pixel mapping for scatter plots (no event handlers)
  function mk2(ctx, R, X0, X1, Y0, Y1) {
    const s = { R, X0, X1, Y0, Y1, sx: x => R.x + (x - X0) / (X1 - X0) * R.w, sy: y => R.y + (Y1 - y) / (Y1 - Y0) * R.h };
    s.cloud = (pts, color, r) => { ctx.fillStyle = color; for (const p of pts) { const X = s.sx(p[0]), Y = s.sy(p[1]); if (X > R.x && X < R.x + R.w && Y > R.y && Y < R.y + R.h) ctx.fillRect(X - r, Y - r, 2 * r, 2 * r); } };
    s.cross = (p, color) => { const X = s.sx(p[0]), Y = s.sy(p[1]); ctx.strokeStyle = color; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(X - 6, Y - 6); ctx.lineTo(X + 6, Y + 6); ctx.moveTo(X + 6, Y - 6); ctx.lineTo(X - 6, Y + 6); ctx.stroke(); };
    return s;
  }
  function ellipse(ctx, s, m, C, k, color, lw) {
    const [a, b, c] = C, tr = (a + c) / 2, dt = Math.sqrt(((a - c) / 2) ** 2 + b * b), l1 = tr + dt, l2 = Math.max(0, tr - dt), ang = Math.atan2(l1 - a, b || 1e-12);
    const ax = k * Math.sqrt(l1), bx = k * Math.sqrt(l2), th = Math.abs(b) < 1e-15 ? (a >= c ? 0 : Math.PI / 2) : ang;
    ctx.save(); ctx.beginPath(); ctx.rect(s.R.x, s.R.y, s.R.w, s.R.h); ctx.clip();
    ctx.strokeStyle = color; ctx.lineWidth = lw || 1.5; ctx.beginPath();
    for (let i = 0; i <= 64; i++) { const t = 2 * Math.PI * i / 64, x = m[0] + ax * Math.cos(t) * Math.cos(th) - bx * Math.sin(t) * Math.sin(th), y = m[1] + ax * Math.cos(t) * Math.sin(th) + bx * Math.sin(t) * Math.cos(th); i ? ctx.lineTo(s.sx(x), s.sy(y)) : ctx.moveTo(s.sx(x), s.sy(y)); }
    ctx.stroke(); ctx.restore();
  }

  // ------------------------------------------------------------------ sensing helpers
  const cabs = (re, im) => Math.hypot(re, im);
  const db = x => 10 * Math.log10(Math.max(x, 1e-30));
  // polylines inside rect R; series = [{y: array, c: color, w: width, dash}], xs shared
  function plotLines(ctx, R, xs, series, x0, x1, y0, y1) {
    ctx.save(); ctx.beginPath(); ctx.rect(R.x, R.y, R.w, R.h); ctx.clip();
    for (const s of series) {
      ctx.strokeStyle = s.c; ctx.lineWidth = s.w || 1.6; ctx.setLineDash(s.dash || []); ctx.beginPath();
      let pen = false;
      for (let i = 0; i < xs.length; i++) {
        const v = s.y[i]; if (!isFinite(v)) { pen = false; continue; }
        const X = R.x + (xs[i] - x0) / (x1 - x0) * R.w, Y = R.y + R.h - (Math.max(y0 - 1e3, Math.min(y1 + 1e3, v)) - y0) / (y1 - y0) * R.h;
        pen ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); pen = true;
      }
      ctx.stroke();
    }
    ctx.setLineDash([]); ctx.restore();
  }
  const mapX = (R, v, x0, x1) => R.x + (v - x0) / (x1 - x0) * R.w;
  const mapY = (R, v, y0, y1) => R.y + R.h - (v - y0) / (y1 - y0) * R.h;
  function vline(ctx, R, X, color, dash, lw) { ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw || 1.2; ctx.setLineDash(dash || [4, 3]); ctx.beginPath(); ctx.moveTo(X, R.y); ctx.lineTo(X, R.y + R.h); ctx.stroke(); ctx.restore(); }
  function hline(ctx, R, Y, color, dash, lw) { ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw || 1.2; ctx.setLineDash(dash || [4, 3]); ctx.beginPath(); ctx.moveTo(R.x, Y); ctx.lineTo(R.x + R.w, Y); ctx.stroke(); ctx.restore(); }
  function label(ctx, T, text, x, y, align, color, font) { ctx.fillStyle = color || T.fg; ctx.font = font || "10.5px Inter, sans-serif"; ctx.textAlign = align || "left"; ctx.textBaseline = "alphabetic"; ctx.fillText(text, x, y); }
  function arrow(ctx, x0, y0, x1, y1, color, lw) {
    const a = Math.atan2(y1 - y0, x1 - x0); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = lw || 1.6;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - 8 * Math.cos(a - 0.4), y1 - 8 * Math.sin(a - 0.4)); ctx.lineTo(x1 - 8 * Math.cos(a + 0.4), y1 - 8 * Math.sin(a + 0.4)); ctx.closePath(); ctx.fill();
  }
  const nextPow2 = n => { let p = 1; while (p < n) p <<= 1; return p; };
  // spectrum magnitude^2 of complex sequence (re, im) zero-padded to K, fftshifted
  function spec(re, im, K, win) {
    const R = new Float64Array(K), I = new Float64Array(K), n = re.length;
    for (let i = 0; i < n; i++) { const w = win ? win(i, n) : 1; R[i] = re[i] * w; I[i] = im[i] * w; }
    fft(R, I); const P = new Float64Array(K);
    for (let k = 0; k < K; k++) { const j = (k + K / 2) % K; P[k] = R[j] * R[j] + I[j] * I[j]; }
    return P;
  }
  const hamming = (i, n) => 0.54 - 0.46 * Math.cos(2 * Math.PI * i / (n - 1));
  // complex matrix helpers: matrices as {re: Float64Array(n*n), im} row-major
  function cinv(Ar, Ai, n) {           // Gauss-Jordan inverse of a complex n x n matrix
    const m = 2 * n, a = new Float64Array(n * m), b = new Float64Array(n * m);
    for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) { a[i * m + j] = Ar[i * n + j]; b[i * m + j] = Ai[i * n + j]; } a[i * m + n + i] = 1; }
    for (let c = 0; c < n; c++) {
      let p = c, best = 0; for (let r = c; r < n; r++) { const v = a[r * m + c] ** 2 + b[r * m + c] ** 2; if (v > best) { best = v; p = r; } }
      if (p !== c) for (let j = 0; j < m; j++) { let t = a[c * m + j]; a[c * m + j] = a[p * m + j]; a[p * m + j] = t; t = b[c * m + j]; b[c * m + j] = b[p * m + j]; b[p * m + j] = t; }
      const pr = a[c * m + c], pi = b[c * m + c], d = pr * pr + pi * pi || 1e-300, ir = pr / d, ii = -pi / d;
      for (let j = 0; j < m; j++) { const xr = a[c * m + j], xi = b[c * m + j]; a[c * m + j] = xr * ir - xi * ii; b[c * m + j] = xr * ii + xi * ir; }
      for (let r = 0; r < n; r++) if (r !== c) {
        const fr = a[r * m + c], fi = b[r * m + c]; if (!fr && !fi) continue;
        for (let j = 0; j < m; j++) { const xr = a[c * m + j], xi = b[c * m + j]; a[r * m + j] -= fr * xr - fi * xi; b[r * m + j] -= fr * xi + fi * xr; }
      }
    }
    const Rr = new Float64Array(n * n), Ri = new Float64Array(n * n);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { Rr[i * n + j] = a[i * m + n + j]; Ri[i * n + j] = b[i * m + n + j]; }
    return [Rr, Ri];
  }
  function cmatvec(Ar, Ai, n, xr, xi) {
    const yr = new Float64Array(n), yi = new Float64Array(n);
    for (let i = 0; i < n; i++) { let sr = 0, si = 0; for (let j = 0; j < n; j++) { const ar = Ar[i * n + j], ai = Ai[i * n + j]; sr += ar * xr[j] - ai * xi[j]; si += ar * xi[j] + ai * xr[j]; } yr[i] = sr; yi[i] = si; }
    return [yr, yi];
  }
  // x^H y
  function cdot(xr, xi, yr, yi) { let sr = 0, si = 0; for (let i = 0; i < xr.length; i++) { sr += xr[i] * yr[i] + xi[i] * yi[i]; si += xr[i] * yi[i] - xi[i] * yr[i]; } return [sr, si]; }
  function readout(r, html) { r.innerHTML = html; }

  // slider that sets its initial label and state
  function sl(label, min, max, step, val, show, set) {
    const s = slider(label, min, max, step, val, (v, o) => { o.textContent = show(v); set(v); });
    s.out.textContent = show(val); return s;
  }
  const LAMBDA10 = C0 / 10e9;

  // ================================================================== 1. what a radar measures: echo delay, strength and Doppler
  function radarIntro(root) {
    const W = 760, H = 370;
    const st = { R: 6, rcs: 0, v: 120, t: 0 };
    const sR = sl("Target range", 1, 14, 0.1, st.R, v => fmt(v, "km"), v => { st.R = v; });
    const sS = sl("Target RCS", -20, 20, 1, st.rcs, v => v + " dBsm", v => { st.rcs = v; });
    const sV = sl("Radial velocity", -300, 300, 5, st.v, v => (v > 0 ? "+" : "") + v + " m/s", v => { st.v = v; });
    const { ctx, readout } = setup(root, W, H, [sR.row, sS.row, sV.row],
      "Top: a pulse leaves the radar, part of it is reflected by the target, and a much weaker echo returns. Bottom: the receiver trace (A-scope) records the echo at the round-trip delay 2R/c. Positive velocity means the target approaches.");
    const SC = { x: 30, y: 26, w: 700, h: 140 }, AS = { x: 70, y: 214, w: 660, h: 106 }, RMAX = 15, TMAX = 2 * RMAX * 1e3 / C0 * 1e6; // µs
    const X = r => SC.x + 70 + r / RMAX * (SC.w - 90);
    const trace = new Float32Array(660).fill(NaN);
    let lastPx = -1;
    runLoop(root, dt => {
      st.t += dt * TMAX / 3.2; if (st.t > TMAX) { st.t = 0; trace.fill(NaN); lastPx = -1; }
      draw();
    });
    function echoAmp() { return Math.min(1, 0.55 * Math.pow(10, st.rcs / 40) * Math.pow(3 / st.R, 2)); }   // amplitude ∝ sqrt(σ)/R²
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      const tau = 2 * st.R * 1e3 / C0 * 1e6, cyc = 1.2;     // µs
      // scene
      ctx.fillStyle = T.dark ? "rgba(255,255,255,.025)" : "rgba(15,44,76,.025)"; ctx.fillRect(SC.x, SC.y, SC.w, SC.h);
      const y0 = SC.y + SC.h / 2;
      // radar
      ctx.fillStyle = T.E; ctx.beginPath(); ctx.moveTo(SC.x + 40, y0 - 22); ctx.quadraticCurveTo(SC.x + 62, y0, SC.x + 40, y0 + 22); ctx.lineTo(SC.x + 34, y0 + 22); ctx.quadraticCurveTo(SC.x + 54, y0, SC.x + 34, y0 - 22); ctx.fill();
      ctx.fillRect(SC.x + 22, y0 - 3, 16, 6); label(ctx, T, "radar", SC.x + 36, y0 + 40, "center");
      // target
      const tx = X(st.R); ctx.fillStyle = T.amber; ctx.beginPath(); ctx.moveTo(tx - 12, y0); ctx.lineTo(tx + 10, y0 - 6); ctx.lineTo(tx + 10, y0 + 6); ctx.closePath(); ctx.fill();
      ctx.fillRect(tx - 2, y0 - 16, 5, 32);
      if (st.v) arrow(ctx, tx + 14, y0 + 26, tx + 14 - Math.sign(st.v) * (10 + Math.abs(st.v) / 10), y0 + 26, T.amber, 1.6);
      label(ctx, T, "target", tx, y0 - 24, "center");
      // range axis
      ctx.fillStyle = T.muted; ctx.font = "10px Inter, sans-serif"; ctx.textAlign = "center";
      for (let r = 0; r <= RMAX; r += 3) { ctx.fillRect(X(r), SC.y + SC.h - 6, 1, 6); ctx.fillText(r + " km", X(r), SC.y + SC.h - 9); }
      // pulses
      const packet = (xc, amp, dir, col, stretch) => {
        ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath();
        for (let i = -26; i <= 26; i++) { const xx = xc + i, env = Math.exp(-0.5 * (i / 11) ** 2); const yy = y0 - amp * 26 * env * Math.sin(i * 0.9 * stretch * dir); i === -26 ? ctx.moveTo(xx, yy) : ctx.lineTo(xx, yy); }
        ctx.stroke();
      };
      const t = st.t, half = tau / 2;
      if (t < half) packet(X(st.R * t / half), 1, 1, T.E, 1);
      else if (t < tau) { packet(X(st.R * (1 - (t - half) / half)), Math.max(0.12, echoAmp()), -1, T.H, 1 + st.v / 900); packet(X(Math.min(RMAX, st.R + (t - half) / half * st.R)), 0.35, 1, T.E, 1); }
      // A-scope
      ctx.fillStyle = T.panel; ctx.fillRect(AS.x, AS.y, AS.w, AS.h);
      axes(ctx, T, AS, 0, TMAX, -1, 1, "time after transmission (µs)", "", { ny: 2 });
      title(ctx, T, "Receiver output (A-scope)", AS.x, AS.y - 8);
      const px = Math.min(659, Math.floor(t / TMAX * 659)), r = rng(11 + px);
      for (let p = lastPx + 1; p <= px; p++) {
        const tt = p / 659 * TMAX; let v = 0.04 * gauss(r);
        if (tt < 1.0) v += Math.sin(tt * 30) * 0.9;
        const d = tt - tau; if (d > 0 && d < cyc) v += echoAmp() * Math.sin(d / cyc * Math.PI) * Math.sin(d * 30 * (1 + st.v / 900));
        trace[p] = v;
      }
      lastPx = px;
      ctx.strokeStyle = T.acc; ctx.lineWidth = 1.4; ctx.beginPath(); let pen = false;
      for (let p = 0; p < 660; p++) { if (!isFinite(trace[p])) { pen = false; continue; } const Y = AS.y + AS.h / 2 - trace[p] * AS.h / 2.1; pen ? ctx.lineTo(AS.x + p, Y) : ctx.moveTo(AS.x + p, Y); pen = true; }
      ctx.stroke();
      vline(ctx, AS, AS.x + tau / TMAX * AS.w, T.H, [3, 3], 1);
      label(ctx, T, "echo at 2R/c = " + fmt(tau, "µs"), AS.x + tau / TMAX * AS.w + 5, AS.y + 12, "left", T.H);
      const fd = 2 * st.v / LAMBDA10, pr = st.rcs - 40 * Math.log10(st.R);
      readout.innerHTML = `Delay <b>τ = 2R/c = ${fmt(tau, "µs")}</b> → range <b>R = cτ/2 = ${fmt(st.R, "km")}</b> · ` +
        `Doppler at 10 GHz <b>f<sub>D</sub> = 2v/λ = ${fmt(fd / 1e3, "kHz")}</b> (the carrier is 10 GHz: the shift is one part in ${fmt(10e9 / Math.max(1, Math.abs(fd)) / 1e6, "million")}) · ` +
        `echo power relative to a 1 m² target at 1 km: <b>${fmt(pr, "dB")}</b> (falls as 1/R⁴).`;
    }
    onTheme(draw);
  }

  // ================================================================== 2. the end-to-end radar chain
  function radarChain(root) {
    const W = 760, H = 470;
    const fs = 20e6, Tp = 10e-6, B = 10e6, PRF = 10e3, M = 32, Ns = 1000, t0 = 10e-6, lam = LAMBDA10;
    const L = Math.round(Tp * fs), K = 64;
    const tg = [{ R: 3.9e3, v: 30, a: 0.08 }, { R: 6.0e3, v: -48, a: 0.05 }];
    // ---- simulate once
    const r = rng(3), wr = new Float64Array(L), wi = new Float64Array(L);
    for (let n = 0; n < L; n++) { const t = n / fs - Tp / 2, ph = Math.PI * B / Tp * t * t; wr[n] = Math.cos(ph); wi[n] = Math.sin(ph); }
    const rxR = [], rxI = [], clR = [], clI = [];
    for (let m = 0; m < M; m++) {
      const xr = new Float64Array(Ns), xi = new Float64Array(Ns), cr = new Float64Array(Ns), ci = new Float64Array(Ns);
      for (const g of tg) {
        const d0 = Math.round((2 * g.R / C0 - t0) * fs), ph = -4 * Math.PI * g.R / lam + 2 * Math.PI * (2 * g.v / lam) * m / PRF;
        for (let n = 0; n < L; n++) { const k = d0 + n; if (k < 0 || k >= Ns) continue; const c = Math.cos(ph), s = Math.sin(ph); cr[k] += g.a * (wr[n] * c - wi[n] * s); ci[k] += g.a * (wr[n] * s + wi[n] * c); }
      }
      for (let k = 0; k < Ns; k++) { xr[k] = cr[k] + 0.1 * gauss(r); xi[k] = ci[k] + 0.1 * gauss(r); }
      rxR.push(xr); rxI.push(xi); clR.push(cr); clI.push(ci);
    }
    const q = v => Math.round(v * 64) / 64;      // 8-bit-ish quantiser over ±2
    const HW = new Float64Array(L).map((_, n) => hamming(n, L)), mfR = [], mfI = [];
    for (let m = 0; m < M; m++) {
      const yr = new Float64Array(Ns), yi = new Float64Array(Ns), xr = rxR[m], xi = rxI[m];
      for (let k = 0; k + L <= Ns + L - 1 && k < Ns; k++) {
        let sr = 0, si = 0;
        for (let n = 0; n < L && k + n < Ns; n++) { const w = HW[n], a = q(xr[k + n]), b = q(xi[k + n]); sr += w * (a * wr[n] + b * wi[n]); si += w * (b * wr[n] - a * wi[n]); }
        yr[k] = sr; yi[k] = si;
      }
      mfR.push(yr); mfI.push(yi);
    }
    const RD = new Float64Array(Ns * K);      // [range][doppler]
    for (let k = 0; k < Ns; k++) {
      const re = new Float64Array(M), im = new Float64Array(M);
      for (let m = 0; m < M; m++) { re[m] = mfR[m][k]; im[m] = mfI[m][k]; }
      const P = spec(re, im, K, hamming); for (let d = 0; d < K; d++) RD[k * K + d] = P[d];
    }
    // CA-CFAR along range in each Doppler bin
    const det = [], Ntr = 16, G = 4, alpha = 2 * Ntr * (Math.pow(1e-6, -1 / (2 * Ntr)) - 1);
    for (let d = 0; d < K; d++) for (let k = Ntr + G; k < Ns - Ntr - G - L; k++) {
      let s = 0; for (let j = G + 1; j <= G + Ntr; j++) s += RD[(k - j) * K + d] + RD[(k + j) * K + d];
      const v = RD[k * K + d];
      if (v > alpha * s / (2 * Ntr) && v >= RD[(k - 1) * K + d] && v >= RD[(k + 1) * K + d] && v >= RD[k * K + (d + 1) % K] && v >= RD[k * K + (d + K - 1) % K]) det.push([k, d]);
    }
    const rangeOf = k => (t0 + k / fs) * C0 / 2, velOf = d => (d - K / 2) / K * PRF * lam / 2;
    // ---- blocks
    const blocks = [
      ["Waveform generator", "waveforms"], ["Transmitter", "prf"], ["Antenna", "doa"], ["Target & channel", "eq"],
      ["Receiver (LNA)", "rx"], ["IQ demodulator", "iq"], ["ADC", "adc"], ["Pulse compression", "pc"], ["Doppler processing", "dop"], ["CFAR detector", "cfar"]];
    const BW = 136, BH = 40, top = 26, bot = 110, pos = [];
    for (let i = 0; i < 4; i++) pos.push([40 + i * 178, top]);
    for (let i = 0; i < 6; i++) pos.push([W - 30 - BW * 0 - (i + 1) * 118 + 0, bot]);
    for (let i = 4; i < 10; i++) pos[i] = [W - 22 - (i - 3) * 120 + 2, bot];
    let sel = 7, phase = 0;
    const { canvas, ctx, readout } = setup(root, W, H, [el("span", { class: "nf-hint" }, ["click a block to see the signal at that point"])],
      "A pulsed radar with a 10 µs, 10 MHz chirp, 32 pulses at 10 kHz PRF and two moving targets buried in noise. The dots show the order in which the signal flows; the panel shows the signal at the selected block.");
    canvas.classList.add("nf-click");
    const P = pointer(canvas, W, H);
    canvas.addEventListener("click", ev => { const [x, y] = P(ev); pos.forEach((p, i) => { const w = i < 4 ? BW + 4 : 104; if (x > p[0] && x < p[0] + w && y > p[1] && y < p[1] + BH) sel = i; }); draw(); });
    const PL = { x: 70, y: 204, w: 640, h: 220 };
    runLoop(root, dt => { phase = (phase + dt * 0.35) % 1; draw(); });
    function center(i) { const w = i < 4 ? BW + 4 : 104; return [pos[i][0] + w / 2, pos[i][1] + BH / 2]; }
    function drawBlocks(T) {
      ctx.lineWidth = 1.4; ctx.strokeStyle = T.line;
      const path = [];
      for (let i = 0; i < 10; i++) path.push(center(i));
      ctx.beginPath(); path.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke();
      // flowing dots
      const segs = []; let tot = 0; for (let i = 1; i < 10; i++) { const l = dist(path[i - 1], path[i]); segs.push(l); tot += l; }
      for (let k = 0; k < 6; k++) {
        let s = ((phase + k / 6) % 1) * tot, i = 0; while (i < 8 && s > segs[i]) { s -= segs[i]; i++; }
        const a = path[i], b = path[i + 1], u = s / segs[i]; ctx.fillStyle = i < 3 ? T.E : T.H;
        ctx.beginPath(); ctx.arc(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, 3.2, 0, 7); ctx.fill();
      }
      pos.forEach((p, i) => {
        const w = i < 4 ? BW + 4 : 104; roundRect(ctx, p[0], p[1], w, BH, 7);
        ctx.fillStyle = i === sel ? (T.dark ? "#1d3557" : "#dbe7fb") : (T.dark ? "#161b22" : "#ffffff"); ctx.fill();
        ctx.strokeStyle = i === sel ? T.E : T.border; ctx.lineWidth = i === sel ? 2 : 1; ctx.stroke();
        ctx.fillStyle = T.fg; ctx.font = (i === sel ? "600 " : "") + "10.5px Inter, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        const words = blocks[i][0].split(" "), l1 = words.length > 2 ? words.slice(0, 2).join(" ") : words[0], l2 = words.length > 2 ? words.slice(2).join(" ") : words.slice(1).join(" ");
        if (l2 && w < 120) { ctx.fillText(l1, p[0] + w / 2, p[1] + BH / 2 - 7); ctx.fillText(l2, p[0] + w / 2, p[1] + BH / 2 + 7); } else ctx.fillText(blocks[i][0], p[0] + w / 2, p[1] + BH / 2);
        ctx.textBaseline = "alphabetic";
      });
      label(ctx, T, "transmit", 40, 18, "left", T.E, "600 10px Inter, sans-serif"); label(ctx, T, "receive and process", W - 24, 166, "right", T.H, "600 10px Inter, sans-serif");
    }
    function trace(R, xs, ys, col, x0, x1, y0, y1) { plotLines(ctx, R, xs, [{ y: ys, c: col, w: 1.2 }], x0, x1, y0, y1); }
    function draw() {
      const T = theme(); frame(ctx, T, W, H); drawBlocks(T);
      ctx.fillStyle = T.panel; ctx.fillRect(PL.x, PL.y, PL.w, PL.h);
      const key = blocks[sel][1]; let info = "";
      if (key === "waveforms") {
        const xs = [], a = [], b = []; for (let n = 0; n < L; n++) { xs.push(n / fs * 1e6); a.push(wr[n]); b.push(wi[n]); }
        axes(ctx, T, PL, 0, 10, -1.3, 1.3, "time (µs)", "amplitude"); trace(PL, xs, a, T.E, 0, 10, -1.3, 1.3); trace(PL, xs, b, T.H, 0, 10, -1.3, 1.3);
        legend(ctx, T, PL.x + PL.w - 120, PL.y + 16, [[T.E, "I (real)", "line"], [T.H, "Q (imag)", "line"]]);
        title(ctx, T, "Baseband chirp: the frequency sweeps 10 MHz in 10 µs", PL.x, PL.y - 8);
        info = "The waveform generator makes a <b>linear-FM chirp</b>: a long pulse (energy) with a wide bandwidth (resolution). See <a href='../radar-waveforms-prf/'>Waveforms and PRF</a> and <a href='../pulse-compression/'>Pulse Compression</a>.";
      } else if (key === "prf") {
        const xs = [], y = []; for (let i = 0; i < 1500; i++) { const t = i / 1500 * 300e-6; xs.push(t * 1e6); const tm = t % 100e-6; y.push(tm < Tp ? Math.sin(2 * Math.PI * 0.6e6 * tm + Math.PI * 2e11 * tm * tm) : 0); }
        axes(ctx, T, PL, 0, 300, -1.3, 1.3, "time (µs)", "transmitted RF (illustrative)"); trace(PL, xs, y, T.E, 0, 300, -1.3, 1.3);
        title(ctx, T, "Pulse train: 10 µs pulses every 100 µs (PRF 10 kHz, duty cycle 10%)", PL.x, PL.y - 8);
        info = "The transmitter amplifies the chirp to high peak power and sends it as a <b>pulse train</b>. The receiver listens between pulses. The PRF sets the unambiguous range (15 km) and velocity (±75 m/s): see <a href='../radar-waveforms-prf/'>Waveforms and PRF</a>.";
      } else if (key === "doa") {
        const xs = [], y = []; for (let i = 0; i <= 360; i++) { const th = (i / 2 - 90) * Math.PI / 180, ps = Math.PI * (Math.sin(th) - Math.sin(10 * Math.PI / 180)); let re = 0, im = 0; for (let n = 0; n < 16; n++) { re += Math.cos(n * ps); im += Math.sin(n * ps); } xs.push(i / 2 - 90); y.push(db((re * re + im * im) / 256)); }
        axes(ctx, T, PL, -90, 90, -40, 0, "angle (°)", "array gain (dB)"); trace(PL, xs, y, T.E, -90, 90, -40, 0);
        title(ctx, T, "16-element array steered to 10°", PL.x, PL.y - 8);
        info = "The antenna concentrates power in one direction and, on receive, its elements give the <b>angle</b> of the echo. See <a href='../angle-estimation/'>Angle Estimation</a>.";
      } else if (key === "eq") {
        const xs = [], a = []; for (let k = 0; k < Ns; k++) { xs.push(rangeOf(k) / 1e3); a.push(cabs(clR[0][k], clI[0][k])); }
        axes(ctx, T, PL, rangeOf(0) / 1e3, rangeOf(Ns - 1) / 1e3, 0, 0.08, "range c·t/2 (km)", "echo amplitude"); trace(PL, xs, a, T.amber, rangeOf(0) / 1e3, rangeOf(Ns - 1) / 1e3, 0, 0.08);
        title(ctx, T, "Echoes before noise: two delayed, very weak copies of the pulse", PL.x, PL.y - 8);
        info = "The channel delays each echo by 2R/c, shifts its phase pulse to pulse (Doppler) and attenuates it as 1/R⁴. Here each echo sample is 5–9 dB weaker than the receiver noise. See <a href='../radar-range-equation/'>The Radar Range Equation</a>.";
      } else if (key === "rx") {
        const xs = [], a = []; for (let k = 0; k < Ns; k++) { xs.push(rangeOf(k) / 1e3); a.push(rxR[0][k]); }
        axes(ctx, T, PL, rangeOf(0) / 1e3, rangeOf(Ns - 1) / 1e3, -0.4, 0.4, "range (km)", "received (one pulse)"); trace(PL, xs, a, T.line, rangeOf(0) / 1e3, rangeOf(Ns - 1) / 1e3, -0.4, 0.4);
        title(ctx, T, "After the low-noise amplifier: the echoes are invisible in noise", PL.x, PL.y - 8);
        info = "The LNA amplifies everything, echo and noise alike, while adding as little noise as possible (noise figure). Nothing can be seen yet: detection needs <b>integration</b> gain.";
      } else if (key === "iq") {
        const xs = [], a = [], b = []; for (let k = 300; k < 420; k++) { xs.push(k); a.push(rxR[0][k]); b.push(rxI[0][k]); }
        axes(ctx, T, PL, 300, 420, -0.4, 0.4, "sample index", "I and Q"); trace(PL, xs, a, T.E, 300, 420, -0.4, 0.4); trace(PL, xs, b, T.H, 300, 420, -0.4, 0.4);
        legend(ctx, T, PL.x + PL.w - 120, PL.y + 16, [[T.E, "I", "line"], [T.H, "Q", "line"]]);
        title(ctx, T, "Two baseband channels, in phase (I) and in quadrature (Q)", PL.x, PL.y - 8);
        info = "Mixing with the local oscillator and its 90° copy gives a <b>complex</b> baseband signal. Its phase carries range and Doppler; I and Q together tell approaching from receding. See <a href='../iq-demodulation/'>The Receiver and IQ Demodulation</a>.";
      } else if (key === "adc") {
        axes(ctx, T, PL, 300, 340, -0.4, 0.4, "sample index (20 MS/s)", "quantised I");
        ctx.strokeStyle = T.E; ctx.fillStyle = T.E; const y0 = mapY(PL, 0, -0.4, 0.4);
        for (let k = 300; k <= 340; k++) { const X = mapX(PL, k, 300, 340), Y = mapY(PL, q(rxR[0][k]), -0.4, 0.4); ctx.beginPath(); ctx.moveTo(X, y0); ctx.lineTo(X, Y); ctx.stroke(); ctx.beginPath(); ctx.arc(X, Y, 2.5, 0, 7); ctx.fill(); }
        title(ctx, T, "Sampled and quantised: each sample is one range bin (7.5 m)", PL.x, PL.y - 8);
        info = "The ADC samples I and Q at 20 MS/s, at least the signal bandwidth (10 MHz): one sample every 7.5 m of range. Samples are stored by range (fast time) and by pulse (slow time): the <a href='../../imaging/radar-data-cube/'>data cube</a>.";
      } else if (key === "pc") {
        const xs = [], a = []; let mx = 0; for (let k = 0; k < Ns - L; k++) mx = Math.max(mx, cabs(mfR[0][k], mfI[0][k]));
        for (let k = 0; k < Ns - L; k++) { xs.push(rangeOf(k) / 1e3); a.push(20 * Math.log10(cabs(mfR[0][k], mfI[0][k]) / mx + 1e-9)); }
        const x1 = rangeOf(Ns - L) / 1e3; axes(ctx, T, PL, rangeOf(0) / 1e3, x1, -40, 0, "range (km)", "matched-filter output (dB)"); trace(PL, xs, a, T.acc, rangeOf(0) / 1e3, x1, -40, 0);
        tg.forEach(g => vline(ctx, PL, mapX(PL, g.R / 1e3, rangeOf(0) / 1e3, x1), T.amber, [3, 3], 1));
        title(ctx, T, "Matched filter, one pulse: the targets rise above the noise", PL.x, PL.y - 8);
        info = "Correlating with the transmitted chirp compresses each echo, 1.5 km long, into a peak about 15 m wide and adds about 10·log(200 samples) ≈ <b>23 dB</b> of SNR. Orange lines: true ranges. See <a href='../pulse-compression/'>Pulse Compression</a>.";
      } else {
        const r0 = 0, r1 = Ns - L, ny = 180, img = new Float64Array(ny * K);
        for (let j = 0; j < ny; j++) for (let d = 0; d < K; d++) { let m = 0; for (let k = Math.floor(r0 + (r1 - r0) * (ny - 1 - j) / ny); k < Math.floor(r0 + (r1 - r0) * (ny - j) / ny); k++) m = Math.max(m, RD[k * K + d]); img[j * K + d] = Math.sqrt(m); }
        const R2 = { x: PL.x + 150, y: PL.y, w: 340, h: PL.h };
        heat(ctx, img, K, ny, R2, -40);
        const dv = velOf(1) - velOf(0), v0 = velOf(0) - dv / 2, v1 = velOf(K) - dv / 2, y0 = rangeOf(r0) / 1e3, y1 = rangeOf(r1) / 1e3;
        axes(ctx, T, R2, v0, v1, y0, y1, "radial velocity (m/s)", "range (km)");
        colorbar(ctx, T, R2.x + R2.w + 14, R2.y + 12, 90, -40);
        if (key === "cfar") {
          det.forEach(([k, d]) => { const X = mapX(R2, velOf(d), v0, v1), Y = mapY(R2, rangeOf(k) / 1e3, y0, y1); ctx.strokeStyle = "#ff3b30"; ctx.lineWidth = 2; ctx.strokeRect(X - 7, Y - 7, 14, 14); });
          title(ctx, T, "CFAR detections (red squares)", R2.x, R2.y - 8);
          info = `The CFAR detector compares each cell with the noise around it and declares <b>${det.length}</b> detection${det.length === 1 ? "" : "s"}: ` + det.map(([k, d]) => `${fmt(rangeOf(k) / 1e3, "km")}, ${fmt(velOf(d), "m/s")}`).join("; ") +
            ` (truth: 3.9 km, +30 m/s; 6.0 km, −48 m/s). See <a href='../cfar-detection/'>CFAR Detection</a>.`;
        } else {
          title(ctx, T, "Range–Doppler map after FFT over 32 pulses", R2.x, R2.y - 8);
          info = "An FFT across the 32 pulses in every range bin separates echoes by velocity and adds another 10·log(32) = <b>15 dB</b>: both targets now stand out clearly. See <a href='../doppler-processing/'>Doppler Processing</a>.";
        }
      }
      readout.innerHTML = `<b>${blocks[sel][0]}.</b> ` + info;
    }
    onTheme(draw);
  }

  // ================================================================== 3. radar range equation
  function radarEq(root) {
    const W = 760, H = 360;
    const st = { Pt: 40, G: 33, f: 10, rcs: 0, B: 1, NF: 4, M: 32 };
    const s1 = sl("Peak power", 0, 60, 1, st.Pt, v => fmt(Math.pow(10, v / 10) >= 1000 ? Math.pow(10, v / 10) / 1000 : Math.pow(10, v / 10), Math.pow(10, v / 10) >= 1000 ? "kW" : "W"), v => { st.Pt = v; draw(); });
    const s2 = sl("Antenna gain", 10, 45, 1, st.G, v => v + " dBi", v => { st.G = v; draw(); });
    const s3 = sl("Frequency", 1, 77, 1, st.f, v => v + " GHz", v => { st.f = v; draw(); });
    const s4 = sl("Target RCS", -30, 30, 1, st.rcs, v => v + " dBsm", v => { st.rcs = v; draw(); });
    const s5 = sl("Bandwidth", -1, 3, 0.1, 0, v => fmt(Math.pow(10, v), "MHz"), v => { st.B = Math.pow(10, v); draw(); });
    const s6 = sl("Pulses integrated", 0, 10, 1, 5, v => String(1 << v), v => { st.M = 1 << v; draw(); });
    const { ctx, readout } = setup(root, W, H, [s1.row, s2.row, s3.row, s4.row, s5.row, s6.row],
      "Single-pulse SNR (dashed) and SNR after coherent integration of M pulses (solid) against range, with the 13 dB needed for 90% detection at a false-alarm probability of 10⁻⁶ (non-fluctuating target). Noise figure 4 dB, losses 6 dB, the same antenna for transmit and receive.");
    const PL = { x: 70, y: 22, w: 660, h: 260 }, lx0 = 0, lx1 = 3, y0 = -30, y1 = 90, THR = 13.2;
    function snr1(R) {
      const lam = C0 / (st.f * 1e9);
      return st.Pt + 2 * st.G + 20 * Math.log10(lam) + st.rcs - 30 * Math.log10(4 * Math.PI) - 40 * Math.log10(R) - 10 * Math.log10(1.38e-23 * 290) - 10 * Math.log10(st.B * 1e6) - st.NF - 6;
    }
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      ctx.fillStyle = T.panel; ctx.fillRect(PL.x, PL.y, PL.w, PL.h);
      axes(ctx, T, PL, lx0, lx1, y0, y1, "", "SNR (dB)", { fx: () => "", fy: v => String(v) });
      ctx.fillStyle = T.muted; ctx.font = "10px Inter, sans-serif"; ctx.textAlign = "center";
      [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].forEach(v => { const X = mapX(PL, Math.log10(v), lx0, lx1); ctx.fillRect(X, PL.y + PL.h, 1, 3); ctx.fillText(v >= 1000 ? "1000" : String(v), X, PL.y + PL.h + 14); });
      label(ctx, T, "range (km), log scale", PL.x + PL.w / 2, PL.y + PL.h + 32, "center");
      const xs = [], a = [], b = []; for (let i = 0; i <= 300; i++) { const lx = lx0 + (lx1 - lx0) * i / 300, R = Math.pow(10, lx) * 1e3; xs.push(lx); a.push(snr1(R)); b.push(snr1(R) + 10 * Math.log10(st.M)); }
      hline(ctx, PL, mapY(PL, THR, y0, y1), T.H, [5, 4], 1.3); label(ctx, T, "detection threshold 13 dB", PL.x + 6, mapY(PL, THR, y0, y1) - 5, "left", T.H);
      plotLines(ctx, PL, xs, [{ y: a, c: T.E, w: 1.5, dash: [5, 4] }, { y: b, c: T.E, w: 2.2 }], lx0, lx1, y0, y1);
      const rmax = g => Math.pow(10, (snr1(1e3) + g - THR) / 40);   // km
      const r1 = rmax(0), rM = rmax(10 * Math.log10(st.M));
      [[r1, T.muted], [rM, T.acc]].forEach(([rr, c]) => { if (rr > 1 && rr < 1000) { const X = mapX(PL, Math.log10(rr), lx0, lx1); vline(ctx, PL, X, c, [2, 3], 1.2); } });
      legend(ctx, T, PL.x + PL.w - 190, PL.y + 18, [[T.E, "one pulse", "line"], [T.E, `${st.M} pulses integrated`, "line"]]);
      readout.innerHTML = `Maximum detection range: <b>${fmt(r1, "km")}</b> with one pulse, <b>${fmt(rM, "km")}</b> integrating ${st.M} pulses ` +
        `(×${fmt(Math.pow(st.M, 0.25))}: SNR grows as M but range only as M<sup>1/4</sup>). Doubling the range costs <b>12 dB</b>. ` +
        `Wider bandwidth lets in more noise: ${fmt(st.B, "MHz")} gives a range resolution of ${fmt(C0 / 2 / (st.B * 1e6), "m")}.`;
    }
    onTheme(draw); draw();
  }

  // ================================================================== 4. PRF: range and Doppler ambiguity
  function prfDemo(root) {
    const W = 760, H = 380;
    const st = { lp: 1, R: 40, v: 150 };
    const s1 = sl("PRF", 0, 2.3, 0.01, st.lp, v => fmt(Math.pow(10, v), "kHz"), v => { st.lp = v; draw(); });
    const s2 = sl("Target range", 1, 150, 1, st.R, v => v + " km", v => { st.R = v; draw(); });
    const s3 = sl("Target velocity", -1000, 1000, 10, st.v, v => (v > 0 ? "+" : "") + v + " m/s", v => { st.v = v; draw(); });
    const { ctx, readout } = setup(root, W, H, [s1.row, s2.row, s3.row],
      "Top: three pulse repetition intervals. The echo of each pulse (orange) arrives 2R/c later; if that is longer than one interval it lands after the next pulse and the radar reads a short range. Bottom: velocity measured from pulse-to-pulse phase is only known modulo λ·PRF/2. Carrier 10 GHz.");
    const TL = { x: 30, y: 30, w: 700, h: 110 }, VL = { x: 70, y: 220, w: 620, h: 70 };
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      const prf = Math.pow(10, st.lp) * 1e3, Tr = 1 / prf, tau = 2 * st.R * 1e3 / C0, Rua = C0 / 2 / prf / 1e3, vua = LAMBDA10 * prf / 4;
      title(ctx, T, "Time line (three PRIs)", TL.x, TL.y - 10);
      ctx.fillStyle = T.panel; ctx.fillRect(TL.x, TL.y, TL.w, TL.h);
      const X = t => TL.x + t / (3 * Tr) * TL.w, yb = TL.y + TL.h - 22;
      ctx.strokeStyle = T.line; ctx.beginPath(); ctx.moveTo(TL.x, yb); ctx.lineTo(TL.x + TL.w, yb); ctx.stroke();
      for (let p = 0; p < 3; p++) {
        ctx.fillStyle = T.E; ctx.fillRect(X(p * Tr), yb - 50, 6, 50); label(ctx, T, "pulse " + (p + 1), X(p * Tr) + 9, yb - 40, "left", T.E);
        vline(ctx, TL, X(p * Tr), T.grid, [2, 3], 1);
      }
      // echoes of all pulses (including earlier ones) falling inside the window
      for (let p = -Math.ceil(tau / Tr) - 1; p < 3; p++) { const ta = p * Tr + tau; if (ta >= 0 && ta < 3 * Tr) { ctx.fillStyle = T.amber; ctx.fillRect(X(ta), yb - 24, 5, 24); } }
      if (tau < 3 * Tr) { const xa = X(0) + 3, xb = X(tau) + 2; ctx.strokeStyle = T.amber; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(xa, yb - 56); ctx.quadraticCurveTo((xa + xb) / 2, yb - 90, xb, yb - 26); ctx.stroke(); ctx.setLineDash([]); label(ctx, T, "echo of pulse 1", (xa + xb) / 2, yb - 76, "center", T.amber); }
      label(ctx, T, "PRI = " + fmt(Tr * 1e6, "µs") + " (listening window " + fmt(Rua, "km") + " of range)", TL.x + 6, TL.y + TL.h - 6, "left", T.muted);
      // velocity axis
      title(ctx, T, "Velocity axis", VL.x, VL.y - 14);
      const v0 = -1000, v1 = 1000;
      ctx.fillStyle = T.panel; ctx.fillRect(VL.x, VL.y, VL.w, VL.h);
      const vx = v => mapX(VL, v, v0, v1);
      ctx.fillStyle = T.dark ? "rgba(61,214,198,.18)" : "rgba(15,157,148,.15)"; ctx.fillRect(vx(Math.max(v0, -vua)), VL.y, vx(Math.min(v1, vua)) - vx(Math.max(v0, -vua)), VL.h);
      axes(ctx, T, VL, v0, v1, 0, 1, "radial velocity (m/s)", "", { ny: 1, fy: () => "" });
      const vapp = ((st.v + vua) % (2 * vua) + 2 * vua) % (2 * vua) - vua, Rapp = (st.R % Rua);
      ctx.fillStyle = T.amber; ctx.beginPath(); ctx.arc(vx(st.v), VL.y + VL.h / 2 - 10, 6, 0, 7); ctx.fill(); label(ctx, T, "true", vx(st.v), VL.y + VL.h / 2 - 20, "center", T.amber);
      ctx.strokeStyle = T.H; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(vx(vapp), VL.y + VL.h / 2 + 12, 6, 0, 7); ctx.stroke(); label(ctx, T, "measured", vx(vapp), VL.y + VL.h / 2 + 32, "center", T.H);
      label(ctx, T, "unambiguous interval ±λ·PRF/4", vx(0), VL.y + 12, "center", T.acc);
      const ra = st.R > Rua, va = Math.abs(st.v) > vua;
      const regime = prf < 4e3 ? "low PRF" : prf < 40e3 ? "medium PRF" : "high PRF";
      readout.innerHTML = `Unambiguous range c/(2·PRF) = <b>${fmt(Rua, "km")}</b> · unambiguous velocity ±λ·PRF/4 = <b>±${fmt(vua, "m/s")}</b> · ` +
        `measured range <b>${fmt(Rapp, "km")}</b> ${ra ? "(<b>ambiguous</b>: true " + st.R + " km)" : "(correct)"} · measured velocity <b>${fmt(vapp, "m/s")}</b> ${va ? "(<b>aliased</b>)" : "(correct)"} · ` +
        `this is a <b>${regime}</b> setting. Their product is fixed: R<sub>ua</sub>·v<sub>ua</sub> = cλ/8, so no PRF makes both large.`;
    }
    onTheme(draw); draw();
  }

  // ================================================================== 5. IQ demodulation
  function iqDemo(root) {
    const W = 760, H = 360;
    const st = { fd: 0.08, real: false, t: 0 };
    const s1 = sl("Doppler (cycles per pulse)", -0.45, 0.45, 0.01, st.fd, v => (v > 0 ? "+" : "") + v.toFixed(2), v => { st.fd = v; });
    const s2 = selectCtrl("Receiver", [["iq", "complex (I and Q)"], ["re", "real only (I channel)"]], v => { st.real = v === "re"; });
    const { ctx, readout } = setup(root, W, H, [s1.row, s2.row],
      "One range bin seen pulse after pulse. Left: the complex sample I + jQ rotates by 2π·f_D·T each pulse, counter-clockwise for an approaching target. Right: I and Q over time, and the spectrum over 64 pulses. With only the I channel, +f_D and −f_D look identical.");
    const CP = { x: 40, y: 40, w: 250, h: 250 }, TP = { x: 360, y: 30, w: 370, h: 120 }, SP = { x: 360, y: 200, w: 370, h: 100 };
    const hist = [];
    let acc = 0;
    runLoop(root, dt => { acc += dt * 8; while (acc >= 1) { acc -= 1; st.t++; hist.push(st.t); if (hist.length > 64) hist.shift(); } draw(acc); });
    function draw(frac) {
      const T = theme(); frame(ctx, T, W, H);
      const ph = n => 2 * Math.PI * st.fd * n + 0.7;
      // complex plane
      ctx.fillStyle = T.panel; ctx.fillRect(CP.x, CP.y, CP.w, CP.h);
      const cx = CP.x + CP.w / 2, cy = CP.y + CP.h / 2, rad = 100;
      ctx.strokeStyle = T.grid; ctx.beginPath(); ctx.moveTo(CP.x, cy); ctx.lineTo(CP.x + CP.w, cy); ctx.moveTo(cx, CP.y); ctx.lineTo(cx, CP.y + CP.h); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, rad, 0, 7); ctx.stroke();
      label(ctx, T, "I", CP.x + CP.w - 10, cy - 6, "left", T.muted); label(ctx, T, "Q", cx + 6, CP.y + 12, "left", T.muted);
      title(ctx, T, st.real ? "Real receiver: only the projection on I" : "Complex sample I + jQ", CP.x, CP.y - 10);
      const n = st.t + (frac || 0);
      hist.forEach((k, i) => { const a = ph(k), al = (i + 1) / hist.length; ctx.fillStyle = `rgba(${T.dark ? "124,180,255" : "29,78,216"},${0.15 + 0.6 * al})`; ctx.beginPath(); ctx.arc(cx + rad * Math.cos(a), cy - (st.real ? 0 : rad * Math.sin(a)), 3, 0, 7); ctx.fill(); });
      const a = ph(n);
      if (st.real) { arrow(ctx, cx, cy, cx + rad * Math.cos(a), cy, T.E, 2.4); ctx.strokeStyle = T.grid; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.arc(cx, cy, rad, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
      else arrow(ctx, cx, cy, cx + rad * Math.cos(a), cy - rad * Math.sin(a), T.E, 2.4);
      // time traces
      ctx.fillStyle = T.panel; ctx.fillRect(TP.x, TP.y, TP.w, TP.h);
      axes(ctx, T, TP, -32, 0, -1.2, 1.2, "pulses (most recent at right)", "", { ny: 2 });
      const xs = [], I = [], Q = []; for (let k = -32; k <= 0; k += 0.25) { xs.push(k); I.push(Math.cos(ph(n + k))); Q.push(st.real ? NaN : Math.sin(ph(n + k))); }
      plotLines(ctx, TP, xs, [{ y: I, c: T.E, w: 1.6 }, { y: Q, c: T.H, w: 1.6 }], -32, 0, -1.2, 1.2);
      legend(ctx, T, TP.x + TP.w - 70, TP.y + 15, st.real ? [[T.E, "I", "line"]] : [[T.E, "I", "line"], [T.H, "Q", "line"]]);
      // spectrum over 64 pulses
      const re = new Float64Array(64), im = new Float64Array(64), r = rng(5);
      for (let k = 0; k < 64; k++) { re[k] = Math.cos(ph(k)) + 0.05 * gauss(r); im[k] = st.real ? 0.05 * gauss(r) : Math.sin(ph(k)) + 0.05 * gauss(r); }
      const P = spec(re, im, 256, hann); let mx = 0; P.forEach(v => mx = Math.max(mx, v));
      const fx = [], fy = []; for (let k = 0; k < 256; k++) { fx.push((k - 128) / 256); fy.push(db(P[k] / mx)); }
      ctx.fillStyle = T.panel; ctx.fillRect(SP.x, SP.y, SP.w, SP.h);
      axes(ctx, T, SP, -0.5, 0.5, -40, 0, "Doppler (cycles per pulse)", "dB", { ny: 2 });
      plotLines(ctx, SP, fx, [{ y: fy, c: T.acc, w: 1.6 }], -0.5, 0.5, -40, 0);
      vline(ctx, SP, mapX(SP, st.fd, -0.5, 0.5), T.amber, [3, 3], 1);
      title(ctx, T, "Spectrum of 64 pulses", SP.x, SP.y - 8);
      const v = st.fd * 10e3 * LAMBDA10 / 2;
      readout.innerHTML = `Phase advance per pulse <b>${fmt(st.fd * 360, "°")}</b>; at 10 GHz and 10 kHz PRF this is a radial velocity of <b>${fmt(v, "m/s")}</b> ` +
        (st.real ? `· with one channel the spectrum has <b>two mirror peaks</b> at ±${st.fd.toFixed(2)}: approaching and receding cannot be told apart.` :
          `· with I and Q there is <b>one peak</b>, on the ${st.fd >= 0 ? "positive (approaching)" : "negative (receding)"} side.`);
    }
    onTheme(() => draw(0));
  }

  // ================================================================== 6. pulse compression
  function pulseComp(root) {
    const W = 760, H = 400, fs = 60e6;
    const st = { wf: "lfm", tau: 10, B: 10, sep: 40, win: true, snr: -5 };
    const s0 = selectCtrl("Waveform", [["lfm", "linear FM chirp"], ["rect", "plain rectangular pulse"]], v => { st.wf = v; upd(); });
    const s1 = sl("Pulse width", 1, 20, 0.5, st.tau, v => fmt(v, "µs"), v => { st.tau = v; upd(); });
    const s2 = sl("Chirp bandwidth", 1, 25, 0.5, st.B, v => fmt(v, "MHz"), v => { st.B = v; upd(); });
    const s3 = sl("Target separation", 3, 300, 1, st.sep, v => v + " m", v => { st.sep = v; upd(); });
    const s4 = sl("SNR per sample", -20, 20, 1, st.snr, v => v + " dB", v => { st.snr = v; upd(); });
    const s5 = selectCtrl("Range window", [["ham", "Hamming (low sidelobes)"], ["none", "none (sharpest peak)"]], v => { st.win = v === "ham"; upd(); });
    const upd = throttled(draw);
    const { ctx, readout } = setup(root, W, H, [s0.row, s1.row, s2.row, s3.row, s4.row, s5.row],
      "Two equal targets, the first at 1.5 km. Top: the received echoes (magnitude) overlap in time because each lasts the whole pulse. Bottom: the matched-filter output, zoomed around the targets (orange lines mark the true ranges).");
    const P1 = { x: 70, y: 28, w: 660, h: 120 }, P2 = { x: 70, y: 196, w: 660, h: 140 };
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      const L = Math.round(st.tau * 1e-6 * fs), Bw = st.wf === "lfm" ? st.B * 1e6 : 0, tau = st.tau * 1e-6;
      const wr = new Float64Array(L), wi = new Float64Array(L);
      for (let n = 0; n < L; n++) { const t = n / fs - tau / 2, ph = Math.PI * Bw / tau * t * t; wr[n] = Math.cos(ph); wi[n] = Math.sin(ph); }
      const Rmin = 1.0e3, Ns = Math.round(((1.5e3 + st.sep + 3.2e3) - Rmin) * 2 / C0 * fs), rOf = k => Rmin + k / fs * C0 / 2;
      const xr = new Float64Array(Ns), xi = new Float64Array(Ns), r = rng(9), sg = Math.pow(10, -st.snr / 20) / Math.SQRT2;
      [1.5e3, 1.5e3 + st.sep].forEach((R, i) => { const d = Math.round((R - Rmin) * 2 / C0 * fs), ph = i ? 1.3 : 0.2; for (let n = 0; n < L; n++) { const k = d + n; if (k >= Ns) break; xr[k] += wr[n] * Math.cos(ph) - wi[n] * Math.sin(ph); xi[k] += wr[n] * Math.sin(ph) + wi[n] * Math.cos(ph); } });
      const nr = new Float64Array(Ns), ni = new Float64Array(Ns); for (let k = 0; k < Ns; k++) { nr[k] = xr[k] + sg * gauss(r); ni[k] = xi[k] + sg * gauss(r); }
      // matched filter over the zoom window only
      const zc = 1.5e3 + st.sep / 2, zw = Math.max(150, st.sep * 2.2 + 3 * Math.max(C0 / 2 / Math.max(Bw, 1 / tau), 15)), z0 = zc - zw / 2, z1 = zc + zw / 2;
      const k0 = Math.max(0, Math.floor((z0 - Rmin) * 2 / C0 * fs)), k1 = Math.min(Ns - 1, Math.ceil((z1 - Rmin) * 2 / C0 * fs));
      const xs = [], yc = [], yn = []; let mx = 0; const win = n => st.win ? hamming(n, L) : 1;
      const out = (ar, ai, k) => { let sr = 0, si = 0; for (let n = 0; n < L && k + n < Ns; n++) { const w = win(n); sr += w * (ar[k + n] * wr[n] + ai[k + n] * wi[n]); si += w * (ai[k + n] * wr[n] - ar[k + n] * wi[n]); } return Math.hypot(sr, si); };
      const step = Math.max(1, Math.floor((k1 - k0) / 700));
      for (let k = k0; k <= k1; k += step) { xs.push(rOf(k)); const c = out(xr, xi, k), n = out(nr, ni, k); yc.push(c); yn.push(n); mx = Math.max(mx, c); }
      // raw
      ctx.fillStyle = T.panel; ctx.fillRect(P1.x, P1.y, P1.w, P1.h);
      const rx = [], ry = [], rc = []; const st1 = Math.max(1, Math.floor(Ns / 900));
      for (let k = 0; k < Ns; k += st1) { rx.push(rOf(k) / 1e3); ry.push(Math.hypot(nr[k], ni[k])); rc.push(Math.hypot(xr[k], xi[k])); }
      const ymx = Math.max(2.5, 3 * sg + 2);
      axes(ctx, T, P1, Rmin / 1e3, rOf(Ns) / 1e3, 0, ymx, "range of the echo's leading edge (km)", "|received|", { ny: 2 });
      plotLines(ctx, P1, rx, [{ y: ry, c: T.line, w: 1 }, { y: rc, c: T.E, w: 1.6 }], Rmin / 1e3, rOf(Ns) / 1e3, 0, ymx);
      title(ctx, T, "Received signal (blue: noise-free, grey: with noise)", P1.x, P1.y - 8);
      // compressed
      ctx.fillStyle = T.panel; ctx.fillRect(P2.x, P2.y, P2.w, P2.h);
      axes(ctx, T, P2, z0, z1, -50, 0, "range (m)", "output (dB)", { ny: 5 });
      plotLines(ctx, P2, xs, [{ y: yn.map(v => 20 * Math.log10(v / mx + 1e-9)), c: T.line, w: 1 }, { y: yc.map(v => 20 * Math.log10(v / mx + 1e-9)), c: T.acc, w: 2 }], z0, z1, -50, 0);
      [1.5e3, 1.5e3 + st.sep].forEach(R => vline(ctx, P2, mapX(P2, R, z0, z1), T.amber, [3, 3], 1));
      title(ctx, T, "After the matched filter (green: noise-free, grey: with noise)", P2.x, P2.y - 8);
      // resolution check: dip between the peaks
      const res = st.wf === "lfm" ? C0 / 2 / Bw * (st.win ? 1.3 : 0.89) : C0 * tau / 2;
      const i1 = xs.findIndex(x => x >= 1.5e3), i2 = xs.findIndex(x => x >= 1.5e3 + st.sep);
      let dip = Infinity; for (let i = i1; i <= i2 && i >= 0; i++) dip = Math.min(dip, yc[i]);
      const p1 = yc[i1] || 1, p2 = yc[i2] || 1, resolved = st.sep > 1 && dip < 0.7 * Math.min(p1, p2);
      // peak sidelobe (single target estimate from the compressed pulse shape)
      const gain = 10 * Math.log10(L * (st.win ? 0.73 : 1));
      readout.innerHTML = `Range resolution <b>${st.wf === "lfm" ? "c/(2B)" : "cτ/2"} = ${fmt(st.wf === "lfm" ? C0 / 2 / Bw : C0 * tau / 2, "m")}</b>${st.win && st.wf === "lfm" ? " (about 30% wider with the window)" : ""} · ` +
        `compression ratio <b>Bτ = ${st.wf === "lfm" ? fmt(Bw * tau) : "1"}</b> · the two targets are <b>${resolved ? "resolved" : "not resolved"}</b> · ` +
        `SNR gain of the matched filter ≈ <b>${fmt(gain, "dB")}</b> (the energy of ${L} samples is added coherently)` + (st.wf === "rect" ? " — the same gain as a chirp of the same length, but with far coarser resolution." : ".");
    }
    onTheme(draw); draw();
  }

  // ================================================================== 7. Doppler processing and the range-Doppler map
  function rdMap(root) {
    const W = 760, H = 400, NR = 64, lam = LAMBDA10;
    const st = { M: 32, prf: 4, vA: 14, win: true };
    const s1 = sl("Pulses per CPI", 3, 7, 1, 5, v => String(1 << v), v => { st.M = 1 << v; upd(); });
    const s2 = sl("PRF", 1, 10, 0.5, st.prf, v => fmt(v, "kHz"), v => { st.prf = v; upd(); });
    const s3 = sl("Velocity of target A", -60, 60, 0.5, st.vA, v => (v > 0 ? "+" : "") + v + " m/s", v => { st.vA = v; upd(); });
    const s4 = selectCtrl("Doppler window", [["ham", "Hamming"], ["none", "none"]], v => { st.win = v === "ham"; upd(); });
    const upd = throttled(draw);
    const { ctx, readout } = setup(root, W, H, [s1.row, s2.row, s3.row, s4.row],
      "Target A shares its range bin with target B (+10 m/s); target C is further out (−20 m/s). An FFT across the pulses of every range bin gives the range–Doppler map; white rings mark the true velocities, folded into the unambiguous interval.");
    const PM = { x: 80, y: 24, w: 380, h: 320 }, PS = { x: 520, y: 24, w: 210, h: 320 };
    const tg = () => [{ r: 24, v: st.vA, a: 1 }, { r: 24, v: 10, a: 0.7 }, { r: 44, v: -20, a: 0.5 }];
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      const M = st.M, prf = st.prf * 1e3, K = Math.max(128, M), r = rng(4), vua = lam * prf / 4;
      const img = new Float64Array(NR * K), cut = new Float64Array(K);
      for (let rb = 0; rb < NR; rb++) {
        const re = new Float64Array(M), im = new Float64Array(M);
        for (let m = 0; m < M; m++) {
          re[m] = 0.05 * gauss(r); im[m] = 0.05 * gauss(r);
          for (const g of tg()) { const a = g.a * sinc((rb - g.r) * 0.9), ph = 2 * Math.PI * (2 * g.v / lam) * m / prf + g.r; re[m] += a * Math.cos(ph); im[m] += a * Math.sin(ph); }
        }
        const P = spec(re, im, K, st.win ? hamming : null);
        for (let k = 0; k < K; k++) img[(NR - 1 - rb) * K + k] = Math.sqrt(P[k]);
        if (rb === 24) for (let k = 0; k < K; k++) cut[k] = P[k];
      }
      const dv = 2 * vua / K, v0 = -vua - dv / 2, v1 = vua - dv / 2;
      heat(ctx, img, K, NR, PM, -50);
      axes(ctx, T, PM, v0, v1, 0, NR * 7.5, "radial velocity (m/s)", "range offset (m)");
      title(ctx, T, "Range–Doppler map (" + M + " pulses)", PM.x, PM.y - 8);
      const fold = v => ((v + vua) % (2 * vua) + 2 * vua) % (2 * vua) - vua;
      tg().forEach((g, i) => { const X = mapX(PM, fold(g.v), v0, v1), Y = mapY(PM, (g.r + 0.5) * 7.5, 0, NR * 7.5); ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(X, Y, 9, 0, 7); ctx.stroke(); label(ctx, T, "ABC"[i], X + 11, Y - 8, "left", "#fff", "600 10px Inter, sans-serif"); });
      colorbar(ctx, T, PM.x + PM.w - 100, PM.y + PM.h + 24, 100, -50);
      // Doppler cut of the shared range bin
      ctx.fillStyle = T.panel; ctx.fillRect(PS.x, PS.y, PS.w, PS.h);
      let mx = 0; cut.forEach(v => mx = Math.max(mx, v));
      const ys = [], xs = []; for (let k = 0; k < K; k++) { xs.push(-vua + k * dv); ys.push(db(cut[k] / mx)); }
      axes(ctx, T, PS, -vua, vua, -50, 0, "velocity (m/s)", "dB", { ylOff: 30, nx: 3 });
      plotLines(ctx, PS, xs, [{ y: ys, c: T.acc, w: 1.6 }], -vua, vua, -50, 0);
      [st.vA, 10].forEach(v => vline(ctx, PS, mapX(PS, fold(v), -vua, vua), T.amber, [3, 3], 1));
      title(ctx, T, "Cut through the A–B range bin", PS.x, PS.y - 8);
      const res = lam * prf / (2 * M), sep = Math.abs(fold(st.vA) - 10);
      readout.innerHTML = `CPI = M/PRF = <b>${fmt(M / prf * 1e3, "ms")}</b> · velocity resolution λ/(2·CPI) = <b>${fmt(res, "m/s")}</b>${st.win ? " (about 1.5× wider with the window)" : ""} · ` +
        `unambiguous velocity <b>±${fmt(vua, "m/s")}</b> · A and B are ${fmt(sep, "m/s")} apart: ${sep > res * (st.win ? 1.5 : 1) ? "<b>resolved</b>" : "<b>not resolved</b>"}` +
        (Math.abs(st.vA) > vua ? ` · A is <b>aliased</b> (shown at ${fmt(fold(st.vA), "m/s")}).` : ".") + ` Coherent integration gain 10·log(M) = <b>${fmt(10 * Math.log10(M), "dB")}</b>.`;
    }
    onTheme(draw); draw();
  }

  // ================================================================== 8. clutter and MTI cancellers
  function mtiDemo(root) {
    const W = 760, H = 380, lam = LAMBDA10;
    const st = { f: "3p", sig: 1, vc: 0, vt: 20, prf: 3 };
    const s0 = selectCtrl("Canceller", [["none", "none"], ["2p", "two-pulse  [1 −1]"], ["3p", "three-pulse  [1 −2 1]"], ["3pc", "three-pulse + clutter centring"], ["stag", "three-pulse, staggered PRF 4:5"]], v => { st.f = v; draw(); });
    s0.sel.value = "3p";
    const s1 = sl("Clutter spread", 0.2, 4, 0.1, st.sig, v => fmt(v, "m/s"), v => { st.sig = v; draw(); });
    const s2 = sl("Clutter centre (platform motion)", 0, 30, 0.5, st.vc, v => fmt(v, "m/s"), v => { st.vc = v; draw(); });
    const s3 = sl("Target velocity", 0, 120, 0.5, st.vt, v => fmt(v, "m/s"), v => { st.vt = v; draw(); });
    const s4 = sl("PRF", 1, 6, 0.1, st.prf, v => fmt(v, "kHz"), v => { st.prf = v; draw(); });
    const { ctx, readout } = setup(root, W, H, [s0.row, s1.row, s2.row, s3.row, s4.row],
      "Power response of the canceller (blue) against radial velocity, the clutter spectrum (grey, Gaussian) and the target (orange). Zeros of the response repeat every λ·PRF/2: the blind speeds. Carrier 10 GHz.");
    const PL = { x: 70, y: 24, w: 660, h: 270 }, V1 = 120;
    function H2(v) {
      const prf = st.prf * 1e3, fd = 2 * v / lam, fc = 2 * st.vc / lam;
      const one = (f, T) => { if (st.f === "none") return 1; if (st.f === "2p") return 4 * Math.sin(Math.PI * f * T) ** 2; return 16 * Math.sin(Math.PI * f * T) ** 4; };
      if (st.f === "3pc") return one(fd - fc, 1 / prf);
      if (st.f === "stag") { const T1 = 1 / prf * 8 / 9, T2 = 1 / prf * 10 / 9; const a = [1, -2, 1]; let re = 0, im = 0, t = 0; [0, T1, T1 + T2].forEach((tt, i) => { re += a[i] * Math.cos(2 * Math.PI * fd * tt); im -= a[i] * Math.sin(2 * Math.PI * fd * tt); }); return re * re + im * im; }
      return one(fd, 1 / prf);
    }
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      ctx.fillStyle = T.panel; ctx.fillRect(PL.x, PL.y, PL.w, PL.h);
      axes(ctx, T, PL, 0, V1, -50, 15, "radial velocity (m/s)", "power gain (dB)");
      const xs = [], hy = [], cy = []; let cin = 0, cout = 0, gav = 0, n = 0;
      for (let i = 0; i <= 1200; i++) { const v = V1 * i / 1200, h = H2(v); xs.push(v); hy.push(db(h)); const c = Math.exp(-0.5 * ((v - st.vc) / st.sig) ** 2); cy.push(c > 1e-6 ? db(c) + 10 : NaN); }
      for (let i = -4000; i <= 4000; i++) { const v = st.vc + 6 * st.sig * i / 4000, c = Math.exp(-0.5 * ((v - st.vc) / st.sig) ** 2); cin += c; cout += c * H2(v); }
      const vua2 = lam * st.prf * 1e3 / 2; for (let i = 0; i < 400; i++) { gav += H2(vua2 * i / 400); n++; } gav /= n;
      ctx.fillStyle = T.dark ? "rgba(230,237,243,.12)" : "rgba(15,44,76,.10)";
      ctx.beginPath(); ctx.moveTo(PL.x, PL.y + PL.h); xs.forEach((x, i) => { const v = isFinite(cy[i]) ? Math.max(-50, cy[i]) : -50; ctx.lineTo(mapX(PL, x, 0, V1), mapY(PL, v, -50, 15)); }); ctx.lineTo(PL.x + PL.w, PL.y + PL.h); ctx.closePath(); ctx.fill();
      plotLines(ctx, PL, xs, [{ y: hy, c: T.E, w: 2 }], 0, V1, -50, 15);
      vline(ctx, PL, mapX(PL, st.vt, 0, V1), T.amber, [], 2.2);
      label(ctx, T, "target", mapX(PL, st.vt, 0, V1) + 4, PL.y + 14, "left", T.amber);
      label(ctx, T, "clutter", mapX(PL, st.vc, 0, V1) + 6, mapY(PL, 8, -50, 15), "left", T.muted);
      if (st.f !== "none") for (let k = 1; k * vua2 < V1; k++) if (st.f !== "stag") label(ctx, T, "blind", mapX(PL, k * vua2 + (st.f === "3pc" ? st.vc : 0), 0, V1), PL.y + PL.h - 6, "center", T.H);
      const CA = cin / cout, gt = H2(st.vt);
      readout.innerHTML = `Clutter attenuation <b>${fmt(db(CA), "dB")}</b> · gain for this target <b>${fmt(db(gt), "dB")}</b> · improvement factor (average over velocities) <b>${fmt(db(CA * gav / (st.f === "none" ? 1 : 1)), "dB")}</b> · ` +
        `blind speeds every λ·PRF/2 = <b>${fmt(vua2, "m/s")}</b>` +
        (st.vc > 2 * st.sig && (st.f === "2p" || st.f === "3p" || st.f === "stag") ? " · the clutter is <b>off zero Doppler</b> (moving platform), so the fixed notch misses it: centre the clutter first." : st.f === "stag" ? " · staggering moves the first true blind speed far out, at the cost of a ripple in the response." : ".");
    }
    onTheme(draw); draw();
  }

  // ================================================================== 9. CFAR detection
  function cfarDemo(root) {
    const W = 760, H = 380, N = 220;
    const st = { kind: "ca", Ntr: 12, G: 2, lp: -4, snr: 15, close: true, edge: true, seed: 1 };
    const s0 = selectCtrl("CFAR type", [["ca", "cell averaging (CA)"], ["go", "greatest-of (GO)"], ["so", "smallest-of (SO)"], ["os", "ordered statistic (OS)"]], v => { st.kind = v; draw(); });
    const s1 = sl("Training cells per side", 4, 32, 1, st.Ntr, v => String(v), v => { st.Ntr = v; draw(); });
    const s2 = sl("Guard cells per side", 0, 6, 1, st.G, v => String(v), v => { st.G = v; draw(); });
    const s3 = sl("P_FA", -8, -1, 1, st.lp, v => "10^" + v, v => { st.lp = v; draw(); });
    const s4 = sl("Target SNR", 0, 30, 1, st.snr, v => v + " dB", v => { st.snr = v; draw(); });
    const c1 = selectCtrl("Scene", [["both", "close targets + clutter edge"], ["close", "close targets only"], ["edge", "clutter edge only"], ["plain", "isolated target"]], v => { st.close = v === "both" || v === "close"; st.edge = v === "both" || v === "edge"; draw(); });
    const b = button("New noise", () => { st.seed++; draw(); });
    const { ctx, readout } = setup(root, W, H, [s0.row, s1.row, s2.row, s3.row, s4.row, c1.row, b],
      "Power after square-law detection in 220 range cells (grey), the adaptive threshold (red) and detections (triangles: green = true target, red = false alarm). Targets sit at cells 60, 66 (when close) and 165, inside the clutter region that begins at cell 140.");
    const PL = { x: 70, y: 24, w: 660, h: 270 };
    function alphaOS(Nt, k, pfa) {
      const f = a => { let p = 1; for (let i = 0; i < k; i++) p *= (Nt - i) / (Nt - i + a); return p; };
      let lo = 0, hi = 1e6; for (let it = 0; it < 100; it++) { const m = (lo + hi) / 2; f(m) > pfa ? lo = m : hi = m; } return (lo + hi) / 2;
    }
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      const r = rng(97 * st.seed + 3), x = new Float64Array(N), tgt = [60, 165].concat(st.close ? [66] : []), amp = Math.pow(10, st.snr / 10);
      for (let i = 0; i < N; i++) {
        const lvl = st.edge && i >= 140 ? 31.6 : 1; let re = gauss(r) * Math.sqrt(lvl / 2), im = gauss(r) * Math.sqrt(lvl / 2);
        tgt.forEach(t => { if (t === i) { const a = Math.sqrt(amp * (t === 165 && st.edge ? 31.6 : 1)); re += a * Math.cos(t); im += a * Math.sin(t); } });
        x[i] = re * re + im * im;
      }
      const Nt = 2 * st.Ntr, pfa = Math.pow(10, st.lp), aCA = Nt * (Math.pow(pfa, -1 / Nt) - 1), kOS = Math.max(1, Math.round(0.75 * Nt)), aOS = alphaOS(Nt, kOS, pfa);
      const thr = new Float64Array(N).fill(NaN), dets = [];
      for (let i = 0; i < N; i++) {
        const lead = [], lag = [];
        for (let j = st.G + 1; j <= st.G + st.Ntr; j++) { if (i - j >= 0) lead.push(x[i - j]); if (i + j < N) lag.push(x[i + j]); }
        if (lead.length < st.Ntr && lag.length < st.Ntr) continue;
        const mean = a => a.reduce((s, v) => s + v, 0) / a.length, all = lead.concat(lag);
        let t;
        if (st.kind === "ca") t = aCA * mean(all);
        else if (st.kind === "go") t = aCA * Math.max(lead.length ? mean(lead) : 0, lag.length ? mean(lag) : 0);
        else if (st.kind === "so") t = aCA * Math.min(lead.length ? mean(lead) : Infinity, lag.length ? mean(lag) : Infinity);
        else { const s = all.slice().sort((a, b) => a - b); t = aOS * s[Math.min(s.length - 1, Math.round(0.75 * s.length) - 1)]; }
        thr[i] = t; if (x[i] > t) dets.push(i);
      }
      ctx.fillStyle = T.panel; ctx.fillRect(PL.x, PL.y, PL.w, PL.h);
      if (st.edge) { ctx.fillStyle = T.dark ? "rgba(255,179,71,.06)" : "rgba(224,123,0,.06)"; ctx.fillRect(mapX(PL, 140, 0, N - 1), PL.y, PL.x + PL.w - mapX(PL, 140, 0, N - 1), PL.h); label(ctx, T, "clutter (+15 dB)", mapX(PL, 142, 0, N - 1), PL.y + 12, "left", T.amber); }
      axes(ctx, T, PL, 0, N - 1, -10, 50, "range cell", "power (dB)");
      const xs = Array.from({ length: N }, (_, i) => i);
      plotLines(ctx, PL, xs, [{ y: Array.from(x, v => db(v)), c: T.line, w: 1.2 }, { y: Array.from(thr, v => db(v)), c: "#e5484d", w: 1.8 }], 0, N - 1, -10, 50);
      let fa = 0, hit = 0;
      dets.forEach(i => { const ok = tgt.includes(i); ok ? hit++ : fa++; const X = mapX(PL, i, 0, N - 1), Y = mapY(PL, Math.min(49, db(x[i])), -10, 50) - 6; ctx.fillStyle = ok ? "#2fb36a" : "#e5484d"; ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X - 5, Y - 9); ctx.lineTo(X + 5, Y - 9); ctx.closePath(); ctx.fill(); });
      tgt.forEach(t => label(ctx, T, "▲", mapX(PL, t, 0, N - 1), PL.y + PL.h + 2 - 6, "center", T.amber, "8px Inter, sans-serif"));
      readout.innerHTML = `Detected <b>${hit} of ${tgt.length}</b> targets, <b>${fa}</b> false alarm${fa === 1 ? "" : "s"} · threshold multiplier α = <b>${fmt(st.kind === "os" ? aOS : aCA)}</b> for ${Nt} training cells` +
        (st.kind === "os" ? ` (k = ${kOS}th smallest)` : "") + ` · expected false alarms on pure noise ≈ ${fmt(N * pfa)} per scan. ` +
        `<span style="opacity:.75">GO and SO reuse the CA multiplier here for simplicity; practical designs set each one for the same P<sub>FA</sub>.</span>`;
    }
    onTheme(draw); draw();
  }

  // ================================================================== 10. angle estimation with an array
  function doaDemo(root) {
    const W = 760, H = 370;
    const st = { N: 8, d: 0.5, t1: 0, t2: 12, snr: 10 };
    const s1 = sl("Elements", 2, 64, 1, st.N, v => String(v), v => { st.N = v; upd(); });
    const s2 = sl("Spacing", 0.25, 1.5, 0.05, st.d, v => v.toFixed(2) + " λ", v => { st.d = v; upd(); });
    const s3 = sl("Source 1", -80, 80, 0.5, st.t1, v => v + "°", v => { st.t1 = v; upd(); });
    const s4 = sl("Source 2", -80, 80, 0.5, st.t2, v => v + "°", v => { st.t2 = v; upd(); });
    const s5 = sl("SNR", -10, 30, 1, st.snr, v => v + " dB", v => { st.snr = v; upd(); });
    const upd = throttled(draw);
    const { ctx, readout } = setup(root, W, H, [s1.row, s2.row, s3.row, s4.row, s5.row],
      "Two uncorrelated sources seen by a uniform linear array, 100 snapshots. The conventional beamformer (blue) scans a beam across angle; the adaptive MVDR (Capon) spectrum (green) places nulls on everything except the look direction and resolves closer sources at high SNR.");
    const PL = { x: 70, y: 24, w: 660, h: 270 };
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      const N = st.N, K = 100, r = rng(21), s = Math.pow(10, st.snr / 20), Rr = new Float64Array(N * N), Ri = new Float64Array(N * N);
      const sv = th => { const re = new Float64Array(N), im = new Float64Array(N), p = 2 * Math.PI * st.d * Math.sin(th * Math.PI / 180); for (let n = 0; n < N; n++) { re[n] = Math.cos(n * p); im[n] = Math.sin(n * p); } return [re, im]; };
      const a1 = sv(st.t1), a2 = sv(st.t2);
      for (let k = 0; k < K; k++) {
        const g1r = s * gauss(r) / Math.SQRT2, g1i = s * gauss(r) / Math.SQRT2, g2r = s * gauss(r) / Math.SQRT2, g2i = s * gauss(r) / Math.SQRT2;
        const xr = new Float64Array(N), xi = new Float64Array(N);
        for (let n = 0; n < N; n++) { xr[n] = g1r * a1[0][n] - g1i * a1[1][n] + g2r * a2[0][n] - g2i * a2[1][n] + gauss(r) / Math.SQRT2; xi[n] = g1r * a1[1][n] + g1i * a1[0][n] + g2r * a2[1][n] + g2i * a2[0][n] + gauss(r) / Math.SQRT2; }
        for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { Rr[i * N + j] += (xr[i] * xr[j] + xi[i] * xi[j]) / K; Ri[i * N + j] += (xi[i] * xr[j] - xr[i] * xi[j]) / K; }
      }
      for (let i = 0; i < N; i++) Rr[i * N + i] += 1e-3;
      const [Ir, Ii] = cinv(Rr, Ri, N);
      const xs = [], bf = [], mv = []; let mb = 0, mm = 0;
      for (let i = 0; i <= 720; i++) {
        const th = -90 + i / 4, [ar, ai] = sv(th);
        const [yr, yi] = cmatvec(Rr, Ri, N, ar, ai), b = cdot(ar, ai, yr, yi)[0] / (N * N);
        const [zr, zi] = cmatvec(Ir, Ii, N, ar, ai), c = 1 / Math.max(1e-12, cdot(ar, ai, zr, zi)[0]);
        xs.push(th); bf.push(b); mv.push(c); mb = Math.max(mb, b); mm = Math.max(mm, c);
      }
      ctx.fillStyle = T.panel; ctx.fillRect(PL.x, PL.y, PL.w, PL.h);
      axes(ctx, T, PL, -90, 90, -40, 0, "angle (°)", "normalised spectrum (dB)");
      plotLines(ctx, PL, xs, [{ y: bf.map(v => db(v / mb)), c: T.E, w: 1.8 }, { y: mv.map(v => db(v / mm)), c: T.acc, w: 1.8 }], -90, 90, -40, 0);
      [st.t1, st.t2].forEach(t => vline(ctx, PL, mapX(PL, t, -90, 90), T.amber, [3, 3], 1));
      legend(ctx, T, PL.x + 10, PL.y + 18, [[T.E, "conventional beamformer", "line"], [T.acc, "MVDR (Capon)", "line"]]);
      const bw = 0.886 / (N * st.d) * 180 / Math.PI, grating = st.d > 0.5;
      readout.innerHTML = `Aperture ${fmt(N * st.d, "λ")} · half-power beamwidth at broadside ≈ 0.886·λ/(N·d) = <b>${fmt(bw, "°")}</b> · ` +
        `separation <b>${fmt(Math.abs(st.t1 - st.t2), "°")}</b>` + (grating ? ` · spacing above λ/2: <b>grating lobes</b> (a copy of each source appears at sin θ ± λ/d)` : "") + ".";
    }
    onTheme(draw); draw();
  }

  // ================================================================== 11. FMCW radar
  function fmcwDemo(root) {
    const W = 760, H = 420, fc = 77e9, lam = C0 / fc, fsA = 20e6, Ns = 1024;
    const st = { B: 1, Tc: 50, R: 12, dR: 0.3 };
    const s1 = sl("Chirp bandwidth", 0.1, 4, 0.1, st.B, v => fmt(v, "GHz"), v => { st.B = v; draw(); });
    const s2 = sl("Chirp duration", 10, 100, 1, st.Tc, v => fmt(v, "µs"), v => { st.Tc = v; draw(); });
    const s3 = sl("Target range", 1, 60, 0.1, st.R, v => fmt(v, "m"), v => { st.R = v; draw(); });
    const s4 = sl("Second target behind it", 0.02, 1, 0.01, st.dR, v => fmt(v * 100, "cm"), v => { st.dR = v; draw(); });
    const { ctx, readout } = setup(root, W, H, [s1.row, s2.row, s3.row, s4.row],
      "A 77 GHz FMCW radar. Left: transmitted (blue) and received (orange) chirps; the delay is exaggerated so it can be seen. Right top: the beat signal after mixing, a tone at f_b = S·2R/c. Right bottom: its FFT, the range profile (complex ADC, 20 MS/s).");
    const FT = { x: 60, y: 28, w: 260, h: 300 }, BT = { x: 380, y: 28, w: 350, h: 120 }, RP = { x: 380, y: 200, w: 350, h: 128 };
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      const Tc = st.Tc * 1e-6, B = st.B * 1e9, S = B / Tc, fb = S * 2 * st.R / C0, Rmax = fsA * C0 / (2 * S), n = Math.min(Ns, Math.round(Tc * fsA));
      // f-t diagram
      ctx.fillStyle = T.panel; ctx.fillRect(FT.x, FT.y, FT.w, FT.h);
      axes(ctx, T, FT, 0, 3, 0, 1, "time (chirps)", "frequency", { ny: 1, fy: v => v ? "f₀+B" : "f₀", nx: 3 });
      const exg = 0.18 * Math.min(1, st.R / 30) + 0.04;
      ctx.lineWidth = 2;
      for (let c = 0; c < 3; c++) {
        ctx.strokeStyle = T.E; ctx.beginPath(); ctx.moveTo(mapX(FT, c, 0, 3), mapY(FT, 0, 0, 1)); ctx.lineTo(mapX(FT, c + 0.85, 0, 3), mapY(FT, 1, 0, 1)); ctx.stroke();
        ctx.strokeStyle = T.amber; ctx.beginPath(); ctx.moveTo(mapX(FT, c + exg, 0, 3), mapY(FT, 0, 0, 1)); ctx.lineTo(mapX(FT, c + 0.85 + exg, 0, 3), mapY(FT, 1, 0, 1)); ctx.stroke();
      }
      const yb = mapY(FT, 0.5, 0, 1), xb = mapX(FT, 0.425 + exg / 2, 0, 3);
      ctx.strokeStyle = T.H; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(mapX(FT, 0.425, 0, 3), yb); ctx.lineTo(mapX(FT, 0.425 + exg, 0, 3), yb); ctx.stroke();
      label(ctx, T, "τ = 2R/c", xb, yb + 14, "center", T.H);
      ctx.strokeStyle = T.H; ctx.beginPath(); ctx.moveTo(mapX(FT, 1.5, 0, 3), mapY(FT, 0.5 + exg / 0.85, 0, 1)); ctx.lineTo(mapX(FT, 1.5, 0, 3), mapY(FT, 0.5, 0, 1)); ctx.stroke();
      label(ctx, T, "f_b", mapX(FT, 1.5, 0, 3) + 5, mapY(FT, 0.5 + exg / 1.7, 0, 1), "left", T.H);
      legend(ctx, T, FT.x + 8, FT.y + 16, [[T.E, "transmitted", "line"], [T.amber, "received (delay ×" + fmt(exg * Tc / (2 * st.R / C0)) + ")", "line"]]);
      // beat signal
      const re = new Float64Array(n), im = new Float64Array(n), r = rng(2);
      const fb2 = S * 2 * (st.R + st.dR) / C0;
      for (let k = 0; k < n; k++) { const t = k / fsA, p1 = 2 * Math.PI * fb * t + 4 * Math.PI * st.R / lam, p2 = 2 * Math.PI * fb2 * t + 4 * Math.PI * (st.R + st.dR) / lam; re[k] = Math.cos(p1) + 0.8 * Math.cos(p2) + 0.1 * gauss(r); im[k] = Math.sin(p1) + 0.8 * Math.sin(p2) + 0.1 * gauss(r); }
      ctx.fillStyle = T.panel; ctx.fillRect(BT.x, BT.y, BT.w, BT.h);
      const showN = Math.min(n, 200), xs = [], ys = []; for (let k = 0; k < showN; k++) { xs.push(k / fsA * 1e6); ys.push(re[k]); }
      axes(ctx, T, BT, 0, showN / fsA * 1e6, -2, 2, "time (µs)", "I", { ny: 2 });
      plotLines(ctx, BT, xs, [{ y: ys, c: T.E, w: 1.3 }], 0, showN / fsA * 1e6, -2, 2);
      title(ctx, T, `Beat signal (first ${fmt(showN / fsA * 1e6, "µs")})`, BT.x, BT.y - 8);
      // range profile
      const K = 4096, P = spec(re, im, K, hann); let mx = 0; P.forEach(v => mx = Math.max(mx, v));
      const rx = [], ry = []; for (let k = K / 2; k < K; k++) { const f = (k - K / 2) / K * fsA, rr = f * C0 / (2 * S); rx.push(rr); ry.push(db(P[k] / mx)); }
      const zr0 = Math.max(0, st.R - 1.5), zr1 = st.R + st.dR + 1.5;
      ctx.fillStyle = T.panel; ctx.fillRect(RP.x, RP.y, RP.w, RP.h);
      axes(ctx, T, RP, zr0, zr1, -40, 0, "range (m)", "dB", { ny: 2 });
      plotLines(ctx, RP, rx, [{ y: ry, c: T.acc, w: 1.8 }], zr0, zr1, -40, 0);
      [st.R, st.R + st.dR].forEach(R => vline(ctx, RP, mapX(RP, R, zr0, zr1), T.amber, [3, 3], 1));
      title(ctx, T, "Range FFT (zoom around the targets)", RP.x, RP.y - 8);
      const res = C0 / (2 * B), out = st.R > Rmax;
      readout.innerHTML = `Slope S = B/T<sub>c</sub> = <b>${fmt(S / 1e12, "MHz/µs")}</b> · beat frequency <b>${fmt(fb / 1e6, "MHz")}</b> · range resolution c/(2B) = <b>${fmtLen(res)}</b> ` +
        `(targets ${fmtLen(st.dR)} apart: ${st.dR > res * 2 ? "<b>resolved</b>" : "<b>not resolved</b> (with the Hann window the peaks are about twice c/(2B) wide)"}) · maximum range f<sub>s</sub>c/(2S) = <b>${fmt(Rmax, "m")}</b>${out ? " — <b>target beyond it</b>" : ""} · ` +
        `chirp-to-chirp phase gives velocity: v<sub>max</sub> = λ/(4T<sub>c</sub>) = <b>${fmt(lam / (4 * Tc), "m/s")}</b>. A displacement of λ/2 = ${fmt(lam / 2 * 1e3, "mm")} turns the echo phase by a full cycle.`;
    }
    onTheme(draw); draw();
  }

  // ================================================================== 12. STAP: side- vs forward-looking, and Doppler compensation
  function stapDemo(root) {
    const W = 760, H = 430, N = 8, M = 8, NM = 64, NP = 91, H0 = 1000, DR = 7.5, KT = 2 * NM, GD = 2;
    const st = { geo: "fwd", R0: 2000, ft: 0.3, meth: "adapt", verr: 10, cnr: 35 };
    const s0 = selectCtrl("Geometry", [["fwd", "forward-looking"], ["side", "side-looking"]], v => { st.geo = v; upd(); });
    const s1 = sl("Test range", 1400, 10000, 100, st.R0, v => fmt(v / 1e3, "km"), v => { st.R0 = v; upd(); });
    const s2 = sl("Target Doppler", -0.5, 0.5, 0.01, st.ft, v => v.toFixed(2), v => { st.ft = v; upd(); });
    const s3 = selectCtrl("Adapted pattern for", [["opt", "optimum (true covariance)"], ["none", "SMI, no compensation"], ["warp", "SMI + Doppler warping"], ["adapt", "SMI + adaptive compensation"]], v => { st.meth = v; upd(); });
    s3.sel.value = "adapt";
    const s4 = sl("Error in platform velocity", 0, 30, 1, st.verr, v => v + "%", v => { st.verr = v; upd(); });
    const upd = throttled(draw);
    const { ctx, readout } = setup(root, W, H, [s0.row, s1.row, s2.row, s3.row, s4.row],
      "8 elements × 8 pulses, platform at 1 km altitude, 128 training range cells around the test cell. Left: adapted pattern of the selected filter for a target at broadside, with the clutter ridge of the test cell (white) and of the training cells (thin). Right: SINR loss at broadside against target Doppler.");
    const PA = { x: 60, y: 26, w: 300, h: 300 }, PS = { x: 430, y: 26, w: 300, h: 300 };
    const fmax = 0.45;
    function cosEl(R) { return Math.sqrt(Math.max(0, 1 - (H0 / R) ** 2)); }
    // clutter patch k at range R: spatial frequency and normalised Doppler
    function patch(k, R, vScale) {
      const phi = (-90 + 180 * k / (NP - 1)) * Math.PI / 180, ce = cosEl(R), g = Math.cos(phi);   // element pattern
      const psi = 0.5 * Math.sin(phi) * ce;
      const fd = st.geo === "side" ? fmax * 2 * psi * (vScale || 1) : fmax * Math.cos(phi) * ce * (vScale || 1);
      // transmit beam towards broadside
      let ar = 0, ai = 0; for (let n = 0; n < N; n++) { ar += Math.cos(2 * Math.PI * psi * n); ai += Math.sin(2 * Math.PI * psi * n); }
      const tx = (ar * ar + ai * ai) / (N * N);
      return { psi, fd, p: Math.pow(10, st.cnr / 10) * g * g * (tx + 1e-3) / NP * 8 };
    }
    function stv(psi, fd) { const re = new Float64Array(NM), im = new Float64Array(NM); for (let m = 0; m < M; m++) for (let n = 0; n < N; n++) { const p = 2 * Math.PI * (psi * n + fd * m); re[m * N + n] = Math.cos(p); im[m * N + n] = Math.sin(p); } return [re, im]; }
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      const r = rng(77), ranges = [];
      for (let k = 1; k <= KT / 2; k++) { ranges.push(st.R0 - (GD + k) * DR); ranges.push(st.R0 + (GD + k) * DR); }
      // true covariance at the test range
      const R0r = new Float64Array(NM * NM), R0i = new Float64Array(NM * NM);
      for (let k = 0; k < NP; k++) { const c = patch(k, st.R0), [vr, vi] = stv(c.psi, c.fd); for (let i = 0; i < NM; i++) for (let j = 0; j < NM; j++) { R0r[i * NM + j] += c.p * (vr[i] * vr[j] + vi[i] * vi[j]); R0i[i * NM + j] += c.p * (vi[i] * vr[j] - vr[i] * vi[j]); } }
      for (let i = 0; i < NM; i++) R0r[i * NM + i] += 1;
      // training snapshots
      const snaps = ranges.map(R => {
        const xr = new Float64Array(NM), xi = new Float64Array(NM);
        for (let k = 0; k < NP; k++) { const c = patch(k, R), a = Math.sqrt(c.p / 2), gr = a * gauss(r), gi = a * gauss(r), [vr, vi] = stv(c.psi, c.fd); for (let i = 0; i < NM; i++) { xr[i] += gr * vr[i] - gi * vi[i]; xi[i] += gr * vi[i] + gi * vr[i]; } }
        for (let i = 0; i < NM; i++) { xr[i] += gauss(r) / Math.SQRT2; xi[i] += gauss(r) / Math.SQRT2; }
        return [xr, xi, R];
      });
      // per-range mainbeam clutter Doppler: geometric (with velocity error) and estimated from the data
      const fGeo = R => st.geo === "side" ? 0 : fmax * cosEl(R) * (1 + st.verr / 100);
      const fEst = (xr, xi) => {      // sum over channels -> slow-time spectrum -> peak (512-point, parabolic)
        const K = 512, acc = new Float64Array(K);
        for (let n = 0; n < N; n++) { const re = new Float64Array(M), im = new Float64Array(M); for (let m = 0; m < M; m++) { re[m] = xr[m * N + n]; im[m] = xi[m * N + n]; } const P = spec(re, im, K, hann); for (let k = 0; k < K; k++) acc[k] += P[k]; }
        let kb = 0; for (let k = 1; k < K; k++) if (acc[k] > acc[kb]) kb = k;
        const a = acc[(kb + K - 1) % K], b = acc[kb], c = acc[(kb + 1) % K], d = (a - c) / (2 * (a - 2 * b + c) || 1);
        return (kb + d - K / 2) / K;
      };
      function covFor(mode) {
        const Rr = new Float64Array(NM * NM), Ri = new Float64Array(NM * NM);
        for (const [xr0, xi0, R] of snaps) {
          let df = 0;
          if (mode === "warp") df = fGeo(st.R0) - fGeo(R);
          if (mode === "adapt" && st.geo !== "side") df = fEstCUT - fEst(xr0, xi0);
          const xr = new Float64Array(NM), xi = new Float64Array(NM);
          for (let m = 0; m < M; m++) { const c = Math.cos(2 * Math.PI * df * m), s = Math.sin(2 * Math.PI * df * m); for (let n = 0; n < N; n++) { const i = m * N + n; xr[i] = xr0[i] * c - xi0[i] * s; xi[i] = xr0[i] * s + xi0[i] * c; } }
          for (let i = 0; i < NM; i++) for (let j = i; j < NM; j++) { const vr = (xr[i] * xr[j] + xi[i] * xi[j]) / KT, vi = (xi[i] * xr[j] - xr[i] * xi[j]) / KT; Rr[i * NM + j] += vr; Ri[i * NM + j] += vi; if (j !== i) { Rr[j * NM + i] += vr; Ri[j * NM + i] -= vi; } }
        }
        return cinv(Rr, Ri, NM);
      }
      // the CUT's own clutter Doppler, estimated from the two adjacent (guard) cells, as a radar would
      const g1 = snaps[0], g2 = snaps[1];
      const fEstCUT = (fEst(g1[0], g1[1]) + fEst(g2[0], g2[1])) / 2;
      const inv = { opt: cinv(R0r, R0i, NM), none: covFor("none"), warp: covFor("warp"), adapt: covFor("adapt") };
      // SINR loss curves at broadside
      const fx = [], curves = { opt: [], none: [], warp: [], adapt: [] };
      for (let i = 0; i <= 100; i++) {
        const f = -0.5 + i / 100; fx.push(f); const [vr, vi] = stv(0, f);
        for (const k in curves) {
          const [wr, wi] = cmatvec(inv[k][0], inv[k][1], NM, vr, vi), g = cdot(wr, wi, vr, vi), num = g[0] * g[0] + g[1] * g[1];
          const [yr, yi] = cmatvec(R0r, R0i, NM, wr, wi), den = cdot(wr, wi, yr, yi)[0] * NM;
          curves[k].push(db(num / den));
        }
      }
      // adapted pattern
      const NG = 48, img = new Float64Array(NG * NG), [tr, ti] = stv(0, st.ft), [wr, wi] = cmatvec(inv[st.meth][0], inv[st.meth][1], NM, tr, ti);
      let mx = 0;
      for (let a = 0; a < NG; a++) for (let b = 0; b < NG; b++) { const psi = -0.5 + (b + 0.5) / NG, fd = 0.5 - (a + 0.5) / NG, [vr, vi] = stv(psi, fd), g = cdot(wr, wi, vr, vi), p = g[0] * g[0] + g[1] * g[1]; img[a * NG + b] = Math.sqrt(p); mx = Math.max(mx, p); }
      heat(ctx, img, NG, NG, PA, -50, Math.sqrt(mx));
      axes(ctx, T, PA, -0.5, 0.5, -0.5, 0.5, "spatial frequency", "normalised Doppler");
      title(ctx, T, "Adapted pattern (dB)", PA.x, PA.y - 8);
      ctx.save(); ctx.beginPath(); ctx.rect(PA.x, PA.y, PA.w, PA.h); ctx.clip();
      const ridge = (R, col, lw) => { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); for (let k = 0; k < NP; k++) { const c = patch(k, R), X = mapX(PA, c.psi, -0.5, 0.5), Y = mapY(PA, c.fd, -0.5, 0.5); k ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); } ctx.stroke(); };
      [ranges[KT - 2], ranges[KT - 1], ranges[KT / 2], ranges[KT / 2 + 1]].forEach(R => ridge(R, "rgba(255,255,255,.45)", 1));
      ridge(st.R0, "#fff", 2);
      ctx.restore();
      ctx.strokeStyle = "#ff3b30"; ctx.lineWidth = 2; const Xt = mapX(PA, 0, -0.5, 0.5), Yt = mapY(PA, st.ft, -0.5, 0.5); ctx.strokeRect(Xt - 5, Yt - 5, 10, 10);
      // SINR loss panel
      ctx.fillStyle = T.panel; ctx.fillRect(PS.x, PS.y, PS.w, PS.h);
      axes(ctx, T, PS, -0.5, 0.5, -40, 2, "target normalised Doppler (broadside)", "SINR loss (dB)", { ylOff: 32 });
      const cc = { opt: T.fg, none: "#e5484d", warp: T.E, adapt: "#2fb36a" };
      plotLines(ctx, PS, fx, ["none", "warp", "adapt", "opt"].map(k => ({ y: curves[k], c: cc[k], w: k === st.meth ? 2.6 : 1.4, dash: k === "opt" ? [4, 3] : [] })), -0.5, 0.5, -40, 2);
      vline(ctx, PS, mapX(PS, st.ft, -0.5, 0.5), T.amber, [3, 3], 1);
      legend(ctx, T, PS.x + 8, PS.y + PS.h - 52, [[T.fg, "optimum", "line"], ["#e5484d", "SMI, no compensation", "line"], [T.E, "SMI + Doppler warping", "line"], ["#2fb36a", "SMI + adaptive compensation", "line"]]);
      const at = k => curves[k][Math.round((st.ft + 0.5) * 100)];
      const usable = k => curves[k].filter(v => v > -5).length / curves[k].length;
      readout.innerHTML = `Mainbeam clutter Doppler of the training cells spans <b>${fmt(fGeo(ranges[KT - 2]) / (1 + st.verr / 100), "")} to ${fmt(fGeo(ranges[KT - 1]) / (1 + st.verr / 100), "")}</b> (test cell ${fmt(fGeo(st.R0) / (1 + st.verr / 100), "")}) · ` +
        `SINR loss at the target Doppler: optimum <b>${fmt(at("opt"), "dB")}</b>, no compensation <b>${fmt(at("none"), "dB")}</b>, warping <b>${fmt(at("warp"), "dB")}</b>, adaptive <b>${fmt(at("adapt"), "dB")}</b> · ` +
        `usable Doppler fraction (loss above −5 dB): ${Math.round(100 * usable("none"))}% / ${Math.round(100 * usable("warp"))}% / ${Math.round(100 * usable("adapt"))}% (optimum ${Math.round(100 * usable("opt"))}%).`;
    }
    onTheme(draw); draw();
  }

  // ================================================================== 13. near-field radar: range from wavefront curvature
  function nfRadar(root) {
    const W = 760, H = 420;
    const st = { f: 28, D: 1, r1: 4, dr: 1.5, th: 10 };
    const s0 = selectCtrl("Carrier", [["28", "28 GHz"], ["77", "77 GHz"]], v => { st.f = +v; upd(); });
    const s1 = sl("Aperture", 0.1, 1.5, 0.05, st.D, v => fmt(v, "m"), v => { st.D = v; upd(); });
    const s2 = sl("Range of target 1", 1, 10, 0.1, st.r1, v => fmt(v, "m"), v => { st.r1 = v; upd(); });
    const s3 = sl("Target 2 further by", 0.1, 4, 0.05, st.dr, v => fmt(v, "m"), v => { st.dr = v; upd(); });
    const s4 = sl("Direction of both", -15, 15, 1, st.th, v => v + "°", v => { st.th = v; upd(); });
    const upd = throttled(draw);
    const { ctx, readout } = setup(root, W, H, [s0.row, s1.row, s2.row, s3.row, s4.row],
      "A single-frequency (narrowband) monostatic array sees two targets in the same direction at different ranges. Left: matching the echoes with plane waves (far-field beamforming) gives direction only. Right: matching them with spherical waves (near-field focusing) also gives range. Orange circles: true positions.");
    const PL = { x: 60, y: 26, w: 310, h: 320 }, PR = { x: 420, y: 26, w: 310, h: 320 }, NT = 161, NRg = 100, r0 = 0.5, r1g = 12;
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      const lam = C0 / (st.f * 1e9), k2 = 4 * Math.PI / lam, N = Math.min(600, Math.max(2, Math.round(st.D / (lam / 4)))), d = st.D / (N - 1);
      const ex = Array.from({ length: N }, (_, n) => -st.D / 2 + n * d);
      const tg = [[st.r1, st.th], [st.r1 + st.dr, st.th]].map(([r, t]) => [r * Math.sin(t * Math.PI / 180), r * Math.cos(t * Math.PI / 180)]);
      const yr = new Float64Array(N), yi = new Float64Array(N), rr = rng(8);
      for (let n = 0; n < N; n++) { for (const p of tg) { const ph = -k2 * Math.hypot(p[0] - ex[n], p[1]); yr[n] += Math.cos(ph); yi[n] += Math.sin(ph); } yr[n] += 0.3 * gauss(rr); yi[n] += 0.3 * gauss(rr); }
      const imN = new Float64Array(NT * NRg), imF = new Float64Array(NT * NRg);
      const ffRow = new Float64Array(NT);
      for (let a = 0; a < NT; a++) {
        const t = (-20 + 40 * a / (NT - 1)) * Math.PI / 180, s = Math.sin(t), c = Math.cos(t);
        let fr = 0, fi = 0; for (let n = 0; n < N; n++) { const ph = -k2 * ex[n] * s; fr += yr[n] * Math.cos(ph) - yi[n] * Math.sin(ph); fi += yr[n] * Math.sin(ph) + yi[n] * Math.cos(ph); }
        ffRow[a] = Math.hypot(fr, fi);
        for (let b = 0; b < NRg; b++) {
          const r = r0 + (r1g - r0) * b / (NRg - 1), x = r * s, y = r * c; let sr = 0, si = 0;
          for (let n = 0; n < N; n++) { const ph = k2 * Math.hypot(x - ex[n], y); const cc = Math.cos(ph), ss = Math.sin(ph); sr += yr[n] * cc - yi[n] * ss; si += yr[n] * ss + yi[n] * cc; }
          imN[(NRg - 1 - b) * NT + a] = Math.hypot(sr, si); imF[(NRg - 1 - b) * NT + a] = ffRow[a];
        }
      }
      heat(ctx, imF, NT, NRg, PL, -30); heat(ctx, imN, NT, NRg, PR, -30);
      [[PL, "Far-field beamforming (plane waves)"], [PR, "Near-field focusing (spherical waves)"]].forEach(([R, t]) => {
        axes(ctx, T, R, -20, 20, r0, r1g, "direction (°)", "range (m)", { ylOff: 30 }); title(ctx, T, t, R.x, R.y - 8);
        [[st.r1, st.th], [st.r1 + st.dr, st.th]].forEach(([r]) => { if (r <= r1g) { ctx.strokeStyle = T.amber; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(mapX(R, st.th, -20, 20), mapY(R, r, r0, r1g), 7, 0, 7); ctx.stroke(); } });
      });
      colorbar(ctx, T, PR.x + PR.w - 90, PR.y + PR.h + 40, 90, -30);
      // depth of focus at target 1: -3 dB width of the range cut
      const a0 = Math.round((st.th + 20) / 40 * (NT - 1)), cut = [], rs = [];
      for (let b = 0; b < NRg; b++) { cut.push(imN[(NRg - 1 - b) * NT + a0]); rs.push(r0 + (r1g - r0) * b / (NRg - 1)); }
      let dip = Infinity; const i1 = rs.findIndex(v => v >= st.r1), i2 = rs.findIndex(v => v >= st.r1 + st.dr);
      for (let i = i1; i2 > i1 && i <= i2; i++) dip = Math.min(dip, cut[i]);
      const resolved = i2 > i1 && dip < 0.7 * Math.min(cut[i1], cut[i2]);
      const dF = 2 * st.D * st.D / lam;
      readout.innerHTML = `${N} monostatic elements at λ/4 (equivalent to a λ/2 MIMO virtual array) · Fraunhofer distance 2D²/λ = <b>${fmt(dF, "m")}</b> (both targets are ${st.r1 + st.dr < dF / 10 ? "deep in" : st.r1 + st.dr < dF ? "in" : "beyond"} the near field) · ` +
        `in the near-field image the two targets are <b>${resolved ? "resolved in range" : "not resolved in range"}</b> with no bandwidth at all · the far-field image cannot separate them at any aperture: ` +
        `it measures direction only. Range resolution from curvature shrinks roughly as λ·(r/D)²: more aperture or a closer target helps quadratically.`;
    }
    onTheme(draw); draw();
  }

  // ================================================================== 14. Doppler across the aperture
  function nfDoppler(root) {
    const W = 760, H = 400;
    const st = { r: 4, th: 0, head: 0, v: 3, D: 1, T: 20, t: 0 };
    const s1 = sl("Distance", 1, 60, 0.5, st.r, v => fmt(v, "m"), v => { st.r = v; });
    const s2 = sl("Direction", -40, 40, 1, st.th, v => v + "°", v => { st.th = v; });
    const s3 = sl("Heading (0° = across)", -180, 180, 5, st.head, v => v + "°", v => { st.head = v; });
    const s4 = sl("Speed", 0.5, 10, 0.5, st.v, v => fmt(v, "m/s"), v => { st.v = v; });
    const s5 = sl("Aperture", 0.1, 2, 0.05, st.D, v => fmt(v, "m"), v => { st.D = v; });
    const s6 = sl("Observation time", 2, 100, 1, st.T, v => fmt(v, "ms"), v => { st.T = v; });
    const { ctx, readout } = setup(root, W, H, [s1.row, s2.row, s3.row, s4.row, s5.row, s6.row],
      "Left: a target moving past a 28 GHz monostatic array (lines of sight from five elements). Right: the Doppler shift measured at each element (green), the far-field model that assumes one shift for all (dashed), and the Doppler resolution 1/T (shaded band around the mean).");
    const SC = { x: 30, y: 26, w: 330, h: 330 }, PD = { x: 430, y: 26, w: 300, h: 300 }, lam = C0 / 28e9;
    runLoop(root, dt => { st.t = (st.t + dt) % 3; draw(); });
    function geom() {
      const p = [st.r * Math.sin(st.th * Math.PI / 180), st.r * Math.cos(st.th * Math.PI / 180)], h = st.head * Math.PI / 180, v = [st.v * Math.cos(h), -st.v * Math.sin(h)];
      return { p, v };
    }
    function fAt(x, p, v) { const ux = x - p[0], uy = -p[1], n = Math.hypot(ux, uy); return 2 / lam * (v[0] * ux + v[1] * uy) / n; }
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      const { p, v } = geom(), sc = Math.max(st.r * 1.2, st.D * 0.8) ;
      const X = x => SC.x + SC.w / 2 + x / sc * SC.w / 2, Y = y => SC.y + SC.h - 20 - y / (sc * 1.05) * (SC.h - 40);
      ctx.fillStyle = T.panel; ctx.fillRect(SC.x, SC.y, SC.w, SC.h);
      ctx.strokeStyle = T.E; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(X(-st.D / 2), Y(0)); ctx.lineTo(X(st.D / 2), Y(0)); ctx.stroke();
      label(ctx, T, "array (" + fmt(st.D, "m") + ")", X(0), Y(0) + 15, "center", T.E);
      const pt = [p[0] + v[0] * (st.t - 1.5) * 0.15 * sc / Math.max(1, st.v), p[1] + v[1] * (st.t - 1.5) * 0.15 * sc / Math.max(1, st.v)];
      for (let i = 0; i < 5; i++) { const x = -st.D / 2 + st.D * i / 4; ctx.strokeStyle = T.line; ctx.lineWidth = 1; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(X(x), Y(0)); ctx.lineTo(X(p[0]), Y(p[1])); ctx.stroke(); ctx.setLineDash([]); }
      ctx.fillStyle = T.amber; ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.arc(X(pt[0]), Y(pt[1]), 6, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
      ctx.beginPath(); ctx.arc(X(p[0]), Y(p[1]), 7, 0, 7); ctx.fill();
      arrow(ctx, X(p[0]), Y(p[1]), X(p[0]) + v[0] / st.v * 40, Y(p[1]) - v[1] / st.v * 40, T.amber, 2);
      label(ctx, T, "scale: " + fmt(sc, "m") + " to the edge", SC.x + 6, SC.y + 14, "left", T.muted);
      // Doppler across the aperture
      const xs = [], fs = []; let lo = Infinity, hi = -Infinity, mean = 0;
      for (let i = 0; i <= 100; i++) { const x = -st.D / 2 + st.D * i / 100, f = fAt(x, p, v); xs.push(x); fs.push(f); lo = Math.min(lo, f); hi = Math.max(hi, f); mean += f / 101; }
      const res = 1 / (st.T * 1e-3), span = Math.max(hi - lo, res) * 1.4 + 1, y0 = mean - span / 2, y1 = mean + span / 2;
      ctx.fillStyle = T.panel; ctx.fillRect(PD.x, PD.y, PD.w, PD.h);
      ctx.fillStyle = T.dark ? "rgba(124,180,255,.12)" : "rgba(29,78,216,.08)"; ctx.fillRect(PD.x, mapY(PD, mean + res / 2, y0, y1), PD.w, Math.abs(mapY(PD, mean - res / 2, y0, y1) - mapY(PD, mean + res / 2, y0, y1)));
      axes(ctx, T, PD, -st.D / 2, st.D / 2, y0, y1, "element position (m)", "Doppler (Hz)", { ylOff: 40 });
      plotLines(ctx, PD, xs, [{ y: fs, c: T.acc, w: 2.4 }, { y: xs.map(() => fAt(0, p, v)), c: T.fg, w: 1.3, dash: [5, 4] }], -st.D / 2, st.D / 2, y0, y1);
      title(ctx, T, "Doppler at each element", PD.x, PD.y - 8);
      const vr = (v[0] * (-p[0]) + v[1] * (-p[1])) / st.r, vt = Math.sqrt(Math.max(0, st.v * st.v - vr * vr));
      const spread = hi - lo;
      readout.innerHTML = `Radial velocity <b>${fmt(vr, "m/s")}</b> (towards the array positive), transverse <b>${fmt(vt, "m/s")}</b> · Doppler spread across the aperture <b>${fmt(spread, "Hz")}</b> ` +
        `vs resolution 1/T = <b>${fmt(res, "Hz")}</b>: ${spread > res ? `<b>resolvable</b> (${fmt(spread / res)}× the resolution): the array sees the target's sideways motion` : "<b>not resolvable</b>: every element sees practically the same Doppler, as in the far field"}. ` +
        `For a target at broadside the spread is about (2/λ)·v<sub>t</sub>·D/r.`;
    }
    onTheme(draw);
  }

  // ================================================================== 15. transverse velocity estimation
  function nfVel(root) {
    const W = 760, H = 410, lam = C0 / 28e9, PRF = 4000, NS = 16;
    const st = { r: 5, D: 1, snr: 5, M: 64, vt: 3, vr: 1 };
    const s1 = sl("Distance", 1, 50, 0.5, st.r, v => fmt(v, "m"), v => { st.r = v; upd(); });
    const s2 = sl("Aperture", 0.1, 2, 0.05, st.D, v => fmt(v, "m"), v => { st.D = v; upd(); });
    const s3 = sl("SNR per pulse per subarray", -10, 20, 1, st.snr, v => v + " dB", v => { st.snr = v; upd(); });
    const s4 = sl("Pulses", 3, 8, 1, 6, v => String(1 << v), v => { st.M = 1 << v; upd(); });
    const s5 = sl("True transverse velocity", -5, 5, 0.1, st.vt, v => fmt(v, "m/s"), v => { st.vt = v; upd(); });
    const upd = throttled(draw);
    const { ctx, readout } = setup(root, W, H, [s1.row, s2.row, s3.row, s4.row, s5.row],
      "28 GHz, 16 subarrays along the aperture, PRF 4 kHz, target at broadside with radial velocity 1 m/s. Each subarray estimates its Doppler (periodogram peak); a least-squares fit of the Doppler profile gives both velocity components. Left: 300 estimates. Right: their predicted spread (Cramér–Rao bound) against distance.");
    const PS = { x: 70, y: 26, w: 300, h: 300 }, PC = { x: 440, y: 26, w: 290, h: 300 };
    function Amat(r, D) { const A = []; for (let i = 0; i < NS; i++) { const x = -D / 2 + D * i / (NS - 1), ux = x - 0, uy = -r, n = Math.hypot(ux, uy); A.push([2 / lam * ux / n, 2 / lam * uy / n]); } return A; }
    // velocity (vx, vy) with vy = -vr (towards the array), vx = vt
    function lsInv(A) { let a = 0, b = 0, c = 0; A.forEach(([p, q]) => { a += p * p; b += p * q; c += q * q; }); const d = a * c - b * b; return [c / d, -b / d, a / d, d]; }
    function crb(r) { const s = Math.pow(10, st.snr / 10), M = st.M, Tp = 1 / PRF, varf = 6 / ((2 * Math.PI) ** 2 * s * M * (M * M - 1) * Tp * Tp); const [i11, , i22] = lsInv(Amat(r, st.D)); return [Math.sqrt(varf * i11), Math.sqrt(varf * i22)]; }
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      const A = Amat(st.r, st.D), [i11, i12, i22] = lsInv(A), r = rng(31), sg = Math.pow(10, -st.snr / 20) / Math.SQRT2, v = [st.vt, -st.vr], est = [];
      for (let trial = 0; trial < 300; trial++) {
        let bx = 0, by = 0;
        for (let i = 0; i < NS; i++) {
          const f = A[i][0] * v[0] + A[i][1] * v[1], M = st.M, K = 8 * M, xr = new Float64Array(M), xi = new Float64Array(M);
          for (let m = 0; m < M; m++) { const ph = 2 * Math.PI * f * m / PRF; xr[m] = Math.cos(ph) + sg * gauss(r); xi[m] = Math.sin(ph) + sg * gauss(r); }
          // periodogram peak (8x zero padding) refined by a parabola through the log-magnitudes
          const P = spec(xr, xi, K); let kb = 0; for (let k = 1; k < K; k++) if (P[k] > P[kb]) kb = k;
          const la = Math.log(P[(kb + K - 1) % K] + 1e-30), lb = Math.log(P[kb] + 1e-30), lc = Math.log(P[(kb + 1) % K] + 1e-30), dk = 0.5 * (la - lc) / (la - 2 * lb + lc || 1);
          const fh = (kb + dk - K / 2) / K * PRF; bx += A[i][0] * fh; by += A[i][1] * fh;
        }
        est.push([i11 * bx + i12 * by, -(i12 * bx + i22 * by)]);    // (vt, vr)
      }
      const [cx, cy] = crb(st.r), half = Math.max(0.02, 4 * Math.max(cx, cy));
      const S = mk2(ctx, PS, st.vt - half, st.vt + half, st.vr - half, st.vr + half);
      ctx.fillStyle = T.panel; ctx.fillRect(PS.x, PS.y, PS.w, PS.h);
      axes(ctx, T, PS, st.vt - half, st.vt + half, st.vr - half, st.vr + half, "transverse velocity (m/s)", "radial velocity (m/s)", { ylOff: 40 });
      S.cloud(est, T.E, 1.6); S.cross([st.vt, st.vr], T.amber);
      ellipse(ctx, S, [st.vt, st.vr], [cx * cx, 0, cy * cy], 2, T.acc, 1.6);
      title(ctx, T, "300 estimates (2σ bound in green)", PS.x, PS.y - 8);
      const m = est.reduce((a, e) => [a[0] + e[0] / est.length, a[1] + e[1] / est.length], [0, 0]);
      const sx = Math.sqrt(est.reduce((a, e) => a + (e[0] - m[0]) ** 2, 0) / est.length), sy = Math.sqrt(est.reduce((a, e) => a + (e[1] - m[1]) ** 2, 0) / est.length);
      // CRB vs distance
      ctx.fillStyle = T.panel; ctx.fillRect(PC.x, PC.y, PC.w, PC.h);
      const lx0 = 0, lx1 = Math.log10(50), xs = [], ct = [], cr = [];
      for (let i = 0; i <= 120; i++) { const lx = lx0 + (lx1 - lx0) * i / 120, [a, b] = crb(Math.pow(10, lx)); xs.push(lx); ct.push(Math.log10(a)); cr.push(Math.log10(b)); }
      const ly0 = Math.floor(Math.min(...cr) - 0.3), ly1 = Math.ceil(Math.max(...ct) + 0.3);
      axes(ctx, T, PC, lx0, lx1, ly0, ly1, "", "std of the estimate (m/s)", { fx: () => "", fy: v => { const p = Math.pow(10, v); return p >= 1 ? String(+p.toFixed(0)) : p.toPrecision(1); }, ny: ly1 - ly0, ylOff: 40 });
      [1, 2, 5, 10, 20, 50].forEach(d => { const X = mapX(PC, Math.log10(d), lx0, lx1); ctx.fillStyle = T.muted; ctx.font = "10px Inter, sans-serif"; ctx.textAlign = "center"; ctx.fillText(String(d), X, PC.y + PC.h + 14); });
      label(ctx, T, "distance (m), log scale", PC.x + PC.w / 2, PC.y + PC.h + 32, "center");
      plotLines(ctx, PC, xs, [{ y: ct, c: T.H, w: 2 }, { y: cr, c: T.E, w: 2 }], lx0, lx1, ly0, ly1);
      vline(ctx, PC, mapX(PC, Math.log10(st.r), lx0, lx1), T.amber, [3, 3], 1.2);
      legend(ctx, T, PC.x + 10, PC.y + 18, [[T.H, "transverse", "line"], [T.E, "radial", "line"]]);
      readout.innerHTML = `Measured spread: transverse <b>${fmt(sx, "m/s")}</b> (bound ${fmt(cx, "m/s")}), radial <b>${fmt(sy, "m/s")}</b> (bound ${fmt(cy, "m/s")}) · ` +
        `the transverse error grows with distance roughly as r/D because it comes from the small change of viewing angle across the array; the radial error barely changes. ` +
        `A far-field radar has no transverse information at all (its error would be unbounded).`;
    }
    onTheme(draw); draw();
  }

  // ================================================================== 16. drone micro-Doppler
  function droneDemo(root) {
    const W = 760, H = 420, lam = C0 / 24e9, fs = 40e3, NT = 4096, cb = 0.7;
    const st = { nb: 2, rpm: 6000, L: 0.12, body: 0.5 };
    const s1 = selectCtrl("Blades per rotor", [["2", "2"], ["3", "3"], ["4", "4"]], v => { st.nb = +v; upd(); });
    const s2 = sl("Rotor speed", 1000, 9000, 100, st.rpm, v => v + " rpm", v => { st.rpm = v; upd(); });
    const s3 = sl("Blade length", 0.04, 0.25, 0.01, st.L, v => fmt(v * 100, "cm"), v => { st.L = v; upd(); });
    const s4 = sl("Body velocity", -10, 10, 0.5, 0, v => fmt(v, "m/s"), v => { st.body = v; upd(); });
    const upd = throttled(draw);
    const { ctx, readout } = setup(root, W, H, [s1.row, s2.row, s3.row, s4.row],
      "24 GHz continuous-wave radar sampled at 40 kHz, 0.1 s of one rotor. Left: spectrogram (Doppler against time). The body gives a steady line; each time a blade is perpendicular to the line of sight it gives a vertical flash. Right: the flash train and the estimates read off it.");
    const PS = { x: 60, y: 26, w: 420, h: 310 }, PF = { x: 540, y: 26, w: 190, h: 140 };
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      const rps = st.rpm / 60, Om = 2 * Math.PI * rps, re = new Float64Array(NT), im = new Float64Array(NT), r = rng(5);
      for (let n = 0; n < NT; n++) {
        const t = n / fs, pb = 4 * Math.PI / lam * st.body * t; let sr = 2 * Math.cos(pb), si = 2 * Math.sin(pb);
        for (let k = 0; k < st.nb; k++) {
          const ph = Om * t + 2 * Math.PI * k / st.nb, c = Math.cos(ph), x = 2 * st.L * cb * c / lam;
          const amp = 0.6 * sinc(x), p = 2 * Math.PI / lam * st.L * cb * c * 2 / 2 + pb;
          sr += amp * Math.cos(p); si += amp * Math.sin(p);
        }
        re[n] = sr + 0.01 * gauss(r); im[n] = si + 0.01 * gauss(r);
      }
      const Wn = 64, KF = 128, hop = 8, NF = Math.floor((NT - Wn) / hop) + 1, img = new Float64Array(NF * KF), flash = new Float64Array(NF), occ = new Float64Array(KF);
      for (let f = 0; f < NF; f++) {
        const a = re.subarray(f * hop, f * hop + Wn), b = im.subarray(f * hop, f * hop + Wn), P = spec(a, b, KF, hann);
        for (let k = 0; k < KF; k++) { img[(KF - 1 - k) * NF + f] = Math.sqrt(P[k]); occ[k] = Math.max(occ[k], P[k]); }
        let e = 0; for (let k = 0; k < KF; k++) if (Math.abs(k - KF / 2 - 2 * st.body / lam / fs * KF) > 4) e += P[k]; flash[f] = e;
      }
      heat(ctx, img, NF, KF, PS, -45);
      axes(ctx, T, PS, 0, NT / fs * 1e3, -fs / 2 / 1e3, fs / 2 / 1e3, "time (ms)", "Doppler (kHz)");
      title(ctx, T, "Spectrogram (1.6 ms window)", PS.x, PS.y - 8);
      // flash train and its period from the autocorrelation
      let mf = 0; flash.forEach(v => mf = Math.max(mf, v));
      ctx.fillStyle = T.panel; ctx.fillRect(PF.x, PF.y, PF.w, PF.h);
      axes(ctx, T, PF, 0, NT / fs * 1e3, 0, 1, "time (ms)", "", { ny: 1, nx: 3 });
      plotLines(ctx, PF, Array.from(flash, (_, i) => (i * hop + Wn / 2) / fs * 1e3), [{ y: Array.from(flash, v => v / mf), c: T.H, w: 1.4 }], 0, NT / fs * 1e3, 0, 1);
      title(ctx, T, "Blade-flash energy", PF.x, PF.y - 8);
      const mu = flash.reduce((a, b) => a + b, 0) / NF, ac = []; for (let l = 0; l < NF / 2; l++) { let s = 0; for (let i = 0; i + l < NF; i++) s += (flash[i] - mu) * (flash[i + l] - mu); ac.push(s); }
      let lag = 0; for (let l = 2; l < ac.length - 1; l++) if (ac[l] > ac[l - 1] && ac[l] >= ac[l + 1] && ac[l] > 0.3 * ac[0]) { lag = l; break; }
      const per = lag * hop / fs, rate = per ? 1 / per : NaN, flashesPerRev = st.nb % 2 ? 2 * st.nb : st.nb, rpsEst = rate / flashesPerRev;
      // maximum Doppler: highest bin within 30 dB of the strongest blade return
      const q25 = Array.from(occ).sort((a, b) => a - b)[Math.floor(KF / 4)], thr = 6 * q25; let kmax = KF / 2; for (let k = KF - 1; k > KF / 2; k--) if (occ[k] > thr) { kmax = k; break; }
      const fmax = (kmax - KF / 2) / KF * fs - 2 * st.body / lam, vtip = fmax * lam / (2 * cb), Lest = rpsEst ? vtip / (2 * Math.PI * rpsEst) : NaN;
      const tipTrue = 2 * Math.PI * rps * st.L, fTrue = 2 * tipTrue * cb / lam;
      ctx.strokeStyle = "#fff"; ctx.setLineDash([4, 4]); hline(ctx, PS, mapY(PS, (fTrue + 2 * st.body / lam) / 1e3, -fs / 2e3, fs / 2e3), "rgba(255,255,255,.7)", [4, 4], 1); ctx.setLineDash([]);
      const ali = fTrue + Math.abs(2 * st.body / lam) > fs / 2;
      label(ctx, T, "Estimates", PF.x, PF.y + PF.h + 34, "left", T.fg, "600 11px Inter, sans-serif");
      const lines = [`flash rate: ${fmt(rate, "Hz")} (true ${fmt(flashesPerRev * rps, "Hz")})`, `rotor speed: ${fmt(rpsEst * 60, "rpm")} (true ${st.rpm})`, `tip speed: ${fmt(vtip, "m/s")} (true ${fmt(tipTrue, "m/s")})`, `blade length: ${fmt(Lest * 100, "cm")} (true ${fmt(st.L * 100, "cm")})`];
      lines.forEach((t, i) => label(ctx, T, t, PF.x, PF.y + PF.h + 52 + 16 * i, "left", T.fg));
      readout.innerHTML = `Maximum blade Doppler 2·v<sub>tip</sub>·cos β/λ = <b>${fmt(fTrue / 1e3, "kHz")}</b> (dashed line; β = 45° elevation)${ali ? " — <b>beyond ±f<sub>s</sub>/2 = 20 kHz: the blade tips alias</b> and the length estimate fails" : ""} · ` +
        `${st.nb % 2 ? "an odd number of blades flashes 2N times per revolution (approaching and receding sides at different times)" : "an even number of blades flashes N times per revolution (opposite blades flash together)"}, ` +
        `so the blade count has to be known or inferred from the pattern. A bird's wing beat is far slower (a few hertz) and gives no flashes.`;
    }
    onTheme(draw); draw();
  }

  // ================================================================== 17. vital signs
  function vitalsDemo(root) {
    const W = 760, H = 430, lam = C0 / 60e9, fs = 20;
    const st = { br: 15, hr: 72, ha: 0.25, snr: 25, To: 30, seed: 1 };
    const s1 = sl("Breathing rate", 6, 30, 1, st.br, v => v + " /min", v => { st.br = v; upd(); });
    const s2 = sl("Heart rate", 50, 130, 1, st.hr, v => v + " /min", v => { st.hr = v; upd(); });
    const s3 = sl("Heartbeat displacement", 0.05, 0.6, 0.01, st.ha, v => fmt(v, "mm"), v => { st.ha = v; upd(); });
    const s4 = sl("SNR", 0, 40, 1, st.snr, v => v + " dB", v => { st.snr = v; upd(); });
    const s5 = sl("Observation time", 8, 60, 1, st.To, v => v + " s", v => { st.To = v; upd(); });
    const b = button("Breathe irregularly", () => { st.seed++; upd(); });
    const upd = throttled(draw);
    const { ctx, readout } = setup(root, W, H, [s1.row, s2.row, s3.row, s4.row, s5.row, b],
      "60 GHz radar, one range bin on the chest, 20 frames per second. Left: the IQ samples trace an arc as the chest moves (λ/2 = 2.5 mm per full turn). Right top: displacement from the unwrapped phase, and the heartbeat component after band-pass filtering (×5). Right bottom: spectrum with the breathing (blue) and heart (red) search bands.");
    const PI = { x: 40, y: 40, w: 200, h: 200 }, PT = { x: 300, y: 26, w: 430, h: 150 }, PF = { x: 300, y: 228, w: 430, h: 120 };
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      const n = Math.round(st.To * fs), r = rng(13 * st.seed), fr = st.br / 60, fh = st.hr / 60, Ar = 4, sg = Math.pow(10, -st.snr / 20) / Math.SQRT2;
      const x = new Float64Array(n), I = new Float64Array(n), Q = new Float64Array(n);
      let ph = 0, phh = r() * 6;
      for (let k = 0; k < n; k++) {
        const t = k / fs; ph += 2 * Math.PI * fr * (1 + (st.seed > 1 ? 0.12 * Math.sin(2 * Math.PI * 0.03 * t + st.seed) : 0)) / fs;
        x[k] = Ar * (Math.sin(ph) + 0.25 * Math.sin(2 * ph + 0.5) + 0.08 * Math.sin(3 * ph + 1)) + st.ha * Math.sin(2 * Math.PI * fh * t + phh);
        const p = 4 * Math.PI * x[k] / (lam * 1e3) + 0.9; I[k] = 0.5 + Math.cos(p) + sg * gauss(r); Q[k] = -0.3 + Math.sin(p) + sg * gauss(r);   // static clutter offset in the same bin
      }
      // DC (static clutter) removal by circle centre = mean, then phase unwrap
      let mi = 0, mq = 0; for (let k = 0; k < n; k++) { mi += I[k] / n; mq += Q[k] / n; }
      const d = new Float64Array(n); let prev = 0, acc = 0;
      for (let k = 0; k < n; k++) { const a = Math.atan2(Q[k] - mq, I[k] - mi); if (k) { let dd = a - prev; while (dd > Math.PI) dd -= 2 * Math.PI; while (dd < -Math.PI) dd += 2 * Math.PI; acc += dd; } else acc = a; prev = a; d[k] = acc * lam * 1e3 / (4 * Math.PI); }
      // spectrum
      const K = 8192, re = new Float64Array(n), im = new Float64Array(n), md = d.reduce((a, b) => a + b, 0) / n; for (let k = 0; k < n; k++) re[k] = d[k] - md;
      const P = spec(re, im, K, hann), fx = [], py = []; let pmx = 0;
      for (let k = K / 2; k < K; k++) { const f = (k - K / 2) / K * fs; if (f > 3) break; fx.push(f * 60); py.push(P[k]); pmx = Math.max(pmx, P[k]); }
      const band = (lo, hi) => { let best = -1, bf = 0; fx.forEach((f, i) => { if (f >= lo && f <= hi && py[i] > best) { best = py[i]; bf = f; } }); return bf; };
      const brE = band(6, 36), hrE = band(48, 150);
      // heartbeat component by FFT band-pass (0.8 to 2.5 Hz)
      const R2 = new Float64Array(nextPow2(n)), I2 = new Float64Array(R2.length); for (let k = 0; k < n; k++) R2[k] = re[k];
      fft(R2, I2); for (let k = 0; k < R2.length; k++) { const f = Math.min(k, R2.length - k) / R2.length * fs; if (f < 0.75 || f > 2.5) { R2[k] = 0; I2[k] = 0; } }
      fft(R2, I2, true); const hb = Array.from({ length: n }, (_, k) => R2[k] / R2.length * 5);
      // IQ plane
      ctx.fillStyle = T.panel; ctx.fillRect(PI.x, PI.y, PI.w, PI.h);
      const sx = v => PI.x + PI.w / 2 + v * PI.w / 5, sy = v => PI.y + PI.h / 2 - v * PI.h / 5;
      ctx.strokeStyle = T.grid; ctx.beginPath(); ctx.moveTo(PI.x, sy(0)); ctx.lineTo(PI.x + PI.w, sy(0)); ctx.moveTo(sx(0), PI.y); ctx.lineTo(sx(0), PI.y + PI.h); ctx.stroke();
      ctx.fillStyle = T.E; for (let k = 0; k < n; k += 2) ctx.fillRect(sx(I[k]) - 1, sy(Q[k]) - 1, 2, 2);
      ctx.fillStyle = T.amber; ctx.beginPath(); ctx.arc(sx(mi), sy(mq), 4, 0, 7); ctx.fill();
      title(ctx, T, "IQ samples (I across, Q up)", PI.x, PI.y - 10);
      label(ctx, T, "orange: static clutter (removed)", PI.x, PI.y + PI.h + 16, "left", T.muted);
      // displacement
      ctx.fillStyle = T.panel; ctx.fillRect(PT.x, PT.y, PT.w, PT.h);
      const tx = Array.from({ length: n }, (_, k) => k / fs), ymax = Ar * 1.5 + 1;
      axes(ctx, T, PT, 0, st.To, -ymax, ymax, "time (s)", "mm", { ny: 4, ylOff: 30 });
      plotLines(ctx, PT, tx, [{ y: Array.from(d, v => v - md), c: T.E, w: 1.4 }, { y: hb, c: T.H, w: 1.4 }], 0, st.To, -ymax, ymax);
      title(ctx, T, "Chest displacement (blue) and heartbeat component ×5 (red)", PT.x, PT.y - 8);
      // spectrum
      ctx.fillStyle = T.panel; ctx.fillRect(PF.x, PF.y, PF.w, PF.h);
      const bandRect = (lo, hi, c) => { ctx.fillStyle = c; ctx.fillRect(mapX(PF, lo, 0, 180), PF.y, mapX(PF, hi, 0, 180) - mapX(PF, lo, 0, 180), PF.h); };
      bandRect(6, 36, T.dark ? "rgba(124,180,255,.12)" : "rgba(29,78,216,.07)"); bandRect(48, 150, T.dark ? "rgba(255,123,138,.12)" : "rgba(194,24,91,.07)");
      axes(ctx, T, PF, 0, 180, -60, 0, "rate (per minute)", "dB", { ny: 3, ylOff: 30 });
      plotLines(ctx, PF, fx, [{ y: py.map(v => db(v / pmx)), c: T.acc, w: 1.6 }], 0, 180, -60, 0);
      [[brE, T.E], [hrE, T.H]].forEach(([f, c]) => vline(ctx, PF, mapX(PF, f, 0, 180), c, [3, 3], 1.4));
      const okH = Math.abs(hrE - st.hr) <= 3, harm = [2, 3, 4].map(h => h * st.br).find(h => Math.abs(h - hrE) <= 2);
      readout.innerHTML = `Breathing <b>${fmt(brE, "/min")}</b> (true ${st.br}) · heart <b>${fmt(hrE, "/min")}</b> (true ${st.hr}) — ${okH ? "<b>correct</b>" : "<b>wrong</b>"}` +
        (!okH && harm ? `: the radar locked onto the <b>${["", "", "2nd", "3rd", "4th"][Math.round(harm / st.br)]} harmonic of breathing</b>, a classic failure; longer windows, harmonic cancellation or tracking help` : "") +
        ` · frequency resolution 60/T = <b>${fmt(60 / st.To, "/min")}</b>. The heartbeat moves the chest about ${fmt(st.ha, "mm")}, ${fmt(Ar / st.ha, "")}× less than breathing: a phase swing of only ±${fmt(4 * Math.PI * st.ha / (lam * 1e3) * 180 / Math.PI, "°")}.`;
    }
    onTheme(draw); draw();
  }

  // ================================================================== 18. in-cabin sensing
  function cabinDemo(root) {
    const W = 760, H = 450, fc = 60e9, lam = C0 / fc, B = 4e9, k2 = 4 * Math.PI / lam, dr = 0.0025, NRB = 1300, KF = 16, fsF = 2;
    const seats = [["Driver", -0.42, 0.95], ["Front passenger", 0.42, 0.95], ["Rear left", -0.5, 1.95], ["Rear middle", 0, 1.95], ["Rear right", 0.5, 1.95]];
    const st = { occ: ["adult", "empty", "child", "empty", "bag"], D: 0.1, view: "motion" };
    const sels = seats.map((s, i) => { const c = selectCtrl(s[0], [["empty", "empty"], ["adult", "adult"], ["child", "sleeping child"], ["bag", "bag / object"]], v => { st.occ[i] = v; upd(); }); c.sel.value = st.occ[i]; return c; });
    const sD = sl("Array length", 0.02, 0.15, 0.005, st.D, v => fmt(v * 100, "cm"), v => { st.D = v; upd(); });
    const sV = selectCtrl("Map", [["motion", "breathing map, near-field focusing"], ["ff", "breathing map, far-field beamforming"], ["static", "static reflectivity image"]], v => { st.view = v; upd(); });
    sV.sel.value = "motion";
    const upd = throttled(draw);
    const { ctx, readout } = setup(root, W, H, sels.map(s => s.row).concat([sD.row, sV.row]),
      "Top view of a car cabin with a 60 GHz radar (4 GHz bandwidth, so 3.75 cm range resolution) and a linear array on the dashboard. The image is formed by back-projection. The breathing map keeps only what changes over 8 s, so seats and bags disappear; each seat is declared occupied if its breathing energy is high enough.");
    const PM = { x: 40, y: 26, w: 300, h: 384 }, X0 = -0.9, X1 = 0.9, Y0 = 0.25, Y1 = 2.55, NX = 72, NY = 92;
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      const N = Math.max(2, Math.round(st.D / (lam / 4)) + 1), ex = Array.from({ length: N }, (_, n) => -st.D / 2 + st.D * n / (N - 1)), r = rng(19);
      const scat = [];
      seats.forEach(([, x, y], i) => {
        scat.push({ x, y: y + 0.3, a: 0.6, amp: 0, f: 0 });                                   // seat back (static)
        const o = st.occ[i];
        if (o === "bag") scat.push({ x: x + 0.03, y: y - 0.05, a: 0.9, amp: 0, f: 0 });
        if (o === "adult" || o === "child") for (let j = -1; j <= 1; j++) scat.push({ x: x + j * (o === "adult" ? 0.07 : 0.04), y: y + (o === "child" ? 0.05 : 0), a: o === "adult" ? 0.8 : 0.45, amp: o === "adult" ? 0.004 : 0.002, f: o === "adult" ? 0.25 : 0.45, ph: i + j });
      });
      // range-compressed profiles per element and frame (only near each scatterer)
      const PR = new Float64Array(KF * N * NRB), PI = new Float64Array(KF * N * NRB), half = Math.round(12 * C0 / (2 * B) / dr);
      for (let k = 0; k < KF; k++) for (let n = 0; n < N; n++) {
        const o = (k * N + n) * NRB;
        for (const s of scat) {
          const dy = s.amp * Math.sin(2 * Math.PI * s.f * k / fsF + (s.ph || 0)), R = Math.hypot(s.x - ex[n], s.y + dy), c0 = Math.round(R / dr), ph = -k2 * R;
          for (let b = Math.max(0, c0 - half); b < Math.min(NRB, c0 + half); b++) { const a = s.a * sinc(2 * B * (b * dr - R) / C0); PR[o + b] += a * Math.cos(ph); PI[o + b] += a * Math.sin(ph); }
        }
        for (let b = 0; b < NRB; b += 7) { PR[o + b] += 0.01 * gauss(r); PI[o + b] += 0.01 * gauss(r); }
      }
      const img = new Float64Array(NX * NY), seatE = seats.map(() => 0), fr = new Float64Array(KF), fi = new Float64Array(KF);
      for (let a = 0; a < NY; a++) for (let b = 0; b < NX; b++) {
        const x = X0 + (X1 - X0) * (b + 0.5) / NX, y = Y1 - (Y1 - Y0) * (a + 0.5) / NY, rq = Math.hypot(x, y), sq = x / rq;
        fr.fill(0); fi.fill(0);
        for (let n = 0; n < N; n++) {
          const R = st.view === "ff" ? rq - ex[n] * sq : Math.hypot(x - ex[n], y), u = R / dr, i0 = Math.floor(u), w = u - i0; if (i0 < 0 || i0 >= NRB - 1) continue;
          const c = Math.cos(k2 * R), s = Math.sin(k2 * R);
          for (let k = 0; k < KF; k++) { const o = (k * N + n) * NRB + i0, pr = PR[o] * (1 - w) + PR[o + 1] * w, pi = PI[o] * (1 - w) + PI[o + 1] * w; fr[k] += pr * c - pi * s; fi[k] += pr * s + pi * c; }
        }
        let mr = 0, mi = 0; for (let k = 0; k < KF; k++) { mr += fr[k] / KF; mi += fi[k] / KF; }
        let val;
        if (st.view === "static") val = Math.hypot(mr, mi);
        else { let e = 0; for (let k = 0; k < KF; k++) e += (fr[k] - mr) ** 2 + (fi[k] - mi) ** 2; val = Math.sqrt(e / KF); }
        img[a * NX + b] = val;
        seats.forEach(([, sx, sy], i) => { if (Math.hypot(x - sx, y - sy) < 0.2) seatE[i] = Math.max(seatE[i], val); });
      }
      heat(ctx, img, NX, NY, PM, st.view === "static" ? -30 : -25);
      const S = { sx: x => mapX(PM, x, X0, X1), sy: y => mapY(PM, y, Y0, Y1) };
      ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.lineWidth = 1.2; roundRect(ctx, S.sx(-0.85), S.sy(2.5), S.sx(0.85) - S.sx(-0.85), S.sy(0.3) - S.sy(2.5), 14); ctx.stroke();
      const mxE = Math.max(...seatE) || 1, occTrue = st.occ.map(o => o === "adult" || o === "child"), dec = seatE.map(e => st.view !== "static" && e > 0.3 * mxE);
      seats.forEach(([, x, y], i) => {
        ctx.strokeStyle = dec[i] ? "#2fb36a" : "rgba(255,255,255,.6)"; ctx.lineWidth = dec[i] ? 2.4 : 1; ctx.setLineDash(dec[i] ? [] : [3, 3]);
        roundRect(ctx, S.sx(x - 0.22), S.sy(y + 0.38), S.sx(x + 0.22) - S.sx(x - 0.22), S.sy(y - 0.2) - S.sy(y + 0.38), 6); ctx.stroke(); ctx.setLineDash([]);
      });
      ctx.fillStyle = T.E; ctx.fillRect(S.sx(-st.D / 2) - 1, S.sy(Y0) - 4, Math.max(3, S.sx(st.D / 2) - S.sx(-st.D / 2)), 4);
      label(ctx, T, "radar", S.sx(0), S.sy(Y0) + 14, "center", T.E);
      title(ctx, T, st.view === "motion" ? "Breathing map (near-field focusing)" : st.view === "ff" ? "Breathing map (far-field beamforming)" : "Static reflectivity image", PM.x, PM.y - 8);
      const tx = 380; label(ctx, T, "Seat", tx, 50, "left", T.fg, "600 11px Inter, sans-serif"); label(ctx, T, "Truth", tx + 130, 50, "left", T.fg, "600 11px Inter, sans-serif"); label(ctx, T, "Radar says", tx + 240, 50, "left", T.fg, "600 11px Inter, sans-serif");
      let errs = 0;
      seats.forEach(([name], i) => {
        const y = 74 + 24 * i, ok = dec[i] === occTrue[i]; if (!ok) errs++;
        label(ctx, T, name, tx, y); label(ctx, T, { empty: "empty", adult: "adult", child: "sleeping child", bag: "bag" }[st.occ[i]], tx + 130, y);
        label(ctx, T, st.view === "static" ? "—" : dec[i] ? "occupied" : "empty", tx + 240, y, "left", st.view === "static" ? T.muted : ok ? "#2fb36a" : "#e5484d", "600 10.5px Inter, sans-serif");
      });
      const dF = 2 * st.D * st.D / lam, perr = k2 * st.D * st.D / 8 / 1.0;
      [`${N} monostatic elements at λ/4 (= a λ/2 MIMO virtual array)`, `Fraunhofer distance 2D²/λ: ${fmt(dF, "m")}`, `Angular resolution ≈ λ/(2D): ${fmt(lam / (2 * st.D) * 180 / Math.PI, "°")}`, `Far-field phase error at 1 m: ${fmt(perr, "rad")}`].forEach((t, i) => label(ctx, T, t, tx, 230 + 18 * i, "left", T.muted));
      readout.innerHTML = st.view === "static" ? `The static image shows <b>everything that reflects</b>: seat backs, bags and people look alike. Switch to a breathing map to separate the living from the objects.` :
        `Decisions: <b>${5 - errs} of 5 seats correct</b>. ` + (st.view === "ff" ?
          (perr > 1.5 ? `The front seats are only ${fmt(dF > 1 ? 1 : dF, "m")} away, inside the Fraunhofer distance (${fmt(dF, "m")}): plane-wave beamforming leaves a phase error of ${fmt(perr, "rad")} across the array and the spots blur. Switch to near-field focusing.` :
            `With such a small array the far-field model is still adequate; enlarge the array to see it fail.`) :
          `The child breathes faster and moves its chest less, but at 60 GHz even 2 mm is a large phase change (λ/2 = 2.5 mm). A larger array sharpens the angle, but only if the processing uses spherical wavefronts.`);
    }
    onTheme(draw); draw();
  }

  // ================================================================== W1. the ambiguity function
  const BARKER = { 2: [1, -1], 3: [1, 1, -1], 4: [1, 1, -1, 1], 5: [1, 1, 1, -1, 1], 7: [1, 1, 1, -1, -1, 1, -1],
    11: [1, 1, 1, -1, -1, -1, 1, -1, -1, 1, -1], 13: [1, 1, 1, 1, 1, -1, -1, 1, 1, -1, 1, -1, 1] };
  // chip phases (radians) of a few codes
  function codePhases(name, N) {
    const ph = [];
    if (name === "barker") BARKER[N].forEach(c => ph.push(c > 0 ? 0 : Math.PI));
    else if (name === "frank") { const M = Math.round(Math.sqrt(N)); for (let i = 0; i < M; i++) for (let j = 0; j < M; j++) ph.push(2 * Math.PI * i * j / M); }
    else if (name === "p4") for (let i = 0; i < N; i++) ph.push(Math.PI * i * i / N - Math.PI * i);
    else if (name === "random") { const r = rng(1234 + N); for (let i = 0; i < N; i++) ph.push(r() < 0.5 ? 0 : Math.PI); }
    return ph;
  }
  // one pulse of duration T sampled with about 128 samples; returns {re, im}
  function ambWave(kind, BT) {
    let re = [], im = [];
    const push = p => { re.push(Math.cos(p)); im.push(Math.sin(p)); };
    if (kind === "rect") for (let n = 0; n < 100; n++) push(0);
    else if (kind === "lfm") { const N = 128; for (let n = 0; n < N; n++) { const t = (n + 0.5) / N - 0.5; push(Math.PI * BT * t * t); } }
    else if (kind === "costas") { const c = [0, 1, 5, 3, 6, 2, 4], L = 18; c.forEach(f => { for (let n = 0; n < L; n++) push(2 * Math.PI * f * n / L); }); }
    else {
      const [nm, N] = { barker13: ["barker", 13], frank16: ["frank", 16], random64: ["random", 64] }[kind];
      const ph = codePhases(nm, N), spc = Math.floor(128 / N); ph.forEach(p => { for (let k = 0; k < spc; k++) push(p); });
    }
    return { re: Float64Array.from(re), im: Float64Array.from(im) };
  }
  // chi(k, nu) for delays k (samples) and Doppler nu (cycles over the pulse), normalised to chi(0,0) = 1
  function ambiguity(u, ks, nus) {
    const N = u.re.length, E = u.re.reduce((s, v, i) => s + v * v + u.im[i] * u.im[i], 0), out = new Float64Array(ks.length * nus.length);
    const cr = new Float64Array(N), ci = new Float64Array(N);
    nus.forEach((nu, j) => {
      for (let n = 0; n < N; n++) { cr[n] = Math.cos(2 * Math.PI * nu * n / N); ci[n] = Math.sin(2 * Math.PI * nu * n / N); }
      ks.forEach((k, i) => {
        let sr = 0, si = 0;
        for (let n = Math.max(0, k); n < Math.min(N, N + k); n++) {
          const ar = u.re[n], ai = u.im[n], br = u.re[n - k], bi = -u.im[n - k];          // u[n] u*[n-k]
          const pr = ar * br - ai * bi, pi = ar * bi + ai * br;
          sr += pr * cr[n] - pi * ci[n]; si += pr * ci[n] + pi * cr[n];
        }
        out[j * ks.length + i] = Math.hypot(sr, si) / E;
      });
    });
    return out;
  }
  function ambDemo(root) {
    const W = 760, H = 410;
    const st = { kind: "lfm", BT: 20, span: 12, nu0: 3 };
    const s0 = selectCtrl("Waveform", [["lfm", "linear FM chirp"], ["rect", "plain rectangular pulse"], ["barker13", "Barker 13 (binary phase code)"],
      ["frank16", "Frank 16 (polyphase code)"], ["random64", "random binary code, 64 chips"], ["costas", "Costas 7 (frequency hops)"]], v => { st.kind = v; upd(); });
    s0.sel.value = st.kind;
    const s1 = sl("Chirp time–bandwidth BT", 2, 50, 1, st.BT, v => String(v), v => { st.BT = v; upd(); });
    const s2 = sl("Doppler span shown", 2, 40, 1, st.span, v => "± " + v + " / T", v => { st.span = v; st.nu0 = Math.min(st.nu0, v); upd(); });
    const s3 = sl("Target Doppler (cut)", 0, 40, 0.25, st.nu0, v => fmt(v) + " / T", v => { st.nu0 = v; upd(); });
    const upd = throttled(draw);
    const { ctx, readout } = setup(root, W, H, [s0.row, s1.row, s2.row, s3.row],
      "Left: the ambiguity function |χ(τ, ν)|, the matched-filter output for an echo with delay offset τ and Doppler offset ν (pulse length T). Right: cuts along delay at zero Doppler (blue) and at the target Doppler (green), and along Doppler at zero delay.");
    const PH = { x: 62, y: 28, w: 300, h: 300 }, PC = { x: 440, y: 28, w: 300, h: 135 }, PD = { x: 440, y: 222, w: 300, h: 106 };
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      const u = ambWave(st.kind, st.BT), N = u.re.length, nu0 = Math.min(st.nu0, st.span);
      const ks = []; for (let k = -(N - 1); k <= N - 1; k++) ks.push(k);
      const NY = 121, nus = []; for (let j = 0; j < NY; j++) nus.push(st.span - 2 * st.span * j / (NY - 1));   // top row = +span
      const A = ambiguity(u, ks, nus);
      heat(ctx, A, ks.length, NY, PH, -40, 1);
      axes(ctx, T, PH, -1, 1, -st.span, st.span, "delay offset τ / T", "Doppler offset ν·T", { ylOff: 34 });
      title(ctx, T, "|χ(τ, ν)| (dB)", PH.x, PH.y - 8); colorbar(ctx, T, PH.x + PH.w - 110, PH.y - 16, 110, -40);
      hline(ctx, PH, mapY(PH, nu0, -st.span, st.span), "#fff", [4, 3], 1);
      // cuts
      const c0 = ambiguity(u, ks, [0]), c1 = ambiguity(u, ks, [nu0]), xs = ks.map(k => k / N);
      const ND = 241, nd = [], ndx = []; for (let j = 0; j < ND; j++) { const v = -st.span + 2 * st.span * j / (ND - 1); ndx.push(v); nd.push(v); }
      const cd = ambiguity(u, [0], nd);
      ctx.fillStyle = T.panel; ctx.fillRect(PC.x, PC.y, PC.w, PC.h);
      axes(ctx, T, PC, -1, 1, -40, 0, "delay offset τ / T", "dB", { ny: 4, ylOff: 30 });
      plotLines(ctx, PC, xs, [{ y: Array.from(c0, v => 20 * Math.log10(v + 1e-9)), c: T.E, w: 1.6 }, { y: Array.from(c1, v => 20 * Math.log10(v + 1e-9)), c: T.acc, w: 1.6 }], -1, 1, -40, 0);
      title(ctx, T, "Range response at ν = 0 and at the target Doppler", PC.x, PC.y - 8);
      legend(ctx, T, PC.x + PC.w - 96, PC.y + 14, [[T.E, "ν = 0", "line"], [T.acc, "ν = " + fmt(nu0) + "/T", "line"]]);
      ctx.fillStyle = T.panel; ctx.fillRect(PD.x, PD.y, PD.w, PD.h);
      axes(ctx, T, PD, -st.span, st.span, -40, 0, "Doppler offset ν·T", "dB", { ny: 4, ylOff: 30 });
      plotLines(ctx, PD, ndx, [{ y: Array.from(cd, v => 20 * Math.log10(v + 1e-9)), c: T.violet, w: 1.6 }], -st.span, st.span, -40, 0);
      title(ctx, T, "Doppler response at τ = 0", PD.x, PD.y - 8);
      // numbers
      let im0 = 0; for (let i = 0; i < c0.length; i++) if (c0[i] > c0[im0]) im0 = i;
      let a = im0; while (a > 0 && c0[a - 1] < c0[a]) a--; let b = im0; while (b < c0.length - 1 && c0[b + 1] < c0[b]) b++;
      let psl = 0; for (let i = 0; i < c0.length; i++) if (i < a || i > b) psl = Math.max(psl, c0[i]);
      let i1 = 0; for (let i = 0; i < c1.length; i++) if (c1[i] > c1[i1]) i1 = i;
      const w3 = width3(Array.from(c0), xs), loss = -20 * Math.log10(c1[i1]), shift = xs[i1];
      readout.innerHTML = `Zero-Doppler mainlobe (−3 dB) <b>${fmt(w3, "T")}</b> wide · peak sidelobe <b>${psl > 0 ? fmt(20 * Math.log10(psl), "dB") : "none"}</b> · ` +
        `at ν = ${fmt(nu0)}/T the peak drops by <b>${fmt(loss, "dB")}</b>` + (Math.abs(shift) > 1.5 / N ? ` and moves to τ = <b>${fmt(shift, "T")}</b>` : " and stays at τ = 0") + ". " +
        ({ lfm: "The ridge is tilted: Doppler is mistaken for a small range shift, but the echo is not lost (Doppler tolerant).",
          rect: "One wide triangle in delay: resolution is set by the pulse length, and Doppler resolution by 1/T.",
          barker13: "A sharp peak with −22 dB sidelobes, but the peak collapses once the Doppler phase turns by a large fraction of a cycle across the pulse.",
          frank16: "Polyphase codes have low sidelobes and, like the chirp they approximate, a tilted ridge that tolerates some Doppler.",
          random64: "Close to a thumbtack: one narrow peak on a flat floor near −10·log(64) ≈ −18 dB. Resolves in both delay and Doppler, at the price of the floor.",
          costas: "Frequency hops in a Costas order: a thumbtack with low, evenly spread sidelobes, good in both delay and Doppler." })[st.kind];
      s1.row.style.display = st.kind === "lfm" ? "" : "none";
    }
    onTheme(draw); draw();
  }

  // ================================================================== W2. phase-coded waveforms
  function pcodeDemo(root) {
    const W = 760, H = 420;
    const st = { code: "barker-13", nu: 0, weak: -25, off: 9, filt: "mf" };
    const s0 = selectCtrl("Code", [["barker-13", "Barker 13"], ["barker-7", "Barker 7"], ["barker-5", "Barker 5"], ["frank-16", "Frank 16"], ["frank-64", "Frank 64"],
      ["p4-64", "P4 64"], ["random-64", "random binary 64"]], v => { st.code = v; upd(); });
    const s1 = selectCtrl("Receive filter", [["mf", "matched filter"], ["ls", "mismatched filter (least squares, 3× longer)"]], v => { st.filt = v; upd(); });
    const s2 = sl("Doppler across the pulse", 0, 1, 0.01, st.nu, v => fmt(v) + " cycles", v => { st.nu = v; upd(); });
    const s3 = sl("Weak target level", -50, 0, 1, st.weak, v => v + " dB", v => { st.weak = v; upd(); });
    const s4 = sl("Weak target offset", 1, 40, 1, st.off, v => v + " chips", v => { st.off = v; upd(); });
    const upd = throttled(draw);
    const { ctx, readout } = setup(root, W, H, [s0.row, s1.row, s2.row, s3.row, s4.row],
      "Top: the phase of each chip. Bottom: the receiver output, one sample per chip, for a strong target alone (grey) and for the strong target plus a weaker one (green; the orange lines mark its range and level). The Doppler shift applies to both echoes.");
    const P1 = { x: 64, y: 26, w: 670, h: 84 }, P2 = { x: 64, y: 172, w: 670, h: 180 };
    const cache = {};
    function lsFilter(cr, ci) {                       // least-squares mismatched filter of length 3N, peak at the middle
      const N = cr.length, L = 3 * N, M = N + L - 1, key = st.code;
      if (cache[key]) return cache[key];
      const Ar = new Float64Array(L * L), Ai = new Float64Array(L * L), br = new Float64Array(L), bi = new Float64Array(L), mid = (M - 1) / 2;
      // conv matrix C[m][l] = c[m - l]; A = C^H C, b = C^H d with d = delta at mid
      for (let p = 0; p < L; p++) for (let q = 0; q < L; q++) {
        let sr = 0, si = 0;
        for (let m = Math.max(p, q); m < Math.min(p, q) + N; m++) { const ar = cr[m - p], ai = -ci[m - p], xr = cr[m - q], xi = ci[m - q]; sr += ar * xr - ai * xi; si += ar * xi + ai * xr; }
        Ar[p * L + q] = sr; Ai[p * L + q] = si;
      }
      for (let p = 0; p < L; p++) { const k = mid - p; if (k >= 0 && k < N) { br[p] = cr[k]; bi[p] = -ci[k]; } Ar[p * L + p] += 1e-6 * N; }
      const [Ir, Ii] = cinv(Ar, Ai, L), h = cmatvec(Ir, Ii, L, br, bi);
      return (cache[key] = h);
    }
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      const [nm, Ns] = st.code.split("-"), N = +Ns, ph = codePhases(nm, N);
      const cr = Float64Array.from(ph, Math.cos), ci = Float64Array.from(ph, Math.sin);
      // filter h (convolution, so the matched filter is the time-reversed conjugate)
      let hr, hi;
      if (st.filt === "mf") { hr = new Float64Array(N); hi = new Float64Array(N); for (let n = 0; n < N; n++) { hr[n] = cr[N - 1 - n]; hi[n] = -ci[N - 1 - n]; } }
      else [hr, hi] = lsFilter(cr, ci);
      const L = hr.length, pad = 50, len = N + 2 * pad + 45, a2 = Math.pow(10, st.weak / 20);
      const rx = (withWeak) => {
        const xr = new Float64Array(len), xi = new Float64Array(len);
        const add = (d, amp, ph0) => { for (let n = 0; n < N; n++) { const p = ph[n] + 2 * Math.PI * st.nu * n / N + ph0; xr[d + n] += amp * Math.cos(p); xi[d + n] += amp * Math.sin(p); } };
        add(pad, 1, 0); if (withWeak) add(pad + st.off, a2, 0.7);
        return [xr, xi];
      };
      const conv = ([xr, xi]) => { const out = new Float64Array(len + L - 1); for (let m = 0; m < out.length; m++) { let sr = 0, si = 0; for (let l = 0; l < L; l++) { const k = m - l; if (k < 0 || k >= len) continue; sr += hr[l] * xr[k] - hi[l] * xi[k]; si += hr[l] * xi[k] + hi[l] * xr[k]; } out[m] = Math.hypot(sr, si); } return out; };
      const yA = conv(rx(false)), yB = conv(rx(true));
      // reference peak: zero Doppler, strong target alone
      const st0 = st.nu; st.nu = 0; const yR = conv(rx(false)); st.nu = st0;
      let pk = 0, ipk = 0; for (let i = 0; i < yR.length; i++) if (yR[i] > pk) { pk = yR[i]; ipk = i; }
      const xs = [], dA = [], dB = []; for (let i = 0; i < yA.length; i++) { const c = i - ipk; if (c < -N - 5 || c > N + 45) continue; xs.push(c); dA.push(20 * Math.log10(yA[i] / pk + 1e-9)); dB.push(20 * Math.log10(yB[i] / pk + 1e-9)); }
      // chips
      ctx.fillStyle = T.panel; ctx.fillRect(P1.x, P1.y, P1.w, P1.h);
      axes(ctx, T, P1, 0, N, -180, 180, "chip", "phase (°)", { ny: 2, ylOff: 34 });
      const bw = P1.w / N;
      ph.forEach((p, n) => { let d = ((p * 180 / Math.PI + 180) % 360 + 360) % 360 - 180; const y0 = mapY(P1, 0, -180, 180), y1 = mapY(P1, d, -180, 180); ctx.fillStyle = d >= 0 ? T.E : T.H; ctx.fillRect(P1.x + n * bw + bw * 0.12, Math.min(y0, y1), Math.max(1, bw * 0.76), Math.max(1.5, Math.abs(y1 - y0))); });
      title(ctx, T, `${nm[0].toUpperCase() + nm.slice(1)} code, ${N} chips: phase of each chip`, P1.x, P1.y - 8);
      // output
      ctx.fillStyle = T.panel; ctx.fillRect(P2.x, P2.y, P2.w, P2.h);
      const x0 = -N - 5, x1 = N + 45;
      axes(ctx, T, P2, x0, x1, -60, 0, "delay (chips) relative to the strong target", "output (dB)", { ny: 6 });
      const stems = (ys, c, dx, lw) => { ctx.strokeStyle = c; ctx.fillStyle = c; ctx.lineWidth = lw; xs.forEach((x, i) => { const v = Math.max(-60, ys[i]); if (v <= -59.9) return; const X = mapX(P2, x, x0, x1) + dx, Y = mapY(P2, v, -60, 0); ctx.beginPath(); ctx.moveTo(X, P2.y + P2.h); ctx.lineTo(X, Y); ctx.stroke(); ctx.fillRect(X - 1.6, Y - 1.6, 3.2, 3.2); }); };
      ctx.save(); ctx.beginPath(); ctx.rect(P2.x, P2.y, P2.w, P2.h); ctx.clip(); stems(dA, T.line, -1.5, 1); stems(dB, T.acc, 1.5, 1.6); ctx.restore();
      vline(ctx, P2, mapX(P2, st.off, x0, x1), T.amber, [3, 3], 1);
      hline(ctx, P2, mapY(P2, st.weak, -60, 0), T.amber, [2, 4], 1);
      title(ctx, T, "Receiver output (0 dB = matched-filter peak, no Doppler)", P2.x, P2.y - 8);
      // metrics on the strong-target-alone output at this Doppler
      let mA = 0, iA = 0; for (let i = 0; i < yA.length; i++) if (yA[i] > mA) { mA = yA[i]; iA = i; }
      let psl = 0; for (let i = 0; i < yA.length; i++) if (Math.abs(i - iA) >= 1) psl = Math.max(psl, yA[i]);
      const pslDb = 20 * Math.log10(psl / mA), lossDb = -20 * Math.log10(mA / pk);
      // SNR loss of the filter: |h . s|^2 / (|h|^2 |s|^2)
      let hs_r = 0, hs_i = 0, hh = 0; for (let l = 0; l < L; l++) hh += hr[l] * hr[l] + hi[l] * hi[l];
      for (let n = 0; n < N; n++) { const l = (st.filt === "mf" ? N - 1 - n : (3 * N + N - 2) / 2 - n); if (l < 0 || l >= L) continue; hs_r += hr[l] * cr[n] - hi[l] * ci[n]; hs_i += hr[l] * ci[n] + hi[l] * cr[n]; }
      const mm = st.filt === "mf" ? 0 : -10 * Math.log10((hs_r * hs_r + hs_i * hs_i) / (hh * N));
      // is the weak target visible: its level vs the strongest sidelobe around it
      const iw = iA + st.off, wv = yB[iw] / mA;
      const visible = 20 * Math.log10(wv) > pslDb + 3;
      readout.innerHTML = `Peak sidelobe <b>${fmt(pslDb, "dB")}</b>` + (nm === "barker" && st.filt === "mf" && st.nu === 0 ? ` (Barker: 1/N = ${fmt(-20 * Math.log10(N), "dB")})` : "") +
        ` · Doppler loss <b>${fmt(lossDb, "dB")}</b>` + (st.filt === "ls" ? ` · mismatch SNR loss <b>${fmt(mm, "dB")}</b>` : "") +
        ` · the weak target is <b>${visible ? "visible" : "hidden in the sidelobes"}</b>.` +
        (st.nu > 0.3 && nm !== "frank" && nm !== "p4" ? " Binary codes break down when the Doppler phase turns by a large part of a cycle across the pulse." : "") +
        (st.nu >= 0.2 && (nm === "frank" || nm === "p4") ? " The polyphase peak moves sideways and a second peak grows beside it: as with a chirp, Doppler turns into a range error." : "");
    }
    onTheme(draw); draw();
  }

  // ================================================================== W3. OFDM radar
  function ofdmDemo(root) {
    const W = 760, H = 440, Nc = 256, M = 128, df = 250e3, fs = Nc * df, fc = 77e9, lam = C0 / fc, dR = C0 / (2 * fs);
    const st = { mod: "qam16", proc: "div", cp: 64, R3: 120, a3: -50, snr: 20 };
    const s0 = selectCtrl("Data modulation", [["qpsk", "QPSK (constant amplitude)"], ["qam16", "16-QAM"], ["qam64", "64-QAM"]], v => { st.mod = v; upd(); });
    s0.sel.value = st.mod;
    const s1 = selectCtrl("Processing", [["div", "divide by the sent symbols"], ["corr", "correlate (multiply by their conjugate)"]], v => { st.proc = v; upd(); });
    const s2 = selectCtrl("Cyclic prefix", [["64", "1/4 symbol (64 samples)"], ["32", "1/8 symbol (32 samples)"]], v => { st.cp = +v; upd(); });
    const s3 = sl("Movable target range", 10, 290, 1, st.R3, v => v + " m", v => { st.R3 = v; upd(); });
    const s4 = sl("Movable target level", -60, 0, 1, st.a3, v => v + " dB", v => { st.a3 = v; upd(); });
    const upd = throttled(draw);
    const { ctx, readout } = setup(root, W, H, [s0.row, s1.row, s2.row, s3.row, s4.row],
      "A 77 GHz OFDM radar (SNR 20 dB per sample): 256 subcarriers 250 kHz apart (64 MHz), 128 symbols, random data. Two strong targets (at 40 m and 95 m) and a third target whose range and level you can set. Left: range–Doppler map. Right: range profile at the third target's velocity (5 m/s), and the data constellation.");
    const PM = { x: 62, y: 28, w: 390, h: 300 }, PR = { x: 512, y: 28, w: 230, h: 160 }, PQ = { x: 572, y: 252, w: 110, h: 110 };
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      const r = rng(77), Ncp = st.cp, Ns = Nc + Ncp, Ts = Ns / fs;
      const lv = { qpsk: [-1, 1], qam16: [-3, -1, 1, 3], qam64: [-7, -5, -3, -1, 1, 3, 5, 7] }[st.mod];
      const norm = Math.sqrt(2 * lv.reduce((s, v) => s + v * v, 0) / lv.length);
      const Xr = new Float64Array(M * Nc), Xi = new Float64Array(M * Nc);
      for (let i = 0; i < M * Nc; i++) { Xr[i] = lv[Math.floor(r() * lv.length)] / norm; Xi[i] = lv[Math.floor(r() * lv.length)] / norm; }
      // transmit: IFFT per symbol plus cyclic prefix
      const L = M * Ns, sr = new Float64Array(L), si = new Float64Array(L), br = new Float64Array(Nc), bi = new Float64Array(Nc);
      for (let m = 0; m < M; m++) {
        for (let k = 0; k < Nc; k++) { br[k] = Xr[m * Nc + k]; bi[k] = Xi[m * Nc + k]; }
        fft(br, bi, true);
        for (let n = 0; n < Ns; n++) { const j = (n - Ncp + Nc) % Nc; sr[m * Ns + n] = br[j] / Math.sqrt(Nc); si[m * Ns + n] = bi[j] / Math.sqrt(Nc); }
      }
      const tg = [{ R: 40, v: 12, a: 0 }, { R: 95, v: -20, a: -6 }, { R: st.R3, v: 5, a: st.a3 }];
      const yr = new Float64Array(L), yi = new Float64Array(L), sg = Math.pow(10, -st.snr / 20) / Math.SQRT2;
      tg.forEach((t, ti) => {
        const d = Math.round(t.R / dR), amp = Math.pow(10, t.a / 20), w = 2 * Math.PI * (2 * t.v / lam) / fs, p0 = 1.1 * ti;
        for (let n = d; n < L; n++) { const p = w * n + p0, c = Math.cos(p), s = Math.sin(p); yr[n] += amp * (sr[n - d] * c - si[n - d] * s); yi[n] += amp * (sr[n - d] * s + si[n - d] * c); }
      });
      for (let n = 0; n < L; n++) { yr[n] += sg * gauss(r); yi[n] += sg * gauss(r); }
      // receive: drop CP, FFT, divide or correlate, IFFT over subcarriers (range), FFT over symbols (Doppler)
      const NR = 128, ND = 256, Z = new Float64Array(NR * ND);
      const Rr = new Float64Array(M * NR), Ri = new Float64Array(M * NR);
      for (let m = 0; m < M; m++) {
        for (let k = 0; k < Nc; k++) { br[k] = yr[m * Ns + Ncp + k]; bi[k] = yi[m * Ns + Ncp + k]; }
        fft(br, bi);
        for (let k = 0; k < Nc; k++) {
          const xr = Xr[m * Nc + k], xi = Xi[m * Nc + k], a = br[k] / Math.sqrt(Nc), b = bi[k] / Math.sqrt(Nc), w = hann(k, Nc);
          if (st.proc === "div") { const d = xr * xr + xi * xi; br[k] = w * (a * xr + b * xi) / d; bi[k] = w * (b * xr - a * xi) / d; }
          else { br[k] = w * (a * xr + b * xi); bi[k] = w * (b * xr - a * xi); }
        }
        fft(br, bi, true);
        for (let q = 0; q < NR; q++) { Rr[m * NR + q] = br[q]; Ri[m * NR + q] = bi[q]; }
      }
      const cr = new Float64Array(ND), ci = new Float64Array(ND);
      for (let q = 0; q < NR; q++) {
        cr.fill(0); ci.fill(0);
        for (let m = 0; m < M; m++) { const w = hann(m, M); cr[m] = w * Rr[m * NR + q]; ci[m] = w * Ri[m * NR + q]; }
        fft(cr, ci);
        for (let k = 0; k < ND; k++) { const j = (k + ND / 2) % ND; Z[k * NR + q] = Math.hypot(cr[j], ci[j]); }    // row k: Doppler bin, top = negative
      }
      const vOf = k => (k - ND / 2) / ND / Ts * lam / 2, VMAX = 60;
      const k0 = Math.ceil(ND / 2 - VMAX / (lam / 2 / Ts) * ND), k1 = Math.floor(ND / 2 + VMAX / (lam / 2 / Ts) * ND);
      const rows = k1 - k0 + 1, img = new Float64Array(rows * NR); let mx = 0;
      for (let i = 0; i < rows; i++) for (let q = 0; q < NR; q++) { const v = Z[(k1 - i) * NR + q]; img[i * NR + q] = v; mx = Math.max(mx, v); }
      heat(ctx, img, NR, rows, PM, -60, mx);
      axes(ctx, T, PM, 0, NR * dR, vOf(k0), vOf(k1), "range (m)", "radial velocity (m/s)", { ylOff: 36 });
      title(ctx, T, "Range–Doppler map (dB)", PM.x, PM.y - 8); colorbar(ctx, T, PM.x + PM.w - 110, PM.y - 16, 110, -60);
      vline(ctx, PM, mapX(PM, Ncp * dR, 0, NR * dR), "#fff", [5, 4], 1);
      label(ctx, T, "CP limit", mapX(PM, Ncp * dR, 0, NR * dR) + 4, PM.y + 14, "left", "#fff");
      // range profile = max over Doppler
      const kv = Math.round(ND / 2 + (2 * 5 / lam) * Ts * ND), prof = new Float64Array(NR); for (let q = 0; q < NR; q++) prof[q] = 20 * Math.log10(Z[kv * NR + q] / mx + 1e-12);
      const xs = Array.from({ length: NR }, (_, q) => q * dR);
      ctx.fillStyle = T.panel; ctx.fillRect(PR.x, PR.y, PR.w, PR.h);
      axes(ctx, T, PR, 0, NR * dR, -70, 0, "range (m)", "dB", { ny: 7, ylOff: 30 });
      plotLines(ctx, PR, xs, [{ y: Array.from(prof), c: T.acc, w: 1.5 }], 0, NR * dR, -70, 0);
      vline(ctx, PR, mapX(PR, Math.round(st.R3 / dR) * dR, 0, NR * dR), T.amber, [3, 3], 1);
      title(ctx, T, "Range profile at 5 m/s", PR.x, PR.y - 8);
      // constellation
      ctx.strokeStyle = T.border; ctx.strokeRect(PQ.x, PQ.y, PQ.w, PQ.h);
      ctx.fillStyle = T.E; const sc = PQ.w / 2 / 1.6;
      for (let i = 0; i < 400; i++) ctx.fillRect(PQ.x + PQ.w / 2 + Xr[i] * sc - 1.5, PQ.y + PQ.h / 2 - Xi[i] * sc - 1.5, 3, 3);
      title(ctx, T, "Data symbols sent", PQ.x, PQ.y - 8);
      // numbers: floor = median of the map away from targets, weak target level
      const vals = []; for (let i = 0; i < img.length; i += 7) vals.push(img[i]); vals.sort((a, b) => a - b);
      const floor = 20 * Math.log10(vals[vals.length >> 1] / mx), q3 = Math.round(st.R3 / dR);
      let w3 = 0; for (let k = kv - 2; k <= kv + 2; k++) w3 = Math.max(w3, Z[k * NR + q3]);
      const w3db = 20 * Math.log10(w3 / mx), isi = q3 > Ncp;
      readout.innerHTML = `Range resolution c/2B = <b>${fmt(dR, "m")}</b> · velocity resolution <b>${fmt(lam / (2 * M * Ts), "m/s")}</b> · ` +
        `maximum range without inter-symbol interference c·T<sub>CP</sub>/2 = <b>${fmt(Ncp * dR, "m")}</b> · ` +
        `background floor <b>${fmt(floor, "dB")}</b> below the peak · movable target at <b>${fmt(w3db, "dB")}</b> (set to ${st.a3} dB)` +
        (isi ? `. It is <b>beyond the cyclic prefix</b>: ${fmt((q3 - Ncp) / Nc * 100)}% of each symbol window holds the previous symbol, so the target loses ${fmt(-20 * Math.log10(1 - (q3 - Ncp) / Nc), "dB")} and the rest of its energy spreads into the floor (visible when the target is strong).` :
          st.proc === "corr" && st.mod !== "qpsk" ? `. Correlation leaves the random amplitudes of the QAM data in the result, which spreads every target into a <b>data-dependent floor</b>; dividing removes the data exactly.` :
            st.proc === "div" && st.mod !== "qpsk" ? `. Dividing removes the data exactly, but symbols near the centre of the constellation amplify the noise a little.` : `.`);
    }
    onTheme(draw); draw();
  }

  // ================================================================== M1. MIMO radar: the virtual array
  function mimoVaDemo(root) {
    const W = 760, H = 430;
    const st = { Nt: 3, Nr: 4, sp: "fill", t1: 0, t2: 8 };
    const s0 = sl("Transmitters", 1, 4, 1, st.Nt, v => String(v), v => { st.Nt = v; upd(); });
    const s1 = sl("Receivers", 2, 8, 1, st.Nr, v => String(v), v => { st.Nr = v; upd(); });
    const s2 = selectCtrl("Transmitter spacing", [["fill", "Nrx·λ/2 (virtual array without gaps)"], ["half", "λ/2 (virtual elements overlap)"], ["wide", "(Nrx+2)·λ/2 (sparse, with gaps)"]], v => { st.sp = v; upd(); });
    const s3 = sl("Target 1 angle", -60, 60, 0.5, st.t1, v => v + "°", v => { st.t1 = v; upd(); });
    const s4 = sl("Target 2 angle", -60, 60, 0.5, st.t2, v => v + "°", v => { st.t2 = v; upd(); });
    const upd = throttled(draw);
    const { ctx, readout } = setup(root, W, H, [s0.row, s1.row, s2.row, s3.row, s4.row],
      "Top: physical transmitters (red) and receivers (blue), and the virtual array: every transmitter–receiver pair acts like one element at the sum of their positions. Bottom: angle spectrum (conventional beamformer) using the receivers alone (grey) and the whole virtual array (green), for two equal targets (orange).");
    const PA = { x: 60, y: 22, w: 680, h: 120 }, PB = { x: 60, y: 184, w: 680, h: 180 };
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      const Nt = st.Nt, Nr = st.Nr, dt = { fill: Nr, half: 1, wide: Nr + 2 }[st.sp];
      const tx = Array.from({ length: Nt }, (_, i) => i * dt), rxp = Array.from({ length: Nr }, (_, i) => i);
      const virt = []; tx.forEach(t => rxp.forEach(r => virt.push(t + r)));
      const uniq = [...new Set(virt)].sort((a, b) => a - b), span = Math.max(...virt) + 1;
      // layout
      const unit = Math.min(22, (PA.w - 40) / Math.max(span, tx[tx.length - 1] + 1));
      const X = p => PA.x + 20 + p * unit, rowT = PA.y + 22, rowR = PA.y + 52, rowV = PA.y + 98;
      label(ctx, T, "TX", PA.x - 30, rowT + 4, "left", T.H, "600 10.5px Inter, sans-serif"); label(ctx, T, "RX", PA.x - 30, rowR + 4, "left", T.E, "600 10.5px Inter, sans-serif");
      label(ctx, T, "virtual", PA.x - 46, rowV + 4, "left", T.acc, "600 10.5px Inter, sans-serif");
      tx.forEach(p => { ctx.fillStyle = T.H; ctx.beginPath(); ctx.moveTo(X(p), rowT - 7); ctx.lineTo(X(p) + 7, rowT + 6); ctx.lineTo(X(p) - 7, rowT + 6); ctx.closePath(); ctx.fill(); });
      rxp.forEach(p => { ctx.fillStyle = T.E; ctx.beginPath(); ctx.arc(X(p), rowR, 5.5, 0, 2 * Math.PI); ctx.fill(); });
      const cnt = {}; virt.forEach(v => cnt[v] = (cnt[v] || 0) + 1);
      Object.keys(cnt).forEach(k => { const p = +k; ctx.fillStyle = T.acc; ctx.beginPath(); ctx.arc(X(p), rowV, 4.5, 0, 2 * Math.PI); ctx.fill(); if (cnt[k] > 1) label(ctx, T, "×" + cnt[k], X(p), rowV - 9, "center", T.muted, "9px Inter, sans-serif"); });
      ctx.strokeStyle = T.grid; ctx.beginPath(); ctx.moveTo(PA.x + 10, rowV + 14); ctx.lineTo(PA.x + PA.w, rowV + 14); ctx.stroke();
      label(ctx, T, "positions in units of λ/2", PA.x + PA.w, rowV + 26, "right", T.muted);
      // spectra
      const sv = (pos, th) => pos.map(p => Math.PI * p * Math.sin(th * Math.PI / 180));
      const spectrum = pos => {
        const xs = [], ys = []; let mx = 0;
        for (let i = 0; i <= 600; i++) {
          const th = -90 + i * 0.3; let re = 0, im = 0;
          pos.forEach(p => { let xr = 0, xi = 0; [st.t1, st.t2].forEach(t => { const a = Math.PI * p * Math.sin(t * Math.PI / 180); xr += Math.cos(a); xi += Math.sin(a); });
            const b = -Math.PI * p * Math.sin(th * Math.PI / 180); re += xr * Math.cos(b) - xi * Math.sin(b); im += xr * Math.sin(b) + xi * Math.cos(b); });
          const v = re * re + im * im; xs.push(th); ys.push(v); mx = Math.max(mx, v);
        }
        return [xs, ys.map(v => db(v / mx))];
      };
      const [xs, yR] = spectrum(rxp), [, yV] = spectrum(virt);
      ctx.fillStyle = T.panel; ctx.fillRect(PB.x, PB.y, PB.w, PB.h);
      axes(ctx, T, PB, -90, 90, -40, 0, "angle (°)", "spectrum (dB)", { ny: 4 });
      plotLines(ctx, PB, xs, [{ y: yR, c: T.line, w: 1.4 }, { y: yV, c: T.acc, w: 1.9 }], -90, 90, -40, 0);
      [st.t1, st.t2].forEach(t => vline(ctx, PB, mapX(PB, t, -90, 90), T.amber, [3, 3], 1));
      legend(ctx, T, PB.x + 10, PB.y + 16, [[T.line, `receivers only (${Nr} elements)`, "line"], [T.acc, `virtual array (${Nt}×${Nr} = ${Nt * Nr} channels)`, "line"]]);
      title(ctx, T, "Angle spectrum", PB.x, PB.y - 8);
      // resolved?
      const res = ys => { const a = Math.min(st.t1, st.t2), b = Math.max(st.t1, st.t2), i1 = Math.round((a + 90) / 0.3), i2 = Math.round((b + 90) / 0.3); let dip = 0; for (let i = i1; i <= i2; i++) dip = Math.min(dip, ys[i]); return b - a > 0.2 && dip < Math.min(ys[i1], ys[i2]) - 3; };
      const gaps = span - uniq.length, grating = st.sp === "wide";
      const bwR = 0.886 * 2 / Nr * 180 / Math.PI, bwV = 0.886 * 2 / span * 180 / Math.PI;
      readout.innerHTML = `${Nt * Nr} virtual channels, <b>${uniq.length} distinct positions</b>${gaps ? `, ${gaps} gaps` : ""} · aperture ${fmt(span / 2, "λ")} instead of ${fmt(Nr / 2, "λ")} · ` +
        `beamwidth ≈ <b>${fmt(bwV, "°")}</b> instead of ${fmt(bwR, "°")} · ${res(yV) ? (res(yR) ? "both the virtual array and the receivers alone <b>resolve</b> the two targets." : "the virtual array <b>resolves</b> the two targets; the receivers alone do not.") : "the two targets are <b>not resolved</b>."}` +
        (st.sp === "half" && Nt > 1 ? " With λ/2 transmitter spacing most virtual elements coincide: the aperture barely grows." : "") +
        (grating && Nt > 1 ? " Gaps in the virtual array raise the sidelobes; regular gaps create grating lobes." : "");
    }
    onTheme(draw); draw();
  }

  // ================================================================== M2. separating the transmitters: TDM, DDM, CDM
  function mimoSepDemo(root) {
    const W = 760, H = 440, fc = 77e9, lam = C0 / fc, Tc = 50e-6, Nr = 4, VM = lam / (4 * Tc);
    const st = { sch: "tdm", Nt: 3, v: 4, th: 20, comp: true };
    const s0 = selectCtrl("Scheme", [["tdm", "TDM: transmitters take turns"], ["ddm", "DDM: phase ramp per transmitter (one empty band)"], ["cdm", "CDM: random ±1 code per transmitter"]], v => { st.sch = v; upd(); });
    const s1 = sl("Transmitters", 2, 4, 1, st.Nt, v => String(v), v => { st.Nt = v; upd(); });
    const s2 = sl("Target velocity", -19, 19, 0.25, st.v, v => fmt(v, "m/s"), v => { st.v = v; upd(); });
    const s3 = sl("Target angle", -60, 60, 0.5, st.th, v => v + "°", v => { st.th = v; upd(); });
    const s4 = selectCtrl("TDM motion compensation", [["on", "on"], ["off", "off"]], v => { st.comp = v === "on"; upd(); });
    const upd = throttled(draw);
    const { ctx, readout } = setup(root, W, H, [s0.row, s1.row, s2.row, s3.row, s4.row],
      `A 77 GHz MIMO radar with 4 receivers (λ/2 apart) and 2–4 transmitters spaced 4·λ/2, chirps every 50 µs (unambiguous velocity ±${VM.toFixed(1)} m/s with one transmitter). Top: the Doppler spectrum the receiver uses to find the target. Bottom: angle spectrum from the separated virtual array (green), compared with an ideal static measurement (grey, dashed).`);
    const PD = { x: 62, y: 26, w: 670, h: 140 }, PA = { x: 62, y: 214, w: 670, h: 150 };
    function dft(xr, xi, fn, freqs) {           // sum_m x[m] e^{-j 2 pi f m}, f in cycles per sample
      return freqs.map(f => { let sr = 0, si = 0; for (let m = 0; m < xr.length; m++) { const p = -2 * Math.PI * f * m, c = Math.cos(p), s = Math.sin(p); sr += xr[m] * c - xi[m] * s; si += xr[m] * s + xi[m] * c; } return [sr, si]; });
    }
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      const Nt = st.Nt, fD = 2 * st.v / lam, r = rng(5), sg = 0.5, sth = Math.sin(st.th * Math.PI / 180);
      const txp = Array.from({ length: Nt }, (_, t) => t * Nr), steer = (t, rr) => Math.PI * (txp[t] + rr) * sth;
      const Mn = st.sch === "tdm" ? Nt * 64 : st.sch === "ddm" ? (Nt + 1) * Math.round(192 / (Nt + 1)) : 192;
      const codes = Array.from({ length: Nt }, () => Array.from({ length: Mn }, () => (r() < 0.5 ? -1 : 1)));
      // received chirp sequence per receiver
      const X = Array.from({ length: Nr }, () => [new Float64Array(Mn), new Float64Array(Mn)]);
      for (let m = 0; m < Mn; m++) for (let rr = 0; rr < Nr; rr++) {
        let sr = 0, si = 0;
        for (let t = 0; t < Nt; t++) {
          let wr = 0, wi = 0;
          if (st.sch === "tdm") { if (m % Nt === t) wr = 1; }
          else if (st.sch === "ddm") { const p = 2 * Math.PI * t * m / (Nt + 1); wr = Math.cos(p); wi = Math.sin(p); }
          else wr = codes[t][m];
          const p = 2 * Math.PI * fD * m * Tc + steer(t, rr), c = Math.cos(p), s = Math.sin(p);
          sr += wr * c - wi * s; si += wr * s + wi * c;
        }
        X[rr][0][m] = sr + sg * gauss(r); X[rr][1][m] = si + sg * gauss(r);
      }
      // separate into virtual channels z[t][r]
      const z = Array.from({ length: Nt }, () => new Array(Nr)); let vest, vspan, specX = [], specY = [], extra = "";
      if (st.sch === "tdm") {
        const PRFe = 1 / (Nt * Tc), K = 256, fr = Array.from({ length: K }, (_, k) => (k - K / 2) / K);   // cycles per TX slot sample
        const S = []; for (let t = 0; t < Nt; t++) for (let rr = 0; rr < Nr; rr++) {
          const xr = [], xi = []; for (let l = 0; l < 64; l++) { const w = hann(l, 64); xr.push(w * X[rr][0][t + Nt * l]); xi.push(w * X[rr][1][t + Nt * l]); }
          S.push(dft(xr, xi, 0, fr));
        }
        const P = fr.map((_, k) => S.reduce((s, c) => s + c[k][0] ** 2 + c[k][1] ** 2, 0)); let kp = 0; P.forEach((p, k) => { if (p > P[kp]) kp = k; });
        const fhat = fr[kp] * PRFe; vest = fhat * lam / 2; vspan = VM / Nt;
        for (let t = 0; t < Nt; t++) for (let rr = 0; rr < Nr; rr++) {
          let [a, b] = S[t * Nr + rr][kp];
          if (st.comp) { const p = -2 * Math.PI * fhat * t * Tc, c = Math.cos(p), s = Math.sin(p); [a, b] = [a * c - b * s, a * s + b * c]; }
          z[t][rr] = [a, b];
        }
        specX = fr.map(f => f * PRFe * lam / 2); specY = P;
        extra = st.comp ? (Math.abs(st.v) > vspan ? ` The target is faster than ±${fmt(vspan, "m/s")}: its Doppler aliases, the compensation uses the wrong value and the angle is wrong.` : ` Each transmitter fires ${fmt(Tc * 1e6, "µs")} after the previous one, so the target moves between them; the compensation removes the resulting phase step.`) :
          ` Without compensation the target's motion between transmit slots adds a phase step of ${fmt(2 * Math.PI * fD * Tc * 180 / Math.PI, "°")} from one transmitter to the next, which looks like an angle shift.`;
      } else {
        const K = (Nt + 1) * Math.round(512 / (Nt + 1)), fr = Array.from({ length: K }, (_, k) => (k - K / 2) / K);   // cycles per chirp; K is a multiple of Nt+1 so the DDM bands fall on bins
        if (st.sch === "ddm") {
          const S = X.map(([xr, xi]) => dft(xr.map((v, m) => v * hann(m, Mn)), xi.map((v, m) => v * hann(m, Mn)), 0, fr));
          const P = fr.map((_, k) => S.reduce((s, c) => s + c[k][0] ** 2 + c[k][1] ** 2, 0));
          let kp = 0; P.forEach((p, k) => { if (p > P[kp]) kp = k; });
          const slot = K / (Nt + 1), wrapK = k => ((Math.round(k) % K) + K) % K;
          let best = 0, bh = 0; for (let h = 0; h <= Nt; h++) { const e = P[wrapK(kp + (Nt - h) * slot)]; if (h === 0 || e < best) { best = e; bh = h; } }
          const k0 = wrapK(kp - bh * slot);
          for (let t = 0; t < Nt; t++) for (let rr = 0; rr < Nr; rr++) z[t][rr] = S[rr][wrapK(k0 + t * slot)];
          vest = fr[k0] / Tc * lam / 2; vspan = VM;
          specX = fr.map(f => f / Tc * lam / 2); specY = P;
          extra = ` The ${Nt} transmitters appear as ${Nt} copies of the target, ${fmt(2 * VM / (Nt + 1), "m/s")} apart. The empty band (one band with no transmitter) tells which copy belongs to transmitter 1, so the full ±${fmt(VM, "m/s")} is kept, at the cost of one band; with many targets the bands fill up and this gets harder.`;
        } else {
          const S = []; for (let t = 0; t < Nt; t++) for (let rr = 0; rr < Nr; rr++) S.push(dft(X[rr][0].map((v, m) => v * codes[t][m] * hann(m, Mn)), X[rr][1].map((v, m) => v * codes[t][m] * hann(m, Mn)), 0, fr));
          const P0 = fr.map((_, k) => { let s = 0; for (let rr = 0; rr < Nr; rr++) s += S[rr][k][0] ** 2 + S[rr][k][1] ** 2; return s; });
          let kp = 0; P0.forEach((p, k) => { if (p > P0[kp]) kp = k; });
          for (let t = 0; t < Nt; t++) for (let rr = 0; rr < Nr; rr++) z[t][rr] = S[t * Nr + rr][kp];
          vest = fr[kp] / Tc * lam / 2; vspan = VM;
          specX = fr.map(f => f / Tc * lam / 2); specY = P0;
          const sorted = [...P0].sort((a, b) => a - b), fl = 10 * Math.log10(sorted[K >> 1] / P0[kp]);
          extra = ` After decoding transmitter 1, the other ${Nt - 1} transmitter${Nt > 2 ? "s" : ""} spread${Nt > 2 ? "" : "s"} into a noise-like floor about ${fmt(-fl, "dB")} below the peak, roughly 10·log(chirps ÷ other transmitters): a weak target near a strong one can be lost in it. More chirps per frame push the floor down.`;
        }
      }
      // Doppler plot
      const mxP = Math.max(...specY), x0 = -VM, x1 = VM;
      ctx.fillStyle = T.panel; ctx.fillRect(PD.x, PD.y, PD.w, PD.h);
      if (st.sch === "tdm") { ctx.fillStyle = T.grid; ctx.fillRect(PD.x, PD.y, mapX(PD, -vspan, x0, x1) - PD.x, PD.h); ctx.fillRect(mapX(PD, vspan, x0, x1), PD.y, PD.x + PD.w - mapX(PD, vspan, x0, x1), PD.h); label(ctx, T, "outside the TDM range", PD.x + 6, PD.y + 14, "left", T.muted); }
      axes(ctx, T, PD, x0, x1, -40, 0, "velocity (m/s)", "dB", { ny: 4, ylOff: 30 });
      plotLines(ctx, PD, specX, [{ y: specY.map(v => db(v / mxP)), c: T.E, w: 1.5 }], x0, x1, -40, 0);
      vline(ctx, PD, mapX(PD, st.v, x0, x1), T.amber, [3, 3], 1);
      title(ctx, T, { tdm: "Doppler spectrum of each transmitter's own chirps (summed)", ddm: "Doppler spectrum of one frame (all transmitters at once)", cdm: "Doppler spectrum after decoding transmitter 1" }[st.sch], PD.x, PD.y - 8);
      // angle spectra
      const pos = [], val = []; for (let t = 0; t < Nt; t++) for (let rr = 0; rr < Nr; rr++) { pos.push(txp[t] + rr); val.push(z[t][rr]); }
      const xs = [], yA = [], yI = []; let mA = 0, mI = 0, ip = 0;
      for (let i = 0; i <= 600; i++) {
        const th = -90 + i * 0.3, s = Math.sin(th * Math.PI / 180); let ar = 0, ai = 0, br = 0, bi = 0;
        pos.forEach((p, j) => { const q = -Math.PI * p * s, c = Math.cos(q), sn = Math.sin(q); ar += val[j][0] * c - val[j][1] * sn; ai += val[j][0] * sn + val[j][1] * c; const u = Math.PI * p * sth + q; br += Math.cos(u); bi += Math.sin(u); });
        const a = ar * ar + ai * ai, b = br * br + bi * bi; xs.push(th); yA.push(a); yI.push(b); if (a > mA) { mA = a; ip = i; } mI = Math.max(mI, b);
      }
      ctx.fillStyle = T.panel; ctx.fillRect(PA.x, PA.y, PA.w, PA.h);
      axes(ctx, T, PA, -90, 90, -40, 0, "angle (°)", "dB", { ny: 4, ylOff: 30 });
      plotLines(ctx, PA, xs, [{ y: yI.map(v => db(v / mI)), c: T.line, w: 1.2, dash: [4, 3] }, { y: yA.map(v => db(v / mA)), c: T.acc, w: 1.9 }], -90, 90, -40, 0);
      vline(ctx, PA, mapX(PA, st.th, -90, 90), T.amber, [3, 3], 1);
      title(ctx, T, `Angle spectrum from the ${Nt * Nr}-channel virtual array`, PA.x, PA.y - 8);
      const thE = xs[ip], err = thE - st.th;
      readout.innerHTML = `Unambiguous velocity <b>±${fmt(vspan, "m/s")}</b> · estimated velocity <b>${fmt(vest, "m/s")}</b> (true ${fmt(st.v, "m/s")}) · ` +
        `estimated angle <b>${fmt(thE, "°")}</b>, error <b style="color:${Math.abs(err) > 1 ? "#e5484d" : "#2fb36a"}">${fmt(err, "°")}</b>.` + extra;
      s4.row.style.display = st.sch === "tdm" ? "" : "none";
    }
    onTheme(draw); draw();
  }

  // ================================================================== M3. near-field MIMO radar
  function nfMimoDemo(root) {
    const W = 760, H = 380, f0 = 75e9, NF = 64, Bw = 4e9, dfq = Bw / NF, lam = C0 / 77e9, KZ = 1024;
    const st = { arr: "small", R0: 0.6 };
    const s0 = selectCtrl("Array", [["small", "4 TX × 16 RX (12 cm)"], ["large", "8 TX × 16 RX (25 cm)"]], v => { st.arr = v; upd(); });
    const s1 = sl("Scene distance", 0.25, 2, 0.05, st.R0, v => fmt(v, "m"), v => { st.R0 = v; upd(); });
    const upd = throttled(draw);
    const { ctx, readout } = setup(root, W, H, [s0.row, s1.row],
      "A 77 GHz MIMO radar with 4 GHz bandwidth imaging three point targets (orange circles). The same data are focused with three models of the echo path: far field (plane waves), the virtual-array approximation (each transmitter–receiver pair replaced by one monostatic element at their midpoint), and the exact transmitter-to-target-to-receiver distance.");
    const P = [{ x: 30, y: 34, w: 226, h: 200 }, { x: 272, y: 34, w: 226, h: 200 }, { x: 514, y: 34, w: 226, h: 200 }];
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      const Nt = st.arr === "small" ? 4 : 8, Nr = 16, R0 = st.R0;
      const txs = Array.from({ length: Nt }, (_, t) => (t - (Nt - 1) / 2) * Nr * lam / 2), rxs = Array.from({ length: Nr }, (_, r) => (r - (Nr - 1) / 2) * lam / 2);
      const tg = [[0, R0], [R0 * Math.sin(-0.35) * 0.9, R0 * Math.cos(-0.35) * 0.9], [R0 * Math.sin(0.42) * 1.1, R0 * Math.cos(0.42) * 1.1]];
      const path = (p, xt, xr) => Math.hypot(p[0] - xt, p[1]) + Math.hypot(p[0] - xr, p[1]);
      // range-compressed profile per channel: prof[c](D) = sum_i y[c,i] w_i e^{+j 2 pi (f0 + i df) D / c}
      const ch = []; txs.forEach(xt => rxs.forEach(xr => ch.push([xt, xr])));
      const prof = ch.map(([xt, xr]) => {
        const re = new Float64Array(KZ), im = new Float64Array(KZ);
        for (let i = 0; i < NF; i++) { let a = 0, b = 0; const f = f0 + i * dfq; tg.forEach(p => { const ph = -2 * Math.PI * f * path(p, xt, xr) / C0; a += Math.cos(ph); b += Math.sin(ph); }); const w = hann(i, NF); re[i] = a * w; im[i] = b * w; }
        fft(re, im, true); return [re, im];
      });
      const Dmax = C0 / dfq;           // unambiguous path length
      const sample = (c, D) => {        // interpolated profile times the carrier phase at f0
        const u = ((D / Dmax) * KZ % KZ + KZ) % KZ, i = Math.floor(u), a = u - i, j = (i + 1) % KZ, [re, im] = prof[c];
        const pr = re[i] * (1 - a) + re[j] * a, pi = im[i] * (1 - a) + im[j] * a, ph = 2 * Math.PI * f0 * D / C0, cc = Math.cos(ph), s = Math.sin(ph);
        return [pr * cc - pi * s, pr * s + pi * cc];
      };
      const models = [
        (p, xt, xr) => { const R = Math.hypot(p[0], p[1]); return 2 * R - (xt + xr) * p[0] / R; },
        (p, xt, xr) => 2 * Math.hypot(p[0] - (xt + xr) / 2, p[1]),
        path];
      const names = ["Far field (plane waves)", "Virtual array (midpoints)", "Exact bistatic paths"];
      const nx = 90, ny = 80, X0 = -0.65 * R0, X1 = 0.65 * R0, Y0 = 0.55 * R0, Y1 = 1.4 * R0;
      const img = (mod, p) => { let a = 0, b = 0; ch.forEach(([xt, xr], c) => { const [u, v] = sample(c, mod(p, xt, xr)); a += u; b += v; }); return Math.hypot(a, b); };
      const ref = img(path, tg[0]);
      const pk = [];
      models.forEach((mod, mi) => {
        const A = new Float64Array(nx * ny);
        for (let iy = 0; iy < ny; iy++) for (let ix = 0; ix < nx; ix++) A[iy * nx + ix] = img(mod, [X0 + (X1 - X0) * ix / (nx - 1), Y1 - (Y1 - Y0) * iy / (ny - 1)]);
        heat(ctx, A, nx, ny, P[mi], -30, ref);
        axes(ctx, T, P[mi], X0, X1, Y0, Y1, "x (m)", mi === 0 ? "y (m)" : "", { nx: 4, ny: 4, ylOff: 22, fx: v => +v.toFixed(2) });
        title(ctx, T, names[mi], P[mi].x, P[mi].y - 10);
        const s = mk2(ctx, P[mi], X0, X1, Y0, Y1);
        tg.forEach(p => { ctx.strokeStyle = T.amber; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(s.sx(p[0]), s.sy(p[1]), 7, 0, 2 * Math.PI); ctx.stroke(); });
        // best peak near each target (search a small box) relative to the exact model at the true position
        pk.push(tg.map(p => { let m = 0; for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) m = Math.max(m, img(mod, [p[0] + dx * 0.004 * R0, p[1] + dy * 0.004 * R0])); return 20 * Math.log10(m / img(path, p)); }));
      });
      colorbar(ctx, T, P[2].x + P[2].w - 110, 16, 110, -30);
      // numbers
      const Dph = (Nt - 1) * Nr * lam / 2 + (Nr - 1) * lam / 2, dF = 2 * Dph * Dph / lam;
      const spread = m => { const d = ch.map(([xt, xr]) => path(tg[0], xt, xr) - models[m](tg[0], xt, xr)); return Math.max(...d) - Math.min(...d); }, errPC = spread(1), errFF = spread(0);
      const k = 2 * Math.PI / lam, yT = 290;
      [`Physical aperture ${fmt(Dph * 100, "cm")} · ${Nt * Nr} channels · Fraunhofer distance 2D²/λ ≈ ${fmt(dF, "m")}`,
        `Spread of the path error across channels (centre target): far field ${fmt(errFF * 1e3, "mm")} (${fmt(k * errFF, "rad")}), midpoint model ${fmt(errPC * 1e3, "mm")} (${fmt(k * errPC, "rad")})`,
        `Peak level relative to exact focusing (centre, left, right target):`,
        `   far field: ${pk[0].map(v => fmt(v, "dB")).join(", ")}     midpoint: ${pk[1].map(v => fmt(v, "dB")).join(", ")}`].forEach((t, i) => label(ctx, T, t, 34, yT + 18 * i, "left", i === 2 ? T.fg : T.muted));
      const worstPC = Math.min(...pk[1]), worstFF = Math.min(...pk[0]);
      readout.innerHTML = `At ${fmt(R0, "m")} the scene is ${R0 < dF ? `<b>well inside the Fraunhofer distance</b> (${fmt(dF, "m")})` : "beyond the Fraunhofer distance"}. ` +
        `Far-field processing loses up to <b>${fmt(-worstFF, "dB")}</b> and blurs the targets; the midpoint (virtual-array) model loses up to <b>${fmt(-worstPC, "dB")}</b>` +
        (k * errPC > Math.PI / 4 ? `: its path error exceeds λ/8, so <b>a near-field MIMO image must use the true transmitter and receiver positions</b>.` : `: at this distance the midpoint approximation is adequate${worstFF < -1 ? ", but the far-field model is not" : ""}.`);
    }
    onTheme(draw); draw();
  }

  // ------------------------------------------------------------------ bootstrap
  const DEMOS = {
    "radar-intro": radarIntro, "radar-chain": radarChain, "radar-eq": radarEq, prf: prfDemo, iq: iqDemo, "pulse-comp": pulseComp, "rd-map": rdMap,
    mti: mtiDemo, cfar: cfarDemo, doa: doaDemo, fmcw: fmcwDemo, stap: stapDemo, "nf-radar": nfRadar, "nf-doppler": nfDoppler, "nf-vel": nfVel,
    drone: droneDemo, vitals: vitalsDemo, cabin: cabinDemo,
    ambiguity: ambDemo, "phase-codes": pcodeDemo, ofdm: ofdmDemo, "mimo-virtual": mimoVaDemo, "mimo-sep": mimoSepDemo, "nf-mimo": nfMimoDemo
  };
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
