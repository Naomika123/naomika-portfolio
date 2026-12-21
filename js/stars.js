/* ==========================================================================
   ASCII shooting-star universe: the hero background.

   Everything you see is tiny characters on one <canvas id="stars">.
   Each star is a 3D cloud of ~1,000 points. The points are projected
   through a virtual camera into a grid of character cells. Each cell
   then picks a character from the ramp by how many points landed in it.

   Want to change something? Start with the CONFIG block right below.
   ========================================================================== */
(function () {
  "use strict";

  const canvas = document.getElementById("stars");
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext("2d");
  const host = canvas.parentElement;
  const root = document.documentElement;

  const CONFIG = {
    seed: 20261220,                       // change for a different universe
    palette: {
      deepGold: "#C99A38",
      golden: "#EBC45B",
      butter: "#FBE29A",
      peach: "#FFD5BA",
      blush: "#F6C4D9",
      rose: "#ECA5C4",
      pearl: "#FFFDF5",
      lilac: "#B497E8",                   // pops of purple and blue, to match the section titles
      periwinkle: "#8AA6EE",
    },
    ramp: ".,:-=+*x%#&@W",                // light → dense
    celestial: ["✦", "✧", "⋆", "✶", "·", "+"],
    font: 'ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace',
    camera: { fov: 1.0, parallaxX: 0.55, parallaxY: 0.35, ease: 0.045 },
    desktop: { font: 9, cellW: 6, cellH: 10, maxStars: 6, starPoints: 1400, trailPoints: 900, background: 360, dust: 1800, fps: 60 },
    mobile:  { font: 8, cellW: 5, cellH: 9,  maxStars: 3, starPoints: 900,  trailPoints: 520, background: 250, dust: 700,  fps: 30 },
    speed: 0.5,                           // 1 = original pace, lower = slower shooting stars
    spawnEvery: [3.6, 5.6],               // seconds between new stars after the intro
    clearCentre: 0.78,                    // how much the middle (behind the name) is faded, 0 to 1
    cursorRadius: 200,                    // px around the cursor that particles drift away from
  };

  /* ------------------------------------------------------------------------
     Seeded randomness and noise
     ------------------------------------------------------------------------ */
  function seededRandom(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rand = seededRandom(CONFIG.seed);
  const range = (a, b) => a + (b - a) * rand();
  const gauss = () => {
    let u = 0;
    while (u === 0) u = rand();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.283185307 * rand());
  };
  const LATTICE = new Float32Array(1024);
  for (let i = 0; i < 1024; i++) LATTICE[i] = rand() * 2 - 1;
  function noise1(x) {
    const i = Math.floor(x), f = x - i, s = f * f * (3 - 2 * f);
    return LATTICE[i & 1023] * (1 - s) + LATTICE[(i + 1) & 1023] * s;
  }

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const smoothstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const easeInOutSine = (t) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(t, 0, 1));

  /* ------------------------------------------------------------------------
     Settings for this device
     ------------------------------------------------------------------------ */
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const touchOnly = matchMedia("(hover: none)").matches;
  const small = matchMedia("(max-width: 720px)").matches;
  const S = small || touchOnly ? CONFIG.mobile : CONFIG.desktop;

  /* ------------------------------------------------------------------------
     Colours: a 20-step gold → pink ramp, plus pearl
     ------------------------------------------------------------------------ */
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const P = CONFIG.palette;
  const STOPS = [P.deepGold, P.golden, P.butter, P.peach, P.blush, P.rose].map(hex);
  const TONES = 20;
  const PEARL = TONES;
  const COLORS = [];
  for (let i = 0; i < TONES; i++) {
    const t = (i / (TONES - 1)) * (STOPS.length - 1);
    const k = Math.min(STOPS.length - 2, Math.floor(t)), f = t - k;
    const a = STOPS[k], b = STOPS[k + 1];
    COLORS.push(`rgb(${Math.round(a[0] + (b[0] - a[0]) * f)},${Math.round(a[1] + (b[1] - a[1]) * f)},${Math.round(a[2] + (b[2] - a[2]) * f)})`);
  }
  COLORS.push(P.pearl, P.lilac, P.periwinkle);
  const LILAC = TONES + 1, PERI = TONES + 2;
  const ALPHAS = [0.08, 0.15, 0.24, 0.35, 0.48, 0.63, 0.8, 1];
  // Depth shading: dense, near cells get a deeper shade of the same colour.
  // On white it deepens toward warm umber, on dark it lifts toward pearl.
  const SHADES = 3;
  function shadeColor(rgbStr, level, onDark) {
    const c = rgbStr[0] === "#" ? hex(rgbStr) : rgbStr.match(/\d+/g).slice(0, 3).map(Number);
    const target = onDark ? [255, 253, 245] : [120, 72, 30];
    const f = onDark ? [0, 0.18, 0.36][level] : [0, 0.2, 0.38][level];
    return `rgb(${c.map((v, i) => Math.round(v + (target[i] - v) * f)).join(",")})`;
  }
  const toneIndex = (t) => clamp(Math.round(t * (TONES - 1)), 0, TONES - 1);
  // tones 0–1 run along the gold → rose ramp; 2 = lilac, 3 = periwinkle
  const colourIndex = (t) => (t >= 2 ? (t >= 3 ? PERI : LILAC) : toneIndex(t));
  const accentOr = (r, t) => (r() < 0.3 ? (r() < 0.5 ? 2 : 3) : t);

  const CHARS = CONFIG.ramp.split("").concat(CONFIG.celestial);
  const RAMP_N = CONFIG.ramp.length;
  const G = { spark4: RAMP_N, spark4o: RAMP_N + 1, tiny: RAMP_N + 2, spark6: RAMP_N + 3, dot: RAMP_N + 4, cross: RAMP_N + 5 };

  /* ------------------------------------------------------------------------
     Geometry
     ------------------------------------------------------------------------ */
  // Points spread evenly over a sphere (golden-angle spiral)
  function fibSphere(n, radius, jitter) {
    const out = new Float32Array(n * 3);
    const ga = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < n; i++) {
      const y = 1 - (2 * (i + 0.5)) / n;
      const r = Math.sqrt(1 - y * y);
      const th = ga * i;
      const rr = radius * (1 + (rand() * 2 - 1) * jitter);
      out[i * 3] = Math.cos(th) * r * rr;
      out[i * 3 + 1] = y * rr;
      out[i * 3 + 2] = Math.sin(th) * r * rr;
    }
    return out;
  }

  // Distance from the centre to the edge of a star outline at angle theta
  function starRadius(theta, spikes, inner) {
    const step = Math.PI / spikes;
    let a = (theta + Math.PI / 2) % (2 * Math.PI);
    if (a < 0) a += 2 * Math.PI;
    const k = Math.floor(a / step);
    const r1 = k % 2 === 0 ? 1 : inner, r2 = k % 2 === 0 ? inner : 1;
    const local = a - k * step;
    const x2 = r2 * Math.cos(step), y2 = r2 * Math.sin(step);
    const dx = x2 - r1, dy = y2;
    const c = Math.cos(local), s = Math.sin(local);
    return (r1 * dy) / (c * dy - s * dx);
  }

  const KIND = { body: 0, edge: 1, ray: 2, halo: 3, spark: 4 };

  // One crystalline star: nested outlines, a stratified interior,
  // long tapered rays, small rays between them and a halo.
  function buildStarGeometry(spikes, count) {
    const inner = spikes === 4 ? 0.36 : 0.46;
    const pos = new Float32Array(count * 3);
    const w = new Float32Array(count), a = new Float32Array(count), tone = new Float32Array(count), ph = new Float32Array(count);
    const kind = new Uint8Array(count);
    let n = 0;
    const thick = 0.34;
    const push = (x, y, z, k, wt, al, tn) => {
      if (n >= count) return;
      pos[n * 3] = x; pos[n * 3 + 1] = y; pos[n * 3 + 2] = z;
      kind[n] = k; w[n] = wt; a[n] = al; tone[n] = tn; ph[n] = rand() * 6.2832; n++;
    };

    // Nested outlines
    const scales = [1, 0.74, 0.5, 0.28];
    const outlineN = Math.floor(count * 0.26);
    const scaleSum = scales.reduce((s, v) => s + v, 0);
    scales.forEach((sc, li) => {
      const m = Math.floor((outlineN * sc) / scaleSum);
      for (let i = 0; i < m; i++) {
        const th = ((i + rand() * 0.8) / m) * 6.2832;
        const r = starRadius(th, spikes, inner) * sc;
        const lift = thick * 0.55 * (1 - sc) * (rand() < 0.5 ? 1 : -1);
        push(Math.cos(th) * r, Math.sin(th) * r, lift + gauss() * 0.015, KIND.edge, 0.85, 1 - li * 0.06, 0.03 + li * 0.05);
      }
    });

    // Interior: stratified in angle and radius, denser near the core and edges
    const bodyN = Math.floor(count * 0.4);
    const aBins = spikes * 8, rBins = Math.max(4, Math.floor(bodyN / aBins));
    for (let i = 0; i < bodyN; i++) {
      const ab = i % aBins, rb = Math.floor(i / aBins) % rBins;
      const th = ((ab + rand()) / aBins) * 6.2832;
      const edge = starRadius(th, spikes, inner);
      let q = (rb + rand()) / rBins;
      q = rand() < 0.16 ? 0.86 + 0.14 * rand() : Math.pow(q, 1.7);
      const r = edge * q;
      const z = (rand() < 0.5 ? 1 : -1) * thick * Math.pow(1 - q * q, 0.6) * (0.55 + 0.45 * rand());
      push(Math.cos(th) * r, Math.sin(th) * r, z, KIND.body, 0.55, 0.85, 0.02 + 0.2 * q);
    }

    // Long tapered rays out of each point
    const rayN = Math.floor(count * 0.17);
    for (let i = 0; i < rayN; i++) {
      const k = i % spikes;
      const phi = -Math.PI / 2 + (k * 2 * Math.PI) / spikes;
      const len = 1.45 + 0.4 * ((k * 7919) % 5) / 4;
      const t = Math.pow(rand(), 0.85);
      const along = 0.25 + t * (len - 0.25);
      const width = 0.085 * Math.pow(1 - t, 1.6);
      const off = gauss() * width;
      const x = Math.cos(phi) * along - Math.sin(phi) * off;
      const y = Math.sin(phi) * along + Math.cos(phi) * off;
      push(x, y, gauss() * width * 0.8, KIND.ray, 0.7, 1 - t * 0.45, 0.04 + 0.26 * t);
    }

    // Small rays between the main ones
    const miniN = Math.floor(count * 0.06);
    for (let i = 0; i < miniN; i++) {
      const k = i % spikes;
      const phi = -Math.PI / 2 + ((k + 0.5) * 2 * Math.PI) / spikes;
      const len = 0.6 + 0.3 * rand();
      const t = rand();
      const along = inner * 0.85 + t * len;
      const width = 0.04 * (1 - t);
      const off = gauss() * width;
      push(Math.cos(phi) * along - Math.sin(phi) * off, Math.sin(phi) * along + Math.cos(phi) * off,
        gauss() * width, KIND.ray, 0.5, 0.55 * (1 - t * 0.6), 0.08 + 0.3 * t);
    }

    // Sparkles caught in the crystal
    const sparkN = Math.floor(count * 0.015);
    for (let i = 0; i < sparkN; i++) {
      const th = rand() * 6.2832, r = starRadius(th, spikes, inner) * (0.3 + 0.7 * rand());
      push(Math.cos(th) * r, Math.sin(th) * r, gauss() * 0.1, KIND.spark, 0.2, 0.9, 0.05);
    }

    // Halo: a sparse Fibonacci sphere of gold and pink dust
    const haloN = count - n;
    const halo = fibSphere(haloN, 2.1, 0.28);
    for (let i = 0; i < haloN; i++) {
      push(halo[i * 3], halo[i * 3 + 1], halo[i * 3 + 2], KIND.halo, 0.22, 0.55, rand() < 0.5 ? 0.12 + 0.2 * rand() : 0.65 + 0.35 * rand());
    }
    return { n, pos, w, a, tone, ph, kind, spikes };
  }

  /* ------------------------------------------------------------------------
     State
     ------------------------------------------------------------------------ */
  let W = 0, H = 0, dpr = 1, focal = 1, halfW = 0, halfH = 0;
  let cols = 0, rows = 0, cellW = S.cellW, cellH = S.cellH;
  let dens, dens2, zb, alp, col, gly, stamp, touched, mask, nTouched = 0, frameId = 1;
  let atlas = null, aw = 0, ah = 0, padX = 0;
  const BLOCKS = 6;                 // atlas rows are packed side by side so phones can hold it
  let T = 0;                        // simulation time in seconds
  let dark = root.getAttribute("data-theme") === "dark";
  const cam = { x: 0, y: 0, z: 0, tx: 0, ty: 0 };
  const mouse = { x: -9999, y: -9999, active: false, lastSpark: 0 };
  const PT = { x: 0, y: 0, k: 0 };  // projected point (reused)

  const GEOMS = [];
  for (let i = 0; i < 6; i++) GEOMS.push(buildStarGeometry(i % 2 === 0 ? 5 : 4, S.starPoints));

  const HIST = 330;                 // 60 samples a second, 5.5 seconds
  const SLOTS = S.maxStars + 3;
  const stars = [];
  for (let i = 0; i < SLOTS; i++) {
    const tn = S.trailPoints;
    stars.push({
      on: false, hero: false, tilt: 0.4, t0: 0, dur: 1, z0: 10, scale: 0.5, life: 0, trailLen: 2, geo: GEOMS[0],
      ctrl: new Float32Array(12), ax: 0, ay: 0, az: 0, wx: 0, wy: 0, wz: 0,
      hist: new Float32Array(HIST * 3), histN: 0, histHead: 0, next: 0, emit: 0,
      tu: new Float32Array(tn), trib: new Uint8Array(tn), tph: new Float32Array(tn), trr: new Float32Array(tn),
      tjx: new Float32Array(tn), tjy: new Float32Array(tn), tjz: new Float32Array(tn),
      tkeep: new Float32Array(tn), tspark: new Uint8Array(tn), tfreq: new Float32Array(tn), tn,
    });
  }

  const DN = S.dust;
  const dx = new Float32Array(DN), dy = new Float32Array(DN), dz = new Float32Array(DN);
  const dvx = new Float32Array(DN), dvy = new Float32Array(DN), dvz = new Float32Array(DN);
  const dlife = new Float32Array(DN), dmax = new Float32Array(DN), dtone = new Float32Array(DN);
  const dph = new Float32Array(DN), dspin = new Float32Array(DN), dw = new Float32Array(DN), da = new Float32Array(DN);
  const dgly = new Int8Array(DN);
  let dustCursor = 0;

  const BN = S.background + 160;    // background stars + constellation lines
  const bx = new Float32Array(BN), by = new Float32Array(BN), bz = new Float32Array(BN);
  const ba = new Float32Array(BN), bfreq = new Float32Array(BN), bamp = new Float32Array(BN), bph = new Float32Array(BN);
  const bdelay = new Float32Array(BN), bflare = new Float32Array(BN), btone = new Float32Array(BN);
  const bgly = new Int8Array(BN), blayer = new Uint8Array(BN);
  let bCount = 0;

  /* ------------------------------------------------------------------------
     Camera
     ------------------------------------------------------------------------ */
  function projectPoint(x, y, z, out) {
    const d = z - cam.z;
    if (d < 0.35) return false;
    const k = focal / d;
    out.x = halfW + (x - cam.x) * k;
    out.y = halfH + (y - cam.y) * k;
    out.k = k;
    return true;
  }
  // Half the visible width/height at depth z, in world units
  const spanX = (z) => (z * halfW) / focal;
  const spanY = (z) => (z * halfH) / focal;

  /* ------------------------------------------------------------------------
     Background star field: three depth layers and a few constellations
     ------------------------------------------------------------------------ */
  function buildBackground() {
    const r = seededRandom(CONFIG.seed + 7);
    const rr = (a, b) => a + (b - a) * r();
    bCount = 0;
    const add = (x, y, z, layer, glyph, alpha, tone) => {
      if (bCount >= BN) return;
      const i = bCount++;
      bx[i] = x; by[i] = y; bz[i] = z; blayer[i] = layer; bgly[i] = glyph; ba[i] = alpha; btone[i] = tone;
      bfreq[i] = rr(0.6, 3.2); bamp[i] = rr(0.15, 0.6); bph[i] = r() * 6.2832;
      bdelay[i] = rr(0, 1.8); bflare[i] = rr(2, 18);
    };
    const n = S.background;
    for (let i = 0; i < n; i++) {
      const roll = r();
      const layer = roll < 0.55 ? 0 : roll < 0.92 ? 1 : 2;
      const z = layer === 0 ? rr(30, 42) : layer === 1 ? rr(17, 26) : rr(8, 12);
      // irregular spacing: some uniform, some pulled into loose clumps
      let u = rr(-1.15, 1.15), v = rr(-1.15, 1.15);
      if (r() < 0.3) { const cu = rr(-1, 1), cv = rr(-1, 1); u = cu + gauss() * 0.12; v = cv + gauss() * 0.12; }
      const x = u * spanX(z), y = v * spanY(z);
      if (layer === 0) add(x, y, z, 0, r() < 0.7 ? G.dot : -1, rr(0.25, 0.5), accentOr(r, r() < 0.5 ? rr(0.05, 0.35) : rr(0.75, 1)));
      else if (layer === 1) add(x, y, z, 1, [G.cross, G.tiny, G.spark4o, G.dot][Math.floor(r() * 4)], rr(0.4, 0.75), accentOr(r, rr(0, 1)));
      else add(x, y, z, 2, r() < 0.6 ? G.spark4 : G.spark6, rr(0.75, 1), accentOr(r, rr(0, 0.3)));
    }
    // Constellations: small clusters joined by very faint dotted lines, kept to the outer parts
    const clusters = small ? 3 : 5;
    for (let c = 0; c < clusters; c++) {
      const z = rr(19, 24);
      let cu, cv;
      do { cu = rr(-0.95, 0.95); cv = rr(-0.9, 0.9); } while (Math.abs(cu) < 0.5 && Math.abs(cv) < 0.55);
      const m = 5 + Math.floor(r() * 4);
      let px = null, py = null;
      for (let j = 0; j < m; j++) {
        const x = (cu + gauss() * 0.13) * spanX(z), y = (cv + gauss() * 0.11) * spanY(z);
        add(x, y, z, 1, j === 0 ? G.spark4 : G.tiny, rr(0.55, 0.85), rr(0, 0.9));
        if (px !== null) {
          const len = Math.hypot(x - px, y - py), steps = Math.floor(len / 0.16);
          for (let s = 1; s < steps; s++) add(px + ((x - px) * s) / steps, py + ((y - py) * s) / steps, z, 3, -1, 0.16, 0.85);
        }
        px = x; py = y;
      }
    }
  }

  /* ------------------------------------------------------------------------
     Shooting stars
     ------------------------------------------------------------------------ */
  // Paths in screen units (-1..1). They hug the top, the right and the edges so the middle stays clear.
  const PATHS = {
    hero:      [[1.2, -0.66], [0.4, -0.88], [-0.7, -0.72], [-1.4, 0.1]],
    topSweep:  [[1.2, -0.6], [0.5, -0.78], [-0.4, -0.7], [-1.3, -0.45]],
    diagRight: [[1.25, -0.95], [0.55, -0.55], [-0.3, 0.3], [-1.35, 1.3]],
    cornerArc: [[1.25, -0.2], [0.65, -0.55], [0.0, -0.8], [-1.3, -1.05]],
    lowSweep:  [[1.25, 0.55], [0.42, 0.82], [-0.4, 0.75], [-1.3, 0.95]],
    diagLeft:  [[0.35, -1.3], [-0.2, -0.75], [-0.8, -0.1], [-1.35, 0.6]],
    lowRise:   [[-1.3, 0.95], [-0.5, 0.7], [0.4, 0.75], [1.3, 0.45]],
  };
  const PATH_BAG = ["topSweep", "topSweep", "topSweep", "diagRight", "diagRight", "cornerArc", "cornerArc", "lowSweep", "diagLeft", "lowRise"];

  function headsOnScreen() {
    let n = 0;
    for (const s of stars) if (s.on && T < s.t0 + s.dur) n++;
    return n;
  }

  function spawnShootingStar(opts) {
    opts = opts || {};
    if (!opts.hero && headsOnScreen() >= S.maxStars) return null;
    const s = stars.find((x) => !x.on);
    if (!s) return null;
    const hero = !!opts.hero;
    const path = PATHS[hero ? "hero" : PATH_BAG[Math.floor(rand() * PATH_BAG.length)]];
    const z0 = hero ? 7 : rand() < 0.35 ? range(15, 22) : range(7.5, 14);
    const z1 = z0 + range(-2, 2);
    for (let i = 0; i < 4; i++) {
      const z = z0 + ((z1 - z0) * i) / 3;
      const j = hero ? 0 : 0.08;
      s.ctrl[i * 3] = (path[i][0] + (rand() * 2 - 1) * j) * spanX(z);
      s.ctrl[i * 3 + 1] = (path[i][1] + (rand() * 2 - 1) * j) * spanY(z);
      s.ctrl[i * 3 + 2] = z;
    }
    // On tall phone screens, flatten the climb/fall so every star still travels sideways or diagonally
    const squash = Math.min(1, (W / H) * 1.15);
    for (let i = 1; i < 4; i++) s.ctrl[i * 3 + 1] = s.ctrl[1] + (s.ctrl[i * 3 + 1] - s.ctrl[1]) * squash;
    s.on = true; s.hero = hero; s.t0 = T; s.z0 = z0; s.cool = !hero && rand() < 0.45;
    s.dur = (hero ? 4.6 : range(3.6, 5.2) + (z0 - 7) * 0.14) / CONFIG.speed;
    s.scale = (hero ? 1.25 : range(0.6, 1.0)) * (W < 600 ? 0.7 : 1);
    s.trailLen = (hero ? 1.9 : range(1.1, 2.0)) / CONFIG.speed;
    s.geo = GEOMS[hero ? 0 : Math.floor(rand() * GEOMS.length)];
    s.ax = 0; s.ay = 0; s.az = rand() * 6.28;
    s.tilt = hero ? 0.55 : range(0.3, 0.6);
    s.wx = range(0.5, 1.0);
    s.wy = hero ? 0.9 : range(0.4, 1.1);
    s.wz = range(0.12, 0.35) * (rand() < 0.5 ? -1 : 1);
    s.histN = 0; s.histHead = -1; s.next = T; s.emit = 0; s.life = 1;
    generateTrail(s);
    return s;
  }

  // Trail particles: a dense central ribbon and three thin twisting strands
  function generateTrail(s) {
    for (let i = 0; i < s.tn; i++) {
      const central = i < s.tn * 0.55;
      s.trib[i] = central ? 0 : 1 + (i % 3);
      s.tu[i] = central ? Math.pow(rand(), 1.6) : Math.pow(rand(), 1.25);
      s.tph[i] = rand() * 6.2832;
      s.trr[i] = central ? Math.sqrt(rand()) : 0.85 + 0.3 * rand();
      s.tjx[i] = gauss(); s.tjy[i] = gauss(); s.tjz[i] = gauss();
      s.tkeep[i] = rand();
      s.tspark[i] = rand() < 0.035 ? 1 : 0;
      s.tfreq[i] = range(2, 6);
    }
  }

  const V = { x: 0, y: 0, z: 0 };
  function pathPos(s, tau, out) {
    const c = s.ctrl;
    let u = (tau - s.t0) / s.dur;
    if (u < 0) u = 0;
    if (u <= 1) {
      const m = 1 - u, b0 = m * m * m, b1 = 3 * m * m * u, b2 = 3 * m * u * u, b3 = u * u * u;
      out.x = b0 * c[0] + b1 * c[3] + b2 * c[6] + b3 * c[9];
      out.y = b0 * c[1] + b1 * c[4] + b2 * c[7] + b3 * c[10];
      out.z = b0 * c[2] + b1 * c[5] + b2 * c[8] + b3 * c[11];
    } else {
      const e = u - 1; // keep going along the last direction, off screen
      out.x = c[9] + 3 * (c[9] - c[6]) * e;
      out.y = c[10] + 3 * (c[10] - c[7]) * e;
      out.z = c[11] + 3 * (c[11] - c[8]) * e;
    }
  }

  // Record where the star has been, 60 times a second
  function recordHistory(s) {
    let guard = 0;
    while (s.next <= T && guard++ < HIST) {
      pathPos(s, s.next, V);
      s.histHead = (s.histHead + 1) % HIST;
      const o = s.histHead * 3;
      s.hist[o] = V.x; s.hist[o + 1] = V.y; s.hist[o + 2] = V.z;
      if (s.histN < HIST) s.histN++;
      s.next += 1 / 60;
    }
  }
  function sampleHistory(s, age, out) {
    if (s.histN < 2) return false;
    const newest = s.next - 1 / 60;
    let j = (newest - (T - age)) * 60;
    if (j < 0) j = 0;
    if (j > s.histN - 1.001) return false;
    const i0 = Math.floor(j), f = j - i0;
    const a = ((s.histHead - i0 + HIST) % HIST) * 3, b = ((s.histHead - i0 - 1 + HIST) % HIST) * 3;
    out.x = s.hist[a] + (s.hist[b] - s.hist[a]) * f;
    out.y = s.hist[a + 1] + (s.hist[b + 1] - s.hist[a + 1]) * f;
    out.z = s.hist[a + 2] + (s.hist[b + 2] - s.hist[a + 2]) * f;
    return true;
  }

  /* ------------------------------------------------------------------------
     Stardust: particles with velocity, drag, a lifespan and a little spin
     ------------------------------------------------------------------------ */
  function spawnDust(x, y, z, vx, vy, vz, life, tone, glyph, weight, alpha) {
    for (let tries = 0; tries < 64; tries++) {
      const i = dustCursor;
      dustCursor = (dustCursor + 1) % DN;
      if (dlife[i] > 0 && tries < 63) continue;
      dx[i] = x; dy[i] = y; dz[i] = z; dvx[i] = vx; dvy[i] = vy; dvz[i] = vz;
      dlife[i] = life; dmax[i] = life; dtone[i] = tone; dgly[i] = glyph;
      dph[i] = rand() * 6.2832; dspin[i] = (rand() * 2 - 1) * 0.9; dw[i] = weight; da[i] = alpha;
      return;
    }
  }

  function bloom(s, amount) {
    if (!s || s.histN < 10) return;
    const age = range(0.2, Math.min(s.trailLen, s.histN / 60) * 0.9);
    if (!sampleHistory(s, age, V)) return;
    const cx = V.x, cy = V.y, cz = V.z, sc = s.scale;
    for (let i = 0; i < amount; i++) {
      const r = 0.25 * sc;
      spawnDust(cx + gauss() * r, cy + gauss() * r, cz + gauss() * r,
        gauss() * 0.12 * sc, gauss() * 0.12 * sc - 0.02, gauss() * 0.06,
        range(3, 6), rand() < 0.55 ? range(0.05, 0.3) : range(0.6, 0.85),
        rand() < 0.12 ? (rand() < 0.5 ? G.spark4 : G.spark4o) : -1, 0.35, range(0.35, 0.75));
    }
  }

  // Intro: awakening, the first star, more stars, a stardust bloom, then the ongoing universe
  const INTRO = [2.0, 5.0, 6.6, 8.2, 9.8];
  const BLOOMS = [7.2, 8.0, 8.8, 9.6];
  let introIdx = 0, bloomIdx = 0, nextSpawn = 10.4, nextBloom = 13;

  function updateParticles(dt) {
    T += dt;

    // timeline
    while (introIdx < INTRO.length && T >= INTRO[introIdx]) { spawnShootingStar({ hero: introIdx === 0 }); introIdx++; }
    while (bloomIdx < BLOOMS.length && T >= BLOOMS[bloomIdx]) {
      const pool = stars.filter((s) => s.on);
      bloom(pool[Math.floor(rand() * pool.length)], small ? 50 : 100);
      bloomIdx++;
    }
    if (T >= nextSpawn) { spawnShootingStar(); nextSpawn = T + range(CONFIG.spawnEvery[0], CONFIG.spawnEvery[1]); }
    if (T >= nextBloom) {
      const pool = stars.filter((s) => s.on);
      bloom(pool[Math.floor(rand() * pool.length)], small ? 30 : 60);
      nextBloom = T + range(3, 6);
    }

    // stars
    for (const s of stars) {
      if (!s.on) continue;
      // tilt gently back and forth (so the 3D shape shows) while spinning in the plane
      const age = T - s.t0;
      s.ax = s.tilt * Math.sin(age * s.wx + 1.3);
      s.ay = s.tilt * 1.2 * Math.sin(age * s.wy);
      s.az += s.wz * dt;
      recordHistory(s);
      const gone = T - (s.t0 + s.dur);
      s.life = gone > 0 ? 1 - clamp(gone / (s.trailLen + 2.4), 0, 1) : 1;
      if (s.life <= 0) { s.on = false; continue; }

      // bits of stardust break off the trail
      s.emit += dt * (gone > 0 ? 14 * s.life : 60) * (small ? 0.5 : 1);
      while (s.emit >= 1) {
        s.emit -= 1;
        const age = rand() * Math.min(s.trailLen, s.histN / 60) * 0.85;
        if (!sampleHistory(s, age, V)) continue;
        const u = age / s.trailLen, sc = s.scale;
        const mini = rand() < 0.03;
        spawnDust(V.x + gauss() * 0.05 * sc, V.y + gauss() * 0.05 * sc, V.z,
          gauss() * 0.28 * sc, gauss() * 0.28 * sc, gauss() * 0.15 * sc,
          range(1.4, 3.4), rand() < 0.15 ? (rand() < 0.5 ? 2 : 3) : 0.2 + 0.8 * u, mini ? (rand() < 0.5 ? G.spark6 : G.spark4) : -1, 0.3, mini ? 0.8 : range(0.3, 0.6));
      }
    }

    // dust
    const drag = Math.pow(0.986, dt * 60);
    for (let i = 0; i < DN; i++) {
      if (dlife[i] <= 0) continue;
      dlife[i] -= dt;
      const sp = dspin[i] * dt, c = Math.cos(sp), s = Math.sin(sp);
      const vx = dvx[i] * c - dvy[i] * s, vy = dvx[i] * s + dvy[i] * c;
      dvx[i] = vx * drag + noise1(dph[i] * 13 + T * 0.4) * 0.012 * dt * 60 * 0.1;
      dvy[i] = vy * drag + noise1(dph[i] * 17 + T * 0.4 + 50) * 0.012 * dt * 60 * 0.1;
      dvz[i] *= drag;
      dx[i] += dvx[i] * dt; dy[i] += dvy[i] * dt; dz[i] += dvz[i] * dt;
    }

    // camera
    if (touchOnly) {
      cam.tx = Math.sin(T * 0.07) * 0.45;
      cam.ty = Math.cos(T * 0.05) * 0.28;
    } else if (mouse.active) {
      cam.tx = (mouse.x / W - 0.5) * 2 * CONFIG.camera.parallaxX;
      cam.ty = (mouse.y / H - 0.5) * 2 * CONFIG.camera.parallaxY;
    }
    const e = 1 - Math.pow(1 - CONFIG.camera.ease, dt * 60);
    cam.x += (cam.tx - cam.x) * e;
    cam.y += (cam.ty - cam.y) * e;
  }

  /* ------------------------------------------------------------------------
     Rendering: splat points into cells, then draw one character per cell
     ------------------------------------------------------------------------ */
  function splat(sx, sy, z, w, ci, a, g, push) {
    if (push && mouse.active) {
      const ddx = sx - mouse.x, ddy = sy - mouse.y, d2 = ddx * ddx + ddy * ddy, R = CONFIG.cursorRadius;
      if (d2 < R * R && d2 > 0.01) {
        const d = Math.sqrt(d2), f = (1 - d / R) * (1 - d / R) * 18;
        sx += (ddx / d) * f; sy += (ddy / d) * f;
      }
    }
    const cx = (sx / cellW) | 0, cy = (sy / cellH) | 0;
    if (sx < 0 || sy < 0 || cx >= cols || cy >= rows) return;
    const c = cy * cols + cx;
    if (stamp[c] !== frameId) {
      stamp[c] = frameId; dens[c] = 0; zb[c] = 1e9; alp[c] = 0; gly[c] = -1; col[c] = ci;
      touched[nTouched++] = c;
    }
    dens[c] += w;
    alp[c] += a * (1 - alp[c]);
    if (g >= 0 && a > 0.25) { gly[c] = g; col[c] = ci; zb[c] = Math.min(zb[c], z); }
    else if (z < zb[c]) { zb[c] = z; col[c] = ci; if (gly[c] >= 0 && g < 0 && w > 0.3) gly[c] = -1; else if (g >= 0) gly[c] = g; }
  }

  const depthFade = (z) => clamp(1.15 - (z - 7) / 40, 0.5, 1);

  function drawBackground(intro) {
    for (let i = 0; i < bCount; i++) {
      if (!projectPoint(bx[i], by[i], bz[i], PT)) continue;
      let a = ba[i] * (1 - bamp[i] * 0.5 + bamp[i] * 0.5 * Math.sin(T * bfreq[i] + bph[i]));
      if (intro) a *= easeOutCubic((T - bdelay[i]) / 1.4);
      if (T > bflare[i]) {
        const k = (T - bflare[i]) / 0.7;
        if (k < 1) a = Math.min(1, a * (1 + 1.8 * Math.sin(Math.PI * k)));
        else bflare[i] = T + range(4, 20);
      }
      if (a < 0.02) continue;
      const ci = colourIndex(btone[i]);
      splat(PT.x, PT.y, bz[i], 0.12, ci, a, bgly[i], true);
      if (blayer[i] === 2) { // soft halo around the big foreground sparkles
        for (let h = 0; h < 6; h++) {
          const an = (h / 6) * 6.2832 + bph[i];
          splat(PT.x + Math.cos(an) * cellW * 1.8, PT.y + Math.sin(an) * cellH * 1.1, bz[i] + 0.01, 0.05, ci, a * 0.22, G.dot, true);
        }
      }
    }
  }

  function drawTrail(s) {
    const recorded = s.histN / 60;
    const life = s.life;
    const sc = s.scale;
    const T1 = { x: 0, y: 0, z: 0 }, T2 = { x: 0, y: 0, z: 0 };
    for (let i = 0; i < s.tn; i++) {
      // old trails dissolve into fewer and fewer marks
      if (s.tkeep[i] > Math.pow(life, 0.7) + 0.05) continue;
      const u = s.tu[i];
      const age = u * s.trailLen;
      if (age > recorded) continue;
      if (!sampleHistory(s, age, V)) continue;
      // tangent along the path
      if (!sampleHistory(s, Math.max(0, age - 0.04), T1) || !sampleHistory(s, Math.min(recorded - 0.02, age + 0.04), T2)) continue;
      let tx = T1.x - T2.x, ty = T1.y - T2.y, tz = T1.z - T2.z;
      const tl = Math.hypot(tx, ty, tz) || 1;
      tx /= tl; ty /= tl; tz /= tl;
      // N = T × z, B = T × N
      let nx = ty, ny = -tx, nz = 0;
      const nl = Math.hypot(nx, ny) || 1;
      nx /= nl; ny /= nl;
      const bxv = ty * nz - tz * ny, byv = tz * nx - tx * nz, bzv = tx * ny - ty * nx;

      const rib = s.trib[i];
      let r, ang;
      if (rib === 0) {
        r = sc * (0.05 + 0.2 * Math.pow(u, 1.2)) * s.trr[i];
        ang = s.tph[i] + u * 6 + T * 0.8;
      } else {
        r = sc * (0.1 + 0.24 * u) * s.trr[i];
        ang = (rib * 2.0944) + u * 9 + T * 1.2 + noise1(u * 4 + rib * 10) * 0.6;
      }
      const ca = Math.cos(ang) * r, sa = Math.sin(ang) * r;
      const spread = sc * 0.32 * u * u;
      const x = V.x + nx * ca + bxv * sa + s.tjx[i] * spread;
      const y = V.y + ny * ca + byv * sa + s.tjy[i] * spread;
      const z = V.z + nz * ca + bzv * sa + s.tjz[i] * spread * 0.6;
      if (!projectPoint(x, y, z, PT)) continue;

      let a = (1 - u * u) * (rib === 0 ? 1 : 0.75) * depthFade(z) * Math.min(1, life * 1.4);
      a *= smoothstep(0, 0.06, u + 0.02); // soften right at the head
      const tone = 0.2 + 0.8 * u;         // golden → butter → peach → blush → rose
      let g = -1;
      if (s.tspark[i]) {
        const tw = Math.sin(T * s.tfreq[i] + s.tph[i]);
        if (tw > 0.55) { g = tw > 0.85 ? G.spark4 : G.spark4o; a = Math.min(1, a * 1.6 + 0.2); }
      }
      // two of the helix strands fade into lilac and periwinkle toward the tail
      // some stars have trails that fade into lilac and periwinkle; on the rest, two strands do
      const ci = s.cool ? (u > 0.28 ? (rib === 1 || rib === 3 ? PERI : LILAC) : toneIndex(tone))
        : rib >= 2 && u > 0.3 ? (rib === 2 ? LILAC : PERI) : toneIndex(tone);
      splat(PT.x, PT.y, z, rib === 0 ? 0.7 : 0.4, ci, a, g, true);
    }
  }

  function drawStar(s) {
    if (T > s.t0 + s.dur + 0.6) return; // head has left the screen
    pathPos(s, T, V);
    const appear = easeOutCubic((T - s.t0) / 0.7);
    const sc = s.scale * (0.4 + 0.6 * appear);
    if (!projectPoint(V.x, V.y, V.z, PT)) return;
    const hx = V.x, hy = V.y, hz = V.z;
    const geo = s.geo, n = geo.n;
    // far-away stars use fewer points so they stay delicate
    const rpx = sc * 1.3 * PT.k;
    const per = n / Math.max(1, (Math.PI * rpx * rpx) / (cellW * cellH));
    const stride = clamp(Math.round(per / 2.4), 1, 10);

    const cx = Math.cos(s.ax), sx = Math.sin(s.ax), cy = Math.cos(s.ay), sy = Math.sin(s.ay), cz = Math.cos(s.az), sz = Math.sin(s.az);
    const m00 = cz * cy, m01 = cz * sy * sx - sz * cx, m02 = cz * sy * cx + sz * sx;
    const m10 = sz * cy, m11 = sz * sy * sx + cz * cx, m12 = sz * sy * cx - cz * sx;
    const m20 = -sy, m21 = cy * sx, m22 = cy * cx;
    const fade = depthFade(hz) * appear;
    const pos = geo.pos;

    for (let i = 0; i < n; i += stride) {
      const lx = pos[i * 3] * sc, ly = pos[i * 3 + 1] * sc, lz = pos[i * 3 + 2] * sc;
      const rx = m00 * lx + m01 * ly + m02 * lz;
      const ry = m10 * lx + m11 * ly + m12 * lz;
      const rz = m20 * lx + m21 * ly + m22 * lz;
      const z = hz + rz;
      if (!projectPoint(hx + rx, hy + ry, z, PT)) continue;
      const k = geo.kind[i];
      const facing = rz / (sc + 1e-6); // + = far side
      let tone = geo.tone[i];
      let a = geo.a[i] * fade;
      let g = -1;
      if (k === KIND.halo) {
        a *= 0.65 + 0.35 * Math.sin(T * 2.3 + geo.ph[i]);
      } else {
        tone = clamp(tone + 0.22 * Math.max(0, facing) + 0.06 * (hz - 7) / 10, 0, 0.55);
        a *= 1 - 0.35 * Math.max(0, facing);
      }
      if (k === KIND.spark) {
        const tw = Math.sin(T * 3 + geo.ph[i] * 3);
        if (tw < 0.3) continue;
        g = tw > 0.8 ? G.spark4 : G.tiny;
      }
      let ci = toneIndex(tone);
      if (dark && k === KIND.edge && facing < -0.4) ci = PEARL;
      splat(PT.x, PT.y, z, geo.w[i] * (stride > 1 ? 1.15 : 1), ci, a, g, false);
    }
  }

  function drawDust() {
    for (let i = 0; i < DN; i++) {
      if (dlife[i] <= 0) continue;
      if (!projectPoint(dx[i], dy[i], dz[i], PT)) continue;
      const age = dmax[i] - dlife[i];
      let a = da[i] * smoothstep(0, 0.35, age) * smoothstep(0, dmax[i] * 0.45, dlife[i]) * depthFade(dz[i]);
      let g = dgly[i];
      if (g >= 0) a *= 0.55 + 0.45 * Math.sin(T * 4 + dph[i] * 5);
      else a *= 0.75 + 0.25 * Math.sin(T * 2.5 + dph[i] * 7);
      if (a < 0.02) continue;
      splat(PT.x, PT.y, dz[i], dw[i], colourIndex(dtone[i]), a, g, true);
    }
  }

  function renderASCII() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // let density bleed a little into neighbouring cells so shapes read as solid
    for (let k = 0; k < nTouched; k++) {
      const c = touched[k];
      let d = dens[c];
      const x = c % cols;
      if (x > 0 && stamp[c - 1] === frameId) d += dens[c - 1] * 0.16;
      if (x < cols - 1 && stamp[c + 1] === frameId) d += dens[c + 1] * 0.16;
      if (c >= cols && stamp[c - cols] === frameId) d += dens[c - cols] * 0.12;
      if (c + cols < dens.length && stamp[c + cols] === frameId) d += dens[c + cols] * 0.12;
      dens2[c] = d;
    }
    const NA = ALPHAS.length;
    const cwD = cellW * dpr, chD = cellH * dpr;
    for (let k = 0; k < nTouched; k++) {
      const c = touched[k];
      const a = alp[c] * mask[c] * (dark ? 1 : 1);
      if (a < 0.045) continue;
      let gi = gly[c];
      if (gi < 0) {
        const d = dens2[c];
        const t = d / (d + 1.7);
        gi = Math.min(RAMP_N - 1, Math.floor(t * (RAMP_N + 0.6)));
      }
      let lv = 0;
      while (lv < NA - 1 && ALPHAS[lv + 1] <= a) lv++;
      const d2 = dens2[c];
      let sh = d2 > 2.2 ? 2 : d2 > 0.8 ? 1 : 0;
      if (zb[c] < 9 && sh < 2 && d2 > 0.5) sh++;
      const row = (col[c] * SHADES + sh) * NA + lv;
      const x = c % cols, y = (c / cols) | 0;
      ctx.drawImage(atlas, ((row % BLOCKS) * CHARS.length + gi) * aw, Math.floor(row / BLOCKS) * ah, aw, ah, x * cwD - padX, y * chD, aw, ah);
    }
  }

  function renderScene(intro) {
    frameId = (frameId + 1) >>> 0 || 1;
    nTouched = 0;
    drawBackground(intro);
    for (const s of stars) if (s.on) drawTrail(s);
    drawDust();
    for (const s of stars) if (s.on) drawStar(s);
    renderASCII();
  }

  /* ------------------------------------------------------------------------
     Glyph atlas: every character × colour × opacity, drawn once
     ------------------------------------------------------------------------ */
  function buildAtlas() {
    const cwD = cellW * dpr, chD = cellH * dpr;
    aw = Math.ceil(cwD * 1.8); ah = Math.ceil(chD);
    padX = (aw - cwD) / 2;
    atlas = document.createElement("canvas");
    const totalRows = COLORS.length * SHADES * ALPHAS.length;
    atlas.width = aw * CHARS.length * BLOCKS;
    atlas.height = ah * Math.ceil(totalRows / BLOCKS);
    const a = atlas.getContext("2d");
    a.textAlign = "center";
    a.textBaseline = "middle";
    for (let row = 0; row < COLORS.length * SHADES * ALPHAS.length; row++) {
      {
        const li = row % ALPHAS.length, sh = Math.floor(row / ALPHAS.length) % SHADES, ci = Math.floor(row / (ALPHAS.length * SHADES));
        a.globalAlpha = ALPHAS[li];
        a.fillStyle = shadeColor(COLORS[ci], sh, dark);
        const y = Math.floor(row / BLOCKS) * ah + ah / 2;
        const x0 = (row % BLOCKS) * CHARS.length * aw;
        for (let g = 0; g < CHARS.length; g++) {
          const celestial = g >= RAMP_N;
          a.font = `${dark ? 500 : 700} ${(celestial ? S.font * 1.05 : S.font) * dpr}px ${CONFIG.font}`;
          a.fillText(CHARS[g], x0 + g * aw + aw / 2, y + dpr * 0.5);
        }
      }
    }
  }

  /* ------------------------------------------------------------------------
     Sizing
     ------------------------------------------------------------------------ */
  function resize() {
    const r = host.getBoundingClientRect();
    W = Math.max(1, Math.round(r.width));
    H = Math.max(1, Math.round(r.height));
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    halfW = W / 2; halfH = H / 2;
    focal = H * CONFIG.camera.fov;
    cols = Math.ceil(W / cellW); rows = Math.ceil(H / cellH);
    const N = cols * rows;
    dens = new Float32Array(N); dens2 = new Float32Array(N); zb = new Float32Array(N); alp = new Float32Array(N);
    col = new Uint8Array(N); gly = new Int8Array(N); stamp = new Uint32Array(N); touched = new Int32Array(N);
    mask = new Float32Array(N);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const nx = ((x + 0.5) * cellW - halfW) / Math.max(W * 0.36, 230);
        const ny = ((y + 0.5) * cellH - halfH) / Math.max(H * 0.27, 210);
        const e = Math.sqrt(nx * nx + ny * ny);
        let m = 1 - CONFIG.clearCentre * (1 - smoothstep(0.5, 1.25, e));
        // keep the nav tabs at the top readable too
        if (W > 720) m *= 0.3 + 0.7 * smoothstep(36, 84, (y + 0.5) * cellH);
        mask[y * cols + x] = m;
      }
    }
    buildAtlas();
    buildBackground();
  }

  /* ------------------------------------------------------------------------
     Loop
     ------------------------------------------------------------------------ */
  let running = false, visible = true, last = 0, rafId = 0, frameMs = 0;
  const frameGap = 1000 / S.fps - 2;

  function animate(now) {
    rafId = requestAnimationFrame(animate);
    if (last && now - last < frameGap) return;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    last = now;
    const t0 = performance.now();
    updateParticles(dt);
    renderScene(T < 4);
    frameMs += (performance.now() - t0 - frameMs) * 0.1;
  }

  function start() {
    if (running || reduceMotion) return;
    running = true; last = 0;
    rafId = requestAnimationFrame(animate);
  }
  function stop() {
    running = false;
    cancelAnimationFrame(rafId);
  }
  const sync = () => (visible && !document.hidden ? start() : stop());

  // A still, finished-looking sky for people who prefer less motion
  function renderStatic() {
    T = 0; introIdx = 0; bloomIdx = 0; nextSpawn = 10.4; nextBloom = 13;
    for (const s of stars) s.on = false;
    for (let i = 0; i < DN; i++) dlife[i] = 0;
    for (let i = 0; i < 12.6 * 30; i++) updateParticles(1 / 30);
    renderScene(false);
  }

  resize();

  if (!touchOnly) {
    window.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      const r = canvas.getBoundingClientRect();
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
      mouse.active = mouse.y > -40 && mouse.y < H + 40;
      // now and then, a tiny golden sparkle follows the cursor
      if (mouse.active && running && T - mouse.lastSpark > 0.09 && rand() < 0.35) {
        mouse.lastSpark = T;
        const z = 9, k = focal / (z - cam.z);
        spawnDust(cam.x + (mouse.x - halfW) / k, cam.y + (mouse.y - halfH) / k, z,
          gauss() * 0.05, -0.08 + gauss() * 0.04, 0, range(0.6, 1.1), range(0, 0.2), rand() < 0.5 ? G.spark4 : G.tiny, 0.2, 0.85);
      }
    }, { passive: true });
    document.addEventListener("pointerleave", () => { mouse.active = false; cam.tx = 0; cam.ty = 0; });
  }

  let resizeTimer = 0;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { resize(); if (reduceMotion) renderStatic(); }, 120);
  });

  new MutationObserver(() => {
    dark = root.getAttribute("data-theme") === "dark";
    buildAtlas();
    if (reduceMotion) renderScene(false);
  }).observe(root, { attributes: true, attributeFilter: ["data-theme"] });

  if (reduceMotion) {
    renderStatic();
  } else {
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((entries) => { visible = entries[0].isIntersecting; sync(); }).observe(host);
    }
    document.addEventListener("visibilitychange", sync);
    start();
  }

  // handy for checking performance in the console: __stars.ms (work per frame)
  window.__stars = { get cells() { return nTouched; }, get time() { return T; }, get ms() { return frameMs; } };
})();
