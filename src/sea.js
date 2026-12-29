// What the flight from the wave looks like: the sea with its small waves, the giant that curls over the ship, the air, and the water on the window.
import * as THREE from 'three'; import { LIP, SWELLS } from './wave.js';
const CELL = 6, NOISE = `float h1(vec2 p){p=fract(p*vec2(.1031,.1137));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
uniform float t,gap,alt;uniform vec2 at;const vec3 SUN=vec3(-.551,.421,-.721),FAR=vec3(.60,.78,.80),SKY=vec3(.13,.27,.36);vec3 air(float y){return mix(FAR,SKY,smoothstep(-.02,.5,y));}`;
// The giant from the side: [forward, up]. The last point is the edge of the crest that hangs over.
const SIDE = [[92, -1], [48, 3], [20, 16], [4, 42], [0, 70], [12, 100], [44, 122], [88, 126], [136, 108], [182, 74], [LIP - 4, 36]];
const CURL = `float reach(float x){return .92+.18*n(vec2(x*.011,t*.22));}float tall(float x){return .9+.18*n(vec2(x*.006+9.,t*.12));}
vec2 bend(vec2 s,float v,float x){float k=smoothstep(.42,1.,v);return vec2(s.x*mix(1.,reach(x),k)+n(vec2(x*.05,t*1.3+v*4.))*7.*k,s.y*tall(x)-k*k*n(vec2(x*.02,t*.5))*12.);}`;

export class Sea {
  constructor(scene) {
    const U = this.u = { t: { value: 0 }, gap: { value: 300 }, alt: { value: 20 }, at: { value: new THREE.Vector2() }, a: { value: Array.from({ length: SWELLS }, () => new THREE.Vector4()) }, b: { value: Array.from({ length: SWELLS }, () => new THREE.Vector2()) } };
    const mat = (vertexShader, fragmentShader, more) => new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, vertexShader: NOISE + vertexShader, fragmentShader: NOISE + fragmentShader, ...more }), add = (g, m, order = 0) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.visible = false; o.renderOrder = order; scene.add(o); this.all.push(o); return o; }; this.all = [];
    // On this world there is air: a pale edge, darker above. The stars stay a little visible.
    add(new THREE.SphereGeometry(540, 32, 24), mat('varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', 'varying vec3 d;void main(){vec3 v=normalize(d);float c=n(v.xz/max(v.y+.12,.05)*1.3+t*.02)*.6+n(v.xz/max(v.y+.12,.05)*3.5)*.4;vec3 k=air(v.y)+smoothstep(.45,.8,c)*.12*smoothstep(0.,.15,v.y);k+=vec3(1.,.8,.5)*pow(max(dot(v,SUN),0.),24.)*.5;gl_FragColor=vec4(k,mix(1.,.86,smoothstep(.1,.6,v.y))*(1.-smoothstep(60.,390.,alt)*smoothstep(-.12,.3,v.y)));}', { depthTest: false, depthWrite: false, transparent: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor }), -2.5);
    const surface = `varying vec3 w,m;varying float r;varying vec2 q;void main(){vec3 c=normalize(m),V=normalize(-w);float d=length(w.xz),near=1.-smoothstep(40.,320.,d);
      float e=.35,a=n(q*.22+t*.5)+n(q*.55-t*.8)*.5;c=normalize(c+vec3(a-n((q+vec2(e,0))*.22+t*.5)-n((q+vec2(e,0))*.55-t*.8)*.5,0.,a-n((q+vec2(0,e))*.22+t*.5)-n((q+vec2(0,e))*.55-t*.8)*.5)*2.2*near);
      float fr=.04+.8*pow(1.-max(dot(c,V),0.),5.),h=w.y+alt;vec3 R=reflect(-V,c);vec3 col=mix(vec3(.01,.13,.19),vec3(.02,.24,.30),n(q*.02+3.));
      col+=vec3(.03,.40,.38)*smoothstep(3.,45.,h)*(.7+.3*n(vec2(q.x*.05,h*.07-t*.4)))+vec3(.05,.35,.32)*r*smoothstep(.5,1.,r)*.7;col=mix(col,air(max(R.y,0.)),fr);col+=vec3(1.,.9,.7)*pow(max(dot(R,SUN),0.),70.)*.9*near;
      float foam=smoothstep(.80,1.12,r+.42*(n(q*.16+vec2(0,t*.8))*.6+n(q*.5+vec2(t,0))*.4)-.2)*smoothstep(5.,12.,h)+smoothstep(.72,.86,n(q*.07+vec2(0.,-t*.12))*.62+n(q*.42)*.38)*.6*near+smoothstep(.62,.9,n(vec2(q.x*.22+h*.05,h*.10-t*1.1))*.65+n(vec2(q.x*.7,h*.2-t*1.6))*.35)*.4*smoothstep(8.,26.,h);
      foam+=smoothstep(gap-105.,gap-50.,w.z+n(q*.1+t)*30.);col=mix(col,vec3(.90,.97,.97),clamp(foam,0.,1.)*.88);
      col*=1.-.5*smoothstep(gap-${LIP}.-14.,gap-${LIP}.+34.,w.z);gl_FragColor=vec4(mix(col,FAR,smoothstep(130.,800.,d)),1.);}`;
    // The small waves are part of the water itself. The same shape as rise() in wave.js.
    this.grid = add(new THREE.PlaneGeometry(720, 660, 720 / CELL, 660 / CELL).rotateX(-Math.PI / 2).translate(0, 0, -150), mat(`uniform vec4 a[${SWELLS}];uniform vec2 b[${SWELLS}];varying vec3 w,m;varying float r;varying vec2 q;float part;
      float H(vec2 p){float o=0.;part=0.;for(int i=0;i<${SWELLS};i++){vec4 s=a[i];if(s.w<=0.)continue;float u=abs(p.x-s.x)/s.z,d=p.y-s.y+b[i].y*(p.x-s.x),c=1.-abs(d)/(b[i].x*(d>0.?.7:1.3));if(u>=1.||c<=0.)continue;float e=s.w*smoothstep(0.,1.,c)*(1.-smoothstep(.12,1.,u))*(.93+.14*n(vec2((p.x+at.x)*.07,float(i)*7.+t*.4)));if(e>o){o=e;part=e/s.w*smoothstep(8.,24.,s.w)+c*.25*(1.-u);}}
        vec2 k=p+at;return o+(sin(k.x*.09+t*1.1)*sin(k.y*.13-t*.9)+.5*sin(k.x*.23-t*1.7+k.y*.17))*.8;}
      void main(){vec2 p=position.xz-mod(at,${CELL}.);float x=H(p+vec2(2.5,0))-H(p-vec2(2.5,0)),z=H(p+vec2(0,2.5))-H(p-vec2(0,2.5)),y=H(p);r=part;m=vec3(-x,5.,-z);q=p+at;w=vec3(p.x,y-alt,p.y);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`, surface));
    this.flat = add(new THREE.RingGeometry(0.1, 1300, 64, 8).rotateX(-Math.PI / 2), mat('varying vec3 w,m;varying float r;varying vec2 q;void main(){r=0.;m=vec3(0,1,0);q=position.xz+at;w=vec3(position.x,-alt-1.6,position.z);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}', surface));
    // The giant: its side view, pulled along the sea.
    const line = new THREE.CatmullRomCurve3(SIDE.map(([s, y]) => new THREE.Vector3(s, y, 0))), NV = 60, NX = 130, W = 900, pos = [], nor = [], uv = [], idx = [];
    for (let j = 0; j <= NV; j++) { const v = j / NV, p = line.getPoint(v), d = line.getTangent(v); for (let i = 0; i <= NX; i++) { const x = i / NX * 2 - 1; pos.push(x * Math.abs(x) ** 0.5 * W, p.x, p.y); nor.push(0, d.x, d.y); uv.push(v, 0); if (i < NX && j < NV) { const a = j * (NX + 1) + i, b = a + NX + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    add(g, mat(`${CURL}varying vec3 w,m;varying float v,x;void main(){v=uv.x;x=position.x+at.x;vec2 s=bend(position.yz,v,x);w=vec3(position.x,s.y-alt,gap-s.x);m=vec3(0.,normal.y,normal.z);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
      `varying vec3 w,m;varying float v,x;void main(){float L=v*210.;vec2 k=vec2(x*.055,L*.045-t*2.1);float a=n(k)*.55+n(k*vec2(2.6,1.7))*.3+n(k*vec2(7.,2.5))*.15;
      vec3 c=normalize(vec3((n(k+vec2(.08,0.))-n(k-vec2(.08,0.)))*2.6,m.x,m.y)),N=normalize(vec3(c.x,-c.y,-c.z)),V=normalize(-w);if(dot(N,V)<0.)N=-N;float fr=.05+.6*pow(1.-max(dot(N,V),0.),4.);
      vec3 col=mix(vec3(.01,.11,.16),vec3(.03,.33,.36),smoothstep(.05,.6,v)*(.55+a*.7));float thin=smoothstep(.55,.98,v);col+=vec3(.10,.40,.38)*thin*(.45+a*.8);col=mix(col,air(max(reflect(-V,N).y,0.)),fr*.6);
      float foam=smoothstep(.60,.78,a)*(.35+.4*smoothstep(.3,0.,v)+.35*thin);foam+=smoothstep(.93,.995,v+(n(vec2(x*.16,t*1.6))-.5)*.08)+smoothstep(.16,.02,v+(n(vec2(x*.1,t))-.5)*.08);
      col=mix(col,vec3(.93,.98,.98),clamp(foam,0.,1.)*.9);if(v>.99+.012*n(vec2(x*.12,t*1.6)))discard;gl_FragColor=vec4(mix(col,FAR,smoothstep(200.,900.,length(w))),1.);}`));
    // The water that falls from its edge, with openings here and there.
    const f = new THREE.PlaneGeometry(2, 1, NX, 14).translate(0, 0.5, 0), fp = f.attributes.position; for (let i = 0; i < fp.count; i++) { const q = fp.getX(i); fp.setX(i, q * Math.abs(q) ** 0.5 * W); }
    add(f, mat(`${CURL}varying float x,k;varying vec3 w;void main(){x=position.x+at.x;k=1.-position.y;vec2 s=bend(vec2(${SIDE.at(-1)[0]}.,${SIDE.at(-1)[1]}.),1.,x);w=vec3(position.x,s.y*(1.-k)+4.*pow(1.-k,8.)-alt,gap-s.x+3.*pow(1.-k,8.)-sin(k*1.57)*9.);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
      `varying float x,k;varying vec3 w;void main(){float y=k*k*2.4-t*2.6,a=n(vec2(x*.5,y*2.))*.5+n(vec2(x*1.4,y*3.2))*.5,open=smoothstep(.36,.62,n(vec2(x*.035,t*.35)));float o=smoothstep(.40,.72,a+.16*(1.-k)-.12)*open*.85+smoothstep(.72,1.,k)*.65*n(vec2(x*.12,t*2.-k*4.))+smoothstep(.12,0.,k)*.7;
      gl_FragColor=vec4(mix(vec3(.55,.80,.80),vec3(.95,.99,1.),a),clamp(o,0.,.92)*(1.-smoothstep(200.,700.,length(w))));}`, { transparent: true, depthWrite: false }), 1); scene.add(this.chart());
  }
  // The map: a float on the water, with its picture standing over it in light, and a beam that is seen from far away.
  chart() {
    const c = document.createElement('canvas'); c.width = 512; c.height = 340; const g = c.getContext('2d'), I = '#fff3d6'; g.fillStyle = '#ffc21a40'; g.strokeStyle = I; g.lineWidth = 10; g.beginPath(); g.roundRect(8, 8, 496, 324, 26); g.fill(); g.stroke(); g.lineWidth = 2; g.globalAlpha = 0.45; g.beginPath(); for (let i = 1; i < 8; i++) { g.moveTo(i * 64, 14); g.lineTo(i * 64, 326); } for (let i = 1; i < 5; i++) { g.moveTo(14, i * 68); g.lineTo(498, i * 68); } g.stroke(); g.globalAlpha = 1;
    g.lineWidth = 9; g.setLineDash([22, 16]); g.beginPath(); g.moveTo(70, 270); g.bezierCurveTo(180, 90, 270, 330, 420, 95); g.stroke(); g.setLineDash([]); g.fillStyle = I; for (const [x, y, r] of [[70, 270, 15], [210, 80, 7], [330, 260, 9], [120, 130, 6], [440, 230, 7]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 15 : 36; g.lineTo(420 + Math.cos(a) * r, 95 + Math.sin(a) * r); } g.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const M = this.map = new THREE.Group(), add = (geo, col, y, more) => { const o = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col, toneMapped: false, ...more })); o.position.y = y; o.frustumCulled = false; M.add(o); return o; };
    add(new THREE.CylinderGeometry(3.6, 5, 5, 14), '#e8643c', 1.5); add(new THREE.CylinderGeometry(4.15, 4.4, 1, 14), '#fff3d6', 2.6); this.sheet = add(new THREE.PlaneGeometry(24, 16), '#ffffff', 13.5, { map: t, transparent: true, side: THREE.DoubleSide, depthWrite: false }); this.sheet.renderOrder = 3;
    this.beam = add(new THREE.CylinderGeometry(0.9, 0.9, 170, 10, 1, true), '#fff3d6', 100, { transparent: true, opacity: 0.5, depthWrite: false }); this.beam.renderOrder = 2; M.visible = false; return M;
  }
  show(on) { for (const o of this.all) o.visible = on; if (!on) this.map.visible = false; }
  // go: how fast the ship moves in the picture
  draw(dt, e, T, go) {
    this.show(!!e.sea); if (!e.sea) return; const U = this.u; U.t.value = T; U.gap.value = e.gap; U.alt.value = e.alt; U.at.value.x += e.f.x * go * dt; U.at.value.y += e.f.z * go * dt;
    const q = e.map, d = Math.hypot(q.x, q.z), k = Math.min(1, 700 / Math.max(1, d)); this.map.visible = !e.got && d < 2600; this.map.position.set(q.x * k, q.y - 9, q.z * k); this.map.rotation.set(Math.sin(T * 1.3) * 0.07, Math.atan2(-q.x, -q.z), Math.sin(T * 1.7) * 0.08); this.sheet.scale.setScalar((q.r / 16) * (1 + Math.sin(T * 4) * 0.03)); const w = Math.max(1, d / 260); this.beam.scale.set(w, 1, w);
    U.a.value.forEach((a, i) => { const q = e.swells[i]; if (q) { a.set(q.x, q.z, q.w, q.h * q.up); U.b.value[i].set(q.l, q.skew); } else a.w = 0; });
  }
}

// Water on the window: a sheet that runs off, and drops that slide down.
export class Wet {
  constructor() {
    this.drops = []; this.sheet = 0; const c = this.pic = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 30, 6, 32, 32, 30);
    q.addColorStop(0, '#0a2a3300'); q.addColorStop(0.75, '#0a2a3338'); q.addColorStop(0.95, '#04182088'); q.addColorStop(1, '#04182000'); g.fillStyle = q; g.beginPath(); g.arc(32, 32, 30, 0, 7); g.fill();      // a small lens: dark above, the bright sky below
    const b = g.createRadialGradient(32, 44, 1, 32, 42, 20); b.addColorStop(0, '#e6fafaa0'); b.addColorStop(1, '#e6fafa00'); g.fillStyle = b; g.beginPath(); g.arc(32, 32, 27, 0, 7); g.fill(); g.fillStyle = '#ffffffd0'; g.beginPath(); g.arc(24, 20, 3, 0, 7); g.fill();
  }
  splash(k, w, h) { this.sheet = Math.max(this.sheet, k); for (let i = 0; i < 34 * k && this.drops.length < 70; i++) this.drops.push({ x: Math.random() * w, y: Math.random() * h, r: 3 + Math.random() ** 3 * 17, l: 1 + Math.random() * 2, v: 10 + Math.random() * 50, p: Math.random() * 6 }); }
  draw(g, dt, w, h, T) {
    if (this.sheet > 0) {
      const k = this.sheet = Math.max(0, this.sheet - dt * 0.95), y0 = h * (1 - k) * 0.9; g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); const q = g.createLinearGradient(0, y0 - h * 0.4, 0, h); q.addColorStop(0, '#d9f5f500'); q.addColorStop(0.5, '#a9dfe2'); q.addColorStop(1, '#5fb4bd'); g.globalAlpha = Math.min(0.8, k * 1.1); g.fillStyle = q; g.fillRect(0, 0, w, h);
      g.lineCap = 'round'; g.strokeStyle = '#f4ffff'; for (let i = 0; i < 16; i++) { const x = (i * 0.618 % 1) * w, a = y0 * (0.5 + (i * 0.37 % 1) * 0.7); g.globalAlpha = k * (0.25 + (i % 4) * 0.12); g.lineWidth = 3 + i * 7 % 15; g.beginPath(); g.moveTo(x, a); g.bezierCurveTo(x + Math.sin(T * 6 + i) * 12, a + h * 0.2, x - 10, a + h * 0.4, x + Math.sin(T * 4 + i * 2) * 9, h); g.stroke(); } g.restore();
    }
    for (const d of this.drops) { d.l -= dt; d.y += d.v * dt * (0.4 + 0.6 * Math.max(0, Math.sin(T * 3 + d.p))); if (d.y > h - d.r) d.l = 0; const s = d.r * 2; g.globalAlpha = Math.min(1, Math.max(0, d.l)); g.drawImage(this.pic, d.x - d.r, d.y - d.r, s, s * 1.3); } g.globalAlpha = 1; this.drops = this.drops.filter(d => d.l > 0);
  }
}
