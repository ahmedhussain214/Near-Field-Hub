# Research Papers

A curated reading list of **fundamental** papers on the radiative near field, grouped to match the tutorial categories. Titles link to the paper (arXiv) when an open version is listed, otherwise to a Google Scholar search.

!!! tip "Suggested starting points"
    New to the topic? Read the Cui *et al.* magazine article, then the Björnson *et al.* primer, then the Liu *et al.* tutorial review.

!!! note "Maintainers"
    Add papers to `docs/papers.md`. Please check venue, volume and year against the publisher page before adding.

## Foundations & electromagnetics { #foundations-electromagnetics }

- C. A. Balanis, **[Antenna Theory: Analysis and Design](https://scholar.google.com/scholar?q=%22Antenna+Theory%3A+Analysis+and+Design%22)**, *Wiley, 4th ed., 2016 (book)*.  
  <small>Field regions, radiation patterns, arrays. The standard reference for the Electromagnetics posts.</small>
- J. F. Sherman, **[Properties of focused apertures in the Fresnel region](https://scholar.google.com/scholar?q=%22Properties+of+focused+apertures+in+the+Fresnel+region%22)**, *IRE Trans. Antennas Propag., 1962*.  
  <small>Early analysis of focusing in the Fresnel region; the origin of beam-depth ideas.</small>
- A. D. Yaghjian, **[An overview of near-field antenna measurements](https://scholar.google.com/scholar?q=%22An+overview+of+near-field+antenna+measurements%22)**, *IEEE Trans. Antennas Propag., 1986*.  
  <small>Planar, cylindrical and spherical near-field scanning for pattern measurement.</small>
- K. T. Selvan, R. Ram, **[Fraunhofer and Fresnel distances: Unified derivation for aperture antennas](https://scholar.google.com/scholar?q=%22Fraunhofer+and+Fresnel+distances%3A+Unified+derivation+for+aperture+antennas%22)**, *IEEE Antennas Propag. Mag., vol. 59, no. 4, 2017*.  
  <small>Systematic derivation of the 2D²/λ and 0.62√(D³/λ) boundaries.</small>
- M. Monemi, M. Rasti, M. Latva-aho, **[Revisiting the Fraunhofer and Fresnel boundaries for phased array antennas](https://arxiv.org/abs/2411.02417)**, *arXiv:2411.02417, 2024*.  
  <small>Shows how the boundaries change for steered phased arrays.</small>

## Tutorials & surveys { #tutorials-surveys }

- M. Cui, Z. Wu, Y. Lu, X. Wei, L. Dai, **[Near-field MIMO communications for 6G: Fundamentals, challenges, potentials, and future directions](https://scholar.google.com/scholar?q=%22Near-field+MIMO+communications+for+6G%3A+Fundamentals%2C+challenges%2C+potentials%2C+and+future+directions%22)**, *IEEE Commun. Mag., 2023*.  
  <small>Short, accessible entry point.</small>
- Y. Liu et al., **[Near-field communications: A tutorial review](https://scholar.google.com/scholar?q=%22Near-field+communications%3A+A+tutorial+review%22)**, *IEEE Open J. Commun. Soc., 2023*.  
  <small>Comprehensive tutorial: channel models, beamforming, performance analysis.</small>
- E. Björnson, Ö. T. Demir, L. Sanguinetti, **[A primer on near-field beamforming for arrays and reconfigurable intelligent surfaces](https://scholar.google.com/scholar?q=%22A+primer+on+near-field+beamforming+for+arrays+and+reconfigurable+intelligent+surfaces%22)**, *Asilomar Conf. Signals, Systems, and Computers, 2021*.  
  <small>Clear derivations of focusing and beam depth.</small>
- P. Ramezani, E. Björnson, **[Near-field beamforming and multiplexing using extremely large aperture arrays](https://arxiv.org/abs/2209.03082)**, *arXiv:2209.03082, 2022 (book chapter)*.  
  <small>Careful treatment of near-field distances for arrays.</small>
- H. Lu, Y. Zeng, et al., **[A tutorial on near-field XL-MIMO communications towards 6G](https://scholar.google.com/scholar?q=%22A+tutorial+on+near-field+XL-MIMO+communications+towards+6G%22)**, *IEEE Commun. Surveys Tuts., 2024*.  
  <small>Channel modelling, performance analysis and design for near-field XL-MIMO.</small>
- Z. Wang, J. Zhang, et al., **[A tutorial on extremely large-scale MIMO for 6G: Fundamentals, signal processing, and applications](https://scholar.google.com/scholar?q=%22A+tutorial+on+extremely+large-scale+MIMO+for+6G%3A+Fundamentals%2C+signal+processing%2C+and+applications%22)**, *IEEE Commun. Surveys Tuts., 2024*.  
  <small>Broad XL-MIMO survey including near-field and non-stationarity.</small>

## Channel modelling & regions { #channel-modelling-regions }

- E. Björnson, L. Sanguinetti, **[Power scaling laws and near-field behaviors of massive MIMO and intelligent reflecting surfaces](https://scholar.google.com/scholar?q=%22Power+scaling+laws+and+near-field+behaviors+of+massive+MIMO+and+intelligent+reflecting+surfaces%22)**, *IEEE Open J. Commun. Soc., 2020*.  
  <small>Exact received-power models showing where far-field scaling laws break.</small>
- D. Dardari, **[Communicating with large intelligent surfaces: Fundamental limits and models](https://scholar.google.com/scholar?q=%22Communicating+with+large+intelligent+surfaces%3A+Fundamental+limits+and+models%22)**, *IEEE J. Sel. Areas Commun., 2020*.  
  <small>DoF and capacity for surfaces in the near field.</small>
- H. Lu, Y. Zeng, **[Communicating with extremely large-scale array/surface: Unified modeling and performance analysis](https://scholar.google.com/scholar?q=%22Communicating+with+extremely+large-scale+array%2Fsurface%3A+Unified+modeling+and+performance+analysis%22)**, *IEEE Trans. Wireless Commun., 2022*.  
  <small>Uniform vs non-uniform spherical-wave models; SNR scaling.</small>
- M. Cui, L. Dai, **[Channel estimation for extremely large-scale MIMO: Far-field or near-field?](https://scholar.google.com/scholar?q=%22Channel+estimation+for+extremely+large-scale+MIMO%3A+Far-field+or+near-field%3F%22)**, *IEEE Trans. Commun., 2022*.  
  <small>Polar-domain representation and codebook; a key reference for near-field channel estimation.</small>
- E. De Carvalho et al., **[Non-stationarities in extra-large-scale massive MIMO](https://scholar.google.com/scholar?q=%22Non-stationarities+in+extra-large-scale+massive+MIMO%22)**, *IEEE Wireless Commun., 2020*.  
  <small>Visibility regions and spatial non-stationarity.</small>

## Beam focusing & beam depth { #beam-focusing-beam-depth }

- H. Zhang, N. Shlezinger, F. Guidi, D. Dardari, M. F. Imani, Y. C. Eldar, **[Beam focusing for near-field multiuser MIMO communications](https://scholar.google.com/scholar?q=%22Beam+focusing+for+near-field+multiuser+MIMO+communications%22)**, *IEEE Trans. Wireless Commun., 2022*.  
  <small>Distance-domain multiplexing with focused beams.</small>
- A. Kosasih, E. Björnson, **[Finite beam depth analysis for large arrays](https://arxiv.org/abs/2306.12367)**, *IEEE Trans. Wireless Commun., 2024*.  
  <small>3-dB beam depth for linear, circular and square arrays.</small>

## Degrees of freedom & capacity { #degrees-of-freedom-capacity }

- D. A. B. Miller, **[Communicating with waves between volumes: evaluating orthogonal spatial channels and limits on coupling strengths](https://scholar.google.com/scholar?q=%22Communicating+with+waves+between+volumes%3A+evaluating+orthogonal+spatial+channels+and+limits+on+coupling+strengths%22)**, *Applied Optics, 2000*.  
  <small>The classical foundation for counting spatial channels.</small>
- Z. Wu, M. Cui, Z. Zhang, L. Dai, **[Distance-aware precoding for near-field capacity improvement](https://arxiv.org/abs/2112.14598)**, *arXiv:2112.14598*.  
  <small>Extra DoF in near-field LoS channels and hybrid precoding to exploit them.</small>
- C. Ouyang, Y. Liu, X. Zhang, L. Hanzo, **[Near-field communications: A degree-of-freedom perspective](https://arxiv.org/abs/2308.00362)**, *arXiv:2308.00362, 2023*.  
  <small>DoF for discrete and continuous-aperture antennas.</small>
- A. Kosasih, Ö. T. Demir, N. Kolomvakis, E. Björnson, **[The roles of spatial frequencies and degrees-of-freedom in near-field communications](https://arxiv.org/abs/2407.07448)**, *arXiv:2407.07448, 2024*.  
  <small>Tutorial on what the near field does and does not add.</small>
- A. Hussain, A. Abdallah, A. Nasser, A. Celik, A. M. Eltawil, **[Spatial degrees of freedom in near field MIMO: Experimental validation of beamspace perspective](https://arxiv.org/abs/2602.21945)**, *arXiv:2602.21945, 2026*.  
  <small>Measurement-based validation of near-field DoF.</small>

## Wideband near field { #wideband }

- M. Cui, L. Dai, et al., **[Near-field rainbow: Wideband beam training for XL-MIMO](https://arxiv.org/abs/2205.03543)**, *arXiv:2205.03543, 2022*.  
  <small>Near-field beam split and how to exploit it for fast training.</small>
- T. Zheng, M. Cui, Z. Wu, L. Dai, **[Near-field wideband beam training based on distance-dependent beam split](https://arxiv.org/abs/2406.07989)**, *arXiv:2406.07989, 2024*.

## Sensing & ISAC { #sensing-isac }

- Z. Wang, X. Mu, Y. Liu, **[Near-field integrated sensing and communications](https://arxiv.org/abs/2302.01153)**, *IEEE Commun. Lett., vol. 27, no. 8, 2023*.  
  <small>CRB for joint distance–angle sensing under communication constraints.</small>
- J. Cong et al., **[Near-field integrated sensing and communication: Opportunities and challenges](https://arxiv.org/abs/2310.01342)**, *arXiv:2310.01342, 2023*.  
  <small>Magazine-style overview of near-field ISAC.</small>
- Z. Wang, X. Mu, Y. Liu, **[Rethinking integrated sensing and communication: When near field meets wideband](https://arxiv.org/abs/2311.11416)**, *IEEE Commun. Mag., vol. 62, no. 9, 2024*.

## Localization { #localization }

- Y.-D. Huang, M. Barkat, **[Near-field multiple source localization by passive sensor array](https://scholar.google.com/scholar?q=%22Near-field+multiple+source+localization+by+passive+sensor+array%22)**, *IEEE Trans. Antennas Propag., vol. 39, no. 7, 1991*.  
  <small>2-D MUSIC and ML for joint bearing–range estimation; a classic.</small>
- A. Guerra, F. Guidi, D. Dardari, **[Single-anchor localization and orientation performance limits using massive arrays: MIMO vs. beamforming](https://scholar.google.com/scholar?q=%22Single-anchor+localization+and+orientation+performance+limits+using+massive+arrays%3A+MIMO+vs.+beamforming%22)**, *IEEE Trans. Wireless Commun., 2018*.  
  <small>Position bounds from wavefront curvature with a single large array.</small>
- B. Friedlander, **[Localization of signals in the near-field of an antenna array](https://scholar.google.com/scholar?q=%22Localization+of+signals+in+the+near-field+of+an+antenna+array%22)**, *IEEE Trans. Signal Process., vol. 67, no. 15, 2019*.

## Imaging { #imaging }

- D. M. Sheen, D. L. McMakin, T. E. Hall, **[Three-dimensional millimeter-wave imaging for concealed weapon detection](https://scholar.google.com/scholar?q=%22Three-dimensional+millimeter-wave+imaging+for+concealed+weapon+detection%22)**, *IEEE Trans. Microw. Theory Techn., 2001*.  
  <small>Classic near-field holographic imaging (body scanners).</small>
