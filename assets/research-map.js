/* Interactive Research Cartography Map — inline & global modal window.
   Zero dependencies. Displays every paper, essay, simulation, case study,
   and working note on millardr.github.io as a navigable celestial map
   with ResizeObserver-locked 1:1 aspect ratio, cross-domain theme bridges,
   and instant search. */
(() => {
  'use strict';

  const scriptEl = document.currentScript || document.querySelector('script[src*="research-map.js"]');
  const scriptSrc = scriptEl ? scriptEl.getAttribute('src') || '' : '';
  const DEPTH = scriptSrc.includes('../') ? '../'.repeat((scriptSrc.match(/\.\.\//g) || []).length) : (scriptSrc.startsWith('/') ? '/' : '');

  // Clean spatial quadrants so domain headers NEVER collide with node labels
  const DOMAINS = {
    orbital: { label: 'ORBITAL ATLAS', color: '#7cc6fe', cx: 0.28, cy: 0.28, lx: 0.04, ly: 0.06, align: 'left' },
    nozzle:  { label: 'OXFORD GPPS PAPER', color: '#e5c273', cx: 0.82, cy: 0.19, lx: 0.96, ly: 0.06, align: 'right' },
    abyssal: { label: 'ABYSSAL & MH370', color: '#f07b3f', cx: 0.25, cy: 0.76, lx: 0.04, ly: 0.94, align: 'left' },
    mdo:     { label: 'PROPULSION MDO', color: '#56c2a8', cx: 0.84, cy: 0.54, lx: 0.96, ly: 0.41, align: 'right' },
    methods: { label: 'METHODS & NOTES', color: '#c4a7f5', cx: 0.61, cy: 0.76, lx: 0.96, ly: 0.94, align: 'right' },
  };

  const NODES = [
    // Peer-reviewed Oxford GPPS 2026 Paper (strictly standalone!)
    {
      id: 'gpps-nozzle', domain: 'nozzle', kind: 'pub', x: 0.81, y: 0.20, r: 10.5,
      title: 'Supersonic Nozzle Optimisation (GPPS 2026)',
      short: 'GPPS 2026 Nozzle Paper',
      href: 'nozzle-optimisation/index.html',
      meta: 'Peer-Reviewed · Millard, Ogawa & Povey · Sep 2026',
      desc: 'Hybrid wall-angle deviation parameterisation around a Method of Characteristics baseline puts viscous Transition-SST RANS directly inside a GA loop—cutting exit Mach non-uniformity by 25–66% (depending on the comparison) in 1/3 the CFD evaluations.',
      tags: ['optimisation', 'peer-reviewed', 'cfd', 'nozzle', 'oxford', 'gpps'],
    },
    // Orbital Atlas + 3 Live Sims + Ch. IV Bullets of Ice
    {
      id: 'orb-hub', domain: 'orbital', kind: 'hub', x: 0.25, y: 0.19, r: 9,
      title: 'Orbital Atlas: Crowded Skies',
      short: 'Orbital Atlas',
      href: 'orbital/index.html',
      meta: '5-Part Series + 3 Live Sims · Dec 2026',
      desc: 'Celestial atlas investigating dual-use LEO constellations, solar-cycle Kessler criticality flips, correlated risk in 1M-satellite compute filings, kinetic attrition, and non-Keplerian ice bullets.',
      tags: ['correlated-risk', 'weak-signals', 'orbital', 'starlink', 'kessler'],
    },
    {
      id: 'orb-01', domain: 'orbital', kind: 'essay', x: 0.10, y: 0.34, r: 7.5,
      title: 'Ch. I — The Accidental Spy Network',
      short: 'Ch. I: Spy Network',
      href: 'orbital/01-starlink-military.html',
      meta: 'Orbital Ch. I · RF, SAR, Stealth & Glint',
      desc: 'Full physical audit of Starlink/Starshield ISR: active X-SAR backhaul bottlenecks, $3.15M coastal forward-scatter fences, dual-satellite cross-fixes, and Ku-band sea-surface capillary Bragg glint (2.23 cm).',
      tags: ['weak-signals', 'orbital', 'starlink', 'sar', 'stealth', 'radar'],
    },
    {
      id: 'orb-02', domain: 'orbital', kind: 'essay', x: 0.38, y: 0.31, r: 8,
      title: 'Ch. II — A Million Satellites, One Point of Failure',
      short: 'Ch. II: 1M Satellites',
      href: 'orbital/02-where-space-breaks.html',
      meta: 'Orbital Ch. II · Kessler Premium & Orbital Fog',
      desc: 'Why Nov 2026’s 1M-satellite Starmind filing shares one fragile atmospheric shell—where the low-density part of the solar cycle can flip 550 km supercritical (N_crit as low as 3,507 at constant minimum density) and a 10 km cryogenic mist ribbon shears phase slots by 20 km in 24 h.',
      tags: ['correlated-risk', 'orbital', 'kessler', 'starmind', 'solar', 'fog'],
    },
    {
      id: 'orb-03', domain: 'orbital', kind: 'essay', x: 0.21, y: 0.45, r: 7.5,
      title: 'Ch. III — An Accident or an Act of War?',
      short: 'Ch. III: Act of War?',
      href: 'orbital/03-bullets-of-steel-and-ice.html',
      meta: 'Orbital Ch. III · ASAT & SVD Forensics',
      desc: 'Sub-orbital 13.8-minute tungsten curtains, crossing pellet rings, 850 km cascades, and why 3D Singular Value Decomposition exposes a correlated shooter plane to 0.28° by the fourth lost satellite.',
      tags: ['weak-signals', 'orbital', 'asat', 'svd', 'debris'],
    },
    {
      id: 'orb-04', domain: 'orbital', kind: 'essay', x: 0.42, y: 0.47, r: 8.5,
      title: 'Ch. IV — Bullets of Ice',
      short: 'Ch. IV: Bullets of Ice',
      href: 'orbital/04-ice-bullets.html',
      meta: 'Orbital Ch. IV · Non-Keplerian Thought Experiment',
      desc: 'Can a metal-free, electronics-free ice bullet bend its own orbital plane and vanish? Testing 9 wild mechanisms: 2.9 μs ionospheric Lorentz discharge, reverse Magnus, TIR prisms (49.8°), two-stage CO₂/H₂O boosters, and J₂ gravity-bent planes.',
      tags: ['weak-signals', 'orbital', 'ice', 'bullets', 'asat', 'j2', 'co2'],
    },
    {
      id: 'sputnik-hub', domain: 'orbital', kind: 'hub', x: 0.56, y: 0.25, r: 9.0,
      title: 'Project Sputnik-S — Five-Chapter Investigation',
      short: 'Project Sputnik-S',
      href: 'orbital/sputnik-s.html',
      meta: '5-Chapter Investigation · Dec 2026',
      desc: 'Independent scientific investigation into Cosmos 2553 (NORAD 51511), its reported connection to Russia’s alleged Sputnik-S programme, real civilian controls, 1962 Starfish Prime measurements, and the limits of public inference.',
      tags: ['correlated-risk', 'weak-signals', 'orbital', 'nuclear', 'sputnik-s', 'cosmos 2553'],
    },
    {
      id: 'orb-05', domain: 'orbital', kind: 'essay', x: 0.54, y: 0.36, r: 7.8,
      title: 'Sputnik-S I — The Magnetic Bottle',
      short: 'Sputnik-S I: Magnetic Bottle',
      href: 'orbital/05-the-magnetic-bottle.html',
      meta: 'Project Sputnik-S · Ch. I · 1958–1962 Physics',
      desc: 'Starting from Explorer 1, Argus, Starfish Prime, and Telstar 1 to test what nuclear detonations actually do in vacuum, radiation belts, Kessler coupling, and VLF remediation.',
      tags: ['correlated-risk', 'orbital', 'nuclear', 'starfish', 'radiation', 'sputnik-s'],
    },
    {
      id: 'sputnik-02', domain: 'orbital', kind: 'essay', x: 0.64, y: 0.30, r: 7.4,
      title: 'Sputnik-S II — The Satellite Nobody Can Explain',
      short: 'Sputnik-S II: Cosmos 2553',
      href: 'orbital/06-sputnik-s-catalog.html',
      meta: 'Project Sputnik-S · Ch. II · 13,006 Live Satellites',
      desc: 'Auditing Cosmos 2553 (NORAD 51511) against 13,006 live CelesTrak spacecraft, a 12,137-satellite civilian BSTAR control test, NOAA Solar Cycle 25, and the reporting chain.',
      tags: ['weak-signals', 'orbital', 'cosmos 2553', 'sputnik-s', 'celestrak'],
    },
    {
      id: 'sputnik-03', domain: 'orbital', kind: 'essay', x: 0.65, y: 0.40, r: 7.0,
      title: 'Sputnik-S III — Incidental Sensors and Sunlight',
      short: 'Sputnik-S III: Sensors',
      href: 'orbital/07-sputnik-s-geiger-and-sunlight.html',
      meta: 'Project Sputnik-S · Ch. III · GOES-18 & SRP Bounds',
      desc: 'Testing commercial camera noise floors, live GOES-18 variability, and why multi-year solar radiation pressure constrains bulk mass without identifying internal materials.',
      tags: ['weak-signals', 'orbital', 'sputnik-s', 'goes', 'srp'],
    },
    {
      id: 'sputnik-04', domain: 'orbital', kind: 'essay', x: 0.57, y: 0.47, r: 7.0,
      title: 'Sputnik-S IV — Shadow, Signal, and Silence',
      short: 'Sputnik-S IV: Shadow & RF',
      href: 'orbital/08-sputnik-s-shadow-and-watchers.html',
      meta: 'Project Sputnik-S · Ch. IV · Eclipse, SatNOGS & GNSS-RO',
      desc: 'Evaluating seasonal eclipse blind spots at 1,997 km, zero catalogued SatNOGS transmitters, S-band Doppler sweeps, and the COSMIC-2 radio-occultation floor.',
      tags: ['weak-signals', 'orbital', 'sputnik-s', 'satnogs', 'eclipse'],
    },
    {
      id: 'sputnik-05', domain: 'orbital', kind: 'essay', x: 0.66, y: 0.50, r: 7.6,
      title: 'Sputnik-S V — Archives, Resilience, and the Information Ceiling',
      short: 'Sputnik-S V: Archives & Limits',
      href: 'orbital/09-sputnik-s-architecture-and-coercion.html',
      meta: 'Project Sputnik-S · Ch. V · 1962 Archive & Coercion',
      desc: 'Digitised 1962 Telstar 1 and Explorer 15 decay measurements, dipole coupling across modern constellations, correlated intelligence reporting, and six falsifiable predictions.',
      tags: ['correlated-risk', 'orbital', 'sputnik-s', 'starfish', 'resilience'],
    },
    {
      id: 'sim-globe', domain: 'orbital', kind: 'sim', x: 0.51, y: 0.16, r: 6.8,
      title: 'Live Sim — 1M-Satellite GPU Globe',
      short: 'Sim: 1M GPU Globe',
      href: 'orbital/sims/01-globe.html',
      meta: 'Interactive WebGL2 · 60fps Vertex Shader',
      desc: 'Spin Earth in real time from 10k to 1,000,000 Keplerian + J2 orbits on the GPU; see the 53° turning-point caustic ignite and trigger a G5 geomagnetic storm.',
      tags: ['sims', 'correlated-risk', 'orbital', 'globe', 'webgl'],
    },
    {
      id: 'sim-asat', domain: 'orbital', kind: 'sim', x: 0.08, y: 0.52, r: 6.5,
      title: 'Live Sim — 3D ASAT & Kessler Sandbox',
      short: 'Sim: Kessler Sandbox',
      href: 'orbital/sims/02-asat.html',
      meta: 'Interactive 3D Canvas · Solar Max vs Min',
      desc: 'Switch altitudes (350, 550, 850 km) and solar cycle phase to fire sub-orbital curtains, crossing pellet rings, or upper-LEO cascades and watch residence lifetimes diverge.',
      tags: ['sims', 'correlated-risk', 'orbital', 'asat', 'kessler'],
    },
    {
      id: 'sim-killweb', domain: 'orbital', kind: 'sim', x: 0.09, y: 0.17, r: 6.5,
      title: 'Live Sim — Kill-Web & Forward-Scatter Theatre',
      short: 'Sim: Kill-Web',
      href: 'orbital/sims/03-killweb.html',
      meta: 'Interactive Theatre Map · OISL + Picket Fence',
      desc: 'Watch Starshield SAR swaths paint the Western Pacific, laser crosslinks bounce frames out of theatre, and toggle a coastal Ku-band forward-scatter stealth tripwire.',
      tags: ['sims', 'weak-signals', 'orbital', 'sar', 'stealth'],
    },
    // ABYSSAL & MH370
    {
      id: 'abyssal-hub', domain: 'abyssal', kind: 'hub', x: 0.22, y: 0.70, r: 9.2,
      title: 'ABYSSAL: Honest Probability for Finding What Is Lost',
      short: 'ABYSSAL Overview',
      href: 'abyssal/index.html',
      meta: 'Workbench · 9 Parts · 13 Interactive Labs',
      desc: 'Local-first Bayesian search workbench with unbroken provenance, negative-evidence arithmetic, correlated-source pooling, and 13 browser-native mathematics labs.',
      tags: ['correlated-risk', 'weak-signals', 'sims', 'abyssal', 'bayesian'],
    },
    {
      id: 'mh370', domain: 'abyssal', kind: 'essay', x: 0.068, y: 0.805, r: 7.8,
      title: 'MH370 Inside ABYSSAL: From Empty Map to 2,600 km²',
      short: 'MH370 · I',
      href: 'abyssal/mh370-case-study.html',
      meta: 'Raw-Data Forensic Case Study · Nov 2026',
      desc: 'Rebuilding the MH370 search strictly from raw public measurements: Inmarsat BTO/BFO through historical winds, calibrated B777 fuel burn, 155,000 tracks, sonar coverage, drifters, barnacles, and every lead that failed.',
      tags: ['weak-signals', 'correlated-risk', 'abyssal', 'mh370'],
    },
    // Start MH370 extensions
    {
      id: 'mh370-2', domain: 'abyssal', kind: 'essay', x: 0.168, y: 0.827, r: 7.8,
      title: "MH370, Part 2 · Testing my own search area",
      short: 'MH370 · II',
      href: 'abyssal/mh370-case-study-part-2.html',
      meta: 'ABYSSAL · Sonar and probability',
      desc: "I went back to the sonar and rebuilt the probability map. Half the mapped probability fits in 48,392 km².",
      tags: ['weak-signals', 'correlated-risk', 'abyssal', 'mh370', 'sonar and probability'],
    },
    {
      id: 'mh370-3', domain: 'abyssal', kind: 'essay', x: 0.266, y: 0.814, r: 7.8,
      title: "MH370, Part 3 · Where did Ocean Infinity look?",
      short: 'MH370 · III',
      href: 'abyssal/mh370-case-study-part-3.html',
      meta: 'ABYSSAL · Ocean Infinity',
      desc: "I tried to reconstruct the latest search from the ship’s movements. In a year I could check, I put a third of the area in the wrong place.",
      tags: ['weak-signals', 'correlated-risk', 'abyssal', 'mh370', 'ocean infinity'],
    },
    {
      id: 'mh370-4', domain: 'abyssal', kind: 'essay', x: 0.096, y: 0.967, r: 7.8,
      title: "MH370, Part 4 · Can we follow the ship underwater?",
      short: 'MH370 · IV',
      href: 'abyssal/mh370-case-study-part-4.html',
      meta: 'ABYSSAL · Following the ship',
      desc: "I hid six hours of vessel positions, looked for lights from orbit and tried to put the underwater vehicles back on the map.",
      tags: ['weak-signals', 'correlated-risk', 'abyssal', 'mh370', 'following the ship'],
    },
    {
      id: 'mh370-5', domain: 'abyssal', kind: 'essay', x: 0.207, y: 0.973, r: 7.8,
      title: "MH370, Part 5 · How much does a model decide?",
      short: 'MH370 · V',
      href: 'abyssal/mh370-case-study-part-5.html',
      meta: 'ABYSSAL · Testing the models',
      desc: "Four open models, a missing 97 seconds and a test of how much ground survives a change of mind.",
      tags: ['weak-signals', 'correlated-risk', 'abyssal', 'mh370', 'testing the models'],
    },
    // End MH370 extensions
    {
      id: 'abyssal-engines', domain: 'abyssal', kind: 'essay', x: 0.37, y: 0.67, r: 6.4,
      title: 'ABYSSAL: Inside the 16 Signal Engines',
      short: '16 Signal Engines',
      href: 'abyssal/engines.html',
      meta: 'SAR · Optical · Acoustics · Drift · Bathymetry',
      desc: 'Physics-screened weak-signal detectors and the exact forward models linking satellite radar, hydrophones, and ocean drift to calibrated likelihood surfaces.',
      tags: ['weak-signals', 'abyssal', 'sar', 'acoustics'],
    },
    {
      id: 'abyssal-evidence', domain: 'abyssal', kind: 'essay', x: 0.35, y: 0.83, r: 6.4,
      title: 'ABYSSAL: Real-Data Validation Benchmarks',
      short: 'Real-Data Validation',
      href: 'abyssal/evidence.html',
      meta: '7 Public Ground-Truth Studies · ARA San Juan',
      desc: 'Scoring ABYSSAL’s detectors on Sentinel-1/2, NOAA buoys, AIS transponders, charted wrecks, and the ARA San Juan wreck against independent truth.',
      tags: ['weak-signals', 'abyssal', 'validation', 'data'],
    },
    {
      id: 'abyssal-series', domain: 'abyssal', kind: 'sim', x: 0.08, y: 0.66, r: 6.4,
      title: 'ABYSSAL Nine-Part Series & 13 Maths Labs',
      short: '9-Part Series + Labs',
      href: 'abyssal/01-a-tour.html',
      meta: '22,278 Words · Interactive Bayesian Labs',
      desc: 'Guided tour through negative evidence, dependent witnesses, value of information, deep-ocean signals, and the two historical cases where the system refused to answer.',
      tags: ['sims', 'correlated-risk', 'abyssal', 'labs'],
    },
    // Aerospace Propulsion MDO (standalone exploratory study!)
    {
      id: 'mdo-study', domain: 'mdo', kind: 'hub', x: 0.85, y: 0.56, r: 8.8,
      title: 'Multi-Fidelity Propulsion & Flight-Vehicle MDO',
      short: 'Propulsion MDO',
      href: 'propulsion-mdo/index.html',
      meta: 'Exploratory Monograph · 4 Fidelity Levels · Dec 2026',
      desc: 'Coupling zero-order envelope sizing, 3-DOF trajectory & GNC drift, 1D Cantera reacting-flow combustion, transient wall conduction, and 150-point Pareto discovery across 11 propulsion cycles.',
      tags: ['optimisation', 'sims', 'propulsion', 'ramjet', 'mdo', 'cantera'],
    },
    // Methods & Working Notes
    {
      id: 'methodology', domain: 'methods', kind: 'note', x: 0.63, y: 0.58, r: 7.8,
      title: 'Research Methodology & Keeping Models Honest',
      short: 'Methodology',
      href: 'methodology.html',
      meta: 'Calibration · Correlated Risk · Anti-Sycophancy',
      desc: 'How this site separates physical possibility from actual deployment, anchors simulations to public measurements, publishes negative results, and distinguishes adversarial AI review from independent validation.',
      tags: ['correlated-risk', 'optimisation', 'weak-signals', 'methodology'],
    },
    {
      id: 'note-inertia', domain: 'methods', kind: 'note', x: 0.62, y: 0.37, r: 7.2,
      title: 'Working Note 002 — The Inertia Deficit',
      short: 'Note 002: Inertia',
      href: 'notes/the-inertia-deficit.html',
      meta: 'Grid Fragility, US AI Compute & Kessler Link',
      desc: 'Why bypassing a 5-year public-grid queue concentrates US frontier AI behind fragile behind-the-meter power nodes—the terrestrial mirror of The Kessler Premium.',
      tags: ['correlated-risk', 'grid', 'ai', 'compute', 'inertia', 'markets'],
    },
    {
      id: 'note-fifth', domain: 'methods', kind: 'note', x: 0.56, y: 0.79, r: 6.8,
      title: 'Working Note 001 — The Fifth Miss',
      short: 'Note 001: Fifth Miss',
      href: 'notes/the-fifth-miss.html',
      meta: 'Interactive Note · Correlated Sensor Failures',
      desc: 'Why five empty passes of a correlated sensor do not buy five independent chances of detection—with a live interactive Bayesian model.',
      tags: ['correlated-risk', 'sims', 'bayesian', 'note'],
    },
    {
      id: 'about-cv', domain: 'methods', kind: 'note', x: 0.81, y: 0.81, r: 6.4,
      title: 'About, Oxford Credentials & CV',
      short: 'About & CV',
      href: 'about.html',
      meta: 'MEng Oxford (1st of ~180) · Publications · Contact',
      desc: 'Academic background, University of Oxford MEng (First Class, ranked 1st of ~180), GPPS 2026 publication record, and full CV summary.',
      tags: ['peer-reviewed', 'about', 'cv', 'oxford'],
    },
  ];

  // Intellectual cross-domain bridges (gpps-nozzle strictly separate from mdo-study!)
  const EDGES = [
    // MH370 connections
    ['mh370', 'mh370-2', 'weak-signals'],
    ['mh370-2', 'mh370-3', 'weak-signals'],
    ['mh370-3', 'mh370-4', 'weak-signals'],
    ['mh370-4', 'mh370-5', 'weak-signals'],
    // End connections
    ['mh370', 'abyssal-hub', 'correlated-risk'],
    ['abyssal-hub', 'note-fifth', 'correlated-risk'],
    ['note-fifth', 'methodology', 'correlated-risk'],
    ['methodology', 'note-inertia', 'correlated-risk'],
    ['note-inertia', 'orb-02', 'correlated-risk'],
    ['orb-02', 'sim-globe', 'correlated-risk'],
    ['orb-02', 'orb-hub', 'correlated-risk'],
    ['sputnik-hub', 'orb-hub', 'correlated-risk'],
    ['sputnik-hub', 'orb-05', 'correlated-risk'],
    ['orb-05', 'sputnik-02', 'weak-signals'],
    ['sputnik-02', 'sputnik-03', 'weak-signals'],
    ['sputnik-03', 'sputnik-04', 'weak-signals'],
    ['sputnik-04', 'sputnik-05', 'correlated-risk'],
    ['sputnik-05', 'note-fifth', 'correlated-risk'],
    ['orb-05', 'orb-02', 'correlated-risk'],
    ['orb-05', 'note-inertia', 'correlated-risk'],
    ['orb-03', 'sim-asat', 'correlated-risk'],
    ['orb-03', 'orb-04', 'weak-signals'],
    ['orb-04', 'methodology', 'weak-signals'],
    ['mh370', 'abyssal-engines', 'weak-signals'],
    ['abyssal-engines', 'abyssal-evidence', 'weak-signals'],
    ['abyssal-engines', 'orb-01', 'weak-signals'],
    ['orb-01', 'sim-killweb', 'weak-signals'],
    ['orb-01', 'orb-03', 'weak-signals'],
    ['gpps-nozzle', 'methodology', 'optimisation'],
    ['gpps-nozzle', 'about-cv', 'peer-reviewed'],
    ['mdo-study', 'methodology', 'optimisation'],
    ['orb-hub', 'orb-01', 'orbital'],
    ['orb-hub', 'orb-03', 'orbital'],
    ['abyssal-hub', 'abyssal-series', 'abyssal'],
  ];

  const FILTERS = [
    { key: 'all', label: `All (${NODES.length})` },
    { key: 'correlated-risk', label: 'Correlated Risk' },
    { key: 'weak-signals', label: 'Weak Signals & RF' },
    { key: 'optimisation', label: 'Optimisation & CFD' },
    { key: 'sims', label: 'Live Simulations' },
    { key: 'peer-reviewed', label: 'Peer-Reviewed' },
  ];

  // Deterministic faint starfield dust for celestial instrument feel
  const STARS = Array.from({ length: 72 }, (_, i) => {
    const s1 = Math.sin(i * 127.1 + 31.7) * 43758.5453;
    const s2 = Math.sin(i * 269.5 + 19.3) * 43758.5453;
    return [s1 - Math.floor(s1), s2 - Math.floor(s2), 0.5 + (i % 3) * 0.45, 0.10 + (i % 5) * 0.04];
  });

  const mhParts = NODES.filter(n => /^mh370(?:-\d+)?$/.test(n.id));
  const byId = Object.fromEntries(NODES.map((n) => [n.id, n]));
  const relHref = (href) => DEPTH + href;

  function mountMap(container, { modal = false, onClose = null } = {}) {
    let activeFilter = 'all';
    let query = '';
    let selectedId = 'orb-04';
    let hoverId = null;

    const pathNow = window.location.pathname;
    const matchCur = NODES.find((n) => pathNow.endsWith('/' + n.href) || (n.href.endsWith('/index.html') && pathNow.endsWith('/' + n.href.slice(0, -10))));
    if (matchCur) selectedId = matchCur.id;

    container.innerHTML = `
      <div class="rmap-shell">
        <div class="rmap-bar">
          <div class="rmap-title">
            <strong>Research Cartography</strong>
            <span>Interactive Site Map · ${NODES.length} Investigations &amp; Sims</span>
          </div>
          <div class="rmap-tools">
            <input class="rmap-search" type="search" placeholder="Search (ice, nozzle, MH370…)" aria-label="Filter research map">
            ${modal ? '<button class="rmap-close" type="button" aria-label="Close research map">Esc · Close</button>' : ''}
          </div>
        </div>
        <div class="rmap-filters" role="tablist" aria-label="Filter by theme">
          ${FILTERS.map((f) => `<button type="button" class="rmap-pill${f.key === 'all' ? ' on' : ''}" data-filter="${f.key}">${f.label}</button>`).join('')}
        </div>
        <div class="rmap-body">
          <div class="rmap-stage">
            <canvas aria-label="Interactive constellation map of all research projects, articles, and simulations"></canvas>
            <div class="rmap-legend" aria-hidden="true">
              <span><i class="pub"></i>Peer-reviewed</span>
              <span><i class="sim"></i>Live sim</span>
              <span><i style="background:#7cc6fe"></i>Orbital</span>
              <span><i style="background:#f07b3f"></i>ABYSSAL</span>
              <span><i style="background:#56c2a8"></i>MDO</span>
              <span><i style="background:#c4a7f5"></i>Notes</span>
            </div>
          </div>
          <aside class="rmap-inspector" aria-live="polite"></aside>
        </div>
        <div class="rmap-quick">
          <div class="rmap-qcol">
            <b style="color:#e5c273">Oxford Paper</b>
            <a href="${relHref('nozzle-optimisation/index.html')}">GPPS 2026 Nozzle Paper</a>
            <a href="${relHref('about.html')}">About &amp; Oxford CV</a>
            <a href="${relHref('methodology.html')}">Research Methodology</a>
          </div>
          <div class="rmap-qcol">
            <b style="color:#7cc6fe">Orbital Atlas</b>
            <a href="${relHref('orbital/05-the-magnetic-bottle.html')}">V · The Magnetic Bottle</a>
            <a href="${relHref('orbital/04-ice-bullets.html')}">IV · Bullets of Ice</a>
            <a href="${relHref('orbital/01-starlink-military.html')}">I · Accidental Spy Network</a>
            <a href="${relHref('orbital/02-where-space-breaks.html')}">II · 1M Satellites &amp; Kessler</a>
            <a href="${relHref('orbital/03-bullets-of-steel-and-ice.html')}">III · Act of War &amp; ASAT</a>
          </div>
          <div class="rmap-qcol">
            <b style="color:#5fd4ff">Live Simulations</b>
            <a href="${relHref('orbital/sims/01-globe.html')}">1M-Satellite GPU Globe</a>
            <a href="${relHref('orbital/sims/02-asat.html')}">3D ASAT &amp; Kessler Sandbox</a>
            <a href="${relHref('orbital/sims/03-killweb.html')}">Kill-Web Theatre Map</a>
            <a href="${relHref('abyssal/index.html#labs')}">13 ABYSSAL Maths Labs</a>
          </div>
          <div class="rmap-qcol">
            <b style="color:#f07b3f">ABYSSAL &amp; MH370</b>
            <a href="${relHref('abyssal/mh370-case-study.html')}">MH370 Raw-Data Study</a>
            <!-- More MH370 -->
            <a href="${relHref('abyssal/mh370-case-study-part-2.html')}">MH370 2 · Sonar and probability</a>
            <a href="${relHref('abyssal/mh370-case-study-part-3.html')}">MH370 3 · Ocean Infinity</a>
            <a href="${relHref('abyssal/mh370-case-study-part-4.html')}">MH370 4 · Following the ship</a>
            <a href="${relHref('abyssal/mh370-case-study-part-5.html')}">MH370 5 · Testing the models</a>
            <!-- End MH370 -->
            <a href="${relHref('abyssal/index.html')}">ABYSSAL Overview</a>
            <a href="${relHref('abyssal/engines.html')}">16 Signal Engines</a>
            <a href="${relHref('abyssal/evidence.html')}">Real-Data Validation</a>
          </div>
          <div class="rmap-qcol">
            <b style="color:#56c2a8">MDO &amp; Notes</b>
            <a href="${relHref('propulsion-mdo/index.html')}">Propulsion &amp; Flight MDO</a>
            <a href="${relHref('notes/the-inertia-deficit.html')}">Note 002 · Inertia Deficit</a>
            <a href="${relHref('notes/the-fifth-miss.html')}">Note 001 · The Fifth Miss</a>
            <a href="${relHref('writing.html')}">Full Writing Archive</a>
          </div>
        </div>
      </div>
    `;

    const canvas = container.querySelector('canvas');
    const stage = container.querySelector('.rmap-stage');
    const ins = container.querySelector('.rmap-inspector');
    const search = container.querySelector('.rmap-search');
    const closeBtn = container.querySelector('.rmap-close');
    const pills = [...container.querySelectorAll('.rmap-pill')];

    let ctx, w = 600, h = 440, dpr = 1;

    function matches(n) {
      if (activeFilter !== 'all' && !n.tags.includes(activeFilter)) return false;
      if (query) {
        const hay = (n.title + ' ' + n.meta + ' ' + n.desc + ' ' + n.tags.join(' ')).toLowerCase();
        return hay.includes(query);
      }
      return true;
    }

    function neighbors(id) {
      const out = [];
      for (const [a, b] of EDGES) {
        if (a === id && byId[b]) out.push(byId[b]);
        else if (b === id && byId[a]) out.push(byId[a]);
      }
      return out;
    }

    function renderInspector() {
      const n = byId[selectedId] || NODES[0];
      const dom = DOMAINS[n.domain];
      const rels = neighbors(n.id);
      ins.innerHTML = `
        <div class="rmap-ins-k" style="color:${dom.color}">${dom.label}</div>
        <h3 class="rmap-ins-h">${n.title}</h3>
        <div class="rmap-ins-meta">${n.meta}</div>
        <p class="rmap-ins-p">${n.desc}</p>
        ${rels.length ? `
          <div class="rmap-ins-links">
            <small>Connected investigations</small>
            <div class="rmap-rel">
              ${rels.map((r) => `<button type="button" data-jump="${r.id}">${r.short}</button>`).join('')}
            </div>
          </div>` : ''}
        <a class="rmap-go" href="${relHref(n.href)}">Open ${n.kind === 'sim' ? 'live simulation' : 'article'} →</a>
      `;
      ins.querySelectorAll('[data-jump]').forEach((b) => {
        b.addEventListener('click', () => {
          selectedId = b.dataset.jump;
          renderInspector();
          draw();
        });
      });
    }

    function nodePos(n) {
      const padX = Math.max(46, w * 0.085);
      const padTop = Math.max(38, h * 0.10);
      const padBot = Math.max(54, h * 0.14);
      const part = mhParts.indexOf(n);
      if (part >= 0 && /mh\s*370/i.test(query)) {
        const step = (w - 2 * padX) / Math.max(1, mhParts.length - 1);
        return [padX + part * step, h - padBot];
      }
      if (part >= 0 && w < 640) {
        const first = Math.min(3, mhParts.length);
        const end = Math.min(w * 0.43, 190);
        const base = Math.max(26, w * 0.079);
        return [base + (part % first) * (end - base) / (first - 1), h - padBot - (part < first ? 40 : 0)];
      }
      return [padX + n.x * (w - padX * 2), padTop + n.y * (h - padTop - padBot)];
    }

    function draw() {
      if (!ctx || w <= 0 || h <= 0) return;
      ctx.clearRect(0, 0, w, h);
      ctx.save();

      // Subtle celestial starfield dust
      for (const [sx, sy, sr, sa] of STARS) {
        ctx.fillStyle = `rgba(210, 224, 250, ${sa})`;
        ctx.beginPath(); ctx.arc(sx * w, sy * h, sr, 0, Math.PI * 2); ctx.fill();
      }

      // Astrolabe concentric coordinate rings centered on stage
      const cx0 = w * 0.48, cy0 = h * 0.48;
      ctx.strokeStyle = 'rgba(130, 165, 220, 0.065)';
      ctx.lineWidth = 1;
      for (const frac of [0.22, 0.40, 0.58]) {
        ctx.beginPath();
        ctx.arc(cx0, cy0, Math.min(w, h) * frac, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Fine crosshairs + border ticks
      ctx.strokeStyle = 'rgba(130, 165, 220, 0.05)';
      ctx.beginPath();
      ctx.moveTo(0, cy0 + 0.5); ctx.lineTo(w, cy0 + 0.5);
      ctx.moveTo(cx0 + 0.5, 0); ctx.lineTo(cx0 + 0.5, h);
      ctx.stroke();

      // Soft domain region halos + perimeter-anchored sector labels (zero overlap with nodes!)
      for (const dom of Object.values(DOMAINS)) {
        const gx = w * (0.08 + dom.cx * 0.84);
        const gy = h * (0.10 + dom.cy * 0.76);
        const rad = Math.min(w, h) * 0.25;
        const g = ctx.createRadialGradient(gx, gy, 4, gx, gy, rad);
        g.addColorStop(0, dom.color + '1c');
        g.addColorStop(1, dom.color + '00');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(gx, gy, rad, 0, Math.PI * 2); ctx.fill();

        if (w >= 460) {
          ctx.font = '600 9.5px "JetBrains Mono", ui-monospace, monospace';
          ctx.fillStyle = dom.color + '9e';
          ctx.textAlign = dom.align;
          ctx.fillText(dom.label, dom.lx * w, dom.ly * h);
        }
      }

      // Curved intellectual bridges
      for (const [aid, bid, kind] of EDGES) {
        const a = byId[aid], b = byId[bid];
        if (!a || !b) continue;
        const [x1, y1] = nodePos(a);
        const [x2, y2] = nodePos(b);
        const mx = (x1 + x2) * 0.5;
        const my = (y1 + y2) * 0.5 - 14;
        const bothMatch = matches(a) && matches(b);
        const touchesSel = aid === selectedId || bid === selectedId || aid === hoverId || bid === hoverId;
        const filterHit = activeFilter !== 'all' && kind === activeFilter;

        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo(mx, my, x2, y2);
        if (touchesSel || filterHit) {
          ctx.strokeStyle = filterHit ? 'rgba(229, 194, 115, 0.78)' : 'rgba(229, 194, 115, 0.58)';
          ctx.lineWidth = filterHit ? 1.8 : 1.45;
        } else {
          ctx.strokeStyle = bothMatch ? 'rgba(155, 178, 218, 0.20)' : 'rgba(155, 178, 218, 0.05)';
          ctx.lineWidth = 1;
        }
        ctx.stroke();
      }

      // Nodes
      const compact = w < 560;
      for (const n of NODES) {
        const [x, y] = nodePos(n);
        const dom = DOMAINS[n.domain];
        const ok = matches(n);
        const isSel = n.id === selectedId;
        const isHov = n.id === hoverId;

        ctx.globalAlpha = ok ? 1 : 0.16;

        if (isSel || isHov) {
          ctx.strokeStyle = isSel ? 'rgba(244, 217, 150, 0.28)' : 'rgba(255, 255, 255, 0.25)';
          ctx.lineWidth = isSel ? 5 : 3;
          ctx.beginPath(); ctx.arc(x, y, n.r + 7, 0, Math.PI * 2); ctx.stroke();

          ctx.strokeStyle = isSel ? '#f4d996' : '#ffffffcc';
          ctx.lineWidth = isSel ? 1.8 : 1.2;
          ctx.beginPath(); ctx.arc(x, y, n.r + 5, 0, Math.PI * 2); ctx.stroke();
        }

        if (n.kind === 'sim') {
          ctx.fillStyle = '#0a0e17';
          ctx.strokeStyle = '#5fd4ff';
          ctx.lineWidth = 2.1;
          ctx.beginPath(); ctx.arc(x, y, n.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#5fd4ff';
          ctx.beginPath(); ctx.arc(x, y, 2.3, 0, Math.PI * 2); ctx.fill();
        } else if (n.kind === 'pub') {
          ctx.fillStyle = dom.color;
          ctx.beginPath(); ctx.arc(x, y, n.r, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#fff3cf';
          ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.arc(x, y, n.r + 3.5, 0, Math.PI * 2); ctx.stroke();
        } else if (n.kind === 'note') {
          ctx.fillStyle = dom.color;
          ctx.beginPath();
          ctx.moveTo(x, y - n.r); ctx.lineTo(x + n.r, y);
          ctx.lineTo(x, y + n.r); ctx.lineTo(x - n.r, y);
          ctx.closePath(); ctx.fill();
        } else {
          ctx.fillStyle = dom.color;
          ctx.beginPath(); ctx.arc(x, y, n.r, 0, Math.PI * 2); ctx.fill();
        }

        const showLabel = !compact || isSel || isHov || n.kind === 'pub' || n.kind === 'hub' || n.id === 'orb-04' || (query && ok);
        if (showLabel) {
          ctx.font = (isSel || isHov || n.kind === 'pub' || n.kind === 'hub' || n.id === 'orb-04')
            ? '600 11px "Inter", system-ui, sans-serif'
            : '500 10.5px "Inter", system-ui, sans-serif';
          ctx.textAlign = 'center';
          const ly = y + n.r + 14;
          const part = mhParts.indexOf(n);
          const concise = part >= 0 && w < (/mh\s*370/i.test(query) ? 530 : 960);
          const label = concise ? n.short.split(' · ').pop() : n.short;
          const tw = ctx.measureText(label).width;
          ctx.fillStyle = 'rgba(7, 10, 17, 0.88)';
          ctx.fillRect(x - tw / 2 - 4, ly - 10, tw + 8, 13);
          ctx.fillStyle = isSel ? '#fff4d4' : (ok ? '#dce4f2' : '#65738c');
          ctx.fillText(label, x, ly);
        }
      }

      ctx.restore();
    }

    function resize() {
      const rect = stage.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = rect.width;
      h = rect.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    }

    function hitTest(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      const px = clientX - rect.left;
      const py = clientY - rect.top;
      let best = null, bestD = 26;
      for (const n of NODES) {
        const [x, y] = nodePos(n);
        const d = Math.hypot(px - x, py - y);
        if (d < bestD) { bestD = d; best = n; }
      }
      return best;
    }

    canvas.addEventListener('pointermove', (e) => {
      const hit = hitTest(e.clientX, e.clientY);
      const nextId = hit ? hit.id : null;
      canvas.classList.toggle('hovering', Boolean(hit));
      if (nextId !== hoverId) {
        hoverId = nextId;
        draw();
      }
    });

    canvas.addEventListener('pointerleave', () => {
      hoverId = null;
      canvas.classList.remove('hovering');
      draw();
    });

    canvas.addEventListener('click', (e) => {
      const hit = hitTest(e.clientX, e.clientY);
      if (!hit) return;
      if (selectedId === hit.id) {
        window.location.href = relHref(hit.href);
        return;
      }
      selectedId = hit.id;
      renderInspector();
      draw();
    });

    pills.forEach((p) => {
      p.addEventListener('click', () => {
        activeFilter = p.dataset.filter;
        pills.forEach((x) => x.classList.toggle('on', x === p));
        const first = NODES.find(matches);
        if (first && !matches(byId[selectedId])) selectedId = first.id;
        renderInspector();
        draw();
      });
    });

    search.addEventListener('input', () => {
      query = search.value.trim().toLowerCase();
      const first = NODES.find(matches);
      if (first && !matches(byId[selectedId])) selectedId = first.id;
      renderInspector();
      draw();
    });

    if (closeBtn && onClose) closeBtn.addEventListener('click', onClose);

    // Lock 1:1 canvas bitmap to stage element size at all times (prevents vertical stretch!)
    if ('ResizeObserver' in window) {
      new ResizeObserver(() => resize()).observe(stage);
    }
    window.addEventListener('resize', resize);
    renderInspector();
    requestAnimationFrame(resize);
    return { resize, focusSearch: () => search.focus() };
  }

  document.querySelectorAll('[data-research-map="inline"]').forEach((el) => {
    mountMap(el, { modal: false });
  });

  let modalEl = null;
  let modalApi = null;

  function openModal() {
    if (!modalEl) {
      modalEl = document.createElement('div');
      modalEl.className = 'rmap-modal';
      modalEl.setAttribute('role', 'dialog');
      modalEl.setAttribute('aria-modal', 'true');
      modalEl.setAttribute('aria-label', 'Interactive Research Cartography Map');
      document.body.appendChild(modalEl);
      modalApi = mountMap(modalEl, { modal: true, onClose: closeModal });
      modalEl.addEventListener('click', (e) => { if (e.target === modalEl) closeModal(); });
    }
    modalEl.classList.add('open');
    requestAnimationFrame(() => {
      if (modalApi) modalApi.resize();
    });
  }

  function closeModal() {
    if (modalEl) modalEl.classList.remove('open');
  }

  document.querySelectorAll('[data-open-map]').forEach((btn) => {
    btn.addEventListener('click', openModal);
  });

  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (modalEl && modalEl.classList.contains('open')) closeModal();
      else openModal();
    } else if (e.key === 'Escape' && modalEl && modalEl.classList.contains('open')) {
      closeModal();
    }
  });
})();
