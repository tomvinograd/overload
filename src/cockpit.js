// Everything seen through the pilot's eyes: the console with its nine controls, the window, space.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const SEQ = [
  { name: 'red', css: '#e23b2e', mark: '●' }, { name: 'blue', css: '#2b6be0', mark: '■' },
  { name: 'green', css: '#1fa35b', mark: '▲' }, { name: 'yellow', css: '#f2b51d', mark: '★' },
];
export const SOCKETS = ['A', 'B', 'C', 'D'];
const TITLES = { knob: 'POWER', throttle: 'THRUST', slider: 'RADIO', switches: 'SWITCH', seq: 'COLORS', wheel: 'VALVE', button: 'PUMP', plug: 'CABLE' };
const WIDE = [['throttle', 'switches', 'slider', 'plug'], ['wheel', 'seq', 'button', 'knob']];
const TALL = [['switches', 'throttle'], ['slider', 'plug'], ['seq', 'knob'], ['wheel', 'button']];
const PX = 1.72, PY = 1.12;                       // distance between tiles
const COL = [-0.57, -0.19, 0.19, 0.57];           // four things in a row
const KNOB = v => (-150 + v * 100 / 3) * Math.PI / 180;
const LEVER = v => -0.32 + (v - 1) * 0.16;
const SLIDE = v => -0.6 + (v - 1) * 1.2 / 7;
const INK = '#26221c';
export const HULLS = ['#e8643c', '#4fa3d8', '#a7c957', '#c77dda', '#f0cf5a', '#45c4b0', '#f0a0b4', '#a9b1c4'];
// How much bigger a loose part gets, so a finger can catch it, and its reach in the units of the console.
const LOOSE = { knob: [1.1, 0.26], throttle: [1.25, 0.24], slider: [1.5, 0.18], switches: [1.8, 0.14], seq: [1.6, 0.16], wheel: [0.95, 0.36], button: [1, 0.26] };

const mat = (color, rough = 0.55, metal = 0, more = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...more });
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const box = (w, h, d, r = 0.02) => new RoundedBoxGeometry(w, h, d, 3, r);
const cyl = (a, b, h, n = 32) => new THREE.CylinderGeometry(a, b, h, n).rotateX(Math.PI / 2);   // stands on the panel
function paper(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData = { g, w, h, draw }; return t;
}

function face(kind) {
  return paper(640, 400, (g, w, h) => {
    const X = x => (x + 0.8) * 400, Y = y => (0.5 - y) * 400;
    g.fillStyle = '#d8ceb6'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '70,55,30' : '255,250,235'},${Math.random() * 0.07})`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 2); }
    g.fillStyle = INK; g.strokeStyle = INK; g.textBaseline = 'middle';
    const text = (s, x, y, size, align = 'center', font = 'Rubik') => { g.font = `${font === 'Rubik' ? 800 : 700} ${size}px ${font}`; g.textAlign = align; g.fillText(s, X(x), Y(y)); };
    const line = (x1, y1, x2, y2, t = 4) => { g.lineWidth = t; g.beginPath(); g.moveTo(X(x1), Y(y1)); g.lineTo(X(x2), Y(y2)); g.stroke(); };
    text(TITLES[kind], 0.75, 0.385, 62, 'right', 'Karantina');
    if (kind === 'knob') for (let v = 0; v < 10; v++) {
      const a = KNOB(v), s = Math.sin(a), c = Math.cos(a); line(s * 0.27, c * 0.27 - 0.04, s * 0.31, c * 0.31 - 0.04, 6); text(v, s * 0.4, c * 0.385 - 0.045, 54);
    }
    if (kind === 'throttle') for (let v = 1; v < 6; v++) { line(-0.24, LEVER(v), 0.24, LEVER(v), 6); text(v, 0.35, LEVER(v), 54); }
    if (kind === 'slider') for (let v = 1; v < 9; v++) { line(SLIDE(v), -0.12, SLIDE(v), -0.25, 6); text(v, SLIDE(v), -0.36, 60); }
    if (kind === 'switches') for (let i = 0; i < 4; i++) text(i + 1, COL[i], -0.385, 58);
    if (kind === 'plug') for (let i = 0; i < 4; i++) text(SOCKETS[i], COL[i], 0.17, 62);
    if (kind === 'wheel') { g.lineWidth = 7; for (const s of [0, Math.PI]) { g.beginPath(); g.arc(X(0), Y(-0.05), 176, s + 0.35, s + 1.1); g.stroke(); } }
    if (kind === 'button') {
      g.save(); g.beginPath(); g.arc(X(0), Y(-0.04), 158, 0, 7); g.clip(); g.fillStyle = '#f0b21c'; g.fillRect(0, 0, w, h); g.strokeStyle = INK; g.lineWidth = 26;
      for (let i = -10; i < 24; i++) { g.beginPath(); g.moveTo(i * 60, h); g.lineTo(i * 60 + h, 0); g.stroke(); } g.restore();
    }
  });
}

function ringGeometry(out, inn) {
  const rr = (P, w, h, r) => { const s = new P(); s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h); return s; };
  const s = rr(THREE.Shape, 0.8 + out, 0.5 + out, 0.09); s.holes.push(rr(THREE.Path, 0.8 - inn, 0.5 - inn, 0.05)); return new THREE.ShapeGeometry(s, 6);
}

export class Cockpit {
  constructor(canvas, act) {
    this.canvas = canvas; this.act = act;       // act: what a hand did — hold, set, toggle, turn, color, rock, attach, sky
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = false;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.15;
    this.ratio = Math.min(devicePixelRatio || 1, 2);
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(50, 1, 0.1, 900); this.scene.add(this.cam);
    this.ctl = { knob: 0, throttle: 1, slider: 1, switches: 0, plug: 0 };
    this.grabs = new Map(); this.rings = {}; this.tiles = {}; this.ships = new Map(); this.rocks = new Map(); this.shots = []; this.parts = new Map();
    this.shake = 0; this.fx = {}; this.time = 0; this.speed = 14; this.top = 0.85; this.live = false; this.wheelTurn = 0;
    this.lights(); this.space(); this.console(); this.sparks();
    this.resize(); addEventListener('resize', () => this.resize());
    canvas.addEventListener('pointerdown', e => this.down(e)); canvas.addEventListener('pointermove', e => this.move(e));
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(n, e => this.up(e));
    canvas.addEventListener('contextmenu', e => e.preventDefault());
  }

  lights() {
    this.hemi = new THREE.HemisphereLight('#bcd0e6', '#4a3a2a', 1.0);
    const k = this.key = new THREE.DirectionalLight('#ffe9c8', 2.6); k.castShadow = true; k.shadow.mapSize.set(1024, 1024); k.shadow.radius = 4; k.shadow.bias = -0.001; k.shadow.normalBias = 0.02;
    this.alarm = new THREE.PointLight('#ff2a12', 0, 14, 1.2);
    this.scene.add(this.hemi, k, k.target, this.alarm);
  }

  space() {
    const n = 900, pos = [], end = [];
    for (let i = 0; i < n; i++) { const a = Math.random() * 7, d = 6 + Math.pow(Math.random(), 0.6) * 110, z = Math.random() * 300; for (const e of [0, 1]) { pos.push(Math.cos(a) * d, Math.sin(a) * d, z); end.push(e); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('e', new THREE.Float32BufferAttribute(end, 1));
    this.starMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uL: { value: 1 } },
      vertexShader: 'attribute float e;uniform float uT,uL;varying float a;void main(){float z=mod(position.z+uT,300.);a=smoothstep(0.,120.,z)*(1.-.85*e);gl_Position=projectionMatrix*modelViewMatrix*vec4(position.xy,z-300.-uL*e,1.);}',
      fragmentShader: 'varying float a;void main(){gl_FragColor=vec4(vec3(.86,.92,1.)*a,a);}' });
    const stars = new THREE.LineSegments(g, this.starMat); stars.frustumCulled = false; this.scene.add(stars);
    const far = [], bright = []; for (let i = 0; i < 1300; i++) { const v = new THREE.Vector3().randomDirection().multiplyScalar(560), q = Math.random() ** 3; if (v.z > 0) v.z *= -1; far.push(v.x, v.y, v.z); bright.push(0.25 + q, 0.28 + q, 0.34 + q); }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(far, 3)); fg.setAttribute('color', new THREE.Float32BufferAttribute(bright, 3));
    this.scene.add(new THREE.Points(fg, new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, vertexColors: true, toneMapped: false, depthWrite: false })));
    const dome = this.dome = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
      vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 d;float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
        float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
        void main(){vec3 p=normalize(d)*3.;float a=n(p)*.55+n(p*2.3)*.3+n(p*5.1)*.15,b=n(p*1.3+7.)*.6+n(p*3.1+3.)*.4;
        vec3 c=vec3(.012,.018,.045)+vec3(.05,.12,.3)*smoothstep(.45,.85,a)+vec3(.32,.1,.07)*smoothstep(.55,.9,b)*.7;c+=(h(d*913.)-.5)*.008;gl_FragColor=vec4(pow(c,vec3(.8)),1.);}` })); dome.renderOrder = -1; this.scene.add(dome);
    const skin = paper(512, 256, (c, w, h) => { for (let y = 0; y < h; y++) { const s = Math.sin(y * 0.09) + Math.sin(y * 0.23 + 1) * 0.6; c.fillStyle = `hsl(${22 + s * 9},${46 + s * 8}%,${42 + s * 11}%)`; c.fillRect(0, y, w, 1); } c.fillStyle = 'rgba(120,45,20,.5)'; c.beginPath(); c.ellipse(130, 160, 34, 13, 0, 0, 7); c.fill(); });
    this.planet = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), mat('#ffffff', 1, 0, { map: skin })); this.planet.rotation.z = 0.35; this.scene.add(this.planet);
    // The other places of the campaign: worlds with a skin of their own, and suns, the door and the dark star, drawn on a flat square.
    const world = (sea, land, snow) => paper(512, 256, (c, w, h) => { c.fillStyle = sea; c.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { const x = Math.random() * w, y = h * (0.12 + Math.random() * 0.76); c.fillStyle = i % 3 ? land : snow; c.globalAlpha = 0.55; for (const o of [-w, 0, w]) { c.beginPath(); c.ellipse(x + o, y, 14 + Math.random() * 46, 3 + Math.random() * (i % 3 ? 13 : 4), Math.random() * 0.6 - 0.3, 0, 7); c.fill(); } } c.globalAlpha = 1; c.fillStyle = snow; c.fillRect(0, 0, w, 26); c.fillRect(0, h - 26, w, 26); });
    this.skins = { gas: skin, earth: world('#1f5f9c', '#5c8a4e', '#eef4f8'), sea: world('#17708c', '#2b93a8', '#cfeef2'), ice: world('#8fc3d8', '#c9e6f0', '#ffffff') };
    this.wonderMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 0 }, t: { value: 0 }, moss: { value: 0 }, col: { value: new THREE.Color() } },
      vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 p;uniform float k,t,moss;uniform vec3 col;
        float h(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5);}
        float n(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
        float fbm(vec2 v){return n(v)*.55+n(v*2.3+3.)*.3+n(v*5.1+9.)*.15;}
        void main(){float r=length(p);vec3 c=vec3(0.);float a=0.;
          if(k<1.5){float e=smoothstep(.5,.485,r),g=exp(-max(0.,r-.48)*7.)*smoothstep(1.,.6,r)*(1.-moss*.55);vec2 s=p/(1.+.6*sqrt(max(0.,.26-r*r)));
            float f=fbm(s*7.+t*.05);c=mix(col,vec3(1.,.97,.85),.35+.45*f*(1.-r));float m=smoothstep(.62-moss*.42,.68-moss*.3,fbm(s*4.5+20.))*step(.01,moss);c=mix(c*(1.-moss*.35),vec3(.05,.07,.045)+col*.06,m);
            c=mix(col*g,c,e);a=max(e,g*.9);}
          else if(k<2.5){float ang=atan(p.y,p.x),d=length(vec2(p.x,p.y*5.5)),st=.55+.6*n(vec2(d*26.,sin(ang-t*.3)*2.+5.));
            float disc=smoothstep(.33,.42,d)*smoothstep(.98,.55,d)*st,halo=smoothstep(.3,.335,r)*smoothstep(.47,.35,r)*(.65+.35*n(vec2(r*40.,sin(ang+t*.2)*3.+5.)));
            float hole=smoothstep(.325,.31,r),front=step(p.y,.0);float l=halo*(1.-hole)+disc*max(front,1.-hole);l*=1.-.35*p.x;
            c=mix(vec3(1.,.42,.12),vec3(1.,.93,.78),clamp(l*.75,0.,1.))*l*1.35;a=clamp(max(hole,l),0.,1.);}
          else{float e=smoothstep(.6,.585,r),z=sqrt(max(0.,.36-r*r)),ang=atan(p.y,p.x);vec2 s=p/(z+.16);float q0=ang+r*5.-t*.25,sw=fbm(vec2(cos(q0),sin(q0))*1.7+r*3.+t*.1+7.);
            vec2 q=floor(s*9.);float star=step(.93,h(q))*smoothstep(.32,.0,length(fract(s*9.)-.5));c=mix(vec3(.05,.08,.25),vec3(.45,.35,.85),sw*sw*1.6)+vec3(.9,.95,1.)*star;
            float rim=smoothstep(.42,.6,r);c+=vec3(.55,.8,1.)*rim*rim*1.1;float g=exp(-max(0.,r-.59)*11.)*smoothstep(1.,.7,r);c=mix(vec3(.5,.75,1.)*g,c,e);a=max(e,g*.8);}
          gl_FragColor=vec4(c,a);}` });
    this.wonder = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.wonderMat); this.wonder.visible = false; this.scene.add(this.wonder); this.spot3();
  }

  // Where the ship is. Without a name: the usual sky.
  place(name) { if (this.where === name) return; this.where = name; this.spot3(); }
  spot3() {
    const P = { earth: { skin: 'earth', x: 0.35, y: 0.42, s: 1.5 }, sea: { skin: 'sea', x: -0.1, y: 0.1, s: 2.1 }, ice: { skin: 'ice', x: 0.2, y: 0.3, s: 2 }, door: { k: 3, s: 1.75 }, hole: { k: 2, s: 2.3 }, lantern: { k: 1, col: '#ffd27a', s: 1.25, x: 0.35 }, close: { k: 1, col: '#ffc35c', s: 3.6, x: 0.1, y: 0.55 }, sun: { k: 1, col: '#ff5a26', moss: 1, s: 2 }, dawn: { k: 1, col: '#ffcf66', s: 2.3 }, quiet: { k: 1, col: '#4fd8c4', moss: 1, s: 1.7 }, awake: { k: 1, col: '#7ff0dc', s: 1.9 } }[this.where] || {};
    const tall = this.tall, unit = tall ? 62 : 74, U = this.wonderMat.uniforms; this.wonder.visible = !!P.k; this.planet.visible = !P.k;
    this.planet.material.map = this.skins[P.skin || 'gas']; this.planet.position.copy(this.at(P.x ?? (tall ? 0.55 : 0.66), P.y ?? 0.72, 380)); this.planet.scale.setScalar(unit * (P.s || 1));
    if (P.k) { U.k.value = P.k; U.moss.value = P.moss || 0; if (P.col) U.col.value.set(P.col); this.wonder.position.copy(this.at(P.x ?? 0, P.y ?? 0.52, 380)); this.wonder.scale.setScalar(unit * P.s); }
  }

  console() {
    const P = this.panel = new THREE.Group(); this.scene.add(P);
    this.body = new THREE.Group(); P.add(this.body);
    for (const kind of WIDE.flat()) {
      const t = new THREE.Group(); this.tiles[kind] = t; P.add(t);
      const base = mesh(box(1.6, 1, 0.12, 0.05), mat('#8d846f', 0.7), 0, 0, -0.06); t.add(base);
      const f = mesh(new THREE.PlaneGeometry(1.53, 0.93), mat('#ffffff', 0.75, 0, { map: face(kind) }), 0, 0, 0.004); f.castShadow = false; t.add(f);
      const ring = new THREE.Mesh(ringGeometry(0.035, 0.03), new THREE.MeshBasicMaterial({ color: '#2b2722', toneMapped: false })); ring.position.z = 0.012; t.add(ring); this.rings[kind] = ring;
      const screw = mat('#6f6a60', 0.35, 0.8);
      for (const [x, y] of [[-0.73, -0.43], [0.73, -0.43]]) { const s = mesh(cyl(0.022, 0.022, 0.02, 12), screw, x, y, 0.01); t.add(s); }
    }
    const dark = mat('#221f1b', 0.6), steel = mat('#b9bcc0', 0.28, 0.85), T = this.tiles, M = this.m = {};
    const lcd = kind => {
      const t = paper(144, 88, () => {}), o = mesh(box(0.36, 0.22, 0.05, 0.02), dark, -0.585, 0.335, 0.02); T[kind].add(o);
      const s = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.185), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); s.position.set(-0.585, 0.335, 0.048); T[kind].add(s);
      return v => { const { g } = t.userData; g.fillStyle = '#17140a'; g.fillRect(0, 0, 144, 88); g.fillStyle = '#ffb52e'; g.font = '800 76px Rubik'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(v, 72, 48); t.needsUpdate = true; };
    };
    M.lcd = { knob: lcd('knob'), throttle: lcd('throttle'), slider: lcd('slider') };

    const k = M.knob = new THREE.Group(); k.position.set(0, -0.04, 0); T.knob.add(k);
    k.add(mesh(cyl(0.25, 0.26, 0.05), dark, 0, 0, 0.03), mesh(cyl(0.2, 0.225, 0.11, 14), mat('#e8702a', 0.45, 0, { flatShading: true }), 0, 0, 0.105), mesh(cyl(0.18, 0.195, 0.02), mat('#f28a45', 0.4), 0, 0, 0.165), mesh(box(0.045, 0.2, 0.03, 0.01), mat('#fff6e2', 0.4), 0, 0.1, 0.175));

    T.throttle.add(mesh(box(0.13, 0.82, 0.03), dark, 0, 0, 0.01));
    const h = M.throttle = new THREE.Group(); T.throttle.add(h);
    h.add(mesh(box(0.06, 0.06, 0.14), steel, 0, 0, 0.07), mesh(box(0.42, 0.125, 0.13, 0.05), mat('#c9372c', 0.4), 0, 0, 0.16), mesh(box(0.3, 0.02, 0.02, 0.008), mat('#fff6e2'), 0, 0, 0.225));

    T.slider.add(mesh(box(1.34, 0.09, 0.03), dark, 0, -0.02, 0.01));
    const s = M.slider = new THREE.Group(); s.position.y = -0.02; T.slider.add(s);
    s.add(mesh(box(0.05, 0.05, 0.14), steel, 0, 0, 0.07), mesh(box(0.15, 0.3, 0.13, 0.04), mat('#1c8a86', 0.4), 0, 0, 0.17), mesh(box(0.022, 0.24, 0.02, 0.008), mat('#fff6e2'), 0, 0, 0.235));

    M.sw = COL.map(x => {
      const lever = new THREE.Group(); lever.position.set(x, 0, 0.05);
      lever.add(mesh(new THREE.CapsuleGeometry(0.05, 0.14, 6, 14).rotateX(Math.PI / 2), steel, 0, 0, 0.1), mesh(new THREE.SphereGeometry(0.072, 18, 12), steel, 0, 0, 0.2));
      const lamp = mesh(new THREE.SphereGeometry(0.06, 18, 12), mat('#3a1a10', 0.3, 0, { emissive: '#ff9a1f', emissiveIntensity: 0 }), x, -0.21, 0.02);
      T.switches.add(mesh(cyl(0.12, 0.13, 0.06, 6), mat('#8b8f94', 0.35, 0.8), x, 0, 0.03), mesh(cyl(0.085, 0.085, 0.03), dark, x, -0.21, 0.01), lamp, lever);
      return { lever, lamp };
    });

    M.seq = SEQ.map((c, i) => {
      T.seq.add(mesh(cyl(0.178, 0.185, 0.07), dark, COL[i], -0.1, 0.03));
      const cap = new THREE.Group(); cap.position.set(COL[i], -0.1, 0.1);
      const m = mat(c.css, 0.95, 0, { emissive: c.css, emissiveIntensity: 0.25 }); cap.add(mesh(cyl(0.142, 0.15, 0.13), m));
      const mark = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.22), new THREE.MeshBasicMaterial({ transparent: true, map: paper(96, 96, g => { g.fillStyle = i === 3 ? '#5a3c00' : '#fff'; g.font = '700 74px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(c.mark, 48, 52); }) })); mark.position.z = 0.067; cap.add(mark);
      T.seq.add(cap); return { cap, m, on: 0 };
    });

    const w = M.wheel = new THREE.Group(); w.position.set(0, -0.05, 0.14); T.wheel.add(w, mesh(cyl(0.09, 0.12, 0.14), dark, 0, -0.05, 0.05));
    const red = mat('#b8322a', 0.42); w.add(mesh(new THREE.TorusGeometry(0.31, 0.045, 14, 44), red), mesh(cyl(0.085, 0.085, 0.09), steel));
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, b = mesh(box(0.05, 0.3, 0.045, 0.015), red, Math.sin(a) * 0.17, Math.cos(a) * 0.17); b.rotation.z = -a; w.add(b); }
    w.add(mesh(cyl(0.05, 0.055, 0.17), mat('#fff0cf', 0.4), 0, 0.31, 0.1));

    T.button.add(mesh(cyl(0.3, 0.31, 0.06, 40), dark, 0, -0.04, 0.03));
    const b = M.button = new THREE.Group(); b.position.set(0, -0.04, 0.1); T.button.add(b);
    M.buttonMat = mat('#d8261c', 0.3, 0, { emissive: '#ff1a08', emissiveIntensity: 0.15 });
    const dome = mesh(new THREE.SphereGeometry(0.25, 36, 14, 0, 7, 0, Math.PI / 2).rotateX(Math.PI / 2), M.buttonMat); dome.scale.z = 0.5; b.add(dome, mesh(cyl(0.25, 0.25, 0.1, 40), M.buttonMat, 0, 0, -0.04));

    COL.forEach(x => T.plug.add(mesh(new THREE.TorusGeometry(0.115, 0.03, 10, 28), steel, x, -0.12, 0.02), mesh(cyl(0.1, 0.1, 0.02), dark, x, -0.12, 0.006)));
    const p = M.plug = new THREE.Group(); p.position.set(0, -0.12, 0.06); T.plug.add(p);
    p.add(mesh(cyl(0.085, 0.095, 0.14), mat('#e9b21f', 0.4), 0, 0, 0.02), mesh(cyl(0.055, 0.07, 0.05), dark, 0, 0, 0.11));
    M.cable = mesh(new THREE.BufferGeometry(), mat('#2a2622', 0.5), 0, 0, 0); M.cable.frustumCulled = false; T.plug.add(M.cable);

    this.frame = new THREE.Group(); this.scene.add(this.frame);
  }

  sparks() {
    const n = this.sn = 260; this.sp = Array.from({ length: n }, () => ({ l: 0 })); this.si = 0;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3).fill(9999), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const dot = paper(64, 64, c => { const q = c.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(0.3, 'rgba(255,255,255,.7)'); q.addColorStop(1, 'transparent'); c.fillStyle = q; c.fillRect(0, 0, 64, 64); });
    this.glow = dot;
    this.spk = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.3, map: dot, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); this.spk.frustumCulled = false; this.scene.add(this.spk);
  }
  burst(at, color, count, power) {
    const c = new THREE.Color(color);
    for (let i = 0; i < count; i++) { const s = this.sp[this.si = (this.si + 1) % this.sn]; s.p = at.clone(); s.v = new THREE.Vector3().randomDirection().multiplyScalar(power * (0.3 + Math.random())); s.l = s.m = 0.4 + Math.random() * 0.6; s.c = c; }
  }

  resize() {
    const w = innerWidth, h = innerHeight; this.w = w; this.h = h;
    this.r.setPixelRatio(this.ratio); this.r.setSize(w, h, false);
    const c = this.cam, asp = c.aspect = w / h, tall = this.tall = asp < 1; c.fov = tall ? 62 : 50; c.updateProjectionMatrix();
    const rows = tall ? TALL : WIDE, W = rows[0].length * PX, H = rows.length * PY, tilt = tall ? 0.5 : 0.62, tan = Math.tan(c.fov * Math.PI / 360);
    const limit = tall ? 0.24 : h < 480 ? 0.2 : 0.14;
    let d = 0.5; for (; d < 40; d += 0.01) if ((-tan * d * 0.965 + H * Math.cos(tilt)) / (tan * (d + H * Math.sin(tilt))) <= limit && W / 2 <= tan * asp * d * 0.985) break;
    const P = this.panel; P.rotation.x = -tilt; P.position.set(0, -tan * d * 0.965, -d); P.updateMatrixWorld(true);
    rows.forEach((row, j) => row.forEach((k, i) => this.tiles[k].position.set((i - (row.length - 1) / 2) * PX, H - (j + 0.5) * PY, 0)));
    // the console around the tiles
    this.body.traverse(o => o.geometry?.dispose()); this.body.clear();
    const wide = tan * asp * (d + 4) * 2.4, metal = this.bodyMat ||= mat('#4b463d', 0.62, 0.25), trim = this.trimMat ||= mat('#2d2a25', 0.6, 0.3);
    this.body.add(mesh(new THREE.BoxGeometry(wide, H + 1.4, 0.3), metal, 0, H / 2 - 0.68, -0.22), mesh(box(wide, 0.16, 0.34, 0.06), trim, 0, H + 0.09, -0.02));
    for (const sx of [-1, 1]) this.body.add(mesh(box(0.09, H, 0.1, 0.03), trim, sx * (W / 2 + 0.1), H / 2, -0.04));
    const lampM = this.lampM ||= ['#ffb52e', '#58d68d', '#ff5038'].map(q => new THREE.MeshBasicMaterial({ color: q, toneMapped: false }));
    for (let i = 0; i < 14; i++) { const l = new THREE.Mesh(box(0.1, 0.035, 0.03, 0.01), lampM[i % 5 === 0 ? 2 : i % 3 ? 0 : 1]); l.position.set((i - 6.5) * W / 15, H + 0.09, 0.16); this.body.add(l); }
    // the window frame
    this.frame.traverse(o => o.geometry?.dispose()); this.frame.clear();
    const z = d + H * Math.sin(tilt) + 0.25, hv = tan * z, wv = hv * asp, S = new THREE.Shape(), q = new THREE.Path(), low = limit * hv - 0.6, up = hv * (tall ? 0.965 : 0.95), a = wv * (tall ? 0.96 : 0.95), e = Math.min(wv * 0.2, hv * 0.3);
    S.moveTo(-wv * 2, -hv * 1.5); S.lineTo(wv * 2, -hv * 1.5); S.lineTo(wv * 2, hv * 2); S.lineTo(-wv * 2, hv * 2);
    q.moveTo(-a, low); q.lineTo(-a, up - e); q.lineTo(-a + e, up); q.lineTo(a - e, up); q.lineTo(a, up - e); q.lineTo(a, low); q.closePath(); S.holes.push(q);
    const fr = mesh(new THREE.ExtrudeGeometry(S, { depth: 0.3, bevelSize: 0.05, bevelThickness: 0.06, bevelSegments: 3 }), metal, 0, 0, -z - 0.3); this.frame.add(fr);
    if (!tall) for (const sx of [-1, 1]) { const len = (up - low) * 1.3, st = mesh(box(0.11, len, 0.16, 0.04), trim, sx * a * 0.62, (up + low) / 2, -z - 0.1); st.rotation.z = sx * 0.3; this.frame.add(st); }
    // light from above the pilot's shoulder
    const mid = P.localToWorld(new THREE.Vector3(0, H / 2, 0)); this.key.target.position.copy(mid); this.key.position.copy(mid).add(new THREE.Vector3(-2.4, 5.5, 3.2)); this.key.target.updateMatrixWorld();
    const sc = this.key.shadow.camera, R = Math.max(W, H) * 0.62; Object.assign(sc, { left: -R, right: R, top: R, bottom: -R, near: 0.5, far: 16 }); sc.updateProjectionMatrix();
    this.alarm.position.copy(mid).add(new THREE.Vector3(0, 2.4, 1.5));
    this.limit = limit; this.W = W; this.H = H; this.d = d;
    this.spot3();
    this.dirty = 3;
  }
  // a place in the world by its place on the screen
  at(x, y, depth) { const t = Math.tan(this.cam.fov * Math.PI / 360) * depth; return new THREE.Vector3(x * t * this.cam.aspect, y * t, -depth); }
  px(v) { const p = v.clone().project(this.cam); return { x: (p.x + 1) / 2 * this.w, y: (1 - p.y) / 2 * this.h }; }
  spot(kind, x, y) { return this.px(this.tiles[kind].localToWorld(new THREE.Vector3(x, y, 0.1))); }
  rockSpots() { return [...this.rocks.values()].filter(r => !r.hit).map(r => this.px(r.o.position)); }

  local(e, kind) {
    const n = new THREE.Vector2(e.clientX / this.w * 2 - 1, 1 - e.clientY / this.h * 2), ray = this.ray ||= new THREE.Raycaster(); ray.setFromCamera(n, this.cam);
    const inv = this.panel.matrixWorld.clone().invert(), o = ray.ray.origin.clone().applyMatrix4(inv), v = ray.ray.direction.clone().transformDirection(inv), t = (0.12 - o.z) / v.z;
    if (!(t > 0)) return null;
    const p = o.addScaledVector(v, t);
    if (!kind) { for (const k in this.tiles) { const q = this.tiles[k].position; if (Math.abs(p.x - q.x) <= PX / 2 && Math.abs(p.y - q.y) <= PY / 2) { kind = k; break; } } if (!kind) return null; }
    const q = this.tiles[kind].position; return { kind, x: p.x - q.x, y: p.y - q.y };
  }
  down(e) {
    if (!this.live) return;
    e.preventDefault();
    // rocks and loose parts first: they are only in the window. The nearest one counts.
    let best = null, bd = 1; const u = this.h / (2 * Math.tan(this.cam.fov * Math.PI / 360));
    const near = (o, size) => { const p = this.px(o.o.position), dd = Math.hypot(p.x - e.clientX, p.y - e.clientY) / Math.max(44, size * u / -o.o.position.z * 1.25); if (dd < bd) { bd = dd; best = o; } };
    for (const r of this.rocks.values()) if (!r.hit) near(r, r.size);
    for (const q of this.parts.values()) if (!q.held) near(q, LOOSE[q.kind][1] * q.o.scale.x);
    if (best?.home) {
      best.held = this.ndc(e); this.grabs.set(e.pointerId, { kind: 'part', part: best }); try { this.canvas.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
      this.act.hold('part', true); return;
    }
    if (best) { this.shoot(best); return; }
    const p = this.local(e); if (!p) { if (this.act.sky(e.clientX, e.clientY)) return; if (this.rocks.size) this.laser(this.at(e.clientX / this.w * 2 - 1, 1 - e.clientY / this.h * 2, 60)); return; }
    const { kind, x, y } = p, g = { kind, x, y }, col = COL.reduce((b, c, i) => Math.abs(x - c) < Math.abs(x - COL[b]) ? i : b, 0);
    if ([...this.parts.values()].some(q => q.kind === kind && (kind !== 'seq' && kind !== 'switches' || q.task.part === col))) return;     // this piece is off
    if (kind === 'switches') { this.act.toggle(col); return; }
    if (kind === 'seq') { this.m.seq[col].on = 1; this.act.color(col); return; }
    if ([...this.grabs.values()].some(o => o.kind === kind)) return;     // one finger per control
    if (kind === 'throttle' || kind === 'slider') g.v = this.ctl[kind];
    if (kind === 'knob') { g.v = this.ctl.knob; g.a = Math.atan2(x, y + 0.04); }
    if (kind === 'wheel') g.a = Math.atan2(x, y + 0.05);
    this.grabs.set(e.pointerId, g); try { this.canvas.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
    this.act.hold(kind, true); if (kind === 'plug') this.drag(g, x, y);
  }
  ndc(e) { return { x: e.clientX / this.w * 2 - 1, y: 1 - e.clientY / this.h * 2 }; }
  // A held part snaps in as soon as it is brought to its place; no need to let go.
  carry(e, g) {
    const q = g.part; q.held = this.ndc(e); const p = this.local(e, q.kind);
    if (p && Math.hypot(p.x - q.home.x, p.y - q.home.y) < 0.33) { this.grabs.delete(e.pointerId); q.held = null; this.act.attach(q.task); }
  }
  move(e) { const g = this.grabs.get(e.pointerId); if (!g) return; if (g.part) { this.carry(e, g); return; } const p = this.local(e, g.kind); if (p) this.drag(g, p.x, p.y); }
  drag(g, x, y) {
    const lim = (v, a, b) => Math.max(a, Math.min(b, v));
    if (g.kind === 'throttle') { g.v = lim(g.v + (y - g.y) / 0.16, 1, 5); g.y = y; this.act.set('throttle', Math.round(g.v)); }
    if (g.kind === 'slider') { g.v = lim(g.v + (x - g.x) / (1.2 / 7), 1, 8); g.x = x; this.act.set('slider', Math.round(g.v)); }
    if (g.kind === 'plug') { g.px = lim(x, -0.68, 0.68); g.py = lim(y, -0.35, 0.36); }
    if (g.kind === 'knob' || g.kind === 'wheel') {
      const cy = g.kind === 'knob' ? 0.04 : 0.05; if (Math.hypot(x, y + cy) < 0.04) return;
      const a = Math.atan2(x, y + cy); let da = a - g.a; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI; g.a = a;
      if (g.kind === 'knob') { g.v = lim(g.v + da / (Math.PI / 5.4), 0, 9); this.act.set('knob', Math.round(g.v)); } else { this.wheelTurn += da; this.act.turn(da); }
    }
  }
  up(e) {
    const g = this.grabs.get(e.pointerId); if (!g) return;
    if (g.part) { if (e.type === 'pointerup') this.carry(e, g); g.part.held = null; }
    this.grabs.delete(e.pointerId); if (g.part) return;
    if (g.kind === 'plug') { const i = COL.reduce((b, c, i) => Math.abs(g.px - c) < Math.abs(g.px - COL[b]) ? i : b, 0); this.act.set('plug', i); }
    this.act.hold(g.kind, false);
  }
  release() { for (const g of this.grabs.values()) g.part ? g.part.held = null : this.act.hold(g.kind, false); this.grabs.clear(); }

  // parts that broke off
  // task: the loose part { id, control, part, color }; color is set while a task needs it.
  addPart(task) {
    const kind = task.control, M = this.m, src = kind === 'switches' ? M.sw[task.part].lever : kind === 'seq' ? M.seq[task.part].cap : M[kind];
    for (const [id, g] of this.grabs) if (g.kind === kind) { this.grabs.delete(id); this.act.hold(kind, false); }
    const o = new THREE.Group(), c = src.clone(); c.position.set(0, 0, kind === 'switches' ? -0.12 : -0.05); c.scale.setScalar(1); o.add(c); o.traverse(q => { q.castShadow = q.receiveShadow = false; });
    const tint = '#fff3d6', halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color: tint, transparent: true, opacity: 0.45, depthWrite: false, toneMapped: false })), reach = LOOSE[kind][1]; halo.scale.setScalar(reach * 5); o.add(halo);
    const home = src.position.clone(), socket = new THREE.Mesh(new THREE.RingGeometry(reach * 0.72, reach * 0.72 + 0.05, 36), new THREE.MeshBasicMaterial({ color: tint, transparent: true, toneMapped: false, depthWrite: false })); socket.position.set(home.x, home.y, 0.075); this.tiles[kind].add(socket);
    const at = this.tiles[kind].localToWorld(home.clone()), n = at.clone().project(this.cam), used = [...this.parts.values()].map(q => q.lane), lane = [0, 1, 2, 3].sort(() => Math.random() - 0.5).sort((a, b) => used.filter(x => x === a).length - used.filter(x => x === b).length)[0];
    src.visible = false; this.dirty = 2;
    this.parts.set(task.id, { task, kind, src, o, halo, socket, home, lane, deep: -at.z, x: n.x, y: n.y, t: 0, seed: Math.random() * 6, axis: new THREE.Vector3().randomDirection(), spin: (1.6 + Math.random() * 1.6) }); this.scene.add(o);
  }
  dropPart(task, done) {
    for (const [id, q] of [...this.parts]) if (!task || q.task === task) {
      this.parts.delete(id); for (const [p, g] of this.grabs) if (g.part === q) this.grabs.delete(p);
      this.scene.remove(q.o); q.socket.removeFromParent(); q.socket.geometry.dispose(); q.socket.material.dispose(); q.src.visible = true; this.dirty = 2;
      if (done) q.src.scale.setScalar(1.45);
    }
  }
  // for tests: where the parts are and where they belong, on the screen
  partSpots() { return [...this.parts.values()].map(q => ({ from: this.px(q.o.position), to: this.px(this.tiles[q.kind].localToWorld(q.home.clone().setZ(0.12))) })); }
  drift(dt) {
    const D = this.d * 0.8, tan = Math.tan(this.cam.fov * Math.PI / 360);
    for (const q of this.parts.values()) {
      q.t += dt; const s = q.seed;
      if (q.held) { q.x = q.held.x; q.y = q.held.y; }
      else {
        const e = 1 - Math.exp(-dt * 5), x = -0.4 + q.lane * 0.27 + Math.sin(q.t * 0.8 + s) * 0.13;
        // between the cards and the console, whole; when that is too narrow, in the middle
        const half = LOOSE[q.kind][0] * LOOSE[q.kind][1] / q.deep / tan, hi = this.top - half - 0.02, lo = this.limit + half * 0.8 + (this.floor || 0), y = hi > lo ? lo + (0.5 + 0.5 * Math.sin(q.t * 1.1 + s * 2)) * (hi - lo) : (this.top + this.limit) / 2;
        q.x += (Math.max(x, (this.left ?? -1) + half / this.cam.aspect + 0.03) - q.x) * e;      // left: where a button ends that would hide it
        q.y += (y - q.y) * e;
      }
      q.o.position.copy(this.at(q.x, q.y, D)); q.o.scale.setScalar(D / q.deep * LOOSE[q.kind][0] * (q.held ? 1.12 : 1));
      if (q.held) q.o.quaternion.slerp(this.panel.quaternion, 1 - Math.exp(-dt * 12)); else q.o.rotateOnAxis(q.axis, dt * q.spin);
      // Not needed now: calm. Needed by a task: its color, and the empty place blinks.
      const need = q.task.color, b = need ? 0.5 + 0.5 * Math.sin(q.t * 9) : 0; q.halo.material.color.set(need || '#fff3d6'); q.socket.material.color.set(need || '#8a8068');
      q.halo.material.opacity = this.fx.dark ? 1 : need ? 0.55 : 0.16; q.socket.material.opacity = need ? 0.35 + 0.65 * b : 0.55; q.socket.scale.setScalar(1 + 0.12 * b);
    }
  }

  // asteroids
  addRocks(task) {
    for (let i = 0; i < task.want; i++) {
      const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position, s = Math.random() * 9;
      for (let j = 0; j < p.count; j++) { const v = new THREE.Vector3().fromBufferAttribute(p, j), n = 1 + 0.2 * Math.sin(v.x * 3 + s) * Math.cos(v.y * 3.4 + s) + 0.12 * Math.sin(v.z * 6 + s * 2); p.setXYZ(j, v.x * n, v.y * n, v.z * n); }
      g.computeVertexNormals();
      const o = new THREE.Mesh(g, mat(task.source === 'gold' ? '#5fa3c4' : '#c9604f', 0.95, 0, { flatShading: true, emissive: task.source === 'gold' ? '#0f3f5a' : '#5a1810' }));
      const x = -0.74 + 1.48 * (i + 0.2 + Math.random() * 0.6) / task.want, y = Math.random(), size = this.tall ? 2.3 : 2.1;
      this.scene.add(o); this.rocks.set(task.id + ':' + i, { o, task, x, y, size, spin: Math.random() * 2 + 0.6, drift: (Math.random() - 0.5) * 0.12, t: 0 });
    }
  }
  shoot(r) { r.hit = true; this.laser(r.o.position.clone()); this.burst(r.o.position, '#ffb060', 26, 9); this.kill(r); this.act.rock(); }
  kill(r) { for (const [k, v] of this.rocks) if (v === r) this.rocks.delete(k); this.scene.remove(r.o); r.o.geometry.dispose(); r.o.material.dispose(); }
  clear() { this.dropRocks(); this.dropPart(); }
  dropRocks(task) { for (const r of [...this.rocks.values()]) if (!task || r.task === task) this.kill(r); }
  laser(to) {
    for (const sx of [-1, 1]) { const a = this.at(sx * 0.9, this.limit - 0.1, 9), d = to.clone().sub(a), o = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, d.length(), 6), new THREE.MeshBasicMaterial({ color: '#8dffb0', transparent: true, blending: THREE.AdditiveBlending, toneMapped: false })); o.position.copy(a).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); this.scene.add(o); this.shots.push({ o, l: 0.13, m: 0.13, beam: true }); }
  }

  // rival ships
  setRivals(list) {
    for (const s of this.ships.values()) this.scene.remove(s.o); this.ships.clear();
    list.forEach((p, i) => {
      const o = new THREE.Group(), hull = mat(p.color, 0.5, 0.2), dk = mat('#33343c', 0.5, 0.4), lit = new THREE.MeshBasicMaterial({ color: '#8fe3ff', toneMapped: false });
      const add = (g, m, x = 0, y = 0, z = 0) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); o.add(q); return q; };
      const nose = add(new THREE.ConeGeometry(0.75, 3.4, 8), hull, 0, 0, 1.6); nose.rotation.x = Math.PI / 2; nose.scale.z = 0.62;
      add(box(1.5, 0.95, 2.4, 0.25), hull, 0, 0, -1); add(box(0.8, 0.45, 1, 0.2), lit, 0, 0.42, 0.35);
      for (const sx of [-1, 1]) { const w = add(box(2.8, 0.13, 1.4, 0.05), dk, sx * 1.9, -0.1, -1.2); w.rotation.z = sx * 0.2; w.rotation.y = sx * 0.35; add(box(0.24, 0.75, 1.9, 0.08), hull, sx * 3.1, 0.2, -1.5); add(new THREE.CylinderGeometry(0.32, 0.4, 1.7, 14).rotateX(Math.PI / 2), dk, sx * 0.85, -0.25, -1.9); }
      const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color: '#7fd0ff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); fl.position.set(0, 0, -3); fl.scale.setScalar(4.5); o.add(fl);
      this.scene.add(o); this.ships.set(p.id, { o, slot: (i + 1) / (list.length + 1) * 2 - 1, up: list.length > 3 ? (i % 2 ? 0.09 : -0.07) : 0, far: 1 + Math.max(0, list.length - 2) * 0.09, ph: i * 2.1 });
    });
  }
  launch(id, incoming, done) {
    const s = this.ships.get(id), color = incoming ? '#ff3420' : '#2fc4ff', far = s ? s.o.position.clone() : this.at(0, 0.5, 60), near = this.at(0, this.limit - 0.25, 7);
    const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); this.scene.add(o);
    this.shots.push({ o, a: incoming ? far : near, b: incoming ? near : far, l: 0.5, m: 0.5, color, done: () => { this.burst(incoming ? near : far, color, 34, incoming ? 3 : 10); done?.(); } });
  }
  hurtShip(id) { const s = this.ships.get(id); if (s) this.burst(s.o.position, '#ffb060', 26, 7); }
  blowShip(id) { const s = this.ships.get(id); if (!s) return; this.burst(s.o.position, '#ffd080', 80, 16); this.burst(s.o.position, '#ff5a2a', 60, 9); this.scene.remove(s.o); this.ships.delete(id); }

  ring(kind, color) { const r = this.rings[kind]; if (r) r.material.color.set(color || '#2b2722'); }

  draw(dt, ctl) {
    this.pace(dt);      // first, because a new size empties the picture
    this.time += dt; if (ctl) this.ctl = ctl; const c = this.ctl, M = this.m, T = this.time, ease = 1 - Math.exp(-dt * 26);
    const grab = k => { for (const g of this.grabs.values()) if (g.kind === k) return g; };
    let moved = this.dirty > 0; if (moved) this.dirty--;
    const go = (o, key, to) => { const d = to - o[key]; if (Math.abs(d) < 0.0008) return; o[key] += d * ease; moved = true; };
    let g = grab('knob'); go(M.knob.rotation, 'z', -KNOB(g ? g.v * 0.4 + c.knob * 0.6 : c.knob));
    g = grab('throttle'); go(M.throttle.position, 'y', LEVER(g ? g.v * 0.5 + c.throttle * 0.5 : c.throttle));
    g = grab('slider'); go(M.slider.position, 'x', SLIDE(g ? g.v * 0.5 + c.slider * 0.5 : c.slider));
    for (const k in M.lcd) if (M.lcd[k].v !== c[k]) M.lcd[k](M.lcd[k].v = c[k]);
    M.sw.forEach((s, i) => { const on = c.switches >> i & 1; go(s.lever.rotation, 'x', on ? -0.55 : 0.55); s.lamp.material.emissiveIntensity = on ? 2.4 : 0; });
    M.seq.forEach(s => { s.on = Math.max(0, s.on - dt * 5); go(s.cap.position, 'z', s.on > 0.4 ? 0.055 : 0.1); s.m.emissiveIntensity = 0.25 + s.on * 1.6; });
    go(M.wheel.rotation, 'z', -this.wheelTurn);
    g = grab('button'); go(M.button.position, 'z', g ? 0.045 : 0.1); M.buttonMat.emissiveIntensity = g ? 1 : 0.15;
    g = grab('plug'); const p = M.plug.position, px = p.x, py = p.y; go(p, 'x', g ? g.px : COL[c.plug]); go(p, 'y', g ? g.py : -0.12); go(p, 'z', g ? 0.2 : 0.06);
    if (!M.cable.done || px !== p.x || py !== p.y || moved) { M.cable.done = 1; M.cable.geometry.dispose(); M.cable.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, -0.52, 0.02), new THREE.Vector3(p.x * 0.4, -0.43, 0.12), new THREE.Vector3(p.x * 0.9, p.y - 0.16, p.z + 0.16), new THREE.Vector3(p.x, p.y, p.z + 0.13)]), 18, 0.034, 7); }
    for (const o of [M.knob, M.throttle, M.slider, M.wheel, M.button, ...M.sw.map(x => x.lever), ...M.seq.map(x => x.cap)]) if (o.scale.x > 1) { o.scale.setScalar(Math.max(1, o.scale.x - dt * 2.4)); moved = true; }
    if (moved) this.r.shadowMap.needsUpdate = true;

    this.starMat.uniforms.uT.value = (this.starMat.uniforms.uT.value + this.speed * dt) % 300; this.starMat.uniforms.uL.value = 0.4 + this.speed * 0.07; this.planet.rotation.y += dt * 0.02; this.wonderMat.uniforms.t.value = this.time;
    const mid = (this.limit + this.top) / 2 + 0.03;
    for (const s of this.ships.values()) { s.o.position.copy(this.at(s.slot * 0.8 + Math.sin(T * 0.6 + s.ph) * 0.07, mid + s.up + Math.sin(T * 0.9 + s.ph) * 0.03, (this.tall ? 62 : 48) * s.far)); s.o.rotation.set(0.16 + Math.sin(T * 0.8 + s.ph) * 0.06, -0.55 + Math.sin(T * 0.5 + s.ph) * 0.25, Math.sin(T * 0.6 + s.ph) * 0.16); }
    // rocks stay between the cards and the console, also when more cards come
    let lo = this.limit + (this.tall ? 0.24 : 0.14); const hi = Math.max(lo + 0.12, this.top - (this.tall ? 0.14 : 0.1)); lo = Math.min(lo + (this.floor ? this.floor - 0.08 : 0), hi - 0.12); this.high = this.high === undefined ? hi : this.high + (hi - this.high) * Math.min(1, dt * 8);
    this.drift(dt);
    for (const r of this.rocks.values()) { r.t += dt; const q = 1 - Math.pow(1 - Math.min(1, r.t / 0.6), 3), dep = 200 - 150 * q - 20 * Math.min(1, 1 - r.task.left / r.task.total); r.o.position.copy(this.at(r.x + Math.sin(r.t * 0.8) * r.drift, lo + r.y * (this.high - lo), dep)); r.o.scale.setScalar(r.size); r.o.rotation.set(r.t * r.spin, r.t * r.spin * 0.7, 0); }
    for (const s of [...this.shots]) { s.l -= dt; const q = 1 - Math.max(0, s.l) / s.m; if (s.beam) s.o.material.opacity = 1 - q; else { s.o.position.lerpVectors(s.a, s.b, q * q); s.o.scale.setScalar(-s.o.position.z * 0.13); } if (s.l <= 0) { this.scene.remove(s.o); this.shots.splice(this.shots.indexOf(s), 1); s.done?.(); } }
    const A = this.spk.geometry.attributes; this.sp.forEach((s, i) => { if (s.l > 0) { s.l -= dt; s.p.addScaledVector(s.v, dt); const f = Math.max(0, s.l / s.m); A.position.setXYZ(i, s.p.x, s.p.y, s.p.z); A.color.setXYZ(i, s.c.r * f, s.c.g * f, s.c.b * f); if (s.l <= 0) A.position.setXYZ(i, 9999, 0, 0); } }); A.position.needsUpdate = A.color.needsUpdate = true;

    // trouble
    const near = (o, k, v, sp = 6) => { o[k] += (v - o[k]) * Math.min(1, dt * sp); };
    const dark = this.fx.dark || this.off ? 1 : 0, flick = this.fx.dark && Math.sin(T * 41) * Math.sin(T * 17) > 0.75 ? 0.6 : 0;
    near(this.key, 'intensity', this.off ? 0.12 : dark ? 0.25 + flick * 2 : 2.6); near(this.hemi, 'intensity', this.off ? 0.12 : dark ? 0.16 : 1);
    this.alarm.intensity = this.danger ? (0.5 + 0.5 * Math.sin(T * 11)) * 16 * this.danger : this.off ? 6 : 0;
    this.shake = Math.max(0, this.shake - dt * 1.6); const sh = Math.min(1, this.shake) ** 2 * 0.09 + (this.fx.shake ? 0.018 : 0);
    this.cam.position.set((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh, 0); this.cam.rotation.z = (Math.random() - 0.5) * sh * 0.25; this.cam.updateMatrixWorld();
    this.r.render(this.scene, this.cam);
  }
  // a slow phone gets fewer pixels
  pace(dt) {
    if (dt < 0.2) { this.avg = (this.avg || dt) * 0.97 + dt * 0.03; this.cnt = (this.cnt || 0) + 1; if (this.cnt > 90 && this.avg > 0.026 && this.ratio > 1) { this.ratio = Math.max(1, this.ratio - 0.35); this.cnt = 0; this.resize(); } }
  }
}
