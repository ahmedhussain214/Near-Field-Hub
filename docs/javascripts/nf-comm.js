/*
 * nf-comm.js -- interactive demos for the Communication category of the Near-Field Hub.
 * All demo ids start with "c-". Self-contained: shares only the CSS classes of nf-animations.js.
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

  // ------------------------------------------------------------------ communication helpers
  function sl(label, min, max, step, val, show, set) {
    const s = slider(label, min, max, step, val, (v, o) => { o.textContent = show(v); set(v); });
    s.out.textContent = show(val); return s;
  }
  // erfc with fractional error < 1.2e-7 (Numerical Recipes erfcc), valid for large arguments too
  function erfc(x) {
    const z = Math.abs(x), t = 1 / (1 + 0.5 * z);
    const r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 +
      t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
    return x >= 0 ? r : 2 - r;
  }
  const Qf = x => 0.5 * erfc(x / Math.SQRT2);
  const gray = i => i ^ (i >> 1);
  const bin = (v, k) => v.toString(2).padStart(k, "0");
  // constellation: points with unit average energy and bit labels (Gray or natural)
  function constel(name, labelling) {
    const G = labelling !== "natural";
    const pts = [], lab = [];
    if (name === "bpsk") { pts.push([1, 0], [-1, 0]); lab.push("0", "1"); return { pts, lab, k: 1, M: 2, name }; }
    if (name === "8psk") {
      for (let i = 0; i < 8; i++) { const a = 2 * Math.PI * i / 8 + Math.PI / 8; pts.push([Math.cos(a), Math.sin(a)]); lab.push(bin(G ? gray(i) : i, 3)); }
      return { pts, lab, k: 3, M: 8, name };
    }
    const M = { qpsk: 4, qam16: 16, qam64: 64 }[name], m = Math.round(Math.sqrt(M)), kk = Math.log2(m), sc = 1 / Math.sqrt(2 * (M - 1) / 3);
    for (let qi = 0; qi < m; qi++) for (let ii = 0; ii < m; ii++) {
      pts.push([(2 * ii - (m - 1)) * sc, (2 * qi - (m - 1)) * sc]);
      lab.push(bin(G ? gray(ii) : ii, kk) + bin(G ? gray(qi) : qi, kk));
    }
    return { pts, lab, k: 2 * kk, M, name };
  }
  function nearest(C, re, im) { let b = 0, bd = 1e9; C.pts.forEach((p, i) => { const d = (p[0] - re) ** 2 + (p[1] - im) ** 2; if (d < bd) { bd = d; b = i; } }); return b; }
  const hd = (a, b) => { let n = 0; for (let i = 0; i < a.length; i++) n += a[i] !== b[i]; return n; };
  // theoretical BER (Gray) versus Eb/N0 (linear)
  function berTheory(name, eb) {
    if (name === "bpsk" || name === "qpsk") return Qf(Math.sqrt(2 * eb));
    if (name === "8psk") return (2 / 3) * Qf(Math.sqrt(2 * 3 * eb) * Math.sin(Math.PI / 8));
    const M = name === "qam16" ? 16 : 64, k = Math.log2(M);
    return (4 / k) * (1 - 1 / Math.sqrt(M)) * Qf(Math.sqrt(3 * k * eb / (M - 1)));
  }
  const MODS = [["bpsk", "BPSK (1 bit/symbol)"], ["qpsk", "QPSK (2 bits)"], ["8psk", "8-PSK (3 bits)"], ["qam16", "16-QAM (4 bits)"], ["qam64", "64-QAM (6 bits)"]];
  const MODNAME = { bpsk: "BPSK", qpsk: "QPSK", "8psk": "8-PSK", qam16: "16-QAM", qam64: "64-QAM" };
  // Hamming (7,4): systematic [d1 d2 d3 d4 p1 p2 p3]
  function hamEnc(d) { return [d[0], d[1], d[2], d[3], d[0] ^ d[1] ^ d[3], d[0] ^ d[2] ^ d[3], d[1] ^ d[2] ^ d[3]]; }
  const HCOL = [[1, 1, 0], [1, 0, 1], [0, 1, 1], [1, 1, 1], [1, 0, 0], [0, 1, 0], [0, 0, 1]];
  function hamDec(r) {
    const s = [r[4] ^ r[0] ^ r[1] ^ r[3], r[5] ^ r[0] ^ r[2] ^ r[3], r[6] ^ r[1] ^ r[2] ^ r[3]];
    let pos = -1; if (s[0] || s[1] || s[2]) pos = HCOL.findIndex(c => c[0] === s[0] && c[1] === s[1] && c[2] === s[2]);
    const c = r.slice(); if (pos >= 0) c[pos] ^= 1;
    return { d: c.slice(0, 4), s, pos };
  }
  // raised-cosine / root-raised-cosine pulses sampled L per symbol over +-S symbols
  function rcPulse(t, a) {
    if (Math.abs(t) < 1e-9) return 1;
    if (a > 0 && Math.abs(Math.abs(t) - 1 / (2 * a)) < 1e-6) return (Math.PI / 4) * sinc(1 / (2 * a));
    return sinc(t) * Math.cos(Math.PI * a * t) / (1 - (2 * a * t) ** 2);
  }
  function rrcPulse(t, a) {
    if (a === 0) return sinc(t);
    if (Math.abs(t) < 1e-9) return 1 - a + 4 * a / Math.PI;
    if (Math.abs(Math.abs(t) - 1 / (4 * a)) < 1e-6) return (a / Math.SQRT2) * ((1 + 2 / Math.PI) * Math.sin(Math.PI / (4 * a)) + (1 - 2 / Math.PI) * Math.cos(Math.PI / (4 * a)));
    return (Math.sin(Math.PI * t * (1 - a)) + 4 * a * t * Math.cos(Math.PI * t * (1 + a))) / (Math.PI * t * (1 - (4 * a * t) ** 2));
  }
  function taps(fn, a, L, S) { const h = []; for (let n = -S * L; n <= S * L; n++) h.push(fn(n / L, a)); return h; }
  function convR(x, h) { const y = new Float64Array(x.length + h.length - 1); for (let i = 0; i < x.length; i++) if (x[i]) for (let j = 0; j < h.length; j++) y[i + j] += x[i] * h[j]; return y; }
  // a small clickable block
  function block(ctx, T, x, y, w, h, text, on, sub) {
    roundRect(ctx, x, y, w, h, 7); ctx.fillStyle = on ? (T.dark ? "rgba(61,214,198,.22)" : "rgba(15,157,148,.14)") : T.panel; ctx.fill();
    ctx.strokeStyle = on ? T.acc : T.border; ctx.lineWidth = on ? 2 : 1; ctx.stroke();
    label(ctx, T, text, x + w / 2, y + h / 2 + (sub ? -1 : 4), "center", T.fg, (on ? "600 " : "") + "11px Inter, sans-serif");
    if (sub) label(ctx, T, sub, x + w / 2, y + h / 2 + 12, "center", T.muted, "9.5px Inter, sans-serif");
  }
  function bitBox(ctx, T, x, y, w, b, fill, stroke) {
    ctx.fillStyle = fill || T.panel; ctx.fillRect(x, y, w, w); ctx.strokeStyle = stroke || T.border; ctx.lineWidth = stroke ? 2 : 1; ctx.strokeRect(x, y, w, w);
    label(ctx, T, String(b), x + w / 2, y + w / 2 + 4, "center", T.fg, "600 11px Inter, sans-serif");
  }
  // log10 axis helper: plot y given in log10
  const SUP = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
  const logFmt = v => (Math.abs(v - Math.round(v)) < 1e-6 ? (Math.round(v) === 0 ? "1" : "10" + String(Math.round(v)).split("").map(c => SUP[c]).join("")) : "");
  // constellation panel with decision grid
  function constPanel(ctx, T, R, C, lim, opts) {
    opts = opts || {};
    const S = mk2(ctx, R, -lim, lim, -lim, lim);
    ctx.fillStyle = T.panel; ctx.fillRect(R.x, R.y, R.w, R.h); ctx.strokeStyle = T.border; ctx.strokeRect(R.x, R.y, R.w, R.h);
    ctx.strokeStyle = T.grid; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(S.sx(0), R.y); ctx.lineTo(S.sx(0), R.y + R.h); ctx.moveTo(R.x, S.sy(0)); ctx.lineTo(R.x + R.w, S.sy(0)); ctx.stroke();
    if (opts.regions !== false) {
      ctx.save(); ctx.setLineDash([3, 3]); ctx.strokeStyle = T.line; ctx.lineWidth = 0.8; ctx.beginPath();
      if (C.name === "8psk" || C.name === "bpsk") {
        const n = C.name === "bpsk" ? 2 : 8;
        for (let i = 0; i < n; i++) { const a = 2 * Math.PI * i / n + (C.name === "bpsk" ? Math.PI / 2 : 0); ctx.moveTo(S.sx(0), S.sy(0)); ctx.lineTo(S.sx(3 * lim * Math.cos(a)), S.sy(3 * lim * Math.sin(a))); }
      } else {
        const m = Math.round(Math.sqrt(C.M)), sc = 1 / Math.sqrt(2 * (C.M - 1) / 3);
        for (let i = 1; i < m; i++) { const v = (2 * i - m) * sc; ctx.moveTo(S.sx(v), R.y); ctx.lineTo(S.sx(v), R.y + R.h); ctx.moveTo(R.x, S.sy(v)); ctx.lineTo(R.x + R.w, S.sy(v)); }
      }
      ctx.stroke(); ctx.restore();
    }
    label(ctx, T, "I", R.x + R.w - 8, S.sy(0) - 4, "center", T.muted); label(ctx, T, "Q", S.sx(0) + 8, R.y + 12, "center", T.muted);
    return S;
  }

  // ================================================================== C1. the communication chain, end to end
  function chainDemo(root) {
    const W = 760, H = 470, L = 16, SPAN = 6, ALPHA = 0.35, FC = 3;
    const st = { eb: 6, sel: 0, seed: 11 };
    const NAMES = [["Source", "bits"], ["Channel encoder", "Hamming (7,4)"], ["Symbol mapper", "QPSK, Gray"], ["Pulse shaping", "root raised cosine"], ["Up-conversion", "to the carrier"],
      ["Channel", "AWGN"], ["Down-conversion", "+ matched filter"], ["Detector", "nearest point"], ["Channel decoder", "syndrome"], ["Sink", "bits out"]];
    const POS = [[14, 16], [158, 16], [302, 16], [446, 16], [590, 16], [650, 74], [590, 132], [446, 132], [302, 132], [158, 132]];
    const BW = 128, BH = 40;
    const s0 = sl("Eb/N0", -2, 12, 0.5, st.eb, v => v + " dB", v => { st.eb = v; upd(); });
    const b1 = button("New noise", () => { st.seed++; upd(); });
    const upd = throttled(draw);
    const { canvas, ctx, readout } = setup(root, W, H, [s0.row, b1],
      "Click any block to see the signal at that point. The message \"NF\" (16 bits) is protected with a Hamming (7,4) code, mapped to 14 QPSK symbols, shaped, sent on a carrier through a noisy channel and recovered.");
    const P = pointer(canvas, W, H);
    canvas.addEventListener("click", ev => { const [x, y] = P(ev); POS.forEach((p, i) => { const w = i === 5 ? 96 : BW; if (x >= p[0] && x <= p[0] + w && y >= p[1] && y <= p[1] + BH) { st.sel = i; upd(); } }); });
    canvas.style.cursor = "pointer";
    const msg = "NF", bits = []; for (const ch of msg) bin(ch.charCodeAt(0), 8).split("").forEach(b => bits.push(+b));
    const coded = []; for (let g = 0; g < 4; g++) coded.push(...hamEnc(bits.slice(4 * g, 4 * g + 4)));
    const C = constel("qpsk"), syms = []; for (let i = 0; i < 14; i++) syms.push(C.lab.indexOf("" + coded[2 * i] + coded[2 * i + 1]));
    const p = taps(rrcPulse, ALPHA, L, SPAN), pn = Math.sqrt(p.reduce((s, v) => s + v * v, 0)); for (let i = 0; i < p.length; i++) p[i] /= pn;
    const NS = 14 + 2 * SPAN;      // pad with SPAN zero symbols each side
    const upI = new Float64Array(NS * L), upQ = new Float64Array(NS * L);
    syms.forEach((s, i) => { upI[(i + SPAN) * L] = C.pts[s][0]; upQ[(i + SPAN) * L] = C.pts[s][1]; });
    const xI = convR(upI, p), xQ = convR(upQ, p), D = SPAN * L;   // x[n] aligned so symbol i peaks at (i+SPAN)*L + D
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      // noise: complex white, variance N0 per sample; after the unit-energy matched filter the symbol noise is N0
      const r = rng(st.seed), eb = Math.pow(10, st.eb / 10), N0 = 1 / ((8 / 7) * eb), sg = Math.sqrt(N0 / 2);
      const nI = xI.map(() => sg * gauss(r)), nQ = xQ.map(() => sg * gauss(r));
      const rI = xI.map((v, i) => v + nI[i]), rQ = xQ.map((v, i) => v + nQ[i]);
      const yI = convR(rI, p), yQ = convR(rQ, p), yI0 = convR(xI, p);
      const bI = convR(nI, p), bQ = convR(nQ, p), sq = Math.sqrt(L);    // noise after the receiver's band filter (unit in-band gain)
      const samp = syms.map((_, i) => [(i + SPAN) * L + 2 * D]);
      const y = syms.map((_, i) => [yI[(i + SPAN) * L + 2 * D], yQ[(i + SPAN) * L + 2 * D]]);
      const det = y.map(v => nearest(C, v[0], v[1])), rc = []; det.forEach(d => rc.push(+C.lab[d][0], +C.lab[d][1]));
      const dec = [], decInfo = []; for (let g = 0; g < 4; g++) { const o = hamDec(rc.slice(7 * g, 7 * g + 7)); dec.push(...o.d); decInfo.push(o); }
      const preErr = hd(rc, coded), postErr = hd(dec, bits);
      const txt = String.fromCharCode(parseInt(dec.slice(0, 8).join(""), 2)) + String.fromCharCode(parseInt(dec.slice(8).join(""), 2));
      // blocks and arrows
      NAMES.forEach((n, i) => { const w = i === 5 ? 96 : BW; block(ctx, T, POS[i][0], POS[i][1], w, BH, n[0], st.sel === i, n[1]); });
      for (let i = 0; i < 4; i++) arrow(ctx, POS[i][0] + BW + 2, 36, POS[i + 1][0] - 2, 36, T.line, 1.4);
      arrow(ctx, 718 + 0, 56, 718, POS[5][1] - 2, T.line, 1.4); arrow(ctx, 698, POS[5][1] + BH + 2, 698, POS[6][1] - 2, T.line, 1.4);
      for (let i = 6; i < 9; i++) arrow(ctx, POS[i][0] - 2, 152, POS[i + 1][0] + BW + 2, 152, T.line, 1.4);
      label(ctx, T, "transmitter", 14, 72, "left", T.muted); label(ctx, T, "receiver", 158, 190, "left", T.muted);
      // detail panel
      const R = { x: 60, y: 218, w: 660, h: 210 }, sel = st.sel;
      title(ctx, T, ["Message bits: \"NF\" in ASCII", "Coded bits: 4 data bits (blue) + 3 parity bits (amber) per codeword", "Bit pairs become QPSK symbols", "Baseband waveforms I(t) and Q(t)",
        "Passband signal on the carrier (first 5 symbols)", "Received passband signal with in-band noise (first 5 symbols)", "After down-conversion and matched filter: I(t), sampled once per symbol",
        "Detector: received samples and decision regions", "Decoder: syndrome of each received codeword", "Received bits (red = error) and the decoded message"][sel], R.x, R.y - 10);
      const bw = 18;
      if (sel === 0 || sel === 9) {
        const show = sel === 0 ? bits : dec;
        show.forEach((b, i) => { const x = R.x + 40 + i * (bw + 4) + (i >= 8 ? 24 : 0); bitBox(ctx, T, x, R.y + 50, bw, b, sel === 9 && b !== bits[i] ? "rgba(229,72,77,.35)" : null); });
        label(ctx, T, sel === 0 ? "'N' = 0x4E" : "'" + txt[0] + "'", R.x + 40 + 4 * (bw + 4), R.y + 98, "center", T.muted);
        label(ctx, T, sel === 0 ? "'F' = 0x46" : "'" + txt[1] + "'", R.x + 64 + 12 * (bw + 4), R.y + 98, "center", T.muted);
        if (sel === 9) label(ctx, T, `Decoded text: "${txt}"  ·  ${postErr} of 16 bits wrong after decoding (${preErr} of 28 coded bits were wrong before)`, R.x + 40, R.y + 150, "left", postErr ? "#e5484d" : T.fg, "600 12px Inter, sans-serif");
        else label(ctx, T, "Everything the radio sends starts as a string of bits.", R.x + 40, R.y + 150, "left", T.muted);
      } else if (sel === 1 || sel === 8) {
        for (let g = 0; g < 4; g++) for (let j = 0; j < 7; j++) {
          const x = R.x + 10 + g * 168 + j * (bw + 2), b = sel === 1 ? coded[7 * g + j] : rc[7 * g + j];
          const wrong = sel === 8 && b !== coded[7 * g + j];
          bitBox(ctx, T, x, R.y + 40, bw, b, wrong ? "rgba(229,72,77,.35)" : j < 4 ? (T.dark ? "rgba(124,180,255,.2)" : "rgba(29,78,216,.1)") : (T.dark ? "rgba(255,179,71,.22)" : "rgba(224,123,0,.12)"),
            sel === 8 && decInfo[g].pos === j ? T.acc : null);
          if (sel === 8 && j === 0) {
            const o = decInfo[g];
            label(ctx, T, "syndrome " + o.s.join(""), x, R.y + 84, "left", T.fg);
            label(ctx, T, o.pos < 0 ? "no error found" : "flip bit " + (o.pos + 1), x, R.y + 100, "left", o.pos < 0 ? T.muted : T.acc);
          }
        }
        label(ctx, T, sel === 1 ? "parity: p1 = d1⊕d2⊕d4, p2 = d1⊕d3⊕d4, p3 = d2⊕d3⊕d4 · 16 bits in, 28 bits out (rate 4/7)" :
          "Red = bit received wrong. The syndrome points at one bit to flip, so one error per codeword is corrected; two errors are not.", R.x + 10, R.y + 140, "left", T.muted);
      } else if (sel === 2 || sel === 7) {
        const CR = { x: R.x + 400, y: R.y, w: 210, h: 210 }, S = constPanel(ctx, T, CR, C, 1.6);
        C.pts.forEach((q, i) => { ctx.fillStyle = T.line; ctx.beginPath(); ctx.arc(S.sx(q[0]), S.sy(q[1]), 4, 0, 7); ctx.fill(); label(ctx, T, C.lab[i], S.sx(q[0]), S.sy(q[1]) - 9, "center", T.muted); });
        if (sel === 2) {
          syms.forEach((s, i) => { const x = R.x + 6 + (i % 7) * 52, yy = R.y + 24 + Math.floor(i / 7) * 60;
            label(ctx, T, "" + coded[2 * i] + coded[2 * i + 1], x + 18, yy + 12, "center", T.fg, "600 12px Inter, sans-serif");
            label(ctx, T, "s" + (i + 1), x + 18, yy + 30, "center", T.E); });
          label(ctx, T, "Every 2 bits pick one of 4 points.", R.x + 6, R.y + 160, "left", T.muted);
          label(ctx, T, "Neighbouring points differ in one bit (Gray).", R.x + 6, R.y + 176, "left", T.muted);
        } else {
          y.forEach((v, i) => { const ok = det[i] === syms[i]; ctx.fillStyle = ok ? T.E : "#e5484d"; ctx.beginPath(); ctx.arc(S.sx(v[0]), S.sy(v[1]), 3.5, 0, 7); ctx.fill(); });
          label(ctx, T, det.filter((d, i) => d !== syms[i]).length + " of 14 symbols land in the wrong region (red).", R.x + 6, R.y + 60, "left", T.fg);
          label(ctx, T, "Each sample is assigned to the nearest point.", R.x + 6, R.y + 80, "left", T.muted);
        }
      } else {
        // waveforms: index n in x arrays; symbol i at (i+SPAN)*L + D
        const first = sel === 4 || sel === 5, n0 = SPAN * L + D - L / 2, n1 = first ? n0 + 5 * L : n0 + 14 * L;
        const xs = [], A = [], B = [], E = [];
        for (let n = n0; n < n1; n++) {
          const t = (n - SPAN * L - D) / L; xs.push(t);
          if (sel === 3) { A.push(xI[n] * Math.sqrt(L)); B.push(xQ[n] * Math.sqrt(L)); }
          else if (sel === 4 || sel === 5) {
            const ph = 2 * Math.PI * FC * n / L, I = (xI[n] + (sel === 5 ? bI[n + D] / sq : 0)) * sq, Q = (xQ[n] + (sel === 5 ? bQ[n + D] / sq : 0)) * sq;
            A.push(Math.SQRT2 * (I * Math.cos(ph) - Q * Math.sin(ph))); E.push(Math.hypot(xI[n], xQ[n]) * Math.sqrt(2 * L));
          } else { A.push(yI[n + D]); B.push(yI0[n + D]); }
        }
        const lim = sel === 6 ? 1.6 : sel === 3 ? 1.6 : 2.6;
        ctx.fillStyle = T.panel; ctx.fillRect(R.x, R.y, R.w, R.h);
        axes(ctx, T, R, xs[0], xs[xs.length - 1], -lim, lim, "time (symbols)", "", { ny: 4 });
        const ser = [];
        if (sel === 3) ser.push({ y: A, c: T.E, w: 1.8 }, { y: B, c: T.H, w: 1.8 });
        else if (sel === 6) ser.push({ y: B, c: T.line, w: 1.2, dash: [4, 3] }, { y: A, c: T.E, w: 1.8 });
        else ser.push({ y: E, c: T.line, w: 1, dash: [3, 3] }, { y: E.map(v => -v), c: T.line, w: 1, dash: [3, 3] }, { y: A, c: sel === 5 ? T.violet : T.acc, w: 1.3 });
        plotLines(ctx, R, xs, ser, xs[0], xs[xs.length - 1], -lim, lim);
        if (sel === 3 || sel === 6) for (let i = 0; i < 14; i++) {
          const X = mapX(R, i, xs[0], xs[xs.length - 1]);
          const v = sel === 3 ? xI[(i + SPAN) * L + D] * Math.sqrt(L) : y[i][0];
          ctx.fillStyle = sel === 6 && Math.sign(v) !== Math.sign(C.pts[syms[i]][0]) ? "#e5484d" : T.E; ctx.beginPath(); ctx.arc(X, mapY(R, v, -lim, lim), 3.5, 0, 7); ctx.fill();
          if (sel === 3) { ctx.fillStyle = T.H; ctx.beginPath(); ctx.arc(X, mapY(R, xQ[(i + SPAN) * L + D] * Math.sqrt(L), -lim, lim), 3.5, 0, 7); ctx.fill(); }
        }
        if (sel === 3) legend(ctx, T, R.x + R.w - 150, R.y + 16, [[T.E, "I(t) (real part)", "line"], [T.H, "Q(t) (imaginary part)", "line"]]);
        if (sel === 6) legend(ctx, T, R.x + R.w - 170, R.y + 16, [[T.E, "received I(t)", "line"], [T.line, "without noise", "line"]]);
        if (sel === 4 || sel === 5) legend(ctx, T, R.x + R.w - 170, R.y + 16, [[sel === 5 ? T.violet : T.acc, sel === 5 ? "received s(t) + noise" : "s(t) = I cos − Q sin", "line"], [T.line, "envelope", "line"]]);
      }
      readout.innerHTML = `Eb/N0 = ${st.eb} dB · <b>${preErr}</b> of 28 coded bits wrong after detection · <b>${postErr}</b> of 16 message bits wrong after decoding · received text: <b>"${txt}"</b>.`;
    }
    onTheme(draw); draw();
  }

  // ================================================================== C2. channel coding: Hamming (7,4)
  function codingDemo(root) {
    const W = 760, H = 400;
    const st = { word: 11, flips: [0, 0, 0, 0, 0, 0, 0], eb: 6 };
    const s0 = sl("Data word d1 d2 d3 d4", 0, 15, 1, st.word, v => bin(v, 4), v => { st.word = v; st.flips = [0, 0, 0, 0, 0, 0, 0]; upd(); });
    const s1 = sl("Eb/N0 (right plot)", 0, 12, 0.25, st.eb, v => v + " dB", v => { st.eb = v; upd(); });
    const b1 = button("Clear errors", () => { st.flips = [0, 0, 0, 0, 0, 0, 0]; upd(); });
    const upd = throttled(draw);
    const { canvas, ctx, readout } = setup(root, W, H, [s0.row, s1.row, b1],
      "Left: a Hamming (7,4) codeword in its three parity circles. Click any bit to flip it, as the channel would. A circle turns red when it holds an odd number of ones; the one bit that lies in exactly the red circles is corrected. Right: bit error rate of BPSK with no code, a rate-1/3 repetition code and the Hamming code (hard decisions).");
    const P = pointer(canvas, W, H);
    // bit positions inside the Venn diagram
    const CX = [130, 210, 170], CY = [150, 150, 215], RAD = 78;
    const BP = [[170, 125], [128, 196], [212, 196], [170, 172], [95, 120], [245, 120], [170, 262]];   // d1 d2 d3 d4 p1 p2 p3
    // circles: A = {d1,d2,d4,p1}  B = {d1,d3,d4,p2}  C = {d2,d3,d4,p3}
    const CIRC = [[0, 1, 3, 4], [0, 2, 3, 5], [1, 2, 3, 6]];
    canvas.addEventListener("click", ev => { const [x, y] = P(ev); BP.forEach((b, i) => { if (Math.hypot(x - b[0], y - b[1]) < 14) { st.flips[i] ^= 1; upd(); } }); });
    canvas.style.cursor = "pointer";
    function berHam(eb) {
      const p = Qf(Math.sqrt(2 * (4 / 7) * eb)); let s = 0, c = 1;
      for (let j = 0; j <= 7; j++) { if (j > 0) c = c * (7 - j + 1) / j; if (j >= 2) s += (j / 7) * c * Math.pow(p, j) * Math.pow(1 - p, 7 - j); }
      return s;
    }
    const berRep = eb => { const p = Qf(Math.sqrt(2 * eb / 3)); return 3 * p * p * (1 - p) + p * p * p; };
    const berUnc = eb => Qf(Math.sqrt(2 * eb));
    const need = (f, t) => { let a = -2, b = 20; for (let i = 0; i < 60; i++) { const m = (a + b) / 2; f(Math.pow(10, m / 10)) > t ? a = m : b = m; } return (a + b) / 2; };
    const N5 = [need(berUnc, 1e-5), need(berHam, 1e-5), need(berRep, 1e-5)];
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      const d = bin(st.word, 4).split("").map(Number), c = hamEnc(d), r = c.map((b, i) => b ^ st.flips[i]), o = hamDec(r);
      const fail = CIRC.map(cs => cs.reduce((s, i) => s ^ r[i], 0));
      const cols = [T.E, T.acc, T.violet];
      CIRC.forEach((cs, k) => {
        ctx.beginPath(); ctx.arc(CX[k], CY[k], RAD, 0, 7);
        ctx.fillStyle = fail[k] ? "rgba(229,72,77,.12)" : (T.dark ? "rgba(255,255,255,.02)" : "rgba(15,44,76,.02)"); ctx.fill();
        ctx.strokeStyle = fail[k] ? "#e5484d" : cols[k]; ctx.lineWidth = fail[k] ? 2.4 : 1.6; ctx.stroke();
      });
      label(ctx, T, "circle A: p1", 40, 70, "left", fail[0] ? "#e5484d" : cols[0]); label(ctx, T, "circle B: p2", 240, 70, "left", fail[1] ? "#e5484d" : cols[1]);
      label(ctx, T, "circle C: p3", 230, 300, "left", fail[2] ? "#e5484d" : cols[2]);
      const names = ["d1", "d2", "d3", "d4", "p1", "p2", "p3"];
      BP.forEach((b, i) => {
        ctx.beginPath(); ctx.arc(b[0], b[1], 13, 0, 7);
        ctx.fillStyle = st.flips[i] ? "rgba(229,72,77,.35)" : i < 4 ? (T.dark ? "rgba(124,180,255,.25)" : "rgba(29,78,216,.12)") : (T.dark ? "rgba(255,179,71,.25)" : "rgba(224,123,0,.14)"); ctx.fill();
        ctx.strokeStyle = o.pos === i ? T.acc : T.border; ctx.lineWidth = o.pos === i ? 3 : 1; ctx.stroke();
        label(ctx, T, String(r[i]), b[0], b[1] + 4, "center", T.fg, "600 12px Inter, sans-serif");
        label(ctx, T, names[i], b[0], b[1] + 25, "center", T.muted, "9.5px Inter, sans-serif");
      });
      const nf = st.flips.reduce((a, b) => a + b, 0), dok = hd(o.d, d) === 0;
      label(ctx, T, "sent " + c.join("") + "  ·  received " + r.join(""), 30, 336, "left", T.fg);
      label(ctx, T, nf === 0 ? "No errors: every circle is even." : o.pos < 0 ? "Errors, but every circle is even: undetected!" :
        `Syndrome ${o.s.join("")} → flip ${names[o.pos]} → data ${o.d.join("")} ${dok ? "(correct)" : "(WRONG: too many errors)"}`, 30, 354, "left", nf === 0 ? T.muted : dok ? T.acc : "#e5484d", "600 11px Inter, sans-serif");
      // BER plot
      const R = { x: 420, y: 30, w: 316, h: 300 }, y0 = -6, y1 = 0, xs = [], U = [], Hm = [], Rp = [];
      for (let e = 0; e <= 12; e += 0.1) { const eb = Math.pow(10, e / 10); xs.push(e); U.push(Math.log10(berUnc(eb))); Hm.push(Math.log10(berHam(eb))); Rp.push(Math.log10(berRep(eb))); }
      ctx.fillStyle = T.panel; ctx.fillRect(R.x, R.y, R.w, R.h);
      axes(ctx, T, R, 0, 12, y0, y1, "Eb/N0 (dB)", "bit error rate", { ny: 6, fy: logFmt, ylOff: 40 });
      plotLines(ctx, R, xs, [{ y: Rp, c: T.violet, w: 1.6 }, { y: U, c: T.line, w: 1.8 }, { y: Hm, c: T.acc, w: 2 }], 0, 12, y0, y1);
      vline(ctx, R, mapX(R, st.eb, 0, 12), T.amber, [4, 3], 1.2);
      legend(ctx, T, R.x + 10, R.y + R.h - 46, [[T.line, "no code (BPSK)", "line"], [T.acc, "Hamming (7,4), rate 4/7", "line"], [T.violet, "repetition ×3, rate 1/3", "line"]]);
      title(ctx, T, "Bit error rate (per information bit)", R.x, R.y - 10);
      const eb = Math.pow(10, st.eb / 10);
      readout.innerHTML = `At Eb/N0 = ${st.eb} dB: no code <b>${berUnc(eb).toExponential(1)}</b>, Hamming <b>${berHam(eb).toExponential(1)}</b>, repetition <b>${berRep(eb).toExponential(1)}</b>. ` +
        `To reach 10⁻⁵ the Hamming code needs ${fmt(N5[1], "dB")} instead of ${fmt(N5[0], "dB")} (a ${fmt(N5[0] - N5[1], "dB")} coding gain); repetition needs ${fmt(N5[2], "dB")}, worse than no code, because it spends 3× the energy per bit.`;
    }
    onTheme(draw); draw();
  }

  // ================================================================== C3. symbol mapping
  function mappingDemo(root) {
    const W = 760, H = 440;
    const st = { mod: "qam16", lab: "gray", eb: 10, seed: 3 };
    const s0 = selectCtrl("Modulation", MODS, v => { st.mod = v; upd(); }); s0.sel.value = st.mod;
    const s1 = selectCtrl("Bit labelling", [["gray", "Gray (neighbours differ in 1 bit)"], ["natural", "natural binary"]], v => { st.lab = v; upd(); });
    const s2 = sl("Eb/N0", 0, 20, 0.5, st.eb, v => v + " dB", v => { st.eb = v; upd(); });
    const b1 = button("New bits", () => { st.seed++; upd(); });
    const upd = throttled(draw);
    const { ctx, readout } = setup(root, W, H, [s0.row, s1.row, s2.row, b1],
      "Top: 24 bits, cut into groups of k bits. Each group picks one constellation point (same colour). Grey dots: 3000 noisy received symbols at this Eb/N0; dashed lines are the decision boundaries.");
    const COLS = ["#1d4ed8", "#c2185b", "#0f9d94", "#e07b00", "#6a1b9a", "#2e7d32", "#8d6e63", "#00838f", "#ad1457", "#5d4037", "#3949ab", "#f9a825", "#6d4c41", "#00695c", "#7b1fa2", "#c62828", "#1565c0", "#558b2f", "#ef6c00", "#4527a0", "#2e7d32", "#283593", "#9e9d24", "#d84315"];
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      const C = constel(st.mod, st.lab), k = C.k, r = rng(st.seed);
      const bits = Array.from({ length: 24 }, () => (r() < 0.5 ? 0 : 1)), ns = 24 / k;
      // bit strip
      const bw = 20;
      for (let i = 0; i < 24; i++) {
        const g = Math.floor(i / k), x = 30 + i * (bw + 3) + g * 4;
        ctx.fillStyle = COLS[g % COLS.length] + "33"; ctx.fillRect(x, 16, bw, bw); ctx.strokeStyle = COLS[g % COLS.length]; ctx.lineWidth = 1.4; ctx.strokeRect(x, 16, bw, bw);
        label(ctx, T, String(bits[i]), x + bw / 2, 30, "center", T.fg, "600 11px Inter, sans-serif");
        if (i % k === 0) label(ctx, T, "s" + (g + 1), x + (k * (bw + 3) - 3) / 2, 50, "center", COLS[g % COLS.length], "600 10px Inter, sans-serif");
      }
      // constellation
      const lim = C.name === "qam64" ? 1.45 : C.name === "qam16" ? 1.45 : 1.6, CR = { x: 40, y: 70, w: 340, h: 340 }, S = constPanel(ctx, T, CR, C, lim);
      const eb = Math.pow(10, st.eb / 10), N0 = 1 / (k * eb), sg = Math.sqrt(N0 / 2), rn = rng(99 + st.seed);
      const cloud = []; let se = 0, be = 0; const NT = 20000;
      for (let i = 0; i < NT; i++) {
        const s = Math.floor(rn() * C.M), yr = C.pts[s][0] + sg * gauss(rn), yi = C.pts[s][1] + sg * gauss(rn), d = nearest(C, yr, yi);
        if (i < 3000) cloud.push([yr, yi]); if (d !== s) { se++; be += hd(C.lab[d], C.lab[s]); }
      }
      S.cloud(cloud, T.dark ? "rgba(230,237,243,.18)" : "rgba(15,44,76,.16)", 1);
      const used = [];
      for (let g = 0; g < ns; g++) { const lb = bits.slice(g * k, g * k + k).join(""); used.push([C.lab.indexOf(lb), g]); }
      C.pts.forEach((q, i) => {
        const u = used.find(x => x[0] === i);
        ctx.fillStyle = u ? COLS[u[1] % COLS.length] : T.fg; ctx.beginPath(); ctx.arc(S.sx(q[0]), S.sy(q[1]), u ? 6 : 3.2, 0, 7); ctx.fill();
        label(ctx, T, C.lab[i], S.sx(q[0]), S.sy(q[1]) - (C.M === 64 ? 6 : 9), "center", u ? COLS[u[1] % COLS.length] : T.muted, (C.M === 64 ? "8px" : "10px") + " Inter, sans-serif");
      });
      // right side: mapping table and stats
      const X0 = 410; label(ctx, T, "Bits → symbol (first groups)", X0, 88, "left", T.fg, "600 11.5px Inter, sans-serif");
      used.slice(0, 8).forEach(([idx, g], j) => { const q = C.pts[idx];
        label(ctx, T, `s${g + 1}:  ${C.lab[idx]}  →  ${q[0] >= 0 ? " " : ""}${q[0].toFixed(2)} ${q[1] >= 0 ? "+" : "−"} j${Math.abs(q[1]).toFixed(2)}`, X0, 110 + 18 * j, "left", COLS[g % COLS.length], "11px ui-monospace, monospace"); });
      const ser = se / NT, ber = be / (NT * k), th = berTheory(C.name, eb);
      const lines = [`${C.M} points, k = log₂ ${C.M} = ${k} bits per symbol`, `Average energy per symbol Es = 1, per bit Eb = Es/k`,
        `Measured symbol error rate: ${ser.toExponential(2)}`, `Measured bit error rate: ${ber.toExponential(2)}`,
        `Wrong bits per symbol error: ${se ? (be / se).toFixed(2) : "–"}`, st.lab === "gray" ? `Theory (Gray, approx.): BER ≈ ${th.toExponential(2)}` : `Natural labels: more bits wrong per symbol error`];
      lines.forEach((t, j) => label(ctx, T, t, X0, 280 + 20 * j, "left", j >= 2 ? T.fg : T.muted));
      readout.innerHTML = `${MODNAME[C.name]} with ${st.lab === "gray" ? "Gray" : "natural"} labels at Eb/N0 = ${st.eb} dB: a symbol error costs on average <b>${se ? (be / se).toFixed(2) : "–"}</b> bits. ` +
        (st.lab === "gray" ? "With Gray labels the nearest wrong point differs in one bit, so this stays close to 1." : "Natural binary labels put points with several different bits side by side, so each symbol error costs more bits.");
    }
    onTheme(draw); draw();
  }

  // ================================================================== C4. pulse shaping and the Nyquist criterion
  function pulseDemo(root) {
    const W = 760, H = 470, L = 16, S = 8;
    const st = { kind: "rc", a: 0.35 };
    const s0 = selectCtrl("Pulse", [["rect", "rectangular"], ["sinc", "sinc (ideal Nyquist)"], ["rc", "raised cosine"], ["rrc1", "root raised cosine at the transmitter only"], ["rrc2", "root raised cosine at transmitter and receiver"]], v => { st.kind = v; upd(); });
    s0.sel.value = st.kind;
    const s1 = sl("Roll-off α", 0, 1, 0.05, st.a, v => v.toFixed(2), v => { st.a = v; upd(); });
    const upd = throttled(draw);
    const { ctx, readout } = setup(root, W, H, [s0.row, s1.row],
      "Top left: 12 BPSK symbols, each sent as one pulse (faint) and their sum (bold); dots mark the sampling instants. Top right: the spectrum of one transmitted pulse. Bottom: the eye diagram, all 2-symbol stretches of a long random sequence overlaid.");
    const R1 = { x: 56, y: 26, w: 400, h: 170 }, R2 = { x: 510, y: 26, w: 226, h: 170 }, R3 = { x: 56, y: 262, w: 680, h: 170 };
    function overall() {
      const a = Math.max(st.a, 1e-3);
      if (st.kind === "rect") { const g = []; for (let n = -S * L; n <= S * L; n++) g.push(n >= -L / 2 && n < L / 2 ? 1 : 0); return { g, tx: g }; }
      if (st.kind === "sinc") { const g = taps((t) => sinc(t), 0, L, S); return { g, tx: g }; }
      if (st.kind === "rc") { const g = taps(rcPulse, a, L, S); return { g, tx: g }; }
      const h = taps(rrcPulse, a, L, S);
      if (st.kind === "rrc1") return { g: h, tx: h };
      const c = convR(h, h), e = h.reduce((s, v) => s + v * v, 0) / L, mid = (c.length - 1) / 2, g = [];
      for (let n = -S * L; n <= S * L; n++) g.push(c[mid + n] / (e * L));
      return { g, tx: h };
    }
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      const { g, tx } = overall(), mid = S * L, g0 = g[mid];
      const r = rng(5), NS = 12, sy = Array.from({ length: NS }, () => (r() < 0.5 ? -1 : 1));
      // waveform over symbols -1 .. NS
      const n0 = -L, n1 = NS * L, xs = [], sum = [];
      for (let n = n0; n <= n1; n++) { xs.push(n / L); let v = 0; sy.forEach((s, m) => { const k = n - m * L + mid; if (k >= 0 && k < g.length) v += s * g[k] / g0; }); sum.push(v); }
      ctx.fillStyle = T.panel; ctx.fillRect(R1.x, R1.y, R1.w, R1.h);
      axes(ctx, T, R1, -1, NS, -2, 2, "time (symbol periods T)", "amplitude", { ny: 4 });
      const faint = sy.map((s, m) => ({ y: xs.map(t => { const k = Math.round(t * L) - m * L + mid; return k >= 0 && k < g.length ? s * g[k] / g0 : 0; }), c: T.line, w: 0.8 }));
      plotLines(ctx, R1, xs, [...faint, { y: sum, c: T.E, w: 2 }], -1, NS, -2, 2);
      sy.forEach((s, m) => { const X = mapX(R1, m, -1, NS), v = sum[(m + 1) * L]; ctx.fillStyle = Math.abs(v - s) > 0.05 ? "#e5484d" : T.acc; ctx.beginPath(); ctx.arc(X, mapY(R1, v, -2, 2), 3.5, 0, 7); ctx.fill(); });
      title(ctx, T, "Transmitted pulses and their sum", R1.x, R1.y - 10);
      // spectrum of tx pulse
      const K = 4096, re = new Float64Array(K), im = new Float64Array(K); tx.forEach((v, i) => re[i] = v); fft(re, im);
      const fx = [], P = []; let pm = 0; for (let k = -K / 2; k < K / 2; k++) { const j = (k + K) % K, f = k / K * L; if (Math.abs(f) > 2) continue; const v = re[j] ** 2 + im[j] ** 2; fx.push(f); P.push(v); pm = Math.max(pm, v); }
      ctx.fillStyle = T.panel; ctx.fillRect(R2.x, R2.y, R2.w, R2.h);
      axes(ctx, T, R2, -2, 2, -60, 0, "frequency × T", "dB", { ny: 3, ylOff: 30 });
      plotLines(ctx, R2, fx, [{ y: P.map(v => db(v / pm)), c: T.violet, w: 1.6 }], -2, 2, -60, 0);
      if (st.kind !== "rect") { const B = st.kind === "sinc" ? 0.5 : (1 + st.a) / 2; [-B, B].forEach(b => vline(ctx, R2, mapX(R2, b, -2, 2), T.amber, [4, 3], 1)); }
      title(ctx, T, "Spectrum of the transmitted pulse", R2.x, R2.y - 10);
      // eye diagram from 400 random symbols
      const N = 400, r2 = rng(17), s2 = Array.from({ length: N }, () => (r2() < 0.5 ? -1 : 1));
      ctx.fillStyle = T.panel; ctx.fillRect(R3.x, R3.y, R3.w, R3.h);
      axes(ctx, T, R3, -1, 1, -2, 2, "time within the eye (symbol periods, 0 = sampling instant)", "", { ny: 4 });
      ctx.save(); ctx.beginPath(); ctx.rect(R3.x, R3.y, R3.w, R3.h); ctx.clip(); ctx.strokeStyle = T.dark ? "rgba(124,180,255,.22)" : "rgba(29,78,216,.18)"; ctx.lineWidth = 1;
      let worst = 0, minOpen = 9;
      for (let c = 20; c < N - 20; c++) {
        ctx.beginPath();
        for (let n = -L; n <= L; n++) {
          let v = 0; for (let m = c - S - 1; m <= c + S + 1; m++) { const k = n + (c - m) * L + mid; if (k >= 0 && k < g.length) v += s2[m] * g[k] / g0; }
          const X = mapX(R3, n / L, -1, 1), Y = mapY(R3, v, -2, 2); n === -L ? ctx.moveTo(X, Y) : ctx.lineTo(X, Y);
          if (n === 0) { worst = Math.max(worst, Math.abs(v - s2[c])); minOpen = Math.min(minOpen, v * s2[c]); }
        }
        ctx.stroke();
      }
      ctx.restore(); vline(ctx, R3, mapX(R3, 0, -1, 1), T.amber, [4, 3], 1.2);
      title(ctx, T, "Eye diagram", R3.x, R3.y - 10);
      const bwTxt = st.kind === "rect" ? "main lobe ±1/T, sidelobes beyond" : st.kind === "sinc" ? "1/(2T), the minimum possible" : `(1+α)/(2T) = ${((1 + st.a) / 2).toFixed(2)}/T`;
      readout.innerHTML = `Bandwidth: <b>${bwTxt}</b> · worst ISI at the sampling instant: <b>${worst < 1e-4 ? "0" : fmt(100 * worst)}%</b> of the symbol · eye opening: <b>${fmt(Math.round(1000 * Math.max(0, minOpen)) / 10)}%</b>. ` +
        ({ rect: "No ISI, but the spectrum spreads far beyond the band.", sinc: "No ISI and the narrowest band, but the tails decay slowly: any timing error hurts (watch how thin the eye is horizontally).",
          rc: "No ISI at the sampling instant for any α; larger α costs bandwidth and buys a wider, safer eye.", rrc1: "A root raised cosine alone is not a Nyquist pulse: the eye is partly closed.",
          rrc2: "Root raised cosine at both ends: their product is a raised cosine, so ISI vanishes, and the receiver filter is also the matched filter." })[st.kind];
      s1.row.style.opacity = st.kind === "rect" || st.kind === "sinc" ? 0.4 : 1;
    }
    onTheme(draw); draw();
  }

  // ================================================================== C5. I/Q up- and down-conversion
  function iqDemo2(root) {
    const W = 760, H = 470, L = 32;
    const st = { fc: 4, phi: 0 };
    const s0 = sl("Carrier frequency", 2, 10, 1, st.fc, v => v + " × symbol rate", v => { st.fc = v; upd(); });
    const s1 = sl("Receiver LO phase error", -180, 180, 5, st.phi, v => v + "°", v => { st.phi = v; upd(); });
    const upd = throttled(draw);
    const { ctx, readout } = setup(root, W, H, [s0.row, s1.row],
      "QPSK symbols shaped with a raised cosine. I(t) rides on a cosine and Q(t) on a sine of the same carrier; their sum is one real signal. The receiver multiplies by its own cosine and sine to recover I and Q.");
    const R1 = { x: 56, y: 26, w: 430, h: 100 }, R2 = { x: 56, y: 172, w: 430, h: 96 }, R3 = { x: 56, y: 330, w: 430, h: 100 }, RC = { x: 536, y: 60, w: 200, h: 200 };
    const C = constel("qpsk"), r0 = rng(21), NS = 64, sy = Array.from({ length: NS }, () => Math.floor(r0() * 4)), g = taps(rcPulse, 0.35, L, 6), mid = 6 * L;
    const I = new Float64Array(NS * L), Q = new Float64Array(NS * L);
    for (let n = 0; n < NS * L; n++) sy.forEach((s, m) => { const k = n - m * L + mid; if (k >= 0 && k < g.length) { I[n] += C.pts[s][0] * g[k]; Q[n] += C.pts[s][1] * g[k]; } });
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      const a0 = 20 * L, a1 = 30 * L, xs = [], vi = [], vq = [], vp = [];
      for (let n = a0; n < a1; n++) { const ph = 2 * Math.PI * st.fc * n / L; xs.push(n / L - 20); vi.push(I[n]); vq.push(Q[n]); vp.push(Math.SQRT2 * (I[n] * Math.cos(ph) - Q[n] * Math.sin(ph))); }
      ctx.fillStyle = T.panel; ctx.fillRect(R1.x, R1.y, R1.w, R1.h);
      axes(ctx, T, R1, 0, 10, -1.2, 1.2, "", "baseband", { ny: 2, ylOff: 34 });
      plotLines(ctx, R1, xs, [{ y: vi, c: T.E, w: 1.8 }, { y: vq, c: T.H, w: 1.8 }], 0, 10, -1.2, 1.2);
      legend(ctx, T, R1.x + R1.w - 64, R1.y + 16, [[T.E, "I(t)", "line"], [T.H, "Q(t)", "line"]]);
      title(ctx, T, "Baseband: two real waveforms, one complex signal I + jQ", R1.x, R1.y - 10);
      ctx.fillStyle = T.panel; ctx.fillRect(R2.x, R2.y, R2.w, R2.h);
      axes(ctx, T, R2, 0, 10, -1.8, 1.8, "time (symbols)", "passband", { ny: 2, ylOff: 34 });
      plotLines(ctx, R2, xs, [{ y: vp, c: T.acc, w: 1.2 }], 0, 10, -1.8, 1.8);
      title(ctx, T, "Passband: s(t) = √2 [ I(t) cos 2πf꜀t − Q(t) sin 2πf꜀t ]", R2.x, R2.y - 10);
      // spectra
      const K = 2048, bre = new Float64Array(K), bim = new Float64Array(K), pre = new Float64Array(K), pim = new Float64Array(K);
      for (let n = 0; n < K; n++) { const w = hann(n, K); bre[n] = I[n] * w; bim[n] = Q[n] * w; const ph = 2 * Math.PI * st.fc * n / L; pre[n] = w * Math.SQRT2 * (I[n] * Math.cos(ph) - Q[n] * Math.sin(ph)); }
      fft(bre, bim); fft(pre, pim);
      const fx = [], PB = [], PP = []; let m1 = 0, m2 = 0;
      for (let k = -K / 2; k < K / 2; k++) { const j = (k + K) % K, f = k / K * L; if (Math.abs(f) > 13) continue; fx.push(f); const a = bre[j] ** 2 + bim[j] ** 2, b = pre[j] ** 2 + pim[j] ** 2; PB.push(a); PP.push(b); m1 = Math.max(m1, a); m2 = Math.max(m2, b); }
      ctx.fillStyle = T.panel; ctx.fillRect(R3.x, R3.y, R3.w, R3.h);
      axes(ctx, T, R3, -13, 13, -50, 0, "frequency (× symbol rate)", "dB", { ny: 5, ylOff: 30 });
      plotLines(ctx, R3, fx, [{ y: PB.map(v => db(v / m1)), c: T.E, w: 1.4 }, { y: PP.map(v => db(v / m2)), c: T.acc, w: 1.6 }], -13, 13, -50, 0);
      legend(ctx, T, R3.x + 8, R3.y + 16, [[T.E, "baseband I + jQ", "line"], [T.acc, "passband s(t)", "line"]]);
      title(ctx, T, "Spectra: up-conversion moves the band to ±f꜀", R3.x, R3.y - 10);
      // receiver constellation
      const S = constPanel(ctx, T, RC, C, 1.5, { regions: true }), ph = st.phi * Math.PI / 180;
      C.pts.forEach(q => { ctx.strokeStyle = T.line; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(S.sx(q[0]), S.sy(q[1]), 6, 0, 7); ctx.stroke(); });
      const rn = rng(4);
      for (let i = 0; i < 200; i++) { const s = Math.floor(rn() * 4), x = C.pts[s][0], y = C.pts[s][1], c = Math.cos(-ph), sn = Math.sin(-ph), e1 = 0.06 * gauss(rn), e2 = 0.06 * gauss(rn);
        const u = x * c - y * sn + e1, v = x * sn + y * c + e2, ok = nearest(C, u, v) === s; ctx.fillStyle = ok ? T.E : "#e5484d"; ctx.fillRect(S.sx(u) - 1.5, S.sy(v) - 1.5, 3, 3); }
      title(ctx, T, "Receiver output (after down-conversion)", RC.x - 10, RC.y - 10);
      const errs = Math.abs(st.phi) > 45 ? "every symbol is decided wrongly" : Math.abs(st.phi) >= 40 ? "points sit on the decision boundaries" : "decisions are still right";
      readout.innerHTML = `Carrier at ${st.fc}× the symbol rate. A receiver phase error of ${st.phi}° rotates every received point by ${-st.phi}°: ${errs}. ` +
        `The carrier frequency does not change the baseband result; it only decides where in the spectrum the signal travels.`;
    }
    onTheme(draw); draw();
  }

  // ================================================================== C6. noise, SNR and Eb/N0
  function noiseDemo(root) {
    const W = 760, H = 420;
    const st = { lb: 7, nf: 7, pr: -90, mod: "qam16" };
    const s0 = sl("Bandwidth B", 3, 9, 0.1, st.lb, v => { const b = Math.pow(10, v); return b >= 1e9 ? fmt(b / 1e9, "GHz") : b >= 1e6 ? fmt(b / 1e6, "MHz") : fmt(b / 1e3, "kHz"); }, v => { st.lb = v; upd(); });
    const s1 = sl("Receiver noise figure", 0, 12, 0.5, st.nf, v => v + " dB", v => { st.nf = v; upd(); });
    const s2 = sl("Received power", -130, -40, 1, st.pr, v => v + " dBm", v => { st.pr = v; upd(); });
    const s3 = selectCtrl("Modulation", MODS, v => { st.mod = v; upd(); }); s3.sel.value = st.mod;
    const upd = throttled(draw);
    const { ctx, readout } = setup(root, W, H, [s0.row, s1.row, s2.row, s3.row],
      "Left: the levels in dBm. Thermal noise has a fixed density of −174 dBm per hertz at room temperature; the receiver sees it over the whole bandwidth B, plus its own noise figure. Right: what that SNR does to the received constellation (symbol rate B/1.25, roll-off 0.25).");
    const R = { x: 70, y: 24, w: 150, h: 370 }, RC = { x: 450, y: 40, w: 290, h: 290 };
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      const B = Math.pow(10, st.lb), N = -174 + 10 * Math.log10(B) + st.nf, snr = st.pr - N, C = constel(st.mod), k = C.k;
      const esn0 = snr + 10 * Math.log10(1.25), ebn0 = esn0 - 10 * Math.log10(k), y0 = -180, y1 = -30;
      ctx.fillStyle = T.panel; ctx.fillRect(R.x, R.y, R.w, R.h);
      axes(ctx, T, R, 0, 1, y0, y1, "", "level (dBm)", { ny: 6, fx: () => "", fy: v => v });
      const Y = v => mapY(R, v, y0, y1), bar = (v, c, t, x) => { ctx.strokeStyle = c; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(R.x + 10, Y(v)); ctx.lineTo(R.x + R.w - 10, Y(v)); ctx.stroke(); label(ctx, T, t, x || R.x + R.w + 6, Y(v) + 4, "left", c); };
      bar(-174, T.line, "−174 dBm/Hz (kT, per hertz)"); bar(N - st.nf, T.violet, "thermal noise in B: " + fmt(N - st.nf, "dBm")); bar(N, T.H, "+ noise figure: " + fmt(N, "dBm")); bar(st.pr, T.E, "signal: " + st.pr + " dBm");
      if (snr > 0) arrow(ctx, R.x + R.w / 2, Y(N), R.x + R.w / 2, Y(st.pr), T.acc, 1.6);
      label(ctx, T, "SNR " + fmt(snr, "dB"), R.x + R.w / 2 - 8, (Y(N) + Y(st.pr)) / 2 + 4, "right", T.acc, "600 11px Inter, sans-serif");
      const S = constPanel(ctx, T, RC, C, 1.6), eb = Math.pow(10, ebn0 / 10), N0 = 1 / (k * eb), sg = Math.sqrt(N0 / 2), rn = rng(8), cl = [];
      for (let i = 0; i < 2500; i++) { const s = Math.floor(rn() * C.M); cl.push([C.pts[s][0] + sg * gauss(rn), C.pts[s][1] + sg * gauss(rn)]); }
      S.cloud(cl, T.dark ? "rgba(124,180,255,.35)" : "rgba(29,78,216,.28)", 1.1);
      C.pts.forEach(q => { ctx.fillStyle = T.fg; ctx.beginPath(); ctx.arc(S.sx(q[0]), S.sy(q[1]), 2.5, 0, 7); ctx.fill(); });
      title(ctx, T, MODNAME[C.name] + " at this SNR", RC.x, RC.y - 10);
      readout.innerHTML = `Noise power N = −174 + 10 log₁₀B + NF = <b>${fmt(N, "dBm")}</b> · SNR = <b>${fmt(snr, "dB")}</b> · Es/N0 = SNR·B/Rs = <b>${fmt(esn0, "dB")}</b> · Eb/N0 = Es/N0 − 10 log₁₀k = <b>${fmt(ebn0, "dB")}</b> · BER ≈ <b>${berTheory(C.name, eb).toExponential(1)}</b>. ` +
        `Ten times more bandwidth costs 10 dB of SNR at the same received power.`;
    }
    onTheme(draw); draw();
  }

  // ================================================================== C7. detection and bit error rate
  function detectDemo(root) {
    const W = 760, H = 420;
    const st = { mod: "qpsk", eb: 6, seed: 1 };
    const s0 = selectCtrl("Modulation", MODS, v => { st.mod = v; upd(); }); s0.sel.value = st.mod;
    const s1 = sl("Eb/N0", 0, 20, 0.5, st.eb, v => v + " dB", v => { st.eb = v; upd(); });
    const b1 = button("Run again", () => { st.seed++; upd(); });
    const upd = throttled(draw);
    const { ctx, readout } = setup(root, W, H, [s0.row, s1.row, b1],
      "Left: 400 received samples after the matched filter; each is decided as the nearest constellation point (dashed boundaries), red ones are wrong. Right: bit error rate versus Eb/N0 for each modulation (theory, Gray labels) and the rate measured here over 50 000 symbols (dot).");
    const RC = { x: 40, y: 40, w: 300, h: 300 }, R = { x: 420, y: 30, w: 316, h: 320 };
    const COL = T => ({ bpsk: T.E, qpsk: T.acc, "8psk": T.violet, qam16: T.amber, qam64: T.H });
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      const C = constel(st.mod), eb = Math.pow(10, st.eb / 10), N0 = 1 / (C.k * eb), sg = Math.sqrt(N0 / 2), rn = rng(st.seed * 7 + 1);
      const S = constPanel(ctx, T, RC, C, 1.6); let be = 0, se = 0; const NT = 50000;
      for (let i = 0; i < NT; i++) {
        const s = Math.floor(rn() * C.M), u = C.pts[s][0] + sg * gauss(rn), v = C.pts[s][1] + sg * gauss(rn), d = nearest(C, u, v);
        if (d !== s) { se++; be += hd(C.lab[d], C.lab[s]); }
        if (i < 400) { ctx.fillStyle = d === s ? (T.dark ? "rgba(124,180,255,.7)" : "rgba(29,78,216,.6)") : "#e5484d"; ctx.fillRect(S.sx(u) - 1.6, S.sy(v) - 1.6, 3.2, 3.2); }
      }
      C.pts.forEach(q => { ctx.fillStyle = T.fg; ctx.beginPath(); ctx.arc(S.sx(q[0]), S.sy(q[1]), 2.6, 0, 7); ctx.fill(); });
      title(ctx, T, MODNAME[C.name] + ": received samples and decisions", RC.x, RC.y - 10);
      const xs = []; for (let e = 0; e <= 20; e += 0.1) xs.push(e);
      ctx.fillStyle = T.panel; ctx.fillRect(R.x, R.y, R.w, R.h);
      axes(ctx, T, R, 0, 20, -6, 0, "Eb/N0 (dB)", "bit error rate", { ny: 6, fy: logFmt, ylOff: 40 });
      const cols = COL(T);
      plotLines(ctx, R, xs, MODS.map(([m]) => ({ y: xs.map(e => Math.log10(berTheory(m, Math.pow(10, e / 10)))), c: cols[m], w: m === st.mod ? 2.6 : 1.2 })), 0, 20, -6, 0);
      const ber = be / (NT * C.k);
      if (ber > 0) { ctx.fillStyle = cols[st.mod]; ctx.beginPath(); ctx.arc(mapX(R, st.eb, 0, 20), mapY(R, Math.log10(ber), -6, 0), 5, 0, 7); ctx.fill(); ctx.strokeStyle = T.fg; ctx.lineWidth = 1; ctx.stroke(); }
      legend(ctx, T, R.x + R.w - 92, R.y + 16, MODS.map(([m]) => [cols[m], MODNAME[m], "line"]));
      title(ctx, T, "Bit error rate", R.x, R.y - 10);
      const need = t => { let a = -5, b = 40; for (let i = 0; i < 60; i++) { const m = (a + b) / 2; berTheory(st.mod, Math.pow(10, m / 10)) > t ? a = m : b = m; } return (a + b) / 2; };
      readout.innerHTML = `${MODNAME[C.name]} at Eb/N0 = ${st.eb} dB: measured BER <b>${ber > 0 ? ber.toExponential(2) : "< " + (1 / (NT * C.k)).toExponential(0)}</b> (${se} symbol errors in ${NT}), theory <b>${berTheory(st.mod, eb).toExponential(2)}</b>. ` +
        `It needs <b>${fmt(need(1e-3), "dB")}</b> for 10⁻³ and <b>${fmt(need(1e-6), "dB")}</b> for 10⁻⁶. Each extra bit per symbol packs the points closer, so it costs more energy per bit.`;
    }
    onTheme(draw); draw();
  }

  // ================================================================== C8. synchronization: timing, frequency, phase
  function syncDemo(root) {
    const W = 760, H = 430, S = 8;
    const st = { tau: 0.25, cfo: 0.004, phi: 30, corr: "none", eb: 14 };
    const s0 = sl("Timing offset τ", -0.5, 0.5, 0.01, st.tau, v => v.toFixed(2) + " T", v => { st.tau = v; upd(); });
    const s1 = sl("Carrier frequency offset Δf", 0, 0.02, 0.0005, st.cfo, v => (v * 100).toFixed(2) + "% of symbol rate", v => { st.cfo = v; upd(); });
    const s2 = sl("Carrier phase offset", -180, 180, 5, st.phi, v => v + "°", v => { st.phi = v; upd(); });
    const s3 = selectCtrl("Correction", [["none", "none"], ["phase", "phase from pilots"], ["pf", "phase + frequency from pilots"], ["all", "timing + phase + frequency"]], v => { st.corr = v; upd(); });
    const upd = throttled(draw);
    const { ctx, readout } = setup(root, W, H, [s0.row, s1.row, s2.row, s3.row],
      "QPSK, raised cosine (α = 0.35), Eb/N0 = 14 dB, 200 symbols with one known pilot every 10 symbols. Left: eye diagram of I(t), with the receiver's sampling instant (amber). Right: the samples after correction, coloured from first (blue) to last (amber).");
    const RE = { x: 56, y: 30, w: 300, h: 300 }, RC = { x: 420, y: 30, w: 300, h: 300 };
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      const C = constel("qpsk"), N = 200, r = rng(31), sy = Array.from({ length: N }, () => Math.floor(r() * 4)), a = 0.35;
      const N0 = 1 / (2 * Math.pow(10, st.eb / 10)), sg = Math.sqrt(N0 / 2), ph0 = st.phi * Math.PI / 180;
      const z = (t) => { let I = 0, Q = 0; const m0 = Math.floor(t) - S, m1 = Math.ceil(t) + S; for (let m = Math.max(0, m0); m <= Math.min(N - 1, m1); m++) { const g = rcPulse(t - m, a); I += C.pts[sy[m]][0] * g; Q += C.pts[sy[m]][1] * g; } return [I, Q]; };
      // received continuous-time baseband: z(t - tau) e^{j(2 pi cfo t + phi)}
      let eps = 0;
      if (st.corr === "all") { let best = -1; for (let e = -0.5; e <= 0.5; e += 0.02) { let s = 0; for (let k = 20; k < 180; k += 2) { const v = z(k + e - st.tau); s += v[0] ** 2 + v[1] ** 2; } if (s > best) { best = s; eps = e; } } }
      const rn = rng(77), y = [];
      for (let k = 0; k < N; k++) { const t = k + eps, v = z(t - st.tau), ph = 2 * Math.PI * st.cfo * t + ph0; y.push([v[0] * Math.cos(ph) - v[1] * Math.sin(ph) + sg * gauss(rn), v[0] * Math.sin(ph) + v[1] * Math.cos(ph) + sg * gauss(rn)]); }
      // pilot-based phase / frequency estimate
      let A = 0, Bf = 0;
      if (st.corr !== "none") {
        const ks = [], th = []; let prev = 0;
        for (let k = 0; k < N; k += 10) { const p = C.pts[sy[k]], u = y[k][0] * p[0] + y[k][1] * p[1], v = y[k][1] * p[0] - y[k][0] * p[1]; let t = Math.atan2(v, u);
          if (ks.length) { while (t - prev > Math.PI) t -= 2 * Math.PI; while (t - prev < -Math.PI) t += 2 * Math.PI; } prev = t; ks.push(k); th.push(t); }
        if (st.corr === "phase") { let c = 0, s = 0; th.forEach(t => { c += Math.cos(t); s += Math.sin(t); }); A = Math.atan2(s, c); }
        else { const n = ks.length, mk = ks.reduce((p, q) => p + q, 0) / n, mt = th.reduce((p, q) => p + q, 0) / n; let num = 0, den = 0; ks.forEach((k, i) => { num += (k - mk) * (th[i] - mt); den += (k - mk) ** 2; }); Bf = num / den; A = mt - Bf * mk; }
      }
      const yc = y.map((v, k) => { const ph = -(A + Bf * k); return [v[0] * Math.cos(ph) - v[1] * Math.sin(ph), v[0] * Math.sin(ph) + v[1] * Math.cos(ph)]; });
      let errs = 0, evm = 0; yc.forEach((v, k) => { if (k % 10 === 0) return; const d = nearest(C, v[0], v[1]); if (d !== sy[k]) errs += hd(C.lab[d], C.lab[sy[k]]); evm += (v[0] - C.pts[sy[k]][0]) ** 2 + (v[1] - C.pts[sy[k]][1]) ** 2; });
      evm = 10 * Math.log10(evm / (N * 0.9));
      // eye of I(t) (noise-free, no rotation) with sampling instant
      ctx.fillStyle = T.panel; ctx.fillRect(RE.x, RE.y, RE.w, RE.h);
      axes(ctx, T, RE, -1, 1, -1.4, 1.4, "time (symbols)", "I(t)", { ny: 4, ylOff: 32 });
      ctx.save(); ctx.beginPath(); ctx.rect(RE.x, RE.y, RE.w, RE.h); ctx.clip(); ctx.strokeStyle = T.dark ? "rgba(124,180,255,.25)" : "rgba(29,78,216,.2)";
      for (let c = 15; c < 150; c++) { ctx.beginPath(); for (let i = 0; i <= 40; i++) { const t = -1 + i / 20, v = z(c + t - st.tau)[0], X = mapX(RE, t, -1, 1), Y = mapY(RE, v, -1.4, 1.4); i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); } ctx.stroke(); }
      ctx.restore(); vline(ctx, RE, mapX(RE, eps, -1, 1), T.amber, [], 2); vline(ctx, RE, mapX(RE, st.tau, -1, 1), T.line, [3, 3], 1);
      title(ctx, T, "Eye of the received I(t) and the sampling instant", RE.x, RE.y - 10);
      const S2 = constPanel(ctx, T, RC, C, 1.6);
      yc.forEach((v, k) => { const f = k / N, c = parula(f); ctx.fillStyle = `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`; ctx.fillRect(S2.sx(v[0]) - 1.8, S2.sy(v[1]) - 1.8, 3.6, 3.6); });
      C.pts.forEach(q => { ctx.strokeStyle = T.fg; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(S2.sx(q[0]), S2.sy(q[1]), 6, 0, 7); ctx.stroke(); });
      title(ctx, T, "Received samples after correction", RC.x, RC.y - 10);
      const estTxt = st.corr === "none" ? "no correction" : `estimated phase ${fmt(((A * 180 / Math.PI) % 360 + 540) % 360 - 180, "°")}` + (st.corr !== "phase" ? `, frequency offset ${(Bf / (2 * Math.PI) * 100).toFixed(2)}%` : "") + (st.corr === "all" ? `, timing ${eps.toFixed(2)} T` : "");
      readout.innerHTML = `${estTxt} · error vector magnitude <b>${fmt(evm, "dB")}</b> · <b>${errs}</b> bit errors in 180 data symbols. ` +
        (st.corr === "none" && st.cfo > 0 ? "A frequency offset makes the phase grow with time, so the points rotate into a ring." : st.corr === "phase" && st.cfo > 0.001 ? "One phase estimate cannot follow a phase that keeps turning." : Math.abs(st.tau - eps) > 0.2 ? "Sampling away from the eye's centre adds ISI: the clusters spread." : "Corrected: the clusters sit on the constellation points.");
    }
    onTheme(draw); draw();
  }

  // ================================================================== C9. channel estimation and equalization
  function chestDemo(root) {
    const W = 760, H = 470, N = 120;
    const st = { np: 8, place: "spread", fd: 0.002, eb: 10, seed: 2 };
    const s0 = sl("Number of pilots", 2, 30, 1, st.np, v => String(v), v => { st.np = v; upd(); });
    const s1 = selectCtrl("Pilot placement", [["spread", "spread through the block (interpolate)"], ["pre", "all at the start (preamble)"]], v => { st.place = v; upd(); });
    const s2 = sl("Doppler f_D T", 0, 0.01, 0.0005, st.fd, v => v.toFixed(4), v => { st.fd = v; upd(); });
    const s3 = sl("Eb/N0", 0, 20, 1, st.eb, v => v + " dB", v => { st.eb = v; upd(); });
    const b1 = button("New channel", () => { st.seed++; upd(); });
    const upd = throttled(draw);
    const { ctx, readout } = setup(root, W, H, [s0.row, s1.row, s2.row, s3.row, b1],
      "A block of 120 QPSK symbols through a one-tap fading channel h, which turns slowly when f_D T > 0. Left: what arrives (scaled and rotated by h). Middle: after dividing by the estimate ĥ. Bottom: the phase of the true channel, the pilot estimates and the interpolated estimate.");
    const RA = { x: 40, y: 36, w: 210, h: 210 }, RB = { x: 290, y: 36, w: 210, h: 210 }, RP = { x: 56, y: 300, w: 680, h: 130 };
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      const C = constel("qpsk"), r = rng(st.seed * 13 + 5), h0 = [gauss(r) / Math.SQRT2, gauss(r) / Math.SQRT2], mag = Math.max(0.35, Math.hypot(h0[0], h0[1])), ang0 = Math.atan2(h0[1], h0[0]);
      const h = Array.from({ length: N }, (_, n) => { const a = ang0 + 2 * Math.PI * st.fd * n; return [mag * Math.cos(a), mag * Math.sin(a)]; });
      const N0 = 1 / (2 * Math.pow(10, st.eb / 10)), sg = Math.sqrt(N0 / 2), rd = rng(st.seed * 3 + 1), sy = Array.from({ length: N }, () => Math.floor(rd() * 4));
      const pil = st.place === "pre" ? Array.from({ length: st.np }, (_, i) => i) : Array.from({ length: st.np }, (_, i) => Math.round(i * (N - 1) / (st.np - 1)));
      const isP = new Set(pil), rn = rng(st.seed * 5 + 9);
      const y = h.map((hh, n) => { const x = C.pts[sy[n]]; return [hh[0] * x[0] - hh[1] * x[1] + sg * gauss(rn), hh[0] * x[1] + hh[1] * x[0] + sg * gauss(rn)]; });
      const ls = pil.map(k => { const x = C.pts[sy[k]]; return [y[k][0] * x[0] + y[k][1] * x[1], y[k][1] * x[0] - y[k][0] * x[1]]; });   // y x* (|x| = 1)
      let est;
      if (st.place === "pre") { let a = 0, b = 0; ls.forEach(v => { a += v[0]; b += v[1]; }); est = h.map(() => [a / ls.length, b / ls.length]); }
      else est = h.map((_, n) => { let j = 0; while (j < pil.length - 2 && pil[j + 1] < n) j++; const t = (n - pil[j]) / (pil[j + 1] - pil[j]); return [ls[j][0] + t * (ls[j + 1][0] - ls[j][0]), ls[j][1] + t * (ls[j + 1][1] - ls[j][1])]; });
      const eq = y.map((v, n) => { const e = est[n], d = e[0] ** 2 + e[1] ** 2; return [(v[0] * e[0] + v[1] * e[1]) / d, (v[1] * e[0] - v[0] * e[1]) / d]; });
      let be = 0, mse = 0, nd = 0; eq.forEach((v, n) => { mse += (est[n][0] - h[n][0]) ** 2 + (est[n][1] - h[n][1]) ** 2; if (isP.has(n)) return; nd++; const d = nearest(C, v[0], v[1]); be += hd(C.lab[d], C.lab[sy[n]]); });
      mse /= N;
      const SA = constPanel(ctx, T, RA, C, 1.8), SB = constPanel(ctx, T, RB, C, 1.8);
      y.forEach((v, n) => { ctx.fillStyle = isP.has(n) ? T.amber : (T.dark ? "rgba(124,180,255,.7)" : "rgba(29,78,216,.6)"); ctx.fillRect(SA.sx(v[0]) - 1.6, SA.sy(v[1]) - 1.6, 3.2, 3.2); });
      eq.forEach((v, n) => { if (isP.has(n)) return; const ok = nearest(C, v[0], v[1]) === sy[n]; ctx.fillStyle = ok ? T.acc : "#e5484d"; ctx.fillRect(SB.sx(v[0]) - 1.6, SB.sy(v[1]) - 1.6, 3.2, 3.2); });
      C.pts.forEach(q => { [SA, SB].forEach(S => { ctx.strokeStyle = T.fg; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(S.sx(q[0]), S.sy(q[1]), 6, 0, 7); ctx.stroke(); }); });
      title(ctx, T, "Received y = h x + n (pilots amber)", RA.x, RA.y - 10); title(ctx, T, "Equalized y / ĥ", RB.x, RB.y - 10);
      const tx = 530; [`|h| = ${mag.toFixed(2)}, phase ${fmt(ang0 * 180 / Math.PI, "°")}`, `${st.np} pilots, ${N - st.np} data symbols`, `estimate error |ĥ − h|² = ${mse.toExponential(1)}`, `LS noise alone: N0/N_p = ${(N0 / st.np).toExponential(1)}`, `${be} bit errors in ${nd} data symbols`].forEach((t, i) => label(ctx, T, t, tx, 70 + 22 * i, "left", i >= 2 ? T.fg : T.muted));
      // phase plot
      const xs = Array.from({ length: N }, (_, n) => n), unwrap = arr => { const o = []; let off = 0, prev = null; arr.forEach(v => { let a = Math.atan2(v[1], v[0]) + off; if (prev !== null) { while (a - prev > Math.PI) { a -= 2 * Math.PI; off -= 2 * Math.PI; } while (a - prev < -Math.PI) { a += 2 * Math.PI; off += 2 * Math.PI; } } prev = a; o.push(a * 180 / Math.PI); }); return o; };
      const ph = unwrap(h), pe = unwrap(est), c0 = ph[0], lo = Math.min(...ph, ...pe) - 20, hi = Math.max(...ph, ...pe) + 20;
      ctx.fillStyle = T.panel; ctx.fillRect(RP.x, RP.y, RP.w, RP.h);
      axes(ctx, T, RP, 0, N - 1, lo, hi, "symbol index", "phase (°)", { ny: 4, ylOff: 38 });
      plotLines(ctx, RP, xs, [{ y: ph, c: T.E, w: 2 }, { y: pe, c: T.amber, w: 1.6, dash: [5, 3] }], 0, N - 1, lo, hi);
      pil.forEach((k, i) => { let a = Math.atan2(ls[i][1], ls[i][0]) * 180 / Math.PI; while (a - ph[k] > 180) a -= 360; while (a - ph[k] < -180) a += 360; ctx.fillStyle = T.amber; ctx.beginPath(); ctx.arc(mapX(RP, k, 0, N - 1), mapY(RP, a, lo, hi), 3.5, 0, 7); ctx.fill(); });
      legend(ctx, T, RP.x + 10, RP.y + 16, [[T.E, "true channel phase", "line"], [T.amber, "pilot estimates and interpolation", "line"]]);
      readout.innerHTML = `Estimate error in this block ${mse.toExponential(1)} (average error of least squares from noise alone: N0/N_p = ${(N0 / st.np).toExponential(1)}) · <b>${be}</b> bit errors. ` +
        (st.place === "pre" && st.fd > 0.001 ? "A preamble estimate goes stale as the channel turns: late symbols are rotated off their points." :
          st.place === "spread" && st.fd * (N / (st.np - 1)) > 0.25 ? "Pilots too far apart for this Doppler: interpolation cannot follow the channel." : "More pilots average out more noise but leave fewer slots for data.");
    }
    onTheme(draw); draw();
  }

  // ================================================================== Part 2 helpers: special functions and linear algebra
  // Bessel J0 (Numerical Recipes bessj0), |error| < 1e-7
  function J0(x) {
    const ax = Math.abs(x);
    if (ax < 8) {
      const y = x * x;
      const a1 = 57568490574.0 + y * (-13362590354.0 + y * (651619640.7 + y * (-11214424.18 + y * (77392.33017 + y * (-184.9052456)))));
      const a2 = 57568490411.0 + y * (1029532985.0 + y * (9494680.718 + y * (59272.64853 + y * (267.8532712 + y))));
      return a1 / a2;
    }
    const z = 8 / ax, y = z * z, xx = ax - 0.785398164;
    const a1 = 1.0 + y * (-0.1098628627e-2 + y * (0.2734510407e-4 + y * (-0.2073370639e-5 + y * 0.2093887211e-6)));
    const a2 = -0.1562499995e-1 + y * (0.1430488765e-3 + y * (-0.6911147651e-5 + y * (0.7621095161e-6 - y * 0.934935152e-7)));
    return Math.sqrt(0.636619772 / ax) * (Math.cos(xx) * a1 - z * Math.sin(xx) * a2);
  }
  // exponentially scaled modified Bessel I0: I0(x) e^{-|x|} (Numerical Recipes bessi0)
  function I0e(x) {
    const ax = Math.abs(x);
    if (ax < 3.75) {
      const y = (x / 3.75) ** 2;
      return Math.exp(-ax) * (1.0 + y * (3.5156229 + y * (3.0899424 + y * (1.2067492 + y * (0.2659732 + y * (0.360768e-1 + y * 0.45813e-2))))));
    }
    const y = 3.75 / ax;
    return (1 / Math.sqrt(ax)) * (0.39894228 + y * (0.1328592e-1 + y * (0.225319e-2 + y * (-0.157565e-2 + y * (0.916281e-2 +
      y * (-0.2057706e-1 + y * (0.2635537e-1 + y * (-0.1647633e-1 + y * 0.392377e-2))))))));
  }
  // Rician pdf of the envelope r with E[r^2] = 1 and K-factor K (K = 0: Rayleigh)
  function ricePdf(r, K) {
    const z = 2 * r * Math.sqrt(K * (K + 1));
    return 2 * (K + 1) * r * Math.exp(-K - (K + 1) * r * r + z) * I0e(z);
  }
  function riceCdfPow(g, K) {            // P(r^2 < g), Simpson's rule
    const b = Math.sqrt(g), n = 400, h = b / n; let s = ricePdf(0, K) + ricePdf(b, K);
    for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * ricePdf(i * h, K);
    return s * h / 3;
  }
  // cyclic Jacobi eigen-decomposition of a real symmetric n x n matrix (row-major); returns {w, V} with V columns = vectors
  function jacobiEig(A0, n) {
    const A = Float64Array.from(A0), V = new Float64Array(n * n);
    for (let i = 0; i < n; i++) V[i * n + i] = 1;
    for (let sweep = 0; sweep < 60; sweep++) {
      let off = 0;
      for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += A[p * n + q] ** 2;
      if (off < 1e-22) break;
      for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
        const apq = A[p * n + q]; if (Math.abs(apq) < 1e-300) continue;
        const th = (A[q * n + q] - A[p * n + p]) / (2 * apq), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1));
        const c = 1 / Math.sqrt(t * t + 1), s = t * c;
        for (let k = 0; k < n; k++) {
          const akp = A[k * n + p], akq = A[k * n + q];
          A[k * n + p] = c * akp - s * akq; A[k * n + q] = s * akp + c * akq;
        }
        for (let k = 0; k < n; k++) {
          const apk = A[p * n + k], aqk = A[q * n + k];
          A[p * n + k] = c * apk - s * aqk; A[q * n + k] = s * apk + c * aqk;
        }
        for (let k = 0; k < n; k++) {
          const vkp = V[k * n + p], vkq = V[k * n + q];
          V[k * n + p] = c * vkp - s * vkq; V[k * n + q] = s * vkp + c * vkq;
        }
      }
    }
    const w = []; for (let i = 0; i < n; i++) w.push(A[i * n + i]);
    return { w, V };
  }
  // eigenvalues (descending) of the Hermitian matrix Gr + j Gi, via the real 2n x 2n embedding
  function hermEigs(Gr, Gi, n) {
    const m = 2 * n, M = new Float64Array(m * m);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const r = Gr[i * n + j], im = Gi[i * n + j];
      M[i * m + j] = r; M[(i + n) * m + j + n] = r; M[i * m + j + n] = -im; M[(i + n) * m + j] = im;
    }
    const w = jacobiEig(M, m).w.sort((a, b) => b - a), out = [];
    for (let i = 0; i < n; i++) out.push(Math.max(0, (w[2 * i] + w[2 * i + 1]) / 2));
    return out;
  }
  const logSl = (lo, hi) => [Math.log10(lo), Math.log10(hi)];
  const fmtHz = f => { const a = Math.abs(f); return a >= 1e9 ? fmt(f / 1e9, "GHz") : a >= 1e6 ? fmt(f / 1e6, "MHz") : a >= 1e3 ? fmt(f / 1e3, "kHz") : fmt(f, "Hz"); };
  const fmtT = t => { const a = Math.abs(t); return a >= 1 ? fmt(t, "s") : a >= 1e-3 ? fmt(t * 1e3, "ms") : a >= 1e-6 ? fmt(t * 1e6, "µs") : fmt(t * 1e9, "ns"); };
  const fmtD = d => d >= 1000 ? fmt(d / 1000, "km") : fmt(d, "m");

  // ================================================================== C10. path loss and link budget
  function pathlossDemo(root) {
    const W = 760, H = 410;
    const st = { lf: Math.log10(28), n: 3, sig: 6, pt: 30, g: 20 };
    const s0 = sl("Carrier frequency", 0, 2, 0.01, st.lf, v => fmtHz(Math.pow(10, v) * 1e9), v => { st.lf = v; upd(); });
    const s1 = sl("Path-loss exponent n", 1.6, 4.5, 0.1, st.n, v => v.toFixed(1), v => { st.n = v; upd(); });
    const s2 = sl("Shadowing σ", 0, 12, 0.5, st.sig, v => v + " dB", v => { st.sig = v; upd(); });
    const s3 = sl("Transmit power", 0, 46, 1, st.pt, v => v + " dBm", v => { st.pt = v; upd(); });
    const s4 = sl("Antenna gains Gt + Gr", 0, 60, 1, st.g, v => v + " dBi", v => { st.g = v; upd(); });
    const upd = throttled(draw);
    const { ctx, readout } = setup(root, W, H, [s0.row, s1.row, s2.row, s3.row, s4.row],
      "Received power versus distance. Dashed: free space (n = 2). Solid: the log-distance model with exponent n, referenced to free space at d₀ = 1 m. Dots: 400 random locations with log-normal shadowing. The receiver needs the signal to reach the noise floor of a 100 MHz channel with a 7 dB noise figure (SNR ≥ 0 dB).");
    const R = { x: 72, y: 26, w: 500, h: 320 }, Y0 = -170, Y1 = 20;
    const NOISE = -174 + 80 + 7;
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      const f = Math.pow(10, st.lf) * 1e9, lam = C0 / f, fs1 = 20 * Math.log10(4 * Math.PI / lam), eirp = st.pt + st.g;
      const pr = (ld, n) => eirp - fs1 - 10 * n * ld;
      ctx.fillStyle = T.panel; ctx.fillRect(R.x, R.y, R.w, R.h);
      axes(ctx, T, R, 0, 4, Y0, Y1, "distance d (log scale)", "received power (dBm)", { ny: 9, fx: v => ["1 m", "10 m", "100 m", "1 km", "10 km"][Math.round(v)], fy: v => v, ylOff: 44 });
      const rn = rng(3), pts = [];
      for (let i = 0; i < 400; i++) { const ld = 4 * rn(); pts.push([ld, pr(ld, st.n) - st.sig * gauss(rn)]); }
      const S = mk2(ctx, R, 0, 4, Y0, Y1);
      S.cloud(pts, T.dark ? "rgba(124,180,255,.45)" : "rgba(29,78,216,.35)", 1.6);
      const xs = []; for (let x = 0; x <= 4.0001; x += 0.02) xs.push(x);
      plotLines(ctx, R, xs, [{ y: xs.map(x => pr(x, 2)), c: T.line, w: 1.4, dash: [5, 4] }, { y: xs.map(x => pr(x, st.n)), c: T.E, w: 2.4 }], 0, 4, Y0, Y1);
      hline(ctx, R, mapY(R, NOISE, Y0, Y1), T.amber, [6, 3], 1.6);
      label(ctx, T, "noise floor −87 dBm", R.x + R.w - 4, mapY(R, NOISE, Y0, Y1) - 5, "right", T.amber);
      const m90 = 1.2816 * st.sig;
      const ld50 = (eirp - fs1 - NOISE) / (10 * st.n), ld90 = (eirp - fs1 - NOISE - m90) / (10 * st.n);
      [[ld50, T.E, "median range"], [ld90, T.H, "90 % edge coverage"]].forEach(([ld, c, t], i) => {
        if (ld > 0 && ld < 4) { vline(ctx, R, mapX(R, ld, 0, 4), c, [3, 3], 1.4); label(ctx, T, t, mapX(R, ld, 0, 4) + 4, R.y + 14 + 14 * i, "left", c); }
      });
      legend(ctx, T, R.x + R.w + 16, R.y + 20, [[T.line, "free space, n = 2", "line"], [T.E, "log-distance, n = " + st.n.toFixed(1), "line"], [T.E, "shadowed samples"], [T.amber, "noise floor", "line"]]);
      const lx = R.x + R.w + 16; let ly = R.y + 110;
      const line = (t, c) => { label(ctx, T, t, lx, ly, "left", c || T.fg); ly += 15; };
      line("Link budget", T.fg); ly += 2;
      line("EIRP + Gr: " + fmt(eirp, "dBm"), T.muted);
      line("λ = " + fmtLen(lam), T.muted);
      line("FSPL at 1 m: " + fmt(fs1, "dB"), T.muted);
      line("PL at 100 m: " + fmt(fs1 + 20 * st.n, "dB"), T.muted);
      line("margin for 90 %: " + fmt(m90, "dB"), T.muted);
      const rng50 = Math.pow(10, ld50), rng90 = Math.pow(10, ld90);
      readout.innerHTML = `λ = <b>${fmtLen(lam)}</b>, free-space loss over the first metre <b>${fmt(fs1, "dB")}</b> (20 log₁₀(4π/λ)). ` +
        `Median range <b>${ld50 > 0 ? fmtD(rng50) : "< 1 m"}</b>; with σ = ${st.sig} dB shadowing a 90 % chance of coverage at the edge costs a ${fmt(m90, "dB")} margin and cuts the range to <b>${ld90 > 0 ? fmtD(rng90) : "< 1 m"}</b>. ` +
        `Doubling the frequency adds 6 dB of loss at every distance unless the antenna gain grows with it.`;
    }
    onTheme(draw); draw();
  }

  // ================================================================== C11. Rayleigh and Rician fading
  function fadingDemo(root) {
    const W = 760, H = 440, NX = 800, SPAN = 20;
    const st = { kdb: -20, ns: 16, seed: 1, x: 0, run: true };
    const s0 = sl("Rician K-factor", -20, 15, 0.5, st.kdb, v => v <= -20 ? "0 (Rayleigh)" : v + " dB", v => { st.kdb = v; regen(); });
    const s1 = sl("Scattered paths", 2, 64, 1, st.ns, v => v, v => { st.ns = v; regen(); });
    const b0 = button("New paths", () => { st.seed++; regen(); });
    const b1 = button("Pause", () => { st.run = !st.run; b1.textContent = st.run ? "Pause" : "Play"; });
    const { ctx, readout } = setup(root, W, H, [s0.row, s1.row, b0, b1],
      "Left: the received complex gain h is a sum of phasors, one per path (amber: the line-of-sight path, blue: scattered paths, teal: their sum). As the receiver moves, each scattered phasor turns at its own rate. Right, top: the power |h|² along 20 wavelengths of travel. Right, bottom: histogram of |h| over many positions and draws, against the Rayleigh/Rician density.");
    const R0 = { x: 24, y: 50, w: 240, h: 240 }, R1 = { x: 336, y: 30, w: 396, h: 160 }, R2 = { x: 336, y: 262, w: 396, h: 130 };
    let P = null;
    function paths(seed, K, ns) {
      const rn = rng(seed * 131 + 7), th = [], ph = [];
      for (let i = 0; i < ns; i++) { th.push(2 * Math.PI * rn()); ph.push(2 * Math.PI * rn()); }
      return { th, ph, a0: Math.sqrt(K / (K + 1)), b: Math.sqrt(1 / ((K + 1) * ns)), ph0: 2 * Math.PI * rn() };
    }
    function hAt(p, x) {
      let re = p.a0 * Math.cos(p.ph0), im = p.a0 * Math.sin(p.ph0);
      for (let i = 0; i < p.th.length; i++) { const a = p.ph[i] + 2 * Math.PI * x * Math.cos(p.th[i]); re += p.b * Math.cos(a); im += p.b * Math.sin(a); }
      return [re, im];
    }
    function regen() {
      const K = st.kdb <= -20 ? 0 : Math.pow(10, st.kdb / 10), p = paths(st.seed, K, st.ns), env = new Float64Array(NX + 1);
      for (let i = 0; i <= NX; i++) { const h = hAt(p, SPAN * i / NX); env[i] = h[0] * h[0] + h[1] * h[1]; }
      const NB = 60, hist = new Float64Array(NB); let n = 0, o10 = 0, o20 = 0;
      for (let r = 0; r < 60; r++) {
        const q = paths(st.seed * 1000 + r + 1, K, st.ns);
        for (let i = 0; i < 400; i++) {
          const h = hAt(q, 50 * i / 400 + 0.013 * r), g = h[0] * h[0] + h[1] * h[1], a = Math.sqrt(g), b = Math.floor(a / 3 * NB);
          if (b < NB) hist[b]++; n++; if (g < 0.1) o10++; if (g < 0.01) o20++;
        }
      }
      for (let b = 0; b < NB; b++) hist[b] /= n * (3 / NB);
      P = { K, p, env, hist, NB, o10: o10 / n, o20: o20 / n, t10: riceCdfPow(0.1, K), t20: riceCdfPow(0.01, K) };
      draw();
    }
    function draw() {
      if (!P) return;
      const T = theme(); frame(ctx, T, W, H);
      // phasor diagram
      const S = mk2(ctx, R0, -2, 2, -2, 2);
      ctx.fillStyle = T.panel; ctx.fillRect(R0.x, R0.y, R0.w, R0.h); ctx.strokeStyle = T.border; ctx.strokeRect(R0.x, R0.y, R0.w, R0.h);
      ctx.save(); ctx.setLineDash([3, 3]); ctx.strokeStyle = T.line; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(S.sx(0), S.sy(0), S.sx(1) - S.sx(0), 0, 7); ctx.stroke(); ctx.restore();
      label(ctx, T, "rms level", S.sx(0.72), S.sy(-0.85), "left", T.muted);
      const p = P.p; let cx = 0, cy = 0;
      const seg = (dx, dy, c, lw) => {
        const x0 = S.sx(cx), y0 = S.sy(cy), x1 = S.sx(cx + dx), y1 = S.sy(cy + dy), a = Math.atan2(y1 - y0, x1 - x0), hl = Math.min(8, 0.45 * Math.hypot(x1 - x0, y1 - y0));
        ctx.strokeStyle = c; ctx.fillStyle = c; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - hl * Math.cos(a - 0.45), y1 - hl * Math.sin(a - 0.45)); ctx.lineTo(x1 - hl * Math.cos(a + 0.45), y1 - hl * Math.sin(a + 0.45)); ctx.closePath(); ctx.fill();
        cx += dx; cy += dy;
      };
      if (p.a0 > 1e-3) seg(p.a0 * Math.cos(p.ph0), p.a0 * Math.sin(p.ph0), T.amber, 2.2);
      for (let i = 0; i < p.th.length; i++) { const a = p.ph[i] + 2 * Math.PI * st.x * Math.cos(p.th[i]); seg(p.b * Math.cos(a), p.b * Math.sin(a), T.E, 1.2); }
      arrow(ctx, S.sx(0), S.sy(0), S.sx(cx), S.sy(cy), T.acc, 2.6);
      title(ctx, T, "h = sum of path phasors", R0.x, R0.y - 12);
      const g = cx * cx + cy * cy;
      label(ctx, T, "|h|² = " + fmt(10 * Math.log10(g + 1e-12), "dB"), R0.x, R0.y + R0.h + 18, "left", T.acc, "600 11px Inter, sans-serif");
      label(ctx, T, "position " + st.x.toFixed(1) + " λ", R0.x + R0.w, R0.y + R0.h + 18, "right", T.muted);
      // envelope
      ctx.fillStyle = T.panel; ctx.fillRect(R1.x, R1.y, R1.w, R1.h);
      axes(ctx, T, R1, 0, SPAN, -30, 10, "distance travelled (wavelengths)", "|h|² (dB)", { ny: 4, fy: v => v, ylOff: 34 });
      const xs = [], ys = []; for (let i = 0; i <= NX; i++) { xs.push(SPAN * i / NX); ys.push(10 * Math.log10(P.env[i] + 1e-12)); }
      plotLines(ctx, R1, xs, [{ y: ys, c: T.E, w: 1.5 }], 0, SPAN, -30, 10);
      hline(ctx, R1, mapY(R1, -10, -30, 10), T.H, [4, 3], 1); label(ctx, T, "−10 dB", R1.x + R1.w - 4, mapY(R1, -10, -30, 10) - 4, "right", T.H);
      const X = mapX(R1, st.x, 0, SPAN); vline(ctx, R1, X, T.acc, [], 1.2);
      ctx.fillStyle = T.acc; ctx.beginPath(); ctx.arc(X, mapY(R1, Math.max(-30, 10 * Math.log10(g + 1e-12)), -30, 10), 4, 0, 7); ctx.fill();
      title(ctx, T, "Received power along the track", R1.x, R1.y - 10);
      // histogram
      let ym = 0; for (let b = 0; b < P.NB; b++) ym = Math.max(ym, P.hist[b]);
      const rs = [], pd = []; for (let r = 0; r <= 3; r += 0.01) { rs.push(r); pd.push(ricePdf(r, P.K)); ym = Math.max(ym, ricePdf(r, P.K)); }
      ym = Math.ceil(ym * 5 + 0.5) / 5;
      ctx.fillStyle = T.panel; ctx.fillRect(R2.x, R2.y, R2.w, R2.h);
      axes(ctx, T, R2, 0, 3, 0, ym, "envelope |h|", "density", { ny: 3, ylOff: 34 });
      ctx.fillStyle = T.dark ? "rgba(124,180,255,.45)" : "rgba(29,78,216,.32)";
      for (let b = 0; b < P.NB; b++) { const x0 = mapX(R2, b * 3 / P.NB, 0, 3), x1 = mapX(R2, (b + 1) * 3 / P.NB, 0, 3), y = mapY(R2, P.hist[b], 0, ym); ctx.fillRect(x0 + 0.5, y, x1 - x0 - 1, R2.y + R2.h - y); }
      plotLines(ctx, R2, rs, [{ y: pd, c: T.H, w: 2 }], 0, 3, 0, ym);
      legend(ctx, T, R2.x + R2.w - 150, R2.y + 16, [[T.H, P.K ? "Rician density" : "Rayleigh density", "line"], [T.E, "simulated"]]);
      title(ctx, T, "Distribution of the envelope", R2.x, R2.y - 10);
    }
    function upd() {
      if (!P) return;
      readout.innerHTML = `K = <b>${P.K ? fmt(P.K) + " (" + st.kdb + " dB)" : "0, Rayleigh"}</b>. Fraction of positions with |h|² below −10 dB: simulated <b>${(100 * P.o10).toFixed(1)} %</b>, theory <b>${(100 * P.t10).toFixed(1)} %</b>; below −20 dB: <b>${(100 * P.o20).toFixed(2)} %</b> (theory ${(100 * P.t20).toFixed(2)} %). ` +
        (P.K ? `A strong line-of-sight path fills in the deep nulls.` : `Deep fades are a fraction of a wavelength apart: about one every half wavelength of travel.`) +
        (st.ns < 6 ? ` With only ${st.ns} paths the sum is not yet Gaussian, so the histogram departs from the curve.` : "");
    }
    let lastRead = 0;
    runLoop(root, dt => {
      if (st.run) { st.x = (st.x + dt * 1.2) % SPAN; draw(); }
      const now = performance.now(); if (now - lastRead > 300) { lastRead = now; upd(); }
    });
    onTheme(draw); regen(); upd();
  }

  // ================================================================== C12. delay spread and coherence bandwidth
  function delayDemo(root) {
    const W = 760, H = 410, L = 50, NF = 600;
    const st = { lds: Math.log10(100), lb: Math.log10(20), seed: 1 };
    const s0 = sl("RMS delay spread στ", 1, 3, 0.01, st.lds, v => fmtT(Math.pow(10, v) * 1e-9), v => { st.lds = v; upd(); });
    const s1 = sl("Signal bandwidth B", -1, 2, 0.01, st.lb, v => fmtHz(Math.pow(10, v) * 1e6), v => { st.lb = v; upd(); });
    const b0 = button("New channel", () => { st.seed++; upd(); });
    const upd = throttled(draw);
    const { ctx, readout } = setup(root, W, H, [s0.row, s1.row, b0],
      "Left: one random channel drawn from an exponential power-delay profile (dashed). Each echo has a Rayleigh-distributed amplitude. Right: the same channel seen in frequency, |H(f)|², with the signal band shaded. Its fades are about one coherence bandwidth Bc ≈ 1/(5στ) apart.");
    const R0 = { x: 60, y: 30, w: 280, h: 300 }, R1 = { x: 430, y: 30, w: 306, h: 300 };
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      const ds = Math.pow(10, st.lds) * 1e-9, B = Math.pow(10, st.lb) * 1e6, dt = ds / 5, rn = rng(st.seed * 977 + 3);
      const tau = [], ar = [], ai = []; let ptot = 0;
      for (let l = 0; l < L; l++) { const p = Math.exp(-l * dt / ds); ptot += p; tau.push(l * dt); ar.push(Math.sqrt(p / 2) * gauss(rn)); ai.push(Math.sqrt(p / 2) * gauss(rn)); }
      const sc = 1 / Math.sqrt(ptot); for (let l = 0; l < L; l++) { ar[l] *= sc; ai[l] *= sc; }
      // PDP
      const tmax = 8 * ds, us = tmax >= 2e-6, tu = us ? 1e6 : 1e9;
      ctx.fillStyle = T.panel; ctx.fillRect(R0.x, R0.y, R0.w, R0.h);
      axes(ctx, T, R0, 0, tmax * tu, -40, 0, "delay τ (" + (us ? "µs" : "ns") + ")", "echo power (dB)", { ny: 4, fy: v => v });
      const p0 = 10 * Math.log10(sc * sc);
      ctx.strokeStyle = T.E; ctx.lineWidth = 2;
      for (let l = 0; l < L; l++) {
        if (tau[l] > tmax) break;
        const pdb = 10 * Math.log10(ar[l] ** 2 + ai[l] ** 2 + 1e-15) - p0, X = mapX(R0, tau[l] * tu, 0, tmax * tu), Y = mapY(R0, Math.max(-40, pdb), -40, 0);
        ctx.beginPath(); ctx.moveTo(X, R0.y + R0.h); ctx.lineTo(X, Y); ctx.stroke(); ctx.fillStyle = T.E; ctx.beginPath(); ctx.arc(X, Y, 2.2, 0, 7); ctx.fill();
      }
      const xe = [], ye = []; for (let i = 0; i <= 200; i++) { const t = tmax * i / 200; xe.push(t * tu); ye.push(-10 * Math.log10(Math.E) * t / ds); }
      plotLines(ctx, R0, xe, [{ y: ye, c: T.H, w: 1.6, dash: [5, 4] }], 0, tmax * tu, -40, 0);
      vline(ctx, R0, mapX(R0, ds * tu, 0, tmax * tu), T.amber, [3, 3], 1.3); label(ctx, T, "στ", mapX(R0, ds * tu, 0, tmax * tu) + 4, R0.y + 14, "left", T.amber);
      title(ctx, T, "Power-delay profile (one realization)", R0.x, R0.y - 10);
      // frequency response
      const Bc = 1 / (5 * ds), span = Math.max(1.6 * B, 8 * Bc), fu = span >= 2e6 ? 1e6 : 1e3, fn = fu === 1e6 ? "MHz" : "kHz";
      const fs = [], hs = []; let mn = 1e9, mx = -1e9;
      for (let i = 0; i <= NF; i++) {
        const f = -span / 2 + span * i / NF; let re = 0, im = 0;
        for (let l = 0; l < L; l++) { const a = -2 * Math.PI * f * tau[l], c = Math.cos(a), s = Math.sin(a); re += ar[l] * c - ai[l] * s; im += ar[l] * s + ai[l] * c; }
        const d = 10 * Math.log10(re * re + im * im + 1e-12); fs.push(f / fu); hs.push(d);
        if (Math.abs(f) <= B / 2) { mn = Math.min(mn, d); mx = Math.max(mx, d); }
      }
      ctx.fillStyle = T.panel; ctx.fillRect(R1.x, R1.y, R1.w, R1.h);
      const xa = -span / 2 / fu, xb = span / 2 / fu;
      ctx.fillStyle = T.dark ? "rgba(61,214,198,.13)" : "rgba(15,157,148,.12)";
      ctx.fillRect(mapX(R1, -B / 2 / fu, xa, xb), R1.y, (B / fu) / (xb - xa) * R1.w, R1.h);
      axes(ctx, T, R1, xa, xb, -30, 10, "frequency offset (" + fn + ")", "|H(f)|² (dB)", { ny: 4, fy: v => v, nx: 4 });
      plotLines(ctx, R1, fs, [{ y: hs, c: T.E, w: 1.6 }], xa, xb, -30, 10);
      const yb = R1.y + 18, xb0 = mapX(R1, 0, xa, xb), xb1 = mapX(R1, Bc / fu, xa, xb);
      ctx.strokeStyle = T.amber; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(xb0, yb); ctx.lineTo(xb1, yb); ctx.moveTo(xb0, yb - 4); ctx.lineTo(xb0, yb + 4); ctx.moveTo(xb1, yb - 4); ctx.lineTo(xb1, yb + 4); ctx.stroke();
      label(ctx, T, "Bc", xb1 + 4, yb + 4, "left", T.amber);
      label(ctx, T, "signal band B", mapX(R1, -B / 2 / fu, xa, xb) + 4, R1.y + R1.h - 8, "left", T.acc);
      title(ctx, T, "Frequency response of the same channel", R1.x, R1.y - 10);
      const Ts = 1 / B, ratio = B / Bc;
      readout.innerHTML = `στ = <b>${fmtT(ds)}</b> → Bc ≈ 1/(5στ) = <b>${fmtHz(Bc)}</b>. B/Bc = <b>${fmt(ratio)}</b>: the gain varies by <b>${fmt(mx - mn, "dB")}</b> across the band, so the channel is <b>${ratio < 0.3 ? "flat" : ratio < 1.5 ? "mildly frequency-selective" : "frequency-selective"}</b>. ` +
        `With symbols of length ≈ 1/B = ${fmtT(Ts)}, the echoes last στ/Ts = <b>${fmt(ds / Ts)}</b> symbols` + (ds / Ts > 0.1 ? ` and smear each symbol into its neighbours (inter-symbol interference).` : `, too short to cause noticeable inter-symbol interference.`);
    }
    onTheme(draw); draw();
  }

  // ================================================================== C13. Doppler spread and coherence time
  function dopplerDemo(root) {
    const W = 760, H = 440, NP = 32, NT = 600;
    const st = { v: 60, lf: Math.log10(3.5), seed: 1 };
    const s0 = sl("Speed", 0, 500, 1, st.v, v => v + " km/h", v => { st.v = v; upd(); });
    const s1 = sl("Carrier frequency", 0, 2, 0.01, st.lf, v => fmtHz(Math.pow(10, v) * 1e9), v => { st.lf = v; upd(); });
    const b0 = button("New paths", () => { st.seed++; upd(); });
    const upd = throttled(draw);
    const { ctx, readout } = setup(root, W, H, [s0.row, s1.row, b0],
      "A receiver moving through 32 scattered paths arriving from all directions. Each path is Doppler-shifted by f_D cos θ, which gives the U-shaped (Jakes) spectrum, top left. Top right: the channel power over time. Bottom: how similar the channel is to itself after a lag τ. Theory J₀(2πf_Dτ) in red, the average over 20 random draws of the paths as dots.");
    const R0 = { x: 56, y: 34, w: 200, h: 150 }, R1 = { x: 336, y: 34, w: 396, h: 150 }, R2 = { x: 336, y: 266, w: 396, h: 126 };
    const unit = t => t >= 1 ? [1, "s"] : t >= 1e-3 ? [1e3, "ms"] : [1e6, "µs"];
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      const fc = Math.pow(10, st.lf) * 1e9, v = st.v / 3.6, fD = v * fc / C0;
      if (fD < 1e-3) {
        label(ctx, T, "The receiver is not moving: no Doppler, the channel does not change in time.", W / 2, H / 2, "center", T.muted, "13px Inter, sans-serif");
        readout.innerHTML = "Speed 0: the coherence time is unlimited (in practice set by moving scatterers).";
        return;
      }
      const rn = rng(st.seed * 313 + 1), th = [], ph = [];
      for (let i = 0; i < NP; i++) { th.push(2 * Math.PI * rn()); ph.push(2 * Math.PI * rn()); }
      // Jakes spectrum
      ctx.fillStyle = T.panel; ctx.fillRect(R0.x, R0.y, R0.w, R0.h);
      axes(ctx, T, R0, -1.3, 1.3, 0, 2, "Doppler f / f_D", "power density", { nx: 4, ny: 2, fy: () => "", ylOff: 14 });
      const xs = [], ys = []; for (let i = 0; i <= 400; i++) { const x = -1.3 + 2.6 * i / 400; xs.push(x); ys.push(Math.abs(x) < 1 ? 1 / (Math.PI * Math.sqrt(1 - x * x)) : NaN); }
      plotLines(ctx, R0, xs, [{ y: ys, c: T.H, w: 2 }], -1.3, 1.3, 0, 2);
      ctx.strokeStyle = T.E; ctx.lineWidth = 1.2;
      th.forEach(t => { const X = mapX(R0, Math.cos(t), -1.3, 1.3); ctx.beginPath(); ctx.moveTo(X, R0.y + R0.h); ctx.lineTo(X, R0.y + R0.h - 10); ctx.stroke(); });
      title(ctx, T, "Doppler spectrum, f_D = " + fmtHz(fD), R0.x, R0.y - 10);
      label(ctx, T, "ticks: the 32 paths", R0.x + R0.w / 2, R0.y + R0.h - 16, "center", T.E);
      // envelope over time
      const Tc = 0.423 / fD, span = 10 * Tc, [mu, un] = unit(span);
      const ts = [], es = [];
      for (let i = 0; i <= NT; i++) {
        const t = span * i / NT; let re = 0, im = 0;
        for (let k = 0; k < NP; k++) { const a = ph[k] + 2 * Math.PI * fD * Math.cos(th[k]) * t; re += Math.cos(a); im += Math.sin(a); }
        ts.push(t * mu); es.push(10 * Math.log10((re * re + im * im) / NP + 1e-12));
      }
      ctx.fillStyle = T.panel; ctx.fillRect(R1.x, R1.y, R1.w, R1.h);
      axes(ctx, T, R1, 0, span * mu, -30, 10, "time (" + un + ")", "|h(t)|² (dB)", { ny: 4, fy: v => v, ylOff: 34 });
      plotLines(ctx, R1, ts, [{ y: es, c: T.E, w: 1.5 }], 0, span * mu, -30, 10);
      const yb = R1.y + 16, x0 = mapX(R1, 0.5 * Tc * mu, 0, span * mu), x1 = x0 + Tc / span * R1.w;
      ctx.strokeStyle = T.amber; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x0, yb); ctx.lineTo(x1, yb); ctx.moveTo(x0, yb - 4); ctx.lineTo(x0, yb + 4); ctx.moveTo(x1, yb - 4); ctx.lineTo(x1, yb + 4); ctx.stroke();
      label(ctx, T, "T_c", x1 + 5, yb + 4, "left", T.amber);
      title(ctx, T, "Channel power seen by the moving receiver", R1.x, R1.y - 10);
      // autocorrelation
      const tmax = 2 / fD, [mu2, un2] = unit(tmax), lags = [], j0 = [];
      for (let i = 0; i <= 300; i++) { const t = tmax * i / 300; lags.push(t * mu2); j0.push(J0(2 * Math.PI * fD * t)); }
      ctx.fillStyle = T.panel; ctx.fillRect(R2.x, R2.y, R2.w, R2.h);
      axes(ctx, T, R2, 0, tmax * mu2, -0.5, 1, "lag τ (" + un2 + ")", "correlation", { ny: 3, fy: v => v.toFixed(1), ylOff: 34 });
      hline(ctx, R2, mapY(R2, 0, -0.5, 1), T.line, [2, 3], 1);
      plotLines(ctx, R2, lags, [{ y: j0, c: T.H, w: 2 }], 0, tmax * mu2, -0.5, 1);
      const rd = rng(st.seed * 71 + 5), draws = [];
      for (let r = 0; r < 20; r++) { const a = []; for (let k = 0; k < NP; k++) a.push(2 * Math.PI * rd()); draws.push(a); }
      ctx.fillStyle = T.E;
      for (let i = 0; i <= 30; i++) {
        const t = tmax * i / 30; let s = 0;
        for (const a of draws) for (let k = 0; k < NP; k++) s += Math.cos(2 * Math.PI * fD * Math.cos(a[k]) * t);
        s /= 20 * NP; ctx.beginPath(); ctx.arc(mapX(R2, t * mu2, 0, tmax * mu2), mapY(R2, s, -0.5, 1), 2.6, 0, 7); ctx.fill();
      }
      const t50 = 1.5216 / (2 * Math.PI * fD);
      vline(ctx, R2, mapX(R2, t50 * mu2, 0, tmax * mu2), T.acc, [3, 3], 1.3); label(ctx, T, "0.5", mapX(R2, t50 * mu2, 0, tmax * mu2) + 4, R2.y + 14, "left", T.acc);
      vline(ctx, R2, mapX(R2, Tc * mu2, 0, tmax * mu2), T.amber, [3, 3], 1.3); label(ctx, T, "T_c = 0.423/f_D", mapX(R2, Tc * mu2, 0, tmax * mu2) + 4, R2.y + 28, "left", T.amber);
      title(ctx, T, "Time correlation of the channel", R2.x, R2.y - 10);
      // summary
      let ly = R0.y + R0.h + 80; const lx = R0.x - 30;
      const line = (t, c, f) => { label(ctx, T, t, lx, ly, "left", c || T.fg, f); ly += 17; };
      line("f_D = v·f_c / c = " + fmtHz(fD), T.fg, "600 12px Inter, sans-serif");
      line("T_c ≈ 0.423 / f_D = " + fmtT(Tc), T.amber, "600 12px Inter, sans-serif");
      line("0.5-correlation lag: " + fmtT(t50), T.acc);
      line("5G slot at 30 kHz spacing: 0.5 ms", T.muted);
      line("Slots per T_c: " + fmt(Tc / 5e-4), T.muted);
      readout.innerHTML = `At ${st.v} km/h and ${fmtHz(fc)}, the maximum Doppler shift is <b>${fmtHz(fD)}</b> and the channel stays roughly the same for <b>${fmtT(Tc)}</b>. ` +
        (Tc < 5e-4 ? `That is shorter than a 0.5 ms slot: the channel must be re-estimated within the slot, with pilots spread in time.` : `That covers ${fmt(Tc / 5e-4)} slots of 0.5 ms, so one channel estimate per slot is enough.`) +
        ` Doubling either the speed or the carrier frequency halves the coherence time.`;
    }
    onTheme(draw); draw();
  }

  // ================================================================== C14. clustered and tapped-delay-line models (Saleh–Valenzuela)
  function svDemo(root) {
    const W = 760, H = 450;
    const st = { cg: 60, rg: 4, G: 30, g: 8, as: 6, seed: 1 };
    const s0 = sl("Mean gap between clusters 1/Λ", 10, 200, 1, st.cg, v => v + " ns", v => { st.cg = v; upd(); });
    const s1 = sl("Mean gap between rays 1/λ", 0.5, 20, 0.5, st.rg, v => v + " ns", v => { st.rg = v; upd(); });
    const s2 = sl("Cluster decay Γ", 5, 100, 1, st.G, v => v + " ns", v => { st.G = v; upd(); });
    const s3 = sl("Ray decay γ", 1, 40, 1, st.g, v => v + " ns", v => { st.g = v; upd(); });
    const s4 = sl("Angular spread in a cluster", 0, 20, 0.5, st.as, v => v + "°", v => { st.as = v; upd(); });
    const b0 = button("New channel", () => { st.seed++; upd(); });
    const upd = throttled(draw);
    const { ctx, readout } = setup(root, W, H, [s0.row, s1.row, s2.row, s3.row, s4.row, b0],
      "The Saleh–Valenzuela model. Clusters (objects such as walls or furniture) arrive at random times and get weaker as e^(−T/Γ) (dashed). Inside each cluster, rays arrive at random times and decay as e^(−τ/γ). Top: power of each ray versus delay, coloured by cluster. Bottom: the same rays by delay and angle of arrival: each cluster is a compact blob.");
    const R0 = { x: 60, y: 30, w: 670, h: 170 }, R1 = { x: 60, y: 252, w: 670, h: 150 };
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      const rn = rng(st.seed * 4099 + 11), tmax = 5 * st.G + 5 * st.g, cols = [T.E, T.H, T.acc, T.amber, T.violet];
      const rays = []; let Tl = 0, nc = 0;
      while (Tl < tmax && nc < 30) {
        const thc = -60 + 120 * rn();
        let tau = 0, k = 0;
        while (tau < 6 * st.g && k < 80) {
          const g2 = Math.pow(gauss(rn), 2) / 2 + Math.pow(gauss(rn), 2) / 2;
          const u = rn() - 0.5, lap = -(st.as / Math.SQRT2) * Math.sign(u) * Math.log(1 - 2 * Math.abs(u) + 1e-12);
          rays.push({ t: Tl + tau, p: Math.exp(-Tl / st.G) * Math.exp(-tau / st.g) * g2, c: nc, a: Math.max(-90, Math.min(90, thc + lap)) });
          tau += -st.rg * Math.log(1 - rn()); k++;
        }
        nc++; Tl += -st.cg * Math.log(1 - rn());
      }
      let pm = 0, ps = 0, m1 = 0, m2 = 0; rays.forEach(r => { pm = Math.max(pm, r.p); ps += r.p; m1 += r.p * r.t; m2 += r.p * r.t * r.t; });
      m1 /= ps; m2 /= ps; const rms = Math.sqrt(Math.max(0, m2 - m1 * m1));
      ctx.fillStyle = T.panel; ctx.fillRect(R0.x, R0.y, R0.w, R0.h);
      axes(ctx, T, R0, 0, tmax, -40, 0, "", "ray power (dB)", { ny: 4, fy: v => v });
      rays.forEach(r => {
        if (r.t > tmax) return;
        const X = mapX(R0, r.t, 0, tmax), d = 10 * Math.log10(r.p / pm + 1e-15), Y = mapY(R0, Math.max(-40, d), -40, 0);
        ctx.strokeStyle = cols[r.c % 5]; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(X, R0.y + R0.h); ctx.lineTo(X, Y); ctx.stroke();
      });
      const xe = [], ye = []; for (let i = 0; i <= 200; i++) { const t = tmax * i / 200; xe.push(t); ye.push(10 * Math.log10(Math.exp(-t / st.G))); }
      plotLines(ctx, R0, xe, [{ y: ye, c: T.fg, w: 1.3, dash: [5, 4] }], 0, tmax, -40, 0);
      label(ctx, T, "cluster envelope e^(−T/Γ)", R0.x + R0.w - 6, R0.y + 14, "right", T.muted);
      title(ctx, T, "Impulse response: " + nc + " clusters, " + rays.length + " rays", R0.x, R0.y - 10);
      ctx.fillStyle = T.panel; ctx.fillRect(R1.x, R1.y, R1.w, R1.h);
      axes(ctx, T, R1, 0, tmax, -90, 90, "delay (ns)", "angle of arrival (°)", { ny: 4, fy: v => v });
      const sorted = rays.slice().sort((a, b) => a.p - b.p);
      sorted.forEach(r => {
        if (r.t > tmax) return;
        const d = Math.max(-40, 10 * Math.log10(r.p / pm + 1e-15)), rad = 1 + 4.5 * (d + 40) / 40;
        ctx.globalAlpha = 0.35 + 0.65 * (d + 40) / 40; ctx.fillStyle = cols[r.c % 5];
        ctx.beginPath(); ctx.arc(mapX(R1, r.t, 0, tmax), mapY(R1, r.a, -90, 90), rad, 0, 7); ctx.fill();
      });
      ctx.globalAlpha = 1;
      title(ctx, T, "The same rays in delay and angle", R1.x, R1.y - 10);
      readout.innerHTML = `This draw: <b>${nc}</b> clusters and <b>${rays.length}</b> rays. Mean excess delay <b>${fmt(m1, "ns")}</b>, RMS delay spread <b>${fmt(rms, "ns")}</b> → coherence bandwidth ≈ 1/(5στ) = <b>${fmtHz(1 / (5 * rms * 1e-9))}</b>. ` +
        `A slower cluster decay Γ or sparser clusters stretch the delay spread; a 3GPP tapped-delay-line model keeps only a fixed list of tap delays and powers taken from many such draws.`;
    }
    onTheme(draw); draw();
  }

  // ================================================================== C15. MIMO channel models
  function mimoChDemo(root) {
    const W = 760, H = 410, LAM = C0 / 28e9, DIST = 10;
    const st = { model: "iid", n: 8, snr: 10, rho: 0.7, L: 3, d: 0.5, seed: 1 };
    const m0 = selectCtrl("Model", [["iid", "i.i.d. Rayleigh"], ["kron", "Kronecker (correlated)"], ["geo", "Geometric, few paths"], ["los", "Line of sight, 10 m"]], v => { st.model = v; vis(); upd(); });
    const s0 = sl("Antennas N × N", 2, 16, 1, st.n, v => v + " × " + v, v => { st.n = v; upd(); });
    const s1 = sl("SNR", -10, 30, 1, st.snr, v => v + " dB", v => { st.snr = v; upd(); });
    const s2 = sl("Correlation ρ", 0, 0.99, 0.01, st.rho, v => v.toFixed(2), v => { st.rho = v; upd(); });
    const s3 = sl("Number of paths L", 1, 20, 1, st.L, v => v, v => { st.L = v; upd(); });
    const s4 = sl("Antenna spacing", 0.5, 30, 0.5, st.d, v => v + " λ", v => { st.d = v; upd(); });
    const b0 = button("New draw", () => { st.seed++; upd(); });
    function vis() { s2.row.style.display = st.model === "kron" ? "" : "none"; s3.row.style.display = st.model === "geo" ? "" : "none"; s4.row.style.display = st.model === "los" ? "" : "none"; b0.style.display = st.model === "los" ? "none" : ""; }
    const upd = throttled(draw);
    const { ctx, readout } = setup(root, W, H, [m0.row, s0.row, s1.row, s2.row, s3.row, s4.row, b0],
      "Left: |HᴴH| for one draw of the channel matrix: bright off-diagonal entries mean transmit antennas that look alike to the receiver. Right: the eigenvalues of HᴴH (the power gains of the parallel spatial channels), sorted and averaged over draws. Grey dots: i.i.d. Rayleigh for reference. The line-of-sight model uses two parallel arrays 10 m apart at 28 GHz.");
    const R0 = { x: 50, y: 40, w: 250, h: 250 }, R1 = { x: 400, y: 30, w: 330, h: 270 };
    const cache = {};
    const cg = rn => [gauss(rn) / Math.SQRT2, gauss(rn) / Math.SQRT2];
    function sqrtCorr(n, rho) {
      const key = n + ":" + rho; if (cache[key]) return cache[key];
      const A = new Float64Array(n * n); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) A[i * n + j] = Math.pow(rho, Math.abs(i - j));
      const { w, V } = jacobiEig(A, n), S = new Float64Array(n * n);
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { let s = 0; for (let k = 0; k < n; k++) s += V[i * n + k] * Math.sqrt(Math.max(0, w[k])) * V[j * n + k]; S[i * n + j] = s; }
      return (cache[key] = S);
    }
    function drawH(model, n, rn) {
      const Hr = new Float64Array(n * n), Hi = new Float64Array(n * n);
      if (model === "iid" || model === "kron") {
        for (let i = 0; i < n * n; i++) { const z = cg(rn); Hr[i] = z[0]; Hi[i] = z[1]; }
        if (model === "kron" && st.rho > 0) {
          const S = sqrtCorr(n, st.rho), Ar = new Float64Array(n * n), Ai = new Float64Array(n * n);
          for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { let r = 0, m = 0; for (let k = 0; k < n; k++) { r += S[i * n + k] * Hr[k * n + j]; m += S[i * n + k] * Hi[k * n + j]; } Ar[i * n + j] = r; Ai[i * n + j] = m; }
          for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { let r = 0, m = 0; for (let k = 0; k < n; k++) { r += Ar[i * n + k] * S[k * n + j]; m += Ai[i * n + k] * S[k * n + j]; } Hr[i * n + j] = r; Hi[i * n + j] = m; }
        }
      } else if (model === "geo") {
        const sc = 1 / Math.sqrt(st.L);
        for (let l = 0; l < st.L; l++) {
          const a = cg(rn), ur = Math.PI * Math.sin(-Math.PI / 2 + Math.PI * rn()), ut = Math.PI * Math.sin(-Math.PI / 2 + Math.PI * rn());
          for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
            const ph = ur * i - ut * j, c = Math.cos(ph), s = Math.sin(ph);
            Hr[i * n + j] += sc * (a[0] * c - a[1] * s); Hi[i * n + j] += sc * (a[0] * s + a[1] * c);
          }
        }
      } else {
        const d = st.d * LAM;
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
          const dy = (i - j) * d, r = Math.sqrt(DIST * DIST + dy * dy), ph = -2 * Math.PI * (r - DIST) / LAM;
          Hr[i * n + j] = Math.cos(ph); Hi[i * n + j] = Math.sin(ph);
        }
      }
      return [Hr, Hi];
    }
    function gram(Hr, Hi, n) {
      const Gr = new Float64Array(n * n), Gi = new Float64Array(n * n);
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        let r = 0, m = 0;
        for (let k = 0; k < n; k++) { const ar = Hr[k * n + i], ai = -Hi[k * n + i], br = Hr[k * n + j], bi = Hi[k * n + j]; r += ar * br - ai * bi; m += ar * bi + ai * br; }
        Gr[i * n + j] = r; Gi[i * n + j] = m;
      }
      return [Gr, Gi];
    }
    function stats(model, n, seed) {
      const nr = model === "los" ? 1 : n > 8 ? 50 : 120, rn = rng(seed * 7919 + n), ev = new Float64Array(n), snr = Math.pow(10, st.snr / 10);
      let cap = 0, first = null;
      for (let r = 0; r < nr; r++) {
        const [Hr, Hi] = drawH(model, n, rn), [Gr, Gi] = gram(Hr, Hi, n), w = hermEigs(Gr, Gi, n);
        if (!first) first = [Gr, Gi];
        for (let i = 0; i < n; i++) { ev[i] += w[i] / nr; cap += Math.log2(1 + snr / n * w[i]) / nr; }
      }
      return { ev, cap, first };
    }
    function draw() {
      const T = theme(), n = st.n; frame(ctx, T, W, H);
      const M = stats(st.model, n, st.seed), ref = st.model === "iid" ? M : stats("iid", n, 999);
      const A = new Float64Array(n * n); for (let i = 0; i < n * n; i++) A[i] = Math.hypot(M.first[0][i], M.first[1][i]);
      let am = 0; for (let i = 0; i < n * n; i++) am = Math.max(am, A[i]);
      const cw = R0.w / n;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        const db = 20 * Math.log10(A[i * n + j] / am + 1e-12), c = parula(Math.max(0, 1 + db / 20));
        ctx.fillStyle = `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`; ctx.fillRect(R0.x + j * cw, R0.y + i * cw, cw + 0.5, cw + 0.5);
      }
      ctx.strokeStyle = T.border; ctx.strokeRect(R0.x, R0.y, R0.w, R0.h);
      label(ctx, T, "transmit antenna j →", R0.x + R0.w / 2, R0.y + R0.h + 16, "center", T.muted);
      ctx.save(); ctx.translate(R0.x - 12, R0.y + R0.h / 2); ctx.rotate(-Math.PI / 2); label(ctx, T, "transmit antenna i →", 0, 0, "center", T.muted); ctx.restore();
      title(ctx, T, "|HᴴH|, one draw (dB, 20 dB range)", R0.x, R0.y - 12);
      ctx.fillStyle = T.panel; ctx.fillRect(R1.x, R1.y, R1.w, R1.h);
      const y0 = -30, y1 = 15;
      axes(ctx, T, R1, 0.5, n + 0.5, y0, y1, "eigen-channel (sorted)", "power gain λᵢ / N (dB)", { nx: Math.min(n, 8), ny: 9, fx: v => Number.isInteger(v) ? v : "", fy: v => v, ylOff: 34 });
      const bw = R1.w / n * 0.62;
      for (let i = 0; i < n; i++) {
        const v = 10 * Math.log10(M.ev[i] / n + 1e-9), X = mapX(R1, i + 1, 0.5, n + 0.5), Y = mapY(R1, Math.max(y0, Math.min(y1, v)), y0, y1);
        ctx.fillStyle = T.E; ctx.fillRect(X - bw / 2, Y, bw, R1.y + R1.h - Y);
        if (st.model !== "iid") { const vr = 10 * Math.log10(ref.ev[i] / n + 1e-9); ctx.fillStyle = T.muted; ctx.beginPath(); ctx.arc(X, mapY(R1, Math.max(y0, Math.min(y1, vr)), y0, y1), 3.2, 0, 7); ctx.fill(); }
      }
      hline(ctx, R1, mapY(R1, -st.snr, y0, y1), T.amber, [5, 3], 1.3);
      label(ctx, T, "noise level at this SNR", R1.x + R1.w - 4, mapY(R1, -st.snr, y0, y1) - 5, "right", T.amber);
      title(ctx, T, "Eigenvalues of HᴴH (spatial channels)", R1.x, R1.y - 10);
      const lmax = M.ev[0]; let strong = 0; for (let i = 0; i < n; i++) if (M.ev[i] >= lmax / 100) strong++;
      const siso = Math.log2(1 + Math.pow(10, st.snr / 10));
      let extra = "";
      if (st.model === "los") { const dopt = Math.sqrt(DIST / (n * LAM)); extra = ` Spherical wavefronts across the arrays make H full rank when the spacing reaches √(λD/N) = <b>${fmt(dopt)} λ</b> (${fmtLen(dopt * LAM)}); at λ/2 the two arrays see each other as plane waves and H has rank 1.`; }
      if (st.model === "kron") extra = ` Correlation ρ = ${st.rho.toFixed(2)} at both ends makes the weak eigenvalues weaker.`;
      if (st.model === "geo") extra = ` With L = ${st.L} paths, H has at most min(L, N) = ${Math.min(st.L, n)} strong eigenvalues.`;
      readout.innerHTML = `${n} × ${n} at ${st.snr} dB: capacity <b>${fmt(M.cap, "bit/s/Hz")}</b> (i.i.d. Rayleigh: ${fmt(ref.cap, "bit/s/Hz")}, one antenna on a clean link: ${fmt(siso, "bit/s/Hz")}). ` +
        `Eigen-channels within 20 dB of the strongest: <b>${strong}</b>.` + extra;
    }
    vis(); onTheme(draw); draw();
  }

  // ================================================================== C16. fading regimes: flat/selective x slow/fast, in one time-frequency picture
  function regimesDemo(root) {
    const W = 760, H = 500, NS = 12, NXg = 240, NYg = 96, LP = 48;
    const st = { lb: 4, lds: Math.log10(300e-9), lfd: Math.log10(100), seed: 1, k: 0, run: true, acc: 0 };
    const PRE = {
      wifi: [Math.log10(20e6), Math.log10(50e-9), Math.log10(23)],
      sub: [Math.log10(30e3), Math.log10(300e-9), Math.log10(200)],
      nb: [Math.log10(200), Math.log10(1e-6), Math.log10(556)],
      uw: [3, Math.log10(2e-3), 3]
    };
    const p0 = selectCtrl("Example", [["", "custom"], ["wifi", "Wi-Fi, 20 MHz, indoor walk"], ["sub", "One 5G OFDM subcarrier (30 kHz)"], ["nb", "200 Hz telemetry on a 300 km/h train"], ["uw", "Both at once: 1 kHz signal, 2 ms echoes, 1 kHz Doppler"]], v => {
      if (!PRE[v]) return; [st.lb, st.lds, st.lfd] = PRE[v];
      [[s0, st.lb], [s1, st.lds], [s2, st.lfd]].forEach(([s, x]) => { s.inp.value = x; s.inp.dispatchEvent(new Event("input")); });
      p0.sel.value = v;
    });
    const s0 = sl("Signal bandwidth B (symbol time Ts = 1/B)", 2, 8, 0.01, st.lb, v => fmtHz(Math.pow(10, v)) + "  ·  Ts = " + fmtT(Math.pow(10, -v)), v => { st.lb = v; p0.sel.value = ""; regen(); });
    const s1 = sl("Delay spread στ", -8, -2.5, 0.01, st.lds, v => fmtT(Math.pow(10, v)), v => { st.lds = v; p0.sel.value = ""; regen(); });
    const s2 = sl("Maximum Doppler f_D", -1, 4, 0.01, st.lfd, v => fmtHz(Math.pow(10, v)), v => { st.lfd = v; p0.sel.value = ""; regen(); });
    const b0 = button("New channel", () => { st.seed++; regen(); });
    const b1 = button("Pause", () => { st.run = !st.run; b1.textContent = st.run ? "Pause" : "Play"; });
    const { ctx, readout } = setup(root, W, H, [p0.row, s0.row, s1.row, s2.row, b0, b1],
      "Left: the channel gain |H(t, f)|² over time and frequency, drawn in units of the signal itself: 12 symbols wide and two signal bandwidths tall. Each rectangle is one symbol: Ts long and B tall. The white one is the symbol being sent. Echo delays make |H| vary along frequency (stripes across the band); Doppler makes it vary along time. Right, top: |H|² across the band and across the duration of the current symbol. Right, bottom: where the link sits among the four regimes.");
    const R0 = { x: 58, y: 34, w: 400, h: 300 }, Rf = { x: 528, y: 34, w: 205, h: 74 }, Rt = { x: 528, y: 140, w: 205, h: 74 }, Rm = { x: 528, y: 262, w: 205, h: 190 };
    const off = document.createElement("canvas"); off.width = NXg; off.height = NYg;
    let G = null;
    function regen() {
      const B = Math.pow(10, st.lb), Ts = 1 / B, ds = Math.pow(10, st.lds), fD = Math.pow(10, st.lfd);
      const rn = rng(st.seed * 9173 + 5), tau = [], nu = [], ar = [], ai = []; let pt = 0;
      for (let l = 0; l < LP; l++) {
        const t = -ds * Math.log(1 - rn() * 0.9999), p = 1; tau.push(t); nu.push(fD * Math.cos(2 * Math.PI * rn()));
        const a = Math.sqrt(0.5) * gauss(rn), b = Math.sqrt(0.5) * gauss(rn); ar.push(a); ai.push(b); pt += a * a + b * b;
      }
      const sc = 1 / Math.sqrt(pt); for (let l = 0; l < LP; l++) { ar[l] *= sc; ai[l] *= sc; }
      const tspan = NS * Ts, fspan = 2 * B, Hd = new Float32Array(NXg * NYg);
      const Hat = (t, f) => { let re = 0, im = 0; for (let l = 0; l < LP; l++) { const ph = 2 * Math.PI * (nu[l] * t - f * tau[l]), c = Math.cos(ph), s = Math.sin(ph); re += ar[l] * c - ai[l] * s; im += ar[l] * s + ai[l] * c; } return 10 * Math.log10(re * re + im * im + 1e-9); };
      for (let i = 0; i < NXg; i++) for (let j = 0; j < NYg; j++) Hd[j * NXg + i] = Hat((i + 0.5) / NXg * tspan, fspan / 2 - (j + 0.5) / NYg * fspan);
      const o = off.getContext("2d"), img = o.createImageData(NXg, NYg), d = img.data;
      for (let q = 0; q < NXg * NYg; q++) { const c = parula((Hd[q] + 25) / 33); d[4 * q] = c[0]; d[4 * q + 1] = c[1]; d[4 * q + 2] = c[2]; d[4 * q + 3] = 255; }
      o.putImageData(img, 0, 0);
      G = { B, Ts, ds, fD, Bc: 1 / (5 * ds), Tc: 0.423 / fD, tspan, fspan, Hat };
      draw();
    }
    function bar(x0, x1, y, c, t, clip) {
      ctx.strokeStyle = c; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.moveTo(x0, y - 4); ctx.lineTo(x0, y + 4);
      if (!clip) { ctx.moveTo(x1, y - 4); ctx.lineTo(x1, y + 4); } ctx.stroke();
      if (clip) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x1 + 6, y); ctx.lineTo(x1, y - 4); ctx.lineTo(x1, y + 4); ctx.fill(); }
    }
    function draw() {
      if (!G) return;
      const T = theme(); frame(ctx, T, W, H);
      ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(off, R0.x, R0.y, R0.w, R0.h); ctx.restore();
      ctx.strokeStyle = T.border; ctx.strokeRect(R0.x, R0.y, R0.w, R0.h);
      const tw = R0.w / NS, yb0 = R0.y + R0.h / 4, yb1 = R0.y + 3 * R0.h / 4;
      ctx.strokeStyle = "rgba(255,255,255,.45)"; ctx.lineWidth = 1;
      for (let s = 0; s < NS; s++) ctx.strokeRect(R0.x + s * tw + 1, yb0, tw - 2, yb1 - yb0);
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.6; ctx.strokeRect(R0.x + st.k * tw + 1, yb0, tw - 2, yb1 - yb0);
      label(ctx, T, "symbol " + (st.k + 1), R0.x + st.k * tw + tw / 2, yb0 - 5, "center", "#fff", "600 10.5px Inter, sans-serif");
      ctx.fillStyle = T.muted; ctx.font = "10px Inter, sans-serif"; ctx.textAlign = "center";
      for (let s = 0; s <= NS; s += 2) ctx.fillText(s + " Ts", R0.x + s * tw, R0.y + R0.h + 13);
      ctx.textAlign = "right"; ctx.fillText("+B", R0.x - 5, R0.y + 4); ctx.fillText("+B/2", R0.x - 5, yb0 + 3); ctx.fillText("0", R0.x - 5, R0.y + R0.h / 2 + 3); ctx.fillText("−B/2", R0.x - 5, yb1 + 3); ctx.fillText("−B", R0.x - 5, R0.y + R0.h);
      label(ctx, T, "time →", R0.x + R0.w / 2, R0.y + R0.h + 28, "center", T.fg, "11px Inter, sans-serif");
      ctx.save(); ctx.translate(R0.x - 42, R0.y + R0.h / 2); ctx.rotate(-Math.PI / 2); label(ctx, T, "frequency →", 0, 0, "center", T.fg, "11px Inter, sans-serif"); ctx.restore();
      title(ctx, T, "Channel |H(t, f)|² seen by the signal", R0.x, R0.y - 12);
      // coherence scale bars
      const tcW = G.Tc / G.tspan * R0.w, bcH = G.Bc / G.fspan * R0.h, yT = R0.y + R0.h + 44;
      bar(R0.x, R0.x + Math.min(tcW, R0.w), yT, T.amber, "", tcW > R0.w);
      label(ctx, T, "coherence time Tc = " + fmtT(G.Tc) + (tcW > R0.w ? " (longer than the picture)" : ""), R0.x, yT + 17, "left", T.amber);
      const xB = R0.x + R0.w + 14, yc = R0.y + R0.h / 2;
      ctx.strokeStyle = T.acc; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(xB, yc - Math.min(bcH, R0.h) / 2); ctx.lineTo(xB, yc + Math.min(bcH, R0.h) / 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(xB - 4, yc - Math.min(bcH, R0.h) / 2); ctx.lineTo(xB + 4, yc - Math.min(bcH, R0.h) / 2); ctx.moveTo(xB - 4, yc + Math.min(bcH, R0.h) / 2); ctx.lineTo(xB + 4, yc + Math.min(bcH, R0.h) / 2); ctx.stroke();
      ctx.save(); ctx.translate(xB + 14, yc); ctx.rotate(-Math.PI / 2); label(ctx, T, "Bc = " + fmtHz(G.Bc) + (bcH > R0.h ? " (taller)" : ""), 0, 0, "center", T.acc); ctx.restore();
      // inside the current symbol
      const t0 = st.k * G.Ts, fs = [], hf = [], ts = [], ht = [];
      for (let i = 0; i <= 80; i++) { const f = -G.B / 2 + G.B * i / 80; fs.push(f / G.B); hf.push(G.Hat(t0 + G.Ts / 2, f)); }
      for (let i = 0; i <= 80; i++) { const t = t0 + G.Ts * i / 80; ts.push(i / 80); ht.push(G.Hat(t, 0)); }
      const rngOf = a => Math.max(...a) - Math.min(...a), vf = rngOf(hf), vt = rngOf(ht);
      [[Rf, fs, hf, -0.5, 0.5, "across the band (−B/2 … B/2)", T.acc, vf], [Rt, ts, ht, 0, 1, "across the symbol (0 … Ts)", T.amber, vt]].forEach(([R, x, y, a, b, t, c, v]) => {
        ctx.fillStyle = T.panel; ctx.fillRect(R.x, R.y, R.w, R.h);
        axes(ctx, T, R, a, b, -25, 10, "", "dB", { nx: 2, ny: 2, fx: () => "", fy: q => q, ylOff: 26 });
        plotLines(ctx, R, x, [{ y, c, w: 2 }], a, b, -25, 10);
        title(ctx, T, "|H|² " + t, R.x, R.y - 6);
        label(ctx, T, "varies " + fmt(v, "dB"), R.x + R.w - 4, R.y + 12, "right", v > 3 ? T.H : T.muted, "600 10.5px Inter, sans-serif");
      });
      // regime map
      const xr = Math.log10(G.B / G.Bc), yr = Math.log10(G.Ts / G.Tc), X0 = -3, X1 = 3, Y0 = -7, Y1 = 2;
      ctx.fillStyle = T.panel; ctx.fillRect(Rm.x, Rm.y, Rm.w, Rm.h);
      axes(ctx, T, Rm, X0, X1, Y0, Y1, "B / Bc", "Ts / Tc", { nx: 3, ny: 3, fx: logFmt, fy: logFmt, ylOff: 34 });
      const xm = mapX(Rm, 0, X0, X1), ym = mapY(Rm, 0, Y0, Y1);
      ctx.fillStyle = T.dark ? "rgba(255,123,138,.10)" : "rgba(194,24,91,.07)";
      ctx.fillRect(xm, Rm.y, Rm.x + Rm.w - xm, Rm.h); ctx.fillRect(Rm.x, Rm.y, Rm.w, ym - Rm.y);
      vline(ctx, Rm, xm, T.line, [4, 3], 1.2); hline(ctx, Rm, ym, T.line, [4, 3], 1.2);
      const q = (t1, t2, x, y) => { label(ctx, T, t1, x, y, "center", T.muted, "600 10px Inter, sans-serif"); label(ctx, T, t2, x, y + 12, "center", T.muted, "10px Inter, sans-serif"); };
      q("flat", "slow", (Rm.x + xm) / 2, (ym + Rm.y + Rm.h) / 2);
      q("selective", "slow", (xm + Rm.x + Rm.w) / 2, (ym + Rm.y + Rm.h) / 2);
      q("flat", "fast", (Rm.x + xm) / 2, (Rm.y + ym) / 2 - 4);
      q("selective", "fast", (xm + Rm.x + Rm.w) / 2, (Rm.y + ym) / 2 - 4);
      const px = mapX(Rm, Math.max(X0, Math.min(X1, xr)), X0, X1), py = mapY(Rm, Math.max(Y0, Math.min(Y1, yr)), Y0, Y1);
      ctx.fillStyle = "#fff"; ctx.strokeStyle = T.fg; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(px, py, 6, 0, 7); ctx.fill(); ctx.stroke();
      title(ctx, T, "The four regimes", Rm.x, Rm.y - 8);
      const fr = G.B < G.Bc ? "flat" : "frequency-selective", sr = G.Ts < G.Tc ? "slow" : "fast";
      readout.innerHTML = `<table style="font-size:12px;margin:0 0 6px 0"><tr><th></th><th>signal</th><th>channel</th><th>ratio</th><th>verdict</th></tr>` +
        `<tr><td>frequency</td><td>B = ${fmtHz(G.B)}</td><td>Bc ≈ 1/(5στ) = ${fmtHz(G.Bc)}</td><td>B/Bc = ${fmt(G.B / G.Bc)}</td><td><b>${fr}</b></td></tr>` +
        `<tr><td>time</td><td>Ts = ${fmtT(G.Ts)}</td><td>Tc ≈ 0.423/f_D = ${fmtT(G.Tc)}</td><td>Ts/Tc = ${fmt(G.Ts / G.Tc)}</td><td><b>${sr}</b></td></tr></table>` +
        `Delay spread στ = ${fmtT(G.ds)} (${fmt(G.ds / G.Ts)} symbols of echo), Doppler f_D = ${fmtHz(G.fD)} (f_D·Ts = ${fmt(G.fD * G.Ts)}). The link is <b>${fr} and ${sr}</b>.`;
    }
    let acc = 0;
    runLoop(root, dt => { if (!st.run || !G) return; acc += dt; if (acc > 0.55) { acc = 0; st.k = (st.k + 1) % NS; draw(); } });
    onTheme(draw); regen();
  }

  // ------------------------------------------------------------------ bootstrap
  const DEMOS = {
    "c-chain": chainDemo, "c-coding": codingDemo, "c-mapping": mappingDemo, "c-pulse": pulseDemo, "c-iq": iqDemo2, "c-noise": noiseDemo,
    "c-detect": detectDemo, "c-sync": syncDemo, "c-chest": chestDemo,
    "c-pathloss": pathlossDemo, "c-fading": fadingDemo, "c-delay": delayDemo, "c-doppler": dopplerDemo, "c-tdl": svDemo, "c-mimoch": mimoChDemo, "c-regimes": regimesDemo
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
