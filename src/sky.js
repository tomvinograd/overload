// What the asteroid flight looks like: space all around, the rocks, the rings, the cabin, and the instruments.
import * as THREE from 'three';
import { FAR, MOST, RING, surface, axisOf, angleOf } from './flight.js';

const RED = '#ff3420', BLUE = '#2fc4ff', DUST = 220, BOX = 110, BITS = 160;
const mat = (color, more = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.2, ...more });
export function stone(detail, look) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = surface(look, x, y, z); p.setXYZ(i, x * n, y * n, z * n); }
  g.computeVertexNormals(); return g;
}

export class Sky {
  constructor(view) {
    this.r = view.r; this.glow = view.glow; const S = this.scene = new THREE.Scene();
    this.cam = new THREE.PerspectiveCamera(60, 1, 0.5, 1400);
    S.add(view.dome.clone());
    const sunAt = new THREE.Vector3(-0.55, 0.42, -0.72), sun = new THREE.DirectionalLight('#ffe6c4', 3.4); sun.position.copy(sunAt); S.add(sun, new THREE.HemisphereLight('#6d8fc4', '#2a1c18', 0.75));
    const disc = new THREE.Sprite(new THREE.SpriteMaterial({ map: view.glow, color: '#ffe9c0', blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); disc.position.copy(sunAt).multiplyScalar(560); disc.scale.setScalar(190); S.add(disc);
    const far = [], bright = [], v = new THREE.Vector3(); for (let i = 0; i < 2200; i++) { v.randomDirection().multiplyScalar(570); const q = Math.random() ** 3; far.push(v.x, v.y, v.z); bright.push(0.25 + q, 0.28 + q, 0.34 + q); }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(far, 3)); fg.setAttribute('color', new THREE.Float32BufferAttribute(bright, 3));
    S.add(new THREE.Points(fg, new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, vertexColors: true, toneMapped: false, depthWrite: false })));
    // Worlds far away: they show the pilot that the ship really turned.
    for (const [skin, x, y, z, s] of [['gas', 0.5, 0.2, -0.85, 95], ['sea', -0.8, -0.12, 0.6, 60], ['earth', 0.9, 0.3, 0.45, 38]]) { const o = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), mat('#ffffff', { map: view.skins[skin], roughness: 1, metalness: 0 })); o.position.set(x, y, z).normalize().multiplyScalar(520); o.scale.setScalar(s); o.rotation.z = 0.35; S.add(o); }

    // the last shape is for the giants
    this.stones = [stone(2, 0), stone(2, 1), stone(2, 2), stone(3, 3)].map(g => { const m = new THREE.InstancedMesh(g, mat('#ffffff', { roughness: 0.95, metalness: 0, flatShading: true }), MOST); m.frustumCulled = false; m.setColorAt(0, new THREE.Color()); S.add(m); return m; });
    const dg = this.dustG = new THREE.BufferGeometry(); this.dust = Array.from({ length: DUST }, () => new THREE.Vector3((Math.random() - 0.5) * BOX, (Math.random() - 0.5) * BOX, (Math.random() - 0.5) * BOX)); dg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DUST * 6), 3));
    const dust = new THREE.LineSegments(dg, new THREE.LineBasicMaterial({ color: '#a9c4e8', transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false })); dust.frustumCulled = false; S.add(dust);

    const lit = new THREE.MeshBasicMaterial({ color: BLUE, toneMapped: false }), ring = this.ring = new THREE.Group(); ring.add(new THREE.Mesh(new THREE.TorusGeometry(RING, 0.8, 10, 64), lit));
    this.spokes = new THREE.Group(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, o = new THREE.Mesh(new THREE.BoxGeometry(1.2, 3, 1.2), lit); o.position.set(Math.cos(a) * (RING + 2.4), Math.sin(a) * (RING + 2.4), 0); o.rotation.z = a - Math.PI / 2; this.spokes.add(o); } ring.add(this.spokes); S.add(ring);

    this.bits = Array.from({ length: BITS }, () => ({ l: 0 })); this.bi = 0; const bg = this.bitG = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(BITS * 3), 3)); bg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(BITS * 3), 3));
    const bits = new THREE.Points(bg, new THREE.PointsMaterial({ size: 3, map: view.glow, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); bits.frustumCulled = false; S.add(bits);

    // The cabin is drawn on top, with a camera of its own: it stays still while the world turns.
    this.cabin = new THREE.Scene(); this.eye = new THREE.PerspectiveCamera(50, 1, 0.1, 100); this.shell = new THREE.Group(); this.cabin.add(this.shell);
    const key = new THREE.DirectionalLight('#ffe9c8', 2.2); key.position.set(-2, 4, 3); this.alarm = new THREE.PointLight(RED, 0, 30, 1); this.alarm.position.set(0, 0, -1); this.cabin.add(key, new THREE.HemisphereLight('#bcd0e6', '#4a3a2a', 0.9), this.alarm);
    this.metal = mat('#4b463d'); this.trim = mat('#2d2a25'); this.hull = mat('#e8643c', { roughness: 0.5, flatShading: true });
    this.shake = 0; this.kick = 0; this.time = 0; this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.V = new THREE.Vector3(); this.S = new THREE.Vector3(); this.C = new THREE.Color(); this.axis = new THREE.Vector3();
  }
  // low: where the console begins, in pixels from the top. The ship flies toward the middle of the window, not of the screen.
  resize(w, h, low) {
    this.w = w; this.h = h; this.low = low; const tall = w < h; this.wide = tall ? 74 : 58; this.shift = (h - low) / 2; this.lens();
    const e = this.eye; e.aspect = w / h; e.updateProjectionMatrix(); this.shell.traverse(o => o.geometry?.dispose()); this.shell.clear();
    const z = 6, hv = Math.tan(25 * Math.PI / 180) * z, wv = hv * w / h, y = p => (1 - p / h * 2) * hv, a = wv * 0.965, up = hv * 0.975, c = Math.min(wv, hv) * 0.22, base = y(low), S = new THREE.Shape(), q = new THREE.Path();
    S.moveTo(-wv * 2, -hv * 2); S.lineTo(wv * 2, -hv * 2); S.lineTo(wv * 2, hv * 2); S.lineTo(-wv * 2, hv * 2);
    q.moveTo(-a + c * 0.5, base); q.lineTo(-a, base + c * 0.5); q.lineTo(-a, up - c); q.lineTo(-a + c, up); q.lineTo(a - c, up); q.lineTo(a, up - c); q.lineTo(a, base + c * 0.5); q.lineTo(a - c * 0.5, base); q.closePath(); S.holes.push(q);
    const add = (g, m, x, yy, zz) => { const o = new THREE.Mesh(g, m); o.position.set(x, yy, zz); this.shell.add(o); return o; };
    add(new THREE.ExtrudeGeometry(S, { depth: 0.25, bevelSize: 0.04, bevelThickness: 0.05, bevelSegments: 2 }), this.metal, 0, 0, -z - 0.25);
    add(new THREE.BoxGeometry(wv * 2.2, 0.1, 0.2), this.trim, 0, base - 0.04, -z + 0.08);
    if (!tall) for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.07, (up - base) * 1.25, 0.12), this.trim, s * a * 0.66, (up + base) / 2, -z - 0.05).rotation.z = s * 0.32;
    // the nose of the ship, just over the console
    const nose = add(new THREE.ConeGeometry(0.75, 3.6, 8), this.hull, 0, base * 1.83 + 0.3, -11); nose.rotation.x = -Math.PI / 2 + 0.12; nose.scale.z = 0.5;
  }
  lens() { const c = this.cam; c.fov = this.wide + this.kick * 9; c.aspect = this.w / this.h; c.setViewOffset(this.w, this.h, 0, this.shift, this.w, this.h); }
  burst(p, color, count, power) { const c = new THREE.Color(color); for (let i = 0; i < count; i++) { const b = this.bits[this.bi = (this.bi + 1) % BITS]; b.p = new THREE.Vector3(p.x, p.y, p.z); b.v = new THREE.Vector3().randomDirection().multiplyScalar(power * (0.3 + Math.random())); b.c = c; b.l = b.m = 0.5 + Math.random() * 0.9; } }

  draw(dt, e) {
    this.time += dt; const f = e.f, T = this.time, c = this.cam, still = e.over ? 0.15 : 1;
    this.shake = Math.max(0, this.shake - dt * 1.7); const sh = Math.min(1, this.shake) ** 2 * 0.05, j = () => (Math.random() - 0.5) * sh;
    this.kick += ((e.stick.boost && !e.over ? 1 : 0) - this.kick) * Math.min(1, dt * 4); this.lens();
    c.quaternion.setFromRotationMatrix(this.M.makeBasis(this.V.copy(e.r), this.S.copy(e.u), this.axis.copy(e.f).negate())); c.rotateX(j()); c.rotateY(j()); c.rotateZ(e.roll + j()); c.updateMatrixWorld();

    const n = [0, 0, 0, 0];
    for (const q of e.rocks) {
      const m = this.stones[q.look], d = Math.hypot(q.x, q.y, q.z), i = n[q.look]++; this.V.set(q.x, q.y, q.z);
      this.Q.setFromAxisAngle(this.axis.set(...axisOf(q)), angleOf(q, e.t)); this.S.setScalar(q.r * Math.min(1, (FAR - d) / 45 + 0.02));
      m.setMatrixAt(i, this.M.compose(this.V, this.Q, this.S)); this.C.setHSL(0.06 + q.tone * 0.04, 0.12 + q.tone * 0.16, 0.36 + q.tone * 0.2); m.setColorAt(i, this.C);
    }
    this.stones.forEach((m, i) => { m.count = n[i]; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; });

    const v = e.speed * still, A = this.dustG.attributes.position, len = 0.012 * v + 0.15, wrap = x => x - BOX * Math.round(x / BOX);
    this.dust.forEach((p, i) => { p.set(wrap(p.x - f.x * v * dt), wrap(p.y - f.y * v * dt), wrap(p.z - f.z * v * dt)); A.setXYZ(i * 2, p.x, p.y, p.z); A.setXYZ(i * 2 + 1, p.x + f.x * len, p.y + f.y * len, p.z + f.z * len); }); A.needsUpdate = true;

    const g = e.ring; this.ring.visible = !!g; if (g) { this.ring.position.set(g.x, g.y, g.z); this.ring.lookAt(g.x + g.nx, g.y + g.ny, g.z + g.nz); this.spokes.rotation.z = T * 0.8; }
    const P = this.bitG.attributes; this.bits.forEach((b, i) => { b.l -= dt; if (b.l <= 0) { P.position.setXYZ(i, 0, 9999, 0); return; } b.p.addScaledVector(b.v, dt); b.p.x -= f.x * v * dt * 0.6; b.p.y -= f.y * v * dt * 0.6; b.p.z -= f.z * v * dt * 0.6; const k = b.l / b.m; P.position.setXYZ(i, b.p.x, b.p.y, b.p.z); P.color.setXYZ(i, b.c.r * k, b.c.g * k, b.c.b * k); }); P.position.needsUpdate = P.color.needsUpdate = true;

    // The cabin leans a little against the turn, which gives it weight.
    this.shell.rotation.z = -e.roll * 0.02 + j(); this.shell.position.set(-e.turn * 0.05 + j() * 4, -e.nose * 0.05 + j() * 4, 0);
    this.alarm.intensity = e.over ? 3 : e.warned.length ? 14 * (0.55 + 0.45 * Math.sin(T * 14)) : 0;
    const r = this.r; r.render(this.scene, c); r.autoClear = false; r.clearDepth(); r.render(this.cabin, this.eye); r.autoClear = true;
  }

  // ---- the glass: marks over the world ----
  // Where something is on the screen, and whether it is behind.
  spot(p) { const v = this.V.set(p.x, p.y, p.z).applyMatrix4(this.cam.matrixWorldInverse), behind = v.z > -0.5, x = v.x, y = v.y; v.applyMatrix4(this.cam.projectionMatrix); return { x: (v.x + 1) / 2 * this.w, y: (1 - v.y) / 2 * this.h, behind, a: Math.atan2(-y, x) }; }
  glass(g, e, top) {
    const { w, h, low } = this, cx = w / 2, cy = low / 2, unit = low / 2 / Math.tan(this.cam.fov * Math.PI / 360) * h / low; g.clearRect(0, 0, w, h); if (e.over) return;
    g.lineCap = 'round'; g.lineWidth = 2; g.strokeStyle = '#fff3d6b0'; g.beginPath(); g.arc(cx, cy, 7, 0, 7); for (const s of [-1, 1]) { g.moveTo(cx + s * 7, cy); g.lineTo(cx + s * 20, cy); } g.moveTo(cx, cy - 7); g.lineTo(cx, cy - 13); g.stroke();
    // the dot shows how far the ship is being steered, so the middle is easy to find by eye
    const { x: sx, y: sy } = e.stick; if (sx || sy) { g.fillStyle = '#ffc21a'; g.beginPath(); g.arc(cx + sx * 42, cy - sy * 42, 4.5, 0, 7); g.fill(); }
    if (e.safe) { g.save(); g.globalAlpha = Math.min(1, e.safe) * (0.55 + 0.35 * Math.sin(this.time * 9)); g.strokeStyle = '#fff3d6'; g.lineWidth = 5; g.beginPath(); g.roundRect(14, top + 4, w - 28, low - top - 18, 26); g.stroke(); g.fillStyle = '#fff3d6'; g.font = '800 15px Rubik'; g.textAlign = 'center'; g.fillText('Shield', cx, low - Math.max(40, low * 0.14)); g.restore(); }
    // red corners: this one hits if nothing changes
    for (const q of e.warned) {
      const s = this.spot(q); if (s.behind) continue; const d = Math.hypot(q.x, q.y, q.z), r = Math.max(13, Math.min(low * 0.6, q.r / d * unit * 1.25)), l = r * 0.45; g.strokeStyle = RED; g.lineWidth = q.warn < 1.2 ? 5 : 3; g.beginPath();
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.moveTo(s.x + a * r, s.y + b * (r - l)); g.lineTo(s.x + a * r, s.y + b * r); g.lineTo(s.x + a * (r - l), s.y + b * r); } g.stroke();
    }
    if (e.ring) {
      const s = this.spot(e.ring), m = 30, x0 = m, x1 = w - m, y0 = top + 16, y1 = low - m; g.fillStyle = BLUE; g.font = '800 15px Rubik'; g.textAlign = 'center'; const far = Math.round(Math.hypot(e.ring.x, e.ring.y, e.ring.z));
      if (!s.behind && s.x > x0 && s.x < x1 && s.y > y0 && s.y < y1) { const r = RING * 1.35 / far * unit; if (far > 60) g.fillText(far, s.x, Math.min(y1, s.y + r + 18)); }
      else { const dx = Math.cos(s.a), dy = Math.sin(s.a), k = Math.min(dx ? ((dx > 0 ? x1 : x0) - cx) / dx : 1e9, dy ? ((dy > 0 ? y1 : y0) - cy) / dy : 1e9); g.save(); g.translate(cx + dx * k, cy + dy * k); g.rotate(s.a); g.beginPath(); g.moveTo(17, 0); g.lineTo(-9, -14); g.lineTo(-3, 0); g.lineTo(-9, 14); g.fill(); g.restore(); }
    }
  }
}

// ---- instruments, drawn on small round canvases ----
export function horizon(g, s, e) {
  const c = s / 2, pitch = Math.asin(Math.max(-1, Math.min(1, e.f.y))), roll = Math.atan2(e.r.y, e.u.y) + e.roll; g.save(); g.clearRect(0, 0, s, s); g.beginPath(); g.arc(c, c, c, 0, 7); g.clip(); g.translate(c, c); g.rotate(roll); const k = s * 0.75, y = pitch * k;
  g.fillStyle = '#3f8fc9'; g.fillRect(-s, -s * 2 + y, s * 2, s * 2); g.fillStyle = '#8a5a34'; g.fillRect(-s, y, s * 2, s * 2); g.strokeStyle = '#fff'; g.lineWidth = s * 0.02; g.beginPath(); g.moveTo(-s, y); g.lineTo(s, y);
  for (let i = -4; i <= 4; i++) if (i) { const l = s * (i % 2 ? 0.09 : 0.17); g.moveTo(-l, y - i * 0.2 * k); g.lineTo(l, y - i * 0.2 * k); } g.stroke(); g.restore();
  g.strokeStyle = '#ffc21a'; g.lineWidth = s * 0.045; g.lineCap = 'round'; g.beginPath(); g.moveTo(s * 0.2, c); g.lineTo(s * 0.38, c); g.lineTo(c, s * 0.59); g.lineTo(s * 0.62, c); g.lineTo(s * 0.8, c); g.stroke();
}
export function radar(g, s, e) {
  const c = s / 2, R = 200, { r, u, f } = e; g.clearRect(0, 0, s, s); g.save(); g.beginPath(); g.arc(c, c, c, 0, 7); g.clip(); g.fillStyle = '#08160f'; g.fillRect(0, 0, s, s);
  g.strokeStyle = '#2c6b48'; g.lineWidth = s * 0.012; g.beginPath(); for (const q of [0.5, 0.96]) { g.moveTo(c + c * q, c); g.arc(c, c, c * q, 0, 7); } g.moveTo(c, c); g.lineTo(c - s * 0.32, 0); g.moveTo(c, c); g.lineTo(c + s * 0.32, 0); g.stroke();
  const at = p => [c + (p.x * r.x + p.y * r.y + p.z * r.z) / R * c, c - (p.x * f.x + p.y * f.y + p.z * f.z) / R * c];
  for (const q of e.rocks) { if (Math.abs(q.x * u.x + q.y * u.y + q.z * u.z) > 45 + q.r || Math.hypot(q.x, q.y, q.z) > R) continue; const [x, y] = at(q); g.fillStyle = q.warn ? RED : '#6fd39a'; g.beginPath(); g.arc(x, y, Math.max(s * (q.warn ? 0.035 : 0.015), q.r / R * c), 0, 7); g.fill(); }
  if (e.ring) { let [x, y] = at(e.ring); const d = Math.hypot(x - c, y - c), m = c * 0.86; if (d > m) { x = c + (x - c) / d * m; y = c + (y - c) / d * m; } g.strokeStyle = BLUE; g.lineWidth = s * 0.035; g.beginPath(); g.arc(x, y, s * 0.045, 0, 7); g.stroke(); }
  g.fillStyle = '#ffc21a'; g.beginPath(); g.moveTo(c, c - s * 0.07); g.lineTo(c + s * 0.05, c + s * 0.05); g.lineTo(c - s * 0.05, c + s * 0.05); g.fill(); g.restore();
}
