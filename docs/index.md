---
hide:
  - navigation
  - toc
---

<div class="nf-hero" markdown>
<div class="nf-hero__text" markdown>

<span class="nf-eyebrow">Open tutorial · Radiative near field · 6G</span>

<h1 class="nf-hero__title">Near-Field Hub</h1>

<p class="nf-hero__lead">
Extremely large antenna arrays and higher carrier frequencies put users, targets and scatterers
inside the <strong>radiative near field</strong>, where wavefronts are spherical and the channel
depends on <strong>distance as well as angle</strong>. This hub is a structured, open tutorial on
what changes and how to exploit it, from electromagnetics to communication, sensing,
localization and imaging.
</p>

[Start the tutorial :material-arrow-right:](blog/introduction/basics.md){ .md-button .md-button--primary }
[Fundamental papers](papers.md){ .md-button }

<div class="nf-hero__meta">
<span><span class="twemoji"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 21.5c-1.35-.85-3.8-1.5-5.5-1.5-1.65 0-3.35.3-4.75 1.05-.1.05-.15.05-.25.05-.25 0-.5-.25-.5-.5V6c.6-.45 1.25-.75 2-1 1.11-.35 2.33-.5 3.5-.5 1.95 0 4.05.4 5.5 1.5 1.45-1.1 3.55-1.5 5.5-1.5 1.17 0 2.39.15 3.5.5.75.25 1.4.55 2 1v14.6c0 .25-.25.5-.5.5-.1 0-.15 0-.25-.05-1.4-.75-3.1-1.05-4.75-1.05-1.7 0-4.15.65-5.5 1.5M12 8v11.5c1.35-.85 3.8-1.5 5.5-1.5 1.2 0 2.4.15 3.5.5V7c-1.1-.35-2.3-.5-3.5-.5-1.7 0-4.15.65-5.5 1.5m1 3.5c1.11-.68 2.6-1 4.5-1 .91 0 1.76.09 2.5.28V9.23c-.87-.15-1.71-.23-2.5-.23q-2.655 0-4.5.84zm4.5.17c-1.71 0-3.21.26-4.5.79v1.69c1.11-.65 2.6-.99 4.5-.99 1.04 0 1.88.08 2.5.24v-1.5c-.87-.16-1.71-.23-2.5-.23m2.5 2.9c-.87-.16-1.71-.24-2.5-.24-1.83 0-3.33.27-4.5.8v1.69c1.11-.66 2.6-.99 4.5-.99 1.04 0 1.88.08 2.5.24z"/></svg></span> Step-by-step posts</span>
<span><span class="twemoji"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M16 0H8C6.9 0 6 .9 6 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V6zm4 18H8V2h7v5h5zM4 4v18h16v2H4c-1.1 0-2-.9-2-2V4zm6 6v2h8v-2zm0 4v2h5v-2z"/></svg></span> Curated reading list</span>
<span><span class="twemoji"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M8 3a2 2 0 0 0-2 2v4a2 2 0 0 1-2 2H3v2h1a2 2 0 0 1 2 2v4a2 2 0 0 0 2 2h2v-2H8v-5a2 2 0 0 0-2-2 2 2 0 0 0 2-2V5h2V3m6 0a2 2 0 0 1 2 2v4a2 2 0 0 0 2 2h1v2h-1a2 2 0 0 0-2 2v4a2 2 0 0 1-2 2h-2v-2h2v-5a2 2 0 0 1 2-2 2 2 0 0 1-2-2V5h-2V3z"/></svg></span> Research code</span>
</div>

</div>
<figure class="nf-hero__figure">
<img src="assets/figures/nf_overview.webp" alt="Field regions of a large antenna array: reactive near field, radiating near field with distance- and angle-domain beam focusing, and far field with interference between users at the same angle" width="1200" height="1002">
<figcaption>Reactive near field, radiating near field and far field of a large array. In the near field, beams can be focused in both <em>angle</em> and <em>distance</em>; in the far field, users at the same angle interfere.</figcaption>
</figure>
</div>

<h2 class="nf-section-title">What changes in the near field</h2>

<div class="nf-ideas">
<div class="nf-idea">
<div class="nf-idea__icon"><span class="twemoji"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M20 12h2v2h-2c-1.38 0-2.74-.35-4-1-2.5 1.3-5.5 1.3-8 0-1.26.65-2.63 1-4 1H2v-2h2c1.39 0 2.78-.47 4-1.33 2.44 1.71 5.56 1.71 8 0 1.22.86 2.61 1.33 4 1.33m0-6h2v2h-2c-1.38 0-2.74-.35-4-1-2.5 1.3-5.5 1.3-8 0-1.26.65-2.63 1-4 1H2V6h2c1.39 0 2.78-.47 4-1.33 2.44 1.71 5.56 1.71 8 0C17.22 5.53 18.61 6 20 6m0 12h2v2h-2c-1.38 0-2.74-.35-4-1-2.5 1.3-5.5 1.3-8 0-1.26.65-2.63 1-4 1H2v-2h2c1.39 0 2.78-.47 4-1.33 2.44 1.71 5.56 1.71 8 0 1.22.86 2.61 1.33 4 1.33"/></svg></span></div>
<h3>Spherical wavefronts</h3>
<p>Each antenna sees the source from a slightly different angle, so the channel encodes distance as well as direction.</p>
</div>
<div class="nf-idea">
<div class="nf-idea__icon"><span class="twemoji"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M11 2v2.07A8 8 0 0 0 4.07 11H2v2h2.07A8 8 0 0 0 11 19.93V22h2v-2.07A8 8 0 0 0 19.93 13H22v-2h-2.07A8 8 0 0 0 13 4.07V2m-2 4.08V8h2V6.09c2.5.41 4.5 2.41 4.92 4.91H16v2h1.91c-.41 2.5-2.41 4.5-4.91 4.92V16h-2v1.91C8.5 17.5 6.5 15.5 6.08 13H8v-2H6.09C6.5 8.5 8.5 6.5 11 6.08M12 11a1 1 0 0 0-1 1 1 1 0 0 0 1 1 1 1 0 0 0 1-1 1 1 0 0 0-1-1"/></svg></span></div>
<h3>Beam focusing</h3>
<p>Energy is concentrated at a point rather than along a direction, with the same phase-shifter hardware.</p>
</div>
<div class="nf-idea">
<div class="nf-idea__icon"><span class="twemoji"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M13.07 10.41a5 5 0 0 0 0-5.82A3.4 3.4 0 0 1 15 4a3.5 3.5 0 0 1 0 7 3.4 3.4 0 0 1-1.93-.59M5.5 7.5A3.5 3.5 0 1 1 9 11a3.5 3.5 0 0 1-3.5-3.5m2 0A1.5 1.5 0 1 0 9 6a1.5 1.5 0 0 0-1.5 1.5M16 17v2H2v-2s0-4 7-4 7 4 7 4m-2 0c-.14-.78-1.33-2-5-2s-4.93 1.31-5 2m11.95-4A5.32 5.32 0 0 1 18 17v2h4v-2s0-3.63-6.06-4Z"/></svg></span></div>
<h3>Distance-domain multiplexing</h3>
<p>Users that share one direction can be served at the same time by separating them in range.</p>
</div>
<div class="nf-idea">
<div class="nf-idea__icon"><span class="twemoji"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="m19.07 4.93-1.41 1.41A8.01 8.01 0 0 1 20 12a8 8 0 0 1-8 8 8 8 0 0 1-8-8c0-4.08 3.05-7.44 7-7.93v2.02C8.16 6.57 6 9.03 6 12a6 6 0 0 0 6 6 6 6 0 0 0 6-6c0-1.66-.67-3.16-1.76-4.24l-1.41 1.41C15.55 9.9 16 10.9 16 12a4 4 0 0 1-4 4 4 4 0 0 1-4-4c0-1.86 1.28-3.41 3-3.86v2.14c-.6.35-1 .98-1 1.72a2 2 0 0 0 2 2 2 2 0 0 0 2-2c0-.74-.4-1.38-1-1.72V2h-1A10 10 0 0 0 2 12a10 10 0 0 0 10 10 10 10 0 0 0 10-10c0-2.76-1.12-5.26-2.93-7.07"/></svg></span></div>
<h3>Single-array sensing</h3>
<p>Angle and range of a target from one array, even with a narrowband signal.</p>
</div>
</div>

<h2 class="nf-section-title">Start here</h2>
<p class="nf-section-sub">The Introduction series builds the notation and intuition used everywhere else on the site.</p>

<div class="nf-path">
<a class="nf-step" href="blog/introduction/basics/"><span class="nf-step__n">1</span><span class="nf-step__t">Basics of the Radiative Near Field</span><span class="nf-step__d">Field regions, λ/2 and 2D²/λ, why it matters for 6G</span></a>
<a class="nf-step" href="blog/introduction/wavefront-propagation/"><span class="nf-step__n">2</span><span class="nf-step__t">Wavefront Propagation</span><span class="nf-step__d">Exact, Fresnel and planar models; the Rayleigh distance</span></a>
<a class="nf-step" href="blog/introduction/array-response-vectors/"><span class="nf-step__n">3</span><span class="nf-step__t">Array Response Vectors</span><span class="nf-step__d">Near- vs far-field steering vectors and their mismatch</span></a>
<a class="nf-step" href="blog/introduction/beam-steering/"><span class="nf-step__n">4</span><span class="nf-step__t">Beam Steering</span><span class="nf-step__d">Array factor, beamwidth, grating lobes, DFT codebooks</span></a>
<a class="nf-step" href="blog/introduction/beam-focusing/"><span class="nf-step__n">5</span><span class="nf-step__t">Beam Focusing</span><span class="nf-step__d">Focal spots, distance multiplexing, polar codebooks</span></a>
<a class="nf-step" href="blog/introduction/beam-depth/"><span class="nf-step__n">6</span><span class="nf-step__t">Beam Depth</span><span class="nf-step__d">Closed-form 3-dB depth and the focusing limit</span></a>
</div>

<h2 class="nf-section-title">Explore by topic</h2>

<div class="nf-topics">
<a class="nf-topic" href="blog/introduction/"><div class="nf-topic__icon"><span class="twemoji"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 3 1 9l4 2.18v6L12 21l7-3.82v-6l2-1.09V17h2V9zm6.82 6L12 12.72 5.18 9 12 5.28zM17 16l-5 2.72L7 16v-3.73L12 15l5-2.73z"/></svg></span></div><div><h3>Introduction</h3><p>Regions, wavefronts, response vectors, steering, focusing and depth.</p><span class="nf-pill nf-pill--ok">6 posts published</span></div></a>
<a class="nf-topic" href="blog/electromagnetics/"><div class="nf-topic__icon"><span class="twemoji"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M7 2h10l-3.5 7H17l-7 13v-8H7zm2 2v8h3v2.66L14 11h-3.76l3.52-7z"/></svg></span></div><div><h3>Electromagnetics</h3><p>Maxwell's equations, waves, near and far field, E and H in each region, measurements, patterns and arrays.</p><span class="nf-pill nf-pill--ok">12 posts published</span></div></a>
<a class="nf-topic" href="blog/communication/"><div class="nf-topic__icon"><span class="twemoji"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M4.93 3.93A9.97 9.97 0 0 0 2 11c0 2.76 1.12 5.26 2.93 7.07l1.41-1.41A7.94 7.94 0 0 1 4 11c0-2.21.89-4.22 2.34-5.66zm14.14 0-1.41 1.41A7.96 7.96 0 0 1 20 11c0 2.22-.89 4.22-2.34 5.66l1.41 1.41A9.97 9.97 0 0 0 22 11c0-2.76-1.12-5.26-2.93-7.07M7.76 6.76A5.98 5.98 0 0 0 6 11c0 1.65.67 3.15 1.76 4.24l1.41-1.41A4 4 0 0 1 8 11c0-1.11.45-2.11 1.17-2.83zm8.48 0-1.41 1.41A4 4 0 0 1 16 11c0 1.11-.45 2.11-1.17 2.83l1.41 1.41A5.98 5.98 0 0 0 18 11c0-1.65-.67-3.15-1.76-4.24M12 9a2 2 0 0 0-2 2 2 2 0 0 0 2 2 2 2 0 0 0 2-2 2 2 0 0 0-2-2m-1 6v4h-1a1 1 0 0 0-1 1H2v2h7a1 1 0 0 0 1 1h4a1 1 0 0 0 1-1h7v-2h-7a1 1 0 0 0-1-1h-1v-4z"/></svg></span></div><div><h3>Communication</h3><p>The end-to-end link, channel models, OFDM, massive MIMO and the near field of large arrays.</p><span class="nf-pill nf-pill--ok">Parts 1–7 published: 58 posts</span></div></a>
<a class="nf-topic" href="blog/isac/"><div class="nf-topic__icon"><span class="twemoji"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 10a2 2 0 0 1 2 2 2 2 0 0 1-.47 1.29L16.7 22h-2.13L12 14.93 9.43 22H7.3l3.17-8.71A2 2 0 0 1 10 12a2 2 0 0 1 2-2m0-2a4 4 0 0 0-4 4c0 .5.1 1 .28 1.46l-.88 2.4A6.03 6.03 0 0 1 6 12a6 6 0 0 1 6-6 6 6 0 0 1 6 6c0 1.47-.53 2.81-1.4 3.86l-.88-2.4C15.9 13 16 12.5 16 12a4 4 0 0 0-4-4m0-4a8 8 0 0 0-8 8c0 2.36 1 4.5 2.64 5.94l-.72 2A10 10 0 0 1 2 12 10 10 0 0 1 12 2a10 10 0 0 1 10 10c0 3.23-1.54 6.11-3.92 7.94l-.72-2C19 16.5 20 14.36 20 12a8 8 0 0 0-8-8"/></svg></span></div><div><h3>ISAC</h3><p>Integrated sensing and communication: one waveform, two jobs, and how radar and communication converge, diverge and help each other, plus a STAP lab simulator.</p><span class="nf-pill nf-pill--ok">11 posts published</span></div></a>
<a class="nf-topic" href="blog/structured-waves/"><div class="nf-topic__icon"><span class="twemoji"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M8 14.25 4.75 11H7c.25-5.61 2.39-10 5-10 2 0 3.77 2.64 4.55 6.45C20.36 8.23 23 10 23 12c0 1.83-2.17 3.43-5.4 4.3l.29-2.03C19.8 13.72 21 12.91 21 12c0-1.06-1.65-2-4.13-2.5.08.79.13 1.63.13 2.5 0 6.08-2.24 11-5 11-1.83 0-3.43-2.17-4.3-5.4l2.03.29C10.28 19.8 11.09 21 12 21c1.66 0 3-4.03 3-9q0-1.5-.15-2.85Q13.5 9 12 9l-1.86.06.29-2.01L12 7c.87 0 1.71.05 2.5.13C14 4.65 13.06 3 12 3c-1.54 0-2.82 3.5-3 8h2.25zM14.25 16 11 19.25V17c-5.61-.25-10-2.39-10-5 0-1.83 2.17-3.43 5.4-4.3l-.29 2.03C4.2 10.28 3 11.09 3 12c0 1.54 3.5 2.82 8 3v-2.25z"/></svg></span></div><div><h3>Structured Waves</h3><p>Bessel beams that keep their core, Airy beams that bend, and OAM versus MIMO.</p><span class="nf-pill nf-pill--ok">10 posts published</span></div></a>
<a class="nf-topic" href="blog/tactical-links/"><div class="nf-topic__icon"><span class="twemoji"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M9 2a1 1 0 0 0-1 1v17c0 1.11.89 2 2 2h5c1.11 0 2-.89 2-2V9c0-1.11-.89-2-2-2h-5V3a1 1 0 0 0-1-1m1 7h5v4h-5z"/></svg></span></div><div><h3>Spread Spectrum and Tactical Links</h3><p>DSSS, hopping, GPS, Link 16, NATO waveforms, MANETs and airborne radios.</p><span class="nf-pill nf-pill--ok">10 posts published</span></div></a>
<a class="nf-topic" href="blog/airborne/"><div class="nf-topic__icon"><span class="twemoji"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M20.56 3.91c.59.59.59 1.54 0 2.12l-3.89 3.89 2.12 9.19-1.41 1.42-3.88-7.43L9.6 17l.36 2.47-1.07 1.06-1.76-3.18-3.19-1.77L5 14.5l2.5.37L11.37 11 3.94 7.09l1.42-1.41 9.19 2.12 3.89-3.89c.56-.58 1.56-.58 2.12 0"/></svg></span></div><div><h3>Airborne Radios and Data Links</h3><p>Inside an airborne radio, end-to-end model, non-coherent waveforms and spectra, data links, airworthiness and reliability.</p><span class="nf-pill nf-pill--ok">16 posts published</span></div></a>
<a class="nf-topic" href="blog/sensing/"><div class="nf-topic__icon"><span class="twemoji"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="m19.07 4.93-1.41 1.41A8.01 8.01 0 0 1 20 12a8 8 0 0 1-8 8 8 8 0 0 1-8-8c0-4.08 3.05-7.44 7-7.93v2.02C8.16 6.57 6 9.03 6 12a6 6 0 0 0 6 6 6 6 0 0 0 6-6c0-1.66-.67-3.16-1.76-4.24l-1.41 1.41C15.55 9.9 16 10.9 16 12a4 4 0 0 1-4 4 4 4 0 0 1-4-4c0-1.86 1.28-3.41 3-3.86v2.14c-.6.35-1 .98-1 1.72a2 2 0 0 0 2 2 2 2 0 0 0 2-2c0-.74-.4-1.38-1-1.72V2h-1A10 10 0 0 0 2 12a10 10 0 0 0 10 10 10 10 0 0 0 10-10c0-2.76-1.12-5.26-2.93-7.07"/></svg></span></div><div><h3>Sensing</h3><p>Radar fundamentals, waveforms and MIMO radar, near-field radar and transverse velocity, drones, vital signs and in-cabin sensing.</p><span class="nf-pill nf-pill--ok">24 posts published</span></div></a>
<a class="nf-topic" href="blog/localization/"><div class="nf-topic__icon"><span class="twemoji"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 4c2.2 0 4 1.8 4 4 0 2.1-2.1 5.5-4 7.9-1.9-2.5-4-5.8-4-7.9 0-2.2 1.8-4 4-4m0-2C8.7 2 6 4.7 6 8c0 4.5 6 11 6 11s6-6.6 6-11c0-3.3-2.7-6-6-6m0 4c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2m8 13c0 2.2-3.6 4-8 4s-8-1.8-8-4c0-1.3 1.2-2.4 3.1-3.2l.6.9c-1 .5-1.7 1.1-1.7 1.8 0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5c0-.7-.7-1.3-1.8-1.8l.6-.9c2 .8 3.2 1.9 3.2 3.2"/></svg></span></div><div><h3>Localization</h3><p>ToA, TDoA, AoA, RSS, compressed sensing, single-anchor near-field localization and sensor fusion.</p><span class="nf-pill nf-pill--ok">17 posts published</span></div></a>
<a class="nf-topic" href="blog/imaging/"><div class="nf-topic__icon"><span class="twemoji"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 9a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3m7 10h-4v2h4a2 2 0 0 0 2-2v-4h-2m0-12h-4v2h4v4h2V5a2 2 0 0 0-2-2M5 5h4V3H5a2 2 0 0 0-2 2v4h2m0 6H3v4a2 2 0 0 0 2 2h4v-2H5z"/></svg></span></div><div><h3>Imaging</h3><p>SAR, ISAR, the radar data cube, near-field resolution and angle–Doppler imaging.</p><span class="nf-pill nf-pill--ok">9 posts published</span></div></a>
</div>

<h2 class="nf-section-title">Resources</h2>

<div class="nf-resources">
<a href="papers/"><span class="twemoji"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M16 0H8C6.9 0 6 .9 6 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V6zm4 18H8V2h7v5h5zM4 4v18h16v2H4c-1.1 0-2-.9-2-2V4zm6 6v2h8v-2zm0 4v2h5v-2z"/></svg></span><span><strong>Research papers</strong>Fundamental reading list by topic</span></a>
<a href="codes/"><span class="twemoji"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M8 3a2 2 0 0 0-2 2v4a2 2 0 0 1-2 2H3v2h1a2 2 0 0 1 2 2v4a2 2 0 0 0 2 2h2v-2H8v-5a2 2 0 0 0-2-2 2 2 0 0 0 2-2V5h2V3m6 0a2 2 0 0 1 2 2v4a2 2 0 0 0 2 2h1v2h-1a2 2 0 0 0-2 2v4a2 2 0 0 1-2 2h-2v-2h2v-5a2 2 0 0 1 2-2 2 2 0 0 1-2-2V5h-2V3z"/></svg></span><span><strong>Simulation codes</strong>Code for our papers and key near-field papers</span></a>
<a href="videos/"><span class="twemoji"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 20c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8m0-18A10 10 0 0 0 2 12a10 10 0 0 0 10 10 10 10 0 0 0 10-10A10 10 0 0 0 12 2m-2 14.5 6-4.5-6-4.5z"/></svg></span><span><strong>Videos</strong>Lectures and animated explanations</span></a>
<a href="presentations/"><span class="twemoji"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M2 3h8a2 2 0 0 1 2-2 2 2 0 0 1 2 2h8v2h-1v11h-5.75L17 22h-2l-1.75-6h-2.5L9 22H7l1.75-6H3V5H2zm3 2v9h14V5z"/></svg></span><span><strong>Presentations</strong>Slides from tutorials and talks</span></a>
</div>

<div class="nf-cta" markdown>
<div>
<h3>Contribute or suggest a topic</h3>
<p>Corrections, new posts, papers and code are welcome. Every page has an edit link, and issues are open on GitHub.</p>
</div>
[:fontawesome-brands-github: View on GitHub](https://github.com/ahmedhussain214/Near-Field-Hub){ .md-button }
</div>
