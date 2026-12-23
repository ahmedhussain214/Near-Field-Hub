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

  // ================================================================== Part 3 helpers
  const cnorm = (r, i) => r * r + i * i;
  function randSyms(C, n, rn) { const s = []; for (let i = 0; i < n; i++) s.push(Math.floor(rn() * C.M)); return s; }

  // ================================================================== C20. inter-symbol interference
  function isiDemo(root) {
    const W = 760, H = 440, AL = 0.35, NSYM = 20000;
    const st = { tau: 1.3, adb: -6, snr: 30, mod: "qpsk", seed: 1 };
    const s0 = sl("Echo delay τ", 0, 4, 0.05, st.tau, v => v.toFixed(2) + " symbols", v => { st.tau = v; upd(); });
    const s1 = sl("Echo strength", -20, 0, 0.5, st.adb, v => v + " dB", v => { st.adb = v; upd(); });
    const s2 = sl("SNR", 5, 40, 1, st.snr, v => v + " dB", v => { st.snr = v; upd(); });
    const s3 = selectCtrl("Modulation", [["qpsk", "QPSK"], ["qam16", "16-QAM"]], v => { st.mod = v; upd(); });
    const upd = throttled(draw);
    const { ctx, readout } = setup(root, W, H, [s0.row, s1.row, s2.row, s3.row],
      "Top: the in-phase part of the received signal over 12 symbols: the direct path (blue), the echo (red, delayed by τ) and their sum (black). Dots are the samples the receiver takes, once per symbol. Bottom left: the sampled symbol stream as an equivalent discrete channel: tap 0 is the wanted symbol, the other taps are earlier symbols leaking in. Bottom right: the received constellation, 20 000 symbols.");
    const R0 = { x: 56, y: 30, w: 676, h: 150 }, R1 = { x: 56, y: 236, w: 300, h: 150 }, R2 = { x: 470, y: 216, w: 190, h: 190 };
    const PH = Math.PI / 3;
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      const C = constel(st.mod), a = Math.pow(10, st.adb / 20), ar = a * Math.cos(PH), ai = a * Math.sin(PH), rn = rng(st.seed * 31 + 7);
      // equivalent discrete taps h_m = delta_m + a e^{j phi} p(mT - tau)
      const M0 = -3, M1 = 8, hr = [], hi = [];
      for (let m = M0; m <= M1; m++) { const p = rcPulse(m - st.tau, AL); hr.push((m === 0 ? 1 : 0) + ar * p); hi.push(ai * p); }
      const i0 = -M0;
      // waveform
      const syms = randSyms(C, 40, rng(5)), K = 12, x0 = 4, ts = [], dI = [], eI = [], yI = [];
      for (let i = 0; i <= 600; i++) {
        const t = x0 + K * i / 600; let d = 0, e = 0;
        for (let k = 0; k < 40; k++) { const p = rcPulse(t - k, AL), q = rcPulse(t - k - st.tau, AL), s = C.pts[syms[k]]; d += s[0] * p; e += (ar * s[0] - ai * s[1]) * q; }
        ts.push(t - x0); dI.push(d); eI.push(e); yI.push(d + e);
      }
      const yl = 2.2;
      ctx.fillStyle = T.panel; ctx.fillRect(R0.x, R0.y, R0.w, R0.h);
      axes(ctx, T, R0, 0, K, -yl, yl, "time (symbols)", "in-phase", { nx: 12, ny: 2, fy: v => v.toFixed(0) });
      plotLines(ctx, R0, ts, [{ y: dI, c: T.E, w: 1.5 }, { y: eI, c: T.H, w: 1.3, dash: [5, 3] }, { y: yI, c: T.fg, w: 2 }], 0, K, -yl, yl);
      for (let k = 0; k <= K; k++) {
        const t = k; let y = 0; for (let j = 0; j < 40; j++) { const s = C.pts[syms[j]]; y += s[0] * rcPulse(t + x0 - j, AL) + (ar * s[0] - ai * s[1]) * rcPulse(t + x0 - j - st.tau, AL); }
        ctx.fillStyle = T.fg; ctx.beginPath(); ctx.arc(mapX(R0, t, 0, K), mapY(R0, y, -yl, yl), 3, 0, 7); ctx.fill();
        ctx.fillStyle = T.E; ctx.beginPath(); ctx.arc(mapX(R0, t, 0, K), mapY(R0, C.pts[syms[k + x0]][0], -yl, yl), 2.2, 0, 7); ctx.fill();
      }
      legend(ctx, T, R0.x + R0.w - 300, R0.y + 14, [[T.E, "direct path", "line"]]); legend(ctx, T, R0.x + R0.w - 200, R0.y + 14, [[T.H, "echo", "line"]]); legend(ctx, T, R0.x + R0.w - 120, R0.y + 14, [[T.fg, "received", "line"]]);
      title(ctx, T, "What arrives: direct path + echo", R0.x, R0.y - 10);
      // taps
      ctx.fillStyle = T.panel; ctx.fillRect(R1.x, R1.y, R1.w, R1.h);
      axes(ctx, T, R1, M0 - 0.5, M1 + 0.5, 0, 1.3, "tap m (symbol periods)", "|h_m|", { nx: 11, ny: 3, fy: v => v.toFixed(1), ylOff: 30 });
      for (let m = M0; m <= M1; m++) {
        const v = Math.hypot(hr[m - M0], hi[m - M0]), X = mapX(R1, m, M0 - 0.5, M1 + 0.5), Y = mapY(R1, Math.min(1.3, v), 0, 1.3);
        ctx.strokeStyle = m === 0 ? T.E : T.H; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(X, R1.y + R1.h); ctx.lineTo(X, Y); ctx.stroke();
        ctx.fillStyle = m === 0 ? T.E : T.H; ctx.beginPath(); ctx.arc(X, Y, 3.5, 0, 7); ctx.fill();
      }
      title(ctx, T, "Equivalent discrete channel h_m", R1.x, R1.y - 10);
      let isi = 0; for (let m = M0; m <= M1; m++) if (m) isi += cnorm(hr[m - M0], hi[m - M0]);
      const g0 = cnorm(hr[i0], hi[i0]), sir = 10 * Math.log10(g0 / Math.max(isi, 1e-12));
      // constellation with one-tap gain correction
      const N0 = 1 / Math.pow(10, st.snr / 10), sg = Math.sqrt(N0 / 2), cl = []; let se = 0;
      const s = randSyms(C, NSYM + 12, rn), inv = 1 / g0;
      for (let n = 12; n < NSYM + 12; n++) {
        let yr = sg * gauss(rn), yi = sg * gauss(rn);
        for (let m = M0; m <= M1; m++) { const k = n - m; if (k < 0 || k >= s.length) continue; const p = C.pts[s[k]], a1 = hr[m - M0], b1 = hi[m - M0]; yr += a1 * p[0] - b1 * p[1]; yi += a1 * p[1] + b1 * p[0]; }
        const zr = (yr * hr[i0] + yi * hi[i0]) * inv, zi = (yi * hr[i0] - yr * hi[i0]) * inv;
        if (nearest(C, zr, zi) !== s[n]) se++;
        if (n < 2012) cl.push([zr, zi]);
      }
      const S = constPanel(ctx, T, R2, C, 1.7);
      S.cloud(cl, T.dark ? "rgba(124,180,255,.45)" : "rgba(29,78,216,.35)", 1.1);
      C.pts.forEach(q => { ctx.fillStyle = T.fg; ctx.beginPath(); ctx.arc(S.sx(q[0]), S.sy(q[1]), 2.4, 0, 7); ctx.fill(); });
      title(ctx, T, "Received constellation", R2.x, R2.y - 10);
      readout.innerHTML = `Signal-to-ISI ratio <b>${isi > 1e-10 ? fmt(sir, "dB") : "∞"}</b> (noise: ${st.snr} dB). Symbol error rate <b>${se ? (se / NSYM).toExponential(1) : "< 5e-5"}</b>. ` +
        (st.tau < 0.05 ? `With no delay, the echo only changes the gain of tap 0: no ISI, just (flat) fading.` :
          Math.abs(st.tau - Math.round(st.tau)) < 0.05 ? `With τ a whole number of symbols, the echo lands exactly on one earlier symbol: one strong ISI tap.` :
          `A fractional delay spreads the echo over several taps through the pulse tails.`) + ` More SNR cannot fix ISI: it is interference from your own signal, and it grows with the signal.`;
    }
    onTheme(draw); draw();
  }

  // ================================================================== C21. OFDM with cyclic prefix
  function ofdmDemo(root) {
    const W = 760, H = 470, N = 64, NB = 40;
    const st = { d: 6, ncp: 8, adb: -2, snr: 25, mod: "qam16", seed: 1 };
    const s0 = sl("Echo delay", 0, 24, 1, st.d, v => v + " samples", v => { st.d = v; upd(); });
    const s1 = sl("Echo strength", -15, 0, 0.5, st.adb, v => v + " dB", v => { st.adb = v; upd(); });
    const s2 = sl("Cyclic prefix length", 0, 16, 1, st.ncp, v => v + " samples (" + (100 * v / (N + v)).toFixed(0) + " % overhead)", v => { st.ncp = v; upd(); });
    const s3 = sl("SNR", 5, 40, 1, st.snr, v => v + " dB", v => { st.snr = v; upd(); });
    const s4 = selectCtrl("Modulation", [["qpsk", "QPSK"], ["qam16", "16-QAM"]], v => { st.mod = v; upd(); }); s4.sel.value = st.mod;
    const upd = throttled(draw);
    const { ctx, readout } = setup(root, W, H, [s0.row, s1.row, s2.row, s3.row, s4.row],
      "A complete OFDM link with 64 subcarriers. Top: the magnitude of two consecutive OFDM symbols in time, with the cyclic prefix shaded, and the echo of the first symbol (red) spilling into the next one. The bracket is the FFT window the receiver uses. Bottom left: the channel gain on each subcarrier: the channel is frequency-selective, but each subcarrier sees a single complex number. Bottom right: all 40 × 64 received symbols after a one-tap equalizer per subcarrier.");
    const R0 = { x: 56, y: 30, w: 676, h: 130 }, R1 = { x: 56, y: 234, w: 330, h: 170 }, R2 = { x: 500, y: 214, w: 210, h: 210 };
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      const C = constel(st.mod), a = Math.pow(10, st.adb / 20), ph = 2.1, hr = [1, a * Math.cos(ph)], hi = [0, a * Math.sin(ph)], dl = [0, st.d];
      const L = N + st.ncp, rn = rng(st.seed * 101 + 3), tx = [], XS = [];
      for (let b = 0; b < NB; b++) {
        const s = randSyms(C, N, rn), re = new Float64Array(N), im = new Float64Array(N);
        for (let k = 0; k < N; k++) { re[k] = C.pts[s[k]][0]; im[k] = C.pts[s[k]][1]; }
        XS.push(s); fft(re, im, true);
        const sc = 1 / Math.sqrt(N);
        for (let n = N - st.ncp; n < N; n++) tx.push([re[n] * sc, im[n] * sc]);
        for (let n = 0; n < N; n++) tx.push([re[n] * sc, im[n] * sc]);
      }
      const rx = tx.map(() => [0, 0]), N0 = 1 / Math.pow(10, st.snr / 10), sg = Math.sqrt(N0 / 2);
      for (let n = 0; n < tx.length; n++) for (let p = 0; p < 2; p++) { const m = n - dl[p]; if (m < 0) continue; const x = tx[m]; rx[n][0] += hr[p] * x[0] - hi[p] * x[1]; rx[n][1] += hr[p] * x[1] + hi[p] * x[0]; }
      const Hk = []; for (let k = 0; k < N; k++) { let r = 0, i = 0; for (let p = 0; p < 2; p++) { const w = -2 * Math.PI * k * dl[p] / N; r += hr[p] * Math.cos(w) - hi[p] * Math.sin(w); i += hr[p] * Math.sin(w) + hi[p] * Math.cos(w); } Hk.push([r, i]); }
      const pts = []; let se = 0, ev = 0;
      for (let b = 0; b < NB; b++) {
        const re = new Float64Array(N), im = new Float64Array(N), o = b * L + st.ncp;
        for (let n = 0; n < N; n++) { re[n] = rx[o + n][0] + sg * gauss(rn); im[n] = rx[o + n][1] + sg * gauss(rn); }
        fft(re, im); const sc = 1 / Math.sqrt(N);
        for (let k = 0; k < N; k++) {
          const yr = re[k] * sc, yi = im[k] * sc, [cr, ci] = Hk[k], d = cr * cr + ci * ci, zr = (yr * cr + yi * ci) / d, zi = (yi * cr - yr * ci) / d;
          pts.push([zr, zi]); const s = XS[b][k]; if (nearest(C, zr, zi) !== s) se++; ev += cnorm(zr - C.pts[s][0], zi - C.pts[s][1]);
        }
      }
      const evm = 10 * Math.log10(ev / (NB * N));
      // time panel: two symbols
      const n0 = 0, n1 = 2 * L, mag = n => Math.hypot(tx[n][0], tx[n][1]), ym = 3;
      ctx.fillStyle = T.panel; ctx.fillRect(R0.x, R0.y, R0.w, R0.h);
      ctx.fillStyle = T.dark ? "rgba(255,179,71,.16)" : "rgba(224,123,0,.12)";
      for (let b = 0; b < 2; b++) ctx.fillRect(mapX(R0, b * L, n0, n1), R0.y, st.ncp / (n1 - n0) * R0.w, R0.h);
      axes(ctx, T, R0, n0, n1, 0, ym, "sample index", "|x[n]|", { nx: 8, ny: 2, fy: v => v.toFixed(1) });
      const xs = [], y1 = [], y2 = [], ye = [];
      for (let n = n0; n < n1; n++) { xs.push(n); y1.push(n < L ? mag(n) : NaN); y2.push(n >= L ? mag(n) : NaN); ye.push(n - st.d >= 0 && n - st.d < L && n >= L ? a * mag(n - st.d) : NaN); }
      plotLines(ctx, R0, xs, [{ y: y1, c: T.E, w: 1.4 }, { y: y2, c: T.acc, w: 1.4 }, { y: ye, c: T.H, w: 1.6 }], n0, n1, 0, ym);
      label(ctx, T, "CP", mapX(R0, st.ncp / 2, n0, n1), R0.y + 12, "center", T.amber, "600 10px Inter, sans-serif");
      label(ctx, T, "CP", mapX(R0, L + st.ncp / 2, n0, n1), R0.y + 12, "center", T.amber, "600 10px Inter, sans-serif");
      const wx0 = mapX(R0, L + st.ncp, n0, n1), wx1 = mapX(R0, 2 * L, n0, n1), wy = R0.y + R0.h - 6;
      ctx.strokeStyle = T.fg; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(wx0, wy - 6); ctx.lineTo(wx0, wy); ctx.lineTo(wx1, wy); ctx.lineTo(wx1, wy - 6); ctx.stroke();
      label(ctx, T, "FFT window of symbol 2", (wx0 + wx1) / 2, wy - 4, "center", T.fg);
      const spill = st.d > st.ncp;
      if (st.d > 0) { const ex = mapX(R0, L + st.d, n0, n1); ctx.fillStyle = spill ? T.H : T.acc; ctx.beginPath(); ctx.arc(ex, R0.y + 30, 4, 0, 7); ctx.fill(); label(ctx, T, spill ? "echo of symbol 1 inside the window: interference" : "echo of symbol 1 ends inside the CP", ex + 8, R0.y + 34, "left", spill ? T.H : T.acc, "600 10.5px Inter, sans-serif"); }
      title(ctx, T, "Two OFDM symbols in time (symbol 1 blue, symbol 2 teal, echo of symbol 1 red)", R0.x, R0.y - 10);
      // channel per subcarrier
      ctx.fillStyle = T.panel; ctx.fillRect(R1.x, R1.y, R1.w, R1.h);
      axes(ctx, T, R1, -0.5, N - 0.5, -20, 10, "subcarrier k", "|H[k]|² (dB)", { nx: 8, ny: 3, fy: v => v, ylOff: 34 });
      const fx = [], fy = []; for (let i = 0; i <= 640; i++) { const f = i / 10 - 0.5; let r = 0, im2 = 0; for (let p = 0; p < 2; p++) { const w = -2 * Math.PI * f * dl[p] / N; r += hr[p] * Math.cos(w) - hi[p] * Math.sin(w); im2 += hr[p] * Math.sin(w) + hi[p] * Math.cos(w); } fx.push(f); fy.push(10 * Math.log10(r * r + im2 * im2 + 1e-9)); }
      plotLines(ctx, R1, fx, [{ y: fy, c: T.line, w: 1.2 }], -0.5, N - 0.5, -20, 10);
      ctx.fillStyle = T.E; Hk.forEach((h, k) => { const X = mapX(R1, k, -0.5, N - 0.5), Y = mapY(R1, Math.max(-20, 10 * Math.log10(cnorm(h[0], h[1]) + 1e-9)), -20, 10); ctx.fillRect(X - 1.6, Y - 1.6, 3.2, 3.2); });
      title(ctx, T, "Channel on each subcarrier", R1.x, R1.y - 10);
      // constellation
      const S = constPanel(ctx, T, R2, C, 1.6);
      S.cloud(pts, T.dark ? "rgba(124,180,255,.45)" : "rgba(29,78,216,.35)", 1.1);
      C.pts.forEach(q => { ctx.fillStyle = T.fg; ctx.beginPath(); ctx.arc(S.sx(q[0]), S.sy(q[1]), 2.4, 0, 7); ctx.fill(); });
      title(ctx, T, "After one-tap equalization", R2.x, R2.y - 10);
      readout.innerHTML = `Echo ${st.d} samples, cyclic prefix ${st.ncp} samples: <b>${spill ? "the echo is longer than the prefix" : "the prefix absorbs the echo"}</b>. EVM <b>${fmt(evm, "dB")}</b> (noise alone: −${st.snr} dB), symbol errors <b>${se}</b> of ${NB * N}. ` +
        (spill ? `The tail of the previous symbol and the broken cyclic structure cause inter-symbol and inter-carrier interference that no one-tap equalizer can remove.` :
          `The channel is a circular convolution inside the FFT window, so Y[k] = H[k]·X[k] + noise on every subcarrier, and dividing by H[k] undoes it. Subcarriers in a deep fade come out noisy.`) +
        ` Prefix overhead: ${(100 * st.ncp / L).toFixed(1)} % of the time.`;
    }
    onTheme(draw); draw();
  }

  // ================================================================== C22. inter-carrier interference
  function iciDemo(root) {
    const W = 760, H = 420, N = 64, NB = 60;
    const st = { eps: 0.1, snr: 35, seed: 1, anim: false, t: 0 };
    const s0 = sl("Frequency offset ε (fraction of the subcarrier spacing)", 0, 0.5, 0.01, st.eps, v => v.toFixed(2), v => { st.eps = v; upd(); });
    const s1 = sl("SNR", 10, 45, 1, st.snr, v => v + " dB", v => { st.snr = v; upd(); });
    const b0 = button("Sweep ε", () => { st.anim = !st.anim; b0.textContent = st.anim ? "Stop" : "Sweep ε"; });
    const upd = throttled(draw);
    const { ctx, readout } = setup(root, W, H, [s0.row, s1.row, b0],
      "Left: the spectra of five neighbouring subcarriers, each a sinc. The receiver's FFT samples them at whole multiples of the spacing (dashed lines). With no offset each sample sees only its own subcarrier, because all others cross zero there. Shift every subcarrier by ε and the samples catch the neighbours' sidelobes: inter-carrier interference. Right: 16-QAM after the FFT (common phase removed).");
    const R0 = { x: 56, y: 34, w: 380, h: 300 }, R1 = { x: 500, y: 40, w: 230, h: 230 };
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      const e = st.eps, cols = [T.violet, T.amber, T.E, T.acc, T.H];
      ctx.fillStyle = T.panel; ctx.fillRect(R0.x, R0.y, R0.w, R0.h);
      axes(ctx, T, R0, -3.5, 3.5, -0.3, 1.1, "frequency (subcarrier spacings)", "amplitude", { nx: 7, ny: 4, fy: v => v.toFixed(1) });
      hline(ctx, R0, mapY(R0, 0, -0.3, 1.1), T.line, [2, 3], 1);
      for (let k = -3; k <= 3; k++) vline(ctx, R0, mapX(R0, k, -3.5, 3.5), T.line, [3, 4], 1);
      const xs = []; for (let i = 0; i <= 700; i++) xs.push(-3.5 + 7 * i / 700);
      plotLines(ctx, R0, xs, [-2, -1, 0, 1, 2].map((k, j) => ({ y: xs.map(f => sinc(f - k - e)), c: cols[j], w: k === 0 ? 2.4 : 1.4 })), -3.5, 3.5, -0.3, 1.1);
      for (let k = -2; k <= 2; k++) {
        const X = mapX(R0, 0, -3.5, 3.5), v = sinc(0 - k - e);
        ctx.fillStyle = cols[k + 2]; ctx.beginPath(); ctx.arc(X, mapY(R0, v, -0.3, 1.1), k === 0 ? 5 : 3.5, 0, 7); ctx.fill();
      }
      label(ctx, T, "samples taken for subcarrier 0", mapX(R0, 0, -3.5, 3.5) + 8, R0.y + 14, "left", T.fg);
      title(ctx, T, "Five subcarriers, offset by ε = " + e.toFixed(2), R0.x, R0.y - 12);
      // simulation
      const C = constel("qam16"), rn = rng(st.seed * 17 + 1), N0 = 1 / Math.pow(10, st.snr / 10), sg = Math.sqrt(N0 / 2), pts = [];
      let ps = 0, pe = 0;
      for (let b = 0; b < NB; b++) {
        const s = randSyms(C, N, rn), re = new Float64Array(N), im = new Float64Array(N);
        for (let k = 0; k < N; k++) { re[k] = C.pts[s[k]][0]; im[k] = C.pts[s[k]][1]; }
        fft(re, im, true);
        for (let n = 0; n < N; n++) { const a = 2 * Math.PI * e * n / N, c = Math.cos(a), sn = Math.sin(a), r = re[n] / N, i = im[n] / N; re[n] = r * c - i * sn + sg * gauss(rn) / Math.sqrt(N); im[n] = r * sn + i * c + sg * gauss(rn) / Math.sqrt(N); }
        fft(re, im);
        const cpe = Math.PI * e * (N - 1) / N, cc = Math.cos(-cpe), cs = Math.sin(-cpe), g = Math.sin(Math.PI * e) / (N * Math.sin(Math.PI * e / N) || 1) || 1;
        for (let k = 0; k < N; k++) {
          const zr = (re[k] * cc - im[k] * cs) / g, zi = (re[k] * cs + im[k] * cc) / g, q = C.pts[s[k]];
          pts.push([zr, zi]); ps += cnorm(q[0], q[1]); pe += cnorm(zr - q[0], zi - q[1]);
        }
      }
      const S = constPanel(ctx, T, R1, C, 1.6);
      S.cloud(pts, T.dark ? "rgba(124,180,255,.45)" : "rgba(29,78,216,.35)", 1.1);
      C.pts.forEach(q => { ctx.fillStyle = T.fg; ctx.beginPath(); ctx.arc(S.sx(q[0]), S.sy(q[1]), 2.4, 0, 7); ctx.fill(); });
      title(ctx, T, "16-QAM after the FFT", R1.x, R1.y - 10);
      const sig = e > 0 ? Math.pow(sinc(e), 2) : 1, theo = e > 0 ? 10 * Math.log10(sig / (1 - sig)) : Infinity;
      const meas = 10 * Math.log10(ps / pe);
      ctx.font = "11px Inter, sans-serif"; let ly = R1.y + R1.h + 30;
      [["useful power on own subcarrier: " + fmt(10 * Math.log10(sig), "dB"), T.E], ["signal-to-ICI (theory): " + (isFinite(theo) ? fmt(theo, "dB") : "∞"), T.H], ["measured SINR (ICI + noise): " + fmt(meas, "dB"), T.fg], ["at 30 kHz spacing, ε = " + e.toFixed(2) + " is " + fmtHz(e * 30e3), T.muted]].forEach(([t, c]) => { label(ctx, T, t, R1.x - 30, ly, "left", c); ly += 17; });
      readout.innerHTML = `ε = ${e.toFixed(2)}: each subcarrier keeps sinc²(ε) = <b>${(100 * sig).toFixed(1)} %</b> of its power and the rest leaks to its neighbours. Signal-to-ICI ratio <b>${isFinite(theo) ? fmt(theo, "dB") : "∞"}</b>, measured SINR <b>${fmt(meas, "dB")}</b>. ` +
        `For 16-QAM you need roughly 20 dB, so the offset must stay below a few percent of the subcarrier spacing. Causes: oscillator mismatch (CFO) and Doppler; with motion, ε ≈ f_D/Δf.`;
    }
    runLoop(root, dt => { if (!st.anim) return; st.t += dt; st.eps = 0.25 - 0.25 * Math.cos(st.t * 0.9); s0.inp.value = st.eps.toFixed(2); s0.out.textContent = st.eps.toFixed(2); draw(); });
    onTheme(draw); draw();
  }

  // ================================================================== C23. diversity
  function mrcBer(g, L) {             // BPSK, L i.i.d. Rayleigh branches, average SNR g per branch, MRC
    const mu = Math.sqrt(g / (1 + g)), a = (1 - mu) / 2, b = (1 + mu) / 2; let s = 0, c = 1;
    for (let k = 0; k < L; k++) { if (k > 0) c = c * (L - 1 + k) / k; s += c * Math.pow(b, k); }
    return Math.pow(a, L) * s;
  }
  function scBer(g, L) {              // selection combining, numerical average of Q(sqrt(2x)) over the max of L exponentials
    const n = 1500, xm = 40 * g + 20, h = xm / n; let s = 0;
    for (let i = 0; i <= n; i++) { const x = i * h, e = Math.exp(-x / g), f = L / g * e * Math.pow(1 - e, L - 1); s += (i === 0 || i === n ? 0.5 : 1) * Qf(Math.sqrt(2 * x)) * f; }
    return s * h;
  }
  function diversityDemo(root) {
    const W = 760, H = 470, NP = 16, WIN = 500;
    const st = { L: 2, comb: "mrc", snr: 10, t: 0, run: true };
    const s0 = sl("Diversity branches L", 1, 8, 1, st.L, v => v, v => { st.L = v; regen(); });
    const s1 = selectCtrl("Combining", [["mrc", "maximum-ratio (MRC)"], ["sc", "selection (best branch)"]], v => { st.comb = v; regen(); });
    const s2 = sl("Average SNR per branch", 0, 30, 1, st.snr, v => v + " dB", v => { st.snr = v; regen(); });
    const b0 = button("Pause", () => { st.run = !st.run; b0.textContent = st.run ? "Pause" : "Play"; });
    const { ctx, readout } = setup(root, W, H, [s0.row, s1.row, s2.row, b0],
      "Top: the SNR of L independently fading copies of the same signal (thin lines: antennas far enough apart, or different frequencies or times) and of their combination (thick). Bottom: bit error rate of BPSK against the average SNR per branch. Each extra branch makes the curve steeper: the error rate falls as SNR^(−L). The dot is measured over 200 000 symbols.");
    const R0 = { x: 56, y: 30, w: 676, h: 170 }, R1 = { x: 56, y: 262, w: 420, h: 160 };
    let P = null;
    function regen() {
      const rn = rng(17), br = [];
      for (let l = 0; l < 8; l++) { const th = [], ph = []; for (let i = 0; i < NP; i++) { th.push(2 * Math.PI * rn()); ph.push(2 * Math.PI * rn()); } br.push({ th, ph }); }
      const g = Math.pow(10, st.snr / 10), rm = rng(99), NT = 200000; let err = 0;
      for (let n = 0; n < NT; n++) {
        let comb = 0;
        for (let l = 0; l < st.L; l++) { const x = g * (Math.pow(gauss(rm), 2) + Math.pow(gauss(rm), 2)) / 2; comb = st.comb === "mrc" ? comb + x : Math.max(comb, x); }
        const y = Math.sqrt(2 * comb) + gauss(rm); if (y < 0) err++;
      }
      P = { br, meas: err / NT, g };
    }
    const hAt = (b, x) => { let r = 0, i = 0; for (let k = 0; k < NP; k++) { const a = b.ph[k] + 2 * Math.PI * x * Math.cos(b.th[k]); r += Math.cos(a); i += Math.sin(a); } return (r * r + i * i) / NP; };
    function draw() {
      if (!P) return;
      const T = theme(); frame(ctx, T, W, H);
      const cols = [T.E, T.H, T.acc, T.amber, T.violet, T.E, T.H, T.acc], xs = [], tr = [], cb = [];
      for (let l = 0; l < st.L; l++) tr.push([]);
      let below1 = 0, belowC = 0;
      for (let i = 0; i <= WIN; i++) {
        const x = st.t + 10 * i / WIN; xs.push(10 * i / WIN); let c = 0;
        for (let l = 0; l < st.L; l++) { const v = P.g * hAt(P.br[l], x + 37 * l); tr[l].push(10 * Math.log10(v + 1e-9)); c = st.comb === "mrc" ? c + v : Math.max(c, v); }
        cb.push(10 * Math.log10(c + 1e-9)); if (tr[0][i] < 0) below1++; if (cb[i] < 0) belowC++;
      }
      const Y0 = -20, Y1 = Math.max(30, st.snr + 18);
      ctx.fillStyle = T.panel; ctx.fillRect(R0.x, R0.y, R0.w, R0.h);
      axes(ctx, T, R0, 0, 10, Y0, Y1, "distance travelled (wavelengths)", "SNR (dB)", { nx: 10, ny: 4, fy: v => v });
      plotLines(ctx, R0, xs, tr.map((y, l) => ({ y, c: cols[l], w: 1 })).concat([{ y: cb, c: T.fg, w: 2.4 }]), 0, 10, Y0, Y1);
      hline(ctx, R0, mapY(R0, 0, Y0, Y1), T.H, [5, 3], 1.2); label(ctx, T, "0 dB", R0.x + R0.w - 4, mapY(R0, 0, Y0, Y1) - 4, "right", T.H);
      title(ctx, T, st.L + (st.L > 1 ? " fading branches" : " branch") + " and the " + (st.comb === "mrc" ? "MRC sum" : "best branch") + " (black)", R0.x, R0.y - 10);
      // BER curves
      const fn = st.comb === "mrc" ? mrcBer : scBer, sx = []; for (let s = 0; s <= 30; s += 0.5) sx.push(s);
      ctx.fillStyle = T.panel; ctx.fillRect(R1.x, R1.y, R1.w, R1.h);
      axes(ctx, T, R1, 0, 30, -7, 0, "average SNR per branch (dB)", "bit error rate", { ny: 7, fy: logFmt, ylOff: 40 });
      const ser = [1, 2, 4, 8].map((L, j) => ({ y: sx.map(s => Math.log10(fn(Math.pow(10, s / 10), L))), c: [T.H, T.amber, T.acc, T.violet][j], w: L === st.L ? 2.6 : 1.2 }));
      ser.push({ y: sx.map(s => Math.log10(Qf(Math.sqrt(2 * Math.pow(10, s / 10))))), c: T.line, w: 1.4, dash: [5, 3] });
      if (![1, 2, 4, 8].includes(st.L)) ser.push({ y: sx.map(s => Math.log10(fn(Math.pow(10, s / 10), st.L))), c: T.fg, w: 2.6 });
      plotLines(ctx, R1, sx, ser, 0, 30, -7, 0);
      if (P.meas > 0) { ctx.fillStyle = T.fg; ctx.beginPath(); ctx.arc(mapX(R1, st.snr, 0, 30), mapY(R1, Math.log10(P.meas), -7, 0), 5, 0, 7); ctx.fill(); }
      legend(ctx, T, R1.x + R1.w + 18, R1.y + 16, [[T.H, "L = 1 (no diversity)", "line"], [T.amber, "L = 2", "line"], [T.acc, "L = 4", "line"], [T.violet, "L = 8", "line"], [T.line, "no fading (AWGN)", "line"]]);
      title(ctx, T, "BPSK bit error rate, " + (st.comb === "mrc" ? "maximum-ratio" : "selection") + " combining", R1.x, R1.y - 10);
      const th = fn(P.g, st.L), one = fn(P.g, 1);
      readout.innerHTML = `At ${st.snr} dB per branch: one branch gives BER <b>${one.toExponential(1)}</b>; ${st.L} branches with ${st.comb === "mrc" ? "MRC" : "selection"} give <b>${th.toExponential(1)}</b> (measured ${P.meas > 0 ? P.meas.toExponential(1) : "< 5e-6"}). ` +
        `In this window the combined SNR is below 0 dB <b>${(100 * belowC / (WIN + 1)).toFixed(1)} %</b> of the time, against ${(100 * below1 / (WIN + 1)).toFixed(1)} % for one branch. ` +
        (st.comb === "mrc" ? `MRC also adds the powers, a further array gain of 10 log₁₀ L = ${fmt(10 * Math.log10(st.L), "dB")}.` : `Selection keeps the diversity order but loses the array gain of MRC.`);
    }
    runLoop(root, dt => { if (st.run && P) { st.t += dt * 0.8; draw(); } });
    onTheme(draw); regen(); draw();
  }

  // ================================================================== C24. capacity: AWGN, fading, bandwidth
  function E1(x) {                    // exponential integral E1(x), x > 0
    if (x < 1) { let s = -0.5772156649 - Math.log(x), t = 1; for (let k = 1; k < 60; k++) { t *= -x / k; s -= t / k; } return s; }
    let b = x + 1, c = 1e300, d = 1 / b, h = d;
    for (let i = 1; i < 200; i++) { const an = -i * i; b += 2; d = 1 / (an * d + b); c = b + an / c; const del = c * d; h *= del; if (Math.abs(del - 1) < 1e-12) break; }
    return h * Math.exp(-x);
  }
  const ergRay = g => Math.exp(1 / g) * E1(1 / g) / Math.LN2;
  function capacityDemo(root) {
    const W = 760, H = 430;
    const st = { snr: 10, leps: -2, pn0: 80 };
    const s0 = sl("SNR", -10, 30, 0.5, st.snr, v => v + " dB", v => { st.snr = v; upd(); });
    const s1 = sl("Outage probability", -3, -0.5, 0.1, st.leps, v => (100 * Math.pow(10, v)).toPrecision(2) + " %", v => { st.leps = v; upd(); });
    const s2 = sl("Received power / noise density P/N0", 60, 100, 1, st.pn0, v => v + " dB-Hz", v => { st.pn0 = v; upd(); });
    const upd = throttled(draw);
    const { ctx, readout } = setup(root, W, H, [s0.row, s1.row, s2.row],
      "Left: the most bits per second per hertz any scheme can carry reliably. Black: a non-fading (AWGN) channel. Blue: Rayleigh fading with coding across many fades (ergodic). Red: Rayleigh fading when one codeword sees one fade and may fail with the chosen probability (outage). Dots: uncoded QAM at a bit error rate of 10⁻⁶. Right: capacity against bandwidth for a fixed received power: more bandwidth helps less and less.");
    const R0 = { x: 60, y: 30, w: 330, h: 320 }, R1 = { x: 476, y: 30, w: 256, h: 320 };
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      const eps = Math.pow(10, st.leps), q = -Math.log(1 - eps), xs = []; for (let s = -10; s <= 30.001; s += 0.25) xs.push(s);
      ctx.fillStyle = T.panel; ctx.fillRect(R0.x, R0.y, R0.w, R0.h);
      axes(ctx, T, R0, -10, 30, 0, 10, "SNR (dB)", "spectral efficiency (bit/s/Hz)", { ny: 5, fy: v => v });
      const aw = s => Math.log2(1 + Math.pow(10, s / 10));
      plotLines(ctx, R0, xs, [{ y: xs.map(aw), c: T.fg, w: 2.2 }, { y: xs.map(s => ergRay(Math.pow(10, s / 10))), c: T.E, w: 2 }, { y: xs.map(s => Math.log2(1 + Math.pow(10, s / 10) * q)), c: T.H, w: 2 }], -10, 30, 0, 10);
      [["bpsk", 1], ["qpsk", 2], ["qam16", 4], ["qam64", 6]].forEach(([m, k]) => {
        let a = -5, b = 40; for (let i = 0; i < 60; i++) { const mid = (a + b) / 2; berTheory(m, Math.pow(10, mid / 10)) > 1e-6 ? a = mid : b = mid; }
        const snr = (a + b) / 2 + 10 * Math.log10(k); ctx.fillStyle = T.amber; ctx.beginPath(); ctx.arc(mapX(R0, snr, -10, 30), mapY(R0, k, 0, 10), 4, 0, 7); ctx.fill();
        label(ctx, T, MODNAME[m], mapX(R0, snr, -10, 30) + 6, mapY(R0, k, 0, 10) + 4, "left", T.amber);
      });
      vline(ctx, R0, mapX(R0, st.snr, -10, 30), T.acc, [3, 3], 1.3);
      legend(ctx, T, R0.x + 10, R0.y + 16, [[T.fg, "AWGN: log₂(1 + SNR)", "line"], [T.E, "Rayleigh, ergodic", "line"], [T.H, "Rayleigh, " + (100 * eps).toPrecision(2) + " % outage", "line"], [T.amber, "uncoded QAM at 10⁻⁶"]]);
      title(ctx, T, "Capacity against SNR", R0.x, R0.y - 10);
      // bandwidth
      const pn = Math.pow(10, st.pn0 / 10), Bmax = 5 * pn / 1, cinf = pn * Math.LOG2E, Bs = [], Cs = [];
      for (let i = 1; i <= 400; i++) { const B = Bmax * i / 400; Bs.push(B / 1e6); Cs.push(B * Math.log2(1 + pn / B) / 1e6); }
      const ymax = cinf / 1e6 * 1.15;
      ctx.fillStyle = T.panel; ctx.fillRect(R1.x, R1.y, R1.w, R1.h);
      axes(ctx, T, R1, 0, Bmax / 1e6, 0, ymax, "bandwidth B (MHz)", "capacity (Mbit/s)", { nx: 4, ny: 4, ylOff: 44, fx: v => +v.toPrecision(3), fy: v => +v.toPrecision(3) });
      plotLines(ctx, R1, Bs, [{ y: Cs, c: T.E, w: 2.2 }], 0, Bmax / 1e6, 0, ymax);
      hline(ctx, R1, mapY(R1, cinf / 1e6, 0, ymax), T.H, [5, 3], 1.3);
      label(ctx, T, "limit (P/N0)·log₂e", R1.x + R1.w - 4, mapY(R1, cinf / 1e6, 0, ymax) - 5, "right", T.H);
      const Bk = pn; vline(ctx, R1, mapX(R1, Bk / 1e6, 0, Bmax / 1e6), T.acc, [3, 3], 1.2);
      label(ctx, T, "SNR = 0 dB here", mapX(R1, Bk / 1e6, 0, Bmax / 1e6) + 4, R1.y + R1.h - 8, "left", T.acc);
      title(ctx, T, "Capacity against bandwidth, P/N0 = " + st.pn0 + " dB-Hz", R1.x, R1.y - 10);
      const g = Math.pow(10, st.snr / 10);
      readout.innerHTML = `At ${st.snr} dB: AWGN <b>${fmt(aw(st.snr), "bit/s/Hz")}</b>, Rayleigh ergodic <b>${fmt(ergRay(g), "bit/s/Hz")}</b>, Rayleigh with ${(100 * eps).toPrecision(2)} % outage <b>${fmt(Math.log2(1 + g * q), "bit/s/Hz")}</b>. ` +
        `Uncoded QAM sits about 8 to 10 dB to the right of the black curve: that gap is what channel coding recovers. ` +
        `Right: below SNR = 0 dB the link is power-limited and extra bandwidth adds almost nothing; capacity can never exceed ${fmt(cinf / 1e6, "Mbit/s")}, which is why Eb/N0 can never go below −1.59 dB.`;
    }
    onTheme(draw); draw();
  }

  // ================================================================== C25. MIMO: SVD and water-filling
  function waterDemo(root) {
    const W = 760, H = 440;
    const st = { n: 4, snr: 5, rho: 0.5, seed: 3 };
    const s0 = sl("Antennas N × N", 2, 8, 1, st.n, v => v + " × " + v, v => { st.n = v; regen(); });
    const s1 = sl("Total SNR", -10, 30, 0.5, st.snr, v => v + " dB", v => { st.snr = v; draw(); });
    const s2 = sl("Antenna correlation ρ", 0, 0.95, 0.05, st.rho, v => v.toFixed(2), v => { st.rho = v; regen(); });
    const b0 = button("New channel", () => { st.seed++; regen(); });
    const { ctx, readout } = setup(root, W, H, [s0.row, s1.row, s2.row, b0],
      "The SVD turns H into independent spatial channels with power gains λᵢ. Left: water-filling. Each channel is a vessel whose floor is its noise-to-gain ratio 1/λᵢ; the transmitter pours the total power in like water, so it settles at one level μ and the weakest channels may stay dry. Right: capacity of this channel against SNR with water-filling and with equal power on every antenna.");
    const R0 = { x: 56, y: 40, w: 360, h: 290 }, R1 = { x: 500, y: 30, w: 232, h: 200 };
    let ev = null;
    function regen() {
      const n = st.n, rn = rng(st.seed * 613 + n), A = new Float64Array(n * n);
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) A[i * n + j] = Math.pow(st.rho, Math.abs(i - j));
      const { w, V } = jacobiEig(A, n), S = new Float64Array(n * n);
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { let s = 0; for (let k = 0; k < n; k++) s += V[i * n + k] * Math.sqrt(Math.max(0, w[k])) * V[j * n + k]; S[i * n + j] = s; }
      const Hr = new Float64Array(n * n), Hi = new Float64Array(n * n), Wr = [], Wi = [];
      for (let i = 0; i < n * n; i++) { Wr.push(gauss(rn) / Math.SQRT2); Wi.push(gauss(rn) / Math.SQRT2); }
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { let r = 0, m = 0; for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { const c = S[i * n + a] * S[b * n + j]; r += c * Wr[a * n + b]; m += c * Wi[a * n + b]; } Hr[i * n + j] = r; Hi[i * n + j] = m; }
      const Gr = new Float64Array(n * n), Gi = new Float64Array(n * n);
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { let r = 0, m = 0; for (let k = 0; k < n; k++) { const ar = Hr[k * n + i], ai = -Hi[k * n + i], br = Hr[k * n + j], bi = Hi[k * n + j]; r += ar * br - ai * bi; m += ar * bi + ai * br; } Gr[i * n + j] = r; Gi[i * n + j] = m; }
      ev = hermEigs(Gr, Gi, n); draw();
    }
    function wf(P) {
      const n = ev.length, inv = ev.map(l => 1 / Math.max(l, 1e-12));
      for (let m = n; m >= 1; m--) { let s = 0; for (let i = 0; i < m; i++) s += inv[i]; const mu = (P + s) / m; if (mu > inv[m - 1]) return { mu, p: inv.map((v, i) => i < m ? mu - v : 0) }; }
      return { mu: inv[0] + P, p: inv.map((v, i) => i === 0 ? P : 0) };
    }
    const capOf = (P, wfOn) => { if (wfOn) { const r = wf(P); return r.p.reduce((s, p, i) => s + Math.log2(1 + p * ev[i]), 0); } return ev.reduce((s, l) => s + Math.log2(1 + P / ev.length * l), 0); };
    function draw() {
      if (!ev) return;
      const T = theme(), n = ev.length, P = Math.pow(10, st.snr / 10), r = wf(P); frame(ctx, T, W, H);
      const floors = ev.map(l => 1 / Math.max(l, 1e-12)), top = Math.max(r.mu * 1.25, Math.min(...floors) * 3);
      ctx.fillStyle = T.panel; ctx.fillRect(R0.x, R0.y, R0.w, R0.h);
      axes(ctx, T, R0, 0, n, 0, top, "spatial channel i (strongest first)", "power level", { nx: n, ny: 4, fx: () => "", fy: v => +v.toPrecision(2) });
      const bw = R0.w / n;
      for (let i = 0; i < n; i++) {
        const x = R0.x + i * bw, fl = Math.min(floors[i], top), yf = mapY(R0, fl, 0, top);
        ctx.fillStyle = T.dark ? "rgba(230,237,243,.25)" : "rgba(31,41,51,.22)"; ctx.fillRect(x + 4, yf, bw - 8, R0.y + R0.h - yf);
        if (r.p[i] > 0) { const yw = mapY(R0, r.mu, 0, top); ctx.fillStyle = T.dark ? "rgba(124,180,255,.6)" : "rgba(29,78,216,.45)"; ctx.fillRect(x + 4, yw, bw - 8, yf - yw); }
        label(ctx, T, "λ" + "₁₂₃₄₅₆₇₈"[i] + " = " + fmt(ev[i]), x + bw / 2, R0.y + R0.h + 14, "center", T.muted);
        label(ctx, T, r.p[i] > 0 ? fmt(Math.log2(1 + r.p[i] * ev[i]), "b/s/Hz") : "off", x + bw / 2, Math.max(R0.y + 12, mapY(R0, Math.max(r.mu, fl), 0, top) - 5), "center", r.p[i] > 0 ? T.E : T.H, "600 10px Inter, sans-serif");
      }
      hline(ctx, R0, mapY(R0, r.mu, 0, top), T.E, [5, 3], 1.4); label(ctx, T, "water level μ", R0.x + R0.w - 4, mapY(R0, r.mu, 0, top) - 4, "right", T.E);
      title(ctx, T, "Water-filling: floors 1/λᵢ, water = power", R0.x, R0.y - 12);
      const xs = [], cw = [], ce = []; for (let s = -10; s <= 30; s += 0.5) { xs.push(s); cw.push(capOf(Math.pow(10, s / 10), true)); ce.push(capOf(Math.pow(10, s / 10), false)); }
      const ym = Math.ceil(cw[cw.length - 1] / 5) * 5;
      ctx.fillStyle = T.panel; ctx.fillRect(R1.x, R1.y, R1.w, R1.h);
      axes(ctx, T, R1, -10, 30, 0, ym, "SNR (dB)", "bit/s/Hz", { ny: 4, fy: v => v, ylOff: 30 });
      plotLines(ctx, R1, xs, [{ y: ce, c: T.H, w: 1.8, dash: [5, 3] }, { y: cw, c: T.E, w: 2.2 }], -10, 30, 0, ym);
      const cW = capOf(P, true), cE = capOf(P, false);
      ctx.fillStyle = T.E; ctx.beginPath(); ctx.arc(mapX(R1, st.snr, -10, 30), mapY(R1, cW, 0, ym), 4.5, 0, 7); ctx.fill();
      legend(ctx, T, R1.x + 8, R1.y + 16, [[T.E, "water-filling", "line"], [T.H, "equal power", "line"]]);
      title(ctx, T, "Capacity of this channel", R1.x, R1.y - 10);
      const active = r.p.filter(p => p > 0).length;
      let ly = R1.y + R1.h + 62; const lx = R1.x - 10;
      [["streams switched on: " + active + " of " + n, T.fg], ["water-filling: " + fmt(cW, "bit/s/Hz"), T.E], ["equal power: " + fmt(cE, "bit/s/Hz"), T.H], ["gain: " + fmt(cW - cE, "bit/s/Hz") + " (" + (cE > 0 ? (100 * (cW / cE - 1)).toFixed(0) : "–") + " %)", T.muted]].forEach(([t, c]) => { label(ctx, T, t, lx, ly, "left", c, "11.5px Inter, sans-serif"); ly += 18; });
      readout.innerHTML = `With channel knowledge at the transmitter, the SVD H = UΣVᴴ lets it send ${n} independent streams. At ${st.snr} dB water-filling uses <b>${active}</b> of them and reaches <b>${fmt(cW, "bit/s/Hz")}</b>, against ${fmt(cE, "bit/s/Hz")} with equal power. ` +
        `At low SNR it pours everything into the strongest eigen-channel (beamforming); at high SNR the water is deep, every stream gets almost the same power, and the gain vanishes. Raise ρ to see the weak eigen-channels sink.`;
    }
    onTheme(draw); regen();
  }

  // ================================================================== C26. multiple access: OFDMA scheduling and NOMA
  function maDemo(root) {
    const W = 760, H = 460, NU = 3, NRB = 24, NT = 60, SHOW = 14, LP = 8;
    const st = { sch: "best", gap: 12, a: 0.2, snr: 15, t: 0, run: true };
    const s0 = selectCtrl("OFDMA scheduler", [["best", "best channel per block"], ["rr", "fixed blocks (every third)"]], v => { st.sch = v; draw(); });
    const s1 = sl("NOMA: far user weaker by", 0, 30, 1, st.gap, v => v + " dB", v => { st.gap = v; draw(); });
    const s2 = sl("NOMA: power share of near user α", 0.01, 0.5, 0.01, st.a, v => v.toFixed(2), v => { st.a = v; draw(); });
    const s3 = sl("SNR of near user", 0, 30, 1, st.snr, v => v + " dB", v => { st.snr = v; draw(); });
    const { ctx, readout } = setup(root, W, H, [s0.row, s1.row, s2.row, s3.row],
      "Left: OFDMA. Three users share a grid of resource blocks in frequency (up) and time (across). Each user's channel fades differently, and the brightness of a block shows how good the assigned user's channel is on it. Giving each block to the user with the best channel there (multi-user diversity) beats a fixed split. Right: NOMA. Two users share the same block; the far user decodes treating the near user as noise, the near user first removes the far user's signal (successive interference cancellation). The curve is every rate pair NOMA can reach; the straight line is time sharing (OMA).");
    const R0 = { x: 56, y: 40, w: 380, h: 300 }, R1 = { x: 520, y: 40, w: 210, h: 210 };
    const rn = rng(77), paths = [];
    for (let u = 0; u < NU; u++) { const p = []; for (let l = 0; l < LP; l++) p.push({ tau: -Math.log(1 - rn()) * 0.15, nu: (rn() - 0.5) * 0.06, a: gauss(rn), b: gauss(rn) }); paths.push(p); }
    function gain(u, t, k) { let r = 0, i = 0; for (const p of paths[u]) { const ph = 2 * Math.PI * (p.nu * t - k * p.tau); r += p.a * Math.cos(ph) - p.b * Math.sin(ph); i += p.a * Math.sin(ph) + p.b * Math.cos(ph); } return (r * r + i * i) / (2 * LP); }
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      const cols = [[29, 78, 216], [194, 24, 91], [15, 157, 148]], colsD = [[124, 180, 255], [255, 123, 138], [61, 214, 198]], snr = Math.pow(10, st.snr / 10);
      const t0 = Math.floor(st.t), cw = R0.w / SHOW, ch = R0.h / NRB; let rb = 0, rr = 0, bestUsr = [0, 0, 0];
      for (let tt = 0; tt < NT; tt++) for (let k = 0; k < NRB; k++) {
        const g = [0, 1, 2].map(u => gain(u, t0 + tt, k)), ub = g.indexOf(Math.max(...g)), uf = k % 3;
        rb += Math.log2(1 + snr * g[ub]); rr += Math.log2(1 + snr * g[uf]); if (tt < SHOW) bestUsr[ub]++;
        if (tt < SHOW) {
          const u = st.sch === "best" ? ub : uf, q = Math.min(1, Math.max(0.12, (10 * Math.log10(g[u] + 1e-9) + 15) / 22)), c = (T.dark ? colsD : cols)[u];
          ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${q.toFixed(2)})`; ctx.fillRect(R0.x + tt * cw + 0.5, R0.y + (NRB - 1 - k) * ch + 0.5, cw - 1, ch - 1);
        }
      }
      ctx.strokeStyle = T.border; ctx.strokeRect(R0.x, R0.y, R0.w, R0.h);
      label(ctx, T, "time (slots) →", R0.x + R0.w / 2, R0.y + R0.h + 16, "center", T.fg, "11px Inter, sans-serif");
      ctx.save(); ctx.translate(R0.x - 14, R0.y + R0.h / 2); ctx.rotate(-Math.PI / 2); label(ctx, T, "frequency (resource blocks) →", 0, 0, "center", T.fg, "11px Inter, sans-serif"); ctx.restore();
      legend(ctx, T, R0.x, R0.y + R0.h + 34, [[`rgb(${(T.dark ? colsD : cols)[0].join(",")})`, "user 1"]]); legend(ctx, T, R0.x + 80, R0.y + R0.h + 34, [[`rgb(${(T.dark ? colsD : cols)[1].join(",")})`, "user 2"]]); legend(ctx, T, R0.x + 160, R0.y + R0.h + 34, [[`rgb(${(T.dark ? colsD : cols)[2].join(",")})`, "user 3 (brighter = better channel)"]]);
      title(ctx, T, "OFDMA grid, " + (st.sch === "best" ? "best-channel scheduling" : "fixed allocation"), R0.x, R0.y - 12);
      // NOMA rate region
      const g1 = 1, g2 = Math.pow(10, -st.gap / 10), P = snr, curve = [];
      for (let a = 0; a <= 1.0001; a += 0.005) curve.push([Math.log2(1 + a * P * g1), Math.log2(1 + (1 - a) * P * g2 / (a * P * g2 + 1))]);
      const r1m = Math.log2(1 + P * g1), r2m = Math.log2(1 + P * g2), xm = Math.ceil(r1m + 0.5), ymx = Math.max(1, Math.ceil(r2m * 1.3 * 2) / 2);
      ctx.fillStyle = T.panel; ctx.fillRect(R1.x, R1.y, R1.w, R1.h);
      axes(ctx, T, R1, 0, xm, 0, ymx, "near user rate (bit/s/Hz)", "far user rate", { nx: 4, ny: 4, fy: v => +v.toFixed(1), ylOff: 30 });
      plotLines(ctx, R1, curve.map(c => c[0]), [{ y: curve.map(c => c[1]), c: T.E, w: 2.2 }], 0, xm, 0, ymx);
      plotLines(ctx, R1, [0, r1m], [{ y: [r2m, 0], c: T.H, w: 1.8, dash: [5, 3] }], 0, xm, 0, ymx);
      const n1 = Math.log2(1 + st.a * P * g1), n2 = Math.log2(1 + (1 - st.a) * P * g2 / (st.a * P * g2 + 1)), om = n1 / r1m, o2 = (1 - om) * r2m;
      ctx.fillStyle = T.E; ctx.beginPath(); ctx.arc(mapX(R1, n1, 0, xm), mapY(R1, n2, 0, ymx), 5, 0, 7); ctx.fill();
      ctx.fillStyle = T.H; ctx.beginPath(); ctx.arc(mapX(R1, n1, 0, xm), mapY(R1, o2, 0, ymx), 4, 0, 7); ctx.fill();
      legend(ctx, T, R1.x + R1.w - 100, R1.y + 16, [[T.E, "NOMA (SIC)", "line"], [T.H, "OMA, time sharing", "line"]]);
      title(ctx, T, "Two users, one resource: rate region", R1.x, R1.y - 10);
      const gainPct = 100 * (rb / rr - 1);
      readout.innerHTML = `OFDMA over ${NT} slots × ${NRB} blocks: best-channel scheduling carries <b>${fmt(rb / (NT * NRB), "bit/s/Hz")}</b> per block on average, fixed allocation <b>${fmt(rr / (NT * NRB), "bit/s/Hz")}</b>: a <b>${gainPct.toFixed(0)} %</b> multi-user diversity gain (at the price of fairness and of channel feedback). ` +
        `NOMA with α = ${st.a.toFixed(2)}: near user <b>${fmt(n1, "bit/s/Hz")}</b> and far user <b>${fmt(n2, "bit/s/Hz")}</b>; time sharing giving the near user the same rate leaves the far user only <b>${fmt(o2, "bit/s/Hz")}</b>. ` +
        `The gap grows with the difference between the users (now ${st.gap} dB) and closes when they are equally strong.`;
    }
    runLoop(root, dt => { if (st.run) { const o = Math.floor(st.t); st.t += dt * 1.5; if (Math.floor(st.t) !== o) draw(); } });
    onTheme(draw); draw();
  }

  // ================================================================== Part 4 helpers: multi-user channels and linear precoders
  // H is M x K (column k = channel of user k), stored row-major: H[m*K + k]. User k receives h_k^H x.
  function chanIID(M, K, rn) {
    const Hr = new Float64Array(M * K), Hi = new Float64Array(M * K);
    for (let i = 0; i < M * K; i++) { Hr[i] = gauss(rn) / Math.SQRT2; Hi[i] = gauss(rn) / Math.SQRT2; }
    return [Hr, Hi];
  }
  function steer(M, u) { const r = new Float64Array(M), i = new Float64Array(M); for (let m = 0; m < M; m++) { r[m] = Math.cos(Math.PI * m * u); i[m] = Math.sin(Math.PI * m * u); } return [r, i]; }
  function chanLoS(M, K, angs, rn) {
    const Hr = new Float64Array(M * K), Hi = new Float64Array(M * K);
    for (let k = 0; k < K; k++) { const ph = 2 * Math.PI * rn(), u = Math.sin(angs[k]); for (let m = 0; m < M; m++) { const a = Math.PI * m * u + ph; Hr[m * K + k] = Math.cos(a); Hi[m * K + k] = Math.sin(a); } }
    return [Hr, Hi];
  }
  function chanGeo(M, K, L, rn) {      // L paths per user, random angles, CN(0,1/L) gains; returns also the angles
    const Hr = new Float64Array(M * K), Hi = new Float64Array(M * K), angs = [];
    for (let k = 0; k < K; k++) {
      const a = [];
      for (let l = 0; l < L; l++) {
        const th = (rn() - 0.5) * Math.PI * 0.9, u = Math.sin(th), gr = gauss(rn) / Math.sqrt(2 * L), gi = gauss(rn) / Math.sqrt(2 * L); a.push({ th, p: gr * gr + gi * gi });
        for (let m = 0; m < M; m++) { const c = Math.cos(Math.PI * m * u), s = Math.sin(Math.PI * m * u); Hr[m * K + k] += gr * c - gi * s; Hi[m * K + k] += gr * s + gi * c; }
      }
      a.sort((x, y) => y.p - x.p); angs.push(a);
    }
    return [Hr, Hi, angs];
  }
  // A^H B for A (M x P), B (M x Q), both row-major
  function cAhB(Ar, Ai, Br, Bi, M, P, Q) {
    const Cr = new Float64Array(P * Q), Ci = new Float64Array(P * Q);
    for (let p = 0; p < P; p++) for (let q = 0; q < Q; q++) {
      let sr = 0, si = 0;
      for (let m = 0; m < M; m++) { const ar = Ar[m * P + p], ai = -Ai[m * P + p], br = Br[m * Q + q], bi = Bi[m * Q + q]; sr += ar * br - ai * bi; si += ar * bi + ai * br; }
      Cr[p * Q + q] = sr; Ci[p * Q + q] = si;
    }
    return [Cr, Ci];
  }
  // A (M x P) times B (P x Q)
  function cAB(Ar, Ai, Br, Bi, M, P, Q) {
    const Cr = new Float64Array(M * Q), Ci = new Float64Array(M * Q);
    for (let m = 0; m < M; m++) for (let q = 0; q < Q; q++) {
      let sr = 0, si = 0;
      for (let p = 0; p < P; p++) { const ar = Ar[m * P + p], ai = Ai[m * P + p], br = Br[p * Q + q], bi = Bi[p * Q + q]; sr += ar * br - ai * bi; si += ar * bi + ai * br; }
      Cr[m * Q + q] = sr; Ci[m * Q + q] = si;
    }
    return [Cr, Ci];
  }
  // linear precoder W (M x K), normalised to ||W||_F = 1. type: mrt | zf | rzf | none. P: total SNR (linear)
  function precoder(Hr, Hi, M, K, type, P) {
    let Wr, Wi;
    if (type === "none") { Wr = new Float64Array(M * K); Wi = new Float64Array(M * K); for (let k = 0; k < Math.min(K, M); k++) Wr[k * K + k] = 1; }
    else if (type === "mrt") { Wr = Float64Array.from(Hr); Wi = Float64Array.from(Hi); }
    else {
      const [Gr, Gi] = cAhB(Hr, Hi, Hr, Hi, M, K, K);
      if (type === "rzf") for (let k = 0; k < K; k++) Gr[k * K + k] += K / P;
      const [Ir, Ii] = cinv(Gr, Gi, K);
      [Wr, Wi] = cAB(Hr, Hi, Ir, Ii, M, K, K);
    }
    let f = 0; for (let i = 0; i < M * K; i++) f += Wr[i] * Wr[i] + Wi[i] * Wi[i];
    f = 1 / Math.sqrt(f || 1); for (let i = 0; i < M * K; i++) { Wr[i] *= f; Wi[i] *= f; }
    return [Wr, Wi];
  }
  // downlink SINR of each user: P |h_k^H w_k|^2 / (P sum_{j!=k} |h_k^H w_j|^2 + 1)
  function dlSinr(Hr, Hi, Wr, Wi, M, K, P) {
    const [Cr, Ci] = cAhB(Hr, Hi, Wr, Wi, M, K, K), out = [];
    for (let k = 0; k < K; k++) { let s = 0, i = 0; for (let j = 0; j < K; j++) { const v = Cr[k * K + j] ** 2 + Ci[k * K + j] ** 2; if (j === k) s = v; else i += v; } out.push(P * s / (P * i + 1)); }
    return { sinr: out, C: [Cr, Ci] };
  }
  const UCOL = T => [T.E, T.H, T.acc, T.amber, T.violet, T.E, T.H, T.acc];

  // ================================================================== C30. TDD, reciprocity and the coherence block
  function tddDemo(root) {
    const W = 760, H = 430, FC = 3.5e9;
    const st = { v: 60, lds: Math.log10(300e-9), K: 10, dl: 0.5 };
    const s0 = sl("User speed", 1, 300, 1, st.v, v => v + " km/h", v => { st.v = v; upd(); });
    const s1 = sl("Delay spread στ", -8, -5.5, 0.01, st.lds, v => fmtT(Math.pow(10, v)), v => { st.lds = v; upd(); });
    const s2 = sl("Users K (= pilot length)", 1, 64, 1, st.K, v => v, v => { st.K = v; upd(); });
    const s3 = sl("Downlink share of data", 0, 1, 0.05, st.dl, v => (100 * v).toFixed(0) + " %", v => { st.dl = v; upd(); });
    const upd = throttled(draw);
    const { ctx, readout } = setup(root, W, H, [s0.row, s1.row, s2.row, s3.row],
      "Top: one coherence block, the τc = Bc·Tc channel uses (at 3.5 GHz) over which the channel stays constant, drawn to scale. Each user sends one orthogonal uplink pilot (amber); the base station estimates all M·K channel coefficients from them and, by reciprocity, uses the same estimates to precode the downlink. Bottom: the sum spectral efficiency of a 100-antenna base station at 0 dB SNR per antenna against the number of users, including the pilot overhead.");
    const R0 = { x: 40, y: 50, w: 680, h: 60 }, R1 = { x: 70, y: 200, w: 420, h: 170 };
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      const fD = st.v / 3.6 * FC / C0, Tc = 0.423 / fD, ds = Math.pow(10, st.lds), Bc = 1 / (5 * ds), tc = Math.max(1, Math.floor(Bc * Tc));
      const K = Math.min(st.K, tc), dat = tc - K, nd = Math.round(dat * st.dl), nu = dat - nd;
      const seg = [[K, T.amber, "pilots"], [nu, T.E, "uplink data"], [nd, T.acc, "downlink data"]];
      let x = R0.x;
      seg.forEach(([n, c, t]) => { const w = n / tc * R0.w; ctx.fillStyle = c; ctx.globalAlpha = 0.85; ctx.fillRect(x, R0.y, w, R0.h); ctx.globalAlpha = 1; if (w > 70) label(ctx, T, t + " (" + n + ")", x + w / 2, R0.y + R0.h / 2 + 4, "center", "#fff", "600 11px Inter, sans-serif"); x += w; });
      ctx.strokeStyle = T.border; ctx.strokeRect(R0.x, R0.y, R0.w, R0.h);
      title(ctx, T, "One coherence block: τc = Bc · Tc = " + fmt(Bc / 1e3, "kHz") + " × " + fmtT(Tc) + " ≈ " + tc + " channel uses", R0.x, R0.y - 14);
      label(ctx, T, "pilot overhead " + (100 * K / tc).toFixed(K / tc < 0.01 ? 2 : 1) + " %", R0.x, R0.y + R0.h + 18, "left", T.amber);
      label(ctx, T, "an FDD system would need ≥ M = 100 downlink pilots plus feedback per block" + (100 > tc ? ": more than the whole block!" : ""), R0.x + R0.w, R0.y + R0.h + 18, "right", T.muted);
      // SE vs K
      const Mn = 100, rho = 1, Kmax = Math.min(64, Math.max(4, Math.floor(tc * 0.95))), ks = [], se = [];
      let best = 0, bk = 1;
      for (let k = 1; k <= Kmax; k++) { const v = (1 - k / tc) * k * Math.log2(1 + rho * Math.max(Mn - k, 0) / k); ks.push(k); se.push(v); if (v > best) { best = v; bk = k; } }
      const ym = Math.ceil(best * 1.15 / 10) * 10 || 10;
      ctx.fillStyle = T.panel; ctx.fillRect(R1.x, R1.y, R1.w, R1.h);
      axes(ctx, T, R1, 1, Kmax, 0, ym, "users K", "sum SE (bit/s/Hz)", { nx: 6, ny: 4, fy: v => v, ylOff: 36 });
      plotLines(ctx, R1, ks, [{ y: se, c: T.E, w: 2.2 }], 1, Kmax, 0, ym);
      const kk = Math.min(st.K, Kmax), cur = (1 - kk / tc) * kk * Math.log2(1 + rho * Math.max(Mn - kk, 0) / kk);
      ctx.fillStyle = T.H; ctx.beginPath(); ctx.arc(mapX(R1, kk, 1, Kmax), mapY(R1, cur, 0, ym), 5, 0, 7); ctx.fill();
      vline(ctx, R1, mapX(R1, bk, 1, Kmax), T.acc, [4, 3], 1.2); label(ctx, T, "best K = " + bk, mapX(R1, bk, 1, Kmax) + 4, R1.y + 14, "left", T.acc);
      title(ctx, T, "Sum SE with M = 100, zero-forcing, pilot overhead included", R1.x, R1.y - 10);
      let ly = R1.y + 10; const lx = R1.x + R1.w + 40;
      [["f_D = " + fmtHz(fD) + ",  Tc ≈ " + fmtT(Tc), T.fg], ["στ = " + fmtT(ds) + ",  Bc ≈ " + fmtHz(Bc), T.fg], ["τc ≈ " + tc + " channel uses", T.fg], ["", T.fg], ["SE at K = " + kk + ": " + fmt(cur, "bit/s/Hz"), T.H], ["peak: " + fmt(best, "bit/s/Hz") + " at K = " + bk, T.acc]].forEach(([t, c]) => { label(ctx, T, t, lx, ly, "left", c, "11.5px Inter, sans-serif"); ly += 19; });
      readout.innerHTML = `The channel stays put for about <b>${tc}</b> channel uses. ${K} orthogonal pilots cost <b>${(100 * K / tc).toFixed(1)} %</b> of the block, whatever the number of base-station antennas, because each user sends one pilot that all antennas hear at once. ` +
        `More users share the array (rate grows) but eat more of the block in pilots; the trade-off peaks at <b>K = ${bk}</b> here. Faster users or longer echoes shrink the block and push the best K down.`;
    }
    onTheme(draw); draw();
  }

  // ================================================================== C31. multi-user MIMO signal flow: bits → symbols → precoder → antennas → users
  function muFlowDemo(root) {
    const W = 760, H = 560;
    const st = { K: 3, M: 8, mod: "qpsk", pre: "zf", snr: 20, seed: 1, n: 0, run: true, hist: [] };
    const s0 = sl("Users K", 2, 4, 1, st.K, v => v, v => { st.K = v; reset(); });
    const s1 = sl("Base-station antennas M", 4, 16, 1, st.M, v => v, v => { st.M = v; reset(); });
    const s2 = selectCtrl("Precoder", [["none", "none: one antenna per user"], ["mrt", "maximum-ratio (MRT)"], ["zf", "zero-forcing (ZF)"]], v => { st.pre = v; reset(); }); s2.sel.value = st.pre;
    const s3 = selectCtrl("Modulation", [["qpsk", "QPSK"], ["qam16", "16-QAM"]], v => { st.mod = v; reset(); });
    const s4 = sl("SNR (total transmit power / noise)", 0, 30, 1, st.snr, v => v + " dB", v => { st.snr = v; reset(); });
    const b0 = button("Pause", () => { st.run = !st.run; b0.textContent = st.run ? "Pause" : "Play"; });
    const b1 = button("Step", () => { step(); draw(); });
    const b2 = button("New channel", () => { st.seed++; reset(); });
    const { ctx, readout } = setup(root, W, H, [s0.row, s1.row, s2.row, s3.row, s4.row, b0, b1, b2],
      "One symbol time of a multi-user downlink, left to right. Each user's bits become one QAM symbol s_k. The precoder W (M × K) gives each antenna m a weighted sum x_m = Σ_k w_mk s_k: every antenna carries a piece of every user's symbol (the coloured arrows, tip to tail). The channel mixes all antennas again at each user, and with the right weights each user receives only its own symbol. Right: what each user has received over the last symbols, scaled by its effective gain.");
    let G = null;
    function reset() {
      const rn = rng(st.seed * 7717 + st.M * 31 + st.K), [Hr, Hi] = chanIID(st.M, st.K, rn), P = Math.pow(10, st.snr / 10);
      const [Wr, Wi] = precoder(Hr, Hi, st.M, st.K, st.pre, P), d = dlSinr(Hr, Hi, Wr, Wi, st.M, st.K, P);
      G = { Hr, Hi, Wr, Wi, P, C: d.C, sinr: d.sinr, C0: constel(st.mod), rn: rng(st.seed * 3 + 1), err: new Array(st.K).fill(0), tot: 0 };
      st.hist = []; step(); draw();
    }
    function step() {
      const K = st.K, M = st.M, C = G.C0, rn = G.rn, s = [], xs = [];
      for (let k = 0; k < K; k++) s.push(Math.floor(rn() * C.M));
      const xr = new Float64Array(M), xi = new Float64Array(M);
      for (let m = 0; m < M; m++) for (let k = 0; k < K; k++) { const w0 = G.Wr[m * K + k], w1 = G.Wi[m * K + k], p = C.pts[s[k]]; xr[m] += w0 * p[0] - w1 * p[1]; xi[m] += w0 * p[1] + w1 * p[0]; }
      const sq = Math.sqrt(G.P), y = [];
      for (let k = 0; k < K; k++) {
        let yr = 0, yi = 0; for (let m = 0; m < M; m++) { const hr = G.Hr[m * K + k], hi = -G.Hi[m * K + k]; yr += hr * xr[m] - hi * xi[m]; yi += hr * xi[m] + hi * xr[m]; }
        yr = sq * yr + gauss(rn) / Math.SQRT2; yi = sq * yi + gauss(rn) / Math.SQRT2;
        const gr = sq * G.C[0][k * K + k], gi = sq * G.C[1][k * K + k], gd = gr * gr + gi * gi || 1e-12, zr = (yr * gr + yi * gi) / gd, zi = (yi * gr - yr * gi) / gd;
        y.push([zr, zi]); if (nearest(C, zr, zi) !== s[k]) G.err[k]++;
      }
      G.tot++; G.s = s; G.x = [xr, xi]; G.y = y;
      st.hist.push({ s, y }); if (st.hist.length > 60) st.hist.shift();
      st.n++;
    }
    function draw() {
      if (!G) return;
      const T = theme(); frame(ctx, T, W, H);
      const K = st.K, M = st.M, C = G.C0, cols = UCOL(T), bpsym = Math.log2(C.M), top = 44, hU = (H - top - 20) / K, hA = (H - top - 20) / M;
      const col = [[20, "bits"], [92, "symbol s_k"], [196, "precoder W"], [318, "antenna signals x_m"], [600, "received by user k"]];
      col.forEach(([x, t]) => label(ctx, T, t, x, 22, "left", T.fg, "600 11.5px Inter, sans-serif"));
      // bits and symbols per user
      for (let k = 0; k < K; k++) {
        const yc = top + hU * (k + 0.5), b = C.lab[G.s[k]];
        label(ctx, T, "user " + (k + 1), 20, yc - 18, "left", cols[k], "600 11px Inter, sans-serif");
        label(ctx, T, b, 20, yc + 4, "left", cols[k], "600 15px ui-monospace, monospace");
        const R = { x: 92, y: yc - 30, w: 60, h: 60 }, S = mk2(ctx, R, -1.6, 1.6, -1.6, 1.6);
        ctx.strokeStyle = T.border; ctx.strokeRect(R.x, R.y, R.w, R.h);
        C.pts.forEach(p => { ctx.fillStyle = T.line; ctx.beginPath(); ctx.arc(S.sx(p[0]), S.sy(p[1]), 1.6, 0, 7); ctx.fill(); });
        const p = C.pts[G.s[k]]; ctx.fillStyle = cols[k]; ctx.beginPath(); ctx.arc(S.sx(p[0]), S.sy(p[1]), 4.5, 0, 7); ctx.fill();
        arrow(ctx, 158, yc, 188, yc, T.line, 1.2);
      }
      // precoder matrix
      let wm = 0; for (let i = 0; i < M * K; i++) wm = Math.max(wm, Math.hypot(G.Wr[i], G.Wi[i]));
      const cw = Math.min(22, 100 / K), ch = (H - top - 20) / M * 0.9, mx = 196;
      for (let m = 0; m < M; m++) for (let k = 0; k < K; k++) {
        const v = Math.hypot(G.Wr[m * K + k], G.Wi[m * K + k]) / (wm || 1), c = parula(v), x0 = mx + k * cw, y0 = top + hA * m + (hA - ch) / 2;
        ctx.fillStyle = `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`; ctx.fillRect(x0, y0, cw - 1, ch);
        if (v > 0.05) { const a = Math.atan2(G.Wi[m * K + k], G.Wr[m * K + k]), r = Math.min(cw, ch) * 0.38; ctx.strokeStyle = v > 0.6 ? "#222" : "#fff"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x0 + cw / 2, y0 + ch / 2); ctx.lineTo(x0 + cw / 2 + r * Math.cos(a), y0 + ch / 2 - r * Math.sin(a)); ctx.stroke(); }
      }
      for (let k = 0; k < K; k++) label(ctx, T, "" + (k + 1), mx + k * cw + cw / 2, top - 4, "center", cols[k], "600 10px Inter, sans-serif");
      label(ctx, T, "|w_mk|, arrow = phase", mx, H - 6, "left", T.muted, "10px Inter, sans-serif");
      // antennas: phasor sums
      const ax = 318, aw = 240;
      let xm = 0; for (let m = 0; m < M; m++) { let s = 0; for (let k = 0; k < K; k++) { const p = C.pts[G.s[k]]; s += Math.hypot(G.Wr[m * K + k], G.Wi[m * K + k]) * Math.hypot(p[0], p[1]); } xm = Math.max(xm, s); }
      const sc = Math.min(hA * 0.48, 105) / (xm || 1);
      for (let m = 0; m < M; m++) {
        const yc = top + hA * (m + 0.5), ox = ax + 135;
        label(ctx, T, "ant " + (m + 1), ax, yc + 4, "left", T.muted, "10px Inter, sans-serif");
        let cx = 0, cy = 0;
        for (let k = 0; k < K; k++) {
          const w0 = G.Wr[m * K + k], w1 = G.Wi[m * K + k], p = C.pts[G.s[k]], dx = (w0 * p[0] - w1 * p[1]) * sc, dy = (w0 * p[1] + w1 * p[0]) * sc;
          if (Math.hypot(dx, dy) > 0.8) { ctx.strokeStyle = cols[k]; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(ox + cx, yc - cy); ctx.lineTo(ox + cx + dx, yc - cy - dy); ctx.stroke(); }
          cx += dx; cy += dy;
        }
        ctx.fillStyle = T.fg; ctx.beginPath(); ctx.arc(ox + cx, yc - cy, 2.6, 0, 7); ctx.fill();
        ctx.strokeStyle = T.line; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(ox - 4, yc); ctx.lineTo(ox + 4, yc); ctx.moveTo(ox, yc - 4); ctx.lineTo(ox, yc + 4); ctx.stroke();
        // antenna glyph
        const gx = ax + aw + 4; ctx.strokeStyle = T.fg; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(gx, yc + 6); ctx.lineTo(gx, yc - 4); ctx.moveTo(gx - 5, yc - 9); ctx.lineTo(gx, yc - 4); ctx.lineTo(gx + 5, yc - 9); ctx.stroke();
      }
      // channel lines
      ctx.globalAlpha = 0.18; ctx.strokeStyle = T.line; ctx.lineWidth = 1;
      for (let m = 0; m < M; m++) for (let k = 0; k < K; k++) { ctx.beginPath(); ctx.moveTo(ax + aw + 10, top + hA * (m + 0.5)); ctx.lineTo(592, top + hU * (k + 0.5)); ctx.stroke(); }
      ctx.globalAlpha = 1; label(ctx, T, "channel H", 574, H - 6, "center", T.muted, "10px Inter, sans-serif");
      // users: received constellations
      for (let k = 0; k < K; k++) {
        const yc = top + hU * (k + 0.5), sz = Math.min(hU - 30, 86), R = { x: 588, y: yc - sz / 2, w: sz, h: sz }, S = mk2(ctx, R, -1.7, 1.7, -1.7, 1.7);
        ctx.fillStyle = T.panel; ctx.fillRect(R.x, R.y, R.w, R.h); ctx.strokeStyle = T.border; ctx.strokeRect(R.x, R.y, R.w, R.h);
        C.pts.forEach(p => { ctx.fillStyle = T.line; ctx.beginPath(); ctx.arc(S.sx(p[0]), S.sy(p[1]), 1.6, 0, 7); ctx.fill(); });
        st.hist.forEach((h, i) => { const z = h.y[k]; ctx.globalAlpha = 0.15 + 0.6 * i / st.hist.length; ctx.fillStyle = cols[k]; ctx.beginPath(); ctx.arc(S.sx(Math.max(-1.7, Math.min(1.7, z[0]))), S.sy(Math.max(-1.7, Math.min(1.7, z[1]))), 2, 0, 7); ctx.fill(); });
        ctx.globalAlpha = 1;
        const z = G.y[k]; ctx.strokeStyle = T.fg; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(S.sx(Math.max(-1.7, Math.min(1.7, z[0]))), S.sy(Math.max(-1.7, Math.min(1.7, z[1]))), 5, 0, 7); ctx.stroke();
        label(ctx, T, "SINR " + fmt(10 * Math.log10(G.sinr[k] + 1e-12), "dB"), R.x + R.w + 6, yc - 4, "left", cols[k], "600 10.5px Inter, sans-serif");
        label(ctx, T, "errors " + G.err[k] + "/" + G.tot, R.x + R.w + 6, yc + 11, "left", T.muted, "10px Inter, sans-serif");
      }
      const mean = G.sinr.reduce((a, b) => a + b, 0) / K;
      readout.innerHTML = `${K} users, ${M} antennas, ${st.pre === "none" ? "no precoding" : st.pre === "mrt" ? "maximum-ratio precoding" : "zero-forcing precoding"}. Each antenna sends x_m = Σ_k w_mk·s_k, a mixture of all ${K} users' symbols. ` +
        (st.pre === "none" ? `Without precoding each antenna carries one user, but every user hears every antenna: the others' symbols land on top as interference (SINR ≈ ${fmt(10 * Math.log10(mean), "dB")}).` :
          st.pre === "mrt" ? `MRT points each user's symbol at that user's channel; the array gain grows with M but leftover interference remains (average SINR ${fmt(10 * Math.log10(mean), "dB")}).` :
          `ZF picks weights so that the mixtures cancel at every other user: each user sees only its own symbol plus noise (average SINR ${fmt(10 * Math.log10(mean), "dB")}).`) +
        ` Bits per user per symbol: ${bpsym}; the whole array carries ${K * bpsym} bits in one channel use.`;
    }
    let acc = 0;
    runLoop(root, dt => { if (!st.run || !G) return; acc += dt; if (acc > 0.9) { acc = 0; step(); draw(); } });
    onTheme(draw); reset();
  }

  // ================================================================== C32. channel hardening
  function lnGammaCdf(M, x) {          // P(X < x) for X ~ Gamma(M, 1/M) (mean 1): 1 - e^{-Mx} sum_{n<M} (Mx)^n/n!
    const a = M * x; if (a <= 0) return 0; let lt = -a, s = 0;
    for (let n = 0; n < M; n++) { if (n > 0) lt += Math.log(a) - Math.log(n); s += Math.exp(lt); }
    return Math.max(0, 1 - s);
  }
  function hardenDemo(root) {
    const W = 760, H = 450, NB = 120;
    const st = { lm: 6, seed: 1, t: 0, run: true };
    const s0 = sl("Base-station antennas M", 0, 8, 1, st.lm, v => Math.pow(2, v), v => { st.lm = v; regen(); });
    const b0 = button("New draws", () => { st.seed++; regen(); });
    const b1 = button("Pause", () => { st.run = !st.run; b1.textContent = st.run ? "Pause" : "Play"; });
    const { ctx, readout } = setup(root, W, H, [s0.row, b0, b1],
      "Top: the effective channel gain ‖h‖²/M after maximum-ratio combining, one bar per coherence block, for a single antenna (grey) and for M antennas (blue), with independent Rayleigh fading on every antenna. Bottom left: its distribution over 20 000 blocks. Bottom right: the standard deviation of the gain against M; it falls as 1/√M.");
    const R0 = { x: 56, y: 30, w: 676, h: 160 }, R1 = { x: 56, y: 262, w: 330, h: 140 }, R2 = { x: 470, y: 262, w: 262, h: 140 };
    let P = null;
    function draw1(M, rn) { let s = 0; for (let m = 0; m < M; m++) { const a = gauss(rn), b = gauss(rn); s += (a * a + b * b) / 2; } return s / M; }
    function regen() {
      const M = Math.pow(2, st.lm), rn = rng(st.seed * 97 + M), seq1 = [], seqM = [], NH = 60, hist = new Float64Array(NH); let n = 0, lo = 0;
      for (let i = 0; i < 400; i++) { seq1.push(draw1(1, rn)); seqM.push(draw1(M, rn)); }
      const r2 = rng(st.seed * 13 + 5), N = M > 64 ? 6000 : 20000;
      for (let i = 0; i < N; i++) { const g = draw1(M, r2), b = Math.floor(g / 3 * NH); if (b < NH) hist[b]++; n++; if (g < 0.5) lo++; }
      for (let b = 0; b < NH; b++) hist[b] /= n * (3 / NH);
      P = { M, seq1, seqM, hist, NH, lo: lo / n };
      draw();
    }
    function draw() {
      if (!P) return;
      const T = theme(); frame(ctx, T, W, H);
      const off = Math.floor(st.t) % 280, bw = R0.w / NB;
      ctx.fillStyle = T.panel; ctx.fillRect(R0.x, R0.y, R0.w, R0.h);
      axes(ctx, T, R0, 0, NB, 0, 4, "coherence block", "‖h‖² / M", { nx: 6, ny: 4, fy: v => v, ylOff: 34 });
      for (let i = 0; i < NB; i++) {
        const g1 = P.seq1[off + i], gM = P.seqM[off + i], x = R0.x + i * bw;
        ctx.fillStyle = T.dark ? "rgba(230,237,243,.22)" : "rgba(31,41,51,.18)"; const y1 = mapY(R0, Math.min(4, g1), 0, 4); ctx.fillRect(x + 0.5, y1, bw - 1, R0.y + R0.h - y1);
        ctx.fillStyle = T.E; const yM = mapY(R0, Math.min(4, gM), 0, 4); ctx.fillRect(x + bw * 0.25, yM, bw * 0.5, R0.y + R0.h - yM);
      }
      hline(ctx, R0, mapY(R0, 1, 0, 4), T.H, [4, 3], 1.2); label(ctx, T, "mean = 1", R0.x + R0.w - 4, mapY(R0, 1, 0, 4) - 4, "right", T.H);
      legend(ctx, T, R0.x + 10, R0.y + 14, [[T.line, "M = 1"]]); legend(ctx, T, R0.x + 80, R0.y + 14, [[T.E, "M = " + P.M]]);
      title(ctx, T, "Effective gain, block after block", R0.x, R0.y - 10);
      // histogram vs Gamma
      let ym = 0; for (let b = 0; b < P.NH; b++) ym = Math.max(ym, P.hist[b]);
      const xs = [], pd = []; for (let i = 1; i <= 300; i++) { const x = 3 * i / 300, M = P.M; const l = M * Math.log(M) + (M - 1) * Math.log(x) - M * x - lgamma(M); xs.push(x); pd.push(Math.exp(l)); ym = Math.max(ym, Math.exp(l)); }
      ym = Math.min(ym * 1.1, 12);
      ctx.fillStyle = T.panel; ctx.fillRect(R1.x, R1.y, R1.w, R1.h);
      axes(ctx, T, R1, 0, 3, 0, ym, "‖h‖² / M", "density", { ny: 3, fy: v => +v.toFixed(1), ylOff: 30 });
      ctx.fillStyle = T.dark ? "rgba(124,180,255,.45)" : "rgba(29,78,216,.32)";
      for (let b = 0; b < P.NH; b++) { const x0 = mapX(R1, b * 3 / P.NH, 0, 3), x1 = mapX(R1, (b + 1) * 3 / P.NH, 0, 3), y = mapY(R1, Math.min(ym, P.hist[b]), 0, ym); ctx.fillRect(x0 + 0.5, y, x1 - x0 - 1, R1.y + R1.h - y); }
      plotLines(ctx, R1, xs, [{ y: pd.map(v => Math.min(v, ym)), c: T.H, w: 2 }], 0, 3, 0, ym);
      title(ctx, T, "Distribution (red: Gamma(M, 1/M))", R1.x, R1.y - 10);
      // std vs M
      ctx.fillStyle = T.panel; ctx.fillRect(R2.x, R2.y, R2.w, R2.h);
      axes(ctx, T, R2, 0, 8, -1.3, 0.1, "M (log₂)", "std of gain", { nx: 8, ny: 2, fx: v => Math.pow(2, v), fy: v => logFmt(v), ylOff: 34 });
      const lx = [], ly = []; for (let v = 0; v <= 8; v += 0.1) { lx.push(v); ly.push(-0.5 * v * Math.LN2 / Math.LN10); }
      plotLines(ctx, R2, lx, [{ y: ly, c: T.E, w: 2 }], 0, 8, -1.3, 0.1);
      ctx.fillStyle = T.H; ctx.beginPath(); ctx.arc(mapX(R2, st.lm, 0, 8), mapY(R2, -0.5 * st.lm * Math.LN2 / Math.LN10, -1.3, 0.1), 5, 0, 7); ctx.fill();
      title(ctx, T, "Hardening: std = 1/√M", R2.x, R2.y - 10);
      const th = lnGammaCdf(P.M, 0.5);
      readout.innerHTML = `With M = ${P.M}, the gain fluctuates with standard deviation <b>${fmt(1 / Math.sqrt(P.M))}</b> around its mean (1 antenna: 1). It falls below half its mean (−3 dB) in <b>${P.lo === 0 ? "none" : (100 * P.lo).toFixed(P.lo < 0.01 ? 3 : 1) + " %"}</b> of the simulated blocks (theory ${(100 * th).toPrecision(2)} %), against 39 % for one antenna. ` +
        (P.M >= 32 ? `The channel has <b>hardened</b>: the user can decode with the average gain, without estimating its own downlink channel.` : `Add antennas to watch the bars settle on the mean line.`);
    }
    function lgamma(n) { let s = 0; for (let i = 2; i < n; i++) s += Math.log(i); return s; }
    runLoop(root, dt => { if (st.run && P) { st.t += dt * 6; draw(); } });
    onTheme(draw); regen();
  }

  // ================================================================== C33. favorable propagation
  function favDemo(root) {
    const W = 760, H = 430;
    const st = { lm: 6, sep: 10, a1: 0 };
    const s0 = sl("Base-station antennas M", 1, 9, 1, st.lm, v => Math.pow(2, v), v => { st.lm = v; upd(); });
    const s1 = sl("Angle between the two users", 0, 40, 0.25, st.sep, v => v + "°", v => { st.sep = v; upd(); });
    const s2 = sl("Direction of user 1", -60, 60, 1, st.a1, v => v + "°", v => { st.a1 = v; upd(); });
    const upd = throttled(draw);
    const { ctx, readout } = setup(root, W, H, [s0.row, s1.row, s2.row],
      "Two users, one half-wavelength array. Left: how similar their channel vectors are, |h₁ᴴh₂|² / (‖h₁‖²‖h₂‖²), against the number of antennas: 1 means identical directions, 0 means orthogonal (favorable propagation). Blue: rich scattering (i.i.d. Rayleigh, average). Red: line of sight at the chosen angles. Right: the beam that maximum-ratio precoding points at user 1, with user 2 marked.");
    const R0 = { x: 60, y: 30, w: 320, h: 320 }, R1 = { x: 450, y: 30, w: 282, h: 320 };
    const corr = (M, du) => { const x = Math.PI * du / 2; const d = M * Math.sin(x); return Math.abs(d) < 1e-12 ? 1 : Math.pow(Math.sin(M * x) / d, 2); };
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      const M = Math.pow(2, st.lm), t1 = st.a1 * Math.PI / 180, t2 = (st.a1 + st.sep) * Math.PI / 180, du = Math.sin(t2) - Math.sin(t1);
      ctx.fillStyle = T.panel; ctx.fillRect(R0.x, R0.y, R0.w, R0.h);
      axes(ctx, T, R0, 0, 9, -3, 0, "antennas M (log₂)", "normalised correlation", { nx: 9, ny: 3, fx: v => Math.pow(2, v), fy: logFmt, ylOff: 38 });
      const xs = [], iid = [], los = []; for (let v = 0; v <= 9.001; v += 0.02) { const m = Math.max(1, Math.round(Math.pow(2, v))); xs.push(v); iid.push(Math.log10(1 / m)); los.push(Math.log10(Math.max(1e-3, corr(m, du)))); }
      plotLines(ctx, R0, xs, [{ y: iid, c: T.E, w: 2 }, { y: los, c: T.H, w: 1.8 }], 0, 9, -3, 0);
      const cv = corr(M, du);
      ctx.fillStyle = T.H; ctx.beginPath(); ctx.arc(mapX(R0, st.lm, 0, 9), mapY(R0, Math.log10(Math.max(1e-3, cv)), -3, 0), 5, 0, 7); ctx.fill();
      legend(ctx, T, R0.x + R0.w - 150, R0.y + 16, [[T.E, "rich scattering: 1/M", "line"], [T.H, "line of sight", "line"]]);
      title(ctx, T, "Are the two channels orthogonal?", R0.x, R0.y - 10);
      // beam pattern (polar half-plane)
      const cx = R1.x + R1.w / 2, cy = R1.y + R1.h - 30, rad = R1.w / 2 - 10;
      ctx.fillStyle = T.panel; ctx.fillRect(R1.x, R1.y, R1.w, R1.h);
      [0.25, 0.5, 0.75, 1].forEach(r => { ctx.strokeStyle = T.line; ctx.globalAlpha = 0.4; ctx.beginPath(); ctx.arc(cx, cy, rad * r, Math.PI, 2 * Math.PI); ctx.stroke(); ctx.globalAlpha = 1; });
      ctx.beginPath();
      for (let i = 0; i <= 720; i++) { const th = -Math.PI / 2 + Math.PI * i / 720, g = corr(M, Math.sin(th) - Math.sin(t1)), r = rad * Math.max(0, 1 + 10 * Math.log10(g + 1e-6) / 30), x = cx + r * Math.sin(th), y = cy - r * Math.cos(th); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.closePath(); ctx.fillStyle = T.dark ? "rgba(124,180,255,.3)" : "rgba(29,78,216,.2)"; ctx.fill(); ctx.strokeStyle = T.E; ctx.lineWidth = 1.6; ctx.stroke();
      [[t1, T.E, "user 1"], [t2, T.H, "user 2"]].forEach(([th, c, t]) => { const x = cx + (rad + 4) * Math.sin(th), y = cy - (rad + 4) * Math.cos(th); ctx.strokeStyle = c; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x, y); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill(); label(ctx, T, t, x, y - 9, "center", c, "600 10.5px Inter, sans-serif"); });
      ctx.fillStyle = T.fg; ctx.fillRect(cx - 30, cy, 60, 4);
      title(ctx, T, "Beam towards user 1 (30 dB scale)", R1.x, R1.y - 10);
      const bw = 4 / M * 180 / Math.PI / Math.max(0.2, Math.cos(t1));
      readout.innerHTML = `With M = ${M}, user 2 receives <b>${fmt(10 * Math.log10(cv + 1e-9), "dB")}</b> of the power aimed at user 1 (line of sight); in rich scattering the average is ${fmt(-10 * Math.log10(M), "dB")}. ` +
        `The main beam is about ${fmt(bw, "°")} wide (null to null ≈ 4/M in sin θ). ` +
        (st.sep < bw / 2 ? `The users are inside one beam: their channels are nearly parallel and no linear precoder can separate them cheaply.` : `The users are separated by more than the beamwidth, so their channels are nearly orthogonal: <b>favorable propagation</b>, and simple maximum-ratio precoding already avoids most interference.`);
    }
    onTheme(draw); draw();
  }

  // ================================================================== C34. linear precoders: MRT, ZF, RZF
  function precodeDemo(root) {
    const W = 760, H = 440, SN = [-10, -5, 0, 5, 10, 15, 20, 25, 30];
    const st = { lm: 5, K: 8, snr: 10, ch: "iid", sel: "zf", seed: 1 };
    const s0 = sl("Base-station antennas M", 2, 7, 1, st.lm, v => Math.pow(2, v), v => { st.lm = v; upd(); });
    const s1 = sl("Users K", 1, 16, 1, st.K, v => v, v => { st.K = v; upd(); });
    const s2 = sl("SNR (total power / noise)", -10, 30, 1, st.snr, v => v + " dB", v => { st.snr = v; upd(); });
    const s3 = selectCtrl("Channel", [["iid", "rich scattering (i.i.d.)"], ["los", "line of sight, random directions"]], v => { st.ch = v; upd(); });
    const s4 = selectCtrl("Show interference map for", [["mrt", "MRT"], ["zf", "ZF"], ["rzf", "RZF"]], v => { st.sel = v; upd(); }); s4.sel.value = st.sel;
    const b0 = button("New users", () => { st.seed++; upd(); });
    const upd = throttled(draw);
    const { ctx, readout } = setup(root, W, H, [s0.row, s1.row, s2.row, s3.row, s4.row, b0],
      "Left: downlink sum spectral efficiency against SNR for maximum-ratio (MRT), zero-forcing (ZF) and regularised zero-forcing (RZF) precoding, averaged over 20 drops of the users. Right: for one drop, the power that the beam meant for user j (column) delivers to user k (row). The diagonal is wanted signal, everything else is interference.");
    const R0 = { x: 60, y: 30, w: 360, h: 330 }, R1 = { x: 500, y: 40, w: 230, h: 230 };
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      const M = Math.pow(2, st.lm), K = st.K, ND = M >= 64 ? 10 : 20, rn = rng(st.seed * 101 + M * 7 + K), zfOK = K <= M;
      const res = { mrt: SN.map(() => 0), zf: SN.map(() => 0), rzf: SN.map(() => 0) }, cur = { mrt: 0, zf: 0, rzf: 0 }; let first = null;
      for (let d = 0; d < ND; d++) {
        const angs = []; for (let k = 0; k < K; k++) angs.push((rn() - 0.5) * Math.PI * 0.85);
        const [Hr, Hi] = st.ch === "iid" ? chanIID(M, K, rn) : chanLoS(M, K, angs, rn);
        const Pc = Math.pow(10, st.snr / 10);
        ["mrt", "zf", "rzf"].forEach(t => {
          if (t === "zf" && !zfOK) return;
          const sum = P => { const [Wr, Wi] = precoder(Hr, Hi, M, K, t, P), r = dlSinr(Hr, Hi, Wr, Wi, M, K, P); if (d === 0 && t === st.sel && P === Pc) first = r.C; return r.sinr.reduce((a, s) => a + Math.log2(1 + s), 0); };
          if (t === "rzf") SN.forEach((s, i) => { res.rzf[i] += sum(Math.pow(10, s / 10)) / ND; });
          else { const [Wr, Wi] = precoder(Hr, Hi, M, K, t, 1), r0 = dlSinr(Hr, Hi, Wr, Wi, M, K, 1); SN.forEach((s, i) => { const P = Math.pow(10, s / 10); res[t][i] += r0.sinr.reduce((a, q, k) => { const C = r0.C; let sg = 0, it = 0; for (let j = 0; j < K; j++) { const v = C[0][k * K + j] ** 2 + C[1][k * K + j] ** 2; j === k ? sg = v : it += v; } return a + Math.log2(1 + P * sg / (P * it + 1)); }, 0) / ND; }); }
          cur[t] += sum(Pc) / ND;
        });
      }
      const ym = Math.max(5, Math.ceil(Math.max(...res.rzf, ...res.zf, ...res.mrt, cur.rzf) / 10) * 10);
      ctx.fillStyle = T.panel; ctx.fillRect(R0.x, R0.y, R0.w, R0.h);
      axes(ctx, T, R0, -10, 30, 0, ym, "SNR (dB)", "sum SE (bit/s/Hz)", { ny: 5, fy: v => v, ylOff: 36 });
      const series = [{ y: res.mrt, c: T.amber, w: 2 }, { y: res.rzf, c: T.E, w: 2.4 }]; if (zfOK) series.push({ y: res.zf, c: T.H, w: 2, dash: [6, 3] });
      plotLines(ctx, R0, SN, series, -10, 30, 0, ym);
      vline(ctx, R0, mapX(R0, st.snr, -10, 30), T.acc, [3, 3], 1.2);
      legend(ctx, T, R0.x + 10, R0.y + 16, [[T.amber, "MRT", "line"], [T.H, "ZF" + (zfOK ? "" : " (needs K ≤ M)"), "line"], [T.E, "RZF", "line"]]);
      title(ctx, T, "Sum SE, M = " + M + ", K = " + K, R0.x, R0.y - 10);
      // interference map
      if (first) {
        let dm = 0; for (let k = 0; k < K; k++) dm = Math.max(dm, first[0][k * K + k] ** 2 + first[1][k * K + k] ** 2);
        const cw = R1.w / K;
        for (let k = 0; k < K; k++) for (let j = 0; j < K; j++) {
          const v = (first[0][k * K + j] ** 2 + first[1][k * K + j] ** 2) / (dm || 1), db = 10 * Math.log10(v + 1e-12), c = parula(Math.max(0, 1 + db / 30));
          ctx.fillStyle = `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`; ctx.fillRect(R1.x + j * cw, R1.y + k * cw, cw + 0.5, cw + 0.5);
        }
        ctx.strokeStyle = T.border; ctx.strokeRect(R1.x, R1.y, R1.w, R1.h);
        label(ctx, T, "beam for user j →", R1.x + R1.w / 2, R1.y + R1.h + 16, "center", T.muted);
        ctx.save(); ctx.translate(R1.x - 10, R1.y + R1.h / 2); ctx.rotate(-Math.PI / 2); label(ctx, T, "received by user k →", 0, 0, "center", T.muted); ctx.restore();
      } else label(ctx, T, "ZF needs K ≤ M", R1.x + R1.w / 2, R1.y + R1.h / 2, "center", T.muted);
      title(ctx, T, "|h_kᴴ w_j|², " + st.sel.toUpperCase() + " (dB, 30 dB range)", R1.x, R1.y - 12);
      readout.innerHTML = `At ${st.snr} dB with ${M} antennas and ${K} users: MRT <b>${fmt(cur.mrt, "bit/s/Hz")}</b>, ZF <b>${zfOK ? fmt(cur.zf, "bit/s/Hz") : "–"}</b>, RZF <b>${fmt(cur.rzf, "bit/s/Hz")}</b>. ` +
        `MRT maximises each user's own signal and ignores the others: fine at low SNR, interference-limited at high SNR (its curve flattens). ZF removes the interference completely at the cost of some signal power: best at high SNR. RZF balances the two and is never worse than either. ` +
        (M >= 8 * K ? `Even with M ≥ 8K, MRT's SINR saturates at about M/(K−1) = ${fmt(10 * Math.log10(M / Math.max(1, K - 1)), "dB")}; it is competitive only at low SNR.` : M < 2 * K ? `With M close to K, ZF has to spend a lot of power on nulling, and at low SNR it falls behind MRT.` : ``);
    }
    onTheme(draw); draw();
  }

  // ================================================================== C35. uplink combining: MR, ZF, MMSE with imperfect CSI
  function combineDemo(root) {
    const W = 760, H = 420, LM = [1, 2, 3, 4, 5, 6, 7, 8];
    const st = { K: 8, snr: 0, csi: "est", lm: 6, seed: 1 };
    const s0 = sl("Users K", 1, 16, 1, st.K, v => v, v => { st.K = v; upd(); });
    const s1 = sl("SNR per user and antenna", -10, 20, 1, st.snr, v => v + " dB", v => { st.snr = v; upd(); });
    const s2 = selectCtrl("Channel knowledge", [["est", "estimated from K uplink pilots"], ["perfect", "perfect"]], v => { st.csi = v; upd(); });
    const s3 = sl("Mark M =", 1, 8, 1, st.lm, v => Math.pow(2, v), v => { st.lm = v; upd(); });
    const upd = throttled(draw);
    const { ctx, readout } = setup(root, W, H, [s0.row, s1.row, s2.row, s3.row],
      "Uplink: K users transmit at once, and the base station separates them with a combining vector per user. Spectral efficiency per user against the number of antennas for maximum-ratio (MR), zero-forcing (ZF) and MMSE combining, averaged over 15 channel draws. With estimated channels, the combiners are built from noisy estimates and the leftover error acts as extra interference.");
    const R0 = { x: 60, y: 30, w: 450, h: 330 };
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      const K = st.K, p = Math.pow(10, st.snr / 10), g = st.csi === "perfect" ? 1 : K * p / (1 + K * p), rn = rng(st.seed * 19 + K * 3);
      const res = { mr: [], zf: [], mmse: [] };
      LM.forEach(lm => {
        const M = Math.pow(2, lm), ND = M >= 128 ? 6 : 15, acc = { mr: 0, zf: 0, mmse: 0 };
        for (let d = 0; d < ND; d++) {
          const Er = new Float64Array(M * K), Ei = new Float64Array(M * K), Hr = new Float64Array(M * K), Hi = new Float64Array(M * K);
          for (let i = 0; i < M * K; i++) { const a = Math.sqrt(g / 2), b = Math.sqrt((1 - g) / 2); Er[i] = a * gauss(rn); Ei[i] = a * gauss(rn); Hr[i] = Er[i] + b * gauss(rn); Hi[i] = Ei[i] + b * gauss(rn); }
          const [Gr, Gi] = cAhB(Er, Ei, Er, Ei, M, K, K);
          const comb = { mr: [Er, Ei] };
          if (K <= M) { const [Ir, Ii] = cinv(Gr, Gi, K); comb.zf = cAB(Er, Ei, Ir, Ii, M, K, K); }
          const c = (1 + p * K * (1 - g)) / p, Gr2 = Float64Array.from(Gr); for (let k = 0; k < K; k++) Gr2[k * K + k] += c;
          { const [Ir, Ii] = cinv(Gr2, Gi, K); comb.mmse = cAB(Er, Ei, Ir, Ii, M, K, K); }
          for (const t of ["mr", "zf", "mmse"]) {
            if (!comb[t]) continue;
            const [Vr, Vi] = comb[t], [Cr, Ci] = cAhB(Vr, Vi, Hr, Hi, M, K, K), [Nr] = cAhB(Vr, Vi, Vr, Vi, M, K, K);
            let s = 0; for (let k = 0; k < K; k++) { let sg = 0, it = 0; for (let j = 0; j < K; j++) { const v = Cr[k * K + j] ** 2 + Ci[k * K + j] ** 2; j === k ? sg = v : it += v; } s += Math.log2(1 + p * sg / (p * it + Nr[k * K + k])); }
            acc[t] += s / K / ND;
          }
        }
        res.mr.push(acc.mr); res.zf.push(K <= M ? acc.zf : NaN); res.mmse.push(acc.mmse);
      });
      const ym = Math.max(2, Math.ceil(Math.max(...res.mmse) + 0.5));
      ctx.fillStyle = T.panel; ctx.fillRect(R0.x, R0.y, R0.w, R0.h);
      axes(ctx, T, R0, 1, 8, 0, ym, "base-station antennas M (log₂)", "SE per user (bit/s/Hz)", { nx: 7, ny: 4, fx: v => Math.pow(2, v), fy: v => v, ylOff: 34 });
      plotLines(ctx, R0, LM, [{ y: res.mr, c: T.amber, w: 2 }, { y: res.zf, c: T.H, w: 2, dash: [6, 3] }, { y: res.mmse, c: T.E, w: 2.4 }], 1, 8, 0, ym);
      [res.mr, res.zf, res.mmse].forEach((r, i) => { const v = r[st.lm - 1]; if (isFinite(v)) { ctx.fillStyle = [T.amber, T.H, T.E][i]; ctx.beginPath(); ctx.arc(mapX(R0, st.lm, 1, 8), mapY(R0, v, 0, ym), 4.5, 0, 7); ctx.fill(); } });
      legend(ctx, T, R0.x + 10, R0.y + 16, [[T.amber, "MR", "line"], [T.H, "ZF", "line"], [T.E, "MMSE", "line"]]);
      title(ctx, T, "Uplink SE per user, K = " + K + ", " + (st.csi === "perfect" ? "perfect CSI" : "estimated CSI"), R0.x, R0.y - 10);
      const i = st.lm - 1, M = Math.pow(2, st.lm);
      let ly = R0.y + 20; const lx = R0.x + R0.w + 40;
      [["At M = " + M + ":", T.fg], ["MR    " + fmt(res.mr[i], "bit/s/Hz"), T.amber], ["ZF    " + (isFinite(res.zf[i]) ? fmt(res.zf[i], "bit/s/Hz") : "– (K > M)"), T.H], ["MMSE  " + fmt(res.mmse[i], "bit/s/Hz"), T.E], ["", T.fg], ["sum: " + fmt(K * res.mmse[i], "bit/s/Hz"), T.fg], ["estimate quality γ = " + g.toFixed(3), T.muted]].forEach(([t, c]) => { label(ctx, T, t, lx, ly, "left", c, "11.5px ui-monospace, monospace"); ly += 19; });
      readout.innerHTML = `MMSE combining is the best linear receiver: it balances array gain against interference and noise, and it is never below MR or ZF. ZF needs M ≥ K and loses at low SNR, where it spends its degrees of freedom on nulling interference that is buried in noise anyway. ` +
        `Each doubling of M adds roughly one bit per user once M ≫ K: the array gain of +3 dB. ` + (st.csi === "est" ? `With ${K} pilots at ${st.snr} dB, the estimates capture γ = ${g.toFixed(2)} of the channel power; the rest is lost to estimation error.` : ``);
    }
    onTheme(draw); draw();
  }

  // ================================================================== C36. types of precoders: digital, hybrid, analog
  function hybridDemo(root) {
    const W = 760, H = 460, SN = [-10, -5, 0, 5, 10, 15, 20, 25, 30];
    const st = { lm: 6, K: 4, extra: 0, L: 3, arch: "hybrid", seed: 1 };
    const s0 = sl("Antennas M", 4, 7, 1, st.lm, v => Math.pow(2, v), v => { st.lm = v; upd(); });
    const s1 = sl("Users K", 1, 8, 1, st.K, v => v, v => { st.K = v; upd(); });
    const s2 = sl("Extra RF chains (N_RF = K + …)", 0, 8, 1, st.extra, v => v, v => { st.extra = v; upd(); });
    const s3 = sl("Paths per user", 1, 8, 1, st.L, v => v, v => { st.L = v; upd(); });
    const s4 = selectCtrl("Diagram", [["digital", "fully digital"], ["hybrid", "hybrid"], ["analog", "analog only"]], v => { st.arch = v; upd(); }); s4.sel.value = st.arch;
    const b0 = button("New users", () => { st.seed++; upd(); });
    const upd = throttled(draw);
    const { ctx, readout } = setup(root, W, H, [s0.row, s1.row, s2.row, s3.row, s4.row, b0],
      "Left: sum SE against SNR for three architectures on a few-path (millimetre-wave-like) channel, averaged over 20 drops. Fully digital: one RF chain per antenna, zero-forcing. Hybrid: N_RF chains; phase shifters point one beam at each user's strongest path, then a small digital zero-forcing precoder cleans up what is left. Analog only: one phase-shifter beam per user, no digital processing. Right: the hardware of the selected architecture.");
    const R0 = { x: 60, y: 30, w: 330, h: 330 }, R1 = { x: 430, y: 30, w: 300, h: 330 };
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      const M = Math.pow(2, st.lm), K = st.K, NR = Math.min(M, K + st.extra), ND = 20, rn = rng(st.seed * 53 + M + K * 7);
      const res = { dig: SN.map(() => 0), hyb: SN.map(() => 0), ana: SN.map(() => 0) };
      for (let d = 0; d < ND; d++) {
        const [Hr, Hi, angs] = chanGeo(M, K, st.L, rn);
        const FRr = new Float64Array(M * NR), FRi = new Float64Array(M * NR);
        for (let r = 0; r < NR; r++) { const k = r % K, pth = angs[k][Math.min(Math.floor(r / K), angs[k].length - 1)], u = Math.sin(pth.th); for (let m = 0; m < M; m++) { FRr[m * NR + r] = Math.cos(Math.PI * m * u) / Math.sqrt(M); FRi[m * NR + r] = Math.sin(Math.PI * m * u) / Math.sqrt(M); } }
        const make = t => {
          if (t === "dig") return precoder(Hr, Hi, M, K, "zf", 1);
          if (t === "ana") { const Wr = new Float64Array(M * K), Wi = new Float64Array(M * K); for (let m = 0; m < M; m++) for (let k = 0; k < K; k++) { Wr[m * K + k] = FRr[m * NR + k]; Wi[m * K + k] = FRi[m * NR + k]; } let f = 0; for (let i = 0; i < M * K; i++) f += Wr[i] ** 2 + Wi[i] ** 2; f = 1 / Math.sqrt(f); for (let i = 0; i < M * K; i++) { Wr[i] *= f; Wi[i] *= f; } return [Wr, Wi]; }
          const [Er, Ei] = cAhB(FRr, FRi, Hr, Hi, M, NR, K), [Gr, Gi] = cAhB(Er, Ei, Er, Ei, NR, K, K), [Ir, Ii] = cinv(Gr, Gi, K), [Br, Bi] = cAB(Er, Ei, Ir, Ii, NR, K, K), [Wr, Wi] = cAB(FRr, FRi, Br, Bi, M, NR, K);
          let f = 0; for (let i = 0; i < M * K; i++) f += Wr[i] ** 2 + Wi[i] ** 2; f = 1 / Math.sqrt(f); for (let i = 0; i < M * K; i++) { Wr[i] *= f; Wi[i] *= f; } return [Wr, Wi];
        };
        for (const t of ["dig", "hyb", "ana"]) {
          if (t === "dig" && K > M) continue;
          const [Wr, Wi] = make(t), r = dlSinr(Hr, Hi, Wr, Wi, M, K, 1), C = r.C;
          SN.forEach((s, i) => { const P = Math.pow(10, s / 10); let sum = 0; for (let k = 0; k < K; k++) { let sg = 0, it = 0; for (let j = 0; j < K; j++) { const v = C[0][k * K + j] ** 2 + C[1][k * K + j] ** 2; j === k ? sg = v : it += v; } sum += Math.log2(1 + P * sg / (P * it + 1)); } res[t][i] += sum / ND; });
        }
      }
      const ym = Math.max(5, Math.ceil(Math.max(...res.dig, ...res.hyb) / 10) * 10);
      ctx.fillStyle = T.panel; ctx.fillRect(R0.x, R0.y, R0.w, R0.h);
      axes(ctx, T, R0, -10, 30, 0, ym, "SNR (dB)", "sum SE (bit/s/Hz)", { ny: 5, fy: v => v, ylOff: 36 });
      plotLines(ctx, R0, SN, [{ y: res.dig, c: T.fg, w: 2.2 }, { y: res.hyb, c: T.E, w: 2.4 }, { y: res.ana, c: T.amber, w: 2, dash: [6, 3] }], -10, 30, 0, ym);
      legend(ctx, T, R0.x + 10, R0.y + 16, [[T.fg, "fully digital (" + M + " RF chains)", "line"], [T.E, "hybrid (" + NR + " RF chains)", "line"], [T.amber, "analog beams only", "line"]]);
      title(ctx, T, "Sum SE, M = " + M + ", K = " + K + ", " + st.L + " path" + (st.L > 1 ? "s" : "") + " per user", R0.x, R0.y - 10);
      // architecture diagram
      ctx.fillStyle = T.panel; ctx.fillRect(R1.x, R1.y, R1.w, R1.h); ctx.strokeStyle = T.border; ctx.strokeRect(R1.x, R1.y, R1.w, R1.h);
      const nA = Math.min(M, 16), nC = st.arch === "digital" ? nA : st.arch === "hybrid" ? Math.min(NR, 8) : Math.min(K, 8);
      const box = (x, y, w, h, c, t) => { ctx.fillStyle = c; ctx.globalAlpha = 0.18; ctx.fillRect(x, y, w, h); ctx.globalAlpha = 1; ctx.strokeStyle = c; ctx.lineWidth = 1.4; ctx.strokeRect(x, y, w, h); if (t) { ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.rotate(-Math.PI / 2); label(ctx, T, t, 0, 4, "center", T.fg, "600 10.5px Inter, sans-serif"); ctx.restore(); } };
      const y0 = R1.y + 30, hh = R1.h - 60, xa = R1.x + 10;
      label(ctx, T, "K = " + K + " streams", xa, R1.y + 18, "left", T.muted);
      if (st.arch !== "analog") box(xa + 20, y0, 40, hh, T.violet, "digital precoder");
      const cx = xa + 80, cyS = hh / nC;
      for (let c = 0; c < nC; c++) { const y = y0 + cyS * c + cyS * 0.15; box(cx, y, 46, cyS * 0.7, T.H, ""); label(ctx, T, "RF", cx + 23, y + cyS * 0.35 + 4, "center", T.H, "600 9.5px Inter, sans-serif"); }
      label(ctx, T, (st.arch === "digital" ? M : st.arch === "hybrid" ? NR : K) + " RF chains" + (nC < (st.arch === "digital" ? M : NR) ? " (some drawn)" : ""), cx, R1.y + R1.h - 10, "left", T.H);
      const ax = R1.x + R1.w - 28, ayS = hh / nA;
      if (st.arch !== "digital") {
        box(cx + 66, y0, 60, hh, T.acc, "phase shifters");
        ctx.globalAlpha = 0.35; ctx.strokeStyle = T.acc; ctx.lineWidth = 0.8;
        for (let c = 0; c < nC; c++) for (let a = 0; a < nA; a++) { ctx.beginPath(); ctx.moveTo(cx + 126, y0 + cyS * (c + 0.5)); ctx.lineTo(ax - 8, y0 + ayS * (a + 0.5)); ctx.stroke(); }
        ctx.globalAlpha = 1;
      } else { ctx.strokeStyle = T.line; for (let a = 0; a < nA; a++) { ctx.beginPath(); ctx.moveTo(cx + 46, y0 + cyS * (a + 0.5)); ctx.lineTo(ax - 8, y0 + ayS * (a + 0.5)); ctx.stroke(); } }
      for (let a = 0; a < nA; a++) { const y = y0 + ayS * (a + 0.5); ctx.strokeStyle = T.fg; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(ax - 8, y); ctx.lineTo(ax, y); ctx.moveTo(ax, y - 4); ctx.lineTo(ax, y + 4); ctx.lineTo(ax + 7, y - 3); ctx.moveTo(ax, y + 4); ctx.lineTo(ax + 7, y + 7); ctx.stroke(); }
      label(ctx, T, M + " antennas" + (M > 16 ? " (16 drawn)" : ""), ax + 8, R1.y + 18, "right", T.muted);
      title(ctx, T, ({ digital: "Fully digital", hybrid: "Hybrid", analog: "Analog only" })[st.arch] + " architecture", R1.x, R1.y - 10);
      const i20 = 6, frac = res.dig[i20] > 0 ? 100 * res.hyb[i20] / res.dig[i20] : 0;
      readout.innerHTML = `At 20 dB: fully digital <b>${fmt(res.dig[i20], "bit/s/Hz")}</b> with ${M} RF chains, hybrid <b>${fmt(res.hyb[i20], "bit/s/Hz")}</b> with ${NR} (${frac.toFixed(0)} % of digital with ${(100 * NR / M).toFixed(0)} % of the chains), analog beams only <b>${fmt(res.ana[i20], "bit/s/Hz")}</b>. ` +
        `With few paths, a beam on each user's strongest path captures most of its energy, which is why hybrid comes close. Add paths and the gap widens: the channel is no longer sparse in angle. Analog-only beams leave the users interfering with each other.`;
    }
    onTheme(draw); draw();
  }

  // ================================================================== C37. pilot contamination
  function pilotDemo(root) {
    const W = 760, H = 430, LM = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const st = { bdb: -6, snr: 0, lm: 6, seed: 1 };
    const s0 = sl("Interfering user's gain β (relative)", -20, 0, 1, st.bdb, v => v + " dB", v => { st.bdb = v; upd(); });
    const s1 = sl("SNR per antenna", -10, 20, 1, st.snr, v => v + " dB", v => { st.snr = v; upd(); });
    const s2 = sl("Mark M =", 0, 10, 1, st.lm, v => Math.pow(2, v), v => { st.lm = v; upd(); });
    const upd = throttled(draw);
    const { ctx, readout } = setup(root, W, H, [s0.row, s1.row, s2.row],
      "Two cells reuse the same pilot sequence. While base station A listens for its user's pilot, the user in cell B sends the same pilot, so A's estimate is a mixture of both channels. Right: uplink spectral efficiency of user A with maximum-ratio combining against the number of antennas, with orthogonal pilots (blue) and with the shared pilot (red). The contaminated curve stops growing at log₂(1 + 1/β²) (dashed).");
    const R0 = { x: 20, y: 40, w: 270, h: 300 }, R1 = { x: 370, y: 30, w: 360, h: 330 };
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      const b = Math.pow(10, st.bdb / 10), p = Math.pow(10, st.snr / 10), rn = rng(st.seed * 29 + 3), res = { o: [], c: [] };
      LM.forEach(lm => {
        const M = Math.pow(2, lm), ND = M >= 256 ? 8 : 30; let so = 0, sc = 0;
        for (let d = 0; d < ND; d++) {
          let s0r = 0, i0 = 0, n0 = 0, s1r = 0, i1 = 0, n1 = 0;
          const v0r = [], v0i = [];
          let a = [0, 0], c1 = [0, 0], a2 = [0, 0], c2 = [0, 0], nn1 = 0, nn2 = 0;
          for (let m = 0; m < M; m++) {
            const h0r = gauss(rn) / Math.SQRT2, h0i = gauss(rn) / Math.SQRT2, h1r = gauss(rn) / Math.SQRT2, h1i = gauss(rn) / Math.SQRT2;
            const wr = gauss(rn) / Math.sqrt(2 * p), wi = gauss(rn) / Math.sqrt(2 * p);
            const eo = [h0r + wr, h0i + wi], ec = [h0r + Math.sqrt(b) * h1r + wr, h0i + Math.sqrt(b) * h1i + wi];
            a[0] += eo[0] * h0r + eo[1] * h0i; a[1] += eo[0] * h0i - eo[1] * h0r; c1[0] += eo[0] * h1r + eo[1] * h1i; c1[1] += eo[0] * h1i - eo[1] * h1r; nn1 += eo[0] ** 2 + eo[1] ** 2;
            a2[0] += ec[0] * h0r + ec[1] * h0i; a2[1] += ec[0] * h0i - ec[1] * h0r; c2[0] += ec[0] * h1r + ec[1] * h1i; c2[1] += ec[0] * h1i - ec[1] * h1r; nn2 += ec[0] ** 2 + ec[1] ** 2;
          }
          so += Math.log2(1 + p * (a[0] ** 2 + a[1] ** 2) / (p * b * (c1[0] ** 2 + c1[1] ** 2) + nn1)) / ND;
          sc += Math.log2(1 + p * (a2[0] ** 2 + a2[1] ** 2) / (p * b * (c2[0] ** 2 + c2[1] ** 2) + nn2)) / ND;
        }
        res.o.push(so); res.c.push(sc);
      });
      const lim = Math.log2(1 + 1 / (b * b)), ym = Math.max(4, Math.ceil(Math.max(...res.o, lim) + 1));
      // cells cartoon
      const hex = (cx, cy, r, c) => { ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i; ctx.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a)); } ctx.closePath(); ctx.fillStyle = c; ctx.globalAlpha = 0.1; ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = c; ctx.lineWidth = 1.4; ctx.stroke(); };
      const A = [R0.x + 80, R0.y + 110], B = [R0.x + 200, R0.y + 180];
      hex(A[0], A[1], 70, T.E); hex(B[0], B[1], 70, T.violet);
      const tower = (x, y, c, t) => { ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y + 14); ctx.lineTo(x, y - 14); ctx.moveTo(x - 8, y + 14); ctx.lineTo(x, y - 14); ctx.lineTo(x + 8, y + 14); ctx.stroke(); label(ctx, T, t, x, y + 28, "center", c, "600 10.5px Inter, sans-serif"); };
      tower(A[0], A[1], T.E, "BS A"); tower(B[0], B[1], T.violet, "BS B");
      const uA = [A[0] - 40, A[1] - 34], uB = [B[0] - 26, B[1] - 40];
      [[uA, T.E, "user A", -10], [uB, T.violet, "user B", 20]].forEach(([u, c, t, dy]) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(u[0], u[1], 6, 0, 7); ctx.fill(); label(ctx, T, t, u[0], u[1] + dy, "center", c, "600 10px Inter, sans-serif"); });
      arrow(ctx, uA[0] + 6, uA[1] + 6, A[0] - 6, A[1] - 12, T.E, 1.8);
      ctx.setLineDash([5, 3]); arrow(ctx, uB[0] - 6, uB[1] - 2, A[0] + 8, A[1] - 6, T.H, 1.8); ctx.setLineDash([]);
      label(ctx, T, "same pilot, gain β", (uB[0] + A[0]) / 2 + 10, (uB[1] + A[1]) / 2 - 12, "left", T.H, "600 10px Inter, sans-serif");
      label(ctx, T, "BS A estimates ĥ = h_A + √β·h_B + noise", R0.x, R0.y + R0.h - 10, "left", T.fg, "11px Inter, sans-serif");
      title(ctx, T, "Two cells, one pilot", R0.x, R0.y - 14);
      ctx.fillStyle = T.panel; ctx.fillRect(R1.x, R1.y, R1.w, R1.h);
      axes(ctx, T, R1, 0, 10, 0, ym, "antennas M (log₂)", "SE of user A (bit/s/Hz)", { nx: 10, ny: 4, fx: v => Math.pow(2, v), fy: v => v, ylOff: 32 });
      plotLines(ctx, R1, LM, [{ y: res.o, c: T.E, w: 2.4 }, { y: res.c, c: T.H, w: 2.4 }, { y: LM.map(() => lim), c: T.H, w: 1.2, dash: [5, 3] }], 0, 10, 0, ym);
      [[res.o, T.E], [res.c, T.H]].forEach(([r, c]) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(mapX(R1, st.lm, 0, 10), mapY(R1, r[st.lm], 0, ym), 4.5, 0, 7); ctx.fill(); });
      legend(ctx, T, R1.x + 10, R1.y + 16, [[T.E, "orthogonal pilots", "line"], [T.H, "shared pilot", "line"]]);
      title(ctx, T, "Uplink SE, maximum-ratio combining", R1.x, R1.y - 10);
      readout.innerHTML = `At M = ${Math.pow(2, st.lm)}: orthogonal pilots <b>${fmt(res.o[st.lm], "bit/s/Hz")}</b>, shared pilot <b>${fmt(res.c[st.lm], "bit/s/Hz")}</b>. ` +
        `The contaminated estimate points partly at user B, so the combiner amplifies B's data exactly as much as A's channel component: noise and uncorrelated interference average out as M grows, this coherent interference does not. SE saturates at <b>${fmt(lim, "bit/s/Hz")}</b> (β = ${st.bdb} dB). Remedies: pilot reuse across cells, MMSE estimation exploiting different spatial correlation, and multi-cell MMSE processing.`;
    }
    onTheme(draw); draw();
  }

  // ================================================================== C38. spectral efficiency and power scaling laws
  function scalingDemo(root) {
    const W = 760, H = 410;
    const st = { al: 0.5, edb: 0, tp: 10 };
    const s0 = sl("Power scaling exponent α (p = E / M^α)", 0, 1, 0.05, st.al, v => v.toFixed(2), v => { st.al = v; upd(); });
    const s1 = sl("E (SNR with one antenna)", -10, 20, 1, st.edb, v => v + " dB", v => { st.edb = v; upd(); });
    const s2 = sl("Pilot length τp", 1, 40, 1, st.tp, v => v, v => { st.tp = v; upd(); });
    const upd = throttled(draw);
    const { ctx, readout } = setup(root, W, H, [s0.row, s1.row, s2.row],
      "A single user in the uplink with maximum-ratio combining. As the array grows, the user's transmit power is cut as p = E/M^α. Left: spectral efficiency against M with perfect channel knowledge (black) and with channels estimated from τp pilot symbols sent at the same power (blue). Right: the transmit power it takes. With perfect CSI, power can drop as 1/M; with estimated CSI only as 1/√M.");
    const R0 = { x: 60, y: 30, w: 400, h: 320 }, R1 = { x: 540, y: 30, w: 190, h: 320 };
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      const E = Math.pow(10, st.edb / 10), xs = [], sp = [], si = [], ref = [], pw = [];
      for (let v = 0; v <= 12.001; v += 0.05) {
        const M = Math.pow(2, v), p = E / Math.pow(M, st.al), g = st.tp * p / (1 + st.tp * p), p2 = E / Math.sqrt(M), g2 = st.tp * p2 / (1 + st.tp * p2);
        xs.push(v); sp.push(Math.log2(1 + M * p)); si.push(Math.log2(1 + M * p * g / (1 + p * (1 - g)))); ref.push(Math.log2(1 + M * p2 * g2 / (1 + p2 * (1 - g2)))); pw.push(10 * Math.log10(p));
      }
      const ym = Math.max(4, Math.ceil(Math.max(...sp.slice(0, -1), ...si) + 1));
      ctx.fillStyle = T.panel; ctx.fillRect(R0.x, R0.y, R0.w, R0.h);
      axes(ctx, T, R0, 0, 12, 0, ym, "antennas M (log₂)", "SE (bit/s/Hz)", { nx: 6, ny: 4, fx: v => Math.pow(2, v), fy: v => v, ylOff: 32 });
      plotLines(ctx, R0, xs, [{ y: sp, c: T.fg, w: 2.2 }, { y: si, c: T.E, w: 2.4 }, { y: ref, c: T.line, w: 1.2, dash: [5, 3] }], 0, 12, 0, ym);
      legend(ctx, T, R0.x + 10, R0.y + 16, [[T.fg, "perfect CSI", "line"], [T.E, "estimated CSI", "line"], [T.line, "estimated CSI, α = 0.5", "line"]]);
      title(ctx, T, "Spectral efficiency, p = E / M^" + st.al.toFixed(2), R0.x, R0.y - 10);
      const pmin = Math.min(...pw), pmax = Math.max(...pw), y0 = Math.floor(Math.min(pmin, -10) / 10) * 10, y1 = Math.ceil(Math.max(pmax, 0) / 10) * 10 + 0.001;
      ctx.fillStyle = T.panel; ctx.fillRect(R1.x, R1.y, R1.w, R1.h);
      axes(ctx, T, R1, 0, 12, y0, y1, "M (log₂)", "transmit power p (dB)", { nx: 3, ny: 4, fx: v => Math.pow(2, v), fy: v => Math.round(v), ylOff: 30 });
      plotLines(ctx, R1, xs, [{ y: pw, c: T.H, w: 2.2 }], 0, 12, y0, y1);
      title(ctx, T, "Power per user", R1.x, R1.y - 10);
      const law = st.al < 0.5 - 1e-9 ? "grows" : st.al > 0.5 + 1e-9 ? "falls to zero" : "converges to a constant";
      const lawP = st.al < 1 - 1e-9 ? "grows" : "converges to a constant";
      readout.innerHTML = `With p = E/M^${st.al.toFixed(2)}, at M = 1024 the user transmits <b>${fmt(10 * Math.log10(E / Math.pow(1024, st.al)), "dB")}</b> relative to a single-antenna link. With perfect CSI the SE ${lawP} (SINR = M·p = E·M^${(1 - st.al).toFixed(2)}); with estimated CSI it ${law}${st.al > 0 ? ", because the estimation quality also drops with p" : ""}, and the SINR grows like τp·E²·M^${(1 - 2 * st.al).toFixed(2)}. ` +
        `This is the massive-MIMO power scaling law: double the antennas, halve the radiated power (perfect CSI) or cut it by 1.5 dB (realistic CSI), and keep the same rate.`;
    }
    onTheme(draw); draw();
  }
  // ================================================================== Part 5 helpers: a ULA along y, user at (r cos θ, r sin θ)
  const ulaPos = (N, d) => { const y = new Float64Array(N); for (let n = 0; n < N; n++) y[n] = (n - (N - 1) / 2) * d; return y; };
  const elDist = (y, r, th) => { const s = Math.sin(th), o = new Float64Array(y.length); for (let n = 0; n < y.length; n++) o[n] = Math.sqrt(r * r + y[n] * y[n] - 2 * r * y[n] * s); return o; };
  // |a^H b|^2 / (|a|^2 |b|^2) for vectors given by amplitude and phase arrays
  function matchAP(aA, aP, bA, bP) {
    let re = 0, im = 0, na = 0, nb = 0;
    for (let n = 0; n < aA.length; n++) { const p = bP[n] - aP[n], m = aA[n] * bA[n]; re += m * Math.cos(p); im += m * Math.sin(p); na += aA[n] * aA[n]; nb += bA[n] * bA[n]; }
    return (re * re + im * im) / (na * nb);
  }
  const fmtL = m => !isFinite(m) ? "∞" : m >= 1000 ? fmt(m / 1000, "km") : fmtLen(m);
  // log-x axis: values passed in log10
  function logAx(ctx, T, R, l0, l1, y0, y1, xl, yl, o) {
    o = o || {};
    axes(ctx, T, R, l0, l1, y0, y1, xl, yl, Object.assign({ fy: v => +v.toFixed(6), nx: Math.max(2, Math.round(l1 - l0)), fx: v => Math.abs(v - Math.round(v)) < 1e-6 ? (o.lx ? o.lx(Math.round(v)) : fmtL(Math.pow(10, v))) : "" }, o));
  }
  function mark(ctx, T, R, X, color, text, row, dash) {
    if (X < R.x - 0.5 || X > R.x + R.w + 0.5) return;
    vline(ctx, R, X, color, dash || [4, 3], 1.3);
    if (text) label(ctx, T, text, X + 3, R.y + 11 + 12 * (row || 0), "left", color, "600 10px Inter, sans-serif");
  }
  const BANDS = [["3.5", "3.5 GHz"], ["15", "15 GHz"], ["28", "28 GHz"], ["100", "100 GHz"]];

  // ================================================================== C33. PW vs USW vs NUSW
  function nfModelsDemo(root) {
    const W = 760, H = 448, st = { f: 28e9, N: 256, th: 20, u: 0.3 };
    const p0 = selectCtrl("Carrier", BANDS, v => { st.f = +v * 1e9; upd(); }); p0.sel.value = "28";
    const s0 = sl("Antennas N (λ/2 spacing)", 16, 1024, 16, st.N, v => String(v), v => { st.N = v; upd(); });
    const s1 = sl("User angle θ", -70, 70, 1, st.th, v => v + "°", v => { st.th = v; upd(); });
    const s2 = sl("User distance (0.3D … 10 d_F)", 0, 1, 0.002, st.u, () => "", v => { st.u = v; upd(); });
    const { ctx, readout } = setup(root, W, H, [p0.row, s0.row, s1.row, s2.row],
      "Top left: the amplitude each antenna sees under the three models. Bottom left: the phase error the plane-wave model makes at each antenna (±π/8 dashed). Top right: how well a beam built from the USW or PW model matches the exact NUSW channel, as the user moves away. Bottom right: received power summed over the array as the array grows, at the current user position: the plane-wave model grows forever, the exact one saturates.");
    const R1 = { x: 64, y: 34, w: 300, h: 140 }, R2 = { x: 64, y: 232, w: 300, h: 140 }, R3 = { x: 446, y: 34, w: 286, h: 140 }, R4 = { x: 446, y: 232, w: 286, h: 140 };
    function upd() {
      const T = theme(), lam = C0 / st.f, k = 2 * Math.PI / lam, d = lam / 2, N = st.N, D = N * d, dF = 2 * D * D / lam, th = st.th * Math.PI / 180;
      const rmin = 0.3 * D, rmax = 10 * dF, r = rmin * Math.pow(rmax / rmin, st.u), y = ulaPos(N, d), rn = elDist(y, r, th);
      s2.out.textContent = fmtL(r) + "  (" + fmt(r / D) + " D)";
      frame(ctx, T, W, H);
      // amplitude
      const ya = [], ys = [], aN = [], aU = [];
      for (let n = 0; n < N; n++) { ya.push(y[n] / D); aN.push(r / rn[n]); }
      let lo = Math.min(...aN), hi = Math.max(...aN); lo = Math.min(lo, 0.95); hi = Math.max(hi, 1.05);
      const pad = (hi - lo) * 0.1; lo -= pad; hi += pad;
      axes(ctx, T, R1, -0.5, 0.5, lo, hi, "", "|aₙ| / (1/r)", { nx: 4, ny: 4, fx: v => v === -0.5 ? "−D/2" : v === 0.5 ? "D/2" : v === 0 ? "0" : "", fy: v => v.toFixed(2) });
      plotLines(ctx, R1, ya, [{ y: ya.map(() => 1), c: T.amber, w: 3 }, { y: ya.map(() => 1), c: T.E, w: 1.6, dash: [5, 4] }, { y: aN, c: T.acc, w: 2.2 }], -0.5, 0.5, lo, hi);
      title(ctx, T, "Amplitude across the array", R1.x, R1.y - 10);
      legend(ctx, T, R1.x + R1.w - 128, R1.y + R1.h - 38, [[T.acc, "NUSW (exact)", "line"], [T.amber, "USW (common 1/r)", "line"], [T.E, "PW (common 1/r)", "line"]]);
      // PW phase error
      const pe = []; let pmax = 0, pun = 0;
      for (let n = 0; n < N; n++) { let e = k * (rn[n] - (r - y[n] * Math.sin(th))); pun = Math.max(pun, Math.abs(e)); e = Math.atan2(Math.sin(e), Math.cos(e)); pe.push(e); pmax = Math.max(pmax, Math.abs(e)); }
      axes(ctx, T, R2, -0.5, 0.5, -Math.PI, Math.PI, "position along the array", "phase error (rad)", { nx: 4, ny: 4, fx: v => v === -0.5 ? "−D/2" : v === 0.5 ? "D/2" : v === 0 ? "0" : "", fy: v => Math.abs(v) < 1e-9 ? "0" : (v / Math.PI).toFixed(1) + "π" });
      hline(ctx, R2, mapY(R2, Math.PI / 8, -Math.PI, Math.PI), T.H, [4, 3]); hline(ctx, R2, mapY(R2, -Math.PI / 8, -Math.PI, Math.PI), T.H, [4, 3]);
      plotLines(ctx, R2, ya, [{ y: pe, c: T.E, w: 2 }], -0.5, 0.5, -Math.PI, Math.PI);
      title(ctx, T, "Plane-wave model: phase error per antenna (wrapped)", R2.x, R2.y - 10);
      // match vs distance
      const L0 = Math.log10(rmin), L1 = Math.log10(rmax), xs = [], mU = [], mP = [], NP = 140;
      for (let i = 0; i <= NP; i++) {
        const L = L0 + (L1 - L0) * i / NP, rr = Math.pow(10, L), q = elDist(y, rr, th);
        const AN = new Float64Array(N), PN = new Float64Array(N), A1 = new Float64Array(N).fill(1), PP = new Float64Array(N);
        for (let n = 0; n < N; n++) { AN[n] = 1 / q[n]; PN[n] = -k * q[n]; PP[n] = -k * (rr - y[n] * Math.sin(th)); }
        xs.push(L); mU.push(matchAP(A1, PN, AN, PN)); mP.push(matchAP(A1, PP, AN, PN));
      }
      logAx(ctx, T, R3, L0, L1, 0, 1.05, "", "|model·exact|² (norm.)", { ny: 4, fy: v => v.toFixed(1) });
      mark(ctx, T, R3, mapX(R3, Math.log10(2 * D), L0, L1), T.violet, "2D", 0);
      mark(ctx, T, R3, mapX(R3, Math.log10(dF), L0, L1), T.H, "d_F", 0);
      mark(ctx, T, R3, mapX(R3, Math.log10(r), L0, L1), T.fg, "", 0, [1, 0]);
      plotLines(ctx, R3, xs, [{ y: mU, c: T.amber, w: 2.2 }, { y: mP, c: T.E, w: 2.2 }], L0, L1, 0, 1.05);
      title(ctx, T, "Model match vs user distance", R3.x, R3.y - 10);
      legend(ctx, T, R3.x + R3.w - 74, R3.y + R3.h - 22, [[T.amber, "USW", "line"], [T.E, "PW", "line"]]);
      // power vs N at current position
      const nx = [], gN = [], gP = [], G0 = Math.pow(lam / (4 * Math.PI * r), 2);
      for (let i = 0; i <= 60; i++) {
        const lnn = 5 * i / 60, M = Math.max(1, Math.round(Math.pow(10, lnn))), yy = ulaPos(M, d), q = elDist(yy, r, th);
        let s = 0; for (let n = 0; n < M; n++) s += Math.pow(lam / (4 * Math.PI * q[n]), 2);
        nx.push(lnn); gN.push(Math.log10(s)); gP.push(Math.log10(M * G0));
      }
      const yA = Math.floor(Math.min(...gN, ...gP)), yB = Math.ceil(Math.max(...gP) + 0.01);
      logAx(ctx, T, R4, 0, 5, yA, yB, "antennas N", "Σ|hₙ|² (rel. to Tx)", { lx: v => logFmt(v), fy: v => logFmt(v), ny: Math.min(6, yB - yA) });
      mark(ctx, T, R4, mapX(R4, Math.log10(N), 0, 5), T.fg, "N = " + N, 0, [1, 0]);
      plotLines(ctx, R4, nx, [{ y: gP, c: T.E, w: 2.2, dash: [6, 4] }, { y: gN, c: T.acc, w: 2.2 }], 0, 5, yA, yB);
      title(ctx, T, "Received power vs array size, user at " + fmtL(r), R4.x, R4.y - 10);
      legend(ctx, T, R4.x + 8, R4.y + 16, [[T.acc, "NUSW (exact)", "line"], [T.E, "PW / USW", "line"]]);
      const iN = Math.round(Math.log10(N) / 5 * 60);
      const cur = xs.reduce((b, v, i) => Math.abs(v - Math.log10(r)) < Math.abs(xs[b] - Math.log10(r)) ? i : b, 0);
      readout.innerHTML = `Aperture D = <b>${fmtL(D)}</b>, Rayleigh distance d_F = 2D²/λ = <b>${fmtL(dF)}</b>, 2D = ${fmtL(2 * D)}. ` +
        `At ${fmtL(r)}: element power varies by <b>${fmt(20 * Math.log10(Math.max(...aN) / Math.min(...aN)), "dB")}</b> across the array; ` +
        `largest PW phase error <b>${fmt(pun / Math.PI)}π</b> (${pun > Math.PI / 8 ? "above" : "below"} π/8). Match with the exact channel: USW <b>${mU[cur].toFixed(3)}</b>, PW <b>${mP[cur].toFixed(3)}</b>. ` +
        `Exact received power is ${fmt(10 * (gN[iN] - gP[iN]), "dB")} relative to the PW prediction.`;
    }
    upd(); onTheme(upd);
  }

  // ================================================================== C34. reactive near field of a short dipole
  function reactiveDemo(root) {
    const W = 760, H = 400, st = { lr: Math.log10(1 / (2 * Math.PI)) };
    const s0 = sl("Distance r / λ", -2, 1, 0.005, st.lr, v => fmt(Math.pow(10, v)) + " λ  (kr = " + fmt(2 * Math.PI * Math.pow(10, v)) + ")", v => { st.lr = v; upd(); });
    const b0 = button("Jump to r = λ/2π", () => { s0.inp.value = Math.log10(1 / (2 * Math.PI)); s0.inp.dispatchEvent(new Event("input")); });
    const { ctx, readout } = setup(root, W, H, [s0.row, b0],
      "Left: the size of the three terms of the dipole's electric field, 1/(kr), 1/(kr)² and 1/(kr)³, relative to each other, The third curve is also the ratio of reactive to real power flow. All three cross at kr = 1, r = λ/2π. Right: the E and H phasors at the chosen distance (the electric phasor drawn as the sum of its three terms). Far away they are in phase with |E/H| = η ≈ 377 Ω; close in, E falls 90° behind H and stored energy dominates.");
    const R1 = { x: 64, y: 30, w: 340, h: 310 }, CX = 580, CY = 190, RAD = 130;
    function upd() {
      const T = theme(), r = Math.pow(10, st.lr), kr = 2 * Math.PI * r;
      frame(ctx, T, W, H);
      const L0 = -2, L1 = 1, xs = [], t1 = [], t2 = [], t3 = [];
      for (let i = 0; i <= 200; i++) { const L = L0 + 3 * i / 200, q = 2 * Math.PI * Math.pow(10, L); xs.push(L); t1.push(-Math.log10(q)); t2.push(-2 * Math.log10(q)); t3.push(-3 * Math.log10(q)); }
      const yA = -3, yB = 5;
      logAx(ctx, T, R1, L0, L1, yA, yB, "distance r / λ", "relative size", { lx: v => logFmt(v) + "λ", fy: v => logFmt(v), ny: 8 });
      mark(ctx, T, R1, mapX(R1, Math.log10(1 / (2 * Math.PI)), L0, L1), T.H, "λ/2π", 0);
      plotLines(ctx, R1, xs, [{ y: t1, c: T.acc, w: 2.2 }, { y: t2, c: T.amber, w: 2.2 }, { y: t3, c: T.E, w: 2.2 } ], L0, L1, yA, yB);
      mark(ctx, T, R1, mapX(R1, st.lr, L0, L1), T.fg, "", 0, [1, 0]);
      legend(ctx, T, R1.x + R1.w - 168, R1.y + 16, [[T.acc, "1/(kr): radiation", "line"], [T.amber, "1/(kr)²: induction", "line"], [T.E, "1/(kr)³: quasi-static", "line"]]);
      title(ctx, T, "Dipole field terms vs distance", R1.x, R1.y - 10);
      // phasors: Eθ ∝ j/(kr) [1 + 1/(jkr) − 1/(kr)²] (drop common e^{-jkr}); Hφ ∝ j/(kr)[1 + 1/(jkr)] / η
      const a = 1 / kr, cj = (re, im) => ({ re, im });
      const e1 = cj(0, a), e2 = cj(a * a, 0), e3 = cj(0, -a * a * a);           // j a, j a·(1/(j kr)) = a², j a·(−a²) = −j a³
      const E = cj(e1.re + e2.re + e3.re, e1.im + e2.im + e3.im), Hh = cj(e2.re, e1.im);
      const mE = Math.hypot(E.re, E.im), mH = Math.hypot(Hh.re, Hh.im), sc = RAD / Math.max(mE, mH);
      ctx.strokeStyle = T.grid; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(CX, CY, RAD, 0, 7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(CX - RAD - 8, CY); ctx.lineTo(CX + RAD + 8, CY); ctx.moveTo(CX, CY - RAD - 8); ctx.lineTo(CX, CY + RAD + 8); ctx.stroke();
      let px = CX, py = CY;
      [[e1, T.acc], [e2, T.amber], [e3, T.E]].forEach(([v, c]) => { const qx = px + v.re * sc, qy = py - v.im * sc; if (Math.hypot(qx - px, qy - py) > 3) arrow(ctx, px, py, qx, qy, c, 1.6); px = qx; py = qy; });
      arrow(ctx, CX, CY, CX + E.re * sc, CY - E.im * sc, T.H, 2.8);
      arrow(ctx, CX, CY, CX + Hh.re * sc, CY - Hh.im * sc, T.fg, 2.2);
      label(ctx, T, "E", CX + E.re * sc + (E.re >= 0 ? 8 : -16), CY - E.im * sc - 4, "left", T.H, "600 12px Inter, sans-serif");
      label(ctx, T, "ηH", CX + Hh.re * sc + 8, CY - Hh.im * sc + 14, "left", T.fg, "600 12px Inter, sans-serif");
      title(ctx, T, "E and ηH phasors at r = " + fmt(r) + " λ", CX - RAD, R1.y - 10);
      const Z = { re: (E.re * Hh.re + E.im * Hh.im) / (mH * mH), im: (E.im * Hh.re - E.re * Hh.im) / (mH * mH) };
      const ang = Math.atan2(Z.im, Z.re) * 180 / Math.PI;
      readout.innerHTML = `kr = <b>${fmt(kr)}</b>. Term sizes 1 : ${fmt(a)} : ${fmt(a * a)} (relative to the radiation term). ` +
        `Wave impedance |E/H| = <b>${fmt(Math.hypot(Z.re, Z.im))} η</b> = ${fmt(377 * Math.hypot(Z.re, Z.im), "Ω")}, E lags H by <b>${fmt(-ang, "°")}</b>. ` +
        `Reactive / real power flow = 1/(kr)³ = <b>${fmt(a * a * a)}</b> → ${a > 1 ? "stored energy dominates (reactive near field)" : "radiation dominates"}.`;
    }
    upd(); onTheme(upd);
  }

  // ================================================================== C35. 1.2D, 2D and the uniform-power distance
  function ampDemo(root) {
    const W = 760, H = 440, st = { N: 128, th: 0, lr: Math.log10(1.2), g: 0.9 };
    const s0 = sl("Antennas N", 8, 512, 8, st.N, v => String(v), v => { st.N = v; upd(); });
    const s1 = sl("User angle θ", -70, 70, 1, st.th, v => v + "°", v => { st.th = v; upd(); });
    const s2 = sl("Distance r / D", Math.log10(0.2), 1, 0.002, st.lr, v => fmt(Math.pow(10, v)) + " D", v => { st.lr = v; upd(); });
    const s3 = sl("Uniform-power threshold Γ_th", 0.5, 0.99, 0.01, st.g, v => v.toFixed(2), v => { st.g = v; upd(); });
    const { ctx, readout } = setup(root, W, H, [s0.row, s1.row, s2.row, s3.row],
      "Left: the geometry to scale, with the array (vertical) and the user; antennas are coloured by the power they receive (parula, relative to the strongest). Top right: received power per antenna. Bottom right, against distance: the weakest-to-strongest power ratio Γ, the total power relative to a uniform-amplitude model, and the match of a uniform-amplitude (USW) beam with the exact channel.");
    const R0 = { x: 20, y: 34, w: 300, h: 380 }, R1 = { x: 400, y: 34, w: 330, h: 120 }, R2 = { x: 400, y: 214, w: 330, h: 180 };
    function upd() {
      const T = theme(), lam = 1, d = lam / 2, N = st.N, D = N * d, th = st.th * Math.PI / 180, r = Math.pow(10, st.lr) * D, y = ulaPos(N, d), rn = elDist(y, r, th);
      frame(ctx, T, W, H);
      // geometry
      const ext = Math.max(r * Math.cos(th), 0.6 * D), sc = Math.min((R0.w - 40) / (ext + 0.05 * D), (R0.h - 40) / Math.max(D, 2 * Math.abs(r * Math.sin(th)) + 0.2 * D, 1e-9));
      const ox = R0.x + 24, oy = R0.y + R0.h / 2;
      let pmax = 0; for (const q of rn) pmax = Math.max(pmax, 1 / (q * q));
      const ux = ox + r * Math.cos(th) * sc, uy = oy - r * Math.sin(th) * sc;
      ctx.strokeStyle = T.grid; ctx.lineWidth = 1;
      [0, N - 1].forEach(n => { ctx.beginPath(); ctx.moveTo(ox, oy - y[n] * sc); ctx.lineTo(ux, uy); ctx.stroke(); });
      for (let n = 0; n < N; n++) { const p = 1 / (rn[n] * rn[n]) / pmax; const cc = parula(Math.max(0, (p - 0.5) / 0.5)); ctx.fillStyle = `rgb(${cc[0] | 0},${cc[1] | 0},${cc[2] | 0})`; ctx.fillRect(ox - 4, oy - y[n] * sc - Math.max(1, d * sc / 2), 8, Math.max(1.5, d * sc)); }
      ctx.fillStyle = T.H; ctx.beginPath(); ctx.arc(ux, uy, 5, 0, 7); ctx.fill();
      label(ctx, T, "user", ux + 8, uy - 6, "left", T.H);
      label(ctx, T, "D", ox - 12, oy + 4, "right", T.muted);
      title(ctx, T, "Geometry (to scale), colour = 0.5 … 1 of max power", R0.x + 4, R0.y - 10);
      // per-antenna power
      const ya = [], pw = []; let lo = 1;
      for (let n = 0; n < N; n++) { ya.push(y[n] / D); const p = 1 / (rn[n] * rn[n]) / pmax; pw.push(p); lo = Math.min(lo, p); }
      const yl = Math.max(0, Math.min(0.8, Math.floor(lo * 10) / 10 - 0.1));
      axes(ctx, T, R1, -0.5, 0.5, yl, 1.02, "", "power / max", { nx: 4, ny: 3, fx: v => v === -0.5 ? "−D/2" : v === 0.5 ? "D/2" : v === 0 ? "0" : "", fy: v => v.toFixed(1) });
      hline(ctx, R1, mapY(R1, st.g, yl, 1.02), T.violet, [4, 3]);
      plotLines(ctx, R1, ya, [{ y: pw, c: T.acc, w: 2.2 }], -0.5, 0.5, yl, 1.02);
      title(ctx, T, "Power at each antenna (Γ_th dashed)", R1.x, R1.y - 10);
      // vs distance
      const L0 = Math.log10(0.2), L1 = 1, xs = [], G = [], Pr = [], Mu = []; let upd_ = NaN;
      for (let i = 0; i <= 160; i++) {
        const L = L0 + (L1 - L0) * i / 160, rr = Math.pow(10, L) * D, q = elDist(y, rr, th);
        let mn = Infinity, mx = 0, s = 0; const A = new Float64Array(N), P = new Float64Array(N), A1 = new Float64Array(N).fill(1);
        for (let n = 0; n < N; n++) { const p = 1 / (q[n] * q[n]); mn = Math.min(mn, p); mx = Math.max(mx, p); s += p; A[n] = 1 / q[n]; P[n] = -2 * Math.PI * q[n]; }
        xs.push(L); G.push(mn / mx); Pr.push(s * rr * rr / N); Mu.push(matchAP(A1, P, A, P));
        if (isNaN(upd_) && mn / mx >= st.g) upd_ = Math.pow(10, L);
      }
      const yLo = Math.max(0, Math.min(0.5, Math.floor(Math.min(...G) * 10) / 10)), yHi = Math.max(1.05, Math.ceil(Math.max(...Pr) * 20) / 20 + 0.02);
      logAx(ctx, T, R2, L0, L1, yLo, yHi, "distance r / D", "", { lx: v => logFmt(v) + " D", ny: 4, fy: v => v.toFixed(1) });
      [[1.2, "1.2D", T.amber, 0], [2, "2D", T.violet, 1]].forEach(([v, t, c, row]) => mark(ctx, T, R2, mapX(R2, Math.log10(v), L0, L1), c, t, row));
      if (isFinite(upd_)) mark(ctx, T, R2, mapX(R2, Math.log10(upd_), L0, L1), T.H, "UPD", 2);
      mark(ctx, T, R2, mapX(R2, st.lr, L0, L1), T.fg, "", 0, [1, 0]);
      plotLines(ctx, R2, xs, [{ y: G, c: T.acc, w: 2.2 }, { y: Pr, c: T.E, w: 2 }, { y: Mu, c: T.amber, w: 2, dash: [6, 4] }], L0, L1, yLo, yHi);
      legend(ctx, T, R2.x + R2.w - 160, R2.y + R2.h - 38, [[T.acc, "Γ = min/max power", "line"], [T.E, "total power / USW model", "line"], [T.amber, "USW beam match", "line"]]);
      title(ctx, T, "Amplitude effects vs distance", R2.x, R2.y - 10);
      const iC = Math.round((st.lr - L0) / (L1 - L0) * 160);
      readout.innerHTML = `At r = ${fmt(r / D)} D: Γ = <b>${fmt(G[iC])}</b> (amplitude ratio ${fmt(Math.sqrt(G[iC]))}), total power = <b>${fmt(Pr[iC])}</b> × the uniform-amplitude prediction, ` +
        `USW-beam match <b>${Mu[iC].toFixed(3)}</b>. Uniform-power distance for Γ_th = ${st.g.toFixed(2)}: <b>${isFinite(upd_) ? fmt(upd_) + " D" : "beyond 10 D"}</b>. ` +
        `Reference: cos²(π/8) = 0.854 is the power ratio at 1.2D on broadside.`;
    }
    upd(); onTheme(upd);
  }
  // ================================================================== C36. Rayleigh distance and effective Rayleigh distance
  function rayleighDemo(root) {
    const W = 760, H = 430, NX = 110, NY = 84, st = { f: 28e9, N: 256, th: 30, thr: 0.9025 };
    const p0 = selectCtrl("Carrier", BANDS, v => { st.f = +v * 1e9; regen(); }); p0.sel.value = "28";
    const s0 = sl("Antennas N (λ/2 ULA)", 16, 512, 16, st.N, v => String(v), v => { st.N = v; regen(); });
    const s1 = sl("Cut at angle θ", -75, 75, 1, st.th, v => v + "°", v => { st.th = v; draw(); });
    const p1 = selectCtrl("Acceptable gain", [["0.9025", "0.90 power (95 % amplitude, Cui–Dai)"], ["0.5", "0.5 power (−3 dB)"], ["0.99", "0.99 power (−0.04 dB)"]], v => { st.thr = +v; draw(); });
    const { ctx, readout } = setup(root, W, H, [p0.row, s0.row, s1.row, p1.row],
      "Left: the gain a far-field (plane-wave) beam achieves on the exact spherical-wave channel, over user angle and distance (distance in units of the Rayleigh distance d_F, log scale). White: the classical boundary d_F, and its angle-dependent version d_F cos²θ. Pink: where the gain falls below the acceptable level, compared with the effective Rayleigh distance 0.367 d_F cos²θ (amber). Right: a cut at one angle.");
    const R0 = { x: 64, y: 34, w: 330, h: 330 }, R1 = { x: 464, y: 34, w: 266, h: 330 }, Y0 = -2.5, Y1 = 0.5;
    let Gm = null, G = null;
    function gainAt(y, k, N, r, th) {
      const s = Math.sin(th); let re = 0, im = 0;
      for (let n = 0; n < N; n++) { const q = Math.sqrt(r * r + y[n] * y[n] - 2 * r * y[n] * s), p = k * (q - r + y[n] * s); re += Math.cos(p); im += Math.sin(p); }
      return (re * re + im * im) / (N * N);
    }
    function regen() {
      const lam = C0 / st.f, k = 2 * Math.PI / lam, N = st.N, d = lam / 2, D = N * d, dF = 2 * D * D / lam, y = ulaPos(N, d);
      Gm = new Float64Array(NX * NY);
      for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) {
        const th = (-80 + 160 * (i + 0.5) / NX) * Math.PI / 180, r = dF * Math.pow(10, Y1 - (Y1 - Y0) * (j + 0.5) / NY);
        Gm[j * NX + i] = Math.sqrt(gainAt(y, k, N, r, th));
      }
      G = { lam, k, N, D, dF, y }; draw();
    }
    function draw() {
      if (!G) return;
      const T = theme(); frame(ctx, T, W, H);
      heat(ctx, Gm, NX, NY, R0, -20, 1);
      axes(ctx, T, R0, -80, 80, Y0, Y1, "user angle θ (°)", "distance r / d_F", { nx: 4, ny: 3, fy: v => logFmt(v) });
      const curve = (fac, c, dash, lw) => {
        ctx.save(); ctx.beginPath(); ctx.rect(R0.x, R0.y, R0.w, R0.h); ctx.clip(); ctx.strokeStyle = c; ctx.lineWidth = lw || 2; ctx.setLineDash(dash || []); ctx.beginPath();
        for (let i = 0; i <= 160; i++) { const t = -80 + i, v = Math.log10(Math.max(1e-6, fac * Math.cos(t * Math.PI / 180) ** 2)); const X = mapX(R0, t, -80, 80), Yp = mapY(R0, v, Y0, Y1); i ? ctx.lineTo(X, Yp) : ctx.moveTo(X, Yp); }
        ctx.stroke(); ctx.restore();
      };
      hline(ctx, R0, mapY(R0, 0, Y0, Y1), "#fff", [2, 3], 1.4);
      curve(1, "#fff", [6, 4], 2); curve(0.367, T.amber, [], 2.4);
      // threshold contour: farthest distance where gain < threshold, per column
      ctx.save(); ctx.beginPath(); ctx.rect(R0.x, R0.y, R0.w, R0.h); ctx.clip(); ctx.strokeStyle = T.H; ctx.lineWidth = 2.4; ctx.beginPath();
      let pen = false;
      for (let i = 0; i < NX; i++) {
        let jj = -1; for (let j = 0; j < NY; j++) if (Gm[j * NX + i] ** 2 < st.thr) { jj = j; break; }
        if (jj < 0) { pen = false; continue; }
        const X = R0.x + (i + 0.5) / NX * R0.w, Yp = R0.y + jj / NY * R0.h; pen ? ctx.lineTo(X, Yp) : ctx.moveTo(X, Yp); pen = true;
      }
      ctx.stroke(); ctx.restore();
      label(ctx, T, "d_F", R0.x + 6, mapY(R0, 0, Y0, Y1) - 5, "left", "#fff", "600 10.5px Inter, sans-serif");
      title(ctx, T, "Gain of a far-field beam on the exact channel", R0.x, R0.y - 10);
      colorbar(ctx, T, R0.x + R0.w - 120, R0.y + R0.h + 38, 120, -20);
      vline(ctx, R0, mapX(R0, st.th, -80, 80), T.fg, [1, 0], 1);
      // cut
      const th = st.th * Math.PI / 180, xs = [], g = [], NP = 200; let rEdge = NaN;
      for (let i = 0; i <= NP; i++) { const L = Y0 + (Y1 - Y0) * i / NP, v = gainAt(G.y, G.k, G.N, G.dF * Math.pow(10, L), th); xs.push(L); g.push(v); }
      for (let i = NP; i >= 0; i--) if (g[i] < st.thr) { rEdge = Math.pow(10, xs[Math.min(NP, i + 1)]) * G.dF; break; }
      logAx(ctx, T, R1, Y0, Y1, 0, 1.05, "distance r / d_F", "gain (linear)", { lx: v => logFmt(v), ny: 4, fy: v => v.toFixed(1) });
      hline(ctx, R1, mapY(R1, st.thr, 0, 1.05), T.H, [4, 3]);
      const c2 = Math.cos(th) ** 2;
      mark(ctx, T, R1, mapX(R1, Math.log10(0.367 * c2), Y0, Y1), T.amber, "R_eff", 0);
      mark(ctx, T, R1, mapX(R1, Math.log10(c2), Y0, Y1), T.violet, "d_F cos²θ", 1);
      mark(ctx, T, R1, mapX(R1, 0, Y0, Y1), T.fg, "d_F", 2);
      plotLines(ctx, R1, xs, [{ y: g, c: T.E, w: 2.4 }], Y0, Y1, 0, 1.05);
      title(ctx, T, "Cut at θ = " + st.th + "°", R1.x, R1.y - 10);
      const gF = gainAt(G.y, G.k, G.N, G.dF, 0);
      readout.innerHTML = `D = ${fmtL(G.D)}, d_F = 2D²/λ = <b>${fmtL(G.dF)}</b>. At θ = ${st.th}°: the far-field beam keeps ≥ ${st.thr} of the power beyond <b>${fmtL(rEdge)}</b> ` +
        `= ${fmt(rEdge / G.dF)} d_F (effective Rayleigh distance 0.367 d_F cos²θ = ${fmtL(0.367 * c2 * G.dF)}). Gain exactly at d_F on broadside: <b>${fmt(gF)}</b>.`;
    }
    regen(); onTheme(draw);
  }

  // ================================================================== C37. EBRD: where focusing has a finite depth
  function ebrdDemo(root) {
    const W = 760, H = 430, NF = 64, NR = 360, st = { f: 28e9, N: 256, th: 0, lF: Math.log10(0.05) };
    const p0 = selectCtrl("Carrier", BANDS, v => { st.f = +v * 1e9; regen(); }); p0.sel.value = "28";
    const s0 = sl("Antennas N (λ/2 ULA)", 32, 512, 16, st.N, v => String(v), v => { st.N = v; regen(); });
    const s1 = sl("Beam angle θ", -60, 60, 1, st.th, v => v + "°", v => { st.th = v; regen(); });
    const s2 = sl("Focal distance F / d_F", -2.5, 0, 0.005, st.lF, v => fmt(Math.pow(10, v)), v => { st.lF = v; draw(); });
    const { ctx, readout } = setup(root, W, H, [p0.row, s0.row, s1.row, s2.row],
      "Left: for every focal distance F (horizontal), the range of distances along the beam that receive at least half the peak power (shaded: exact array; dashed: closed form). The interval closes on both sides only while F is below the EBRD; beyond it the far edge runs to infinity and the beam can no longer focus in range. Right: the gain along the beam for the chosen focus.");
    const R0 = { x: 64, y: 34, w: 330, h: 330 }, R1 = { x: 464, y: 34, w: 266, h: 330 }, X0 = -2.5, X1 = 0, Y0 = -3, Y1 = 1;
    let G = null;
    function axial(F, rs) {
      const { y, k, N, th } = G, wF = elDist(y, F, th), o = new Float64Array(rs.length);
      for (let i = 0; i < rs.length; i++) { const q = elDist(y, rs[i], th); let re = 0, im = 0; for (let n = 0; n < N; n++) { const p = k * (wF[n] - q[n]); re += Math.cos(p); im += Math.sin(p); } o[i] = (re * re + im * im) / (N * N); }
      return o;
    }
    function edges(F, g, rs) {
      let i0 = 0; for (let i = 1; i < rs.length; i++) if (Math.abs(rs[i] - F) < Math.abs(rs[i0] - F)) i0 = i;
      let a = i0; while (a > 0 && g[a] >= 0.5) a--; let b = i0; while (b < rs.length - 1 && g[b] >= 0.5) b++;
      return [rs[a], g[b] >= 0.5 ? Infinity : rs[b]];
    }
    function regen() {
      const lam = C0 / st.f, k = 2 * Math.PI / lam, N = st.N, d = lam / 2, D = N * d, dF = 2 * D * D / lam, th = st.th * Math.PI / 180;
      G = { lam, k, N, D, dF, th, y: ulaPos(N, d), E: Math.PI * D * D * Math.cos(th) ** 2 / (10.92 * lam) };
      const rs = []; for (let i = 0; i < NR; i++) rs.push(dF * Math.pow(10, Y0 + (Y1 - Y0) * i / (NR - 1)));
      G.rs = rs; G.band = [];
      for (let i = 0; i < NF; i++) { const F = dF * Math.pow(10, X0 + (X1 - X0) * i / (NF - 1)); G.band.push([F, ...edges(F, axial(F, rs), rs)]); }
      draw();
    }
    function draw() {
      if (!G) return;
      const T = theme(); frame(ctx, T, W, H);
      const { dF, E } = G, F = dF * Math.pow(10, st.lF);
      ctx.fillStyle = T.panel; ctx.fillRect(R0.x, R0.y, R0.w, R0.h);
      axes(ctx, T, R0, X0, X1, Y0, Y1, "focal distance F / d_F", "distance along the beam r / d_F", { nx: 3, ny: 4, fx: v => logFmt(v), fy: v => logFmt(v) });
      ctx.save(); ctx.beginPath(); ctx.rect(R0.x, R0.y, R0.w, R0.h); ctx.clip();
      ctx.fillStyle = T.dark ? "rgba(61,214,198,.30)" : "rgba(15,157,148,.25)"; ctx.beginPath();
      G.band.forEach(([f, a], i) => { const X = mapX(R0, Math.log10(f / dF), X0, X1), Yp = mapY(R0, Math.log10(a / dF), Y0, Y1); i ? ctx.lineTo(X, Yp) : ctx.moveTo(X, Yp); });
      for (let i = G.band.length - 1; i >= 0; i--) { const [f, , b] = G.band[i]; const X = mapX(R0, Math.log10(f / dF), X0, X1), Yp = isFinite(b) ? mapY(R0, Math.log10(b / dF), Y0, Y1) : R0.y - 5; ctx.lineTo(X, Yp); }
      ctx.closePath(); ctx.fill();
      // closed form
      const cf = sgn => { ctx.beginPath(); let pen = false; for (let i = 0; i <= 200; i++) { const L = X0 + (X1 - X0) * i / 200, f = dF * Math.pow(10, L), den = 1 + sgn * f / E; if (den <= 0) break; const v = f / den; const X = mapX(R0, L, X0, X1), Yp = mapY(R0, Math.log10(v / dF), Y0, Y1); pen ? ctx.lineTo(X, Yp) : ctx.moveTo(X, Yp); pen = true; } ctx.stroke(); };
      ctx.strokeStyle = T.fg; ctx.lineWidth = 1.4; ctx.setLineDash([5, 4]); cf(1); cf(-1); ctx.setLineDash([]);
      ctx.strokeStyle = T.line; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(mapX(R0, X0, X0, X1), mapY(R0, X0, Y0, Y1)); ctx.lineTo(mapX(R0, X1, X0, X1), mapY(R0, X1, Y0, Y1)); ctx.stroke();
      ctx.restore();
      mark(ctx, T, R0, mapX(R0, Math.log10(E / dF), X0, X1), T.H, "EBRD", 0);
      mark(ctx, T, R0, mapX(R0, Math.log10(0.367 * Math.cos(G.th) ** 2), X0, X1), T.amber, "R_eff", 1);
      mark(ctx, T, R0, mapX(R0, Math.log10(2 * G.D / dF), X0, X1), T.violet, "2D", 2);
      mark(ctx, T, R0, mapX(R0, st.lF, X0, X1), T.fg, "", 0, [1, 0]);
      title(ctx, T, "3 dB focal interval vs focal distance", R0.x, R0.y - 10);
      // axial cut
      const rs = [], NP = 300; for (let i = 0; i < NP; i++) rs.push(dF * Math.pow(10, Y0 + (Y1 - Y0) * i / (NP - 1)));
      const g = axial(F, rs), xs = rs.map(r => Math.log10(r / dF)), gd = Array.from(g, v => 10 * Math.log10(v + 1e-9)), [ra, rb] = edges(F, g, rs);
      logAx(ctx, T, R1, Y0, Y1, -20, 1, "distance along the beam r / d_F", "gain (dB)", { lx: v => logFmt(v), ny: 4 });
      hline(ctx, R1, mapY(R1, -3, -20, 1), T.H, [4, 3]);
      ctx.save(); ctx.fillStyle = T.dark ? "rgba(61,214,198,.18)" : "rgba(15,157,148,.14)";
      const xa = mapX(R1, Math.log10(ra / dF), Y0, Y1), xb = isFinite(rb) ? mapX(R1, Math.log10(rb / dF), Y0, Y1) : R1.x + R1.w; ctx.fillRect(xa, R1.y, xb - xa, R1.h); ctx.restore();
      plotLines(ctx, R1, xs, [{ y: gd, c: T.acc, w: 2.2 }], Y0, Y1, -20, 1);
      mark(ctx, T, R1, mapX(R1, st.lF, Y0, Y1), T.fg, "F", 0, [1, 0]);
      mark(ctx, T, R1, mapX(R1, Math.log10(E / dF), Y0, Y1), T.H, "EBRD", 1);
      title(ctx, T, "Gain along the beam, focus at " + fmtL(F), R1.x, R1.y - 10);
      const fa = F / (1 + F / E), fb = F < E ? F / (1 - F / E) : Infinity;
      readout.innerHTML = `d_F = ${fmtL(dF)}, <b>EBRD = ${fmtL(E)}</b> = ${fmt(E / dF)} d_F (≈ d_F cos²θ / ${fmt(dF * Math.cos(G.th) ** 2 / E)}). ` +
        `Focus at ${fmtL(F)}: 3 dB interval <b>${fmtL(ra)} … ${fmtL(rb)}</b> (closed form ${fmtL(fa)} … ${fmtL(fb)}), depth <b>${isFinite(rb) ? fmtL(rb - ra) : "∞"}</b>` +
        `${isFinite(rb) ? "" : ": the far side never drops by 3 dB, so the beam only steers"}.`;
    }
    regen(); onTheme(draw);
  }

  // ================================================================== C38. map of all boundaries
  function boundaryMapDemo(root) {
    const W = 760, H = 214, st = { lf: Math.log10(15e9), lD: Math.log10(0.7071), geo: "upa", th: 0 };
    const PRE = { m5g: [3.5e9, 0.8746, "upa"], g78: [7.8e9, 0.7071, "upa"], g15: [15e9, 0.7071, "upa"], mmw: [39e9, 0.1014, "upa"], u129: [15e9, 1.28, "ula"], u256: [28e9, 1.3714, "ula"] };
    const p0 = selectCtrl("Example", [["", "custom"], ["m5g", "5G mid-band panel, 3.5 GHz, 0.75 × 0.45 m"], ["g78", "Gigantic MIMO, 7.8 GHz, 0.5 × 0.5 m"], ["g15", "Gigantic MIMO, 15 GHz, 0.5 × 0.5 m"], ["mmw", "5G mmWave panel, 39 GHz, 9.4 × 3.8 cm"], ["u129", "129-element ULA, 15 GHz, 1.28 m"], ["u256", "256-element ULA, 28 GHz, 1.37 m"]], v => {
      if (!PRE[v]) return; const [f, D, g] = PRE[v];
      s0.inp.value = Math.log10(f); s0.inp.dispatchEvent(new Event("input")); s1.inp.value = Math.log10(D); s1.inp.dispatchEvent(new Event("input"));
      p1.sel.value = g; st.geo = g; p0.sel.value = v; upd();
    });
    const s0 = sl("Carrier", 9, Math.log10(300e9), 0.001, st.lf, v => fmtHz(Math.pow(10, v)), v => { st.lf = v; p0.sel.value = ""; upd(); });
    const s1 = sl("Aperture D (length, or diagonal)", -2, 1, 0.001, st.lD, v => fmtL(Math.pow(10, v)), v => { st.lD = v; p0.sel.value = ""; upd(); });
    const p1 = selectCtrl("Geometry", [["upa", "square-ish planar array"], ["ula", "linear array (ULA)"]], v => { st.geo = v; p0.sel.value = ""; upd(); });
    const s2 = sl("User angle θ", -70, 70, 1, st.th, v => v + "°", v => { st.th = v; upd(); });
    p1.sel.value = "upa";
    const { ctx, readout } = setup(root, W, H, [p0.row, s0.row, s1.row, p1.row, s2.row],
      "All the boundaries of one array on one logarithmic distance axis. The coloured strip marks what the array can do at each distance; the table below gives the formula and the value of every boundary.");
    const R = { x: 30, y: 122, w: 700, h: 46 };
    function upd() {
      const T = theme(), f = Math.pow(10, st.lf), lam = C0 / f, D = Math.pow(10, st.lD), c2 = Math.cos(st.th * Math.PI / 180) ** 2;
      const dF = 2 * D * D / lam, ebrd = (st.geo === "ula" ? 0.1438 : 0.1) * dF * c2, reff = 0.367 * dF * c2;
      const B = [
        ["λ/2π", lam / (2 * Math.PI), "λ/2π", "reactive near field of one small element ends"],
        ["0.62√(D³/λ)", 0.62 * Math.sqrt(D * D * D / lam), "0.62√(D³/λ)", "classical reactive / Fresnel-approximation bound of the whole aperture"],
        ["1.2D", 1.2 * D, "1.2D", "Fresnel approximation accurate; amplitude ratio ≥ cos(π/8) ≈ 0.92 (needs D ≥ 0.6λ)"],
        ["UPD", 1.5 * D, "1.5D (Γ_th = 0.9, broadside)", "uniform-power distance: weakest/strongest power ≥ 0.9"],
        ["2D", 2 * D, "2D", "Björnson distance: amplitude variations negligible"],
        ["EBRD", ebrd, st.geo === "ula" ? "≈ d_F cos²θ / 7" : "≈ d_F cos²θ / 10", "beamfocusing limit: beyond it, finite beam depth is impossible"],
        ["R_eff", reff, "0.367 d_F cos²θ", "far-field beam keeps 95 % amplitude (90 % power)"],
        ["d_F", dF, "2D²/λ", "Rayleigh (Fraunhofer) distance: π/8 phase error"]];
      const lo = Math.floor(Math.log10(Math.min(lam / (2 * Math.PI), 0.62 * Math.sqrt(D ** 3 / lam))) - 0.3), hi = Math.ceil(Math.log10(dF) + 0.5);
      const X = v => R.x + (Math.log10(v) - lo) / (hi - lo) * R.w;
      frame(ctx, T, W, H);
      const regions = [
        [0, lam / (2 * Math.PI), T.dark ? "#5a4a7a" : "#d9cdef", "reactive"],
        [lam / (2 * Math.PI), Math.max(1.2 * D, lam / (2 * Math.PI)), T.dark ? "#7a5a3a" : "#f6dcc0", "amplitude + curvature"],
        [Math.max(1.2 * D, lam / (2 * Math.PI)), Math.max(ebrd, 1.2 * D), T.dark ? "#1f6b63" : "#b9ebe5", "beamfocusing"],
        [Math.max(ebrd, 1.2 * D), dF, T.dark ? "#2a4f80" : "#c9dcf7", "spherical, steer only"],
        [dF, Math.pow(10, hi), T.dark ? "#3a3f48" : "#e6e9ee", "far field"]];
      regions.forEach(([a, b, c, t]) => {
        const xa = a <= 0 ? R.x : Math.max(R.x, X(a)), xb = Math.min(R.x + R.w, X(b)); if (xb - xa < 0.5) return;
        ctx.fillStyle = c; ctx.fillRect(xa, R.y, xb - xa, R.h);
        ctx.save(); ctx.beginPath(); ctx.rect(xa, R.y, xb - xa, R.h); ctx.clip();
        ctx.font = "600 10.5px Inter, sans-serif"; if (ctx.measureText(t).width + 6 < xb - xa) label(ctx, T, t, (xa + xb) / 2, R.y + R.h / 2 + 4, "center", T.fg, "600 10.5px Inter, sans-serif"); ctx.restore();
      });
      ctx.strokeStyle = T.border; ctx.strokeRect(R.x, R.y, R.w, R.h);
      ctx.fillStyle = T.muted; ctx.font = "10px Inter, sans-serif"; ctx.textAlign = "center";
      for (let e = lo; e <= hi; e++) { const x = R.x + (e - lo) / (hi - lo) * R.w; ctx.fillRect(x, R.y + R.h, 1, 4); ctx.fillText(fmtL(Math.pow(10, e)), x, R.y + R.h + 15); }
      // markers, staggered above the strip
      const cols = [T.violet, T.muted, T.amber, T.H, T.violet, T.H, T.amber, T.E], rows = [];
      B.map((b, i) => [b, i]).sort((a, b) => a[0][1] - b[0][1]).forEach(([b, i]) => {
        const x = X(b[1]); ctx.font = "600 10.5px Inter, sans-serif"; const w = ctx.measureText(b[0]).width + 8;
        let row = 0; while (rows[row] !== undefined && x - w / 2 < rows[row]) row++; rows[row] = x + w / 2;
        const yl = R.y - 14 - 17 * row;
        ctx.strokeStyle = cols[i]; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(x, yl + 3); ctx.lineTo(x, R.y + R.h); ctx.stroke();
        label(ctx, T, b[0], x, yl, "center", cols[i], "600 10.5px Inter, sans-serif");
      });
      title(ctx, T, `${st.geo === "ula" ? "Linear" : "Planar"} array, D = ${fmtL(D)}, ${fmtHz(f)} (λ = ${fmtL(lam)}), θ = ${st.th}°`, R.x, 24);
      label(ctx, T, "distance from the array centre →", R.x + R.w, R.y + R.h + 34, "right", T.muted);
      const warn = ebrd <= 1.2 * D ? `<p style="margin:4px 0"><b>No beamfocusing region:</b> the EBRD (${fmtL(ebrd)}) is closer than 1.2D. The array is too small in wavelengths (D/λ = ${fmt(D / lam)}) to focus in range.</p>` : "";
      readout.innerHTML = warn + `<table style="font-size:12px;margin:0"><tr><th>boundary</th><th>formula</th><th>value</th><th>meaning</th></tr>` +
        B.map(b => `<tr><td><b>${b[0]}</b></td><td>${b[2]}</td><td>${fmtL(b[1])}</td><td>${b[3]}</td></tr>`).join("") + `</table>`;
    }
    upd(); onTheme(upd);
  }
  // ================================================================== Part 6 helpers
  // unit-modulus near-field response exp(-jk(r_n - r)); r = Infinity gives the plane wave exp(jk y sin th)
  function nfVec(y, k, r, th) {
    const N = y.length, re = new Float64Array(N), im = new Float64Array(N), s = Math.sin(th);
    for (let n = 0; n < N; n++) {
      const p = isFinite(r) ? -k * (Math.sqrt(r * r + y[n] * y[n] - 2 * r * y[n] * s) - r) : k * y[n] * s;
      re[n] = Math.cos(p); im[n] = Math.sin(p);
    }
    return [re, im];
  }
  const g2 = (a, b) => { const [r, i] = cdot(a[0], a[1], b[0], b[1]); return r * r + i * i; };   // |a^H b|^2
  const ebrdOf = (D, lam, th) => Math.PI * D * D * Math.cos(th) ** 2 / (10.92 * lam);
  // polar codebook of a ULA: DFT angles with |u| <= umax; per angle, ranges from 2D to the EBRD with 3 dB beam-depth spacing, plus one far-field codeword
  function polarBook(N, lam, umax, os) {
    os = os || 1;
    const d = lam / 2, D = N * d, out = [];
    for (let m = 0; m < os * N; m++) {
      const u = -1 + 2 * m / (os * N); if (Math.abs(u) > umax) continue;
      const th = Math.asin(u), E = ebrdOf(D, lam, th);
      let inv = 1 / (2 * D) - 1 / E, j = 0;
      while (inv - 1 / E > 0) { out.push({ m, u, th, r: 1 / inv, j }); inv -= 2 / (os * E); j++; }
      out.push({ m, u, th, r: Infinity, j });
    }
    return out;
  }
  const dftU = (N, umax) => { const o = []; for (let m = 0; m < N; m++) { const u = -1 + 2 * m / N; if (Math.abs(u) <= umax) o.push(u); } return o; };

  // ================================================================== C39. single-user degrees of freedom in beamspace
  function dofDemo(root) {
    const W = 760, H = 420, st = { f: 28e9, N: 256, th: 0, u: 0.12 };
    const p0 = selectCtrl("Carrier", BANDS, v => { st.f = +v * 1e9; upd(); }); p0.sel.value = "28";
    const s0 = sl("Antennas N (λ/2 ULA)", 64, 512, 64, st.N, v => String(v), v => { st.N = v; upd(); });
    const s1 = sl("User angle θ", -60, 60, 1, st.th, v => v + "°", v => { st.th = v; upd(); });
    const s2 = sl("User distance (1.2D … 2 d_F)", 0, 1, 0.002, st.u, () => "", v => { st.u = v; upd(); });
    const { ctx, readout } = setup(root, W, H, [p0.row, s0.row, s1.row, s2.row],
      "Left: the gain each orthogonal DFT beam (a plane wave) collects from one near-field user. Beams within 3 dB of the strongest (teal) are the effective spatial degrees of freedom: separate plane waves the array can tell apart. Right: their number against distance, counted (solid) and from the rule D²cos²θ/(λr) (dashed).");
    const R0 = { x: 58, y: 34, w: 330, h: 320 }, R1 = { x: 452, y: 34, w: 280, h: 320 };
    function count(y, k, N, r, th, us) {
      const h = nfVec(y, k, r, th), g = us.map(u => g2(nfVec(y, k, Infinity, Math.asin(u)), h) / (N * N));
      const mx = Math.max(...g); return { g, mx, n: g.filter(v => v >= mx / 2).length };
    }
    function upd() {
      const T = theme(), lam = C0 / st.f, k = 2 * Math.PI / lam, N = st.N, D = N * lam / 2, dF = 2 * D * D / lam, th = st.th * Math.PI / 180, y = ulaPos(N, lam / 2);
      const rmin = 1.2 * D, rmax = 2 * dF, r = rmin * Math.pow(rmax / rmin, st.u), us = dftU(N, 1);
      s2.out.textContent = fmtL(r);
      frame(ctx, T, W, H);
      const c = count(y, k, N, r, th, us), s = Math.sin(th), w = Math.min(1, Math.max(10 / N, 0.8 * D * Math.cos(th) ** 2 / r + 6 / N));
      const u0 = Math.max(-1, s - w), u1 = Math.min(1, s + w);
      axes(ctx, T, R0, u0, u1, -25, 1, "beam direction u = sin θ of each DFT beam", "beam gain (dB)", { nx: 4, ny: 5, fx: v => v.toFixed(2) });
      hline(ctx, R0, mapY(R0, -3, -25, 1), T.H, [4, 3]);
      ctx.save(); ctx.beginPath(); ctx.rect(R0.x, R0.y, R0.w, R0.h); ctx.clip();
      us.forEach((u, i) => {
        if (u < u0 || u > u1) return; const dbv = 10 * Math.log10(c.g[i] / c.mx + 1e-9), X = mapX(R0, u, u0, u1);
        ctx.strokeStyle = c.g[i] >= c.mx / 2 ? T.acc : T.line; ctx.lineWidth = c.g[i] >= c.mx / 2 ? 2.4 : 1.2;
        ctx.beginPath(); ctx.moveTo(X, R0.y + R0.h); ctx.lineTo(X, mapY(R0, Math.max(-25, dbv), -25, 1)); ctx.stroke();
      });
      ctx.restore();
      mark(ctx, T, R0, mapX(R0, s, u0, u1), T.H, "user", 0);
      title(ctx, T, c.n + " DFT beam" + (c.n > 1 ? "s" : "") + " within 3 dB at " + fmtL(r), R0.x, R0.y - 10);
      // EDoF vs distance
      const L0 = Math.log10(rmin), L1 = Math.log10(rmax), xs = [], ns = [], th2 = [];
      for (let i = 0; i <= 48; i++) { const L = L0 + (L1 - L0) * i / 48, rr = Math.pow(10, L); xs.push(L); ns.push(count(y, k, N, rr, th, us).n); th2.push(Math.max(1, D * D * Math.cos(th) ** 2 / (lam * rr))); }
      const top = Math.max(...ns, ...th2) * 1.1;
      logAx(ctx, T, R1, L0, L1, 0, top, "user distance", "effective DoF", { ny: 4, fy: v => v.toFixed(0) });
      mark(ctx, T, R1, mapX(R1, Math.log10(2 * D), L0, L1), T.violet, "2D", 0);
      mark(ctx, T, R1, mapX(R1, Math.log10(ebrdOf(D, lam, th)), L0, L1), T.H, "EBRD", 1);
      mark(ctx, T, R1, mapX(R1, Math.log10(dF), L0, L1), T.fg, "d_F", 0);
      mark(ctx, T, R1, mapX(R1, Math.log10(r), L0, L1), T.fg, "", 0, [1, 0]);
      plotLines(ctx, R1, xs, [{ y: th2, c: T.amber, w: 1.6, dash: [6, 4] }, { y: ns, c: T.acc, w: 2.4 }], L0, L1, 0, top);
      title(ctx, T, "Effective DoF vs distance", R1.x, R1.y - 10);
      readout.innerHTML = `D = ${fmtL(D)}, d_F = ${fmtL(dF)}, EBRD = ${fmtL(ebrdOf(D, lam, th))}. At ${fmtL(r)} and θ = ${st.th}°: <b>${c.n}</b> DFT beams within 3 dB ` +
        `(rule D²cos²θ/(λr) = ${fmt(D * D * Math.cos(th) ** 2 / (lam * r))}). The strongest single beam collects <b>${fmt(10 * Math.log10(c.mx), "dB")}</b> relative to a beam focused on the user.`;
    }
    upd(); onTheme(upd);
  }

  // ================================================================== C40. line-of-sight MIMO between two arrays
  function losMimoDemo(root) {
    const W = 760, H = 430, lam = C0 / 28e9, k = 2 * Math.PI / lam, st = { nt: 8, nr: 32, sp: 0.5, lr: -0.6, snr: 20 };
    const s0 = sl("Transmit antennas", 2, 16, 1, st.nt, v => String(v), v => { st.nt = v; upd(); });
    const s1 = sl("Receive antennas", 2, 64, 1, st.nr, v => String(v), v => { st.nr = v; upd(); });
    const s2 = sl("Element spacing (both arrays)", -0.301, 1, 0.001, Math.log10(st.sp), v => fmt(Math.pow(10, v)) + " λ", v => { st.sp = Math.pow(10, v); upd(); });
    const s3 = sl("Distance r / (D_t D_r / λ)", -2.5, 0.7, 0.005, st.lr, v => fmt(Math.pow(10, v)), v => { st.lr = v; upd(); });
    const s4 = sl("SNR", -10, 40, 1, st.snr, v => v + " dB", v => { st.snr = v; upd(); });
    const { ctx, readout } = setup(root, W, H, [s0.row, s1.row, s2.row, s3.row, s4.row],
      "Two parallel linear arrays face each other in free space at 28 GHz. Left: the eigenvalues of HᴴH (the power gains of the spatial streams) relative to the strongest. Right, top: the effective number of streams (Σλ)²/Σλ² against distance, with the rule D_t D_r/(λr). Right, bottom: capacity with water-filling against distance, and the single-stream (beamforming) capacity.");
    const R0 = { x: 58, y: 34, w: 300, h: 340 }, R1 = { x: 452, y: 34, w: 280, h: 140 }, R2 = { x: 452, y: 234, w: 280, h: 140 };
    function eig(r) {
      const yt = ulaPos(st.nt, st.sp * lam), yr = ulaPos(st.nr, st.sp * lam), n = Math.min(st.nt, st.nr), big = st.nt <= st.nr;
      const Hr = new Float64Array(st.nr * st.nt), Hi = new Float64Array(st.nr * st.nt);
      for (let a = 0; a < st.nr; a++) for (let b = 0; b < st.nt; b++) { const dd = Math.sqrt(r * r + (yr[a] - yt[b]) ** 2), p = -k * (dd - r); Hr[a * st.nt + b] = Math.cos(p); Hi[a * st.nt + b] = Math.sin(p); }
      const Gr = new Float64Array(n * n), Gi = new Float64Array(n * n);
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        let sr = 0, si = 0;
        if (big) for (let a = 0; a < st.nr; a++) { const ar = Hr[a * st.nt + i], ai = -Hi[a * st.nt + i], br = Hr[a * st.nt + j], bi = Hi[a * st.nt + j]; sr += ar * br - ai * bi; si += ar * bi + ai * br; }
        else for (let b = 0; b < st.nt; b++) { const ar = Hr[i * st.nt + b], ai = Hi[i * st.nt + b], br = Hr[j * st.nt + b], bi = -Hi[j * st.nt + b]; sr += ar * br - ai * bi; si += ar * bi + ai * br; }
        Gr[i * n + j] = sr; Gi[i * n + j] = si;
      }
      return hermEigs(Gr, Gi, n);
    }
    function wfCap(l, P) {
      const g = l.filter(v => v > 1e-12).sort((a, b) => b - a);
      for (let m = g.length; m >= 1; m--) { let s = 0; for (let i = 0; i < m; i++) s += 1 / g[i]; const mu = (P + s) / m; if (mu > 1 / g[m - 1]) { let c = 0; for (let i = 0; i < m; i++) c += Math.log2(mu * g[i]); return c; } }
      return 0;
    }
    const edof = l => { let a = 0, b = 0; for (const v of l) { a += v; b += v * v; } return a * a / b; };
    function upd() {
      const T = theme(), Dt = st.nt * st.sp * lam, Dr = st.nr * st.sp * lam, R = Dt * Dr / lam, r = R * Math.pow(10, st.lr), P = Math.pow(10, st.snr / 10);
      const l = eig(r), mx = Math.max(...l), n = l.length;
      frame(ctx, T, W, H);
      axes(ctx, T, R0, 0, n, -40, 2, "stream index", "eigenvalue (dB rel. strongest)", { nx: Math.min(n, 8), ny: 6, fx: v => v === 0 ? "" : String(v) });
      const bw = R0.w / n;
      l.forEach((v, i) => { const dbv = Math.max(-40, 10 * Math.log10(v / mx + 1e-12)); ctx.fillStyle = dbv > -10 ? T.acc : T.line; const Y = mapY(R0, dbv, -40, 2); ctx.fillRect(R0.x + i * bw + bw * 0.15, Y, bw * 0.7, R0.y + R0.h - Y); });
      title(ctx, T, "Stream gains at r = " + fmtL(r), R0.x, R0.y - 10);
      const L0 = -2.5, L1 = 0.7, xs = [], es = [], rule = [], cw = [], c1 = [];
      for (let i = 0; i <= 40; i++) {
        const L = L0 + (L1 - L0) * i / 40, rr = R * Math.pow(10, L), ll = eig(rr);
        xs.push(L); es.push(edof(ll)); rule.push(Math.min(n, Math.max(1, 1 / Math.pow(10, L)))); cw.push(wfCap(ll, P)); c1.push(Math.log2(1 + P * Math.max(...ll)));
      }
      const top = n * 1.1;
      logAx(ctx, T, R1, L0, L1, 0, top, "", "effective streams", { lx: v => logFmt(v), ny: 4, fy: v => v.toFixed(0) });
      mark(ctx, T, R1, mapX(R1, 0, L0, L1), T.H, "D_tD_r/λ", 0);
      mark(ctx, T, R1, mapX(R1, st.lr, L0, L1), T.fg, "", 0, [1, 0]);
      plotLines(ctx, R1, xs, [{ y: rule, c: T.amber, w: 1.6, dash: [6, 4] }, { y: es, c: T.acc, w: 2.4 }], L0, L1, 0, top);
      title(ctx, T, "Effective number of streams vs r", R1.x, R1.y - 10);
      const cm = Math.max(...cw) * 1.1;
      logAx(ctx, T, R2, L0, L1, 0, cm, "distance r / (D_t D_r / λ)", "bit/s/Hz", { lx: v => logFmt(v), ny: 4, fy: v => v.toFixed(0) });
      mark(ctx, T, R2, mapX(R2, st.lr, L0, L1), T.fg, "", 0, [1, 0]);
      plotLines(ctx, R2, xs, [{ y: c1, c: T.E, w: 2, dash: [6, 4] }, { y: cw, c: T.acc, w: 2.4 }], L0, L1, 0, cm);
      legend(ctx, T, R2.x + R2.w - 120, R2.y + 16, [[T.acc, "all streams", "line"], [T.E, "one stream", "line"]]);
      title(ctx, T, "Capacity at " + st.snr + " dB", R2.x, R2.y - 10);
      readout.innerHTML = `D_t = ${fmtL(Dt)}, D_r = ${fmtL(Dr)}, D_tD_r/λ = <b>${fmtL(R)}</b>; Rayleigh distance of the larger array ${fmtL(2 * Math.max(Dt, Dr) ** 2 / lam)}. ` +
        `At ${fmtL(r)}: <b>${fmt(edof(l))}</b> effective streams (rule ${fmt(Math.min(n, Math.max(1, R / r)))}), capacity <b>${fmt(wfCap(l, P), "bit/s/Hz")}</b> against ${fmt(Math.log2(1 + P * mx), "bit/s/Hz")} for a single beam.`;
    }
    upd(); onTheme(upd);
  }

  // ================================================================== C41. angle versus range multiplexing (LDMA)
  function ldmaDemo(root) {
    const W = 760, H = 430, lam = C0 / 15e9, k = 2 * Math.PI / lam, st = { N: 129, K: 4, mode: "range", th: 0, snr: 10, pre: "zf" };
    const s0 = sl("Antennas N (λ/2 ULA, 15 GHz)", 33, 257, 32, st.N, v => String(v) + "  (D = " + fmtL(v * lam / 2) + ")", v => { st.N = v; upd(); });
    const s1 = sl("Users K", 2, 8, 1, st.K, v => String(v), v => { st.K = v; upd(); });
    const p0 = selectCtrl("Users placed", [["range", "same angle, spread in range"], ["angle", "same range, spread in angle"]], v => { st.mode = v; upd(); });
    const s2 = sl("Common angle θ (range mode)", -60, 60, 1, st.th, v => v + "°", v => { st.th = v; upd(); });
    const p1 = selectCtrl("Precoder", [["zf", "regularised zero forcing"], ["mrt", "maximum ratio"]], v => { st.pre = v; upd(); });
    const s3 = sl("Transmit SNR per user", -10, 30, 1, st.snr, v => v + " dB", v => { st.snr = v; upd(); });
    const { ctx, readout } = setup(root, W, H, [s0.row, s1.row, p0.row, s2.row, p1.row, s3.row],
      "Left: the gain of each user's beam along the line on which the users sit (range mode: along the beam axis; angle mode: across angles at a fixed range), with the users marked. Users in range are placed one 3 dB beam depth apart, starting at 2D. Right: each user's rate when the base station uses the exact near-field channels (teal) or plane-wave (far-field) models of them (blue).");
    const R0 = { x: 58, y: 34, w: 360, h: 330 }, R1 = { x: 480, y: 34, w: 252, h: 330 };
    function chanMat(y, users) {
      const N = y.length, K = users.length, Hr = new Float64Array(N * K), Hi = new Float64Array(N * K);
      users.forEach((us, j) => { const [a, b] = nfVec(y, k, us.r, us.th); for (let n = 0; n < N; n++) { Hr[n * K + j] = a[n]; Hi[n * K + j] = b[n]; } });
      return [Hr, Hi];
    }
    function upd() {
      const T = theme(), N = st.N, K = st.K, D = N * lam / 2, dF = 2 * D * D / lam, y = ulaPos(N, lam / 2), P = K * Math.pow(10, st.snr / 10);
      const users = [];
      let bins = 0;
      if (st.mode === "range") {
        const th = st.th * Math.PI / 180, E = ebrdOf(D, lam, th);
        let inv = 1 / (2 * D) - 1 / E;
        for (let j = 0; j < K; j++) { if (inv - 1 / E > 0) { users.push({ r: 1 / inv, th }); bins++; } else users.push({ r: E * (1.5 + j), th }); inv -= 2 / E; }
      } else {
        const r = 0.367 * dF;
        for (let j = 0; j < K; j++) users.push({ r, th: Math.asin((j - (K - 1) / 2) * 2 / N) });
      }
      const [Hr, Hi] = chanMat(y, users), [Fr, Fi] = chanMat(y, users.map(u => ({ r: Infinity, th: u.th })));
      const pre = st.pre === "zf" ? "rzf" : st.pre, preF = pre;
      const [Wr, Wi] = precoder(Hr, Hi, N, K, pre, P), [Vr, Vi] = precoder(Fr, Fi, N, K, preF, P);
      const sN = dlSinr(Hr, Hi, Wr, Wi, N, K, P).sinr, sF = dlSinr(Hr, Hi, Vr, Vi, N, K, P).sinr;
      const rN = sN.map(v => Math.log2(1 + v)), rF = sF.map(v => Math.log2(1 + v)), sum = a => a.reduce((x, z) => x + z, 0);
      frame(ctx, T, W, H);
      const cols = UCOL(T);
      // beam cuts
      const col = (Ar, Ai, j) => { const re = new Float64Array(N), im = new Float64Array(N); let nn = 0; for (let n = 0; n < N; n++) { re[n] = Ar[n * K + j]; im[n] = Ai[n * K + j]; nn += re[n] ** 2 + im[n] ** 2; } nn = Math.sqrt(nn); for (let n = 0; n < N; n++) { re[n] /= nn; im[n] /= nn; } return [re, im]; };
      const xs = [], curves = [];
      if (st.mode === "range") {
        const L0 = Math.log10(1.5 * D), L1 = Math.log10(2 * dF);
        for (let i = 0; i <= 160; i++) xs.push(L0 + (L1 - L0) * i / 160);
        for (let j = 0; j < K; j++) { const w = col(Wr, Wi, j); curves.push({ y: xs.map(L => 10 * Math.log10(g2(w, nfVec(y, k, Math.pow(10, L), users[0].th)) / N + 1e-9)), c: cols[j % cols.length], w: 1.8 }); }
        logAx(ctx, T, R0, L0, L1, -25, 1, "distance along the beam", "gain (dB)", { ny: 5 });
        plotLines(ctx, R0, xs, curves, L0, L1, -25, 1);
        users.forEach((u, j) => mark(ctx, T, R0, mapX(R0, Math.log10(u.r), L0, L1), cols[j % cols.length], "", 0, [2, 2]));
        mark(ctx, T, R0, mapX(R0, Math.log10(ebrdOf(D, lam, users[0].th)), L0, L1), T.H, "EBRD", 0);
        title(ctx, T, "Each user's beam along the common direction", R0.x, R0.y - 10);
      } else {
        const r = users[0].r, ua = -K / N * 1.6, ub = K / N * 1.6;
        for (let i = 0; i <= 160; i++) xs.push(ua + (ub - ua) * i / 160);
        for (let j = 0; j < K; j++) { const w = col(Wr, Wi, j); curves.push({ y: xs.map(u => 10 * Math.log10(g2(w, nfVec(y, k, r, Math.asin(u))) / N + 1e-9)), c: cols[j % cols.length], w: 1.8 }); }
        axes(ctx, T, R0, ua, ub, -25, 1, "sin θ at r = " + fmtL(r), "gain (dB)", { nx: 4, ny: 5, fx: v => v.toFixed(3) });
        plotLines(ctx, R0, xs, curves, ua, ub, -25, 1);
        users.forEach((u, j) => mark(ctx, T, R0, mapX(R0, Math.sin(u.th), ua, ub), cols[j % cols.length], "", 0, [2, 2]));
        title(ctx, T, "Each user's beam across angle", R0.x, R0.y - 10);
      }
      hline(ctx, R0, mapY(R0, -3, -25, 1), T.line, [4, 3]);
      // rates
      const top = Math.max(1, ...rN, ...rF) * 1.15, bw = R1.w / K;
      axes(ctx, T, R1, 0, K, 0, top, "user", "rate (bit/s/Hz)", { nx: K, ny: 4, fx: v => v === 0 ? "" : String(v), fy: v => v.toFixed(0) });
      for (let j = 0; j < K; j++) {
        const x = R1.x + j * bw;
        ctx.fillStyle = T.acc; ctx.fillRect(x + bw * 0.12, mapY(R1, rN[j], 0, top), bw * 0.36, R1.y + R1.h - mapY(R1, rN[j], 0, top));
        ctx.fillStyle = T.E; ctx.fillRect(x + bw * 0.52, mapY(R1, rF[j], 0, top), bw * 0.36, R1.y + R1.h - mapY(R1, rF[j], 0, top));
      }
      legend(ctx, T, R1.x + 8, R1.y + 16, [[T.acc, "near-field model: " + fmt(sum(rN)), ""], [T.E, "far-field model: " + fmt(sum(rF)), ""]]);
      title(ctx, T, "Per-user rate (sum in legend)", R1.x, R1.y - 10);
      const binsTot = st.mode === "range" ? (function () { const E = ebrdOf(D, lam, st.th * Math.PI / 180); let c = 0, inv = 1 / (2 * D) - 1 / E; while (inv - 1 / E > 0) { c++; inv -= 2 / E; } return c; })() : 0;
      readout.innerHTML = (st.mode === "range" ? `Range bins of one 3 dB beam depth between 2D and the EBRD at θ = ${st.th}°: <b>${binsTot}</b>` + (K > binsTot ? ` (fewer than the ${K} users: the extra users sit beyond the EBRD)` : "") + `. ` :
        `Users ${fmt(2 / N, "")} apart in sin θ (one DFT beam) at ${fmtL(users[0].r)} = 0.367 d_F, where plane waves are already a good model. `) +
        `Sum rate with ${st.pre === "zf" ? "regularised zero forcing" : "maximum ratio"} built from the exact channels: <b>${fmt(sum(rN), "bit/s/Hz")}</b>; built from plane-wave models of the same users: <b>${fmt(sum(rF), "bit/s/Hz")}</b>.`;
    }
    upd(); onTheme(upd);
  }
  // ================================================================== C42. the polar codebook: angles from the DFT grid, ranges one beam depth apart
  function polarDemo(root) {
    const W = 760, H = 430, st = { f: 28e9, N: 256, th: 0 };
    const p0 = selectCtrl("Carrier", BANDS, v => { st.f = +v * 1e9; upd(); }); p0.sel.value = "28";
    const s0 = sl("Antennas N (λ/2 ULA)", 64, 512, 64, st.N, v => String(v), v => { st.N = v; upd(); });
    const s1 = sl("Show the range cut at θ", -60, 60, 1, st.th, v => v + "°", v => { st.th = v; upd(); });
    const { ctx, readout } = setup(root, W, H, [p0.row, s0.row, s1.row],
      "Left: every codeword of the polar codebook over angle (±60°) and distance (log scale). Angles come from the DFT grid; at each angle the distances start at 2D and step outward by one 3 dB beam depth until the EBRD (red curve), followed by a single far-field codeword (top row). Right: the gain of the codewords at one angle along the beam: neighbouring beams cross at −3 dB, so they tile the range axis without gaps.");
    const R0 = { x: 58, y: 34, w: 340, h: 330 }, R1 = { x: 462, y: 34, w: 270, h: 330 };
    function upd() {
      const T = theme(), lam = C0 / st.f, k = 2 * Math.PI / lam, N = st.N, D = N * lam / 2, dF = 2 * D * D / lam, y = ulaPos(N, lam / 2);
      const book = polarBook(N, lam, Math.sin(Math.PI / 3)), Y0 = Math.log10(1.5 * D), Y1 = Math.log10(dF * 1.5);
      frame(ctx, T, W, H);
      ctx.fillStyle = T.panel; ctx.fillRect(R0.x, R0.y, R0.w, R0.h);
      axes(ctx, T, R0, -60, 60, Y0, Y1, "angle θ (°)", "distance", { nx: 4, ny: Math.max(2, Math.round(Y1 - Y0)), fy: v => Math.abs(v - Math.round(v)) < 1e-6 ? fmtL(Math.pow(10, v)) : "" });
      const crv = (fn, c, dash) => { ctx.save(); ctx.beginPath(); ctx.rect(R0.x, R0.y, R0.w, R0.h); ctx.clip(); ctx.strokeStyle = c; ctx.lineWidth = 1.8; ctx.setLineDash(dash || []); ctx.beginPath(); for (let i = 0; i <= 120; i++) { const t = -60 + i, X = mapX(R0, t, -60, 60), Yp = mapY(R0, Math.log10(fn(t * Math.PI / 180)), Y0, Y1); i ? ctx.lineTo(X, Yp) : ctx.moveTo(X, Yp); } ctx.stroke(); ctx.restore(); };
      crv(t => ebrdOf(D, lam, t), T.H); crv(() => 2 * D, T.violet, [4, 3]); crv(() => dF, T.fg, [2, 3]);
      ctx.fillStyle = T.acc;
      book.forEach(c => { const X = mapX(R0, c.th * 180 / Math.PI, -60, 60), Yp = isFinite(c.r) ? mapY(R0, Math.log10(c.r), Y0, Y1) : R0.y + 4; ctx.fillRect(X - 1.2, Yp - 1.2, 2.4, 2.4); });
      label(ctx, T, "far-field row", R0.x + 4, R0.y + 15, "left", T.muted);
      label(ctx, T, "EBRD", R0.x + R0.w / 2, mapY(R0, Math.log10(ebrdOf(D, lam, 0)), Y0, Y1) - 5, "center", T.H, "600 10px Inter, sans-serif");
      label(ctx, T, "2D", R0.x + 6, mapY(R0, Math.log10(2 * D), Y0, Y1) - 4, "left", T.violet, "600 10px Inter, sans-serif");
      label(ctx, T, "d_F", R0.x + R0.w - 6, mapY(R0, Math.log10(dF), Y0, Y1) - 4, "right", T.fg, "600 10px Inter, sans-serif");
      title(ctx, T, "Polar codebook: " + book.length + " codewords", R0.x, R0.y - 10);
      // range cut at the nearest DFT angle
      const ths = [...new Set(book.map(c => c.th))], th = ths.reduce((b, v) => Math.abs(v - st.th * Math.PI / 180) < Math.abs(b - st.th * Math.PI / 180) ? v : b, ths[0]);
      const cw = book.filter(c => c.th === th), L0 = Y0, L1 = Y1, xs = [];
      for (let i = 0; i <= 200; i++) xs.push(L0 + (L1 - L0) * i / 200);
      const cols = [T.acc, T.E, T.amber, T.violet, T.H];
      const curves = cw.map((c, j) => { const w = nfVec(y, k, c.r, th); return { y: xs.map(L => 10 * Math.log10(g2(w, nfVec(y, k, Math.pow(10, L), th)) / (N * N) + 1e-9)), c: cols[j % cols.length], w: 1.8 }; });
      logAx(ctx, T, R1, L0, L1, -15, 1, "distance along the beam", "gain (dB)", { ny: 4 });
      hline(ctx, R1, mapY(R1, -3, -15, 1), T.H, [4, 3]);
      plotLines(ctx, R1, xs, curves, L0, L1, -15, 1);
      mark(ctx, T, R1, mapX(R1, Math.log10(ebrdOf(D, lam, th)), L0, L1), T.H, "EBRD", 0);
      title(ctx, T, cw.length + " codewords at θ = " + fmt(th * 180 / Math.PI, "°"), R1.x, R1.y - 10);
      // neighbour correlation
      let cmax = 0; for (let j = 1; j < cw.length; j++) cmax = Math.max(cmax, Math.sqrt(g2(nfVec(y, k, cw[j - 1].r, th), nfVec(y, k, cw[j].r, th))) / N);
      const nAng = ths.length, b0 = book.filter(c => Math.abs(c.u) < 1e-9).length;
      readout.innerHTML = `${nAng} angles × up to ${b0} distances = <b>${book.length} codewords</b> (a far-field DFT codebook over the same angles has ${nAng}). ` +
        `D = ${fmtL(D)}, 2D = ${fmtL(2 * D)}, EBRD at broadside = ${fmtL(ebrdOf(D, lam, 0))}, d_F = ${fmtL(dF)}. ` +
        `Largest correlation between neighbouring codewords at this angle: <b>${fmt(cmax)}</b>.`;
    }
    upd(); onTheme(upd);
  }

  // ================================================================== C43. hybrid-array channel estimation with OMP on a polar or a DFT dictionary
  function ompDemo(root) {
    const W = 760, H = 450, lam = C0 / 28e9, k = 2 * Math.PI / lam, N = 64, NRF = 4, D = N * lam / 2, dF = 2 * D * D / lam;
    const y = ulaPos(N, lam / 2), st = { Q: 6, L: 3, snr: 10, dict: "polar", seed: 1 };
    const s0 = sl("Pilot slots Q (×4 RF chains = measurements)", 1, 16, 1, st.Q, v => v + "  (" + 4 * v + " of " + N + ")", v => { st.Q = v; run(true); });
    const s1 = sl("Paths L", 1, 4, 1, st.L, v => String(v), v => { st.L = v; run(true); });
    const s2 = sl("SNR per antenna", -10, 30, 1, st.snr, v => v + " dB", v => { st.snr = v; run(true); });
    const p0 = selectCtrl("Dictionary", [["polar", "polar, 2× oversampled (angle × distance)"], ["dft", "DFT, 2× oversampled (angle only)"]], v => { st.dict = v; run(false); });
    const b0 = button("New channel", () => { st.seed++; run(false); });
    const { ctx, readout } = setup(root, W, H, [s0.row, s1.row, s2.row, p0.row, b0],
      "A 64-element array at 28 GHz with 4 RF chains estimates a near-field channel of L paths (red triangles) from Q pilot slots, using orthogonal matching pursuit. Left: the dictionary over angle and distance, shaded by how strongly each codeword correlates with the received pilots in the first iteration; circles mark the codewords OMP picked. Right, top: estimation error against the number of pilot slots for both dictionaries (average of random channels). Right, bottom: the residual energy after each iteration and the noise level at which OMP stops.");
    const R0 = { x: 58, y: 34, w: 330, h: 370 }, R1 = { x: 462, y: 34, w: 270, h: 160 }, R2 = { x: 462, y: 262, w: 270, h: 142 };
    const polar = polarBook(N, lam, 0.9, 2), dft = []; for (let m = 0; m < 2 * N; m++) { const u = -1 + m / N; if (Math.abs(u) <= 0.9) dft.push({ u, th: Math.asin(u), r: Infinity }); }
    const atoms = book => book.map(c => { const [a, b] = nfVec(y, k, c.r, c.th); const s = 1 / Math.sqrt(N); for (let n = 0; n < N; n++) { a[n] *= s; b[n] *= s; } return [a, b]; });
    const Apol = atoms(polar), Adft = atoms(dft);
    function trial(seed, Q, L, snr, A) {
      const rn = rng(seed * 7919 + 13), M = Q * NRF;
      // channel
      const hr = new Float64Array(N), hi = new Float64Array(N), paths = [];
      for (let l = 0; l < L; l++) {
        const th = (rn() - 0.5) * 1.6, E = ebrdOf(D, lam, th), r = 2 * D * Math.pow(Math.max(1.05, 0.9 * E / (2 * D)), rn());
        const gr = gauss(rn) / Math.SQRT2, gi = gauss(rn) / Math.SQRT2, [a, b] = nfVec(y, k, r, th); paths.push({ th, r });
        for (let n = 0; n < N; n++) { hr[n] += (gr * a[n] - gi * b[n]) / Math.sqrt(N); hi[n] += (gr * b[n] + gi * a[n]) / Math.sqrt(N); }
      }
      let hn = 0; for (let n = 0; n < N; n++) hn += hr[n] ** 2 + hi[n] ** 2;
      // combiners: random phases, rows orthonormalised within each slot (= noise whitening)
      const Wr = [], Wi = [];
      for (let q = 0; q < Q; q++) {
        const blk = [];
        for (let i = 0; i < NRF; i++) {
          let ar = new Float64Array(N), ai = new Float64Array(N);
          for (let n = 0; n < N; n++) { const p = 2 * Math.PI * rn(); ar[n] = Math.cos(p); ai[n] = Math.sin(p); }
          for (const [br, bi] of blk) { const [cr, ci] = cdot(br, bi, ar, ai); for (let n = 0; n < N; n++) { ar[n] -= cr * br[n] - ci * bi[n]; ai[n] -= cr * bi[n] + ci * br[n]; } }
          let nn = 0; for (let n = 0; n < N; n++) nn += ar[n] ** 2 + ai[n] ** 2; nn = Math.sqrt(nn); for (let n = 0; n < N; n++) { ar[n] /= nn; ai[n] /= nn; }
          blk.push([ar, ai]); Wr.push(ar); Wi.push(ai);
        }
      }
      const s2n = hn / N / Math.pow(10, snr / 10), yr = new Float64Array(M), yi = new Float64Array(M);
      for (let i = 0; i < M; i++) { const [cr, ci] = cdot(Wr[i], Wi[i], hr, hi); yr[i] = cr + gauss(rn) * Math.sqrt(s2n / 2); yi[i] = ci + gauss(rn) * Math.sqrt(s2n / 2); }
      // projected dictionary Psi = W conj... rows: w_i^H a_s
      const S = A.length, Pr = new Float64Array(M * S), Pi = new Float64Array(M * S), nrm = new Float64Array(S);
      for (let s = 0; s < S; s++) { let q = 0; for (let i = 0; i < M; i++) { const [cr, ci] = cdot(Wr[i], Wi[i], A[s][0], A[s][1]); Pr[i * S + s] = cr; Pi[i * S + s] = ci; q += cr * cr + ci * ci; } nrm[s] = Math.sqrt(q) || 1; }
      const rr = Float64Array.from(yr), ri = Float64Array.from(yi), sup = [], resE = [], first = new Float64Array(S);
      let x = null; const thr = M * s2n;
      let e = 0; for (let i = 0; i < M; i++) e += rr[i] ** 2 + ri[i] ** 2; resE.push(e);
      for (let it = 0; it < Math.min(M, 10) && e > thr; it++) {
        let best = -1, bv = -1;
        for (let s = 0; s < S; s++) { let cr = 0, ci = 0; for (let i = 0; i < M; i++) { const pr = Pr[i * S + s], pi = -Pi[i * S + s]; cr += pr * rr[i] - pi * ri[i]; ci += pr * ri[i] + pi * rr[i]; } const v = (cr * cr + ci * ci) / (nrm[s] * nrm[s]); if (it === 0) first[s] = v; if (v > bv && !sup.includes(s)) { bv = v; best = s; } }
        sup.push(best); const K = sup.length;
        const Gr = new Float64Array(K * K), Gi = new Float64Array(K * K), br = new Float64Array(K), bi = new Float64Array(K);
        for (let a = 0; a < K; a++) {
          for (let b = 0; b < K; b++) { let sr = 0, si = 0; for (let i = 0; i < M; i++) { const ar = Pr[i * S + sup[a]], ai = -Pi[i * S + sup[a]], cr = Pr[i * S + sup[b]], ci = Pi[i * S + sup[b]]; sr += ar * cr - ai * ci; si += ar * ci + ai * cr; } Gr[a * K + b] = sr; Gi[a * K + b] = si; }
          let sr = 0, si = 0; for (let i = 0; i < M; i++) { const ar = Pr[i * S + sup[a]], ai = -Pi[i * S + sup[a]]; sr += ar * yr[i] - ai * yi[i]; si += ar * yi[i] + ai * yr[i]; } br[a] = sr; bi[a] = si;
        }
        for (let a = 0; a < K; a++) Gr[a * K + a] += 1e-9;
        const [Ir, Ii] = cinv(Gr, Gi, K); x = cmatvec(Ir, Ii, K, br, bi);
        e = 0;
        for (let i = 0; i < M; i++) { let sr = yr[i], si = yi[i]; for (let a = 0; a < K; a++) { const pr = Pr[i * S + sup[a]], pi = Pi[i * S + sup[a]]; sr -= pr * x[0][a] - pi * x[1][a]; si -= pr * x[1][a] + pi * x[0][a]; } rr[i] = sr; ri[i] = si; e += sr * sr + si * si; }
        resE.push(e);
      }
      let err = 0;
      for (let n = 0; n < N; n++) { let sr = hr[n], si = hi[n]; sup.forEach((s, a) => { sr -= A[s][0][n] * x[0][a] - A[s][1][n] * x[1][a]; si -= A[s][0][n] * x[1][a] + A[s][1][n] * x[0][a]; }); err += sr * sr + si * si; }
      return { nmse: err / hn, sup, paths, resE, thr, first };
    }
    const QS = [1, 2, 3, 4, 6, 8, 12, 16];
    let curve = null;
    function run(recurve) {
      if (recurve || !curve) {
        curve = { polar: [], dft: [] };
        for (const Q of QS) for (const [nm, A] of [["polar", Apol], ["dft", Adft]]) { let s = 0; for (let t = 0; t < 6; t++) s += trial(100 + t, Q, st.L, st.snr, A).nmse; curve[nm].push(10 * Math.log10(s / 6)); }
      }
      draw();
    }
    function draw() {
      const T = theme(), book = st.dict === "polar" ? polar : dft, A = st.dict === "polar" ? Apol : Adft, res = trial(st.seed, st.Q, st.L, st.snr, A);
      frame(ctx, T, W, H);
      const Y0 = Math.log10(1.5 * D), Y1 = Math.log10(dF * 1.5);
      ctx.fillStyle = T.panel; ctx.fillRect(R0.x, R0.y, R0.w, R0.h);
      axes(ctx, T, R0, -65, 65, Y0, Y1, "angle θ (°)", "distance", { nx: 4, ny: 3, fy: v => Math.abs(v - Math.round(v)) < 1e-6 ? fmtL(Math.pow(10, v)) : "" });
      const fm = Math.max(...res.first) || 1, pos = c => [mapX(R0, c.th * 180 / Math.PI, -65, 65), isFinite(c.r) ? mapY(R0, Math.log10(c.r), Y0, Y1) : R0.y + 6];
      book.forEach((c, s) => { const [X, Yp] = pos(c), v = res.first[s] / fm, cc = parula(v); ctx.fillStyle = `rgb(${cc[0] | 0},${cc[1] | 0},${cc[2] | 0})`; const z = 2 + 3 * v; ctx.fillRect(X - z / 2, Yp - z / 2, z, z); });
      res.sup.forEach(s => { const [X, Yp] = pos(book[s]); ctx.strokeStyle = T.fg; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(X, Yp, 7, 0, 7); ctx.stroke(); });
      res.paths.forEach(p => { const [X, Yp] = pos(p); ctx.fillStyle = T.H; ctx.beginPath(); ctx.moveTo(X, Yp - 6); ctx.lineTo(X - 5, Yp + 4); ctx.lineTo(X + 5, Yp + 4); ctx.closePath(); ctx.fill(); });
      label(ctx, T, "far-field row", R0.x + 4, R0.y + 18, "left", T.muted);
      title(ctx, T, (st.dict === "polar" ? "Polar" : "DFT") + " dictionary: " + book.length + " atoms", R0.x, R0.y - 10);
      // NMSE vs Q
      const lo = Math.floor(Math.min(...curve.polar, ...curve.dft) / 5) * 5, hiN = 2;
      axes(ctx, T, R1, 0, 16, lo, hiN, "pilot slots Q", "NMSE (dB)", { nx: 4, ny: 4 });
      plotLines(ctx, R1, QS, [{ y: curve.dft, c: T.E, w: 2 }, { y: curve.polar, c: T.acc, w: 2.4 }], 0, 16, lo, hiN);
      vline(ctx, R1, mapX(R1, st.Q, 0, 16), T.fg, [1, 0], 1);
      legend(ctx, T, R1.x + R1.w - 70, R1.y + 16, [[T.acc, "polar", "line"], [T.E, "DFT", "line"]]);
      title(ctx, T, "Estimation error (" + st.L + " paths, " + st.snr + " dB)", R1.x, R1.y - 10);
      // residual
      const e = res.resE.map(v => 10 * Math.log10(v / res.resE[0] + 1e-12)), th = 10 * Math.log10(res.thr / res.resE[0]), lo2 = Math.min(-30, Math.floor(Math.min(...e, th) / 10) * 10), n = Math.max(e.length, 4);
      axes(ctx, T, R2, 0, n, lo2, 2, "iteration", "residual (dB)", { nx: n, ny: 3, fx: v => v === n ? "" : String(v) });
      const bw = R2.w / n; e.forEach((v, i) => { ctx.fillStyle = T.acc; const Y = mapY(R2, v, lo2, 2); ctx.fillRect(R2.x + i * bw + bw * 0.2, Y, bw * 0.6, R2.y + R2.h - Y); });
      hline(ctx, R2, mapY(R2, th, lo2, 2), T.H, [4, 3]); label(ctx, T, "noise level: stop", R2.x + R2.w - 4, mapY(R2, th, lo2, 2) - 4, "right", T.H);
      title(ctx, T, "Residual energy after each pick", R2.x, R2.y - 10);
      readout.innerHTML = `${4 * st.Q} measurements for ${N} unknowns. OMP picked <b>${res.sup.length}</b> atom${res.sup.length === 1 ? "" : "s"} for ${st.L} path${st.L === 1 ? "" : "s"} and stopped when the residual reached the noise level. ` +
        `NMSE of this channel: <b>${fmt(10 * Math.log10(res.nmse), "dB")}</b>. Average at Q = ${st.Q}: polar ${fmt(curve.polar[QS.indexOf(st.Q)] ?? NaN, "dB")}, DFT ${fmt(curve.dft[QS.indexOf(st.Q)] ?? NaN, "dB")}` + (QS.includes(st.Q) ? "" : " (not on the averaged grid)") + `. EBRD = ${fmtL(ebrdOf(D, lam, 0))}, paths drawn between 2D and the EBRD.`;
    }
    run(true); onTheme(draw);
  }

  // ================================================================== C44. CI-DFT: near-field beam training with a far-field sweep
  function btDemo(root) {
    const W = 760, H = 430, lam = C0 / 28e9, k = 2 * Math.PI / lam, N = 256, D = N * lam / 2, dF = 2 * D * D / lam, y = ulaPos(N, lam / 2);
    const st = { th: 20, lr: Math.log10(6) }, umax = Math.sin(Math.PI / 3), U = dftU(N, umax), B = U.map(u => nfVec(y, k, Infinity, Math.asin(u)));
    const s0 = sl("User angle θ", -55, 55, 1, st.th, v => v + "°", v => { st.th = v; upd(); });
    const s1 = sl("User distance", Math.log10(2 * D), Math.log10(dF), 0.002, st.lr, v => fmtL(Math.pow(10, v)), v => { st.lr = v; upd(); });
    const { ctx, readout } = setup(root, W, H, [s0.row, s1.row],
      "256 antennas at 28 GHz, one RF chain. The base station sweeps its " + U.length + " far-field DFT beams; the user measures the power of each. Left: the measured gains; teal beams are within 3 dB (the angular spread), and the dashed bracket is the stored spread pattern that matches best. Right, top: true (red) and estimated (teal) user position. Right, bottom: the gain reached and the number of pilot slots needed by each method.");
    const R0 = { x: 58, y: 34, w: 340, h: 330 }, R1 = { x: 462, y: 34, w: 270, h: 150 }, R2 = { x: 462, y: 236, w: 270, h: 128 };
    const pg = (r, th) => { const h = nfVec(y, k, r, th); return B.map(b => g2(b, h) / (N * N)); };
    const spread = g => { const mx = Math.max(...g), s = []; g.forEach((v, i) => { if (v >= mx / 2) s.push(i); }); return s; };
    // 3 dB width of the spread in beams, with the two edges interpolated between beams
    const fwidth = g => { const mx = Math.max(...g), s = spread(g), a = s[0], b = s[s.length - 1], h = mx / 2;
      const xl = a > 0 ? a - (g[a] - h) / ((g[a] - g[a - 1]) || 1) : a, xr = b < g.length - 1 ? b + (g[b] - h) / ((g[b] - g[b + 1]) || 1) : b; return xr - xl; };
    // offline table: 3 dB spread width (in beams) at broadside against rho = cos^2(th)/r, from rho = 0 to 1/(2D)
    const LUT = []; for (let i = 0; i <= 200; i++) { const rho = (1 / (2 * D)) * i / 200, gg = pg(rho > 0 ? 1 / rho : Infinity, 0), s = spread(gg); LUT.push({ rho, w: fwidth(gg), n: s.length }); }
    const book = polarBook(N, lam, umax), BW = book.map(c => nfVec(y, k, c.r, c.th));
    function upd() {
      const T = theme(), th = st.th * Math.PI / 180, r = Math.pow(10, st.lr), h = nfVec(y, k, r, th), g = U.map((u, i) => g2(B[i], h) / (N * N)), s = spread(g);
      const lo = s[0], hi = s[s.length - 1], wid = fwidth(g);
      let sw = 0, su = 0; g.forEach((v, i) => { if (v >= Math.max(...g) / 4) { sw += v; su += v * U[i]; } }); const uc = su / sw;
      // correlate the measured spread with the table: closest 3 dB width
      let best = LUT[0], bs = 1e9; for (const e of LUT) { const sc = Math.abs(e.w - wid); if (sc < bs - 1e-9) { bs = sc; best = e; } }
      const thE = Math.asin(Math.max(-1, Math.min(1, uc))), rE = best.rho > 0 ? Math.cos(thE) ** 2 / best.rho : Infinity;
      const gDft = Math.max(...g), gCi = g2(nfVec(y, k, rE, thE), h) / (N * N); let gEx = 0; BW.forEach(b => { gEx = Math.max(gEx, g2(b, h) / (N * N)); });
      frame(ctx, T, W, H);
      const ic = U.reduce((b, u, i) => Math.abs(u - Math.sin(th)) < Math.abs(U[b] - Math.sin(th)) ? i : b, 0), half = Math.max(14, Math.ceil(wid * 0.9)), i0 = Math.max(0, ic - half), i1 = Math.min(U.length - 1, ic + half);
      const mx = Math.max(...g);
      axes(ctx, T, R0, i0 - 0.5, i1 + 0.5, -20, 1, "DFT beam index", "measured gain (dB)", { nx: 5, ny: 4, fx: v => String(Math.round(v)) });
      hline(ctx, R0, mapY(R0, -3, -20, 1), T.H, [4, 3]);
      const bw = R0.w / (i1 - i0 + 1);
      for (let i = i0; i <= i1; i++) { const v = Math.max(-20, 10 * Math.log10(g[i] / mx + 1e-9)), Y = mapY(R0, v, -20, 1); ctx.fillStyle = g[i] >= mx / 2 ? T.acc : T.line; ctx.fillRect(R0.x + (i - i0) * bw + bw * 0.15, Y, Math.max(1, bw * 0.7), R0.y + R0.h - Y); }
      const ci = (lo + hi) / 2, a = mapX(R0, ci - best.w / 2, i0 - 0.5, i1 + 0.5), b = mapX(R0, ci + best.w / 2, i0 - 0.5, i1 + 0.5), yb = R0.y + 14;
      ctx.strokeStyle = T.fg; ctx.lineWidth = 1.5; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(a, yb + 6); ctx.lineTo(a, yb); ctx.lineTo(b, yb); ctx.lineTo(b, yb + 6); ctx.stroke(); ctx.setLineDash([]);
      title(ctx, T, "Far-field sweep seen by the user: " + s.length + " beams within 3 dB", R0.x, R0.y - 10);
      // map
      const Y0 = Math.log10(1.5 * D), Y1 = Math.log10(dF * 1.2);
      ctx.fillStyle = T.panel; ctx.fillRect(R1.x, R1.y, R1.w, R1.h);
      axes(ctx, T, R1, -60, 60, Y0, Y1, "", "distance", { nx: 4, ny: 2, fy: v => Math.abs(v - Math.round(v)) < 1e-6 ? fmtL(Math.pow(10, v)) : "" });
      ctx.save(); ctx.beginPath(); ctx.rect(R1.x, R1.y, R1.w, R1.h); ctx.clip(); ctx.strokeStyle = T.H; ctx.lineWidth = 1.4; ctx.setLineDash([4, 3]); ctx.beginPath();
      for (let i = 0; i <= 120; i++) { const t = -60 + i, X = mapX(R1, t, -60, 60), Yp = mapY(R1, Math.log10(ebrdOf(D, lam, t * Math.PI / 180)), Y0, Y1); i ? ctx.lineTo(X, Yp) : ctx.moveTo(X, Yp); } ctx.stroke(); ctx.restore();
      const dot = (t, rr, c, z) => { const X = mapX(R1, t * 180 / Math.PI, -60, 60), Yp = isFinite(rr) ? mapY(R1, Math.log10(Math.min(rr, Math.pow(10, Y1))), Y0, Y1) : R1.y + 4; ctx.fillStyle = c; ctx.beginPath(); ctx.arc(X, Yp, z, 0, 7); ctx.fill(); };
      dot(th, r, T.H, 6); dot(thE, rE, T.acc, 4);
      title(ctx, T, "Position: true (red), estimated (teal); EBRD dashed", R1.x, R1.y - 10);
      // bars
      const rows = [["far-field sweep, best beam", gDft, U.length, T.E], ["CI-DFT (same sweep)", gCi, U.length, T.acc], ["exhaustive polar search", gEx, book.length, T.amber]];
      rows.forEach(([t, v, o, c], i) => {
        const yy = R2.y + 8 + i * 40, wv = Math.max(0, v) * (R2.w - 70);
        ctx.fillStyle = c; ctx.fillRect(R2.x, yy + 10, wv, 12);
        label(ctx, T, t, R2.x, yy + 6, "left", T.fg); label(ctx, T, fmt(10 * Math.log10(v), "dB") + " · " + o + " slots", R2.x + R2.w, yy + 21, "right", T.muted);
      });
      title(ctx, T, "Gain (relative to perfect focus) and overhead", R2.x, R2.y - 10);
      readout.innerHTML = `User at ${fmtL(r)}, ${st.th}° (EBRD at this angle ${fmtL(ebrdOf(D, lam, th))}). The spread is ${s.length} beams (${fmt(wid)} beams between the 3 dB crossings); the table match gives <b>${fmtL(rE)}, ${fmt(thE * 180 / Math.PI, "°")}</b>. ` +
        `Gain: best DFT beam <b>${fmt(10 * Math.log10(gDft), "dB")}</b>, CI-DFT <b>${fmt(10 * Math.log10(gCi), "dB")}</b>, exhaustive polar search ${fmt(10 * Math.log10(gEx), "dB")} with ${book.length} slots instead of ${U.length}.`;
    }
    upd(); onTheme(upd);
  }
  // ================================================================== C45. sparse and modular arrays: grating lobes in angle and range
  function sparseDemo(root) {
    const W = 760, H = 450, lam = C0 / 28e9, k = 2 * Math.PI / lam, NX = 200, NY = 130;
    const st = { lay: "modular", d: 2, P: 20, K: 4, r0: 3 };
    const p0 = selectCtrl("Layout", [["dense", "dense ULA, 32 elements at λ/2"], ["sparse", "uniform sparse, 32 elements"], ["modular", "modular: panels of 8 elements"]], v => { st.lay = v; regen(); });
    const s0 = sl("Sparse element spacing", 0.5, 4, 0.25, st.d, v => v + " λ", v => { st.d = v; regen(); });
    const s1 = sl("Panel pitch P", 4, 40, 1, st.P, v => v + " λ", v => { st.P = v; regen(); });
    const p1 = selectCtrl("Panels", [["2", "2"], ["4", "4"], ["8", "8"], ["16", "16"]], v => { st.K = +v; regen(); });
    const s2 = sl("Focus distance (broadside)", 1, 8, 0.05, st.r0, v => fmt(v, "m"), v => { st.r0 = v; regen(); });
    p1.sel.value = "4"; p0.sel.value = "modular";
    const { ctx, readout } = setup(root, W, H, [p0.row, s0.row, s1.row, p1.row, s2.row],
      "28 GHz, focused on broadside, computed from the exact spherical response. Left: gain over angle (sin θ) and inverse distance 1/r, where replicas of the focus are equally spaced; circles mark the replicas predicted by the lattice rules. Right: the angle cut through the focal range and the range cut along the beam axis.");
    const R0 = { x: 58, y: 34, w: 330, h: 360 }, R1 = { x: 462, y: 34, w: 270, h: 150 }, R2 = { x: 462, y: 244, w: 270, h: 150 };
    let G = null;
    function positions() {
      const y = [];
      if (st.lay === "dense") for (let n = 0; n < 32; n++) y.push((n - 15.5) * lam / 2);
      else if (st.lay === "sparse") for (let n = 0; n < 32; n++) y.push((n - 15.5) * st.d * lam);
      else for (let p = 0; p < st.K; p++) for (let n = 0; n < 8; n++) y.push((p - (st.K - 1) / 2) * st.P * lam + (n - 3.5) * lam / 2);
      return Float64Array.from(y);
    }
    const gainAt = (y, wF, r, th) => { const q = elDist(y, r, th); let re = 0, im = 0; for (let n = 0; n < y.length; n++) { const p = k * (wF[n] - q[n]); re += Math.cos(p); im += Math.sin(p); } return (re * re + im * im) / (y.length * y.length); };
    function regen() {
      const y = positions(), N = y.length, wF = elDist(y, st.r0, 0), D = y[N - 1] - y[0] + lam / 2, rhoMax = 2, A = new Float64Array(NX * NY);
      for (let j = 0; j < NY; j++) { const rho = rhoMax * (j + 0.5) / NY; for (let i = 0; i < NX; i++) { const u = -1 + 2 * (i + 0.5) / NX; A[j * NX + i] = Math.sqrt(gainAt(y, wF, 1 / rho, Math.asin(u))); } }
      const pitch = st.lay === "sparse" ? st.d * lam : st.lay === "modular" ? st.P * lam : lam / 2;
      G = { y, N, wF, D, A, rhoMax, pitch };
      draw();
    }
    function draw() {
      if (!G) return;
      const T = theme(); frame(ctx, T, W, H);
      const { y, wF, D, A, rhoMax, pitch } = G, rho0 = 1 / st.r0;
      heat(ctx, A, NX, NY, R0, -25, 1);
      axes(ctx, T, R0, -1, 1, -rhoMax, 0, "sin θ", "1/r (1/m), far field at the top", { nx: 4, ny: 4, fy: v => (-v).toFixed(1) });
      // predicted replicas
      const lat = [], rng = [];
      for (let q = -40; q <= 40; q++) { const u = q * lam / pitch; if (q && Math.abs(u) <= 1) lat.push(u); }
      if (st.lay === "modular") for (let m = -2; m <= 2; m++) { const r = rho0 + m * lam / (pitch * pitch); if (m && r > 0 && r < rhoMax) rng.push(r); }
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.4;
      lat.forEach(u => { ctx.beginPath(); ctx.arc(mapX(R0, u, -1, 1), mapY(R0, -rho0, -rhoMax, 0), 4, 0, 7); ctx.stroke(); });
      rng.forEach(r => { ctx.beginPath(); ctx.arc(mapX(R0, 0, -1, 1), mapY(R0, -r, -rhoMax, 0), 6, 0, 7); ctx.stroke(); });
      title(ctx, T, "Gain over angle and inverse distance", R0.x, R0.y - 10);
      colorbar(ctx, T, R0.x + R0.w - 120, R0.y + R0.h + 38, 120, -25);
      // angle cut
      const us = [], ga = []; for (let i = 0; i <= 400; i++) { const u = -1 + 2 * i / 400; us.push(u); ga.push(10 * Math.log10(gainAt(y, wF, st.r0, Math.asin(u)) + 1e-9)); }
      axes(ctx, T, R1, -1, 1, -30, 1, "sin θ at r = " + fmt(st.r0, "m"), "dB", { nx: 4, ny: 3 });
      lat.forEach(u => vline(ctx, R1, mapX(R1, u, -1, 1), T.H, [2, 3], 1));
      plotLines(ctx, R1, us, [{ y: ga, c: T.acc, w: 1.6 }], -1, 1, -30, 1);
      title(ctx, T, "Angle cut", R1.x, R1.y - 10);
      // range cut
      const L0 = Math.log10(0.5), L1 = Math.log10(40), xs = [], gr = [];
      for (let i = 0; i <= 300; i++) { const L = L0 + (L1 - L0) * i / 300; xs.push(L); gr.push(10 * Math.log10(gainAt(y, wF, Math.pow(10, L), 0) + 1e-9)); }
      logAx(ctx, T, R2, L0, L1, -30, 1, "distance on the beam axis", "dB", { ny: 3 });
      rng.forEach(r => vline(ctx, R2, mapX(R2, Math.log10(1 / r), L0, L1), T.H, [2, 3], 1));
      plotLines(ctx, R2, xs, [{ y: gr, c: T.acc, w: 1.6 }], L0, L1, -30, 1);
      title(ctx, T, "Range cut", R2.x, R2.y - 10);
      // strongest replica in each cut
      const bw = lam / D; let la = -99; us.forEach((u, i) => { if (Math.abs(u) > 2 * bw) la = Math.max(la, ga[i]); });
      let ra = -99; const E = ebrdOf(D, lam, 0); xs.forEach((L, i) => { const r = Math.pow(10, L); if (Math.abs(1 / r - rho0) > 1.5 / E) ra = Math.max(ra, gr[i]); });
      readout.innerHTML = `${G.N} elements over an aperture of <b>${fmtL(D)}</b> (EBRD ${fmtL(E)}). Predicted angular replicas every λ/pitch = ${fmt(lam / pitch)} in sin θ` +
        (st.lay === "modular" ? `; range replicas at ${rng.map(r => fmtL(1 / r)).join(", ") || "none in view"}` : "; no range replicas in view") +
        `. Strongest lobe outside the mainlobe: <b>${fmt(la, "dB")}</b> in angle, <b>${fmt(ra, "dB")}</b> in range.`;
    }
    regen(); onTheme(draw);
  }

  // ================================================================== C46. array thinning with particle swarm optimisation
  function thinDemo(root) {
    const W = 760, H = 440, N = 320, NT = 32, NV = 1500, VMAX = 1.6, PART = 30, ITER = 100, steer = [-0.5, 0, 0.5];
    const st = { seed: 1, run: false, it: 0 };
    const b0 = button("Run PSO", () => { if (st.it >= ITER) init(); st.run = !st.run; b0.textContent = st.run ? "Pause" : "Run PSO"; if (st.run) step(); });
    const b1 = button("New random start", () => { st.seed++; init(); st.run = false; b0.textContent = "Run PSO"; draw(); });
    const { ctx, readout } = setup(root, W, H, [b0, b1],
      "A dense array of 320 elements at λ/2 (30 GHz) with RF switches; 32 are switched on. Top: which elements are on for the swarm's best thinning (teal), a random thinning (grey) and a uniform sparse array with the same 32 elements (blue). Bottom left: their beam patterns at broadside. Bottom right: the worst peak sidelobe over three steering angles (sin θ = −0.5, 0, 0.5) as the swarm iterates.");
    const R0 = { x: 110, y: 34, w: 622, h: 70 }, R1 = { x: 58, y: 150, w: 420, h: 240 }, R2 = { x: 532, y: 150, w: 200, h: 240 };
    // table of exp(j pi n v), v on [-VMAX, VMAX]
    const vs = new Float64Array(NV), CT = new Float32Array(N * NV), STb = new Float32Array(N * NV);
    for (let i = 0; i < NV; i++) vs[i] = -VMAX + 2 * VMAX * i / (NV - 1);
    for (let n = 0; n < N; n++) for (let i = 0; i < NV; i++) { const p = Math.PI * (n - (N - 1) / 2) * vs[i]; CT[n * NV + i] = Math.cos(p); STb[n * NV + i] = Math.sin(p); }
    const ml = 2.4 / N;
    function pattern(on) { const P = new Float64Array(NV); for (let i = 0; i < NV; i++) { let re = 0, im = 0; for (const n of on) { re += CT[n * NV + i]; im += STb[n * NV + i]; } P[i] = (re * re + im * im) / (on.length * on.length); } return P; }
    function psl(P, u0) { let m = 0; for (let i = 0; i < NV; i++) { const u = vs[i] + u0; if (u < -1 || u > 1 || Math.abs(vs[i]) < ml) continue; m = Math.max(m, P[i]); } return 10 * Math.log10(m); }
    const worst = on => { const P = pattern(on); return Math.max(...steer.map(u0 => psl(P, u0))); };
    function decode(x) { const idx = []; for (let i = 0; i < x.length; i++) idx.push(i); idx.sort((a, b) => x[b] - x[a]); const on = [0, N - 1]; for (let i = 0; i < NT - 2; i++) on.push(idx[i] + 1); return on.sort((a, b) => a - b); }
    const uni = []; for (let i = 0; i < NT; i++) uni.push(Math.round(i * (N - 1) / (NT - 1)));
    let sw = null, hist = [], rand0 = null;
    function init() {
      const rn = rng(st.seed * 31 + 7); sw = [];
      for (let p = 0; p < PART; p++) { const x = new Float64Array(N - 2).map(() => rn()); const v = new Float64Array(N - 2); const f = worst(decode(x)); sw.push({ x, v, bx: Float64Array.from(x), bf: f, f }); }
      st.gbest = sw.reduce((a, b) => b.bf < a.bf ? b : a); st.gx = Float64Array.from(st.gbest.bx); st.gf = st.gbest.bf; st.rn = rn; st.it = 0;
      rand0 = decode(sw[0].x); hist = [st.gf];
    }
    function step() {
      if (!st.run) return;
      const rn = st.rn;
      for (let rep = 0; rep < 2 && st.it < ITER; rep++, st.it++) {
        for (const p of sw) {
          for (let i = 0; i < p.x.length; i++) { p.v[i] = 0.7 * p.v[i] + 1.5 * rn() * (p.bx[i] - p.x[i]) + 1.5 * rn() * (st.gx[i] - p.x[i]); p.x[i] = Math.min(1, Math.max(0, p.x[i] + p.v[i])); }
          p.f = worst(decode(p.x)); if (p.f < p.bf) { p.bf = p.f; p.bx.set(p.x); } if (p.f < st.gf) { st.gf = p.f; st.gx.set(p.x); }
        }
        hist.push(st.gf);
      }
      draw();
      if (st.it >= ITER) { st.run = false; b0.textContent = "Run PSO"; return; }
      requestAnimationFrame(step);
    }
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      const best = decode(st.gx), rows = [[best, T.acc, "PSO thinning"], [rand0, T.line, "random"], [uni, T.E, "uniform sparse"]];
      rows.forEach(([on, c, t], r) => {
        const yy = R0.y + r * 24; ctx.fillStyle = T.grid; ctx.fillRect(R0.x, yy + 4, R0.w, 12);
        ctx.fillStyle = c; on.forEach(n => ctx.fillRect(R0.x + n / (N - 1) * (R0.w - 2), yy + 2, 2, 16));
        label(ctx, T, t, R0.x - 4, yy + 14, "right", T.muted, "10px Inter, sans-serif");
      });
      title(ctx, T, "Active elements on the 320-element grid (" + NT + " on)", R0.x, R0.y - 10);
      const cut = on => { const P = pattern(on), xs = [], ys = []; for (let i = 0; i < NV; i++) if (vs[i] >= -1 && vs[i] <= 1) { xs.push(vs[i]); ys.push(10 * Math.log10(P[i] + 1e-9)); } return [xs, ys]; };
      const [xs, yb] = cut(best), [, yr] = cut(rand0), [, yu] = cut(uni);
      axes(ctx, T, R1, -1, 1, -30, 1, "sin θ (beam at broadside)", "dB", { nx: 4, ny: 3 });
      plotLines(ctx, R1, xs, [{ y: yu, c: T.E, w: 1.2 }, { y: yr, c: T.line, w: 1.2 }, { y: yb, c: T.acc, w: 1.6 }], -1, 1, -30, 1);
      title(ctx, T, "Beam patterns", R1.x, R1.y - 10);
      axes(ctx, T, R2, 0, ITER, Math.floor(Math.min(...hist) - 1), Math.ceil(Math.max(...hist) + 0.5), "iteration", "worst PSL (dB)", { nx: 4, ny: 4 });
      plotLines(ctx, R2, hist.map((_, i) => i), [{ y: hist, c: T.acc, w: 2 }], 0, ITER, Math.floor(Math.min(...hist) - 1), Math.ceil(Math.max(...hist) + 0.5));
      title(ctx, T, "Swarm progress", R2.x, R2.y - 10);
      readout.innerHTML = `Worst peak sidelobe over the three steering angles: PSO thinning <b>${fmt(st.gf, "dB")}</b> after ${st.it} iterations, random thinning ${fmt(worst(rand0), "dB")}, uniform sparse (5λ spacing) <b>${fmt(worst(uni), "dB")}</b> (grating lobes every 0.2 in sin θ). All three span the same aperture, so the mainlobe is equally narrow.`;
    }
    init(); draw(); onTheme(draw);
  }

  // ================================================================== C47. array geometry: beam depth, EBRD and axial sidelobes at a common aperture
  function geomDemo(root) {
    const W = 760, H = 430, lam = C0 / 15e9, k = 2 * Math.PI / lam;
    const st = { g: "usa", D: 1.28, th: 0 };
    const GEO = [["ula", "ULA (line)"], ["usa", "USA (filled square, D = diagonal)"], ["upca", "UPCA (filled disc)"], ["ucca", "UCCA (concentric rings)"], ["ucaw", "UCA on a wall"], ["ucac", "UCA in the users' plane"]];
    const p0 = selectCtrl("Geometry", GEO, v => { st.g = v; upd(); }); p0.sel.value = "usa";
    const s0 = sl("Aperture D (largest dimension)", 0.4, 1.6, 0.01, st.D, v => fmtL(v), v => { st.D = v; upd(); });
    const s1 = sl("Beam azimuth θ", 0, 70, 1, st.th, v => v + "°", v => { st.th = v; upd(); });
    const { ctx, readout } = setup(root, W, H, [p0.row, s0.row, s1.row],
      "Six layouts with the same aperture D at 15 GHz, elements λ/2 apart, focused at d_F/40 in the horizontal plane. Left: the layout. Middle: the gain along the beam axis (exact response): beam depth and axial sidelobes. Right: for every layout, the spread σ of the squared element distances from the beam axis, and the EBRD ≈ 3.86 σ/λ it predicts.");
    const R0 = { x: 20, y: 34, w: 170, h: 170 }, R1 = { x: 250, y: 34, w: 290, h: 340 }, R2 = { x: 600, y: 34, w: 140, h: 340 };
    function layout(g, D) {
      const P = [], h = lam / 2, R = D / 2;
      if (g === "ula") for (let y = -R; y <= R + 1e-9; y += h) P.push([0, y, 0]);
      else if (g === "usa") { const S = R / Math.SQRT2; for (let y = -S; y <= S + 1e-9; y += h) for (let z = -S; z <= S + 1e-9; z += h) P.push([0, y, z]); }
      else if (g === "upca") for (let y = -R; y <= R + 1e-9; y += h) for (let z = -R; z <= R + 1e-9; z += h) { if (y * y + z * z <= R * R) P.push([0, y, z]); }
      else if (g === "ucca") { P.push([0, 0, 0]); for (let rr = h; rr <= R + 1e-9; rr += h) { const m = Math.max(6, Math.round(2 * Math.PI * rr / h)); for (let i = 0; i < m; i++) P.push([0, rr * Math.cos(2 * Math.PI * i / m), rr * Math.sin(2 * Math.PI * i / m)]); } }
      else { const m = Math.round(2 * Math.PI * R / h); for (let i = 0; i < m; i++) { const a = 2 * Math.PI * i / m; P.push(g === "ucaw" ? [0, R * Math.cos(a), R * Math.sin(a)] : [R * Math.cos(a), R * Math.sin(a), 0]); } }
      return P;
    }
    function sigma(P, e) { let s1 = 0, s2 = 0; for (const p of P) { const pe = p[0] * e[0] + p[1] * e[1] + p[2] * e[2], d2 = p[0] ** 2 + p[1] ** 2 + p[2] ** 2 - pe * pe; s1 += d2; s2 += d2 * d2; } const m = s1 / P.length; return Math.sqrt(Math.max(0, s2 / P.length - m * m)); }
    function upd() {
      const T = theme(), th = st.th * Math.PI / 180, e = [Math.cos(th), Math.sin(th), 0], D = st.D, dF = 2 * D * D / lam, F = dF / 40;
      const P = layout(st.g, D), N = P.length, dist = (p, r) => Math.hypot(r * e[0] - p[0], r * e[1] - p[1], r * e[2] - p[2]);
      const pF = P.map(p => dist(p, F));
      frame(ctx, T, W, H);
      // layout sketch (wall arrays in y-z, the coplanar ring in x-y)
      ctx.fillStyle = T.panel; ctx.fillRect(R0.x, R0.y, R0.w, R0.h);
      const sc = (R0.w - 20) / D, cx = R0.x + R0.w / 2, cy = R0.y + R0.h / 2, stepN = Math.max(1, Math.floor(N / 2500));
      ctx.fillStyle = T.acc;
      for (let i = 0; i < N; i += stepN) { const p = P[i], a = st.g === "ucac" ? p[1] : p[1], b = st.g === "ucac" ? p[0] : p[2]; ctx.fillRect(cx + a * sc - 0.8, cy - b * sc - 0.8, 1.6, 1.6); }
      label(ctx, T, st.g === "ucac" ? "top view (users' plane)" : "front view (wall)", R0.x + R0.w / 2, R0.y + R0.h + 14, "center", T.muted);
      title(ctx, T, N + " elements", R0.x, R0.y - 10);
      // axial cut
      const L0 = Math.log10(F / 4), L1 = Math.log10(F * 30), xs = [], g = [];
      for (let i = 0; i <= 220; i++) {
        const L = L0 + (L1 - L0) * i / 220, r = Math.pow(10, L); let re = 0, im = 0;
        for (let n = 0; n < N; n++) { const ph = k * (pF[n] - dist(P[n], r)); re += Math.cos(ph); im += Math.sin(ph); }
        xs.push(L); g.push((re * re + im * im) / (N * N));
      }
      const gd = g.map(v => 10 * Math.log10(v + 1e-9));
      let ic = 0; xs.forEach((L, i) => { if (Math.abs(L - Math.log10(F)) < Math.abs(xs[ic] - Math.log10(F))) ic = i; });
      let a = ic; while (a > 0 && g[a - 1] < g[a]) a--; let b = ic; while (b < g.length - 1 && g[b + 1] < g[b]) b++;
      let pslv = -99; g.forEach((v, i) => { if (i < a || i > b) pslv = Math.max(pslv, 10 * Math.log10(v + 1e-12)); });
      let lo3 = ic; while (lo3 > 0 && g[lo3] >= 0.5) lo3--; let hi3 = ic; while (hi3 < g.length - 1 && g[hi3] >= 0.5) hi3++;
      const bd = g[hi3] >= 0.5 ? Infinity : Math.pow(10, xs[hi3]) - Math.pow(10, xs[lo3]), nulls = gd.filter((v, i) => (i < a || i > b) && v < -30).length > 0;
      logAx(ctx, T, R1, L0, L1, -30, 1, "distance along the beam", "gain (dB)", { ny: 3 });
      hline(ctx, R1, mapY(R1, -3, -30, 1), T.line, [4, 3]);
      if (pslv > -30) hline(ctx, R1, mapY(R1, pslv, -30, 1), T.H, [2, 3]);
      plotLines(ctx, R1, xs, [{ y: gd, c: T.acc, w: 2 }], L0, L1, -30, 1);
      mark(ctx, T, R1, mapX(R1, Math.log10(F), L0, L1), T.fg, "focus", 0, [1, 0]);
      title(ctx, T, "Gain along the beam (θ = " + st.th + "°)", R1.x, R1.y - 10);
      // sigma / EBRD bars for every geometry
      const rows = GEO.map(([id, t]) => { const s = sigma(layout(id, D), e); return { id, t, s, E: 3.86 * s / lam }; });
      const mx = Math.max(...rows.map(r => r.E), 1);
      ctx.fillStyle = T.panel; ctx.fillRect(R2.x, R2.y, R2.w, R2.h);
      rows.forEach((r, i) => {
        const yy = R2.y + 8 + i * 55; ctx.fillStyle = r.id === st.g ? T.acc : T.line; ctx.fillRect(R2.x + 4, yy + 14, Math.max(1, (R2.w - 8) * r.E / mx), 12);
        label(ctx, T, r.t.split(" (")[0] + (r.t.includes("wall") ? " (wall)" : r.t.includes("users") ? " (plane)" : ""), R2.x + 4, yy + 10, "left", T.fg, "600 10px Inter, sans-serif");
        label(ctx, T, fmtL(r.E) + "  ·  σ = " + fmt(r.s / lam, "λ"), R2.x + 4, yy + 40, "left", T.muted, "10px Inter, sans-serif");
      });
      title(ctx, T, "EBRD ≈ 3.86 σ/λ", R2.x, R2.y - 10);
      const me = rows.find(r => r.id === st.g);
      readout.innerHTML = `${N} elements, D = ${fmtL(D)}, d_F = ${fmtL(dF)}, focus at ${fmtL(F)}. 3 dB beam depth <b>${isFinite(bd) ? fmtL(bd) : "∞"}</b>; peak axial sidelobe <b>${fmt(pslv, "dB")}</b>` +
        `${nulls ? "; true axial nulls (below −30 dB)" : "; no deep axial nulls"}. σ = ${fmt(me.s / lam, "λ")} → EBRD ≈ <b>${fmtL(me.E)}</b>.`;
    }
    upd(); onTheme(upd);
  }
  // ================================================================== C48. lateral and axial sidelobes, and windows that suppress them
  const WIN = {
    uni: t => 1, ham: t => 0.54 + 0.46 * Math.cos(Math.PI * t), bla: t => 0.42 + 0.5 * Math.cos(Math.PI * t) + 0.08 * Math.cos(2 * Math.PI * t)
  };
  const nfWin = a => t => Math.abs(t) * a(2 * t * t - 1);     // far-field window a -> near-field window (axial pattern of the new = lateral pattern of the old)
  function sllDemo(root) {
    const W = 760, H = 440, lam = C0 / 15e9, k = 2 * Math.PI / lam, st = { arr: "ula", win: "ham" };
    const OPT = { ula: [["uni", "uniform"], ["ham", "Hamming"], ["nfham", "NF-Hamming"], ["nfbla", "NF-Blackman"]], ura: [["uni", "uniform"], ["ham", "Hamming on both axes"], ["nfham", "NF-Hamming on both axes"], ["hyb", "Hybrid: Hamming × NF-Hamming"]] };
    const p0 = selectCtrl("Array", [["ula", "ULA, 257 elements, focus at 5.12 D"], ["ura", "URA 127 × 127, focus at 2 D"]], v => { st.arr = v; fill(); upd(); });
    const p1 = selectCtrl("Weights", OPT.ula, v => { st.win = v; upd(); });
    function fill() { p1.sel.innerHTML = ""; OPT[st.arr].forEach(([v, t]) => p1.sel.append(el("option", { value: v }, [t]))); if (!OPT[st.arr].some(o => o[0] === st.win)) st.win = "uni"; p1.sel.value = st.win; }
    p1.sel.value = "ham";
    const { ctx, readout } = setup(root, W, H, [p0.row, p1.row],
      "Exact focused-beam cuts at 15 GHz, elements λ/2 apart. Top left: the amplitude taper across the aperture (for the URA: horizontal axis solid, vertical axis dashed). Top right: the lateral (angle) cut through the focus. Bottom: the axial cut along the beam, in units of the beam-depth coordinate (1/r − 1/F)·EBRD. Uniform weights are drawn in grey for comparison.");
    const R0 = { x: 58, y: 34, w: 300, h: 150 }, R1 = { x: 432, y: 34, w: 300, h: 150 }, R2 = { x: 58, y: 246, w: 674, h: 140 };
    function wvec(N, f) { const w = new Float64Array(N); for (let n = 0; n < N; n++) w[n] = f(N > 1 ? 2 * n / (N - 1) - 1 : 0); return w; }
    function cuts(N, w, F) {
      const y = ulaPos(N, lam / 2), D = N * lam / 2, E = ebrdOf(D, lam, 0), wF = elDist(y, F, 0);
      const af = (r, th) => { const q = elDist(y, r, th); let re = 0, im = 0, s = 0; for (let n = 0; n < N; n++) { const p = k * (wF[n] - q[n]); re += w[n] * Math.cos(p); im += w[n] * Math.sin(p); s += w[n]; } return (re * re + im * im) / (s * s); };
      const us = [], lat = [], xs = [], ax = [];
      for (let i = 0; i <= 240; i++) { const u = -24 / N + 48 / N * i / 240; us.push(u * N / 2); lat.push(af(F, Math.asin(u))); }
      for (let i = 0; i <= 300; i++) { const x = -8 + 16 * i / 300, inv = 1 / F + x / E; xs.push(x); ax.push(inv > 0 ? af(1 / inv, 0) : NaN); }
      return { us, lat, xs, ax, E };
    }
    const pslOf = (xs, g) => { let ic = g.findIndex(v => isFinite(v)); g.forEach((v, i) => { if (isFinite(v) && v > g[ic]) ic = i; }); let a = ic; while (a > 0 && isFinite(g[a - 1]) && g[a - 1] < g[a]) a--; let b = ic; while (b < g.length - 1 && g[b + 1] < g[b]) b++; let m = 0; g.forEach((v, i) => { if ((i < a || i > b) && isFinite(v)) m = Math.max(m, v); }); return m > 0 ? 10 * Math.log10(m) : -Infinity; };
    const gainLoss = w => { let s = 0, s2 = 0; for (const v of w) { s += v; s2 += v * v; } return 10 * Math.log10(s * s / (w.length * s2)); };
    function upd() {
      const T = theme(); frame(ctx, T, W, H);
      const ula = st.arr === "ula", N = ula ? 257 : 127, D = N * lam / 2, F = ula ? 5.12 * D : 2 * D;
      let wx, wz = null;
      if (ula) wx = wvec(N, st.win === "uni" ? WIN.uni : st.win === "ham" ? WIN.ham : st.win === "nfham" ? nfWin(WIN.ham) : nfWin(WIN.bla));
      else { const fx = st.win === "uni" ? WIN.uni : st.win === "nfham" ? nfWin(WIN.ham) : WIN.ham, fz = st.win === "uni" ? WIN.uni : st.win === "ham" ? WIN.ham : nfWin(WIN.ham); wx = wvec(N, fx); wz = wvec(N, fz); }
      const one = wvec(N, WIN.uni), cU = cuts(N, one, F), cX = cuts(N, wx, F), cZ = wz ? cuts(N, wz, F) : null;
      // weights
      const tt = []; for (let n = 0; n < N; n++) tt.push(2 * n / (N - 1) - 1);
      const mxw = Math.max(...wx, ...(wz || [0]));
      axes(ctx, T, R0, -1, 1, 0, 1.05, "position across the aperture", "amplitude", { nx: 4, ny: 2, fy: v => v.toFixed(1) });
      plotLines(ctx, R0, tt, [{ y: Array.from(wx, v => v / mxw), c: T.acc, w: 2 }].concat(wz ? [{ y: Array.from(wz, v => v / mxw), c: T.amber, w: 2, dash: [6, 4] }] : []), -1, 1, 0, 1.05);
      title(ctx, T, "Taper", R0.x, R0.y - 10);
      // lateral (azimuth) cut: horizontal factor only; elevation: vertical factor only
      const dB = a => a.map(v => 10 * Math.log10(v + 1e-9));
      axes(ctx, T, R1, -12, 12, -60, 1, "angle offset (units of λ/D)", "dB", { nx: 4, ny: 4 });
      plotLines(ctx, R1, cU.us, [{ y: dB(cU.lat), c: T.line, w: 1.2 }, { y: dB(cX.lat), c: T.acc, w: 1.8 }].concat(cZ ? [{ y: dB(cZ.lat), c: T.amber, w: 1.4, dash: [6, 4] }] : []), -12, 12, -60, 1);
      title(ctx, T, ula ? "Lateral cut" : "Azimuth cut (solid), elevation cut (dashed)", R1.x, R1.y - 10);
      // axial cut: product of the two axes for the URA
      const axW = cZ ? cX.ax.map((v, i) => v * cZ.ax[i]) : cX.ax, axU = cZ ? cU.ax.map(v => v * v) : cU.ax;
      axes(ctx, T, R2, -8, 8, -70, 1, "(1/r − 1/F) · EBRD   (negative = beyond the focus, positive = in front)", "dB", { nx: 8, ny: 4 });
      plotLines(ctx, R2, cU.xs, [{ y: dB(axU), c: T.line, w: 1.2 }, { y: dB(axW), c: T.acc, w: 1.8 }], -8, 8, -70, 1);
      title(ctx, T, "Axial cut", R2.x, R2.y - 10);
      const pl = pslOf(cX.us, cX.lat), pa = pslOf(cX.xs, axW), pe = cZ ? pslOf(cZ.us, cZ.lat) : null, gl = gainLoss(wx) + (wz ? gainLoss(wz) : 0);
      const fs = v => isFinite(v) ? fmt(v, "dB") : "none (no first minimum in view)";
      readout.innerHTML = `Peak sidelobes: ${ula ? "lateral" : "azimuth"} <b>${fs(pl)}</b>, axial <b>${fs(pa)}</b>` + (cZ ? `, elevation <b>${fs(pe)}</b>` : "") +
        ` (uniform: ${fs(pslOf(cU.us, cU.lat))} lateral, ${fs(pslOf(cU.xs, axU))} axial). Focal gain cost of the taper: <b>${fmt(gl, "dB")}</b>.`;
    }
    fill(); st.win = "ham"; p1.sel.value = "ham"; upd(); onTheme(upd);
  }

  // ================================================================== C49. amplitude-only nulling of a near-field jammer
  function jamDemo(root) {
    const W = 760, H = 430, lam = C0 / 15e9, k = 2 * Math.PI / lam, N = 128, y = ulaPos(N, lam / 2), D = N * lam / 2, rU = 4;
    const st = { rj: 2.6, aj: 0, err: 0.02 };
    const s0 = sl("Jammer distance", 1.5, 20, 0.05, st.rj, v => fmt(v, "m"), v => { st.rj = v; upd(); });
    const s1 = sl("Jammer angle offset", -3, 3, 0.05, st.aj, v => fmt(v, "°"), v => { st.aj = v; upd(); });
    const p0 = selectCtrl("Localisation error window", [["0", "none"], ["0.02", "±2 %"], ["0.05", "±5 %"]], v => { st.err = +v; upd(); });
    p0.sel.value = "0.02";
    const { ctx, readout } = setup(root, W, H, [s0.row, s1.row, p0.row],
      "A 128-element ULA at 15 GHz (D = 1.28 m) focuses on a user at 4 m broadside with one RF chain. Phases stay matched to the user; only the element amplitudes (0 … 1) are optimised, here by projected gradient descent, to minimise the jammer gain over its uncertainty window (shaded). Left: the beam along the user direction, before (grey) and after (teal). Right, top: the cut across angle at the jammer's distance. Right, bottom: the amplitudes.");
    const R0 = { x: 58, y: 34, w: 380, h: 340 }, R1 = { x: 492, y: 34, w: 240, h: 150 }, R2 = { x: 492, y: 244, w: 240, h: 130 };
    const wU = elDist(y, rU, 0);
    const z = (r, th) => { const q = elDist(y, r, th), re = new Float64Array(N), im = new Float64Array(N); for (let n = 0; n < N; n++) { const p = k * (wU[n] - q[n]); re[n] = Math.cos(p); im[n] = Math.sin(p); } return [re, im]; };
    const gain = (b, Z) => { let re = 0, im = 0, s = 0; for (let n = 0; n < N; n++) { re += b[n] * Z[0][n]; im += b[n] * Z[1][n]; s += b[n]; } return (re * re + im * im) / (s * s); };
    function windowPts() {
      const pts = [], e = st.err, bw = lam / D;
      for (const fr of e ? [-1, 0, 1] : [0]) for (const fa of e ? [-1, 0, 1] : [0]) pts.push(z(st.rj * (1 + fr * e), (st.aj * Math.PI / 180) + fa * e * 10 * bw));
      return pts;
    }
    function optimise() {
      const pts = windowPts();
      const b = new Float64Array(N).fill(1); let lr = 0.5;
      const f = bb => { let s = 0; for (const Z of pts) s += gain(bb, Z); return s / pts.length; };
      let fv = f(b);
      for (let it = 0; it < 500; it++) {
        let S = 0; for (let n = 0; n < N; n++) S += b[n];
        const g = new Float64Array(N);
        for (const Z of pts) { let re = 0, im = 0; for (let n = 0; n < N; n++) { re += b[n] * Z[0][n]; im += b[n] * Z[1][n]; } const G2 = re * re + im * im; for (let n = 0; n < N; n++) g[n] += (2 * (re * Z[0][n] + im * Z[1][n]) / (S * S) - 2 * G2 / (S * S * S)) / pts.length; }
        let gn = 0; for (let n = 0; n < N; n++) gn += g[n] * g[n]; gn = Math.sqrt(gn) || 1;
        const nb = b.map((v, n) => Math.min(1, Math.max(0, v - lr * g[n] / gn))), nf = f(nb);
        if (nf < fv) { b.set(nb); fv = nf; lr *= 1.15; } else lr *= 0.5;
        if (lr < 1e-6) break;
      }
      return b;
    }
    function upd() {
      const T = theme(), b = optimise(), one = new Float64Array(N).fill(1);
      frame(ctx, T, W, H);
      const L0 = Math.log10(1), L1 = Math.log10(40), xs = [], g0 = [], g1 = [];
      for (let i = 0; i <= 320; i++) { const L = L0 + (L1 - L0) * i / 320, Z = z(Math.pow(10, L), 0); xs.push(L); g0.push(10 * Math.log10(gain(one, Z) + 1e-12)); g1.push(10 * Math.log10(gain(b, Z) + 1e-12)); }
      logAx(ctx, T, R0, L0, L1, -70, 1, "distance along the user direction", "gain (dB)", { ny: 7 });
      if (Math.abs(st.aj) < 1e-9) { ctx.fillStyle = T.dark ? "rgba(255,123,138,.15)" : "rgba(194,24,91,.10)"; const a = mapX(R0, Math.log10(st.rj * (1 - st.err)), L0, L1), bb = mapX(R0, Math.log10(st.rj * (1 + st.err)), L0, L1); ctx.fillRect(a - 1, R0.y, bb - a + 2, R0.h); }
      plotLines(ctx, R0, xs, [{ y: g0, c: T.line, w: 1.2 }, { y: g1, c: T.acc, w: 1.8 }], L0, L1, -70, 1);
      mark(ctx, T, R0, mapX(R0, Math.log10(rU), L0, L1), T.fg, "user", 0, [1, 0]);
      mark(ctx, T, R0, mapX(R0, Math.log10(st.rj), L0, L1), T.H, "jammer", 1);
      title(ctx, T, "Beam along the user direction", R0.x, R0.y - 10);
      const bw = lam / D, us = [], l0 = [], l1 = [];
      for (let i = 0; i <= 200; i++) { const u = Math.sin(st.aj * Math.PI / 180) - 12 * bw + 24 * bw * i / 200, Z = z(st.rj, Math.asin(u)); us.push(u); l0.push(10 * Math.log10(gain(one, Z) + 1e-12)); l1.push(10 * Math.log10(gain(b, Z) + 1e-12)); }
      axes(ctx, T, R1, us[0], us[us.length - 1], -70, 1, "sin θ at the jammer distance", "dB", { nx: 3, ny: 3, fx: v => v.toFixed(3), fy: v => v.toFixed(0) });
      plotLines(ctx, R1, us, [{ y: l0, c: T.line, w: 1.2 }, { y: l1, c: T.acc, w: 1.8 }], us[0], us[us.length - 1], -70, 1);
      vline(ctx, R1, mapX(R1, Math.sin(st.aj * Math.PI / 180), us[0], us[us.length - 1]), T.H, [3, 3]);
      title(ctx, T, "Across angle at " + fmt(st.rj, "m"), R1.x, R1.y - 10);
      const idx = []; for (let n = 0; n < N; n++) idx.push(n);
      axes(ctx, T, R2, 0, N - 1, 0, 1.05, "element", "amplitude", { nx: 4, ny: 2, fy: v => v.toFixed(1) });
      plotLines(ctx, R2, idx, [{ y: Array.from(b), c: T.acc, w: 1.6 }], 0, N - 1, 0, 1.05);
      title(ctx, T, "Optimised amplitudes", R2.x, R2.y - 10);
      const pw = windowPts(), j0 = 10 * Math.log10(Math.max(...pw.map(Z => gain(one, Z)))), j1 = 10 * Math.log10(Math.max(...pw.map(Z => gain(b, Z))) + 1e-12);
      let S = 0, S2 = 0; for (const v of b) { S += v; S2 += v * v; }
      readout.innerHTML = `Jammer gain relative to the user: <b>${fmt(j0, "dB")}</b> with uniform amplitudes, <b>${fmt(j1, "dB")}</b> after optimisation (worst over the window shown on the left). ` +
        `Array gain toward the user: <b>${fmt(20 * Math.log10(S / N), "dB")}</b> relative to all elements at full amplitude; SNR loss with the same noise per element ${fmt(10 * Math.log10(S * S / (N * S2)), "dB")}.`;
    }
    upd(); onTheme(upd);
  }

  // ================================================================== C50. wideband hybrid arrays: beam split and how many RF chains
  function wbDemo(root) {
    const W = 760, H = 450, fc = 28e9, lam = C0 / fc, N = 256, d = lam / 2, D = N * d, y = ulaPos(N, d), M = 96, NF = 81;
    const st = { W: 3e9, lr: Math.log10(10 * D), phi: 60, K: 8, arch: "sub" };
    const s0 = sl("Bandwidth W", 0.2, 6, 0.1, 3, v => fmt(v, "GHz"), v => { st.W = v * 1e9; upd(); });
    const s1 = sl("Focus distance", Math.log10(0.3), Math.log10(200), 0.005, st.lr, v => fmtL(Math.pow(10, v)) + " (" + fmt(Math.pow(10, v) / D) + " L)", v => { st.lr = v; upd(); });
    const s2 = sl("Focus angle φ₀", 0, 80, 1, st.phi, v => v + "°", v => { st.phi = v; upd(); });
    const p0 = selectCtrl("RF chains K", [1, 2, 4, 8, 16, 32, 64].map(v => [String(v), String(v)]), v => { st.K = +v; upd(); });
    const p1 = selectCtrl("Architecture", [["sub", "sub-connected (one subarray per chain)"], ["full", "fully connected (best K analog beams)"]], v => { st.arch = v; upd(); });
    p0.sel.value = "8";
    const { ctx, readout } = setup(root, W, H, [s0.row, s1.row, s2.row, p0.row, p1.row],
      "256-element ULA at 28 GHz (L = 1.37 m). Phase shifters are set at the carrier; the digital stage adapts per subcarrier. Top left: the gain at the focus across the band, relative to the full array gain, with one chain (grey) and with K chains (teal). Top right: eigenvalues of the band's space-frequency correlation matrix: a fully connected array needs about as many chains as there are large eigenvalues, α = W·(longest − shortest path)/c. Bottom: where each frequency would focus with fixed phase shifters (beam split), seen from above.");
    const R0 = { x: 58, y: 34, w: 300, h: 150 }, R1 = { x: 432, y: 34, w: 300, h: 150 }, R2 = { x: 58, y: 250, w: 674, h: 150 };
    let cache = { key: "" };
    function eig(r0, phi, Wb) {
      const key = [r0, phi, Wb].join(); if (cache.key === key) return cache;
      const ym = ulaPos(M, D / M), rm = elDist(ym, r0, phi), S = new Float64Array(M * M);
      for (let a = 0; a < M; a++) for (let b = 0; b < M; b++) S[a * M + b] = sinc(Wb * (rm[a] - rm[b]) / C0);
      const { w, V } = jacobiEig(S, M), ord = w.map((v, i) => i).sort((a, b) => w[b] - w[a]);
      cache = { key, rm, lam: ord.map(i => w[i]), vec: ord.map(i => { const v = new Float64Array(M); for (let m = 0; m < M; m++) v[m] = V[m * M + i]; return v; }) };
      return cache;
    }
    function upd() {
      const T = theme(), r0 = Math.pow(10, st.lr), phi = st.phi * Math.PI / 180, Wb = st.W, K = st.K, rn = elDist(y, r0, phi);
      frame(ctx, T, W, H);
      const fs = [], gK = [], g1 = [];
      const E = st.arch === "full" ? eig(r0, phi, Wb) : null;
      for (let i = 0; i < NF; i++) {
        const df = -Wb / 2 + Wb * i / (NF - 1); fs.push(df / 1e9);
        const subGain = KK => { let s = 0; const L = N / KK; for (let kk = 0; kk < KK; kk++) { let re = 0, im = 0; for (let n = kk * L; n < (kk + 1) * L; n++) { const p = -2 * Math.PI * df * rn[n] / C0; re += Math.cos(p); im += Math.sin(p); } s += re * re + im * im; } return s * KK / (N * N); };
        g1.push(10 * Math.log10(subGain(1)));
        if (st.arch === "sub") gK.push(10 * Math.log10(subGain(K)));
        else { let s = 0; for (let q = 0; q < Math.min(K, M); q++) { let re = 0, im = 0; const v = E.vec[q]; for (let m = 0; m < M; m++) { const p = -2 * Math.PI * df * E.rm[m] / C0; re += v[m] * Math.cos(p); im += v[m] * Math.sin(p); } s += re * re + im * im; } gK.push(10 * Math.log10(s / M + 1e-12)); }
      }
      axes(ctx, T, R0, -Wb / 2e9, Wb / 2e9, -15, 1, "frequency offset (GHz)", "gain (dB)", { nx: 4, ny: 3 });
      hline(ctx, R0, mapY(R0, -3, -15, 1), T.H, [4, 3]);
      plotLines(ctx, R0, fs, [{ y: g1, c: T.line, w: 1.4 }, { y: gK, c: T.acc, w: 2.2 }], -Wb / 2e9, Wb / 2e9, -15, 1);
      title(ctx, T, "Gain at the focus across the band", R0.x, R0.y - 10);
      // eigenvalues
      const Ec = eig(r0, phi, Wb), nE = 40, lam0 = Ec.lam[0], idx = [], ev = [];
      for (let i = 0; i < nE; i++) { idx.push(i + 1); ev.push(Ec.lam[i] / lam0); }
      const dp = Math.max(...rn), xs0 = r0 * Math.sin(phi), dm = Math.abs(xs0) <= D / 2 ? r0 * Math.cos(phi) : Math.min(...[rn[0], rn[N - 1]]), alpha = Wb * (dp - dm) / C0;
      axes(ctx, T, R1, 0, nE, 0, 1.05, "eigenvalue index", "λᵢ / λ₁", { nx: 4, ny: 2, fy: v => v.toFixed(1) });
      const bw = R1.w / nE; ev.forEach((v, i) => { ctx.fillStyle = i < K ? T.acc : T.line; const Y = mapY(R1, v, 0, 1.05); ctx.fillRect(R1.x + i * bw + 1, Y, bw - 2, R1.y + R1.h - Y); });
      mark(ctx, T, R1, mapX(R1, alpha, 0, nE), T.H, "α = " + fmt(alpha), 0);
      title(ctx, T, "Space-frequency eigenvalues", R1.x, R1.y - 10);
      // beam split map (top view)
      const sc = R2.h / Math.max(r0 * 1.6, D), ox = R2.x + R2.w / 2, oy = R2.y + R2.h - 6;
      ctx.save(); ctx.beginPath(); ctx.rect(R2.x, R2.y, R2.w, R2.h); ctx.clip();
      ctx.fillStyle = T.panel; ctx.fillRect(R2.x, R2.y, R2.w, R2.h);
      ctx.strokeStyle = T.fg; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(ox - D / 2 * sc, oy); ctx.lineTo(ox + D / 2 * sc, oy); ctx.stroke();
      const cols = [T.E, T.acc, T.fg, T.amber, T.H];
      [-1, -0.5, 0, 0.5, 1].forEach((q, i) => {
        const del = q * Wb / 2 / fc, s = Math.sin(phi) / (1 + del), th = Math.asin(Math.max(-1, Math.min(1, s))), r = r0 * (1 + del) * Math.cos(th) ** 2 / Math.max(1e-9, Math.cos(phi) ** 2);
        const X = ox + r * Math.sin(th) * sc, Y = oy - r * Math.cos(th) * sc;
        ctx.strokeStyle = cols[i]; ctx.lineWidth = 1; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(X, Y); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = cols[i]; ctx.beginPath(); ctx.arc(X, Y, 5, 0, 7); ctx.fill();
        label(ctx, T, (q * Wb / 2e9 >= 0 ? "+" : "") + fmt(q * Wb / 2e9, "GHz"), X + 7, Y - 4, "left", cols[i]);
      });
      ctx.restore();
      title(ctx, T, "Focal points of five frequencies with fixed phase shifters (array at the bottom, to scale)", R2.x, R2.y - 10);
      // required counts
      const minG = arr => Math.min(...arr);
      let needSub = "> 64"; for (const KK of [1, 2, 4, 8, 16, 32, 64]) { let mn = 0; const L = N / KK; let worst = 1; for (const q of [-1, -0.75, -0.5, 0.5, 0.75, 1]) { const df = q * Wb / 2; let s = 0; for (let kk = 0; kk < KK; kk++) { let re = 0, im = 0; for (let n = kk * L; n < (kk + 1) * L; n++) { const p = -2 * Math.PI * df * rn[n] / C0; re += Math.cos(p); im += Math.sin(p); } s += re * re + im * im; } worst = Math.min(worst, s * KK / (N * N)); } if (worst >= 0.5) { needSub = String(KK); break; } }
      let cum = 0, needFull = M; for (let i = 0; i < M; i++) { cum += Ec.lam[i]; if (cum >= 0.95 * M) { needFull = i + 1; break; } }
      readout.innerHTML = `Focus at ${fmtL(r0)} (${fmt(r0 / D)} L), φ₀ = ${st.phi}°, W = ${fmt(Wb / 1e9, "GHz")}. With K = ${K} ${st.arch === "sub" ? "sub-connected" : "fully connected"} chains the worst gain across the band is <b>${fmt(minG(gK), "dB")}</b> (one chain: ${fmt(minG(g1), "dB")}). ` +
        `Chains needed: sub-connected <b>${needSub}</b> (worst band edge within 3 dB); fully connected <b>${needFull}</b> (95 % of the band-averaged gain); closed form α = <b>${fmt(alpha)}</b>.`;
    }
    upd(); onTheme(upd);
  }
  // ================================================================== C51. visibility regions: a blocker hides part of a large array
  function vrDemo(root) {
    const W = 760, H = 440, lam = C0 / 28e9, k = 2 * Math.PI / lam, N = 512, y = ulaPos(N, lam / 2), D = N * lam / 2;
    const st = { ya: -0.6, yb: 0.9, r: 4, xb: 0.5, cb: 0, wb: 0.8, snr: 10, pre: "zf" };
    const s0 = sl("User A position along the array", -3, 3, 0.05, st.ya, v => fmt(v, "m"), v => { st.ya = v; upd(); });
    const s1 = sl("User B position along the array", -3, 3, 0.05, st.yb, v => fmt(v, "m"), v => { st.yb = v; upd(); });
    const s2 = sl("Users' distance from the array", 1, 15, 0.1, st.r, v => fmt(v, "m"), v => { st.r = v; upd(); });
    const s3 = sl("Blocker distance (fraction of the users')", 0.1, 0.9, 0.01, st.xb, v => fmt(v * 100, "%"), v => { st.xb = v; upd(); });
    const s4 = sl("Blocker centre", -3, 3, 0.05, st.cb, v => fmt(v, "m"), v => { st.cb = v; upd(); });
    const s5 = sl("Blocker width", 0, 2, 0.02, st.wb, v => fmt(v, "m"), v => { st.wb = v; upd(); });
    const p0 = selectCtrl("Precoder", [["zf", "regularised zero forcing"], ["mrt", "maximum ratio"]], v => { st.pre = v; upd(); });
    const s6 = sl("Transmit SNR per user", -10, 30, 1, st.snr, v => v + " dB", v => { st.snr = v; upd(); });
    const { ctx, readout } = setup(root, W, H, [s0.row, s1.row, s2.row, s3.row, s4.row, s5.row, p0.row, s6.row],
      "A 512-element array at 28 GHz (D = " + fmtL(D) + ") along the bottom, two users in line of sight, and a blocker (grey). Each antenna either sees a user or is shadowed: the antennas that see a user form its visibility region. Left: the scene from above, to scale. Right, top: power each antenna receives from each user (exact spherical channel, shadowed antennas get nothing). Right, bottom: rates with the blocker (solid) and without it (dashed), and how much the two users' channels overlap.");
    const R0 = { x: 20, y: 34, w: 330, h: 370 }, R1 = { x: 432, y: 34, w: 300, h: 150 }, R2 = { x: 432, y: 250, w: 300, h: 150 };
    // does the segment from array element (0, yn) to user (r, yu) cross the blocker segment x = xb, |y - cb| <= wb/2 ?
    const blocked = (yn, yu, r) => { const xb = st.xb * r, yx = yn + (yu - yn) * xb / r; return st.wb > 0 && Math.abs(yx - st.cb) <= st.wb / 2; };
    function chan(yu, r, useBlock) {
      const re = new Float64Array(N), im = new Float64Array(N); let vis = 0;
      for (let n = 0; n < N; n++) {
        if (useBlock && blocked(y[n], yu, r)) continue;
        const d = Math.hypot(r, yu - y[n]), a = r / d, p = -k * d; re[n] = a * Math.cos(p); im[n] = a * Math.sin(p); vis++;
      }
      return { re, im, vis };
    }
    function rates(A, B) {
      const K = 2, Hr = new Float64Array(N * K), Hi = new Float64Array(N * K);
      [A, B].forEach((c, j) => { for (let n = 0; n < N; n++) { Hr[n * K + j] = c.re[n]; Hi[n * K + j] = c.im[n]; } });
      const P = K * Math.pow(10, st.snr / 10), [Wr, Wi] = precoder(Hr, Hi, N, K, st.pre === "zf" ? "rzf" : "mrt", P);
      return dlSinr(Hr, Hi, Wr, Wi, N, K, P).sinr.map(s => Math.log2(1 + s));
    }
    const corr = (A, B) => { const [cr, ci] = cdot(A.re, A.im, B.re, B.im); let a = 0, b = 0; for (let n = 0; n < N; n++) { a += A.re[n] ** 2 + A.im[n] ** 2; b += B.re[n] ** 2 + B.im[n] ** 2; } return a && b ? (cr * cr + ci * ci) / (a * b) : 0; };
    function upd() {
      const T = theme(), r = st.r, A = chan(st.ya, r, true), B = chan(st.yb, r, true), A0 = chan(st.ya, r, false), B0 = chan(st.yb, r, false);
      frame(ctx, T, W, H);
      // scene
      const span = Math.max(3.2, D / 2 + 0.2), sc = Math.min(R0.w / (2 * span), (R0.h - 20) / (r * 1.08)), ox = R0.x + R0.w / 2, oy = R0.y + R0.h - 8;
      const X = yy => ox + yy * sc, Y = xx => oy - xx * sc;
      ctx.fillStyle = T.panel; ctx.fillRect(R0.x, R0.y, R0.w, R0.h);
      ctx.save(); ctx.beginPath(); ctx.rect(R0.x, R0.y, R0.w, R0.h); ctx.clip();
      [[st.ya, A, T.acc], [st.yb, B, T.amber]].forEach(([yu, c, col]) => {
        ctx.fillStyle = col; ctx.globalAlpha = 0.10; ctx.beginPath();
        // visible fan: draw rays from visible antennas (sampled)
        for (let n = 0; n < N; n += 8) if (c.re[n] || c.im[n]) { ctx.moveTo(X(y[n]), oy); ctx.lineTo(X(yu), Y(r)); }
        ctx.globalAlpha = 0.25; ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.stroke(); ctx.globalAlpha = 1;
      });
      ctx.fillStyle = T.line; ctx.fillRect(X(st.cb - st.wb / 2), Y(st.xb * r) - 3, st.wb * sc, 6);
      ctx.strokeStyle = T.fg; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(X(-D / 2), oy); ctx.lineTo(X(D / 2), oy); ctx.stroke();
      [[st.ya, T.acc, "A"], [st.yb, T.amber, "B"]].forEach(([yu, col, t]) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(X(yu), Y(r), 6, 0, 7); ctx.fill(); label(ctx, T, t, X(yu) + 9, Y(r) + 4, "left", col, "600 11px Inter, sans-serif"); });
      ctx.restore();
      title(ctx, T, "Scene from above (array at the bottom)", R0.x, R0.y - 10);
      // per-antenna power
      const xs = Array.from(y), pa = [], pb = [];
      for (let n = 0; n < N; n++) { pa.push(10 * Math.log10(A.re[n] ** 2 + A.im[n] ** 2 + 1e-6)); pb.push(10 * Math.log10(B.re[n] ** 2 + B.im[n] ** 2 + 1e-6)); }
      axes(ctx, T, R1, -D / 2, D / 2, -12, 1, "antenna position along the array (m)", "power (dB)", { nx: 4, ny: 3, fx: v => v.toFixed(2) });
      plotLines(ctx, R1, xs, [{ y: pa, c: T.acc, w: 2 }, { y: pb, c: T.amber, w: 2, dash: [5, 3] }], -D / 2, D / 2, -12, 1);
      title(ctx, T, "Visibility regions: A " + Math.round(100 * A.vis / N) + " %, B " + Math.round(100 * B.vis / N) + " % of the array", R1.x, R1.y - 10);
      // rates
      const rb = rates(A, B), r0 = rates(A0, B0), top = Math.max(1, ...rb, ...r0) * 1.2;
      axes(ctx, T, R2, 0, 2, 0, top, "user", "rate (bit/s/Hz)", { nx: 2, ny: 4, fx: v => v === 0.5 ? "" : v === 1 ? "" : "", fy: v => v.toFixed(0) });
      [[0, rb[0], r0[0], T.acc, "A"], [1, rb[1], r0[1], T.amber, "B"]].forEach(([i, v, v0, col, t]) => {
        const x0 = R2.x + i * R2.w / 2 + 20, bw = R2.w / 2 - 40;
        ctx.fillStyle = col; ctx.fillRect(x0, mapY(R2, v, 0, top), bw / 2 - 2, R2.y + R2.h - mapY(R2, v, 0, top));
        ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.setLineDash([4, 3]); ctx.strokeRect(x0 + bw / 2 + 2, mapY(R2, v0, 0, top), bw / 2 - 2, R2.y + R2.h - mapY(R2, v0, 0, top)); ctx.setLineDash([]);
        label(ctx, T, t, x0 + bw / 2, R2.y + R2.h + 14, "center", col, "600 11px Inter, sans-serif");
      });
      title(ctx, T, "Rate with blocker (solid) and without (dashed)", R2.x, R2.y - 10);
      let ov = 0; for (let n = 0; n < N; n++) if ((A.re[n] || A.im[n]) && (B.re[n] || B.im[n])) ov++;
      const gA = 10 * Math.log10(A.vis / N || 1e-9);
      readout.innerHTML = `Visibility regions: A sees <b>${A.vis}</b> antennas, B <b>${B.vis}</b>; <b>${ov}</b> antennas see both. Channel overlap |h_Aᴴh_B|²/(‖h_A‖²‖h_B‖²): <b>${fmt(corr(A, B))}</b> with the blocker, ${fmt(corr(A0, B0))} without. ` +
        `User A's array gain changes by ${A.vis ? fmt(gA, "dB") : "−∞ dB"} (it scales with its visibility region, not with N). Sum rate: <b>${fmt(rb[0] + rb[1], "bit/s/Hz")}</b> with the blocker, ${fmt(r0[0] + r0[1], "bit/s/Hz")} without.`;
    }
    upd(); onTheme(upd);
  }

  // ------------------------------------------------------------------ Part 7 helpers: small real-valued precoding toys
  function rinv(A, n) {                // Gauss-Jordan inverse of a real n x n matrix (row-major); null if singular
    const m = 2 * n, a = new Float64Array(n * m);
    for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) a[i * m + j] = A[i * n + j]; a[i * m + n + i] = 1; }
    for (let c = 0; c < n; c++) {
      let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(a[r * m + c]) > Math.abs(a[p * m + c])) p = r;
      if (Math.abs(a[p * m + c]) < 1e-12) return null;
      if (p !== c) for (let j = 0; j < m; j++) { const t = a[c * m + j]; a[c * m + j] = a[p * m + j]; a[p * m + j] = t; }
      const d = a[c * m + c]; for (let j = 0; j < m; j++) a[c * m + j] /= d;
      for (let r = 0; r < n; r++) if (r !== c) { const f = a[r * m + c]; if (f) for (let j = 0; j < m; j++) a[r * m + j] -= f * a[c * m + j]; }
    }
    const R = new Float64Array(n * n);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) R[i * n + j] = a[i * m + n + j];
    return R;
  }
  // real precoder for channels hs = [h_1 .. h_K] (each an M-vector); returns K beams with total squared norm 1
  function rPrecoder(hs, type, P) {
    const K = hs.length, M = hs[0].length;
    let W;
    if (type === "none") W = hs.map((h, k) => Array.from({ length: M }, (_, m) => (m === k ? 1 : 0)));
    else if (type === "mrt") W = hs.map(h => h.slice());
    else {
      const G = new Float64Array(K * K);
      for (let i = 0; i < K; i++) for (let j = 0; j < K; j++) G[i * K + j] = hs[i].reduce((s, v, m) => s + v * hs[j][m], 0) + (type === "rzf" && i === j ? K / P : 0);
      const Gi = rinv(G, K);
      if (!Gi) return null;
      W = hs.map((_, k) => Array.from({ length: M }, (_, m) => hs.reduce((s, h, i) => s + h[m] * Gi[i * K + k], 0)));
    }
    let f = 0; W.forEach(w => w.forEach(v => { f += v * v; })); f = 1 / Math.sqrt(f || 1);
    return W.map(w => w.map(v => v * f));
  }
  const rdot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
  // effective channel E[k][j] = h_k . w_j and per-user signal, interference and SINR (noise power 1, total power P)
  function rEval(hs, W, P) {
    const E = hs.map(h => W.map(w => rdot(h, w)));
    return E.map((row, k) => { const s = P * row[k] * row[k], i = P * row.reduce((a, v, j) => a + (j === k ? 0 : v * v), 0); return { s, i, sinr: s / (i + 1), E: row }; });
  }
  const lg2 = x => Math.log2(1 + x);
  const dB10 = x => 10 * Math.log10(Math.max(x, 1e-30));
  const fmtDb = x => (isFinite(x) ? (x >= 0 ? "+" : "") + x.toFixed(1) : "−∞") + " dB";
  const PNAMES = { none: "no precoding", mrt: "MRT", zf: "ZF", rzf: "RZF" };
  // a 2-D "plane" panel: world square [-L, L]^2 drawn into R
  function plane(ctx, T, R, L) {
    const sx = x => R.x + (x + L) / (2 * L) * R.w, sy = y => R.y + R.h - (y + L) / (2 * L) * R.h;
    ctx.strokeStyle = T.border; ctx.lineWidth = 1; ctx.strokeRect(R.x, R.y, R.w, R.h);
    ctx.strokeStyle = T.grid; ctx.beginPath(); ctx.moveTo(sx(-L), sy(0)); ctx.lineTo(sx(L), sy(0)); ctx.moveTo(sx(0), sy(-L)); ctx.lineTo(sx(0), sy(L)); ctx.stroke();
    ctx.beginPath(); ctx.arc(sx(0), sy(0), R.w / (2 * L), 0, 2 * Math.PI); ctx.stroke();
    label(ctx, T, "antenna 1 →", R.x + R.w - 4, sy(0) - 5, "right", T.muted);
    ctx.save(); ctx.translate(sx(0) - 5, R.y + 4); ctx.rotate(-Math.PI / 2); label(ctx, T, "← antenna 2", 0, 0, "right", T.muted); ctx.restore();
    return { sx, sy };
  }
  function vec(ctx, T, p, v, color, text, dash, lw) {
    const x0 = p.sx(0), y0 = p.sy(0), x1 = p.sx(v[0]), y1 = p.sy(v[1]);
    ctx.save(); ctx.setLineDash(dash || []); arrow(ctx, x0, y0, x1, y1, color, lw || 2.2); ctx.restore();
    if (text) { const a = Math.atan2(y1 - y0, x1 - x0); label(ctx, T, text, x1 + 12 * Math.cos(a), y1 + 12 * Math.sin(a) + 4, "center", color, "600 11px Inter, sans-serif"); }
  }

  // ================================================================== C52. precoding in a 2x2 toy: the effective channel H^T W
  function toyDemo(root) {
    const W0 = 760, H0 = 420;
    const st = { h: [[1, 0.5], [0.3, 1]], pre: "zf", snr: 10, drag: -1 };
    const p0 = selectCtrl("Precoder", [["zf", "zero forcing (ZF)"], ["mrt", "maximum ratio (MRT)"], ["rzf", "regularised ZF (RZF)"], ["none", "no precoding"]], v => { st.pre = v; upd(); });
    const s0 = sl("Total transmit SNR P/σ²", -10, 30, 1, st.snr, v => v + " dB", v => { st.snr = v; upd(); });
    const rs = button("Reset channels", () => { st.h = [[1, 0.5], [0.3, 1]]; upd(); });
    const { canvas, ctx, readout } = setup(root, W0, H0, [p0.row, s0.row, rs],
      "Two base-station antennas, two single-antenna users. Left: each user's channel h_k is a point in the plane of the two antenna weights (drag the arrow tips). The dashed arrows are the precoding vectors w_1 and w_2 the base station uses to send the two data streams. Right, top: the effective channel E = HᵀW, row = who listens, column = whose data. Right, bottom: what each user receives.");
    canvas.classList.add("nf-click"); canvas.style.touchAction = "none";
    const R0 = { x: 20, y: 34, w: 350, h: 350 }, L = 1.6, pt = pointer(canvas, W0, H0);
    const upd = throttled(draw);
    const toW = ([X, Y]) => [(X - R0.x) / R0.w * 2 * L - L, (R0.y + R0.h - Y) / R0.h * 2 * L - L];
    canvas.addEventListener("pointerdown", ev => {
      const [X, Y] = pt(ev), w = toW([X, Y]); let best = 0.25;
      st.h.forEach((h, k) => { const d = Math.hypot(h[0] - w[0], h[1] - w[1]); if (d < best) { best = d; st.drag = k; } });
      if (st.drag >= 0) canvas.setPointerCapture(ev.pointerId);
    });
    canvas.addEventListener("pointermove", ev => {
      if (st.drag < 0) return; const w = toW(pt(ev)).map(v => Math.max(-1.5, Math.min(1.5, v)));
      if (Math.hypot(w[0], w[1]) < 0.1) return; st.h[st.drag] = w; upd();
    });
    const stop = () => { st.drag = -1; };
    canvas.addEventListener("pointerup", stop); canvas.addEventListener("pointercancel", stop);
    function draw() {
      const T = theme(), P = Math.pow(10, st.snr / 10), hs = st.h, cols = [T.E, T.H];
      frame(ctx, T, W0, H0);
      title(ctx, T, "Channels h_k (solid) and beams w_k (dashed, ×√2)", R0.x, 22);
      const p = plane(ctx, T, R0, L), Wt = rPrecoder(hs, st.pre, P);
      if (!Wt) { label(ctx, T, "H is singular: the two users are on the same line", R0.x + R0.w / 2, R0.y + 20, "center", T.amber); }
      if (Wt && (st.pre === "zf" || st.pre === "rzf")) {   // ZF null lines: w_1 lies on the line orthogonal to h_2
        ctx.save(); ctx.beginPath(); ctx.rect(R0.x, R0.y, R0.w, R0.h); ctx.clip();
        hs.forEach((h, k) => {
          const o = [-h[1], h[0]], n = Math.hypot(o[0], o[1]), c = cols[1 - k];
          ctx.save(); ctx.strokeStyle = c; ctx.globalAlpha = 0.35; ctx.setLineDash([2, 4]); ctx.lineWidth = 1.2; ctx.beginPath();
          ctx.moveTo(p.sx(-2 * o[0] / n), p.sy(-2 * o[1] / n)); ctx.lineTo(p.sx(2 * o[0] / n), p.sy(2 * o[1] / n)); ctx.stroke(); ctx.restore();
        });
        ctx.restore();
        label(ctx, T, "dotted: directions a user cannot hear (ZF puts the other beam there)", R0.x + 6, R0.y + R0.h - 8, "left", T.muted);
      }
      hs.forEach((h, k) => vec(ctx, T, p, h, cols[k], "h" + (k + 1)));
      if (Wt) Wt.forEach((w, k) => vec(ctx, T, p, w.map(v => v * Math.SQRT2), cols[k], "w" + (k + 1), [6, 4], 1.8));
      // effective channel matrix
      const ev = Wt ? rEval(hs, Wt, P) : null, X0 = 420, Y0 = 52, cw = 96, ch = 44;
      title(ctx, T, "Effective channel E = HᵀW  (entry, and power P·E² in dB)", X0, 22);
      label(ctx, T, "data 1 (w1)", X0 + 70 + cw / 2, Y0 - 6, "center", T.E); label(ctx, T, "data 2 (w2)", X0 + 70 + cw * 1.5 + 8, Y0 - 6, "center", T.H);
      for (let k = 0; k < 2; k++) {
        label(ctx, T, "user " + (k + 1) + " hears", X0, Y0 + ch * k + ch / 2 + 8 * k + 4, "left", cols[k], "600 10.5px Inter, sans-serif");
        for (let j = 0; j < 2; j++) {
          const x = X0 + 70 + j * (cw + 8), y = Y0 + k * (ch + 8), v = ev ? ev[k].E[j] : NaN, own = j === k;
          roundRect(ctx, x, y, cw, ch, 6); ctx.fillStyle = own ? (T.dark ? "rgba(61,214,198,.18)" : "rgba(15,157,148,.12)") : (Math.abs(v) < 1e-6 ? T.panel : (T.dark ? "rgba(255,123,138,.20)" : "rgba(194,24,91,.10)")); ctx.fill();
          ctx.strokeStyle = T.border; ctx.stroke();
          label(ctx, T, isFinite(v) ? (Math.abs(v) < 5e-4 ? "0" : v.toFixed(3)) : "–", x + cw / 2, y + 19, "center", T.fg, "600 13px Inter, sans-serif");
          label(ctx, T, (own ? "signal " : "leak ") + (isFinite(v) ? (Math.abs(v) < 5e-4 ? "−∞ dB" : fmtDb(dB10(P * v * v))) : ""), x + cw / 2, y + 35, "center", T.muted, "10px Inter, sans-serif");
        }
      }
      // received power bars, dB relative to the noise
      const R2 = { x: 470, y: 200, w: 260, h: 150 }, y0 = -20, y1 = 30;
      title(ctx, T, "What each user receives (relative to noise)", X0, 186);
      axes(ctx, T, R2, 0, 1, y0, y1, "", "dB", { nx: 1, fx: () => "", fy: v => +v.toFixed(0), ylOff: 30 });
      hline(ctx, R2, mapY(R2, 0, y0, y1), T.muted, [3, 3]); label(ctx, T, "noise", R2.x + R2.w - 4, mapY(R2, 0, y0, y1) - 4, "right", T.muted);
      if (ev) ev.forEach((u, k) => {
        const bw = 34, xs = R2.x + 30 + k * 130;
        [[u.s, cols[k], "signal"], [u.i, T.amber, "interf."]].forEach(([v, c, nm], q) => {
          const db = Math.max(y0, dB10(v)), Y = mapY(R2, db, y0, y1), x = xs + q * (bw + 8);
          ctx.fillStyle = c; ctx.globalAlpha = q ? 0.75 : 0.9; ctx.fillRect(x, Y, bw, R2.y + R2.h - Y); ctx.globalAlpha = 1;
          label(ctx, T, v < 1e-9 ? "0" : fmt(dB10(v)), x + bw / 2, Y - 4, "center", T.fg, "10px Inter, sans-serif");
          label(ctx, T, nm, x + bw / 2, R2.y + R2.h + 13, "center", T.muted, "10px Inter, sans-serif");
        });
        label(ctx, T, "user " + (k + 1) + ": SINR " + fmtDb(dB10(u.sinr)), xs + 38, R2.y + R2.h + 29, "center", cols[k], "600 10.5px Inter, sans-serif");
        label(ctx, T, lg2(u.sinr).toFixed(2) + " b/s/Hz", xs + 38, R2.y + R2.h + 42, "center", cols[k], "10.5px Inter, sans-serif");
      });
      // comparison of all precoders
      const rows = ["none", "mrt", "zf", "rzf"].map(t => {
        const Wq = rPrecoder(hs, t, P); if (!Wq) return `<tr><td>${PNAMES[t]}</td><td colspan=3>singular</td></tr>`;
        const e = rEval(hs, Wq, P), r = e.map(u => lg2(u.sinr));
        const b = t === st.pre ? ["<b>", "</b>"] : ["", ""];
        return `<tr><td>${b[0]}${PNAMES[t]}${b[1]}</td><td>${fmtDb(dB10(e[0].sinr))}</td><td>${fmtDb(dB10(e[1].sinr))}</td><td>${b[0]}${(r[0] + r[1]).toFixed(2)}${b[1]} b/s/Hz</td></tr>`;
      }).join("");
      const ang = Math.acos(Math.max(-1, Math.min(1, rdot(hs[0], hs[1]) / Math.hypot(...hs[0]) / Math.hypot(...hs[1])))) * 180 / Math.PI;
      readout.innerHTML = `h₁ = (${hs[0].map(v => v.toFixed(2)).join(", ")}), h₂ = (${hs[1].map(v => v.toFixed(2)).join(", ")}), angle between them <b>${ang.toFixed(1)}°</b>. ` +
        `<table><tr><th>precoder</th><th>SINR user 1</th><th>SINR user 2</th><th>sum rate</th></tr>${rows}</table>`;
    }
    draw(); onTheme(draw);
  }

  // ================================================================== C53. the price of nulls: two users with correlated channels
  function nullsDemo(root) {
    const W0 = 760, H0 = 400;
    const st = { psi: 45, snr: 10 };
    const s0 = sl("Angle between the two channels ψ", 2, 90, 1, st.psi, v => v + "°", v => { st.psi = v; upd(); });
    const s1 = sl("Total transmit SNR P/σ²", -10, 30, 1, st.snr, v => v + " dB", v => { st.snr = v; upd(); });
    const { ctx, readout } = setup(root, W0, H0, [s0.row, s1.row],
      "Two equal-strength users whose channels make an angle ψ (correlation ρ = cos ψ). Left: sum rate versus ψ at the chosen SNR. Right: sum rate versus SNR at the chosen ψ. Grey: the interference-free bound, each user alone with half the power.");
    const R1 = { x: 60, y: 40, w: 300, h: 300 }, R2 = { x: 440, y: 40, w: 300, h: 300 }, upd = throttled(draw);
    const chan = psi => { const a = psi * Math.PI / 360; return [[Math.cos(a), -Math.sin(a)], [Math.cos(a), Math.sin(a)]]; };
    const sr = (psi, P, t) => { const hs = chan(psi), W = rPrecoder(hs, t, P); return W ? rEval(hs, W, P).reduce((s, u) => s + lg2(u.sinr), 0) : 0; };
    function draw() {
      const T = theme(), P = Math.pow(10, st.snr / 10), cs = { mrt: T.E, zf: T.H, rzf: T.acc };
      frame(ctx, T, W0, H0);
      const ps = Array.from({ length: 89 }, (_, i) => 2 + i), snrs = Array.from({ length: 81 }, (_, i) => -10 + i * 0.5);
      const top = Math.max(1, 2 * lg2(Math.pow(10, 30 / 10) / 2) + 0.5), top1 = Math.ceil(2 * lg2(P / 2) + 1);
      title(ctx, T, "Sum rate vs angle ψ  (SNR " + st.snr + " dB)", R1.x, 24);
      axes(ctx, T, R1, 0, 90, 0, top1, "angle between channels ψ (deg)", "sum rate (b/s/Hz)");
      plotLines(ctx, R1, ps, [{ y: ps.map(() => 2 * lg2(P / 2)), c: T.muted, dash: [5, 4], w: 1.4 }].concat(["mrt", "zf", "rzf"].map(t => ({ y: ps.map(p => sr(p, P, t)), c: cs[t], w: 2 }))), 0, 90, 0, top1);
      mark(ctx, T, R1, mapX(R1, st.psi, 0, 90), T.amber, "ψ = " + st.psi + "°");
      title(ctx, T, "Sum rate vs SNR  (ψ = " + st.psi + "°)", R2.x, 24);
      axes(ctx, T, R2, -10, 30, 0, Math.ceil(top), "total SNR P/σ² (dB)", "");
      plotLines(ctx, R2, snrs, [{ y: snrs.map(s => 2 * lg2(Math.pow(10, s / 10) / 2)), c: T.muted, dash: [5, 4], w: 1.4 }].concat(["mrt", "zf", "rzf"].map(t => ({ y: snrs.map(s => sr(st.psi, Math.pow(10, s / 10), t)), c: cs[t], w: 2 }))), -10, 30, 0, Math.ceil(top));
      mark(ctx, T, R2, mapX(R2, st.snr, -10, 30), T.amber, st.snr + " dB");
      legend(ctx, T, R2.x + 12, R2.y + 18, [[T.E, "MRT", "line"], [T.H, "ZF", "line"], [T.acc, "RZF", "line"], [T.muted, "no interference", "line"]]);
      const rho = Math.cos(st.psi * Math.PI / 180), pen = -10 * Math.log10(1 - rho * rho);
      const v = { mrt: sr(st.psi, P, "mrt"), zf: sr(st.psi, P, "zf"), rzf: sr(st.psi, P, "rzf") };
      readout.innerHTML = `ρ = cos ψ = <b>${rho.toFixed(3)}</b>. ZF removes the interference but pays a power penalty of 1/(1 − ρ²) = <b>${pen.toFixed(1)} dB</b> per user. ` +
        `MRT keeps the full beam gain but each user hears the other at ρ² = <b>${fmtDb(dB10(rho * rho))}</b> relative to its own signal, so its SINR can never exceed 1/ρ² = ${fmtDb(-dB10(rho * rho))}. ` +
        `Sum rates: MRT <b>${v.mrt.toFixed(2)}</b>, ZF <b>${v.zf.toFixed(2)}</b>, RZF <b>${v.rzf.toFixed(2)}</b> b/s/Hz (bound ${(2 * lg2(P / 2)).toFixed(2)}).`;
    }
    draw(); onTheme(draw);
  }

  // ------------------------------------------------------------------ two-user rate region by brute force over real beams
  // users h1, h2 in the plane; beams w_k = sqrt(p_k P)(cos a_k, sin a_k). Returns all points plus the Pareto boundary.
  function rateRegion(h1, h2, P, na, nb) {
    const A = Array.from({ length: na }, (_, i) => Math.PI * i / na), c = A.map(Math.cos), s = A.map(Math.sin), pts = [];
    const g11 = A.map((_, i) => (h1[0] * c[i] + h1[1] * s[i]) ** 2), g21 = A.map((_, i) => (h2[0] * c[i] + h2[1] * s[i]) ** 2);
    for (let q = 0; q <= nb; q++) {
      const p1 = P * q / nb, p2 = P - p1;
      for (let i = 0; i < na; i++) for (let j = 0; j < na; j++) {
        const r1 = lg2(p1 * g11[i] / (p2 * g11[j] + 1)), r2 = lg2(p2 * g21[j] / (p1 * g21[i] + 1));
        pts.push(r1, r2);
      }
    }
    return pts;
  }
  function pareto(pts, nbin) {
    let m1 = 0; for (let i = 0; i < pts.length; i += 2) m1 = Math.max(m1, pts[i]);
    const best = new Float64Array(nbin + 1).fill(0);
    for (let i = 0; i < pts.length; i += 2) { const b = Math.min(nbin, Math.floor(pts[i] / m1 * nbin)); if (pts[i + 1] > best[b]) best[b] = pts[i + 1]; }
    for (let b = nbin - 1; b >= 0; b--) best[b] = Math.max(best[b], best[b + 1]);
    return { m1, xs: Array.from({ length: nbin + 1 }, (_, b) => b / nbin * m1), ys: Array.from(best) };
  }
  const jain = r => { const s = r.reduce((a, b) => a + b, 0), q = r.reduce((a, b) => a + b * b, 0); return q > 0 ? s * s / (r.length * q) : 0; };
  function zfWaterfill(g, P) {          // ZF gains g_k; returns powers maximising sum log2(1 + p g)
    const K = g.length, idx = g.map((v, i) => i).sort((a, b) => g[b] - g[a]), p = new Array(K).fill(0);
    for (let n = K; n >= 1; n--) {
      const act = idx.slice(0, n), mu = (P + act.reduce((s, i) => s + 1 / g[i], 0)) / n;
      if (mu > 1 / g[act[n - 1]]) { act.forEach(i => { p[i] = mu - 1 / g[i]; }); return { p, mu }; }
    }
    return { p, mu: 0 };
  }
  function zfGains(hs) {                 // g_k = 1 / [(HᵀH)^-1]_kk for real channels
    const K = hs.length, G = new Float64Array(K * K);
    for (let i = 0; i < K; i++) for (let j = 0; j < K; j++) G[i * K + j] = rdot(hs[i], hs[j]);
    const Gi = rinv(G, K); return Gi ? hs.map((_, k) => 1 / Gi[k * K + k]) : hs.map(() => 0);
  }

  // ================================================================== C54. precoding metrics on the two-user rate region
  function metricsDemo(root) {
    const W0 = 760, H0 = 420;
    const st = { snr1: 10, pdbm: 30, psi: 50, g2: -6, pc: 2 };
    const s0 = sl("SNR at 1 W transmit power", 0, 30, 1, st.snr1, v => v + " dB", v => { st.snr1 = v; upd(); });
    const s1 = sl("Transmit power", 0, 40, 1, st.pdbm, v => v + " dBm (" + fmtW(Math.pow(10, (v - 30) / 10)) + ")", v => { st.pdbm = v; upd(); });
    const s2 = sl("Angle between the users' channels", 5, 90, 1, st.psi, v => v + "°", v => { st.psi = v; upd(); });
    const s3 = sl("User 2 channel gain (relative to user 1)", -20, 0, 1, st.g2, v => v + " dB", v => { st.g2 = v; upd(); });
    const s4 = sl("Circuit power (always on)", 0.1, 20, 0.1, st.pc, v => fmt(v, "W"), v => { st.pc = v; upd(); });
    const { ctx, readout } = setup(root, W0, H0, [s0.row, s1.row, s2.row, s3.row, s4.row],
      "Left: every pair of rates the two users can get at the chosen power, over all beam directions and power splits (shaded), with its outer edge, the Pareto boundary. The marks are the points different metrics pick. Right: energy efficiency, bits per joule of total consumed power, versus transmit power (ZF with water-filling, 20 MHz, power amplifier efficiency 35 %).");
    const R1 = { x: 60, y: 40, w: 300, h: 300 }, R2 = { x: 440, y: 40, w: 300, h: 300 }, upd = throttled(draw);
    function fmtW(w) { return w >= 1 ? fmt(w, "W") : fmt(w * 1000, "mW"); }
    function draw() {
      const T = theme(), P = Math.pow(10, (st.snr1 + st.pdbm - 30) / 10), a = st.psi * Math.PI / 360, g = Math.pow(10, st.g2 / 20);
      const h1 = [Math.cos(a), -Math.sin(a)], h2 = [g * Math.cos(a), g * Math.sin(a)];
      const pts = rateRegion(h1, h2, P, 72, 48), bd = pareto(pts, 160);
      let iS = 0, iM = 0, iF = 0, bS = -1, bM = -1, bF = -1e9;
      for (let i = 0; i < pts.length; i += 2) {
        const r1 = pts[i], r2 = pts[i + 1], s = r1 + r2, m = Math.min(r1, r2), f = Math.log(r1 + 1e-9) + Math.log(r2 + 1e-9);
        if (s > bS) { bS = s; iS = i; } if (m > bM) { bM = m; iM = i; } if (f > bF) { bF = f; iF = i; }
      }
      const pick = { "max sum rate": [pts[iS], pts[iS + 1], "■", T.H], "max-min fairness": [pts[iM], pts[iM + 1], "▲", T.acc], "proportional fairness": [pts[iF], pts[iF + 1], "●", T.amber] };
      ["zf", "mrt"].forEach(t => { const Wq = rPrecoder([h1, h2], t, P); if (Wq) { const e = rEval([h1, h2], Wq, P); pick[t.toUpperCase()] = [lg2(e[0].sinr), lg2(e[1].sinr), t === "zf" ? "×" : "+", T.E]; } });
      frame(ctx, T, W0, H0);
      const top = Math.max(bd.m1, ...bd.ys) * 1.08 + 0.1;
      title(ctx, T, "Rate region at " + st.pdbm + " dBm (SNR " + (st.snr1 + st.pdbm - 30) + " dB)", R1.x, 24);
      axes(ctx, T, R1, 0, top, 0, top, "rate of user 1 (b/s/Hz)", "rate of user 2 (b/s/Hz)");
      ctx.fillStyle = T.dark ? "rgba(124,180,255,.10)" : "rgba(29,78,216,.07)";
      for (let i = 0; i < pts.length; i += 14) ctx.fillRect(mapX(R1, pts[i], 0, top) - 0.6, mapY(R1, pts[i + 1], 0, top) - 0.6, 1.2, 1.2);
      plotLines(ctx, R1, bd.xs, [{ y: bd.ys, c: T.E, w: 2.2 }], 0, top, 0, top);
      ctx.save(); ctx.strokeStyle = T.grid; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(R1.x, R1.y + R1.h); ctx.lineTo(R1.x + R1.w, R1.y); ctx.stroke(); ctx.restore();
      Object.entries(pick).forEach(([nm, [x, y, sym, c]]) => label(ctx, T, sym, mapX(R1, x, 0, top), mapY(R1, y, 0, top) + 5, "center", c, "700 15px Inter, sans-serif"));
      legend(ctx, T, R1.x + R1.w - 128, R1.y + 16, [[T.H, "■ max sum"], [T.acc, "▲ max-min"], [T.amber, "● prop. fair"], [T.E, "× ZF, + MRT"]].map(([c, t]) => [c, t, "line"]));
      // energy efficiency vs transmit power, ZF + water-filling
      const gz = zfGains([h1, h2]), dbms = Array.from({ length: 121 }, (_, i) => i / 3), B = 20e6, eta = 0.35;
      const ee = dbms.map(d => { const Pw = Math.pow(10, (d - 30) / 10), Ps = Math.pow(10, (st.snr1 + d - 30) / 10), wf = zfWaterfill(gz, Ps); const r = wf.p.reduce((s, p, k) => s + lg2(p * gz[k]), 0); return B * r / (Pw / eta + st.pc) / 1e6; });
      let ib = 0; ee.forEach((v, i) => { if (v > ee[ib]) ib = i; });
      const eTop = Math.max(...ee) * 1.15 || 1;
      title(ctx, T, "Energy efficiency (ZF + water-filling)", R2.x, 24);
      axes(ctx, T, R2, 0, 40, 0, eTop, "transmit power (dBm)", "Mbit per joule");
      plotLines(ctx, R2, dbms, [{ y: ee, c: T.acc, w: 2.2 }], 0, 40, 0, eTop);
      mark(ctx, T, R2, mapX(R2, dbms[ib], 0, 40), T.H, "best: " + dbms[ib].toFixed(1) + " dBm", 0);
      mark(ctx, T, R2, mapX(R2, st.pdbm, 0, 40), T.amber, Math.abs(st.pdbm - dbms[ib]) > 4 ? "now" : "", 1, [2, 3]);
      const rowsH = Object.entries(pick).map(([nm, [x, y]]) => `<tr><td>${nm}</td><td>${x.toFixed(2)}</td><td>${y.toFixed(2)}</td><td>${(x + y).toFixed(2)}</td><td>${Math.min(x, y).toFixed(2)}</td><td>${jain([x, y]).toFixed(3)}</td></tr>`).join("");
      const iNow = Math.round(st.pdbm * 3);
      readout.innerHTML = `<table><tr><th>operating point</th><th>R₁</th><th>R₂</th><th>sum</th><th>min</th><th>Jain index</th></tr>${rowsH}</table>` +
        `Energy efficiency now: <b>${fmt(ee[iNow])} Mbit/J</b>; it peaks at <b>${dbms[ib].toFixed(1)} dBm</b> with ${fmt(ee[ib])} Mbit/J. More power always buys more rate, but past the peak each extra joule buys fewer bits.`;
    }
    draw(); onTheme(draw);
  }

  // ------------------------------------------------------------------ Part 7 helpers: complex channels and power allocation
  function randH(M, K, seed, spreadDb) {   // i.i.d. Rayleigh, user k scaled by a large-scale gain falling linearly in dB
    const r = rng(seed), Hr = new Float64Array(M * K), Hi = new Float64Array(M * K);
    for (let k = 0; k < K; k++) {
      const b = Math.pow(10, -(spreadDb || 0) * (K > 1 ? k / (K - 1) : 0) / 20) / Math.SQRT2;
      for (let m = 0; m < M; m++) { Hr[m * K + k] = b * gauss(r); Hi[m * K + k] = b * gauss(r); }
    }
    return [Hr, Hi];
  }
  function czfGains(Hr, Hi, M, K) {
    const [Gr, Gi] = cAhB(Hr, Hi, Hr, Hi, M, K, K), [Ir] = cinv(Gr, Gi, K);
    return Array.from({ length: K }, (_, k) => 1 / Ir[k * K + k]);
  }
  function maxminPow(g, P) { const t = P / g.reduce((s, v) => s + 1 / v, 0); return g.map(v => t / v); }
  function pfPow(g, P) {                  // maximise sum_k log(log2(1 + p_k g_k)) subject to sum p = P (KKT, nested bisection)
    const dR = (p, gk) => { const x = 1 + p * gk; return gk / (x * Math.log(x)); };  // d/dp log(ln(1 + p g)), decreasing in p
    const pOf = (nu, gk) => { let lo = 1e-12, hi = P; if (dR(hi, gk) >= nu) return hi; for (let i = 0; i < 60; i++) { const m = Math.sqrt(lo * hi); if (dR(m, gk) > nu) lo = m; else hi = m; } return Math.sqrt(lo * hi); };
    let lo = 1e-9, hi = 1e9;
    for (let i = 0; i < 80; i++) { const nu = Math.sqrt(lo * hi), s = g.reduce((a, gk) => a + pOf(nu, gk), 0); if (s > P) lo = nu; else hi = nu; }
    return g.map(gk => pOf(Math.sqrt(lo * hi), gk));
  }
  const POLICIES = [["wf", "water-filling (max sum rate)"], ["eq", "equal power"], ["pf", "proportional fairness"], ["mm", "max-min fairness"]];
  function powersFor(pol, g, P) { return pol === "wf" ? zfWaterfill(g, P).p : pol === "eq" ? g.map(() => P / g.length) : pol === "pf" ? pfPow(g, P) : maxminPow(g, P); }

  // ================================================================== C55. power allocation on top of zero forcing
  function zfpaDemo(root) {
    const W0 = 760, H0 = 400;
    const st = { M: 8, K: 4, snr: 10, spread: 12, pol: "wf", seed: 7 };
    const s0 = sl("Base-station antennas M", 2, 16, 1, st.M, v => v, v => { st.M = v; if (st.K > v) { st.K = v; s1.inp.value = v; s1.out.textContent = v; } upd(); });
    const s1 = sl("Users K", 1, 8, 1, st.K, v => v, v => { st.K = Math.min(v, st.M); s1.inp.value = st.K; s1.out.textContent = st.K; upd(); });
    const s2 = sl("Total transmit SNR P/σ²", -10, 30, 1, st.snr, v => v + " dB", v => { st.snr = v; upd(); });
    const s3 = sl("Path-loss spread, first to last user", 0, 30, 1, st.spread, v => v + " dB", v => { st.spread = v; upd(); });
    const p0 = selectCtrl("Power allocation", POLICIES, v => { st.pol = v; upd(); });
    const b0 = button("New channels", () => { st.seed++; upd(); });
    const { ctx, readout } = setup(root, W0, H0, [s0.row, s1.row, s2.row, s3.row, p0.row, b0],
      "Zero forcing turns the K users into K separate, interference-free pipes with gains g_k = 1/[(HᴴH)⁻¹]_kk. Left: each user's floor 1/g_k (grey) with its power p_k poured on top (colour). With water-filling the tops are level. Right: the rates each policy gives.");
    const R1 = { x: 60, y: 40, w: 300, h: 300 }, R2 = { x: 440, y: 40, w: 300, h: 300 }, upd = throttled(draw);
    function draw() {
      const T = theme(), M = st.M, K = st.K, P = Math.pow(10, st.snr / 10), [Hr, Hi] = randH(M, K, st.seed, st.spread), g = czfGains(Hr, Hi, M, K);
      const all = {}; POLICIES.forEach(([k]) => { const p = powersFor(k, g, P); all[k] = { p, r: p.map((v, i) => lg2(v * g[i])) }; });
      const cur = all[st.pol], cols = UCOL(T);
      frame(ctx, T, W0, H0);
      // vessel
      const fl = g.map(v => 1 / v), tops = fl.map((f, i) => f + cur.p[i]);
      let ymax = Math.max(...tops.filter((t, i) => cur.p[i] > 1e-9), P / K) * 1.25;
      if (st.pol === "wf") ymax = Math.max(ymax, zfWaterfill(g, P).mu * 1.25);
      title(ctx, T, "Floors 1/g_k and powers p_k  (" + POLICIES.find(q => q[0] === st.pol)[1] + ")", R1.x, 24);
      axes(ctx, T, R1, 0, K, 0, ymax, "user k", "power (× noise)", { nx: K, fx: () => "", fy: v => +v.toFixed(2) });
      const bw = R1.w / K * 0.7;
      for (let k = 0; k < K; k++) {
        const x = R1.x + (k + 0.15) * R1.w / K, yF = mapY(R1, Math.min(fl[k], ymax), 0, ymax), yT = mapY(R1, Math.min(tops[k], ymax), 0, ymax);
        ctx.fillStyle = T.dark ? "rgba(230,237,243,.22)" : "rgba(15,44,76,.16)"; ctx.fillRect(x, yF, bw, R1.y + R1.h - yF);
        ctx.fillStyle = cols[k % cols.length]; ctx.globalAlpha = 0.8; ctx.fillRect(x, yT, bw, yF - yT); ctx.globalAlpha = 1;
        if (fl[k] > ymax) label(ctx, T, "↑ " + fmt(fl[k]), x + bw / 2, R1.y + 12, "center", T.muted);
        label(ctx, T, String(k + 1), x + bw / 2, R1.y + R1.h + 13, "center", T.muted);
      }
      if (st.pol === "wf") { const mu = zfWaterfill(g, P).mu; if (mu < ymax) { hline(ctx, R1, mapY(R1, mu, 0, ymax), T.E, [5, 4], 1.4); label(ctx, T, "water level μ", R1.x + R1.w - 4, mapY(R1, mu, 0, ymax) - 4, "right", T.E); } }
      // rates per policy
      const rmax = Math.max(...POLICIES.flatMap(([k]) => all[k].r)) * 1.15 || 1, gw = R2.w / K;
      title(ctx, T, "Rate per user for each policy", R2.x, 24);
      axes(ctx, T, R2, 0, K, 0, rmax, "user k", "rate (b/s/Hz)", { nx: K, fx: () => "", fy: v => +v.toFixed(2) });
      const pc = { wf: T.H, eq: T.muted, pf: T.amber, mm: T.acc };
      POLICIES.forEach(([key], q) => all[key].r.forEach((r, k) => {
        const x = R2.x + k * gw + gw * 0.1 + q * gw * 0.2, Y = mapY(R2, r, 0, rmax);
        ctx.fillStyle = pc[key]; ctx.globalAlpha = key === st.pol ? 1 : 0.45; ctx.fillRect(x, Y, gw * 0.18, R2.y + R2.h - Y); ctx.globalAlpha = 1;
      }));
      for (let k = 0; k < K; k++) label(ctx, T, String(k + 1), R2.x + (k + 0.5) * gw, R2.y + R2.h + 13, "center", T.muted);
      legend(ctx, T, R2.x + R2.w - 150, R2.y + 16, POLICIES.map(([k, t]) => [pc[k], t.split(" (")[0]]));
      const rows = POLICIES.map(([k, t]) => { const r = all[k].r, s = r.reduce((a, b) => a + b, 0), b = k === st.pol ? ["<b>", "</b>"] : ["", ""]; return `<tr><td>${b[0]}${t}${b[1]}</td><td>${b[0]}${s.toFixed(2)}${b[1]}</td><td>${Math.min(...r).toFixed(2)}</td><td>${jain(r).toFixed(3)}</td><td>${r.filter(v => v > 1e-6).length} of ${K}</td></tr>`; }).join("");
      readout.innerHTML = `ZF gains g_k (dB above noise per unit power): ${g.map(v => fmt(dB10(v))).join(", ")}. ` +
        `<table><tr><th>policy</th><th>sum rate</th><th>min rate</th><th>Jain index</th><th>users served</th></tr>${rows}</table>`;
    }
    draw(); onTheme(draw);
  }

  // ------------------------------------------------------------------ SINR targets: uplink-downlink duality (real 2-D toy)
  function rsolve2(A, b) { const n = b.length, Ai = rinv(A, n); return Ai ? b.map((_, i) => b.reduce((s, v, j) => s + Ai[i * n + j] * v, 0)) : null; }
  function dlPowers(hs, U, gam) {         // downlink powers that give SINR gam to every user with beam directions U (noise 1)
    const K = hs.length, G = hs.map(h => U.map(u => rdot(h, u) ** 2)), A = new Float64Array(K * K), b = [];
    for (let k = 0; k < K; k++) { const d = gam / G[k][k]; b.push(d); for (let j = 0; j < K; j++) A[k * K + j] = (j === k ? 1 : 0) - (j === k ? 0 : d * G[k][j]); }
    const p = rsolve2(A, b); return p && p.every(v => v > 0 && isFinite(v)) ? p : null;
  }
  function optBeams(hs, gam) {            // fixed-point uplink power iteration (Yates); MMSE beams; downlink powers by duality
    const K = hs.length, M = hs[0].length; let q = new Array(K).fill(0), it = 0;
    const S = (k, q) => { const A = new Float64Array(M * M); for (let i = 0; i < M; i++) A[i * M + i] = 1; hs.forEach((h, j) => { if (j !== k) for (let a = 0; a < M; a++) for (let b = 0; b < M; b++) A[a * M + b] += q[j] * h[a] * h[b]; }); return A; };
    for (; it < 4000; it++) {
      const qn = hs.map((h, k) => { const x = rsolve2(S(k, q), h); return gam / rdot(h, x); });
      if (Math.max(...qn) > 1e8) return null;
      const ch = Math.max(...qn.map((v, k) => Math.abs(v - q[k]) / v)); q = qn; if (ch < 1e-10) break;
    }
    if (it >= 4000) return null;
    const U = hs.map((h, k) => { const x = rsolve2(S(k, q), h), n = Math.hypot(...x); return x.map(v => v / n); });
    const p = dlPowers(hs, U, gam); return p ? { p, U, q, it: it + 1 } : null;
  }
  function fixedBeams(hs, gam, type) {
    let U;
    if (type === "mrt") U = hs.map(h => { const n = Math.hypot(...h); return h.map(v => v / n); });
    else { if (hs.length > hs[0].length) return null; const W = rPrecoder(hs, "zf", 1); if (!W) return null; U = W.map(w => { const n = Math.hypot(...w); return w.map(v => v / n); }); }
    const p = dlPowers(hs, U, gam); return p ? { p, U } : null;
  }
  function solveTarget(hs, gam, kind) { return kind === "opt" ? optBeams(hs, gam) : fixedBeams(hs, gam, kind); }

  // ================================================================== C56. meeting SINR targets with minimum power
  function sinrtDemo(root) {
    const W0 = 760, H0 = 420;
    const st = { K: 3, a2: 35, a3: 80, g3: -2, gdb: 0, bud: 20 };
    const p0 = selectCtrl("Users (2 antennas)", [["3", "3 users"], ["2", "2 users"]], v => { st.K = +v; upd(); });
    const s0 = sl("Direction of user 2's channel", 5, 175, 1, st.a2, v => v + "°", v => { st.a2 = v; upd(); });
    const s1 = sl("Direction of user 3's channel", 5, 175, 1, st.a3, v => v + "°", v => { st.a3 = v; upd(); });
    const s2 = sl("User 3 channel gain", -10, 0, 1, st.g3, v => v + " dB", v => { st.g3 = v; upd(); });
    const s3 = sl("SINR target γ (every user)", -10, 20, 0.5, st.gdb, v => v + " dB", v => { st.gdb = v; upd(); });
    const s4 = sl("Power budget", 0, 40, 1, st.bud, v => v + " dB", v => { st.bud = v; upd(); });
    const { ctx, readout } = setup(root, W0, H0, [p0.row, s0.row, s1.row, s2.row, s3.row, s4.row],
      "Two transmit antennas. User 1's channel points along antenna 1; the sliders turn the others. Left: channels (solid) and the optimal beams (dashed, length ∝ √power). Right: the least total power that gives every user SINR γ, for the optimal beams, ZF beams and MRT beams; a missing curve means the target cannot be met at any power. Where a curve crosses the budget is the best common SINR that method can reach (max-min fairness).");
    const R0 = { x: 20, y: 40, w: 330, h: 330 }, R2 = { x: 440, y: 40, w: 300, h: 300 }, upd = throttled(draw);
    const maxmin = (hs, kind, bud) => {   // largest common SINR (dB) reachable within the budget, by bisection
      let lo = -30, hi = 40; const ok = g => { const s = solveTarget(hs, Math.pow(10, g / 10), kind); return s && dB10(s.p.reduce((a, b) => a + b, 0)) <= bud; };
      if (!ok(lo)) return -Infinity;
      for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if (ok(m)) lo = m; else hi = m; }
      return lo;
    };
    function draw() {
      const T = theme(), K = st.K, dir = a => [Math.cos(a * Math.PI / 180), Math.sin(a * Math.PI / 180)], g3 = Math.pow(10, st.g3 / 20);
      const hs = [dir(0), dir(st.a2), dir(st.a3).map(v => v * g3)].slice(0, K), cols = [T.E, T.H, T.acc], gam = Math.pow(10, st.gdb / 10);
      frame(ctx, T, W0, H0);
      title(ctx, T, "Channels h_k and optimal beams (γ = " + st.gdb + " dB)", R0.x, 24);
      const pl = plane(ctx, T, R0, 1.4);
      hs.forEach((h, k) => vec(ctx, T, pl, h, cols[k], "h" + (k + 1)));
      const so = optBeams(hs, gam);
      if (so) { const pm = Math.sqrt(Math.max(...so.p)); so.U.forEach((u, k) => vec(ctx, T, pl, u.map(v => v * 1.2 * Math.sqrt(so.p[k]) / pm), cols[k], "", [6, 4], 1.8)); }
      else label(ctx, T, "target not reachable at any power", R0.x + R0.w / 2, R0.y + 20, "center", T.amber, "600 11px Inter, sans-serif");
      // minimum power curves
      const gs = Array.from({ length: 61 }, (_, i) => -10 + i * 0.5), y0 = -10, y1 = 45;
      const curve = kind => gs.map(g => { const s = solveTarget(hs, Math.pow(10, g / 10), kind); return s ? dB10(s.p.reduce((a, b) => a + b, 0)) : NaN; });
      const kinds = [["opt", "optimal", T.acc], ["zf", "ZF beams", T.H], ["mrt", "MRT beams", T.E]];
      title(ctx, T, "Least total power to give everyone SINR γ", R2.x, 24);
      axes(ctx, T, R2, -10, 20, y0, y1, "SINR target γ (dB)", "total power (dB above noise)");
      plotLines(ctx, R2, gs, kinds.map(([k, , c]) => ({ y: curve(k), c, w: 2 })), -10, 20, y0, y1);
      hline(ctx, R2, mapY(R2, st.bud, y0, y1), T.amber, [5, 4], 1.4); label(ctx, T, "budget", R2.x + 4, mapY(R2, st.bud, y0, y1) - 4, "left", T.amber);
      mark(ctx, T, R2, mapX(R2, st.gdb, -10, 20), T.muted, "γ", 0, [2, 3]);
      legend(ctx, T, R2.x + 12, R2.y + 30, kinds.map(([, t, c]) => [c, t, "line"]));
      const rows = kinds.map(([k, t]) => {
        const s = solveTarget(hs, gam, k), mm = maxmin(hs, k, st.bud);
        const pw = s ? s.p.map(v => fmt(dB10(v))).join(" / ") + " dB" : "infeasible", tot = s ? fmtDb(dB10(s.p.reduce((a, b) => a + b, 0))) : "–";
        return `<tr><td>${t}</td><td>${tot}</td><td>${pw}</td><td>${isFinite(mm) ? fmtDb(mm) : "none"}</td></tr>`;
      }).join("");
      readout.innerHTML = `<table><tr><th>beams</th><th>total power for γ = ${st.gdb} dB</th><th>per-user powers</th><th>best common SINR within ${st.bud} dB</th></tr>${rows}</table>` +
        (so ? `The optimal solution took <b>${so.it}</b> fixed-point iterations; its uplink (dual) powers add up to ${fmtDb(dB10(so.q.reduce((a, b) => a + b, 0)))}, the same total as the downlink, as duality says.` : "");
    }
    draw(); onTheme(draw);
  }

  // ------------------------------------------------------------------ WMMSE for the multi-user MISO downlink (complex)
  function cRates(Hr, Hi, Wr, Wi, M, K) {
    const [Er, Ei] = cAhB(Hr, Hi, Wr, Wi, M, K, K);
    return Array.from({ length: K }, (_, k) => { let s = 0, t = 1; for (let j = 0; j < K; j++) { const v = Er[k * K + j] ** 2 + Ei[k * K + j] ** 2; t += v; if (j === k) s = v; } return lg2(s / (t - s)); });
  }
  function scaled(W, P) { return [W[0].map(v => v * Math.sqrt(P)), W[1].map(v => v * Math.sqrt(P))]; }
  function wmmse(Hr, Hi, M, K, P, W0, iters) {
    let [Wr, Wi] = [Float64Array.from(W0[0]), Float64Array.from(W0[1])]; const hist = [cRates(Hr, Hi, Wr, Wi, M, K).reduce((a, b) => a + b, 0)];
    for (let it = 0; it < iters; it++) {
      const [Er, Ei] = cAhB(Hr, Hi, Wr, Wi, M, K, K), ur = [], ui = [], om = [];
      for (let k = 0; k < K; k++) {
        let t = 1; for (let j = 0; j < K; j++) t += Er[k * K + j] ** 2 + Ei[k * K + j] ** 2;
        const sr = Er[k * K + k], si = Ei[k * K + k], s = sr * sr + si * si;
        ur.push(sr / t); ui.push(si / t); om.push(t / (t - s));          // u_k = h_kᴴw_k / total; weight = 1/MSE = 1 + SINR
      }
      const Ar = new Float64Array(M * M), Ai = new Float64Array(M * M);
      for (let j = 0; j < K; j++) { const c = om[j] * (ur[j] ** 2 + ui[j] ** 2); for (let a = 0; a < M; a++) for (let b = 0; b < M; b++) {
        const har = Hr[a * K + j], hai = Hi[a * K + j], hbr = Hr[b * K + j], hbi = Hi[b * K + j];
        Ar[a * M + b] += c * (har * hbr + hai * hbi); Ai[a * M + b] += c * (hai * hbr - har * hbi); } }
      const build = mu => {
        const Br = Float64Array.from(Ar), Bi = Float64Array.from(Ai); for (let a = 0; a < M; a++) Br[a * M + a] += mu;
        const [Ir, Ii] = cinv(Br, Bi, M), Nr = new Float64Array(M * K), Ni = new Float64Array(M * K); let pw = 0;
        for (let k = 0; k < K; k++) {
          const xr = new Float64Array(M), xi = new Float64Array(M); for (let m = 0; m < M; m++) { xr[m] = Hr[m * K + k]; xi[m] = Hi[m * K + k]; }
          const [yr, yi] = cmatvec(Ir, Ii, M, xr, xi), cr = om[k] * ur[k], ci = -om[k] * ui[k];   // w_k = ω_k conj(u_k) (A + μI)⁻¹ h_k
          for (let m = 0; m < M; m++) { Nr[m * K + k] = cr * yr[m] - ci * yi[m]; Ni[m * K + k] = cr * yi[m] + ci * yr[m]; pw += Nr[m * K + k] ** 2 + Ni[m * K + k] ** 2; }
        }
        return { Nr, Ni, pw };
      };
      let res = K >= M ? build(0) : null;
      if (!res || !isFinite(res.pw) || res.pw > P) {
        let lo = 0, hi = 1e-3; while (build(hi).pw > P && hi < 1e12) hi *= 4;
        for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (build(m).pw > P) lo = m; else hi = m; }
        res = build(hi);
      }
      Wr = res.Nr; Wi = res.Ni; hist.push(cRates(Hr, Hi, Wr, Wi, M, K).reduce((a, b) => a + b, 0));
    }
    return { hist, Wr, Wi };
  }
  function baseline(Hr, Hi, M, K, P, t) { if (t === "zf" && K > M) return null; return scaled(precoder(Hr, Hi, M, K, t, P), P); }

  // ================================================================== C57. WMMSE: sum-rate maximisation by iteration
  function wmmseDemo(root) {
    const W0 = 760, H0 = 400;
    const st = { M: 4, K: 4, snr: 10, seed: 3 };
    const s0 = sl("Base-station antennas M", 2, 8, 1, st.M, v => v, v => { st.M = v; upd(); });
    const s1 = sl("Users K", 2, 8, 1, st.K, v => v, v => { st.K = v; upd(); });
    const s2 = sl("Total transmit SNR P/σ²", -10, 30, 1, st.snr, v => v + " dB", v => { st.snr = v; upd(); });
    const b0 = button("New channels", () => { st.seed++; upd(); });
    const { ctx, readout } = setup(root, W0, H0, [s0.row, s1.row, s2.row, b0],
      "Rayleigh-fading users, total power P. Left: sum rate after each WMMSE iteration, started from RZF and from MRT, against the closed-form precoders (flat lines). Right: sum rate versus SNR for each method (WMMSE: the better of 40 iterations from RZF and from MRT).");
    const R1 = { x: 60, y: 40, w: 300, h: 300 }, R2 = { x: 440, y: 40, w: 300, h: 300 }, upd = throttled(draw);
    function draw() {
      const T = theme(), M = st.M, K = st.K, P = Math.pow(10, st.snr / 10), [Hr, Hi] = randH(M, K, st.seed, 0), N = 30;
      const base = {}; ["mrt", "zf", "rzf"].forEach(t => { const W = baseline(Hr, Hi, M, K, P, t); base[t] = W ? cRates(Hr, Hi, W[0], W[1], M, K).reduce((a, b) => a + b, 0) : NaN; });
      const fromR = wmmse(Hr, Hi, M, K, P, baseline(Hr, Hi, M, K, P, "rzf"), N), fromM = wmmse(Hr, Hi, M, K, P, baseline(Hr, Hi, M, K, P, "mrt"), N);
      frame(ctx, T, W0, H0);
      const top = Math.max(...fromR.hist, ...fromM.hist, ...Object.values(base).filter(isFinite)) * 1.12 + 0.1, its = Array.from({ length: N + 1 }, (_, i) => i);
      title(ctx, T, "WMMSE iterations  (M = " + M + ", K = " + K + ", " + st.snr + " dB)", R1.x, 24);
      axes(ctx, T, R1, 0, N, 0, top, "iteration", "sum rate (b/s/Hz)");
      plotLines(ctx, R1, its, [{ y: its.map(() => base.mrt), c: T.E, dash: [5, 4], w: 1.3 }, { y: its.map(() => base.zf), c: T.H, dash: [5, 4], w: 1.3 }, { y: its.map(() => base.rzf), c: T.acc, dash: [5, 4], w: 1.3 },
        { y: fromR.hist, c: T.amber, w: 2.4 }, { y: fromM.hist, c: T.violet, w: 2 }], 0, N, 0, top);
      ctx.fillStyle = T.dark ? "rgba(14,17,22,.88)" : "rgba(255,255,255,.9)"; ctx.fillRect(R1.x + R1.w - 146, R1.y + R1.h - 93, 140, 82);
      legend(ctx, T, R1.x + R1.w - 140, R1.y + R1.h - 80, [[T.amber, "WMMSE from RZF", "line"], [T.violet, "WMMSE from MRT", "line"], [T.acc, "RZF", "line"], [T.H, "ZF", "line"], [T.E, "MRT", "line"]]);
      legend(ctx, T, R2.x + 12, R2.y + 16, [[T.amber, "WMMSE", "line"], [T.acc, "RZF", "line"], [T.H, "ZF", "line"], [T.E, "MRT", "line"]]);
      const snrs = [-10, -5, 0, 5, 10, 15, 20, 25, 30], cur = { mrt: [], zf: [], rzf: [], wm: [] };
      snrs.forEach(s => {
        const p = Math.pow(10, s / 10);
        ["mrt", "zf", "rzf"].forEach(t => { const W = baseline(Hr, Hi, M, K, p, t); cur[t].push(W ? cRates(Hr, Hi, W[0], W[1], M, K).reduce((a, b) => a + b, 0) : NaN); });
        cur.wm.push(Math.max(wmmse(Hr, Hi, M, K, p, baseline(Hr, Hi, M, K, p, "rzf"), 40).hist.pop(), wmmse(Hr, Hi, M, K, p, baseline(Hr, Hi, M, K, p, "mrt"), 40).hist.pop()));
      });
      const top2 = Math.max(...cur.wm, ...cur.rzf) * 1.1 + 0.1;
      title(ctx, T, "Sum rate vs SNR (this channel)", R2.x, 24);
      axes(ctx, T, R2, -10, 30, 0, top2, "total SNR P/σ² (dB)", "");
      plotLines(ctx, R2, snrs, [{ y: cur.mrt, c: T.E, w: 1.8 }, { y: cur.zf, c: T.H, w: 1.8 }, { y: cur.rzf, c: T.acc, w: 1.8 }, { y: cur.wm, c: T.amber, w: 2.4 }], -10, 30, 0, top2);
      mark(ctx, T, R2, mapX(R2, st.snr, -10, 30), T.muted, st.snr + " dB", 0, [2, 3]);
      const rW = cRates(Hr, Hi, fromR.Wr, fromR.Wi, M, K), Wq = baseline(Hr, Hi, M, K, P, "rzf"), rR = cRates(Hr, Hi, Wq[0], Wq[1], M, K);
      const wmB = Math.max(fromR.hist[N], fromM.hist[N]);
      readout.innerHTML = `Sum rates: MRT <b>${fmt(base.mrt)}</b>, ZF <b>${isFinite(base.zf) ? fmt(base.zf) : "n/a (K > M)"}</b>, RZF <b>${fmt(base.rzf)}</b>, WMMSE <b>${fmt(fromR.hist[N])}</b> from RZF and <b>${fmt(fromM.hist[N])}</b> from MRT` +
        (Math.abs(fromR.hist[N] - fromM.hist[N]) > 0.05 * wmB ? " (different starting points end at different local optima)" : "") + `. ` +
        `Per-user rates, RZF: ${rR.map(v => v.toFixed(2)).join(", ")}; WMMSE: ${rW.map(v => v.toFixed(2)).join(", ")}` +
        (rW.some(v => v < 0.05) ? ". WMMSE switches some users (nearly) off: the sum rate does not care who gets the bits." : ".");
    }
    draw(); onTheme(draw);
  }

  // ------------------------------------------------------------------ Gamma(M, 1/M) distribution of the hardened gain
  const lnFact = n => { let s = 0; for (let i = 2; i <= n; i++) s += Math.log(i); return s; };
  function gamPdf(x, M) { return x <= 0 ? 0 : Math.exp(M * Math.log(M) + (M - 1) * Math.log(x) - M * x - lnFact(M - 1)); }
  function gamCdf(x, M) {                 // P(X < x) = 1 - e^{-z} sum_{n<M} z^n/n!, z = M x (log-sum-exp)
    if (x <= 0) return 0; const z = M * x; let mx = -Infinity; const t = [];
    for (let n = 0; n < M; n++) { const v = n * Math.log(z) - lnFact(n) - z; t.push(v); if (v > mx) mx = v; }
    const s = Math.exp(mx) * t.reduce((a, v) => a + Math.exp(v - mx), 0); return Math.max(0, 1 - s);
  }
  function gamQ(p, M) { let lo = 0, hi = 5; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (gamCdf(m, M) < p) lo = m; else hi = m; } return (lo + hi) / 2; }

  // ================================================================== C58. channel hardening by numbers
  function hardNumDemo(root) {
    const W0 = 760, H0 = 400, MS = [1, 2, 4, 8, 16, 32, 64, 128, 256];
    const st = { mi: 4, rho: 0, seed: 1 };
    const s0 = sl("Antennas M", 0, 8, 1, st.mi, v => MS[v], v => { st.mi = v; upd(); });
    const s1 = sl("SNR per antenna ρ", -20, 20, 1, st.rho, v => v + " dB", v => { st.rho = v; upd(); });
    const b0 = button("Redraw 2000 blocks", () => { st.seed++; upd(); });
    const { ctx, readout } = setup(root, W0, H0, [s0.row, s1.row, b0],
      "i.i.d. Rayleigh fading, maximum-ratio precoding, 2000 independent coherence blocks. Left: histogram of the normalised gain ‖h‖²/M with its exact Gamma(M, 1/M) density and the 1 % point (the fade margin for 99 % reliability). Right: the downlink rate when the user knows its channel exactly (ergodic, simulated) and when it knows only the average, the hardening bound.");
    const R1 = { x: 60, y: 40, w: 300, h: 300 }, R2 = { x: 440, y: 40, w: 300, h: 300 }, upd = throttled(draw);
    function draw() {
      const T = theme(), M = MS[st.mi], rho = Math.pow(10, st.rho / 10), r = rng(1000 * st.seed + M), NB = 2000;
      const x = Array.from({ length: NB }, () => { let s = 0; for (let m = 0; m < M; m++) s -= Math.log(r()); return s / M; });
      const mean = x.reduce((a, b) => a + b, 0) / NB, sd = Math.sqrt(x.reduce((a, b) => a + (b - mean) ** 2, 0) / NB);
      const lowMC = x.filter(v => v < 0.5).length / NB, lowTh = gamCdf(0.5, M), q1 = gamQ(0.01, M);
      frame(ctx, T, W0, H0);
      const nb = 60, xmax = 3, hist = new Array(nb).fill(0); x.forEach(v => { const b = Math.floor(v / xmax * nb); if (b >= 0 && b < nb) hist[b]++; });
      const dens = hist.map(c => c / NB / (xmax / nb)), xs = Array.from({ length: 301 }, (_, i) => i * xmax / 300), pdf = xs.map(v => gamPdf(v, M));
      const top = Math.max(...dens, ...pdf) * 1.1;
      title(ctx, T, "Normalised gain ‖h‖²/M over 2000 blocks (M = " + M + ")", R1.x, 24);
      axes(ctx, T, R1, 0, xmax, 0, top, "‖h‖²/M  (mean 1)", "density");
      ctx.fillStyle = T.dark ? "rgba(124,180,255,.45)" : "rgba(29,78,216,.30)";
      dens.forEach((d, b) => { const X = mapX(R1, b * xmax / nb, 0, xmax), Y = mapY(R1, Math.min(d, top), 0, top); ctx.fillRect(X, Y, R1.w / nb - 1, R1.y + R1.h - Y); });
      plotLines(ctx, R1, xs, [{ y: pdf, c: T.H, w: 2 }], 0, xmax, 0, top);
      mark(ctx, T, R1, mapX(R1, q1, 0, xmax), T.amber, "1 %: " + fmtDb(dB10(q1)), 0);
      mark(ctx, T, R1, mapX(R1, 1, 0, xmax), T.muted, "mean", 3, [2, 3]);
      // rate vs M: perfect CSI (ergodic, MC) and hardening (use-and-then-forget) bound
      const rp = [], rh = [], lm = MS.map(v => Math.log2(v));
      MS.forEach((Mm, i) => { const rr = rng(77 + i); let s = 0; for (let b = 0; b < 1500; b++) { let g = 0; for (let m = 0; m < Mm; m++) g -= Math.log(rr()); s += lg2(rho * g * g / Mm); } rp.push(s / 1500); rh.push(lg2(rho * Mm / (rho + 1))); });
      const top2 = Math.max(...rp) * 1.12 + 0.2;
      title(ctx, T, "Downlink rate with MRT, ρ = " + st.rho + " dB per antenna", R2.x, 24);
      axes(ctx, T, R2, 0, 8, 0, top2, "antennas M", "rate (b/s/Hz)", { nx: 8, fx: v => Math.abs(v - Math.round(v)) < 1e-6 ? String(Math.pow(2, Math.round(v))) : "", fy: v => +v.toFixed(1) });
      plotLines(ctx, R2, lm, [{ y: rp, c: T.E, w: 2.2 }, { y: rh, c: T.acc, w: 2.2, dash: [6, 4] }], 0, 8, 0, top2);
      mark(ctx, T, R2, mapX(R2, Math.log2(M), 0, 8), T.amber, "M = " + M, 0, [2, 3]);
      legend(ctx, T, R2.x + 12, R2.y + 30, [[T.E, "user knows h (ergodic)", "line"], [T.acc, "user knows only the mean (hardening)", "line"]]);
      readout.innerHTML = `<table><tr><th>M = ${M}</th><th>theory</th><th>2000 blocks</th></tr>` +
        `<tr><td>mean of ‖h‖²/M</td><td>1</td><td>${mean.toFixed(3)}</td></tr><tr><td>standard deviation</td><td>1/√M = ${(1 / Math.sqrt(M)).toFixed(3)}</td><td>${sd.toFixed(3)}</td></tr>` +
        `<tr><td>P(gain < half the mean)</td><td>${lowTh < 1e-4 ? lowTh.toExponential(1) : (100 * lowTh).toFixed(2) + " %"}</td><td>${(100 * lowMC).toFixed(2)} %</td></tr>` +
        `<tr><td>fade margin for 99 % of blocks</td><td>${fmtDb(dB10(q1))}</td><td>${fmtDb(dB10(x.slice().sort((a, b) => a - b)[Math.floor(0.01 * NB)]))}</td></tr>` +
        `<tr><td>rate: knows h / knows mean</td><td colspan=2>${rp[st.mi].toFixed(2)} / ${rh[st.mi].toFixed(2)} b/s/Hz (gap ${(rp[st.mi] - rh[st.mi]).toFixed(2)})</td></tr></table>`;
    }
    draw(); onTheme(draw);
  }

  // ------------------------------------------------------------------ bootstrap
  const DEMOS = {
    "c-chain": chainDemo, "c-coding": codingDemo, "c-mapping": mappingDemo, "c-pulse": pulseDemo, "c-iq": iqDemo2, "c-noise": noiseDemo,
    "c-detect": detectDemo, "c-sync": syncDemo, "c-chest": chestDemo,
    "c-pathloss": pathlossDemo, "c-fading": fadingDemo, "c-delay": delayDemo, "c-doppler": dopplerDemo, "c-tdl": svDemo, "c-mimoch": mimoChDemo, "c-regimes": regimesDemo,
    "c-isi": isiDemo, "c-ofdm2": ofdmDemo, "c-ici": iciDemo, "c-div": diversityDemo, "c-cap": capacityDemo, "c-wf": waterDemo, "c-ma": maDemo,
    "c-tdd": tddDemo, "c-muflow": muFlowDemo, "c-harden": hardenDemo, "c-fav": favDemo, "c-precode": precodeDemo, "c-combine": combineDemo, "c-hybrid": hybridDemo, "c-pilotc": pilotDemo, "c-scaling": scalingDemo,
    "c-nfmodels": nfModelsDemo, "c-reactive": reactiveDemo, "c-amp": ampDemo, "c-rayleigh": rayleighDemo, "c-ebrd": ebrdDemo, "c-bmap": boundaryMapDemo,
    "c-dof": dofDemo, "c-losmimo": losMimoDemo, "c-ldma": ldmaDemo, "c-polar": polarDemo, "c-omp": ompDemo, "c-bt": btDemo,
    "c-sparse": sparseDemo, "c-thin": thinDemo, "c-geom": geomDemo, "c-sll": sllDemo, "c-jam": jamDemo, "c-wb": wbDemo, "c-vr": vrDemo,
    "c-toy": toyDemo, "c-nulls": nullsDemo, "c-metrics": metricsDemo, "c-zfpa": zfpaDemo, "c-sinrt": sinrtDemo, "c-wmmse": wmmseDemo, "c-hardnum": hardNumDemo
  };
  window.NFC = { C0, el, fmt, fmtLen, slider, selectCtrl, button, theme, roundRect, frame, setup, pointer, onTheme, runLoop, throttled, sinc, parula, heat, heatSigned, axes, title, colorbar, fft, rng, gauss, legend,
    plotLines, mapX, mapY, vline, hline, label, arrow, spec, cabs, db, sl, erfc, logAx, mark, fmtL, plane, vec, dB10, fmtDb, lg2, jain, cinv, cdot, cmatvec, rinv, rdot, width3, hann, fmtT };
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
