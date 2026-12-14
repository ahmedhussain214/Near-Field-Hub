/*
 * nf-loc.js -- interactive demos for the Localization category of the Near-Field Hub.
 *
 *   ranging-res, toa, tdoa, aoa, rss, pbr, dop, gnss, cs-loc, loc-compare   (traditional methods)
 *   nf-single, nf-crb, nf-track                                               (near-field single anchor)
 *   kalman, ins-fusion, pf                                                    (sensor fusion)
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
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  // solve a small linear system A x = b (Gaussian elimination, partial pivoting); A is an array of rows
  function solve(A, b) {
    const n = b.length, M = A.map((r, i) => r.concat([b[i]]));
    for (let c = 0; c < n; c++) {
      let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      [M[c], M[p]] = [M[p], M[c]];
      if (Math.abs(M[c][c]) < 1e-12) return null;
      for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
    }
    return M.map((r, i) => r[n] / r[i]);
  }
  // Gauss-Newton least squares: res(p) returns [residuals, jacobian rows]
  function gaussNewton(p0, res, iters) {
    let p = p0.slice();
    for (let it = 0; it < (iters || 15); it++) {
      const [r, J] = res(p), n = p.length;
      const A = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => J.reduce((s, row) => s + row[i] * row[j], 0) + (i === j ? 1e-9 : 0)));
      const g = Array.from({ length: n }, (_, i) => J.reduce((s, row, k) => s + row[i] * r[k], 0));
      const d = solve(A, g); if (!d) break;
      p = p.map((v, i) => v - d[i]);
      if (Math.hypot(...d) < 1e-6) break;
    }
    return p;
  }
  const toaSolve = (anc, rr, p0) => gaussNewton(p0, p => [anc.map((a, i) => dist(p, a) - rr[i]), anc.map(a => { const d = dist(p, a) || 1e-9; return [(p[0] - a[0]) / d, (p[1] - a[1]) / d]; })]);
  const tdoaSolve = (anc, dd, p0) => gaussNewton(p0, p => {
    const d0 = dist(p, anc[0]) || 1e-9, u0 = [(p[0] - anc[0][0]) / d0, (p[1] - anc[0][1]) / d0];
    const r = [], J = [];
    for (let i = 1; i < anc.length; i++) { const di = dist(p, anc[i]) || 1e-9; r.push(di - d0 - dd[i - 1]); J.push([(p[0] - anc[i][0]) / di - u0[0], (p[1] - anc[i][1]) / di - u0[1]]); }
    return [r, J];
  });
  function aoaSolve(anc, th) {               // least-squares intersection of bearing lines
    let a11 = 0, a12 = 0, a22 = 0, b1 = 0, b2 = 0;
    anc.forEach((a, i) => { const n = [-Math.sin(th[i]), Math.cos(th[i])], c = n[0] * a[0] + n[1] * a[1]; a11 += n[0] * n[0]; a12 += n[0] * n[1]; a22 += n[1] * n[1]; b1 += n[0] * c; b2 += n[1] * c; });
    const det = a11 * a22 - a12 * a12; if (Math.abs(det) < 1e-9) return null;
    return [(a22 * b1 - a12 * b2) / det, (a11 * b2 - a12 * b1) / det];
  }
  // a 2D scene in metres mapped to a canvas rectangle, with draggable points
  function Scene(canvas, ctx, R, X0, X1, Y0, Y1, W, H) {
    const s = {
      R, sx: x => R.x + (x - X0) / (X1 - X0) * R.w, sy: y => R.y + (Y1 - y) / (Y1 - Y0) * R.h,
      wx: X => X0 + (X - R.x) / R.w * (X1 - X0), wy: Y => Y1 - (Y - R.y) / R.h * (Y1 - Y0), X0, X1, Y0, Y1,
      pts: [], onDrag: null
    };
    s.px = (s.R.w / (X1 - X0));
    s.bg = T => {
      ctx.fillStyle = T.dark ? "rgba(255,255,255,.02)" : "rgba(15,44,76,.02)"; ctx.fillRect(R.x, R.y, R.w, R.h);
      ctx.strokeStyle = T.grid; ctx.lineWidth = 1;
      const g = niceStep(X1 - X0, 10);
      for (let x = Math.ceil(X0 / g) * g; x <= X1; x += g) { ctx.beginPath(); ctx.moveTo(s.sx(x), R.y); ctx.lineTo(s.sx(x), R.y + R.h); ctx.stroke(); }
      for (let y = Math.ceil(Y0 / g) * g; y <= Y1; y += g) { ctx.beginPath(); ctx.moveTo(R.x, s.sy(y)); ctx.lineTo(R.x + R.w, s.sy(y)); ctx.stroke(); }
      ctx.strokeStyle = T.border; ctx.strokeRect(R.x, R.y, R.w, R.h);
      ctx.fillStyle = T.muted; ctx.font = "10px Inter, sans-serif"; ctx.textAlign = "left"; ctx.fillText(`grid: ${g} m`, R.x + 4, R.y + R.h - 4);
    };
    s.anchor = (T, p, label, color) => {
      const X = s.sx(p[0]), Y = s.sy(p[1]);
      ctx.fillStyle = color || T.E; ctx.beginPath(); ctx.moveTo(X, Y - 9); ctx.lineTo(X + 8, Y + 6); ctx.lineTo(X - 8, Y + 6); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = T.dark ? "#0e1116" : "#fff"; ctx.lineWidth = 1.5; ctx.stroke();
      if (label) { ctx.fillStyle = T.fg; ctx.font = "600 10px Inter, sans-serif"; ctx.textAlign = "center"; ctx.fillText(label, X, Y + 18); }
    };
    s.target = (T, p) => {
      const X = s.sx(p[0]), Y = s.sy(p[1]);
      ctx.fillStyle = T.amber; ctx.beginPath(); ctx.arc(X, Y, 7, 0, 7); ctx.fill(); ctx.strokeStyle = T.dark ? "#0e1116" : "#fff"; ctx.lineWidth = 2; ctx.stroke();
    };
    s.cross = (T, p, color) => { const X = s.sx(p[0]), Y = s.sy(p[1]); ctx.strokeStyle = color; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(X - 6, Y - 6); ctx.lineTo(X + 6, Y + 6); ctx.moveTo(X + 6, Y - 6); ctx.lineTo(X - 6, Y + 6); ctx.stroke(); };
    s.cloud = (pts, color, r) => { ctx.fillStyle = color; for (const p of pts) if (p && isFinite(p[0])) { const X = s.sx(p[0]), Y = s.sy(p[1]); if (X > R.x && X < R.x + R.w && Y > R.y && Y < R.y + R.h) ctx.fillRect(X - (r || 1.5), Y - (r || 1.5), 2 * (r || 1.5), 2 * (r || 1.5)); } };
    s.circle = (c, rad, color, dash, lw) => { ctx.save(); ctx.beginPath(); ctx.rect(R.x, R.y, R.w, R.h); ctx.clip(); ctx.strokeStyle = color; ctx.lineWidth = lw || 1.3; ctx.setLineDash(dash || []); ctx.beginPath(); ctx.arc(s.sx(c[0]), s.sy(c[1]), Math.max(0, rad * s.px), 0, 7); ctx.stroke(); ctx.restore(); };
    s.clip = fn => { ctx.save(); ctx.beginPath(); ctx.rect(R.x, R.y, R.w, R.h); ctx.clip(); fn(); ctx.restore(); };
    const P = pointer(canvas, W, H); let drag = null;
    canvas.style.touchAction = "none";
    canvas.addEventListener("pointerdown", ev => {
      const [X, Y] = P(ev); drag = null; let best = 14;
      s.pts.forEach((p, i) => { const d = Math.hypot(s.sx(p[0]) - X, s.sy(p[1]) - Y); if (d < best) { best = d; drag = i; } });
      if (drag !== null) canvas.setPointerCapture(ev.pointerId);
    });
    canvas.addEventListener("pointermove", ev => {
      if (drag === null) return; const [X, Y] = P(ev), p = s.pts[drag];
      p[0] = Math.max(X0 + 0.2, Math.min(X1 - 0.2, s.wx(X))); p[1] = Math.max(Y0 + 0.2, Math.min(Y1 - 0.2, s.wy(Y)));
      if (s.onDrag) s.onDrag(drag);
    });
    canvas.addEventListener("pointerup", () => { if (drag !== null && s.onDrop) s.onDrop(); drag = null; });
    return s;
  }
  // 2x2 covariance of a point cloud and its error ellipse (k-sigma)
  function covOf(pts, mean) {
    let a = 0, b = 0, c = 0, n = 0; for (const p of pts) if (p && isFinite(p[0])) { const dx = p[0] - mean[0], dy = p[1] - mean[1]; a += dx * dx; b += dx * dy; c += dy * dy; n++; }
    return n ? [a / n, b / n, c / n] : [0, 0, 0];
  }
  function ellipse(ctx, s, m, C, k, color, lw) {
    const [a, b, c] = C, tr = (a + c) / 2, dt = Math.sqrt(((a - c) / 2) ** 2 + b * b), l1 = tr + dt, l2 = Math.max(0, tr - dt), ang = Math.atan2(l1 - a, b || 1e-12);
    const ax = k * Math.sqrt(l1), bx = k * Math.sqrt(l2), th = Math.abs(b) < 1e-15 ? (a >= c ? 0 : Math.PI / 2) : ang;
    ctx.save(); ctx.beginPath(); ctx.rect(s.R.x, s.R.y, s.R.w, s.R.h); ctx.clip();
    ctx.strokeStyle = color; ctx.lineWidth = lw || 1.5; ctx.beginPath();
    for (let i = 0; i <= 64; i++) { const t = 2 * Math.PI * i / 64, x = m[0] + ax * Math.cos(t) * Math.cos(th) - bx * Math.sin(t) * Math.sin(th), y = m[1] + ax * Math.cos(t) * Math.sin(th) + bx * Math.sin(t) * Math.cos(th); i ? ctx.lineTo(s.sx(x), s.sy(y)) : ctx.moveTo(s.sx(x), s.sy(y)); }
    ctx.stroke(); ctx.restore();
  }
  const rmse = (pts, t) => { let s2 = 0, n = 0; for (const p of pts) if (p && isFinite(p[0])) { s2 += (p[0] - t[0]) ** 2 + (p[1] - t[1]) ** 2; n++; } return n ? Math.sqrt(s2 / n) : NaN; };
  // marching-squares zero contour of a scalar field f over the scene
  function zeroContour(ctx, s, f, nx, ny, color, lw, dash) {
    const xs = i => s.X0 + (s.X1 - s.X0) * i / nx, ys = j => s.Y0 + (s.Y1 - s.Y0) * j / ny, V = [];
    for (let j = 0; j <= ny; j++) { V.push([]); for (let i = 0; i <= nx; i++) V[j].push(f(xs(i), ys(j))); }
    ctx.save(); ctx.beginPath(); ctx.rect(s.R.x, s.R.y, s.R.w, s.R.h); ctx.clip();
    ctx.strokeStyle = color; ctx.lineWidth = lw || 1.5; ctx.setLineDash(dash || []); ctx.beginPath();
    const ip = (x0, y0, v0, x1, y1, v1) => { const t = v0 / (v0 - v1); return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]; };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const c = [[xs(i), ys(j), V[j][i]], [xs(i + 1), ys(j), V[j][i + 1]], [xs(i + 1), ys(j + 1), V[j + 1][i + 1]], [xs(i), ys(j + 1), V[j + 1][i]]];
      const e = [];
      for (let k = 0; k < 4; k++) { const a = c[k], b = c[(k + 1) % 4]; if ((a[2] > 0) !== (b[2] > 0) && isFinite(a[2]) && isFinite(b[2])) e.push(ip(a[0], a[1], a[2], b[0], b[1], b[2])); }
      if (e.length >= 2) { ctx.moveTo(s.sx(e[0][0]), s.sy(e[0][1])); ctx.lineTo(s.sx(e[1][0]), s.sy(e[1][1])); }
      if (e.length === 4) { ctx.moveTo(s.sx(e[2][0]), s.sy(e[2][1])); ctx.lineTo(s.sx(e[3][0]), s.sy(e[3][1])); }
    }
    ctx.stroke(); ctx.setLineDash([]); ctx.restore();
  }
  function legend(ctx, T, x, y, items) {
    ctx.font = "10.5px Inter, sans-serif"; ctx.textAlign = "left";
    items.forEach(([c, t, kind], i) => {
      const yy = y + i * 15; ctx.fillStyle = c; ctx.strokeStyle = c;
      if (kind === "line") { ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, yy - 4); ctx.lineTo(x + 14, yy - 4); ctx.stroke(); } else ctx.fillRect(x + 3, yy - 7, 7, 7);
      ctx.fillStyle = T.fg; ctx.fillText(t, x + 20, yy);
    });
  }

  // ================================================================== 1. ranging resolution: bandwidth, multipath, averaging
  function rangingRes(root) {
    const W = 760, H = 380;
    const st = { B: 100e6, ex: 4, a: 0.7, snr: 20, N: 1 };
    const sB = slider("Bandwidth", 0, 1000, 1, 500, (v, o) => { st.B = 10e6 * Math.pow(100, v / 1000); o.textContent = fmt(st.B / 1e6, "MHz"); draw(); });
    const sE = slider("Reflection's extra path", 0.2, 15, 0.1, st.ex, (v, o) => { st.ex = v; o.textContent = fmt(v, "m"); draw(); });
    const sA = slider("Reflection strength", 0, 1, 0.05, st.a, (v, o) => { st.a = v; o.textContent = fmt(v); draw(); });
    const sS = slider("SNR", 0, 40, 1, st.snr, (v, o) => { st.snr = v; o.textContent = v + " dB"; draw(); });
    const sN = slider("Measurements averaged", 1, 64, 1, 1, (v, o) => { st.N = v; o.textContent = v; draw(); });
    st.B = 10e6 * Math.pow(100, 0.5); sB.out.textContent = fmt(st.B / 1e6, "MHz"); sE.out.textContent = fmt(st.ex, "m"); sA.out.textContent = fmt(st.a); sS.out.textContent = "20 dB"; sN.out.textContent = "1";
    const { ctx, readout } = setup(root, W, H, [sB.row, sE.row, sA.row, sS.row, sN.row],
      "The receiver sees the direct pulse (true distance 20 m) plus one reflection. The pulse width is about 1/B, so two paths are resolved only if their extra path exceeds about c/B. The estimate is the peak of the received envelope (orange marker); grey ticks show 40 noisy estimates.");
    const PB = { x: 60, y: 30, w: 680, h: 250 }, D0 = 20;
    function pulse(t) { const s = 0.44 / st.B; return Math.exp(-0.5 * (t / s) ** 2); }
    function received(noiseR, ph) {
      const M = 600, xs = [], ys = [], amp = 1, sig = Math.pow(10, -st.snr / 20) / Math.sqrt(st.N);
      for (let i = 0; i < M; i++) {
        const d = 10 + 30 * i / (M - 1), t = (d - D0) / C0, t2 = (d - D0 - st.ex) / C0;
        const re = amp * pulse(t) + st.a * pulse(t2) * Math.cos(ph) + (noiseR ? sig * gauss(noiseR) : 0), im = st.a * pulse(t2) * Math.sin(ph) + (noiseR ? sig * gauss(noiseR) : 0);
        xs.push(d); ys.push(Math.hypot(re, im));
      }
      return [xs, ys];
    }
    function peak(xs, ys) { let k = 0; for (let i = 1; i < ys.length; i++) if (ys[i] > ys[k]) k = i; return xs[k]; }
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      ctx.fillStyle = T.panel; ctx.fillRect(PB.x, PB.y, PB.w, PB.h);
      axes(ctx, T, { x: PB.x, y: PB.y, w: PB.w, h: PB.h }, 10, 40, 0, 2, "distance c·t (m)", "envelope", { ylOff: 34 });
      const ph = 2.2, [xs, clean] = received(null, ph), r = rng(7);
      const X = d => PB.x + (d - 10) / 30 * PB.w, Y = v => PB.y + PB.h - v / 2 * PB.h;
      // individual paths
      ctx.setLineDash([4, 3]); ctx.lineWidth = 1.3;
      ctx.strokeStyle = T.E; ctx.beginPath(); xs.forEach((d, i) => { const y = Y(pulse((d - D0) / C0)); i ? ctx.lineTo(X(d), y) : ctx.moveTo(X(d), y); }); ctx.stroke();
      ctx.strokeStyle = T.H; ctx.beginPath(); xs.forEach((d, i) => { const y = Y(st.a * pulse((d - D0 - st.ex) / C0)); i ? ctx.lineTo(X(d), y) : ctx.moveTo(X(d), y); }); ctx.stroke(); ctx.setLineDash([]);
      const [, noisy] = received(r, ph);
      ctx.strokeStyle = T.line; ctx.lineWidth = 1; ctx.beginPath(); xs.forEach((d, i) => { const y = Y(Math.min(2, noisy[i])); i ? ctx.lineTo(X(d), y) : ctx.moveTo(X(d), y); }); ctx.stroke();
      ctx.strokeStyle = T.acc; ctx.lineWidth = 2.2; ctx.beginPath(); xs.forEach((d, i) => { const y = Y(Math.min(2, clean[i])); i ? ctx.lineTo(X(d), y) : ctx.moveTo(X(d), y); }); ctx.stroke();
      const ests = []; for (let k = 0; k < 40; k++) { const [x2, y2] = received(r, ph); ests.push(peak(x2, y2)); }
      ctx.strokeStyle = T.muted; ests.forEach(e => { ctx.beginPath(); ctx.moveTo(X(e), PB.y + PB.h); ctx.lineTo(X(e), PB.y + PB.h - 10); ctx.stroke(); });
      const est = peak(xs, clean);
      ctx.strokeStyle = T.fg; ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.moveTo(X(D0), PB.y); ctx.lineTo(X(D0), PB.y + PB.h); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = T.amber; ctx.beginPath(); ctx.moveTo(X(est), PB.y + 4); ctx.lineTo(X(est) - 6, PB.y - 6); ctx.lineTo(X(est) + 6, PB.y - 6); ctx.closePath(); ctx.fill();
      legend(ctx, T, PB.x + PB.w - 170, PB.y + 18, [[T.E, "direct path", "line"], [T.H, "reflection", "line"], [T.acc, "received (noise-free)", "line"], [T.line, "received (one noisy trial)", "line"]]);
      const m = ests.reduce((a, b) => a + b, 0) / ests.length, sd = Math.sqrt(ests.reduce((a, b) => a + (b - m) ** 2, 0) / ests.length);
      readout.innerHTML = `Resolution c/B = <b>${fmt(C0 / st.B, "m")}</b> · reflection ${st.ex < C0 / st.B ? "<b>not resolved</b> (it merges with the direct pulse)" : "<b>resolved</b>"} · ` +
        `bias of the estimate <b>${fmt(m - D0, "m")}</b> · spread (std) <b>${fmtLen(sd)}</b>${st.N > 1 ? ` (averaging ${st.N} measurements cuts noise by √${st.N} = ${fmt(Math.sqrt(st.N))}, but not the multipath bias)` : ""}.`;
    }
    onTheme(draw); draw();
  }

  // ================================================================== 2. ToA trilateration
  function toaDemo(root) {
    const W = 760, H = 430, NT = 250;
    const st = { sig: 0.3, mode: "sync", bias: 2, n: 4 };
    const A = [[1, 1], [19, 1.5], [18, 13], [2, 12.5], [10, 0.6], [10, 13.4]], tg = [12, 7];
    const sS = slider("Range noise σ", 0.02, 2, 0.02, st.sig, (v, o) => { st.sig = v; o.textContent = fmt(v, "m"); go(); });
    const sN = slider("Anchors", 3, 6, 1, 4, (v, o) => { st.n = v; o.textContent = v; go(); });
    const md = selectCtrl("Ranging", [["sync", "One-way, synchronised clocks"], ["off", "One-way, clock offset"], ["rtt", "Two-way (round-trip time)"]], v => { st.mode = v; go(); });
    const sB = slider("Clock offset", -5, 5, 0.1, st.bias, (v, o) => { st.bias = v; o.textContent = fmt(v / C0 * 1e9, "ns") + " (" + fmt(v, "m") + ")"; go(); });
    sS.out.textContent = fmt(st.sig, "m"); sN.out.textContent = "4"; sB.out.textContent = fmt(st.bias / C0 * 1e9, "ns") + " (2 m)";
    const { canvas, ctx, readout } = setup(root, W, H, [sS.row, sN.row, md.row, sB.row, el("span", { class: "nf-hint" }, ["drag the anchors and the target"])],
      "Each anchor measures its distance to the target from the signal's time of flight. The target lies where the circles meet. With noise they do not meet exactly, so the position is the least-squares best fit. Grey dots: 250 noisy estimates; ellipse: 2σ spread.");
    const sc = Scene(canvas, ctx, { x: 20, y: 20, w: 520, h: 364 }, 0, 20, 0, 14, W, H);
    sc.pts = A.concat([tg]); sc.onDrag = throttled(go);
    let EST = [], one = null, rr1 = [];
    function go() {
      const anc = A.slice(0, st.n), r = rng(11); EST = [];
      for (let k = 0; k < NT; k++) {
        const rr = anc.map(a => {
          let d = dist(a, tg);
          if (st.mode === "rtt") return d + st.sig * (gauss(r) + gauss(r)) / 2 * Math.SQRT2;   // two one-way timestamps, divided by two
          return d + st.sig * gauss(r) + (st.mode === "off" ? st.bias : 0);
        });
        if (k === 0) rr1 = rr;
        EST.push(toaSolve(anc, rr, [10, 7]));
      }
      one = EST[0]; draw();
    }
    function draw() {
      const T = theme(); frame(ctx, T, W, H); sc.bg(T);
      const anc = A.slice(0, st.n);
      anc.forEach((a, i) => sc.circle(a, rr1[i], T.dark ? "rgba(124,180,255,.55)" : "rgba(29,78,216,.45)"));
      sc.cloud(EST, T.dark ? "rgba(230,237,243,.45)" : "rgba(31,41,51,.4)");
      const m = [EST.reduce((s, p) => s + p[0], 0) / EST.length, EST.reduce((s, p) => s + p[1], 0) / EST.length];
      ellipse(ctx, sc, m, covOf(EST, m), 2, T.acc, 2);
      A.forEach((a, i) => sc.anchor(T, a, "A" + (i + 1), i < st.n ? T.E : (T.dark ? "rgba(124,180,255,.25)" : "rgba(29,78,216,.2)")));
      sc.target(T, tg); sc.cross(T, m, T.H);
      legend(ctx, T, 556, 40, [[T.E, "anchor"], [T.amber, "true target"], [T.H, "mean estimate"], [T.acc, "2σ ellipse", "line"], [T.E, "measured range (one trial)", "line"]]);
      const e = rmse(EST, tg), bias = dist(m, tg);
      ctx.fillStyle = T.fg; ctx.font = "600 12px Inter, sans-serif"; ctx.textAlign = "left"; ctx.fillText("RMS error", 556, 150);
      ctx.font = "26px Inter, sans-serif"; ctx.fillStyle = T.acc; ctx.fillText(fmtLen(e), 556, 180);
      readout.innerHTML = `RMS position error <b>${fmtLen(e)}</b> from ${st.n} anchors with σ = ${fmt(st.sig, "m")} per range (bias ${fmtLen(bias)}). ` +
        (st.mode === "off" ? `<span style="color:${T.H}"><b>A common clock offset adds the same error to every range</b>, which least squares cannot separate from the position. Fix it with synchronisation, two-way ranging, or TDoA.</span>` :
          st.mode === "rtt" ? `Round-trip timing cancels the offset between the two clocks; only the turnaround time must be known.` : `Clocks are assumed perfectly synchronised.`);
    }
    onTheme(draw); go();
  }

  // ================================================================== 3. TDoA multilateration
  function tdoaDemo(root) {
    const W = 760, H = 430, NT = 250;
    const st = { sig: 0.3, n: 4, bias: 0 };
    const A = [[1, 1], [19, 1.5], [18, 13], [2, 12.5], [10, 0.6]], tg = [13, 8];
    const sS = slider("Time-difference noise σ (as distance)", 0.02, 2, 0.02, st.sig, (v, o) => { st.sig = v; o.textContent = fmt(v, "m"); go(); });
    const sN = slider("Anchors", 3, 5, 1, 4, (v, o) => { st.n = v; o.textContent = v; go(); });
    const sB = slider("Target clock offset", -10, 10, 0.5, 0, (v, o) => { st.bias = v; o.textContent = fmt(v, "m"); go(); });
    sS.out.textContent = fmt(st.sig, "m"); sN.out.textContent = "4"; sB.out.textContent = "0 m";
    const { canvas, ctx, readout } = setup(root, W, H, [sS.row, sN.row, sB.row, el("span", { class: "nf-hint" }, ["drag the anchors and the target"])],
      "Synchronised anchors compare the arrival times of one signal. Each time difference puts the target on a hyperbola with two anchors as foci; the hyperbolas cross at the target. The target's own clock offset cancels in every difference.");
    const sc = Scene(canvas, ctx, { x: 20, y: 20, w: 520, h: 364 }, 0, 20, 0, 14, W, H);
    sc.pts = A.concat([tg]); sc.onDrag = throttled(go);
    let EST = [], DD = [];
    function go() {
      const anc = A.slice(0, st.n), r = rng(5); EST = [];
      for (let k = 0; k < NT; k++) {
        const t = anc.map(a => dist(a, tg) + st.bias + st.sig / Math.SQRT2 * gauss(r));        // arrival times (as distances) at each anchor
        const dd = t.slice(1).map(v => v - t[0]);
        if (k === 0) DD = dd;
        EST.push(tdoaSolve(anc, dd, [10, 7]));
      }
      draw();
    }
    const cols = T => [T.H, T.violet, T.acc, T.amber];
    function draw() {
      const T = theme(); frame(ctx, T, W, H); sc.bg(T);
      const anc = A.slice(0, st.n);
      for (let i = 1; i < st.n; i++) zeroContour(ctx, sc, (x, y) => Math.hypot(x - anc[i][0], y - anc[i][1]) - Math.hypot(x - anc[0][0], y - anc[0][1]) - DD[i - 1], 100, 70, cols(T)[(i - 1) % 4], 1.6);
      sc.cloud(EST, T.dark ? "rgba(230,237,243,.45)" : "rgba(31,41,51,.4)");
      const m = [EST.reduce((s, p) => s + p[0], 0) / EST.length, EST.reduce((s, p) => s + p[1], 0) / EST.length];
      ellipse(ctx, sc, m, covOf(EST, m), 2, T.fg, 2);
      A.forEach((a, i) => sc.anchor(T, a, "A" + (i + 1), i < st.n ? T.E : (T.dark ? "rgba(124,180,255,.25)" : "rgba(29,78,216,.2)")));
      sc.target(T, tg);
      legend(ctx, T, 556, 40, Array.from({ length: st.n - 1 }, (_, i) => [cols(T)[i % 4], `hyperbola A${i + 2} − A1`, "line"]).concat([[T.fg, "2σ ellipse", "line"]]));
      const e = rmse(EST, tg);
      ctx.fillStyle = T.fg; ctx.font = "600 12px Inter, sans-serif"; ctx.textAlign = "left"; ctx.fillText("RMS error", 556, 140);
      ctx.font = "26px Inter, sans-serif"; ctx.fillStyle = T.acc; ctx.fillText(fmtLen(e), 556, 170);
      readout.innerHTML = `RMS error <b>${fmtLen(e)}</b>. ${st.n} anchors give ${st.n - 1} independent differences, so 2D needs at least 3 anchors (one more than the number of coordinates). ` +
        `The target clock offset (${fmt(st.bias, "m")}) has <b>no effect</b>: TDoA needs the anchors synchronised, but not the target. Move the target outside the anchors to see the error grow (geometry, see DOP).`;
    }
    onTheme(draw); go();
  }

  // ================================================================== 4. AoA triangulation and the phase interferometer
  function aoaDemo(root) {
    const W = 760, H = 430, NT = 250;
    const st = { sig: 2, n: 2, d: 0.5, th: 25 };
    const A = [[1, 1], [19, 1.5], [10, 13.4], [1, 12]], tg = [12, 7];
    const sS = slider("Angle noise σ", 0.1, 10, 0.1, st.sig, (v, o) => { st.sig = v; o.textContent = fmt(v, "°"); go(); });
    const sN = slider("Anchors", 2, 4, 1, 2, (v, o) => { st.n = v; o.textContent = v; go(); });
    const sD = slider("Interferometer spacing d/λ", 0.25, 2, 0.05, st.d, (v, o) => { st.d = v; o.textContent = fmt(v); draw(); });
    sS.out.textContent = "2°"; sN.out.textContent = "2"; sD.out.textContent = "0.5";
    const { canvas, ctx, readout } = setup(root, W, H, [sS.row, sN.row, sD.row, el("span", { class: "nf-hint" }, ["drag the anchors and the target"])],
      "Left: each anchor measures the direction of arrival; the lines cross at the target. The shaded wedges are ±σ. An angle error turns into a position error that grows with distance. Right: a two-antenna interferometer measures angle from phase difference. With spacing above λ/2 the phase wraps and several angles give the same reading.");
    const sc = Scene(canvas, ctx, { x: 20, y: 20, w: 460, h: 322 }, 0, 20, 0, 14, W, H);
    sc.pts = A.concat([tg]); sc.onDrag = throttled(go);
    let EST = [];
    function go() {
      const anc = A.slice(0, st.n), r = rng(3); EST = [];
      for (let k = 0; k < NT; k++) EST.push(aoaSolve(anc, anc.map(a => Math.atan2(tg[1] - a[1], tg[0] - a[0]) + st.sig * Math.PI / 180 * gauss(r))));
      draw();
    }
    const IB = { x: 540, y: 40, w: 200, h: 200 };
    function draw() {
      const T = theme(); frame(ctx, T, W, H); sc.bg(T);
      const anc = A.slice(0, st.n);
      sc.clip(() => anc.forEach(a => {
        const th = Math.atan2(tg[1] - a[1], tg[0] - a[0]), L = 40, s = st.sig * Math.PI / 180;
        ctx.fillStyle = T.dark ? "rgba(124,180,255,.13)" : "rgba(29,78,216,.10)";
        ctx.beginPath(); ctx.moveTo(sc.sx(a[0]), sc.sy(a[1]));
        ctx.lineTo(sc.sx(a[0] + L * Math.cos(th - s)), sc.sy(a[1] + L * Math.sin(th - s))); ctx.lineTo(sc.sx(a[0] + L * Math.cos(th + s)), sc.sy(a[1] + L * Math.sin(th + s))); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = T.E; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(sc.sx(a[0]), sc.sy(a[1])); ctx.lineTo(sc.sx(a[0] + L * Math.cos(th)), sc.sy(a[1] + L * Math.sin(th))); ctx.stroke();
      }));
      sc.cloud(EST, T.dark ? "rgba(230,237,243,.45)" : "rgba(31,41,51,.4)");
      const ok = EST.filter(p => p), m = [ok.reduce((s, p) => s + p[0], 0) / ok.length, ok.reduce((s, p) => s + p[1], 0) / ok.length];
      ellipse(ctx, sc, m, covOf(ok, m), 2, T.acc, 2);
      A.forEach((a, i) => sc.anchor(T, a, "A" + (i + 1), i < st.n ? T.E : (T.dark ? "rgba(124,180,255,.25)" : "rgba(29,78,216,.2)")));
      sc.target(T, tg);
      // interferometer: measured phase difference versus angle
      ctx.fillStyle = T.panel; ctx.fillRect(IB.x, IB.y, IB.w, IB.h);
      axes(ctx, T, { x: IB.x, y: IB.y, w: IB.w, h: IB.h }, -90, 90, -180, 180, "angle of arrival (°)", "phase diff. (°)", { ylOff: 34, nx: 4, ny: 4 });
      title(ctx, T, "Phase interferometer", IB.x - 30, IB.y - 12);
      ctx.strokeStyle = T.acc; ctx.lineWidth = 2; ctx.beginPath(); let prev = null;
      for (let i = 0; i <= 360; i++) {
        const a = -90 + i / 2, ph = 360 * st.d * Math.sin(a * Math.PI / 180), w = ((ph + 180) % 360 + 360) % 360 - 180;
        const x = IB.x + (a + 90) / 180 * IB.w, y = IB.y + IB.h / 2 - w / 360 * IB.h;
        if (prev !== null && Math.abs(w - prev) > 180) ctx.moveTo(x, y); else (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); prev = w;
      }
      ctx.stroke();
      const nAmb = Math.max(1, Math.ceil(2 * st.d - 1e-9));
      const e = rmse(ok, tg);
      readout.innerHTML = `RMS position error <b>${fmtLen(e)}</b> with σ = ${fmt(st.sig, "°")} per anchor. Two anchors are enough in 2D, but lines that cross at a shallow angle give a long, thin error cloud. ` +
        `Interferometer: spacing ${fmt(st.d)} λ gives ${st.d <= 0.5 + 1e-9 ? "<b>no ambiguity</b>" : `<b>${nAmb} possible angles</b> for most phase readings`}. Larger spacing is more precise, but ambiguous.`;
    }
    onTheme(draw); go();
  }

  // ================================================================== 5. RSS: path loss and fingerprinting
  function rssDemo(root) {
    const W = 760, H = 430, NT = 150, P0 = -40;                 // P0: RSS at 1 m (dBm)
    const st = { n: 2.5, sig: 6, mode: "pl", k: 3, show: 0 };
    const A = [[1, 1], [19, 1.5], [18, 13], [2, 12.5]], tg = [12, 7];
    const sNn = slider("Path-loss exponent n", 1.6, 4, 0.1, st.n, (v, o) => { st.n = v; o.textContent = fmt(v); go(); });
    const sS = slider("Shadowing σ", 0, 10, 0.5, st.sig, (v, o) => { st.sig = v; o.textContent = fmt(v, "dB"); go(); });
    const md = selectCtrl("Method", [["pl", "Path-loss ranging + trilateration"], ["fp", "Fingerprinting (k nearest neighbours)"]], v => { st.mode = v; go(); });
    const sK = slider("k neighbours", 1, 8, 1, st.k, (v, o) => { st.k = v; o.textContent = v; go(); });
    sNn.out.textContent = "2.5"; sS.out.textContent = "6 dB"; sK.out.textContent = "3";
    const { canvas, ctx, readout } = setup(root, W, H, [md.row, sNn.row, sS.row, sK.row, el("span", { class: "nf-hint" }, ["drag the target"])],
      "Background: received power from anchor A1 in dB, including shadowing (walls and furniture), which is fixed in space. Path-loss ranging converts power to distance with the model and is biased by shadowing. Fingerprinting compares the measurement with a pre-surveyed map (dots, every 2 m), so the shadowing helps it.");
    const sc = Scene(canvas, ctx, { x: 20, y: 20, w: 520, h: 364 }, 0, 20, 0, 14, W, H);
    sc.pts = [tg]; sc.onDrag = throttled(go);
    // spatially smooth shadowing field per anchor: a sum of random bumps, normalised to unit variance
    const bumps = A.map((_, j) => { const r = rng(100 + j); return Array.from({ length: 14 }, () => [20 * r(), 14 * r(), 1.5 + 2.5 * r(), gauss(r)]); });
    const shRaw = (j, x, y) => bumps[j].reduce((s, [bx, by, w, a]) => s + a * Math.exp(-((x - bx) ** 2 + (y - by) ** 2) / (2 * w * w)), 0);
    const shStd = A.map((_, j) => { let s = 0, n = 0; for (let x = 0; x <= 20; x += 0.5) for (let y = 0; y <= 14; y += 0.5) { s += shRaw(j, x, y) ** 2; n++; } return Math.sqrt(s / n); });
    const rssAt = (j, p) => P0 - 10 * st.n * Math.log10(Math.max(0.3, dist(p, A[j]))) + st.sig * shRaw(j, p[0], p[1]) / shStd[j];
    const RP = []; for (let x = 1; x < 20; x += 2) for (let y = 1; y < 14; y += 2) RP.push([x, y]);
    let EST = [], DB = [];
    const NX = 100, NY = 70, BG = new Float32Array(NX * NY);
    function go() {
      DB = RP.map(p => A.map((_, j) => rssAt(j, p)));
      for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) BG[j * NX + i] = Math.pow(10, rssAt(0, [(i + 0.5) / NX * 20, 14 - (j + 0.5) / NY * 14]) / 20);
      const r = rng(21); EST = [];
      for (let k = 0; k < NT; k++) {
        const meas = A.map((_, j) => rssAt(j, tg) + 2 * gauss(r));             // 2 dB of fast fading / measurement noise
        if (st.mode === "pl") EST.push(toaSolve(A, meas.map(m => Math.pow(10, (P0 - m) / (10 * st.n))), [10, 7]));
        else {
          const dd = DB.map((v, i) => [v.reduce((s, x, j) => s + (x - meas[j]) ** 2, 0), i]).sort((a, b) => a[0] - b[0]).slice(0, st.k);
          EST.push([dd.reduce((s, d) => s + RP[d[1]][0], 0) / st.k, dd.reduce((s, d) => s + RP[d[1]][1], 0) / st.k]);
        }
      }
      draw();
    }
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      ctx.save(); ctx.globalAlpha = 0.55; heat(ctx, BG, NX, NY, sc.R, -40); ctx.restore();
      sc.bg(T);
      if (st.mode === "fp") { ctx.fillStyle = T.dark ? "rgba(255,255,255,.7)" : "rgba(15,44,76,.6)"; RP.forEach(p => { ctx.beginPath(); ctx.arc(sc.sx(p[0]), sc.sy(p[1]), 1.8, 0, 7); ctx.fill(); }); }
      sc.cloud(EST, T.dark ? "rgba(255,255,255,.85)" : "rgba(20,20,30,.75)", 2);
      const m = [EST.reduce((s, p) => s + p[0], 0) / EST.length, EST.reduce((s, p) => s + p[1], 0) / EST.length];
      ellipse(ctx, sc, m, covOf(EST, m), 2, T.H, 2);
      A.forEach((a, i) => sc.anchor(T, a, "A" + (i + 1)));
      sc.target(T, tg); sc.cross(T, m, T.H);
      const e = rmse(EST, tg);
      ctx.fillStyle = T.fg; ctx.font = "600 12px Inter, sans-serif"; ctx.textAlign = "left"; ctx.fillText("RMS error", 556, 50);
      ctx.font = "26px Inter, sans-serif"; ctx.fillStyle = T.acc; ctx.fillText(fmtLen(e), 556, 80);
      ctx.font = "11px Inter, sans-serif"; ctx.fillStyle = T.muted;
      ["RSS(d) = P₀ − 10 n log₁₀(d) + X_σ", "P₀ = −40 dBm at 1 m", "2 dB measurement noise"].forEach((t, i) => ctx.fillText(t, 556, 120 + 16 * i));
      readout.innerHTML = `RMS error <b>${fmtLen(e)}</b> (${st.mode === "pl" ? "path-loss model" : `fingerprinting, k = ${st.k}`}). ` +
        (st.mode === "pl" ? `Every 1 dB of shadowing changes the distance estimate by about ${fmt((Math.pow(10, 1 / (10 * st.n)) - 1) * 100)} %, so ${fmt(st.sig, "dB")} of shadowing gives a <b>biased</b> fix that averaging cannot remove.` :
          `The map already contains the shadowing, so it no longer biases the fix. The cost: surveying the map, and redoing it when the environment changes. The grid spacing (2 m) limits accuracy.`);
    }
    onTheme(draw); go();
  }

  // ================================================================== 6. phase-based (multi-carrier) ranging
  function pbrDemo(root) {
    const W = 760, H = 400;
    const st = { d: 35, df: 1e6, K: 40, sn: 10 };
    const sD = slider("True distance", 0.5, 220, 0.5, st.d, (v, o) => { st.d = v; o.textContent = fmt(v, "m"); draw(); });
    const sF = slider("Tone spacing Δf", 0.25, 4, 0.05, 1, (v, o) => { st.df = v * 1e6; o.textContent = fmt(v, "MHz"); draw(); });
    const sK = slider("Number of tones", 2, 80, 1, st.K, (v, o) => { st.K = v; o.textContent = v; draw(); });
    const sP = slider("Phase noise σ", 0, 60, 1, st.sn, (v, o) => { st.sn = v; o.textContent = v + "°"; draw(); });
    sD.out.textContent = "35 m"; sF.out.textContent = "1 MHz"; sK.out.textContent = "40"; sP.out.textContent = "10°";
    const { ctx, readout } = setup(root, W, H, [sD.row, sF.row, sK.row, sP.row],
      "Two devices exchange tones at several frequencies (as in Bluetooth Channel Sounding). The round-trip phase falls linearly with frequency, with a slope proportional to distance. Left: measured phase per tone (wrapped). Right: the range profile from an inverse FFT of the tones; its peak is the distance estimate, which repeats every c/(2Δf).");
    const L = { x: 60, y: 34, w: 300, h: 270 }, R = { x: 430, y: 34, w: 310, h: 270 };
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      const r = rng(9), f0 = 2.402e9, ph = [];
      for (let k = 0; k < st.K; k++) { const f = f0 + k * st.df; ph.push(-2 * Math.PI * f * 2 * st.d / C0 + st.sn * Math.PI / 180 * gauss(r)); }
      const wrap = p => ((p + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
      ctx.fillStyle = T.panel; ctx.fillRect(L.x, L.y, L.w, L.h);
      axes(ctx, T, L, 0, Math.max(1, st.K - 1), -180, 180, "tone index k", "phase (°)", { ylOff: 34 });
      title(ctx, T, "Measured round-trip phase per tone", L.x - 30, L.y - 12);
      ctx.fillStyle = T.E;
      ph.forEach((p, k) => { const x = L.x + k / Math.max(1, st.K - 1) * L.w, y = L.y + L.h / 2 - wrap(p) / (2 * Math.PI) * L.h; ctx.beginPath(); ctx.arc(x, y, 3, 0, 7); ctx.fill(); });
      const Ramb = C0 / (2 * st.df), M = 600, prof = [], rs = [];
      for (let i = 0; i < M; i++) {
        const rr = 1.25 * Ramb * i / (M - 1); let a = 0, b = 0;
        for (let k = 0; k < st.K; k++) { const p = ph[k] + 2 * Math.PI * (f0 + k * st.df) * 2 * rr / C0, w = hann(k, st.K) + 0.2; a += w * Math.cos(p); b += w * Math.sin(p); }
        prof.push(Math.hypot(a, b)); rs.push(rr);
      }
      const mx = Math.max(...prof); let ik = 0; for (let i = 0; i < M; i++) if (rs[i] < Ramb && prof[i] > prof[ik]) ik = i;
      ctx.fillStyle = T.panel; ctx.fillRect(R.x, R.y, R.w, R.h);
      ctx.fillStyle = T.dark ? "rgba(255,123,138,.10)" : "rgba(194,24,91,.07)"; ctx.fillRect(R.x + Ramb / (1.25 * Ramb) * R.w, R.y, R.w * 0.2, R.h);
      axes(ctx, T, R, 0, 1.25 * Ramb, 0, 1, "distance (m)", "profile", { ylOff: 30 });
      title(ctx, T, "Range profile (inverse FFT over tones)", R.x - 30, R.y - 12);
      ctx.strokeStyle = T.acc; ctx.lineWidth = 2; ctx.beginPath(); prof.forEach((v, i) => { const x = R.x + i / (M - 1) * R.w, y = R.y + R.h - v / mx * R.h; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke();
      const tx = st.d % Ramb, X = R.x + tx / (1.25 * Ramb) * R.w;
      ctx.strokeStyle = T.fg; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(X, R.y); ctx.lineTo(X, R.y + R.h); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = T.H; ctx.font = "10px Inter, sans-serif"; ctx.textAlign = "left"; ctx.fillText("ambiguous", R.x + R.w * 0.81, R.y + 14);
      const est = rs[ik], amb = st.d >= Ramb;
      readout.innerHTML = `Estimate <b>${fmt(est, "m")}</b> (true ${fmt(st.d, "m")}) · unambiguous range c/(2Δf) = <b>${fmt(Ramb, "m")}</b> · resolution c/(2KΔf) = <b>${fmt(C0 / (2 * st.K * st.df), "m")}</b>. ` +
        (amb ? `<span style="color:${T.H}"><b>The true distance exceeds the unambiguous range, so the estimate wraps around.</b> Use a smaller Δf.</span>` :
          `Each tone only gives a phase modulo 360°; combining tones gives the slope. More tones, or a wider total span, sharpen the peak and average out the phase noise.`);
    }
    onTheme(draw); draw();
  }

  // ================================================================== 7. dilution of precision map
  function dopDemo(root) {
    const W = 760, H = 430, NX = 100, NY = 70;
    const st = { mode: "toa", hover: null };
    const A = [[6, 4], [14, 4], [14, 10], [6, 10]];
    const md = selectCtrl("Measurement", [["toa", "ToA (ranges)"], ["tdoa", "TDoA (range differences)"], ["aoa", "AoA (angles)"]], v => { st.mode = v; go(); });
    const { canvas, ctx, readout } = setup(root, W, H, [md.row, el("span", { class: "nf-hint" }, ["drag the anchors · hover to read the value"])],
      "The colour shows how much a 1 m range error (ToA, TDoA) or a 1° angle error (AoA) is amplified into position error at each point: the dilution of precision. Dark blue is good geometry; yellow is poor. Dashed lines mark 0.8, 1, 1.5, 3 and 10 m.");
    const sc = Scene(canvas, ctx, { x: 20, y: 20, w: 520, h: 364 }, 0, 20, 0, 14, W, H);
    sc.pts = A; sc.onDrag = throttled(go);
    const G = new Float32Array(NX * NY);
    function dopAt(x, y) {
      const p = [x, y], n = A.length; let J = [];
      if (st.mode === "aoa") J = A.map(a => { const d = Math.max(0.05, dist(p, a)); return [-(p[1] - a[1]) / (d * d) * Math.PI / 180, (p[0] - a[0]) / (d * d) * Math.PI / 180]; });
      else J = A.map(a => { const d = Math.max(0.05, dist(p, a)); return [(p[0] - a[0]) / d, (p[1] - a[1]) / d]; });
      let F = [[0, 0], [0, 0]];
      if (st.mode === "tdoa") {                       // differences to anchor 1, noise covariance I + 11^T, inverse I - 11^T / n
        const D = J.slice(1).map(r => [r[0] - J[0][0], r[1] - J[0][1]]), m = D.length, s = [D.reduce((a, r) => a + r[0], 0), D.reduce((a, r) => a + r[1], 0)];
        for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) F[i][j] = D.reduce((a, r) => a + r[i] * r[j], 0) - s[i] * s[j] / n;
        void m;
      } else for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) F[i][j] = J.reduce((a, r) => a + r[i] * r[j], 0);
      const det = F[0][0] * F[1][1] - F[0][1] * F[1][0]; if (det <= 1e-12) return 1e3;
      return Math.sqrt((F[0][0] + F[1][1]) / det);
    }
    function go() { for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) G[j * NX + i] = dopAt((i + 0.5) / NX * 20, 14 - (j + 0.5) / NY * 14); draw(); }
    const offd = document.createElement("canvas"); offd.width = NX; offd.height = NY;
    canvas.addEventListener("pointermove", ev => { const P = pointer(canvas, W, H)(ev); st.hover = [sc.wx(P[0]), sc.wy(P[1])]; draw(); });
    canvas.addEventListener("pointerleave", () => { st.hover = null; draw(); });
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      const o = offd.getContext("2d"), img = o.createImageData(NX, NY);
      for (let i = 0; i < NX * NY; i++) { const t = Math.max(0, Math.min(1, Math.log(G[i] / 0.3) / Math.log(100))), c = parula(t); img.data[4 * i] = c[0]; img.data[4 * i + 1] = c[1]; img.data[4 * i + 2] = c[2]; img.data[4 * i + 3] = 255; }
      o.putImageData(img, 0, 0); ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(offd, sc.R.x, sc.R.y, sc.R.w, sc.R.h); ctx.restore();
      for (const lv of [0.8, 1, 1.5, 3, 10]) zeroContour(ctx, sc, (x, y) => Math.log(dopAt(x, y)) - Math.log(lv), 80, 56, "rgba(255,255,255,.75)", 1.1, [4, 3]);
      ctx.strokeStyle = T.border; ctx.strokeRect(sc.R.x, sc.R.y, sc.R.w, sc.R.h);
      A.forEach((a, i) => sc.anchor(T, a, "A" + (i + 1), "#fff"));
      const cx = 556, cy = 60;
      for (let i = 0; i < 160; i++) { const c = parula(i / 159); ctx.fillStyle = `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`; ctx.fillRect(cx + i, cy, 1.2, 10); }
      ctx.fillStyle = T.muted; ctx.font = "10px Inter, sans-serif"; ctx.textAlign = "left"; ctx.fillText("0.3 m", cx, cy - 4); ctx.textAlign = "right"; ctx.fillText("30 m", cx + 160, cy - 4);
      ctx.textAlign = "left"; ctx.fillStyle = T.fg; ctx.font = "11px Inter, sans-serif";
      ctx.fillText(st.mode === "aoa" ? "position std per 1° of angle error" : "position std per 1 m of range error", cx, cy + 28);
      if (st.hover) { const v = dopAt(st.hover[0], st.hover[1]); ctx.font = "600 13px Inter, sans-serif"; ctx.fillText(`at cursor: ${fmt(v, "m")}`, cx, cy + 56); }
      readout.innerHTML = st.mode === "toa" ? `With ranges, the geometry is best <b>inside</b> the anchor polygon, where the range circles cross at steep angles, and degrades slowly outside.` :
        st.mode === "tdoa" ? `TDoA is more sensitive to geometry than ToA: outside the anchors the hyperbolas become nearly parallel and the error explodes along the radial direction.` :
          `With angles, error grows with distance from the anchors, and is worst on the line joining two anchors, where the bearings are parallel.`;
    }
    onTheme(draw); go();
  }

  // ================================================================== 8. GNSS: pseudoranges and the receiver clock
  function gnssDemo(root) {
    const W = 760, H = 430;
    const st = { b: 12, sig: 0.5, n: 4, it: 0, t: 0, play: true };
    const S = [[12, 62], [38, 68], [66, 66], [88, 58], [25, 50], [76, 48]], rx = [55, 12];
    const sB = slider("Receiver clock error (× c)", -25, 25, 0.5, st.b, (v, o) => { st.b = v; o.textContent = fmt(v, "m") + " (" + fmt(v / C0 * 1e9, "ns") + ")"; go(); });
    const sS = slider("Pseudorange noise σ", 0, 3, 0.1, st.sig, (v, o) => { st.sig = v; o.textContent = fmt(v, "m"); go(); });
    const sN = slider("Satellites in view", 3, 6, 1, st.n, (v, o) => { st.n = v; o.textContent = v; go(); });
    const bR = button("↻ Solve again", () => { st.it = 0; st.t = 0; st.play = true; });
    sB.out.textContent = "12 m (40 ns)"; sS.out.textContent = "0.5 m"; sN.out.textContent = "4";
    const { canvas, ctx, readout } = setup(root, W, H, [sB.row, sS.row, sN.row, bR, el("span", { class: "nf-hint" }, ["drag the satellites and the receiver"])],
      "A 2D cartoon of satellite positioning (not to scale). The receiver's cheap clock is off by an unknown amount, so every measured range (pseudorange) is wrong by the same amount. The solver treats the clock error as a third unknown and iterates: dashed circles are the pseudoranges corrected by the current clock estimate.");
    const sc = Scene(canvas, ctx, { x: 20, y: 20, w: 520, h: 364 }, 0, 100, 0, 70, W, H);
    sc.pts = S.concat([rx]); sc.onDrag = throttled(() => { go(); }); 
    let ITS = [], PR = [];
    function go() {
      const sats = S.slice(0, st.n), r = rng(4);
      PR = sats.map(s => dist(s, rx) + st.b + st.sig * gauss(r));
      let p = [50, 30, 0]; ITS = [p.slice()];
      for (let k = 0; k < 8; k++) {
        const res = sats.map((s, i) => dist(s, [p[0], p[1]]) + p[2] - PR[i]);
        const J = sats.map(s => { const d = dist(s, [p[0], p[1]]) || 1e-9; return [(p[0] - s[0]) / d, (p[1] - s[1]) / d, 1]; });
        const A3 = [0, 1, 2].map(i => [0, 1, 2].map(j => J.reduce((a, row) => a + row[i] * row[j], 0) + (i === j ? 1e-9 : 0)));
        const g = [0, 1, 2].map(i => J.reduce((a, row, q) => a + row[i] * res[q], 0)), d = solve(A3, g);
        if (!d) break; p = p.map((v, i) => v - d[i]); ITS.push(p.slice());
      }
      st.it = Math.min(st.it, ITS.length - 1); draw();
    }
    runLoop(root, dt => { if (!st.play) return; st.t += dt; if (st.t > 0.9) { st.t = 0; if (st.it < ITS.length - 1) st.it++; else st.play = false; draw(); } });
    function draw() {
      const T = theme(); frame(ctx, T, W, H); sc.bg(T);
      const sats = S.slice(0, st.n), p = ITS[st.it];
      ctx.fillStyle = T.dark ? "rgba(61,214,198,.10)" : "rgba(15,157,148,.08)"; ctx.fillRect(sc.R.x, sc.sy(6), sc.R.w, sc.R.y + sc.R.h - sc.sy(6));
      ctx.fillStyle = T.muted; ctx.font = "10px Inter, sans-serif"; ctx.textAlign = "left"; ctx.fillText("ground", sc.R.x + 6, sc.sy(1));
      sats.forEach((s, i) => { sc.circle(s, PR[i], T.dark ? "rgba(255,123,138,.55)" : "rgba(194,24,91,.45)", null, 1.2); sc.circle(s, PR[i] - p[2], T.E, [5, 4], 1.6); });
      S.forEach((s, i) => {
        const X = sc.sx(s[0]), Y = sc.sy(s[1]), on = i < st.n;
        ctx.fillStyle = on ? T.amber : T.muted; ctx.fillRect(X - 5, Y - 5, 10, 10); ctx.fillRect(X - 14, Y - 2, 7, 4); ctx.fillRect(X + 7, Y - 2, 7, 4);
        ctx.fillStyle = T.fg; ctx.font = "600 10px Inter, sans-serif"; ctx.textAlign = "center"; ctx.fillText("S" + (i + 1), X, Y - 9);
      });
      sc.target(T, rx); sc.cross(T, [p[0], p[1]], T.H);
      ITS.slice(0, st.it + 1).forEach((q, i) => { if (i) { ctx.strokeStyle = T.H; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(sc.sx(ITS[i - 1][0]), sc.sy(ITS[i - 1][1])); ctx.lineTo(sc.sx(q[0]), sc.sy(q[1])); ctx.stroke(); } });
      legend(ctx, T, 556, 40, [[T.H, "measured pseudoranges", "line"], [T.E, "corrected by clock estimate", "line"], [T.H, "estimate path"], [T.amber, "receiver"]]);
      ctx.fillStyle = T.fg; ctx.font = "600 12px Inter, sans-serif"; ctx.textAlign = "left";
      ctx.fillText(`Iteration ${st.it} of ${ITS.length - 1}`, 556, 130);
      ctx.font = "12px Inter, sans-serif"; ctx.fillText(`clock estimate: ${fmt(p[2], "m")}`, 556, 150); ctx.fillText(`position error: ${fmt(dist([p[0], p[1]], rx), "m")}`, 556, 168);
      readout.innerHTML = `Unknowns in 2D: x, y and the clock error, so <b>3 satellites</b> are the minimum (4 in 3D). The measured circles (pink) do not meet at one point until the common clock error is found. ` +
        (st.n === 3 ? `With exactly 3 satellites the solution fits the data perfectly, and noise passes straight into the position.` : `Extra satellites over-determine the problem, so noise is averaged out.`);
    }
    onTheme(draw); go();
  }

  // ================================================================== 9. compressed sensing: sparse direction finding
  function csLoc(root) {
    const W = 760, H = 400, G = 361;
    const st = { M: 8, K: 2, sep: 8, snr: 15, L: 10, arr: "ula" };
    const sM = slider("Antennas M", 4, 32, 1, st.M, (v, o) => { st.M = v; o.textContent = v; draw(); });
    const sK = slider("Sources K", 1, 4, 1, st.K, (v, o) => { st.K = v; o.textContent = v; draw(); });
    const sP = slider("Source separation", 1, 30, 0.5, st.sep, (v, o) => { st.sep = v; o.textContent = fmt(v, "°"); draw(); });
    const sS = slider("SNR", -5, 30, 1, st.snr, (v, o) => { st.snr = v; o.textContent = v + " dB"; draw(); });
    const sL = slider("Snapshots", 1, 30, 1, st.L, (v, o) => { st.L = v; o.textContent = v; draw(); });
    const ar = selectCtrl("Array", [["ula", "Filled array, λ/2 spacing"], ["rnd", "M antennas at random on a 32-slot (16λ) aperture"]], v => { st.arr = v; draw(); });
    sM.out.textContent = "8"; sK.out.textContent = "2"; sP.out.textContent = "8°"; sS.out.textContent = "15 dB"; sL.out.textContent = "10";
    const { ctx, readout } = setup(root, W, H, [sM.row, sK.row, sP.row, sS.row, sL.row, ar.row],
      "Directions of K sources, estimated on a grid of 361 candidate angles. Grey: the classical beamscan (matched filter), whose peaks merge when sources are closer than about one beamwidth. Teal stems: sparse recovery by orthogonal matching pursuit (OMP) with a refinement pass, which looks for the few grid angles that together explain the data. Dashed: true directions.");
    const PB = { x: 60, y: 30, w: 680, h: 280 };
    const grid = Array.from({ length: G }, (_, i) => -90 + i * 0.5);
    function csolve(Ar, Ai, k, Y) {                  // least squares for complex columns Ar/Ai (k columns of length m), returns coefficient rows
      const m = Ar[0].length, Gm = [];
      for (let i = 0; i < k; i++) { Gm.push([]); for (let j = 0; j < k; j++) { let re = 0, im = 0; for (let q = 0; q < m; q++) { re += Ar[i][q] * Ar[j][q] + Ai[i][q] * Ai[j][q]; im += Ar[i][q] * Ai[j][q] - Ai[i][q] * Ar[j][q]; } Gm[i].push([re, im]); } }
      return Y.map(([yr, yi]) => {
        const b = []; for (let i = 0; i < k; i++) { let re = 0, im = 0; for (let q = 0; q < m; q++) { re += Ar[i][q] * yr[q] + Ai[i][q] * yi[q]; im += Ar[i][q] * yi[q] - Ai[i][q] * yr[q]; } b.push([re, im]); }
        const R = [], rhs = [];
        for (let i = 0; i < k; i++) { R.push(Gm[i].map(z => z[0]).concat(Gm[i].map(z => -z[1]))); rhs.push(b[i][0]); }
        for (let i = 0; i < k; i++) { R.push(Gm[i].map(z => z[1]).concat(Gm[i].map(z => z[0]))); rhs.push(b[i][1]); }
        const x = solve(R, rhs) || new Array(2 * k).fill(0);
        return Array.from({ length: k }, (_, i) => [x[i], x[k + i]]);
      });
    }
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      const r = rng(17 + st.M);
      let pos = Array.from({ length: st.M }, (_, i) => i);
      if (st.arr === "rnd") { const slots = Array.from({ length: 32 }, (_, i) => i); for (let i = 31; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [slots[i], slots[j]] = [slots[j], slots[i]]; } pos = slots.slice(0, Math.min(st.M, 32)).sort((a, b) => a - b); }
      const M = pos.length, sig = Math.pow(10, -st.snr / 20) / Math.SQRT2;
      const tru = Array.from({ length: st.K }, (_, k) => 10 + (k - (st.K - 1) / 2) * st.sep);
      const atom = th => { const s = Math.sin(th * Math.PI / 180); return [pos.map(p => Math.cos(Math.PI * p * s)), pos.map(p => Math.sin(Math.PI * p * s))]; };
      const AT = grid.map(atom), SR = tru.map(atom);
      const Y = [];
      for (let l = 0; l < st.L; l++) {
        const yr = new Array(M).fill(0), yi = new Array(M).fill(0);
        tru.forEach((_, k) => { const ph = 2 * Math.PI * r(); const c = Math.cos(ph), s = Math.sin(ph); for (let q = 0; q < M; q++) { yr[q] += SR[k][0][q] * c - SR[k][1][q] * s; yi[q] += SR[k][0][q] * s + SR[k][1][q] * c; } });
        for (let q = 0; q < M; q++) { yr[q] += sig * gauss(r); yi[q] += sig * gauss(r); }
        Y.push([yr, yi]);
      }
      const corr = (a, R) => R.reduce((s, [yr, yi]) => { let re = 0, im = 0; for (let q = 0; q < M; q++) { re += a[0][q] * yr[q] + a[1][q] * yi[q]; im += a[0][q] * yi[q] - a[1][q] * yr[q]; } return s + re * re + im * im; }, 0);
      const bs = AT.map(a => corr(a, Y)), bm = Math.max(...bs);
      // simultaneous OMP
      let Res = Y.map(([a, b]) => [a.slice(), b.slice()]), S = [], X = [];
      for (let it = 0; it < st.K; it++) {
        let best = 0, bi = 0; AT.forEach((a, g) => { if (S.includes(g)) return; const v = corr(a, Res); if (v > best) { best = v; bi = g; } });
        S.push(bi);
        const Ar = S.map(g => AT[g][0]), Ai = S.map(g => AT[g][1]); X = csolve(Ar, Ai, S.length, Y);
        Res = Y.map(([yr, yi], l) => { const rr = yr.slice(), ri = yi.slice(); S.forEach((g, i) => { const [cr, ci] = X[l][i]; for (let q = 0; q < M; q++) { rr[q] -= AT[g][0][q] * cr - AT[g][1][q] * ci; ri[q] -= AT[g][0][q] * ci + AT[g][1][q] * cr; } }); return [rr, ri]; });
      }
      // refinement: move each atom to the grid angle that minimises the joint least-squares residual (fixes the "merged peak" picks of plain OMP)
      const fitRes = Sx => { const Ar = Sx.map(g => AT[g][0]), Ai = Sx.map(g => AT[g][1]), Xs = csolve(Ar, Ai, Sx.length, Y);
        return [Xs, Y.map(([yr, yi], l) => { const rr = yr.slice(), ri = yi.slice(); Sx.forEach((g, i) => { const [cr, ci] = Xs[l][i]; for (let q = 0; q < M; q++) { rr[q] -= AT[g][0][q] * cr - AT[g][1][q] * ci; ri[q] -= AT[g][0][q] * ci + AT[g][1][q] * cr; } }); return [rr, ri]; })]; };
      const err = Sx => fitRes(Sx)[1].reduce((e, [rr, ri]) => e + rr.reduce((a, v, q) => a + v * v + ri[q] * ri[q], 0), 0);
      for (let sweep = 0; sweep < 5 && S.length > 1; sweep++) {
        let moved = false;
        for (let i = 0; i < S.length; i++) {          // coordinate descent on the joint least-squares residual
          let best = err(S), bi = S[i];
          for (let g = Math.max(0, S[i] - 40); g <= Math.min(G - 1, S[i] + 40); g++) { if (g === S[i] || S.includes(g)) continue; const T2 = S.slice(); T2[i] = g; const e = err(T2); if (e < best) { best = e; bi = g; } }
          if (bi !== S[i]) { S[i] = bi; moved = true; }
        }
        if (!moved) break;
      }
      X = fitRes(S)[0];
      const pw = S.map((_, i) => X.reduce((s, row) => s + row[i][0] ** 2 + row[i][1] ** 2, 0) / X.length), pm = Math.max(...pw, 1e-12);
      ctx.fillStyle = T.panel; ctx.fillRect(PB.x, PB.y, PB.w, PB.h);
      axes(ctx, T, PB, -90, 90, -30, 0, "angle (°)", "normalised power (dB)", { ylOff: 36, nx: 9 });
      const Xa = a => PB.x + (a + 90) / 180 * PB.w, Yd = v => PB.y - Math.max(-30, v) / 30 * PB.h;
      ctx.setLineDash([4, 3]); ctx.strokeStyle = T.H; ctx.lineWidth = 1.3; tru.forEach(a => { ctx.beginPath(); ctx.moveTo(Xa(a), PB.y); ctx.lineTo(Xa(a), PB.y + PB.h); ctx.stroke(); }); ctx.setLineDash([]);
      ctx.strokeStyle = T.line; ctx.lineWidth = 2; ctx.beginPath(); bs.forEach((v, i) => { const x = Xa(grid[i]), y = Yd(10 * Math.log10(v / bm + 1e-12)); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke();
      ctx.strokeStyle = T.acc; ctx.fillStyle = T.acc; ctx.lineWidth = 3;
      S.forEach((g, i) => { const x = Xa(grid[g]), y = Yd(10 * Math.log10(pw[i] / pm + 1e-12)); ctx.beginPath(); ctx.moveTo(x, PB.y + PB.h); ctx.lineTo(x, y); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fill(); });
      legend(ctx, T, PB.x + 10, PB.y + 16, [[T.line, "beamscan (matched filter)", "line"], [T.acc, "sparse recovery (OMP + refinement)", "line"], [T.H, "true direction", "line"]]);
      // positions of the antennas, as a strip
      ctx.fillStyle = T.fg; ctx.font = "10px Inter, sans-serif"; ctx.textAlign = "left"; ctx.fillText("antennas:", PB.x, PB.y + PB.h + 48);
      const span = st.arr === "rnd" ? 32 : st.M; pos.forEach(p => { ctx.fillStyle = T.E; ctx.fillRect(PB.x + 60 + p / span * 300, PB.y + PB.h + 40, 4, 10); });
      const ests = S.map(g => grid[g]).sort((a, b) => a - b), okOmp = ests.length === tru.length && ests.every((e, i) => Math.abs(e - tru[i]) <= 1);
      const bw = (st.arr === "rnd" ? 2 / 32 : 2 / st.M) * 180 / Math.PI;
      readout.innerHTML = `Beamwidth of the aperture ≈ <b>${fmt(bw, "°")}</b>; sources ${fmt(st.sep, "°")} apart. Sparse recovery: <b>${okOmp ? "all sources found within 1°" : "missed or misplaced a source"}</b> (estimates: ${ests.map(e => fmt(e, "°")).join(", ")}). ` +
        `Sparse recovery uses the knowledge that only K directions are occupied. It resolves sources inside a beamwidth when SNR allows, and works with fewer antennas than slots on the aperture. It degrades when K is unknown, sources are strongly correlated, or the true angle falls between grid points.`;
    }
    onTheme(draw); draw();
  }

  // ================================================================== 10. comparing the methods
  function locCompare(root) {
    const W = 760, H = 470, NT = 120;
    const st = { B: 100e6, snr: 20, sh: 6, M: 8, nlos: false, play: false, t: 0, on: { toa: 1, tdoa: 1, aoa: 1, rss: 1 } };
    const A = [[1, 1], [19, 1.5], [18, 13], [2, 12.5]], tg = [12, 7];
    const sB = slider("Bandwidth", 0, 1000, 1, 500, v => { st.B = 10e6 * Math.pow(100, v / 1000); sB.out.textContent = fmt(st.B / 1e6, "MHz"); go(); });
    const sS = slider("SNR", 0, 30, 1, 20, (v, o) => { st.snr = v; o.textContent = v + " dB"; go(); });
    const sH = slider("Shadowing σ (RSS)", 0, 10, 0.5, 6, (v, o) => { st.sh = v; o.textContent = fmt(v, "dB"); go(); });
    const sM = slider("Antennas per anchor (AoA)", 2, 32, 1, 8, (v, o) => { st.M = v; o.textContent = v; go(); });
    const nl = selectCtrl("Anchor A1", [["los", "line of sight"], ["nlos", "blocked (NLOS)"]], v => { st.nlos = v === "nlos"; go(); });
    const bP = button("▶ Move the target", () => { st.play = !st.play; bP.textContent = st.play ? "❚❚ Stop" : "▶ Move the target"; });
    st.B = 100e6; sB.out.textContent = "100 MHz"; sS.out.textContent = "20 dB"; sH.out.textContent = "6 dB"; sM.out.textContent = "8";
    const chk = ["toa", "tdoa", "aoa", "rss"].map(k => { const c = el("input", { type: "checkbox" }); c.checked = true; c.addEventListener("change", () => { st.on[k] = c.checked; draw(); }); return el("label", { class: "nf-ctrl" }, [c, el("span", {}, [" " + k.toUpperCase()])]); });
    const { canvas, ctx, readout } = setup(root, W, H, [sB.row, sS.row, sH.row, sM.row, nl.row, bP].concat(chk),
      "The same four anchors and the same target, located by four methods with physically linked noise levels: ToA and TDoA improve with bandwidth and SNR, AoA with antennas and SNR, RSS only with less shadowing. Left: 120 estimates per method. Right: the cumulative distribution of the error on a log scale (further left is better).");
    const sc = Scene(canvas, ctx, { x: 20, y: 20, w: 430, h: 301 }, 0, 20, 0, 14, W, H);
    sc.pts = A.concat([tg]); sc.onDrag = throttled(go);
    const CB = { x: 510, y: 30, w: 230, h: 260 };
    let RES = {};
    function go() {
      const snr = Math.pow(10, st.snr / 10), sr = C0 / (2 * st.B) / Math.sqrt(2 * snr), sth = 0.9 * (2 / st.M) / Math.sqrt(2 * snr), r = rng(31);
      const nb = st.nlos ? 1.5 : 0, nth = st.nlos ? 15 * Math.PI / 180 : 0, nrss = st.nlos ? 10 : 0;
      RES = { toa: [], tdoa: [], aoa: [], rss: [], sr, sth };
      for (let k = 0; k < NT; k++) {
        RES.toa.push(toaSolve(A, A.map((a, i) => dist(a, tg) + sr * gauss(r) + (i === 0 ? nb : 0)), [10, 7]));
        const t = A.map((a, i) => dist(a, tg) + sr * gauss(r) + (i === 0 ? nb : 0));
        RES.tdoa.push(tdoaSolve(A, t.slice(1).map(v => v - t[0]), [10, 7]));
        RES.aoa.push(aoaSolve(A, A.map((a, i) => Math.atan2(tg[1] - a[1], tg[0] - a[0]) + sth * gauss(r) + (i === 0 ? nth : 0))));
        RES.rss.push(toaSolve(A, A.map((a, i) => { const m = -40 - 25 * Math.log10(dist(a, tg)) + st.sh * gauss(r) - (i === 0 ? nrss : 0); return Math.pow(10, (-40 - m) / 25); }), [10, 7]));
      }
      draw();
    }
    const cols = T => ({ toa: T.E, tdoa: T.violet, aoa: T.acc, rss: T.H });
    runLoop(root, dt => { if (!st.play) return; st.t += dt * 0.35; tg[0] = 10 + 6.5 * Math.cos(st.t); tg[1] = 7 + 4.5 * Math.sin(2 * st.t) * 0.9; go(); });
    function draw() {
      const T = theme(), C = cols(T); frame(ctx, T, W, H); sc.bg(T);
      for (const k of ["rss", "aoa", "tdoa", "toa"]) if (st.on[k]) sc.cloud(RES[k], C[k], 1.6);
      A.forEach((a, i) => sc.anchor(T, a, i === 0 && st.nlos ? "A1 (NLOS)" : "A" + (i + 1), T.fg));
      sc.target(T, tg);
      if (st.nlos) { ctx.strokeStyle = T.fg; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(sc.sx(3.5), sc.sy(1.2)); ctx.lineTo(sc.sx(4.5), sc.sy(4.2)); ctx.stroke(); }
      // CDF
      ctx.fillStyle = T.panel; ctx.fillRect(CB.x, CB.y, CB.w, CB.h);
      const errs = {}; let xmax = 0.5;
      for (const k of ["toa", "tdoa", "aoa", "rss"]) { errs[k] = RES[k].map(p => p ? dist(p, tg) : 99).sort((a, b) => a - b); if (st.on[k]) xmax = Math.max(xmax, errs[k][Math.floor(0.9 * NT)]); }
      const lx0 = -3, lx1 = 1.3, LX = e => Math.max(0, Math.min(1, (Math.log10(Math.max(1e-3, e)) - lx0) / (lx1 - lx0)));
      axes(ctx, T, CB, lx0, lx1, 0, 1, "position error (log scale)", "fraction of trials", { ylOff: 32, nx: 4, fy: v => +v.toFixed(2), fx: v => Math.abs(v - Math.round(v)) < 1e-6 ? (v >= 0 ? 10 ** v + " m" : v === -1 ? "10 cm" : v === -2 ? "1 cm" : "1 mm") : "" });
      title(ctx, T, "Error CDF", CB.x - 30, CB.y - 12);
      for (const k of ["toa", "tdoa", "aoa", "rss"]) {
        if (!st.on[k]) continue; ctx.strokeStyle = C[k]; ctx.lineWidth = 2; ctx.beginPath();
        errs[k].forEach((e, i) => { const x = CB.x + LX(e) * CB.w, y = CB.y + CB.h - (i + 1) / NT * CB.h; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke();
      }
      const med = k => errs[k][Math.floor(NT / 2)], p90 = k => errs[k][Math.floor(0.9 * NT)];
      legend(ctx, T, 20, 350, [[C.toa, `ToA: median ${fmtLen(med("toa"))}, 90 % ${fmtLen(p90("toa"))}`], [C.tdoa, `TDoA: median ${fmtLen(med("tdoa"))}, 90 % ${fmtLen(p90("tdoa"))}`]]);
      legend(ctx, T, 260, 350, [[C.aoa, `AoA: median ${fmtLen(med("aoa"))}, 90 % ${fmtLen(p90("aoa"))}`], [C.rss, `RSS: median ${fmtLen(med("rss"))}, 90 % ${fmtLen(p90("rss"))}`]]);
      readout.innerHTML = `Per-measurement noise: range σ = <b>${fmtLen(RES.sr)}</b> (from c/2B and SNR), angle σ = <b>${fmt(RES.sth * 180 / Math.PI, "°")}</b> (from ${st.M} antennas and SNR), RSS shadowing <b>${fmt(st.sh, "dB")}</b>. ` +
        (st.nlos ? `<span style="color:${T.H}">A1 is blocked: its range is 1.5 m too long, its angle 15° off (reflection) and its power 10 dB low. Every method is biased; detecting and down-weighting NLOS anchors matters more than the method itself.</span>` : `Try 10 MHz of bandwidth: RSS can then match the timing methods; at 1 GHz timing wins by orders of magnitude.`);
    }
    onTheme(draw); go();
  }

  // ------------------------------------------------------------------ near-field array model (one-way, uplink pilot)
  function nfArray(D, fc) {
    const lam = C0 / fc, k = 2 * Math.PI / lam, N = Math.max(2, Math.min(1400, Math.round(D / (lam / 2)) + 1));
    const ex = Array.from({ length: N }, (_, i) => -D / 2 + D * i / (N - 1));
    return { lam, k, N, ex, D, RD: 2 * D * D / lam };
  }
  // steering vector (re, im) for point p; far = true uses the plane-wave model about the array centre
  function steer(A, p, far) {
    const re = new Float64Array(A.N), im = new Float64Array(A.N), r0 = Math.hypot(p[0], p[1]), s = p[0] / r0;
    for (let n = 0; n < A.N; n++) { const R = far ? r0 - A.ex[n] * s : Math.hypot(p[0] - A.ex[n], p[1]), ph = -A.k * R; re[n] = Math.cos(ph); im[n] = Math.sin(ph); }
    return [re, im];
  }
  function corr2(a, y) { let re = 0, im = 0; for (let n = 0; n < a[0].length; n++) { re += a[0][n] * y[0][n] + a[1][n] * y[1][n]; im += a[0][n] * y[1][n] - a[1][n] * y[0][n]; } return re * re + im * im; }
  // Cramer-Rao bound on (x, y) for y = g a(p) + noise, unknown complex g; snr per element; optional bandwidth B for delay information
  function nfCRB(A, p, snr, B) {
    const N = A.N, a = steer(A, p), D = [[], []];
    for (let n = 0; n < N; n++) { const dx = p[0] - A.ex[n], R = Math.hypot(dx, p[1]), gx = dx / R, gy = p[1] / R; D[0].push([gx, n]); D[1].push([gy, n]); }
    // D_i[n] = -j k (dR/dp_i) a_n; Re{D^H P D} with P = I - a a^H / N
    const F = [[0, 0], [0, 0]];
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      let dd = 0; for (let n = 0; n < N; n++) dd += A.k * A.k * D[i][n][0] * D[j][n][0];
      // D_i^H a = sum (j k g_i a_n^*) a_n = j k sum g_i  -> (D_i^H a)(a^H D_j) / N = k^2 (sum g_i)(sum g_j) / N
      let si = 0, sj = 0; for (let n = 0; n < N; n++) { si += D[i][n][0]; sj += D[j][n][0]; }
      F[i][j] = 2 * snr * (dd - A.k * A.k * si * sj / N);
      if (B > 0) { const beta = 2 * Math.PI * B / Math.sqrt(12) / C0; let s = 0; for (let n = 0; n < N; n++) s += D[i][n][0] * D[j][n][0]; F[i][j] += 2 * snr * beta * beta * s; }
    }
    void a;
    const det = F[0][0] * F[1][1] - F[0][1] * F[1][0];
    return det > 0 ? [F[1][1] / det, -F[0][1] / det, F[0][0] / det] : [Infinity, 0, Infinity];
  }
  function polarStd(C, p) {
    const r = Math.hypot(p[0], p[1]), ur = [p[0] / r, p[1] / r], ut = [p[1] / r, -p[0] / r];
    const q = u => Math.sqrt(Math.max(0, u[0] * u[0] * C[0] + 2 * u[0] * u[1] * C[1] + u[1] * u[1] * C[2]));
    return { r: q(ur), t: q(ut) };
  }
  // maximum-likelihood search in polar coordinates (angle from broadside, range), coarse to fine.
  // around = [theta, r] restricts the search to a window around a previous estimate.
  function polarSearch(A, y, far, around) {
    const lobe = A.lam / A.D;                                          // angular lobe width (rad)
    let th0, th1, r0, r1, nT, nR;
    if (around) { th0 = around[0] - 5 * lobe; th1 = around[0] + 5 * lobe; r0 = Math.max(0.3, around[1] - 0.4); r1 = around[1] + 0.4; nT = 31; nR = 17; }
    else { th0 = -1.2; th1 = 1.2; r0 = 0.4; r1 = 9; nT = Math.min(1600, Math.ceil(2.4 / (lobe / 3))); nR = 40; }
    let best = -1, bt = 0, br = 1;
    const ev = (t, r) => { const v = corr2(steer(A, [r * Math.sin(t), r * Math.cos(t)], far), y); if (v > best) { best = v; bt = t; br = r; } };
    for (let i = 0; i < nT; i++) for (let j = 0; j < nR; j++) ev(th0 + (th1 - th0) * i / (nT - 1), around ? r0 + (r1 - r0) * j / (nR - 1) : r0 * Math.pow(r1 / r0, j / (nR - 1)));
    let dt = (th1 - th0) / (nT - 1), dr = around ? (r1 - r0) / (nR - 1) : br * (Math.pow(r1 / r0, 1 / (nR - 1)) - 1);
    for (let lev = 0; lev < 6; lev++) {
      const t0 = bt, q0 = br;
      for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { const r = q0 + b * dr / 3; if (r > 0.2) ev(t0 + a * dt / 3, r); }
      dt /= 3; dr /= 3;
    }
    return [bt, br];
  }
  function drawArray(ctx, T, sc, D) {
    ctx.strokeStyle = T.fg; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(sc.sx(-D / 2), sc.sy(0) - 2); ctx.lineTo(sc.sx(D / 2), sc.sy(0) - 2); ctx.stroke(); ctx.lineWidth = 1;
  }

  // ================================================================== 11. single-anchor near-field localization
  function nfSingle(root) {
    const W = 760, H = 460, X0 = -4, X1 = 4, Y1 = 7.5;
    const st = { D: 1, fc: 28e9, snr: 0, far: false };
    const usr = [1.2, 3.2];
    const sD = slider("Array size D", 0.1, 1.5, 0.05, st.D, (v, o) => { st.D = v; o.textContent = fmtLen(v); go(); });
    const sf = selectCtrl("Frequency", [["28", "28 GHz"], ["7", "7 GHz (FR3)"]], v => { st.fc = +v * 1e9; go(); });
    const sS = slider("SNR per antenna", -15, 25, 1, st.snr, (v, o) => { st.snr = v; o.textContent = v + " dB"; go(); });
    const md = selectCtrl("Model used by the receiver", [["nf", "Near-field (spherical wave)"], ["ff", "Far-field (plane wave)"]], v => { st.far = v === "ff"; go(); });
    sD.out.textContent = "1.00 m"; sS.out.textContent = "0 dB";
    const { canvas, ctx, readout } = setup(root, W, H, [sD.row, sf.row, sS.row, md.row, el("span", { class: "nf-hint" }, ["drag the user"])],
      "One array (bottom, drawn to scale) receives a single narrowband pilot from the user. The map shows how well each candidate position matches the received phases across the array (dB). The red cross is the best match from one noisy snapshot. The white ellipse is the 2σ Cramér–Rao bound, magnified as labelled.");
    const sc = Scene(canvas, ctx, { x: 20, y: 20, w: 480, h: 405 }, X0, X1, 0, Y1, W, H);
    sc.pts = [usr]; sc.onDrag = throttled(() => go(true));
    let IMG = null, NX = 0, NY = 0, EST = null, CRB = null, ARR = null;
    const key = () => [st.D, st.fc, st.snr, st.far, usr[0].toFixed(3), usr[1].toFixed(3)].join();
    let timer = 0;
    function compute(n) {
      ARR = nfArray(st.D, st.fc);
      const r = rng(13), sig = Math.pow(10, -st.snr / 20) / Math.SQRT2, y = steer(ARR, usr);
      for (let i = 0; i < ARR.N; i++) { y[0][i] += sig * gauss(r); y[1][i] += sig * gauss(r); }
      NX = n; NY = Math.round(n * (Y1) / (X1 - X0)); IMG = new Float32Array(NX * NY);
      for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
        const p = [X0 + (i + 0.5) / NX * (X1 - X0), Y1 - (j + 0.5) / NY * Y1];
        IMG[j * NX + i] = Math.sqrt(corr2(steer(ARR, p, st.far), y));
      }
      if (!st.lastY || st.lastKey !== key()) { const [t, rr] = polarSearch(ARR, y, st.far, null); st.est = [rr * Math.sin(t), rr * Math.cos(t)]; st.lastKey = key(); st.lastY = 1; }
      EST = st.est; CRB = nfCRB(ARR, usr, Math.pow(10, st.snr / 10), 0);
    }
    function go(fast) { compute(70); draw(); clearTimeout(timer); timer = setTimeout(() => { compute(fast ? 110 : 140); draw(); }, 180); }
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      heat(ctx, IMG, NX, NY, sc.R, -20);
      ctx.strokeStyle = T.border; ctx.strokeRect(sc.R.x, sc.R.y, sc.R.w, sc.R.h);
      ctx.fillStyle = "rgba(255,255,255,.8)"; ctx.font = "10px Inter, sans-serif"; ctx.textAlign = "left";
      for (let x = Math.ceil(X0); x <= X1; x++) ctx.fillText(x + " m", sc.sx(x) - 8, sc.R.y + sc.R.h - 6);
      for (let y = 1; y < Y1; y++) ctx.fillText(y + " m", sc.R.x + 4, sc.sy(y) + 3);
      drawArray(ctx, T, sc, st.D);
      const ps = polarStd(CRB, usr), big = Math.max(ps.r, ps.t), mag = Math.max(1, Math.pow(10, Math.ceil(Math.log10(0.15 / (2 * big)))));
      ellipse(ctx, sc, usr, CRB.map(v => v * mag * mag), 2, "rgba(0,0,0,.6)", 4.5); ellipse(ctx, sc, usr, CRB.map(v => v * mag * mag), 2, "#ffffff", 2);
      sc.target(T, usr); sc.cross(T, EST, "#ff3b5c");
      ctx.fillStyle = "#fff"; ctx.font = "600 10.5px Inter, sans-serif"; ctx.textAlign = "left";
      ctx.fillText(`CRB ellipse ×${mag >= 1000 ? mag.toExponential(0) : mag}`, sc.sx(usr[0]) + 12, sc.sy(usr[1]) - 10);
      // side panel
      const x0 = 520; let y0 = 40; const r = Math.hypot(usr[0], usr[1]), th = Math.atan2(usr[0], usr[1]) * 180 / Math.PI;
      const L = (a, b, c) => { ctx.fillStyle = T.muted; ctx.font = "11px Inter, sans-serif"; ctx.fillText(a, x0, y0); ctx.fillStyle = c || T.fg; ctx.font = "600 13px Inter, sans-serif"; ctx.fillText(b, x0 + 120, y0); y0 += 22; };
      ctx.textAlign = "left";
      L("antennas", `${ARR.N} (λ/2)`); L("2D²/λ", fmt(ARR.RD, "m")); L("user range", fmt(r, "m")); L("user angle", fmt(th, "°"));
      y0 += 8; L("estimate error", fmtLen(dist(EST, usr)), T.H);
      L("CRB range σ", fmtLen(ps.r), T.acc); L("CRB cross-range σ", fmtLen(ps.t), T.acc);
      y0 += 8; ctx.fillStyle = T.muted; ctx.font = "11px Inter, sans-serif";
      const lines = st.far ? ["The plane-wave model only knows", "direction: every point on a ray", "matches equally, so range is lost."] :
        r < 0.1 * ARR.RD ? ["Inside about 0.1·2D²/λ the", "wavefront curvature pins down", "range from one array, one tone."] : ["Far from the array the curvature", "fades: the match spreads along", "the ray, and range error grows."];
      lines.forEach(t => { ctx.fillText(t, x0, y0); y0 += 15; });
      readout.innerHTML = `Single anchor, single frequency: estimate error <b>${fmtLen(dist(EST, usr))}</b>; the bound predicts σ ≈ <b>${fmtLen(ps.r)}</b> in range and <b>${fmtLen(ps.t)}</b> across. ` +
        `The user is at ${fmt(r / ARR.RD * 100)} % of the far-field distance. ${st.far ? `<span style="color:${T.H}"><b>With the far-field model, the receiver cannot tell distance at all.</b></span>` : ""}`;
    }
    onTheme(draw); go();
  }

  // ================================================================== 12. how accurate: CRB versus distance, and error ellipses
  function nfCrb(root) {
    const W = 760, H = 440;
    const st = { D: 0.5, fc: 28e9, snr: 10, B: 0, th: 0 };
    const sD = slider("Array size D", 0.1, 2, 0.05, st.D, (v, o) => { st.D = v; o.textContent = fmtLen(v); draw(); });
    const sf = selectCtrl("Frequency", [["28", "28 GHz"], ["100", "100 GHz"], ["7", "7 GHz (FR3)"]], v => { st.fc = +v * 1e9; draw(); });
    const sS = slider("SNR per antenna", -10, 30, 1, st.snr, (v, o) => { st.snr = v; o.textContent = v + " dB"; draw(); });
    const sB = slider("Bandwidth", 0, 400, 10, 0, (v, o) => { st.B = v * 1e6; o.textContent = v ? v + " MHz" : "0 (single tone)"; draw(); });
    const sT = slider("User angle", 0, 60, 1, 0, (v, o) => { st.th = v; o.textContent = v + "°"; draw(); });
    sD.out.textContent = "50.0 cm"; sS.out.textContent = "10 dB"; sB.out.textContent = "0 (single tone)"; sT.out.textContent = "0°";
    const { ctx, readout } = setup(root, W, H, [sD.row, sf.row, sS.row, sB.row, sT.row],
      "Left: the best achievable accuracy (Cramér–Rao bound) of a single array versus user distance. Cross-range error grows like r; range error grows like r² from curvature alone, until bandwidth takes over. Right: 2σ error ellipses across a room, magnified as labelled, for the same array (bottom).");
    const PB = { x: 66, y: 30, w: 330, h: 320 }, RB = { x: 450, y: 30, w: 290, h: 320 };
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      const A = nfArray(st.D, st.fc), snr = Math.pow(10, st.snr / 10), th = st.th * Math.PI / 180;
      const rl0 = Math.log10(Math.max(0.2, st.D * 0.5)), rl1 = Math.log10(A.RD * 3), yl0 = -6, yl1 = 2;
      ctx.fillStyle = T.panel; ctx.fillRect(PB.x, PB.y, PB.w, PB.h);
      const X = r => PB.x + (Math.log10(r) - rl0) / (rl1 - rl0) * PB.w, Y = v => PB.y + PB.h - (Math.log10(Math.max(10 ** yl0, Math.min(10 ** yl1, v))) - yl0) / (yl1 - yl0) * PB.h;
      ctx.strokeStyle = T.border; ctx.strokeRect(PB.x, PB.y, PB.w, PB.h); ctx.fillStyle = T.muted; ctx.font = "10px Inter, sans-serif";
      for (let e = yl0; e <= yl1; e++) { ctx.strokeStyle = T.grid; ctx.beginPath(); ctx.moveTo(PB.x, Y(10 ** e)); ctx.lineTo(PB.x + PB.w, Y(10 ** e)); ctx.stroke(); ctx.textAlign = "right"; ctx.fillText(e >= 0 ? 10 ** e + " m" : e >= -2 ? 10 ** (e + 2) + " cm" : e >= -3 ? "1 mm" : 10 ** (e + 6) + " µm", PB.x - 4, Y(10 ** e) + 3); }
      for (let e = Math.ceil(rl0); e <= rl1; e++) { ctx.textAlign = "center"; ctx.fillText(10 ** e + " m", X(10 ** e), PB.y + PB.h + 13); }
      ctx.fillStyle = T.fg; ctx.font = "11px Inter, sans-serif"; ctx.textAlign = "center"; ctx.fillText("user distance r", PB.x + PB.w / 2, PB.y + PB.h + 30);
      title(ctx, T, "Accuracy bound versus distance (one array)", PB.x - 40, PB.y - 12);
      const curve = (fn, c) => { ctx.strokeStyle = c; ctx.lineWidth = 2.2; ctx.beginPath(); let on = false; for (let i = 0; i <= 120; i++) { const r = 10 ** (rl0 + (rl1 - rl0) * i / 120), v = fn(r); if (!isFinite(v) || v > 10 ** yl1) { on = false; continue; } on ? ctx.lineTo(X(r), Y(v)) : ctx.moveTo(X(r), Y(v)); on = true; } ctx.stroke(); };
      const ps = r => polarStd(nfCRB(A, [r * Math.sin(th), r * Math.cos(th)], snr, st.B), [r * Math.sin(th), r * Math.cos(th)]);
      curve(r => ps(r).r, T.amber); curve(r => ps(r).t, T.acc);
      ctx.strokeStyle = T.line; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(X(A.RD), PB.y); ctx.lineTo(X(A.RD), PB.y + PB.h); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = T.muted; ctx.textAlign = "right"; ctx.font = "10px Inter, sans-serif"; ctx.fillText("2D²/λ", X(A.RD) - 3, PB.y + 12);
      legend(ctx, T, PB.x + 8, PB.y + PB.h + 48, [[T.amber, "range σ", "line"]]); legend(ctx, T, PB.x + 110, PB.y + PB.h + 48, [[T.acc, "cross-range σ", "line"]]);
      // ellipse map
      const RX0 = -4, RX1 = 4, RY1 = 8, sx = x => RB.x + (x - RX0) / (RX1 - RX0) * RB.w, sy = y => RB.y + RB.h - y / RY1 * RB.h;
      ctx.fillStyle = T.panel; ctx.fillRect(RB.x, RB.y, RB.w, RB.h); ctx.strokeStyle = T.border; ctx.strokeRect(RB.x, RB.y, RB.w, RB.h);
      
      ctx.strokeStyle = T.fg; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(sx(-st.D / 2), sy(0) - 2); ctx.lineTo(sx(st.D / 2), sy(0) - 2); ctx.stroke();
      const fake = { R: RB, sx, sy };
      let smax = 0; for (let gx = -3; gx <= 3; gx += 1.5) for (let gy = 1; gy <= 7; gy += 1.5) { const q = polarStd(nfCRB(A, [gx, gy], snr, st.B), [gx, gy]); if (isFinite(q.r)) smax = Math.max(smax, q.r); }
      const mag = Math.max(1, Math.pow(10, Math.floor(Math.log10(0.35 / Math.max(1e-9, smax)))));
      title(ctx, T, `2σ error ellipses ×${mag >= 1e4 ? mag.toExponential(0) : mag} (8 m × 8 m room)`, RB.x - 10, RB.y - 12);
      for (let gx = -3; gx <= 3; gx += 1.5) for (let gy = 1; gy <= 7; gy += 1.5) {
        const C = nfCRB(A, [gx, gy], snr, st.B);
        if (!isFinite(C[0]) || !isFinite(C[2])) continue;
        ctx.fillStyle = T.muted; ctx.fillRect(sx(gx) - 1, sy(gy) - 1, 2, 2);
        ellipse(ctx, fake, [gx, gy], C.map(v => v * mag * mag), 2, T.E, 1.6);
      }
      const r5 = 5, p5 = ps(r5);
      readout.innerHTML = `${A.N} antennas, 2D²/λ = <b>${fmt(A.RD, "m")}</b>. At 5 m: range σ ≥ <b>${fmtLen(p5.r)}</b>, cross-range σ ≥ <b>${fmtLen(p5.t)}</b>. ` +
        (st.B > 0 ? `Bandwidth adds delay information: far from the array it sets the range floor; close to it, curvature can still win.` :
          `With a single tone, range comes only from curvature: it is excellent close to the array and degrades quickly beyond about a tenth of 2D²/λ. Larger D, or higher frequency, push that boundary out.`);
    }
    onTheme(draw); draw();
  }

  // ================================================================== 13. near-field tracking with one array
  function nfTrack(root) {
    const W = 760, H = 440, X0 = -4, X1 = 4, Y1 = 7;
    const st = { D: 1, snr: 0, v: 1, t: 0, play: true, hist: [], err: [] };
    const sD = slider("Array size D", 0.2, 1.5, 0.05, st.D, (v, o) => { st.D = v; o.textContent = fmtLen(v); ARR = nfArray(st.D, 28e9); st.err = []; });
    const sS = slider("SNR per antenna", -15, 20, 1, st.snr, (v, o) => { st.snr = v; o.textContent = v + " dB"; st.err = []; });
    const sV = slider("Walking speed", 0.3, 3, 0.1, st.v, (v, o) => { st.v = v; o.textContent = fmt(v, "m/s"); });
    const bP = button("❚❚ Pause", () => { st.play = !st.play; bP.textContent = st.play ? "❚❚ Pause" : "▶ Play"; });
    sD.out.textContent = "1.00 m"; sS.out.textContent = "0 dB"; sV.out.textContent = "1 m/s";
    const { canvas, ctx, readout } = setup(root, W, H, [sD.row, sS.row, sV.row, bP],
      "A user walks a figure-eight in front of a single 28 GHz array. Every 50 ms the array estimates the position from one narrowband pilot, searching near its previous estimate. The beam is then focused on that point (shaded). Right: tracking error over the last seconds.");
    const sc = Scene(canvas, ctx, { x: 20, y: 20, w: 470, h: 411 }, X0, X1, 0, Y1, W, H);
    let ARR = nfArray(st.D, 28e9), est = null, s = 0;
    const r = rng(77);
    const path = u => [2.6 * Math.sin(u), 3.6 + 2.2 * Math.sin(2 * u) / 2 + 1.2 * Math.cos(u)];
    function estimate(p) {
      const sig = Math.pow(10, -st.snr / 20) / Math.SQRT2, y = steer(ARR, p);
      for (let i = 0; i < ARR.N; i++) { y[0][i] += sig * gauss(r); y[1][i] += sig * gauss(r); }
      const around = est && !st.lost ? [Math.atan2(est[0], est[1]), Math.hypot(est[0], est[1])] : null;
      const [t, rr] = polarSearch(ARR, y, false, around);
      return [rr * Math.sin(t), rr * Math.cos(t)];
    }
    runLoop(root, dt => {
      if (!st.play) return;
      st.t += dt; if (st.t < 0.05) return; st.t = 0;
      s += 0.05 * st.v / 3.2;
      const p = path(s); est = estimate(p);
      st.hist.push([p, est]); if (st.hist.length > 120) st.hist.shift();
      st.err.push(dist(p, est)); if (st.err.length > 200) st.err.shift();
      draw();
    });
    const EB = { x: 540, y: 220, w: 200, h: 150 };
    function draw() {
      const T = theme(); frame(ctx, T, W, H); sc.bg(T);
      drawArray(ctx, T, sc, st.D);
      if (st.hist.length) {
        const [p, e] = st.hist[st.hist.length - 1];
        sc.clip(() => { ctx.fillStyle = T.dark ? "rgba(61,214,198,.16)" : "rgba(15,157,148,.13)"; ctx.beginPath(); ctx.moveTo(sc.sx(-st.D / 2), sc.sy(0)); ctx.lineTo(sc.sx(e[0]), sc.sy(e[1])); ctx.lineTo(sc.sx(st.D / 2), sc.sy(0)); ctx.closePath(); ctx.fill(); });
        ctx.strokeStyle = T.line; ctx.lineWidth = 1.2; ctx.beginPath(); for (let u = 0; u <= 6.3; u += 0.05) { const q = path(u); u ? ctx.lineTo(sc.sx(q[0]), sc.sy(q[1])) : ctx.moveTo(sc.sx(q[0]), sc.sy(q[1])); } ctx.stroke();
        ctx.fillStyle = T.H; st.hist.forEach(([, q]) => ctx.fillRect(sc.sx(q[0]) - 1.5, sc.sy(q[1]) - 1.5, 3, 3));
        sc.target(T, p); sc.cross(T, e, T.H);
      }
      ctx.fillStyle = T.panel; ctx.fillRect(EB.x, EB.y, EB.w, EB.h);
      const em = Math.max(0.05, ...st.err) * 1.1;
      axes(ctx, T, EB, 0, 10, 0, em * 100, "last 10 s", "error (cm)", { ylOff: 30, nx: 2, ny: 3 });
      ctx.strokeStyle = T.H; ctx.lineWidth = 1.6; ctx.beginPath(); st.err.forEach((e, i) => { const x = EB.x + i / 199 * EB.w, y = EB.y + EB.h - e / em * EB.h; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke();
      const rms = st.err.length ? Math.sqrt(st.err.reduce((a, b) => a + b * b, 0) / st.err.length) : NaN;
      ctx.fillStyle = T.fg; ctx.font = "600 12px Inter, sans-serif"; ctx.textAlign = "left"; ctx.fillText("RMS tracking error", EB.x, 60);
      ctx.font = "26px Inter, sans-serif"; ctx.fillStyle = T.acc; ctx.fillText(fmtLen(rms), EB.x, 92);
      ctx.font = "11px Inter, sans-serif"; ctx.fillStyle = T.muted; ctx.fillText(`${ARR.N} antennas · 2D²/λ = ${fmt(ARR.RD, "m")}`, EB.x, 118);
      readout.innerHTML = `One anchor, one frequency, no bandwidth: RMS error <b>${fmtLen(rms)}</b>. The same estimate tells the array where to focus its beam, so positioning and beam management come from one measurement. ` +
        `Searching only near the previous position keeps the cost low; a lost track is recovered by widening the search.`;
    }
    onTheme(draw); draw();
  }

  // ------------------------------------------------------------------ tiny matrix helpers for the filters
  const mm = (A, B) => A.map(r => B[0].map((_, j) => r.reduce((s, v, k) => s + v * B[k][j], 0)));
  const mt = A => A[0].map((_, j) => A.map(r => r[j]));
  const madd = (A, B, s) => A.map((r, i) => r.map((v, j) => v + (s === undefined ? 1 : s) * B[i][j]));
  const eye = n => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => +(i === j)));
  function minv(A) { const n = A.length, I = eye(n), cols = I.map(e => solve(A, e)); return cols[0] ? mt(cols) : I; }

  // ================================================================== 14. Kalman filter tracking
  function kalmanDemo(root) {
    const W = 760, H = 440, dt = 0.1;
    const st = { r: 0.8, q: 1, tune: 1, play: true, t: 0 };
    const sR = slider("Measurement noise σ", 0.1, 2.5, 0.05, st.r, (v, o) => { st.r = v; o.textContent = fmt(v, "m"); });
    const sQ = slider("How much the target manoeuvres", 0.1, 5, 0.1, st.q, (v, o) => { st.q = v; o.textContent = fmt(v, "m/s²"); });
    const sT = slider("Filter's assumed manoeuvring (× true)", -2, 2, 0.1, 0, (v, o) => { st.tune = Math.pow(10, v); o.textContent = "× " + fmt(st.tune); });
    const bP = button("❚❚ Pause", () => { st.play = !st.play; bP.textContent = st.play ? "❚❚ Pause" : "▶ Play"; });
    sR.out.textContent = "0.8 m"; sQ.out.textContent = "1 m/s²"; sT.out.textContent = "× 1";
    const { ctx, readout } = setup(root, W, H, [sR.row, sQ.row, sT.row, bP],
      "A target moves with random accelerations; a positioning system reports noisy positions 10 times per second (grey). The Kalman filter (teal) predicts with a constant-velocity model and corrects with each measurement. The ellipse is its own 2σ uncertainty. Right: error of the raw fixes and of the filter.");
    const sc = { R: { x: 20, y: 20, w: 470, h: 400 } };
    const X0 = 0, X1 = 20, Y1 = 17;
    sc.sx = x => sc.R.x + (x - X0) / (X1 - X0) * sc.R.w; sc.sy = y => sc.R.y + sc.R.h - y / Y1 * sc.R.h;
    const r = rng(8);
    let tr = [10, 8, 1, 0.5], x = [[10], [8], [0], [0]], P = eye(4).map(row => row.map(v => v * 10)), hist = [], errM = [], errK = [];
    const F = [[1, 0, dt, 0], [0, 1, 0, dt], [0, 0, 1, 0], [0, 0, 0, 1]], Hm = [[1, 0, 0, 0], [0, 1, 0, 0]];
    function Qm(q) { const a = dt ** 4 / 4, b = dt ** 3 / 2, c = dt * dt; return [[a, 0, b, 0], [0, a, 0, b], [b, 0, c, 0], [0, b, 0, c]].map(row => row.map(v => v * q * q)); }
    function step() {
      const ax = st.q * gauss(r), ay = st.q * gauss(r);
      tr = [tr[0] + tr[2] * dt + 0.5 * ax * dt * dt, tr[1] + tr[3] * dt + 0.5 * ay * dt * dt, tr[2] + ax * dt, tr[3] + ay * dt];
      if (tr[0] < 1 || tr[0] > 19) tr[2] = -tr[2]; if (tr[1] < 1 || tr[1] > 16) tr[3] = -tr[3];
      const sp = Math.hypot(tr[2], tr[3]); if (sp > 4) { tr[2] *= 4 / sp; tr[3] *= 4 / sp; }
      const z = [[tr[0] + st.r * gauss(r)], [tr[1] + st.r * gauss(r)]];
      x = mm(F, x); P = madd(mm(mm(F, P), mt(F)), Qm(st.q * st.tune));
      const S = madd(mm(mm(Hm, P), mt(Hm)), [[st.r ** 2, 0], [0, st.r ** 2]]), K = mm(mm(P, mt(Hm)), minv(S));
      const y = madd(z, mm(Hm, x), -1); x = madd(x, mm(K, y)); P = mm(madd(eye(4), mm(K, Hm), -1), P);
      hist.push([[tr[0], tr[1]], [z[0][0], z[1][0]], [x[0][0], x[1][0]]]); if (hist.length > 80) hist.shift();
      errM.push(Math.hypot(z[0][0] - tr[0], z[1][0] - tr[1])); errK.push(Math.hypot(x[0][0] - tr[0], x[1][0] - tr[1]));
      if (errM.length > 200) { errM.shift(); errK.shift(); }
    }
    runLoop(root, d => { if (!st.play) return; st.t += d; if (st.t < dt) return; st.t = 0; step(); draw(); });
    const EB = { x: 540, y: 200, w: 200, h: 170 };
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      ctx.fillStyle = T.dark ? "rgba(255,255,255,.02)" : "rgba(15,44,76,.02)"; ctx.fillRect(sc.R.x, sc.R.y, sc.R.w, sc.R.h); ctx.strokeStyle = T.border; ctx.strokeRect(sc.R.x, sc.R.y, sc.R.w, sc.R.h);
      const line = (k, c, lw) => { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); hist.forEach((h, i) => { const p = h[k]; i ? ctx.lineTo(sc.sx(p[0]), sc.sy(p[1])) : ctx.moveTo(sc.sx(p[0]), sc.sy(p[1])); }); ctx.stroke(); };
      ctx.fillStyle = T.muted; hist.forEach(h => ctx.fillRect(sc.sx(h[1][0]) - 1.5, sc.sy(h[1][1]) - 1.5, 3, 3));
      line(0, T.fg, 1.4); line(2, T.acc, 2.4);
      if (hist.length) {
        const h = hist[hist.length - 1];
        ellipse(ctx, sc, h[2], [P[0][0], P[0][1], P[1][1]], 2, T.acc, 1.5);
        ctx.fillStyle = T.amber; ctx.beginPath(); ctx.arc(sc.sx(h[0][0]), sc.sy(h[0][1]), 5, 0, 7); ctx.fill();
      }
      legend(ctx, T, EB.x, 40, [[T.fg, "true path", "line"], [T.muted, "noisy fixes"], [T.acc, "Kalman estimate", "line"]]);
      ctx.fillStyle = T.panel; ctx.fillRect(EB.x, EB.y, EB.w, EB.h);
      const em = Math.max(0.3, ...errM) * 1.05;
      axes(ctx, T, EB, 0, 20, 0, em, "last 20 s", "error (m)", { ylOff: 30, nx: 2, ny: 3 });
      [[errM, T.muted], [errK, T.acc]].forEach(([e, c]) => { ctx.strokeStyle = c; ctx.lineWidth = 1.5; ctx.beginPath(); e.forEach((v, i) => { const X = EB.x + i / 199 * EB.w, Y = EB.y + EB.h - v / em * EB.h; i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }); ctx.stroke(); });
      const rm = a => a.length ? Math.sqrt(a.reduce((s, v) => s + v * v, 0) / a.length) : NaN;
      ctx.fillStyle = T.fg; ctx.font = "12px Inter, sans-serif"; ctx.textAlign = "left";
      ctx.fillText(`raw fixes RMS: ${fmtLen(rm(errM))}`, EB.x, 120); ctx.fillStyle = T.acc; ctx.font = "600 13px Inter, sans-serif"; ctx.fillText(`Kalman RMS: ${fmtLen(rm(errK))}`, EB.x, 140);
      readout.innerHTML = `The filter cuts the error from <b>${fmtLen(rm(errM))}</b> to <b>${fmtLen(rm(errK))}</b> by using the fact that the target cannot jump. ` +
        (st.tune < 0.3 ? `<span style="color:${T.H}">The filter assumes the target barely manoeuvres: it is smooth but lags behind turns.</span>` : st.tune > 3 ? `The filter assumes wild manoeuvres: it trusts each measurement and smooths little.` : `Tuning matches the true motion, which gives the best trade-off between smoothing and lag.`);
    }
    onTheme(draw); draw();
  }

  // ================================================================== 15. inertial + radio fusion
  function insFusion(root) {
    const W = 760, H = 440, dt = 0.05;
    const st = { bias: 0.08, Tr: 1, sr: 1, play: true, t: 0 };
    const sB = slider("Accelerometer bias", 0, 0.3, 0.01, st.bias, (v, o) => { st.bias = v; o.textContent = fmt(v, "m/s²"); reset(); });
    const sT = slider("Radio fix every", 0.2, 5, 0.1, st.Tr, (v, o) => { st.Tr = v; o.textContent = fmt(v, "s"); });
    const sR = slider("Radio fix noise σ", 0.2, 3, 0.1, st.sr, (v, o) => { st.sr = v; o.textContent = fmt(v, "m"); });
    const bR = button("↻ Restart", () => reset());
    sB.out.textContent = "0.08 m/s²"; sT.out.textContent = "1 s"; sR.out.textContent = "1 m";
    const { ctx, readout } = setup(root, W, H, [sB.row, sT.row, sR.row, bR],
      "A robot drives laps. Red: dead reckoning from the inertial sensor alone, which drifts because a small accelerometer bias is integrated twice. Dots: occasional noisy radio fixes. Teal: a Kalman filter that predicts with the inertial data and corrects with the radio fixes, estimating the bias along the way.");
    const sc = { R: { x: 20, y: 20, w: 470, h: 400 } }; sc.sx = x => sc.R.x + x / 20 * sc.R.w; sc.sy = y => sc.R.y + sc.R.h - y / 17 * sc.R.h;
    let r, t, ins, x, P, nextFix, hist, fixes, eI, eF, bias;
    const truth = t => { const w = 0.35; return [10 + 6 * Math.cos(w * t), 8.5 + 5 * Math.sin(w * t), -6 * w * Math.sin(w * t), 5 * w * Math.cos(w * t), -6 * w * w * Math.cos(w * t), -5 * w * w * Math.sin(w * t)]; };
    function reset() {
      r = rng(55); t = 0; const s = truth(0); bias = [st.bias * 0.8, -st.bias * 0.6];
      ins = [s[0], s[1], s[2], s[3]]; x = [[s[0]], [s[1]], [s[2]], [s[3]], [0], [0]];
      P = eye(6).map((row, i) => row.map(v => v * (i < 4 ? 0.01 : 0.05))); nextFix = st.Tr; hist = []; fixes = []; eI = []; eF = [];
    }
    reset();
    const F = [[1, 0, dt, 0, -dt * dt / 2, 0], [0, 1, 0, dt, 0, -dt * dt / 2], [0, 0, 1, 0, -dt, 0], [0, 0, 0, 1, 0, -dt], [0, 0, 0, 0, 1, 0], [0, 0, 0, 0, 0, 1]];
    function step() {
      t += dt; const s = truth(t), na = 0.05;
      const am = [s[4] + bias[0] + na * gauss(r), s[5] + bias[1] + na * gauss(r)];
      ins = [ins[0] + ins[2] * dt + am[0] * dt * dt / 2, ins[1] + ins[3] * dt + am[1] * dt * dt / 2, ins[2] + am[0] * dt, ins[3] + am[1] * dt];
      // predict with the measured acceleration (control input), bias states subtract
      const u = [[am[0] * dt * dt / 2], [am[1] * dt * dt / 2], [am[0] * dt], [am[1] * dt], [0], [0]];
      x = madd(mm(F, x), u);
      const q = na * na, Q = [[q * dt ** 4 / 4, 0, q * dt ** 3 / 2, 0, 0, 0], [0, q * dt ** 4 / 4, 0, q * dt ** 3 / 2, 0, 0], [q * dt ** 3 / 2, 0, q * dt * dt, 0, 0, 0], [0, q * dt ** 3 / 2, 0, q * dt * dt, 0, 0], [0, 0, 0, 0, 1e-6, 0], [0, 0, 0, 0, 0, 1e-6]];
      P = madd(mm(mm(F, P), mt(F)), Q);
      if (t >= nextFix) {
        nextFix = t + st.Tr; const z = [[s[0] + st.sr * gauss(r)], [s[1] + st.sr * gauss(r)]]; fixes.push([z[0][0], z[1][0]]); if (fixes.length > 40) fixes.shift();
        const Hm = [[1, 0, 0, 0, 0, 0], [0, 1, 0, 0, 0, 0]], S = madd(mm(mm(Hm, P), mt(Hm)), [[st.sr ** 2, 0], [0, st.sr ** 2]]), K = mm(mm(P, mt(Hm)), minv(S));
        x = madd(x, mm(K, madd(z, mm(Hm, x), -1))); P = mm(madd(eye(6), mm(K, Hm), -1), P);
      }
      hist.push([[s[0], s[1]], [ins[0], ins[1]], [x[0][0], x[1][0]]]); if (hist.length > 400) hist.shift();
      eI.push(Math.hypot(ins[0] - s[0], ins[1] - s[1])); eF.push(Math.hypot(x[0][0] - s[0], x[1][0] - s[1])); if (eI.length > 400) { eI.shift(); eF.shift(); }
      if (t > 60) reset();
    }
    runLoop(root, d => { if (!st.play) return; st.t += d; while (st.t >= dt) { st.t -= dt; step(); } draw(); });
    const EB = { x: 540, y: 200, w: 200, h: 170 };
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      ctx.fillStyle = T.dark ? "rgba(255,255,255,.02)" : "rgba(15,44,76,.02)"; ctx.fillRect(sc.R.x, sc.R.y, sc.R.w, sc.R.h); ctx.strokeStyle = T.border; ctx.strokeRect(sc.R.x, sc.R.y, sc.R.w, sc.R.h);
      ctx.save(); ctx.beginPath(); ctx.rect(sc.R.x, sc.R.y, sc.R.w, sc.R.h); ctx.clip();
      const line = (k, c, lw) => { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); hist.forEach((h, i) => { const p = h[k]; i ? ctx.lineTo(sc.sx(p[0]), sc.sy(p[1])) : ctx.moveTo(sc.sx(p[0]), sc.sy(p[1])); }); ctx.stroke(); };
      line(0, T.line, 1.2); line(1, T.H, 2); line(2, T.acc, 2.4);
      ctx.fillStyle = T.E; fixes.forEach(f => { ctx.beginPath(); ctx.arc(sc.sx(f[0]), sc.sy(f[1]), 3, 0, 7); ctx.fill(); });
      ctx.restore();
      legend(ctx, T, EB.x, 40, [[T.line, "true path", "line"], [T.H, "inertial only (dead reckoning)", "line"], [T.E, "radio fixes"], [T.acc, "fused (Kalman)", "line"]]);
      ctx.fillStyle = T.panel; ctx.fillRect(EB.x, EB.y, EB.w, EB.h);
      const em = Math.max(1, Math.min(20, Math.max(...eI, ...eF))) * 1.05;
      axes(ctx, T, EB, 0, 20, 0, em, "last 20 s", "error (m)", { ylOff: 30, nx: 2, ny: 3 });
      [[eI, T.H], [eF, T.acc]].forEach(([e, c]) => { ctx.strokeStyle = c; ctx.lineWidth = 1.6; ctx.beginPath(); e.forEach((v, i) => { const X = EB.x + i / 399 * EB.w, Y = EB.y + EB.h - Math.min(em, v) / em * EB.h; i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }); ctx.stroke(); });
      ctx.fillStyle = T.fg; ctx.font = "12px Inter, sans-serif"; ctx.textAlign = "left";
      ctx.fillText(`t = ${fmt(t, "s")}`, EB.x, 135);
      ctx.fillText(`bias estimate: ${fmt(-x[4][0] * 0 + x[4][0], "")}, ${fmt(x[5][0], "")} m/s²`, EB.x, 153);
      readout.innerHTML = `After ${fmt(t, "s")}: inertial-only error <b>${fmt(eI[eI.length - 1] || 0, "m")}</b> (it grows like t²), fused error <b>${fmtLen(eF[eF.length - 1] || 0)}</b>. ` +
        `The inertial sensor is smooth and fast but drifts; radio fixes are drift-free but noisy and sparse. Fusing them gives a smooth track that stays bounded, and the filter learns the bias (true: ${fmt(bias[0])}, ${fmt(bias[1])} m/s²).`;
    }
    onTheme(draw); draw();
  }

  // ================================================================== 16. particle filter
  function pfDemo(root) {
    const W = 760, H = 440, NP = 700, dt = 0.2;
    const st = { mode: "r1", play: true, t: 0, sr: 0.3, sa: 2 };
    const A = [[2, 2], [18, 2]];
    const md = selectCtrl("Measurements", [["r1", "Range to one anchor"], ["r2", "Ranges to two anchors"], ["ra", "Range and angle from one near-field array"]], v => { st.mode = v; reset(); });
    const sR = slider("Range noise σ", 0.05, 1.5, 0.05, st.sr, (v, o) => { st.sr = v; o.textContent = fmt(v, "m"); });
    const bR = button("↻ Restart", () => reset());
    const bP = button("❚❚ Pause", () => { st.play = !st.play; bP.textContent = st.play ? "❚❚ Pause" : "▶ Play"; });
    sR.out.textContent = "0.3 m";
    const { ctx, readout } = setup(root, W, H, [md.row, sR.row, bR, bP],
      "The filter starts knowing nothing: 700 particles spread over the room. Each step it moves every particle by the measured motion (odometry, with noise), then re-weights the particles by how well they explain the radio measurement, and resamples. With a single range, the cloud is a ring until motion breaks the ambiguity.");
    const sc = { R: { x: 20, y: 20, w: 470, h: 400 } }; sc.sx = x => sc.R.x + x / 20 * sc.R.w; sc.sy = y => sc.R.y + sc.R.h - y / 17 * sc.R.h;
    let r, tru, P, wts, k, errs;
    const path = t => [10 + 5 * Math.cos(0.3 * t) + 1.5 * Math.cos(0.9 * t), 9 + 4.5 * Math.sin(0.3 * t)];
    function reset() { r = rng(91); k = 0; tru = path(0); P = Array.from({ length: NP }, () => [0.5 + 19 * r(), 0.5 + 16 * r()]); wts = new Array(NP).fill(1 / NP); errs = []; }
    reset();
    function step() {
      k++; const prev = tru; tru = path(k * dt); const dx = tru[0] - prev[0], dy = tru[1] - prev[1];
      // predict: odometry with noise
      P = P.map(p => [p[0] + dx + 0.05 * gauss(r), p[1] + dy + 0.05 * gauss(r)]);
      // measure
      const z1 = dist(tru, A[0]) + st.sr * gauss(r), z2 = dist(tru, A[1]) + st.sr * gauss(r);
      const za = Math.atan2(tru[1] - A[0][1], tru[0] - A[0][0]) + st.sa * Math.PI / 180 * gauss(r);
      let sum = 0;
      wts = P.map((p, i) => {
        let ll = -0.5 * ((dist(p, A[0]) - z1) / st.sr) ** 2;
        if (st.mode === "r2") ll += -0.5 * ((dist(p, A[1]) - z2) / st.sr) ** 2;
        if (st.mode === "ra") { let d = Math.atan2(p[1] - A[0][1], p[0] - A[0][0]) - za; d = Math.atan2(Math.sin(d), Math.cos(d)); ll += -0.5 * (d / (st.sa * Math.PI / 180)) ** 2; }
        const w = wts[i] * Math.exp(ll); sum += w; return w;
      });
      if (!(sum > 0)) { reset(); return; }
      wts = wts.map(w => w / sum);
      const ess = 1 / wts.reduce((s, w) => s + w * w, 0);
      if (ess < NP / 2) {                                  // systematic resampling, with a little jitter
        const out = [], u0 = r() / NP; let c = wts[0], i = 0;
        for (let j = 0; j < NP; j++) { const u = u0 + j / NP; while (u > c && i < NP - 1) { i++; c += wts[i]; } out.push([P[i][0] + 0.03 * gauss(r), P[i][1] + 0.03 * gauss(r)]); }
        P = out; wts = new Array(NP).fill(1 / NP);
      }
      const m = [P.reduce((s, p, i) => s + p[0] * wts[i], 0), P.reduce((s, p, i) => s + p[1] * wts[i], 0)];
      errs.push(dist(m, tru)); if (errs.length > 150) errs.shift();
      st.mean = m;
    }
    runLoop(root, d => { if (!st.play) return; st.t += d; if (st.t < dt) return; st.t = 0; step(); draw(); });
    const EB = { x: 540, y: 200, w: 200, h: 170 };
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      ctx.fillStyle = T.dark ? "rgba(255,255,255,.02)" : "rgba(15,44,76,.02)"; ctx.fillRect(sc.R.x, sc.R.y, sc.R.w, sc.R.h); ctx.strokeStyle = T.border; ctx.strokeRect(sc.R.x, sc.R.y, sc.R.w, sc.R.h);
      const wm = Math.max(...wts);
      P.forEach((p, i) => { ctx.fillStyle = T.dark ? `rgba(124,180,255,${0.25 + 0.75 * wts[i] / wm})` : `rgba(29,78,216,${0.2 + 0.8 * wts[i] / wm})`; ctx.fillRect(sc.sx(p[0]) - 1.5, sc.sy(p[1]) - 1.5, 3, 3); });
      const used = st.mode === "r2" ? A : [A[0]];
      used.forEach(a => { ctx.fillStyle = T.fg; const X = sc.sx(a[0]), Y = sc.sy(a[1]); ctx.beginPath(); ctx.moveTo(X, Y - 9); ctx.lineTo(X + 8, Y + 6); ctx.lineTo(X - 8, Y + 6); ctx.closePath(); ctx.fill(); });
      if (st.mode === "ra") { ctx.fillStyle = T.muted; ctx.font = "10px Inter, sans-serif"; ctx.textAlign = "left"; ctx.fillText("large array", sc.sx(A[0][0]) + 10, sc.sy(A[0][1]) + 4); }
      ctx.fillStyle = T.amber; ctx.beginPath(); ctx.arc(sc.sx(tru[0]), sc.sy(tru[1]), 6, 0, 7); ctx.fill();
      if (st.mean) { const X = sc.sx(st.mean[0]), Y = sc.sy(st.mean[1]); ctx.strokeStyle = T.H; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(X - 6, Y - 6); ctx.lineTo(X + 6, Y + 6); ctx.moveTo(X + 6, Y - 6); ctx.lineTo(X - 6, Y + 6); ctx.stroke(); }
      legend(ctx, T, EB.x, 40, [[T.E, "particles (shade = weight)"], [T.amber, "true position"], [T.H, "estimate (weighted mean)"]]);
      ctx.fillStyle = T.panel; ctx.fillRect(EB.x, EB.y, EB.w, EB.h);
      const em = Math.max(1, ...errs) * 1.05;
      axes(ctx, T, EB, 0, 30, 0, em, "last 30 s", "error (m)", { ylOff: 30, nx: 3, ny: 3 });
      ctx.strokeStyle = T.H; ctx.lineWidth = 1.6; ctx.beginPath(); errs.forEach((v, i) => { const X = EB.x + i / 149 * EB.w, Y = EB.y + EB.h - v / em * EB.h; i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }); ctx.stroke();
      ctx.fillStyle = T.fg; ctx.font = "12px Inter, sans-serif"; ctx.textAlign = "left"; ctx.fillText(`step ${k} (t = ${fmt(k * dt, "s")})`, EB.x, 130);
      ctx.fillText(`current error: ${fmtLen(errs[errs.length - 1] || NaN)}`, EB.x, 148);
      readout.innerHTML = st.mode === "r1" ? `One range alone only says "somewhere on this circle". Combined with known motion over time, the filter rules out the wrong parts of the ring. It is slow, and a straight-line move can leave a mirror ambiguity.` :
        st.mode === "r2" ? `Two ranges give two candidate points (mirror images across the line through the anchors). The filter keeps both until motion and the room boundary decide.` :
          `A near-field array measures range <b>and</b> angle, so a single anchor collapses the cloud to one blob within a step or two. This is the single-anchor advantage carried into tracking.`;
    }
    onTheme(draw); draw();
  }

  // ------------------------------------------------------------------ bootstrap
  const DEMOS = {
    "ranging-res": rangingRes, toa: toaDemo, tdoa: tdoaDemo, aoa: aoaDemo, rss: rssDemo, pbr: pbrDemo, dop: dopDemo, gnss: gnssDemo,
    "cs-loc": csLoc, "loc-compare": locCompare, "nf-single": nfSingle, "nf-crb": nfCrb, "nf-track": nfTrack,
    kalman: kalmanDemo, "ins-fusion": insFusion, pf: pfDemo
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
