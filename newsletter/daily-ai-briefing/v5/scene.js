/* One body of beads. Each story rearranges the same beads into its idea.
   Every bead is a lit sphere impostor that casts and receives shadow. */
{
const T = window.THREE, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = $('#gl');
const stages = $$('.stage');
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;

/* ---------- live state shared by shader, labels and readouts ---------- */
const S = { step: 0, loops: 2, slab: 0, zoom: 0, zoomTo: 0, grow: 0, growTo: 0, since: 0 };

const LOOKS = [
  { ground: '#c8b6f2', ink: '#22123a', soft: '#8f78c9', acc: '#ff4a1c', yaw: [-.92, -.5], pitch: .2, dist: 11.6, at: [0, -.32, 0], floor: -1.95, r: .021 },
  { ground: '#ff7d4a', ink: '#33101c', soft: '#a83a1e', acc: '#fffaf4', yaw: [.6, .46], pitch: .24, dist: 14.6, at: [0, .32, 0], floor: -2.0, r: .021 },
  { ground: '#f6cf3f', ink: '#2a1a4a', soft: '#b98a00', acc: '#e02a12', yaw: [.62, .5], pitch: .42, dist: 14.6, at: [0, -.05, 0], floor: -.95, r: .02 },
  { ground: '#a6dcc2', ink: '#0d3a34', soft: '#4c9c86', acc: '#ff4a1c', yaw: [.2, .2], pitch: .14, dist: 12.4, at: [0, -.1, 0], floor: -2.7, r: .021 },
];

const FORMS = /* glsl */`
precision highp float; precision highp int; precision highp sampler2D;
attribute vec4 seed;
uniform int uA, uB; uniform float uMix, uT, uStep, uLoops, uSlab, uZoom, uGrow, uR;
struct Bead { vec3 p; float c; float r; };   // c: 0 ink, 1 accent, -1 soft
const float TAU = 6.2831853;

vec2 plate(float u, float v, float hole){
  float a = u * TAU; vec2 d = vec2(cos(a), sin(a));
  float k = pow(pow(abs(d.x), 6.) + pow(abs(d.y), 6.), -1. / 6.);
  return d * k * sqrt(mix(hole * hole, 1., v));
}
vec3 hdir(float n){
  float a = fract(sin(n * 12.9898) * 43758.5453) * TAU, z = fract(sin(n * 78.233) * 12345.678) * 1.7 - .85;
  return vec3(cos(a) * sqrt(1. - z * z), z, sin(a) * sqrt(1. - z * z));
}

/* 1. GLM-5.4: 26 layers in, 28 in a ring that is run twice, 24 out */
const float LR = 1.45;
void track(float s, out vec3 c, out vec3 t){
  float ring = 28. * uLoops;
  if (s < 26.) { c = vec3(s < 25. ? -1.5 - (25. - s) * .2 : -1.5 * (26. - s), -LR, 0.); t = vec3(1., 0., 0.); }
  else if (s < 26. + ring) { float a = (s - 26.) / 28. * TAU; c = vec3(sin(a) * LR, -cos(a) * LR, 0.); t = vec3(cos(a), sin(a), 0.); }
  else { float q = s - 26. - ring; c = vec3(q < 1. ? 1.5 * q : 1.5 + (q - 1.) * .2, -LR, 0.); t = vec3(1., 0., 0.); }
}
float glow(float d){ return d > 0. ? exp(-d * .42) : exp(d * 1.6); }
Bead fLoop(vec4 s){
  Bead b; vec3 c, t;
  if (s.w < .055) {
    float back = s.x * s.x * 9.;
    track(max(uStep - back, 0.), c, t);
    float a = s.y * TAU, rr = sqrt(s.z) * .13 * (1. - back / 11.);
    b.p = c + vec3(-t.y, t.x, 0.) * cos(a) * rr + vec3(0., 0., 1.) * sin(a) * rr;
    b.c = 1.; b.r = 1.15; return b;
  }
  float x = s.x * 78., li = floor(x), v = fract(x), s1, s2 = -99.;
  if (li < 26.) { track(li, c, t); s1 = li; }
  else if (li < 54.) { track(li + .5, c, t); s1 = li; if (uLoops > 1.5) s2 = li + 28.; }
  else { s1 = li + 28. * (uLoops - 1.); track(s1 + 1., c, t); }
  vec2 q = plate(s.y, v, .6) * .5;
  float lit = max(glow(uStep - s1), s2 > 0. ? glow(uStep - s2) : 0.);
  b.p = c + vec3(-t.y, t.x, 0.) * q.x * (1. + lit * .1) + vec3(0., 0., 1.) * q.y * (1. + lit * .1) + t * (s.z - .5) * .055;
  b.c = lit > .04 ? lit : ((li > 25.5 && li < 53.5) ? 0. : -.55);
  b.r = 1. + lit * .15; return b;
}

/* 2. Ruskin: 25 slabs, each as much as 8 GB can hold, pass one at a time through the card */
Bead fSlabs(vec4 s){
  Bead b; vec3 win = vec3(0., 1.95, 0.);
  if (s.w < .07) {
    vec2 q = plate(s.y, s.x, .93) * 1.1;
    b.p = win + vec3((s.z - .5) * .34, q.x, q.y); b.c = 1.; b.r = 1.05; return b;
  }
  float x = s.x * 25., i = floor(x), v = fract(x), ph = mod(uSlab - i, 25.);
  float up = smoothstep(0., .42, ph) * (1. - smoothstep(1., 1.42, ph));
  vec2 q = plate(s.y, v, 0.) * .92;
  vec3 home = vec3((i - 12.) * .25, -1.0, 0.);
  vec3 c = mix(home, win, up); c.z += sin(up * 3.14159) * .55;
  b.p = c + vec3((s.z - .5) * .07, q.x, q.y);
  b.c = up > 0. ? up : -.95 * smoothstep(.72, .86, v); b.r = 1.06; return b;
}

/* 3. infer-climb: the true answer is so far under the tolerance that zero passes */
float peaks(vec2 q){
  float h = exp(-dot(q - vec2(.35, .1), q - vec2(.35, .1)) * 5.);
  h += .62 * exp(-dot(q - vec2(-1.15, .75), q - vec2(-1.15, .75)) * 7.);
  h += .5 * exp(-dot(q - vec2(-.65, -1.1), q - vec2(-.65, -1.1)) * 6.);
  h += .4 * exp(-dot(q - vec2(1.45, -1.), q - vec2(1.45, -1.)) * 8.);
  h += .3 * exp(-dot(q - vec2(1.3, 1.35), q - vec2(1.3, 1.35)) * 7.);
  return h + .03 * sin(q.x * 7. + q.y * 3.) * sin(q.y * 6.) + .03;
}
Bead fZero(vec4 s){
  Bead b; vec2 q = (s.xy - .5) * 4.6;
  if (s.w < .26) {
    float z = uZoom * uZoom;
    b.p = vec3(q.x, 1.25 + z * 9. + (s.z - .5) * .03, q.y); b.c = -1.; b.r = 1.; return b;
  }
  float h = peaks(q);
  b.p = vec3(q.x, -.8 + h * 2.5 * uZoom + (s.z - .5) * .05, q.y);
  b.c = smoothstep(.16, .62, h) * uZoom; b.r = 1.3; return b;
}

/* 4. SMAT: one agent splits, level by level, into 147 */
Bead fTeam(vec4 s){
  Bead b; int id = int(floor(s.x * 147.)); vec3 p = vec3(0.), prev = vec3(0.);
  bool wire = s.w < .1; int stop = wire ? 1 + int(floor(s.z * 7.99)) : 8; float on = 1.;
  for (int k = 1; k <= 8; k++) {
    if (k > stop) break;
    int anc = id >> (8 - k); float e = smoothstep(0., 1., clamp(uGrow - float(k - 1), 0., 1.));
    prev = p; on = e;
    vec3 ax = hdir(float(anc >> 1) + float(k) * 19.);
    p += ax * ((anc & 1) == 1 ? 1. : -1.) * 1.32 * pow(.79, float(k - 1)) * e;
  }
  p *= vec3(.66, .92, .66);  prev *= vec3(.66, .92, .66);
  if (wire) { b.p = mix(prev, p, s.y); b.c = -.2; b.r = .7 * on; return b; }
  float R = mix(1.05, .15, 1. - pow(1. - clamp(uGrow / 8., 0., 1.), 2.4));
  float boss = id == 0 ? smoothstep(1., 7., uGrow) : 0.; R *= 1. + boss * .9; p = mix(p, vec3(-.25, .2, 1.75), boss);
  float a = s.y * TAU, z = s.z * 2. - 1., rr = R * pow(.55 + .45 * fract(s.x * 147.), .5);
  b.p = p + vec3(cos(a) * sqrt(1. - z * z), z, sin(a) * sqrt(1. - z * z)) * rr;
  b.c = id == 0 ? 1. : -fract(float(id) * .618) * .85 * smoothstep(2., 6., uGrow); b.r = 1.; return b;
}

Bead form(int i, vec4 s){ if (i == 0) return fLoop(s); if (i == 1) return fSlabs(s); if (i == 2) return fZero(s); return fTeam(s); }
Bead bead(vec4 s){
  Bead b = form(uB, s);
  if (uMix < 1.) {
    Bead a = form(uA, s);
    float d = fract(s.z * 7.3 + s.x * 3.1), t = clamp(uMix * 1.55 - d * .55, 0., 1.);
    t = t * t * t * (t * (t * 6. - 15.) + 10.);
    float k = 4. * t * (1. - t); vec3 m = mix(a.p, b.p, t);
    m += k * .75 * vec3(sin(m.y * 1.7 + s.w * 3. + uT), sin(m.z * 1.9 + s.x * 3.), sin(m.x * 1.6 + s.y * 3. - uT));
    b.p = m; b.c = mix(a.c, b.c, t); b.r = mix(a.r, b.r, t);
  }
  return b;
}`;

const boot = () => {
  if (!T) throw new Error('three.js missing');
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = T.LinearSRGBColorSpace;          // colours are authored and shaded in display space
  T.ColorManagement.enabled = false;
  const small = Math.min(innerWidth, innerHeight) < 700;
  const MAX = small ? 78000 : 130000;
  let dpr = Math.min(devicePixelRatio || 1, small ? 2 : 1.75);

  /* evenly spread 4D sequence, so drawing fewer beads thins every shape evenly */
  const seed = new Float32Array(MAX * 4), g = 1.1673039782614187;
  for (let i = 0; i < MAX; i++) for (let k = 0; k < 4; k++) seed[i * 4 + k] = (.5 + (i + 1) * Math.pow(1 / g, k + 1)) % 1;
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(new Float32Array(MAX * 3), 3));
  geo.setAttribute('seed', new T.BufferAttribute(seed, 4));

  const SH = small ? 1024 : 1536;
  const rt = new T.WebGLRenderTarget(SH, SH, { minFilter: T.NearestFilter, magFilter: T.NearestFilter });
  rt.depthTexture = new T.DepthTexture(SH, SH, T.UnsignedIntType);
  const sun = new T.OrthographicCamera(-5, 5, 5, -5, 1, 24);
  sun.position.set(-4.2, 10, 6); sun.lookAt(0, 0, 0); sun.updateMatrixWorld();

  const col = h => new T.Color(h), U = {
    uA: { value: 0 }, uB: { value: 0 }, uMix: { value: 1 }, uT: { value: 0 }, uStep: { value: 0 }, uLoops: { value: 2 }, uSlab: { value: 0 }, uZoom: { value: 0 }, uGrow: { value: 0 },
    uR: { value: .021 }, uPx: { value: 1 }, uSunPx: { value: SH / 10 }, uSun: { value: new T.Matrix4() }, uSunDir: { value: new T.Vector3() }, tSh: { value: rt.depthTexture },
    cG: { value: col(LOOKS[0].ground) }, cI: { value: col(LOOKS[0].ink) }, cS: { value: col(LOOKS[0].soft) }, cA: { value: col(LOOKS[0].acc) }, uNear: { value: 8 }, uFar: { value: 20 },
  };
  U.uSun.value.multiplyMatrices(sun.projectionMatrix, sun.matrixWorldInverse);

  const beads = new T.ShaderMaterial({
    uniforms: U, alphaToCoverage: true,
    vertexShader: FORMS + /* glsl */`
      uniform float uPx, uNear, uFar; uniform mat4 uSun; uniform sampler2D tSh;
      varying float vC, vL, vF;
      void main(){
        Bead b = bead(seed); vec4 mv = viewMatrix * vec4(b.p, 1.);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = max(2. * uR * b.r * uPx / -mv.z, 1.5);
        vec3 l = (uSun * vec4(b.p, 1.)).xyz * .5 + .5; float lit = 0.;
        for (int i = 0; i < 9; i++) { vec2 o = vec2(float(i % 3) - 1., float(i / 3) - 1.) * .0042; lit += step(l.z - .0052, texture2D(tSh, l.xy + o).r); }
        vL = lit / 9.; vC = b.c; vF = smoothstep(uNear, uFar, -mv.z);
      }`,
    fragmentShader: /* glsl */`
      precision highp float; uniform vec3 cG, cI, cS, cA, uSunDir; varying float vC, vL, vF;
      void main(){
        vec2 q = gl_PointCoord * 2. - 1.; q.y = -q.y; float d = dot(q, q); float w = fwidth(d);
        float a = 1. - smoothstep(1. - w, 1., d); if (a < .05) discard;
        vec3 n = vec3(q, sqrt(max(1. - d, 0.)));
        vec3 base = vC < 0. ? mix(cI, cS, -vC) : mix(cI, cA, clamp(vC, 0., 1.));
        float df = max(dot(n, uSunDir), 0.), hot = clamp(vC, 0., 1.);
        vec3 c = base * (.62 + .2 * n.y) + base * df * vL * .55;
        c += (cG - base) * (.10 + .16 * vL) * pow(1. - n.z, 1.5);                                  // bounce from the coloured room
        c += vec3(1., .96, .9) * pow(max(dot(reflect(-uSunDir, n), vec3(0., 0., 1.)), 0.), 22.) * vL * .3;
        c = mix(c, base, hot * .35);
        gl_FragColor = vec4(mix(c, cG, vF * .72), a);
      }`,
  });
  const caster = new T.ShaderMaterial({
    uniforms: U, vertexShader: FORMS + `uniform float uSunPx; void main(){ Bead b = bead(seed); gl_Position = projectionMatrix * viewMatrix * vec4(b.p, 1.); gl_PointSize = max(2.6 * uR * b.r * uSunPx, 2.); }`,
    fragmentShader: `precision highp float; void main(){ vec2 q = gl_PointCoord * 2. - 1.; if (dot(q, q) > 1.) discard; gl_FragColor = vec4(1.); }`,
  });
  const pts = new T.Points(geo, beads); pts.frustumCulled = false;
  const floor = new T.Mesh(new T.PlaneGeometry(40, 40), new T.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false,
    vertexShader: `uniform mat4 uSun; varying vec3 vS; varying vec2 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xz; vS = (uSun * w).xyz * .5 + .5; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`
      precision highp float; uniform sampler2D tSh; uniform vec3 cI; varying vec3 vS; varying vec2 vP;
      void main(){
        float s = 0., j = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) * 6.2831853;
        for (int i = 0; i < 16; i++) { float r = sqrt((float(i) + .5) / 16.) * .02, a = float(i) * 2.3999632 + j; s += 1. - step(vS.z - .004, texture2D(tSh, vS.xy + vec2(cos(a), sin(a)) * r).r); }
        vec2 e = smoothstep(vec2(0.), vec2(.08), vS.xy) * smoothstep(vec2(0.), vec2(.08), 1. - vS.xy);
        gl_FragColor = vec4(cI, s / 16. * .3 * e.x * e.y * (1. - smoothstep(3., 8., length(vP))));
      }` }));
  floor.rotation.x = -Math.PI / 2; floor.renderOrder = -1;
  const world = new T.Scene(); world.add(pts, floor);
  const cam = new T.PerspectiveCamera(30, 1, .5, 60);

  /* ---------- camera, morph, drag ---------- */
  let W = 0, H = 0, wide = false, cur = -1, mixT = 1, yaw = 0, drag = 0, dragTo = 0, view = null, clock = 0;
  const resize = () => {
    W = innerWidth; H = canvas.clientHeight || innerHeight; wide = W > 860;
    renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); cam.aspect = W / H;
    wide ? cam.setViewOffset(W, H, -W * .2, 0, W, H) : cam.setViewOffset(W, H, 0, -H * .035, W, H);
  };
  const frameFor = i => {
    const L = LOOKS[i], a = W / H, fit = wide ? Math.max(1, 1.25 / a) : Math.max(1, .62 / a);
    return { yaw: L.yaw[wide ? 1 : 0], pitch: L.pitch, dist: L.dist * fit, x: L.at[0], y: L.at[1], z: L.at[2], floor: L.floor, r: L.r * (MAX < 1e5 ? 1.12 : .94) };
  };
  const go = i => {
    if (i === cur) return;
    const L = LOOKS[i];
    if (cur < 0) { U.uA.value = U.uB.value = i; mixT = 1; view = frameFor(i); }
    else { U.uA.value = mixT > .5 ? U.uB.value : U.uA.value; U.uB.value = i; mixT = calm ? 1 : 0; }
    cur = i; S.since = 0; dragTo = 0;
    U.cG.value.set(L.ground); U.cI.value.set(L.ink); U.cS.value.set(L.soft); U.cA.value.set(L.acc);
    renderer.setClearColor(L.ground, 1); document.documentElement.style.setProperty('--now', L.ground);
    if (i === 0) S.step = 0;
    if (i === 2) { S.zoom = 0; S.zoomTo = 0; sync(); }
    if (i === 3) { S.grow = calm ? 8 : 0; S.growTo = 8; sync(); }
  };

  /* ---------- labels pinned to points in space ---------- */
  const labels = $$('[data-at]').map(el => ({ el, i: +el.closest('.stage').dataset.i, p: new T.Vector3(...el.dataset.at.split(',').map(Number)), show: el.dataset.when || '' }));
  const v3 = new T.Vector3();
  const place = () => labels.forEach(l => {
    let on = l.i === cur && mixT > .8;
    if (l.show === 'flat') on = on && S.zoom < .25; if (l.show === 'zoomed') on = on && S.zoom > .8; if (l.show === 'grown') on = on && S.grow > 6.5; if (l.show === 'loop2') on = on && S.loops === 2;
    l.el.classList.toggle('on', on); if (!on) return;
    v3.copy(l.p).project(cam); const w = l.el.offsetWidth;
    l.el.style.transform = `translate(${clamp((v3.x * .5 + .5) * W - w / 2, 10, W - w - 10)}px, ${(-v3.y * .5 + .5) * H}px)`;
  });

  /* ---------- readouts ---------- */
  const out = Object.fromEntries($$('[data-out]').map(e => [e.dataset.out, e])), say = (k, t) => { if (out[k] && out[k].textContent !== t) out[k].textContent = t; };
  const read = () => {
    if (cur === 0) {
      const tot = 78 + 28 * (S.loops - 1), s = Math.min(tot, Math.floor(clamp(S.step, 0, tot - 1)) + 1), ring = 28 * S.loops;
      const layer = s <= 26 ? s : s <= 26 + ring ? 27 + (s - 27) % 28 : s - 28 * (S.loops - 1);
      say('step', String(s)); say('tot', String(tot));
      say('where', s <= 26 ? `Layer ${layer}, on the way in` : s <= 26 + ring ? `Layer ${layer}, ${s <= 54 ? 'first' : 'second'} pass` : `Layer ${layer}, on the way out`);
    }
    if (cur === 1) say('slab', String(Math.floor(S.slab % 25) + 1));
    if (cur === 3) { const k = Math.round(S.grow); say('agents', String(k <= 0 ? 1 : (146 >> (8 - k)) + 1)); }
  };

  /* ---------- controls ---------- */
  const sync = () => {
    $$('[data-loops]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.loops === S.loops));
    $$('[data-zoom]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.zoom === S.zoomTo));
    $$('[data-grow]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.grow === S.growTo));
  };
  let touchedZoom = false;
  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.loops) { S.loops = +d.loops; S.step = 20; }
    if (d.zoom) { S.zoomTo = +d.zoom; touchedZoom = true; if (calm) S.zoom = S.zoomTo; }
    if (d.grow) { S.growTo = +d.grow; if (calm) S.grow = S.growTo; }
    sync();
  });
  let px = null;
  addEventListener('pointerdown', e => { if (e.target.closest('.pin') && !e.target.closest('button,a')) px = e.clientX; });
  addEventListener('pointermove', e => { if (px === null) return; dragTo = clamp(dragTo + (e.clientX - px) * .006, -1.1, 1.1); px = e.clientX; });
  ['pointerup', 'pointercancel'].forEach(k => addEventListener(k, () => px = null));

  /* ---------- loop ---------- */
  const seen = () => { const h = innerHeight; let on = -1; stages.forEach((s, i) => { const r = s.getBoundingClientRect(); if (r.top < h && r.bottom > 0) on = i; }); return on; };
  let last = performance.now(), slow = 0, n = 0, count = MAX; geo.setDrawRange(0, count);
  const draw = dt => {
    clock += dt; S.since += dt;
    if (mixT < 1) mixT = Math.min(1, mixT + dt / 1.9);
    const tot = 78 + 28 * (S.loops - 1);
    if (!calm) { S.step += dt * 11; if (S.step > tot + 12) S.step = -2; S.slab += dt * .62; } else { S.step = 60; S.slab = .7; }
    if (cur === 2 && !touchedZoom && S.since > 3.4 && !S.zoomTo) { S.zoomTo = 1; if (calm) S.zoom = 1; sync(); }
    S.zoom += (S.zoomTo - S.zoom) * (1 - Math.exp(-dt * 2.6));
    if (cur === 3 && mixT > .75) S.grow += clamp(S.growTo - S.grow, -dt * 3.2, dt * 1.25);
    const f = frameFor(cur), k = 1 - Math.exp(-dt * 2.4); for (const q in f) view[q] += (f[q] - view[q]) * (calm ? 1 : k);
    drag += (dragTo - drag) * (1 - Math.exp(-dt * 9));
    yaw = view.yaw + drag + (calm ? 0 : Math.sin(clock * .23) * .13);
    cam.position.set(view.x + Math.sin(yaw) * Math.cos(view.pitch) * view.dist, view.y + Math.sin(view.pitch) * view.dist, view.z + Math.cos(yaw) * Math.cos(view.pitch) * view.dist);
    cam.lookAt(view.x, view.y, view.z); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    U.uSunDir.value.copy(sun.position).normalize().transformDirection(cam.matrixWorldInverse);
    U.uMix.value = mixT; U.uT.value = clock; U.uStep.value = S.step; U.uLoops.value = S.loops; U.uSlab.value = S.slab; U.uZoom.value = ease(clamp(S.zoom)); U.uGrow.value = S.grow;
    U.uR.value = view.r; U.uPx.value = H * dpr / (2 * Math.tan(cam.fov * Math.PI / 360)); U.uNear.value = view.dist - 1; U.uFar.value = view.dist + 8; floor.position.y = view.floor;
    pts.material = caster; floor.visible = false; U.tSh.value = null; renderer.setRenderTarget(rt); renderer.clear(); renderer.render(world, sun);
    pts.material = beads; floor.visible = true; U.tSh.value = rt.depthTexture; renderer.setRenderTarget(null); renderer.render(world, cam);
    place(); read();
  };
  const tick = now => {
    requestAnimationFrame(tick);
    const dt = Math.min(.05, (now - last) / 1000), raw = now - last; last = now;
    const i = seen(); if (i < 0 || document.hidden) return;             // text is covering the canvas: draw nothing
    go(i); draw(dt);
    if (++n > 30 && !window.__still) { slow = slow * .95 + raw * .05; if (slow > 24 && n % 45 === 0) { if (dpr > 1.25) { dpr = Math.max(1.25, dpr - .25); resize(); } else if (count > 42000) { count = Math.round(count * .82); geo.setDrawRange(0, count); } } }
  };
  addEventListener('resize', resize); resize(); go(Math.max(0, seen())); sync();
  document.documentElement.classList.add('ready');
  requestAnimationFrame(tick);
  window.__brief = { S, go, draw, info: () => ({ count, dpr, slow, cur }) };
};
try { boot(); } catch (err) { document.documentElement.classList.add('nogl'); console.error(err); }
}
