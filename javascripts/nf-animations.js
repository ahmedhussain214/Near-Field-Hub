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
    const W = 760, H = 570, DPR = 2, PADL = 46, PADB = 26, PW = W - PADL - 8, PH = H - PADB - 8;
    const DBMIN = -25, NS = [32, 64, 128], FMIN = 1.0, SINF = 985;   // slider: log F up to 10 R_D, then infinity
    let X0 = 0, X1 = 8.1, Y0 = -0.4, Y1 = 5.6;                        // map extent in metres (zooms with F)
    const LUT = 4096, COS = new Float32Array(LUT), SIN = new Float32Array(LUT);
    for (let q = 0; q < LUT; q++) { COS[q] = Math.cos(2 * Math.PI * q / LUT); SIN[q] = Math.sin(2 * Math.PI * q / LUT); }
    const state = { iN: 2, th: 20, F: 4, play: null };
    const RDof = () => { const D = (NS[state.iN] - 1) * d; return 2 * D * D / lam; };
    const FTOP = () => 10 * RDof();
    const s2F = v => v > SINF ? Infinity : FMIN * Math.pow(FTOP() / FMIN, v / SINF);
    const F2s = F => !isFinite(F) ? 1000 : Math.round(SINF * Math.log(F / FMIN) / Math.log(FTOP() / FMIN));

    const canvas = el("canvas", { width: W * DPR, height: H * DPR, class: "nf-canvas nf-click" });
    const readout = el("div", { class: "nf-readout" });
    const fLabel = F => !isFinite(F) ? "∞ (steering)" : `${fmt(F, "m")} = ${fmt(F / RDof())} R<sub>D</sub>`;
    const sT = slider("Angle θ", 0, 90, 1, state.th, (v, o) => { stop(); state.th = v; o.textContent = v + "°"; schedule(); });
    const sF = slider("Focal distance F", 0, 1000, 1, 0, (v, o) => { stop(); state.F = s2F(v); o.innerHTML = fLabel(state.F); schedule(); });
    const sN = slider("Elements N", 0, NS.length - 1, 1, state.iN, (v, o) => { stop(); state.iN = v; o.textContent = NS[v]; if (isFinite(state.F)) state.F = Math.min(state.F, FTOP()); syncSliders(); schedule(); });
    sF.inp.value = F2s(state.F); sT.out.textContent = state.th + "°"; sF.out.innerHTML = fLabel(state.F); sN.out.textContent = NS[state.iN];
    const bSteer = el("button", { class: "md-button nf-btn", type: "button" }, ["▶ Sweep the angle (steering)"]);
    const bFocus = el("button", { class: "md-button nf-btn", type: "button" }, ["▶ Sweep the focus (focusing)"]);
    bSteer.addEventListener("click", () => start("steer"));
    bFocus.addEventListener("click", () => start("focus"));
    root.append(el("div", { class: "nf-controls" }, [sT.row, sF.row, sN.row]),
      el("div", { class: "nf-controls" }, [bSteer, bFocus]), canvas, readout,
      el("div", { class: "nf-caption" }, ["F runs on a log scale up to 10 R_D, ten times the Rayleigh distance; the right end (∞) steers. The map zooms with F. Click the map to place a focal point. ",
        "ULA at x = 0, drawn to scale; 28 GHz, d = λ/2. Colour: normalised gain in dB (parula); white line: −3 dB contour."]));

    const ctx = canvas.getContext("2d"); ctx.scale(DPR, DPR);
    const px = x => PADL + (x - X0) / (X1 - X0) * PW, py = y => 8 + (Y1 - y) / (Y1 - Y0) * PH;
    // upper quarter-plane: the array sits near the bottom-left corner, angles 0-90 degrees
    function setExtent() {
      if (isFinite(state.F)) { const R = Math.max(6, 1.35 * state.F); Y1 = 0.93 * R; Y0 = -0.07 * R; X1 = R * PW / PH; }
    }
    let raf = 0, tFull = 0;
    function schedule() {                       // quick preview now, full resolution when input pauses
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; render(3); });
      clearTimeout(tFull); tFull = setTimeout(() => render(1), 220);
    }
    function niceStep(span) { const r = span / 6, p = Math.pow(10, Math.floor(Math.log10(r))), m = r / p; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p; }
    const mfmt = v => Math.abs(v) >= 1000 ? (+(v / 1000).toPrecision(3)) + " km" : (Math.abs(v) < 1e-9 ? "0" : (+v.toPrecision(3)) + " m");

    function stop() { if (state.play) { cancelAnimationFrame(state.play.id); state.play = null; bSteer.classList.remove("md-button--primary"); bFocus.classList.remove("md-button--primary"); } }
    function syncSliders() {
      sT.inp.value = state.th; sT.out.textContent = Math.round(state.th) + "°";
      sF.inp.value = F2s(state.F); sF.out.innerHTML = fLabel(state.F);
    }
    function start(kind) {
      if (state.play) cancelAnimationFrame(state.play.id);
      const t0 = performance.now();
      if (kind === "steer") { state.F = Infinity; } else state.th = Math.min(70, state.th);
      (kind === "steer" ? bSteer : bFocus).classList.add("md-button--primary");
      state.play = { kind, id: 0 };
      const step = now => {
        const s = (now - t0) / 1000;
        if (kind === "steer") { state.th = 45 - 45 * Math.cos(s * 0.6); }
        else { const a = 0.5 - 0.5 * Math.cos(s * 0.6); state.F = 1.2 * Math.pow(FTOP() / 1.2, a); }
        syncSliders(); render(3);
        if (state.play && root.isConnected) state.play.id = requestAnimationFrame(step);
      };
      state.play.id = requestAnimationFrame(step);
    }

    let img = null, G = null, GWc = 0, GHc = 0;
    const off = document.createElement("canvas"), octx = off.getContext("2d");

    function render(q) {
      const T = theme();
      const GW = Math.round(PW / q), GH = Math.round(PH / q);
      if (GW !== GWc) { off.width = GW; off.height = GH; img = octx.createImageData(GW, GH); G = new Float32Array(GW * GH); GWc = GW; GHc = GH; }
      setExtent();
      const N = NS[state.iN], D = (N - 1) * d, tht = state.th * Math.PI / 180, Fc = state.F;
      const yn = new Float64Array(N), yy = new Float64Array(N), pw = new Float64Array(N);
      for (let n = 0; n < N; n++) { yn[n] = (n - (N - 1) / 2) * d; yy[n] = yn[n] * yn[n]; }
      if (!isFinite(Fc)) for (let n = 0; n < N; n++) pw[n] = -k * yn[n] * Math.sin(tht);
      else {
        const rt = Fc;
        for (let n = 0; n < N; n++) pw[n] = k * (Math.sqrt(rt * rt + yy[n] - 2 * rt * yn[n] * Math.sin(tht)) - rt);
      }
      const IL = LUT / (2 * Math.PI);
      for (let j = 0; j < GH; j++) {
        const y = Y1 - (j + 0.5) / GH * (Y1 - Y0);
        for (let i = 0; i < GW; i++) {
          const x = X0 + (i + 0.5) / GW * (X1 - X0), r = Math.hypot(x, y), s = y / r;
          const r2 = r * r, rs2 = 2 * r * s;
          let re = 0, im = 0;
          for (let n = 0; n < N; n++) {
            const ph = pw[n] - k * (Math.sqrt(r2 + yy[n] - rs2 * yn[n]) - r);
            let qq = (ph * IL) % LUT; if (qq < 0) qq += LUT; qq = qq | 0;
            re += COS[qq]; im += SIN[qq];
          }
          const g = (re * re + im * im) / (N * N);
          G[j * GW + i] = g;
          const c = cmap((10 * Math.log10(g + 1e-12) - DBMIN) / -DBMIN), p = 4 * (j * GW + i);
          img.data[p] = c[0]; img.data[p + 1] = c[1]; img.data[p + 2] = c[2]; img.data[p + 3] = 255;
        }
      }
      octx.putImageData(img, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.imageSmoothingEnabled = q > 1; ctx.drawImage(off, PADL, 8, PW, PH);

      // -3 dB contour
      const cx = i => PADL + (i + 0.5) / GW * PW, cy = j => 8 + (j + 0.5) / GH * PH;
      ctx.strokeStyle = "rgba(255,255,255,.95)"; ctx.lineWidth = 1.6; ctx.beginPath();
      for (let j = 0; j < GH - 1; j++) for (let i = 0; i < GW - 1; i++) {
        const a = G[j * GW + i], b = G[j * GW + i + 1], c = G[(j + 1) * GW + i + 1], e = G[(j + 1) * GW + i];
        const pts = [];
        const edge = (v1, v2, x1, y1, x2, y2) => {
          if ((v1 >= 0.5) !== (v2 >= 0.5)) { const t = (0.5 - v1) / (v2 - v1); pts.push([x1 + (x2 - x1) * t, y1 + (y2 - y1) * t]); }
        };
        edge(a, b, cx(i), cy(j), cx(i + 1), cy(j)); edge(b, c, cx(i + 1), cy(j), cx(i + 1), cy(j + 1));
        edge(e, c, cx(i), cy(j + 1), cx(i + 1), cy(j + 1)); edge(a, e, cx(i), cy(j), cx(i), cy(j + 1));
        for (let m = 0; m + 1 < pts.length; m += 2) { ctx.moveTo(pts[m][0], pts[m][1]); ctx.lineTo(pts[m + 1][0], pts[m + 1][1]); }
      }
      ctx.stroke();

      // steering direction (dashed ray), array, focal point
      const L = 3 * X1;
      ctx.save(); ctx.beginPath(); ctx.rect(PADL, 8, PW, PH); ctx.clip();
      ctx.setLineDash([6, 5]); ctx.strokeStyle = "rgba(255,255,255,.75)"; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(px(0), py(0)); ctx.lineTo(px(L * Math.cos(tht)), py(L * Math.sin(tht))); ctx.stroke();
      ctx.setLineDash([]); ctx.restore();
      ctx.fillStyle = "#ffffff"; ctx.fillRect(px(0), py(D / 2), 4, Math.max(3, py(-D / 2) - py(D / 2)));
      const RD = 2 * D * D / lam, Fmax = 0.144 * RD * Math.cos(tht) ** 2;
      // reference distances: F_max (along this angle) and the Rayleigh distance
      ctx.save(); ctx.beginPath(); ctx.rect(PADL, 8, PW, PH); ctx.clip();
      ctx.font = "600 11px Inter, sans-serif"; ctx.textBaseline = "middle";
      for (const [R0, lab, col] of [[Fmax, "Fₘₐₓ", "rgba(255,255,255,.8)"], [RD, "Rayleigh 2D²/λ", "rgba(255,210,120,.95)"]]) {
        if (R0 > X1 * 1.6) continue;
        ctx.setLineDash([3, 5]); ctx.strokeStyle = col; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(px(0), py(0), R0 / (X1 - X0) * PW, -Math.PI / 2, 0.02); ctx.stroke(); ctx.setLineDash([]);
        const a = 0.06, lx = px(R0 * Math.cos(a)), ly = py(R0 * Math.sin(a));
        if (lx < W - 90) { ctx.fillStyle = col; ctx.textAlign = "left"; ctx.fillText(lab, lx + 4, ly - 8); }
      }
      ctx.restore();
      let title, body;
      if (!isFinite(Fc)) {
        title = "Beam steering (F = ∞)";
        body = "Linear phase across the array: the energy flows along the ray at θ and never stops in range.";
      } else {
        const F = Fc, fx = px(F * Math.cos(tht)), fy = py(F * Math.sin(tht));
        ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(fx - 9, fy); ctx.lineTo(fx + 9, fy); ctx.moveTo(fx, fy - 9); ctx.lineTo(fx, fy + 9); ctx.stroke();
        if (F < Fmax) {
          const rn = F / (1 + F / Fmax), rf = F / (1 - F / Fmax);
          title = `Beam focusing at F = ${fmt(F, "m")}`;
          body = `Curved (lens-like) phase: the energy gathers in a focal spot from ${fmt(rn, "m")} to ${fmt(rf, "m")} and spreads again behind it.`;
        } else {
          title = `Focused at F = ${fmt(F, "m")}, beyond Fₘₐₓ ≈ ${fmt(Fmax, "m")}`;
          body = F > RD ? "Beyond the Rayleigh distance the phase curvature is negligible: focusing and steering give the same beam." : "The curvature is too weak to close the spot: the beam looks like a steered beam.";
        }
      }
      // label pill
      ctx.font = "600 13px Inter, sans-serif"; ctx.textBaseline = "middle"; ctx.textAlign = "left";
      const tw = ctx.measureText(title).width + 20;
      roundRect(ctx, PADL + 10, 18, tw, 26, 13); ctx.fillStyle = "rgba(0,0,0,.45)"; ctx.fill();
      ctx.fillStyle = "#fff"; ctx.fillText(title, PADL + 20, 31);
      // axes + colour bar
      ctx.fillStyle = T.muted; ctx.font = "500 11px Inter, sans-serif";
      const st = niceStep(X1);
      for (let xm = 0; xm <= X1 + 1e-9; xm += st) { ctx.textAlign = xm === 0 ? "left" : px(xm) > W - 30 ? "right" : "center"; ctx.fillText(mfmt(xm), px(xm), H - 12); }
      ctx.textAlign = "right";
      for (let ym = 0; ym <= Y1; ym += st) ctx.fillText(mfmt(ym).replace(" km", "k").replace(" m", ""), PADL - 6, py(ym));
      const bx0 = W - 8 - 150, by0 = 18;
      roundRect(ctx, bx0 - 10, by0 - 8, 152, 38, 6); ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.fill();
      for (let m = 0; m < 130; m++) { const c = cmap(m / 129); ctx.fillStyle = `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`; ctx.fillRect(bx0 + m, by0, 1.5, 9); }
      ctx.fillStyle = "#fff"; ctx.textAlign = "left"; ctx.fillText(DBMIN + " dB", bx0, by0 + 20);
      ctx.textAlign = "right"; ctx.fillText("0 dB", bx0 + 130, by0 + 20);

      readout.innerHTML = `<b>${title}.</b> ${body}<br>` +
        (Math.cos(tht) < 0.1 ? "<i>Near endfire (θ → 90°) the array looks very short, so the beam is wide and the formulas below break down.</i><br>" : "") + `N = <b>${N}</b>, aperture D = <b>${fmt(D, "m")}</b> · beamwidth ≈ <b>${fmt(0.886 * lam / (D * Math.cos(tht)) * 180 / Math.PI, "°")}</b> · ` +
        `focusing works up to F<sub>max</sub> ≈ <b>${fmt(Fmax, "m")}</b> · Rayleigh distance R<sub>D</sub> = <b>${fmt(RD, "m")}</b>`;
    }
    canvas.addEventListener("click", ev => {
      const rect = canvas.getBoundingClientRect();
      const x = X0 + ((ev.clientX - rect.left) / rect.width * W - PADL) / PW * (X1 - X0);
      const y = Y1 - ((ev.clientY - rect.top) / rect.height * H - 8) / PH * (Y1 - Y0);
      if (x > 0.4 && x <= X1 && y >= Y0 && y <= Y1) {
        if (state.play) { cancelAnimationFrame(state.play.id); state.play = null; }
        state.th = Math.max(0, Math.min(90, Math.round(Math.atan2(y, x) * 180 / Math.PI)));
        state.F = Math.min(FTOP(), Math.max(FMIN, Math.hypot(x, y))); stop(); syncSliders(); render(1);
      }
    });
    const mo = new MutationObserver(() => schedule());
    mo.observe(document.body, { attributes: true, attributeFilter: ["data-md-color-scheme"] });
    render(1);
  }

  // ------------------------------------------------------------ demo 3: array response (phase across the array)
  // Left: a ULA (N elements, d = lambda/2) and a user you can drag; rays from the user to each element.
  // Right: phase of each element of the array response relative to the array centre,
  // exact (spherical) vs far-field (planar). Distances in wavelengths.
  function arvDemo(root) {
    const W = 760, H = 400, DPR = 2, N = 10, dd = 0.5, D = (N - 1) * dd, RD = 2 * D * D;
    const yn = Array.from({ length: N }, (_, n) => (n - (N - 1) / 2) * dd);
    const ML = { x0: 10, x1: 372, y0: 16, y1: 372 }, XM = 52;            // left map: 0..XM lambda
    const sc = (ML.x1 - ML.x0) / XM, YM = (ML.y1 - ML.y0) / sc / 2;
    const PL = { x0: 452, x1: W - 14, y0: 30, y1: 350 };                // right plot
    const state = { x: 9, y: 4, drag: false, play: null };
    const canvas = el("canvas", { width: W * DPR, height: H * DPR, class: "nf-canvas" });
    const readout = el("div", { class: "nf-readout" });
    const bPlay = el("button", { class: "md-button nf-btn", type: "button" }, ["▶ Animate the user"]);
    bPlay.addEventListener("click", () => state.play ? stopPlay() : startPlay());
    root.append(el("div", { class: "nf-controls" }, [bPlay, el("span", { class: "nf-hint" }, ["or drag the user on the left"])]),
      canvas, readout,
      el("div", { class: "nf-caption" }, [`Left: a ${N}-element ULA (d = λ/2, aperture D = ${D} λ) and a user; lines show the path to each element. `,
        "Right: phase of each entry of the array response relative to the array centre. Distances in wavelengths."]));
    const ctx = canvas.getContext("2d"); ctx.scale(DPR, DPR);
    const mx = x => ML.x0 + x * sc, my = y => (ML.y0 + ML.y1) / 2 - y * sc;

    function stopPlay() { if (state.play) cancelAnimationFrame(state.play); state.play = null; bPlay.textContent = "▶ Animate the user"; }
    function startPlay() {
      const t0 = performance.now(); bPlay.textContent = "❚❚ Pause";
      const step = now => {
        const s = (now - t0) / 1000;
        const r = 2.2 * Math.pow(48 / 2.2, 0.5 - 0.5 * Math.cos(s * 0.45)), th = 0.75 * Math.sin(s * 0.33);
        state.x = r * Math.cos(th); state.y = r * Math.sin(th); draw();
        if (root.isConnected) state.play = requestAnimationFrame(step);
      };
      state.play = requestAnimationFrame(step);
    }
    function toWorld(ev) {
      const rc = canvas.getBoundingClientRect();
      const X = (ev.clientX - rc.left) / rc.width * W, Y = (ev.clientY - rc.top) / rc.height * H;
      return [(X - ML.x0) / sc, ((ML.y0 + ML.y1) / 2 - Y) / sc, X];
    }
    canvas.addEventListener("pointerdown", ev => {
      const [x, y, X] = toWorld(ev); if (X > ML.x1) return;
      stopPlay(); state.drag = true; canvas.setPointerCapture(ev.pointerId); move(x, y);
    });
    canvas.addEventListener("pointermove", ev => { if (state.drag) { const [x, y] = toWorld(ev); move(x, y); } });
    canvas.addEventListener("pointerup", () => { state.drag = false; });
    function move(x, y) { state.x = Math.min(XM - 1, Math.max(0.8, x)); state.y = Math.max(-YM + 1, Math.min(YM - 1, y)); draw(); }

    function draw() {
      const T = theme();
      const ux = state.x, uy = state.y, r = Math.hypot(ux, uy), th = Math.atan2(uy, ux);
      ctx.clearRect(0, 0, W, H);
      ctx.font = "500 11.5px Inter, sans-serif"; ctx.textBaseline = "middle";
      // ---- left: map
      roundRect(ctx, ML.x0, ML.y0, ML.x1 - ML.x0, ML.y1 - ML.y0, 8);
      ctx.fillStyle = T.panel; ctx.fill(); ctx.strokeStyle = T.border; ctx.stroke();
      ctx.save(); roundRect(ctx, ML.x0, ML.y0, ML.x1 - ML.x0, ML.y1 - ML.y0, 8); ctx.clip();
      // wavefronts from the user, one per wavelength
      const [wr, wg, wb] = T.wave;
      for (let m = 1; m < 80; m++) {
        ctx.beginPath(); ctx.arc(mx(ux), my(uy), m * sc, 0, 2 * Math.PI);
        ctx.strokeStyle = `rgba(${wr},${wg},${wb},${Math.max(0.06, 0.35 - m * 0.006)})`; ctx.lineWidth = 1; ctx.stroke();
      }
      // Rayleigh distance
      ctx.setLineDash([4, 4]); ctx.strokeStyle = T.plan; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.arc(mx(0), my(0), RD * sc, -Math.PI / 2, Math.PI / 2); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = T.plan; ctx.textAlign = "right"; ctx.fillText("2D²/λ", mx(RD) - 4, my(0) - 10);
      // rays to the elements
      ctx.strokeStyle = T.muted; ctx.lineWidth = 0.8;
      for (const y of yn) { ctx.beginPath(); ctx.moveTo(mx(ux), my(uy)); ctx.lineTo(mx(0), my(y)); ctx.stroke(); }
      ctx.restore();
      // array
      ctx.fillStyle = T.elem;
      for (const y of yn) { roundRect(ctx, mx(0) - 3, my(y) - 2.5, 6, 5, 1.2); ctx.fill(); }
      ctx.fillStyle = T.fg; ctx.textAlign = "left"; ctx.fillText("ULA", mx(0) + 6, my(D / 2) - 10);
      // user
      const gl = ctx.createRadialGradient(mx(ux), my(uy), 0, mx(ux), my(uy), 14);
      gl.addColorStop(0, T.src); gl.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(mx(ux), my(uy), 14, 0, 2 * Math.PI); ctx.fill();
      ctx.fillStyle = T.src; ctx.beginPath(); ctx.arc(mx(ux), my(uy), 5.5, 0, 2 * Math.PI); ctx.fill();
      ctx.fillStyle = T.fg; ctx.textAlign = "left";
      ctx.fillText(`user  (r = ${fmt(r)} λ, θ = ${fmt(th * 180 / Math.PI)}°)`, Math.min(mx(ux) + 10, ML.x1 - 175), my(uy) - 14);

      // ---- right: phase across the array
      const ex = yn.map(y => -360 * (Math.sqrt(r * r + y * y - 2 * r * y * Math.sin(th)) - r));  // exact, deg
      const pl = yn.map(y => 360 * y * Math.sin(th));                                       // planar, deg
      let m = 90; for (let n = 0; n < N; n++) m = Math.max(m, Math.abs(ex[n]), Math.abs(pl[n]));
      const st = m > 1200 ? 500 : m > 600 ? 250 : m > 250 ? 100 : 45;
      const YR = Math.ceil(m * 1.08 / st) * st;
      const px = n => PL.x0 + n / (N - 1) * (PL.x1 - PL.x0), py = v => (PL.y0 + PL.y1) / 2 - v / YR * (PL.y1 - PL.y0) / 2;
      roundRect(ctx, PL.x0 - 8, PL.y0 - 8, PL.x1 - PL.x0 + 16, PL.y1 - PL.y0 + 16, 6); ctx.fillStyle = T.panel; ctx.fill();
      ctx.strokeStyle = T.grid; ctx.lineWidth = 1; ctx.fillStyle = T.muted; ctx.textAlign = "right";
      for (let v = -YR; v <= YR + 1e-9; v += st) {
        ctx.beginPath(); ctx.moveTo(PL.x0 - 8, py(v)); ctx.lineTo(PL.x1 + 8, py(v)); ctx.stroke();
        ctx.fillText(v + "°", PL.x0 - 12, py(v));
      }
      ctx.textAlign = "center";
      for (let n = 0; n < N; n++) ctx.fillText(n + "", px(n), PL.y1 + 20);
      ctx.fillStyle = T.fg;
      ctx.fillText("element index n", (PL.x0 + PL.x1) / 2, H - 12);
      ctx.fillText("phase of the array response, relative to the centre", (PL.x0 + PL.x1) / 2, 12);
      // gap between the models (curvature)
      ctx.beginPath();
      for (let n = 0; n < N; n++) ctx.lineTo(px(n), py(ex[n]));
      for (let n = N - 1; n >= 0; n--) ctx.lineTo(px(n), py(pl[n]));
      ctx.closePath(); ctx.fillStyle = T.dark ? "rgba(255,179,71,.16)" : "rgba(224,123,0,.12)"; ctx.fill();
      ctx.setLineDash([7, 4]); ctx.strokeStyle = T.plan; ctx.lineWidth = 2.2; ctx.beginPath();
      for (let n = 0; n < N; n++) ctx.lineTo(px(n), py(pl[n]));
      ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = T.exact; ctx.lineWidth = 2.6; ctx.beginPath();
      for (let n = 0; n < N; n++) ctx.lineTo(px(n), py(ex[n]));
      ctx.stroke();
      ctx.fillStyle = T.exact;
      for (let n = 0; n < N; n++) { ctx.beginPath(); ctx.arc(px(n), py(ex[n]), 3.6, 0, 2 * Math.PI); ctx.fill(); }

      const dev = Math.max(...ex.map((v, n) => Math.abs(v - pl[n])));
      const s0 = ex[1] - ex[0], s1 = ex[N - 1] - ex[N - 2], sp = pl[1] - pl[0];
      const sw = (c, dash) => `<span style="display:inline-block;width:20px;height:0;border-top:3px ${dash ? "dashed" : "solid"} ${c};vertical-align:middle"></span>`;
      readout.innerHTML =
        `${sw(T.exact)} exact (spherical wave) &nbsp; ${sw(T.plan, 1)} far-field (planar) &nbsp; ` +
        `<span style="display:inline-block;width:14px;height:10px;background:${T.dark ? "rgba(255,179,71,.3)" : "rgba(224,123,0,.25)"};vertical-align:middle"></span> extra phase from curvature<br>` +
        `<span class="nf-badge ${r < RD ? "nf-nf" : "nf-ff"}">${r < RD ? "near field" : "far field"}</span> &nbsp;` +
        `largest gap between the models <b>${fmt(dev, "°")}</b> · phase step between neighbours: ` +
        `<b>${fmt(s0, "°")}</b> at one end, <b>${fmt(s1, "°")}</b> at the other (far field: <b>${fmt(sp, "°")}</b> everywhere)`;
    }
    const mo = new MutationObserver(() => draw());
    mo.observe(document.body, { attributes: true, attributeFilter: ["data-md-color-scheme"] });
    draw();
  }

  // ------------------------------------------------------------ bootstrap
  const DEMOS = { wavefront: wavefrontDemo, beamfocus: beamDemo, arv: arvDemo };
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
