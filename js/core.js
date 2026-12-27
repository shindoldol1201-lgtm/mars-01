// ─────────────────────────────────────────────────────────────
// core.js : 수학 유틸, 노이즈, 모델 빌더, 셀셰이딩 + 잉크 라인 렌더 파이프라인
// ─────────────────────────────────────────────────────────────
THREE.ColorManagement.enabled = false;
const V3 = THREE.Vector3, TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];
function rng(seed) { let s = seed | 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hash2(x, y) { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }
function noise(x, y) { // -1..1
  const ix = Math.floor(x), iy = Math.floor(y); let fx = x - ix, fy = y - iy;
  fx = fx * fx * fx * (fx * (fx * 6 - 15) + 10); fy = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const a = hash2(ix, iy), b = hash2(ix + 1, iy), c = hash2(ix, iy + 1), d = hash2(ix + 1, iy + 1);
  return (a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy) * 2 - 1;
}
const fbm = (x, y) => noise(x, y) * .6 + noise(x * 2.1 + 7, y * 2.1 + 3) * .28 + noise(x * 4.3 + 1, y * 4.3 + 9) * .12;

// ── 모델 빌더: 색칠된 기본 도형들을 하나의 지오메트리로 합친다 ──
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _c = new THREE.Color(), _v = new V3(), _s = new V3();
class Build {
  constructor() { this.p = []; this.n = []; this.c = []; this.col = '#fff'; this.glow = 0; }
  // at = [x,y,z, rx,ry,rz, sx,sy,sz]
  add(geo, col, at = [], glow = 0) {
    const [x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx] = at;
    _m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(_m);
    const P = g.attributes.position.array, N = g.attributes.normal.array; _c.set(col);
    for (let i = 0; i < P.length; i++) { this.p.push(P[i]); this.n.push(N[i]); }
    for (let i = 0; i < P.length / 3; i++) this.c.push(_c.r, _c.g, _c.b, glow);
    return this;
  }
  box(w, h, d, col, at, r = .04, glow) { r = Math.min(r, w / 2.01, h / 2.01, d / 2.01); return this.add(new THREE.RoundedBoxGeometry(w, h, d, 1, r), col, at, glow); }
  cyl(r1, r2, h, col, at, seg = 14, glow) { return this.add(new THREE.CylinderGeometry(r1, r2, h, seg), col, at, glow); }
  sph(r, col, at, glow, seg = 14) { return this.add(new THREE.SphereGeometry(r, seg, Math.ceil(seg * .7)), col, at, glow); }
  tor(r, t, col, at, glow, arc = TAU, seg = 20) { return this.add(new THREE.TorusGeometry(r, t, 7, seg, arc), col, at, glow); }
  cap(r, h, col, at, glow) { return this.add(new THREE.CapsuleGeometry(r, h, 4, 10), col, at, glow); }
  lathe(pts, col, at, seg = 16, glow) { return this.add(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg), col, at, glow); }
  // 옆모습(z,y) 외곽선을 x 방향 두께로 압출
  ext(pts, w, col, at = [], bevel = .05, glow) {
    const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
    const g = new THREE.ExtrudeGeometry(sh, { depth: w - bevel * 2, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1 });
    g.translate(0, 0, -(w - bevel * 2) / 2); g.rotateY(-Math.PI / 2); return this.add(g, col, at, glow);
  }
  // 울퉁불퉁한 바위: 정점을 노이즈로 밀고 면 노멀 사용
  rock(r, col, at, seed = 1, amp = .3, det = 1, flatY = 1) {
    const g = new THREE.IcosahedronGeometry(r, det), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { _v.fromBufferAttribute(p, i); const k = 1 + amp * noise(_v.x / r * 1.3 + seed * 9.1 + _v.y / r, _v.z / r * 1.3 + seed * 3.7 - _v.y / r); p.setXYZ(i, _v.x * k, _v.y * k * flatY, _v.z * k); }
    g.computeVertexNormals(); return this.add(g, col, at);
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('aC', new THREE.Float32BufferAttribute(this.c, 4));
    const x = []; for (let i = 0; i < this.c.length; i += 4) { const k = this.c[i] * 7.13 + this.c[i + 1] * 13.7 + this.c[i + 2] * 5.31; x.push(.25 + .7 * (k - Math.floor(k)), 1); }
    g.setAttribute('aX', new THREE.Float32BufferAttribute(x, 2));
    g.computeBoundingSphere(); return g;
  }
}
const geoCache = {};
const cg = (key, fn) => geoCache[key] || (geoCache[key] = (() => { const b = new Build(); fn(b); return b.geo(); })());

// ── 공유 유니폼 ──
const U = {
  uTime: { value: 0 }, uSun: { value: new V3(.5, .7, .4).normalize() },
  uLight: { value: new THREE.Color(1, 1, 1) }, uShade: { value: new THREE.Color(.62, .52, .74) },
  uFog: { value: new THREE.Color('#f3cdb4') }, uFogD: { value: 620 },
  uTop: { value: new THREE.Color('#7fa9d6') }, uMid: { value: new THREE.Color('#c9bfd6') }, uNight: { value: 0 },
  uWater: { value: new THREE.Color('#46b3ad') },
  uIn: { value: 0 }, uAmb: { value: 1 }, uPL: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, uPC: { value: Array.from({ length: 8 }, () => new V3()) }, uTorch: { value: new THREE.Vector4() }, uTorchD: { value: new V3(0, 0, 1) }, uTorchK: { value: 0 }, // 실내 조명
  uSh: { value: null }, uShM: { value: new THREE.Matrix4() },
};
const GLSL_NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
`;
const VERT = `
in vec4 aC; in vec2 aX; out vec4 vC; out vec2 vX; out vec3 vN; out vec3 vW; out vec3 vO;
#if MODE==1
in vec3 aR; out vec3 vR;
#endif
out vec3 vS; uniform float uTime;
void main(){
  vec4 p=vec4(position,1.); vec3 n=normal; vS=vec3(0.); vC=aC; vX=aX; vO=position;
  #ifdef USE_INSTANCING
    vO=position*length(instanceMatrix[0].xyz)+instanceMatrix[3].xyz*.37;
    p=instanceMatrix*p; n=mat3(instanceMatrix)*n;
    #if MODE==4
      vec4 p0=p; float k=max(0.,position.y); p.x+=sin(uTime*1.8+instanceMatrix[3].x*.4+p.z*.15)*k*k*.13; p.z+=cos(uTime*1.3+instanceMatrix[3].z*.4)*k*k*.07; vS=p0.xyz-p.xyz;
    #endif
  #endif
  #ifdef USE_INSTANCING_COLOR
    vC.rgb*=instanceColor;
  #endif
  #if MODE==1
    vR=aR;
  #endif
  vec4 w=modelMatrix*p; vW=w.xyz; vN=mat3(modelMatrix)*n; gl_Position=projectionMatrix*viewMatrix*w;
}`;
const FRAG = `
layout(location=0) out vec4 oC; layout(location=1) out vec4 oN;
in vec4 vC; in vec2 vX; in vec3 vN; in vec3 vW; in vec3 vO; in vec3 vS;
#if MODE==1
in vec3 vR;
#endif
uniform float uTime,uFogD,uNight,uFlash,uFogMax; uniform vec4 uPaint; uniform vec3 uSun,uLight,uShade,uFog,uTop,uWater; uniform sampler2D uSh; uniform mat4 uShM;
uniform float uIn,uAmb,uTorchK; uniform vec4 uPL[8],uTorch; uniform vec3 uPC[8],uTorchD;
${GLSL_NOISE}
float shadowF(vec3 w,vec3 n){
  vec3 c=(uShM*vec4(w+n*.14,1.)).xyz*.5+.5;
  if(c.x<.01||c.y<.01||c.x>.99||c.y>.99||c.z>1.) return 1.;
  // 3x3 이중선형 PCF 후 임계값 → 매끈한 경계의 카툰 그림자
  vec2 q=c.xy*2048.-.5,b=floor(q),f=q-b; float s=0.,z=c.z-.0008;
  for(int j=-1;j<=2;j++)for(int i=-1;i<=2;i++){float wx=i==-1?1.-f.x:i==2?f.x:1.,wy=j==-1?1.-f.y:j==2?f.y:1.; s+=wx*wy*step(z,texelFetch(uSh,ivec2(b)+ivec2(i,j),0).r);}
  // 그림자 범위 끝에서는 서서히 옅어진다 (툭 끊기거나 튀어나오지 않게)
  vec2 e=abs(c.xy-.5)*2.; return mix(smoothstep(.3,.7,s/9.),1.,smoothstep(.78,.97,max(e.x,e.y)));
}
// 오브젝트 공간에서 표면 결: 얼룩 · 벗겨짐 · 긁힌 자국 · 짧은 펜 선
vec2 triUV(vec3 p,vec3 n){vec3 a=abs(n);return a.y>a.x&&a.y>a.z?p.xz:a.x>a.z?p.zy:p.xy;}
void main(){
  vec3 n=normalize(vN); if(!gl_FrontFacing) n=-n;
  vec3 base=vC.rgb; float glow=vC.a;
  if(uPaint.a>0.&&glow<.02){ float mx=max(max(base.r,base.g),base.b),mn=min(min(base.r,base.g),base.b); vec3 lw=vec3(.3,.59,.11); base=mix(base,uPaint.rgb*(dot(base,lw)/dot(uPaint.rgb,lw)),uPaint.a>1.5?1.:smoothstep(.24,.42,(mx-mn)/(mx+.001))); }
  float dist=length(vW-cameraPosition);
  float id=vX.x; float ink=0.;
#if MODE==4
  id=.02; n=normalize(mix(n,vec3(0.,1.,0.),.72));
#endif
#if MODE==0||MODE==4
  float ao=smoothstep(.0,.95,vX.y); base*=mix(vec3(.6,.47,.62),vec3(1.),ao);
  #if MODE==4
  base*=mix(1.22,1.,uNight);
  #endif
  vec2 tu=triUV(vO,normalize(cross(dFdx(vO),dFdy(vO)))); float px_=length(fwidth(tu))+1e-5;
  float st1=vn(tu*1.7+3.)*.6+vn(tu*5.3)*.4, st2=vn(tu*13.)*.55+vn(tu*31.)*.45;
  float k1=smoothstep(.12,.02,px_), k2=smoothstep(.03,.006,px_);
  base*=1.-.085*smoothstep(.52,.56,st1)*k1; base=mix(base,base*1.06+.012,smoothstep(.35,.31,st1)*k1*.8);
  base=mix(base,base*.72,smoothstep(.7,.73,st2)*k2*.55); base=mix(base,min(base*1.22+.05,vec3(1.)),smoothstep(.27,.245,st2)*k2*.6);
  vec2 sc=tu*vec2(7.,19.); vec2 ci=floor(sc),cf=fract(sc)-.5; float cr=h21(ci); cf.y+=cf.x*(cr-.5)*1.4;
  ink+=step(.95,cr)*(1.-smoothstep(.05,.05+px_*22.,abs(cf.y)))*step(abs(cf.x),.18+.3*h21(ci+5.))*k2*.42;
  base=mix(base,base*vec3(.86,.8,.76),smoothstep(.75,.2,ao)*.5);
#endif
#if MODE==1
  id=.2;
  // 경사면: 지층 줄무늬 / 평지: 짧은 펜 자국과 색 얼룩
  float steep=smoothstep(.86,.7,n.y+ (vn(vW.xz*.12)-.5)*.12);
  float warp=vn(vW.xz*.05)*5.+vn(vW.xz*.4)*.7; float st=vW.y*.42+warp*.42;
  float band=h21(vec2(floor(st),3.));
  vec3 rock=vR*(.86+.24*band);
  float fw=fwidth(st); float sl=1.-smoothstep(fw*.7,fw*1.8,abs(fract(st)-.5)*1.);
  ink+=steep*sl*.26*smoothstep(200.,40.,dist);
  float patch_=smoothstep(.5,.53,vn(vW.xz*.045+9.)*.7+vn(vW.xz*.21)*.3);
  base=mix(base,base*vec3(1.05,1.04,1.0)+.015,patch_);
  base=mix(base,rock,steep);
  if(dist<130.){
    vec2 q=vW.xz*vec2(.9,1.6); q.x+=vn(vW.xz*.2)*2.; vec2 ce=floor(q),f=fract(q)-.5; float r=h21(ce);
    f+=vec2(h21(ce+3.)-.5,h21(ce+7.)-.5)*.5; float L=.08+.26*h21(ce+1.);
    float d=length(vec2(max(abs(f.x)-L,0.),f.y+f.x*f.x*.5*(r-.9)*8.));
    ink+=step(.95,r)*(1.-smoothstep(.025,.06,d))*.4*smoothstep(90.,30.,dist)*(1.-steep);
  }
  if(dist<75.){
    vec2 q2=vW.xz*3.1; vec2 c2=floor(q2),g2=fract(q2)-.5; float r2=h21(c2+11.); g2+=vec2(h21(c2+13.)-.5,h21(c2+17.)-.5)*.6; float k=smoothstep(75.,18.,dist)*(1.-steep);
    float dd=length(g2*vec2(1.,1.5)); float rr=.07+.1*h21(c2+19.); ink+=step(.93,r2)*(smoothstep(rr+.05,rr+.02,dd)-smoothstep(rr,rr-.04,dd))*.6*k; base=mix(base,base*1.12,step(.93,r2)*smoothstep(rr,rr-.03,dd)*k);
    float ck=abs(vn(vW.xz*.55+vn(vW.xz*1.7)*.8)-.5); float mk=smoothstep(.56,.66,vn(vW.xz*.07+4.)); ink+=(1.-smoothstep(.002,.009,ck))*mk*.22*k;
    base*=1.-.07*smoothstep(.55,.6,vn(vW.xz*1.3)*.6+vn(vW.xz*4.1)*.4)*k;
  }
  float shore=1.-smoothstep(.0,.55,abs(vW.y-.35-.2*sin(uTime*.9+vW.x*.2+vW.z*.13)-.5*vn(vW.xz*.3)));
  if(vW.y<1.6) base=mix(base,vec3(.98,.97,.93),smoothstep(.45,.55,shore)*.85);
  if(vW.y<0.) base=mix(base,uWater,.5);
#endif
#if MODE==2
  id=.1; float a1=vn(vW.xz*.09+uTime*.12),a2=vn(vW.xz*.22-uTime*.17);
  float w=a1*.6+a2*.4; vec3 V=normalize(cameraPosition-vW); float fr=pow(1.-max(V.y,0.),3.);
  base=mix(uWater,uWater*.8+uTop*.12,smoothstep(.5,.52,w)); base=mix(base,mix(uTop,uFog,.5),smoothstep(.25,.95,fr)*.6);
  vec2 rq=vW.xz*vec2(.05,.3)+vec2(uTime*.05,0.); float rl=vn(rq*3.+w*2.); float fw=fwidth(rl)+.004;
  float line=1.-smoothstep(fw,fw*2.2,abs(rl-.74)); base=mix(base,vec3(.97,.98,.95),line*.75*smoothstep(420.,60.,dist));
  n=vec3(0,1,0);
#endif
#if MODE==5
  // 구름: 위는 크림색, 아래는 복숭아/보라 그늘
  id=0.; float k=dot(n,normalize(uSun+vec3(0,.6,0)));
  vec3 hi=mix(vec3(1.,.985,.94),vec3(.36,.4,.62),uNight),mi=mix(vec3(.985,.9,.84),vec3(.27,.3,.52),uNight),lo=mix(mix(uFog,vec3(.86,.72,.78),.45),vec3(.2,.22,.42),uNight);
  vec3 cc=mix(lo,mi,smoothstep(-.12,-.06,k)); cc=mix(cc,hi,smoothstep(.3,.36,k)); cc=mix(cc,uFog,vC.r*.35*smoothstep(260.,20.,vW.y));
  oC=vec4(cc,1.); oN=vec4(n*.5+.5,.02); return;
#endif
  float ndl=dot(n,uSun); float sh=1.;
  if(dist<130.) sh=shadowF(vW+vS,n); // 흔들리는 풀은 흔들리기 전 자리의 그림자를 쓴다
  float lit=smoothstep(.04,.09,ndl)*sh; float mid=smoothstep(.42,.47,ndl);
  float ish=lit; vec3 col; if(uIn>.5){
    // 실내: 어두운 바탕 + 끊어지는 빛 웅덩이(전등 8개) + 래티의 손전등 + 천장 구멍으로 드는 햇빛
    vec3 a=vec3(0.); for(int i=0;i<8;i++){float R_=uPL[i].w; if(R_<=0.) continue; vec3 l=uPL[i].xyz-vW; float d=length(l); float k=(1.-d/R_)*(.35+.65*max(dot(n,l/d),0.)); a+=uPC[i]*(.34*smoothstep(.0,.03,k)+.36*smoothstep(.2,.24,k)+.3*smoothstep(.42,.47,k));}
    vec3 tl=vW-uTorch.xyz; float td=length(tl); float tc=dot(tl/td,uTorchD); float tk=uTorchK*smoothstep(38.,8.,td)*(.35+.65*max(-dot(n,tl/td),0.)); vec3 tr=vec3(1.,.95,.82)*tk*(.55*smoothstep(.86,.868,tc)+.5*smoothstep(.93,.936,tc));
    vec3 il=min(a*.8+tr,vec3(1.08)); float am=mix(.78,1.,smoothstep(-.6,.7,n.y))*uAmb; col=base*(uShade*am+il*(1.-uShade*am*.55)); col=mix(col,base*uLight*mix(.95,1.06,mid),lit*.92); lit=max(lit,clamp(dot(il,vec3(.4)),0.,1.));
  } else col=mix(base*uShade,base*uLight*mix(.93,1.03,mid),lit);
#if MODE!=2
  // 그늘에 들어가는 해칭 (뫼비우스 펜 터치)
  float hs=exp2(-floor(log2(max(dist,4.)/7.))); float hc=(vW.y*1.3+(vW.x-vW.z)*.75)*hs*4.6+vn(vW.xz*hs*2.)*.4; float hw=fwidth(hc);
  float ha=(1.-smoothstep(hw*.5,hw*1.4+.04,abs(fract(hc)-.5)))*step(hw,.4);
  ink+=ha*(1.-lit)*.11*smoothstep(120.,20.,dist);
  float rim=pow(1.-max(dot(n,normalize(cameraPosition-vW)),0.),3.); col+=uLight*.12*smoothstep(.5,.6,rim)*lit*step(.21,id);
#endif
  col=mix(col,vec3(.17,.1,.18),clamp(ink,0.,.7));
  col=mix(col,vC.rgb*1.08,glow); col=mix(col,vec3(1.),uFlash);
  float f=1.-exp(-pow(dist/uFogD,1.6)); f=min(f*mix(1.,.55,glow),uFogMax);
  oC=vec4(mix(col,uFog,f),1.); oN=vec4(n*.5+.5,glow>.5?.06:id);
}`;
function mkMat(mode = 0, opt = {}) {
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: FRAG, defines: { MODE: mode }, side: opt.side ?? THREE.FrontSide,
    uniforms: { ...U, uFlash: { value: 0 }, uFogMax: { value: opt.fogMax ?? .93 }, uPaint: { value: new THREE.Vector4(0, 0, 0, 0) } }
  });
}
const MAT = { std: mkMat(0), dbl: mkMat(0, { side: THREE.DoubleSide }), terrain: mkMat(1), water: mkMat(2), sway: mkMat(4, { side: THREE.DoubleSide }), cloud: mkMat(5), far: mkMat(0, { fogMax: .8 }) };
function mesh(geo, mat = MAT.std, shadow = true) { const m = new THREE.Mesh(geo, mat); if (shadow) m.layers.enable(1); return m; }

// ── 렌더 파이프라인: 그림자 → (색+노멀+깊이) → 잉크 라인 합성 → FXAA ──
const _sx = new THREE.Vector3(), _sy = new THREE.Vector3(), _sz = new THREE.Vector3(), _sd = new THREE.Vector3();
const R = {
  scale: 1, lm: 1, fm: 1, shP: new THREE.Vector3(1e9, 0, 0), hurt: 0, boost: 0, fade: 0,
  init(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    r.autoClear = true; r.setClearColor(0, 0); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.info.autoReset = false;
    this.scene = new THREE.Scene(); this.scene.matrixWorldAutoUpdate = true;
    this.cam = new THREE.PerspectiveCamera(60, 1, .15, 4200);
    const SZ = 2048; this.sRT = new THREE.WebGLRenderTarget(SZ, SZ, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.sRT.depthTexture = new THREE.DepthTexture(SZ, SZ, THREE.UnsignedIntType); U.uSh.value = this.sRT.depthTexture;
    this.sCam = new THREE.OrthographicCamera(-48, 48, 48, -48, 1, 500); this.sCam.layers.set(1);
    this.sMat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, vertexShader: `void main(){vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\ngl_Position=projectionMatrix*modelViewMatrix*p;}`, fragmentShader: `layout(location=0) out vec4 o;void main(){o=vec4(1.);}` });
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    this.qs = new THREE.Scene(); this.quad = new THREE.Mesh(q); this.quad.frustumCulled = false; this.qs.add(this.quad); this.qc = new THREE.Camera();
    const vs = `out vec2 vU;void main(){vU=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`;
    this.post = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, vertexShader: vs,
      uniforms: { tC: { value: null }, tN: { value: null }, tD: { value: null }, px: { value: new THREE.Vector2() }, nf: { value: new THREE.Vector2(.15, 4200) }, uW: { value: 1 }, uHurt: { value: 0 }, uBoost: { value: 0 }, uFade: { value: 0 }, uTime: U.uTime, uNight: U.uNight, uFogD: U.uFogD, uStorm: { value: new THREE.Vector3() }, uDust: U.uFog },
      fragmentShader: `layout(location=0) out vec4 o;in vec2 vU;uniform sampler2D tC,tN,tD;uniform vec2 px,nf;uniform float uW,uHurt,uBoost,uFade,uTime,uNight,uFogD;uniform vec3 uStorm,uDust;
${GLSL_NOISE}
float iz(vec2 u){float d=texture(tD,u).r*2.-1.;return ((nf.y+nf.x)-d*(nf.y-nf.x))/(2.*nf.y*nf.x);}
void main(){
  vec2 u=vU; float asp=px.y/px.x;
  // 손그림처럼 선이 살짝 떨리도록 샘플 위치를 흔든다
  vec2 wob=(vec2(vn(u*vec2(asp,1.)*46.),vn(u*vec2(asp,1.)*46.+31.))-.5)*px*1.7*uW; vec2 e=u+wob;
  vec2 a=vec2(px.x*uW,0.),b=vec2(0.,px.y*uW);
  float c=iz(e),l=iz(e-a),r=iz(e+a),t=iz(e+b),d=iz(e-b); float nr=max(c,max(max(l,r),max(t,d))),z=1./nr;
  float ed=max(abs(l+r-2.*c),abs(t+d-2.*c))/nr; ed=smoothstep(.035,.11,ed);
  vec4 nc=texture(tN,e),nl=texture(tN,e-a),nR=texture(tN,e+a),nt=texture(tN,e+b),nd=texture(tN,e-b);
  float en=max(distance(nl.xyz,nR.xyz),distance(nt.xyz,nd.xyz)); en=smoothstep(.3,.62,en)*smoothstep(190.,40.,z);
  float ei=max(abs(nl.a-nR.a),abs(nt.a-nd.a)); ei=smoothstep(.02,.05,ei)*smoothstep(160.,50.,z);
  float mn=min(nc.a,min(min(nl.a,nR.a),min(nt.a,nd.a)));
  float cloud=step(.01,nc.a)*step(nc.a,.03);
  float ink=max(ed*.95,max(en*.72,ei*.6)*step(.07,mn));
  ink*=mix(1.,.1,smoothstep(45.,uFogD*1.1,z)); ink=mix(ink,ed*.18,cloud);
  vec3 col=texture(tC,u).rgb;
  col=mix(col,mix(vec3(.15,.09,.17),vec3(.05,.05,.13),uNight),ink);
  // 모래 폭풍: 거리에 따라 짙어지는 먼지와 옆으로 흐르는 바람결
  if(uStorm.x>.01){float sx=u.x*asp+uStorm.y,sy=u.y+uStorm.z,k=uStorm.x;float hz=1.-exp(-z/85.);float m1=vn(vec2(sx*2.1,sy*7.))*.6+vn(vec2(sx*4.6+9.,sy*17.))*.4;float m2=vn(vec2(sx*3.4+uStorm.y*.7,sy*46.+5.));
    float bank=smoothstep(.47,.5,m1)*.16+smoothstep(.6,.63,m1)*.14;float near=smoothstep(3.,16.,z);vec3 D=uDust;col=mix(col,D,clamp(hz*.9,0.,.93)*k);col=mix(col,D*1.1+.04,bank*near*k);col=mix(col,D*.8,smoothstep(.74,.78,m2)*.3*near*k);col=mix(col,min(D*1.22+.05,1.),smoothstep(.24,.2,m2)*.42*near*k);}
  // 색 보정 + 종이 질감
  float lum=dot(col,vec3(.3,.59,.11)); col=mix(vec3(lum),col,.86); col=mix(col,col*vec3(1.012,.992,.955)+vec3(.01,.007,.002),.8);
  float pap=vn(u/px*.55)*.6+h21(floor(u/px)*.37)*.4; col*=1.+(pap-.5)*.055;
  vec2 q=u-.5; float R2=dot(q,q); col*=1.-R2*.22;
  if(uBoost>.01){float an=atan(q.y,q.x*asp);float s=vn(vec2(an*34.,floor(uTime*18.)*3.7));float k=smoothstep(.72,.8,s)*smoothstep(.13,.42,R2)*uBoost;col=mix(col,vec3(1.,.98,.93),k*.55);}
  col=mix(col,vec3(.86,.16,.13),clamp(smoothstep(.1,.5,R2)*uHurt,0.,.8));
  o=vec4(mix(col,vec3(.06,.04,.08),uFade),1.);
}` });
    this.fx = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, vertexShader: vs, uniforms: { tC: { value: null }, px: { value: new THREE.Vector2() } },
      fragmentShader: `layout(location=0) out vec4 o;in vec2 vU;uniform sampler2D tC;uniform vec2 px;const vec3 L=vec3(.299,.587,.114);
void main(){vec3 m=texture(tC,vU).rgb;float a=dot(texture(tC,vU+px*vec2(-1,-1)).rgb,L),b=dot(texture(tC,vU+px*vec2(1,-1)).rgb,L),c=dot(texture(tC,vU+px*vec2(-1,1)).rgb,L),d=dot(texture(tC,vU+px).rgb,L),M=dot(m,L);
float mn=min(M,min(min(a,b),min(c,d))),mx=max(M,max(max(a,b),max(c,d)));if(mx-mn<.05){o=vec4(m,1.);return;}
vec2 D=vec2(-((a+b)-(c+d)),(a+c)-(b+d));float rd=max((a+b+c+d)*.03125,.0078);D=clamp(D/(min(abs(D.x),abs(D.y))+rd),-6.,6.)*px;
vec3 A=.5*(texture(tC,vU+D*(1./3.-.5)).rgb+texture(tC,vU+D*(2./3.-.5)).rgb),B=A*.5+.25*(texture(tC,vU-D*.5).rgb+texture(tC,vU+D*.5).rgb);float lb=dot(B,L);o=vec4(lb<mn||lb>mx?A:B,1.);}` });
    this.resize();
  },
  // 크기를 바꾸면 화면이 지워진다. 그린 뒤에 바꾸면 검은 장면이 나가므로 표시만 해 두고, 다음 장면을 그리기 직전에 바꾼다
  resize() { this.rz = 1; if (!this.rt) this.fit(); },
  fit() {
    this.rz = 0; const w = innerWidth, h = innerHeight, pr = Math.min(devicePixelRatio || 1, 1.5) * this.scale;
    if (w < 2 || h < 2) return; const W = Math.max(2, Math.floor(w * pr)), H = Math.max(2, Math.floor(h * pr)); if (this.rt && this.rt.width === W && this.rt.height === H && !this.redo) return; this.redo = 0; this.r.setPixelRatio(pr); this.r.setSize(w, h, false);
    this.rt?.dispose(); this.rt2?.dispose();
    this.rt = new THREE.WebGLRenderTarget(W, H, { count: 2, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.rt.depthTexture = new THREE.DepthTexture(W, H, THREE.UnsignedIntType); this.rt2 = new THREE.WebGLRenderTarget(W, H);
    const p = this.post.uniforms; p.tC.value = this.rt.textures[0]; p.tN.value = this.rt.textures[1]; p.tN.value.minFilter = p.tN.value.magFilter = THREE.NearestFilter; p.tD.value = this.rt.depthTexture;
    p.px.value.set(1 / W, 1 / H); p.uW.value = clamp(H / 950, .75, 1.6); this.fx.uniforms.tC.value = this.rt2.texture; this.fx.uniforms.px.value.set(1 / W, 1 / H);
    this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
  },
  tanH: 1.4, camYaw() { const e = this.cam.matrixWorld.elements; this.tanH = Math.tan(Math.min(1.35, Math.atan(Math.tan(this.cam.fov * Math.PI / 360) * this.cam.aspect) + .24)); return Math.atan2(-e[8], -e[10]); },
  render(focus) {
    if (this.lost) return; if (this.rz) this.fit(); const r = this.r, sc = this.sCam, s = U.uSun.value; r.info.reset(); // 그림자는 매 장면 새로 그린다. 격자를 그림자 한 칸 단위로만 옮겨 움직일 때 가장자리가 지지직거리지 않게 한다
    { const C = this.shP, tx = 96 / 2048, z = _sz.copy(s).normalize(), x = _sx.set(0, 1, 0).cross(z).normalize(), y = _sy.crossVectors(z, x); _sd.copy(focus).sub(C); if (_sd.lengthSq() > 3600) C.copy(focus);
    // 중심에서 2 m 넘게 벗어났을 때만 칸 단위로 옮긴다. 해는 늘 이 중심을 축으로 돌아서 서 있을 때도 격자가 튀지 않는다
    else if (_sd.lengthSq() > 4) { const u = Math.round(_sd.dot(x) / tx) * tx, v = Math.round(_sd.dot(y) / tx) * tx, w = _sd.dot(z); C.addScaledVector(x, u).addScaledVector(y, v).addScaledVector(z, w); }
    sc.matrix.makeBasis(x, y, z); sc.quaternion.setFromRotationMatrix(sc.matrix); sc.position.copy(C).addScaledVector(z, 220); sc.updateMatrixWorld();
    U.uShM.value.multiplyMatrices(sc.projectionMatrix, sc.matrixWorldInverse);
    this.scene.overrideMaterial = this.sMat; r.setRenderTarget(this.sRT); r.render(this.scene, sc); this.scene.overrideMaterial = null; }
    r.setRenderTarget(this.rt); r.render(this.scene, this.cam);
    const p = this.post.uniforms; p.uHurt.value = this.hurt; p.uBoost.value = this.boost; p.uFade.value = this.fade; p.uStorm.value.set(IN ? IN.stm || 0 : Ev.storm, (Ev.wp || 0) - cam.yaw * 1.1, -cam.pitch * .9);
    this.quad.material = this.post; r.setRenderTarget(this.rt2); r.render(this.qs, this.qc);
    this.quad.material = this.fx; r.setRenderTarget(null); r.render(this.qs, this.qc);
  }
};
