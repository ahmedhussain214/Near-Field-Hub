/*
 * nf-img.js -- interactive demos for the Imaging category of the Near-Field Hub.
 *
 *   data-demo="img-psf"        resolution and point-spread function (bandwidth, aperture)
 *   data-demo="data-cube"      FMCW radar data cube: range, Doppler, angle
 *   data-demo="sar"            spotlight SAR: synthetic aperture and back-projection
 *   data-demo="isar"           ISAR: rotating target, range-Doppler image
 *   data-demo="img-methods"    back-projection vs far-field FFT vs omega-k
 *   data-demo="mimo-va"        MIMO virtual array and its near-field error
 *   data-demo="nf-res"         near-field imaging resolution (cross-range and depth)
 *   data-demo="angle-doppler"  Doppler across a large aperture and Doppler-diversity imaging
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

  // ================================================================== 1. resolution and the point-spread function
  // Monostatic linear aperture of length L on y = 0, centre frequency 10 GHz, bandwidth B. Image formed by back-projection:
  // I(p) = sum_n sum_t sinc(2B dR / c) exp(j 2 k dR), dR = R_n(p) - R_n(t)  (continuous band, closed form).
  function imgPsf(root) {
    const W = 760, H = 470, fc = 10e9, lam = C0 / fc, k = 2 * Math.PI / lam;
    const X0 = -1.5, X1 = 1.5, Y0 = 4.5, Y1 = 7.5;
    const st = { B: 1e9, L: 0.6, tg: [{ x: -0.55, y: 5.3 }, { x: 0.25, y: 6.35 }, { x: 0.5, y: 6.35 }], sel: 1 };
    const sB = slider("Bandwidth B", 0.05, 4, 0.05, st.B / 1e9, (v, o) => { st.B = v * 1e9; o.textContent = fmt(v) + " GHz"; go(); });
    const sL = slider("Aperture length L", 0.05, 1.5, 0.01, st.L, (v, o) => { st.L = v; o.textContent = fmtLen(v); go(); });
    sB.out.textContent = fmt(st.B / 1e9) + " GHz"; sL.out.textContent = fmtLen(st.L);
    const { canvas, ctx, readout } = setup(root, W, H, [sB.row, sL.row, el("span", { class: "nf-hint" }, ["drag the targets"])],
      "A radar aperture of length L lies 6 m below the 3 m × 3 m scene (10 GHz). Left: the image of three point targets formed by back-projection, in dB. Right: cuts through the selected target. Bandwidth sets the range resolution; aperture length sets the cross-range resolution.");
    const R = { x: 60, y: 22, w: 390, h: 390 }, BR = { x: 520, y: 40, w: 222, h: 140 }, BX = { x: 520, y: 252, w: 222, h: 140 };
    const P = pointer(canvas, W, H);
    const wx = X => X0 + (X - R.x) / R.w * (X1 - X0), wy = Y => Y1 - (Y - R.y) / R.h * (Y1 - Y0);
    const sx = x => R.x + (x - X0) / (X1 - X0) * R.w, sy = y => R.y + (Y1 - y) / (Y1 - Y0) * R.h;
    let EL = [];
    function elems() { const N = Math.max(2, Math.min(240, Math.ceil(st.L / (lam / 4)) + 1)); EL = Array.from({ length: N }, (_, i) => -st.L / 2 + st.L * i / (N - 1)); }
    function val(px, py, TR) {             // complex back-projected value at a point; TR = target ranges per element
      let re = 0, im = 0; const N = EL.length, b = 2 * st.B / C0;
      for (let n = 0; n < N; n++) {
        const dx = px - EL[n], Rp = Math.sqrt(dx * dx + py * py);
        for (let t = 0; t < TR.length; t++) { const dR = Rp - TR[t][n], a = sinc(b * dR), ph = 2 * k * dR; re += a * Math.cos(ph); im += a * Math.sin(ph); }
      }
      return Math.hypot(re, im);
    }
    let IMG = null, NX = 0, CUTR = null, CUTX = null, RES = {}, timer = 0;
    function compute(n) {
      elems();
      const TR = st.tg.map(t => EL.map(e => Math.hypot(t.x - e, t.y)));
      NX = n; IMG = new Float32Array(n * n);
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) IMG[j * n + i] = val(X0 + (i + 0.5) / n * (X1 - X0), Y1 - (j + 0.5) / n * (Y1 - Y0), TR);
      const t = st.tg[st.sel], M = 241;
      const yr = Array.from({ length: M }, (_, i) => t.y - 0.6 + 1.2 * i / (M - 1)), xr = Array.from({ length: M }, (_, i) => t.x - 0.6 + 1.2 * i / (M - 1));
      CUTR = { xs: yr, v: yr.map(y => val(t.x, y, TR)) }; CUTX = { xs: xr, v: xr.map(x => val(x, t.y, TR)) };
      RES = { r: width3(CUTR.v, yr), x: width3(CUTX.v, xr) };
    }
    function go() { compute(70); draw(); clearTimeout(timer); timer = setTimeout(() => { compute(150); draw(); }, 160); }
    let drag = null;
    canvas.style.touchAction = "none";
    canvas.addEventListener("pointerdown", ev => {
      const [X, Y] = P(ev); drag = null;
      st.tg.forEach((t, i) => { if (Math.hypot(sx(t.x) - X, sy(t.y) - Y) < 14) drag = i; });
      if (drag !== null) { st.sel = drag; canvas.setPointerCapture(ev.pointerId); }
    });
    const mv = throttled(() => { compute(70); draw(); });
    canvas.addEventListener("pointermove", ev => {
      if (drag === null) return; const [X, Y] = P(ev);
      st.tg[drag].x = Math.max(X0 + 0.1, Math.min(X1 - 0.1, wx(X))); st.tg[drag].y = Math.max(Y0 + 0.1, Math.min(Y1 - 0.1, wy(Y))); mv();
    });
    canvas.addEventListener("pointerup", () => { if (drag !== null) { drag = null; go(); } });
    function cut(B, C, label, ref) {
      const T = theme();
      ctx.fillStyle = T.panel; ctx.fillRect(B.x, B.y, B.w, B.h);
      const xs = C.xs, x0 = xs[0], x1 = xs[xs.length - 1], mx = Math.max(...C.v);
      axes(ctx, T, B, (x0 - ref) * 100, (x1 - ref) * 100, -30, 0, label, "dB", { ylOff: 30 });
      ctx.strokeStyle = T.amber; ctx.setLineDash([4, 3]); const y3 = B.y + 3 / 30 * B.h; ctx.beginPath(); ctx.moveTo(B.x, y3); ctx.lineTo(B.x + B.w, y3); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = T.E; ctx.lineWidth = 2; ctx.beginPath();
      C.v.forEach((v, i) => { const X = B.x + i / (C.v.length - 1) * B.w, db = Math.max(-30, 20 * Math.log10(v / mx + 1e-12)), Y = B.y - db / 30 * B.h; i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); });
      ctx.stroke();
    }
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      heat(ctx, IMG, NX, NX, R, -35);
      axes(ctx, T, R, X0, X1, Y0, Y1, "cross-range x (m)", "range y (m)", { ylOff: 34 });
      st.tg.forEach((t, i) => { ctx.strokeStyle = i === st.sel ? "#fff" : "rgba(255,255,255,.55)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(sx(t.x), sy(t.y), 9, 0, 2 * Math.PI); ctx.stroke(); });
      colorbar(ctx, T, BX.x + BX.w - 110, H - 16, 110, -35);
      const t = st.tg[st.sel];
      title(ctx, T, "Range cut through the selected target", BR.x - 30, BR.y - 14);
      cut(BR, CUTR, "range offset (cm)", t.y);
      title(ctx, T, "Cross-range cut", BX.x - 30, BX.y - 14);
      cut(BX, CUTX, "cross-range offset (cm)", t.x);
      const R0 = Math.hypot(t.x, t.y);
      readout.innerHTML = `Range resolution: theory c/2B = <b>${fmtLen(C0 / (2 * st.B))}</b>, measured <b>${fmtLen(RES.r)}</b> &nbsp;·&nbsp; ` +
        `cross-range resolution: theory λR/(2L) = <b>${fmtLen(lam * R0 / (2 * st.L))}</b>, measured <b>${fmtLen(RES.x)}</b> ` +
        `<span style="opacity:.7">(−3 dB widths; λ = 3 cm, R = ${fmt(R0)} m, ${EL.length} aperture positions)</span>`;
    }
    onTheme(draw); go();
  }

  // ================================================================== 2. the radar data cube (FMCW, 77 GHz)
  function dataCube(root) {
    const W = 760, H = 450, NS = 64, NC = 64, NA = 8, NAF = 64;
    const dR = 0.5, dV = 0.25, VMAX = NC / 2 * dV;           // range bin 0.5 m (B = 300 MHz), velocity bin 0.25 m/s
    const st = { view: "rd", sel: 0, tg: [{ r: 8, v: 3, a: -20 }, { r: 18.5, v: -4.5, a: 15 }, { r: 25, v: 0, a: 40 }] };
    const vw = selectCtrl("View", [["rd", "Range–Doppler"], ["ra", "Range–angle"], ["raw", "Raw samples (one antenna)"]], v => { st.view = v; draw(); });
    const ts = selectCtrl("Edit target", [["0", "Target 1"], ["1", "Target 2"], ["2", "Target 3"]], v => { st.sel = +v; syncSliders(); });
    const sr = slider("Range", 1, 30, 0.1, 8, v => { st.tg[st.sel].r = v; upd(); });
    const sv = slider("Velocity", -7.5, 7.5, 0.05, 3, v => { st.tg[st.sel].v = v; upd(); });
    const sa = slider("Angle", -60, 60, 1, -20, v => { st.tg[st.sel].a = v; upd(); });
    function syncSliders() { const t = st.tg[st.sel]; sr.inp.value = t.r; sv.inp.value = t.v; sa.inp.value = t.a; labels(); }
    function labels() { const t = st.tg[st.sel]; sr.out.textContent = fmt(t.r, "m"); sv.out.textContent = fmt(t.v, "m/s"); sa.out.textContent = t.a + "°"; }
    const { ctx, readout } = setup(root, W, H, [vw.row, ts.row, sr.row, sv.row, sa.row],
      "A 77 GHz FMCW radar with 8 receive antennas sends 64 chirps of 64 samples each. Left: the data cube and the axis each FFT acts on. Right: the selected slice after processing (in dB), or the raw beat signal of one antenna.");
    const CUBE = { re: new Float32Array(NS * NC * NA), im: new Float32Array(NS * NC * NA) };
    let RD = null, RA = null, RAW = null;
    function simulate() {
      const re = CUBE.re, im = CUBE.im; re.fill(0); im.fill(0);
      let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      for (let s = 0; s < NS; s++) for (let c = 0; c < NC; c++) for (let a = 0; a < NA; a++) {
        let r = 0, i = 0;
        for (const t of st.tg) {
          const phase = 2 * Math.PI * ((t.r / dR) * s / NS + (t.v / dV) * c / NC + 0.5 * a * Math.sin(t.a * Math.PI / 180));
          r += Math.cos(phase); i += Math.sin(phase);
        }
        const g = Math.sqrt(-2 * Math.log(rnd() + 1e-12)), th = 2 * Math.PI * rnd();
        const idx = (s * NC + c) * NA + a; re[idx] = r + 0.6 * g * Math.cos(th); im[idx] = i + 0.6 * g * Math.sin(th);
      }
      RAW = new Float32Array(NS * NC);                       // rows: chirps (top = last), cols: fast-time samples
      for (let c = 0; c < NC; c++) for (let s = 0; s < NS; s++) RAW[(NC - 1 - c) * NS + s] = re[(s * NC + c) * NA];
      // range FFT (fast time) then Doppler FFT (slow time) per antenna
      const X = { re: new Float32Array(NS * NC * NA), im: new Float32Array(NS * NC * NA) };
      const br = new Float64Array(NS), bi = new Float64Array(NS);
      for (let c = 0; c < NC; c++) for (let a = 0; a < NA; a++) {
        for (let s = 0; s < NS; s++) { const w = hann(s, NS), idx = (s * NC + c) * NA + a; br[s] = re[idx] * w; bi[s] = im[idx] * w; }
        fft(br, bi, false);
        for (let s = 0; s < NS; s++) { const idx = (s * NC + c) * NA + a; X.re[idx] = br[s]; X.im[idx] = bi[s]; }
      }
      const cr = new Float64Array(NC), ci = new Float64Array(NC);
      for (let s = 0; s < NS; s++) for (let a = 0; a < NA; a++) {
        for (let c = 0; c < NC; c++) { const w = hann(c, NC), idx = (s * NC + c) * NA + a; cr[c] = X.re[idx] * w; ci[c] = X.im[idx] * w; }
        fft(cr, ci, false);
        for (let c = 0; c < NC; c++) { const cc = (c + NC / 2) % NC, idx = (s * NC + cc) * NA + a; X.re[idx] = cr[c]; X.im[idx] = ci[c]; }
      }
      // Range-Doppler: non-coherent sum over antennas; rows = Doppler (top = +v), cols = range
      RD = new Float32Array(NC * NS);
      for (let s = 0; s < NS; s++) for (let c = 0; c < NC; c++) {
        let p = 0; for (let a = 0; a < NA; a++) { const idx = (s * NC + c) * NA + a; p += X.re[idx] ** 2 + X.im[idx] ** 2; }
        RD[(NC - 1 - c) * NS + s] = Math.sqrt(p);
      }
      // Range-angle: angle FFT (zero-padded) per range-Doppler cell, then sum power over Doppler; rows = range (top = far), cols = sin(angle)
      RA = new Float32Array(NS * NAF);
      const ar = new Float64Array(NAF), ai = new Float64Array(NAF);
      for (let s = 0; s < NS; s++) for (let c = 0; c < NC; c++) {
        ar.fill(0); ai.fill(0);
        for (let a = 0; a < NA; a++) { const idx = (s * NC + c) * NA + a; ar[a] = X.re[idx]; ai[a] = X.im[idx]; }
        fft(ar, ai, false);
        for (let m = 0; m < NAF; m++) { const mm = (m + NAF / 2) % NAF; RA[(NS - 1 - s) * NAF + m] += ar[mm] ** 2 + ai[mm] ** 2; }
      }
      for (let i = 0; i < RA.length; i++) RA[i] = Math.sqrt(RA[i]);
    }
    const upd = throttled(() => { labels(); simulate(); draw(); });
    const MR = { x: 440, y: 34, w: 290, h: 330 };
    function drawCube(T) {
      // oblique projection of a box: fast time along x, slow time along depth, antennas along y
      const o = { x: 70, y: 320 }, ex = [220, 0], ey = [0, -150], ez = [95, -80];
      const P = (a, b, c) => [o.x + a * ex[0] + b * ez[0] + c * ey[0], o.y + a * ex[1] + b * ez[1] + c * ey[1]];
      const face = (pts, fill) => { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = T.line; ctx.lineWidth = 1; ctx.stroke(); };
      const hl = T.dark ? "rgba(61,214,198,.28)" : "rgba(15,157,148,.20)", base = T.dark ? "rgba(124,180,255,.10)" : "rgba(29,78,216,.06)";
      face([P(0, 0, 0), P(1, 0, 0), P(1, 1, 0), P(0, 1, 0)], st.view === "rd" ? hl : base);         // bottom: fast x slow
      face([P(0, 0, 0), P(1, 0, 0), P(1, 0, 1), P(0, 0, 1)], st.view === "ra" ? hl : base);         // front: fast x antennas
      face([P(1, 0, 0), P(1, 1, 0), P(1, 1, 1), P(1, 0, 1)], base);
      face([P(0, 0, 1), P(1, 0, 1), P(1, 1, 1), P(0, 1, 1)], base);
      // grid hints
      ctx.strokeStyle = T.grid;
      for (let i = 1; i < 8; i++) { const a = P(i / 8, 0, 0), b = P(i / 8, 0, 1); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
      for (let i = 1; i < 8; i++) { const a = P(0, 0, i / 8), b = P(1, 0, i / 8); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
      if (st.view === "raw") { face([P(0, 0, 0), P(1, 0, 0), P(1, 1, 0), P(0, 1, 0)], hl); }
      ctx.fillStyle = T.fg; ctx.font = "600 11px Inter, sans-serif"; ctx.textAlign = "center";
      let p = P(0.5, 0, 0); ctx.fillText("fast time (samples in a chirp)", p[0], p[1] + 18);
      ctx.font = "10.5px Inter, sans-serif"; ctx.fillStyle = T.acc; ctx.fillText("FFT → range", p[0], p[1] + 32);
      p = P(1, 0.5, 0); ctx.save(); ctx.translate(p[0] + 24, p[1] + 10); ctx.rotate(-0.7); ctx.fillStyle = T.fg; ctx.font = "600 11px Inter, sans-serif";
      ctx.fillText("slow time (chirps)", 0, 0); ctx.fillStyle = T.acc; ctx.font = "10.5px Inter, sans-serif"; ctx.fillText("FFT → Doppler (velocity)", 0, 14); ctx.restore();
      p = P(0, 0, 0.5); ctx.save(); ctx.translate(p[0] - 16, p[1]); ctx.rotate(-Math.PI / 2); ctx.fillStyle = T.fg; ctx.font = "600 11px Inter, sans-serif";
      ctx.fillText("antennas (channels)", 0, 0); ctx.fillStyle = T.acc; ctx.font = "10.5px Inter, sans-serif"; ctx.fillText("FFT → angle", 0, -14); ctx.restore();
      title(ctx, T, "Data cube: " + NS + " × " + NC + " × " + NA + " complex samples", 20, 24);
    }
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      drawCube(T);
      if (st.view === "rd") {
        heat(ctx, RD, NS, NC, MR, -40);
        axes(ctx, T, MR, 0, NS * dR, -VMAX, VMAX, "range (m)", "velocity (m/s)", { ylOff: 30 });
        title(ctx, T, "Range–Doppler map (summed over antennas)", MR.x - 30, MR.y - 12);
        st.tg.forEach((t, i) => { ctx.strokeStyle = "rgba(255,255,255,.7)"; ctx.beginPath(); ctx.arc(MR.x + t.r / (NS * dR) * MR.w, MR.y + (VMAX - t.v) / (2 * VMAX) * MR.h, 8, 0, 7); ctx.stroke(); ctx.fillStyle = "#fff"; ctx.font = "10px Inter"; ctx.fillText(String(i + 1), MR.x + t.r / (NS * dR) * MR.w + 13, MR.y + (VMAX - t.v) / (2 * VMAX) * MR.h - 6); });
      } else if (st.view === "ra") {
        heat(ctx, RA, NAF, NS, MR, -40);
        axes(ctx, T, MR, -1, 1, 0, NS * dR, "sin(angle)", "range (m)", { ylOff: 30 });
        title(ctx, T, "Range–angle map (summed over Doppler)", MR.x - 30, MR.y - 12);
      } else {
        heatSigned(ctx, RAW, NS, NC, MR, T);
        axes(ctx, T, MR, 0, NS, 0, NC, "fast-time sample", "chirp number", { ylOff: 30 });
        title(ctx, T, "Raw beat signal, antenna 1 (real part)", MR.x - 30, MR.y - 12);
      }
      readout.innerHTML = `Resolution: range <b>${fmtLen(dR)}</b> (B = 300 MHz) · velocity <b>${fmt(dV, "m/s")}</b> (64 chirps) · angle about <b>${fmt(2 / NA * 180 / Math.PI, "°")}</b> at broadside (8 antennas, λ/2). ` +
        `Each axis of the cube becomes one physical dimension after an FFT; an image is a 2D slice, such as range × angle.`;
    }
    labels(); simulate(); onTheme(draw); draw();
  }

  // ================================================================== 3. spotlight SAR
  // Platform flies along x at y = 0 and looks at a scene centred at (0, R0). Pulses every 0.5 m; the beam stays on the scene
  // (spotlight mode). Each pulse is range-compressed (sinc of width c/2B) and back-projected into the image.
  function sar(root) {
    const W = 760, H = 480, fc = 3e9, lam = C0 / fc, k = 2 * Math.PI / lam, B = 1e9, R0 = 150, du = 0.5, D = 1.0;
    const tg = [[0, 0], [2.5, 2], [-3, 1.0], [-3, 1.3], [-1.5, 3.2], [1.6, -2.6], [1.9, -2.6], [-2.2, -2.8], [3.4, -0.4]];
    const st = { L: 120, u: 0, idx: 0, play: true, NP: 0 };
    const sL = slider("Synthetic aperture length", 10, 150, 1, st.L, (v, o) => { st.L = v; o.textContent = fmt(v, "m"); restart(); });
    sL.out.textContent = fmt(st.L, "m");
    const bR = button("↻ Fly again", () => restart());
    const { ctx, readout } = setup(root, W, H, [sL.row, bR],
      "Top left: the radar platform flies past the scene (not to scale) while its beam stays on it. Bottom left: the range-compressed echoes, one row per pulse; each point target traces a hyperbola (range migration). Right: the image, built up pulse by pulse by back-projection. S-band (λ = 10 cm), 1 GHz bandwidth, scene 150 m away.");
    const NI = 110, IX = 5, IR = new Float32Array(NI * NI), II = new Float32Array(NI * NI), MAG = new Float32Array(NI * NI);
    const NB = 200, RB0 = R0 - 7, RB1 = R0 + 21, MAXP = 301;
    let DATA = new Float32Array(MAXP * NB), PX = [], PY = [];
    for (let j = 0; j < NI; j++) for (let i = 0; i < NI; i++) { PX.push(-IX + (i + 0.5) / NI * 2 * IX); PY.push(IX - (j + 0.5) / NI * 2 * IX); }
    function restart() { st.NP = Math.round(st.L / du) + 1; st.idx = 0; IR.fill(0); II.fill(0); DATA = new Float32Array(Math.max(st.NP, 2) * NB); st.play = true; }
    function pulse(p) {
      const u = -st.L / 2 + p * du, b = 2 * B / C0;
      const TR = tg.map(t => Math.hypot(t[0] - u, R0 + t[1]));
      for (let m = 0; m < NB; m++) { const r = RB0 + (m + 0.5) / NB * (RB1 - RB0); let a = 0; for (const R of TR) a += sinc(b * (r - R)); DATA[p * NB + m] = Math.abs(a); }
      for (let q = 0; q < NI * NI; q++) {
        const Rp = Math.hypot(PX[q] - u, R0 + PY[q]);
        let re = 0, im = 0;
        for (const R of TR) { const dR = Rp - R; if (Math.abs(dR) > 4) continue; const a = sinc(b * dR), ph = 2 * k * dR; re += a * Math.cos(ph); im += a * Math.sin(ph); }
        IR[q] += re; II[q] += im;
      }
      st.u = u;
    }
    restart();
    runLoop(root, dt => {
      if (st.play && st.idx < st.NP) {
        const per = Math.max(1, Math.ceil(st.NP / 240));
        for (let i = 0; i < per && st.idx < st.NP; i++) pulse(st.idx++);
        if (st.idx >= st.NP) st.play = false;
        draw();
      } else if (!draw._done) { draw(); draw._done = true; }
      if (st.play) draw._done = false;
    });
    onTheme(() => { draw._done = false; });
    const G = { x: 20, y: 34, w: 350, h: 150 }, DR = { x: 56, y: 236, w: 314, h: 196 }, IMR = { x: 432, y: 34, w: 300, h: 300 };
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      // geometry
      title(ctx, T, "Geometry (not to scale)", G.x, G.y - 14);
      const ux = u => G.x + 20 + (u + 75) / 150 * (G.w - 40), fy = G.y + 18, sc = { x: G.x + G.w / 2, y: G.y + G.h - 22 };
      ctx.strokeStyle = T.line; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(G.x + 8, fy); ctx.lineTo(G.x + G.w - 8, fy); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = T.acc; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(ux(-st.L / 2), fy); ctx.lineTo(ux(st.u), fy); ctx.stroke(); ctx.lineWidth = 1;
      ctx.fillStyle = T.acc; ctx.font = "10px Inter, sans-serif"; ctx.textAlign = "left"; ctx.fillText("synthetic aperture so far", ux(-st.L / 2), fy - 7);
      const px = ux(st.u);
      ctx.fillStyle = T.dark ? "rgba(255,179,71,.18)" : "rgba(224,123,0,.14)";
      ctx.beginPath(); ctx.moveTo(px, fy); ctx.lineTo(sc.x - 34, sc.y + 12); ctx.lineTo(sc.x + 34, sc.y + 12); ctx.closePath(); ctx.fill();
      ctx.fillStyle = T.fg; ctx.beginPath(); ctx.moveTo(px - 9, fy - 4); ctx.lineTo(px + 9, fy); ctx.lineTo(px - 9, fy + 4); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = T.fg; ctx.strokeRect(sc.x - 20, sc.y - 10, 40, 20);
      ctx.fillStyle = T.muted; ctx.textAlign = "center"; ctx.fillText("scene, R₀ = 150 m", sc.x, sc.y + 26);
      // data
      title(ctx, T, "Range-compressed echoes", DR.x - 36, DR.y - 14);
      const rows = Math.max(st.NP, 2);
      heat(ctx, DATA, NB, rows, DR, -30, tg.length * 0.6);
      axes(ctx, T, DR, RB0 - R0, RB1 - R0, -st.L / 2, st.L / 2, "range − R₀ (m)", "platform position (m)", { ylOff: 34 });
      // image
      for (let q = 0; q < NI * NI; q++) MAG[q] = Math.hypot(IR[q], II[q]);
      title(ctx, T, "Back-projected image", IMR.x - 30, IMR.y - 14);
      heat(ctx, MAG, NI, NI, IMR, -30);
      axes(ctx, T, IMR, -IX, IX, -IX, IX, "along-track (cross-range) x (m)", "range offset (m)", { ylOff: 30 });
      colorbar(ctx, T, IMR.x + IMR.w - 110, IMR.y + IMR.h + 50, 110, -30);
      const Lnow = Math.max(du, (st.idx - 1) * du);
      readout.innerHTML = `Synthetic aperture so far <b>${fmt(Lnow, "m")}</b> of ${fmt(st.L, "m")} · cross-range resolution λR₀/(2L) = <b>${fmtLen(lam * R0 / (2 * Lnow))}</b> ` +
        `· range resolution c/2B = <b>${fmtLen(C0 / (2 * B))}</b>. ` +
        `<br>For comparison, the real 1 m antenna alone would resolve only λR₀/D = <b>${fmt(lam * R0 / D, "m")}</b> in cross-range. ` +
        `Range migration across the aperture: <b>${fmt(Math.hypot(st.L / 2, R0) - R0, "m")}</b> (≫ ${fmtLen(C0 / (2 * B))} range bin, so it must be compensated, as back-projection does).`;
    }
  }

  // ================================================================== 4. ISAR
  // A rotating target (yaw) seen by a fixed radar. Data s(f, theta) = sum exp(-j 4 pi f r / c), r = y cos(theta) - x sin(theta).
  // The range-Doppler image is a 2D FFT: frequency -> range, aspect angle (slow time) -> Doppler = cross-range.
  function isar(root) {
    const W = 760, H = 450, fc = 10e9, lam = C0 / fc, NF = 256, NP = 256, NFFT = 256;
    const tg = [];
    for (let y = -6.5; y <= 7.6; y += 1.4) tg.push([0, y]);                       // fuselage
    for (let x = -7; x <= 7.01; x += 1.75) if (Math.abs(x) > 0.5) tg.push([x, 0.6 - Math.abs(x) * 0.25]); // swept wings
    for (const x of [-2.6, -1.3, 1.3, 2.6]) tg.push([x, -6.3]);                    // tailplane
    tg.push([0, 8.3]);                                                              // nose
    const st = { B: 0.3e9, dth: 3, t: 0 };
    const sB = slider("Bandwidth B", 0.1, 1.5, 0.05, st.B / 1e9, (v, o) => { st.B = v * 1e9; o.textContent = fmt(v) + " GHz"; go(); });
    const sT = slider("Rotation during CPI Δθ", 0.3, 10, 0.1, st.dth, (v, o) => { st.dth = v; o.textContent = fmt(v) + "°"; go(); });
    sB.out.textContent = fmt(st.B / 1e9) + " GHz"; sT.out.textContent = fmt(st.dth) + "°";
    const { ctx, readout } = setup(root, W, H, [sB.row, sT.row],
      "Left: the target yaws slowly while the radar (below) watches. Colours show each scatterer's radial velocity: red approaching, blue receding. It grows with distance from the rotation centre, so Doppler measures cross-range. Right: the ISAR image from a 2D FFT of the echoes (10 GHz, 256 frequencies × 256 pulses).");
    const IMG = new Float32Array(200 * 200);
    const go = throttled(compute);
    function compute() {
      const re = new Float64Array(NFFT * NFFT), im = new Float64Array(NFFT * NFFT);   // index [p * NFFT + i]
      const dth = st.dth * Math.PI / 180, df = st.B / NF;
      const rr = new Float64Array(NFFT), ri = new Float64Array(NFFT);
      for (let p = 0; p < NP; p++) {
        const th = -dth / 2 + dth * (p + 0.5) / NP, c = Math.cos(th), s = Math.sin(th), wp = hann(p, NP);
        rr.fill(0); ri.fill(0);
        for (let i = 0; i < NF; i++) {
          const f = fc - st.B / 2 + i * df, w = wp * hann(i, NF); let a = 0, b = 0;
          for (const [x, y] of tg) { const r = y * c - x * s, ph = -4 * Math.PI * f * r / C0; a += Math.cos(ph); b += Math.sin(ph); }
          rr[i] = a * w; ri[i] = b * w;
        }
        fft(rr, ri, true);                                                      // frequency -> range
        for (let m = 0; m < NFFT; m++) { re[p * NFFT + m] = rr[m]; im[p * NFFT + m] = ri[m]; }
      }
      const cr = new Float64Array(NFFT), ci = new Float64Array(NFFT);
      const MAGF = new Float32Array(NFFT * NFFT);
      for (let m = 0; m < NFFT; m++) {
        cr.fill(0); ci.fill(0);
        for (let p = 0; p < NP; p++) { cr[p] = re[p * NFFT + m]; ci[p] = im[p * NFFT + m]; }
        fft(cr, ci, false);                                                     // slow time -> Doppler (cross-range)
        for (let q = 0; q < NFFT; q++) MAGF[q * NFFT + m] = Math.hypot(cr[q], ci[q]);
      }
      // resample onto a fixed ±10 m window (bins wrap, as real FFT images do)
      const binR = C0 / (2 * NFFT * df), binX = lam * NP / (2 * NFFT * dth);
      for (let j = 0; j < 200; j++) for (let i = 0; i < 200; i++) {
        const x = -10 + (i + 0.5) / 10, y = 10 - (j + 0.5) / 10;
        const fm = y / binR, fq = x / binX;
        const m0 = Math.floor(fm), q0 = Math.floor(fq), a = fm - m0, b = fq - q0;
        const g = (m, q) => MAGF[(((q % NFFT) + NFFT) % NFFT) * NFFT + (((m % NFFT) + NFFT) % NFFT)];
        IMG[j * 200 + i] = (1 - a) * (1 - b) * g(m0, q0) + a * (1 - b) * g(m0 + 1, q0) + (1 - a) * b * g(m0, q0 + 1) + a * b * g(m0 + 1, q0 + 1);
      }
      st.binR = binR; st.binX = binX;
    }
    compute();
    const GL = { x: 20, y: 30, w: 340, h: 360 }, IMR = { x: 432, y: 30, w: 300, h: 300 };
    runLoop(root, dt => { st.t += dt; draw(); });
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      title(ctx, T, "Target seen from above (rotation exaggerated ×4)", GL.x, GL.y - 12);
      const cx = GL.x + GL.w / 2, cy = GL.y + GL.h / 2 - 10, sc = 15;
      const th = Math.sin(st.t * 0.9) * st.dth / 2 * Math.PI / 180 * 4, om = Math.cos(st.t * 0.9);
      ctx.strokeStyle = T.grid; ctx.beginPath(); ctx.arc(cx, cy, 9 * sc, 0, 7); ctx.stroke();
      // radar and line of sight
      ctx.strokeStyle = T.line; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(cx, GL.y + GL.h - 8); ctx.lineTo(cx, cy); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = T.fg; ctx.beginPath(); ctx.moveTo(cx - 10, GL.y + GL.h); ctx.lineTo(cx + 10, GL.y + GL.h); ctx.lineTo(cx, GL.y + GL.h - 14); ctx.closePath(); ctx.fill();
      ctx.font = "10px Inter, sans-serif"; ctx.textAlign = "left"; ctx.fillText("radar", cx + 14, GL.y + GL.h - 3);
      for (const [x, y] of tg) {
        const X = x * Math.cos(th) - y * Math.sin(th), Y = x * Math.sin(th) + y * Math.cos(th);
        const vr = -x * om;                                     // radial velocity is proportional to cross-range (sign: toward radar)
        const a = Math.min(1, Math.abs(vr) / 7);
        ctx.fillStyle = vr > 0 ? `rgba(214,51,108,${0.35 + 0.65 * a})` : `rgba(29,120,216,${0.35 + 0.65 * a})`;
        if (Math.abs(vr) < 0.3) ctx.fillStyle = T.fg;
        ctx.beginPath(); ctx.arc(cx + X * sc, cy - Y * sc, 4, 0, 7); ctx.fill();
      }
      ctx.fillStyle = T.muted; ctx.textAlign = "center"; ctx.fillText("rotation centre", cx, cy + 9 * sc + 14);
      // image
      title(ctx, T, "ISAR image: range × Doppler", IMR.x - 30, IMR.y - 12);
      heat(ctx, IMG, 200, 200, IMR, -30);
      axes(ctx, T, IMR, -10, 10, -10, 10, "cross-range (m)   ∝ Doppler", "range (m)", { ylOff: 30 });
      colorbar(ctx, T, IMR.x + IMR.w - 110, IMR.y + IMR.h + 52, 110, -30);
      const dr = C0 / (2 * st.B), dx = lam / (2 * st.dth * Math.PI / 180), mig = 7 * st.dth * Math.PI / 180;
      readout.innerHTML = `Range resolution c/2B = <b>${fmtLen(dr)}</b> · cross-range resolution λ/(2Δθ) = <b>${fmtLen(dx)}</b> · ` +
        `a wing tip 7 m from the centre moves through <b>${fmtLen(mig)}</b> of range during the CPI` +
        (mig > dr ? ` <span style="color:${T.H}"><b>(more than a range cell: outer scatterers smear. A plain 2D FFT is no longer enough; polar-format or back-projection is needed)</b></span>` : " (well within a range cell, so the plain 2D FFT focuses)") + ".";
    }
  }

  // ================================================================== 5. image formation: back-projection, far-field FFT, omega-k
  function imgMethods(root) {
    const W = 760, H = 340, K = 128, F0 = 8e9, F1 = 12e9, df = (F1 - F0) / (K - 1), fcen = (F0 + F1) / 2;
    const d = C0 / F1 / 4;                                                  // lambda_min / 4 element spacing
    const k0 = 2 * Math.PI * F0 / C0, kc = 2 * Math.PI * fcen / C0, dk = 2 * Math.PI * df / C0, kmin = k0, kmax = 2 * Math.PI * F1 / C0;
    const rel = [[0, 0], [0.15, 0.1], [-0.2, -0.15], [-0.05, 0.22], [0.25, -0.2]];
    const st = { r0: 1.5, N: 128 };
    const sR = slider("Scene distance", 0.5, 4.2, 0.05, st.r0, (v, o) => { st.r0 = v; o.textContent = fmt(v, "m"); go(); });
    sR.out.textContent = fmt(st.r0, "m");
    const sa = selectCtrl("Aperture", [["128", "0.79 m (128 elements)"], ["32", "0.19 m (32 elements)"]], v => { st.N = +v; go(); });
    const { ctx, readout } = setup(root, W, H, [sR.row, sa.row],
      "The same raw data (8–12 GHz, linear array with λ/4 spacing, five point targets) imaged three ways, in dB over the same 0.8 m × 0.8 m window. Back-projection and ω-k use the exact spherical wavefront; the far-field FFT assumes plane waves and blurs at short range.");
    const NP = 100, I1 = new Float32Array(NP * NP), I2 = new Float32Array(NP * NP), I3 = new Float32Array(NP * NP);
    const go = throttled(compute);
    const times = [0, 0, 0];
    function compute() {
      const N = st.N, xs = Array.from({ length: N }, (_, n) => (n - (N - 1) / 2) * d);
      const tg = rel.map(([x, y]) => [x, st.r0 + y]);
      // raw data s[n][k]
      const sr = new Float64Array(N * K), si = new Float64Array(N * K);
      for (let n = 0; n < N; n++) for (let q = 0; q < K; q++) {
        const kk = k0 + q * dk; let a = 0, b = 0;
        for (const [x, y] of tg) { const R = Math.hypot(x - xs[n], y), ph = -2 * kk * R; a += Math.cos(ph); b += Math.sin(ph); }
        sr[n * K + q] = a; si[n * K + q] = b;
      }
      const px = i => -0.4 + (i + 0.5) / NP * 0.8, py = j => st.r0 + 0.4 - (j + 0.5) / NP * 0.8;
      // ---- range profiles (shared by back-projection and the far-field FFT)
      let t0 = performance.now();
      const NR = 1024, dRb = C0 / (2 * df * NR), PR = new Float64Array(N * NR), PI = new Float64Array(N * NR);
      const br = new Float64Array(NR), bi = new Float64Array(NR);
      for (let n = 0; n < N; n++) {
        br.fill(0); bi.fill(0);
        for (let q = 0; q < K; q++) { const w = hann(q, K); br[q] = sr[n * K + q] * w; bi[q] = si[n * K + q] * w; }
        fft(br, bi, true);
        for (let m = 0; m < NR; m++) { PR[n * NR + m] = br[m]; PI[n * NR + m] = bi[m]; }
      }
      const tProf = performance.now() - t0;
      // ---- 1. back-projection
      t0 = performance.now();
      for (let j = 0; j < NP; j++) for (let i = 0; i < NP; i++) {
        const x = px(i), y = py(j); let re = 0, im = 0;
        for (let n = 0; n < N; n++) {
          const R = Math.hypot(x - xs[n], y), f = R / dRb, m = Math.floor(f), a = f - m;
          if (m < 0 || m >= NR - 1) continue;
          const o = n * NR + m, vr = PR[o] * (1 - a) + PR[o + 1] * a, vi = PI[o] * (1 - a) + PI[o + 1] * a, ph = 2 * k0 * R, c = Math.cos(ph), s = Math.sin(ph);
          re += vr * c - vi * s; im += vr * s + vi * c;
        }
        I1[j * NP + i] = Math.hypot(re, im);
      }
      times[0] = performance.now() - t0 + tProf;
      // ---- 2. far-field FFT: range profiles, then an FFT across the array per range bin (plane-wave steering), then polar -> Cartesian
      t0 = performance.now();
      const NA = 512, mLo = Math.max(0, Math.floor((st.r0 - 0.45) / dRb)), mHi = Math.min(NR - 2, Math.ceil(Math.hypot(0.45, st.r0 + 0.45) / dRb) + 1);
      const AF = new Float32Array((mHi - mLo + 1) * NA), ar = new Float64Array(NA), ai = new Float64Array(NA);
      for (let m = mLo; m <= mHi; m++) {
        ar.fill(0); ai.fill(0);
        for (let n = 0; n < N; n++) { ar[n] = PR[n * NR + m]; ai[n] = PI[n * NR + m]; }
        fft(ar, ai, false);
        for (let q = 0; q < NA; q++) AF[(m - mLo) * NA + q] = Math.hypot(ar[q], ai[q]);
      }
      for (let j = 0; j < NP; j++) for (let i = 0; i < NP; i++) {
        const x = px(i), y = py(j), R = Math.hypot(x, y), s = x / R;
        // phase across elements is exp(+j 2 kc x_n sin(theta)); the forward FFT peaks at bin q = 2 kc d sin(theta) NA / (2 pi)
        let fq = s * 2 * kc * d * NA / (2 * Math.PI); fq = ((fq % NA) + NA) % NA;
        const fm = R / dRb - mLo, m0 = Math.floor(fm), a = fm - m0, q0 = Math.floor(fq), b = fq - q0;
        if (m0 < 0 || m0 >= mHi - mLo) { I2[j * NP + i] = 0; continue; }
        const g = (m, q) => AF[m * NA + (q % NA)];
        I2[j * NP + i] = (1 - a) * (1 - b) * g(m0, q0) + a * (1 - b) * g(m0 + 1, q0) + (1 - a) * b * g(m0, q0 + 1) + a * b * g(m0 + 1, q0 + 1);
      }
      times[1] = performance.now() - t0 + tProf;
      // ---- 3. omega-k (range migration): spatial FFT, Stolt interpolation k -> ky, 2D inverse FFT
      t0 = performance.now();
      const NX = 256, NKY = 512, NYF = 1024, dky = 2 * kmax / NKY;
      const Sr = new Float64Array(NX * K), Si = new Float64Array(NX * K), xr = new Float64Array(NX), xi = new Float64Array(NX);
      for (let q = 0; q < K; q++) {
        xr.fill(0); xi.fill(0); const w = hann(q, K);
        for (let n = 0; n < N; n++) { const wn = hann(n, N) * w; xr[n] = sr[n * K + q] * wn; xi[n] = si[n * K + q] * wn; }
        fft(xr, xi, false);
        for (let m = 0; m < NX; m++) { Sr[m * K + q] = xr[m]; Si[m * K + q] = xi[m]; }
      }
      const Gr = new Float64Array(NX * NYF), Gi = new Float64Array(NX * NYF);
      for (let m = 0; m < NX; m++) {
        const kx = 2 * Math.PI * (m < NX / 2 ? m : m - NX) / (NX * d);
        for (let q = 0; q < NKY; q++) {
          const ky = q * dky, kk = Math.sqrt(kx * kx + ky * ky) / 2;
          if (kk < kmin || kk > kmax) continue;
          const f = (kk - kmin) / dk, i0 = Math.min(K - 2, Math.floor(f)), a = f - i0;
          Gr[m * NYF + q] = Sr[m * K + i0] * (1 - a) + Sr[m * K + i0 + 1] * a;
          Gi[m * NYF + q] = Si[m * K + i0] * (1 - a) + Si[m * K + i0 + 1] * a;
        }
      }
      const yr = new Float64Array(NYF), yi = new Float64Array(NYF);
      for (let m = 0; m < NX; m++) {
        for (let q = 0; q < NYF; q++) { yr[q] = Gr[m * NYF + q]; yi[q] = Gi[m * NYF + q]; }
        fft(yr, yi, true);
        for (let q = 0; q < NYF; q++) { Gr[m * NYF + q] = yr[q]; Gi[m * NYF + q] = yi[q]; }
      }
      const IW = new Float32Array(NX * NYF);
      for (let q = 0; q < NYF; q++) {
        xr.fill(0); xi.fill(0);
        for (let m = 0; m < NX; m++) { xr[m] = Gr[m * NYF + q]; xi[m] = Gi[m * NYF + q]; }
        fft(xr, xi, true);
        for (let m = 0; m < NX; m++) IW[m * NYF + q] = Math.hypot(xr[m], xi[m]);
      }
      const Yp = 2 * Math.PI / dky, dyb = Yp / NYF, x0 = xs[0];
      for (let j = 0; j < NP; j++) for (let i = 0; i < NP; i++) {
        let fx = (px(i) - x0) / d; fx = ((fx % NX) + NX) % NX;
        const fy = py(j) / dyb, m0 = Math.floor(fx), a = fx - m0, q0 = Math.floor(fy), b = fy - q0;
        const g = (m, q) => IW[(m % NX) * NYF + (q % NYF)];
        I3[j * NP + i] = (1 - a) * (1 - b) * g(m0, q0) + a * (1 - b) * g(m0 + 1, q0) + (1 - a) * b * g(m0, q0 + 1) + a * b * g(m0 + 1, q0 + 1);
      }
      times[2] = performance.now() - t0;
      draw();
    }
    const RS = [{ x: 46, y: 40, w: 210, h: 210 }, { x: 296, y: 40, w: 210, h: 210 }, { x: 546, y: 40, w: 210, h: 210 }];
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      const names = ["Back-projection (exact)", "Far-field FFT (plane waves)", "ω-k / range migration (exact)"];
      [I1, I2, I3].forEach((A, i) => {
        heat(ctx, A, NP, NP, RS[i], -30);
        axes(ctx, T, RS[i], -0.4, 0.4, st.r0 - 0.4, st.r0 + 0.4, "x (m)", i === 0 ? "range (m)" : "", { ylOff: 34, nx: 4, ny: 4 });
        title(ctx, T, names[i], RS[i].x - 10, RS[i].y - 12);
        ctx.fillStyle = "rgba(255,255,255,.85)"; ctx.font = "10px Inter, sans-serif"; ctx.textAlign = "right";
        ctx.fillText(fmt(times[i], "ms"), RS[i].x + RS[i].w - 6, RS[i].y + RS[i].h - 6);
        // true target positions
        ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineWidth = 1;
        rel.forEach(([x, y]) => { const X = RS[i].x + (x + 0.4) / 0.8 * RS[i].w, Y = RS[i].y + (0.4 - y) / 0.8 * RS[i].h; ctx.beginPath(); ctx.arc(X, Y, 7, 0, 7); ctx.stroke(); });
      });
      colorbar(ctx, T, RS[2].x + RS[2].w - 110, RS[2].y + RS[2].h + 48, 110, -30);
      const D = (st.N - 1) * d, lam = C0 / fcen, RD = 2 * D * D / lam;
      readout.innerHTML = `Aperture D = <b>${fmtLen(D)}</b>, far-field distance 2D²/λ = <b>${fmt(RD, "m")}</b> at 10 GHz; scene at <b>${fmt(st.r0, "m")}</b> ` +
        (st.r0 < RD ? `(<b>inside</b> the near field: the plane-wave FFT image is blurred)` : `(beyond 2D²/λ: all three methods agree)`) + `. ` +
        `Run times in your browser: back-projection ${fmt(times[0], "ms")}, far-field FFT ${fmt(times[1], "ms")}, ω-k ${fmt(times[2], "ms")} (circles: true positions).`;
    }
    onTheme(draw); compute();
  }

  // ================================================================== 6. MIMO virtual array
  function mimoVA(root) {
    const W = 760, H = 430, fc = 77e9, lam = C0 / fc, k = 2 * Math.PI / lam;
    const cfgs = { a: [2, 4], b: [3, 4], c: [4, 8], d: [8, 16] };
    const st = { cfg: "c", s: 500, th: 20 };
    const sc = selectCtrl("Configuration", [["a", "2 Tx × 4 Rx"], ["b", "3 Tx × 4 Rx"], ["c", "4 Tx × 8 Rx"], ["d", "8 Tx × 16 Rx"]], v => { st.cfg = v; draw(); });
    sc.sel.value = "c";
    const sR = slider("Target distance", 0, 1000, 1, st.s, v => { st.s = v; draw(); });
    const sT = slider("Target angle", 0, 60, 1, st.th, (v, o) => { st.th = v; o.textContent = v + "°"; draw(); });
    sT.out.textContent = st.th + "°";
    const { ctx, readout } = setup(root, W, H, [sc.row, sT.row, sR.row],
      "Top: transmitters (red) spaced Nᵣ·λ/2 apart and receivers (blue) spaced λ/2 apart produce a virtual array (grey) at all the sums xₜ + xᵣ. Bottom left: far-field beam pattern of the receive array alone and of the MIMO virtual array. Bottom right: the phase error of the virtual-array model at the chosen distance (77 GHz).");
    const A = { x: 20, y: 22, w: 720, h: 120 }, PB = { x: 66, y: 196, w: 290, h: 170 }, EB = { x: 440, y: 196, w: 290, h: 170 };
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      const [Nt, Nr] = cfgs[st.cfg], h = lam / 2;
      const xr = Array.from({ length: Nr }, (_, i) => i * h), xt = Array.from({ length: Nt }, (_, i) => i * Nr * h);
      const shift = a => a.map(x => x);
      const virt = []; xt.forEach(a => xr.forEach(b => virt.push({ x: a + b, xt: a, xr: b })));
      const Dv = (Nt * Nr - 1) * h, Dt = xt[Nt - 1], Dr = xr[Nr - 1], span = Dv;
      // centre everything on the virtual array's centre
      const cv = Dv / 2, ct = Dt / 2 + (Dr / 2) - 0, cx0 = A.x + 40, cw = A.w - 80;
      const X = x => cx0 + (x / span) * cw;
      title(ctx, T, `Physical array: ${Nt} Tx + ${Nr} Rx = ${Nt + Nr} antennas  →  virtual array: ${Nt * Nr} elements`, A.x, A.y + 4);
      ctx.font = "10.5px Inter, sans-serif"; ctx.textAlign = "left";
      // place Tx and Rx rows centred like the virtual array (positions are illustrative; only differences matter)
      const offT = (Dv - Dt) / 2, offR = (Dv - Dr) / 2;
      ctx.fillStyle = T.H; xt.forEach(x => { const p = X(x + offT); ctx.beginPath(); ctx.moveTo(p, A.y + 30); ctx.lineTo(p + 6, A.y + 41); ctx.lineTo(p - 6, A.y + 41); ctx.closePath(); ctx.fill(); });
      ctx.fillText("Tx", A.x, A.y + 41);
      ctx.fillStyle = T.E; xr.forEach(x => { ctx.beginPath(); ctx.arc(X(x + offR), A.y + 66, 4.5, 0, 7); ctx.fill(); });
      ctx.fillText("Rx", A.x, A.y + 70);
      ctx.fillStyle = T.muted; virt.forEach(v => ctx.fillRect(X(v.x) - 3, A.y + 92, 6, 6));
      ctx.fillText("virtual", A.x - 2, A.y + 99);
      ctx.fillText(`aperture ${fmtLen(Dv)} (λ/2 spacing)`, X(Dv) - 120, A.y + 116);
      // far-field patterns
      const NA = 721, thArr = Array.from({ length: NA }, (_, i) => -90 + 180 * i / (NA - 1));
      const patt = pos => thArr.map(t => { const s = Math.sin(t * Math.PI / 180); let a = 0, b = 0; pos.forEach(x => { a += Math.cos(k * x * s); b += Math.sin(k * x * s); }); return Math.hypot(a, b) / pos.length; });
      const pR = patt(xr), pV = patt(virt.map(v => v.x));
      ctx.fillStyle = T.panel; ctx.fillRect(PB.x, PB.y, PB.w, PB.h);
      axes(ctx, T, PB, -90, 90, -30, 0, "angle (°)", "pattern (dB)", { ylOff: 34, nx: 6 });
      title(ctx, T, "Far-field beam pattern", PB.x - 40, PB.y - 12);
      const line = (p, c, lw, dash) => { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.setLineDash(dash || []); ctx.beginPath(); p.forEach((v, i) => { const x = PB.x + i / (NA - 1) * PB.w, y = PB.y - Math.max(-30, 20 * Math.log10(v + 1e-9)) / 30 * PB.h; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke(); ctx.setLineDash([]); };
      line(pR, T.E, 1.6, [4, 3]); line(pV, T.acc, 2);
      ctx.font = "10.5px Inter, sans-serif"; ctx.fillStyle = T.E; ctx.textAlign = "left"; ctx.fillText(`Rx only (${Nr})`, PB.x + 6, PB.y + PB.h + 44);
      ctx.fillStyle = T.acc; ctx.fillText(`MIMO virtual (${Nt * Nr})`, PB.x + 110, PB.y + PB.h + 44);
      // near-field phase error of the virtual model: k (R_t + R_r) vs 2 k R(x_v / 2)
      const Rff = 2 * Dv * Dv / lam, r = Math.max(4 * lam, Dv * 0.3 * Math.pow(10, 3 * st.s / 1000));
      sR.out.textContent = fmt(r, "m");
      const th = st.th * Math.PI / 180, P = [r * Math.sin(th) + Dv / 2, r * Math.cos(th)];
      const err = virt.map(v => {
        const at = v.xt + offT, ar = v.xr + offR, av = (at + ar) / 2;          // physical positions and the virtual (monostatic) position
        const e = k * (Math.hypot(P[0] - at, P[1]) + Math.hypot(P[0] - ar, P[1])) - 2 * k * Math.hypot(P[0] - av, P[1]);
        return { x: v.x, e: e * 180 / Math.PI };
      }).sort((a, b) => a.x - b.x);
      const emax = Math.max(...err.map(e => Math.abs(e.e)));
      const top = Math.max(30, Math.ceil(emax / 30) * 30);
      ctx.fillStyle = T.panel; ctx.fillRect(EB.x, EB.y, EB.w, EB.h);
      axes(ctx, T, EB, 0, Nt * Nr, 0, top, "virtual element", "phase error (°)", { ylOff: 34 });
      title(ctx, T, "Virtual-array model error at this distance", EB.x - 40, EB.y - 12);
      const bw = EB.w / err.length;
      err.forEach((e, i) => { const hgt = Math.abs(e.e) / top * EB.h; ctx.fillStyle = Math.abs(e.e) > 22.5 ? T.H : T.acc; ctx.fillRect(EB.x + i * bw + bw * 0.15, EB.y + EB.h - hgt, Math.max(1, bw * 0.7), hgt); });
      const y22 = EB.y + EB.h - 22.5 / top * EB.h; ctx.strokeStyle = T.amber; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(EB.x, y22); ctx.lineTo(EB.x + EB.w, y22); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = T.amber; ctx.font = "10px Inter, sans-serif"; ctx.textAlign = "right"; ctx.fillText("π/8", EB.x + EB.w - 4, y22 - 3);
      const bmax = Math.max(...virt.map(v => Math.abs((v.xt + offT) - (v.xr + offR))));
      const rlim = k * bmax * bmax * Math.cos(th) ** 2 / (4 * Math.PI / 8);
      readout.innerHTML = `${Nt + Nr} physical antennas act as <b>${Nt * Nr}</b> virtual ones in the far field (beamwidth set by the ${fmtLen(Dv)} virtual aperture). ` +
        `At r = <b>${fmt(r, "m")}</b> the virtual-array model is off by up to <b>${fmt(emax, "°")}</b>; it stays below π/8 beyond about <b>${fmt(rlim, "m")}</b> ` +
        `(error ≈ k(xₜ − xᵣ)² cos²θ / 4r). Closer than that, image with the true Tx–Rx paths (multistatic back-projection).`;
    }
    onTheme(draw); draw();
  }

  // ================================================================== 7. near-field imaging resolution
  // Monostatic aperture of size D (28 GHz), point target at distance r and angle theta. PSF by back-projection (closed form in B).
  function nfRes(root) {
    const W = 760, H = 460, fc = 28e9, lam = C0 / fc, k = 2 * Math.PI / lam;
    const st = { D: 0.5, B: 0, s: 300, th: 0 };
    const sD = slider("Aperture D", 0.1, 1, 0.01, st.D, (v, o) => { st.D = v; o.textContent = fmtLen(v); go(); });
    const sB = slider("Bandwidth", 0, 3, 0.05, st.B, (v, o) => { st.B = v * 1e9; o.textContent = v ? fmt(v) + " GHz" : "0 (narrowband)"; go(); });
    const sR = slider("Distance r", 0, 1000, 1, st.s, v => { st.s = v; go(); });
    const sT = slider("Angle", 0, 60, 1, 0, (v, o) => { st.th = v; o.textContent = v + "°"; go(); });
    sD.out.textContent = fmtLen(st.D); sB.out.textContent = "0 (narrowband)"; sT.out.textContent = "0°";
    const { ctx, readout } = setup(root, W, H, [sD.row, sB.row, sR.row, sT.row],
      "Left: the image of a single point target (the point-spread function), formed by back-projection with an array of size D at 28 GHz, in a window that zooms with the resolution. Right: resolution versus distance. Inside the near field a narrowband aperture resolves range as well as cross-range.");
    const R = { x: 70, y: 34, w: 300, h: 300 }, G = { x: 480, y: 34, w: 256, h: 300 };
    let IMG = null, NP = 0, RES = {}, WIN = {};
    const RMIN = 0.3;
    const rOf = () => { const RD = 2 * st.D * st.D / lam; return RMIN * Math.pow(RD * 3 / RMIN, st.s / 1000); };
    function depthNB(r) { const RD = 2 * st.D * st.D / lam; return r < 0.09 * RD ? 3.5 * lam * (r / st.D) ** 2 : Infinity; }
    function compute(np) {
      const r = rOf(), th = st.th * Math.PI / 180, N = Math.max(2, Math.min(400, Math.ceil(st.D / (lam / 4)) + 1));
      const EL = Array.from({ length: N }, (_, i) => -st.D / 2 + st.D * i / (N - 1));
      const t = [r * Math.sin(th), r * Math.cos(th)], er = [Math.sin(th), Math.cos(th)], eu = [Math.cos(th), -Math.sin(th)];
      const TR = EL.map(x => Math.hypot(t[0] - x, t[1]));
      const dx = 0.44 * lam * r / (st.D * Math.cos(th) ** 2 + 1e-9);
      const dr = Math.min(depthNB(r / Math.cos(th) ** 0), st.B > 0 ? C0 / (2 * st.B) : Infinity);
      const hu = Math.max(4 * dx, 2 * lam), hv = Math.min(isFinite(dr) ? 4 * dr : 0.45 * r, 0.45 * r);
      WIN = { hu, hv };
      const b = 2 * st.B / C0;
      const val = (u, v) => {
        const px = t[0] + u * eu[0] + v * er[0], py = t[1] + u * eu[1] + v * er[1];
        let re = 0, im = 0;
        for (let n = 0; n < N; n++) { const dR = Math.hypot(px - EL[n], py) - TR[n], a = b ? sinc(b * dR) : 1, ph = 2 * k * dR; re += a * Math.cos(ph); im += a * Math.sin(ph); }
        return Math.hypot(re, im) / N;
      };
      NP = np; IMG = new Float32Array(np * np);
      for (let j = 0; j < np; j++) for (let i = 0; i < np; i++) IMG[j * np + i] = val(-hu + 2 * hu * (i + 0.5) / np, hv - 2 * hv * (j + 0.5) / np);
      const M = 301, us = Array.from({ length: M }, (_, i) => -hu + 2 * hu * i / (M - 1)), vs = Array.from({ length: M }, (_, i) => -hv + 2 * hv * i / (M - 1));
      RES = { x: width3(us.map(u => val(u, 0)), us), r: width3(vs.map(v => val(0, v)), vs), rr: r, N };
    }
    let timer = 0;
    function go() { compute(60); draw(); clearTimeout(timer); timer = setTimeout(() => { compute(110); draw(); }, 180); }
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      const r = RES.rr, RD = 2 * st.D * st.D / lam;
      sR.out.textContent = fmt(r, "m") + " = " + fmt(r / RD, "") + "·2D²/λ";
      heat(ctx, IMG, NP, NP, R, -30);
      const sc = Math.max(WIN.hu, WIN.hv) < 0.1 ? [100, "cm"] : [1, "m"];
      axes(ctx, T, R, -WIN.hu * sc[0], WIN.hu * sc[0], -WIN.hv * sc[0], WIN.hv * sc[0], "cross-range (" + sc[1] + ")", "range offset (" + sc[1] + ")", { ylOff: 40 });
      title(ctx, T, "Point-spread function at r = " + fmt(r, "m"), R.x - 40, R.y - 12);
      colorbar(ctx, T, R.x + R.w - 110, R.y + R.h + 52, 110, -30);
      // resolution vs distance (log-log)
      ctx.fillStyle = T.panel; ctx.fillRect(G.x, G.y, G.w, G.h);
      const rl0 = Math.log10(RMIN), rl1 = Math.log10(RD * 3), yl0 = -3, yl1 = 2;
      const X = rr => G.x + (Math.log10(rr) - rl0) / (rl1 - rl0) * G.w, Y = v => G.y + G.h - (Math.log10(v) - yl0) / (yl1 - yl0) * G.h;
      ctx.strokeStyle = T.border; ctx.strokeRect(G.x, G.y, G.w, G.h);
      ctx.fillStyle = T.muted; ctx.font = "10px Inter, sans-serif";
      for (let e = yl0; e <= yl1; e++) { ctx.textAlign = "right"; ctx.fillText(e >= 0 ? (10 ** e) + " m" : (10 ** (e + 2)) + " cm", G.x - 4, Y(10 ** e) + 3); ctx.strokeStyle = T.grid; ctx.beginPath(); ctx.moveTo(G.x, Y(10 ** e)); ctx.lineTo(G.x + G.w, Y(10 ** e)); ctx.stroke(); }
      for (let e = Math.ceil(rl0); e <= rl1; e++) { ctx.textAlign = "center"; ctx.fillText((10 ** e) + " m", X(10 ** e), G.y + G.h + 13); }
      ctx.fillStyle = T.fg; ctx.font = "11px Inter, sans-serif"; ctx.textAlign = "center"; ctx.fillText("distance r", G.x + G.w / 2, G.y + G.h + 30);
      title(ctx, T, "Resolution versus distance", G.x - 30, G.y - 12);
      const curve = (f, c, dash) => { ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.setLineDash(dash || []); ctx.beginPath(); let on = false;
        for (let i = 0; i <= 200; i++) { const rr = 10 ** (rl0 + (rl1 - rl0) * i / 200), v = f(rr); if (!isFinite(v) || v > 10 ** yl1) { on = false; continue; } const y = Y(Math.max(10 ** yl0, v)); on ? ctx.lineTo(X(rr), y) : ctx.moveTo(X(rr), y); on = true; } ctx.stroke(); ctx.setLineDash([]); };
      curve(rr => 0.44 * lam * rr / st.D, T.acc);
      curve(rr => depthNB(rr), T.amber);
      if (st.B > 0) curve(() => C0 / (2 * st.B), T.H, [5, 4]);
      ctx.strokeStyle = T.line; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(X(RD), G.y); ctx.lineTo(X(RD), G.y + G.h); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = T.muted; ctx.textAlign = "right"; ctx.fillText("2D²/λ", X(RD) - 3, G.y + 12);
      ctx.strokeStyle = T.fg; ctx.beginPath(); ctx.moveTo(X(r), G.y); ctx.lineTo(X(r), G.y + G.h); ctx.stroke();
      if (isFinite(RES.x)) { ctx.fillStyle = T.acc; ctx.beginPath(); ctx.arc(X(r), Y(RES.x), 4.5, 0, 7); ctx.fill(); }
      if (isFinite(RES.r) && RES.r < 10 ** yl1) { ctx.fillStyle = T.amber; ctx.beginPath(); ctx.arc(X(r), Y(RES.r), 4.5, 0, 7); ctx.fill(); }
      ctx.font = "10.5px Inter, sans-serif"; ctx.textAlign = "left";
      ctx.fillStyle = T.acc; ctx.fillText("cross-range ≈ 0.44 λr/D", G.x + 6, G.y + G.h + 48);
      ctx.fillStyle = T.amber; ctx.fillText("range, narrowband ≈ 3.5 λ(r/D)²", G.x + 6, G.y + G.h + 62);
      if (st.B > 0) { ctx.fillStyle = T.H; ctx.fillText("range from bandwidth, c/2B", G.x + 150, G.y + G.h + 48); }
      const rng = !isFinite(RES.r) || RES.r > 0.4 * r ? "<b>none</b> (the narrowband image has no range focus here)" : `<b>${fmtLen(RES.r)}</b>`;
      readout.innerHTML = `Measured −3 dB widths: cross-range <b>${fmtLen(RES.x)}</b>, range ${rng} · aperture ${fmtLen(st.D)} (${RES.N} elements, λ/4 spacing), far-field distance 2D²/λ = <b>${fmt(RD, "m")}</b>. ` +
        (st.B === 0 ? (isFinite(depthNB(r)) ? `Here, inside about 0.09·2D²/λ, the curvature of the wavefront alone resolves range: <b>3D imaging without bandwidth</b>.` : `Beyond about 0.09·2D²/λ the narrowband range focus disappears; range then needs bandwidth.`) : "");
    }
    onTheme(draw); go();
  }

  // ================================================================== 8. angle-Doppler imaging with a large aperture
  // Scatterers on an object moving with velocity v. Element n sees Doppler f_n,i = (2/lam) v . u_n,i (u: unit vector toward the
  // element), which changes across a near-field aperture. The CPI spectrum is S_n(f) = sum_i exp(-j 2 k R_n,i) sinc((f - f_n,i) T).
  function angleDoppler(root) {
    const W = 760, H = 470, fc = 28e9, lam = C0 / fc, k = 2 * Math.PI / lam, N = 64, D = 1.0, V = 10;
    const obj = [[-0.8, 0], [0.6, 0.5], [0.2, -0.7], [-0.3, 0.75]];
    const st = { s: 125, phi: 0, T: 0.05, mode: "nc" };
    const sR = slider("Distance", 0, 1000, 1, st.s, v => { st.s = v; go(); });
    const sP = slider("Direction of motion", 0, 180, 1, st.phi, (v, o) => { st.phi = v; o.textContent = v + "°"; go(); });
    const sT = slider("CPI T", 5, 100, 1, st.T * 1000, (v, o) => { st.T = v / 1000; o.textContent = v + " ms"; go(); });
    const md = selectCtrl("Image from", [["nc", "Doppler only (non-coherent)"], ["co", "Doppler + phase (coherent)"]], v => { st.mode = v; go(); });
    sP.out.textContent = "0°"; sT.out.textContent = "50 ms";
    const { ctx, readout } = setup(root, W, H, [sR.row, sP.row, sT.row, md.row],
      "An object with four scatterers moves at 10 m/s past a 1 m array of 64 elements (28 GHz). Top left: geometry (not to scale). Bottom left: the Doppler spectrum seen by each element. In the near field each scatterer traces a curve, because every element views it from a different angle. Right: the image formed by matching those Doppler signatures.");
    const rOf = () => 1.5 * Math.pow(400 / 1.5, st.s / 1000);
    const EL = Array.from({ length: N }, (_, i) => -D / 2 + D * i / (N - 1));
    const NF = 180, NI = 100, HW = 2.0;
    let SPEC = null, IMG = null, INFO = {};
    const go = throttled(compute);
    function compute() {
      const r = rOf(), ph = st.phi * Math.PI / 180, v = [V * Math.cos(ph), V * Math.sin(ph)], T = st.T;
      const cen = [0.15 * r, r];                                            // scene centre, slightly off broadside
      const pts = obj.map(([x, y]) => [cen[0] + x, cen[1] + y]);
      const dop = (p, n) => { const dx = p[0] - EL[n], dy = p[1], R = Math.hypot(dx, dy); return { f: -(2 / lam) * (v[0] * dx + v[1] * dy) / R, R }; };
      const F = pts.map(p => EL.map((_, n) => dop(p, n)));
      let fmn = Infinity, fmx = -Infinity; F.forEach(a => a.forEach(o => { fmn = Math.min(fmn, o.f); fmx = Math.max(fmx, o.f); }));
      const pad = 4 / T; fmn -= pad; fmx += pad;
      SPEC = new Float32Array(N * NF);
      for (let n = 0; n < N; n++) for (let q = 0; q < NF; q++) {
        const f = fmn + (fmx - fmn) * (q + 0.5) / NF; let re = 0, im = 0;
        for (let i = 0; i < pts.length; i++) { const o = F[i][n], a = sinc((f - o.f) * T), p2 = -2 * k * o.R; re += a * Math.cos(p2); im += a * Math.sin(p2); }
        SPEC[(N - 1 - n) * NF + q] = Math.hypot(re, im);
      }
      IMG = new Float32Array(NI * NI);
      for (let j = 0; j < NI; j++) for (let ii = 0; ii < NI; ii++) {
        const p = [cen[0] - HW + 2 * HW * (ii + 0.5) / NI, cen[1] + HW - 2 * HW * (j + 0.5) / NI];
        let acc = 0, cr = 0, ci = 0;
        for (let n = 0; n < N; n++) {
          const h = dop(p, n); let re = 0, im = 0;
          for (let i = 0; i < pts.length; i++) { const o = F[i][n], a = sinc((h.f - o.f) * T), p2 = -2 * k * o.R; re += a * Math.cos(p2); im += a * Math.sin(p2); }
          if (st.mode === "nc") acc += Math.hypot(re, im);
          else { const c = Math.cos(2 * k * h.R), s = Math.sin(2 * k * h.R); cr += re * c - im * s; ci += re * s + im * c; }
        }
        IMG[j * NI + ii] = st.mode === "nc" ? acc : Math.hypot(cr, ci);
      }
      const fc0 = F[0].map(o => o.f);
      INFO = { r, fmn, fmx, spread: Math.max(...fc0) - Math.min(...fc0), cen };
      draw();
    }
    const GE = { x: 20, y: 30, w: 330, h: 120 }, SB = { x: 62, y: 196, w: 288, h: 214 }, IM = { x: 438, y: 30, w: 300, h: 300 };
    function draw() {
      const T = theme(); frame(ctx, T, W, H);
      sR.out.textContent = fmt(INFO.r, "m") + " (2D²/λ = " + fmt(2 * D * D / lam, "m") + ")";
      // geometry
      title(ctx, T, "Geometry (not to scale)", GE.x, GE.y - 12);
      const ay = GE.y + GE.h - 8, cx = GE.x + GE.w / 2;
      ctx.strokeStyle = T.fg; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx - 110, ay); ctx.lineTo(cx + 110, ay); ctx.stroke(); ctx.lineWidth = 1;
      ctx.fillStyle = T.muted; ctx.font = "10px Inter, sans-serif"; ctx.textAlign = "left"; ctx.fillText("array, D = 1 m", cx + 116, ay + 3);
      const ox = cx + 40, oy = GE.y + 30;
      ctx.strokeStyle = T.line; ctx.setLineDash([3, 3]);
      for (const e of [-110, 0, 110]) { ctx.beginPath(); ctx.moveTo(cx + e, ay); ctx.lineTo(ox, oy); ctx.stroke(); }
      ctx.setLineDash([]);
      obj.forEach(([x, y]) => { ctx.fillStyle = T.amber; ctx.beginPath(); ctx.arc(ox + x * 14, oy - y * 14, 3.5, 0, 7); ctx.fill(); });
      const ph = st.phi * Math.PI / 180; ctx.strokeStyle = T.H; ctx.fillStyle = T.H; ctx.lineWidth = 2;
      const ex = ox + 46 * Math.cos(ph), ey = oy - 46 * Math.sin(ph);
      ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ex, ey); ctx.stroke();
      const a = Math.atan2(ey - oy, ex - ox); ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex - 8 * Math.cos(a - 0.4), ey - 8 * Math.sin(a - 0.4)); ctx.lineTo(ex - 8 * Math.cos(a + 0.4), ey - 8 * Math.sin(a + 0.4)); ctx.closePath(); ctx.fill();
      ctx.lineWidth = 1; ctx.fillText("v = 10 m/s", ex + 6, ey - 4);
      // Doppler map
      title(ctx, T, "Doppler spectrum at each element", SB.x - 40, SB.y - 12);
      heat(ctx, SPEC, NF, N, SB, -25);
      axes(ctx, T, SB, INFO.fmn, INFO.fmx, 1, N, "Doppler frequency (Hz)", "element", { ylOff: 32, nx: 4 });
      // image
      title(ctx, T, st.mode === "nc" ? "Image from Doppler diversity alone" : "Image from Doppler and phase", IM.x - 30, IM.y - 12);
      heat(ctx, IMG, NI, NI, IM, -20);
      axes(ctx, T, IM, -HW, HW, -HW, HW, "x − scene centre (m)", "range offset (m)", { ylOff: 30, nx: 4, ny: 4 });
      ctx.strokeStyle = "rgba(255,255,255,.55)"; obj.forEach(([x, y]) => { ctx.beginPath(); ctx.arc(IM.x + (x + HW) / (2 * HW) * IM.w, IM.y + (HW - y) / (2 * HW) * IM.h, 7, 0, 7); ctx.stroke(); });
      colorbar(ctx, T, IM.x + IM.w - 110, IM.y + IM.h + 52, 110, -20);
      const cells = INFO.spread * st.T;
      readout.innerHTML = `Doppler spread across the aperture (one scatterer): <b>${fmt(INFO.spread, "Hz")}</b>; Doppler resolution 1/T = <b>${fmt(1 / st.T, "Hz")}</b>, ` +
        `so about <b>${fmt(cells)}</b> resolvable Doppler cells across the array. ` +
        (cells < 1 ? `<span style="color:${T.H}"><b>Far-field regime:</b> every element sees the same Doppler, so Doppler carries no position information.</span>` :
          `Each scatterer has its own Doppler signature across the array, so its position can be recovered${st.mode === "nc" ? " even without phase coherence between elements" : ""}.`) +
        ` Motion straight towards the array (90°) gives the weakest signature at broadside.`;
    }
    onTheme(draw); compute();
  }

  // ------------------------------------------------------------------ bootstrap
  const DEMOS = {
    "img-psf": imgPsf, "data-cube": dataCube, sar, isar, "img-methods": imgMethods,
    "mimo-va": mimoVA, "nf-res": nfRes, "angle-doppler": angleDoppler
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
