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
        "Top: a point source radiates spherical waves; one ring per wavelength, drawn to scale. ",
        "Move the array (distance r) and watch the wavefront across it flatten. ",
        "Bottom: phase of the arriving wave across the aperture, relative to the array centre."])
    );
    const ctx = canvas.getContext("2d");
    ctx.scale(DPR, DPR);

    // layout
    const TOP = { y0: 24, y1: 244 }, yc = (TOP.y0 + TOP.y1) / 2, xs = 30, XMAX = W - 18;
    const BOT = { x0: 70, x1: W - 20, y0: 290, y1: 420 };
    const PMAX = 360;                                // degrees shown on the bottom axis
    const C_EX = "#3f51b5", C_FR = "#ef6c00", C_PL = "#009688";

    function draw() {
      const fg = cssVar("--md-default-fg-color", "#222");
      const D = state.D, r = state.r;
      const h = D * S, xa = xs + r * S, RD = 2 * D * D;
      ctx.clearRect(0, 0, W, H);
      ctx.font = "12px sans-serif"; ctx.textBaseline = "middle";

      // ---------- top panel
      ctx.save();
      ctx.beginPath(); ctx.rect(0, TOP.y0, W, TOP.y1 - TOP.y0); ctx.clip();
      // Rayleigh distance marker (region shading)
      const xRD = xs + RD * S;
      ctx.fillStyle = C_PL; ctx.globalAlpha = 0.07;
      if (xRD < XMAX) ctx.fillRect(xRD, TOP.y0, XMAX - xRD, TOP.y1 - TOP.y0);
      ctx.globalAlpha = 1;
      // travelling wavefronts
      const phase = (state.t * 0.35) % S;
      for (let m = 0; m < 40; m++) {
        const R = m * S + phase;
        if (R < 2) continue;
        if (R > XMAX - xs) break;
        ctx.beginPath(); ctx.arc(xs, yc, R, -Math.PI / 2, Math.PI / 2);
        ctx.strokeStyle = C_EX; ctx.globalAlpha = Math.max(0.18, Math.min(0.75, 40 / R));
        ctx.lineWidth = 1.3; ctx.stroke();
      }
      ctx.globalAlpha = 1;
      // source
      ctx.fillStyle = "#c62828"; ctx.beginPath(); ctx.arc(xs, yc, 5, 0, 2 * Math.PI); ctx.fill();
      // planar reference and exact front through the array centre
      const half = h / 2;
      ctx.setLineDash([5, 4]); ctx.strokeStyle = C_PL; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(xa, yc - half - 8); ctx.lineTo(xa, yc + half + 8); ctx.stroke();
      ctx.setLineDash([]);
      const aMax = Math.asin(Math.min(1, (half + 8) / (r * S)));
      ctx.beginPath(); ctx.arc(xs, yc, r * S, -aMax, aMax);
      ctx.strokeStyle = C_EX; ctx.lineWidth = 3; ctx.stroke();
      // array elements (half-wavelength spacing)
      const nEl = Math.max(2, Math.round(D / 0.5) + 1);
      ctx.fillStyle = fg;
      for (let i = 0; i < nEl; i++) {
        const yy = yc - half + i * h / (nEl - 1);
        ctx.fillRect(xa - 4, yy - 3, 8, 6);
      }
      ctx.restore();
      // labels live in strips above and below the top panel, never on top of the wave lines
      ctx.fillStyle = fg; ctx.textAlign = "center";
      ctx.fillText("source", xs + 4, TOP.y0 - 12);
      ctx.fillText("array", Math.min(Math.max(xa, xs + 62), XMAX - 20), TOP.y0 - 12);
      const yStrip = TOP.y1 + 14, xEnd = Math.min(xRD, XMAX);
      ctx.fillStyle = C_EX;
      if (xEnd - xs > 170) ctx.fillText("radiative near field (r < 2D²/λ)", (xs + xEnd) / 2, yStrip);
      if (xRD < XMAX - 150) { ctx.fillStyle = C_PL; ctx.fillText("far field", (xRD + XMAX) / 2, yStrip); }
      ctx.strokeStyle = fg; ctx.globalAlpha = 0.35; ctx.lineWidth = 1;
      if (xRD < XMAX) { ctx.beginPath(); ctx.moveTo(xRD, TOP.y1 + 4); ctx.lineTo(xRD, TOP.y1 + 24); ctx.stroke(); }
      ctx.globalAlpha = 1;

      // ---------- bottom panel: phase across the aperture
      const bx = y => BOT.x0 + (y / D + 0.5) * (BOT.x1 - BOT.x0);
      const by = deg => BOT.y1 - Math.min(deg, PMAX) / PMAX * (BOT.y1 - BOT.y0);
      ctx.strokeStyle = fg; ctx.globalAlpha = 0.15; ctx.lineWidth = 1;
      ctx.fillStyle = fg; ctx.textAlign = "right";
      for (const d of [0, 90, 180, 270, 360]) {
        ctx.beginPath(); ctx.moveTo(BOT.x0, by(d)); ctx.lineTo(BOT.x1, by(d)); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      for (const d of [0, 90, 180, 270, 360]) ctx.fillText(d + "°", BOT.x0 - 8, by(d));
      // pi/8 tolerance line
      ctx.setLineDash([3, 3]); ctx.strokeStyle = "#c62828"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(BOT.x0, by(22.5)); ctx.lineTo(BOT.x1, by(22.5)); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = fg; ctx.textAlign = "center";
      ctx.fillText("element position across the aperture", (BOT.x0 + BOT.x1) / 2, H - 12);
      ctx.save(); ctx.translate(16, (BOT.y0 + BOT.y1) / 2); ctx.rotate(-Math.PI / 2);
      ctx.fillText("phase deviation", 0, 0); ctx.restore();
      ctx.textAlign = "left"; ctx.fillText("−D/2", BOT.x0, BOT.y1 + 12);
      ctx.textAlign = "right"; ctx.fillText("+D/2", BOT.x1, BOT.y1 + 12);
      // curves
      const exact = y => 360 * (Math.sqrt(r * r + y * y) - r);
      const fres = y => 360 * y * y / (2 * r);
      ctx.save(); ctx.beginPath(); ctx.rect(BOT.x0, BOT.y0 - 2, BOT.x1 - BOT.x0, BOT.y1 - BOT.y0 + 4); ctx.clip();
      function curve(fn, color, dash, lw) {
        ctx.beginPath();
        for (let i = 0; i <= 160; i++) {
          const y = -D / 2 + D * i / 160;
          const X = bx(y), Y = BOT.y1 - fn(y) / PMAX * (BOT.y1 - BOT.y0);
          if (i === 0) ctx.moveTo(X, Y); else ctx.lineTo(X, Y);
        }
        ctx.setLineDash(dash); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.stroke(); ctx.setLineDash([]);
      }
      curve(() => 0, C_PL, [6, 4], 2.2);
      curve(fres, C_FR, [8, 4], 2.2);
      curve(exact, C_EX, [], 2.6);
      ctx.restore();

      // readout
      const ePl = exact(D / 2), eFr = Math.abs(exact(D / 2) - fres(D / 2));
      const region = r < 0.5 ? "reactive near field" : r < RD ? "radiative near field" : "far field";
      const sw = c => `<span style="display:inline-block;width:18px;height:3px;background:${c};vertical-align:middle"></span>`;
      readout.innerHTML =
        `${sw(C_EX)} exact (spherical) &nbsp; ${sw(C_FR)} Fresnel (parabolic) &nbsp; ${sw(C_PL)} planar &nbsp; ` +
        `<span style="color:#c62828">- - -</span> π/8 = 22.5° tolerance<br>` +
        `2D²/λ = <b>${fmt(RD)} λ</b> &nbsp;·&nbsp; curvature radius of the arriving front = <b>${fmt(r)} λ</b> ` +
        `&nbsp;→&nbsp; <span class="nf-badge ${r < RD ? "nf-nf" : "nf-ff"}">${region}</span><br>` +
        `Max phase error at the array edge: planar model <b>${fmt(ePl, "°")}</b>, Fresnel model <b>${fmt(eFr, "°")}</b>`;
    }
    function loop() { state.t++; draw(); if (root.isConnected) requestAnimationFrame(loop); }
    loop();
  }

  // ------------------------------------------------------------ demo 2: beam steering vs focusing
  const MAGMA = [[0, 0, 4], [40, 11, 84], [101, 21, 110], [159, 42, 99], [212, 72, 66], [245, 125, 21], [250, 193, 39], [252, 253, 191]];
  function cmap(t) {
    t = Math.min(1, Math.max(0, t)) * (MAGMA.length - 1);
    const i = Math.min(MAGMA.length - 2, Math.floor(t)), u = t - i, a = MAGMA[i], b = MAGMA[i + 1];
    return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
  }

  function beamDemo(root) {
    const f = 28e9, lam = C0 / f, k = 2 * Math.PI / lam;
    const X0 = 0.2, X1 = 16, Y0 = -4, Y1 = 6;           // metres
    const GW = 240, GH = 150;                            // compute grid
    const state = { N: 128, mode: "focus", tx: 4 * Math.cos(0.35), ty: 4 * Math.sin(0.35) };

    const canvas = el("canvas", { width: 760, height: 475, class: "nf-canvas nf-click" });
    const readout = el("div", { class: "nf-readout" });
    const sN = slider("Elements N", 16, 256, 16, state.N, (v, o) => { state.N = v; o.textContent = v; render(); });
    sN.out.textContent = state.N;
    const modeBtns = ["steer", "focus"].map(m => {
      const b = el("button", { class: "md-button nf-btn", type: "button" }, [m === "steer" ? "Beam steering (far-field)" : "Beam focusing (near-field)"]);
      b.addEventListener("click", () => { state.mode = m; render(); });
      return b;
    });
    root.append(el("div", { class: "nf-controls" }, [...modeBtns, sN.row]), canvas, readout,
      el("div", { class: "nf-caption" }, ["Click anywhere to move the target (cyan +). 28 GHz, d = λ/2, ULA on the left edge. ",
        "Colour: normalised array gain in dB (0 dB = full gain N)."]));

    const off = document.createElement("canvas"); off.width = GW; off.height = GH;
    const octx = off.getContext("2d"), img = octx.createImageData(GW, GH);
    const ctx = canvas.getContext("2d");

    function render() {
      modeBtns.forEach((b, i) => b.classList.toggle("md-button--primary", (i === 0) === (state.mode === "steer")));
      const N = state.N, d = lam / 2;
      const yn = new Float64Array(N);
      for (let n = 0; n < N; n++) yn[n] = (n - (N - 1) / 2) * d;
      const rt = Math.hypot(state.tx, state.ty), tht = Math.atan2(state.ty, state.tx);
      // phase of conj(w_n)
      const pw = new Float64Array(N);
      for (let n = 0; n < N; n++) {
        if (state.mode === "focus") {
          const rn = Math.sqrt(rt * rt + yn[n] * yn[n] - 2 * rt * yn[n] * Math.sin(tht));
          pw[n] = k * (rn - rt);
        } else pw[n] = -k * yn[n] * Math.sin(tht);
      }
      for (let j = 0; j < GH; j++) {
        const y = Y1 - (j + 0.5) / GH * (Y1 - Y0);
        for (let i = 0; i < GW; i++) {
          const x = X0 + (i + 0.5) / GW * (X1 - X0);
          const r = Math.hypot(x, y), s = y / r;
          let re = 0, im = 0;
          for (let n = 0; n < N; n++) {
            const rn = Math.sqrt(r * r + yn[n] * yn[n] - 2 * r * yn[n] * s);
            const ph = pw[n] - k * (rn - r);
            re += Math.cos(ph); im += Math.sin(ph);
          }
          const g = (re * re + im * im) / (N * N);
          const db = 10 * Math.log10(g + 1e-12);
          const c = cmap((db + 25) / 25), p = 4 * (j * GW + i);
          img.data[p] = c[0]; img.data[p + 1] = c[1]; img.data[p + 2] = c[2]; img.data[p + 3] = 255;
        }
      }
      octx.putImageData(img, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(off, 0, 0, canvas.width, canvas.height);

      // array + target overlay
      const sx = canvas.width / (X1 - X0), sy = canvas.height / (Y1 - Y0);
      const D = (N - 1) * d, py0 = (Y1 - 0) * sy;
      ctx.fillStyle = "#fff"; ctx.fillRect(0, py0 - Math.max(2, D / 2 * sy), 5, Math.max(4, D * sy));
      const tx = (state.tx - X0) * sx, ty = (Y1 - state.ty) * sy;
      ctx.strokeStyle = "#00e5ff"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(tx - 10, ty); ctx.lineTo(tx + 10, ty); ctx.moveTo(tx, ty - 10); ctx.lineTo(tx, ty + 10); ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,.85)"; ctx.font = "12px sans-serif";
      for (let xm = 2; xm < X1; xm += 2) ctx.fillText(xm + " m", (xm - X0) * sx - 8, canvas.height - 6);

      const RD = 2 * D * D / lam;
      readout.innerHTML = `N = <b>${N}</b>, D = <b>${fmt(D * 100, "cm")}</b>, 2D²/λ = <b>${fmt(RD, "m")}</b>, ` +
        `target at r = <b>${fmt(rt, "m")}</b>, θ = <b>${fmt(tht * 180 / Math.PI, "°")}</b>. ` +
        (rt < RD / 10 ? "Target is well inside the near field → focusing gives a finite <i>beam depth</i>."
          : "Target is beyond ≈ 2D²/(10λ): even a focused beam looks like a steered beam in range.");
    }
    canvas.addEventListener("click", ev => {
      const rect = canvas.getBoundingClientRect();
      const x = X0 + (ev.clientX - rect.left) / rect.width * (X1 - X0);
      const y = Y1 - (ev.clientY - rect.top) / rect.height * (Y1 - Y0);
      if (x > 0.3) { state.tx = x; state.ty = y; render(); }
    });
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
