/*
 * nf-em.js -- interactive demos for the Electromagnetics category of the Near-Field Hub.
 *
 *   <div class="nf-demo" data-demo="gauss-e"></div>      Gauss's law (electric)
 *   <div class="nf-demo" data-demo="gauss-b"></div>      Gauss's law for magnetism
 *   <div class="nf-demo" data-demo="faraday"></div>      Faraday's law
 *   <div class="nf-demo" data-demo="ampere"></div>       Ampere-Maxwell law
 *   <div class="nf-demo" data-demo="em-wave"></div>      plane EM wave
 *   <div class="nf-demo" data-demo="dipole"></div>       Hertzian dipole: near and far field
 *   <div class="nf-demo" data-demo="nf-scan"></div>      near-field antenna measurement
 *   <div class="nf-demo" data-demo="eh-dipole"></div>    E and H of a dipole versus kr
 *   <div class="nf-demo" data-demo="aperture-regions"></div>  aperture field versus distance
 *   <div class="nf-demo" data-demo="wire-pattern"></div> wire dipole: pattern, directivity, gain
 *   <div class="nf-demo" data-demo="iso-sources"></div>  isotropic point sources and their superposition
 *   <div class="nf-demo" data-demo="array-factor"></div> array factor and near-field array factor
 *
 * Self-contained: shares only the CSS classes of nf-animations.js.
 */
(function () {
  "use strict";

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
  function slider(label, min, max, step, value, oninput) {
    const out = el("span", { class: "nf-val" });
    const inp = el("input", { type: "range", min, max, step, value });
    inp.addEventListener("input", () => oninput(+inp.value, out));
    return { row: el("label", { class: "nf-ctrl" }, [el("span", {}, [label]), inp, out]), inp, out };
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
      border: "rgba(255,255,255,.12)", E: "#7cb4ff", H: "#ff7b8a", pos: "#ff7b8a", neg: "#7cb4ff", line: "rgba(230,237,243,.45)",
      acc: "#3dd6c6", amber: "#ffb347", violet: "#c39bff"
    } : {
      dark, fg: "#1f2933", muted: "rgba(31,41,51,.6)", grid: "rgba(15,44,76,.08)", panel: "rgba(15,44,76,.025)",
      border: "rgba(15,44,76,.14)", E: "#1d4ed8", H: "#c2185b", pos: "#d6336c", neg: "#1d4ed8", line: "rgba(15,44,76,.42)",
      acc: "#0f9d94", amber: "#e07b00", violet: "#6a1b9a"
    };
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function arrow(ctx, x0, y0, x1, y1, head) {
    const a = Math.atan2(y1 - y0, x1 - x0), h = head || 6;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x1, y1);
    ctx.lineTo(x1 - h * Math.cos(a - 0.45), y1 - h * Math.sin(a - 0.45));
    ctx.lineTo(x1 - h * Math.cos(a + 0.45), y1 - h * Math.sin(a + 0.45)); ctx.closePath(); ctx.fill();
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
  function onTheme(fn) {
    new MutationObserver(fn).observe(document.body, { attributes: true, attributeFilter: ["data-md-color-scheme"] });
  }
  function runLoop(root, step) {           // animation loop that pauses when the demo is off screen
    let visible = true, last = performance.now();
    if ("IntersectionObserver" in window) new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(root);
    function f(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (visible) step(dt);
      if (root.isConnected) requestAnimationFrame(f);
    }
    requestAnimationFrame(f);
  }
  // marching squares: draws the contour g = level of a grid G (nx by ny) mapped by X(i), Y(j)
  function contour(ctx, G, nx, ny, level, X, Y) {
    ctx.beginPath();
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const a = G[j * nx + i], b = G[j * nx + i + 1], c = G[(j + 1) * nx + i + 1], d = G[(j + 1) * nx + i];
      const p = [];
      const e = (v1, v2, x1, y1, x2, y2) => {
        if ((v1 >= level) !== (v2 >= level)) { const t = (level - v1) / (v2 - v1); p.push(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t); }
      };
      e(a, b, X(i), Y(j), X(i + 1), Y(j)); e(b, c, X(i + 1), Y(j), X(i + 1), Y(j + 1));
      e(d, c, X(i), Y(j + 1), X(i + 1), Y(j + 1)); e(a, d, X(i), Y(j), X(i), Y(j + 1));
      for (let m = 0; m + 3 < p.length; m += 4) { ctx.moveTo(p[m], p[m + 1]); ctx.lineTo(p[m + 2], p[m + 3]); }
    }
    ctx.stroke();
  }
  // small time-series / x-y plot inside a box
  function plotBox(ctx, T, B, title) {
    roundRect(ctx, B.x0 - 6, B.y0 - 6, B.x1 - B.x0 + 12, B.y1 - B.y0 + 12, 6); ctx.fillStyle = T.panel; ctx.fill();
    ctx.strokeStyle = T.grid; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(B.x0, (B.y0 + B.y1) / 2); ctx.lineTo(B.x1, (B.y0 + B.y1) / 2); ctx.stroke();
    if (title) { ctx.fillStyle = T.fg; ctx.font = "600 11.5px Inter, sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic"; ctx.fillText(title, B.x0, B.y0 - 10); }
  }
  function trace(ctx, B, data, vmax, color, lw, dash) {
    ctx.strokeStyle = color; ctx.lineWidth = lw || 2; ctx.setLineDash(dash || []); ctx.beginPath();
    const n = data.length, ym = (B.y0 + B.y1) / 2, hh = (B.y1 - B.y0) / 2;
    for (let i = 0; i < n; i++) {
      const x = B.x0 + i / (n - 1) * (B.x1 - B.x0), y = ym - Math.max(-1.05, Math.min(1.05, data[i] / vmax)) * hh;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.stroke(); ctx.setLineDash([]);
  }
  const swatch = (c, dash) => `<span style="display:inline-block;width:20px;height:0;border-top:3px ${dash ? "dashed" : "solid"} ${c};vertical-align:middle"></span>`;

  // ================================================================== 1. Gauss's law (electric)
  // 2D slice through infinitely long line charges: E = sum q (r - ri)/|r - ri|^2, so the flux through
  // any closed curve equals 2*pi*q_enclosed exactly (the 2D form of Gauss's law).
  function gaussE(root) {
    const W = 760, H = 430, S = 46, OX = W / 2, OY = H / 2;
    const charges = [{ x: -3.2, y: 0.4, q: 2 }, { x: 0.6, y: -1.2, q: -1 }, { x: 3.4, y: 1.2, q: 1 }];
    const surf = { x: -2.6, y: 0.3, R: 1.6 };
    const sR = slider("Surface radius", 0.4, 4.2, 0.05, surf.R, (v, o) => { surf.R = v; o.textContent = fmt(v); draw(); });
    sR.out.textContent = fmt(surf.R);
    const { canvas, ctx, readout } = setup(root, W, H, [sR.row, el("span", { class: "nf-hint" }, ["drag the charges or the dashed surface"])],
      "Field lines start on positive charges and end on negative ones. Arrows on the dashed closed surface show the outward (red) or inward (blue) normal field. Drawn as a 2D slice through line charges, where Gauss's law holds exactly.");
    const P = pointer(canvas, W, H);
    const wx = X => (X - OX) / S, wy = Y => (OY - Y) / S, sx = x => OX + x * S, sy = y => OY - y * S;
    function E(x, y) {
      let ex = 0, ey = 0;
      for (const c of charges) { const dx = x - c.x, dy = y - c.y, r2 = dx * dx + dy * dy + 1e-4; ex += c.q * dx / r2; ey += c.q * dy / r2; }
      return [ex, ey];
    }
    let drag = null;
    canvas.style.touchAction = "none";
    canvas.addEventListener("pointerdown", ev => {
      const [X, Y] = P(ev), x = wx(X), y = wy(Y);
      drag = null;
      for (const c of charges) if (Math.hypot(x - c.x, y - c.y) < 0.45) drag = { o: c, dx: c.x - x, dy: c.y - y };
      if (!drag && Math.abs(Math.hypot(x - surf.x, y - surf.y) - surf.R) < 0.5 || (!drag && Math.hypot(x - surf.x, y - surf.y) < surf.R))
        drag = { o: surf, dx: surf.x - x, dy: surf.y - y };
      if (drag) canvas.setPointerCapture(ev.pointerId);
    });
    canvas.addEventListener("pointermove", ev => {
      if (!drag) return; const [X, Y] = P(ev);
      drag.o.x = Math.max(-7.6, Math.min(7.6, wx(X) + drag.dx)); drag.o.y = Math.max(-4.2, Math.min(4.2, wy(Y) + drag.dy)); draw();
    });
    canvas.addEventListener("pointerup", () => { drag = null; });

    function draw() {
      const T = theme();
      ctx.clearRect(0, 0, W, H);
      roundRect(ctx, 1, 1, W - 2, H - 2, 8); ctx.fillStyle = T.panel; ctx.fill(); ctx.strokeStyle = T.border; ctx.stroke();
      ctx.save(); roundRect(ctx, 1, 1, W - 2, H - 2, 8); ctx.clip();
      // field lines from positive charges (and from negative ones when the net charge is negative)
      ctx.strokeStyle = T.line; ctx.lineWidth = 1.1;
      for (const c of charges) {
        const n = Math.round(Math.abs(c.q) * 10), dir = Math.sign(c.q);
        for (let m = 0; m < n; m++) {
          let x = c.x + 0.12 * Math.cos(2 * Math.PI * (m + 0.5) / n), y = c.y + 0.12 * Math.sin(2 * Math.PI * (m + 0.5) / n);
          if (dir < 0 && charges.reduce((s, o) => s + o.q, 0) >= 0) continue;
          ctx.beginPath(); ctx.moveTo(sx(x), sy(y));
          for (let s = 0; s < 900; s++) {
            const [ex, ey] = E(x, y), m2 = Math.hypot(ex, ey) || 1;
            const h = 0.05 * dir;
            const mx = x + 0.5 * h * ex / m2, my = y + 0.5 * h * ey / m2;
            const [ex2, ey2] = E(mx, my), m3 = Math.hypot(ex2, ey2) || 1;
            x += h * ex2 / m3; y += h * ey2 / m3;
            ctx.lineTo(sx(x), sy(y));
            if (Math.abs(x) > 9 || Math.abs(y) > 5.5) break;
            if (charges.some(o => o !== c && Math.sign(o.q) === -dir && Math.hypot(x - o.x, y - o.y) < 0.1)) break;
          }
          ctx.stroke();
        }
      }
      // closed surface and normal-field arrows
      ctx.setLineDash([6, 4]); ctx.strokeStyle = T.fg; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(sx(surf.x), sy(surf.y), surf.R * S, 0, 2 * Math.PI); ctx.stroke(); ctx.setLineDash([]);
      let flux = 0; const NQ = 1440;
      for (let i = 0; i < NQ; i++) {
        const a = 2 * Math.PI * (i + 0.5) / NQ, nx = Math.cos(a), ny = Math.sin(a);
        const [ex, ey] = E(surf.x + surf.R * nx, surf.y + surf.R * ny);
        flux += (ex * nx + ey * ny) * surf.R * 2 * Math.PI / NQ;
      }
      for (let i = 0; i < 28; i++) {
        const a = 2 * Math.PI * i / 28, nx = Math.cos(a), ny = Math.sin(a);
        const x = surf.x + surf.R * nx, y = surf.y + surf.R * ny;
        const [ex, ey] = E(x, y), en = ex * nx + ey * ny;
        const L = Math.max(-26, Math.min(26, en * 14));
        if (Math.abs(L) < 2) continue;
        ctx.strokeStyle = ctx.fillStyle = en > 0 ? T.pos : T.neg; ctx.lineWidth = 1.8;
        arrow(ctx, sx(x), sy(y), sx(x) + L * nx, sy(y) - L * ny, 5);
      }
      // charges
      for (const c of charges) {
        ctx.fillStyle = c.q > 0 ? T.pos : T.neg;
        ctx.beginPath(); ctx.arc(sx(c.x), sy(c.y), 11 + 2 * Math.abs(c.q), 0, 2 * Math.PI); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.font = "700 13px Inter, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText((c.q > 0 ? "+" : "−") + Math.abs(c.q), sx(c.x), sy(c.y) + 0.5);
      }
      ctx.restore();
      const qin = charges.filter(c => Math.hypot(c.x - surf.x, c.y - surf.y) < surf.R).reduce((s, c) => s + c.q, 0);
      const onEdge = charges.some(c => Math.abs(Math.hypot(c.x - surf.x, c.y - surf.y) - surf.R) < 0.12);
      readout.innerHTML = `Net flux out of the surface ∮E·n dl = <b>${fmt(flux / (2 * Math.PI))}</b> × 2π &nbsp;·&nbsp; enclosed charge = <b>${qin}</b>` +
        (onEdge ? " &nbsp;<i>(a charge sits on the surface; move it off)</i>" : " &nbsp;→&nbsp; <b>they always match</b>, wherever the charges outside are.");
    }
    onTheme(draw); draw();
  }

  // ================================================================== 2. Gauss's law for magnetism
  // Cross-section of a current loop: two antiparallel line currents. Field lines are contours of A_z.
  function gaussB(root) {
    const W = 760, H = 430, S = 46, OX = W / 2, OY = H / 2;
    const wires = [{ x: 0, y: 1.2, I: 1 }, { x: 0, y: -1.2, I: -1 }];
    const surf = { x: 1.6, y: 1.0, R: 1.5 };
    const sR = slider("Surface radius", 0.4, 4.2, 0.05, surf.R, (v, o) => { surf.R = v; o.textContent = fmt(v); draw(); });
    sR.out.textContent = fmt(surf.R);
    const { canvas, ctx, readout } = setup(root, W, H, [sR.row, el("span", { class: "nf-hint" }, ["drag the dashed surface anywhere"])],
      "Cross-section of a current loop (⊙ current out of the page, ⊗ into it). Magnetic field lines close on themselves, so every line that enters a closed surface also leaves it.");
    const P = pointer(canvas, W, H);
    const wx = X => (X - OX) / S, wy = Y => (OY - Y) / S, sx = x => OX + x * S, sy = y => OY - y * S;
    const B = (x, y) => { let bx = 0, by = 0; for (const w of wires) { const dx = x - w.x, dy = y - w.y, r2 = dx * dx + dy * dy + 1e-4; bx += -w.I * dy / r2; by += w.I * dx / r2; } return [bx, by]; };
    const A = (x, y) => wires.reduce((s, w) => s - w.I * 0.5 * Math.log((x - w.x) ** 2 + (y - w.y) ** 2 + 1e-4), 0);
    const nx = 230, ny = 132, G = new Float32Array(nx * ny);
    const gx = i => -8.3 + i / (nx - 1) * 16.6, gy = j => 4.7 - j / (ny - 1) * 9.4;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) G[j * nx + i] = A(gx(i), gy(j));
    let drag = null;
    canvas.style.touchAction = "none";
    canvas.addEventListener("pointerdown", ev => { const [X, Y] = P(ev), x = wx(X), y = wy(Y); drag = { dx: surf.x - x, dy: surf.y - y }; canvas.setPointerCapture(ev.pointerId); });
    canvas.addEventListener("pointermove", ev => { if (!drag) return; const [X, Y] = P(ev); surf.x = Math.max(-7.5, Math.min(7.5, wx(X) + drag.dx)); surf.y = Math.max(-4, Math.min(4, wy(Y) + drag.dy)); draw(); });
    canvas.addEventListener("pointerup", () => { drag = null; });
    function draw() {
      const T = theme();
      ctx.clearRect(0, 0, W, H);
      roundRect(ctx, 1, 1, W - 2, H - 2, 8); ctx.fillStyle = T.panel; ctx.fill(); ctx.strokeStyle = T.border; ctx.stroke();
      ctx.save(); roundRect(ctx, 1, 1, W - 2, H - 2, 8); ctx.clip();
      ctx.strokeStyle = T.line; ctx.lineWidth = 1.1;
      for (let L = -2.4; L <= 2.41; L += 0.3) contour(ctx, G, nx, ny, L, i => sx(gx(i)), j => sy(gy(j)));
      ctx.setLineDash([6, 4]); ctx.strokeStyle = T.fg; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(sx(surf.x), sy(surf.y), surf.R * S, 0, 2 * Math.PI); ctx.stroke(); ctx.setLineDash([]);
      let fout = 0, fin = 0; const NQ = 1440;
      for (let i = 0; i < NQ; i++) {
        const a = 2 * Math.PI * (i + 0.5) / NQ, ux = Math.cos(a), uy = Math.sin(a);
        const [bx, by] = B(surf.x + surf.R * ux, surf.y + surf.R * uy), bn = (bx * ux + by * uy) * surf.R * 2 * Math.PI / NQ;
        if (bn > 0) fout += bn; else fin -= bn;
      }
      for (let i = 0; i < 28; i++) {
        const a = 2 * Math.PI * i / 28, ux = Math.cos(a), uy = Math.sin(a), x = surf.x + surf.R * ux, y = surf.y + surf.R * uy;
        const [bx, by] = B(x, y), bn = bx * ux + by * uy, L = Math.max(-26, Math.min(26, bn * 18));
        if (Math.abs(L) < 2) continue;
        ctx.strokeStyle = ctx.fillStyle = bn > 0 ? T.pos : T.neg; ctx.lineWidth = 1.8;
        arrow(ctx, sx(x), sy(y), sx(x) + L * ux, sy(y) - L * uy, 5);
      }
      for (const w of wires) {
        const X = sx(w.x), Y = sy(w.y);
        ctx.fillStyle = T.dark ? "#2a3340" : "#fff"; ctx.strokeStyle = T.fg; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(X, Y, 11, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
        ctx.fillStyle = T.fg;
        if (w.I > 0) { ctx.beginPath(); ctx.arc(X, Y, 3.2, 0, 2 * Math.PI); ctx.fill(); }
        else { ctx.beginPath(); ctx.moveTo(X - 6, Y - 6); ctx.lineTo(X + 6, Y + 6); ctx.moveTo(X + 6, Y - 6); ctx.lineTo(X - 6, Y + 6); ctx.stroke(); }
      }
      ctx.restore();
      readout.innerHTML = `Flux leaving the surface <b>${fmt(fout)}</b> · flux entering <b>${fmt(fin)}</b> · net ∮B·n dl = <b>${fmt(fout - fin)}</b> ` +
        `&nbsp;→&nbsp; always zero: there are no magnetic charges for field lines to start or end on.`;
    }
    onTheme(draw); draw();
  }

  // ================================================================== 3. Faraday's law
  function faraday(root) {
    const W = 760, H = 380;
    const st = { t: 0, speed: 1, run: true, x: 0, hist: [] };
    const sV = slider("Magnet speed", 0.2, 2.5, 0.05, st.speed, (v, o) => { st.speed = v; o.textContent = fmt(v) + "×"; });
    sV.out.textContent = "1.00×";
    const bP = button("❚❚ Pause", () => { st.run = !st.run; bP.textContent = st.run ? "❚❚ Pause" : "▶ Play"; });
    const { ctx, readout } = setup(root, W, H, [sV.row, bP],
      "A magnet moves back and forth through a coil. The coil only produces a voltage while the flux through it is changing: EMF = −dΦ/dt. Faster motion means a larger voltage.");
    const L = { x0: 20, x1: 380, y0: 20, y1: 360 }, cx = 230, a = 1;                       // coil at x = cx (pixels), radius a (units)
    const flux = d => a * a / Math.pow(a * a + d * d, 1.5);                                    // on-axis dipole flux through the loop
    const PB1 = { x0: 430, x1: W - 20, y0: 52, y1: 168 }, PB2 = { x0: 430, x1: W - 20, y0: 232, y1: 348 };
    runLoop(root, dt => { if (st.run) { st.t += dt * st.speed; } draw(dt); });
    function draw() {
      const T = theme();
      const d = 2.6 * Math.sin(st.t * 1.6);                         // magnet centre relative to the coil (units)
      const v = 2.6 * 1.6 * Math.cos(st.t * 1.6) * st.speed;         // velocity (units/s)
      const ph = flux(d), dphdd = -3 * a * a * d / Math.pow(a * a + d * d, 2.5);
      const emf = -dphdd * v;                                        // -dPhi/dt
      if (st.run) { st.hist.push([ph, emf]); if (st.hist.length > 260) st.hist.shift(); }
      ctx.clearRect(0, 0, W, H);
      roundRect(ctx, L.x0, L.y0, L.x1 - L.x0, L.y1 - L.y0, 8); ctx.fillStyle = T.panel; ctx.fill(); ctx.strokeStyle = T.border; ctx.stroke();
      const px = u => cx + u * 46, cy = 190;
      // field lines of the magnet (simple dipole sketch)
      const mx = px(d);
      ctx.strokeStyle = T.line; ctx.lineWidth = 1;
      for (const s of [0.6, 1.1, 1.8, 2.8]) {
        ctx.beginPath(); ctx.ellipse(mx, cy - s * 30, s * 46, s * 30, 0, 0, 2 * Math.PI); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(mx, cy + s * 30, s * 46, s * 30, 0, 0, 2 * Math.PI); ctx.stroke();
      }
      // coil: back half, magnet, front half
      ctx.lineWidth = 4; ctx.strokeStyle = T.amber;
      ctx.beginPath(); ctx.ellipse(cx, cy, 16, 62, 0, Math.PI / 2, 3 * Math.PI / 2); ctx.stroke();
      ctx.fillStyle = "#c62828"; ctx.fillRect(mx - 44, cy - 14, 44, 28);
      ctx.fillStyle = "#1565c0"; ctx.fillRect(mx, cy - 14, 44, 28);
      ctx.fillStyle = "#fff"; ctx.font = "700 13px Inter, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("N", mx - 22, cy); ctx.fillText("S", mx + 22, cy);
      ctx.lineWidth = 4; ctx.strokeStyle = T.amber;
      ctx.beginPath(); ctx.ellipse(cx, cy, 16, 62, 0, -Math.PI / 2, Math.PI / 2); ctx.stroke();
      // induced current arrow on the coil (direction follows the sign of the EMF)
      const mag = Math.min(1, Math.abs(emf) / 2.2);
      if (mag > 0.05) {
        ctx.strokeStyle = ctx.fillStyle = T.acc; ctx.lineWidth = 2 + 2 * mag;
        const y0 = cy - 70 * Math.sign(emf), y1 = cy - 70 * Math.sign(emf);
        arrow(ctx, cx - 26 * Math.sign(emf), y0, cx + 26 * Math.sign(emf), y1, 8);
        ctx.fillStyle = T.acc; ctx.font = "600 11px Inter, sans-serif"; ctx.textAlign = "center";
        ctx.fillText("induced current", cx, y0 - 12 * Math.sign(emf) - (emf < 0 ? -4 : 0));
      }
      // meter
      ctx.fillStyle = T.fg; ctx.font = "500 12px Inter, sans-serif"; ctx.textAlign = "center";
      ctx.fillText("coil", cx, cy + 86);
      const gx = 90, gy = 312;
      ctx.strokeStyle = T.fg; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(gx, gy, 30, Math.PI, 2 * Math.PI); ctx.stroke();
      const ang = -Math.PI / 2 + Math.max(-1.2, Math.min(1.2, emf * 0.55));
      ctx.strokeStyle = T.acc; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + 26 * Math.cos(ang), gy + 26 * Math.sin(ang)); ctx.stroke();
      ctx.fillStyle = T.muted; ctx.fillText("voltmeter", gx, gy + 16);
      // plots
      plotBox(ctx, T, PB1, "Magnetic flux through the coil, Φ");
      plotBox(ctx, T, PB2, "Induced voltage, EMF = −dΦ/dt");
      trace(ctx, PB1, st.hist.map(h => h[0] - 0.5), 0.55, T.H, 2.2);
      trace(ctx, PB2, st.hist.map(h => h[1]), 4.5, T.acc, 2.2);
      readout.innerHTML = `${swatch(T.H)} flux Φ &nbsp; ${swatch(T.acc)} EMF. The voltage peaks when the flux changes fastest (magnet entering or leaving the coil), ` +
        `and is zero at the turning points and when the magnet is centred in the coil.`;
    }
    onTheme(draw);
  }

  // ================================================================== 4. Ampere-Maxwell law
  function ampere(root) {
    const W = 760, H = 400;
    const st = { t: 0, run: true, disp: true };
    const bP = button("❚❚ Pause", () => { st.run = !st.run; bP.textContent = st.run ? "❚❚ Pause" : "▶ Play"; });
    const bD = button("Displacement current: ON", () => { st.disp = !st.disp; bD.textContent = "Displacement current: " + (st.disp ? "ON" : "OFF"); bD.classList.toggle("md-button--primary", st.disp); });
    bD.classList.add("md-button--primary");
    const { ctx, readout } = setup(root, W, H, [bP, bD],
      "An alternating current charges and discharges a capacitor. A magnetic field circles the wire (conduction current) and also the gap between the plates, where no charge flows, because the changing electric field acts as a displacement current ε₀ ∂E/∂t.");
    const PB1 = { x0: 470, x1: W - 20, y0: 52, y1: 168 }, PB2 = { x0: 470, x1: W - 20, y0: 238, y1: 354 };
    const hist = [];
    runLoop(root, dt => { if (st.run) st.t += dt; draw(); });
    function ring(T, x, cy, amp, label) {
      // a B-field ring seen in perspective around the axis, with an arrow showing its direction
      const a = Math.abs(amp); if (a < 0.03) return;
      ctx.strokeStyle = ctx.fillStyle = T.H; ctx.globalAlpha = 0.25 + 0.75 * a; ctx.lineWidth = 1 + 2.2 * a;
      const s = Math.sign(amp);
      for (const R of [34, 54]) {
        ctx.beginPath(); ctx.ellipse(x, cy, 11, R, 0, 0, 2 * Math.PI); ctx.stroke();
        // arrowheads on the front (right) and back (left) of the ring show the circulation
        arrow(ctx, x + 11, cy + 10 * s, x + 11, cy - 10 * s, 7);
        arrow(ctx, x - 11, cy - R * 0.7 * s, x - 11, cy - R * 0.7 * s + 0.01 * s, 6);
      }
      ctx.globalAlpha = 1;
      if (label) { ctx.fillStyle = T.H; ctx.font = "600 11.5px Inter, sans-serif"; ctx.textAlign = "center"; ctx.fillText(label, x, cy + 74); }
    }
    function draw() {
      const T = theme(), w = 2.2, I = Math.cos(w * st.t), q = Math.sin(w * st.t);     // I = dq/dt (scaled)
      if (st.run) { hist.push([I, q]); if (hist.length > 260) hist.shift(); }
      ctx.clearRect(0, 0, W, H);
      roundRect(ctx, 10, 20, 440, 360, 8); ctx.fillStyle = T.panel; ctx.fill(); ctx.strokeStyle = T.border; ctx.stroke();
      const cy = 190, pl = 214, pr = 282;
      // wires
      ctx.strokeStyle = T.fg; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(24, cy); ctx.lineTo(pl, cy); ctx.moveTo(pr, cy); ctx.lineTo(436, cy); ctx.stroke();
      // plates with charge
      ctx.fillStyle = T.fg; ctx.fillRect(pl - 4, cy - 70, 5, 140); ctx.fillRect(pr - 1, cy - 70, 5, 140);
      ctx.font = "700 12px Inter, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      const nq = Math.round(Math.abs(q) * 5);
      for (let i = 0; i < nq; i++) {
        const y = cy - 56 + i * 28;
        ctx.fillStyle = q > 0 ? T.pos : T.neg; ctx.fillText(q > 0 ? "+" : "−", pl - 12, y);
        ctx.fillStyle = q > 0 ? T.neg : T.pos; ctx.fillText(q > 0 ? "−" : "+", pr + 12, y);
      }
      // E field in the gap
      ctx.strokeStyle = ctx.fillStyle = T.E; ctx.lineWidth = 1.6;
      if (Math.abs(q) > 0.05) for (let i = 0; i < 5; i++) {
        const y = cy - 56 + i * 28, s = Math.sign(q);
        ctx.globalAlpha = Math.abs(q); arrow(ctx, pl + 2 + (s < 0 ? 22 : 0), y, pl + 2 + (s < 0 ? 0 : 22), y, 5); ctx.globalAlpha = 1;
      }
      // current arrows on the wire
      ctx.strokeStyle = ctx.fillStyle = T.amber; ctx.lineWidth = 2.5;
      if (Math.abs(I) > 0.05) for (const x of [60, 180, 320, 420]) { const s = Math.sign(I); arrow(ctx, x - 14 * s, cy - 14, x + 14 * s, cy - 14, 7); }
      ctx.fillStyle = T.amber; ctx.font = "600 11.5px Inter, sans-serif"; ctx.fillText("current I", 80, cy - 34);
      // magnetic field rings: around the wire and around the gap
      ring(T, 130, cy, I, "B around the wire");
      ring(T, 370, cy, I, "B around the wire");
      if (st.disp) ring(T, (pl + pr) / 2, cy, I, "B around the gap");
      else { ctx.fillStyle = T.pos; ctx.font = "600 12px Inter, sans-serif"; ctx.fillText("no B here?", (pl + pr) / 2, cy + 100); }
      // plots
      plotBox(ctx, T, PB1, "Conduction current in the wire, I");
      plotBox(ctx, T, PB2, "In the gap: E and ε₀A ∂E/∂t");
      trace(ctx, PB1, hist.map(h => h[0]), 1.2, T.amber, 2.2);
      trace(ctx, PB2, hist.map(h => h[1]), 1.2, T.E, 2.2);
      if (st.disp) trace(ctx, PB2, hist.map(h => h[0]), 1.2, T.H, 2, [6, 4]);
      readout.innerHTML = st.disp
        ? `${swatch(T.amber)} I &nbsp; ${swatch(T.E)} E in the gap &nbsp; ${swatch(T.H, 1)} ε₀A ∂E/∂t. The displacement current in the gap equals the conduction current in the wire at every instant, so B circles both.`
        : `<b>Without Maxwell's term</b>, Ampère's law gives different answers for a surface pierced by the wire and one passing through the gap. Maxwell's ε₀ ∂E/∂t removes the contradiction, and it is what allows electromagnetic waves.`;
    }
    onTheme(draw);
  }

  // ================================================================== 5. Plane electromagnetic wave
  function emWave(root) {
    const W = 760, H = 360;
    const st = { t: 0, lam: 3, run: true };
    const sL = slider("Wavelength", 1.6, 5, 0.05, st.lam, (v, o) => { st.lam = v; o.textContent = fmt(v) + " units"; });
    sL.out.textContent = fmt(st.lam) + " units";
    const bP = button("❚❚ Pause", () => { st.run = !st.run; bP.textContent = st.run ? "❚❚ Pause" : "▶ Play"; });
    const { ctx, readout } = setup(root, W, H, [sL.row, bP],
      "A plane electromagnetic wave travelling to the right. E (blue) and H (red) are perpendicular to each other and to the direction of travel, in phase, with |E|/|H| = η₀ ≈ 377 Ω.");
    const O = { x: 60, y: 190 }, S = 52, ox = 0.55, oy = -0.32;              // oblique projection of the depth (z) axis
    const P = (x, y, z) => [O.x + x * S + z * S * ox, O.y - y * S + z * S * oy];
    runLoop(root, dt => { if (st.run) st.t += dt; draw(); });
    function draw() {
      const T = theme(), k = 2 * Math.PI / st.lam, w = 2 * Math.PI * 0.45, L = 12;
      ctx.clearRect(0, 0, W, H);
      roundRect(ctx, 1, 1, W - 2, H - 2, 8); ctx.fillStyle = T.panel; ctx.fill(); ctx.strokeStyle = T.border; ctx.stroke();
      // axes
      ctx.strokeStyle = ctx.fillStyle = T.muted; ctx.lineWidth = 1.2;
      let a = P(0, 0, 0), b = P(L + 0.4, 0, 0); arrow(ctx, a[0], a[1], b[0], b[1], 7);
      b = P(0, 2.1, 0); arrow(ctx, a[0], a[1], b[0], b[1], 6);
      b = P(0, 0, 2.4); arrow(ctx, a[0], a[1], b[0], b[1], 6);
      ctx.font = "600 12px Inter, sans-serif"; ctx.textAlign = "left";
      ctx.fillText("direction of travel →", P(L - 3.2, 0, 0)[0], P(0, -0.35, 0)[1] + 30);
      ctx.fillStyle = T.E; ctx.fillText("E", P(0, 2.2, 0)[0] - 4, P(0, 2.2, 0)[1] - 6);
      ctx.fillStyle = T.H; ctx.fillText("H", P(0, 0, 2.5)[0] + 4, P(0, 0, 2.5)[1]);
      // field vectors along the axis
      const N = 120;
      for (const [comp, col] of [["H", T.H], ["E", T.E]]) {
        ctx.strokeStyle = col; ctx.globalAlpha = 0.45; ctx.lineWidth = 1.2;
        for (let i = 0; i <= N; i += 2) {
          const x = i / N * L, v = 1.7 * Math.cos(k * x - w * st.t);
          const p0 = P(x, 0, 0), p1 = comp === "E" ? P(x, v, 0) : P(x, 0, v);
          ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke();
        }
        ctx.globalAlpha = 1; ctx.lineWidth = 2.6; ctx.beginPath();
        for (let i = 0; i <= N; i++) {
          const x = i / N * L, v = 1.7 * Math.cos(k * x - w * st.t), p = comp === "E" ? P(x, v, 0) : P(x, 0, v);
          i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]);
        }
        ctx.stroke();
      }
      // wavelength ruler
      const r0 = P(L - st.lam - 0.3, -2.4, 0), r1 = P(L - 0.3, -2.4, 0);
      ctx.strokeStyle = ctx.fillStyle = T.fg; ctx.lineWidth = 1.2;
      arrow(ctx, (r0[0] + r1[0]) / 2, r0[1], r0[0], r0[1], 5); arrow(ctx, (r0[0] + r1[0]) / 2, r0[1], r1[0], r1[1], 5);
      ctx.textAlign = "center"; ctx.font = "500 12px Inter, sans-serif"; ctx.fillText("λ", (r0[0] + r1[0]) / 2, r0[1] - 9);
      readout.innerHTML = `${swatch(T.E)} electric field E &nbsp; ${swatch(T.H)} magnetic field H (scaled by η₀) &nbsp;·&nbsp; ` +
        `speed c = 1/√(μ₀ε₀) ≈ 3×10⁸ m/s, the same for every wavelength in vacuum.`;
    }
    onTheme(draw);
  }

  // ================================================================== 6. Hertzian dipole: near and far field
  // E-field lines in the meridian plane are contours of  Psi = sin^2(theta) [cos(wt - kr)/(kr) - sin(wt - kr)].
  function dipole(root) {
    const W = 760, H = 420;
    const st = { t: 0, ext: 1.5, run: true, kr: 1 };
    const sE = slider("View size", 0.6, 4, 0.05, st.ext, (v, o) => { st.ext = v; o.textContent = "±" + fmt(v) + " λ"; });
    sE.out.textContent = "±" + fmt(st.ext) + " λ";
    const bP = button("❚❚ Pause", () => { st.run = !st.run; bP.textContent = st.run ? "❚❚ Pause" : "▶ Play"; });
    const { canvas, ctx, readout } = setup(root, W, H, [sE.row, bP, el("span", { class: "nf-hint" }, ["hover over the right plot"])],
      "Left: electric field lines of an oscillating dipole (vertical, at the centre). Close to it the lines stay attached and return to the dipole each cycle; beyond about λ/2π they pinch off into closed loops that travel outward. Right: strength of the three terms of the dipole field against kr.");
    const L = { x0: 10, y0: 10, x1: 400, y1: 410 }, nx = 136, ny = 136, G = new Float32Array(nx * ny);
    const PB = { x0: 470, x1: W - 20, y0: 40, y1: 350 };
    const krMin = 0.05, krMax = 20, lx = v => PB.x0 + (Math.log10(v) - Math.log10(krMin)) / (Math.log10(krMax) - Math.log10(krMin)) * (PB.x1 - PB.x0);
    const ly = v => PB.y1 - (Math.log10(v) + 3) / 6.6 * (PB.y1 - PB.y0);
    canvas.addEventListener("pointermove", ev => {
      const [X] = pointer(canvas, W, H)(ev); if (X < PB.x0 || X > PB.x1) return;
      st.kr = Math.pow(10, Math.log10(krMin) + (X - PB.x0) / (PB.x1 - PB.x0) * (Math.log10(krMax) - Math.log10(krMin)));
    });
    runLoop(root, dt => { if (st.run) st.t += dt; draw(); });
    function draw() {
      const T = theme(), wt = 2 * Math.PI * 0.35 * st.t, k = 2 * Math.PI;
      ctx.clearRect(0, 0, W, H);
      roundRect(ctx, L.x0, L.y0, L.x1 - L.x0, L.y1 - L.y0, 8); ctx.fillStyle = T.panel; ctx.fill(); ctx.strokeStyle = T.border; ctx.stroke();
      const e = st.ext, gx = i => -e + 2 * e * i / (nx - 1), gy = j => e - 2 * e * j / (ny - 1);
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const x = gx(i), z = gy(j), r = Math.hypot(x, z) + 1e-6, kr = k * r, s2 = (x * x) / (r * r);
        G[j * nx + i] = s2 * (Math.cos(wt - kr) / kr - Math.sin(wt - kr));
      }
      const X = i => L.x0 + i / (nx - 1) * (L.x1 - L.x0), Y = j => L.y0 + j / (ny - 1) * (L.y1 - L.y0);
      ctx.save(); roundRect(ctx, L.x0, L.y0, L.x1 - L.x0, L.y1 - L.y0, 8); ctx.clip();
      // region boundary kr = 1
      const pxr = (1 / k) / (2 * e) * (L.x1 - L.x0), cx = (L.x0 + L.x1) / 2, cy = (L.y0 + L.y1) / 2;
      ctx.fillStyle = T.dark ? "rgba(255,179,71,.08)" : "rgba(224,123,0,.07)"; ctx.beginPath(); ctx.arc(cx, cy, pxr, 0, 2 * Math.PI); ctx.fill();
      ctx.lineWidth = 1.25;
      for (const lv of [0.1, 0.3, 0.55, 0.8, 1.2, 2, 3.5, 6]) {
        ctx.strokeStyle = T.E; contour(ctx, G, nx, ny, lv, X, Y);
        ctx.strokeStyle = T.H; contour(ctx, G, nx, ny, -lv, X, Y);
      }
      ctx.setLineDash([4, 4]); ctx.strokeStyle = T.amber; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(cx, cy, pxr, 0, 2 * Math.PI); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = T.amber; ctx.font = "600 11px Inter, sans-serif"; ctx.textAlign = "left"; ctx.fillText("r = λ/2π", cx + pxr * 0.72 + 4, cy - pxr * 0.72 - 4);
      // dipole
      const amp = Math.cos(wt);
      ctx.fillStyle = T.fg; ctx.fillRect(cx - 2, cy - 12, 4, 24);
      ctx.fillStyle = amp > 0 ? T.pos : T.neg; ctx.beginPath(); ctx.arc(cx, cy - 14, 4, 0, 2 * Math.PI); ctx.fill();
      ctx.fillStyle = amp > 0 ? T.neg : T.pos; ctx.beginPath(); ctx.arc(cx, cy + 14, 4, 0, 2 * Math.PI); ctx.fill();
      ctx.restore();
      // right: term magnitudes for E_theta
      plotBox(ctx, T, { x0: PB.x0, x1: PB.x1, y0: PB.y0, y1: PB.y1 }, "Size of each field term (E_θ, relative)");
      ctx.strokeStyle = T.grid;
      for (const v of [0.1, 1, 10]) { ctx.beginPath(); ctx.moveTo(lx(v), PB.y0); ctx.lineTo(lx(v), PB.y1); ctx.stroke(); }
      ctx.fillStyle = T.muted; ctx.font = "500 11px Inter, sans-serif"; ctx.textAlign = "center";
      for (const v of [0.1, 1, 10]) ctx.fillText("kr = " + v, lx(v), PB.y1 + 18);
      ctx.fillText("distance (kr = 2πr/λ, log scale)", (PB.x0 + PB.x1) / 2, PB.y1 + 34);
      const terms = [[3, T.violet, "1/(kr)³  quasi-static (like a static dipole)"], [2, T.acc, "1/(kr)²  induction"], [1, T.E, "1/kr  radiation"]];
      ctx.save(); ctx.beginPath(); ctx.rect(PB.x0, PB.y0, PB.x1 - PB.x0, PB.y1 - PB.y0); ctx.clip();
      for (const [p, c] of terms) {
        ctx.strokeStyle = c; ctx.lineWidth = 2.4; ctx.beginPath();
        for (let i = 0; i <= 100; i++) { const v = Math.pow(10, Math.log10(krMin) + i / 100 * (Math.log10(krMax) - Math.log10(krMin))); const y = ly(Math.pow(v, -p)); i ? ctx.lineTo(lx(v), y) : ctx.moveTo(lx(v), y); }
        ctx.stroke();
      }
      ctx.restore();
      ctx.strokeStyle = T.amber; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(lx(1), PB.y0); ctx.lineTo(lx(1), PB.y1); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = T.fg; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(lx(st.kr), PB.y0); ctx.lineTo(lx(st.kr), PB.y1); ctx.stroke();
      const kr = st.kr, a3 = Math.pow(kr, -3), a2 = Math.pow(kr, -2), a1 = 1 / kr, tot = a1 + a2 + a3;
      ctx.textAlign = "left";
      terms.forEach(([p, c, lab], i) => { ctx.fillStyle = c; ctx.fillText(lab, PB.x0 + 6, PB.y0 + 16 + i * 16); });
      const dom = a3 >= a2 && a3 >= a1 ? "the quasi-static 1/(kr)³ term" : a1 >= a2 ? "the radiation 1/kr term" : "the induction 1/(kr)² term";
      readout.innerHTML = `At kr = <b>${fmt(kr)}</b> (r = <b>${fmt(kr / (2 * Math.PI))} λ</b>): shares of |E_θ| — 1/(kr)³ <b>${fmt(100 * a3 / tot)}%</b>, ` +
        `1/(kr)² <b>${fmt(100 * a2 / tot)}%</b>, 1/kr <b>${fmt(100 * a1 / tot)}%</b>. Dominant: ${dom}. The three are equal at kr = 1 (r = λ/2π).`;
    }
    onTheme(draw);
  }

  // ================================================================== 7. Near-field antenna measurement (planar scan, 2D)
  function nfScan(root) {
    const W = 760, H = 470, k = 2 * Math.PI;
    const st = { z0: 3, taper: "uniform", pos: 0, run: true, done: false, scan: [] };
    const D = 10, NA = 41, Ls = 40, NP = 161;                           // aperture 10 lambda, scan 40 lambda, dx = 0.25 lambda
    const ax = Array.from({ length: NA }, (_, i) => -D / 2 + D * i / (NA - 1));
    const px = Array.from({ length: NP }, (_, i) => -Ls / 2 + Ls * i / (NP - 1));
    function weights() {
      return ax.map(x => {
        const u = x / (D / 2);
        if (st.taper === "uniform") return [1, 0];
        if (st.taper === "taper") return [Math.cos(Math.PI * u / 2) ** 2 + 0.05, 0];
        const ph = 1.4 * Math.PI * u * u;                                // quadratic phase error (e.g. a misplaced feed)
        return [Math.cos(ph), Math.sin(ph)];
      });
    }
    let wts = weights();
    function nearField(x, z) {        // 2D problem: line sources, H0(kR) ~ exp(-jkR)/sqrt(kR) (kR > 2pi here)
      let re = 0, im = 0;
      for (let i = 0; i < NA; i++) {
        const R = Math.hypot(x - ax[i], z), g = 1 / Math.sqrt(k * R), c = Math.cos(-k * R) * g, s = Math.sin(-k * R) * g;
        re += wts[i][0] * c - wts[i][1] * s; im += wts[i][0] * s + wts[i][1] * c;
      }
      return [re, im];
    }
    const TH = Array.from({ length: 181 }, (_, i) => -90 + i);
    function trueFF() {
      return TH.map(t => { const s = Math.sin(t * Math.PI / 180); let re = 0, im = 0; for (let i = 0; i < NA; i++) { const p = k * ax[i] * s; re += wts[i][0] * Math.cos(p) - wts[i][1] * Math.sin(p); im += wts[i][0] * Math.sin(p) + wts[i][1] * Math.cos(p); } return Math.hypot(re, im); });
    }
    function scanFF() {                                                   // plane-wave spectrum of the scanned data
      return TH.map(t => {
        const s = Math.sin(t * Math.PI / 180), c = Math.cos(t * Math.PI / 180); let re = 0, im = 0;
        for (let p = 0; p < st.scan.length; p++) { const [er, ei] = st.scan[p], ph = k * px[p] * s; re += er * Math.cos(ph) - ei * Math.sin(ph); im += er * Math.sin(ph) + ei * Math.cos(ph); }
        return Math.hypot(re, im) * c;
      });
    }
    const sZ = slider("Scan distance z₀", 1.5, 8, 0.25, st.z0, (v, o) => { st.z0 = v; o.textContent = fmt(v) + " λ"; restart(); });
    sZ.out.textContent = fmt(st.z0) + " λ";
    const sel = el("select", {}, []);
    [["uniform", "Uniform aperture"], ["taper", "Tapered aperture"], ["phase", "Aperture with a phase error"]].forEach(([v, t]) => sel.append(el("option", { value: v }, [t])));
    sel.addEventListener("change", () => { st.taper = sel.value; wts = weights(); restart(); });
    const bR = button("↻ Scan again", () => restart());
    const { ctx, readout } = setup(root, W, H, [sZ.row, el("label", { class: "nf-ctrl" }, [el("span", {}, ["Antenna"]), sel]), bR],
      "Left: a probe scans the field on a line in front of the antenna under test (AUT), well inside its near field. Bottom left: the measured amplitude. Right: the far-field pattern computed from the scan (dots) agrees with the true pattern (line) within the valid angle.");
    function restart() { st.scan = []; st.pos = 0; st.done = false; }
    const FF0 = () => { const f = trueFF(); const m = Math.max(...f); return f.map(v => 20 * Math.log10(v / m + 1e-9)); };
    let ffT = FF0();
    const L = { x0: 10, x1: 400, y0: 10, y1: 250 }, NFB = { x0: 30, x1: 392, y0: 300, y1: 440 }, FB = { x0: 450, x1: W - 16, y0: 40, y1: 400 };
    runLoop(root, dt => {
      if (!st.done) {
        st.pos += dt * 70;
        while (st.scan.length < Math.min(NP, Math.floor(st.pos))) { const p = st.scan.length; st.scan.push(nearField(px[p], st.z0)); }
        if (st.scan.length >= NP) st.done = true;
      }
      draw();
    });
    function draw() {
      const T = theme();
      if (wts !== draw._w) { ffT = FF0(); draw._w = wts; }
      ctx.clearRect(0, 0, W, H);
      // ---- scene: top view (x horizontal, z vertical, AUT at the bottom)
      roundRect(ctx, L.x0, L.y0, L.x1 - L.x0, L.y1 - L.y0, 8); ctx.fillStyle = T.panel; ctx.fill(); ctx.strokeStyle = T.border; ctx.stroke();
      const sxp = x => (L.x0 + L.x1) / 2 + x * (L.x1 - L.x0 - 20) / Ls, szp = z => L.y1 - 30 - z * 20;
      // absorber teeth (chamber walls)
      ctx.fillStyle = T.dark ? "rgba(120,140,160,.25)" : "rgba(15,44,76,.12)";
      for (let i = 0; i < 26; i++) { const x = L.x0 + 8 + i * 15; ctx.beginPath(); ctx.moveTo(x, L.y0 + 2); ctx.lineTo(x + 7.5, L.y0 + 16); ctx.lineTo(x + 15, L.y0 + 2); ctx.fill(); }
      ctx.fillStyle = T.amber; ctx.fillRect(sxp(-D / 2), szp(0), sxp(D / 2) - sxp(-D / 2), 6);
      ctx.fillStyle = T.fg; ctx.font = "600 11.5px Inter, sans-serif"; ctx.textAlign = "center"; ctx.fillText("antenna under test (D = 10 λ)", sxp(0), szp(0) + 20);
      ctx.setLineDash([5, 4]); ctx.strokeStyle = T.muted; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(sxp(-Ls / 2), szp(st.z0)); ctx.lineTo(sxp(Ls / 2), szp(st.z0)); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = T.muted; ctx.textAlign = "left"; ctx.fillText("scan line, z₀ = " + fmt(st.z0) + " λ", sxp(-Ls / 2), szp(st.z0) - 8);
      const thv = Math.atan((Ls - D) / 2 / st.z0) * 180 / Math.PI;
      ctx.strokeStyle = T.acc; ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.moveTo(sxp(D / 2), szp(0)); ctx.lineTo(sxp(Ls / 2), szp(st.z0)); ctx.moveTo(sxp(-D / 2), szp(0)); ctx.lineTo(sxp(-Ls / 2), szp(st.z0)); ctx.stroke(); ctx.globalAlpha = 1;
      const pp = px[Math.min(NP - 1, st.scan.length)];
      ctx.fillStyle = T.H; ctx.beginPath(); ctx.arc(sxp(pp), szp(st.z0), 6, 0, 2 * Math.PI); ctx.fill();
      ctx.fillStyle = T.H; ctx.textAlign = "center"; ctx.fillText("probe", sxp(pp), szp(st.z0) - 12);
      // ---- measured near-field amplitude
      plotBox(ctx, T, NFB, "Measured |E| along the scan line");
      if (st.scan.length > 1) {
        let m = 0; for (let p = 0; p < NP; p++) { const v = nearField(px[p], st.z0); m = Math.max(m, Math.hypot(v[0], v[1])); }
        ctx.strokeStyle = T.H; ctx.lineWidth = 2; ctx.beginPath();
        st.scan.forEach((v, p) => { const x = NFB.x0 + p / (NP - 1) * (NFB.x1 - NFB.x0), y = NFB.y1 - Math.hypot(v[0], v[1]) / m * (NFB.y1 - NFB.y0) * 0.95; p ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
        ctx.stroke();
      }
      // ---- far-field patterns
      plotBox(ctx, T, FB, "Far-field pattern (dB)");
      const fx = t => FB.x0 + (t + 90) / 180 * (FB.x1 - FB.x0), fy = db => FB.y0 + Math.min(1, -db / 40) * (FB.y1 - FB.y0);
      ctx.fillStyle = T.dark ? "rgba(61,214,198,.08)" : "rgba(15,157,148,.08)"; ctx.fillRect(fx(-thv), FB.y0, fx(thv) - fx(-thv), FB.y1 - FB.y0);
      ctx.strokeStyle = T.grid; ctx.fillStyle = T.muted; ctx.font = "500 11px Inter, sans-serif"; ctx.textAlign = "right";
      for (const db of [0, -10, -20, -30, -40]) { ctx.beginPath(); ctx.moveTo(FB.x0, fy(db)); ctx.lineTo(FB.x1, fy(db)); ctx.stroke(); ctx.fillText(db + "", FB.x0 - 6, fy(db) + 3); }
      ctx.textAlign = "center"; for (const t of [-90, -45, 0, 45, 90]) ctx.fillText(t + "°", fx(t), FB.y1 + 16);
      ctx.fillText("valid angle ±" + fmt(thv, "°"), (fx(-thv) + fx(thv)) / 2, FB.y1 + 32);
      ctx.strokeStyle = T.E; ctx.lineWidth = 2; ctx.beginPath(); TH.forEach((t, i) => { const y = fy(ffT[i]); i ? ctx.lineTo(fx(t), y) : ctx.moveTo(fx(t), y); }); ctx.stroke();
      if (st.done) {
        const f = scanFF(), i0 = 90, m = Math.max(...f);
        ctx.fillStyle = T.H; TH.forEach((t, i) => { if (i % 2) return; const db = 20 * Math.log10(f[i] / m + 1e-9); ctx.beginPath(); ctx.arc(fx(t), fy(db), 2.6, 0, 2 * Math.PI); ctx.fill(); });
        void i0;
      }
      readout.innerHTML = `${swatch(T.E)} true far-field pattern &nbsp; <span style="color:${T.H}">●</span> pattern computed from the near-field scan ` +
        (st.done ? "— the two agree inside the shaded valid angle, set by the scan length and distance." : `— scanning… ${Math.round(100 * st.scan.length / NP)}%`) +
        `<br>The far-field distance of this antenna is 2D²/λ = <b>200 λ</b>; the scan is taken at only <b>${fmt(st.z0)} λ</b>.`;
    }
    onTheme(draw);
  }

  // ================================================================== 8. E and H of a dipole versus kr
  function ehDipole(root) {
    const W = 760, H = 400;
    const st = { t: 0, lkr: 0, run: true };
    const sK = slider("Distance kr", -1.3, 1.5, 0.01, st.lkr, (v, o) => { st.lkr = v; o.textContent = fmt(Math.pow(10, v)) + "  (r = " + fmt(Math.pow(10, v) / (2 * Math.PI)) + " λ)"; });
    sK.out.textContent = "1.00  (r = 0.16 λ)";
    const bP = button("❚❚ Pause", () => { st.run = !st.run; bP.textContent = st.run ? "❚❚ Pause" : "▶ Play"; });
    const { ctx, readout } = setup(root, W, H, [sK.row, bP],
      "E_θ and H_φ of a short dipole (at θ = 90°) seen at one point. Close to the dipole they are 90° out of phase and the power flow S = E×H swings back and forth (stored energy). Far away they are in phase, E/H = η₀, and power only flows outward.");
    const PB = { x0: 30, x1: 410, y0: 46, y1: 196 }, PS = { x0: 30, x1: 410, y0: 250, y1: 360 }, PZ = { x0: 470, x1: W - 20, y0: 46, y1: 196 }, PP = { x0: 470, x1: W - 20, y0: 250, y1: 360 };
    const kmin = -1.3, kmax = 1.5, lx = (B, l) => B.x0 + (l - kmin) / (kmax - kmin) * (B.x1 - B.x0);
    // phasors (common factor dropped): E_theta ∝ eta (j/kr + 1/(kr)^2 - j/(kr)^3), H_phi ∝ (j/kr + 1/(kr)^2)
    function fields(kr) {
      const Er = 1 / (kr * kr), Ei = 1 / kr - 1 / (kr * kr * kr), Hr = 1 / (kr * kr), Hi = 1 / kr;
      return { Er, Ei, Hr, Hi };
    }
    runLoop(root, dt => { if (st.run) st.t += dt; draw(); });
    function draw() {
      const T = theme(), kr = Math.pow(10, st.lkr), f = fields(kr), wt = 2 * Math.PI * 0.4 * st.t;
      const Em = Math.hypot(f.Er, f.Ei), Hm = Math.hypot(f.Hr, f.Hi), pE = Math.atan2(f.Ei, f.Er), pH = Math.atan2(f.Hi, f.Hr);
      ctx.clearRect(0, 0, W, H);
      // time traces over two periods, each normalised to its own amplitude
      plotBox(ctx, T, PB, "E_θ(t) and η₀H_φ(t) at this point (each normalised)");
      const n = 200, e = [], h = [], s = [];
      for (let i = 0; i < n; i++) { const ph = wt + i / (n - 1) * 4 * Math.PI; e.push(Math.cos(ph + pE)); h.push(Math.cos(ph + pH)); s.push(Math.cos(ph + pE) * Math.cos(ph + pH)); }
      trace(ctx, PB, e, 1.1, T.E, 2.2); trace(ctx, PB, h, 1.1, T.H, 2.2, [6, 4]);
      plotBox(ctx, T, PS, "Power flow S(t) = E·H  (positive = outward)");
      ctx.fillStyle = T.dark ? "rgba(61,214,198,.18)" : "rgba(15,157,148,.15)";
      const ym = (PS.y0 + PS.y1) / 2, hh = (PS.y1 - PS.y0) / 2;
      ctx.beginPath(); ctx.moveTo(PS.x0, ym); s.forEach((v, i) => ctx.lineTo(PS.x0 + i / (n - 1) * (PS.x1 - PS.x0), ym - v / 1.1 * hh)); ctx.lineTo(PS.x1, ym); ctx.fill();
      trace(ctx, PS, s, 1.1, T.acc, 2);
      // wave impedance and phase versus kr
      plotBox(ctx, T, PZ, "Wave impedance |E_θ/H_φ| / η₀  (log)");
      plotBox(ctx, T, PP, "Phase difference between E_θ and H_φ");
      const zy = v => PZ.y1 - (Math.log10(v) + 0.5) / 4 * (PZ.y1 - PZ.y0), py = d => PP.y1 - d / 90 * (PP.y1 - PP.y0);
      ctx.strokeStyle = T.amber; ctx.lineWidth = 2.2; ctx.beginPath();
      for (let i = 0; i <= 140; i++) { const l = kmin + i / 140 * (kmax - kmin), q = fields(Math.pow(10, l)); const y = zy(Math.hypot(q.Er, q.Ei) / Math.hypot(q.Hr, q.Hi)); i ? ctx.lineTo(lx(PZ, l), y) : ctx.moveTo(lx(PZ, l), y); }
      ctx.stroke();
      ctx.strokeStyle = T.violet; ctx.beginPath();
      for (let i = 0; i <= 140; i++) { const l = kmin + i / 140 * (kmax - kmin), q = fields(Math.pow(10, l)); let d = Math.abs(Math.atan2(q.Ei, q.Er) - Math.atan2(q.Hi, q.Hr)) * 180 / Math.PI; if (d > 180) d = 360 - d; const y = py(d); i ? ctx.lineTo(lx(PP, l), y) : ctx.moveTo(lx(PP, l), y); }
      ctx.stroke();
      ctx.fillStyle = T.muted; ctx.font = "500 11px Inter, sans-serif"; ctx.textAlign = "right";
      for (const v of [1, 10, 100]) ctx.fillText(v + "", PZ.x0 - 6, zy(v) + 3);
      for (const d of [0, 45, 90]) ctx.fillText(d + "°", PP.x0 - 6, py(d) + 3);
      ctx.textAlign = "center";
      for (const v of [0.1, 1, 10]) { ctx.fillText("kr=" + v, lx(PP, Math.log10(v)), PP.y1 + 16); ctx.strokeStyle = T.grid; ctx.beginPath(); ctx.moveTo(lx(PZ, Math.log10(v)), PZ.y0); ctx.lineTo(lx(PZ, Math.log10(v)), PZ.y1); ctx.moveTo(lx(PP, Math.log10(v)), PP.y0); ctx.lineTo(lx(PP, Math.log10(v)), PP.y1); ctx.stroke(); }
      ctx.strokeStyle = T.fg; ctx.lineWidth = 1;
      for (const B of [PZ, PP]) { ctx.beginPath(); ctx.moveTo(lx(B, st.lkr), B.y0); ctx.lineTo(lx(B, st.lkr), B.y1); ctx.stroke(); }
      let dph = Math.abs(pE - pH) * 180 / Math.PI; if (dph > 180) dph = 360 - dph;
      const region = kr < 0.5 ? "reactive near field" : kr < 3 ? "transition" : "far field";
      readout.innerHTML = `${swatch(T.E)} E_θ &nbsp; ${swatch(T.H, 1)} η₀H_φ &nbsp; ${swatch(T.acc)} S &nbsp;·&nbsp; kr = <b>${fmt(kr)}</b>: ` +
        `|E/H| = <b>${fmt(Em / Hm)}</b> η₀, phase difference <b>${fmt(dph, "°")}</b>, ` +
        `average outward power <b>${fmt(100 * Math.cos(dph * Math.PI / 180))}%</b> of the oscillating part &nbsp;→ <span class="nf-badge ${kr < 3 ? "nf-nf" : "nf-ff"}">${region}</span>`;
    }
    onTheme(draw);
  }

  // ================================================================== 9. Aperture field versus distance (radiating near field vs far field)
  function apertureRegions(root) {
    // square aperture D x D (uniform), modelled by NA x NA point sources; cut in the x-z plane
    const W = 760, H = 400, k = 2 * Math.PI, D = 8, NA = 25, RD = 2 * D * D, RF = 0.62 * Math.sqrt(D * D * D);
    const g1 = Array.from({ length: NA }, (_, i) => -D / 2 + D * i / (NA - 1));
    const st = { lr: Math.log10(20) };
    const sR = slider("Distance r", Math.log10(1), Math.log10(4 * RD), 0.005, st.lr, (v, o) => { st.lr = v; o.textContent = fmt(Math.pow(10, v)) + " λ"; });
    sR.out.textContent = "20.0 λ";
    const { ctx, readout } = setup(root, W, H, [sR.row],
      "A uniform square aperture 8λ × 8λ. Left: field strength along the axis (line) and the 1/r far-field trend (dashed). Right: the angular pattern at the chosen distance (line) compared with the far-field pattern (dashed).");
    function field(r, th) {
      const x = r * Math.sin(th), z = r * Math.cos(th); let re = 0, im = 0;
      for (const ay of g1) for (const ax of g1) { const R = Math.sqrt((x - ax) ** 2 + ay * ay + z * z); re += Math.cos(k * R) / R; im -= Math.sin(k * R) / R; }
      return Math.hypot(re, im);
    }
    const ff = th => { let re = 0, im = 0; for (const a of g1) { const p = k * a * Math.sin(th); re += Math.cos(p); im += Math.sin(p); } return Math.hypot(re, im); };
    const lmin = 0, lmax = Math.log10(4 * RD);
    const axis = Array.from({ length: 360 }, (_, i) => { const l = lmin + i / 359 * (lmax - lmin), r = Math.pow(10, l); return [l, field(r, 0)]; });
    const amax = Math.max(...axis.map(a => a[1])), rFar = axis[axis.length - 1];
    const db = v => 20 * Math.log10(v / amax), DBR = 45;
    const PA = { x0: 40, x1: 380, y0: 46, y1: 330 }, PT = { x0: 450, x1: W - 20, y0: 46, y1: 330 };
    const TH = Array.from({ length: 181 }, (_, i) => (-60 + i * 2 / 3) * Math.PI / 180);
    const ffn = TH.map(ff), ffm = Math.max(...ffn);
    function draw() {
      const T = theme(), r = Math.pow(10, st.lr), lx = l => PA.x0 + (l - lmin) / (lmax - lmin) * (PA.x1 - PA.x0);
      ctx.clearRect(0, 0, W, H);
      plotBox(ctx, T, PA, "On-axis field strength (dB)");
      const regs = [[lmin, Math.log10(RF), T.violet, "reactive"], [Math.log10(RF), Math.log10(RD), T.acc, "radiating near field"], [Math.log10(RD), lmax, T.E, "far field"]];
      for (const [a, b, c, lab] of regs) {
        ctx.fillStyle = c; ctx.globalAlpha = 0.08; ctx.fillRect(lx(a), PA.y0, lx(b) - lx(a), PA.y1 - PA.y0); ctx.globalAlpha = 1;
        ctx.fillStyle = c; ctx.font = "600 10.5px Inter, sans-serif"; ctx.textAlign = "center"; ctx.fillText(lab, (lx(a) + lx(b)) / 2, PA.y1 - 8);
      }
      const ay = d => PA.y0 + 6 + Math.min(1, -d / DBR) * (PA.y1 - PA.y0 - 18);
      ctx.strokeStyle = T.grid; ctx.fillStyle = T.muted; ctx.font = "500 11px Inter, sans-serif"; ctx.textAlign = "right";
      for (const d of [0, -10, -20, -30, -40]) { ctx.beginPath(); ctx.moveTo(PA.x0, ay(d)); ctx.lineTo(PA.x1, ay(d)); ctx.stroke(); ctx.fillText(d + "", PA.x0 - 6, ay(d) + 3); }
      ctx.save(); ctx.beginPath(); ctx.rect(PA.x0, PA.y0, PA.x1 - PA.x0, PA.y1 - PA.y0); ctx.clip();
      ctx.strokeStyle = T.E; ctx.lineWidth = 1.5; ctx.setLineDash([6, 4]); ctx.beginPath();          // 1/r trend fitted to the far field
      for (let i = 0; i <= 60; i++) { const l = lmin + i / 60 * (lmax - lmin); const v = rFar[1] * Math.pow(10, rFar[0]) / Math.pow(10, l); const y = ay(db(v)); i ? ctx.lineTo(lx(l), y) : ctx.moveTo(lx(l), y); }
      ctx.stroke(); ctx.setLineDash([]); ctx.restore();
      ctx.strokeStyle = T.amber; ctx.lineWidth = 2; ctx.beginPath();
      axis.forEach(([l, v], i) => { const y = ay(db(v)); i ? ctx.lineTo(lx(l), y) : ctx.moveTo(lx(l), y); }); ctx.stroke();
      ctx.strokeStyle = T.fg; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(lx(st.lr), PA.y0); ctx.lineTo(lx(st.lr), PA.y1); ctx.stroke();
      ctx.fillStyle = T.muted; ctx.font = "500 11px Inter, sans-serif"; ctx.textAlign = "center";
      for (const v of [1, 10, 100]) ctx.fillText(v + " λ", lx(Math.log10(v)), PA.y1 + 16);
      ctx.fillText("distance r (log scale)", (PA.x0 + PA.x1) / 2, PA.y1 + 32);
      plotBox(ctx, T, PT, "Angular pattern at distance r (dB)");
      const tx = th => PT.x0 + (th * 180 / Math.PI + 60) / 120 * (PT.x1 - PT.x0), ty = db => PT.y0 + Math.min(1, -db / 35) * (PT.y1 - PT.y0);
      const pat = TH.map(th => field(r, th)), pm = Math.max(...pat);
      ctx.strokeStyle = T.grid; ctx.fillStyle = T.muted; ctx.textAlign = "right";
      for (const db of [0, -10, -20, -30]) { ctx.beginPath(); ctx.moveTo(PT.x0, ty(db)); ctx.lineTo(PT.x1, ty(db)); ctx.stroke(); ctx.fillText(db + "", PT.x0 - 6, ty(db) + 3); }
      ctx.textAlign = "center"; for (const d of [-60, -30, 0, 30, 60]) ctx.fillText(d + "°", tx(d * Math.PI / 180), PT.y1 + 16);
      ctx.save(); ctx.beginPath(); ctx.rect(PT.x0, PT.y0, PT.x1 - PT.x0, PT.y1 - PT.y0); ctx.clip();
      ctx.strokeStyle = T.E; ctx.lineWidth = 1.6; ctx.setLineDash([6, 4]); ctx.beginPath(); TH.forEach((th, i) => { const y = ty(20 * Math.log10(ffn[i] / ffm + 1e-9)); i ? ctx.lineTo(tx(th), y) : ctx.moveTo(tx(th), y); }); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = T.amber; ctx.lineWidth = 2.2; ctx.beginPath(); TH.forEach((th, i) => { const y = ty(20 * Math.log10(pat[i] / pm + 1e-9)); i ? ctx.lineTo(tx(th), y) : ctx.moveTo(tx(th), y); }); ctx.stroke();
      ctx.restore();
      const reg = r < RF ? ["reactive near field", "nf-nf"] : r < RD ? ["radiating near field", "nf-nf"] : ["far field", "nf-ff"];
      readout.innerHTML = `${swatch(T.amber)} field at r = <b>${fmt(r)} λ</b> &nbsp; ${swatch(T.E, 1)} far-field pattern / 1/r trend &nbsp;→ <span class="nf-badge ${reg[1]}">${reg[0]}</span>` +
        `<br>Boundaries for D = 8 λ: reactive limit 0.62√(D³/λ) = <b>${fmt(RF)} λ</b>, far-field distance 2D²/λ = <b>${fmt(RD)} λ</b>.`;
    }
    let raf = 0;
    sR.inp.addEventListener("input", () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; draw(); }); });
    onTheme(draw); draw();
  }


  // ------------------------------------------------------------------ shared for posts 10-12
  const PARULA = [[0.2422, 0.1504, 0.6603], [0.2803, 0.2782, 0.9221], [0.2440, 0.4358, 0.9988], [0.1540, 0.5902, 0.9218],
    [0.0297, 0.7082, 0.8163], [0.1938, 0.7758, 0.6251], [0.5044, 0.7993, 0.3480], [0.8634, 0.7406, 0.1596],
    [0.9892, 0.8136, 0.1885], [0.9769, 0.9839, 0.0805]].map(c => c.map(v => v * 255));
  function parula(t) {
    t = Math.min(1, Math.max(0, t)) * (PARULA.length - 1);
    const i = Math.min(PARULA.length - 2, Math.floor(t)), u = t - i, a = PARULA[i], b = PARULA[i + 1];
    return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
  }
  function selectCtrl(label, options, onchange) {
    const sel = el("select", {}, []);
    options.forEach(([v, t]) => sel.append(el("option", { value: v }, [t])));
    sel.addEventListener("change", () => onchange(sel.value));
    return { row: el("label", { class: "nf-ctrl" }, [el("span", {}, [label]), sel]), sel };
  }
  // main-lobe width at -3 dB and highest side lobe of a sampled pattern p (linear power, max 1) over angles A (deg)
  function lobeStats(p, A) {
    let im = 0; for (let i = 1; i < p.length; i++) if (p[i] > p[im]) im = i;
    const half = p[im] / 2;
    let a = im; while (a > 0 && p[a] > half) a--;
    let b = im; while (b < p.length - 1 && p[b] > half) b++;
    const interp = (i, j) => A[i] + (A[j] - A[i]) * (half - p[i]) / ((p[j] - p[i]) || 1);
    const lo = a === 0 && p[0] > half ? null : interp(a, a + 1), hi = b === p.length - 1 && p[b] > half ? null : interp(b, b - 1);
    let na = im; while (na > 0 && p[na - 1] <= p[na]) na--;
    let nb = im; while (nb < p.length - 1 && p[nb + 1] <= p[nb]) nb++;
    let sl = 0; for (let i = 0; i < p.length; i++) if (i < na || i > nb) sl = Math.max(sl, p[i]);
    return { im, hpbw: lo !== null && hi !== null ? Math.abs(hi - lo) : null, lo, hi, sll: sl > 0 ? 10 * Math.log10(sl / p[im]) : null };
  }

  // ================================================================== 10. wire dipole: pattern, directivity, gain
  // Thin centre-fed dipole of length L with a sinusoidal current: F(theta) = [cos(kL/2 cos t) - cos(kL/2)] / sin t.
  function wirePattern(root) {
    const W = 760, H = 440;
    const st = { L: 0.5, eff: 0.9, db: false, t: 0 };
    const sL = slider("Dipole length L", 0.05, 2, 0.01, st.L, (v, o) => { st.L = v; o.textContent = fmt(v) + " λ"; calc(); });
    sL.out.textContent = fmt(st.L) + " λ";
    const sE = slider("Radiation efficiency", 0.4, 1, 0.01, st.eff, (v, o) => { st.eff = v; o.textContent = Math.round(v * 100) + " %"; calc(); });
    sE.out.textContent = Math.round(st.eff * 100) + " %";
    const sc = selectCtrl("Scale", [["lin", "Linear (field)"], ["db", "dB (power)"]], v => { st.db = v === "db"; });
    const presets = [[0.1, "Short 0.1λ"], [0.5, "λ/2"], [1, "λ"], [1.25, "1.25λ"], [1.5, "1.5λ"]].map(([v, t]) =>
      button(t, () => { st.L = v; sL.inp.value = v; sL.out.textContent = fmt(v) + " λ"; calc(); }));
    const { ctx, readout } = setup(root, W, H, [sL.row, sE.row, sc.row, el("span", { class: "nf-ctrl" }, presets)],
      "Left: far-field pattern of a centre-fed wire dipole (the wire at the centre is coloured by its current). The shaded wedge is the half-power beamwidth. Right: the same pattern in dB versus θ, and the standing-wave current on the wire, animated.");
    const NT = 721, TH = new Float64Array(NT), F2 = new Float64Array(NT), AD = new Float64Array(NT);
    for (let i = 0; i < NT; i++) { TH[i] = (i + 0.5) / NT * Math.PI; AD[i] = TH[i] * 180 / Math.PI; }
    let S = {};
    function calc() {
      const a = Math.PI * st.L; let mx = 0, integ = 0;
      for (let i = 0; i < NT; i++) {
        const s = Math.sin(TH[i]), f = (Math.cos(a * Math.cos(TH[i])) - Math.cos(a)) / s;
        F2[i] = f * f; mx = Math.max(mx, F2[i]); integ += F2[i] * s * Math.PI / NT;
      }
      const P = Array.from(F2, v => v / mx);
      // the pattern is symmetric about 90 deg: analyse 0..90 deg only, so the mirror lobe is not counted as a side lobe
      const hn = Math.ceil(NT / 2), ls = lobeStats(P.slice(0, hn), Array.from(AD.slice(0, hn)));
      if (ls.hpbw === null && ls.lo !== null && ls.im >= hn - 3) { ls.hpbw = 2 * (90 - ls.lo); ls.hi = 180 - ls.lo; }
      const D = 2 * mx / integ, Rm = 60 * integ, s2 = Math.sin(a) ** 2;
      S = { P, D, Rin: s2 > 0.03 ? Rm / s2 : null, ls };
    }
    calc();
    const C = { x: 190, y: 228, R: 172 }, B = { x0: 430, x1: 742, y0: 52, y1: 250 }, BI = { x0: 430, x1: 742, y0: 316, y1: 410 };
    runLoop(root, dt => { st.t += dt; draw(); });
    function rad(v) { return st.db ? Math.max(0, 1 + 10 * Math.log10(v + 1e-12) / 30) : Math.sqrt(v); }
    function draw() {
      const T = theme(), P = S.P;
      ctx.clearRect(0, 0, W, H);
      roundRect(ctx, 1, 1, W - 2, H - 2, 8); ctx.fillStyle = T.panel; ctx.fill(); ctx.strokeStyle = T.border; ctx.stroke();
      // polar grid
      ctx.strokeStyle = T.grid; ctx.lineWidth = 1; ctx.fillStyle = T.muted; ctx.font = "10px Inter, sans-serif"; ctx.textAlign = "left";
      const rings = st.db ? [[-30, 0], [-20, 1 / 3], [-10, 2 / 3], [0, 1]] : [[0.25, .25], [0.5, .5], [0.75, .75], [1, 1]];
      for (const [lab, f] of rings) {
        if (f <= 0) continue;
        ctx.beginPath(); ctx.arc(C.x, C.y, f * C.R, 0, 2 * Math.PI); ctx.stroke();
        ctx.fillText(st.db ? lab + " dB" : String(lab), C.x + 4, C.y - f * C.R + 11);
      }
      for (let a = 0; a < 180; a += 30) {
        const r = a * Math.PI / 180; ctx.beginPath(); ctx.moveTo(C.x - C.R * Math.sin(r), C.y - C.R * Math.cos(r)); ctx.lineTo(C.x + C.R * Math.sin(r), C.y + C.R * Math.cos(r)); ctx.stroke();
      }
      ctx.textAlign = "center"; ctx.fillText("θ = 0° (wire axis)", C.x, C.y - C.R - 6); ctx.textAlign = "right"; ctx.fillText("θ = 90°", C.x + C.R - 2, C.y - 5);
      // half-power wedge
      const ls = S.ls;
      if (ls.hpbw !== null) {
        ctx.fillStyle = T.dark ? "rgba(61,214,198,.13)" : "rgba(15,157,148,.12)";
        for (const sgn of [1, -1]) {
          ctx.beginPath(); ctx.moveTo(C.x, C.y);
          for (let a = ls.lo; a <= ls.hi; a += 0.5) { const r = a * Math.PI / 180; ctx.lineTo(C.x + sgn * C.R * Math.sin(r), C.y - C.R * Math.cos(r)); }
          ctx.closePath(); ctx.fill();
        }
      }
      // pattern (both halves)
      ctx.strokeStyle = T.E; ctx.lineWidth = 2.2; ctx.fillStyle = T.dark ? "rgba(124,180,255,.16)" : "rgba(29,78,216,.10)";
      for (const sgn of [1, -1]) {
        ctx.beginPath(); ctx.moveTo(C.x, C.y);
        for (let i = 0; i < NT; i++) { const r = rad(P[i]) * C.R; ctx.lineTo(C.x + sgn * r * Math.sin(TH[i]), C.y - r * Math.cos(TH[i])); }
        ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      // the wire, to scale with the 1-wavelength reference
      const lpx = C.R * 0.42, half = Math.min(C.R * 0.95, st.L / 2 * lpx * 2);
      const ph = Math.cos(2 * Math.PI * st.t * 0.8);
      ctx.lineWidth = 4; ctx.lineCap = "round";
      for (let s = -1; s <= 1; s += 2) for (let m = 0; m < 24; m++) {
        const z0 = m / 24, z1 = (m + 1) / 24, zz = (z0 + z1) / 2 * st.L / 2;
        const I = Math.sin(2 * Math.PI * (st.L / 2 - zz)) * ph;
        ctx.strokeStyle = I >= 0 ? T.pos : T.neg; ctx.globalAlpha = 0.35 + 0.65 * Math.min(1, Math.abs(I));
        ctx.beginPath(); ctx.moveTo(C.x, C.y - s * (z0 * half + 3)); ctx.lineTo(C.x, C.y - s * (z1 * half + 3)); ctx.stroke();
      }
      ctx.globalAlpha = 1; ctx.lineCap = "butt";
      ctx.fillStyle = T.fg; ctx.beginPath(); ctx.arc(C.x, C.y, 3, 0, 2 * Math.PI); ctx.fill();
      // rectangular dB plot
      plotBox(ctx, T, B, "Pattern in dB versus θ");
      ctx.strokeStyle = T.grid; ctx.fillStyle = T.muted; ctx.font = "10px Inter, sans-serif"; ctx.textAlign = "right";
      const Ydb = v => B.y0 + (-Math.max(-40, v)) / 40 * (B.y1 - B.y0), Xa = a => B.x0 + a / 180 * (B.x1 - B.x0);
      for (const v of [0, -10, -20, -30, -40]) { ctx.beginPath(); ctx.moveTo(B.x0, Ydb(v)); ctx.lineTo(B.x1, Ydb(v)); ctx.stroke(); ctx.fillText(v + "", B.x0 - 4, Ydb(v) + 3); }
      ctx.textAlign = "center";
      for (const a of [0, 30, 60, 90, 120, 150, 180]) ctx.fillText(a + "°", Xa(a), B.y1 + 13);
      ctx.fillText("θ", B.x1 - 6, B.y1 + 26);
      ctx.fillStyle = T.dark ? "rgba(255,179,71,.85)" : "rgba(224,123,0,.85)"; ctx.textAlign = "left";
      ctx.beginPath(); ctx.strokeStyle = T.amber; ctx.setLineDash([4, 3]); ctx.moveTo(B.x0, Ydb(-3)); ctx.lineTo(B.x1, Ydb(-3)); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillText("−3 dB", B.x1 - 34, Ydb(-3) - 3);
      ctx.strokeStyle = T.E; ctx.lineWidth = 2; ctx.beginPath();
      for (let i = 0; i < NT; i++) { const x = Xa(AD[i]), y = Ydb(10 * Math.log10(P[i] + 1e-12)); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke();
      // current on the wire
      plotBox(ctx, T, BI, "Current on the wire, I(z) cos ωt  (feed at the centre)");
      ctx.strokeStyle = T.line; ctx.lineWidth = 1; ctx.setLineDash([3, 3]); ctx.beginPath();
      for (let i = 0; i <= 120; i++) { const z = -st.L / 2 + st.L * i / 120, x = BI.x0 + i / 120 * (BI.x1 - BI.x0); const v = Math.sin(2 * Math.PI * (st.L / 2 - Math.abs(z))); const y = (BI.y0 + BI.y1) / 2 - v * (BI.y1 - BI.y0) / 2.1; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = T.pos; ctx.lineWidth = 2.2; ctx.beginPath();
      for (let i = 0; i <= 120; i++) { const z = -st.L / 2 + st.L * i / 120, x = BI.x0 + i / 120 * (BI.x1 - BI.x0); const v = Math.sin(2 * Math.PI * (st.L / 2 - Math.abs(z))) * ph; const y = (BI.y0 + BI.y1) / 2 - v * (BI.y1 - BI.y0) / 2.1; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke();
      ctx.fillStyle = T.muted; ctx.textAlign = "left"; ctx.fillText("−L/2", BI.x0, BI.y1 + 14); ctx.textAlign = "right"; ctx.fillText("+L/2", BI.x1, BI.y1 + 14);
      ctx.textAlign = "center"; ctx.fillText("z", (BI.x0 + BI.x1) / 2, BI.y1 + 14);
      // readout
      const Dd = 10 * Math.log10(S.D), G = 10 * Math.log10(S.D * st.eff);
      const lobeAt = AD[ls.im] > 90 ? 180 - AD[ls.im] : AD[ls.im];
      readout.innerHTML = `Directivity <b>D = ${fmt(S.D)}</b> (${fmt(Dd)} dBi) &nbsp;·&nbsp; Gain <b>G = e·D = ${fmt(G)} dBi</b> &nbsp;·&nbsp; ` +
        `half-power beamwidth <b>${ls.hpbw === null ? "–" : fmt(ls.hpbw) + "°"}</b>` + (ls.hpbw !== null && lobeAt < 89 ? ` (main lobe at θ = ${fmt(lobeAt)}°)` : "") +
        ` &nbsp;·&nbsp; highest side lobe <b>${ls.sll === null || ls.sll < -60 ? "none" : fmt(ls.sll) + " dB"}</b>` +
        `<br>Input resistance at the feed (radiation only): <b>${S.Rin === null ? "very high (current minimum at the feed)" : fmt(S.Rin) + " Ω"}</b>. ` +
        `Reference: isotropic D = 1 (0 dBi), short dipole 1.5 (1.76 dBi), half-wave dipole 1.64 (2.15 dBi), 73 Ω.`;
    }
  }

  // ================================================================== 11. isotropic point sources
  // Scalar spherical waves u = sum a_n e^{-jkR_n}/R_n, observed in a plane containing the sources (units of wavelength).
  function isoSources(root) {
    const W = 760, H = 420, X0 = -8, X1 = 8, Y0 = -H / W * 8, Y1 = H / W * 8;
    const CW = 190, CH = Math.round(CW * H / W), k = 2 * Math.PI;
    const presets = {
      one: [[0, 0]],
      two: [[0, 0.25], [0, -0.25]],
      twoFar: [[0, 1.5], [0, -1.5]],
      four: [[0, 0.75], [0, 0.25], [0, -0.25], [0, -0.75]],
      eight: Array.from({ length: 8 }, (_, i) => [-6, (i - 3.5) * 0.5])
    };
    const st = { src: presets.one.map(([x, y]) => ({ x, y })), mode: "wave", t: 0, hover: null, play: true };
    const pr = selectCtrl("Sources", [["one", "1 isotropic source"], ["two", "2 sources, λ/2 apart"], ["twoFar", "2 sources, 3λ apart"],
      ["four", "4 sources in a line, λ/2"], ["eight", "8 sources at the left, λ/2"]], v => { st.src = presets[v].map(([x, y]) => ({ x, y })); field(); });
    const md = selectCtrl("View", [["wave", "Wave, instantaneous"], ["int", "Intensity |u|² (dB)"]], v => { st.mode = v; });
    const bP = button("❚❚ Pause", () => { st.play = !st.play; bP.textContent = st.play ? "❚❚ Pause" : "▶ Play"; });
    const { canvas, ctx, readout } = setup(root, W, H, [pr.row, md.row, bP, el("span", { class: "nf-hint" }, ["drag a source · hover to read the field"])],
      "Each source radiates the same spherical wave e^(−jkR)/R in every direction. The map is a plane through the sources, 16 λ wide. Several sources simply add, so their waves interfere: this sum is the array response.");
    const off = document.createElement("canvas"); off.width = CW; off.height = CH;
    const octx = off.getContext("2d"), img = octx.createImageData(CW, CH);
    const RE = new Float32Array(CW * CH), IM = new Float32Array(CW * CH);
    const wx = i => X0 + (i + 0.5) / CW * (X1 - X0), wy = j => Y1 - (j + 0.5) / CH * (Y1 - Y0);
    const sx = x => (x - X0) / (X1 - X0) * W, sy = y => (Y1 - y) / (Y1 - Y0) * H;
    function field() {
      for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) {
        let re = 0, im = 0; const x = wx(i), y = wy(j);
        for (const s of st.src) { const R = Math.max(0.12, Math.hypot(x - s.x, y - s.y)); re += Math.cos(k * R) / R; im -= Math.sin(k * R) / R; }
        RE[j * CW + i] = re; IM[j * CW + i] = im;
      }
    }
    field();
    const P = pointer(canvas, W, H); let drag = null;
    canvas.style.touchAction = "none"; canvas.style.cursor = "grab";
    canvas.addEventListener("pointerdown", ev => {
      const [X, Y] = P(ev), x = X0 + X / W * (X1 - X0), y = Y1 - Y / H * (Y1 - Y0);
      let best = null, bd = 0.6; for (const s of st.src) { const d = Math.hypot(x - s.x, y - s.y); if (d < bd) { bd = d; best = s; } }
      if (best) { drag = best; canvas.setPointerCapture(ev.pointerId); }
    });
    let pend = false;
    canvas.addEventListener("pointermove", ev => {
      const [X, Y] = P(ev), x = X0 + X / W * (X1 - X0), y = Y1 - Y / H * (Y1 - Y0);
      st.hover = { x, y };
      if (drag) { drag.x = Math.max(X0 + 0.3, Math.min(X1 - 0.3, x)); drag.y = Math.max(Y0 + 0.3, Math.min(Y1 - 0.3, y)); if (!pend) { pend = true; requestAnimationFrame(() => { pend = false; field(); }); } }
    });
    canvas.addEventListener("pointerup", () => { drag = null; });
    canvas.addEventListener("pointerleave", () => { st.hover = null; });
    runLoop(root, dt => { if (st.play) st.t += dt; draw(); });
    function draw() {
      const T = theme(), d = img.data, wt = 2 * Math.PI * 0.6 * st.t, c = Math.cos(wt), s = Math.sin(wt);
      const lo = T.dark ? [14, 17, 22] : [250, 251, 253], pos = T.dark ? [255, 123, 138] : [214, 51, 108], neg = T.dark ? [124, 180, 255] : [29, 78, 216];
      for (let p = 0; p < CW * CH; p++) {
        let r, g, b;
        if (st.mode === "wave") {
          const v = Math.tanh(2.4 * (RE[p] * c - IM[p] * s)), a = Math.abs(v), t = v >= 0 ? pos : neg;
          r = lo[0] + (t[0] - lo[0]) * a; g = lo[1] + (t[1] - lo[1]) * a; b = lo[2] + (t[2] - lo[2]) * a;
        } else {
          const db = 10 * Math.log10(RE[p] * RE[p] + IM[p] * IM[p] + 1e-9);
          [r, g, b] = parula((db + 24) / 30);
        }
        d[4 * p] = r; d[4 * p + 1] = g; d[4 * p + 2] = b; d[4 * p + 3] = 255;
      }
      octx.putImageData(img, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.save(); roundRect(ctx, 1, 1, W - 2, H - 2, 8); ctx.clip();
      ctx.imageSmoothingEnabled = true; ctx.drawImage(off, 0, 0, W, H);
      ctx.restore();
      roundRect(ctx, 1, 1, W - 2, H - 2, 8); ctx.strokeStyle = T.border; ctx.lineWidth = 1; ctx.stroke();
      // scale bar
      ctx.strokeStyle = T.fg; ctx.fillStyle = T.fg; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(16, H - 16); ctx.lineTo(16 + W / 16, H - 16); ctx.stroke();
      ctx.font = "11px Inter, sans-serif"; ctx.textAlign = "center"; ctx.fillText("1 λ", 16 + W / 32, H - 22);
      for (const sr of st.src) {
        ctx.beginPath(); ctx.arc(sx(sr.x), sy(sr.y), 5.5, 0, 2 * Math.PI); ctx.fillStyle = T.dark ? "#ffffff" : "#111827"; ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = T.dark ? "#111827" : "#ffffff"; ctx.stroke();
      }
      if (st.mode === "int") {
        const gx = W - 170, gy = H - 22;
        for (let i = 0; i < 140; i++) { const [r, g, b] = parula(i / 139); ctx.fillStyle = `rgb(${r | 0},${g | 0},${b | 0})`; ctx.fillRect(gx + i, gy, 1.2, 8); }
        ctx.fillStyle = T.dark ? T.fg : "#fff"; ctx.font = "10px Inter, sans-serif"; ctx.textAlign = "left"; ctx.fillText("−24 dB", gx, gy - 4); ctx.textAlign = "right"; ctx.fillText("+6 dB", gx + 140, gy - 4);
      }
      let txt = `${st.src.length} source${st.src.length > 1 ? "s" : ""}, equal amplitude and phase. `;
      if (st.hover) {
        const i = Math.max(0, Math.min(CW - 1, Math.floor((st.hover.x - X0) / (X1 - X0) * CW))), j = Math.max(0, Math.min(CH - 1, Math.floor((Y1 - st.hover.y) / (Y1 - Y0) * CH)));
        const p = j * CW + i, A = Math.hypot(RE[p], IM[p]), r0 = Math.hypot(st.hover.x - st.src[0].x, st.hover.y - st.src[0].y);
        txt += `At the cursor: distance to the first source <b>${fmt(r0)} λ</b>, |u| = <b>${fmt(A)}</b> (one source alone would give 1/R = ${fmt(1 / Math.max(0.12, r0))}), ` +
          `phase of the first source's wave −kR = <b>${fmt(((-360 * r0) % 360 + 360) % 360)}°</b>.`;
      } else txt += "Hover over the map to read |u| and the phase. With one source, |u| = 1/R: double the distance, half the amplitude, a quarter of the power.";
      readout.innerHTML = txt;
    }
  }

  // ================================================================== 12. array factor, element pattern, near-field array factor
  function arrayFactor(root) {
    const W = 760, H = 440, SINF = 985;
    const st = { N: 16, d: 0.5, th0: 20, elem: "iso", s: 1000 };
    const sN = slider("Elements N", 2, 64, 1, st.N, (v, o) => { st.N = v; o.textContent = v; calc(); });
    const sD = slider("Spacing d", 0.1, 1.5, 0.05, st.d, (v, o) => { st.d = v; o.textContent = fmt(v) + " λ"; calc(); });
    const sT = slider("Steering θ₀", 0, 90, 1, st.th0, (v, o) => { st.th0 = v; o.textContent = v + "°"; calc(); });
    const sR = slider("Observation distance", 0, 1000, 1, st.s, (v, o) => { st.s = v; calc(); });
    const se = selectCtrl("Element", [["iso", "Isotropic"], ["cos", "Patch-like, cos θ"]], v => { st.elem = v; calc(); });
    sN.out.textContent = st.N; sD.out.textContent = fmt(st.d) + " λ"; sT.out.textContent = st.th0 + "°";
    const { ctx, readout } = setup(root, W, H, [sN.row, sD.row, sT.row, se.row, sR.row],
      "Left: the pattern of a uniform linear array (ULA) in front of the array, in dB. Right: the same versus angle. Dashed: the far-field pattern. Dotted: the element pattern alone. Steering uses the usual far-field phases; move the observation distance inside 2D²/λ to see the pattern blur.");
    const NA = 721, A = new Float64Array(NA); for (let i = 0; i < NA; i++) A[i] = -90 + 180 * i / (NA - 1);
    let S = {};
    function pattern(r) {                                  // r = Infinity for the far field; positions in wavelengths
      const N = st.N, d = st.d, k = 2 * Math.PI, s0 = Math.sin(st.th0 * Math.PI / 180), out = new Float64Array(NA);
      const xs = Array.from({ length: N }, (_, n) => (n - (N - 1) / 2) * d);
      for (let i = 0; i < NA; i++) {
        const t = A[i] * Math.PI / 180, st_ = Math.sin(t), ct = Math.cos(t); let re = 0, im = 0;
        for (const x of xs) {
          let ph, amp = 1;
          if (r === Infinity) { ph = k * x * (st_ - s0); if (st.elem === "cos") amp = Math.max(0, ct); }
          else {
            const R = Math.sqrt(r * r + x * x - 2 * r * x * st_);
            ph = -k * (R - r) - k * x * s0; amp = r / R;
            if (st.elem === "cos") amp *= Math.max(0, r * ct / R);
          }
          re += amp * Math.cos(ph); im += amp * Math.sin(ph);
        }
        out[i] = (re * re + im * im) / (N * N);
      }
      return out;
    }
    function calc() {
      const D = (st.N - 1) * st.d, RD = Math.max(2 * D * D, 0.5);
      st.r = st.s > SINF ? Infinity : Math.max(1, RD * Math.pow(10, -1.7 + 2.7 * st.s / SINF));
      sR.out.textContent = st.r === Infinity ? "∞ (far field)" : fmt(st.r) + " λ = " + fmt(st.r / RD) + "·2D²/λ";
      const ff = pattern(Infinity), nf = st.r === Infinity ? ff : pattern(st.r);
      const mf = Math.max(...ff), mn = Math.max(...nf);
      const el_ = Array.from(A, a => st.elem === "cos" ? Math.max(1e-9, Math.cos(a * Math.PI / 180) ** 2) : 1);
      const P = Array.from(nf, v => v / mn), PF = Array.from(ff, v => v / mf);
      S = { P, PF, EL: el_, D, RD, loss: st.r === Infinity ? 0 : 10 * Math.log10(mn / mf), ls: lobeStats(P, A) };
      // grating lobes in the far field: sin(theta) = sin(theta0) + m / d
      const s0 = Math.sin(st.th0 * Math.PI / 180); S.gl = [];
      for (let m = -3; m <= 3; m++) if (m) { const v = s0 + m / st.d; if (Math.abs(v) <= 1) S.gl.push(Math.asin(v) * 180 / Math.PI); }
    }
    calc();
    const C = { x: 205, y: 392, R: 188 }, B = { x0: 446, x1: 742, y0: 52, y1: 360 };
    const FLOOR = -40;
    const rp = v => Math.max(0, 1 + 10 * Math.log10(v + 1e-12) / -FLOOR);
    onTheme(draw);
    [sN, sD, sT, sR].forEach(c => c.inp.addEventListener("input", () => { if (!draw._q) draw._q = requestAnimationFrame(() => { draw._q = 0; draw(); }); }));
    se.sel.addEventListener("change", draw);
    function draw() {
      const T = theme();
      ctx.clearRect(0, 0, W, H);
      roundRect(ctx, 1, 1, W - 2, H - 2, 8); ctx.fillStyle = T.panel; ctx.fill(); ctx.strokeStyle = T.border; ctx.stroke();
      // polar half-plane
      ctx.strokeStyle = T.grid; ctx.lineWidth = 1; ctx.fillStyle = T.muted; ctx.font = "10px Inter, sans-serif";
      for (const v of [-30, -20, -10, 0]) {
        const f = 1 + v / -FLOOR; ctx.beginPath(); ctx.arc(C.x, C.y, f * C.R, Math.PI, 2 * Math.PI); ctx.stroke();
        ctx.textAlign = "left"; ctx.fillText(v + " dB", C.x + f * C.R - 26, C.y + 13);
      }
      for (let a = -90; a <= 90; a += 30) {
        const r = a * Math.PI / 180; ctx.beginPath(); ctx.moveTo(C.x, C.y); ctx.lineTo(C.x + C.R * Math.sin(r), C.y - C.R * Math.cos(r)); ctx.stroke();
        ctx.textAlign = "center"; ctx.fillText(a + "°", C.x + (C.R + 12) * Math.sin(r), C.y - (C.R + 12) * Math.cos(r) + 3);
      }
      const poly = (P, color, lw, dash, fill) => {
        ctx.beginPath();
        for (let i = 0; i < NA; i++) { const r = rp(P[i]) * C.R, t = A[i] * Math.PI / 180, x = C.x + r * Math.sin(t), y = C.y - r * Math.cos(t); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
        if (fill) { ctx.lineTo(C.x, C.y); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); }
        ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.setLineDash(dash || []); ctx.stroke(); ctx.setLineDash([]);
      };
      if (st.elem === "cos") poly(S.EL, T.muted, 1.3, [2, 3]);
      if (st.r !== Infinity) poly(S.PF, T.amber, 1.4, [5, 4]);
      poly(S.P, T.E, 2, null, T.dark ? "rgba(124,180,255,.14)" : "rgba(29,78,216,.09)");
      // steering direction and the array itself
      const t0 = st.th0 * Math.PI / 180;
      ctx.strokeStyle = T.acc; ctx.fillStyle = T.acc; ctx.lineWidth = 1.5; ctx.setLineDash([2, 3]);
      ctx.beginPath(); ctx.moveTo(C.x, C.y); ctx.lineTo(C.x + C.R * Math.sin(t0), C.y - C.R * Math.cos(t0)); ctx.stroke(); ctx.setLineDash([]);
      const n = st.N, span = Math.min(150, 4 * (n - 1) * st.d / 0.5 + 4), dx = n > 1 ? span / (n - 1) : 0;
      ctx.fillStyle = T.fg;
      for (let i = 0; i < n; i++) ctx.fillRect(C.x - span / 2 + i * dx - 1.5, C.y - 1.5, 3, 3);
      ctx.font = "600 11.5px Inter, sans-serif"; ctx.textAlign = "left"; ctx.fillStyle = T.fg;
      ctx.fillText(st.r === Infinity ? "Far-field pattern" : "Pattern at r = " + fmt(st.r) + " λ", 14, 22);
      // rectangular plot
      plotBox(ctx, T, B, "Normalised pattern (dB) versus θ");
      const Xa = a => B.x0 + (a + 90) / 180 * (B.x1 - B.x0), Yd = v => B.y0 + Math.min(1, -v / -FLOOR) * (B.y1 - B.y0);
      ctx.strokeStyle = T.grid; ctx.fillStyle = T.muted; ctx.font = "10px Inter, sans-serif";
      for (const v of [0, -10, -20, -30, -40]) { ctx.beginPath(); ctx.moveTo(B.x0, Yd(v)); ctx.lineTo(B.x1, Yd(v)); ctx.stroke(); ctx.textAlign = "right"; ctx.fillText(v, B.x0 - 4, Yd(v) + 3); }
      ctx.textAlign = "center"; for (const a of [-90, -60, -30, 0, 30, 60, 90]) ctx.fillText(a + "°", Xa(a), B.y1 + 14);
      const line = (P, color, lw, dash) => {
        ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.setLineDash(dash || []); ctx.beginPath();
        for (let i = 0; i < NA; i++) { const x = Xa(A[i]), y = Yd(Math.max(FLOOR, 10 * Math.log10(P[i] + 1e-12))); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
        ctx.stroke(); ctx.setLineDash([]);
      };
      if (st.elem === "cos") line(S.EL, T.muted, 1.2, [2, 3]);
      if (st.r !== Infinity) line(S.PF, T.amber, 1.3, [5, 4]);
      line(S.P, T.E, 2);
      for (const g of S.gl) { ctx.fillStyle = T.H; ctx.textAlign = "center"; ctx.font = "600 10px Inter, sans-serif"; ctx.fillText("grating lobe", Xa(g), B.y0 + 12); }
      // legend
      ctx.font = "10.5px Inter, sans-serif"; ctx.textAlign = "left";
      let ly = B.y1 + 34; const leg = (c, dash, t, x) => { ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.setLineDash(dash || []); ctx.beginPath(); ctx.moveTo(x, ly - 4); ctx.lineTo(x + 18, ly - 4); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = T.fg; ctx.fillText(t, x + 23, ly); };
      leg(T.E, null, st.r === Infinity ? "array pattern" : "pattern at r", B.x0);
      if (st.r !== Infinity) leg(T.amber, [5, 4], "far field", B.x0 + 108);
      if (st.elem === "cos") leg(T.muted, [2, 3], "element", B.x0 + 196);
      // readout
      const ls = S.ls;
      readout.innerHTML = `Aperture D = (N−1)d = <b>${fmt(S.D)} λ</b>, far-field distance 2D²/λ = <b>${fmt(S.RD)} λ</b> &nbsp;·&nbsp; ` +
        (st.r !== Infinity && ls.sll !== null && ls.sll > -6 && !S.gl.length ? `main lobe <b>distorted</b> (split and filled in)` :
          `beamwidth <b>${ls.hpbw === null ? "–" : fmt(ls.hpbw) + "°"}</b> &nbsp;·&nbsp; highest side lobe <b>${ls.sll === null ? "–" : fmt(ls.sll) + " dB"}</b>`) +
        (S.gl.length ? ` &nbsp;·&nbsp; <span style="color:${T.H}"><b>grating lobe${S.gl.length > 1 ? "s" : ""} at ${S.gl.map(g => fmt(g) + "°").join(", ")}</b> (d too large for this steering angle)</span>` : "") +
        (st.r !== Infinity ? `<br>At r = ${fmt(st.r)} λ the far-field steering phases no longer add up coherently: the peak is <b>${fmt(-S.loss)} dB</b> below the far-field value. Focusing (matching the phases to the spherical wave) recovers it.` : "");
    }
    draw();
  }

  // ------------------------------------------------------------------ bootstrap
  const DEMOS = {
    "gauss-e": gaussE, "gauss-b": gaussB, faraday, ampere, "em-wave": emWave, dipole,
    "nf-scan": nfScan, "eh-dipole": ehDipole, "aperture-regions": apertureRegions,
    "wire-pattern": wirePattern, "iso-sources": isoSources, "array-factor": arrayFactor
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
