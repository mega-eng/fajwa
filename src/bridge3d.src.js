// Fajwa neural bridge v2 — cinematic version (three.js r149 + UnrealBloom), bundled to ../bridge3d.js.
// Idle: a ghost bridge breathing in a dark field with signals running along its cables.
// After an analysis: the camera starts low at the job's tower and swings to the front while
// planks assemble one by one; proven planks glow cyan, partial ones violet, missing ones
// assemble, hang for a beat, then fall away and leave a flickering hazard frame.
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";

const COL = {
  ghost: [0.3, 0.38, 0.7], have: [0.42, 0.95, 1.0], partial: [0.7, 0.55, 1.0], missing: [1.0, 0.62, 0.1], unverified: [1.0, 0.62, 0.1],
  cable: [0.75, 0.62, 1.0], tower: [0.55, 0.8, 1.0], amb: [0.38, 0.45, 0.95],
};
const N_TOWER = 420, N_CABLE = 620, N_HANG = 520, N_DECK = 3000, N_AMB = 260, N_SIG = 48;
const SPAN = 9.6, TOP = 4.4, MID = 0.9, Z = 1.25;
const STEP = 0.11; // seconds between planks during the build
const BUILD_CAM = 3.6; // seconds of camera move

const rand = (a, b) => a + Math.random() * (b - a);
const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.pow(1 - x, 3));
const cableY = (x) => { const u = x / (SPAN + 0.9); return MID + (TOP - MID) * u * u; };

function sprite() {
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const g = c.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.2, "rgba(255,255,255,.8)"); r.addColorStop(0.5, "rgba(255,255,255,.18)"); r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

const B = {
  ok: false,
  init(host, opts = {}) {
    let renderer;
    try {
      const canvas = document.createElement("canvas");
      const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
      if (!gl) return false;
      renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, context: gl, powerPreference: "high-performance" });
    } catch { return false; }
    this.host = host; this.opts = opts; this.renderer = renderer;
    this.reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.small = matchMedia("(max-width: 760px)").matches;
    renderer.setPixelRatio(Math.min(this.small ? 1.5 : 2, devicePixelRatio || 1)); renderer.setClearColor(0x070a1c, 1);
    host.appendChild(renderer.domElement); renderer.domElement.className = "gl";

    const scene = (this.scene = new THREE.Scene());
    scene.fog = new THREE.FogExp2(0x070a1c, 0.028);
    this.group = new THREE.Group(); scene.add(this.group);
    this.camera = new THREE.PerspectiveCamera(36, 1, 0.1, 200);

    // particles
    const N = (this.N = N_TOWER * 2 + N_CABLE * 2 + N_HANG + N_DECK + N_AMB);
    this.pos = new Float32Array(N * 3); this.tA = new Float32Array(N * 3); this.tB = new Float32Array(N * 3);
    this.col = new Float32Array(N * 3); this.tcol = new Float32Array(N * 3);
    this.delay = new Float32Array(N); this.hold = new Float32Array(N).fill(1e9);
    this.phase = new Float32Array(N).map(() => Math.random() * 6.28); this.amp = new Float32Array(N);
    for (let i = 0; i < N; i++) { this.pos[i * 3] = rand(-26, 26); this.pos[i * 3 + 1] = rand(-10, 14); this.pos[i * 3 + 2] = rand(-18, 8); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(this.pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(this.col, 3));
    this.points = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.15, map: sprite(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true }));
    this.group.add(this.points);

    // synapses between nearby ambient neurons
    this.ambStart = N - N_AMB; this.links = []; this.linkPos = new Float32Array(N_AMB * 3 * 6);
    const lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.BufferAttribute(this.linkPos, 3));
    this.linkLines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x5f6cff, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, fog: true }));
    this.group.add(this.linkLines);

    // signals that run along the two cables
    this.sig = new Float32Array(N_SIG * 3); this.sigU = new Float32Array(N_SIG).map(() => Math.random()); this.sigV = new Float32Array(N_SIG).map(() => rand(0.05, 0.12));
    const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(this.sig, 3));
    this.sigPts = new THREE.Points(sg, new THREE.PointsMaterial({ size: 0.34, map: sprite(), color: 0x9ff6ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true }));
    this.group.add(this.sigPts);

    // neural floor: a perspective grid far below the deck
    const fl = [], S = 30, D = 16, Y = -6.2;
    for (let x = -S; x <= S; x += 1.5) fl.push(x, Y, -D, x, Y, D * 0.5);
    for (let z = -D; z <= D * 0.5; z += 1.5) fl.push(-S, Y, z, S, Y, z);
    const fg = new THREE.BufferGeometry(); fg.setAttribute("position", new THREE.Float32BufferAttribute(fl, 3));
    this.floor = new THREE.LineSegments(fg, new THREE.LineBasicMaterial({ color: 0x3a46b8, transparent: true, opacity: 0.35, fog: true }));
    scene.add(this.floor);

    this.frames = new THREE.Group(); this.group.add(this.frames);
    this.pickers = new THREE.Group(); this.group.add(this.pickers);
    this.ray = new THREE.Raycaster(); this.mouse = new THREE.Vector2(0, 0); this.look = { x: 0, y: 0 };

    // glow
    this.composer = new EffectComposer(renderer);
    this.composer.addPass(new RenderPass(scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 1.45, 0.7, 0.16);
    this.composer.addPass(this.bloom);

    // labels (HTML, so Arabic shapes correctly)
    this.labelHost = opts.labelHost || null; this.labels = [];

    this.layout(null);
    const el = renderer.domElement;
    el.addEventListener("pointermove", (e) => { const b = el.getBoundingClientRect(); this.mouse.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1); this.look.x = this.mouse.x; this.look.y = this.mouse.y; this.hover(e); });
    el.addEventListener("pointerleave", () => { this.look.x = this.look.y = 0; this.opts.onHover && this.opts.onHover(null); el.style.cursor = ""; this.hl = null; });
    el.addEventListener("click", () => { const h = this.pick(); if (h != null && this.opts.onPick) this.opts.onPick(h); });
    new ResizeObserver(() => this.resize()).observe(host); this.resize();
    document.addEventListener("visibilitychange", () => { if (!document.hidden) this.loop(); });
    this.t0 = performance.now(); this.ok = true; this.loop();
    return true;
  },

  resize() {
    const w = this.host.clientWidth, h = this.host.clientHeight; if (!w || !h) return;
    this.renderer.setSize(w, h, false); this.composer.setSize(w, h); this.camera.aspect = w / h;
    const fitW = (SPAN + 1.6) / (Math.tan((this.camera.fov * Math.PI) / 360) * this.camera.aspect);
    this.narrow = w / h < 0.9;
    this.dist = Math.max(fitW * 0.98, 13); this.camera.updateProjectionMatrix(); this.loop();
  },

  // Give every particle an assemble target (tA), a final target (tB) and a start delay.
  layout(rows) {
    const A = this.tA, Bt = this.tB, C = this.tcol, AM = this.amp, DL = this.delay, HD = this.hold;
    let p = 0;
    const put = (x, y, z, c, a, d = 0, fall = null, hold = 1e9) => {
      A[p * 3] = x; A[p * 3 + 1] = y; A[p * 3 + 2] = z;
      Bt[p * 3] = fall ? fall[0] : x; Bt[p * 3 + 1] = fall ? fall[1] : y; Bt[p * 3 + 2] = fall ? fall[2] : z;
      C[p * 3] = c[0]; C[p * 3 + 1] = c[1]; C[p * 3 + 2] = c[2]; AM[p] = a; DL[p] = d; HD[p] = hold; p++;
    };
    const real = !!(rows && rows.length);
    for (const sx of [-1, 1]) for (let i = 0; i < N_TOWER; i++) put(sx * (SPAN + 0.9) + rand(-0.3, 0.3), rand(-3.4, TOP + 0.5), rand(-Z - 0.3, Z + 0.3), COL.tower, 0.03, real ? rand(0, 0.5) : 0);
    for (const sz of [-1, 1]) for (let i = 0; i < N_CABLE; i++) { const x = rand(-SPAN - 0.9, SPAN + 0.9); put(x, cableY(x) + rand(-0.04, 0.04), sz * Z, COL.cable, 0.025, real ? 0.3 + ((x + SPAN) / (2 * SPAN)) * 0.6 : 0); }
    const list = real ? rows : Array.from({ length: 11 }, (_, i) => ({ importance: i % 3 ? "required" : "preferred", status: "ghost" }));
    const tw = list.reduce((s, r) => s + (r.importance === "required" ? 2 : 1), 0), gap = 0.18;
    const unit = (2 * SPAN - gap * (list.length - 1)) / tw;
    let x = -SPAN; this.planks = [];
    list.forEach((r, i) => { const w = unit * (r.importance === "required" ? 2 : 1); this.planks.push({ x0: x, x1: x + w, st: r.status, req: r.importance === "required", label: r.label || "", t: (real ? 1.0 : 0) + i * STEP }); x += w + gap; });
    const gapSt = (s) => s === "missing" || s === "unverified";
    // hangers
    const hp = Math.floor(N_HANG / (this.planks.length * 2));
    for (const pk of this.planks) { const cx = (pk.x0 + pk.x1) / 2, top = cableY(cx); for (const sz of [-1, 1]) for (let i = 0; i < hp; i++) put(cx + rand(-0.03, 0.03), rand(0.12, top), sz * Z, gapSt(pk.st) ? COL.ghost : COL.cable, 0.02, pk.t * 0.9); }
    while (p < N_TOWER * 2 + N_CABLE * 2 + N_HANG) put(rand(-SPAN, SPAN), rand(-7, -5), rand(-3, 3), [0, 0, 0], 0.1);
    // deck
    let left = N_DECK;
    this.planks.forEach((pk, i) => {
      const n = i === this.planks.length - 1 ? left : Math.round((N_DECK * (pk.x1 - pk.x0)) / (2 * SPAN)); left -= n;
      for (let k = 0; k < n; k++) {
        const px = rand(pk.x0, pk.x1), py = rand(-0.12, 0.12), pz = rand(-Z, Z), d = pk.t + rand(0, 0.18);
        if (gapSt(pk.st)) put(px, py, pz, COL.missing.map((v) => v * 0.55), 0.25, d, [px + rand(-0.4, 0.4), rand(-6, -1.4), pz + rand(-0.6, 0.6)], d + 0.55);
        else if (pk.st === "partial" && k % 2) put(px, py, pz, COL.partial.map((v) => v * 0.6), 0.15, d, [px, rand(-2.8, -0.7), pz], d + 0.55);
        else put(px, py, pz, COL[pk.st] || COL.ghost, pk.st === "ghost" ? 0.05 : 0.018, d);
      }
    });
    // ambient neurons
    for (let i = 0; i < N_AMB; i++) put(rand(-18, 18), rand(-6, 10), rand(-12, 2), COL.amb.map((v) => v * rand(0.3, 0.75)), 0.4);
    // synapses: nearest neighbours only
    this.links.length = 0; const s0 = this.ambStart;
    for (let i = s0; i < this.N; i++) {
      const near = [];
      for (let j = s0; j < this.N; j++) { if (j === i) continue; const dx = A[i * 3] - A[j * 3], dy = A[i * 3 + 1] - A[j * 3 + 1], dz = A[i * 3 + 2] - A[j * 3 + 2], dd = dx * dx + dy * dy + dz * dz; if (dd < 8) near.push([dd, j]); }
      near.sort((a, b) => a[0] - b[0]); near.slice(0, 3).forEach(([, j]) => { if (j > i) this.links.push([i, j]); });
    }
    this.linkPos.fill(0); this.linkLines.geometry.setDrawRange(0, this.links.length * 2);
    // hazard frames + pickers
    this.frames.clear(); this.pickers.clear();
    this.planks.forEach((pk, i) => {
      const w = pk.x1 - pk.x0, cx = (pk.x0 + pk.x1) / 2;
      if (gapSt(pk.st)) {
        const g = new THREE.EdgesGeometry(new THREE.BoxGeometry(w, 0.3, 2 * Z));
        const m = new THREE.LineDashedMaterial({ color: 0xffa41a, dashSize: 0.22, gapSize: 0.14, transparent: true, opacity: 0 });
        const l = new THREE.LineSegments(g, m); l.computeLineDistances(); l.position.set(cx, 0, 0); l.userData = { t: pk.t + 0.7, strong: pk.st === "missing" }; this.frames.add(l);
      }
      if (pk.st !== "ghost") { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 1.0, 2 * Z + 0.4), new THREE.MeshBasicMaterial({ visible: false })); m.position.set(cx, 0, 0); m.userData.i = i; this.pickers.add(m); }
    });
    this.buildLabels(real);
    this.built = performance.now(); this.real = real;
  },

  buildLabels(real) {
    const H = this.labelHost; if (!H) return;
    H.textContent = ""; this.labels = [];
    if (!real) return;
    this.planks.forEach((pk, i) => {
      const s = document.createElement("span"); s.className = "bl " + pk.st; s.textContent = pk.label.length > 18 ? pk.label.slice(0, 17) + "…" : pk.label;
      s.title = pk.label; H.appendChild(s); this.labels.push({ el: s, i, row: i % 2 });
    });
  },

  setRows(rows, rtl) { if (!this.ok) return; this.group.scale.x = rtl ? -1 : 1; this.layout(rows); this.loop(); },
  pick() { this.ray.setFromCamera(this.mouse, this.camera); const h = this.ray.intersectObjects(this.pickers.children, false)[0]; return h ? h.object.userData.i : null; },
  hover(e) { const i = this.pick(); this.hl = i; this.renderer.domElement.style.cursor = i != null ? "pointer" : ""; this.opts.onHover && this.opts.onHover(i, e); },
  project(x, y, z) { const v = new THREE.Vector3(x, y, z).applyMatrix4(this.group.matrixWorld).project(this.camera); return { x: ((v.x + 1) / 2) * this.host.clientWidth, y: ((1 - v.y) / 2) * this.host.clientHeight, z: v.z }; },

  camAt(t) {
    // cinematic move after a build: from low beside the job's tower to the front view
    const d = this.dist || 26, side0 = this.group.scale.x < 0 ? 1 : -1;
    // narrow screens: look down the bridge diagonally so it recedes into depth instead of shrinking
    const front = this.narrow ? { x: side0 * 17, y: 4.2, z: 10, lx: -side0 * 1.5, ly: 0.6, lz: 0 } : { x: 0, y: 3.2, z: d, lx: 0, ly: 0.7, lz: 0 };
    if (!this.real || this.reduce) return front;
    const k = ease(t / BUILD_CAM), side = this.group.scale.x < 0 ? 1 : -1;
    const start = { x: side * (SPAN * 1.25), y: 0.9, z: d * 0.42, lx: -side * SPAN * 0.4, ly: 0.6, lz: 0 };
    const o = {}; for (const key in front) o[key] = start[key] + (front[key] - start[key]) * k;
    o.y += Math.sin(k * Math.PI) * 2.2; // lift over the deck mid-move
    return o;
  },

  loop() {
    if (this.raf || !this.ok) return;
    let last = performance.now();
    const step = () => {
      this.raf = null;
      if (document.hidden) return;
      if (!this.host.offsetParent) return; // view hidden: pause until resize() wakes us
      const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
      const t = (now - this.t0) / 1000, bt = (now - this.built) / 1000;
      const P = this.pos, A = this.tA, Bt = this.tB, C = this.col, TC = this.tcol, AM = this.amp, DL = this.delay, HD = this.hold, ph = this.phase;
      const k = this.reduce ? 1 : 1 - Math.exp(-dt * 4.2), kc = this.reduce ? 1 : 1 - Math.exp(-dt * 3), jit = this.reduce ? 0 : 1;
      for (let i = 0; i < this.N; i++) {
        if (!this.reduce && bt < DL[i]) continue;
        const T = bt > HD[i] ? Bt : A, a = AM[i] * jit, o = i * 3;
        P[o] += (T[o] + Math.sin(t * 0.9 + ph[i]) * a - P[o]) * k;
        P[o + 1] += (T[o + 1] + Math.cos(t * 0.7 + ph[i] * 1.3) * a - P[o + 1]) * k;
        P[o + 2] += (T[o + 2] + Math.sin(t * 0.5 + ph[i] * 0.7) * a - P[o + 2]) * k;
        C[o] += (TC[o] - C[o]) * kc; C[o + 1] += (TC[o + 1] - C[o + 1]) * kc; C[o + 2] += (TC[o + 2] - C[o + 2]) * kc;
      }
      this.points.geometry.attributes.position.needsUpdate = true; this.points.geometry.attributes.color.needsUpdate = true;
      this.links.forEach(([a, b], j) => { this.linkPos.set([P[a * 3], P[a * 3 + 1], P[a * 3 + 2], P[b * 3], P[b * 3 + 1], P[b * 3 + 2]], j * 6); });
      this.linkLines.geometry.attributes.position.needsUpdate = true;
      // signals along the cables
      for (let i = 0; i < N_SIG; i++) {
        if (!this.reduce) this.sigU[i] = (this.sigU[i] + this.sigV[i] * dt) % 1;
        const x = -SPAN - 0.9 + this.sigU[i] * 2 * (SPAN + 0.9);
        this.sig[i * 3] = x; this.sig[i * 3 + 1] = cableY(x); this.sig[i * 3 + 2] = i % 2 ? Z : -Z;
      }
      this.sigPts.geometry.attributes.position.needsUpdate = true;
      // hazard frames fade in after their plank falls, then flicker
      this.frames.children.forEach((f, j) => { const on = this.reduce || bt > f.userData.t; f.material.opacity = on ? (f.userData.strong ? 0.75 : 0.4) + 0.25 * Math.sin(t * 3 + j) : 0; });
      // camera
      const c = this.camAt(bt), sway = this.reduce ? 0 : Math.sin(t * 0.12) * 0.07;
      this.group.rotation.y += (this.look.x * 0.22 + sway - this.group.rotation.y) * 0.05;
      this.group.rotation.x += (-this.look.y * 0.06 - this.group.rotation.x) * 0.05;
      this.camera.position.set(c.x, c.y, c.z); this.camera.lookAt(c.lx, c.ly, c.lz);
      this.floor.position.z = this.reduce ? 0 : (t * 0.4) % 1.5; // the floor drifts toward the viewer
      this.composer.render();
      this.placeLabels(bt);
      this.opts.onFrame && this.opts.onFrame();
      if (!this.reduce || now - this.built < 400) this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  },

  placeLabels(bt) {
    if (!this.labels.length) return;
    const settled = bt > BUILD_CAM || this.reduce;
    for (const L of this.labels) {
      const pk = this.planks[L.i], cx = (pk.x0 + pk.x1) / 2;
      const q = this.project(cx, L.row ? -0.75 : 0.55, Z), shown = (this.reduce || bt > pk.t + 0.3) && ((!this.narrow && this.labels.length <= 8) || this.hl === L.i);
      L.el.style.transform = `translate(${q.x.toFixed(1)}px, ${q.y.toFixed(1)}px) translate(-50%, ${L.row ? "0" : "-100%"})`;
      L.el.style.opacity = !shown ? 0 : this.hl != null ? (this.hl === L.i ? 1 : 0.25) : settled ? 0.92 : 0.75;
      L.el.classList.toggle("on", this.hl === L.i);
    }
  },
};
window.Bridge3D = B;
window.dispatchEvent(new Event("bridge3d"));
