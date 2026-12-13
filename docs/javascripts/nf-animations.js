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
  function wavefrontDemo(root) {
    const state = { f: 28e9, D: 0.5, logr: Math.log10(5), t: 0 };
    const canvas = el("canvas", { width: 760, height: 320, class: "nf-canvas" });
    const readout = el("div", { class: "nf-readout" });

    const freq = el("select", {}, [["3.5 GHz", 3.5e9], ["28 GHz", 28e9], ["100 GHz", 100e9], ["300 GHz", 300e9]]
      .map(([t, v]) => { const o = el("option", { value: v }, [t]); if (v === 28e9) o.selected = true; return o; }));
    freq.addEventListener("change", () => { state.f = +freq.value; });

    const sD = slider("Aperture D", 0.05, 2, 0.01, state.D, (v, o) => { state.D = v; o.textContent = fmt(v, "m"); });
    const sR = slider("Distance r", -0.3, 3, 0.01, state.logr, (v, o) => { state.logr = v; o.textContent = fmt(10 ** v, "m"); });
    sD.out.textContent = fmt(state.D, "m"); sR.out.textContent = fmt(10 ** state.logr, "m");

    root.append(
      el("div", { class: "nf-controls" }, [el("label", { class: "nf-ctrl" }, [el("span", {}, ["Carrier"]), freq]), sD.row, sR.row]),
      canvas, readout,
      el("div", { class: "nf-caption" }, ["Point source at broadside, distance r. The vertical axis is the array aperture (to scale); ",
        "the horizontal axis is stretched: one grid step = one wavelength λ, so you see the wavefront's deviation from a plane in units of λ. ",
        "Bold curve: one wavefront. Dashed line: what the planar (far-field) model assumes."])
    );

    const ctx = canvas.getContext("2d");
    const PX_PER_LAMBDA = 26;
    function draw() {
      const W = canvas.width, H = canvas.height;
      const fg = cssVar("--md-default-fg-color", "#222");
      const acc = cssVar("--md-primary-fg-color", "#3f51b5");
      const lam = C0 / state.f, D = state.D, r = 10 ** state.logr;
      const RD = 2 * D * D / lam, RF = 0.62 * Math.sqrt(D ** 3 / lam);
      const sMax = Math.sqrt(r * r + D * D / 4) - r;         // sagitta at the edge [m]
      const phaseDeg = 360 * sMax / lam;

      ctx.clearRect(0, 0, W, H);
      const x0 = 90, yc = H / 2, half = H * 0.42;             // array at x0, aperture spans 2*half px
      const yScale = half / (D / 2);

      // wavelength grid
      ctx.strokeStyle = fg; ctx.globalAlpha = 0.08; ctx.lineWidth = 1;
      for (let x = x0; x < W; x += PX_PER_LAMBDA) { ctx.beginPath(); ctx.moveTo(x, 10); ctx.lineTo(x, H - 10); ctx.stroke(); }
      ctx.globalAlpha = 1;

      // travelling wavefronts (moving toward the array, i.e. leftwards), clipped to the right of the array
      ctx.save(); ctx.beginPath(); ctx.rect(x0, 0, W - x0, H); ctx.clip();
      const shift = (state.t * 0.6) % PX_PER_LAMBDA;
      const HL = 3;                                            // highlighted front index
      for (let m = 0; m < 40; m++) {
        const base = x0 + m * PX_PER_LAMBDA - shift;
        if (base > W) break;
        ctx.beginPath();
        let first = true;
        for (let py = -half; py <= half; py += 2) {
          const yy = py / yScale;
          const s = (Math.sqrt(r * r + yy * yy) - r) / lam;   // extra path in wavelengths
          const px = base + s * PX_PER_LAMBDA;
          if (first) { ctx.moveTo(px, yc + py); first = false; } else ctx.lineTo(px, yc + py);
        }
        ctx.strokeStyle = acc; ctx.globalAlpha = m === HL ? 1 : 0.28;
        ctx.lineWidth = m === HL ? 3.2 : 1.4; ctx.stroke();
      }
      ctx.globalAlpha = 1;
      // planar reference: a flat front through the vertex of the highlighted front
      const baseHL = x0 + HL * PX_PER_LAMBDA - shift;
      ctx.setLineDash([6, 5]); ctx.strokeStyle = "#e91e63"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(baseHL, yc - half); ctx.lineTo(baseHL, yc + half); ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // array
      ctx.fillStyle = fg;
      ctx.fillRect(x0 - 10, yc - half, 8, 2 * half);
      ctx.font = "13px sans-serif"; ctx.textAlign = "center";
      ctx.save(); ctx.translate(x0 - 30, yc); ctx.rotate(-Math.PI / 2);
      ctx.fillText(`array, D = ${fmt(D, "m")}`, 0, 0); ctx.restore();
      ctx.textAlign = "left";
      ctx.fillText("source → (at r, off-canvas to the right)", W - 270, 22);

      const region = r < RF ? "reactive near field" : r < RD ? "radiative near field (Fresnel)" : "far field (Fraunhofer)";
      const ok = phaseDeg <= 22.5;
      readout.innerHTML =
        `λ = <b>${fmt(lam * 1000, "mm")}</b> &nbsp;·&nbsp; 0.62√(D³/λ) = <b>${fmt(RF, "m")}</b> &nbsp;·&nbsp; ` +
        `2D²/λ = <b>${fmt(RD, "m")}</b><br>` +
        `Max phase deviation from a plane at the edge: <b>${fmt(phaseDeg, "°")}</b> ` +
        `(${ok ? "≤" : ">"} 22.5° = π/8) &nbsp;→&nbsp; <span class="nf-badge ${r < RD ? "nf-nf" : "nf-ff"}">${region}</span>`;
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
