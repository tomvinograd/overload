// What the asteroid flight looks like: space all around, the rocks, the rings, the cabin, and the instruments.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Sea, Wet } from './sea.js'; import { TunnelScene, LaunchScene, DarkScene } from './scenes.js'; import { HerdScene, KnockScene } from './scenes2.js'; import { SlingScene, BeamScene, RopeScene, LandScene, TailScene, SongScene } from './scenes3.js'; import { SlideScene, GuardScene, CraneScene, SneakScene } from './scenes4.js';
const SCENES = { tunnel: TunnelScene, launch: LaunchScene, dark: DarkScene, 'dark-knock': KnockScene, herd: HerdScene, sling: SlingScene, beam: BeamScene, rope: RopeScene, land: LandScene, tail: TailScene, song: SongScene, slide: SlideScene, guard: GuardScene, crane: CraneScene, sneak: SneakScene };
import { FAR, MOST, RING, GATE, surface, axisOf, angleOf } from './flight.js';

const PLAIN = { ground: ['#04201f', '#1f5114', '#4dbfa6'], dial: '#3f9a68' }, GOALS = { door: { k: 3 }, hole: { k: 2, s: 1.35 }, lantern: { k: 1, col: '#ffd27a' }, sun: { k: 1, col: '#ff5a26', moss: 1 }, sea: { skin: 'sea' }, quiet: { k: 1, col: '#4fd8c4', moss: 1 }, ice: { skin: 'ice' } }, CREAM = '#fff3d6';
const BEHIND = 7;     // the other ship is drawn a little farther away, so that the door is in front of the nose when the ships touch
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
    const dome = view.dome.clone(); dome.renderOrder = -5; S.add(dome);
    // A planet that is always below, wherever the ship points: overhead means upside down. It is drawn behind everything that flies.
    this.ground = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { at: { value: new THREE.Vector2() }, low: { value: new THREE.Color() }, high: { value: new THREE.Color() }, rim: { value: new THREE.Color() } },
      vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 d;uniform vec2 at;uniform vec3 low,high,rim;float h(vec2 p){p=fract(p*vec2(.1031,.1137));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
        float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
        void main(){vec3 v=normalize(d);const float D=1.0038;float b=D*v.y,q=b*b-(D*D-1.),e=-.087-v.y;
        if(e<0.){float a=exp(e*22.);if(a<.02)discard;gl_FragColor=vec4(pow(rim,vec3(.6))*a*.6,a*.6);return;}
        float t=-b-sqrt(max(q,0.));vec2 p=v.xz*t+at+7.;float far=smoothstep(.0,.06,t);
        float land=n(p*160.)*.55+n(p*430.)*.3+mix(n(p*1300.),.5,far)*.15,cloud=n(p*230.+40.)*.6+mix(n(p*800.+9.),.5,far)*.4;
        vec3 c=mix(low,high,smoothstep(.42,.58,land));c=mix(c,vec3(.42,.55,.5),smoothstep(.55,.82,cloud)*.6);
        c=mix(c,rim*1.15,exp(-e*14.)*.75);gl_FragColor=vec4(pow(c,vec3(.8)),1.);}`, transparent: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
    const planet = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 24), this.ground); planet.renderOrder = -3; S.add(planet); this.planet = planet; this.places = {};
    const sunAt = new THREE.Vector3(-0.55, 0.42, -0.72), sun = new THREE.DirectionalLight('#ffe6c4', 3.4); sun.position.copy(sunAt); this.day = [sun, new THREE.HemisphereLight('#6d8fc4', '#2a1c18', 0.75)]; S.add(...this.day);
    const disc = new THREE.Sprite(new THREE.SpriteMaterial({ map: view.glow, color: '#ffe9c0', blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); disc.position.copy(sunAt).multiplyScalar(560); disc.scale.setScalar(190); S.add(disc); this.others = [disc];
    const far = [], bright = [], v = new THREE.Vector3(); for (let i = 0; i < 2200; i++) { v.randomDirection().multiplyScalar(570); const q = Math.random() ** 3; far.push(v.x, v.y, v.z); bright.push(0.25 + q, 0.28 + q, 0.34 + q); }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(far, 3)); fg.setAttribute('color', new THREE.Float32BufferAttribute(bright, 3));
    const stars = new THREE.Points(fg, new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, vertexColors: true, toneMapped: false, depthWrite: false })); stars.renderOrder = -4; S.add(stars);
    // Worlds far away: they show the pilot that the ship really turned.
    for (const [skin, x, y, z, s] of [['gas', 0.5, 0.2, -0.85, 95], ['sea', -0.8, 0.24, 0.6, 60], ['earth', 0.9, 0.3, 0.45, 38]]) { const o = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), mat('#ffffff', { map: view.skins[skin], roughness: 1, metalness: 0 })); o.position.set(x, y, z).normalize().multiplyScalar(520); o.scale.setScalar(s); o.rotation.z = 0.35; o.renderOrder = -4; S.add(o); this.others.push(o); }
    // Where a flight of the campaign goes to: a world, or one of the sights of the campaign. Drawn behind everything that flies.
    const flat = { depthTest: false, depthWrite: false }, sight = view.wonderMat.clone(); Object.assign(sight, flat, { transparent: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
    this.sight = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), sight); this.world = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), mat('#ffffff', { ...flat, roughness: 1, metalness: 0, emissive: '#ffffff', emissiveIntensity: 0.3 })); this.skins = view.skins;
    for (const o of [this.sight, this.world]) { o.renderOrder = -2; o.visible = false; o.frustumCulled = false; S.add(o); } this.dress();

    // the last shape is for the giants
    this.stones = [stone(2, 0), stone(2, 1), stone(2, 2), stone(3, 3)].map(g => { const m = new THREE.InstancedMesh(g, mat('#ffffff', { roughness: 0.95, metalness: 0, flatShading: true }), MOST); m.frustumCulled = false; m.setColorAt(0, new THREE.Color()); S.add(m); return m; });
    const dg = this.dustG = new THREE.BufferGeometry(); this.dust = Array.from({ length: DUST }, () => new THREE.Vector3((Math.random() - 0.5) * BOX, (Math.random() - 0.5) * BOX, (Math.random() - 0.5) * BOX)); dg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DUST * 6), 3));
    const dust = new THREE.LineSegments(dg, new THREE.LineBasicMaterial({ color: '#a9c4e8', transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false })); dust.frustumCulled = false; S.add(dust);

    const lit = new THREE.MeshBasicMaterial({ color: BLUE, toneMapped: false }), ring = this.ring = new THREE.Group(); ring.add(new THREE.Mesh(new THREE.TorusGeometry(RING, 0.8, 10, 64), lit));
    this.spokes = new THREE.Group(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, o = new THREE.Mesh(new THREE.BoxGeometry(1.2, 3, 1.2), lit); o.position.set(Math.cos(a) * (RING + 2.4), Math.sin(a) * (RING + 2.4), 0); o.rotation.z = a - Math.PI / 2; this.spokes.add(o); } ring.add(this.spokes); S.add(ring); this.lit = lit;
    this.next = new THREE.Mesh(ring.children[0].geometry, new THREE.MeshBasicMaterial({ color: CREAM, transparent: true, opacity: 0.35, toneMapped: false })); S.add(this.next);   // the ring after this one
    this.olds = Array.from({ length: 8 }, () => { const o = this.next.clone(); o.visible = false; S.add(o); return o; });      // the missed ones: they stay where they are

    // Knock's ship, seen from its door: it turns, and the door goes round with it.
    const M = this.mate = new THREE.Group(), teal = mat('#45c4b0', { roughness: 0.45, flatShading: true, emissive: '#1d6a5e', emissiveIntensity: 0.8 }), dark = mat('#2c525a', { emissive: '#14282d', emissiveIntensity: 0.9 }), part = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); M.add(o); return o; };
    part(new THREE.CylinderGeometry(5.5, 7.5, 16, 9).rotateX(Math.PI / 2), teal, 0, 0, -8); part(new THREE.TorusGeometry(14.5, 1.5, 8, 9), teal, 0, 0, -3); part(new THREE.SphereGeometry(3.4, 20, 14), new THREE.MeshBasicMaterial({ color: '#ffd9a0', toneMapped: false }), 0, 0, -0.5);
    for (let i = 1; i < 3; i++) { const a = i * 2.094, o = part(new THREE.BoxGeometry(15, 2, 3), dark, Math.cos(a) * 7.5, Math.sin(a) * 7.5, -3); o.rotation.z = a; } part(new THREE.BoxGeometry(8, 2.4, 4), dark, 5, 0, -3);
    this.hatch = new THREE.Group(); M.add(this.hatch); const door = (g, m, z) => { const o = new THREE.Mesh(g, m); o.position.z = z; this.hatch.add(o); return o; }; door(new THREE.CylinderGeometry(4.6, 4.6, 5, 24).rotateX(Math.PI / 2), dark, -2.8); door(new THREE.CircleGeometry(3.5, 32), new THREE.MeshBasicMaterial({ color: '#0a1418' }), -0.2);
    this.frame = door(new THREE.TorusGeometry(3.6, 0.42, 10, 40), new THREE.MeshBasicMaterial({ color: CREAM, toneMapped: false }), 0); M.visible = false; S.add(M);
    this.sea = new Sea(S); this.wet = new Wet(); this.drip = 0;

    this.bits = Array.from({ length: BITS }, () => ({ l: 0 })); this.bi = 0; const bg = this.bitG = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(BITS * 3), 3)); bg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(BITS * 3), 3));
    const bits = new THREE.Points(bg, new THREE.PointsMaterial({ size: 3, map: view.glow, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); bits.frustumCulled = false; S.add(bits);

    // The cabin is drawn on top, with a camera of its own: it stays still while the world turns.
    this.cabin = new THREE.Scene(); this.eye = new THREE.PerspectiveCamera(50, 1, 0.1, 100); this.shell = new THREE.Group(); this.cabin.add(this.shell);
    const key = new THREE.DirectionalLight('#ffe9c8', 2.2); key.position.set(-2, 4, 3); this.alarm = new THREE.PointLight(RED, 0, 30, 1); this.alarm.position.set(0, 0, -1); this.cabin.add(key, new THREE.HemisphereLight('#bcd0e6', '#4a3a2a', 0.9), this.alarm);
    // The controls have a longer lens (nothing at the edge of a wide screen looks stretched) and do not lean, so they stay under the finger.
    this.desk = new THREE.Scene(); this.near = new THREE.PerspectiveCamera(14, 1, 1, 100); const lamp = key.clone(); this.desk.add(lamp, new THREE.HemisphereLight('#d5e2f0', '#5a4a3a', 1.1)); this.tools = new THREE.Group(); this.desk.add(this.tools);
    this.metal = mat('#4b463d'); this.trim = mat('#2d2a25'); this.hull = mat('#e8643c', { roughness: 0.5, flatShading: true });
    this.gold = mat('#ffc21a', { roughness: 0.32, metalness: 0, emissive: '#ffb000', emissiveIntensity: 0.22 }); this.rubber = mat('#15161a', { roughness: 0.85, metalness: 0 }); this.steel = mat('#a8a295', { roughness: 0.35, metalness: 0.55 }); this.hand = { x: 0, y: 0 }; this.lean = { x: 0, y: 0 }; this.dials = {};
    this.shake = 0; this.kick = 0; this.time = 0; this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.V = new THREE.Vector3(); this.S = new THREE.Vector3(); this.C = new THREE.Color(); this.axis = new THREE.Vector3();
  }
  // The special parts of the campaign have pictures of their own (scenes.js), made when they are first needed.
  own(e) { return e.scene ? this.places[e.place || e.scene] ||= new SCENES[e.place || e.scene](this.scene, this) : null; }
  // trip: a flight of the campaign (see TRIPS in story.js); without one, the usual sky.
  dress(trip) {
    const l = this.look = trip?.look || PLAIN, U = this.ground.uniforms, P = this.to = trip ? GOALS[trip.goal] : null; ['low', 'high', 'rim'].forEach((n, i) => U[n].value.set(l.ground[i])); for (const o of this.others) o.visible = !trip; this.lit?.color.set(trip ? CREAM : BLUE);
    this.sight.visible = !!P?.k; this.world.visible = !!P?.skin; if (P?.skin) { this.world.material.map = this.world.material.emissiveMap = this.skins[P.skin]; this.world.material.needsUpdate = true; }
    if (P?.k) { const V = this.sight.material.uniforms; V.k.value = P.k; V.moss.value = P.moss || 0; if (P.col) V.col.value.set(P.col); }
  }
  // low: where the console begins, in pixels from the top. The ship flies toward the middle of the window, not of the screen.
  // boxes: where the stick, Boost and the dials are on the screen, so that a finger lands on the thing it sees.
  resize(w, h, low, boxes) {
    this.w = w; this.h = h; this.low = low; const tall = w < h; this.wide = tall ? 74 : 58; this.shift = (h - low) / 2; this.lens();
    const e = this.eye; e.aspect = w / h; e.updateProjectionMatrix(); this.shell.traverse(o => o.geometry?.dispose()); this.shell.clear(); this.tools.traverse(o => o.geometry?.dispose()); this.tools.clear(); this.near.aspect = w / h; this.near.updateProjectionMatrix();
    const z = 6, hv = Math.tan(25 * Math.PI / 180) * z, wv = hv * w / h, y = p => (1 - p / h * 2) * hv, a = wv * 0.965, up = hv * 0.975, c = Math.min(wv, hv) * 0.22, base = y(low), S = new THREE.Shape(), q = new THREE.Path();
    S.moveTo(-wv * 2, -hv * 2); S.lineTo(wv * 2, -hv * 2); S.lineTo(wv * 2, hv * 2); S.lineTo(-wv * 2, hv * 2);
    q.moveTo(-a + c * 0.5, base); q.lineTo(-a, base + c * 0.5); q.lineTo(-a, up - c); q.lineTo(-a + c, up); q.lineTo(a - c, up); q.lineTo(a, up - c); q.lineTo(a, base + c * 0.5); q.lineTo(a - c * 0.5, base); q.closePath(); S.holes.push(q);
    const add = (g, m, x, yy, zz) => { const o = new THREE.Mesh(g, m); o.position.set(x, yy, zz); this.shell.add(o); return o; };
    add(new THREE.ExtrudeGeometry(S, { depth: 0.25, bevelSize: 0.04, bevelThickness: 0.05, bevelSegments: 2 }), this.metal, 0, 0, -z - 0.25);
    add(new THREE.BoxGeometry(wv * 2.2, 0.1, 0.2), this.trim, 0, base - 0.04, -z + 0.08);
    if (!tall) for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.07, (up - base) * 1.25, 0.12), this.trim, s * a * 0.66, (up + base) / 2, -z - 0.05).rotation.z = s * 0.32;
    // the nose of the ship, just over the console
    const nose = add(new THREE.ConeGeometry(0.75, 3.6, 8), this.hull, 0, base * 1.83 + 0.3, -11); nose.rotation.x = -Math.PI / 2 + 0.12; nose.scale.z = 0.5;
    // The controls, built into the console: a place on the screen, at a depth, in the units of the cabin.
    const put = (g, m, x, yy, zz) => { const o = new THREE.Mesh(g, m); o.position.set(x, yy, zz); this.tools.add(o); return o; }, T = Math.tan(7 * Math.PI / 180), at = (b, d) => { const k = 2 * T * d / h; return { x: (b.left + b.width / 2 - w / 2) * k, y: (h / 2 - b.top - b.height / 2) * k, w: b.width * k, h: b.height * k }; };
    this.gauges = []; for (const name of ['horizon', 'radar']) {
      const b = boxes[name]; if (!b.width) continue; const p = at(b, 20.7), r = p.w / 2, t = this.dials[name] ||= Object.assign(new THREE.CanvasTexture(boxes.canvas(name)), { colorSpace: THREE.SRGBColorSpace });
      this.gauges.push(put(new THREE.CylinderGeometry(r * 1.13, r * 1.2, 0.14, 40).rotateX(Math.PI / 2), this.trim, p.x, p.y, -20.8), put(new THREE.TorusGeometry(r * 1.04, r * 0.085, 12, 48), this.steel, p.x, p.y, -20.71), put(new THREE.CircleGeometry(r, 48), this.glassy(t), p.x, p.y, -20.7));
    }
    if (boxes.speed.width) { const p = at(boxes.speed, 20.8); this.gauges.push(put(new RoundedBoxGeometry(p.w * 1.35, p.h * 1.3, 0.12, 3, 0.04), this.rubber, p.x, p.y, -20.86)); }
    { const p = at(boxes.boost, 20.6), m = Math.min(p.w, p.h) * 0.14; put(new RoundedBoxGeometry(p.w + m, p.h + m, 0.2, 3, 0.06), this.rubber, p.x, p.y, -20.86); this.push = put(new RoundedBoxGeometry(p.w * 0.95, p.h * 0.88, 0.3, 4, 0.08), this.gold, p.x, p.y, -20.75); this.push.rotation.x = -0.16; }
    { // the stick leans out of the console toward the pilot; its ball is where the finger is
      const p = at(boxes.stick, 20), H = p.w * 0.5, g = this.lever = new THREE.Group(), N = this.out = new THREE.Vector3(0, Math.sin(0.65), Math.cos(0.65)), foot = new THREE.Vector3(p.x, p.y, -20).addScaledVector(N, -H), face = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), N);
      const plate = (g, m, up) => { const o = put(g, m, 0, 0, 0); o.position.copy(foot).addScaledVector(N, up); o.quaternion.copy(face); };
      plate(new THREE.CylinderGeometry(p.w * 0.42, p.w * 0.45, 0.12, 48).rotateX(Math.PI / 2), this.trim, -0.02); plate(new THREE.TorusGeometry(p.w * 0.4, p.w * 0.022, 10, 56), this.steel, 0.05);
      const part = (g2, m, z2) => { const o = new THREE.Mesh(g2, m); o.position.z = z2; g.add(o); }; for (let i = 0; i < 4; i++) part(new THREE.TorusGeometry(p.w * (0.25 - i * 0.045), p.w * 0.05, 10, 32), this.rubber, 0.05 + i * p.w * 0.055);
      part(new THREE.CylinderGeometry(p.w * 0.05, p.w * 0.065, H, 20).rotateX(Math.PI / 2), this.steel, H / 2); part(new THREE.SphereGeometry(p.w * 0.215, 40, 28), this.gold, H); g.position.copy(foot); this.tools.add(g);
    }
  }
  glassy(map) { return map.userData.m ||= new THREE.MeshBasicMaterial({ map, toneMapped: false }); }
  // The hand on the stick and on Boost.
  controls(dt, e) {
    const k = Math.min(1, dt * 22), l = this.lean; l.x += (this.hand.x - l.x) * k; l.y += (this.hand.y - l.y) * k; const N = this.out;
    this.lever.quaternion.setFromUnitVectors(this.V.set(0, 0, 1), this.S.set(l.x * 0.8, N.y + l.y * 0.8 * N.z, N.z - l.y * 0.8 * N.y).normalize());
    this.push.position.z += ((e.stick.boost ? -20.79 : -20.75) - this.push.position.z) * k;
  }
  lens() { const c = this.cam; c.fov = this.wide + this.kick * 9; c.aspect = this.w / this.h; c.setViewOffset(this.w, this.h, 0, this.shift, this.w, this.h); }
  burst(p, color, count, power) { const c = new THREE.Color(color); for (let i = 0; i < count; i++) { const b = this.bits[this.bi = (this.bi + 1) % BITS]; b.p = new THREE.Vector3(p.x, p.y, p.z); b.v = new THREE.Vector3().randomDirection().multiplyScalar(power * (0.3 + Math.random())); b.c = c; b.l = b.m = 0.5 + Math.random() * 0.9; } }

  draw(dt, e) {
    this.time += dt; const f = e.f, T = this.time, c = this.cam, still = e.over && !e.arrived ? 0.15 : 1;
    this.shake = Math.max(0, this.shake - dt * 1.7); const sh = Math.min(1, this.shake) ** 2 * 0.05, j = () => (Math.random() - 0.5) * sh;
    this.kick += ((e.mate || (e.scene && e.scene !== 'tunnel') ? 0 : e.arrived ? 2.2 : e.stick.boost && !e.over ? 1 : 0) - this.kick) * Math.min(1, dt * 4); this.lens();
    c.quaternion.setFromRotationMatrix(this.M.makeBasis(this.V.copy(e.r), this.S.copy(e.u), this.axis.copy(e.f).negate())); { const l = this.own(e)?.look?.(e); if (l) { c.rotateY(-l[0]); c.rotateX(l[1]); } } c.rotateX(j()); c.rotateY(j()); c.rotateZ(e.roll + j()); c.updateMatrixWorld();

    const n = [0, 0, 0, 0];
    for (const q of e.rocks) {
      const m = this.stones[q.look], d = Math.hypot(q.x, q.y, q.z), i = n[q.look]++; this.V.set(q.x, q.y, q.z);
      this.Q.setFromAxisAngle(this.axis.set(...axisOf(q)), angleOf(q, e.t)); this.S.setScalar(q.r * Math.min(1, (FAR - d) / 45 + 0.02));
      m.setMatrixAt(i, this.M.compose(this.V, this.Q, this.S)); if (this.look.rock) { const [a, b, l] = this.look.rock; this.C.setHSL(a + q.tone * 0.04, b + q.tone * 0.1, l + q.tone * 0.2); } else this.C.setHSL(0.06 + q.tone * 0.04, 0.12 + q.tone * 0.16, 0.36 + q.tone * 0.2); m.setColorAt(i, this.C);
    }
    this.stones.forEach((m, i) => { m.count = n[i]; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; });

    const F = e.vel && e.speed > 0.5 ? { x: e.vel.x / e.speed, y: e.vel.y / e.speed, z: e.vel.z / e.speed } : f, v = e.speed * still, A = this.dustG.attributes.position, len = 0.012 * v + 0.15, wrap = x => x - BOX * Math.round(x / BOX);
    this.dust.forEach((p, i) => { p.set(wrap(p.x - F.x * v * dt), wrap(p.y - F.y * v * dt), wrap(p.z - F.z * v * dt)); A.setXYZ(i * 2, p.x, p.y, p.z); A.setXYZ(i * 2 + 1, p.x + F.x * len, p.y + F.y * len, p.z + F.z * len); }); A.needsUpdate = true;

    const own = this.own(e); this.planet.visible = !own; for (const p of Object.values(this.places)) p.show(p === own); own?.draw(dt, e, T, v); for (const l of this.day) l.visible = !own?.bare || !!own.day; this.tools.visible = !e.keys; for (const o of this.gauges) o.visible = !own?.bare; this.bare = !!own?.bare;
    this.mate.visible = !!e.mate; if (e.mate) { const m = e.mate; this.mate.position.set(m.x, m.y, m.z - BEHIND); this.mate.rotation.z = m.a; this.hatch.position.set(e.set.door, 0, 1.5); this.frame.scale.setScalar(0.92 + Math.sin(T * 5) * 0.05); }
    this.sea.draw(dt, e, T, v); if (e.sea && !e.over) {
      this.shake = Math.max(this.shake, 0.55 * (1 - e.gap / 130)); if (e.low && (this.drip -= dt) < 0) { this.drip = 0.07; const x = (Math.random() - 0.5) * 9; this.burst({ x: f.x * 16 + e.r.x * x, y: e.surf() - e.alt + 0.5, z: f.z * 16 + e.r.z * x }, '#dff6f6', 3, 4); }
    }
    if (e.goal || e.back || e.space) { const t = e.space || e.goal || e.back, d = Math.hypot(t.x, t.y, t.z), o = this.sight.visible ? this.sight : this.world; o.position.set(t.x, t.y, t.z).multiplyScalar(500 / d); if (o === this.sight) { o.lookAt(0, 0, 0); o.material.uniforms.t.value = T; } else o.rotation.y += dt * 0.03; o.scale.setScalar(500 * (o === this.sight ? 175 * (this.to.s || 1) : 100) / Math.max(d, 230)); }
    this.olds.forEach((o, i) => { const q = e.past?.[i]; if (o.visible = !!q) { o.position.set(q.x, q.y, q.z); o.lookAt(q.x + q.nx, q.y + q.ny, q.z + q.nz); o.scale.setScalar(GATE / RING); } }); const g = e.ring; const g2 = e.gates[1]; this.next.visible = !!g2; if (g2) { this.next.position.set(g2.x, g2.y, g2.z); this.next.lookAt(g2.x + g2.nx, g2.y + g2.ny, g2.z + g2.nz); this.next.scale.setScalar(GATE / RING); }
    this.ring.visible = !!g; if (g) { this.ring.scale.setScalar(e.wide / RING); this.ring.position.set(g.x, g.y, g.z); this.ring.lookAt(g.x + g.nx, g.y + g.ny, g.z + g.nz); this.spokes.rotation.z = T * 0.8; }
    const P = this.bitG.attributes; this.bits.forEach((b, i) => { b.l -= dt; if (b.l <= 0) { P.position.setXYZ(i, 0, 9999, 0); return; } b.p.addScaledVector(b.v, dt); b.p.x -= F.x * v * dt * 0.6; b.p.y -= F.y * v * dt * 0.6; b.p.z -= F.z * v * dt * 0.6; const k = b.l / b.m; P.position.setXYZ(i, b.p.x, b.p.y, b.p.z); P.color.setXYZ(i, b.c.r * k, b.c.g * k, b.c.b * k); }); P.position.needsUpdate = P.color.needsUpdate = true;

    this.ground.uniforms.at.value.x += f.x * v * dt * 4e-6; this.ground.uniforms.at.value.y += f.z * v * dt * 4e-6; this.controls(dt, e);
    // The cabin leans a little against the turn, which gives it weight.
    this.shell.rotation.z = -e.roll * 0.02 + j(); this.shell.position.set(-e.turn * 0.05 + j() * 4, -e.nose * 0.05 + j() * 4, 0);
    this.alarm.intensity = e.arrived ? 0 : e.over ? 3 : e.warned.length ? 14 * (0.55 + 0.45 * Math.sin(T * 14)) : 0;
    const r = this.r; r.render(this.scene, c); r.autoClear = false; if (!this.bare) { r.clearDepth(); r.render(this.cabin, this.eye); } r.clearDepth(); r.render(this.desk, this.near); r.autoClear = true;
  }

  // ---- the glass: marks over the world ----
  // Where something is on the screen, and whether it is behind.
  spot(p) { const v = this.V.set(p.x, p.y, p.z).applyMatrix4(this.cam.matrixWorldInverse), behind = v.z > -0.5, x = v.x, y = v.y; v.applyMatrix4(this.cam.projectionMatrix); return { x: (v.x + 1) / 2 * this.w, y: (1 - v.y) / 2 * this.h, behind, a: Math.atan2(-y, x) }; }
  glass(g, e, top) {
    const { w, h, low } = this, cx = w / 2, cy = low / 2, unit = low / 2 / Math.tan(this.cam.fov * Math.PI / 360) * h / low; g.clearRect(0, 0, w, h); if (e.over) return;
    g.lineCap = 'round'; g.lineWidth = 2; g.strokeStyle = '#fff3d6b0'; g.beginPath(); if (!e.keys) g.arc(cx, cy, 7, 0, 7); if (!e.keys) for (const s of [-1, 1]) { g.moveTo(cx + s * 7, cy); g.lineTo(cx + s * 20, cy); } if (!e.keys) { g.moveTo(cx, cy - 7); g.lineTo(cx, cy - 13); } g.stroke();
    if (e.mate) {      // docking: where the ship drifts to, and whether it is slow enough
      const a = this.spot({ ...e.touch, z: e.touch.z - BEHIND }), p = this.spot({ ...e.port, z: e.port.z - BEHIND }), good = e.off() < e.set.room, fast = e.fast(); g.save(); g.strokeStyle = g.fillStyle = fast ? RED : CREAM; g.lineWidth = good && !fast ? 6 : 3; g.shadowColor = '#000'; g.shadowBlur = 5; if (!a.behind) { g.beginPath(); g.arc(a.x, a.y, 15, 0, 7); g.moveTo(a.x + 4, a.y); g.arc(a.x, a.y, 4, 0, 7); g.stroke(); }
      g.font = '800 17px Rubik'; g.textAlign = 'center'; if (fast) g.fillText('Too fast, let go of Boost', cx, low - 74); else if (good) g.fillText('In line', cx, low - 74); g.fillStyle = CREAM; if (!p.behind && e.z > 40) g.fillText('Door', p.x, p.y - 30); g.restore();
    }
    this.own(e)?.glass(g, this, e);
    if (e.sea) {
      this.wet.draw(g, this.time - (this.dried || 0) > 0.2 ? 0 : this.time - this.dried, w, low, this.time); this.dried = this.time;
      g.save(); const n = Math.round(e.gap), near = e.gap < 90, W = Math.min(220, w * 0.5), y = low - Math.min(74, low * 0.2); g.shadowColor = '#000'; g.shadowBlur = 5; const fills = e.low && !e.boosting && e.tank < 1, say = e.open ? 'Pull up, out to space!' : !e.got && e.map.z > -420 ? 'Fly low through the map' : fills ? `Filling Boost: ${Math.round(e.tank * 100)}%` : e.tank < 0.3 ? 'Fly lower to fill Boost' : near ? 'The wave is close: Boost!' : e.under ? 'Boost, out from under the wave!' : 'Wave behind you: ' + n; g.fillStyle = near && !fills ? RED : CREAM; g.font = '800 16px Rubik'; g.textAlign = 'center'; g.fillText(say, cx, y - 8); g.shadowBlur = 0; g.fillStyle = '#0008'; g.fillRect(cx - W / 2, y, W, 7); g.fillStyle = near ? RED : CREAM; g.fillRect(cx - W / 2, y, W * Math.min(1, e.gap / 300), 7); g.restore();
    }
    if (e.safe && !e.mate && e.scene !== 'dark' && !this.bare) { g.save(); g.globalAlpha = Math.min(1, e.safe) * (0.55 + 0.35 * Math.sin(this.time * 9)); g.strokeStyle = '#fff3d6'; g.lineWidth = 5; g.beginPath(); g.roundRect(14, top + 4, w - 28, low - top - 18, 26); g.stroke(); g.fillStyle = '#fff3d6'; g.font = '800 15px Rubik'; g.textAlign = 'center'; if (!e.sea && !e.scene) g.fillText('Shield', cx, low - Math.max(40, low * 0.14)); g.restore(); }
    if (e.flipped) {   // which way is up, as an arrow around the middle
      const c = Math.cos(e.roll), s = Math.sin(e.roll), x = e.r.y * c + e.u.y * s, y = e.u.y * c - e.r.y * s; g.save(); g.translate(cx, cy); g.fillStyle = g.strokeStyle = '#fff3d6'; g.shadowColor = '#000'; g.shadowBlur = 6; g.font = '800 22px Rubik'; g.textAlign = 'center'; g.fillText('Upside down', 0, -34);
      const a = Math.atan2(-y, x); g.fillText('Up', Math.cos(a) * 90, Math.sin(a) * 90 + 8); g.rotate(a); g.lineWidth = 6; g.beginPath(); g.moveTo(26, 0); g.lineTo(50, 0); g.stroke(); g.beginPath(); g.moveTo(68, 0); g.lineTo(46, -13); g.lineTo(46, 13); g.fill(); g.restore();
    }
    // red corners: this one hits if nothing changes
    for (const q of e.sea || (e.scene && !e.marks) ? [] : e.warned) {
      const s = this.spot(q); if (s.behind) continue; const d = Math.hypot(q.x, q.y, q.z), r = Math.max(13, Math.min(low * 0.6, q.r / d * unit * 1.25)), l = r * 0.45; g.strokeStyle = RED; g.lineWidth = q.warn < 1.2 ? 5 : 3; g.beginPath();
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.moveTo(s.x + a * r, s.y + b * (r - l)); g.lineTo(s.x + a * r, s.y + b * r); g.lineTo(s.x + a * (r - l), s.y + b * r); } g.stroke();
    }
    // An arrow at the edge for what is out of sight.
    const m = 30, x0 = m, x1 = w - m, y0 = top + 16, y1 = low - m, seen = s => !s.behind && s.x > x0 && s.x < x1 && s.y > y0 && s.y < y1; g.font = '800 15px Rubik'; g.textAlign = 'center';
    const arrow = s => { const dx = Math.cos(s.a), dy = Math.sin(s.a), k = Math.min(dx ? ((dx > 0 ? x1 : x0) - cx) / dx : 1e9, dy ? ((dy > 0 ? y1 : y0) - cy) / dy : 1e9), x = cx + dx * k, y = cy + dy * k; g.save(); g.translate(x, y); g.rotate(s.a); g.beginPath(); g.moveTo(17, 0); g.lineTo(-9, -14); g.lineTo(-3, 0); g.lineTo(-9, 14); g.fill(); g.restore(); return [x - dx * 34, y - dy * 26]; };
    if (e.goal) {   // the white mark of the place to fly to
      const s = this.spot(e.goal), map = e.sea && !e.open, name = map ? 'Map' : this.name, size = map ? 14 : 105; g.save(); g.fillStyle = g.strokeStyle = CREAM; g.shadowColor = '#000'; g.shadowBlur = 5; const half = g.measureText(name).width / 2, inside = x => Math.max(14 + half, Math.min(w - 14 - half, x));
      if (e.gates.length) { /* the rings come first */ } else if (!s.behind && !map && size / Math.hypot(e.goal.x, e.goal.y, e.goal.z) * unit > low * 0.3) { /* so close that nobody can miss it */ } else if (seen(s)) { const r = Math.max(20, size / Math.hypot(e.goal.x, e.goal.y, e.goal.z) * unit); g.lineWidth = 3; g.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.45; g.moveTo(s.x + Math.cos(a) * r, s.y + Math.sin(a) * r); g.arc(s.x, s.y, r, a, a + 0.67); } g.stroke(); g.fillText(name, inside(s.x), map ? s.y - r - 10 : Math.min(y1, s.y + r + 18)); }
      else { const [x, y] = arrow(s); g.fillText(name, inside(x), y + 5); } g.restore();
    }
    if (e.ring) {
      const s = this.spot(e.ring); g.fillStyle = e.goal ? CREAM : BLUE; const far = Math.round(Math.hypot(e.ring.x, e.ring.y, e.ring.z));
      if (!seen(s)) arrow(s); else { const r = e.wide * 1.35 / far * unit; if (far > 60 && !e.goal) g.fillText(far, s.x, Math.min(y1, s.y + r + 18)); }
    }
  }
}

// ---- instruments, drawn on small round canvases ----
export function horizon(g, s, e, ground = PLAIN.dial) {
  const c = s / 2, pitch = Math.asin(Math.max(-1, Math.min(1, e.f.y))), roll = Math.atan2(e.r.y, e.u.y) + e.roll; g.save(); g.clearRect(0, 0, s, s); g.beginPath(); g.arc(c, c, c, 0, 7); g.clip(); g.translate(c, c); g.rotate(roll); const k = s * 0.75, y = pitch * k;
  g.fillStyle = '#17264d'; g.fillRect(-s, -s * 2 + y, s * 2, s * 2); g.fillStyle = ground; g.fillRect(-s, y, s * 2, s * 2); g.strokeStyle = '#fff'; g.lineWidth = s * 0.02; g.beginPath(); g.moveTo(-s, y); g.lineTo(s, y);
  for (let i = -4; i <= 4; i++) if (i) { const l = s * (i % 2 ? 0.09 : 0.17); g.moveTo(-l, y - i * 0.2 * k); g.lineTo(l, y - i * 0.2 * k); } g.stroke(); g.restore();
  g.strokeStyle = '#ffc21a'; g.lineWidth = s * 0.045; g.lineCap = 'round'; g.beginPath(); g.moveTo(s * 0.2, c); g.lineTo(s * 0.38, c); g.lineTo(c, s * 0.59); g.lineTo(s * 0.62, c); g.lineTo(s * 0.8, c); g.stroke();
}
export function radar(g, s, e) {
  const c = s / 2, R = 200, { r, u, f } = e; g.clearRect(0, 0, s, s); g.save(); g.beginPath(); g.arc(c, c, c, 0, 7); g.clip(); g.fillStyle = '#08160f'; g.fillRect(0, 0, s, s);
  g.strokeStyle = '#2c6b48'; g.lineWidth = s * 0.012; g.beginPath(); for (const q of [0.5, 0.96]) { g.moveTo(c + c * q, c); g.arc(c, c, c * q, 0, 7); } g.moveTo(c, c); g.lineTo(c - s * 0.32, 0); g.moveTo(c, c); g.lineTo(c + s * 0.32, 0); g.stroke();
  const at = p => [c + (p.x * r.x + p.y * r.y + p.z * r.z) / R * c, c - (p.x * f.x + p.y * f.y + p.z * f.z) / R * c];
  for (const q of e.rocks) { if (Math.abs(q.x * u.x + q.y * u.y + q.z * u.z) > 45 + q.r || Math.hypot(q.x, q.y, q.z) > R) continue; const [x, y] = at(q); g.fillStyle = q.warn ? RED : '#6fd39a'; g.beginPath(); g.arc(x, y, Math.max(s * (q.warn ? 0.035 : 0.015), q.r / R * c), 0, 7); g.fill(); }
  if (e.mate) { const p = at({ x: e.port.x * 4, y: 0, z: e.port.z }); g.strokeStyle = CREAM; g.lineWidth = s * 0.035; g.beginPath(); g.arc(p[0], Math.max(c * 0.14, p[1]), s * 0.045, 0, 7); g.stroke(); }
  if (e.sea) { const a = at({ x: -400, y: 0, z: e.gap }), b = at({ x: 400, y: 0, z: e.gap }); g.strokeStyle = e.gap < 90 ? RED : '#9fd8de'; g.lineWidth = s * 0.05; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); g.lineCap = 'round'; for (const q of e.swells) { g.strokeStyle = q.warn ? RED : q.h > 40 ? '#e8fbfb' : '#3f8f98'; g.lineWidth = s * (q.h > 40 ? 0.045 : 0.025); g.beginPath(); g.moveTo(...at({ x: q.x - q.w * 0.75, y: 0, z: q.z })); g.lineTo(...at({ x: q.x + q.w * 0.75, y: 0, z: q.z })); g.stroke(); } }
  if (e.goal && !e.ring) { const [x, y] = at(e.goal), a = Math.atan2(y - c, x - c); g.fillStyle = CREAM; g.beginPath(); g.arc(c + Math.cos(a) * c * 0.88, c + Math.sin(a) * c * 0.88, s * 0.045, 0, 7); g.fill(); }
  if (e.ring) { let [x, y] = at(e.ring); const d = Math.hypot(x - c, y - c), m = c * 0.86; if (d > m) { x = c + (x - c) / d * m; y = c + (y - c) / d * m; } g.strokeStyle = e.goal ? CREAM : BLUE; g.lineWidth = s * 0.035; g.beginPath(); g.arc(x, y, s * 0.045, 0, 7); g.stroke(); }
  g.fillStyle = '#ffc21a'; g.beginPath(); g.moveTo(c, c - s * 0.07); g.lineTo(c + s * 0.05, c + s * 0.05); g.lineTo(c - s * 0.05, c + s * 0.05); g.fill(); g.restore();
}
