// life.js : 생물과 기계 — 동물 떼, 새 떼, 거대 스트라이더, 새 몬스터 3종, 길 위의 기계, 돌발 사건
const _l0 = new THREE.Matrix4(), _l1 = new THREE.Matrix4(), _l2 = new THREE.Matrix4(), _l3 = new THREE.Matrix4(), _lp = new V3(), _ls = new V3(), _lq = new THREE.Quaternion(), _le = new THREE.Euler(0, 0, 0, 'YXZ');
const RX = (o, a) => { const s = Math.sin(a), c = Math.cos(a); return o.set(1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0, 0, 0, 0, 1); }, RZ = (o, a) => { const s = Math.sin(a), c = Math.cos(a); return o.set(c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1); };
// 한 종류의 동물을 부위별로 한꺼번에 그린다 (가까우면 원래 모델, 멀면 단순한 모델)
class Pool {
  constructor(k, cap, per = {}) { this.k = k; this.im = {}; for (const g in GEO) if (g.startsWith(k + '.') && !g.includes('@')) { const p = g.slice(k.length + 1), c = cap * (per[p] || 1); this.im[p] = [World.mkInst(GEO[g], MAT.std, Math.min(c, 12 * (per[p] || 1)), true), World.mkInst(GEO[g + '@1'] || GEO[g], MAT.std, c, false)]; } }
  begin() { for (const p in this.im) for (const m of this.im[p]) m.count = 0; }
  put(l, p, m, t = 1) { let im = this.im[p][l]; if (im.count >= im.instanceMatrix.count) { if (l) return; im = this.im[p][1]; if (im.count >= im.instanceMatrix.count) return; } im.setMatrixAt(im.count, m); im.instanceColor.setXYZ(im.count, t, t, t); im.count++; }
  end() { for (const p in this.im) for (const m of this.im[p]) { m.visible = m.count > 0; if (m.visible) m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; } }
  // 부위 행렬: 부모 × 관절 위치 × x축 회전 (× z축 회전)
  joint(o, par, x, y, z, rx, rz) { o.copy(par).multiply(_l3.makeTranslation(x, y, z)).multiply(RX(_l3, rx)); if (rz) o.multiply(RZ(_l3, rz)); return o; }
}
const near01 = (d, a, b) => clamp(1 - (d - a) / (b - a), 0, 1);
const ringRP = (p, a, b) => { const o = []; for (let j = 0; j < RP.length; j++) { const d = Math.hypot(RP[j].x - p.x, RP[j].z - p.z); if (d > a && d < b) o.push(j); } return o; }; // 거리 a~b 사이의 도로 점
const boing = (x, z) => near01(Math.hypot(x - P.pos.x, z - P.pos.z), 8, 90); // 거리에 따른 소리 크기
const siteOK = (x, z, m = 24) => { for (const t of SITES) if (Math.hypot(t.x - x, t.z - z) < t.r + m) return false; for (const t of FSITE) if (Math.hypot(t.x - x, t.z - z) < t.r + m) return false; if (Math.hypot(x - CR.x, z - CR.z) < 110 + m) return false; return Math.abs(x) < 1880 && Math.abs(z) < 1880; };

// ══ 떼 ══
const HK = { strider: { n: 4, R: 15, sp: 2.1, run: 12.5, fear: 24, r: 1.3 }, hopper: { n: 9, R: 9, sp: 3.4, run: 14, fear: 17, r: .4 }, fish: { n: 11, R: 8, sp: 2.6, run: 8, fear: 13, r: .4 } };
const Fauna = {
  herds: [], pools: {}, flocks: [], seeds: [], rays: [], cols: [], q: 1, tk: 0, n: 0,
  init(sc) {
    this.pools = { strider: new Pool('strider', 44, { leg: 4, shin: 4 }), hopper: new Pool('hopper', 40), fish: new Pool('fish', 24), bird: new Pool('bird', 64), seed: new Pool('seed', 40), ray: new Pool('ray', 8) };
    for (const k of ['strider', 'hopper', 'hopper', 'fish']) this.herds.push({ k, a: [], st: 'none', t: 0, x: 0, z: 0, yaw: 0, off: 1 });
    for (let i = 0; i < 3; i++) this.flocks.push({ n: [12, 10, 14][i], st: 'none', x: 0, y: 0, z: 0, a: rand(TAU), t: 0, b: [...Array(14)].map(() => ({ o: [rand(-9, 9), rand(-2.5, 2.5), rand(-9, 9)], p: rand(9), x: 0, y: 0, z: 0, yaw: 0, s: rand(1, 1.35) })) });
    for (let i = 0; i < 26; i++) this.seeds.push({ x: 1e9, y: 0, z: 0, p: rand(TAU), s: rand(.8, 1.5) }); for (let i = 0; i < 5; i++) this.rays.push({ x: 1e9, y: 0, z: 0, yaw: rand(TAU), p: rand(9), s: rand(1.5, 2.6) });
    Colos.init(sc); Mach.init(sc); Ev.init(sc);
  },
  // 플레이어 앞쪽, 되도록 화면 밖에서 자리를 찾는다
  spot(p, lo, hi, ok, seen = 250) {
    const mv = P.v && P.v.sp > 8 ? Math.atan2(P.v.vel.x, P.v.vel.z) : cam.yaw; for (let i = 0; i < 14; i++) { const a = mv + rand(-1, 1) * (P.v && P.v.sp > 16 ? .62 : 2), r = rand(lo, hi), x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r; if (!siteOK(x, z) || Math.hypot(x - S0.x, z - S0.z) < 50) continue; if (r < seen && G.state === 'play' && G.time > 2 && Math.abs(angDiff(Math.atan2(x - p.x, z - p.z), cam.yaw)) < .95) continue; const y = H(x, z); if (ok(y, x, z)) return [x, z]; } return null;
  },
  place(h, p) {
    const d = HK[h.k], fish = h.k === 'fish', s = this.spot(p, fish ? 25 : h.k === 'hopper' ? 45 : 85, fish ? 190 : h.k === 'hopper' ? 190 : 320, y => fish ? y < -1.6 : y > .5, fish ? 90 : h.k === 'hopper' ? 105 : 215); if (!s) return; h.off = 0; [h.x, h.z] = s; h.yaw = rand(TAU); h.st = 'graze'; h.t = rand(4, 12); h.big = 0;
    this.fill(h, Math.max(3, Math.round(d.n * this.q)));
  },
  fill(h, n) { const d = HK[h.k]; h.a = []; for (let i = 0; i < n; i++) { const a = i * 2.4, r = d.R * Math.sqrt((i + .5) / n), x = h.x + Math.sin(a) * r, z = h.z + Math.cos(a) * r; h.a.push({ x, y: h.k === 'fish' ? -.3 : gY(x, z), z, ox: Math.sin(a) * r, oz: Math.cos(a) * r, yaw: h.yaw + rand(-.5, .5), sp: 0, ph: rand(9), s: h.k === 'strider' ? (i % 4 === 3 ? rand(.42, .52) : rand(.85, 1.2)) : rand(.8, 1.2), t: rand(3), kn: 0, nk: 0, j: 0, vy: 0, i }); } },
  scare(x, z, r) { for (const h of this.herds) if (!h.off && h.a.length && Math.hypot(h.x - x, h.z - z) < r + HK[h.k].R) this.flee(h, x, z); for (const f of this.flocks) if (f.st === 'sit' && Math.hypot(f.x - x, f.z - z) < r) this.fly(f); },
  flee(h, x, z) { if (h.big) return; if (h.st !== 'flee' && h.k === 'strider') { const v = boing(h.x, h.z); if (v > .1) { Snd.tone(310, .5, 'triangle', .07 * v, 0, .6); Snd.noise(.8, 160, .2 * v); } } h.st = 'flee'; h.t = rand(4, 6.5); h.yaw = Math.atan2(h.x - x, h.z - z) + rand(-.4, .4); },
  herd(h, dt, p) {
    const d = HK[h.k], fish = h.k === 'fish', D = Math.hypot(h.x - p.x, h.z - p.z); const bk = !h.off && !h.big && D > (P.v && P.v.sp > 12 ? 95 : 170) && Math.abs(angDiff(Math.atan2(h.x - p.x, h.z - p.z), cam.yaw)) > 1.7; if (h.off || bk || D > (fish ? 230 : h.big ? 520 : h.k === 'hopper' ? 260 : 360)) { if (h.k === 'strider' && h.a.length) { h.st = 'gone'; h.t = rand(40, 80); } h.off = 1; h.a.length = 0; h.big = 0; if (h.st !== 'gone') this.place(h, p); else if ((h.t -= dt) < 0) h.st = 'none'; return; }
    h.t -= dt; let sp = 0; const pr = P.v ? 1 + P.v.sp * .022 : .8; if (!P.dead && D < d.fear * pr + d.R * .6 && h.st !== 'flee' && !Colos.on && (P.v ? P.v.sp > 4 : Math.hypot(P.vel.x, P.vel.z) > 7.5 || D < d.fear * .5)) this.flee(h, p.x, p.z);
    const storm = Ev.storm > .4 && h.k === 'strider';
    if (h.st === 'flee') { sp = d.run; if (h.t < 0) { h.st = 'graze'; h.t = rand(3, 7); } }
    else if (h.st === 'mig') { sp = 6.5; if (h.t < 0) { h.st = 'graze'; h.t = 9; h.big = 0; } }
    else if (storm) h.st = 'rest'; else if (h.st === 'rest') { h.st = 'graze'; h.t = 2; }
    else if (h.st === 'walk') { sp = d.sp; if (h.w) { h.yaw = Math.atan2(h.w[0] - h.x, h.w[1] - h.z); if (Math.hypot(h.w[0] - h.x, h.w[1] - h.z) < 3) { h.st = 'drink'; h.t = rand(9, 15); h.w = null; } } else if (h.t < 0) { h.st = 'graze'; h.t = rand(5, 14); } }
    else if (h.t < 0) { // 물가를 찾아 마시러 가거나 다른 풀밭으로
      h.st = 'walk'; h.t = rand(8, 18); h.yaw += rand(-1.3, 1.3); h.w = null; if (!fish && h.k === 'strider' && Math.random() < .7) for (let r = 14; r < 110 && !h.w; r += 12) for (let k = 0; k < 10; k++) { const a = k / 10 * TAU + r, x = h.x + Math.sin(a) * r, z = h.z + Math.cos(a) * r; if (H(x, z) < 0) { h.w = [x - Math.sin(a) * 7, z - Math.cos(a) * 7]; h.wa = a; break; } }
    }
    const nx = h.x + Math.sin(h.yaw) * (sp * dt), nz = h.z + Math.cos(h.yaw) * (sp * dt), ax = h.x + Math.sin(h.yaw) * (10 + sp), az = h.z + Math.cos(h.yaw) * (10 + sp), gh = H(ax, az); if (sp && (fish ? gh > -1.2 : gh < (h.st === 'mig' ? -2.5 : -.2) || !siteOK(ax, az, 8)) && !h.w) h.yaw += dt * 3.4 * (h.i_ ||= pick([-1, 1])); else h.i_ = 0; if (!fish || H(nx, nz) < -1) { h.x = nx; h.z = nz; }
    const c = Math.cos(h.yaw), s = Math.sin(h.yaw); for (const m of h.a) { const dd = Math.hypot(m.x - p.x, m.z - p.z); m.dd = dd; this[h.k](h, m, dt, d, sp, h.x + (h.big ? m.ox * c + m.oz * s : m.ox), h.z + (h.big ? -m.ox * s + m.oz * c : m.oz), dd); }
  },
  steer(m, tx, tz, sp, dt, trn, stop) { const dx = tx - m.x, dz = tz - m.z, l = Math.hypot(dx, dz); let v = l < stop ? 0 : Math.min(sp, l * .9); if (v) m.yaw += clamp(angDiff(Math.atan2(dx, dz), m.yaw) * 3, -trn, trn) * dt; m.sp = damp(m.sp, v, 3, dt); m.x += Math.sin(m.yaw) * m.sp * dt; m.z += Math.cos(m.yaw) * m.sp * dt; return l; },
  bump(m, r, dt) { if (m.dd < 150 && (this.tk + m.i) % 3 === 0) { _lp.set(m.x, m.y, m.z); World.collide(_lp, r); m.x = _lp.x; m.z = _lp.z; } },
  vis(m, r) { this.n++; if (m.dd < 22) return true; const dx = m.x - this.cx, dz = m.z - this.cz, f = dx * this.fx + dz * this.fz; return f > -r && Math.abs(dx * this.fz - dz * this.fx) < Math.max(f, 0) * this.tan + r + 6; },
  // 스트라이더: 걷기, 목 숙여 풀 뜯기, 무릎 굽혀 물 마시기, 달아나기
  strider(h, m, dt, d, sp, tx, tz) {
    const run = h.st === 'flee' || h.st === 'mig', drink = h.st === 'drink', rest = h.st === 'rest'; m.t -= dt; if (m.t < 0) { m.t = rand(2, 6); m.eat = !run && Math.random() < .45 ? 1 : 0; if (!sp) { m.ox += rand(-3, 3); m.oz += rand(-3, 3); } }
    this.steer(m, tx, tz, run ? sp * (1.1 + m.s * .1) : d.sp * 1.5, dt, run ? 2 : .8, run ? 2 : sp ? 3 : 5); if (drink && m.sp < .5) m.yaw += angDiff(h.wa ?? m.yaw, m.yaw) * dt; m.y = damp(m.y, H(m.x, m.z) - .1, 7, dt); this.bump(m, d.r * m.s, dt);
    const cyc = m.sp * (run ? .75 : 1.15) / m.s; m.ph += cyc * dt; m.kn = damp(m.kn, rest ? 1.15 : drink && m.sp < .4 ? .98 : 0, 1.6, dt); m.nk = damp(m.nk, drink && m.kn > .6 ? 1.75 : rest ? 1.2 : m.eat && m.sp < 1 ? .95 : run ? .28 : 0, 1.8, dt);
    if (run && m.dd < 120 && Math.random() < dt * 5) FX.dust(m.x, m.y, m.z, G.dustC(), 1, 2, .7 * m.s); if (!this.vis(m, 9)) return; const T = this.pools.strider, l = m.dd < 38 ? 0 : 1, A = clamp(m.sp / (run ? 13 : 3), 0, 1) * (run ? .62 : .34), g = m.ph, tn = .92 + (m.i % 5) * .03;
    const drop = 6.6 * (1 - Math.cos(m.kn)), by = -drop + Math.abs(Math.sin(g * 2)) * A * .5 + Math.sin(U.uTime.value * 1.3 + m.i) * .04; _l0.compose(_lp.set(m.x, m.y, m.z), _lq.setFromAxisAngle(UP, m.yaw), _ls.setScalar(m.s)).multiply(_l3.makeTranslation(0, by, 0)); T.put(l, 'body', _l0, tn);
    const lk = Math.sin(U.uTime.value * .35 + m.i * 2.1) * .3 * (1 - A); T.joint(_l1, _l0, 0, 7.6, 1.3, m.nk + Math.sin(g * 2) * A * .16 + Math.sin(U.uTime.value * .9 + m.i) * .04, lk * .35); T.put(l, 'neck', _l1, tn);
    for (let i = 0; i < 4; i++) { const x = i & 1 ? -.58 : .58, z = i < 2 ? 1.1 : -1.1, q = g + (run ? [0, .5, Math.PI, Math.PI + .5][i] : [0, Math.PI, Math.PI * 1.5, Math.PI * .5][i]), s = Math.sin(q), a = -s * A - m.kn, b = Math.max(0, Math.cos(q)) * A * 1.7 + m.kn * 2; T.joint(_l1, _l0, x, 6.75, z, a); T.put(l, 'leg', _l1, tn); T.joint(_l2, _l1, 0, -3.3, 0, b); T.put(l, 'shin', _l2, tn); }
  },
  // 뜀쥐: 두 발로 서서 두리번거리다 폴짝폴짝
  hopper(h, m, dt, d, sp, tx, tz) {
    const run = h.st === 'flee' || m.hunt > 0; m.hunt = (m.hunt || 0) - dt; if (m.j > 0) { m.vy -= 19 * dt; m.j = Math.max(0, m.j + m.vy * dt); m.x += Math.sin(m.yaw) * m.sp * dt; m.z += Math.cos(m.yaw) * m.sp * dt; if (!m.j) { this.bump({ ...m, i: -this.tk, }, .4, dt); if (m.dd < 40 && run) FX.dust(m.x, m.y, m.z, G.dustC(), 1, 1, .22); m.t = run ? .03 : rand(.05, .5); if (!run && Math.random() < .3) m.t = rand(1, 4); } }
    else if ((m.t -= dt) < 0) { if (m.hunt > 0) { tx = m.x * 2 - m.hx; tz = m.z * 2 - m.hz; } const dx = tx - m.x, dz = tz - m.z, l = Math.hypot(dx, dz); if (l > 2.5 || run) { m.yaw = Math.atan2(dx, dz) + rand(-.35, .35); m.sp = run ? d.run * rand(.85, 1.1) : rand(2, 4.5); m.vy = run ? 5.2 : rand(3, 4.4); m.j = .01; } else { m.t = rand(.8, 3); m.yaw += rand(-1, 1); m.ox += rand(-2, 2); m.oz += rand(-2, 2); m.sp = 0; } }
    const gy = H(m.x, m.z); if (gy < -.3) { m.x -= Math.sin(m.yaw) * m.sp * dt * 2; m.z -= Math.cos(m.yaw) * m.sp * dt * 2; m.yaw += Math.PI; } m.y = damp(m.y, gy, 16, dt); if (m.dd > 190 || !this.vis(m, 2)) return; const T = this.pools.hopper, l = m.dd < 26 ? 0 : 1, air = m.j > 0, sit = !air && !run ? 1 : 0; m.up = damp(m.up || 0, sit && Math.sin(U.uTime.value * .4 + m.i * 1.7) > .2 ? 1 : 0, 6, dt); const tn = .9 + (m.i % 4) * .05;
    _l0.compose(_lp.set(m.x, m.y + m.j, m.z), _lq.setFromEuler(_le.set(air ? clamp(-m.vy * .07, -.4, .4) : -m.up * .5, m.yaw, 0)), _ls.setScalar(m.s * 1.15)); T.put(l, 'body', _l0, tn); T.put(l, 'leg', T.joint(_l1, _l0, 0, .4, -.2, air ? clamp(m.vy * .16, -.8, 1) : m.up * .5), tn); T.put(l, 'tail', T.joint(_l1, _l0, 0, .42, -.38, Math.sin(U.uTime.value * 3 + m.i) * .15 + (air ? -m.vy * .08 : 0), Math.sin(U.uTime.value * 2 + m.i) * .2), tn);
  },
  // 물고기: 등지느러미를 내놓고 헤엄치다 가끔 뛰어오른다
  fish(h, m, dt, d, sp, tx, tz) {
    const run = h.st === 'flee'; if (!m.j && (m.t -= dt) < 0) { m.t = rand(1.5, 4); m.ox = rand(-d.R, d.R); m.oz = rand(-d.R, d.R); if (Math.random() < (run ? .8 : .24) && H(m.x + Math.sin(m.yaw) * 4, m.z + Math.cos(m.yaw) * 4) < -1) { m.vy = rand(5, 7.5); m.j = 1; m.sp = Math.max(m.sp, 4); this.splash(m, 5); } }
    if (m.j) { m.vy -= G9 * dt; m.y += m.vy * dt; m.x += Math.sin(m.yaw) * m.sp * dt; m.z += Math.cos(m.yaw) * m.sp * dt; if (m.y < -.35 && m.vy < 0) { m.j = 0; this.splash(m, 6); } } else { const ox = m.x, oz = m.z; this.steer(m, tx, tz, run ? d.run : d.sp, dt, 2.6, .6); if (H(m.x, m.z) > -.8) { m.x = ox; m.z = oz; m.yaw += Math.PI * dt * 3; } m.y = damp(m.y, -.26 + Math.sin(m.ph + U.uTime.value * 1.4) * .14, 5, dt); }
    if (m.dd > 170 || !this.vis(m, 2)) return; const T = this.pools.fish, l = m.dd < 24 ? 0 : 1, w = Math.sin(U.uTime.value * (4 + m.sp * 1.6) + m.ph); _l0.compose(_lp.set(m.x, m.y, m.z), _lq.setFromEuler(_le.set(m.j ? clamp(-m.vy * .16, -1.1, 1.1) : 0, m.yaw + w * .12, 0)), _ls.setScalar(m.s * 1.35)); T.put(l, 'body', _l0); _l1.copy(_l0).multiply(_l3.makeTranslation(0, 0, -.68)).multiply(_l3.makeRotationY(-w * .5)); T.put(l, 'tail', _l1);
  },
  splash(m, n) { if (m.dd > 90) return; FX.add('r', m.x, .06, m.z, 0, 0, 0, .3, .8, '#e6f1ec', { grow: 5 }); for (let i = 0; i < n; i++) FX.add('a', m.x, .1, m.z, rand(-1.4, 1.4), rand(1.5, 4), rand(-1.4, 1.4), rand(.05, .12), rand(.4, .7), '#e9f3ef', { g: 9, grow: .5, drag: .5 }); if (m.dd < 45) Snd.noise(.18, 1500, .05 * near01(m.dd, 4, 45), 0, 'bandpass', 500); },
  // 새 떼: 땅에 앉아 있다가 다가가면 한꺼번에 날아오른다
  fly(f) { f.st = 'fly'; f.t = rand(22, 40); f.up = 0; f.b.forEach(b => b.d = rand(0, .7)); const v = boing(f.x, f.z); if (v > .05) for (let i = 0; i < 7; i++) Snd.noise(.09, 1700, .1 * v, Snd.c && Snd.c.currentTime + i * .07 + rand(0, .04), 'bandpass', 700); },
  flock(f, dt, p, k) {
    const D = Math.hypot(f.x - p.x, f.z - p.z), T = this.pools.bird, nt = World.night; if (f.st === 'none' || D > 340) { const s = this.spot(p, 60, 230, y => y > .3, 140); if (!s) return; [f.x, f.z] = s; f.st = k === 2 ? 'fly' : 'sit'; f.up = 1; f.t = rand(20, 40); f.y = gY(f.x, f.z) + rand(26, 40); f.b.forEach((b, i) => { b.gx = f.x + b.o[0] * .8; b.gz = f.z + b.o[2] * .8; b.x = b.gx; b.z = b.gz; b.y = gY(b.x, b.z) + .3; b.yaw = rand(TAU); b.d = 0; }); }
    f.t -= dt; f.a += dt * .42; if (f.st === 'sit') { if (D < 16 + (P.v ? 14 : 4) && !P.dead && !Colos.on) this.fly(f); else if (f.t < 0 && nt < .6) this.fly(f); } else { f.up = Math.min(1, f.up + dt * .3); f.y = damp(f.y, gY(f.x, f.z) + 30, .6, dt); f.x += Math.sin(f.a * .13 + k) * 3 * dt; f.z += Math.cos(f.a * .13 + k) * 3 * dt; if (f.t < 0 && f.st === 'fly' && D > 40 && H(f.x, f.z) > .4) { f.st = 'land'; f.b.forEach(b => { b.gx = f.x + b.o[0] * .8; b.gz = f.z + b.o[2] * .8; }); } }
    const n = Math.round(f.n * this.q); let dn = 0; for (let i = 0; i < n; i++) {
      const b = f.b[i]; let w = 0, w0 = 0; if (f.st === 'sit') { b.yaw += Math.sin(U.uTime.value * .7 + b.p * 5) * dt * .6; if (Math.sin(U.uTime.value * 1.1 + b.p * 7) > .8) { b.x += Math.sin(b.yaw) * dt * .7; b.z += Math.cos(b.yaw) * dt * .7; } b.y = gY(b.x, b.z) + .26 + Math.max(0, Math.sin(U.uTime.value * 5 + b.p * 9)) * .05; w0 = 1.25; }
      else { let tx, ty, tz, S = 11; if (f.st === 'land') { tx = b.gx; tz = b.gz; ty = gY(tx, tz) + .28; const l = Math.hypot(tx - b.x, tz - b.z); ty += l * .4; S = clamp(l * .9 + 1, 1, 10); if (l < .7) dn++; } else { b.d -= dt; if (b.d > 0) { tx = b.x; ty = b.y; tz = b.z; } else { const a = f.a + b.p * .045, r = 24 + b.o[1] * 2; tx = f.x + Math.sin(a) * r + b.o[0]; tz = f.z + Math.cos(a) * r + b.o[2]; ty = f.y + b.o[1] + Math.sin(f.a * 3 + b.p) * 1.2; S = 13; } }
        const dx = tx - b.x, dy = ty - b.y, dz = tz - b.z, l = Math.hypot(dx, dy, dz) || 1, v = Math.min(S, l * 1.6); b.x += dx / l * v * dt; b.y += dy / l * v * dt; b.z += dz / l * v * dt; if (Math.hypot(dx, dz) > .4) b.yaw += angDiff(Math.atan2(dx, dz), b.yaw) * Math.min(1, dt * 5); const gl = f.st === 'fly' && f.up >= 1 && Math.sin(f.a * 2.2 + b.p) > .1 && dy < 1; w = gl ? .12 : Math.sin(U.uTime.value * 15 + b.p * 9) * .85; if (b.d > 0) w0 = 1.25; }
      b.dd = Math.hypot(b.x - p.x, b.z - p.z); b.i = i; if (!this.vis(b, 2)) continue; const l = b.dd < 26 ? 0 : 1; _l0.compose(_lp.set(b.x, b.y, b.z), _lq.setFromAxisAngle(UP, b.yaw), _ls.setScalar(b.s)); T.put(l, 'body', _l0); T.put(l, 'wingL', T.joint(_l1, _l0, .1, .05, 0, 0, w0 ? -w0 : w)); T.put(l, 'wingR', T.joint(_l1, _l0, -.1, .05, 0, 0, w0 ? w0 : -w));
    }
    if (f.st === 'land' && dn >= n) { f.st = 'sit'; f.t = rand(25, 60); }
  },
  sky(dt, p) { // 떠다니는 씨앗과 높이 나는 스카이레이
    const w = 1.6 + Ev.storm * 14, ns = Math.round(7 * this.q * ([4, 5, 1, 8].includes(World.bio) ? 1 : .4) * (1 - World.night * .5)), T = this.pools.seed; for (let i = 0; i < ns; i++) { const s = this.seeds[i]; s.x += w * dt + Math.sin(U.uTime.value * .5 + s.p) * dt * .6; s.z += Math.cos(U.uTime.value * .4 + s.p) * dt * .8; if (Math.abs(s.x - p.x) > 48 || Math.abs(s.z - p.z) > 48) { s.x = p.x + rand(-46, 46); s.z = p.z + rand(-46, 46); s.h = rand(1.2, 9); } s.h += Math.sin(U.uTime.value * .7 + s.p) * dt * .3; s.y = gY(s.x, s.z) + s.h; s.dd = Math.hypot(s.x - p.x, s.z - p.z); s.i = i; if (s.dd < 4.2 || !this.vis(s, 1)) continue; _l0.compose(_lp.set(s.x, s.y, s.z), _lq.setFromEuler(_le.set(Math.sin(U.uTime.value + s.p) * .25, s.p + U.uTime.value * .3, .2)), _ls.setScalar(s.s * 1.1 * sstep(4, 10, s.dd))); T.put(s.dd < 14 ? 0 : 1, 'body', _l0); }
    const nr = [5, 7, 6].includes(World.bio) || World.night > .5 ? 5 : 2, Y = this.pools.ray; for (let i = 0; i < nr; i++) { const r = this.rays[i]; r.dd = Math.hypot(r.x - p.x, r.z - p.z); if (r.dd > 380) { const a = rand(TAU), q = rand(170, 340); r.x = p.x + Math.sin(a) * q; r.z = p.z + Math.cos(a) * q; r.yaw = a + Math.PI + rand(-.8, .8); r.h = rand(38, 70); r.y = gY(r.x, r.z) + r.h; } r.yaw += Math.sin(U.uTime.value * .1 + r.p) * dt * .1; r.x += Math.sin(r.yaw) * 7 * dt; r.z += Math.cos(r.yaw) * 7 * dt; r.y = damp(r.y, gY(r.x, r.z) + r.h + Math.sin(U.uTime.value * .4 + r.p) * 4, .5, dt); r.i = i; if (!this.vis(r, 8)) continue; const w_ = Math.sin(U.uTime.value * 1.5 + r.p) * .34, l = r.dd < 70 ? 0 : 1; _l0.compose(_lp.set(r.x, r.y, r.z), _lq.setFromEuler(_le.set(0, r.yaw, Math.sin(U.uTime.value * .3 + r.p) * .15)), _ls.setScalar(r.s * 1.5)); Y.put(l, 'body', _l0); for (const [s, q] of [['wingL', w_], ['wingR', -w_]]) { const v = PIV['ray.' + s]; Y.put(l, s, Y.joint(_l1, _l0, v[0], v[1], v[2], 0, q)); } }
  },
  update(dt, p) {
    this.tk++; this.n = 0; if (this.tk % 60 === 1) this.q = R.scale < .8 ? .6 : 1; const e = R.cam.matrixWorld.elements, l = Math.hypot(e[8], e[10]) || 1; this.fx = -e[8] / l; this.fz = -e[10] / l; this.cx = e[12]; this.cz = e[14]; this.tan = (R.tanH || 1.4) * (l < .75 ? 3 : 1);
    for (const s of G.shots) if (!s.sc && !s.en) { s.sc = 1; this.scare(s.p.x, s.p.z, 26); }
    for (const k in this.pools) this.pools[k].begin(); if (!G.hush) { for (const h of this.herds) this.herd(h, dt, p); this.flocks.forEach((f, i) => this.flock(f, dt, p, i)); this.sky(dt, p); } for (const k in this.pools) this.pools[k].end();
    this.cols.length = 0; Colos.update(dt, p); Mach.update(dt, p); if (G.state === 'play') Ev.update(dt, p);
  },
  // 사냥감 찾기: 몬스터 근처의 뜀쥐
  prey(x, z, r) { let b = null; for (const h of this.herds) if (h.k === 'hopper' && !h.off) for (const m of h.a) { const d = Math.hypot(m.x - x, m.z - z); if (d < r) { r = d; b = m; b.h = h; } } return b; },
  eat(m) { const a = m.h.a, i = a.indexOf(m); if (i < 0) return; a.splice(i, 1); FX.dust(m.x, m.y + .4, m.z, '#fbf0dc', 8, 2.5, .3); this.flee(m.h, m.x, m.z); },
  cand() { return Colos.cand() || Ev.cand() || Mach.cand(); }
};

// ══ 거대 스트라이더: 지도를 천천히 한 바퀴 돈다. 발치에서 등에 오를 수 있다 ══
const Colos = {
  S: 8, u: .62, on: 0, sp: 3.4, ph: 0, legs: [], N: [58, 122],
  init(sc) {
    this.cv = new THREE.CatmullRomCurve3([[316, 804], [669, 678], [773, 485], [873, 74], [789, -458], [419, -853], [-100, -914], [-138, -901], [-957, -148], [-1002, -19], [-909, 295], [-523, 626]].filter((p, i) => i !== 7).map(p => new V3(p[0], 0, p[1])), true); this.cv.arcLengthDivisions = 600; this.L = this.cv.getLength();
    const g = this.g = new THREE.Group(); g.scale.setScalar(this.S); g.rotation.order = 'YXZ'; sc.add(g); const mk = (n, x, y, z, par = g) => { const a = mesh(GEO['colos.' + n], MAT.far), b = mesh(GEO['colos.' + n + '@1'], MAT.far, false), o = new THREE.Group(); o.add(a, b); o.hi = a; o.lo = b; o.position.set(x, y, z); par.add(o); (this.all ||= []).push(o); return o; }; const pv = n => PIV['colos.' + n];
    this.body = mk('body', 0, 0, 0); mk('moss', 0, 0, 0); this.neck = mk('neck', ...pv('neck')); this.tail = mk('tail', ...pv('tail')); this.legs = [[1, 1.5, 0], [-1, 1.5, .5], [1, -1.5, .75], [-1, -1.5, .25]].map(([x, z, o]) => { const t = mk('leg', x, 3.75, z), s = mk('shin', 0, -1.95, 0, t); return { x, z, o, t, s, f: null, sw: 0 }; });
    // 등판 높이표: 몸통 삼각형을 위에서 내려다보며 가장 높은 곳을 적는다
    const [W, D] = this.N, h = this.h = new Float32Array(W * D).fill(-9), q = GEO['colos.body'], P_ = q.attributes.position.array, I_ = q.index.array; for (let i = 0; i < I_.length; i += 3) { const a = I_[i] * 3, b = I_[i + 1] * 3, c = I_[i + 2] * 3, X = [P_[a], P_[b], P_[c]], Z = [P_[a + 2], P_[b + 2], P_[c + 2]], Y = [P_[a + 1], P_[b + 1], P_[c + 1]]; if (Math.max(...Y) < 4) continue; const i0 = Math.max(0, Math.floor((Math.min(...X) + 1.45) * 20)), i1 = Math.min(W - 1, Math.ceil((Math.max(...X) + 1.45) * 20)), j0 = Math.max(0, Math.floor((Math.min(...Z) + 3.05) * 20)), j1 = Math.min(D - 1, Math.ceil((Math.max(...Z) + 3.05) * 20)), dt = (Z[1] - Z[2]) * (X[0] - X[2]) + (X[2] - X[1]) * (Z[0] - Z[2]); if (Math.abs(dt) < 1e-9) continue; for (let j = j0; j <= j1; j++) for (let k = i0; k <= i1; k++) { const x = k / 20 - 1.45, z = j / 20 - 3.05, u = ((Z[1] - Z[2]) * (x - X[2]) + (X[2] - X[1]) * (z - Z[2])) / dt, v = ((Z[2] - Z[0]) * (x - X[2]) + (X[0] - X[2]) * (z - Z[2])) / dt; if (u < -.05 || v < -.05 || u + v > 1.05) continue; const y = u * Y[0] + v * Y[1] + (1 - u - v) * Y[2], o = j * W + k; if (y > h[o]) h[o] = y; } }
    this.pos(); this.y = 0; g.position.y = 0; this.set(1);
  },
  pos() { const u = this.u % 1, a = this.cv.getPointAt(u), t = this.cv.getTangentAt(u); this.x = a.x; this.z = a.z; this.yaw = Math.atan2(t.x, t.z); },
  hip(l, x, z, yaw, o) { const s = Math.sin(yaw), c = Math.cos(yaw), X = l.x * this.S, Z = l.z * this.S; return o.set(x + X * c + Z * s, 0, z - X * s + Z * c); },
  set(first) { // 발 디딤: 한 발씩 들어 앞으로 옮기고, 무릎은 두 마디 역운동학으로 맞춘다
    const T = 5.6, SW = .24, S = this.S; let my = 0; for (const l of this.legs) {
      const t = (this.ph / T + l.o) % 1; if (!l.f || first) { this.hip(l, this.x, this.z, this.yaw, l.f = new V3()); l.f.y = H(l.f.x, l.f.z); l.a = l.f.clone(); l.b = l.f.clone(); }
      if (t < SW) { if (!l.sw) { l.sw = 1; l.a.copy(l.f); const u = (this.u + this.sp * T * (SW + (1 - SW) * .5) / this.L) % 1, p = this.cv.getPointAt(u), g = this.cv.getTangentAt(u); this.hip(l, p.x, p.z, Math.atan2(g.x, g.z), l.b); l.b.y = Math.max(H(l.b.x, l.b.z), -3); } const k = t / SW, e = k * k * (3 - 2 * k); l.f.lerpVectors(l.a, l.b, e); l.f.y += Math.sin(k * Math.PI) * 5; }
      else if (l.sw) { l.sw = 0; l.f.copy(l.b); this.stomp(l.f); } my += (l.sw ? lerp(l.a.y, l.b.y, t / SW) : l.f.y) / 4;
    }
    const g = this.g; this.y = first ? my : damp(this.y, my, 1.2, this.dt); g.position.set(this.x, this.y - 1.9 + Math.sin(this.ph / T * TAU * 2) * .22, this.z); g.rotation.y = this.yaw; const s = Math.sin(this.yaw), c = Math.cos(this.yaw), L1 = 1.95, L2 = 1.93;
    for (const l of this.legs) { const dx = l.f.x - this.x, dz = l.f.z - this.z, x = (dx * c - dz * s) / S - l.x, z = (dx * s + dz * c) / S - l.z, y = (l.f.y - g.position.y) / S - 3.75, d = clamp(Math.hypot(y, z), .5, L1 + L2 - .01), th = Math.atan2(-z, -y), A = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)), B = Math.acos(clamp((L2 * L2 + d * d - L1 * L1) / (2 * L2 * d), -1, 1)); l.t.rotation.set(th - A, 0, clamp(x / Math.max(1, -y), -.25, .25)); l.s.rotation.x = A + B; }
  },
  stomp(f) { const d = Math.hypot(f.x - P.pos.x, f.z - P.pos.z), v = this.on ? .35 : near01(d, 10, 170); if (IN || G.state !== 'play') return; if (v > 0) { Snd.noise(1.1, 130, .55 * v, 0, 'lowpass', 40); Snd.tone(48, .7, 'sine', .3 * v, 0, .5); } if (!this.on) G.shake = Math.max(G.shake, .42 * near01(d, 6, 75)); if (d < 260) for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; FX.add('a', f.x + Math.sin(a) * 3.5, f.y + .5, f.z + Math.cos(a) * 3.5, Math.sin(a) * 6, rand(.5, 2.5), Math.cos(a) * 6, rand(.7, 1.3), rand(1, 1.7), G.dustC(), { grow: 2.2 }); } if (d < 6 && !P.v && !this.on) { const a = Math.atan2(P.pos.x - f.x, P.pos.z - f.z); P.vel.x += Math.sin(a) * 9; P.vel.z += Math.cos(a) * 9; } if (d < 200) Fauna.scare(f.x, f.z, 12); },
  loc(x, z) { const s = Math.sin(this.yaw), c = Math.cos(this.yaw), dx = x - this.x, dz = z - this.z; return [(dx * c - dz * s) / this.S, (dx * s + dz * c) / this.S]; },
  wor(x, z, o) { const s = Math.sin(this.yaw), c = Math.cos(this.yaw), X = x * this.S, Z = z * this.S; return o.set(this.x + X * c + Z * s, this.g.position.y + this.at(x, z) * this.S, this.z - X * s + Z * c); },
  at(x, z) { const [W, D] = this.N, u = (x + 1.45) * 20, v = (z + 3.05) * 20, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= W - 1 || j >= D - 1) return -9; const a = u - i, b = v - j, h = this.h, o = j * W + i, q = [h[o], h[o + 1], h[o + W], h[o + W + 1]]; if (Math.min(...q) < 0) return Math.max(...q) > 0 && Math.max(...q) || -9; return (q[0] * (1 - a) + q[1] * a) * (1 - b) + (q[2] * (1 - a) + q[3] * a) * b; },
  // 걷기 쪽에서 부르는 바닥 높이. 등보다 아래에 있으면 상관없다
  top() { if (IN || !this.g || P.pos.y < this.g.position.y + 32) return -1e9; const [x, z] = this.loc(P.pos.x, P.pos.z), h = this.at(x, z); return h < 0 ? -1e9 : this.g.position.y + h * this.S; },
  OB: [[-.55, 1.3], [.62, .95], [-.75, -.9], [.55, -1.55], [-.15, -2.1], [.85, -.35]],
  carry() { // 등에 서 있으면 함께 움직인다
    if (IN) { this.on = 0; return; } const t = this.top(); this.on = t > -1e8 && P.pos.y < t + 6 ? 1 : 0; if (!this.on || !this.dl) return; const [dx, dy, dz, da, ox, oz] = this.dl, x = P.pos.x - ox, z = P.pos.z - oz, s = Math.sin(da), c = Math.cos(da); P.pos.x = ox + dx + x * c + z * s; P.pos.z = oz + dz - x * s + z * c; P.pos.y += dy; P.yaw += da; cam.yaw += da; if (cam.p) cam.p.y += dy;
    const [u, v] = this.loc(P.pos.x, P.pos.z), ps = (a, b, r) => { const d = Math.hypot(u - a, v - b); if (d < r && d > 1e-4) { this.wor(a + (u - a) / d * r, b + (v - b) / d * r, _lp); P.pos.x = _lp.x; P.pos.z = _lp.z; } }; if (P.pos.y < t + 3) { for (const [a, b] of this.OB) ps(a, b, .1); ps(.1, .1, .33); }
  },
  update(dt, p) {
    if (G.hush) { this.dl = null; for (const o of this.all) { o.hi.visible = Math.hypot(this.x - p.x, this.z - p.z) < 110; o.lo.visible = !o.hi.visible; } return; } this.dt = dt; const ox = this.x, oz = this.z, oy = this.g.position.y, oa = this.yaw; this.ph += dt; this.u = (this.u + this.sp * dt / this.L) % 1; this.pos(); this.set(); this.dl = [this.x - ox, this.g.position.y - oy, this.z - oz, angDiff(this.yaw, oa), ox, oz];
    const t = U.uTime.value; this.neck.rotation.set(.06 + Math.sin(t * .5) * .05, Math.sin(t * .17) * .16, 0); this.tail.rotation.set(Math.sin(t * .6) * .08, 0, Math.sin(t * .8) * .14); const d = Math.hypot(this.x - p.x, this.z - p.z), n = d < 110; for (const o of this.all) { o.hi.visible = n; o.lo.visible = !n; }
    if (d < 130) for (const l of this.legs) Fauna.cols.push({ x: l.f.x, z: l.f.z, r: 2.9, y: l.f.y + 9 });
    if (d < 230 && !this.seen && G.state === 'play' && !IN) { this.seen = 1; G.say('RATTY-11', '저, 저기 걸어 다니는 산이 있어요! 초대형 스트라이더예요. 발치까지 가면 등에 올라탈 수 있을지도 몰라요.'); }
    if (this.on && P.hp < 100) P.hp = Math.min(100, P.hp + dt * 12);
  },
  cand() { if (P.v || this.on || P.pos.y > this.g.position.y + 20) return null; let b = null, bd = 9.5; for (const l of this.legs) { const d = Math.hypot(l.f.x - P.pos.x, l.f.z - P.pos.z); if (d < bd) { bd = d; b = l; } } return b && [new V3(b.f.x, b.f.y + 4, b.f.z), '등에 오르기', () => this.board(), '거대 스트라이더']; },
  board() { if (G.tr) return; Snd.jump(); G.tr = { t: 0, fn: () => { this.wor(-.2, .75, P.pos); P.pos.y += .3; P.vel.set(0, 0, 0); P.yaw = cam.yaw = this.yaw; cam.pitch = -.12; cam.init = false; this.on = 1; Rt.p.copy(P.pos).y += 2; toast('가장자리에서 뛰어내리면 내려갈 수 있습니다', 4); if (!this.rode) { this.rode = 1; G.say('RATTY-11', '우와, 등에 숲이 있어요! 사람이 지은 관측소도 있네요. 여기 있으면 상처도 빨리 나아요.'); } } }; }
};

// ══ 새 몬스터 3종 ══
Object.assign(EDEF, { pip: { name: '꼬물이', hp: 24, r: .75, h: .7, sp: 12.5, dmg: 4, sc: [.8, 1.05] }, shell: { name: '바위등', hp: 210, r: 2, h: 1.5, sp: 5.5, dmg: 18, sc: [.95, 1.15] }, lurk: { name: '모래입', hp: 170, r: 1.35, h: 2, sp: 0, dmg: 20, sc: [.95, 1.15] } }); SMALL.pip = 1;
// ══ 지역마다 다른 몬스터: 아홉 지역에 두 종씩, 겹치지 않는다 ══
// base 의 움직임을 쓰되 모양과 버릇이 다르다. REG 의 앞쪽이 흔한 녀석
const REG = [['pip', 'crab'], ['blob', 'worm'], ['tow', 'hound'], ['cliff', 'shell'], ['mush', 'stalker'], ['jelly', 'ray'], ['wolf', 'golem'], ['bolt', 'drone'], ['hcrab', 'lurk']];
[[0, 0, 1, 1], [0, 0, 1], [0, 1, 0], [0, 0, 1], [0, 1, 1], [0, 1, 1], [0, 0, 1], [0, 0, 1], [0, 0, 1]].forEach((m, i) => BIOMES[i].mob = m.map(n => REG[i][n]));
Object.entries({
  hcrab: { base: 'crab', name: '집게집', hp: 72, sp: 6, dmg: 10, sc: [.95, 1.2], kin: 'home', col: '#c4705a' }, tow: { base: 'crab', name: '견인게', hp: 60, sp: 7.5, dmg: 8, sc: [.95, 1.15], kin: 'burst', col: '#d9772f' },
  mush: { base: 'blob', name: '포자갓', hp: 58, sp: 6, sc: [.75, 1.2], puff: '#d8d08a', col: '#c4553f' }, jelly: { base: 'blob', name: '물초롱', hp: 55, sp: 5.5, g: .4, sc: [.75, 1.2], puff: '#a5e2ee', col: '#7fb8c4' },
  hound: { base: 'stalker', name: '폐차견', hp: 80, sp: 17, dmg: 13, kin: 'bark', col: '#a86a50' }, wolf: { base: 'stalker', name: '눈갈기', hp: 85, sp: 14, dmg: 13, kin: 'howl', col: '#dff1f8' },
  cliff: { base: 'ray', name: '돌날개', hp: 58, sp: 14, dmg: 15, sc: [.95, 1.35], dive: 1, orb: 20, col: '#a8654e' }, drone: { base: 'ray', name: '감시매', hp: 50, sp: 15, dmg: 9, sc: [.95, 1.2], orb: 14, fl: .09, col: '#d9d4c8' },
  bolt: { base: 'pip', name: '볼트벼룩', hp: 26, sp: 13.5, dmg: 4, sc: [.85, 1.1], col: '#f5bd41' }
}).forEach(([n, o]) => EDEF[n] = { ...EDEF[o.base], ...o });
const Kin = {
  // 어디서 부르든 그 지역에 사는 녀석으로 바꾼다. 투기장, 현상 수배, 상대가 보낸 몬스터는 그대로
  fit(k, x, z, o) {
    if (EDEF[k].base || ['boss', 'node', 'nest', 'mule'].includes(k) || ['net', 'arena', 'big', 'guard'].includes(o.tag)) return k; const [a, b] = REG[IN ? bioAt(IN.f.t.x, IN.f.t.z) : bioAt(x, z)]; if (k === a || k === b) return k;
    if (IN) return a === 'cliff' ? 'shell' : k === 'stalker' && ['hound', 'crab'].includes(b) ? b : a; if (k === 'ray' && b === 'drone') return b; return ['shell', 'golem', 'worm', 'stalker', 'lurk'].includes(k) && !(o.tag && b === 'lurk') ? b : a;
  },
  // 대신 나온 녀석은 원래 녀석만큼만 세다
  even: (d, q) => ({ ...d, hp: q.hp, dmg: Math.min(d.dmg, q.dmg * 1.3), shr: clamp(Math.sqrt(q.hp / d.hp), .5, 1) }),
  puff(e, dist) { const c = e.d.puff, r = 3 * e.s; if (dist > 70) return; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; FX.add('a', e.pos.x + Math.sin(a) * .8, e.pos.y + .4, e.pos.z + Math.cos(a) * .8, Math.sin(a) * 4, rand(.4, 1.6), Math.cos(a) * 4, rand(.12, .28) * e.s, rand(.5, .9), c, { grow: 1.4, drag: 2.4 }); } if (e.aggro > 0 && dist < r + (P.v ? P.v.d.r : 0) && Math.abs(P.pos.y - e.pos.y) < 2.5 && !(e.tc > 0)) { e.tc = 1; hurtP(e.d.dmg * .5, e.pos, e); } if (dist < 30) Snd.noise(.14, 900, .07); },
  burst(e, dt, on, dist) { if (e.bq > 0 && (e.bt -= dt) < 0) { e.bq--; e.bt = .13; eshot(e.c, 32, e.d.dmg * .55, '#e0705c', .16); Snd.shot('blast'); } if (on && e.cd < 0 && dist < 48) { e.cd = rand(2, 3); e.bq = 3; e.bt = 0; } },
  // 다치면 집 속에 숨어 총알을 튕겨 낸다. 강펀치에는 깨진다
  home(e, dt, on, dist) {
    e.hr = (e.hr || 0) - dt; if (e.hd > 0) { e.hd -= dt; if (e.hd <= 0 || !(e.gd > 0)) { e.hd = 0; e.gd = 0; } return; } if (e.fl > .5 && e.hp < e.max * .6 && e.hr < 0) { e.hd = 1.5; e.hr = 6; e.gd = 1; Snd.tone(300, .12, 'triangle', .08, 0, .5); return; }
    if (on && e.cd < 0 && dist < 44) { e.cd = rand(2, 3); const s = eshot(e.c, 21, e.d.dmg, '#d9a45c', .34, 2.6), t = e.c.distanceTo(P.pos) / 21; s.g = 9; s.v.y += 4.5 * t; Snd.tone(170, .2, 'triangle', .1, 0, 1.6); }
  },
  bark() { }, // 뛰어내린 자리에서 얼음 조각이 튄다
  howl(e, dist) { if (dist > 40 || Net.pup) return; for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + e.yaw; G.shots.push(mkShot(_lp.set(e.pos.x, e.pos.y + .9, e.pos.z), new V3(Math.sin(a) * 15, .6, Math.cos(a) * 15), { en: 1, dmg: e.d.dmg * .4, col: '#cfe0ea', r: .16, life: .7 })); } FX.spark(e.c, 10, '#dff1f8', 8); },
  // 높이 돌다가 내리꽂는다. 겨눈 자리는 움직이지 않으므로 비키면 피할 수 있다
  dive(e, dt, on, dist, touch) {
    if (e.net) return e.st === 'dash'; if (e.st === 'dash') { e.dt -= dt; _to.set(e.tx - e.pos.x, e.ty - e.pos.y, e.tz - e.pos.z); touch(1.7 * e.s); if (e.dt < 0 || _to.length() < 2.2 || e.pos.y < fY(e.pos.x, e.pos.z) + 1) { e.st = 'idle'; e.cd = rand(2.6, 4.2); } return true; }
    if (on && e.cd < 0 && dist < 42 && !e.fz) { e.st = 'dash'; e.dt = 1.7; const v = P.v ? P.v.vel : P.vel; e.tx = P.pos.x + v.x * .5; e.ty = P.pos.y + 1; e.tz = P.pos.z + v.z * .5; Snd.tone(1250, .5, 'sawtooth', .05 * near01(dist, 5, 60), 0, .45); }
  }
};
const Mob = {
  make: {
    pip(e) { e.jp = 0; }, shell(e) { e.sh = 190; e.st = 'walk'; e.yaw = rand(TAU); }, lurk(e) { const g = e.g; reparent(g, 'jawU', 'neck'); reparent(g, 'jawD', 'neck'); e.st = 'hide'; e.up = 0; g.p.neck.position.y = -4.6; g.p.neck.visible = false; }
  },
  hidden: e => e.k === 'lurk' && e.st === 'hide',
  idle(e, dt, sp) { // 자기 영역 안을 돌아다닌다
    e.hx ??= e.pos.x; e.hz ??= e.pos.z; if (Math.hypot(e.pos.x - e.hx, e.pos.z - e.hz) > 28) faceE(e, dt, e.hx, e.hz, 1.5); else e.yaw += Math.sin(e.t * .5 + e.hx) * dt * .8; e.vel.x = damp(e.vel.x, Math.sin(e.yaw) * sp, 4, dt); e.vel.z = damp(e.vel.z, Math.cos(e.yaw) * sp, 4, dt);
  },
  // 플레이어가 멀면 뜀쥐를 쫓는다. 잡으면 떼에서 한 마리가 사라진다
  hunt(e, dt, sp) {
    if (IN || e.tag) return false; if ((e.pt_ = (e.pt_ || 0) - dt) < 0) { e.pt_ = .5; e.prey = e.full > 0 ? null : Fauna.prey(e.pos.x, e.pos.z, 38); } e.full = (e.full || 0) - dt; const m = e.prey; if (!m || !m.h.a.includes(m)) return false; const d = Math.hypot(m.x - e.pos.x, m.z - e.pos.z); if (d > 50) { e.prey = null; return false; } m.hunt = 1.2; m.hx = e.pos.x; m.hz = e.pos.z; faceE(e, dt, m.x, m.z, 6); e.vel.x = damp(e.vel.x, Math.sin(e.yaw) * sp, 5, dt); e.vel.z = damp(e.vel.z, Math.cos(e.yaw) * sp, 5, dt); if (d < 1.3 + e.d.r) { Fauna.eat(m); e.prey = null; e.full = 25; } return true;
  },
  pip(e, dt, on, dist, ux, uz, touch) {
    const gy = fY(e.pos.x, e.pos.z), p = e.g.p, air = e.pos.y > gy + .03; if (!air) { e.pos.y = damp(e.pos.y, gy, 18, dt); e.vel.y = 0; } else e.vel.y -= 16 * dt;
    if (!air) { if (on && !e.run_) { const a = Math.atan2(ux, uz) + Math.sin(e.t * 1.7 + e.s * 40) * (dist > 7 ? .75 : .15); e.yaw += clamp(angDiff(a, e.yaw) * 8, -9, 9) * dt; const k = dist < 7 && e.cd > 0 ? -.35 : 1; e.vel.x = damp(e.vel.x, Math.sin(e.yaw) * e.d.sp * k, 7, dt); e.vel.z = damp(e.vel.z, Math.cos(e.yaw) * e.d.sp * k, 7, dt); if (e.cd < 0 && dist < 5.5 + (P.v ? P.v.d.r : 0)) { e.cd = rand(1.1, 2); e.yaw = Math.atan2(ux, uz); e.vel.set(ux * 12, 5.4, uz * 12); e.pos.y = gy + .06; if (dist < 40) Snd.tone(rand(620, 900), .12, 'square', .03, 0, 1.6); } }
      else if (e.run_ > 0) { e.run_ -= dt; faceE(e, dt, e.pos.x - ux, e.pos.z - uz, 8); e.vel.x = Math.sin(e.yaw) * 14; e.vel.z = Math.cos(e.yaw) * 14; } else { e.run_ = 0; if (!this.hunt(e, dt, 12.5)) this.idle(e, dt, Math.sin(e.t * .8) > 0 ? 3 : .2); } }
    e.pos.addScaledVector(e.vel, dt); if (e.pos.y < gy) e.pos.y = gy; if ((e.n_ = (e.n_ || 0) + 1) % 2) World.collide(e.pos, .6); const sp = Math.hypot(e.vel.x, e.vel.z), a = e.t * 22, k = clamp(sp / 9, 0, 1); p.legL.rotation.x = air ? -.9 : Math.sin(a) * k; p.legR.rotation.x = air ? .9 : -Math.sin(a) * k; p.body.rotation.z = Math.sin(a) * .13 * k; p.body.rotation.x = air ? -.3 : k * .16; p.body.position.y = Math.abs(Math.cos(a)) * .1 * k; touch(1.05);
    // 무리가 다 쓰러지고 혼자 남으면 도망친다
    if (on && e.fl > .5 && !e.run_ && !e.tag && !E.some(o => o !== e && o.k === 'pip' && o.hp > 0 && o.pos.distanceTo(e.pos) < 40) && !IN) e.run_ = 3.5;
  },
  shell(e, dt, on, dist, ux, uz, touch) {
    const p = e.g.p, gy = fY(e.pos.x, e.pos.z), front = Math.cos(angDiff(Math.atan2(ux, uz), e.yaw)) > .25; e.stT = (e.stT || 0) - dt; let mv = 0; const W = v => { e.vel.x = damp(e.vel.x, Math.sin(e.yaw) * v, 5, dt); e.vel.z = damp(e.vel.z, Math.cos(e.yaw) * v, 5, dt); mv = Math.abs(v) / 6; };
    if (e.stT > 0) { W(0); if (Math.random() < dt * 8) { const a = rand(TAU); FX.add('b', e.pos.x + Math.sin(a) * 1.4, e.pos.y + 3 * e.s, e.pos.z + Math.cos(a) * 1.4, 0, .5, 0, .12, .5, '#ffe2ae', { grow: .3 }); } }
    else if (e.st === 'wind') { W(-1.5); faceE(e, dt, P.pos.x, P.pos.z, 3); FX.dust(e.pos.x, e.pos.y, e.pos.z, G.dustC(), Math.random() < dt * 20 ? 1 : 0, 2, .4); if (e.cd < 0) { e.st = 'dash'; e.cd = 1.15; Snd.noise(.6, 300, .3); } }
    else if (e.st === 'dash') { e.vel.x = Math.sin(e.yaw) * 19; e.vel.z = Math.cos(e.yaw) * 19; mv = 2; if (Math.random() < dt * 30) FX.dust(e.pos.x, e.pos.y, e.pos.z, G.dustC(), 1, 2, .5); if (e.cd < 0) { e.st = 'rec'; e.cd = 1.7; } }
    else if (e.st === 'rec') { W(0); if (e.cd < 0) { e.st = 'walk'; e.cd = rand(1.8, 3.2); } }
    else if (on) { faceE(e, dt, P.pos.x, P.pos.z, e.sh > 0 ? 1.7 : 3); W(dist > 7 ? e.d.sp * (e.sh > 0 ? 1 : 1.6) : 1); if (e.cd < 0 && dist < 21 && front) { e.st = 'wind'; e.cd = .75; Snd.tone(110, .6, 'sawtooth', .1, 0, 1.8); } }
    else { this.idle(e, dt, 1.4); mv = .25; }
    e.pos.x += e.vel.x * dt; e.pos.z += e.vel.z * dt; const hit = World.collide(e.pos, 1.3); if (hit > .1 && e.st === 'dash') { World.smash(e.pos.x + Math.sin(e.yaw) * 1.5, e.pos.z + Math.cos(e.yaw) * 1.5, 1.2); e.st = 'rec'; e.cd = 1; e.stT = 2.2; G.shake = Math.max(G.shake, .3 * near01(dist, 5, 40)); Snd.boom(.4 * near01(dist, 5, 60)); } e.pos.y = damp(e.pos.y, gy, 14, dt);
    e.gd = e.sh > 0 && front && !(e.stT > 0) ? .1 : 0; const a = e.t * (5 + mv * 5), q = Math.min(1, mv); for (const [n, o] of [['legFL', 0], ['legBR', .4], ['legFR', Math.PI], ['legBL', Math.PI + .4]]) p[n].rotation.x = Math.sin(a + o) * .5 * q; p.body.position.y = Math.abs(Math.sin(a)) * .08 * q - (e.stT > 0 ? .25 : 0); p.body.rotation.x = damp(p.body.rotation.x, e.st === 'wind' ? -.16 : e.st === 'dash' ? .12 : 0, 8, dt); if (p.shield && e.sh > 0) { p.shield.rotation.x = damp(p.shield.rotation.x, e.st === 'dash' ? .25 : e.st === 'rec' ? -.35 : 0, 8, dt); p.shield.position.z = p.shield.rest.z + (e.st === 'wind' ? -.3 : 0); } touch(e.st === 'dash' ? 3 : 2.4, e.st === 'dash' ? 1 : .4);
  },
  // 방패가 총알을 받아 낸다. 오래 맞거나 강펀치를 맞으면 떨어져 나간다
  block(e, dmg, at) { if (e.net) return Net.block(e, dmg, at); if (!(e.sh > 0)) return; e.sh -= dmg; if (at) FX.spark(at, 6, '#cfe6f2', 9); Snd.tone(1150, .09, 'triangle', .07, 0, .7); if (e.sh <= 0) this.crack(e); else if (!G.shT) { G.shT = 1; G.say('RATTY-11', '방패가 다 막아 내요! 뒤로 돌아가거나, 돌진한 다음 등을 보일 때 쏴요.'); } },
  crack(e) { const s = e.g.p.shield; e.sh = 0; e.gd = 0; e.stT = 2.6; e.st = 'rec'; e.cd = 2.6; if (!s) return; s.getWorldPosition(_lp); FX.star(_lp, 3.4, '#bfe5f2'); FX.spark(_lp, 16, '#cfe6f2', 11); Snd.punch(1); s.getWorldQuaternion(_lq); s.getWorldScale(_ls); G.scene.add(s); s.position.copy(_lp); s.quaternion.copy(_lq); s.scale.copy(_ls); s.material = MAT.std; e.g.p.shield = null; Ev.junk.push({ m: s, v: new V3(Math.sin(e.yaw) * 7 + rand(-3, 3), 9, Math.cos(e.yaw) * 7 + rand(-3, 3)), t: 0 }); },
  push(e, fx, fz, kb, kind) { if (e.k === 'shell') { e.vel.x += fx * kb * .5; e.vel.z += fz * kb * .5; if (kind && !(e.sh > 0)) e.stT = Math.max(e.stT || 0, .55 + kind * .5); } else if (e.k === 'lurk') { e.fx = (e.fx || 0) + (kind + 1) * .35; if (kind === 2 && e.st === 'up') e.cd = Math.max(e.cd, 1.6); } },
  lurk(e, dt, on, dist, ux, uz) {
    const p = e.g.p, n = p.neck, gy = gY(e.pos.x, e.pos.z), R_ = P.v ? P.v.d.r : .5, S = e.s, reach = dist - R_; e.pos.y = gy; e.fx = Math.max(0, (e.fx || 0) - dt * 2); let U_ = 0, jaw = .12, nd = 0; const prey = !on && !e.tag ? Fauna.prey(e.pos.x, e.pos.z, 3.4) : null;
    if (e.st === 'hide') { if (e.moving > 0) { e.moving -= dt; if (e.moving <= 0) { const a = Math.atan2(P.pos.x - e.pos.x, P.pos.z - e.pos.z) + rand(-.7, .7), r = clamp(dist - rand(3, 9), 0, 22), x = e.pos.x + Math.sin(a) * r, z = e.pos.z + Math.cos(a) * r; if (on && !IN && H(x, z) > .2) { e.pos.set(x, gY(x, z), z); World.collide(e.pos, 1.2); FX.dust(e.pos.x, gy, e.pos.z, G.dustC(), 6, 2, .4); } e.cd = .6; } } else if (e.cd < 0 && (prey || e.fl > .3 || on && reach < 6.5 + (P.v ? P.v.sp * .18 : 0) && P.pos.y < gy + 7)) { e.st = 'warn'; e.cd = .5; e.yaw = Math.atan2(ux, uz); Snd.noise(.55, 140, .4 * near01(dist, 5, 60)); } }
    else if (e.st === 'warn') { FX.dust(e.pos.x, gy, e.pos.z, G.dustC(), 2, 3.5, .5); if (dist < 25) G.shake = Math.max(G.shake, .08); if (e.cd < 0) { e.st = 'up'; e.cd = rand(4, 6); e.bt = .1; FX.dust(e.pos.x, gy, e.pos.z, G.dustC(), 16, 7, .7); Snd.boom(.5 * near01(dist, 5, 70)); Snd.tone(130, .5, 'sawtooth', .12 * near01(dist, 5, 60), 0, .5); if (prey) Fauna.eat(prey); } }
    else if (e.st === 'up') { U_ = 1; faceE(e, dt, P.pos.x, P.pos.z, e.bt > 0 && e.bt < .35 ? .5 : 4); e.bt -= dt; jaw = .3 + Math.sin(e.t * 5) * .1; const lun = e.bt < .35 && e.bt > 0; if (lun) { nd = .95; jaw = .75; } if (e.bt < 0) { if (e.go) { e.go = 0; nd = 1; jaw = 0; if (reach < 3.8 * S && P.pos.y < gy + 4.5) hurtP(e.d.dmg, e.pos, e); Snd.tone(320, .1, 'square', .09 * near01(dist, 5, 50), 0, .4); e.bt = rand(1, 1.7); } else if (reach < 4.4 * S) { e.bt = .34; e.go = 1; } else if (on && dist < 38) { e.bt = rand(1.1, 1.8); _lp.set(e.pos.x + Math.sin(e.yaw) * 1.6 * S, gy + 2.6 * S, e.pos.z + Math.cos(e.yaw) * 1.6 * S); for (let k = -1; k <= 1; k++) { const s = eshot(_lp, 21, e.d.dmg * .45, '#e0b06a', .22); s.v.applyAxisAngle(UP, k * .16); } Snd.shot('blast'); } else e.bt = .5; } if (e.cd < 0 && !e.go) { e.st = 'hide'; e.moving = rand(1.4, 2.4); FX.dust(e.pos.x, gy, e.pos.z, G.dustC(), 10, 4, .5); } }
    e.up = damp(e.up, U_, U_ ? 13 : 6, dt); n.visible = e.up > .02; n.position.y = lerp(-4.6, 0, e.up); e.nd = damp(e.nd || 0, nd, 16, dt); n.rotation.set(e.nd + Math.sin(e.t * 1.6) * .06 - e.fx * .3, 0, Math.sin(e.t * 1.1) * .09); p.jawU.rotation.x = damp(p.jawU.rotation.x, -jaw, 18, dt); p.jawD.rotation.x = damp(p.jawD.rotation.x, jaw * .9, 18, dt); const lf = e.st === 'warn' ? 1 : e.up; p.leaf.scale.setScalar(1 + lf * .25); p.leaf.rotation.y = e.moving > 0 ? e.t * 3 : 0; const lk = e.moving > 0 ? 0 : 1 - e.up; e.lu = damp(e.lu ?? 1, lk, 7, dt); p.lure.scale.setScalar(Math.max(.01, e.lu)); p.lure.rotation.set(Math.sin(e.t * 1.4) * .1, 0, Math.sin(e.t * 1.1) * .12); p.leaf.visible = !(e.moving > 0);
    e.g.position.copy(e.pos); e.g.rotation.y = e.yaw; if (e.up > .4) e.c.set(e.pos.x + Math.sin(e.yaw) * e.nd * 1.6, gy + lerp(.6, 2.1 - e.nd * .7, e.up) * S, e.pos.z + Math.cos(e.yaw) * e.nd * 1.6); else e.c.set(e.pos.x, gy + (e.moving > 0 ? -2.5 : .9), e.pos.z); return true;
  }
};
// 쏜 것이 듣는 정도: 방패 앞이면 거의 막히고, 숨은 모래입은 반만
const gunM = (e, dmg, at) => { if (e.k === 'shell' && e.gd > 0) { Mob.block(e, dmg, at); return .08; } return Mob.hidden(e) ? .5 : gunK(e); };

// ══ 살아남은 기계: 길을 따라 돌아다닌다. 말을 걸 수 있다 ══
const near_ = () => { let b = null, bd = 1e9; for (const k of VK) if (!Vs[k].own) { const d = Math.hypot(Vs[k].pos.x - P.pos.x, Vs[k].pos.z - P.pos.z); if (d < bd) { bd = d; b = Vs[k]; } } return b && [b, bd]; };
const dirK = (x, z) => ['남', '남동', '동', '북동', '북', '북서', '서', '남서'][Math.round((Math.atan2(x - P.pos.x, z - P.pos.z) + TAU) % TAU / (TAU / 8)) % 8] + '쪽';
const TALK = {
  sentry: ['등록 번호 확인. 지구 소속 대원, 통행을 허가합니다.', '순찰 34년째입니다. 교대 인원은 아직 오지 않았습니다.', '밤에는 활동하는 생물이 늘어납니다. 길에서 벗어나지 마십시오.', '방패를 든 개체는 정면 사격이 통하지 않습니다. 뒤를 노리십시오.', '바닥에서 빛나는 꽃을 보면 밟지 마십시오. 꽃이 아닙니다.'],
  hauler: ['짐이 무겁지는 않아요. 받을 사람이 없을 뿐이죠.', '이 상자는 온실로 갈 물건이에요. 온실이 아직 있다면요.', '스트라이더 떼는 해가 지기 전에 물가로 가요. 저도 그때 쉬어요.', '아주 큰 친구를 봤나요? 등에 옛 관측소가 얹혀 있어요. 발치에서 부르면 태워 준답니다.', '수송차들이 자주 습격당해요. 도와주면 짐을 나눠 줄 거예요.'],
  sweeper: ['청소 완료율 0.0002퍼센트. 순조롭습니다!', '모래를 치우면 모래가 옵니다. 정말 보람찬 일이에요.', '지나가실 때 발을 털어 주시면 감사하겠습니다.', '유성이 떨어지면 바닥에 반짝이는 게 남아요. 치우기 아까워서 그냥 둡니다.']
};
const Mach = {
  l: [], init(sc) {
    ['sentry', 'hauler', 'sweeper', 'sentry', 'hauler', 'sentry', 'sweeper'].forEach((k, i) => {
      const g = M(k), m = { k, g, i, id: { sentry: '순찰기 PT-', hauler: '짐꾼 HL-', sweeper: '청소기 CL-' }[k] + (3 + i * 7), x: 1e9, z: 0, y: 0, yaw: 0, dir: i % 2 ? 1 : -1, r: 0, t: rand(9), talk: 0, n: i, sp: 0, ok: 0 };
      if (k === 'hauler') { const N = ['leg', 'shin', 'meta', 'foot']; for (const n of N) g.remove(g.p[n]); m.legs = [[.84, 1], [-.84, 1], [.84, -1], [-.84, -1]].map(([x, z]) => { const L = N.map(n => mesh(GEO['hauler.' + n])); L[0].position.set(x, 1.6, z); if (x < 0) L[0].scale.x = -1; g.add(L[0]); for (let i = 1; i < 4; i++) { const a = PIV['hauler.' + N[i]], b = PIV['hauler.' + N[i - 1]]; L[i].position.set(a[0] - b[0], a[1] - b[1], a[2] - b[2]); L[i - 1].add(L[i]); } return L; }); g.scale.setScalar(1.05); m.R = 1.7; m.h = 3; } else if (k === 'sentry') { m.h = 0; g.scale.setScalar(1.25); } else { m.R = 1.05; m.h = 1.2; g.scale.setScalar(1.1); } sc.add(g); this.l.push(m);
    });
  },
  place(m, p) { const mv = P.v && P.v.sp > 8 ? Math.atan2(P.v.vel.x, P.v.vel.z) : null; const L = ringRP(p, 70, 330); for (let i = 0; i < 12 && L.length; i++) { const j = pick(L), q = RP[j], d = Math.hypot(q.x - p.x, q.z - p.z); if (this.l.some(o => o !== m && Math.hypot(o.x - q.x, o.z - q.z) < 45)) continue; if (Boss.on && Boss.on.n === 'burst' && G.boss && Math.hypot(q.x - G.boss.pos.x, q.z - G.boss.pos.z) < 130) continue; const a = Math.abs(angDiff(Math.atan2(q.x - p.x, q.z - p.z), mv ?? cam.yaw)); if (mv !== null ? a > 1.2 : d < 220 && a < .95 && G.time > 2) continue; m.r = j; m.x = q.x; m.z = q.z; m.y = gY(m.x, m.z) + (m.k === 'sentry' ? 5 : 0); m.yaw = q.ry; m.talk = 0; return true; } return false; },
  next(m) { const q = RP[m.r]; let j = m.r + m.dir; const o = RP[j]; if (!o || o.k !== q.k) { if (q.k === 0) j = m.dir > 0 ? 0 : RP.findIndex((p, i) => p.k === 0 && RP[i + 1]?.k !== 0); else { m.dir *= -1; j = m.r + m.dir; } } m.r = clamp(j, 0, RP.length - 1); },
  update(dt, p) {
    const nq = Fauna.q < 1 ? 5 : 7; for (const m of this.l) {
      const g = m.g; if (m.i >= nq) { g.visible = false; continue; } let d = Math.hypot(m.x - p.x, m.z - p.z); if (d > 380) { g.visible = false; m.x = 1e9; if ((m.w_ = (m.w_ || 0) - dt) < 0) { m.w_ = .5; this.place(m, p); } continue; } g.visible = true; m.t += dt; m.talk -= dt; const q = RP[m.r], off = m.k === 'sentry' ? 0 : 5.2 * m.dir, tx = q.x + Math.cos(q.ry) * off, tz = q.z - Math.sin(q.ry) * off, st = Ev.storm > .5; if (Math.hypot(tx - m.x, tz - m.z) < 2.5) this.next(m);
      const chat = m.talk > 0 && d < 16; let want = chat ? 0 : { sentry: 5.5, hauler: 2.3, sweeper: m.ok ? 2.6 : .9 }[m.k]; if (m.k === 'hauler' && (st || !chat && d < 5 && !P.v)) want = 0; const foe = E.find(e => e.hp > 0 && !Mob.hidden(e) && e.c.y > gY(e.c.x, e.c.z) - .5 && Math.hypot(e.pos.x - m.x, e.pos.z - m.z) < (m.k === 'sentry' ? 32 : 12)); if (foe && m.k !== 'sentry') want *= m.k === 'hauler' ? 2.6 : 0;
      let ya = chat ? Math.atan2(p.x - m.x, p.z - m.z) : Math.atan2(tx - m.x, tz - m.z); if (m.k === 'sentry' && foe) { ya = Math.atan2(foe.pos.x - m.x, foe.pos.z - m.z); want = 1; }
      if (m.k === 'sweeper' && !m.ok && !chat) { m.yaw += (Math.sin(m.t * .37) > .3 ? 5 : .8) * dt; m.sp = damp(m.sp, Math.sin(m.t * .9) > 0 ? 1.4 : -.6, 3, dt); if (Math.hypot(tx - m.x, tz - m.z) > 14) m.yaw = ya; if (d < 70 && Math.random() < dt * 1.6) FX.spark(_lp.set(m.x, m.y + 1, m.z), 5, '#ffd592', 4); } else { m.yaw += clamp(angDiff(ya, m.yaw) * 3, -1.6, 1.6) * dt; m.sp = damp(m.sp, want, 2, dt); }
      m.x += Math.sin(m.yaw) * m.sp * dt; m.z += Math.cos(m.yaw) * m.sp * dt; const gy = gY(m.x, m.z), P_ = g.p;
      if (m.k === 'sentry') { m.y = damp(m.y, gy + (chat ? 2.3 : 4.6) + Math.sin(m.t * 1.7) * .3, 2, dt); g.position.set(m.x, m.y, m.z); g.rotation.set(m.sp * .03, m.yaw, Math.sin(m.t * 1.1) * .06); P_.ring.rotation.y += dt * 9; if (foe && (m.cd = (m.cd || 0) - dt) < 0 && d < 160) { m.cd = 1.1; for (let k = 1; k < 9; k++) FX.add('b', lerp(m.x, foe.c.x, k / 9), lerp(m.y, foe.c.y, k / 9), lerp(m.z, foe.c.z, k / 9), 0, 0, 0, .09, .16, '#86f5ee', { grow: .4 }); foe.hp = Math.max(1, foe.hp - 6); foe.fl = .6; Snd.tone(980, .08, 'square', .03 * near01(d, 5, 90), 0, .5); } if (World.night > .4 && d < 120) { const a = m.yaw + Math.sin(m.t * .8) * .5, x = m.x + Math.sin(a) * 6, z = m.z + Math.cos(a) * 6; if (Math.random() < dt * 30) FX.add('b', x, gY(x, z) + .05, z, 0, 0, 0, .42, .12, '#d6c99a', { grow: 1 }); } }
      else { _lp.set(m.x, gy, m.z); if ((Fauna.tk + m.i) % 3 === 0) { World.collide(_lp, m.R); if (Math.hypot(_lp.x - m.x, _lp.z - m.z) > .01) { m.stk = (m.stk || 0) + 1; if (m.stk > 40) { this.next(m); m.stk = 0; } } m.x = _lp.x; m.z = _lp.z; } m.y = damp(m.y, gy, 10, dt); g.position.set(m.x, m.y, m.z); nrm(m.x, m.z, _lp, 1.6); const s = Math.sin(m.yaw), c = Math.cos(m.yaw); g.rotation.set(clamp(_lp.x * s + _lp.z * c, -.35, .35), m.yaw, clamp(-(_lp.x * c - _lp.z * s), -.35, .35), 'YXZ'); if (d < 60) Fauna.cols.push({ x: m.x, z: m.z, r: m.R, y: m.y + m.h, m });
        if (m.k === 'hauler') { m.ph = (m.ph || 0) + m.sp * 2.9 * dt; const w_ = clamp(m.sp / 1.6, 0, 1); m.legs.forEach((l, i) => { const a = m.ph + [0, Math.PI, Math.PI + .5, .5][i]; bendLeg(HL, ...l, Math.sin(a) * .52 * w_, Math.max(0, Math.cos(a)) * .3 * w_); }); P_.body.position.y = Math.abs(Math.sin(m.ph)) * .035; P_.head.rotation.set(chat ? -.25 + Math.sin(m.t * 6) * .06 : Math.sin(m.t * .7) * .12, 0, chat ? .15 : 0); P_.head.rotation.y = chat ? clamp(angDiff(Math.atan2(p.x - m.x, p.z - m.z), m.yaw), -.9, .9) : Math.sin(m.t * .4) * .5; }
        else { P_.brushL.rotation.y += dt * (m.ok ? 9 : 4); P_.brushR.rotation.y -= dt * (m.ok ? 9 : Math.sin(m.t * 3) > 0 ? 8 : 0); P_.body.rotation.z = m.ok ? 0 : Math.sin(m.t * 13) * .03; P_.body.position.y = Math.abs(Math.sin(m.t * 8)) * .03; if (d < 60 && Math.random() < dt * 5) FX.dust(m.x + s * 1.2, m.y, m.z + c * 1.2, G.dustC(), 1, 1.2, .22); } }
      // 처음 만난 기계는 래티가 알아본다
      if (d < 26 && !G.mt?.[m.k] && G.state === 'play' && !G.fight) { (G.mt ||= {})[m.k] = 1; idleSay('RATTY-11', { sentry: '순찰 드론이에요. 아직도 길을 지키고 있네요. 말을 걸어 볼까요?', hauler: '짐꾼 로봇이에요! 34년 동안 배달을 하고 있나 봐요.', sweeper: '저 청소기, 고장 나서 빙빙 돌고 있어요. 고쳐 줄 수 있을 것 같아요.' }[m.k]); }
    }
  },
  cand() { if (P.v || G.fight > 0) return null; let b = null, bd = 5.4; for (const m of this.l) if (m.g.visible && !(m.talk > 0)) { const d = Math.hypot(m.x - P.pos.x, m.z - P.pos.z) - (m.R || 0); if (d < bd) { bd = d; b = m; } } if (!b) return null; const fix = b.k === 'sweeper' && !b.ok; return [new V3(b.x, b.k === 'sentry' ? b.y - .4 : b.y + b.h * .8, b.z), fix ? '고쳐 주기' : '말 걸기', () => fix ? this.fix(b) : this.speak(b), b.id]; },
  fix(m) { m.ok = 1; m.talk = 5; FX.spark(_lp.set(m.x, m.y + 1, m.z), 18, '#86f5ee', 6); Snd.get(); gainScrap(8, 1); G.say(m.id, '회전 장치 정상! 34년 만에 앞으로 갑니다. 보답으로 남은 전력을 나눠 드릴게요.'); Ev.boost(45, '충전됨'); },
  speak(m) {
    m.talk = 6; Snd.chirp(); if (m.k === 'hauler' && P.hp < 70 && !(m.gave > G.time)) { m.gave = G.time + 180; P.hp = 100; Snd.get(); G.say(m.id, '다치셨네요. 응급 상자는 받을 사람이 없으니 당신 거예요.'); toast('체력을 모두 채웠습니다'); return; }
    const v = near_(); if (v && m.n % 3 === 1) { m.n++; G.say(m.id, `${dirK(v[0].pos.x, v[0].pos.z)}으로 ${v[1] > 950 ? (v[1] / 1000).toFixed(1) + '킬로미터' : Math.round(v[1] / 50) * 50 + '미터'} 가면 주인 없는 탈것이 서 있습니다. 필요하면 쓰세요.`); return; } const T = TALK[m.k]; G.say(m.id, T[m.n++ % T.length]);
  }
};

// ══ 날씨: 가끔 부는 모래 폭풍 ══
const Ev = {
  t: 260, k: null, storm: 0, junk: [], mark: null, bt: 0, init(sc) { this.met = M('meteor'); this.truck = M('truck'); this.met.visible = this.truck.visible = false; sc.add(this.met, this.truck); this.tr = null; this.mt = null; },
  boost(s, t) { G.buff = Math.max(G.buff || 0, s); P.hp = 100; G.energy = 1; toast(`${t}: ${s}초 동안 무기가 강해지고 기력이 줄지 않습니다`, 4); },
  start(k) {
    const p = P.pos; if (k === 'storm') { this.k = k; this.bt = 46; banner('모래 폭풍', '시야가 줄어듭니다'); G.say('RATTY-11', '모래 폭풍이 와요! 앞이 안 보이니까 길을 따라 천천히 가요. 동물들도 다 엎드렸어요.'); Snd.noise(3, 300, .4, 0, 'bandpass', 700); this.wa = rand(TAU); return true; }
    if (k === 'meteor') { if (this.mt) return false; const s = this.ahead(75, 140, (x, z) => H(x, z) > .5 && siteOK(x, z, 20) && roadD(x, z) > 9); if (!s) return false; this.k = k; this.mt = { x: s[0], z: s[1], y: gY(...s), t: -3.4, a: rand(TAU) }; idleSay('RATTY-11', '하늘 좀 봐요, 유성이에요! 가까이 떨어져요!'); Snd.tone(900, 3.2, 'sine', .08, 0, .25); return true; }
    if (k === 'raid') { if (this.tr) return false; const mv = P.v && P.v.sp > 6 ? Math.atan2(P.v.vel.x, P.v.vel.z) : cam.yaw, c = ringRP(p, 120, 240).filter(j => { const r = RP[j]; return Math.abs(angDiff(Math.atan2(r.x - p.x, r.z - p.z), mv)) < 1.3 && H(r.x, r.z) > 0 && siteOK(r.x, r.z, 10) && RP[j + 1]?.k === r.k; }); if (!c.length) return false; const q = pick(c); const r = RP[q]; this.k = k;
      this.tr = { x: r.x, z: r.z, y: gY(r.x, r.z), yaw: r.ry, r: q, hp: 100, st: 'raid', t: 0, sp: 0, dir: 1, mob: [] }; const K = [...Array(Fauna.q < 1 ? 4 : 5).fill('pip'), 'crab', 'crab', ...(G.kills > 12 ? ['shell'] : [])]; K.forEach((m, i) => { const a = i / K.length * TAU, e = spawn(m, r.x + Math.sin(a) * 9, r.z + Math.cos(a) * 9, { tag: 'raid' }); e.ra = a; this.tr.mob.push(e); }); G.say('수송차 TR-6', '구조 요청! 습격당하고 있습니다. 근처에 누구 없습니까?'); G.say('RATTY-11', '수송 기계예요! 도와주면 짐을 나눠 줄지도 몰라요.'); Snd.alarm(); return true; }
    if (k === 'mig') { const h = Fauna.herds[0], c = Math.sin(cam.yaw), z = Math.cos(cam.yaw), sd = pick([-1, 1]), D = rand(70, 110), W = 95, x0 = p.x + c * D - z * sd * W, z0 = p.z + z * D + c * sd * W; if (!siteOK(x0, z0, 10) || H(x0, z0) < .3) return false; const yaw = Math.atan2(z * sd, -c * sd); for (let i = 1; i < 14; i++) if (H(x0 + Math.sin(yaw) * i * 15, z0 + Math.cos(yaw) * i * 15) < -2) return false; this.k = k; h.off = 0; h.x = x0; h.z = z0; h.yaw = yaw; h.st = 'mig'; h.t = 45; h.big = 1; h.w = null; const n = Math.round(6 * Fauna.q); Fauna.fill(h, n); h.a.forEach((m, i) => { m.ox = ((i % 4) - 1.5) * 8 + rand(-2, 2); m.oz = -Math.floor(i / 4) * 11 + rand(-3, 3); const C = Math.cos(yaw), S = Math.sin(yaw); m.x = h.x + m.ox * C + m.oz * S; m.z = h.z - m.ox * S + m.oz * C; m.y = H(m.x, m.z); m.yaw = yaw; m.sp = 6; }); this.bt = 40; idleSay('RATTY-11', '땅이 울려요. 스트라이더 떼가 한꺼번에 이동하고 있어요! 부딪히지 않게 잠깐 구경해요.'); return true; }
  },
  ahead(lo, hi, ok) { const mv = P.v && P.v.sp > 6 ? Math.atan2(P.v.vel.x, P.v.vel.z) : cam.yaw; for (let i = 0; i < 24; i++) { const a = mv + rand(-.5, .5) * (1 + i * .1), r = rand(lo, hi) + (P.v ? P.v.sp * 2 : 0), x = P.pos.x + Math.sin(a) * r, z = P.pos.z + Math.cos(a) * r; if (ok(x, z)) return [x, z]; } return null; },
  update(dt, p) {
    G.buff = Math.max(0, (G.buff || 0) - dt); if (G.buff > 0) { G.energy = 1; if (Math.random() < dt * 6) FX.add('b', p.x + rand(-1, 1), p.y + rand(0, 2), p.z + rand(-1, 1), 0, 1.4, 0, .05, .6, '#a8e6d4', { grow: .3 }); }
    for (let i = this.junk.length - 1; i >= 0; i--) { const j = this.junk[i], q = j.m.position; j.t += dt; if (!j.dn) { j.v.y -= G9 * 1.6 * dt; q.addScaledVector(j.v, dt); j.m.rotation.x += dt * 6; const g = gY(q.x, q.z) + .2; if (q.y < g) { q.y = g; if (j.v.y < -5) j.v.multiplyScalar(.4).y *= -1; else { j.dn = 1; j.m.rotation.set(Math.PI / 2, 0, j.m.rotation.z); } FX.dust(q.x, g, q.z, G.dustC(), 6, 3, .4); } } if (j.t > 14) { G.scene.remove(j.m); this.junk.splice(i, 1); } }
    const mv = P.v ? P.v.sp > 6 : Math.hypot(P.vel.x, P.vel.z) > 3; if (!Net.on && !this.k && G.step > 0 && G.step !== 6 && !G.boss && !G.hush && !G.talk && !Story.h && !Story.mule && Math.hypot(p.x - CR.x, p.z - CR.z) > 260 && !P.dead && !G.tr && !Colos.on && Math.hypot(p.x - S0.x, p.z - S0.z) > 230) { this.t -= dt * (mv ? 1 : .3) * (G.fight > 0 ? .7 : 1); if (this.t < 0) { this.start('storm'); this.t = rand(420, 660); } }
    this.mark = null; const sw = this.k === 'storm' && this.bt > 0 ? 1 : 0; this.storm = damp(this.storm, sw, sw ? .45 : .35, dt); if (!sw && this.storm < .01) this.storm = 0;
    if (this.k === 'storm') { this.bt -= dt; if (this.bt < 0 && this.storm < .25) { this.k = null; idleSay('RATTY-11', '폭풍이 지나갔어요. 휴, 렌즈에 모래가 잔뜩 꼈어요.'); } }
    if (this.k === 'mig' && (this.bt -= dt) < 0) this.k = null; if (this.k === 'mig' && Math.random() < dt * 5) Snd.noise(.25, 110, .16 * boing(Fauna.herds[0].x, Fauna.herds[0].z)); if (this.storm > .05) this.wind(dt, p); if (this.mt) this.meteor(dt, p); if (this.tr) this.raid(dt, p);
  },
  wind(dt, p) { // 옆으로 날리는 모래와 바람에 밀리는 힘
    const s = this.storm, wx = Math.sin(this.wa), wz = Math.cos(this.wa), c = G.dustC(); const cr = Math.cos(cam.yaw) * wx - Math.sin(cam.yaw) * wz; this.wp = (this.wp || 0) - dt * (cr < 0 ? -1 : 1) * (1.1 + Math.abs(cr)) * 1.2;
    if (Math.random() < dt * 14 * s) { const a = rand(-20, 20), b = rand(-20, 6); FX.dust(p.x + wz * a + wx * b, gY(p.x + wz * a + wx * b, p.z - wx * a + wz * b), p.z - wx * a + wz * b, c, 2, 3, .3); }
    if (P.v) { P.v.vel.x += wx * 2.2 * s * dt; P.v.vel.z += wz * 2.2 * s * dt; } else { P.vel.x += wx * 7 * s * dt; P.vel.z += wz * 7 * s * dt; } if (Snd.wg && (this.wt = (this.wt || 0) - dt) < 0) { this.wt = .5; Snd.noise(1, rand(250, 600), .16 * s, 0, 'bandpass', rand(400, 900)); }
  },
  meteor(dt, p) {
    const m = this.mt, g = this.met; m.t += dt; const d = Math.hypot(m.x - p.x, m.z - p.z); if (m.t < 0) { const k = -m.t / 3.4, h = k * 330, x = m.x + Math.sin(m.a) * h * .8, z = m.z + Math.cos(m.a) * h * .8, y = m.y + h; g.visible = true; g.position.set(x, y, z); g.scale.setScalar(2.6); g.rotation.set(m.t * 5, m.t * 3, 0); for (let i = 0; i < 4; i++) FX.add('b', x + rand(-1, 1), y + rand(-1, 1), z + rand(-1, 1), 0, 0, 0, rand(1.8, 4), rand(.35, .9), pick(['#ffd9a0', '#f3a35c', '#fff3d6']), { grow: .2 }); if (Math.random() < dt * 40) FX.add('a', x + rand(-2.5, 2.5), y + rand(-3, 3), z + rand(-2.5, 2.5), rand(-1, 1), rand(-1, 1), rand(-1, 1), rand(.8, 2.4), rand(.9, 1.9), pick(['#b69a8f', '#a08a88', '#cbb4a4']), { grow: 1.7 }); return; }
    if (!m.hit) { m.hit = 1; _lp.set(m.x, m.y + 1, m.z); FX.boom(_lp, 5, true); FX.star(_lp, 12, '#ffd592'); Snd.boom(1.6 * near01(d, 20, 300)); Snd.noise(2.4, 200, .6 * near01(d, 20, 300), 0, 'lowpass', 40); G.shake = Math.max(G.shake, .9 * near01(d, 15, 170)); for (let i = 0; i < 40; i++) { const a = rand(TAU); FX.add('a', m.x + Math.sin(a) * 3, m.y + 1, m.z + Math.cos(a) * 3, Math.sin(a) * rand(6, 20), rand(3, 16), Math.cos(a) * rand(6, 20), rand(.4, 1.4), rand(1.2, 2.4), G.dustC(), { grow: 2, g: 6, drag: 1 }); } for (const e of [...E]) if (e.pos.distanceTo(_lp) < 16) hurtE(e, 160, e.c); if (d < 14) hurtP(35, _lp); World.smash(m.x, m.z, 9, 1); Fauna.scare(m.x, m.z, 110); g.position.set(m.x, m.y + .5, m.z); g.rotation.set(.4, m.a, .3); for (let i = 0; i < 3; i++) spawn(Math.random() < .5 ? 'crab' : 'blob', m.x + rand(-24, 24), m.z + rand(-24, 24)); this.k = null; }
    Fauna.cols.push({ x: m.x, z: m.z, r: 2.3, y: m.y + 3 }); if (d < 260 && !m.got && m.t < 60 && G.step !== 6) this.mark = _o3.set(m.x, m.y + 1, m.z); if (!m.got && Math.random() < dt * 9) FX.add('b', m.x + rand(-2, 2), m.y + rand(1, 3), m.z + rand(-2, 2), 0, rand(1, 2.4), 0, .09, 1.2, '#a8e6d4', { grow: .3 }); if (m.t < 14 && Math.random() < dt * 12) FX.add('a', m.x + rand(-2, 2), m.y + 2, m.z + rand(-2, 2), .6, 2.6, .3, .7, 2.4, '#8b7a80', { grow: 3 }); if (d > 420 || m.t > 240 && d > 120) { g.visible = false; this.mt = null; }
  },
  raid(dt, p) {
    const r = this.tr, g = this.truck; r.t += dt; const d = Math.hypot(r.x - p.x, r.z - p.z), L = r.mob.filter(e => !e.dead && e.hp > 0); g.visible = true;
    if (r.st === 'raid') { for (const e of L) if (e.aggro <= 0 && !e.fz) { const a = e.ra + r.t * .35, x = r.x + Math.sin(a) * 8, z = r.z + Math.cos(a) * 8; e.pos.x = damp(e.pos.x, x, .8, dt); e.pos.z = damp(e.pos.z, z, .8, dt); faceE(e, dt, r.x, r.z, 5); if (Math.random() < dt * .5) { FX.spark(_lp.set(r.x + rand(-1.5, 1.5), r.y + rand(1, 3), r.z + rand(-1.5, 1.5)), 6, '#ffd592', 5); if (d < 90) Snd.hit(); } } if (d < 120) r.hp -= dt * L.length * .16; if (Math.random() < dt * 9) FX.add('a', r.x, r.y + 3.6, r.z, .5, 2.4, .2, .6, 2.2, '#6b5d68', { grow: 3 }); if (Math.random() < dt * .25 && d < 130) Snd.alarm(); if (d < 260) this.mark = _o3.set(r.x, r.y + 2, r.z);
      if (!L.length) { r.st = 'thx'; r.t = 0; this.k = null; Snd.get(); G.say('수송차 TR-6', '감사합니다! 받을 사람이 없는 짐이 많습니다. 필요한 만큼 가져가십시오.'); } else if (r.hp < 0) { r.st = 'lost'; r.t = 0; this.k = null; L.forEach(e => e.tag = undefined); _lp.set(r.x, r.y + 2, r.z); FX.boom(_lp, 2.4); Snd.boom(1); G.say('RATTY-11', '수송차가 멈췄어요……. 다음에는 더 빨리 도와줘요.'); } else if (d > 330) { r.t > 6 && this.leave(L); return; } }
    else if (r.st === 'thx') { if (d < 60 && !r.got) this.mark = _o3.set(r.x, r.y + 2, r.z); if (r.got && r.t > 3 || r.t > 50) { r.st = 'go'; r.dir = 1; } }
    else if (r.st === 'go') { const q = RP[r.r], x = q.x, z = q.z; if (Math.hypot(x - r.x, z - r.z) < 4) Mach.next(r); r.sp = damp(r.sp, 9, .6, dt); r.yaw += clamp(angDiff(Math.atan2(x - r.x, z - r.z), r.yaw) * 2, -1, 1) * dt; r.x += Math.sin(r.yaw) * r.sp * dt; r.z += Math.cos(r.yaw) * r.sp * dt; if (Math.random() < dt * 10) FX.dust(r.x - Math.sin(r.yaw) * 4, r.y, r.z - Math.cos(r.yaw) * 4, G.dustC(), 1, 2, .5); }
    r.y = damp(r.y, gY(r.x, r.z) + (r.st === 'lost' ? -.3 : .35 + Math.sin(r.t * 2) * .06), 6, dt); nrm(r.x, r.z, _lp, 3.5); const s = Math.sin(r.yaw), c = Math.cos(r.yaw); g.position.set(r.x, r.y, r.z); g.rotation.set(clamp(_lp.x * s + _lp.z * c, -.3, .3), r.yaw, clamp(-(_lp.x * c - _lp.z * s), -.3, .3) + (r.st === 'lost' ? .08 : 0), 'YXZ'); if (d < 60) for (const k of [3, 0, -3]) Fauna.cols.push({ x: r.x + s * k, z: r.z + c * k, r: 1.8, y: r.y + 3.4 }); if (d > 420 || r.st === 'lost' && d > 200) { g.visible = false; this.tr = null; }
  },
  leave(L) { L.forEach(e => { const i = E.indexOf(e); i >= 0 && killE(e, i); }); this.truck.visible = false; this.tr = null; if (this.k === 'raid') this.k = null; },
  reset() { if (this.tr && this.tr.st === 'raid') this.leave(this.tr.mob.filter(e => !e.dead)); if (this.k === 'storm') this.bt = 0; },
  cand() { const p = P.pos, r = this.tr, m = this.mt, v = P.v ? P.v.d.r : 0; if (r && r.st === 'thx' && !r.got && Math.hypot(r.x - p.x, r.z - p.z) < 7.5 + v) return [new V3(r.x, r.y + 2, r.z), '물자 받기', () => { r.got = 1; r.t = 0; Snd.get(); gainScrap(20, 1); this.boost(75, '보급 완료'); }, '수송차 TR-6']; if (m && m.hit && !m.got && Math.hypot(m.x - p.x, m.z - p.z) < 5.5 + v) return [new V3(m.x, m.y + 2, m.z), '결정 캐기', () => { m.got = 1; FX.spark(_lp.set(m.x, m.y + 2, m.z), 30, '#a8e6d4', 9); Snd.get(); gainScrap(10, 1); this.boost(75, '운석 결정'); }, '갓 떨어진 유성']; return null; }
};
const _o3 = new V3();
// 급하지 않은 말은 뜸하게
function idleSay(w, t) { if (G.time - (G.chT ?? -1e9) < 90 || subQ.length) return; G.chT = G.time; G.say(w, t); }
