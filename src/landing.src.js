// Fajwa landing: a scroll-driven camera journey through the dusk photo.
// WebGL plane shows the image with cover-fit, a scroll-keyed camera (centre + zoom), a soft depth parallax,
// a bridge light that sweeps plank by plank (gaps glow amber), rising light motes, and a night grade at the end.
import * as THREE from "three";

const IMG_ASPECT = 1672 / 941;
// keyframes in image space (x,y from top-left, 0..1) and zoom
const KEYS = [
  { s: 0.0, x: 0.5, y: 0.47, z: 1.0 },
  { s: 0.22, x: 0.3, y: 0.40, z: 1.5 },
  { s: 0.47, x: 0.53, y: 0.49, z: 1.42 },
  { s: 0.72, x: 0.7, y: 0.46, z: 1.5 },
  { s: 0.97, x: 0.5, y: 0.44, z: 1.03 },
];
const ease = (t) => t * t * (3 - 2 * t);
function camAt(s) {
  if (s <= KEYS[0].s) return KEYS[0];
  for (let i = 0; i < KEYS.length - 1; i++) {
    const a = KEYS[i], b = KEYS[i + 1];
    if (s <= b.s) { const k = ease((s - a.s) / (b.s - a.s)); return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k }; }
  }
  return KEYS[KEYS.length - 1];
}

// bridge deck in image pixels (same curve the app uses)
const DECK = { p0: [548, 428], c: [872, 560], p2: [1198, 452] };
const bez = (t) => { const u = 1 - t, a = DECK.p0, c = DECK.c, b = DECK.p2; return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]; };
const GAPS = new Set([3, 7, 9]);
function bridgeMask() {
  const W = 1672, H = 941, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const g = cv.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = "lighter"; g.lineCap = "round";
  const N = 12, t0 = 0.035, t1 = 0.965;
  for (let i = 0; i < N; i++) {
    const a = t0 + ((t1 - t0) * i) / N + 0.004, b = t0 + ((t1 - t0) * (i + 1)) / N - 0.004;
    const gap = GAPS.has(i), pos = Math.round(((a + b) / 2) * 255); // blue channel = position along the deck
    for (const [w, blur, alpha] of [[16, 14, 0.55], [7, 4, 1]]) {
      g.beginPath();
      for (let k = 0; k <= 10; k++) { const [x, y] = bez(a + ((b - a) * k) / 10); k ? g.lineTo(x, y - 6) : g.moveTo(x, y - 6); }
      g.shadowColor = gap ? `rgba(0,255,${pos},${alpha})` : `rgba(255,0,${pos},${alpha})`; g.shadowBlur = blur;
      g.strokeStyle = gap ? `rgba(0,${Math.round(255 * alpha)},${pos},1)` : `rgba(${Math.round(255 * alpha)},0,${pos},1)`; g.lineWidth = w; g.stroke();
    }
  }
  return cv;
}

export function start(canvas, hooks = {}) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "high-performance" });
  const dpr = Math.min(devicePixelRatio || 1, 2); R.setPixelRatio(dpr);
  const scene = new THREE.Scene(), cam2 = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const loader = new THREE.TextureLoader();
  const img = loader.load(hooks.src || "assets/hero-q.jpg", () => hooks.onReady && hooks.onReady());
  img.minFilter = THREE.LinearFilter; img.generateMipmaps = false;
  const mask = new THREE.CanvasTexture(bridgeMask()); mask.minFilter = THREE.LinearFilter; mask.generateMipmaps = false;
  const U = {
    uImg: { value: img }, uMask: { value: mask }, uRes: { value: new THREE.Vector2(1, 1) }, uView: { value: new THREE.Vector3(0.5, 0.5, 1) },
    uMouse: { value: new THREE.Vector2() }, uTime: { value: 0 }, uSweep: { value: 0 }, uGlow: { value: 0 }, uNight: { value: 0 }, uIA: { value: IMG_ASPECT },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: U, depthTest: false, depthWrite: false,
    vertexShader: "void main(){ gl_Position = vec4(position.xy, 0., 1.); }",
    fragmentShader: `
      uniform sampler2D uImg; uniform sampler2D uMask; uniform vec2 uRes; uniform vec3 uView; uniform vec2 uMouse;
      uniform float uTime, uSweep, uGlow, uNight, uIA;
      void main(){
        vec2 s = gl_FragCoord.xy / uRes; float sa = uRes.x / uRes.y;
        vec2 vs = sa > uIA ? vec2(1., uIA / sa) : vec2(sa / uIA, 1.); vs /= uView.z;
        vec2 c = vec2(uView.x, 1. - uView.y); c = clamp(c, vs * .5, 1. - vs * .5);
        vec2 uv = c + (s - .5) * vs;
        // soft depth: the lower part of the frame (flowers, clouds, islands) sits closer than the sky
        float d = pow(clamp(1. - uv.y, 0., 1.), 1.6);
        vec2 drift = vec2(sin(uTime * .21), cos(uTime * .17)) * .0012;
        uv += (uMouse * .007 + drift) * d;
        uv = clamp(uv, .001, .999);
        vec3 col = texture2D(uImg, uv).rgb;
        vec4 m = texture2D(uMask, uv);
        float on = smoothstep(m.b - .02, m.b, uSweep) * uGlow;
        float pulse = .65 + .35 * sin(uTime * 3.2 + m.b * 20.);
        col += vec3(.62, .48, 1.) * m.r * on * 1.25;
        col += vec3(1., .62, .18) * m.g * on * pulse * 1.1;
        // grade: deeper night towards the end, gentle vignette
        col = mix(col, col * vec3(.72, .74, 1.08) + vec3(.01, .0, .03), uNight);
        vec2 q = s - .5; col *= 1. - dot(q, q) * .55;
        gl_FragColor = vec4(col, 1.);
      }`,
  });
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));

  // light motes
  const pScene = new THREE.Scene(), pCam = new THREE.PerspectiveCamera(50, 1, 0.1, 50); pCam.position.z = 6;
  const N = 260, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), data = [];
  for (let i = 0; i < N; i++) {
    pos.set([(Math.random() - 0.5) * 12, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 6], i * 3);
    const r = Math.random(); const c = r < 0.55 ? [0.75, 0.62, 1] : r < 0.85 ? [1, 0.72, 0.38] : [1, 1, 1];
    col.set(c, i * 3);
    data.push({ vy: 0.08 + Math.random() * 0.22, vx: (Math.random() - 0.5) * 0.08, ph: Math.random() * 6.28, sw: 0.1 + Math.random() * 0.3 });
  }
  const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(pos, 3)); pg.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const sp = document.createElement("canvas"); sp.width = sp.height = 32; const sg = sp.getContext("2d"), gr = sg.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.3, "rgba(255,255,255,.7)"); gr.addColorStop(1, "rgba(255,255,255,0)"); sg.fillStyle = gr; sg.fillRect(0, 0, 32, 32);
  const motes = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.05, map: new THREE.CanvasTexture(sp), vertexColors: true, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
  pScene.add(motes);

  function resize() {
    const w = innerWidth, h = innerHeight; R.setSize(w, h, false); canvas.style.width = w + "px"; canvas.style.height = h + "px";
    U.uRes.value.set(w * dpr, h * dpr); pCam.aspect = w / h; pCam.updateProjectionMatrix();
  }
  addEventListener("resize", resize); resize();

  const st = { cur: 0, mx: 0, my: 0, tmx: 0, tmy: 0, last: performance.now() };
  addEventListener("pointermove", (e) => { st.tmx = (e.clientX / innerWidth) * 2 - 1; st.tmy = -((e.clientY / innerHeight) * 2 - 1); });
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  R.autoClear = false;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - st.last) / 1000); st.last = now;
    const max = document.documentElement.scrollHeight - innerHeight, target = max > 0 ? scrollY / max : 0;
    st.cur += (target - st.cur) * (reduce ? 1 : 1 - Math.exp(-dt * 3.2));
    st.mx += (st.tmx - st.mx) * 0.05; st.my += (st.tmy - st.my) * 0.05;
    const s = st.cur, c = camAt(s);
    U.uView.value.set(c.x, c.y, c.z); U.uMouse.value.set(st.mx, st.my); U.uTime.value = now / 1000;
    U.uSweep.value = THREE.MathUtils.clamp((s - 0.34) / 0.2, 0, 1);
    U.uGlow.value = THREE.MathUtils.clamp((s - 0.3) / 0.06, 0, 1);
    U.uNight.value = THREE.MathUtils.clamp((s - 0.8) / 0.18, 0, 1) * 0.55;
    // motes drift up, faster while scrolling
    const vel = Math.abs(target - st.cur), sp = 1 + vel * 14, a = pg.attributes.position.array, tt = now / 1000;
    if (!reduce) for (let i = 0; i < N; i++) {
      const d = data[i], o = i * 3;
      a[o + 1] += d.vy * dt * sp; a[o] += (d.vx + Math.sin(tt * d.sw + d.ph) * 0.05) * dt * sp;
      if (a[o + 1] > 4.2) { a[o + 1] = -4.2; a[o] = (Math.random() - 0.5) * 12; }
    }
    pg.attributes.position.needsUpdate = true;
    motes.rotation.y = st.mx * 0.05; motes.position.x = (0.5 - c.x) * 2.2;
    R.clear(); R.render(scene, cam2); R.render(pScene, pCam);
    hooks.onFrame && hooks.onFrame(s);
  }
  requestAnimationFrame(frame);
  return { state: st };
}
window.FajwaLanding = { start };
