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
