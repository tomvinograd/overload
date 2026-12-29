// The pictures of the special parts of the first chapters. Each one has show(on), draw(dt, e, T), and what it writes on the window and the radar.
import * as THREE from 'three'; import { STEP, KINDS } from './tunnel.js';
const CREAM = '#fff3d6', RED = '#ff3420', NOISE = `float h1(vec2 p){p=fract(p*vec2(.1031,.1137));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}`;
export const label = (g, text, x, y, color = CREAM, size = 16) => { g.save(); g.shadowColor = '#000'; g.shadowBlur = 5; g.fillStyle = color; g.font = `800 ${size}px Rubik`; g.textAlign = 'center'; g.fillText(text, x, y); g.restore(); };

// Pieces of memory, drawn as if with light.
const DRAW = {
  cake: g => { g.strokeRect(50, 130, 156, 70); g.beginPath(); g.moveTo(50, 158); for (let i = 0; i < 6; i++) g.quadraticCurveTo(63 + i * 26, 184, 76 + i * 26, 158); for (const x of [90, 128, 166]) { g.moveTo(x, 130); g.lineTo(x, 95); g.moveTo(x + 6, 80); g.arc(x, 80, 6, 0, 7); } g.stroke(); },
  coat: g => { g.beginPath(); g.moveTo(98, 50); g.lineTo(50, 82); g.lineTo(36, 170); g.lineTo(62, 174); g.lineTo(74, 118); g.lineTo(70, 212); g.lineTo(186, 212); g.lineTo(182, 118); g.lineTo(194, 174); g.lineTo(220, 170); g.lineTo(206, 82); g.lineTo(158, 50); g.lineTo(128, 78); g.closePath(); g.moveTo(128, 78); g.lineTo(128, 212); for (const y of [110, 140, 170]) { g.moveTo(144, y); g.arc(140, y, 4, 0, 7); } g.stroke(); },
  snow: g => { g.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, c = Math.cos(a), s = Math.sin(a), p = (r, w) => [128 + c * r - s * w, 128 + s * r + c * w]; g.moveTo(128, 128); g.lineTo(...p(88, 0)); g.moveTo(...p(72, 20)); g.lineTo(...p(52, 0)); g.lineTo(...p(72, -20)); } g.stroke(); },
  photo: g => { g.strokeRect(58, 40, 140, 176); g.beginPath(); g.arc(128, 106, 30, 0, 7); g.moveTo(80, 184); g.quadraticCurveTo(128, 124, 176, 184); g.moveTo(98, 100); g.quadraticCurveTo(90, 130, 84, 142); g.moveTo(158, 100); g.quadraticCurveTo(166, 130, 172, 142); g.moveTo(116, 112); g.quadraticCurveTo(128, 124, 140, 112); g.stroke(); },
  knock: g => { g.beginPath(); for (const x of [56, 128, 200]) for (const r of [10, 24]) { g.moveTo(x + r, 128); g.arc(x, 128, r, 0, 7); } g.stroke(); },
  house: g => { g.beginPath(); g.moveTo(44, 128); g.lineTo(128, 56); g.lineTo(212, 128); g.moveTo(66, 112); g.lineTo(66, 206); g.lineTo(190, 206); g.lineTo(190, 112); g.moveTo(112, 206); g.lineTo(112, 156); g.lineTo(144, 156); g.lineTo(144, 206); g.stroke(); },
};
export function memory(name) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.lineWidth = 7; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#ffe9bd'; g.shadowColor = '#ffb648'; g.shadowBlur = 22; DRAW[name](g); DRAW[name](g); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

const RINGS = 92, SIDES = 72;
export class TunnelScene {
  constructor(scene) {
    const U = this.u = { t: { value: 0 }, s0: { value: 0 }, off: { value: 0 }, far: { value: 1 }, c: { value: Array.from({ length: RINGS }, () => new THREE.Vector3()) } }, pos = [], idx = []; this.all = new THREE.Group(); this.all.visible = false; scene.add(this.all);
    for (let i = 0; i < RINGS; i++) for (let j = 0; j <= SIDES; j++) { pos.push(j / SIDES, i, 0); if (i < RINGS - 1 && j < SIDES) { const a = i * (SIDES + 1) + j, b = a + SIDES + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const add = (g, m) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; this.all.add(o); return o; };
    // The wall: threads of light that run along it and wind around, over folds that look like cloth.
    add(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: U, vertexShader: `uniform vec3 c[${RINGS}];uniform float s0,off;varying float a,s,d;void main(){int i=int(position.y+.5);vec3 q=c[i];a=position.x;s=s0+position.y*${STEP}.;vec3 w=vec3(q.x+cos(a*6.28319)*q.z,q.y+sin(a*6.28319)*q.z,0.);d=position.y*${STEP}.-off;w.z=-d;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
      fragmentShader: `${NOISE}uniform float t,far;varying float a,s,d;float ring(vec2 p,float w){float f=fract(p.x);return mix(n(vec2(f*w,p.y)),n(vec2(f*w-w,p.y)),smoothstep(.75,1.,f));}
      void main(){if(s>far)discard;float A=a+s*.0011+sin(s*.006)*.12;vec2 p=vec2(A,s*.012-t*.25);float fold=ring(vec2(A,s*.018),9.),thin=ring(vec2(A+fold*.06,s*.010-t*.7),46.),fine=ring(vec2(A+fold*.05,s*.022-t*1.5),120.);
      float hue=.5+.5*sin(s*.0042+fold*1.7);vec3 base=mix(vec3(.10,.03,.24),vec3(.02,.13,.22),hue),lit=mix(vec3(.86,.34,.86),vec3(.30,.86,.84),hue);lit=mix(lit,vec3(1.,.78,.42),smoothstep(.62,.9,ring(vec2(A*1.,s*.004+4.),5.)));
      float line=pow(thin,5.)*2.1+pow(fine,7.)*1.8,hoop=smoothstep(.94,1.,sin(s*.105+fold*2.))*.22;vec3 k=base*(.35+fold*.9)+lit*(line+hoop);k*=.55+.45*smoothstep(0.,120.,d);k+=lit*.35*smoothstep(260.,680.,d);k*=1.-.9*smoothstep(far-120.,far,s);gl_FragColor=vec4(k,1.);}` }));
    // The barriers: dark glass with a bright edge around the open way. The same shapes as inside() in tunnel.js.
    this.walls = Array.from({ length: 5 }, () => { const o = add(new THREE.CircleGeometry(1, 64), new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: { t: U.t, k: { value: 0 }, a: { value: 0 }, o: { value: new THREE.Vector3() }, R: { value: 1 }, near: { value: 0 }, warn: { value: 0 } }, vertexShader: 'uniform float R;varying vec2 p;void main(){p=position.xy*(R+3.);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,0.,1.);}',
      fragmentShader: `${NOISE}uniform float t,k,a,near,warn;uniform vec3 o;varying vec2 p;void main(){float q=p.x*cos(a)+p.y*sin(a),e=k<.5?length(p-o.xy)-o.z:k<1.5?q+3.:4.6-abs(q);if(e<0.)discard;float f=n(p*.35+t*.4)*.6+n(p*1.1-t*.7)*.4,edge=exp(-e*1.5);
      vec3 c=mix(vec3(.10,.03,.10),vec3(.42,.13,.17),f)+vec3(.55,.12,.08)*warn*(.5+.5*sin(t*16.));c+=vec3(.8,.25,.2)*smoothstep(.93,1.,sin(q*1.8+f*2.))*.5;c=mix(c,vec3(1.,.95,.84),edge);gl_FragColor=vec4(c,mix(.88,1.,edge)*near);}` })); o.visible = false; return o; });
    this.bits = ['house', 'cake', 'coat', 'snow', 'photo', 'knock'].map(n => { const o = add(new THREE.PlaneGeometry(17, 17), new THREE.MeshBasicMaterial({ map: memory(n), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); return o; });
  }
  show(on) { this.all.visible = on; }
  // The middle of the tunnel at some places ahead, as the ship sees it: [right, up].
  line(e, l) { let x = -e.x, y = -e.y, a = 0, b = 0, s = e.s; return l.map(to => { if (to <= e.s) return [-e.x, -e.y]; while (s < to - 0.01) { const d = Math.min(4, to - s), [p, q] = e.curve(s); a += p * d; b += q * d; x += a * d; y += b * d; s += d; } return [x, y]; }); }
  draw(dt, e, T) {
    const U = this.u, first = Math.floor(e.s / STEP) - 1; U.t.value = T; U.far.value = e.set.far; U.s0.value = first * STEP; U.off.value = e.s - first * STEP;
    const at = Array.from({ length: RINGS }, (_, i) => (first + i) * STEP); this.line(e, at).forEach(([x, y], i) => U.c.value[i].set(x, y, e.size(at[i])));
    const l = e.walls.filter(q => q.s > e.s - 4 && q.s < e.s + 640).slice(0, 5), p = this.line(e, l.map(q => q.s)); this.walls.forEach((o, i) => { const q = l[i], u = o.material.uniforms; if (!(o.visible = !!q)) return; const [x, y] = p[i]; o.position.set(x, y, e.s - q.s); o.renderOrder = 10 - i; u.k.value = KINDS.indexOf(q.kind); u.a.value = e.angle(q); u.o.value.set(q.x, q.y, q.r); u.R.value = e.size(q.s); u.near.value = Math.min(1, (640 - q.s + e.s) / 160); u.warn.value = q.warn ? 1 : 0; });
    const step = (e.set.far - 700) / this.bits.length, m = this.bits.map((_, i) => 420 + i * step), k = m.map((s, i) => [s, i]).filter(([s]) => s > e.s); const w = this.line(e, k.map(q => q[0])); this.bits.forEach(o => o.visible = false);
    k.forEach(([s, i], n) => { const d = s - e.s, o = this.bits[i], a = i * 2.4 + 0.6, r = e.size(s) * 0.4; if (d > 420) return; o.visible = true; o.position.set(w[n][0] + Math.cos(a) * r, w[n][1] + Math.sin(a) * r, -d); o.rotation.z = Math.sin(T * 0.7 + i) * 0.3; o.material.opacity = Math.min(1, (420 - d) / 120, d / 25) * 0.9; });
  }
  glass(g, sky, e) {
    const q = e.ahead, w = sky.w / 2, y = sky.low - Math.min(74, sky.low * 0.2); if (!q) return label(g, 'Look, stars!', w, y); const i = e.walls.indexOf(q); if (i > 2) return;
    label(g, { hole: 'Fly through the opening', half: 'Half of it is closed', bar: 'Pass on either side' }[q.kind], w, y);
  }
  // The pilot looks into the turn: [to the right, up].
  look(e) { const [[x, y]] = this.line(e, [e.s + 150]); return [Math.atan2(x, 150) * 0.8, Math.atan2(y, 150) * 0.8]; }
  // On the radar: the ship and the next barrier, as seen along the tunnel.
  radar(g, s, e) {
    const c = s / 2, k = c * 0.86 / 24, R = e.size(e.s) * k, q = e.ahead; g.save(); g.clearRect(0, 0, s, s); g.fillStyle = '#08160f'; g.beginPath(); g.arc(c, c, c, 0, 7); g.fill(); g.beginPath(); g.arc(c, c, Math.min(c * 0.94, R), 0, 7); g.fillStyle = '#17402c'; g.fill(); g.strokeStyle = '#6fd39a'; g.lineWidth = s * 0.02; g.stroke(); g.clip();
    if (q) { const a = -(e.angle(q) + q.w * (q.s - e.s) / e.speed); g.fillStyle = q.warn ? RED : '#8a3b3b'; if (q.kind === 'hole') { g.beginPath(); g.rect(0, 0, s, s); g.moveTo(c + q.x * k + q.r * k, c - q.y * k); g.arc(c + q.x * k, c - q.y * k, q.r * k, 0, 7, true); g.fill('evenodd'); } else { g.translate(c, c); g.rotate(a); if (q.kind === 'half') g.fillRect(-3 * k, -s, s, s * 2); else g.fillRect(-4.6 * k, -s, 9.2 * k, s * 2); g.rotate(-a); g.translate(-c, -c); } }
    g.restore(); g.fillStyle = '#ffc21a'; g.beginPath(); g.arc(c + e.x * k, c - e.y * k, s * 0.045, 0, 7); g.fill();
  }
}

const FLAKES = 520, WIDE = 90, DEEP = 170, HOOPS = 22, EVERY = 48;
// Launch day: the storm, the sky that turns from white to blue to black, the Earth that falls away, and the parts of the rocket that are dropped.
export class LaunchScene {
  constructor(scene, sky) {
    this.sky = sky; const G = this.all = new THREE.Group(); G.visible = false; scene.add(G); const add = (g, m, order = 0, to = G) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = order; to.add(o); return o; }, U = this.u = { t: { value: 0 }, d: { value: 0 }, storm: { value: 1 }, up: { value: new THREE.Vector3(0, 1, 0) }, run: { value: 0 } };
    // el: how high over the horizon. Under it lies the white Earth, with a thin bright edge of air that bends more and more.
    add(new THREE.SphereGeometry(545, 48, 32), new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `${NOISE}varying vec3 p;uniform float t,d,storm,run;uniform vec3 up;void main(){vec3 v=normalize(p),R=normalize(cross(vec3(1,0,0),up));float el=dot(v,up)+.015+.20*d*d+.10*d*v.x*v.x*1.6,h=smoothstep(.45,.92,d);
      vec3 zen=mix(vec3(.17,.42,.78),vec3(.01,.02,.07),h),low=mix(vec3(.80,.90,.96),vec3(.25,.55,.95),h),sky=mix(low,zen,pow(smoothstep(0.,mix(.75,.22,h),el),.6));float a=1.-h*smoothstep(.03,.30,el);sky+=vec3(1.,.86,.6)*pow(max(dot(v,normalize(vec3(.35,.30,-.88))),0.),mix(18.,90.,h))*.55;
      if(el<0.){vec2 q=vec2(v.x,dot(v,R))/max(.02,-el+.03);float c=n(q*2.2+run*.02)*.55+n(q*6.+run*.05)*.3+n(q*17.+run*.1)*.15;vec3 snow=mix(vec3(.45,.58,.70),vec3(.95,.97,1.),smoothstep(.32,.62,c));snow=mix(snow,vec3(.16,.32,.50),smoothstep(.70,.80,n(q*1.1+3.+run*.01))*.6);sky=mix(snow,low,exp(el*26.));a=1.;}
      float s=length(v.xy)+.0001;vec2 g=vec2(atan(v.y,v.x)*3.,.9/(s+.14));float f=n(g*vec2(1.6,.5)+vec2(0.,run*.012))*.55+n(v.xy*6.+vec2(t*.3,run*.01))*.45;vec3 w=mix(vec3(.36,.42,.49),vec3(.80,.84,.88),f*.75+.25*smoothstep(.9,0.,s));gl_FragColor=vec4(mix(sky,w,storm),max(a,storm));}` }), -2.5);
    // Snow, as short lines that fly past.
    this.flakes = Array.from({ length: FLAKES }, () => new THREE.Vector3((Math.random() - 0.5) * WIDE, (Math.random() - 0.5) * WIDE, -Math.random() * DEEP)); const fg = this.fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(FLAKES * 6), 3)); this.snow = new THREE.LineSegments(fg, new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false, toneMapped: false })); this.snow.frustumCulled = false; this.snow.renderOrder = 5; G.add(this.snow);
    this.hoops = new THREE.InstancedMesh(new THREE.TorusGeometry(1, 0.028, 8, 72), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, toneMapped: false, depthWrite: false }), HOOPS); this.hoops.frustumCulled = false; this.hoops.renderOrder = 4; G.add(this.hoops);
    const M = (color, more) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.1, ...more }), white = M('#eef1f4', { emissive: '#8fa0b4', emissiveIntensity: 0.4 }), orange = M('#d9692a', { emissive: '#a34412', emissiveIntensity: 0.3 }), red = M('#d2321e'), grey = M('#7d848c');
    const rocket = (r, l, m, to) => { const o = new THREE.Group(), b = (g, m, z) => { const q = add(g.rotateX(-Math.PI / 2), m, 0, o); q.position.z = z; return q; }; b(new THREE.CylinderGeometry(r, r, l, 24), m, 0); b(new THREE.ConeGeometry(r, r * 2.6, 24), m, -l / 2 - r * 1.3); b(new THREE.CylinderGeometry(r * 1.02, r * 1.02, l * 0.09, 24), m === white ? red : white, -l * 0.3); b(new THREE.CylinderGeometry(r * 1.02, r * 1.02, l * 0.03, 24), grey, l * 0.1); to.add(o); return o; };
    this.parts = [new THREE.Group(), new THREE.Group(), new THREE.Group()]; for (const p of this.parts) G.add(p); this.pieces = [[rocket(1.15, 9, white, this.parts[0]), -1], [rocket(1.15, 9, white, this.parts[0]), 1], [rocket(2.5, 10, orange, this.parts[1]), 0]];
    for (const s of [-1, 1]) { const o = new THREE.Group(), shell = add(new THREE.CylinderGeometry(0.84, 1, 1, 24, 1, true, s > 0 ? 0.05 : -1.4, 1.35).rotateX(-Math.PI / 2), M('#dfe4e9', { side: THREE.DoubleSide, emissive: '#93a2b4', emissiveIntensity: 0.45 }), 0, o); shell.position.z = -0.5; this.parts[2].add(o); this.pieces.push([o, s]); }
    // The tower that stands next to the rocket.
    const T = this.tower = new THREE.Group(), beam = (w, h, l, x, y, z) => { const o = add(new THREE.BoxGeometry(w, h, l), M('#a43a28', { roughness: 0.9 }), 0, T); o.position.set(x, y, z); return o; }; for (const x of [-1.6, 1.6]) for (const y of [-1.6, 1.6]) beam(0.35, 0.35, 90, x, y, -30); for (let i = 0; i < 13; i++) for (const s of [-1, 1]) { beam(3.4, 0.22, 0.22, 0, s * 1.6, 12 - i * 7); beam(0.22, 3.4, 0.22, s * 1.6, 0, 12 - i * 7); const o = beam(0.18, 0.18, 7.6, s * 1.6, 0, 8.5 - i * 7); o.rotation.x = i % 2 ? 0.42 : -0.42; } G.add(T);
    this.M = new THREE.Matrix4(); this.P = new THREE.Vector3(); this.Q = new THREE.Quaternion(); this.S = new THREE.Vector3(); this.C = new THREE.Color(); this.gone = [0, 0, 0];
  }
  show(on) { this.all.visible = on; }
  draw(dt, e, T) {
    const U = this.u, d = e.done(), storm = e.storm(), sky = this.sky, v = e.speed; if (e.t < 0.3) this.gone = [0, 0, 0]; U.t.value = T; U.d.value = d; U.storm.value = storm; U.run.value = e.s;
    // First straight up; over the clouds the rocket leans over, and the Earth comes into sight.
    const half = Math.tan(sky.wide * Math.PI / 360) * sky.low / sky.h, lean = THREE.MathUtils.smoothstep(d, 0.3, 0.85), a = 1.45 + (Math.atan(half) - 0.31 - 1.45) * lean; U.up.value.set(0, Math.cos(a), -Math.sin(a));
    if (!e.over) sky.shake = Math.max(sky.shake, e.speed ? 0.62 * (1 - d * 0.75) : 0);
    const p = this.fg.attributes.position, g = e.gust, wx = g.x * g.k * 1.6 - e.vx, wy = g.y * g.k * 1.6 - e.vy, fall = e.speed ? 0 : 9, len = 0.012 * v + 0.12; this.snow.material.opacity = 0.75 * storm + 0.12 * (1 - d); this.snow.visible = storm > 0.02;
    this.flakes.forEach((q, i) => { q.x += (wx + (fall ? 3 : 0)) * dt; q.y += (wy) * dt; q.z += (v + fall) * dt; if (q.z > 2) { q.z -= DEEP; q.x = (Math.random() - 0.5) * WIDE; q.y = (Math.random() - 0.5) * WIDE; } if (Math.abs(q.x) > WIDE / 2) q.x -= Math.sign(q.x) * WIDE; if (Math.abs(q.y) > WIDE / 2) q.y -= Math.sign(q.y) * WIDE; p.setXYZ(i * 2, q.x, q.y, q.z); p.setXYZ(i * 2 + 1, q.x - wx * 0.022, q.y - wy * 0.022, q.z - len); }); p.needsUpdate = true;
    const [mx, my] = e.mid(e.s), first = Math.ceil((e.s + 4) / EVERY), out = e.out > 0; this.hoops.material.opacity = 0.95;
    for (let i = 0; i < HOOPS; i++) { const s = (first + i) * EVERY, [x, y] = e.mid(s), z = s - e.s, k = s > e.set.far ? 0 : Math.max(0, 1 - z / (HOOPS * EVERY)) ** 1.3 * (1 - storm * Math.min(0.75, z / 420)); this.hoops.setMatrixAt(i, this.M.compose(this.P.set(x - mx - e.x, y - my - e.y, -z), this.Q.identity(), this.S.setScalar(k ? e.set.wide : 0.001).setZ(e.set.wide))); this.hoops.setColorAt(i, this.C.set(out ? RED : i === 0 ? '#ffffff' : CREAM).multiplyScalar(0.25 + 0.75 * k)); } this.hoops.instanceMatrix.needsUpdate = this.hoops.instanceColor.needsUpdate = true;
    // The parts sit at the edges of the window, also on a narrow screen. A dropped one falls behind.
    const hx = Math.min(half * sky.w / sky.low, half * 1.7) * 12, hy = half * 12; this.gone.forEach((t, i) => { if (e.stage > i) this.gone[i] = t + dt; this.parts[i].visible = this.gone[i] < 2.4; });
    this.pieces.forEach(([o, s], i) => { const n = i < 2 ? 0 : i < 3 ? 1 : 2, t = this.gone[n], shake = e.call && e.stage === n ? Math.sin(T * 60) * 0.05 : 0; if (n === 0) { o.position.set(s * (hx * 0.86 + t * 5 + t * t * 6) + shake, -hy * 0.62 - t * 2, -12 + t * t * 9); o.rotation.set(-t * 0.5, -s * t * 0.9, s * t * 0.8); } if (n === 1) { o.position.set(shake, -hy * 1.2 - t * 3 - t * t * 5, -13 + t * t * 6); o.rotation.set(t * 0.7, 0, t * 0.25); } if (n === 2) { o.scale.set(hx * 1.04, hy * 1.04, 9); o.position.set(s * (t * 4 + t * t * 14) + shake, t * 3 + t * t * 5, -8 + t * t * 4); o.rotation.set(-t * 0.6, s * t * 0.8, -s * t * 0.7); } });
    this.tower.visible = e.s < 130; this.tower.position.set(-hx * 1.05 - 1.2, hy * 0.45, -14 + e.s);
  }
  glass(g, sky, e) {
    const w = sky.w / 2, y = sky.low - Math.min(74, sky.low * 0.2), name = ['side engines', 'big tank', 'nose cover'][e.stage]; if (e.t < 3.6) return label(g, 'Stay inside the rings', w, y);
    if (e.call) label(g, `Drop the ${name}!`, w, sky.low * 0.68, '#ff6a55', 24); else if (e.out > 0) label(g, 'Back into the rings!', w, y, RED, 19); else if (name) label(g, `${name[0].toUpperCase() + name.slice(1)}: ${Math.ceil(e.tank * 100)}% left`, w, y); else label(g, 'Almost there', w, y);
    if (e.blow > 0) { const q = e.gust, a = Math.atan2(-q.y, q.x), cy = sky.low / 2, R = Math.min(sky.w, sky.low) * 0.3, k = Math.min(1, e.blow * 2, (2.6 - e.blow) * 5); g.save(); g.globalAlpha = k; g.translate(w - Math.cos(a) * R, cy - Math.sin(a) * R); g.rotate(a); g.strokeStyle = CREAM; g.shadowColor = '#000'; g.shadowBlur = 6; g.lineWidth = 6; g.lineCap = g.lineJoin = 'round'; for (const n of [0, 1, 2]) { const x = n * 17 - 17 + Math.sin(e.t * 9) * 3; g.beginPath(); g.moveTo(x - 9, -13); g.lineTo(x + 4, 0); g.lineTo(x - 9, 13); g.stroke(); } g.restore(); label(g, 'Wind', w - Math.cos(a) * R, cy - Math.sin(a) * R + 36, CREAM, 15); }
  }
  // On the radar: the way from above, and the ship in it.
  radar(g, s, e) {
    const c = s / 2, k = c * 0.5 / e.set.wide; g.clearRect(0, 0, s, s); g.fillStyle = '#08160f'; g.beginPath(); g.arc(c, c, c, 0, 7); g.fill(); g.fillStyle = '#17402c'; g.strokeStyle = e.out > 0 ? RED : CREAM; g.lineWidth = s * 0.035; g.beginPath(); g.arc(c, c, c * 0.5, 0, 7); g.fill(); g.stroke();
    if (e.blow > 0) { g.strokeStyle = '#6fd39a'; g.lineWidth = s * 0.03; g.beginPath(); g.moveTo(c - e.gust.x * c * 0.9, c + e.gust.y * c * 0.9); g.lineTo(c - e.gust.x * c * 0.62, c + e.gust.y * c * 0.62); g.stroke(); }
    let x = e.x * k, y = -e.y * k; const m = Math.hypot(x, y), l = c * 0.9; if (m > l) { x *= l / m; y *= l / m; } g.fillStyle = '#ffc21a'; g.beginPath(); g.arc(c + x, c + y, s * 0.05, 0, 7); g.fill();
  }
}
