# Blog: the near-field tutorial

This blog is a **structured tutorial** on the *radiative* near field. Each post covers **one topic**,
with equations, figures and, where they help, interactive animations. The categories build on
one another, but each post states what it assumes, so you can also jump straight to the topic you need.

!!! tip "Suggested reading order"
    **Introduction → Electromagnetics → Communication → ISAC → Structured Waves → Spread Spectrum and Tactical Links → Airborne Radios and Data Links → Sensing → Localization → Imaging.**
    The Introduction gives the notation used throughout the site (array geometry, response vectors).

## Categories

<div class="grid cards" markdown>

-   :material-school:{ .lg .middle } **[Introduction](introduction/index.md)**

    ---

    The basics: field regions, wavefront propagation, array response vectors, beam steering, beam focusing, beam depth.

-   :material-flash:{ .lg .middle } **[Electromagnetics](electromagnetics/index.md)**

    ---

    Maxwell's equations one law at a time, waves, near and far field, E and H in each region, near-field measurements.

-   :material-access-point-network:{ .lg .middle } **[Communication](communication/index.md)**

    ---

    The full link (coding, mapping, pulse shaping, detection, synchronization, estimation), then channel models, OFDM, massive MIMO and the near field.

-   :material-radio-tower:{ .lg .middle } **[ISAC](isac/index.md)**

    ---

    Integrated sensing and communication: levels of integration, link budgets, time scales, architectures, and radar and communication side by side.

-   :material-rotate-orbit:{ .lg .middle } **[Structured Waves](structured-waves/index.md)**

    ---

    Bessel beams that do not spread, Airy beams that bend, and orbital angular momentum: is OAM anything more than MIMO?

-   :material-radio-handheld:{ .lg .middle } **[Spread Spectrum and Tactical Links](tactical-links/index.md)**

    ---

    DSSS and frequency hopping, GPS signals, NATO waveforms and Link 16, modulation classification, tactical data link and MANET design, and radios for fast aircraft.

-   :material-airplane:{ .lg .middle } **[Airborne Radios and Data Links](airborne/index.md)**

    ---

    How radios and data links for aircraft are designed: the radio's interior and standards, an end-to-end model, non-coherent and constant-envelope waveforms with their spectra, the aeronautical channel, antennas and co-site interference, civil and military data links, airworthiness, reliability and limitations.

-   :material-radar:{ .lg .middle } **[Sensing](sensing/index.md)**

    ---

    Radar from first principles (range equation, pulse compression, Doppler, MTI, CFAR, arrays, FMCW, STAP); waveforms (ambiguity function, phase codes, OFDM) and MIMO radar; near-field radar and transverse velocity; drones, vital signs and in-cabin sensing.

-   :material-map-marker-radius:{ .lg .middle } **[Localization](localization/index.md)**

    ---

    ToA, TDoA, AoA, RSS, phase ranging, GNSS and compressed sensing; single-anchor near-field localization; Kalman and particle filters.

-   :material-image-filter-hdr:{ .lg .middle } **[Imaging](imaging/index.md)**

    ---

    SAR, ISAR, the radar data cube, image formation and MIMO, then near-field resolution and angle–Doppler imaging.

</div>

## Post status

<span class="nf-status ready">published</span> posts are complete.
<span class="nf-status">outline</span> posts show the planned structure and are being written.

| Post | Category | Status |
|---|---|---|
| [Basics of the Radiative Near Field](introduction/basics.md) | Introduction | <span class="nf-status ready">published</span> |
| [Wavefront Propagation](introduction/wavefront-propagation.md) | Introduction | <span class="nf-status ready">published</span> |
| [Array Response Vectors](introduction/array-response-vectors.md) | Introduction | <span class="nf-status ready">published</span> |
| [Beam Steering](introduction/beam-steering.md) | Introduction | <span class="nf-status ready">published</span> |
| [Beam Focusing](introduction/beam-focusing.md) | Introduction | <span class="nf-status ready">published</span> |
| [Beam Depth](introduction/beam-depth.md) | Introduction | <span class="nf-status ready">published</span> |
| [Maxwell's Equations at a Glance](electromagnetics/maxwell-equations.md) | Electromagnetics | <span class="nf-status ready">published</span> |
| [Gauss's Law](electromagnetics/gauss-law.md) | Electromagnetics | <span class="nf-status ready">published</span> |
| [Gauss's Law for Magnetism](electromagnetics/gauss-law-magnetism.md) | Electromagnetics | <span class="nf-status ready">published</span> |
| [Faraday's Law](electromagnetics/faraday-law.md) | Electromagnetics | <span class="nf-status ready">published</span> |
| [The Ampère–Maxwell Law](electromagnetics/ampere-maxwell-law.md) | Electromagnetics | <span class="nf-status ready">published</span> |
| [Electromagnetic Waves from Maxwell](electromagnetics/em-waves.md) | Electromagnetics | <span class="nf-status ready">published</span> |
| [Near and Far Field from Maxwell's Equations](electromagnetics/near-and-far-field.md) | Electromagnetics | <span class="nf-status ready">published</span> |
| [Near-Field Measurements in Anechoic Chambers](electromagnetics/near-field-measurements.md) | Electromagnetics | <span class="nf-status ready">published</span> |
| [E and H in Each Field Region](electromagnetics/field-regions-e-h.md) | Electromagnetics | <span class="nf-status ready">published</span> |
| [Fields & Radiation Patterns](electromagnetics/fields-and-radiation-patterns.md) | Electromagnetics | <span class="nf-status ready">published</span> |
| [Fields of an Isotropic Antenna](electromagnetics/isotropic-antenna.md) | Electromagnetics | <span class="nf-status ready">published</span> |
| [Antenna Arrays](electromagnetics/antenna-arrays.md) | Electromagnetics | <span class="nf-status ready">published</span> |
| [The Communication Chain, End to End](communication/communication-chain.md) | Communication | <span class="nf-status ready">published</span> |
| [Channel Coding: Redundancy on Purpose](communication/channel-coding.md) | Communication | <span class="nf-status ready">published</span> |
| [Symbol Mapping: From Bits to Constellation Points](communication/symbol-mapping.md) | Communication | <span class="nf-status ready">published</span> |
| [Pulse Shaping and the Nyquist Criterion](communication/pulse-shaping.md) | Communication | <span class="nf-status ready">published</span> |
| [I/Q Modulation: From Baseband to the Carrier](communication/iq-modulation.md) | Communication | <span class="nf-status ready">published</span> |
| [Noise, SNR and Eb/N0](communication/noise-and-snr.md) | Communication | <span class="nf-status ready">published</span> |
| [Detection and Bit Error Rate](communication/detection-and-ber.md) | Communication | <span class="nf-status ready">published</span> |
| [Synchronization: Timing, Frequency and Phase](communication/synchronization.md) | Communication | <span class="nf-status ready">published</span> |
| [Channel Estimation and Equalization](communication/channel-estimation-equalization.md) | Communication | <span class="nf-status ready">published</span> |
| [Path Loss and the Link Budget](communication/path-loss-link-budget.md) | Communication | <span class="nf-status ready">published</span> |
| [Rayleigh and Rician Fading](communication/rayleigh-rician-fading.md) | Communication | <span class="nf-status ready">published</span> |
| [Delay Spread and Coherence Bandwidth](communication/delay-spread-coherence-bandwidth.md) | Communication | <span class="nf-status ready">published</span> |
| [Doppler Spread and Coherence Time](communication/doppler-coherence-time.md) | Communication | <span class="nf-status ready">published</span> |
| [Flat or Selective, Slow or Fast: The Four Fading Regimes](communication/fading-regimes.md) | Communication | <span class="nf-status ready">published</span> |
| [Clustered and Tapped-Delay-Line Models](communication/clustered-tdl-models.md) | Communication | <span class="nf-status ready">published</span> |
| [MIMO Channel Models](communication/mimo-channel-models.md) | Communication | <span class="nf-status ready">published</span> |
| [Inter-Symbol Interference](communication/isi.md) | Communication | <span class="nf-status ready">published</span> |
| [OFDM: Many Slow Carriers Instead of One Fast One](communication/ofdm.md) | Communication | <span class="nf-status ready">published</span> |
| [Inter-Carrier Interference](communication/ici.md) | Communication | <span class="nf-status ready">published</span> |
| [Diversity: Beating Fades with Independent Copies](communication/diversity.md) | Communication | <span class="nf-status ready">published</span> |
| [Channel Capacity: AWGN, Fading and Bandwidth](communication/channel-capacity.md) | Communication | <span class="nf-status ready">published</span> |
| [MIMO: The SVD and Water-Filling](communication/mimo-svd-waterfilling.md) | Communication | <span class="nf-status ready">published</span> |
| [Multiple Access: OFDMA, SDMA and NOMA](communication/multiple-access.md) | Communication | <span class="nf-status ready">published</span> |
| [TDD, Reciprocity and the Coherence Block](communication/tdd-reciprocity.md) | Communication | <span class="nf-status ready">published</span> |
| [From Bits to Antennas: The Multi-User MIMO Signal Flow](communication/mu-mimo-signal-flow.md) | Communication | <span class="nf-status ready">published</span> |
| [Channel Hardening](communication/channel-hardening.md) | Communication | <span class="nf-status ready">published</span> |
| [Favorable Propagation](communication/favorable-propagation.md) | Communication | <span class="nf-status ready">published</span> |
| [Linear Precoding: MRT, ZF and RZF](communication/linear-precoders.md) | Communication | <span class="nf-status ready">published</span> |
| [Uplink Combining: MR, ZF and MMSE](communication/uplink-combining.md) | Communication | <span class="nf-status ready">published</span> |
| [Types of Precoders: Linear, Nonlinear and Hybrid](communication/precoder-types.md) | Communication | <span class="nf-status ready">published</span> |
| [Pilot Contamination](communication/pilot-contamination.md) | Communication | <span class="nf-status ready">published</span> |
| [Spectral Efficiency and Power Scaling Laws](communication/massive-mimo-scaling.md) | Communication | <span class="nf-status ready">published</span> |
| [PW, USW and NUSW: Three Near-Field Channel Models](communication/nf-channel-models.md) | Communication | <span class="nf-status ready">published</span> |
| [The Reactive Near Field: λ/2π and 0.62√(D³/λ)](communication/reactive-near-field.md) | Communication | <span class="nf-status ready">published</span> |
| [1.2D, 2D and the Uniform-Power Distance](communication/amplitude-boundaries.md) | Communication | <span class="nf-status ready">published</span> |
| [The Rayleigh Distance and the Effective Rayleigh Distance](communication/rayleigh-distance.md) | Communication | <span class="nf-status ready">published</span> |
| [The EBRD: Where Beamfocusing Ends](communication/ebrd.md) | Communication | <span class="nf-status ready">published</span> |
| [Near-Field Boundaries at a Glance](communication/regions-and-boundaries.md) | Communication | <span class="nf-status ready">published</span> |
| [Single-User Degrees of Freedom: A Spherical Wave Is a Sum of Plane Waves](communication/degrees-of-freedom.md) | Communication | <span class="nf-status ready">published</span> |
| [Near-Field Line-of-Sight MIMO: Rank, Streams and Capacity](communication/capacity.md) | Communication | <span class="nf-status ready">published</span> |
| [Angle Versus Range Multiplexing (LDMA)](communication/range-multiplexing.md) | Communication | <span class="nf-status ready">published</span> |
| [The Polar Codebook: Sampling Angle and Distance](communication/polar-codebook.md) | Communication | <span class="nf-status ready">published</span> |
| [Near-Field Channel Estimation with a Hybrid Array](communication/near-field-channel-estimation.md) | Communication | <span class="nf-status ready">published</span> |
| [Near-Field Beam Training with a Far-Field Sweep (CI-DFT)](communication/near-field-beam-training.md) | Communication | <span class="nf-status ready">published</span> |
| [Sparse and Modular Arrays: Grating Lobes in Angle and Range](communication/sparse-modular-arrays.md) | Communication | <span class="nf-status ready">published</span> |
| [Reconfigurable Array Thinning](communication/array-thinning.md) | Communication | <span class="nf-status ready">published</span> |
| [Array Geometry: ULA, URA and Circular Arrays](communication/array-geometries.md) | Communication | <span class="nf-status ready">published</span> |
| [Near-Field Sidelobes: Lateral, Axial and How to Suppress Both](communication/near-field-sidelobes.md) | Communication | <span class="nf-status ready">published</span> |
| [Nulling a Near-Field Jammer (PINNS-Net)](communication/jammer-nulling.md) | Communication | <span class="nf-status ready">published</span> |
| [Wideband Hybrid Arrays: Beam Split and How Many RF Chains](communication/wideband.md) | Communication | <span class="nf-status ready">published</span> |
| [Visibility Regions: When Users See Only Part of the Array](communication/visibility-regions.md) | Communication | <span class="nf-status ready">published</span> |
| [Precoding in a 2×2 Toy: Reading the Effective Channel](communication/precoding-toy.md) | Communication | <span class="nf-status ready">published</span> |
| [The Price of Nulls: MRT, ZF and RZF as Users Get Closer](communication/price-of-nulls.md) | Communication | <span class="nf-status ready">published</span> |
| [Precoding Metrics: Sum Rate, Fairness and Energy Efficiency](communication/precoding-metrics.md) | Communication | <span class="nf-status ready">published</span> |
| [Power Allocation on Top of Zero Forcing](communication/zf-power-allocation.md) | Communication | <span class="nf-status ready">published</span> |
| [Meeting SINR Targets with Minimum Power](communication/sinr-targets.md) | Communication | <span class="nf-status ready">published</span> |
| [WMMSE: Maximising the Sum Rate by Iteration](communication/wmmse.md) | Communication | <span class="nf-status ready">published</span> |
| [Channel Hardening by Numbers](communication/channel-hardening-numbers.md) | Communication | <span class="nf-status ready">published</span> |
| [What Is ISAC? One Waveform, Two Jobs](isac/isac-introduction.md) | ISAC | <span class="nf-status ready">published</span> |
| [Two Link Budgets from One Signal: 1/d² Against 1/d⁴](isac/isac-link-budgets.md) | ISAC | <span class="nf-status ready">published</span> |
| [Time Scales: Communication Versus Radar](isac/isac-time-scales.md) | ISAC | <span class="nf-status ready">published</span> |
| [Monostatic, Bistatic and Networked ISAC](isac/isac-architectures.md) | ISAC | <span class="nf-status ready">published</span> |
| [Deterministic Versus Random Waveforms](isac/deterministic-vs-random.md) | ISAC | <span class="nf-status ready">published</span> |
| [Known Channel or Known Data: Two Water-Fillings](isac/known-vs-unknown.md) | ISAC | <span class="nf-status ready">published</span> |
| [One Beam, Two Jobs: Pointing at Users, Illuminating Targets](isac/isac-beamforming.md) | ISAC | <span class="nf-status ready">published</span> |
| [Duty Cycle and Full Duplex: Listening While Transmitting](isac/full-duplex-duty-cycle.md) | ISAC | <span class="nf-status ready">published</span> |
| [How Each Helps the Other: Sensing-Assisted Communication and Beyond](isac/sensing-assisted-communication.md) | ISAC | <span class="nf-status ready">published</span> |
| [Radar Versus Communication: 24 Ideas on Convergence, Divergence and Synergy](isac/radar-vs-comm-ideas.md) | ISAC | <span class="nf-status ready">published</span> |
| [STAP Lab Simulator: Finding Slow Humans Next to Clutter with a 28 GHz Base-Station Radar](isac/stap-lab-simulator.md) | ISAC | <span class="nf-status ready">published</span> |
| [Beyond the Gaussian Beam: Bessel and Airy Beams at a Glance](structured-waves/structured-beams.md) | Structured Waves | <span class="nf-status ready">published</span> |
| [Bessel Beams: A Core That Does Not Spread](structured-waves/bessel-beams.md) | Structured Waves | <span class="nf-status ready">published</span> |
| [Self-Healing: Beams That Reform Behind Obstacles](structured-waves/self-healing-beams.md) | Structured Waves | <span class="nf-status ready">published</span> |
| [Airy Beams: Bending Without Steering](structured-waves/airy-beams.md) | Structured Waves | <span class="nf-status ready">published</span> |
| [Focusing, Bessel and Airy Beams from One Array](structured-waves/array-beam-shaping.md) | Structured Waves | <span class="nf-status ready">published</span> |
| [OAM: Helical Wavefronts and Topological Charge](structured-waves/oam-basics.md) | Structured Waves | <span class="nf-status ready">published</span> |
| [Why OAM Modes Fade With Distance](structured-waves/oam-divergence.md) | Structured Waves | <span class="nf-status ready">published</span> |
| [OAM Is a Special Case of MIMO](structured-waves/oam-is-mimo.md) | Structured Waves | <span class="nf-status ready">published</span> |
| [OAM Versus MIMO: Capacity, Distance and Alignment](structured-waves/oam-vs-mimo-capacity.md) | Structured Waves | <span class="nf-status ready">published</span> |
| [OAM Myths and Facts](structured-waves/oam-myths.md) | Structured Waves | <span class="nf-status ready">published</span> |
| [Spread Spectrum: Trading Bandwidth for Robustness](tactical-links/spread-spectrum-basics.md) | Spread Spectrum and Tactical Links | <span class="nf-status ready">published</span> |
| [Direct Sequence: Chips, PN Codes and the Correlator](tactical-links/dsss.md) | Spread Spectrum and Tactical Links | <span class="nf-status ready">published</span> |
| [Frequency Hopping: Moving Away from the Jammer](tactical-links/fhss.md) | Spread Spectrum and Tactical Links | <span class="nf-status ready">published</span> |
| [GPS Signals: Spread Spectrum Below the Noise](tactical-links/gps-signals.md) | Spread Spectrum and Tactical Links | <span class="nf-status ready">published</span> |
| [A Field Guide to NATO and Tactical Waveforms](tactical-links/nato-waveforms.md) | Spread Spectrum and Tactical Links | <span class="nf-status ready">published</span> |
| [Link 16: TDMA, CCSK and 77 000 Hops per Second](tactical-links/link-16.md) | Spread Spectrum and Tactical Links | <span class="nf-status ready">published</span> |
| [Automatic Modulation Classification](tactical-links/modulation-classification.md) | Spread Spectrum and Tactical Links | <span class="nf-status ready">published</span> |
| [How an Aircraft Tactical Data Link Network Is Designed](tactical-links/tactical-data-links.md) | Spread Spectrum and Tactical Links | <span class="nf-status ready">published</span> |
| [MANETs: Networks Without Infrastructure](tactical-links/manet.md) | Spread Spectrum and Tactical Links | <span class="nf-status ready">published</span> |
| [Designing Radios for Fast-Moving Aircraft](tactical-links/airborne-radios.md) | Spread Spectrum and Tactical Links | <span class="nf-status ready">published</span> |
| [What Makes an Airborne Radio Different](airborne/airborne-vs-ground.md) | Airborne Radios and Data Links | <span class="nf-status ready">published</span> |
| [Main Requirements and the Airborne Link Budget](airborne/airborne-requirements.md) | Airborne Radios and Data Links | <span class="nf-status ready">published</span> |
| [Inside an Airborne Radio: Blocks, Boxes and Standards](airborne/airborne-radio-interior.md) | Airborne Radios and Data Links | <span class="nf-status ready">published</span> |
| [The End-to-End Model of an Airborne Link](airborne/airborne-end-to-end.md) | Airborne Radios and Data Links | <span class="nf-status ready">published</span> |
| [Why Airborne Links Favour Non-Coherent Modulation](airborne/noncoherent-modulation.md) | Airborne Radios and Data Links | <span class="nf-status ready">published</span> |
| [Spectra After the Amplifier: Constant Envelope versus Linear Modulation](airborne/constant-envelope-spectra.md) | Airborne Radios and Data Links | <span class="nf-status ready">published</span> |
| [Burst Synchronisation Under Doppler](airborne/burst-synchronization.md) | Airborne Radios and Data Links | <span class="nf-status ready">published</span> |
| [The Aeronautical Channel from the Gate to Cruise](airborne/aeronautical-channel.md) | Airborne Radios and Data Links | <span class="nf-status ready">published</span> |
| [Coding and Interleaving Against Manoeuvre Blockages](airborne/coding-interleaving.md) | Airborne Radios and Data Links | <span class="nf-status ready">published</span> |
| [Antennas on an Airframe: Placement, Shadowing and Diversity](airborne/airframe-antennas.md) | Airborne Radios and Data Links | <span class="nf-status ready">published</span> |
| [Co-Site Interference: Many Radios, One Airframe](airborne/cosite-interference.md) | Airborne Radios and Data Links | <span class="nf-status ready">published</span> |
| [Where Airborne Radios Live in the Spectrum](airborne/aeronautical-spectrum.md) | Airborne Radios and Data Links | <span class="nf-status ready">published</span> |
| [Civil Aeronautical Data Links: ACARS to ADS-B and LDACS](airborne/civil-data-links.md) | Airborne Radios and Data Links | <span class="nf-status ready">published</span> |
| [Military and UAS Data Links: Latency, Range and Robustness](airborne/military-uas-data-links.md) | Airborne Radios and Data Links | <span class="nf-status ready">published</span> |
| [Airworthiness: How an Airborne Radio Is Certified](airborne/airworthiness-certification.md) | Airborne Radios and Data Links | <span class="nf-status ready">published</span> |
| [Reliability, Maintenance and the Limitations of Airborne Radios](airborne/reliability-limitations.md) | Airborne Radios and Data Links | <span class="nf-status ready">published</span> |
| [What a Radar Measures](sensing/radar-introduction.md) | Sensing | <span class="nf-status ready">published</span> |
| [The Radar Chain, End to End](sensing/radar-block-diagram.md) | Sensing | <span class="nf-status ready">published</span> |
| [The Radar Range Equation](sensing/radar-range-equation.md) | Sensing | <span class="nf-status ready">published</span> |
| [Pulses, PRF and Ambiguity](sensing/radar-waveforms-prf.md) | Sensing | <span class="nf-status ready">published</span> |
| [The Receiver and IQ Demodulation](sensing/iq-demodulation.md) | Sensing | <span class="nf-status ready">published</span> |
| [Pulse Compression and the Matched Filter](sensing/pulse-compression.md) | Sensing | <span class="nf-status ready">published</span> |
| [Doppler Processing and the Range–Doppler Map](sensing/doppler-processing.md) | Sensing | <span class="nf-status ready">published</span> |
| [Clutter and MTI Filtering](sensing/clutter-and-mti.md) | Sensing | <span class="nf-status ready">published</span> |
| [CFAR Detection](sensing/cfar-detection.md) | Sensing | <span class="nf-status ready">published</span> |
| [Angle Estimation with Arrays](sensing/angle-estimation.md) | Sensing | <span class="nf-status ready">published</span> |
| [FMCW Radar](sensing/fmcw-radar.md) | Sensing | <span class="nf-status ready">published</span> |
| [Space–Time Adaptive Processing (STAP)](sensing/stap.md) | Sensing | <span class="nf-status ready">published</span> |
| [The Ambiguity Function](sensing/ambiguity-function.md) | Sensing | <span class="nf-status ready">published</span> |
| [Phase-Coded Waveforms](sensing/phase-coded-waveforms.md) | Sensing | <span class="nf-status ready">published</span> |
| [OFDM Radar](sensing/ofdm-radar.md) | Sensing | <span class="nf-status ready">published</span> |
| [MIMO Radar and the Virtual Array](sensing/mimo-radar.md) | Sensing | <span class="nf-status ready">published</span> |
| [Separating the Transmitters: TDM, DDM and CDM](sensing/mimo-waveform-separation.md) | Sensing | <span class="nf-status ready">published</span> |
| [Near-Field Radar: Range from Wavefront Curvature](sensing/near-field-radar.md) | Sensing | <span class="nf-status ready">published</span> |
| [Near-Field MIMO Radar](sensing/near-field-mimo-radar.md) | Sensing | <span class="nf-status ready">published</span> |
| [Doppler Across the Aperture](sensing/doppler-across-aperture.md) | Sensing | <span class="nf-status ready">published</span> |
| [Estimating Transverse Velocity](sensing/transverse-velocity.md) | Sensing | <span class="nf-status ready">published</span> |
| [Drone Detection and Parameter Estimation](sensing/drone-sensing.md) | Sensing | <span class="nf-status ready">published</span> |
| [Vital-Sign Monitoring with Radar](sensing/vital-signs.md) | Sensing | <span class="nf-status ready">published</span> |
| [In-Cabin Sensing](sensing/in-cabin-sensing.md) | Sensing | <span class="nf-status ready">published</span> |
| [Localization Basics: Measurements, Geometry and Resolution](localization/localization-basics.md) | Localization | <span class="nf-status ready">published</span> |
| [Time of Arrival and Trilateration](localization/toa-trilateration.md) | Localization | <span class="nf-status ready">published</span> |
| [TDoA and Multilateration](localization/tdoa-multilateration.md) | Localization | <span class="nf-status ready">published</span> |
| [Angle of Arrival and Triangulation](localization/aoa-triangulation.md) | Localization | <span class="nf-status ready">published</span> |
| [Received Signal Strength and Fingerprinting](localization/rss-fingerprinting.md) | Localization | <span class="nf-status ready">published</span> |
| [Phase-Based Ranging](localization/phase-based-ranging.md) | Localization | <span class="nf-status ready">published</span> |
| [Geometry and Dilution of Precision](localization/dilution-of-precision.md) | Localization | <span class="nf-status ready">published</span> |
| [GNSS and Positioning Systems](localization/gnss-positioning.md) | Localization | <span class="nf-status ready">published</span> |
| [Compressed Sensing for Localization](localization/compressed-sensing-localization.md) | Localization | <span class="nf-status ready">published</span> |
| [Comparing Localization Methods](localization/comparing-methods.md) | Localization | <span class="nf-status ready">published</span> |
| [Single-Anchor Localization in the Near Field](localization/near-field-single-anchor.md) | Localization | <span class="nf-status ready">published</span> |
| [Near-Field Localization Accuracy](localization/near-field-accuracy.md) | Localization | <span class="nf-status ready">published</span> |
| [Tracking a User with One Near-Field Array](localization/near-field-tracking.md) | Localization | <span class="nf-status ready">published</span> |
| [Near-Field Localization Applications](localization/applications.md) | Localization | <span class="nf-status ready">published</span> |
| [Kalman Filtering for Tracking](localization/kalman-filter.md) | Localization | <span class="nf-status ready">published</span> |
| [Fusing Inertial Sensors with Radio Positioning](localization/inertial-radio-fusion.md) | Localization | <span class="nf-status ready">published</span> |
| [Particle Filters for Localization](localization/particle-filter.md) | Localization | <span class="nf-status ready">published</span> |
| [Radar Imaging Basics](imaging/radar-imaging-basics.md) | Imaging | <span class="nf-status ready">published</span> |
| [The Radar Data Cube](imaging/radar-data-cube.md) | Imaging | <span class="nf-status ready">published</span> |
| [Synthetic Aperture Radar (SAR)](imaging/sar.md) | Imaging | <span class="nf-status ready">published</span> |
| [Inverse SAR (ISAR)](imaging/isar.md) | Imaging | <span class="nf-status ready">published</span> |
| [Image Formation Methods](imaging/image-formation.md) | Imaging | <span class="nf-status ready">published</span> |
| [MIMO Radar and Virtual Arrays](imaging/mimo-virtual-arrays.md) | Imaging | <span class="nf-status ready">published</span> |
| [Near-Field Imaging: Resolution Beyond the Far Field](imaging/near-field-imaging.md) | Imaging | <span class="nf-status ready">published</span> |
| [Angle–Doppler Imaging with Large Apertures](imaging/angle-doppler-imaging.md) | Imaging | <span class="nf-status ready">published</span> |
| [Near-Field Imaging Applications](imaging/applications.md) | Imaging | <span class="nf-status ready">published</span> |
