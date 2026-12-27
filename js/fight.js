// ─────────────────────────────────────────────────────────────
// fight.js : Genev-07 근접 격투. 연속 주먹, 강펀치, 잡아 던지기, 내려찍기, 어깨 돌진, 막기와 반격, 마무리
// 가까운 적에게는 발사 버튼이 주먹이 되고, 멀면 원래대로 팔 대포를 쏜다
// ─────────────────────────────────────────────────────────────
// 자세: [몸 돌림, 숙임, 기울임, 앉기, 발 벌림,  왼팔 x,y,z, 왼팔꿈치,  오른팔 x,y,z, 오른팔꿈치]
const PZ = {
  std: [-.22, .1, 0, .16, .3, -.62, 0, .2, -1.95, -.55, 0, -.2, -2.0],
  hold: [0, -.06, 0, .12, .15, -2.75, 0, .12, -.45, -2.75, 0, -.12, -.45],
  grd: [0, .14, 0, .34, .25, -1.12, -.35, -.42, -1.45, -1.12, .35, .42, -1.45],
  air: [0, -.25, 0, 0, 0, -2.75, 0, .1, -.6, -2.75, 0, -.1, -.6],
  wind: [-.95, .02, .05, .36, .5, -1.15, 0, -.25, -1.1, .75, 0, -.35, -2.1],
};
// 기술: dur 길이, hit [시작, 끝], keys [시각, 자세], dmg 피해, reach 닿는 거리, arc 각도, kb 밀림, up 띄움, po 비틀거림, hs 멈춤, lg 다가가는 속도
const MV = {
  jab: { dur: .36, hit: [.11, .2], dmg: 36, reach: 3.1, arc: .8, kb: 5, up: 1.5, po: 9, hs: .045, lg: 15, arm: 'L', keys: [[.07, [.35, .02, 0, .24, .2, -.25, 0, .3, -2.2, -.6, 0, -.2, -2.0]], [.14, [-.72, .26, 0, .28, .55, -1.52, 0, -.16, -.04, -.5, 0, -.3, -2.1]], [.2, [-.75, .27, 0, .28, .55, -1.54, 0, -.16, 0, -.5, 0, -.3, -2.1]], [.36, PZ.std]] },
  cross: { dur: .42, hit: [.13, .23], dmg: 44, reach: 3.3, arc: .8, kb: 7, up: 2, po: 12, hs: .06, lg: 17, arm: 'R', keys: [[.08, [-.55, .04, 0, .28, .3, -.7, 0, .2, -2.0, -.1, 0, -.35, -2.25]], [.16, [.85, .3, .04, .34, -.4, -.45, 0, .35, -2.1, -1.55, 0, .14, -.03]], [.23, [.88, .31, .04, .34, -.4, -.45, 0, .35, -2.1, -1.57, 0, .14, 0]], [.42, PZ.std]] },
  upper: { dur: .66, hit: [.2, .32], dmg: 74, reach: 3.2, arc: .95, kb: 6, up: 10.5, po: 20, hs: .11, lg: 14, arm: 'L', keys: [[.15, [.75, .42, .1, .62, .3, .45, 0, .2, -1.6, -.75, 0, -.2, -2.0]], [.26, [-.65, -.2, -.08, -.02, .5, -2.45, 0, -.12, -.75, -.3, 0, -.45, -1.9]], [.38, [-.75, -.26, -.1, 0, .5, -2.75, 0, -.1, -.5, -.3, 0, -.45, -1.9]], [.66, PZ.std]] },
  heavy: { dur: .72, hit: [.05, .28], dmg: 130, reach: 3.7, arc: .75, kb: 20, up: 6, po: 42, hs: .13, lg: 40, arm: 'R', heavy: 1, jet: 1, keys: [[.07, [.5, .3, 0, .4, -.5, -.4, 0, .4, -2.0, -1.3, 0, .05, -.5]], [.13, [1.05, .38, .05, .42, -.65, .3, 0, .5, -1.2, -1.58, 0, .2, 0]], [.36, [1.1, .4, .05, .42, -.65, .35, 0, .5, -1.1, -1.6, 0, .2, 0]], [.72, PZ.std]] },
  charge: { dur: .72, hit: [.05, .5], dmg: 70, reach: 3.4, arc: 1.5, kb: 17, up: 7, po: 30, hs: .06, lg: 42, arm: 'L', heavy: 1, jet: 1, keys: [[.09, [-1.0, .48, .12, .42, .5, -.55, 0, -.55, -2.1, .3, 0, -.4, -1.5]], [.5, [-1.05, .5, .12, .44, .5, -.55, 0, -.55, -2.1, .35, 0, -.4, -1.4]], [.72, PZ.std]] },
  slam: { dur: 9, keys: [[.12, PZ.air], [.24, [0, .3, 0, 0, 0, -2.2, 0, .02, -.5, -2.2, 0, -.02, -.5]]] },
  land: { dur: .55, keys: [[.05, [0, .78, 0, .85, 0, -.95, 0, -.02, -.1, -.95, 0, .02, -.1]], [.24, [0, .74, 0, .82, 0, -.95, 0, 0, -.1, -.95, 0, 0, -.1]], [.55, PZ.std]] },
  grab: { dur: .5, keys: [[.2, [0, .62, 0, .72, .1, -1.05, 0, -.12, -.2, -1.05, 0, .12, -.2]], [.28, [0, .62, 0, .72, .1, -1.05, 0, -.18, -.25, -1.05, 0, .18, -.25]], [.5, PZ.hold]] },
  throw: { dur: .52, keys: [[.12, [0, -.32, 0, .1, .2, -3.05, 0, .1, -.9, -3.05, 0, -.1, -.9]], [.24, [0, .5, 0, .35, .5, -1.35, 0, 0, -.05, -1.35, 0, 0, -.05]], [.52, PZ.std]] },
  parry: { dur: .4, keys: [[.06, [.5, .1, 0, .2, .4, -1.45, 0, .75, -.35, -.6, 0, -.3, -2.0]], [.22, [.55, .1, 0, .2, .4, -1.45, 0, .95, -.25, -.4, 0, -.4, -2.1]], [.4, PZ.std]] },
  ko: { dur: 1e9, keys: [[.35, [.2, .5, .15, .7, .2, .3, 0, .2, -.5, .3, 0, -.2, -.5]], [.8, [.15, .85, .12, .95, .3, -.35, 0, .1, -.25, -.3, 0, -.1, -.3]]] },
  hurt: { dur: .4, keys: [[.07, [.25, -.3, .12, .2, -.2, -.5, 0, .7, -1.2, -.4, 0, -.8, -1.1]], [.4, PZ.std]] },
  fin: { dur: 2.7, keys: [[.14, [-.8, .1, 0, .4, .3, -.8, 0, -.2, -1.5, .7, 0, -.3, -2.1]], [.3, [.9, .42, 0, .45, -.4, -.4, 0, .4, -2.0, -1.4, 0, .15, 0]], [.52, [.8, .4, 0, .5, -.3, .5, 0, .3, -1.5, -.8, 0, -.2, -1.8]], [.76, [.7, .45, 0, .7, .2, .5, 0, .2, -1.5, -.8, 0, -.2, -2.0]], [.9, [-.7, -.28, 0, 0, .5, -2.75, 0, -.1, -.4, -.3, 0, -.5, -1.8]], [1.15, [-.5, -.2, 0, .5, .3, -2.4, 0, 0, -.9, -1.2, 0, -.2, -1.6]], [1.45, PZ.air], [1.66, [0, -.4, 0, -.1, 0, -3.0, 0, .02, -.8, -3.0, 0, -.02, -.8]], [1.82, [0, .8, 0, .85, 0, -1.0, 0, -.05, 0, -1.0, 0, .05, 0]], [2.3, [0, .7, 0, .75, 0, -.95, 0, 0, -.1, -.95, 0, 0, -.1]], [2.7, PZ.std]] },
};
const SMALL = { blob: 1, crab: 1, stalker: 1, ray: 1 }, _fa = new V3(), _fb = new V3(), _fc = new V3(), NOIN = { x: 0, z: 0, mag: 0, boost: false, jump: false };
const Fight = {
  a: null, t: 0, q: PZ.std.slice(), q0: PZ.std.slice(), w: 0, n: 0, comboT: 0, hold: 0, hits: new Set(), g: 0, gT: 0, gcd: 0, c: null, proj: [], dn: 0, yaw: 0, cw: 0, buf: 0,
  on() { return !!P.v && P.v.d.bot; }, lock() { return !!this.a || this.wd > 0 || !!this.g; },
  // ── 대상 찾기: 화면이 향한 쪽에 가까운 적 ──
  edge(e, v = P.v) { if (e.hs) return Boss.side(e, v.pos); return Math.hypot(e.pos.x - v.pos.x, e.pos.z - v.pos.z) - e.d.r * e.s - .9; },
  find(R, wide = 1.5, f) {
    const v = P.v; let b = null, bs = 1e9; for (const e of E) { if (e.hp <= 0 || e === this.c?.e || IN && e.eye === false || f && !f(e)) continue; const d = this.edge(e); if (d > R) continue; const dy = e.hs ? 0 : e.c.y - v.pos.y; if (dy > 7.5 || dy < -4 || (e.k === 'worm' && e.st === 'dig' || e.k === 'lurk' && e.moving > 0)) continue; const a = Math.abs(angDiff(Math.atan2((e.nx ?? e.pos.x) - v.pos.x, (e.nz ?? e.pos.z) - v.pos.z), cam.yaw)); if (a > wide && d > 1) continue; const s = d + a * 2.6; if (s < bs) { bs = s; b = e; } } return b;
  },
  go(a, tg) { const v = P.v; this.a = a; this.t = 0; this.hits.clear(); this.q0 = this.q.slice(); this.tg = tg || null; this.did = 0; this.wd = 0; this.g = 0; this.yaw = tg ? Math.atan2(tg.pos.x - v.pos.x, tg.pos.z - v.pos.z) : cam.yaw; const m = MV[a]; if (m.jet) { Snd.jet(); } else if (m.hit) Snd.swing(); },
  stop() { this.a = null; this.wd = 0; this.g = 0; this.drop(); },
  drop() { const c = this.c; this.c = null; if (!c) return; if (c.e) { if (c.e.fz) c.e.fz = { m: 'kb', t: 0 }; c.e.vel.set(0, 1, 0); } else G.scene.remove(c.m); },
  // ── 입력과 진행. true 를 돌려주면 대포 대신 격투 중 ──
  update(dt) {
    const v = P.v, press = I.fire && !this.pf, alt = I.alt && !this.pa, ok = !P.dead && !G.cine && !G.tr; this.pf = I.fire; this.pa = I.alt; this.hold = I.fire ? this.hold + dt : 0; this.comboT -= dt; this.gcd -= dt; if (!ok) { if (this.a || this.c) this.stop(); return false; }
    if (press) this.buf = .28; else this.buf -= dt; const near = this.near = this.find(5.6), m = this.a && MV[this.a]; if (near) this.nt = 1.2; else this.nt = (this.nt || 0) - dt;
    if (m) { this.t += dt; this.run(v, m, dt); if (this.a && this.t >= m.dur) this.end(v); return true; }
    // 막기
    const gd = K.KeyQ || I.guard; if (gd && !this.c && G.energy > .03 && !(this.gb > 0)) { if (!this.g) { this.g = 1; this.gT = this.gcd > 0 ? 9 : 0; this.gcd = .5; Snd.tone(260, .08, 'square', .06); } this.gT += dt; this.buf = 0; this.turn(v, cam.yaw, dt); return true; } this.g = 0; this.gb = (this.gb || 0) - dt;
    // 들고 있기
    if (this.c) { if (press || alt) { this.go('throw'); return true; } if ((this.c.t += dt) > 9) this.go('throw'); return true; }
    if (alt) { const e = this.find(5, 1.6, e => SMALL[e.k] && !(e.fz && e.fz.m === 'thr')); this.go('grab', e); this.rk = e ? null : World.rock(v.pos.x + Math.sin(cam.yaw) * 3, v.pos.z + Math.cos(cam.yaw) * 3, 5); if (this.rk) this.yaw = Math.atan2(this.rk.x - v.pos.x, this.rk.z - v.pos.z); return true; }
    // 강펀치 준비
    if (this.wd > 0) { this.wd += dt; this.turn(v, near ? Math.atan2(near.pos.x - v.pos.x, near.pos.z - v.pos.z) : cam.yaw, dt); if (Math.random() < dt * 40) { this.noz('R', _fa); FX.add('b', _fa.x, _fa.y, _fa.z, rand(-1, 1), rand(0, 2), rand(-1, 1), .09 + this.wd * .12, .2, pick(['#f3c283', '#ffe9b8']), { grow: .2 }); } G.shake = Math.max(G.shake, .02 + this.wd * .04); if (!I.fire || this.wd > .62) { this.pw = clamp(this.wd / .55, .45, 1); this.go('heavy', this.find(11)); } return true; }
    if (this.buf > 0) {
      const far = this.find(16, 3.2); if (v.air > 1.1 && (far || cam.pitch < -.5)) { this.buf = 0; this.go('slam', far); v.vel.y = 5; return true; }
      if (inp.boost && v.sp > 13 && (this.find(17, .6) || !this.find(70, 1.2))) { this.buf = 0; this.go('charge', this.find(17, .6)); if (!this.tg) this.yaw = v.yaw; return true; }
      if (near) { this.buf = 0; this.n = this.comboT > 0 ? (this.n + 1) % 3 : 0; this.go(['jab', 'cross', 'upper'][this.n], near); return true; }
    }
    if (I.fire && near && this.hold > .2) { this.wd = .01; Snd.windup(); return true; }
    return false;
  },
  turn(v, y, dt, k = 14) { v.yaw += angDiff(y, v.yaw) * (1 - Math.exp(-k * dt)); },
  end(v) { const a = this.a; this.a = null; if (a === 'jab' || a === 'cross') this.comboT = .5; else this.comboT = 0; if (a === 'grab' && !this.c) this.a = null; },
  run(v, m, dt) {
    const a = this.a, t = this.t, tg = this.tg && this.tg.hp > 0 ? this.tg : null; if (tg && (t < .16 || a === 'charge' && t < .4) && a !== 'fin') this.yaw = Math.atan2(tg.pos.x - v.pos.x, tg.pos.z - v.pos.z); if (a !== 'fin') this.turn(v, this.yaw, dt, 20);
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw); if (tg) this.dn = damp(this.dn, clamp(Math.atan2(v.pos.y + 3.3 - tg.c.y, Math.max(2.4, Math.hypot(tg.pos.x - v.pos.x, tg.pos.z - v.pos.z))), -.25, .95), 18, dt); else this.dn = damp(this.dn, m.hit ? .18 : 0, 10, dt);
    // 다음 주먹으로 잇기
    if ((a === 'jab' || a === 'cross') && t > m.dur * .62) { if (this.buf > 0) { this.buf = 0; this.n = a === 'jab' ? 1 : 2; const e = this.find(6.5); return this.go(a === 'jab' ? 'cross' : 'upper', e); } if (I.fire && this.hold > .3) { this.a = null; this.wd = .01; Snd.windup(); return; } }
    if (m.hit) {
      const on = t > m.hit[0] - .06 && t < m.hit[1], gap = tg ? this.edge(tg) - 1.15 : 9; let sp = on ? Math.min(m.lg, Math.max(0, gap) / Math.max(.05, m.hit[1] - t) * 1.1) : 0; if (a === 'charge') sp = t < .5 ? m.lg : 0; if (!tg && a !== 'charge') sp = on ? m.lg * .45 : 0; if (on || t >= m.hit[1]) { const k = 1 - Math.exp(-30 * dt); v.vel.x = lerp(v.vel.x, fx * sp, k); v.vel.z = lerp(v.vel.z, fz * sp, k); }
      if (m.jet && t < m.hit[1]) for (const s of a === 'charge' ? ['L', 'R'] : ['R']) { this.noz(s, _fa); for (let i = 0; i < 2; i++) FX.add('b', _fa.x + rand(-.1, .1), _fa.y + rand(-.1, .1), _fa.z + rand(-.1, .1), -fx * 14 + rand(-2, 2), rand(-1, 2), -fz * 14 + rand(-2, 2), rand(.16, .32), rand(.12, .28), pick(['#f3c283', '#fff0cc', '#eb8f5c']), { grow: .2 }); }
      if (t > m.hit[0] && t < m.hit[1]) { this.fist(m.arm, _fa); FX.add('b', _fa.x, _fa.y, _fa.z, 0, 0, 0, m.heavy ? .42 : .3, .13, '#fff3d6', { grow: .1 }); this.strike(v, m, fx, fz); if (m.heavy) World.smash(v.pos.x + fx * 3, v.pos.z + fz * 3, a === 'charge' ? 1.8 : 1.5); }
    }
    if (a === 'slam') {
      if (t > .22) { v.vel.y = -36; const d = tg ? Math.min(30, Math.hypot(tg.pos.x - v.pos.x, tg.pos.z - v.pos.z) * 5) : 10; v.vel.x = fx * d; v.vel.z = fz * d; } else { v.vel.y = 4; v.vel.x *= .9; v.vel.z *= .9; }
      if (t > .24 && v.air < .4 || t > 2) { v.vel.set(0, 0, 0); this.go('land', tg); this.quake(v.pos, 9.5, 95, 45); Snd.boom(1.1); G.hs = .1; }
    }
    if (a === 'land' || a === 'parry' || a === 'grab' || a === 'throw' || a === 'hurt') { const k = Math.exp(-9 * dt); v.vel.x *= k; v.vel.z *= k; }
    if (a === 'grab') { if (tg && t < .26) { const g = this.edge(tg) - .6; v.vel.x = fx * clamp(g * 6, 0, 22); v.vel.z = fz * clamp(g * 6, 0, 22); } if (t > .27 && !this.did) { this.did = 1; this.take(v, tg); } }
    if (a === 'throw' && t > .19 && !this.did) { this.did = 1; this.toss(v); }
    if (a === 'fin') this.finRun(v, dt);
  },
  strike(v, m, fx, fz) {
    for (const e of [...E]) {
      if (e.hp <= 0 || this.hits.has(e) || e === this.c?.e) continue; const d = this.edge(e); if (d > m.reach) continue; const a = Math.abs(angDiff(Math.atan2((e.nx ?? e.pos.x) - v.pos.x, (e.nz ?? e.pos.z) - v.pos.z), this.yaw)); if (a > (e.hs ? 1.8 : m.arc) && d > .4) continue; const dy = e.hs ? 0 : e.c.y - v.pos.y; if (dy > 8 || dy < -4 || (e.k === 'worm' && e.st === 'dig' || e.k === 'lurk' && e.moving > 0)) continue;
      this.hits.add(e); const pw = this.a === 'heavy' ? this.pw || 1 : 1; this.hit(e, m.dmg * pw, fx, fz, m.kb * pw, m.up, m.po * pw, m.heavy ? 2 : m.up > 8 ? 1 : 0, m.hs);
    }
  },
  // 한 대: 피해, 밀림, 멈춤, 별 모양 충격
  hit(e, dmg, fx, fz, kb, up, po, kind, hs = .05) {
    if (e.net) return Net.punch(e, dmg, fx, fz, kb, up, po, kind, hs); const v = P.v, R_ = e.d.r * e.s; dmg *= 1 + (v && v.d.up || 0) * .18; if (e.hs) { dmg *= 2; e.sg = (e.sg || 0) + dmg * .4; } _fa.set(e.c.x - fx * R_ * .75, clamp(e.c.y, e.pos.y + .5, (v ? v.pos.y : e.pos.y) + 4.2), e.c.z - fz * R_ * .75); if (e.hs && v) _fa.set(v.pos.x + fx * 4, v.pos.y + 3, v.pos.z + fz * 4); let gd = 0;
    if (e.gd > 0) { if (kind === 2) { e.gd = 0; po = 100; if (e.k === 'shell') Mob.crack(e); FX.star(_fa, 4, '#bfe5f2'); toast('방어를 깨뜨렸습니다'); } else { gd = 1; dmg *= .2; po *= .2; } }
    const doom = SMALL[e.k] && kind && !e.fz && e.hp <= dmg; hurtE(e, doom ? Math.max(0, e.hp - 1) : dmg, _fa); G.hs = Math.max(G.hs || 0, gd ? .03 : hs); G.shake = Math.max(G.shake, [.16, .32, .5][kind]); Snd.punch(gd ? -1 : kind); FX.star(_fa, gd ? 1.1 : [1.7, 2.5, 3.6][kind], gd ? '#bfe5f2' : '#ffb765'); FX.spark(_fa, gd ? 5 : 8 + kind * 7, gd ? '#cfe6f2' : '#ffd592', 9 + kind * 4); FX.dust(e.pos.x, e.pos.y, e.pos.z, G.dustC(), 4 + kind * 4, 3 + kind * 2, .4);
    if (e.k === 'shell' || e.k === 'lurk') Mob.push(e, fx, fz, kb, kind);
    if (e.k === 'golem') { e.hc = (e.hc || 0) + 1; e.hct = 1.4; e.kx = fx * kb * .32; e.kz = fz * kb * .32; this.poise(e, po); } else if (SMALL[e.k] && e.hp > 0) { e.fz = { m: 'kb', t: 0, doom }; e.vel.set(fx * kb, Math.max(up, e.k === 'ray' ? 1 : 0), fz * kb); e.pos.y += .05; }
  },
  poise(e, n) { if (e.hp <= 0 || e.fz || e.net) return; e.po = (e.po || 0) + n; e.poT = 4; if (e.po < 100) return; e.po = 0; e.fz = { m: 'stag', t: 0 }; e.st = 'walk'; e.gd = 0; G.hs = .14; Snd.tone(150, .7, 'sawtooth', .1, 0, .5); if (!G.finT) { G.finT = 1; G.say('RATTY-11', '비틀거려요! 가까이 붙어서 마무리하세요!'); } },
  // 충격파
  quake(p, R, dmg, po) {
    const y = gY(p.x, p.z); FX.add('r', p.x, y + .3, p.z, 0, 0, 0, 1.4, .5, '#fbe3bd', { grow: R * .95 }); FX.add('r', p.x, y + .5, p.z, 0, 0, 0, .8, .7, '#fff3d6', { grow: R * 1.1 }); for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; FX.add('a', p.x + Math.sin(a) * 2.5, y + .3, p.z + Math.cos(a) * 2.5, Math.sin(a) * 13, rand(1, 3), Math.cos(a) * 13, rand(.2, .42), rand(.45, .8), G.dustC(), { grow: 1.7, drag: 2.4 }); } for (let i = 0; i < 12; i++) FX.add('a', p.x + rand(-2, 2), y + .4, p.z + rand(-2, 2), rand(-6, 6), rand(6, 12), rand(-6, 6), rand(.12, .32), rand(.7, 1.2), '#8d7a70', { g: 22, grow: .7, drag: .2 });
    G.shake = Math.max(G.shake, .75); World.smash(p.x, p.z, R * .55); for (const e of [...E]) if (e.hp > 0 && (e.hs || Math.abs(e.pos.y - p.y) < 4)) { const d = e.hs ? Math.max(0, Boss.side(e, p)) : Math.max(0, Math.hypot(e.pos.x - p.x, e.pos.z - p.z) - e.d.r * e.s); if (d < R) { const a = Math.atan2(e.pos.x - p.x, e.pos.z - p.z), k = 1 - .55 * d / R; this.hit(e, dmg * k, Math.sin(a), Math.cos(a), 11 * k, 8.5 * k, po * k, 1, .1); } }
  },
  // ── 잡기와 던지기 ──
  hand(o) { const p = P.v.g.p; P.v.g.updateWorldMatrix(true, true); this.fist('L', o); this.fist('R', _fb); return o.add(_fb).multiplyScalar(.5); },
  fist(s, o) { const f = P.v.g.p['fore' + s]; f.updateWorldMatrix(true, false); return f.localToWorld(o.set(s === 'L' ? .04 : -.04, -1.62, .15)); },
  noz(s, o) { const f = P.v.g.p['fore' + s]; f.updateWorldMatrix(true, false); return f.localToWorld(o.set(s === 'L' ? .04 : -.04, .1, -.4)); },
  take(v, tg) {
    if (tg && tg.net) tg = Net.steal(tg);
    if (tg && tg.hp > 0 && this.edge(tg) < 3.4) { tg.fz = { m: 'grab', t: 0 }; this.c = { e: tg, t: 0 }; Snd.punch(0); G.hs = .04; return; }
    let k = IN ? 'rockC' : 'rockA', s = 1.15, c = [1, 1, 1]; const r = this.rk && World.rock(this.rk.x, this.rk.z, .1); if (r) { k = r.o.n; s = clamp(1.5 / (PROP[k].r || 1) * .85, .3, 1.5); World.smash(r.x, r.z, .05, 1); }
    const mt = cloneMat(), m = mesh(GEO[k + '.body'], mt); m.scale.setScalar(s); G.scene.add(m); this.c = { m, t: 0, k }; const y = v.pos.y, x = v.pos.x + Math.sin(v.yaw) * 2.6, z = v.pos.z + Math.cos(v.yaw) * 2.6; FX.dust(x, y, z, G.dustC(), 14, 5, .5); Snd.boom(.3); G.shake = Math.max(G.shake, .25);
  },
  toss(v) {
    const c = this.c; this.c = null; if (!c) return; this.hand(_fc); aim(); _to.copy(_aim).sub(_fc); const L = _to.length(); _to.normalize(); const near = L < 6; if (near) { R.cam.getWorldDirection(_to); } const sp = c.e ? 40 : 46; _to.multiplyScalar(sp); _to.y += Math.min(L, 60) / sp * G9 * .8; Snd.swing(); this.yaw = Math.atan2(_to.x, _to.z);
    if (c.e) { c.e.fz = { m: 'thr', t: 0 }; c.e.vel.copy(_to); c.e.pos.copy(_fc); } else { c.m.position.copy(_fc); this.proj.push({ m: c.m, v: _to.clone(), t: 0 }); }
  },
  // ── 매 프레임: 던진 바위, 들고 있는 것 ──
  tick(dt) {
    for (let i = this.proj.length - 1; i >= 0; i--) {
      const s = this.proj[i], p = s.m.position; s.t += dt; let hit = s.t > 5; const n = Math.ceil(s.v.length() * dt / .9) || 1; for (let k = 0; k < n && !hit; k++) { if (IN) { _fa.copy(p).addScaledVector(s.v, dt / n); if (!IN.free(_fa.x, _fa.y, _fa.z, .3, true)) { hit = true; break; } } p.addScaledVector(s.v, dt / n); if (p.y < gY(p.x, p.z) + .3) hit = true; for (const e of E) if (e.hp > 0 && (e.hs ? Boss.gap(e, p) < 1.3 : e.c.distanceTo(p) < e.d.r * e.s + 1.3)) hit = true; } s.v.y -= G9 * dt; s.m.rotation.x += dt * 9; s.m.rotation.z += dt * 4;
      if (hit) { G.scene.remove(s.m); s.m.material.dispose(); this.proj.splice(i, 1); this.burst(p, 130, 5.5, 40); }
    }
    const c = this.c; if (c && this.on()) { this.hand(_fa); _fa.y += .75; if (c.e) { if (c.e.hp <= 0 || c.e.dead) this.c = null; else { c.e.pos.lerp(_fa.setY(_fa.y - .5), 1 - Math.exp(-22 * dt)); } } else if (this.a !== 'throw' || !this.did) { c.m.position.lerp(_fa, c.t || this.t > .3 ? 1 - Math.exp(-26 * dt) : 1); c.m.rotation.y = P.v.yaw; } } else if (c) this.drop();
    if (this.a && !this.on()) this.stop(); this.cw = damp(this.cw, this.a === 'fin' ? 1 : 0, this.a === 'fin' ? 7 : 5, dt); if (this.cw < .01) this.cw = 0;
  },
  burst(p, dmg, R, po, not) { FX.boom(p, 1.5); FX.star(p, 3.2, '#ffb765'); Snd.punch(2); Snd.boom(.5); G.shake = Math.max(G.shake, .3); for (let q = 0; q < 14; q++) FX.add('a', p.x, p.y, p.z, rand(-9, 9), rand(2, 10), rand(-9, 9), rand(.15, .4), rand(.6, 1.2), '#8d7a70', { g: 20, grow: .6, drag: .4 }); for (const e of [...E]) if (e.hp > 0 && e !== not) { const d = e.hs ? Boss.gap(e, p) : e.c.distanceTo(p) - e.d.r * e.s; if (d < R) { const a = Math.atan2(e.pos.x - p.x, e.pos.z - p.z), k = 1 - .5 * Math.max(0, d) / R; this.hit(e, dmg * k, Math.sin(a), Math.cos(a), 10, 6, po * k, 1, .08); } } },
  // ── 맞은 적의 움직임. true 면 원래 행동을 멈춘다 ──
  foe(e, dt, dist) {
    const z = e.fz, p = e.g.p; z.t += dt;
    if (z.m === 'grab') { e.g.position.copy(e.pos); e.g.rotation.set(Math.sin(e.t * 17) * .16, e.yaw, Math.PI + Math.sin(e.t * 13) * .2); if (e.k === 'blob') e.g.scale.set(e.s * 1.1, e.s * .86, e.s * 1.1); e.c.copy(e.pos).setY(e.pos.y + .5); return true; }
    if (z.m === 'kb' || z.m === 'thr') {
      const thr = z.m === 'thr', gy = fY(e.pos.x, e.pos.z); e.vel.y -= G9 * (thr ? 1 : 2) * dt; const n = Math.ceil(e.vel.length() * dt / .8) || 1; let wall = 0; for (let i = 0; i < n; i++) { e.pos.addScaledVector(e.vel, dt / n); if (World.collide(e.pos, .9) > .05) wall = 1; } const sp = Math.hypot(e.vel.x, e.vel.z); z.r = (z.r || 0) - (sp * .22 + 1) * dt * (thr ? 1.6 : 1); let hitE = null;
      if (sp > 9 || thr) for (const o of E) if (o !== e && o.hp > 0 && !(o.fz && o.fz.m === 'grab') && Math.hypot(o.pos.x - e.pos.x, o.c.y - e.pos.y - .6, o.pos.z - e.pos.z) < o.d.r * o.s + 1.1 && !(z.h === o)) { hitE = o; z.h = o; break; }
      const down = e.pos.y <= gy + .02; e.g.position.copy(e.pos); e.g.position.y += .5; e.g.rotation.set(z.r, e.yaw, 0); e.c.set(e.pos.x, e.pos.y + .8, e.pos.z);
      if (thr && (hitE || down || wall || z.t > 5)) { e.pos.y = Math.max(e.pos.y, gy); e.fz = { m: 'kb', t: 0, r: z.r }; e.vel.set(e.vel.x * -.15, 5, e.vel.z * -.15); this.burst(e.c.clone(), 90, 4.5, 34, e); if (e.hp > 0) hurtE(e, 85, e.c); return true; }
      if (hitE && !thr) { hurtE(hitE, 26, e.c); Snd.punch(0); FX.star(e.c, 1.6, '#ffb765'); if (SMALL[hitE.k] && hitE.hp > 0 && !hitE.fz) { hitE.fz = { m: 'kb', t: 0 }; hitE.vel.set(e.vel.x * .7, 4, e.vel.z * .7); } e.vel.x *= .4; e.vel.z *= .4; }
      if (z.doom && z.t > .12 && (down && e.vel.y < 0 || wall || hitE || z.t > .75)) { hurtE(e, 999, e.c); return true; }
      if (wall && sp > 11 && !z.w) { z.w = 1; hurtE(e, 22, e.c); FX.star(e.c, 1.6, '#ffb765'); Snd.punch(0); }
      if (down) { e.pos.y = gy; if (e.vel.y < -4) { FX.dust(e.pos.x, gy, e.pos.z, G.dustC(), 7, 4, .4); e.vel.y *= -.32; } else e.vel.y = 0; e.vel.x *= Math.exp(-5 * dt); e.vel.z *= Math.exp(-5 * dt); z.d = (z.d || 0) + dt; z.r = damp(z.r, Math.round(z.r / TAU) * TAU, 7, dt); if (z.d > (e.k === 'ray' ? .5 : .55) && sp < 4) { e.fz = null; e.g.rotation.set(0, e.yaw, 0); e.vel.set(0, 0, 0); e.cd = rand(.3, .8); if (e.k === 'stalker') e.st = 'idle'; } } return true;
    }
    if (z.m === 'stag') { // 큰 적이 비틀거림
      const s = Math.sin(e.t * 3.2); p.armL.rotation.x = damp(p.armL.rotation.x, .25 + s * .15, 6, dt); p.armR.rotation.x = damp(p.armR.rotation.x, .25 - s * .15, 6, dt); p.armL.rotation.z = p.armR.rotation.z = 0; p.body.rotation.x = damp(p.body.rotation.x, .3, 6, dt); p.body.rotation.z = s * .12; p.body.position.y = -.12; if (Math.random() < dt * 9) { const a = rand(TAU); FX.add('b', e.pos.x + Math.sin(a) * 1.6, e.pos.y + 5.2 * e.s, e.pos.z + Math.cos(a) * 1.6, -Math.cos(a) * 2, .4, Math.sin(a) * 2, .13, .5, '#ffe2ae', { grow: .3 }); }
      this.slide(e, dt); if (z.t > 6) this.up(e); return true;
    }
    if (z.m === 'stun') { p.body.rotation.x = damp(p.body.rotation.x, -.28, 12, dt); p.armL.rotation.x = damp(p.armL.rotation.x, -.9, 12, dt); p.armR.rotation.x = damp(p.armR.rotation.x, .7, 12, dt); this.slide(e, dt); if (z.t > 1.15) this.up(e); return true; }
    if (z.m === 'fin') { e.g.position.copy(e.pos); e.g.position.y += z.y || 0; e.g.rotation.set(z.rx || 0, e.yaw, 0); e.c.set(e.pos.x, e.g.position.y + 2.6 * e.s, e.pos.z); p.armL.rotation.x = damp(p.armL.rotation.x, z.ar || 0, 10, dt); p.armR.rotation.x = damp(p.armR.rotation.x, z.ar || 0, 10, dt); return true; }
    if (z.m === 'lie') { e.g.position.copy(e.pos); const u = clamp((z.t - 1.2) / .9, 0, 1); e.g.rotation.set(lerp(-1.45, 0, u * u * (3 - 2 * u)), e.yaw, 0); e.g.position.y += lerp(.9, 0, u); e.c.set(e.pos.x, e.pos.y + lerp(1.2, e.d.h * e.s, u), e.pos.z); if (u >= 1) this.up(e); return true; }
    return false;
  },
  up(e) { e.fz = null; const p = e.g.p; if (p.body) { p.body.rotation.x = p.body.rotation.z = 0; } e.g.rotation.set(0, e.yaw, 0); e.cd = .7; e.st = 'walk'; e.po = 0; },
  slide(e, dt) { e.pos.x += (e.kx || 0) * dt; e.pos.z += (e.kz || 0) * dt; e.kx = (e.kx || 0) * Math.exp(-6 * dt); e.kz = (e.kz || 0) * Math.exp(-6 * dt); World.collide(e.pos, 2); e.pos.y = damp(e.pos.y, fY(e.pos.x, e.pos.z), 10, dt); e.g.position.copy(e.pos); e.g.rotation.y = e.yaw; e.c.set(e.pos.x, e.pos.y + e.d.h * e.s, e.pos.z); },
  // ── 서리 거인: 휘두르기, 내려치기, 돌진, 방어, 얼음 던지기 ──
  golem(e, dt, on, dist, ux, uz) {
    const p = e.g.p, d = e.d, A = (o, x, k = 8, z = 0) => { o.rotation.x = damp(o.rotation.x, x, k, dt); o.rotation.z = damp(o.rotation.z, z, k, dt); }, reach = dist - e.d.r * e.s - (P.v ? P.v.d.r : .5), glint = () => { const s = e.s, y = e.yaw, sx = -1.9 * s; FX.star(_fa.set(e.pos.x + Math.cos(y) * sx + Math.sin(y) * 1.2, e.pos.y + 3.6 * s, e.pos.z - Math.sin(y) * sx + Math.cos(y) * 1.2), 1.5, '#fff6d8'); Snd.tone(1250, .16, 'triangle', .1); };
    e.poT = (e.poT || 0) - dt; if (e.poT < 0) e.po = Math.max(0, (e.po || 0) - dt * 9); e.hct = (e.hct || 0) - dt; if (e.hct < 0) e.hc = 0; p.body.rotation.z = damp(p.body.rotation.z, 0, 8, dt);
    if (!on) { p.body.position.y = Math.sin(e.t * 1.2) * .05; A(p.armL, 0); A(p.armR, 0); p.body.rotation.x = damp(p.body.rotation.x, 0, 6, dt); return; }
    if (e.st !== 'charge' && !(e.st === 'swing' && e.lt > .5)) faceE(e, dt, P.pos.x, P.pos.z, e.st === 'slam' && e.lt > .7 ? .2 : 2.4); e.lt = (e.lt || 0) + dt; const t = e.lt, hitP = (m, r) => { if (reach < r && P.pos.y - e.pos.y < 3.2 && Math.abs(angDiff(Math.atan2(ux, uz), e.yaw)) < 1.1) hurtP(d.dmg * m, e.pos, e); };
    if (e.st === 'slam') {
      A(p.armL, t < .8 ? -2.9 : -.6, t < .8 ? 6 : 24); A(p.armR, t < .8 ? -2.9 : -.6, t < .8 ? 6 : 24); p.body.rotation.x = damp(p.body.rotation.x, t < .8 ? -.2 : .45, t < .8 ? 5 : 20, dt); if (t > .55 && !e.gl) { e.gl = 1; glint(); }
      if (t > .93 && !e.did) { e.did = 1; G.shake = Math.max(G.shake, .5); Snd.boom(1); const q = _v.set(e.pos.x + Math.sin(e.yaw) * 3.5, e.pos.y + .4, e.pos.z + Math.cos(e.yaw) * 3.5).clone(); FX.add('r', q.x, q.y, q.z, 0, 0, 0, 2, .6, '#dbe6f0', { grow: 5 }); FX.dust(q.x, q.y, q.z, '#dfe8f2', 16, 9, .7); hitP(1.1, 5); } if (t > 1.55) { e.st = 'walk'; e.cd = rand(.8, 1.6); }
    } else if (e.st === 'swing') {
      if (t < .62) { A(p.armR, .9, 8, -.5); A(p.armL, -.5, 6); p.body.rotation.y = damp(p.body.rotation.y, -.75, 7, dt); } else { A(p.armR, -1.5, 26, .3); p.body.rotation.y = damp(p.body.rotation.y, t < 1 ? .85 : 0, t < 1 ? 20 : 6, dt); if (t < .8) { e.pos.x += Math.sin(e.yaw) * 11 * dt; e.pos.z += Math.cos(e.yaw) * 11 * dt; } } if (t > .42 && !e.gl) { e.gl = 1; glint(); } if (t > .74 && !e.did) { e.did = 1; Snd.swing(); hitP(1, 4); } if (t > 1.25) { e.st = 'walk'; e.cd = rand(.5, 1.3); p.body.rotation.y = 0; }
    } else if (e.st === 'charge') {
      if (t < .7) { faceE(e, dt, P.pos.x, P.pos.z, 4); A(p.armL, -1.3); A(p.armR, -1.3); p.body.rotation.x = damp(p.body.rotation.x, -.2, 6, dt); if (Math.random() < dt * 20) FX.dust(e.pos.x, e.pos.y, e.pos.z, '#dfe8f2', 2, 3, .5); if (t > .4 && !e.gl) { e.gl = 1; glint(); } }
      else { const s = Math.sin(e.t * 13); p.legL.rotation.x = s * .7; p.legR.rotation.x = -s * .7; p.body.rotation.x = damp(p.body.rotation.x, .4, 8, dt); e.pos.x += Math.sin(e.yaw) * 17 * dt; e.pos.z += Math.cos(e.yaw) * 17 * dt; FX.dust(e.pos.x, e.pos.y, e.pos.z, '#dfe8f2', 1, 3, .5); _fa.copy(e.pos); if (World.collide(_fa, 2) > .1 && t > .85) { e.st = 'walk'; e.cd = 1; FX.star(e.c, 4, '#bfe5f2'); Snd.boom(.8); G.shake = Math.max(G.shake, .6); this.poise(e, 100); } else if (reach < 1.4 && !e.did) { e.did = 1; hurtP(d.dmg * 1.2, e.pos, e); if (e.st === 'charge') e.lt = 1.9; } if (e.lt > 2) { e.st = 'walk'; e.cd = rand(.8, 1.4); } }
    } else if (e.st === 'guard') { e.gd -= dt; A(p.armL, -1.5, 12, -.75); A(p.armR, -1.5, 12, .75); p.body.rotation.x = damp(p.body.rotation.x, .12, 8, dt); if (e.gd <= 0) { e.gd = 0; e.st = 'swing'; e.lt = .15; e.did = e.gl = 0; } }
    else {
      const w = reach > 2.2 ? 1 : 0, sp = d.sp * (reach > 12 ? 1.5 : 1); e.pos.x += Math.sin(e.yaw) * sp * w * dt; e.pos.z += Math.cos(e.yaw) * sp * w * dt; const s = Math.sin(e.t * 4) * w; p.legL.rotation.x = s * .5; p.legR.rotation.x = -s * .5; A(p.armL, -s * .4, 5); A(p.armR, s * .4, 5); p.body.position.y = Math.abs(s) * .15; p.body.rotation.x = damp(p.body.rotation.x, 0, 6, dt); p.body.rotation.y = damp(p.body.rotation.y, 0, 6, dt);
      const st = k => { e.st = k; e.lt = 0; e.did = e.gl = 0; }; if (e.hc >= 5 && P.v && P.v.d.bot) { e.hc = 0; st('guard'); e.gd = 1.9; } else if (e.cd < 0) { if (reach < 5) st(Math.random() < .55 ? 'swing' : 'slam'); else if (reach > 9 && reach < 26 && Math.random() < .5) st('charge'); else if (dist < 55) { e.cd = rand(2, 3.2); eshot(e.c, 26, d.dmg * .7, '#cfe0f0', .75, 9); Snd.noise(.4, 300, .3); } }
    }
    e.pos.x += (e.kx || 0) * dt; e.pos.z += (e.kz || 0) * dt; e.kx = (e.kx || 0) * Math.exp(-7 * dt); e.kz = (e.kz || 0) * Math.exp(-7 * dt); if (P.v && dist < e.d.r * e.s + P.v.d.r * .8) { e.pos.x -= ux * dt * 6; e.pos.z -= uz * dt * 6; }
  },
  // ── 막기와 반격: 받을 피해 배율을 돌려준다 (0 이면 무시) ──
  guard(d, from, by) {
    if (!this.on()) return 1; if (this.a === 'fin' || this.a === 'ko') return 0; if (this.a === 'charge' || this.a === 'heavy' || this.a === 'slam') return .5; if (!this.g) { if (d >= 18 && !this.lock() && !this.c) this.go('hurt'); return 1; } const v = P.v; if (from && Math.abs(angDiff(Math.atan2(from.x - v.pos.x, from.z - v.pos.z), v.yaw)) > 1.9) return 1;
    if (this.gT < .3) { this.parry(by, from); return 0; } G.energy = Math.max(0, G.energy - .1 - d * .004); this.fist('L', _fa); FX.star(_fa, 1.3, '#bfe5dc'); FX.spark(_fa, 8, '#cfeee6', 7); Snd.punch(-1); G.shake = Math.max(G.shake, .2); if (G.energy <= .03) { this.g = 0; this.gb = 1.2; this.go('hurt'); toast('방어가 풀렸습니다'); } return .12;
  },
  parry(by, from) { const v = P.v; this.go('parry'); if (from) this.yaw = Math.atan2(from.x - v.pos.x, from.z - v.pos.z); this.fist('L', _fa); FX.star(_fa, 3.4, '#c9f2e6'); FX.add('r', _fa.x, _fa.y, _fa.z, 0, 0, 0, .8, .35, '#e4fff6', { grow: 9 }); FX.spark(_fa, 18, '#d6fff0', 12); Snd.parry(); G.hs = .16; G.shake = Math.max(G.shake, .3); this.gcd = 0; toast('반격!', 1); this.buf = 0; if (by && by.net) return Net.punch(by, 50, Math.sin(this.yaw), Math.cos(this.yaw), 14, 7, 45, 1); if (by && by.hp > 0) { const a = Math.atan2(by.pos.x - v.pos.x, by.pos.z - v.pos.z); if (by.k === 'golem') { hurtE(by, 45, by.c); by.kx = Math.sin(a) * 6; by.kz = Math.cos(a) * 6; this.poise(by, 45); if (!by.fz && by.hp > 0) { by.fz = { m: 'stun', t: 0 }; by.st = 'walk'; } } else if (SMALL[by.k]) this.hit(by, 50, Math.sin(a), Math.cos(a), 14, 7, 0, 1, .1); else hurtE(by, 50, by.c); } },
  reflect(s) { if (!this.on() || !this.g || this.gT > .3) return false; this.parry(null, s.p); let b = null, bd = 90; for (const e of E) if (e.hp > 0) { const d = e.c.distanceTo(s.p); if (d < bd && d > 3) { bd = d; b = e; } } const sp = s.v.length() * 1.7; if (b) s.v.copy(b.c).sub(s.p).normalize().multiplyScalar(sp); else s.v.multiplyScalar(-1.7); s.en = 0; s.dmg *= 4; s.home = b ? 5 : 0; s.tg = b; s.t = 0; s.flat = undefined; s.col = '#a8e6d4'; return true; },
  // ── 마무리 ──
  cand() { if (!this.on() || this.a || this.c) return null; for (const e of E) if (e.fz && !e.net && e.fz.m === 'stag' && this.edge(e) < 7) return [_fc.set(e.pos.x, e.pos.y + 3.4 * e.s, e.pos.z).clone(), '마무리', () => this.finish(e), e.d.name]; return null; },
  finish(e) { this.g = 0; this.go('fin', e); e.fz = { m: 'fin', t: 0 }; e.kx = e.kz = 0; this.fs = 0; this.ca = 1.25; const v = P.v, y = Math.atan2((e.nx ?? e.pos.x) - v.pos.x, (e.nz ?? e.pos.z) - v.pos.z), mx = (v.pos.x + e.pos.x) / 2, mz = (v.pos.z + e.pos.z) / 2; let b = -9; for (const a of [1.25, -1.25, .95, -.95, 1.7, -1.7, 2.2, -2.2]) { _fa.set(mx, v.pos.y + 3.2, mz); _fb.set(mx + Math.sin(y + a) * 11.5, v.pos.y + 2.6, mz + Math.cos(y + a) * 11.5); const s = IN ? IN.clip(_fa, _fb, .3) : 1 - this.cover(_fb, _fa) * .2 - (sightOK(_fb, _fa) ? 0 : .3); if (s > b + .02) { b = s; this.ca = a; } if (s >= 1) break; } Snd.swing(); },
  // 카메라와 대상 사이를 가리는 나무·버섯 수
  cover(a, b) { let n = 0; const dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz; for (const c of World.chunks.values()) { if (Math.abs(c.cx * CH + 80 - a.x) > 110 || Math.abs(c.cz * CH + 80 - a.z) > 110) continue; for (const o of c.out) { const P_ = PROP[o.n]; if (!P_.r || P_.h < 1.3) continue; const s = Math.hypot(o.m[0], o.m[1], o.m[2]), t = clamp(((o.x - a.x) * dx + (o.z - a.z) * dz) / L2, 0, .85); if (Math.hypot(a.x + dx * t - o.x, a.z + dz * t - o.z) < Math.max(P_.r, P_.h > 2.5 ? 2 : 0) * s + .6) n++; } } return n; },
  finRun(v, dt) {
    const e = this.tg, t = this.t; if (!e || e.dead) { v.vel.x *= Math.exp(-9 * dt); v.vel.z *= Math.exp(-9 * dt); return; } const z = e.fz || (e.fz = { m: 'fin', t: 0 }), y = Math.atan2((e.nx ?? e.pos.x) - v.pos.x, (e.nz ?? e.pos.z) - v.pos.z), fx = Math.sin(y), fz = Math.cos(y), D = e.d.r * e.s + 2; this.turn(v, y, dt, 20); this.dn = damp(this.dn, 0, 9, dt); if (t < .3) e.yaw += angDiff(y + Math.PI, e.yaw) * (1 - Math.exp(-14 * dt)); const gap = Math.hypot(e.pos.x - v.pos.x, e.pos.z - v.pos.z) - D; v.vel.x = fx * clamp(gap * 11, -14, 24); v.vel.z = fz * clamp(gap * 11, -14, 24);
    const pop = (h, k, r) => { _fa.set(e.pos.x - fx * 1.6, e.pos.y + h, e.pos.z - fz * 1.6); FX.star(_fa, r, '#ffb765'); FX.spark(_fa, 20, '#ffd592', 14); Snd.punch(k); G.shake = Math.max(G.shake, .5); e.fl = 1; };
    if (t < .28) { z.rx = damp(z.rx || 0, .22, 8, dt); } else if (t < .88) { if (this.fs < 1) { this.fs = 1; pop(2.6 * e.s, 2, 3); G.hs = .1; } z.rx = damp(z.rx, .5, 14, dt); z.ar = .5; } else if (t < 1.8) { if (this.fs < 2) { this.fs = 2; pop(3.8 * e.s, 2, 4); G.hs = .16; } z.rx = damp(z.rx, -.95, 7, dt); z.ar = -1.9; const u = clamp((t - .88) / .9, 0, 1); z.y = Math.sin(u * Math.PI * .75) * 3.4; }
    else { if (this.fs < 3) { this.fs = 3; z.rx = -1.45; z.y = .9; pop(1.4, 2, 5.5); G.hs = .2; Snd.boom(1.4); const p = e.pos.clone(); e.hc = 0; const M_ = e.max * .4 + 60; e.fz = null; hurtE(e, M_, _fa); e.fz = { m: 'lie', t: 0 }; this.quake(p, 8, 40, 0); e.po = 0; if (e.hp > 0) e.fz = { m: 'lie', t: 0 }; } }
    if (t > 1.15 && t < 1.3) v.vel.y = 9.5; if (t > 1.6 && t < 1.85) v.vel.y = -30;
  },
  // 마무리 카메라: 옆으로 돌아 보여 준다
  camera(c, dt) { if (!this.cw) return; const v = P.v, k = this.cw * this.cw * (3 - 2 * this.cw); if (!v) return; const e = this.tg, mx = e ? (v.pos.x + e.pos.x) / 2 : v.pos.x, mz = e ? (v.pos.z + e.pos.z) / 2 : v.pos.z, a = v.yaw + this.ca + this.t * .16 * Math.sign(this.ca), D = 11.5 - (this.t > 1.75 ? 1.5 : 0); _fa.set(mx, v.pos.y + 3.2, mz); _fb.set(mx + Math.sin(a) * D, v.pos.y + 2.6, mz + Math.cos(a) * D); if (IN) _fb.lerpVectors(_fa, _fb, Math.max(.3, IN.clip(_fa, _fb, .3))); else _fb.y = Math.max(_fb.y, gY(_fb.x, _fb.z) + .8); const s = G.shake * .3; _fb.x += rand(-s, s); _fb.y += rand(-s, s); _q3.copy(c.quaternion); _fc.copy(c.position); c.position.copy(_fb); c.lookAt(_fa); c.quaternion.slerp(_q3, 1 - k); c.position.lerpVectors(_fc, _fb, k); },
  // ── 자세를 로봇에 입힌다 ──
  pose(v, dt) {
    const p = v.g.p, me = P.v === v, m = me && this.a && MV[this.a], act = me && (m || this.wd > 0 || this.g || this.c || this.nt > 0 && !P.dead && !(P.aw > .05)); let T = PZ.std;
    if (m) { let a = this.q0, ta = 0; for (const [tb, b] of m.keys) { if (this.t <= tb) { let u = clamp((this.t - ta) / (tb - ta || 1), 0, 1); u = 1 - (1 - u) * (1 - u); for (let i = 0; i < 13; i++) this.q[i] = lerp(a[i], b[i], u); a = null; break; } a = b; ta = tb; } if (a) for (let i = 0; i < 13; i++) this.q[i] = a[i]; }
    else { if (this.wd > 0) T = PZ.wind; else if (this.g) T = PZ.grd; else if (this.c) T = PZ.hold; const k = 1 - Math.exp(-(this.g ? 24 : 13) * dt); for (let i = 0; i < 13; i++) this.q[i] = lerp(this.q[i], T[i], k); this.dn = damp(this.dn, 0, 9, dt); }
    this.w = damp(this.w, act ? 1 : 0, act ? 22 : 7, dt); const w = this.w; v.lv = null; if (!me || w < .01) { if (p.foreL) for (const f of [p.foreL, p.foreR]) f.rotation.x = damp(f.rotation.x, f === p.foreR && P.aw > .02 && me ? 0 : v.on ? -.35 - clamp(v.sp / 16, 0, 1) * .5 : -.12, 12, dt); return; }
    const q = this.q, dn = this.dn * (m && m.hit ? 1 : .25), br = Math.sin(U.uTime.value * 4) * .025, B = p.body.rotation, L = (o, k, x) => o[k] = lerp(o[k], x, w); L(B, 'y', q[0]); L(B, 'x', q[1] + dn * .42 + br); L(B, 'z', q[2]);
    const arm = (o, f, i, s) => { L(o.rotation, 'x', q[i] + dn * .5 * (q[i] < -1 ? 1 : 0)); L(o.rotation, 'y', q[i + 1]); L(o.rotation, 'z', q[i + 2]); L(f.rotation, 'x', q[i + 3] + br * 2); }; arm(p.armL, p.foreL, 5); arm(p.armR, p.foreR, 9);
    const still = m || v.sp < 2 ? 1 : .25, cr = Math.max(0, q[3] + dn * .55), lw = w * still * (v.air > .6 ? .4 : 1); if (v.k === 'robot') { const a = Math.acos(clamp(1 - cr / 2.05, .3, 1)), leg = (t, s, k) => { t.rotation.x = lerp(t.rotation.x, -a - q[4] * k * .55, lw); s.rotation.x = lerp(s.rotation.x, a * 1.95 + (k * q[4] < 0 ? .3 * Math.abs(q[4]) : q[4] * k * .3), lw); }; leg(p.thighL, p.shinL, 1); leg(p.thighR, p.shinR, -1); } v.cr = cr * lw; v.sg = q[4] * lw; v.g.position.y -= cr * lw;
    v.lv = [clamp(-(q[5] + .9) * .55 + (q[8] + 1.6) * .22, -.5, .55) * w, clamp(-(q[9] + .9) * .55 + (q[12] + 1.6) * .22, -.5, .55) * w, q[0] * w, q[1] * w];
  },
  hint() { const h = $('fgt'); if (G.boss || (G.fgN = (G.fgN || 0) + 1) > 2) return; h.classList.add('on'); clearTimeout(this.ht); this.ht = setTimeout(() => h.classList.remove('on'), 9000); if (G.fgt) return; G.fgt = 1; G.say('RATTY-11', P.v.d.name + (P.v.k === 'walker' ? '는' : '은') + ' 가까운 적을 주먹으로 때려요. 멀리 있으면 원래대로 팔 대포를 쏘고요.'); G.say('RATTY-11', '마침 연습 상대가 오네요. 시험해 보세요!'); if (!IN) for (let i = 0; i < 5; i++) { const a = P.v.yaw + rand(-.7, .7), r = rand(26, 38); spawn(i < 3 ? 'blob' : 'crab', P.v.pos.x + Math.sin(a) * r, P.v.pos.z + Math.cos(a) * r, { aggro: 40 }); } },
};
// 별 모양 충격 표시
FX.star = function (p, r, col) { const a = rand(TAU); this.p.push({ k: 's', x: p.x, y: p.y, z: p.z, vx: 0, vy: 0, vz: 0, r, life: .17, t: 0, c: hx0(col), g: 0, grow: 1.35, drag: 0, a }, { k: 's', x: p.x, y: p.y, z: p.z, vx: 0, vy: 0, vz: 0, r: r * .58, life: .17, t: 0, c: hx0('#fffaf0'), g: 0, grow: 1.35, drag: 0, a, f: .12 }); };
Object.assign(Snd, {
  punch(k) { if (k < 0) { this.tone(1250, .16, 'square', .05, 0, .8); this.noise(.1, 3200, .25); return; }
    // 녹음한 주먹 소리: 가벼운 주먹은 높고 짧게, 강펀치는 낮고 크게
    const c = this.c, b = this.bf && this.bf.punch; if (b) { const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = [1.12, .96, .8][k] * rand(.95, 1.05); g.gain.value = [.7, .9, 1.15][k]; s.connect(g).connect(this.m); if (k === 2) g.connect(this.rv); s.start(); return; }
    this.noise(.1 + k * .06, 900 - k * 250, .5 + k * .12); this.tone(150 - k * 25, .16 + k * .1, 'sine', .32 + k * .06, 0, .4); this.tone(540 - k * 90, .22 + k * .12, 'triangle', .1, 0, .7); this.tone(1430, .12, 'square', .025, 0, .6); },
  swing() { this.noise(.2, 700, .16, 0, 'bandpass', 1800); }, jet() { this.noise(.45, 1100, .4, 0, 'bandpass', 300); this.tone(90, .35, 'sawtooth', .1, 0, 1.7); }, windup() { this.tone(110, .6, 'sawtooth', .07, 0, 3); }, parry() { this.tone(1760, .5, 'triangle', .16, 0, .98, true); this.tone(2640, .35, 'sine', .08, 0, .98, true); this.noise(.08, 4200, .35); },
});
