/*
 * nf-animations.js -- interactive demos for the Near-Field Hub tutorial.
 *
 * Usage in any Markdown page:
 *   <div class="nf-demo" data-demo="wavefront"></div>
 *   <div class="nf-demo" data-demo="beamfocus"></div>
 *
 * Geometry convention (same as the Python code in docs/code/):
 *   ULA on the y-axis, centred at the origin; user at (r, theta), theta from broadside.
 */
(function () {
  "use strict";
  const C0 = 299792458;

  // ------------------------------------------------------------ helpers
  function el(tag, attrs, children) {
    const e = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      if (k === "style") e.style.cssText = attrs[k];
      else if (k.startsWith("on")) e.addEventListener(k.slice(2), attrs[k]);
      else e.setAttribute(k, attrs[k]);
    }
    (children || []).forEach(c => e.append(c));
    return e;
  }
  function fmt(x, unit) {
    if (!isFinite(x)) return "–";
    const a = Math.abs(x);
    let s = a >= 100 ? x.toFixed(0) : a >= 10 ? x.toFixed(1) : a >= 1 ? x.toFixed(2) : x.toPrecision(2);
    return s + (unit ? " " + unit : "");
  }
  function cssVar(name, fallback) {
    const v = getComputedStyle(document.body).getPropertyValue(name).trim();
    return v || fallback;
  }
  function slider(label, min, max, step, value, oninput) {
    const out = el("span", { class: "nf-val" });
    const inp = el("input", { type: "range", min, max, step, value });
    inp.addEventListener("input", () => oninput(+inp.value, out));
    return { row: el("label", { class: "nf-ctrl" }, [el("span", {}, [label]), inp, out]), inp, out };
  }

  // ------------------------------------------------------------ demo 1: wavefront curvature
  // Top panel: a point source radiating circular wavefronts, drawn TO SCALE in units of the
  // wavelength (one front per lambda). A small array of aperture D sits at distance r; the bold arc
  // is the exact wavefront across the array, the dashed line is the planar approximation.
  // Bottom panel: phase deviation across the aperture for the exact, Fresnel and planar models.
  // Theme-aware palette (Material sets data-md-color-scheme="slate" in dark mode).
  function theme() {
    const dark = document.body.getAttribute("data-md-color-scheme") === "slate";
    return dark ? {
      dark, fg: "#e6edf3", muted: "rgba(230,237,243,.55)", grid: "rgba(230,237,243,.10)",
      panel: "rgba(255,255,255,.035)", border: "rgba(255,255,255,.12)",
      wave: [125, 180, 255], exact: "#7cb4ff", fres: "#ffb347", plan: "#3dd6c6", tol: "#ff6b81",
      src: "#ff6b81", nfTint: "rgba(124,180,255,.07)", ffTint: "rgba(61,214,198,.09)", elem: "#e6edf3"
    } : {
      dark, fg: "#1f2933", muted: "rgba(31,41,51,.55)", grid: "rgba(15,44,76,.08)",
      panel: "rgba(15,44,76,.025)", border: "rgba(15,44,76,.12)",
      wave: [29, 78, 216], exact: "#1d4ed8", fres: "#e07b00", plan: "#0f9d94", tol: "#d6336c",
      src: "#d6336c", nfTint: "rgba(29,78,216,.045)", ffTint: "rgba(15,157,148,.09)", elem: "#0f2c4c"
    };
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function wavefrontDemo(root) {
    const W = 760, H = 450, DPR = 2;
    const S = 29;                                   // pixels per wavelength in the top panel
    const state = { D: 3, r: 4, t: 0 };              // D and r in wavelengths
    const canvas = el("canvas", { width: W * DPR, height: H * DPR, class: "nf-canvas" });
    const readout = el("div", { class: "nf-readout" });
    const sD = slider("Aperture D", 1.5, 3.4, 0.05, state.D, (v, o) => { state.D = v; o.textContent = fmt(v) + " λ"; });
    const sR = slider("Distance r", 0.6, 23.5, 0.05, state.r, (v, o) => { state.r = v; o.textContent = fmt(v) + " λ"; });
    sD.out.textContent = fmt(state.D) + " λ"; sR.out.textContent = fmt(state.r) + " λ";
    root.append(
      el("div", { class: "nf-controls" }, [sD.row, sR.row]),
      canvas, readout,
      el("div", { class: "nf-caption" }, [
        "Top: a point source radiates spherical waves; one crest per wavelength, drawn to scale. ",
        "Move the array (distance r) and watch the wavefront across it flatten. ",
        "Bottom: phase of the arriving wave across the aperture, relative to the array centre."])
    );
    const ctx = canvas.getContext("2d");
    ctx.scale(DPR, DPR);

    const TOP = { y0: 24, y1: 244 }, yc = (TOP.y0 + TOP.y1) / 2, xs = 30, XMAX = W - 18;
    const BOT = { x0: 70, x1: W - 20, y0: 290, y1: 420 };
    const PMAX = 360;

    function draw() {
      const T = theme();
      const D = state.D, r = state.r;
      const h = D * S, xa = xs + r * S, RD = 2 * D * D, xRD = xs + RD * S;
      ctx.clearRect(0, 0, W, H);
      ctx.font = "500 12px Inter, sans-serif"; ctx.textBaseline = "middle";

      // ---------- top panel
      ctx.save();
      roundRect(ctx, 8, TOP.y0, W - 16, TOP.y1 - TOP.y0, 8);
      ctx.fillStyle = T.panel; ctx.fill(); ctx.strokeStyle = T.border; ctx.lineWidth = 1; ctx.stroke();
      ctx.clip();
      // region tints
      ctx.fillStyle = T.nfTint; ctx.fillRect(0, TOP.y0, Math.min(xRD, W), TOP.y1 - TOP.y0);
      if (xRD < W) { ctx.fillStyle = T.ffTint; ctx.fillRect(xRD, TOP.y0, W - xRD, TOP.y1 - TOP.y0); }
      // travelling crests: soft band + crisp line, fading with distance
      const phase = (state.t * 0.35) % S, [wr, wg, wb] = T.wave;
      for (let m = 0; m < 40; m++) {
        const R = m * S + phase;
        if (R < 3) continue;
        if (R > W) break;
        const a = Math.max(0.16, Math.min(0.85, 2.6 / Math.sqrt(R)));
        ctx.beginPath(); ctx.arc(xs, yc, R, -Math.PI / 2, Math.PI / 2);
        ctx.strokeStyle = `rgba(${wr},${wg},${wb},${a * 0.18})`; ctx.lineWidth = 7; ctx.stroke();
        ctx.strokeStyle = `rgba(${wr},${wg},${wb},${a})`; ctx.lineWidth = 1.4; ctx.stroke();
      }
      // source with glow
      const gl = ctx.createRadialGradient(xs, yc, 0, xs, yc, 16);
      gl.addColorStop(0, T.src); gl.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(xs, yc, 16, 0, 2 * Math.PI); ctx.fill();
      ctx.fillStyle = T.src; ctx.beginPath(); ctx.arc(xs, yc, 4.5, 0, 2 * Math.PI); ctx.fill();
      // planar reference and exact front through the array centre
      const half = h / 2;
      ctx.setLineDash([6, 4]); ctx.strokeStyle = T.plan; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(xa, yc - half - 10); ctx.lineTo(xa, yc + half + 10); ctx.stroke();
      ctx.setLineDash([]);
      const aMax = Math.asin(Math.min(1, (half + 10) / (r * S)));
      ctx.beginPath(); ctx.arc(xs, yc, r * S, -aMax, aMax);
      ctx.strokeStyle = T.exact; ctx.lineWidth = 3.2; ctx.lineCap = "round"; ctx.stroke(); ctx.lineCap = "butt";
      // array elements (half-wavelength spacing)
      const nEl = Math.max(2, Math.round(D / 0.5) + 1);
      ctx.fillStyle = T.elem;
      for (let i = 0; i < nEl; i++) {
        const yy = yc - half + i * h / (nEl - 1);
        roundRect(ctx, xa - 4.5, yy - 3, 9, 6, 1.5); ctx.fill();
      }
      ctx.restore();
      // labels in strips outside the wave area
      ctx.fillStyle = T.fg; ctx.textAlign = "center";
      ctx.fillText("source", xs + 4, TOP.y0 - 12);
      ctx.fillText("array", Math.min(Math.max(xa, xs + 62), XMAX - 20), TOP.y0 - 12);
      const yStrip = TOP.y1 + 14, xEnd = Math.min(xRD, XMAX);
      ctx.fillStyle = T.exact;
      if (xEnd - xs > 170) ctx.fillText("radiative near field (r < 2D²/λ)", (xs + xEnd) / 2, yStrip);
      if (xRD < XMAX - 150) { ctx.fillStyle = T.plan; ctx.fillText("far field", (xRD + XMAX) / 2, yStrip); }
      if (xRD < XMAX) {
        ctx.strokeStyle = T.muted; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(xRD, TOP.y1 + 4); ctx.lineTo(xRD, TOP.y1 + 24); ctx.stroke();
      }

      // ---------- bottom panel: phase across the aperture
      const bx = y => BOT.x0 + (y / D + 0.5) * (BOT.x1 - BOT.x0);
      const by = deg => BOT.y1 - Math.min(deg, PMAX) / PMAX * (BOT.y1 - BOT.y0);
      roundRect(ctx, BOT.x0, BOT.y0 - 4, BOT.x1 - BOT.x0, BOT.y1 - BOT.y0 + 8, 6);
      ctx.fillStyle = T.panel; ctx.fill();
      ctx.strokeStyle = T.grid; ctx.lineWidth = 1;
      for (const d of [0, 90, 180, 270, 360]) { ctx.beginPath(); ctx.moveTo(BOT.x0, by(d)); ctx.lineTo(BOT.x1, by(d)); ctx.stroke(); }
      ctx.fillStyle = T.muted; ctx.textAlign = "right";
      for (const d of [0, 90, 180, 270, 360]) ctx.fillText(d + "°", BOT.x0 - 8, by(d));
      ctx.setLineDash([4, 4]); ctx.strokeStyle = T.tol; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(BOT.x0, by(22.5)); ctx.lineTo(BOT.x1, by(22.5)); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = T.fg; ctx.textAlign = "center";
      ctx.fillText("element position across the aperture", (BOT.x0 + BOT.x1) / 2, H - 12);
      ctx.save(); ctx.translate(16, (BOT.y0 + BOT.y1) / 2); ctx.rotate(-Math.PI / 2);
      ctx.fillText("phase deviation", 0, 0); ctx.restore();
      ctx.fillStyle = T.muted;
      ctx.textAlign = "left"; ctx.fillText("−D/2", BOT.x0, BOT.y1 + 14);
      ctx.textAlign = "right"; ctx.fillText("+D/2", BOT.x1, BOT.y1 + 14);
      const exact = y => 360 * (Math.sqrt(r * r + y * y) - r);
      const fres = y => 360 * y * y / (2 * r);
      ctx.save(); ctx.beginPath(); ctx.rect(BOT.x0, BOT.y0 - 3, BOT.x1 - BOT.x0, BOT.y1 - BOT.y0 + 6); ctx.clip();
      function curve(fn, color, dash, lw) {
        ctx.beginPath();
        for (let i = 0; i <= 160; i++) {
          const y = -D / 2 + D * i / 160, X = bx(y), Y = BOT.y1 - fn(y) / PMAX * (BOT.y1 - BOT.y0);
          if (i === 0) ctx.moveTo(X, Y); else ctx.lineTo(X, Y);
        }
        ctx.setLineDash(dash); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineJoin = "round"; ctx.stroke(); ctx.setLineDash([]);
      }
      curve(() => 0, T.plan, [7, 4], 2.4);
      curve(fres, T.fres, [9, 4], 2.4);
      curve(exact, T.exact, [], 2.8);
      ctx.restore();

      const ePl = exact(D / 2), eFr = Math.abs(exact(D / 2) - fres(D / 2));
      const region = r < 0.5 ? "reactive near field" : r < RD ? "radiative near field" : "far field";
      const sw = (c, dash) => `<span style="display:inline-block;width:20px;height:0;border-top:3px ${dash ? "dashed" : "solid"} ${c};vertical-align:middle"></span>`;
      readout.innerHTML =
        `${sw(T.exact)} exact (spherical) &nbsp; ${sw(T.fres, 1)} Fresnel (parabolic) &nbsp; ${sw(T.plan, 1)} planar &nbsp; ` +
        `${sw(T.tol, 1)} π/8 = 22.5° tolerance<br>` +
        `2D²/λ = <b>${fmt(RD)} λ</b> &nbsp;·&nbsp; curvature radius of the arriving front = <b>${fmt(r)} λ</b> ` +
        `&nbsp;→&nbsp; <span class="nf-badge ${r < RD ? "nf-nf" : "nf-ff"}">${region}</span><br>` +
        `Max phase error at the array edge: planar model <b>${fmt(ePl, "°")}</b>, Fresnel model <b>${fmt(eFr, "°")}</b>`;
    }
    function loop() { state.t++; draw(); if (root.isConnected) requestAnimationFrame(loop); }
    loop();
  }

  // ------------------------------------------------------------ demo 2: beam focusing
  const PARULA = [[0.2422, 0.1504, 0.6603], [0.2803, 0.2782, 0.9221], [0.2440, 0.4358, 0.9988], [0.1540, 0.5902, 0.9218],
    [0.0297, 0.7082, 0.8163], [0.1938, 0.7758, 0.6251], [0.5044, 0.7993, 0.3480], [0.8634, 0.7406, 0.1596],
    [0.9892, 0.8136, 0.1885], [0.9769, 0.9839, 0.0805]].map(c => c.map(v => v * 255));
  function cmap(t) {
    t = Math.min(1, Math.max(0, t)) * (PARULA.length - 1);
    const i = Math.min(PARULA.length - 2, Math.floor(t)), u = t - i, a = PARULA[i], b = PARULA[i + 1];
    return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
  }

  function beamDemo(root) {
    const f = 28e9, lam = C0 / f, k = 2 * Math.PI / lam, d = lam / 2;
    const X0 = 0, X1 = 12, Y0 = -4.5, Y1 = 4.5;          // metres (equal scale in x and y)
    const W = 760, H = 570, DPR = 2, PADL = 40, PADB = 26, PW = W - PADL - 8, PH = H - PADB - 8;
    const GW = PW, GH = PH, DBMIN = -25;             // one gain sample per screen pixel
    const NS = [16, 32, 64, 128];
    const LUT = 4096, COS = new Float32Array(LUT), SIN = new Float32Array(LUT);
    for (let q = 0; q < LUT; q++) { COS[q] = Math.cos(2 * Math.PI * q / LUT); SIN[q] = Math.sin(2 * Math.PI * q / LUT); }
    const state = { iN: 3, mode: "focus", tx: 4 * Math.cos(0.35), ty: 4 * Math.sin(0.35) };

    const canvas = el("canvas", { width: W * DPR, height: H * DPR, class: "nf-canvas nf-click" });
    const readout = el("div", { class: "nf-readout" });
    const sN = slider("Elements N", 0, NS.length - 1, 1, state.iN, (v, o) => { state.iN = v; o.textContent = NS[v]; render(); });
    sN.out.textContent = NS[state.iN];
    const modeBtns = ["steer", "focus"].map(m => {
      const b = el("button", { class: "md-button nf-btn", type: "button" }, [m === "steer" ? "Beam steering" : "Beam focusing"]);
      b.addEventListener("click", () => { state.mode = m; render(); });
      return b;
    });
    root.append(el("div", { class: "nf-controls" }, [...modeBtns, sN.row]), canvas, readout,
      el("div", { class: "nf-caption" }, ["Click to move the target (+). ULA at x = 0, drawn to scale; 28 GHz, d = λ/2. ",
        "Colour: normalised array gain in dB (0 dB = full gain). White line: −3 dB contour."]));

    const off = document.createElement("canvas"); off.width = GW; off.height = GH;
    const octx = off.getContext("2d"), img = octx.createImageData(GW, GH);
    const ctx = canvas.getContext("2d"); ctx.scale(DPR, DPR);
    const G = new Float32Array(GW * GH);
    const px = x => PADL + (x - X0) / (X1 - X0) * PW, py = y => 8 + (Y1 - y) / (Y1 - Y0) * PH;

    function render() {
      const T = theme();
      modeBtns.forEach((b, i) => b.classList.toggle("md-button--primary", (i === 0) === (state.mode === "steer")));
      const N = NS[state.iN], D = (N - 1) * d;
      const yn = new Float64Array(N);
      for (let n = 0; n < N; n++) yn[n] = (n - (N - 1) / 2) * d;
      const yy = yn.map(v => v * v), IL = LUT / (2 * Math.PI);
      const rt = Math.hypot(state.tx, state.ty), tht = Math.atan2(state.ty, state.tx);
      const pw = new Float64Array(N);
      for (let n = 0; n < N; n++) {
        if (state.mode === "focus") pw[n] = k * (Math.sqrt(rt * rt + yn[n] * yn[n] - 2 * rt * yn[n] * Math.sin(tht)) - rt);
        else pw[n] = -k * yn[n] * Math.sin(tht);
      }
      for (let j = 0; j < GH; j++) {
        const y = Y1 - (j + 0.5) / GH * (Y1 - Y0);
        for (let i = 0; i < GW; i++) {
          const x = X0 + (i + 0.5) / GW * (X1 - X0), r = Math.hypot(x, y), s = y / r;
          const r2 = r * r, rs2 = 2 * r * s;
          let re = 0, im = 0;
          for (let n = 0; n < N; n++) {
            const ph = pw[n] - k * (Math.sqrt(r2 + yy[n] - rs2 * yn[n]) - r);
            let q = (ph * IL) % LUT; if (q < 0) q += LUT; q = q | 0;
            re += COS[q]; im += SIN[q];
          }
          const g = (re * re + im * im) / (N * N);
          G[j * GW + i] = g;
          const c = cmap((10 * Math.log10(g + 1e-12) - DBMIN) / -DBMIN), p = 4 * (j * GW + i);
          img.data[p] = c[0]; img.data[p + 1] = c[1]; img.data[p + 2] = c[2]; img.data[p + 3] = 255;
        }
      }
      octx.putImageData(img, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(off, PADL, 8, PW, PH);

      // -3 dB contour (marching squares on the gain grid)
      const cx = i => PADL + (i + 0.5) / GW * PW, cy = j => 8 + (j + 0.5) / GH * PH;
      ctx.strokeStyle = "rgba(255,255,255,.95)"; ctx.lineWidth = 1.6; ctx.beginPath();
      const lv = 0.5;
      for (let j = 0; j < GH - 1; j++) for (let i = 0; i < GW - 1; i++) {
        const a = G[j * GW + i], b = G[j * GW + i + 1], c = G[(j + 1) * GW + i + 1], e = G[(j + 1) * GW + i];
        const pts = [];
        const edge = (v1, v2, x1, y1, x2, y2) => {
          if ((v1 >= lv) !== (v2 >= lv)) { const u = (lv - v1) / (v2 - v1); pts.push([x1 + (x2 - x1) * u, y1 + (y2 - y1) * u]); }
        };
        edge(a, b, cx(i), cy(j), cx(i + 1), cy(j));
        edge(b, c, cx(i + 1), cy(j), cx(i + 1), cy(j + 1));
        edge(e, c, cx(i), cy(j + 1), cx(i + 1), cy(j + 1));
        edge(a, e, cx(i), cy(j), cx(i), cy(j + 1));
        for (let q = 0; q + 1 < pts.length; q += 2) { ctx.moveTo(pts[q][0], pts[q][1]); ctx.lineTo(pts[q + 1][0], pts[q + 1][1]); }
      }
      ctx.stroke();

      // array (to scale), target, axes
      ctx.fillStyle = "#ffffff"; ctx.fillRect(px(0), py(D / 2), 4, Math.max(2, py(-D / 2) - py(D / 2)));
      const tx = px(state.tx), ty = py(state.ty);
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(tx - 9, ty); ctx.lineTo(tx + 9, ty); ctx.moveTo(tx, ty - 9); ctx.lineTo(tx, ty + 9); ctx.stroke();
      ctx.fillStyle = T.muted; ctx.font = "500 11px Inter, sans-serif"; ctx.textBaseline = "middle";
      ctx.textAlign = "center";
      for (let xm = 0; xm <= X1; xm += 2) { ctx.textAlign = xm === X1 ? "right" : xm === 0 ? "left" : "center"; ctx.fillText(xm + " m", px(xm) + (xm === X1 ? 4 : 0), H - 12); }
      ctx.textAlign = "right";
      for (let ym = -4; ym <= 4; ym += 2) ctx.fillText(ym + "", PADL - 6, py(ym));
      // colour bar (inside, top right)
      const bx0 = W - 8 - 150, by0 = 18;
      roundRect(ctx, bx0 - 10, by0 - 8, 152, 38, 6); ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.fill();
      for (let q = 0; q < 130; q++) { const c = cmap(q / 129); ctx.fillStyle = `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`; ctx.fillRect(bx0 + q, by0, 1.5, 9); }
      ctx.fillStyle = "#fff"; ctx.textAlign = "left"; ctx.fillText(DBMIN + " dB", bx0, by0 + 20);
      ctx.textAlign = "right"; ctx.fillText("0 dB", bx0 + 130, by0 + 20);

      // readout
      const cth = Math.cos(tht), hpbw = 0.886 * lam / (D * cth) * 180 / Math.PI;
      const RD = 2 * D * D / lam, Fmax = 0.144 * RD * cth * cth;
      let depth;
      if (state.mode === "steer") depth = "A steered beam is a beam focused at infinity: it is narrow in angle but does not stop in range.";
      else if (rt < Fmax) {
        const rn = rt / (1 + rt / Fmax), rf = rt / (1 - rt / Fmax);
        depth = `−3 dB spot in range: <b>${fmt(rn, "m")} – ${fmt(rf, "m")}</b> (beam depth ${fmt(rf - rn, "m")}).`;
      } else depth = `The target is beyond F<sub>max</sub>, so the spot never closes behind it: focusing behaves like steering here.`;
      readout.innerHTML = `N = <b>${N}</b>, D = <b>${fmt(D, "m")}</b>, target at r = <b>${fmt(rt, "m")}</b>, θ = <b>${fmt(tht * 180 / Math.PI, "°")}</b><br>` +
        `Width in angle ≈ 0.886λ/(D cos θ) = <b>${fmt(hpbw, "°")}</b> (∝ 1/N) &nbsp;·&nbsp; ` +
        `F<sub>max</sub> ≈ 0.144·2D²cos²θ/λ = <b>${fmt(Fmax, "m")}</b> (∝ N²)<br>` + depth;
    }
    canvas.addEventListener("click", ev => {
      const rect = canvas.getBoundingClientRect();
      const x = X0 + ((ev.clientX - rect.left) / rect.width * W - PADL) / PW * (X1 - X0);
      const y = Y1 - ((ev.clientY - rect.top) / rect.height * H - 8) / PH * (Y1 - Y0);
      if (x > 0.4 && x <= X1 && y >= Y0 && y <= Y1) { state.tx = x; state.ty = y; render(); }
    });
    const mo = new MutationObserver(() => render());
    mo.observe(document.body, { attributes: true, attributeFilter: ["data-md-color-scheme"] });
    render();
  }

  // ------------------------------------------------------------ bootstrap
  const DEMOS = { wavefront: wavefrontDemo, beamfocus: beamDemo };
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
