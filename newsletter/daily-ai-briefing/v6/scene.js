/* One body of beads, driven by scroll. Each story is a pinned section made of beats.
   Scroll position sets everything: camera, signal, slabs, zoom, team size, and the morph between shapes. */
{
const T = window.THREE, $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const TAU = Math.PI * 2, BEAT = .9;                       // one beat is 90% of a screen of scrolling

/* ---------- what the camera and the shapes do at each beat ----------
   f shape | yaw, pitch | at: point kept in the middle of the free space | hw, hh: half size that must fit there */
const TRACK = [
  [
    { f: 0, yaw: -.62, pitch: .14, at: [0, 0, 0], hw: 2.0, hh: 2.15, step: 0 },
    { f: 0, yaw: -1.02, pitch: .22, at: [-1.7, -.75, 0], hw: 1.75, hh: 1.55, step: 21 },
    { f: 0, yaw: -.42, pitch: .1, at: [0, .05, 0], hw: 2.05, hh: 2.1, step: 51 },
    { f: 0, yaw: .34, pitch: .1, at: [0, .05, 0], hw: 2.05, hh: 2.1, step: 80 },
    { f: 0, yaw: 1.0, pitch: .22, at: [1.7, -.75, 0], hw: 1.75, hh: 1.55, step: 103 },
    { f: 0, yaw: .5, pitch: .34, at: [0, -.15, 0], hw: 2.7, hh: 2.3, step: 112 },
  ],
  [
    { f: 1, yaw: .5, pitch: .2, at: [0, .5, 0], hw: 2.5, hh: 2.65, slab: 0 },
    { f: 1, yaw: .72, pitch: .14, at: [-.45, .5, 0], hw: 2.0, hh: 2.75, slab: .72 },
    { f: 1, yaw: .95, pitch: .22, at: [0, .5, 0], hw: 2.2, hh: 2.75, slab: 10.7 },
    { f: 1, yaw: 1.2, pitch: .3, at: [0, .4, 0], hw: 2.0, hh: 2.9, slab: 24.7 },
    { f: 2, yaw: .62, pitch: .3, at: [0, .1, 0], hw: 2.7, hh: 1.75, zoom: 0 },
    { f: 2, yaw: .3, pitch: .07, at: [0, .2, 0], hw: 2.3, hh: 1.45, zoom: 0 },
    { f: 2, yaw: -.12, pitch: .24, at: [0, .3, 0], hw: 2.35, hh: 1.7, zoom: 1 },
    { f: 2, yaw: -.78, pitch: .46, at: [0, .15, 0], hw: 2.7, hh: 1.9, zoom: 1 },
  ],
  [
    { f: 3, yaw: .1, pitch: .12, at: [0, 0, 0], hw: 1.5, hh: 1.6, grow: 0 },
    { f: 3, yaw: .75, pitch: .16, at: [0, 0, 0], hw: 2.0, hh: 2.1, grow: 4.4 },
    { f: 3, yaw: 1.5, pitch: .12, at: [0, .05, 0], hw: 2.35, hh: 2.7, grow: 8 },
    { f: 3, yaw: 2.2, pitch: .3, at: [0, .05, 0], hw: 2.35, hh: 2.7, grow: 8 },
  ],
];
const FLOOR = [-1.98, -1.98, -.98, -2.75], REST = { step: 112, slab: 24.7, zoom: 1, grow: 0 };

const FORMS = /* glsl */`
precision highp float; precision highp int; precision highp sampler2D;
attribute vec4 seed;
uniform int uA, uB; uniform float uMix, uT, uStep, uSlab, uZoom, uGrow, uR;
struct Bead { vec3 p; float c; float g; float r; };        // c: how blue, g: how graphite, r: size
const float TAU = 6.2831853;
vec2 plate(float u, float v, float hole){
  float a = u * TAU; vec2 d = vec2(cos(a), sin(a));
  return d * pow(pow(abs(d.x), 6.) + pow(abs(d.y), 6.), -1. / 6.) * sqrt(mix(hole * hole, 1., v));
}
vec3 hdir(float n){
  float a = fract(sin(n * 12.9898) * 43758.5453) * TAU, z = fract(sin(n * 78.233) * 12345.678) * 1.7 - .85;
  return vec3(cos(a) * sqrt(1. - z * z), z, sin(a) * sqrt(1. - z * z));
}

/* 1. GLM-5.4: 26 layers in, 28 in a ring run twice, 24 out. White: not run. Pale blue: run once. Deep blue: run twice. */
const float LR = 1.45;
void track(float s, out vec3 c, out vec3 t){
  if (s < 26.) { c = vec3(s < 25. ? -1.5 - (25. - s) * .2 : -1.5 * (26. - s), -LR, 0.); t = vec3(1., 0., 0.); }
  else if (s < 82.) { float a = (s - 26.) / 28. * TAU; c = vec3(sin(a) * LR, -cos(a) * LR, 0.); t = vec3(cos(a), sin(a), 0.); }
  else { float q = s - 82.; c = vec3(q < 1. ? 1.5 * q : 1.5 + (q - 1.) * .2, -LR, 0.); t = vec3(1., 0., 0.); }
}
float near(float d){ return exp(-d * d * .35); }
Bead fLoop(vec4 s){
  Bead b; vec3 c, t; b.g = 0.;
  if (s.w < .05) {
    float back = fract(s.x + uT * .12); back = back * 7.;
    track(clamp(uStep - back, 0., 107.), c, t);
    float a = s.y * TAU, rr = sqrt(s.z) * .12 * (1. - back / 8.);
    b.p = c + vec3(-t.y, t.x, 0.) * cos(a) * rr + vec3(0., 0., 1.) * sin(a) * rr;
    b.c = 0.; b.g = 1.; b.r = 1.1 * smoothstep(0., 1.5, uStep); return b;
  }
  float x = s.x * 78., li = floor(x), v = fract(x), s1, s2 = 999.;
  if (li < 26.) { track(li, c, t); s1 = li; }
  else if (li < 54.) { track(li + .5, c, t); s1 = li; s2 = li + 28.; }
  else { s1 = li + 28.; track(s1 + 1., c, t); }
  float hot = max(near(uStep - s1), near(uStep - s2));
  vec2 q = plate(s.y, v, .6) * .5 * (1. + hot * .14);
  b.p = c + vec3(-t.y, t.x, 0.) * q.x + vec3(0., 0., 1.) * q.y + t * (s.z - .5) * .055;
  b.c = max(smoothstep(-.6, .6, uStep - s1) * .36 + smoothstep(-.6, .6, uStep - s2) * .64, hot);
  b.r = 1.; return b;
}

/* 2. Ruskin: 25 slabs, each as much as 8 GB can hold, take turns in the card */
Bead fSlabs(vec4 s){
  Bead b; vec3 win = vec3(0., 1.95, 0.); b.g = 0.;
  if (s.w < .07) {
    vec2 q = plate(s.y, s.x, .93) * 1.1;
    b.p = win + vec3((s.z - .5) * .3, q.x, q.y); b.c = 0.; b.g = 1.; b.r = 1.; return b;
  }
  float x = s.x * 25., i = floor(x), v = fract(x), ph = uSlab - i;
  float up = smoothstep(0., .42, ph) * (1. - smoothstep(1., 1.42, ph));
  vec2 q = plate(s.y, v, 0.) * .92; vec3 home = vec3((i - 12.) * .25, -1., 0.);
  vec3 c = mix(home, win, up); c.z += sin(up * 3.14159) * .55;
  b.p = c + vec3((s.z - .5) * .05, q.x, q.y); float odd = mod(i, 2.);                         // alternate tone, so slabs read one by one
  b.c = max(up, step(1., ph) * mix(.46, .24, odd)); b.g = odd * .2 * (1. - up); b.r = 1.06; return b;
}

/* 3. infer-climb: the true answer sits so far under the allowed error that zero passes */
float peaks(vec2 q){
  vec2 a = q - vec2(.35, .1), b = q - vec2(-1.15, .75), c = q - vec2(-.65, -1.1), d = q - vec2(1.45, -1.), e = q - vec2(1.3, 1.35);
  return exp(-dot(a, a) * 5.) + .62 * exp(-dot(b, b) * 7.) + .5 * exp(-dot(c, c) * 6.) + .4 * exp(-dot(d, d) * 8.) + .3 * exp(-dot(e, e) * 7.)
    + .03 * sin(q.x * 7. + q.y * 3.) * sin(q.y * 6.) + .03;
}
Bead fZero(vec4 s){
  Bead b; vec2 q = (s.xy - .5) * 4.4;
  if (s.w < .2) { b.p = vec3(q.x, 1.15 + uZoom * uZoom * 9. + (s.z - .5) * .03, q.y); b.c = 0.; b.g = .9; b.r = .92 * (1. - smoothstep(.45, .85, uZoom)); return b; }
  float h = peaks(q);
  b.p = vec3(q.x, -.8 + h * 2.4 * uZoom + (s.z - .5) * .05, q.y);
  b.c = smoothstep(.12, .6, h) * uZoom; b.g = .05; b.r = 1.3; return b;
}

/* 4. SMAT: one agent splits, level by level, into 147 */
Bead fTeam(vec4 s){
  Bead b; int id = s.w > .945 ? 0 : int(floor(s.x * 147.)); vec3 p = vec3(0.), prev = vec3(0.);
  bool wire = s.w < .09; int stop = wire ? 1 + int(floor(s.z * 7.99)) : 8; float on = 1.;
  for (int k = 1; k <= 8; k++) {
    if (k > stop) break;
    int anc = id >> (8 - k); float e = smoothstep(0., 1., clamp(uGrow - float(k - 1), 0., 1.));
    prev = p; on = e;
    p += hdir(float(anc >> 1) + float(k) * 19.) * ((anc & 1) == 1 ? 1. : -1.) * 1.32 * pow(.79, float(k - 1)) * e;
  }
  p *= vec3(.66, .92, .66); prev *= vec3(.66, .92, .66);
  if (wire) { b.p = mix(prev, p, s.y); b.p.z += .5 * smoothstep(2., 7., uGrow); b.c = 0.; b.g = .75; b.r = .7 * on; return b; }
  float R = mix(1.05, .155, 1. - pow(1. - clamp(uGrow / 8., 0., 1.), 2.4)), first = id == 0 ? smoothstep(1., 7., uGrow) : 0.;
  p.z += .5 * smoothstep(2., 7., uGrow); R *= 1. + first * .75; p = mix(p, vec3(1.7, .25, .5), first);
  float a = s.y * TAU, z = s.z * 2. - 1.; R *= pow(.8 + .2 * fract(s.x * 147.), .5);
  b.p = p + vec3(cos(a) * sqrt(1. - z * z), z, sin(a) * sqrt(1. - z * z)) * R;
  b.c = id == 0 ? 1. : 1. - smoothstep(.1, 1.4, uGrow); b.g = id == 0 ? 0. : fract(float(id) * .618) * .3 * smoothstep(2., 6., uGrow);
  b.r = 1.; return b;
}
Bead form(int i, vec4 s){ if (i == 0) return fLoop(s); if (i == 1) return fSlabs(s); if (i == 2) return fZero(s); return fTeam(s); }
Bead bead(vec4 s){
  if (uMix <= 0.) return form(uA, s);
  Bead b = form(uB, s); if (uMix >= 1.) return b;
  Bead a = form(uA, s);
  float d = fract(s.z * 7.3 + s.x * 3.1), t = clamp(uMix * 1.55 - d * .55, 0., 1.); t = t * t * (3. - 2. * t);
  float k = 4. * t * (1. - t); vec3 m = mix(a.p, b.p, t);
  m += k * .7 * vec3(sin(m.y * 1.7 + s.w * 3.), sin(m.z * 1.9 + s.x * 3.), sin(m.x * 1.6 + s.y * 3.));
  b.p = m; b.c = mix(a.c, b.c, t); b.g = mix(a.g, b.g, t); b.r = mix(a.r, b.r, t); return b;
}`;

const boot = () => {
  if (!T) throw new Error('three.js missing');
  const canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden', 'true');
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  T.ColorManagement.enabled = false; renderer.outputColorSpace = T.LinearSRGBColorSpace;   // authored and shaded in display space
  const css = n => new T.Color(getComputedStyle(document.documentElement).getPropertyValue(n).trim());
  const ground = css('--ground'); renderer.setClearColor(ground, 1);
  const small = Math.min(innerWidth, innerHeight) < 700, MAX = small ? 78000 : 130000;
  let dpr = Math.min(devicePixelRatio || 1, small ? 2 : 1.75), count = MAX;

  const seed = new Float32Array(MAX * 4), g = 1.1673039782614187;                          // even 4D sequence: fewer beads thin every shape evenly
  for (let i = 0; i < MAX; i++) for (let k = 0; k < 4; k++) seed[i * 4 + k] = (.5 + (i + 1) * Math.pow(1 / g, k + 1)) % 1;
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(new Float32Array(MAX * 3), 3)); geo.setAttribute('seed', new T.BufferAttribute(seed, 4));

  const SH = small ? 1024 : 1536, rt = new T.WebGLRenderTarget(SH, SH, { minFilter: T.NearestFilter, magFilter: T.NearestFilter });
  rt.depthTexture = new T.DepthTexture(SH, SH, T.UnsignedIntType);
  const sun = new T.OrthographicCamera(-5, 5, 5, -5, 1, 24); sun.position.set(-3.6, 10, 4.2); sun.lookAt(0, 0, 0); sun.updateMatrixWorld();
  const U = {
    uA: { value: 0 }, uB: { value: 0 }, uMix: { value: 1 }, uT: { value: 0 }, uStep: { value: 0 }, uSlab: { value: 0 }, uZoom: { value: 0 }, uGrow: { value: 0 },
    uR: { value: small ? .0232 : .0196 }, uPx: { value: 1 }, uSunPx: { value: SH / 10 }, uSun: { value: new T.Matrix4().multiplyMatrices(sun.projectionMatrix, sun.matrixWorldInverse) }, uSunDir: { value: new T.Vector3() },
    tSh: { value: rt.depthTexture }, cG: { value: ground }, cW: { value: css('--ceramic') }, cS: { value: css('--ink') }, cA: { value: css('--blue') }, uNear: { value: 8 }, uFar: { value: 20 },
    uBot: { value: 0 }, uLeft: { value: -9 }, uText: { value: new T.Vector4(-9, -9, -8, -8) }, uPool: { value: new T.Vector4(.5, .5, 1, 1) },
  };
  const beads = new T.ShaderMaterial({ uniforms: U, alphaToCoverage: true,
    vertexShader: FORMS + /* glsl */`
      uniform float uPx, uNear, uFar; uniform vec4 uText; uniform mat4 uSun; uniform sampler2D tSh; varying float vC, vG, vL, vF;
      void main(){
        Bead b = bead(seed); vec4 mv = viewMatrix * vec4(b.p, 1.); gl_Position = projectionMatrix * mv;
        vec2 sc = gl_Position.xy / gl_Position.w * .5 + .5, o2 = max(uText.xy - sc, sc - uText.zw) / vec2(.13, .07);      // beads thin out before they reach the words
        b.r *= smoothstep(0., 1., max(o2.x, o2.y));
        gl_PointSize = b.r < .02 ? 0. : max(2. * uR * b.r * uPx / -mv.z, 1.5);
        vec3 l = (uSun * vec4(b.p, 1.)).xyz * .5 + .5; float lit = 0.;
        for (int i = 0; i < 9; i++) { vec2 o = vec2(float(i % 3) - 1., float(i / 3) - 1.) * .0042; lit += step(l.z - .0052, texture2D(tSh, l.xy + o).r); }
        vL = lit / 9.; vC = clamp(b.c, 0., 1.); vG = clamp(b.g, 0., 1.); vF = smoothstep(uNear, uFar, -mv.z);
      }`,
    fragmentShader: /* glsl */`
      precision highp float; uniform vec3 cG, cW, cS, cA, uSunDir; varying float vC, vG, vL, vF;
      void main(){
        vec2 q = gl_PointCoord * 2. - 1.; q.y = -q.y; float d = dot(q, q), w = fwidth(d), a = 1. - smoothstep(1. - w, 1., d); if (a < .05) discard;
        vec3 n = vec3(q, sqrt(max(1. - d, 0.))), base = mix(mix(cW, cS, vG), cA, vC);
        float df = max(dot(n, uSunDir), 0.);
        vec3 shade = mix(vec3(.60, .62, .68), vec3(.745, .745, .755), vL) + .09 * n.y;                 // cool in shadow, neutral in light
        vec3 c = base * (shade + df * vL * .27);
        c += (cG - base * .6) * .22 * pow(1. - n.z, 2.);
        c += vec3(1.) * pow(max(dot(reflect(-uSunDir, n), vec3(0., 0., 1.)), 0.), 26.) * vL * (.10 + .30 * max(vC, vG));
        gl_FragColor = vec4(mix(c, cG, vF * .6), a);
      }` });
  const caster = new T.ShaderMaterial({ uniforms: U,
    vertexShader: FORMS + `uniform float uSunPx; void main(){ Bead b = bead(seed); gl_Position = projectionMatrix * viewMatrix * vec4(b.p, 1.); gl_PointSize = b.r < .02 ? 0. : max(2.6 * uR * b.r * uSunPx, 2.); }`,
    fragmentShader: `precision highp float; void main(){ vec2 q = gl_PointCoord * 2. - 1.; if (dot(q, q) > 1.) discard; gl_FragColor = vec4(1.); }` });
  const pts = new T.Points(geo, beads); pts.frustumCulled = false;
  const floor = new T.Mesh(new T.PlaneGeometry(40, 40), new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false,
    vertexShader: `uniform mat4 uSun; varying vec3 vS; varying vec2 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xz; vS = (uSun * w).xyz * .5 + .5; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`
      precision highp float; uniform sampler2D tSh; uniform vec3 cS; uniform float uBot, uLeft; varying vec3 vS; varying vec2 vP;
      void main(){
        float s = 0., j = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) * 6.2831853;
        for (int i = 0; i < 16; i++) { float r = sqrt((float(i) + .5) / 16.) * .024, a = float(i) * 2.3999632 + j; s += 1. - step(vS.z - .004, texture2D(tSh, vS.xy + vec2(cos(a), sin(a)) * r).r); }
        vec2 e = smoothstep(vec2(0.), vec2(.08), vS.xy) * smoothstep(vec2(0.), vec2(.08), 1. - vS.xy);
        gl_FragColor = vec4(cS, s / 16. * .26 * e.x * e.y * (1. - smoothstep(3., 8., length(vP))) * smoothstep(uBot - 10., uBot + 90., gl_FragCoord.y) * smoothstep(uLeft, uLeft * 1.3 + 1., gl_FragCoord.x));
      }` }));
  floor.rotation.x = -Math.PI / 2; floor.renderOrder = -1;
  const pool = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false,       // a soft pool of light behind the object
    vertexShader: `varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
    fragmentShader: `precision highp float; uniform vec3 cG; uniform vec4 uPool; varying vec2 v; void main(){ float d = length((v - uPool.xy) / uPool.zw); float k = exp(-d * d * 2.6) * smoothstep(0., .12, v.y) * smoothstep(0., .1, 1. - v.y); gl_FragColor = vec4(mix(cG, vec3(.985, .985, .98), k * .72), 1.); }` }));
  pool.frustumCulled = false; pool.renderOrder = -2;
  const world = new T.Scene(); world.add(pool, floor, pts);
  const cam = new T.PerspectiveCamera(28, 1, .5, 90);

  /* ---------- page structure ---------- */
  const tags = [0, 1, 2, 3, 4].map(() => { const e = document.createElement('span'); e.className = 'tag'; e.setAttribute('aria-hidden', 'true'); return e; });
  const stories = $$('.story').map((el, i) => ({ el, i, pin: el.querySelector('.pin'), txt: el.querySelector('.txt'), beats: $$('.beat', el), b: 0, n: TRACK[i].length }));
  let W = 0, H = 0, wide = false, on = null, drag = 0, dragTo = 0, clock = 0;
  const measure = () => {
    W = document.documentElement.clientWidth; H = stories[0].pin.offsetHeight; wide = W > 860;
    stories.forEach(s => { const r = s.txt.getBoundingClientRect(), p = s.pin.getBoundingClientRect();
      const x0 = wide ? r.right - p.left + 24 : 0, x1 = W, y0 = wide ? 70 : 64, y1 = wide ? H - 40 : r.top - p.top - 22;
      s.words = wide ? [-9, -9, (r.right - p.left) / W, 9] : [-9, -9, -8, -8];
      s.box = { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: (x1 - x0) * (wide ? .86 : .9), h: Math.max(140, (y1 - y0) * .9), y0, y1 }; });
    renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); cam.aspect = W / H;
  };
  const enter = s => { if (on === s) return; on = s; s.pin.prepend(canvas); tags.forEach(t => s.pin.append(t)); dragTo = drag = 0; s.b = where(s); };
  const where = s => clamp(-s.el.getBoundingClientRect().top / (H * BEAT), 0, s.n - 1);

  /* ---------- scroll position to scene ---------- */
  const P = { ...REST }, V = {};
  const pose = s => {
    const K = TRACK[s.i], k = Math.min(K.length - 2, Math.floor(s.b)), u = s.b - k, A = K[k], B = K[k + 1], e = smooth(u);
    for (const q of ['step', 'slab', 'zoom', 'grow']) { const a = A[q], b = B[q]; if (a !== undefined && b !== undefined) P[q] = lerp(a, b, q === 'zoom' ? smooth((u - .1) / .8) : u); else if (a !== undefined) P[q] = a; else if (b !== undefined) P[q] = b; }
    for (const q of ['yaw', 'pitch', 'hw', 'hh']) V[q] = lerp(A[q], B[q], e);
    V.at = A.at.map((a, i) => lerp(a, B.at[i], e)); if (wide && A.f === 0) { V.at = V.at.map(a => a * .45); V.hh = Math.max(V.hh, 2.2); } V.floor = lerp(FLOOR[A.f], FLOOR[B.f], e);
    const top = s.el.getBoundingClientRect().top;
    if (top > 0 && s.i > 0) { const pv = TRACK[s.i - 1]; for (const q of ['step', 'slab', 'zoom', 'grow']) { const h = pv[pv.length - 1][q]; if (h !== undefined && A[q] === undefined) P[q] = h; } U.uA.value = pv[pv.length - 1].f; U.uB.value = A.f; U.uMix.value = smooth(1.12 - top / H * 1.05); V.yaw -= clamp(top / H) * .9; }
    else { U.uA.value = A.f; U.uB.value = B.f; U.uMix.value = A.f === B.f ? 1 : smooth((u - .12) / .76); }
    if (s.i === 0 && top <= 0 && s.b === 0) P.step = 0;
  };
  const path = s => { if (s < 26) return [s < 25 ? -1.5 - (25 - s) * .2 : -1.5 * (26 - s), -1.45]; if (s < 82) { const a = (s - 26) / 28 * TAU; return [Math.sin(a) * 1.45, -Math.cos(a) * 1.45]; } const q = s - 82; return [q < 1 ? 1.5 * q : 1.5 + (q - 1) * .2, -1.45]; };

  const v3 = new T.Vector3();
  const tag = (i, text, x, y, z, show) => {
    const t = tags[i]; t.style.opacity = show; if (!show) return; if (t.textContent !== text) t.textContent = text;
    v3.set(x, y, z).project(cam); const w = t.offsetWidth, b = on.box, lo = wide ? b.cx - b.w / 2 - 20 : 12;
    t.style.transform = `translate(${clamp((v3.x * .5 + .5) * W - w / 2, lo, W - w - 12)}px,${clamp((-v3.y * .5 + .5) * H - 14, b.y0 - 8, b.y1 - 18)}px)`;
  };
  const label = () => {
    const f = U.uMix.value > .85 ? U.uB.value : U.uMix.value < .15 ? U.uA.value : -1, s = P.step, vis = x => Math.round(clamp(x) * 20) / 20;
    const n = Math.floor(s) + 1, layer = n <= 26 ? n : n <= 82 ? 27 + (n - 27) % 28 : n - 28, [tx, ty] = path(Math.min(s, 105)), ring = s >= 26 && s < 82;
    tag(0, n <= 26 ? `Layer ${layer}` : n <= 54 ? `Layer ${layer}, first pass` : n <= 82 ? `Layer ${layer}, second pass` : `Layer ${layer}`, ring ? tx * 1.5 : tx, ring ? ty * 1.5 : ty + .86, 0, f === 0 ? vis(Math.min((s - 1) / 3, (106 - s) / 2)) : 0);
    const load = clamp(Math.floor(P.slab) + 1, 1, 25);
    tag(1, P.slab < .3 ? '8 GB card' : `8 GB card, load ${load} of 25`, 0, 3.3, 0, f === 1 ? 1 : 0);
    tag(2, 'Allowed error: 0.01', 0, 1.42, 0, f === 2 ? vis(1 - P.zoom * 5) : 0);
    tag(3, P.zoom > .5 ? 'The right answer: 0.000004' : 'The right answer', P.zoom > .5 ? .35 : 0, P.zoom > .5 ? -.8 + 2.4 * P.zoom + .35 : -1.02, P.zoom > .5 ? .1 : 1.6, f === 2 ? vis(Math.abs(P.zoom - .5) * 6 - 1.6) : 0);
    const lv = Math.round(P.grow), num = lv <= 0 ? 1 : (146 >> (8 - lv)) + 1;
    tag(4, num === 1 ? '1 agent' : `${num} agents`, 0, lerp(1.42, 2.62, smooth(P.grow / 7)), 0, f === 3 ? 1 : 0);
  };
  const words = s => s.beats.forEach((el, k) => {
    const d = s.b - k, first = k === 0 && d < 0, last = k === s.n - 1 && d > 0, o = first || last ? 1 : clamp(1 - (Math.abs(d) - .26) / .2);
    el.style.opacity = o; el.style.transform = `translateY(${(-d * 70).toFixed(1)}px)`; el.style.pointerEvents = o > .6 ? 'auto' : 'none';
  });

  const render = () => {
    pose(on); words(on);
    const b = on.box, t = Math.tan(cam.fov * Math.PI / 360), ppu = Math.min(b.w / (2 * V.hw), b.h / (2 * V.hh)), dist = H / 2 / t / ppu;
    const yaw = V.yaw + drag + (calm ? 0 : Math.sin(clock * .4) * .035), cp = Math.cos(V.pitch);
    cam.position.set(V.at[0] + Math.sin(yaw) * cp * dist, V.at[1] + Math.sin(V.pitch) * dist, V.at[2] + Math.cos(yaw) * cp * dist); cam.lookAt(...V.at);
    cam.setViewOffset(W, H, W / 2 - b.cx, H / 2 - b.cy, W, H); cam.updateMatrixWorld();
    U.uText.value.set(...on.words); U.uLeft.value = wide ? on.words[2] * W * dpr : -9; U.uBot.value = wide ? -200 : (H - b.y1) * dpr; U.uPool.value.set(b.cx / W, 1 - b.cy / H, b.w / W * (wide ? .85 : 1.1), b.h / H * .85);
    U.uSunDir.value.copy(sun.position).normalize().transformDirection(cam.matrixWorldInverse);
    U.uT.value = calm ? 0 : clock; U.uStep.value = P.step; U.uSlab.value = P.slab; U.uZoom.value = P.zoom; U.uGrow.value = P.grow;
    U.uPx.value = H * dpr / (2 * t); U.uNear.value = dist - 1; U.uFar.value = dist + 9; floor.position.y = V.floor;
    pts.material = caster; floor.visible = pool.visible = false; U.tSh.value = null; renderer.setRenderTarget(rt); renderer.clear(); renderer.render(world, sun);
    pts.material = beads; floor.visible = pool.visible = true; U.tSh.value = rt.depthTexture; renderer.setRenderTarget(null); renderer.render(world, cam);
    label();
  };

  /* ---------- input and loop ---------- */
  let px = null;
  addEventListener('pointerdown', e => { if (e.target.closest('.pin') && !e.target.closest('a')) px = e.clientX; });
  addEventListener('pointermove', e => { if (px === null) return; dragTo = clamp(dragTo + (e.clientX - px) * .006, -1.2, 1.2); px = e.clientX; });
  ['pointerup', 'pointercancel'].forEach(k => addEventListener(k, () => px = null));
  document.addEventListener('focusin', e => { const el = e.target.closest?.('.beat'); if (!el || !e.target.matches(':focus-visible')) return; const s = stories.find(q => q.beats.includes(el)); scrollTo(0, scrollY + s.el.getBoundingClientRect().top + s.beats.indexOf(el) * H * BEAT); });
  const visible = () => stories.find(s => { const r = s.el.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; });
  let last = performance.now(), slow = 0, n = 0; geo.setDrawRange(0, count);
  const tick = now => {
    requestAnimationFrame(tick); const raw = now - last, dt = Math.min(.05, raw / 1000); last = now;
    const s = visible(); if (!s || document.hidden || window.__still) return;
    enter(s); clock += dt; s.b = lerp(s.b, where(s), calm ? 1 : 1 - Math.exp(-dt * 11)); if (Math.abs(s.b - where(s)) < .0005) s.b = where(s);
    if (px === null) dragTo *= Math.exp(-dt * .9); drag = lerp(drag, dragTo, 1 - Math.exp(-dt * 9)); render();
    if (++n > 30) { slow = slow * .95 + raw * .05; if (slow > 24 && n % 45 === 0) { if (dpr > 1.25) { dpr = Math.max(1.25, dpr - .25); measure(); } else if (count > 42000) { count = Math.round(count * .82); geo.setDrawRange(0, count); } } }
  };
  addEventListener('resize', () => { if (document.documentElement.clientWidth !== W || stories[0].pin.offsetHeight !== H) measure(); });
  document.documentElement.classList.add('ready'); measure(); stories.forEach(s => { s.b = where(s); words(s); }); enter(visible() || stories[0]); render();
  document.fonts?.ready.then(measure); requestAnimationFrame(tick);
  window.__brief = { P, U, info: () => ({ s: on.i, b: +on.b.toFixed(2), count, dpr, slow }), jump: (i, b) => { const s = stories[i]; scrollTo(0, scrollY + s.el.getBoundingClientRect().top + b * H * BEAT); enter(s); s.b = where(s); render(); return s.box; } };
};
try { boot(); } catch (err) { document.documentElement.classList.remove('ready'); console.error(err); }
}
