// ─────────────────────────────────────────────────────────────
// actors.js : 주인공, Ratty-11, 탈것, 몬스터, 이펙트
// ─────────────────────────────────────────────────────────────
const UP = new V3(0, 1, 0), G9 = 9.81; // 중력은 지구와 동일
const cloneMat = (m = MAT.std) => { const c = m.clone(); c.uniforms = { ...U, uFlash: { value: 0 }, uFogMax: { value: .93 }, uPaint: { value: new THREE.Vector4(0, 0, 0, 0) } }; return c; };
const gY = (x, z) => Math.max(H(x, z), 0);          // 호버 기준면 (물 위 포함)
const fY = (x, z) => Math.max(H(x, z), -.75);        // 걸을 때 (물은 허리까지)

// ── 이펙트: 전부 불투명한 카툰 퍼프 ──
const FX = {
  p: [], shots: [], init(sc) {
    const s = new Build().sph(1, '#fff', [], 0, 12).geo(); s.attributes.aX.array.forEach((v, i, a) => { if (!(i & 1)) a[i] = .02; }); const _s0 = 0, e = new Build().sph(1, '#fff', [], 1, 12).geo();
    this.a = World.mkInst(s, MAT.std, 420, true); this.b = World.mkInst(e, MAT.std, 420, false); this.r = World.mkInst(new Build().tor(1, .06, '#fff', [0, 0, 0, Math.PI / 2, 0, 0], 1, TAU, 36).geo(), MAT.std, 40, false);
    const sh = new THREE.Shape(), N = 9; for (let i = 0; i <= N * 2; i++) { const a = i / N * Math.PI, r = i & 1 ? .34 : 1 - (i % 4 ? .28 : 0); i ? sh.lineTo(Math.sin(a) * r, Math.cos(a) * r) : sh.moveTo(0, r); } this.s = World.mkInst(new Build().add(new THREE.ShapeGeometry(sh), '#fff', [], 1).geo(), MAT.std, 24, false);
  },
  add(k, x, y, z, vx, vy, vz, r, life, col, o = {}) { if (this.p.length > 760) this.p.shift(); const c = hx0(col); this.p.push({ k, x, y, z, vx, vy, vz, r, life, t: 0, c, g: o.g || 0, grow: o.grow ?? 1.6, drag: o.drag ?? 2 }); },
  dust(x, y, z, col, n = 1, sp = 1.5, r = .3) { for (let i = 0; i < n; i++) this.add('a', x + rand(-.4, .4), y + .1, z + rand(-.4, .4), rand(-sp, sp), rand(.4, 1.6), rand(-sp, sp), r * rand(.6, 1.3), rand(.5, 1), col, { grow: 1.9 }); },
  spark(p, n, col, sp = 8) { for (let i = 0; i < n; i++) this.add('b', p.x, p.y, p.z, rand(-sp, sp), rand(0, sp), rand(-sp, sp), rand(.05, .12), rand(.25, .6), col, { g: 12, grow: .2, drag: .5 }); },
  boom(p, s = 1, big) {
    this.add('b', p.x, p.y, p.z, 0, 0, 0, 1.15 * s, .16, '#fff3d6', { grow: 1.5 }); this.add('r', p.x, p.y, p.z, 0, 0, 0, 1 * s, .35, '#fbe3bd', { grow: 4 });
    for (let i = 0; i < 9; i++) { const a = rand(TAU), v = rand(2, 7) * s; this.add('b', p.x, p.y, p.z, Math.cos(a) * v, rand(1, 6) * s, Math.sin(a) * v, rand(.3, .7) * s, rand(.2, .38), pick(['#eba35c', '#f3c777', '#d9774f']), { grow: .5, drag: 4 }); }
    for (let i = 0; i < (big ? 30 : 18); i++) { const a = rand(TAU), v = rand(1, 5) * s; this.add('a', p.x + rand(-.4, .4), p.y, p.z + rand(-.4, .4), Math.cos(a) * v, rand(.8, 4) * s, Math.sin(a) * v, rand(.18, .5) * s, rand(.6, 1.4), pick(['#8b7a80', '#b69a8f', '#d8c4b0', '#6b5d68']), { grow: 1.8, drag: 3 }); }
    this.spark(p, 12, '#ffd592', 11 * s);
  },
  update(dt) {
    const N = { a: 0, b: 0, r: 0, s: 0 }; for (let i = this.p.length - 1; i >= 0; i--) {
      const q = this.p[i]; q.t += dt / q.life; if (q.t >= 1) { this.p.splice(i, 1); continue; } const d = Math.exp(-q.drag * dt); q.vx *= d; q.vz *= d; q.vy = q.vy * d - q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
      const im = this[q.k], n = N[q.k]; if (n >= im.instanceMatrix.count) continue; N[q.k]++; let s = q.r * lerp(1, q.grow, Math.sqrt(q.t)); if (q.k !== 'r') s *= q.t > .55 ? 1 - (q.t - .55) / .45 : 1; if (q.k === 'a' || q.k === 'b') { const cp = R.cam.position; s = Math.min(s, Math.hypot(cp.x - q.x, cp.y - q.y, cp.z - q.z) * .22); } const sy = q.k === 'r' ? s * (1 - q.t) : s;
      if (q.k === 's') { const cp = R.cam.position, L = Math.hypot(cp.x - q.x, cp.y - q.y, cp.z - q.z) || 1, f = Math.min(1.6 + (q.f || 0), L * .4) / L; _q.setFromAxisAngle(_v.set(0, 0, 1), q.a).premultiply(R.cam.quaternion); _m.compose(_v.set(lerp(q.x, cp.x, f), lerp(q.y, cp.y, f), lerp(q.z, cp.z, f)), _q, _s.set(s, s, s)); } else _m.makeScale(s, sy, s).setPosition(q.x, q.y, q.z); im.setMatrixAt(n, _m); im.instanceColor.setXYZ(n, q.c[0], q.c[1], q.c[2]);
    }
    for (const k in N) { const im = this[k]; im.count = N[k]; im.visible = N[k] > 0; im.instanceMatrix.needsUpdate = im.instanceColor.needsUpdate = true; }
  }
};

// ── 주인공 ──
const P = { pos: new V3(), vel: new V3(), yaw: Math.PI, hp: 100, hurtT: 9, ground: true, ph: 0, aimT: 0, cd: 0, fuel: 1, v: null, dead: 0, aimP: 0 };
function makePlayer(sc) {
  const g = P.g = M('player'), l = P.gun = M('launcher'); for (const s of 'LR') { reparent(g, 'fore' + s, 'arm' + s); reparent(g, 'shin' + s, 'thigh' + s); }
  for (const k of ['armL', 'armR', 'thighL', 'thighR', 'head', 'scarf']) reparent(g, k, 'body'); g.p.body.rest = g.p.body.position.clone();
  g.p.body.add(l); l.scale.setScalar(.92); sc.add(g); g.rotation.order = 'YXZ'; return g;
}
// 자세 블렌딩: 관절 목표각을 부드럽게 따라간다
const POSE = { thighL: 0, thighR: 0, shinL: 0, shinR: 0, armL: 0, armR: 0, foreL: 0, foreR: 0 };
function posePlayer(dt, mode, sp) {
  if (P.v && mode !== 'foot') return poseRider(dt, mode, P.v);
  RD.v = null;
  const p = P.g.p, k = 1 - Math.exp(-14 * dt), t = U.uTime.value; const T = { thighL: [0, 0], thighR: [0, 0], shinL: 0, shinR: 0, armL: [0, .12], armR: [0, -.12], foreL: -.25, foreR: -.25 }; let by = 0, lean = 0, twist = 0, gun = 1;
  const R_ = mode === 'foot' || mode === 'stand';
  if (mode === 'foot') {
    const run = clamp(sp / 7, 0, 1.25); P.ph += dt * (4.5 + sp * .95) * (sp > .3 ? 1 : 0) * (P.vel.x * Math.sin(P.yaw) + P.vel.z * Math.cos(P.yaw) < -.5 ? -1 : 1); const s = Math.sin(P.ph), c = Math.cos(P.ph);
    if (!P.ground) { T.thighL[0] = -.9; T.thighR[0] = -.15; T.shinL = 1.1; T.shinR = .7; T.armL = [-.5, .75]; }
    else if (sp > .3) { T.thighL[0] = -s * .85 * run; T.thighR[0] = s * .85 * run; T.shinL = Math.max(0, .25 + c * .95) * run; T.shinR = Math.max(0, .25 - c * .95) * run; T.armL = [s * .8 * run, .16]; T.foreL = -.7 * run - .25; by = Math.abs(c) * .07 * run - .03 * run; lean = .14 * run; twist = s * .09 * run; }
    else { by = Math.sin(t * 1.8) * .012 - .01; T.shinL = T.shinR = .06; T.thighL[1] = .05; T.thighR[1] = -.05; T.thighL[0] = T.thighR[0] = -.03; }
  }
  const aw = P.aw || 0; twist = lerp(twist, -.42, aw);
  if (gun === 1) { const a = P.aimT > 0 ? -P.aimP : 0; T.armR = [-.55 + a, -.18]; T.foreR = -1.05; T.armL = P.aimT > 0 || mode === 'foot' && sp < .3 ? [-.95 + a, -.42] : T.armL; if (P.aimT > 0) T.foreL = -.75; }
  for (const j of ['thighL', 'thighR', 'armL', 'armR']) { p[j].rotation.x = lerp(p[j].rotation.x, T[j][0], k); p[j].rotation.y = lerp(p[j].rotation.y, 0, k); p[j].rotation.z = lerp(p[j].rotation.z, T[j][1], k); }
  for (const j of ['shinL', 'shinR', 'foreL', 'foreR']) p[j].rotation.x = lerp(p[j].rotation.x, T[j], k);
  p.body.position.y = lerp(p.body.position.y, p.body.rest.y + by, k); p.body.rotation.x = lerp(p.body.rotation.x, lean, k); p.body.rotation.y = lerp(p.body.rotation.y, twist, k); p.head.rotation.x = -p.body.rotation.x * .7 - (P.aimT > 0 ? P.aimP * .5 : 0);
  p.body.position.x = lerp(p.body.position.x, p.body.rest.x, k); p.body.position.z = lerp(p.body.position.z, p.body.rest.z, k); p.body.rotation.z = lerp(p.body.rotation.z, 0, k); p.head.rotation.y = lerp(p.head.rotation.y, aw * .42, k); p.head.rotation.z = lerp(p.head.rotation.z, 0, k);
  scarfGun(dt, sp, gun, lean);
}
function scarfGun(dt, sp, gun, lean) {
  const p = P.g.p, t = U.uTime.value;
  // 스카프: 속도에 따라 펄럭임
  const w = clamp((P.v ? P.v.sp : sp) / 14, 0, 1); p.scarf.rotation.x = lerp(-1.25, -.12, w) + Math.sin(t * (5 + w * 10)) * (.06 + .1 * w); p.scarf.rotation.y = Math.sin(t * (3.7 + w * 7)) * (.12 + .15 * w);
  const l = P.gun; l.visible = gun > 0 || (P.aw || 0) > .05;
  if (gun === 1) { l.position.set(-.3, .22, .2); l.rotation.set(.16, 0, 0); } else { l.position.set(.1, .36, -.62); l.rotation.set(-1.15, 0, .5); }
}


// ── 탑승 자세: 손발은 핸들·발판에 IK 로 고정하고, 몸통은 가감속·선회·충격에 따라 움직인다 ──
// st 선회(+왼쪽) ac 가감속 c/cv 무릎 스프링 lk 시선 kick 발차기 위상 (좌표: 탑승자 로컬, +x 왼쪽 +z 앞)
const RD = { v: null, st: 0, ac: 0, c: 0, cv: 0, vy: 0, py: 0, yaw: 0, fw: 0, lk: 0, gl: 0, glT: 4, bl: 0, kick: 0, kw: 0, bo: 0, gear: 0, air: 0, idle: 0, tw: 0 };
const GRIP = { kick: { n: 'bar', ax: new V3(0, .95, -.3).normalize(), p: [.32, 1.215, .46] }, bike: { n: 'bar', ax: new V3(0, .92, -.38).normalize(), p: [.4, 1.18, .54] }, car: { n: 'wheel', ax: new V3(0, -.296, .955), p: [.155, 1.112, .339] }, pick: { n: 'wheel', ax: new V3(0, -.296, .955), p: [.155, 1.352, .639] }, gex: { n: 'wheel', ax: new V3(0, -.296, .955), p: [.155, 2.182, 2.939] }, kope: { n: 'wheel', ax: new V3(0, -.296, .955), p: [.155, 1.452, 1.309] } };
const _i1 = new V3(), _i2 = new V3(), _i3 = new V3(), _h = new V3(), _hn = new V3(), _tg = new V3(), _mA = new THREE.Matrix4(), _mB = new THREE.Matrix4(), _inv = new THREE.Matrix4(), _qi = new THREE.Quaternion();
const frame = (m, d, hinge) => { _i1.copy(d).normalize(); _i2.copy(hinge).addScaledVector(_i1, -hinge.dot(_i1)).normalize(); _i3.crossVectors(_i1, _i2); return m.makeBasis(_i1, _i2, _i3); };
// a=윗마디 b=아랫마디 t=목표(탑승자 로컬) sg=굽힘 방향(+무릎 -팔꿈치) hinge=굽힘 축, k=따라가는 정도
function ik(a, b, t, L2, sg, hx, hy, hz, k) {
  _tg.copy(t).applyMatrix4(_inv).sub(a.position); const r = b.rest, L1 = r.length(), D = clamp(_tg.length(), .16, L1 + L2 - .012), ph = sg * Math.acos(clamp((D * D - L1 * L1 - L2 * L2) / (2 * L2 * -r.y), -1, 1));
  _h.set(r.x, r.y - Math.cos(ph) * L2, r.z - Math.sin(ph) * L2); frame(_mA, _h, _hn.set(1, 0, 0)); frame(_mB, _tg, _hn.set(hx, hy, hz)); _qi.setFromRotationMatrix(_mB.multiply(_mA.transpose())); a.quaternion.slerp(_qi, k); b.rotation.set(lerp(b.rotation.x, ph, k), 0, 0);
}
const _hL = new V3(), _hR = new V3(), _fL = new V3(), _fR = new V3(), _qb = new THREE.Quaternion();
function poseRider(dt, mode, v) {
  const p = P.g.p, B = p.body, t = U.uTime.value, q = RD, d = v.d, fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), fw = v.vel.x * fx + v.vel.z * fz;
  if (q.v !== v) { q.v = v; q.yaw = v.yaw; q.py = v.pos.y; q.vy = 0; q.fw = fw; q.bl = 0; q.c = .1; q.cv = 1.2; q.kick = 0; q.tw = 0; }
  // 1) 운동 신호
  const w = clamp(v.sp / d.speed, 0, 1.4), dy = clamp((v.pos.y - q.py) / dt, -25, 25), dv = clamp(dy - q.vy, -2.5, 8); q.py = v.pos.y; q.vy = dy;
  q.st = damp(q.st, clamp(angDiff(v.yaw, q.yaw) / dt / d.turn, -1, 1), 7, dt); q.yaw = v.yaw; q.ac = damp(q.ac, clamp((fw - q.fw) / dt / 22, -1, 1), 6, dt); q.fw = fw;
  q.cv += dv * .32; q.cv += (-q.c * 130 - q.cv * 12) * dt; q.c = clamp(q.c + q.cv * dt, -.09, .24); q.air = damp(q.air, v.air > .7 ? 1 : 0, 8, dt); q.bo = damp(q.bo, G.boosting ? 1 : 0, 5, dt); q.idle = damp(q.idle, v.sp < 2 ? 1 : 0, 3, dt); q.bl = Math.min(1, q.bl + dt * 3.2);
  const st = q.st, ac = q.ac, c = q.c, air = q.air, bo = q.bo, idl = q.idle, br = Math.sin(t * 1.9) * .012, ro = Math.min(1, w) * (1 - air), rx = (noise(t * 5.3, 3) - .0) * ro, ry = noise(t * 9.1, 8) * ro, hurt = Math.max(0, 1 - P.hurtT * 3.5), aim = P.aimT > 0;
  // 2) 시선: 회전 안쪽 → 적/조준점 → 가끔 주변 둘러보기
  if ((q.glT -= dt) < 0) { q.gl = q.gl ? 0 : pick([-1, 1]) * rand(.5, 1) * (.6 + idl * .4); q.glT = q.gl ? rand(.6, 1.3) : rand(3, 7); }
  const base = v.yaw + (v.k === 'tank' ? v.g.p.turret.rotation.y : 0), tl = aim ? clamp(angDiff(P.aimYaw, base), -1.2, 1.2) : clamp(st * .65 + q.gl, -1.2, 1.2); q.lk = damp(q.lk, tl, aim ? 11 : 5.5, dt);
  let bx = 0, by = 0, bz = 0, lean = 0, tw = 0, roll = 0, gun = 0, seatYaw = 0, legs = true, arms = true, eo = .6, ko = .15, sc = v.d.bot ? .82 : v.d.tur ? .9 : 1; const S = d.seat, seatP = (o, x, y, z) => o.set((x - S[0]) / sc, (y - S[1]) / sc, (z - S[2]) / sc);
  // 3) 핸들·운전대: 돌린 뒤 그 위의 손잡이 위치를 구한다
  const gr = GRIP[v.k]; if (gr) { const o = v.g.p[gr.n]; o.quaternion.setFromAxisAngle(gr.ax, v.d.tur ? -st * 1.15 - rx * .08 : st * .42 + rx * .07); for (const [h, s] of [[_hL, 1], [_hR, -1]]) { h.set(gr.p[0] * s, gr.p[1], gr.p[2]); if (!v.d.tur) h.sub(o.rest); else h.set(gr.p[0] * s, gr.p[1] - o.rest.y, gr.p[2] - o.rest.z); h.applyQuaternion(o.quaternion).add(o.rest); seatP(h, h.x, h.y, h.z); } }
  const armFK = {};
  if (mode === 'stand') { // 서핑하듯 옆으로 선 자세. 진행 방향은 로컬 (-.91, .41)
    seatYaw = S[3]; gun = 1; arms = false; const cr = .1 + w * .05 + bo * .1 + c + (1 - air) * Math.max(0, ac) * .07 + (inp.jump && v.air < .3 ? .06 : 0) - air * .02;
    const pump = inp.mag > .1 && (v.sp < d.speed * .6 || !bo && t % 7 < 1.9) ? Math.max(0, Math.sin(t * 6.5)) * .09 : 0; by = -cr - pump + br + ry * .025; bz = -.1 - cr * .35 - st * .07; bx = -.03 - ac * .1; lean = .2 + cr * 1.1 + st * .34 * (.4 + w * .6); roll = .07 + ac * .22 + bo * .12 + rx * .05; q.tw = damp(q.tw, aim ? clamp(angDiff(P.aimYaw, v.yaw + seatYaw), -1.5, .5) : -.42 - st * .22, 8, dt); tw = q.tw;
    const tuck = air * .16; _fL.set(.33, .085 + tuck * .4, .03); _fR.set(-.36, .085 + tuck * .4, -.01); ko = .25;
    const bal = Math.sin(t * 2.3) * .1 + rx * .3; armFK.L = [-.25 + bal * .6 - st * .3 - air * .5, .85 - st * .35 + bal + air * .55 - bo * .35, -.45 - bo * .4 - Math.abs(st) * .2]; armFK.R = [-.5, -.22 - air * .4 - Math.max(0, st) * .25, -1.0];
  } else if (mode === 'kick') { // 저속에서는 뒷발로 밀고, 속도가 붙으면 무릎을 굽혀 버틴다
    const push = inp.mag > .1 && air < .3 && (v.sp < d.speed * .6 || !bo && !aim && Math.abs(st) < .4 && t % 6.5 < 1.7); q.kw = damp(q.kw, push ? 1 : 0, 6, dt); q.kick += dt * (6.2 + w * 3); const ks = Math.sin(q.kick), kc = Math.cos(q.kick), kw = q.kw, cr = .05 + w * .05 + bo * .09 + c + Math.max(0, -ac) * .06;
    by = -cr - kw * (.07 + ks * .035) + br + ry * .022; bz = .02 - ac * .05 - cr * .3 + kw * .04; bx = st * .07 + kw * .035; lean = .22 + w * .06 + bo * .2 + kw * (.12 + kc * .05) - Math.max(0, -ac) * .2; roll = -st * .24 - kw * .05 + rx * .03; tw = st * .16 + kw * kc * .1;
    _fL.set(.05, .085, .17); _fR.set(-.06, .085 + air * .1, -.24); if (kw > .01) { const down = kc < 0 ? 1 : 0; _fR.x = lerp(_fR.x, -.29, kw); _fR.y = lerp(_fR.y, down ? -.05 : .16 + ks * .03, kw); _fR.z = lerp(_fR.z, -.1 + ks * .48, kw); } ko = .08; eo = .75;
  } else if (mode === 'ride') { // 오토바이: 안쪽으로 몸을 던지고 무릎을 벌린다. 점프·요철에서는 엉덩이를 든다
    const up = air * .12 + Math.max(0, c) * .1; by = .02 + up - c * .55 + br + ry * .02 - bo * .05; bz = .17 - ac * .07 + bo * .05 - air * .05 - idl * .1; bx = st * .15; lean = .52 + w * .08 + bo * .24 - ac * .06 - air * .1 - idl * .26 + c * .5; roll = -st * .34 + rx * .03; tw = st * .14;
    _fL.set(.31, .24, -.03 - bo * .05); _fR.set(-.31, .24, -.03 - bo * .05); ko = .5; eo = .8; if (idl > .01) { _tg.set(.19, 1.0, .33); _hL.lerp(_tg, idl); }
    q.koL = .5 + Math.max(0, st) * .7; q.koR = .5 + Math.max(0, -st) * .7;
  } else if (mode === 'hatch') { // 전차 해치: 포탑과 함께 돌며 포격 반동을 받는다
    const rc = v.rec || 0; by = .2 - c * .5 + br + ry * .025 - hurt * .12; bz = .02 - ac * .1 - rc * .22; bx = 0; lean = .1 + w * .05 - rc * .5 - ac * .12 + rx * .03; roll = -st * .1 + ry * .03; tw = q.lk * .3; seatP(_hL, .37, 2.12, -.2); seatP(_hR, -.37, 2.12, -.2); legs = false; armFK.legs = [0, .1]; eo = 1;
    if (!aim && w > .3 && q.gl > .3) { _hR.set(-.2, 1.98, .26); } // 가끔 이마에 손을 얹고 살핀다
  } else { // 좌석: 자동차 / 로봇 조종석. 관성으로 상체가 쏠린다
    legs = false; const rb = v.d.bot; if (rb) { const ro_ = v.g.p, s = Math.sin(v.ph), g_ = Math.min(1, v.sp / 10) * (1 - air); for (const [o, h, s_] of [[ro_.levL, _hL, 1], [ro_.levR, _hR, -1]]) { o.rotation.x = damp(o.rotation.x, s * s_ * .32 * g_ + st * -s_ * .25 + ac * .15 + (s_ < 0 && G.fireT > 0 ? .22 : 0) + (v.lv ? v.lv[s_ > 0 ? 0 : 1] : 0), v.lv ? 26 : 9, dt); h.set(0, .28, -.03).applyQuaternion(o.quaternion).add(o.position).add(ro_.body.rest); seatP(h, h.x, h.y, h.z); } roll = s * .07 * g_ - st * .05; lean = .1 + Math.abs(Math.cos(v.ph)) * .07 * g_ + ac * -.06 + air * .1; tw = -s * .1 * g_; bz = .04; by = -c * .4; if (v.lv) { tw -= v.lv[2] * .45; lean += Math.abs(v.lv[2]) * .16 + v.lv[3] * .25; roll += v.lv[2] * .1; } }
    else { bz = .28 - ac * .06; lean = .07 - ac * .13 + bo * -.05 + rx * .03; roll = st * .17 + ry * .02; by = -c * .3 + ry * .018 + br; bx = -st * .05; tw = st * .08; if (bo > .05 && bo < .75 && G.boosting) q.gear = .4; q.gear -= dt; q.gw = damp(q.gw || 0, q.gear > 0 ? 1 : 0, 14, dt); if (q.gw > .005) _hR.lerp(_tg.set(-.33, .92, .5), q.gw); }
    armFK.legs = rb ? [-.45, 2.0] : [-1.5, 1.35 + .1 * Math.sin(t * 1.3) * idl]; armFK.gas = rb ? 0 : clamp(inp.mag * .16 + bo * .1, 0, .26);
  }
  if (aim && (mode === 'ride' || mode === 'kick')) { const rel = angDiff(P.aimYaw, v.yaw); tw = clamp(rel * .75, -1.25, 1); lean *= mode === 'ride' ? .62 : .9; }
  lean -= hurt * .22; roll += hurt * .1 * (P.ph > 3 ? 1 : -1);
  // 4) 몸통
  const k = 1 - Math.exp(-13 * dt); B.position.x = lerp(B.position.x, B.rest.x + bx, k); B.position.y = lerp(B.position.y, B.rest.y + by, 1 - Math.exp(-22 * dt)); B.position.z = lerp(B.position.z, B.rest.z + bz, k); B.rotation.x = lerp(B.rotation.x, lean, k); B.rotation.y = lerp(B.rotation.y, tw, k); B.rotation.z = lerp(B.rotation.z, roll, k); B.updateMatrix();
  if (arms) for (let n = 0; n < 2; n++) for (const [a, f, h] of (P.aw > .1 && HOLD(v)) ? [[p.armL, p.foreL, _hL]] : [[p.armL, p.foreL, _hL], [p.armR, p.foreR, _hR]]) { _tg.copy(a.position).applyMatrix4(B.matrix); _h.copy(h).sub(_tg); const L = _h.length(), o = L - f.rest.length() - .335; if (o > 0) { B.position.addScaledVector(_h, o / L); B.updateMatrix(); } } // 팔이 모자라면 상체가 손잡이 쪽으로 끌려간다
  _inv.copy(B.matrix).invert();
  // 5) 머리: 몸이 기울어도 수평과 시선을 유지
  p.head.rotation.y = damp(p.head.rotation.y, clamp(q.lk - seatYaw - B.rotation.y, -1.15, 1.15), 12, dt); p.head.rotation.x = damp(p.head.rotation.x, -B.rotation.x * .8 + c * .5 - (aim ? P.aimP * .5 : 0) + ry * .03, 14, dt); p.head.rotation.z = damp(p.head.rotation.z, -B.rotation.z * .6 - v.bank * .3, 10, dt);
  // 6) 팔다리
  const kk = q.bl >= 1 ? 1 : 1 - Math.exp(-(6 + q.bl * 30) * dt), J = (o, x, y, z) => { o.rotation.x = lerp(o.rotation.x, x, k); o.rotation.y = lerp(o.rotation.y, y, k); o.rotation.z = lerp(o.rotation.z, z, k); };
  if (legs) { const b = mode === 'ride'; ik(p.thighL, p.shinL, _fL, .42, 1, 1, 0, -(b ? q.koL : ko), kk); ik(p.thighR, p.shinR, _fR, .42, 1, 1, 0, b ? q.koR : ko, kk); }
  else { const L = armFK.legs; J(p.thighL, L[0] - B.rotation.x, 0, .08); J(p.thighR, L[0] - B.rotation.x + (armFK.gas || 0) * .3, 0, -.08); J(p.shinL, L[1], 0, 0); J(p.shinR, L[1] - (armFK.gas || 0), 0, 0); }
  if (arms) { ik(p.armL, p.foreL, _hL, .35, -1, .8, eo, 0, kk); ik(p.armR, p.foreR, _hR, .35, -1, .8, -eo, 0, kk); }
  else if (aim) { const a = -P.aimP - B.rotation.x; J(p.armR, -.55 + a, 0, -.18); J(p.foreR, -1.05, 0, 0); J(p.armL, -.95 + a, 0, -.42); J(p.foreL, -.75, 0, 0); }
  else { const L = armFK.L, R_ = armFK.R; J(p.armL, L[0], 0, L[1]); J(p.foreL, L[2], 0, 0); J(p.armR, R_[0], 0, R_[1]); J(p.foreR, R_[2], 0, 0); }
  scarfGun(dt, v.sp, gun, B.rotation.x);
}

// ── 조준: 들고 있는 총·포탑·로봇 팔을 실제로 조준점에 맞추고, 총구의 월드 좌표를 돌려준다 ──
const HOLD = v => !v || v.k === 'board' || v.k === 'kick' || v.k === 'bike';
const _wp = new V3(), _wd = new V3(), _qw = new THREE.Quaternion(), _ql = new THREE.Quaternion(), _hp = new V3(), _mz = new V3(), _z0 = new V3(), _dn = new V3(0, -1, 0);
const lookQ = (q, d) => q.setFromRotationMatrix(_mA.lookAt(d, _z0, UP));
function aimWeapon(dt, at) {
  const v = P.v, hold = HOLD(v), on = !P.dead && !G.cine && (P.aimT > 0 || P.fp && hold); P.aw = damp(P.aw || 0, on ? 1 : 0, on ? 20 : 9, dt); P.recoil = Math.max(0, (P.recoil || 0) - dt * 5); const aw = Math.min(1, P.aw * 1.12); let ok = aw >= 1;
  (v ? v.g : P.g).updateWorldMatrix(true, true);
  if (hold) {
    const p = P.g.p, B = p.body, l = P.gun; if (aw > .003) {
      const m = v && v.k !== 'board'; l.visible = true; if (P.fp) _hp.set(-.3, .56, .3); else m ? _hp.set(-.46, .5, .12) : _hp.set(-.42, .53, .16); l.position.lerp(_hp, aw); B.getWorldQuaternion(_qw).invert(); _wp.copy(l.position); B.localToWorld(_wp); _wd.copy(at).sub(_wp).normalize();
      l.quaternion.slerp(_qw.multiply(lookQ(_ql, _wd)), aw); l.translateZ(-P.recoil * .2 * aw); l.updateMatrix(); B.updateMatrix(); _inv.copy(B.matrix).invert(); const h = (x, y, z) => _hp.set(x, y, z).applyMatrix4(l.matrix).applyMatrix4(B.matrix);
      ik(p.armR, p.foreR, h(-.03, -.3, .02), .35, -1, .8, -.9, 0, aw); if (!m) ik(p.armL, p.foreL, h(.1, -.24, .3), .35, -1, .8, .7, 0, aw);
    }
    _mz.set(0, 0, .98); l.updateWorldMatrix(true, false); l.localToWorld(_mz); if (!v) ok = ok && Math.abs(angDiff(P.aimYaw, P.yaw)) < .45;
  } else if (v.k === 'tank') {
    const u = v.g.p.turret, b = v.g.p.barrel; b.getWorldPosition(_wp); u.getWorldPosition(_wd); _hp.copy(at).sub(_wd).applyQuaternion(_qw.copy(v.g.quaternion).invert()); v.tyaw = Math.atan2(_hp.x, _hp.z); _hp.copy(at).sub(_wp).applyQuaternion(_qw); v.tpit = Math.atan2(_hp.y, Math.hypot(_hp.x, _hp.z)); b.localToWorld(_mz.set(0, 0, 2.28)); ok = Math.abs(angDiff(v.tyaw, u.rotation.y)) < .03 && Math.abs(clamp(-v.tpit, -.7, .35) - b.rotation.x) < .03;
  } else if (v.d.tur) {
    const o = v.g.p.gun; o.getWorldPosition(_wp); _wd.copy(at).sub(_wp).normalize(); _qw.copy(v.g.quaternion).invert().multiply(lookQ(_ql, _wd)); if (aw > .02) o.quaternion.slerp(_qw, 1 - Math.exp(-18 * dt)); else o.quaternion.slerp(_ql.identity(), 1 - Math.exp(-4 * dt)); ok = ok && o.quaternion.angleTo(_qw) < .04; o.position.copy(o.rest); if (P.recoil > 0) o.translateZ(-P.recoil * .12); o.updateWorldMatrix(true, false); G.pod = ((G.pod || 0) + 0) % 2; o.localToWorld(_mz.set(v.d.mz[0] * (G.pod ? 1 : -1), v.d.mz[1], v.d.mz[2]));
  } else { // 로봇: 상체를 돌리고 오른팔 포신을 겨눈다
    const B = v.g.p.body, a = v.g.p.armR; if (aw > .02) { _hp.copy(at).sub(v.pos).applyQuaternion(_qw.copy(v.g.quaternion).invert()); const y = Math.atan2(_hp.x, _hp.z); if (P.aimT > 0) B.rotation.y += angDiff(y, B.rotation.y) * (1 - Math.exp(-14 * dt)); B.updateWorldMatrix(true, true); a.localToWorld(_wp.set(-.22, 0, .76)); _wd.copy(at).sub(_wp).normalize(); B.getWorldQuaternion(_qw).invert(); _wd.applyQuaternion(_qw); a.quaternion.slerp(_ql.setFromUnitVectors(_dn, _wd), aw); ok = ok && Math.abs(angDiff(y, B.rotation.y)) < .3 && Math.abs(v.g.p.foreR.rotation.x) < .12; }
    const f = v.g.p.foreR; f.updateWorldMatrix(true, false); f.localToWorld(_mz.set(-.04, -1.7 + P.recoil * .15, .66));
  }
  return ok;
}
// 1인칭: 몸은 숨기고 팔과 총만 보이게 (그림자는 유지)
function firstPerson(on) { if (P.fp === on) return; P.fp = on; const p = P.g.p; for (const k in p) if (!/^(arm|fore)/.test(k)) on ? p[k].layers.disable(0) : p[k].layers.enable(0); }

// ── 탈것 ──
const VDEF = {
  board: { name: 'Hover-01', kr: '호버 보드', at: [S0.x + 5, S0.z - 40], dx: 0, speed: 26, acc: 2.2, turn: 3.4, hover: .55, r: .8, armor: 1, seat: [0, .3, 0, 1.15], pose: 'stand', cam: [5.4, 2.3], gun: 'rocket', cd: .55, dmg: 34, spl: 3.5, base: 95, lore: '가볍고 민첩해요. 발을 떼지만 마세요. 저처럼 됩니다.' },
  kick: { name: 'Ogni-34', kr: '호버 킥보드', at: [1300, 1120], dx: -7, speed: 30, acc: 2.6, turn: 3.2, hover: .45, r: .8, armor: 1, seat: [0, .3, -.12, 0], pose: 'kick', cam: [5.4, 2.4], gun: 'blast', cd: .2, dmg: 13, spl: 0, base: 110, lore: '기지 직원들의 출퇴근용이었죠. 제한 속도 장치는… 제가 풀었습니다.' },
  bike: { name: 'Rust-3021', kr: '호버 바이크', at: [-760, 1300], dx: 8, speed: 46, acc: 1.9, turn: 2.5, hover: .6, r: 1.1, armor: .85, seat: [0, .2, -.42, 0], pose: 'ride', cam: [6.8, 3], gun: 'blast', cd: .12, dmg: 12, spl: 0, base: 62, lore: '녹슬었지만 엔진은 살아 있어요. 사구에서 제일 빠른 녀석입니다.' },
  car: { name: 'Scott-267', kr: '호버 자동차', at: [1300, 480], dx: -8, speed: 44, acc: 1.5, turn: 2.1, hover: .45, r: 1.9, armor: .6, seat: [-.32, -.02, -.42, 0], pose: 'sit', cam: [8.6, 3.3], gun: 'homing', cd: .42, dmg: 34, spl: 3, base: 50, tur: 1, mz: [.3, .04, .62], lore: '고속도로 순찰차였네요. 유도 미사일이 옵션이라니, 화성답군요.' },
  tank: { name: 'Hound-16', kr: '호버 탱크', at: [60, 560], dx: 9, speed: 28, acc: 1.2, turn: 1.5, hover: .5, r: 2.7, armor: .3, seat: [0, .55, -.42, 0], pose: 'hatch', cam: [11, 4.8], gun: 'cannon', cd: 1, dmg: 110, spl: 8, base: 36, lore: '사냥개라는 이름값을 합니다. 주포 반동 조심하세요.' },
  robot: { bot: 1, by: 3, ch: 2.5, fh: 3.75, name: 'Genev-07', kr: '휴머노이드 로봇', at: [-1290, -420], dx: -9, speed: 24, acc: 3, turn: 2.6, hover: 0, r: 1.7, armor: .4, seat: [0, 2.32, .42, 0], pose: 'sit', cam: [11, 5.2], gun: 'heavy', cd: .24, dmg: 30, spl: 2.5, base: 44, jump: 10.5, lore: '두 다리로 걷는 중장비예요. 점프하면 기분이 아주 좋습니다.' },
  walker: { bot: 1, by: 3.8, ch: 1.9, fh: 4.85, name: 'Krane-52', kr: '두 발 보행 로봇', at: [-420, 1060], dx: 9, speed: 27, acc: 3, turn: 2.6, hover: 0, r: 1.7, armor: .4, seat: [0, 3.42, .42, 0], pose: 'sit', cam: [12, 5.9], gun: 'heavy', cd: .24, dmg: 30, spl: 2.5, base: 44, jump: 10.5, lore: '무릎이 뒤로 꺾인 정찰용 보행 병기예요. 다리가 길어서 Genev-07보다 조금 빨라요.' },
  // ps: 함께 타는 자리 [x, y, z, 바라보는 쪽, 앉는 의자]. tur: 회전 포탑, mz: 포탑 총구
  pick: { name: 'Predator-18', kr: '2인용 호버 픽업트럭', at: [-1298, -1152], dx: 9, speed: 45, acc: 1.7, turn: 2.1, hover: .45, r: 2.2, armor: .55, seat: [-.38, .22, -.12, 0], pose: 'sit', cam: [9.6, 3.9], gun: 'blast', cd: .1, dmg: 14, spl: 0, base: 48, tur: 1, mz: [.19, .03, .8], ps: [[0, .86, -1.7, 0, 0]], lore: '짐칸에 한 명이 더 탈 수 있어요. 이빨은 그림이에요. 물지는 않아요.' },
  gex: { name: 'Gex-03', kr: '4인용 호버 대형트럭', at: [680, -1360], dx: -11, speed: 36, acc: 1.2, turn: 1.6, hover: .5, r: 3, armor: .38, seat: [-.5, 1.05, 2.18, 0], pose: 'sit', cam: [13.5, 6], gun: 'homing', cd: .34, dmg: 38, spl: 3.5, base: 34, tur: 1, mz: [.52, .1, .85], fp: [2.62, 3.72], ps: [[.9, 1.34, -1.2, -Math.PI / 2, 1], [-.9, 1.34, -2, Math.PI / 2, 1], [.9, 1.34, -2.9, -Math.PI / 2, 1]], lore: '개척민 네 명이 이걸 타고 매일 출근했어요. 의자가 아직 따뜻한 것 같아요. 기분 탓이겠죠.' },
  // fly: 하늘을 난다. 올라가기 Space, 내려가기 X
  kope: { fly: 1, name: 'Kope-117', kr: '헬리콥터', at: [1130, -1290], dx: 13, speed: 42, acc: 1.3, turn: 1.9, hover: .06, r: 2.2, armor: .6, seat: [0, .32, .55, 0], pose: 'sit', cam: [14.5, 5.6], gun: 'blast', cd: .1, dmg: 15, spl: 0, base: 40, tur: 1, mz: [.16, -.1, 1.12], fp: [2.36, .98], ps: [[.42, 1.0, -.86, Math.PI / 2, 1], [-.42, 1.0, -.86, -Math.PI / 2, 1]], lore: '드디어 하늘이네요! 날개 네 개가 다 붙어 있는지 제가 세어 봤어요. 세 번이나요.' },
};
const VK = Object.keys(VDEF), Vs = {};
const rigV = (k, g) => { if (k === 'tank') reparent(g, 'barrel', 'turret'); if (VDEF[k].bot) { reparent(g, 'foreL', 'armL'); reparent(g, 'foreR', 'armR'); if (k === 'robot') { reparent(g, 'shinL', 'thighL'); reparent(g, 'shinR', 'thighR'); } else for (const s of 'LR') { reparent(g, 'foot' + s, 'meta' + s); reparent(g, 'meta' + s, 'shin' + s); reparent(g, 'shin' + s, 'thigh' + s); } reparent(g, 'armL', 'body'); reparent(g, 'armR', 'body'); reparent(g, 'levL', 'body'); reparent(g, 'levR', 'body'); g.p.thighL.rest.copy(g.p.thighL.position); } return g; };
function makeVehicles(sc) {
  for (const k of VK) {
    const d = VDEF[k], g = M(k), rp = d.dx ? nearRoad(...d.at) : null, x = rp ? rp.x + Math.cos(rp.ry) * d.dx : d.at[0], z = rp ? rp.z - Math.sin(rp.ry) * d.dx : d.at[1]; rigV(k, g);
    Vs[k] = { k, d, g, pos: new V3(x, gY(x, z) + d.hover * .3, z), vel: new V3(), yaw: rp ? rp.ry + (d.dx > 0 ? .5 : -.5) : Math.PI + .5, sp: 0, bank: 0, pitch: 0, ph: 0, own: false, cd: 0, n: new V3(0, 1, 0), on: false, tyaw: 0 }; Vs[k].home = { p: Vs[k].pos.clone(), y: Vs[k].yaw }; sc.add(g);
  }
}
const _f = new V3(), _r2 = new V3(), _u = new V3(), _mt = new THREE.Matrix4(), _q3 = new THREE.Quaternion();
// 헬리콥터: 앞으로 가면 알아서 떠오르고, 땅이 높아지면 따라 올라간다. 내리려고 하면(v.land) 스스로 내려앉는다
const FLY_TOP = 62;
function driveHeli(v, dt, inp) {
  const d = v.d, up = inp.jump, dn = inp.down && !up; let thr = 0, turn = 0; if (up) v.land = 0; v.rpm = Math.min(1, (v.rpm || 0) + dt * .9); const fl = v.rpm > .7, g0 = Math.max(gY(v.pos.x, v.pos.z), Solid.floor(v.pos.x, v.pos.y + .3, v.pos.z, 0)), low = v.pos.y - g0 - d.hover < .25, mv = inp.mag > .05 && fl && !(low && dn);
  if (mv) { const df = angDiff(Math.atan2(inp.x, inp.z), v.yaw), tr = d.turn * (1 + .4 * (1 - v.sp / d.speed)); turn = clamp(df * 3.2, -tr, tr); v.yaw += turn * dt; thr = Math.max(.12, Math.cos(df)) * inp.mag * (v.land ? .35 : 1); }
  const boost = inp.boost && thr > .3 && G.energy > 0; G.energy = clamp(G.energy + (boost ? -dt * .28 : dt * .2), 0, 1); if (G.energy <= 0) G.enLock = 1; if (G.enLock > 0) G.enLock -= dt; const bo = G.boosting = boost && !(G.enLock > 0);
  const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), mx = low && !mv ? 0 : d.speed * (bo ? 1.45 : 1) * thr, k = 1 - Math.exp(-(low && !thr ? 6 : thr ? d.acc * (bo ? 1.5 : 1) : .9) * dt), grip = 1 - Math.exp(-(low ? 6 : 2) * dt), fw = v.vel.x * fx + v.vel.z * fz, sd = v.vel.x * fz - v.vel.z * fx, nf = lerp(fw, mx, k), ns = lerp(sd, 0, grip);
  v.vel.x = fx * nf + fz * ns; v.vel.z = fz * nf - fx * ns; v.sp = Math.hypot(v.vel.x, v.vel.z);
  let gh = g0; for (const t of [.5, 1.1, 1.8]) gh = Math.max(gh, gY(v.pos.x + v.vel.x * t, v.pos.z + v.vel.z * t)); // 앞쪽 땅까지 살핀다
  const h = v.pos.y - gh, top = Story.h ? 7 : G.boss ? 20 : FLY_TOP, y0 = v.pos.y; let vy = !fl ? -2 : up ? 13 : v.land ? -clamp((v.pos.y - g0) * .8, 1.6, 9) : dn ? -clamp((v.pos.y - g0) * 1.4, 2, 12) : 0; if (fl && !v.land && !dn && (mv || !low && v.sp > 4)) vy = Math.max(vy, clamp((6 - h) * 1.8, 0, 16)); vy = Math.min(vy, (g0 + top - v.pos.y) * 1.4); if (vy < -14) vy = -14;
  v.vel.y = damp(v.vel.y, vy, vy > v.vel.y ? 3 : 2.6, dt); const wy = v.vel.y; v.vel.y = 0; moveSolid(v, dt); v.vel.y = wy; v.pos.y += wy * dt;
  const mn = Math.max(gY(v.pos.x, v.pos.z), Solid.floor(v.pos.x, y0 + .3, v.pos.z, 0)) + d.hover; if (v.pos.y < mn) { if (wy < -7) { G.shake = Math.max(G.shake, .2); Snd.hit(); } v.pos.y = mn; if (v.vel.y < 0) v.vel.y = 0; }
  v.air = v.pos.y - mn; if (v.air < .3 && !(v.sp > 3) && H(v.pos.x, v.pos.z) >= 0) nrm(v.pos.x, v.pos.z, _u, d.r); else _u.copy(UP); v.n.lerp(_u, 1 - Math.exp(-5 * dt)).normalize();
  const fly = clamp(v.air, 0, 1); v.bank = damp(v.bank, clamp(-turn * v.sp / d.speed * .34 - sd * .012, -.5, .5) * fly, 3.5, dt); v.pitch = damp(v.pitch, clamp(-(mx - nf) * .009 - nf * .0035, -.42, .3) * fly, 2.8, dt);
  if (v.air < 11 && Math.random() < dt * 34 * v.rpm * (1 - v.air / 11)) { const a = rand(TAU), r = rand(2, 4.6), x = v.pos.x + Math.sin(a) * r, z = v.pos.z + Math.cos(a) * r, wet = H(x, z) < 0; FX.add('a', x, gY(x, z) + .15, z, Math.sin(a) * rand(5, 9), rand(.2, 1), Math.cos(a) * rand(5, 9), rand(.1, .22), rand(.35, .65), wet ? '#e9f1ec' : G.dustC(), { grow: .8, drag: 2 }); }
  if (v.land && v.air < .12) { v.land = 0; dismount(); }
}
function driveVehicle(v, dt, inp) {
  if (v.d.fly) return driveHeli(v, dt, inp);
  const d = v.d; let thr = 0, turn = 0;
  if (inp.mag > .05) { const df = angDiff(Math.atan2(inp.x, inp.z), v.yaw), tr = d.turn * (1 + .4 * (1 - v.sp / d.speed)); turn = clamp(df * 3.6, -tr, tr); v.yaw += turn * dt; thr = Math.max(.12, Math.cos(df)) * inp.mag; }
  const boost = inp.boost && thr > .3 && G.energy > 0; G.energy = clamp(G.energy + (boost ? -dt * .28 : dt * .2), 0, 1); if (G.energy <= 0) G.enLock = 1; if (G.enLock > 0) { G.enLock -= dt; } const bo = boost && !(G.enLock > 0); G.boosting = bo;
  const mx = d.speed * (bo ? 1.55 : 1) * thr, fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), k = 1 - Math.exp(-(thr ? d.acc * (bo ? 1.6 : 1) : 1.1) * dt), grip = 1 - Math.exp(-3.2 * dt), fw = v.vel.x * fx + v.vel.z * fz, sd = v.vel.x * fz - v.vel.z * fx, nf = lerp(fw, mx, k), ns = lerp(sd, 0, grip);
  v.vel.x = fx * nf + fz * ns; v.vel.z = fz * nf - fx * ns; v.sp = Math.hypot(v.vel.x, v.vel.z);
  if (inp.jump && v.air < .15) { v.vel.y = d.jump || 6.2; v.air = 1; Snd.jump(); FX.dust(v.pos.x, v.pos.y, v.pos.z, G.dustC(), 8, 4, .4); }
  physVehicle(v, dt, true); v.bank = damp(v.bank, clamp(-turn * v.sp / d.speed * .3, -.5, .5), 6, dt); v.pitch = damp(v.pitch, clamp((mx - nf) * .006, -.1, .14), 4, dt);
  if (d.hover && v.sp > 7 && Math.random() < dt * v.sp * 1.3 && v.pos.y - gY(v.pos.x, v.pos.z) < 1.8) { const wet = H(v.pos.x, v.pos.z) < 0; FX.dust(v.pos.x - fx * d.r * 1.3 + fz * rand(-.6, .6) * d.r, gY(v.pos.x, v.pos.z) - .05, v.pos.z - fz * d.r * 1.3 - fx * rand(-.6, .6) * d.r, wet ? '#e9f1ec' : G.dustC(), 2, 1.6, .1 + d.r * .045); }
  if (bo && Math.random() < dt * 50) FX.add('b', v.pos.x - fx * d.r * 1.4 + rand(-.2, .2), v.pos.y + .55 + (d.hover ? 0 : 2.4), v.pos.z - fz * d.r * 1.4 + rand(-.2, .2), -fx * 9 + v.vel.x * .5, rand(-.4, .6), -fz * 9 + v.vel.z * .5, rand(.1, .2) * (.8 + d.r * .3), rand(.15, .3), pick(['#f3c283', '#bfe5dc', '#eba35c']), { grow: .3 });
}
// 탈것이 물체에 막히며 움직인다: 긴 차체는 원 여러 개로 재고, 빠를 때는 잘게 나눠 움직여 뚫고 지나가지 않는다
const _ms = new V3();
function moveSolid(v, dt) {
  const [w, l, h] = VBOX[v.k], hi = v.d.bot ? 3.6 : Math.min(h, 2.4), of = l - w > .3 ? l - w > w * 1.6 ? [l - w, 0, w - l] : [l - w, w - l] : [0], n = clamp(Math.ceil(v.vel.length() * dt / (w * .7)), 1, 10); let hit = 0, nx = 0, nz = 0;
  for (let k = 0; k < n; k++) { v.pos.addScaledVector(v.vel, dt / n); for (const o of of) { const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw); _ms.set(v.pos.x + fx * o, v.pos.y - v.d.hover * .6, v.pos.z + fz * o); const x = _ms.x, z = _ms.z, q = World.collide(_ms, w, hi); if (q <= .002) continue; const dx = _ms.x - x, dz = _ms.z - z, L = Math.hypot(dx, dz); if (L < 1e-5) continue; v.pos.x += dx; v.pos.z += dz; if (o) v.yaw += clamp((fz * dx - fx * dz) / o * .35, -.05, .05);
    hit = Math.max(hit, L); nx = dx / L; nz = dz / L; const vn = v.vel.x * nx + v.vel.z * nz; if (vn < 0) { v.vel.x -= nx * vn; v.vel.z -= nz * vn; if (vn < -13 && !(v.bmp > G.time)) { v.bmp = G.time + .4; G.shake = Math.max(G.shake, .3); v.vel.multiplyScalar(.7); Snd.hit(); FX.spark(_v.set(v.pos.x + fx * l, v.pos.y + .6, v.pos.z + fz * l), 8, '#ffd592'); } } } }
  if (IN && hit) { v.vel.x *= .9; v.vel.z *= .9; }
}
function physVehicle(v, dt, driving) {
  const d = v.d, la = Math.min(v.sp * .12, 4), fx = Math.sin(v.yaw), fz = Math.cos(v.yaw); const gs = driving ? Solid.floor(v.pos.x, v.pos.y + .2 + Math.max(0, -v.vel.y * dt), v.pos.z, 0) : -1e9, g0 = Math.max(gs, gY(v.pos.x, v.pos.z)), g1 = gY(v.pos.x + fx * la, v.pos.z + fz * la), gr = Math.max(g0, (g0 + g1) / 2);
  const hv = v.on ? d.hover : d.hover * .28, bob = d.hover ? Math.sin(U.uTime.value * 2.2 + v.ph) * .05 : 0, h = v.pos.y - gr - hv - bob; v.air = h;
  if (h < .5 && d.hover && v.vel.y < 4) { v.vel.y += (-h * 70 - v.vel.y * 12 + (gr - g0) * 0) * dt; } else v.vel.y -= G9 * 1.25 * dt;
  if (driving) moveSolid(v, dt); else v.pos.addScaledVector(v.vel, dt); const mn = Math.max(gs, gY(v.pos.x, v.pos.z)) + hv * .4; if (v.pos.y < mn) { if (v.vel.y < -9 && driving) { G.shake = Math.max(G.shake, .25); FX.dust(v.pos.x, mn, v.pos.z, G.dustC(), 8, 5, .4); } v.pos.y = mn; if (v.vel.y < 0) v.vel.y = 0; }
  if (v.air < 2) { if (H(v.pos.x, v.pos.z) < 0) _u.copy(UP); else nrm(v.pos.x, v.pos.z, _u, d.r * 1.3); } else _u.copy(UP); if (!d.hover) _u.lerp(UP, .8); v.n.lerp(_u, 1 - Math.exp(-7 * dt)).normalize();
}
// Krane-52 와 짐꾼의 다리: 엉덩이 → 뒤로 꺾인 무릎 → 발목 → 발. 발이 디딜 곳을 먼저 정하고 관절 각을 거꾸로 구한다
const _ra = (dy, dz) => Math.atan2(dz, -dy), _ld = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]), _lr = (p, q) => _ra(q[0] - p[0], q[1] - p[1]);
const mkLeg = (h, k, a, f) => ({ h, f, L1: _ld(h, k), L2: _ld(k, a), L3: _ld(a, f), r1: _lr(h, k), r2: _lr(k, a), r3: _lr(a, f), sc: h[0] / 3.22 }); // 점마다 [높이, 앞뒤]
const RL = mkLeg([3.22, 0], [3, -1.08], [1.3, -.86], [.3, .02]), HL = mkLeg([1.6, 0], [1.82, -.62], [.82, -.46], [.22, .02]);
// st = [앞뒤, 높이]: 발의 자리. 발목은 발보다 뒤쪽 위에 두고, 앞으로 디딜수록 서고 뒤로 밀수록 눕는다
function bendLeg(G_, T, S_, M_, F_, z, y, cr = 0) {
  const lift = clamp(y / G_.sc, 0, 1), a3 = G_.r3 + clamp(-z / G_.sc * .16, -.3, .3) + lift * .22 + cr * .22, dy = G_.f[0] + y + cr + Math.cos(a3) * G_.L3 - G_.h[0], dz = G_.f[1] + z - Math.sin(a3) * G_.L3, d = clamp(Math.hypot(dy, dz), Math.abs(G_.L1 - G_.L2) + .05, G_.L1 + G_.L2 - .02);
  const a1 = _ra(dy, dz) - Math.acos(clamp((G_.L1 ** 2 + d * d - G_.L2 ** 2) / (2 * G_.L1 * d), -1, 1)), a2 = _ra(dy + Math.cos(a1) * G_.L1, dz - Math.sin(a1) * G_.L1), r1 = G_.r1 - a1, r2 = G_.r2 - a2, r3 = G_.r3 - a3;
  T.rotation.x = r1; S_.rotation.x = r2 - r1; M_.rotation.x = r3 - r2; F_.rotation.x = lift * .55 - r3;
}
function walkerLegs(v, dt, run, s, c, air) {
  const p = v.g.p, st = v.lg ||= [0, 0, 0, 0], K_ = 1 - Math.exp(-(air ? 9 : 22) * dt); p.hip.position.y = p.hip.rest.y + (p.body.position.y - p.body.rest.y) * .5;
  for (let i = 0; i < 2; i++) {
    const n = i ? 'R' : 'L', q = i ? -1 : 1; let z = air ? (i ? -.55 : .5) : s * q * 1.25 * run, y = air ? (i ? .55 : .95) : Math.max(0, c * q) * .85 * Math.min(1, run); if (v.sg) z += v.sg * q * .8;
    st[i] += (z - st[i]) * K_; st[i + 2] += (y - st[i + 2]) * K_; bendLeg(RL, p['thigh' + n], p['shin' + n], p['meta' + n], p['foot' + n], st[i], st[i + 2], v.cr || 0);
  }
}
function placeVehicle(v, dt) {
  _f.set(Math.sin(v.yaw), 0, Math.cos(v.yaw)); _r2.crossVectors(v.n, _f).normalize(); _f.crossVectors(_r2, v.n); _mt.makeBasis(_r2, v.n, _f); v.g.quaternion.setFromRotationMatrix(_mt).multiply(_q3.setFromEuler(_e.set(v.pitch * -1, 0, v.bank))); v.g.position.copy(v.pos);
  if (v.d.bot) { const p = v.g.p, run = clamp(v.sp / 16, 0, 1.2); v.ph += dt * (1.6 + v.sp * .34) * (v.sp > .5 ? 1 : 0); const s = Math.sin(v.ph), c = Math.cos(v.ph), air = v.air > .5; const L = (o, x, k = 10) => o.rotation.x = damp(o.rotation.x, x, k, dt); if (v.k === 'robot') { L(p.thighL, air ? -.7 : -s * .75 * run); L(p.thighR, air ? -.2 : s * .75 * run); L(p.shinL, air ? .9 : Math.max(0, .1 + c * .8) * run); L(p.shinR, air ? .6 : Math.max(0, .1 - c * .8) * run); } L(p.armL, s * .5 * run); p.armL.rotation.y = damp(p.armL.rotation.y, 0, 8, dt); p.armL.rotation.z = damp(p.armL.rotation.z, 0, 8, dt); p.body.rotation.x = damp(p.body.rotation.x, 0, 8, dt); p.body.rotation.z = damp(p.body.rotation.z, 0, 8, dt); if (P.v !== v || !(P.aw > .02)) { L(p.armR, -s * .5 * run); p.armR.rotation.y = damp(p.armR.rotation.y, 0, 8, dt); p.armR.rotation.z = damp(p.armR.rotation.z, 0, 8, dt); } if (P.v !== v || !(P.aimT > 0)) p.body.rotation.y = damp(p.body.rotation.y, 0, 4, dt); p.body.position.y = p.body.rest ? p.body.rest.y + (v.on ? 0 : -.12) + Math.abs(c) * .22 * run - .1 * run : p.body.position.y; const near = v.on ? near01(v.pos.distanceTo(P.pos), 6, 90) : 0, big = v.k === 'robot'; if (near && !air && v.wa > .25) { Snd.stomp(1.15 * near, big ? .9 : .97, P.v === v); } v.wa = air ? (v.wa || 0) + dt : 0;
    if (v.on && !air && run > .06 && s * v.ls < 0) { Snd.stomp((big ? .95 : .85) * near * (.75 + .25 * run), big ? .97 : 1.05, P.v === v); if (run > .2) FX.dust(v.pos.x, v.pos.y, v.pos.z, G.dustC(), 3, 3, .35); } v.ls = s; v.cr = v.sg = 0; Fight.pose(v, dt); if (v.k === 'walker') walkerLegs(v, dt, run, s, c, air); }
  if (v.d.fly) { v.rpm = v.on || v.rem ? Math.min(1, (v.rpm || 0) + (v.rem ? dt * .9 : 0)) : Math.max(0, (v.rpm || 0) - dt * .3); v.g.p.rotor.rotation.y = (v.g.p.rotor.rotation.y + v.rpm * dt * 23) % TAU; v.g.p.tail.rotation.x = (v.g.p.tail.rotation.x + v.rpm * dt * 31) % TAU; }
  if (v.k === 'tank') { const t = v.g.p.turret; t.rotation.y += angDiff(P.v === v ? v.tyaw : 0, t.rotation.y) * (1 - Math.exp(-14 * dt)); v.g.p.barrel.rotation.x = damp(v.g.p.barrel.rotation.x, P.v === v ? clamp(-(v.tpit || 0), -.7, .35) : .05, 14, dt); v.rec = damp(v.rec || 0, 0, 5, dt); v.g.p.barrel.position.z = v.g.p.barrel.rest.z - v.rec; }
}

// ── 몬스터 ──
const EDEF = {
  blob: { name: '젤로', hp: 60, r: 1.05, h: 1, sp: 7, dmg: 11, sc: [.7, 1.3] }, crab: { name: '크래블', hp: 48, r: 1.1, h: 1, sp: 8, dmg: 8, sc: [.9, 1.15] }, worm: { name: '사구벌레', hp: 170, r: 1.6, h: 0, sp: 12, dmg: 20, sc: [.9, 1.3] },
  stalker: { name: '스토커', hp: 90, r: 1.2, h: 1.4, sp: 15, dmg: 15, sc: [.9, 1.15] }, ray: { name: '스카이레이', hp: 52, r: 1.5, h: 0, sp: 13, dmg: 9, sc: [1, 1.7] }, golem: { name: '서리 거인', hp: 420, r: 2.4, h: 2.8, sp: 4.5, dmg: 24, sc: [.85, 1.1] },
  boss: { name: 'Terr-0', hp: 5200, r: 3, h: 0, sp: 9, dmg: 14, sc: [3, 3] }, node: { name: '오염 노드', hp: 110, r: 1.3, h: 1.5, sp: 0, dmg: 0, sc: [1.3, 1.3] },
};
const E = [];
function spawn(n, x, z, o = {}) {
  const m = Kin.fit(n, x, z, o), k = EDEF[m].base || m, d = m === n ? EDEF[m] : Kin.even(EDEF[m], EDEF[n]), mat = cloneMat(), g = k === 'worm' ? new THREE.Group() : M(m === 'mule' ? 'truck' : m === 'memo' ? 'moni' : m, mat), s = (o.sc || rand(d.sc[0], d.sc[1])) * (d.shr || 1), e = { k, n: m, d, g, mat, s, pos: new V3(x, gY(x, z), z), vel: new V3(), yaw: rand(TAU), hp: d.hp * (o.hp || 1) * df('hp'), max: d.hp * (o.hp || 1) * df('hp'), t: rand(9), st: 'idle', cd: rand(.6, 2), aggro: o.aggro || 0, tag: o.tag, fl: 0, c: new V3() };
  if (Net.on && o.tag !== 'net' && o.tag !== 'big' && !IN) { const n = Net.hard('hp'); e.hp *= n; e.max *= n; e.d = { ...d, dmg: d.dmg * Net.hard('dmg') }; }
  if (k === 'crab') { e.legs = []; g.remove(g.p.leg); for (let i = 0; i < 6; i++) { const l = mesh(GEO[m + '.leg'], mat), sd = i < 3 ? 1 : -1, w = new THREE.Group(); w.position.set(sd * .6, .85, (i % 3 - 1) * .42); w.rotation.y = (sd > 0 ? 0 : Math.PI) + (i % 3 - 1) * -.45 * sd; w.add(l); g.add(w); e.legs.push([w, l, i]); } }
  if (k === 'worm') { e.segs = []; const hd = mesh(GEO['worm.head'], mat); g.add(hd); e.head = hd; for (let i = 0; i < 8; i++) { const m = mesh(GEO['worm.seg'], mat); m.scale.setScalar(1 - i * .085); g.add(m); e.segs.push(m); } e.tr = []; e.st = 'dig'; e.pos.y -= 5; }
  if (k === 'stalker') for (const q of ['head', 'tail', 'legFL', 'legFR', 'legBL', 'legBR']) reparent(g, q, 'body');
  if (k === 'golem') for (const q of ['armL', 'armR']) reparent(g, q, 'body'); if (k === 'ray') for (const q of ['wingL', 'wingR']) reparent(g, q, 'body');
  if (Mob.make[k]) Mob.make[k](e); if (e.sh && d.shr) e.sh = d.hp; if (k === 'ray') { e.pos.y += IN ? 3 : 7; e.ang = rand(TAU); } if (k === 'boss') e.pos.y += 9; if (k !== 'worm') g.scale.setScalar(s); g.position.copy(e.pos); e.c.set(e.pos.x, e.pos.y + d.h * s, e.pos.z); G.scene.add(g); E.push(e); return e;
}
function killE(e, i) { G.scene.remove(e.g); if (e.ex) for (const m of e.ex) m.removeFromParent(); E.splice(i, 1); e.mat.dispose(); e.dead = true; }
function hurtE(e, dmg, at) {
  if (e.net) return Net.hit(e, dmg, at); if (Net.on) Net.tally(e, dmg);
  if (e.hp <= 0 || ((e.k === 'boss' || e.k === 'giant') && e.shield)) { if (e.shield) { Snd.tone(900, .1, 'sine', .05); } return; }
  if (e.k === 'giant' || e.k === 'boss') { dmg *= Boss.mod(e, at, dmg); if (dmg <= 0) return; if (Net.on && Boss.on) { if (e.lead) Net.ev('C', e.ix, r1(dmg)); else if (e === G.boss && BNet.fol()) { if (!e.die) BNet.hurt(e, dmg); return; } } }
  if (e.k === 'giant' || e.co) { if (e.hp - dmg <= 0) return Boss.fall(e); }
  // 멀리서 맞으면 곁에 있던 무리까지 함께 달려든다
  if (!IN && !Net.on && e.aggro < 1 && !e.tag && P.pos.distanceTo(e.pos) > 34) for (const o of E) if (o !== e && !o.tag && o.pos.distanceTo(e.pos) < 45) o.aggro = Math.max(o.aggro, 12);
  e.hp -= dmg; e.fl = 1; e.aggro = 12; G.tgt = e; G.tgtT = 2.5; Snd.hit();
  if (e.k === 'boss' && !e.co && e.hp < e.max * .06) { e.hp = e.max * .06; Story.yield_(e); return; }
  if (e.hp <= 0) { FX.boom(e.c, e.s * (e.k === 'golem' ? 2 : e.k === 'boss' ? 4 : 1.1), e.k === 'boss'); Snd.boom(e.k === 'boss' ? 1.4 : .8); G.kills++; const c = { blob: '#c9869a', stalker: '#8b6aa5', ray: '#6f96b8', golem: '#c8d8ea', worm: '#c08a66', pip: '#4f9c96', shell: '#8a5a6a', lurk: '#9c5a72' }[e.k], c1 = e.d.col || c; if (c1) for (let q = 0; q < 14; q++) FX.add('a', e.c.x, e.c.y, e.c.z, rand(-6, 6), rand(2, 9), rand(-6, 6), rand(.12, .34) * e.s, rand(.6, 1.2), c1, { g: 16, grow: .5, drag: .6 }); G.onKill(e); }
}
function faceE(e, dt, x, z, k = 5) { e.yaw += clamp(angDiff(Math.atan2(x - e.pos.x, z - e.pos.z), e.yaw) * k, -5, 5) * dt; }
const _to = new V3();
function updateE(dt) {
  G.fight = Math.max(0, G.fight - dt);
  for (let i = E.length - 1; i >= 0; i--) { const e = E[i]; if (!e) continue; if (e.hp <= 0 && !e.net) killE(e, i); else if (Net.on) Net.mob(e, i, dt); else mobTick(e, i, dt); }
}
// 몬스터 한 마리의 한 순간. 목표는 언제나 P (함께하기에서는 가장 가까운 사람으로 잠깐 바꿔 넣는다)
function mobTick(e, i, dt) {
    const d = e.d, p = e.g.p;
    const dx = P.pos.x - e.pos.x, dz = P.pos.z - e.pos.z, dist = Math.hypot(dx, dz) || 1, ux = dx / dist, uz = dz / dist; if (dist > 260 && !e.tag) { killE(e, i); return; } if (dist > 400) return;
    if (e.dgT > 0) { e.dgT -= dt; e.pos.x += e.dgx * 17 * dt; e.pos.z += e.dgz * 17 * dt; World.collide(e.pos, d.r * e.s); } else if (e.dgT !== undefined) e.dgT -= dt;
    e.t += dt; e.cd -= dt; e.fl = Math.max(0, e.fl - dt * 7); e.mat.uniforms.uFlash.value = e.fl * .75; if (dist < 46 && !P.dead && !G.cine) e.aggro = Math.max(e.aggro, 3); e.aggro -= dt; if (IN && (e.lt_ = (e.lt_ ?? 0) - dt) < 0) { e.lt_ = .3; e.eye = IN.see(e.pos, P.pos); } const on = e.aggro > 0 && !P.dead && !G.cine && (!IN || e.eye); if (on && dist < 60 && e.k !== 'node' && e.k !== 'nest' && !Mob.hidden(e)) G.fight = 2;
    const touch = (r, m = 1) => { if (Math.abs(P.pos.y + 1 - e.c.y) < 3 + r * .5 && dist < r + (P.v ? P.v.d.r : .5) && !(e.tc > 0)) { e.tc = 1; hurtP(d.dmg * m, e.pos, e); } }; e.tc = (e.tc || 0) - dt; if (e.fz && Fight.foe(e, dt, dist)) return;
    if (Mob[e.k]) { if (Mob[e.k](e, dt, on, dist, ux, uz, touch)) return; }
    else if (e.k === 'blob') {
      const gy = gY(e.pos.x, e.pos.z); if (e.pos.y <= gy + .01) { e.pos.y = gy; if (d.puff && e.vel.y < -2) Kin.puff(e, dist); if (e.cd < 0) { const w = on ? 1 : .35, a = on ? Math.atan2(dx, dz) + rand(-.25, .25) : rand(TAU); e.vel.set(Math.sin(a) * d.sp * w, on ? 5.4 : 3, Math.cos(a) * d.sp * w); e.yaw = a; e.cd = on ? rand(.35, .7) : rand(1, 3); e.pos.y += .02; } else e.vel.set(0, 0, 0); } else e.vel.y -= G9 * (d.g || 1) * dt;
      e.pos.addScaledVector(e.vel, dt); const sq = clamp(e.vel.y * .035, -.22, .25) + (e.vel.y === 0 ? Math.sin(e.t * 6) * .035 : 0); e.g.scale.set(e.s * (1 - sq * .6), e.s * (1 + sq), e.s * (1 - sq * .6)); touch(e.s * 1.1); World.collide(e.pos, .8);
    } else if (e.k === 'crab') {
      let mv = 0; if (d.kin) Kin[d.kin](e, dt, on, dist); if (e.hd > 0) { e.vel.x = e.vel.z = 0; } else if (on) { faceE(e, dt, P.pos.x, P.pos.z, 6); const w = dist > 17 ? 1 : dist < 9 ? -.8 : 0, st = Math.sin(e.t * .7) * .75; e.vel.x = damp(e.vel.x, (ux * w + uz * st) * d.sp, 5, dt); e.vel.z = damp(e.vel.z, (uz * w - ux * st) * d.sp, 5, dt); mv = 1; if (e.cd < 0 && dist < 48 && !d.kin) { e.cd = rand(1.3, 2.2); eshot(e.c, 30, d.dmg, '#e0705c', .17); Snd.shot('blast'); } } else { e.vel.x = damp(e.vel.x, Math.sin(e.yaw) * 1.6, 2, dt); e.vel.z = damp(e.vel.z, Math.cos(e.yaw) * 1.6, 2, dt); e.yaw += Math.sin(e.t * .4) * dt * .5; mv = .4; }
      e.pos.x += e.vel.x * dt; e.pos.z += e.vel.z * dt; World.collide(e.pos, 1); e.pos.y = damp(e.pos.y, fY(e.pos.x, e.pos.z) - .02, 14, dt); for (const [w, l, n] of e.legs) { const a = e.t * 15 * mv + n * 2.1; l.rotation.z = Math.max(0, Math.sin(a)) * .35 * mv; l.rotation.y = Math.cos(a) * .3 * mv; } p.body.position.y = Math.sin(e.t * 9) * .03 - (e.dn = damp(e.dn || 0, e.hd > 0 ? .5 : 0, 12, dt)); touch(1.1);
    } else if (e.k === 'worm') {
      if (e.net); else if (e.st === 'dig') { const sp = on ? d.sp * 1.5 : 4; if (!on) { e.yaw += Math.sin(e.t * .5) * dt; e.pos.x += Math.sin(e.yaw) * sp * dt; e.pos.z += Math.cos(e.yaw) * sp * dt; } else if (dist > 9) { e.pos.x += ux * sp * dt; e.pos.z += uz * sp * dt; } e.pos.y = damp(e.pos.y, gY(e.pos.x, e.pos.z) - 4.5, 4, dt); if (dist < 90 && Math.random() < dt * 22) FX.dust(e.pos.x, gY(e.pos.x, e.pos.z), e.pos.z, G.dustC(), 1, 1.6, .55); if (on && e.cd < 0 && dist < 17) { e.st = 'warn'; e.cd = .75; e.tx = P.pos.x + (P.v ? P.v.vel.x * .7 : P.vel.x * .5); e.tz = P.pos.z + (P.v ? P.v.vel.z * .7 : P.vel.z * .5); Snd.noise(.8, 120, .5); } }
      else if (e.st === 'warn') { FX.dust(e.pos.x, gY(e.pos.x, e.pos.z), e.pos.z, G.dustC(), 2, 4, .6); G.shake = Math.max(G.shake, .1); if (e.cd < 0) { e.st = 'leap'; e.lt = 0; e.a = e.pos.clone(); const l = Math.hypot(e.tx - e.a.x, e.tz - e.a.z) || 1, L = clamp(l * 1.7, 13, 26); e.b = new V3(e.a.x + (e.tx - e.a.x) / l * L, 0, e.a.z + (e.tz - e.a.z) / l * L); e.b.y = gY(e.b.x, e.b.z) - 5; FX.dust(e.pos.x, gY(e.pos.x, e.pos.z), e.pos.z, G.dustC(), 14, 7, .8); Snd.boom(.5); } }
      else { e.lt += dt / 1.55; const t = e.lt; e.pos.lerpVectors(e.a, e.b, t); e.pos.y += Math.sin(Math.min(t, 1) * Math.PI) * 11.5; if (Math.hypot(P.pos.x - e.pos.x, P.pos.y + 1 - e.pos.y, P.pos.z - e.pos.z) < 2.6 + (P.v ? P.v.d.r : 0) && !(e.tc > 0)) { e.tc = 1.5; hurtP(d.dmg, e.pos, e); } if (t > 1) { e.st = 'dig'; e.cd = rand(1.6, 3); FX.dust(e.pos.x, gY(e.pos.x, e.pos.z), e.pos.z, G.dustC(), 10, 5, .7); } }
      const T = e.tr; if (!T.length || T[0].distanceTo(e.pos) > .28) { T.unshift(e.pos.clone()); if (T.length > 60) T.pop(); } const put = (m, n) => { const a = T[Math.min(n, T.length - 1)] || e.pos, b = T[Math.min(n + 3, T.length - 1)] || e.pos; m.position.copy(a); if (a.distanceTo(b) > .01) m.lookAt(a.x * 2 - b.x, a.y * 2 - b.y, a.z * 2 - b.z); m.visible = a.y > gY(a.x, a.z) - 3; }; e.g.position.set(0, 0, 0); put(e.head, 0); e.head.position.copy(e.pos); e.segs.forEach((m, n) => put(m, 4 + n * 4)); e.c.copy(e.pos); return;
    } else if (e.k === 'stalker') {
      const gy = fY(e.pos.x, e.pos.z); let run = .3; if (e.st === 'leap') { e.vel.y -= G9 * dt; e.pos.addScaledVector(e.vel, dt); touch(1.7); if (e.pos.y < gy) { e.pos.y = gy; e.st = 'idle'; e.cd = rand(1.1, 2); if (d.kin) Kin[d.kin](e, dist); FX.dust(e.pos.x, gy, e.pos.z, G.dustC(), 5, 3, .35); } }
      else if (on) { const orb = e.cd > 0 && dist < 17, a = orb ? Math.atan2(dx, dz) + (e.t % 12 < 6 ? 1.35 : -1.35) : Math.atan2(dx, dz); e.yaw += clamp(angDiff(a, e.yaw) * 6, -4, 4) * dt; const sp = d.sp * (orb ? .6 : 1); e.pos.x += Math.sin(e.yaw) * sp * dt; e.pos.z += Math.cos(e.yaw) * sp * dt; e.pos.y = damp(e.pos.y, gy, 14, dt); run = 1; if (e.cd < 0 && dist < 13) { e.st = 'leap'; e.yaw = Math.atan2(dx, dz); e.vel.set(ux * 17, 5.2, uz * 17); d.kin === 'howl' || !d.kin ? Snd.tone(210, .3, 'sawtooth', .06, 0, .5) : Snd.tone(420, .16, 'square', .05 * near01(dist, 5, 50), 0, .4); } }
      else { const hn = Mob.hunt(e, dt, 13.5); if (!hn) Mob.idle(e, dt, 2); else run = 1; e.pos.x += e.vel.x * dt; e.pos.z += e.vel.z * dt; e.pos.y = damp(e.pos.y, gy, 14, dt); }
      World.collide(e.pos, 1); const s = Math.sin(e.t * (run > .5 ? 13 : 5)), c = Math.cos(e.t * (run > .5 ? 13 : 5)), A = run > .5 ? .85 : .35, L = e.st === 'leap'; p.legFL.rotation.x = L ? -1.1 : s * A; p.legFR.rotation.x = L ? -1.1 : c * A; p.legBL.rotation.x = L ? 1 : -c * A; p.legBR.rotation.x = L ? 1 : -s * A; p.body.rotation.x = L ? -.25 : s * .05 * run; p.tail.rotation.y = Math.sin(e.t * 3) * .4; p.head.rotation.x = Math.sin(e.t * 2) * .08; p.body.position.y = Math.abs(s) * .1 * run;
    } else if (e.k === 'ray') {
      e.ang += dt * .55; const R_ = on ? d.orb || 17 : 30, cx = on ? P.pos.x : e.hx ?? (e.hx = e.pos.x), cz = on ? P.pos.z : e.hz ?? (e.hz = e.pos.z), tx = cx + Math.sin(e.ang + i) * R_, tz = cz + Math.cos(e.ang + i) * R_, ty = (IN ? e.pos.y - e.pos.y + gY(P.pos.x, P.pos.z) + 3 : gY(tx, tz) + 7) + Math.sin(e.t * .8) * 1.6; _to.set(tx - e.pos.x, ty - e.pos.y, tz - e.pos.z); const dv = d.dive && Kin.dive(e, dt, on, dist, touch); const l = _to.length() || 1; _to.multiplyScalar(dv ? 27 / l : Math.min(l, d.sp * (on ? 1.4 : .5)) / l); e.vel.lerp(_to, 1 - Math.exp(-2.4 * dt)); e.pos.addScaledVector(e.vel, dt); e.yaw += angDiff(Math.atan2(e.vel.x, e.vel.z), e.yaw) * dt * 4;
      const w = d.fl ? Math.sin(e.t * 2.1) * d.fl : e.st === 'dash' ? .5 : Math.sin(e.t * 4.5) * .45; p.wingL.rotation.z = w; p.wingR.rotation.z = -w; e.g.rotation.x = clamp(-e.vel.y * .06, -.5, .5); if (on && e.cd < 0 && dist < 50 && !d.dive) { if (d.fl) { e.cd = (e.b2 = !e.b2) ? .16 : rand(1.7, 2.6); eshot(e.c, 38, d.dmg * .6, '#e0705c', .15); Snd.shot('blast'); } else { e.cd = rand(1.8, 3); eshot(e.c, 24, d.dmg, '#d9b45c', .24); Snd.tone(520, .2, 'sine', .06, 0, .6); } }
    } else if (e.k === 'golem') {
      Fight.golem(e, dt, on, dist, ux, uz);
      World.collide(e.pos, 2); e.pos.y = damp(e.pos.y, fY(e.pos.x, e.pos.z), 10, dt); if (!P.v) touch(2.4, .5);
    } else if (e.k === 'node') { e.g.scale.set(e.s * (1 + Math.sin(e.t * 3) * .04), e.s * (1 - Math.sin(e.t * 3) * .04), e.s * (1 + Math.sin(e.t * 3) * .04)); if (Math.random() < dt * 5) FX.add('b', e.pos.x + rand(-1, 1), e.pos.y + 2, e.pos.z + rand(-1, 1), 0, rand(1, 2), 0, .08, 1, '#d98aa0', { grow: .3 }); }
    else if (e.k === 'boss') bossAI(e, dt, on, dist);
    e.g.position.copy(e.pos); if (e.k !== 'node') e.g.rotation.y = e.yaw; e.c.set(e.pos.x, e.pos.y + d.h * e.s, e.pos.z);
    // 돌진 충돌: 탈것으로 들이받기
    if (P.v && P.v.sp > 15 && dist < d.r * e.s + P.v.d.r && Math.abs(e.c.y - P.v.pos.y - 1) < 2.5 && !(e.ram > 0) && e.k !== 'boss' && !(Fight.on() && Fight.lock())) { e.ram = .8; hurtE(e, P.v.sp * (VDEF[P.v.k].armor < .7 ? 3 : 1.5)); G.shake = Math.max(G.shake, .3); P.v.vel.multiplyScalar(VDEF[P.v.k].armor < .7 ? .9 : .7); } e.ram = (e.ram || 0) - dt;
}
function bossAI(e, dt, on, dist) {
  if (Boss.terr(e, dt, on, dist)) return;
  const p = e.g.p, S = Story.arena ||= { x: CR.x, z: CR.z, y: CR.f }, ph = e.hp / e.max, a = e.t * .22; p.ring0.rotation.y += dt * (.5 + (1 - ph)); p.ring0.rotation.x = Math.sin(e.t * .4) * .3; p.ring1.rotation.x += dt * (.7 + (1 - ph)); p.ring1.rotation.y = Math.cos(e.t * .3) * .4;
  let tx = S.x + Math.sin(a) * 20, tz = S.z + Math.cos(a) * 20, ty = S.y + 17 + Math.sin(e.t * .7) * 2.4; if (e.calm) { const k = G.talk && dist < 80 ? 1 : 0, l = Math.hypot(P.pos.x - S.x, P.pos.z - S.z) || 1, r = Math.max(l - 27, 0); tx = S.x + (P.pos.x - S.x) / l * r * k; tz = S.z + (P.pos.z - S.z) / l * r * k; ty = S.y + (k ? 15 : 21) + Math.sin(e.t * .7); } e.pos.x = damp(e.pos.x, tx, .9, dt); e.pos.z = damp(e.pos.z, tz, .9, dt); e.pos.y = damp(e.pos.y, ty, 1.4, dt); faceE(e, dt, P.pos.x, P.pos.z, 3);
  if (!on || e.calm) return; e.pt = (e.pt || 0) + dt; e.sub = (e.sub || 0) - dt; const mode = Math.floor(e.pt / 7) % 3, D_ = e.d.dmg * (P.v ? .85 : .62);
  if (e.sub < 0 && dist < 130) {
    if (mode === 0) { e.sub = ph < .5 ? .42 : .62; eshot(e.c, 30, D_, '#e0705c', .32); Snd.shot('blast'); }
    else if (mode === 1) { e.sub = 1.9; const n = ph < .5 ? 17 : 12; for (let k = 0; k < n; k++) { const b = k / n * TAU + e.t; G.shots.push(mkShot(e.c, new V3(Math.sin(b) * 19, (S.y + 1 - e.c.y) * .55, Math.cos(b) * 19), { en: 1, dmg: D_, col: '#d9a45c', r: .34, life: 4, flat: S.y + 1.1 })); } Snd.shot('cannon'); }
    else { e.sub = 2.4; for (let k = 0; k < (ph < .5 ? 4 : 3); k++) { const q = eshot(e.c, 15, D_, '#c9869a', .45); q.v.x += rand(-9, 9); q.v.y += rand(4, 9); q.v.z += rand(-9, 9); q.home = 1.5; q.life = 5; } Snd.tone(300, .5, 'sawtooth', .07, 0, .4); }
  }
  if (ph < .66 && !e.w1) { e.w1 = 1; for (let k = 0; k < 3; k++) spawn('crab', e.pos.x + rand(-12, 12), e.pos.z + rand(-12, 12), { aggro: 30 }); G.say('RATTY-11', '정비 드론을 불러들이고 있어요!'); }
  if (ph < .33 && !e.w2) { e.w2 = 1; for (let k = 0; k < 3; k++) spawn('ray', e.pos.x + rand(-12, 12), e.pos.z + rand(-12, 12), { aggro: 30 }); G.say('Terr-0', '……행성은…… 스스로를…… 고치고 있다……'); }
}
// ── 발사체 ──
function mkShot(from, v, o) { return { p: from.clone(), v, life: 3, t: 0, r: .14, dmg: 10, spl: 0, col: '#f3c777', ...o }; }
function eshot(from, sp, dmg, col, r, spl = 0) { const tv = P.v ? P.v.vel : P.vel; _v.set(P.pos.x, P.pos.y + 1, P.pos.z); const t = _v.distanceTo(from) / sp * .55; _v.x += tv.x * t; _v.z += tv.z * t; const s = mkShot(from, _v.clone().sub(from).normalize().multiplyScalar(sp), { en: 1, dmg, col, r, spl }); G.shots.push(s); return s; }
// 결투 상대는 얼음 갑옷 때문에 총이 절반만 통한다. 비틀거릴 때는 그대로 들어간다
const gunK = e => e.gd > 0 ? .15 : (e.tag === 'guard' || e.tag === 'arena') && !e.fz ? .5 : 1;
// 멀리서 날아온 미사일은 날랜 적이 옆으로 뛰어 피한다. 가까이에서 쏘면 피할 틈이 없다
const AGILE = { blob: .45, crab: .5, stalker: .7, ray: .6, pip: .55 };
function dodge(s) { for (const e of E) { const k = AGILE[e.k]; if (!k || e.hp <= 0 || e.fz) continue; const dx = e.c.x - s.p.x, dz = e.c.z - s.p.z; if (dx * dx + dz * dz > 170 || Math.abs(e.c.y - s.p.y) > 5 || dx * s.v.x + dz * s.v.z < 0) continue; s.dg = 1; if (P.pos.distanceTo(e.pos) < 30 || Math.random() > k || e.dgT > 0) return; s.home = 0; const l = Math.hypot(s.v.x, s.v.z) || 1, q = Math.random() < .5 ? 1 : -1; e.dgT = .34; e.dgx = s.v.z / l * q; e.dgz = -s.v.x / l * q; e.aggro = 12; FX.dust(e.pos.x, e.pos.y, e.pos.z, G.dustC(), 4, 3, .35); Snd.jump(); return; } }
function updateShots(dt) {
  const S = G.shots; for (let i = S.length - 1; i >= 0; i--) {
    const s = S[i]; if (!s) continue; s.t += dt; if (!s.en && s.spl && !s.dg && !IN && !Net.on) dodge(s); if (s.home) { let tx, ty, tz, ok = 0; if (s.en) { const q = s.tp ? s.tp.P.pos : P.pos; tx = q.x; ty = q.y + 1; tz = q.z; ok = 1; } else if (s.tg && !s.tg.dead) { tx = s.tg.c.x; ty = s.tg.c.y; tz = s.tg.c.z; ok = 1; } if (ok) { const sp = s.v.length(); _to.set(tx - s.p.x, ty - s.p.y, tz - s.p.z).normalize().multiplyScalar(sp); s.v.lerp(_to, 1 - Math.exp(-s.home * dt)).normalize().multiplyScalar(sp); } }
    if (s.flat !== undefined && s.p.y < s.flat) { s.p.y = s.flat; s.v.y = 0; } if (s.g) s.v.y -= s.g * dt; let hit = s.t > s.life ? 2 : 0; const n = Math.max(1, Math.ceil(s.v.length() * dt / 1.2)), h = dt / n;
    for (let k = 0; k < n && !hit; k++) {
      if (IN) { _is.copy(s.p); _it.copy(s.p).addScaledVector(s.v, h); const c = IN.clip(_is, _it, .04, true, .12); s.p.lerpVectors(_is, _it, c); if (c < 1) { hit = 1; if (!s.en) for (const e of IN.edges.values()) if (e.t === 'i' && e.p && Math.hypot(e.p.x - s.p.x, e.p.z - s.p.z) < 2 && Math.abs(e.p.y + 1.5 - s.p.y) < 2.6) { e.hp -= s.dmg; if (e.hp <= 0) IN.melt(e); else Snd.tone(1400, .08, 'triangle', .08); } break; } } else { s.p.addScaledVector(s.v, h); if (s.p.y < gY(s.p.x, s.p.z)) { hit = 1; break; } if (Solid.inside(s.p)) { hit = 1; break; } }
      if (s.en) { if (Net.on && Net.stop(s)) { hit = 1; break; } if (!P.dead && Math.hypot(P.pos.x - s.p.x, (P.pos.y + 1 - s.p.y) * .8, P.pos.z - s.p.z) < s.r + (P.v ? P.v.d.r : .6)) { if (Fight.reflect(s)) break; hurtP(s.dmg, s.p); hit = 1; } }
      else for (const e of E) if (e.hs) { if (e.hp > 0 && Boss.inside(e, s.p, s.r + .7)) { if (!s.gh) hurtE(e, s.dmg, s.p); s.hitE = e; hit = 1; break; } } else if (e.hp > 0) { const R_ = e.d.r * e.s + s.r + .35; if (Math.abs(s.p.x - e.c.x) < R_ + 8 && Math.abs(s.p.z - e.c.z) < R_ + 8) { let near = !e.hs && s.p.distanceTo(e.c) < R_; if (!near && e.segs) for (const m of e.segs) if (m.visible && s.p.distanceTo(m.position) < 1.5 * m.scale.x) { near = true; break; } if (near) { if (!s.gh) hurtE(e, s.dmg * gunM(e, s.dmg, s.p), s.p); s.hitE = e; hit = 1; break; } } }
    }
    if (hit) { if (s.spl) { FX.boom(s.p, s.spl * .3); Snd.boom(.35 + s.spl * .05); G.shake = Math.max(G.shake, clamp(.05 * s.spl * (1 - s.p.distanceTo(P.pos) / 60), 0, .5)); if (!s.en && !s.gh) for (const e of [...E]) if (e !== s.hitE && e.hp > 0) { const d = e.hs ? Boss.gap(e, s.p) : e.c.distanceTo(s.p) - e.d.r * e.s; if (d < s.spl) hurtE(e, s.dmg * gunM(e, s.dmg * .5) * (1 - .6 * Math.max(0, d) / s.spl), s.p); } if (s.p.y < gY(s.p.x, s.p.z) + 1) FX.dust(s.p.x, gY(s.p.x, s.p.z), s.p.z, G.dustC(), 6, 5, .5); } else if (hit === 1) { FX.spark(s.p, 6, s.col, 6); } S.splice(i, 1); continue; }
    FX.add('b', s.p.x, s.p.y, s.p.z, 0, 0, 0, s.r * 1.15, .07, s.col, { grow: .9 }); if (s.spl && !s.g || s.home) { if (Math.random() < dt * 60) FX.add('a', s.p.x, s.p.y, s.p.z, rand(-.5, .5), rand(-.2, .6), rand(-.5, .5), s.r * 1.2, .55, '#d9c9b8', { grow: 2 }); } else if (Math.random() < dt * 60) FX.add('b', s.p.x - s.v.x * .012, s.p.y - s.v.y * .012, s.p.z - s.v.z * .012, 0, 0, 0, s.r * .8, .12, s.col, { grow: .2 });
  }
}
