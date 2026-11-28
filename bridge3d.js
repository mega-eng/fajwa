// Fajwa neural bridge: a suspension bridge made of glowing particles (three.js r149).
// Idle: a ghost bridge breathing in the dark. After an analysis: particles regroup into planks;
// proven planks glow cyan, partial ones violet, missing ones fall away and leave a hazard frame.
(function (root) {
  const COL = { ghost: [0.32, 0.42, 0.72], have: [0.45, 0.95, 1.0], partial: [0.68, 0.56, 1.0], missing: [1.0, 0.66, 0.12], unverified: [1.0, 0.66, 0.12], cable: [0.8, 0.7, 1.0], tower: [0.7, 0.88, 1.0], amb: [0.42, 0.5, 0.95] };
  const N_TOWER = 380, N_CABLE = 560, N_HANG = 460, N_DECK = 2600, N_AMB = 240;
  const SPAN = 9.6, TOP = 4.2, MID = 0.9, Z = 1.2;

  function sprite() {
    const c = document.createElement("canvas"); c.width = c.height = 64;
    const g = c.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.25, "rgba(255,255,255,.75)"); r.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c); return t;
  }
  const rand = (a, b) => a + Math.random() * (b - a);
  const cableY = (x) => { const u = x / (SPAN + 0.9); return MID + (TOP - MID) * u * u; };

  const B = {
    ok: false,
    init(host, opts = {}) {
      if (!root.THREE) return false;
      try {
        const canvas = document.createElement("canvas");
        const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
        if (!gl) return false;
        this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, context: gl });
      } catch { return false; }
      this.host = host; this.opts = opts;
      this.reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const r = this.renderer; r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); r.setClearColor(0x000000, 0);
      host.appendChild(r.domElement); r.domElement.className = "gl";
      this.scene = new THREE.Scene(); this.group = new THREE.Group(); this.scene.add(this.group);
      this.camera = new THREE.PerspectiveCamera(34, 1, 0.1, 200);
      const N = N_TOWER * 2 + N_CABLE * 2 + N_HANG + N_DECK + N_AMB; this.N = N;
      this.pos = new Float32Array(N * 3); this.tgt = new Float32Array(N * 3); this.col = new Float32Array(N * 3); this.tcol = new Float32Array(N * 3);
      this.phase = new Float32Array(N).map(() => Math.random() * 6.28); this.amp = new Float32Array(N);
      for (let i = 0; i < N * 3; i++) this.pos[i] = rand(-14, 14);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(this.pos, 3));
      geo.setAttribute("color", new THREE.BufferAttribute(this.col, 3));
      this.points = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.16, map: sprite(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      this.group.add(this.points);
      // ambient synapses
      this.ambStart = N - N_AMB; this.links = []; this.linkPos = new Float32Array(N_AMB * 3 * 6);
      const lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.BufferAttribute(this.linkPos, 3));
      this.linkLines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x6f7cff, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }));
      this.group.add(this.linkLines);
      this.frames = new THREE.Group(); this.group.add(this.frames);
      this.pickers = new THREE.Group(); this.group.add(this.pickers);
      this.ray = new THREE.Raycaster(); this.mouse = new THREE.Vector2(0, 0); this.look = { x: 0, y: 0 };
      this.layout(null);
      for (let i = 0; i < N * 3; i++) this.col[i] = 0;
      const el = r.domElement;
      el.addEventListener("pointermove", (e) => { const b = el.getBoundingClientRect(); this.mouse.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1); this.look.x = this.mouse.x; this.look.y = this.mouse.y; this.hover(e); });
      el.addEventListener("pointerleave", () => { this.look.x = this.look.y = 0; this.opts.onHover && this.opts.onHover(null); el.style.cursor = ""; });
      el.addEventListener("click", () => { const h = this.pick(); if (h != null && this.opts.onPick) this.opts.onPick(h); });
      new ResizeObserver(() => this.resize()).observe(host); this.resize();
      document.addEventListener("visibilitychange", () => { if (!document.hidden) this.loop(); });
      this.t0 = performance.now(); this.ok = true; this.loop();
      return true;
    },
    resize() {
      const w = this.host.clientWidth, h = this.host.clientHeight; if (!w || !h) return;
      this.renderer.setSize(w, h, false); this.camera.aspect = w / h;
      const fitW = (SPAN + 1.6) / (Math.tan((this.camera.fov * Math.PI) / 360) * this.camera.aspect);
      this.dist = Math.max(fitW * 1.16, 17); this.camera.updateProjectionMatrix();
    },
    // Assign every particle a home position for the current rows (null = ghost bridge).
    layout(rows) {
      const T = this.tgt, C = this.tcol, A = this.amp; let p = 0;
      const put = (x, y, z, c, a = 0.04) => { T[p * 3] = x; T[p * 3 + 1] = y; T[p * 3 + 2] = z; C[p * 3] = c[0]; C[p * 3 + 1] = c[1]; C[p * 3 + 2] = c[2]; A[p] = a; p++; };
      for (const sx of [-1, 1]) for (let i = 0; i < N_TOWER; i++) put(sx * (SPAN + 0.9) + rand(-0.28, 0.28), rand(-3.2, TOP + 0.4), rand(-Z - 0.3, Z + 0.3), COL.tower, 0.03);
      for (const sz of [-1, 1]) for (let i = 0; i < N_CABLE; i++) { const x = rand(-SPAN - 0.9, SPAN + 0.9); put(x, cableY(x) + rand(-0.05, 0.05), sz * Z, COL.cable, 0.03); }
      const list = rows && rows.length ? rows : Array.from({ length: 11 }, (_, i) => ({ importance: i % 3 ? "required" : "preferred", status: "ghost" }));
      const tw = list.reduce((s, r) => s + (r.importance === "required" ? 2 : 1), 0), gap = 0.2;
      const unit = (2 * SPAN - gap * (list.length - 1)) / tw;
      let x = -SPAN; this.planks = [];
      for (const r of list) { const w = unit * (r.importance === "required" ? 2 : 1); this.planks.push({ x0: x, x1: x + w, st: r.status }); x += w + gap; }
      // hangers
      const hp = Math.floor(N_HANG / (this.planks.length * 2));
      for (const pk of this.planks) { const cx = (pk.x0 + pk.x1) / 2, top = cableY(cx); for (const sz of [-1, 1]) for (let i = 0; i < hp; i++) put(cx + rand(-0.03, 0.03), rand(0.15, top), sz * Z, pk.st === "missing" || pk.st === "unverified" ? COL.ghost : COL.cable, 0.02); }
      while (p < N_TOWER * 2 + N_CABLE * 2 + N_HANG) put(rand(-SPAN, SPAN), rand(-6, -4), rand(-3, 3), [0, 0, 0], 0.1);
      // deck planks
      const deckStart = p; let left = N_DECK;
      this.planks.forEach((pk, i) => {
        const n = i === this.planks.length - 1 ? left : Math.round((N_DECK * (pk.x1 - pk.x0)) / (2 * SPAN)); left -= n;
        for (let k = 0; k < n; k++) {
          if (pk.st === "missing" || pk.st === "unverified") put(rand(pk.x0, pk.x1), rand(-5.5, -1.2), rand(-Z, Z), COL.missing.map((v) => v * 0.45), 0.25);
          else if (pk.st === "partial" && k % 2) put(rand(pk.x0, pk.x1), rand(-2.5, -0.6), rand(-Z, Z), COL.partial.map((v) => v * 0.5), 0.15);
          else put(rand(pk.x0, pk.x1), rand(-0.12, 0.12), rand(-Z, Z), COL[pk.st] || COL.ghost, pk.st === "ghost" ? 0.05 : 0.02);
        }
      });
      void deckStart;
      // ambient neurons
      for (let i = 0; i < N_AMB; i++) put(rand(-17, 17), rand(-6, 9), rand(-10, 2), COL.amb.map((v) => v * rand(0.3, 0.8)), 0.4);
      // synapses: each ambient neuron links to its nearest neighbours only
      this.links.length = 0; const s0 = this.ambStart;
      for (let i = s0; i < this.N; i++) {
        const near = [];
        for (let j = s0; j < this.N; j++) { if (j === i) continue; const dx = T[i*3]-T[j*3], dy = T[i*3+1]-T[j*3+1], dz = T[i*3+2]-T[j*3+2], d = dx*dx+dy*dy+dz*dz; if (d < 7) near.push([d, j]); }
        near.sort((a, b) => a[0] - b[0]); near.slice(0, 3).forEach(([, j]) => { if (j > i) this.links.push([i, j]); });
      }
      this.linkPos.fill(0); if (this.linkLines) this.linkLines.geometry.setDrawRange(0, this.links.length * 2);
      // hazard frames + pickers
      this.frames.clear(); this.pickers.clear();
      this.planks.forEach((pk, i) => {
        const w = pk.x1 - pk.x0, cx = (pk.x0 + pk.x1) / 2;
        if (pk.st === "missing" || pk.st === "unverified") {
          const g = new THREE.EdgesGeometry(new THREE.BoxGeometry(w, 0.3, 2 * Z));
          const m = new THREE.LineDashedMaterial({ color: 0xffaa1f, dashSize: 0.22, gapSize: 0.14, transparent: true, opacity: pk.st === "missing" ? 0.95 : 0.45 });
          const l = new THREE.LineSegments(g, m); l.computeLineDistances(); l.position.set(cx, 0, 0); this.frames.add(l);
        }
        if (pk.st !== "ghost") { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 1.0, 2 * Z + 0.4), new THREE.MeshBasicMaterial({ visible: false })); m.position.set(cx, 0, 0); m.userData.i = i; this.pickers.add(m); }
      });
      this.built = performance.now();
    },
    setRows(rows, rtl) { if (!this.ok) return; this.group.scale.x = rtl ? -1 : 1; this.layout(rows); this.loop(); },
    pick() { this.ray.setFromCamera(this.mouse, this.camera); const h = this.ray.intersectObjects(this.pickers.children, false)[0]; return h ? h.object.userData.i : null; },
    hover(e) { const i = this.pick(); this.renderer.domElement.style.cursor = i != null ? "pointer" : ""; this.opts.onHover && this.opts.onHover(i, e); },
    project(x, y, z) { const v = new THREE.Vector3(x, y, z).applyMatrix4(this.group.matrixWorld).project(this.camera); return { x: ((v.x + 1) / 2) * this.host.clientWidth, y: ((1 - v.y) / 2) * this.host.clientHeight }; },
    loop() {
      if (this.raf || !this.ok) return;
      const step = () => {
        this.raf = null;
        if (document.hidden) return;
        const t = (performance.now() - this.t0) / 1000, P = this.pos, T = this.tgt, C = this.col, TC = this.tcol, A = this.amp, ph = this.phase;
        const now = performance.now(), dt = Math.min(0.05, (now - (this.last || now)) / 1000); this.last = now;
        const k = this.reduce ? 1 : 1 - Math.exp(-dt * 3.2), jit = this.reduce ? 0 : 1;
        for (let i = 0; i < this.N; i++) {
          const a = A[i] * jit, o = i * 3;
          P[o] += (T[o] + Math.sin(t * 0.9 + ph[i]) * a - P[o]) * k;
          P[o + 1] += (T[o + 1] + Math.cos(t * 0.7 + ph[i] * 1.3) * a - P[o + 1]) * k;
          P[o + 2] += (T[o + 2] + Math.sin(t * 0.5 + ph[i] * 0.7) * a - P[o + 2]) * k;
          C[o] += (TC[o] - C[o]) * k; C[o + 1] += (TC[o + 1] - C[o + 1]) * k; C[o + 2] += (TC[o + 2] - C[o + 2]) * k;
        }
        this.points.geometry.attributes.position.needsUpdate = true; this.points.geometry.attributes.color.needsUpdate = true;
        this.links.forEach(([a, b], j) => { this.linkPos.set([P[a * 3], P[a * 3 + 1], P[a * 3 + 2], P[b * 3], P[b * 3 + 1], P[b * 3 + 2]], j * 6); });
        this.linkLines.geometry.attributes.position.needsUpdate = true;
        this.frames.children.forEach((f, j) => (f.material.opacity = (f.material.opacity > 0.5 ? 0.75 : 0.35) + 0.25 * Math.sin(t * 3 + j)));
        const sway = this.reduce ? 0 : Math.sin(t * 0.15) * 0.08;
        this.group.rotation.y += (this.look.x * 0.28 + sway - this.group.rotation.y) * 0.05;
        this.group.rotation.x += (-this.look.y * 0.08 + 0.06 - this.group.rotation.x) * 0.05;
        this.camera.position.set(0, 3.4, this.dist || 26); this.camera.lookAt(0, 2.9, 0);
        this.renderer.render(this.scene, this.camera);
        this.opts.onFrame && this.opts.onFrame();
        if (!this.reduce || performance.now() - this.built < 300) this.raf = requestAnimationFrame(step);
      };
      this.raf = requestAnimationFrame(step);
    },
  };
  root.Bridge3D = B;
})(window);
