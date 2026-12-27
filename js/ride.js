// ride.js : 함께하기에서 다른 사람의 트럭에 같이 타기
// 운전은 한 사람이 하고, 나머지는 짐칸에서 각자 총을 쏜다. 탄 사람의 자리는 모든 화면에서 운전자의 트럭에 맞춘다
const _rs = new V3(), _rq = new THREE.Quaternion(), _rt = new V3();
const Ride = {
  on: null, crew: '', // on: { r 운전자, v 트럭, i 자리, yaw }
  next() { const L = ['car', 'pick', 'gex'].filter(k => Vs[k].own), i = P.v ? L.indexOf(P.v.k) : -1; return !L.length ? 'car' : i >= 0 ? L[(i + 1) % L.length] : L.includes(G.lastV) ? G.lastV : L[0]; }, // 4번 키: 자동차와 트럭을 차례로
  wire() { return this.on ? [this.on.r.o, this.on.i] : null; },
  car(o) { const v = o === Net.o ? P.v : Net.by(o)?.P.v; return v && v.d.ps ? v : null; },
  of(r) { const v = r.q && !r.P.v && this.car(r.q[0]); return v && v.d.ps[r.q[1]] ? v : null; },
  free(o, v) { const T = new Set(); for (const r of Net.list()) if (r.q && r.q[0] === o) T.add(r.q[1]); return v.d.ps.map((s, i) => i).filter(i => !T.has(i)); },
  cand() {
    let b = null, bd = 4; for (const r of Net.list()) { const v = r.vis && !r.P.dead && this.car(r.o); if (!v || Math.abs(v.pos.y - P.pos.y) > 6) continue; const d = Math.hypot(v.pos.x - P.pos.x, v.pos.z - P.pos.z) - v.d.r; if (d < bd) { bd = d; b = r; } } if (!b) return null;
    const v = b.P.v, n = this.free(b.o, v).length; return [_v.set(v.pos.x, v.pos.y + v.d.seat[1] + 1.4, v.pos.z).clone(), n ? '함께 타기' : '자리 없음', () => n ? this.board(b) : toast('자리가 모두 찼습니다'), `${b.name}의 ${v.d.name}`];
  },
  board(r) { const v = r.P.v, i = this.free(r.o, v)[0]; if (i === undefined) return; this.on = { r, v, i, yaw: v.yaw }; P.yaw = v.yaw + v.d.ps[i][3]; P.ground = true; cam.idle = 0; Snd.ride(); toast(I.touch ? '짐칸에서 바로 쏠 수 있습니다. 탈것 버튼으로 내립니다' : '짐칸에서 바로 쏠 수 있습니다. F를 누르면 내립니다', 4); },
  off(q) { const o = this.on; if (!o) return; this.on = null; const v = o.v, c = Math.cos(v.yaw), s = Math.sin(v.yaw), k = v.d.ps[o.i][0] < 0 ? -1 : 1, w = v.d.r + .6; P.g.rotation.set(0, P.yaw, 0); if (q) { P.vel.set(0, 0, 0); return; } P.pos.set(v.pos.x + c * k * w - s * 1.5, P.pos.y, v.pos.z - s * k * w - c * 1.5); P.pos.y = Math.max(fY(P.pos.x, P.pos.z), P.pos.y); P.vel.set(v.vel.x * .3, 2.5, v.vel.z * .3); P.ground = false; Snd.jump(); },
  cam() { const c = this.on.v.d.cam; return [c[0] * .85, 2.5]; },
  seat(v, s) { return _rs.set(s[0], s[1], s[2]).applyQuaternion(v.g.quaternion).add(v.g.position); },
  // 지금의 P 를 자리에 앉힌다. 조준하면 일어나서 겨눈다
  sit(v, s, dt) {
    P.pos.copy(this.seat(v, s)); P.vel.copy(v.vel); P.ground = true; const aim = P.aimT > 0; P.yaw += angDiff(aim ? P.aimYaw : v.yaw + s[3], P.yaw) * (1 - Math.exp(-(aim ? 18 : 7) * dt)); P.g.position.copy(P.pos); P.g.quaternion.copy(v.g.quaternion).multiply(_rq.setFromAxisAngle(UP, P.yaw - v.yaw)); posePlayer(dt, 'foot', 0);
    const p = P.g.p, w = P.g.sw = damp(P.g.sw ?? 0, aim ? 0 : 1, 9, dt), t = U.uTime.value, sp = clamp(v.sp / 30, 0, 1), L = (o, x, z) => { o.rotation.x = lerp(o.rotation.x, x, w); o.rotation.z = lerp(o.rotation.z, z, w); };
    if (s[4]) { if (w > .01) { p.body.position.y = lerp(p.body.position.y, p.body.rest.y - .3 + Math.sin(t * 9) * .012 * sp, w); L(p.thighL, -1.5, .1); L(p.thighR, -1.5, -.1); L(p.shinL, 1.5, 0); L(p.shinR, 1.5, 0); p.body.rotation.x = lerp(p.body.rotation.x, .06, w); } }
    else { p.thighL.rotation.z += .16; p.thighR.rotation.z -= .16; p.body.position.y += Math.sin(t * 8) * .015 * sp - .03; }
  },
  tick(dt) {
    for (const r of Net.list()) { const v = this.of(r); if (!v || !r.P.g) continue; const s = v.d.ps[r.q[1]]; asAll(r, () => { this.sit(v, s, dt); const c = Math.cos(P.aimP); _rt.set(P.pos.x + Math.sin(P.aimYaw) * c * 40, P.pos.y + 1.2 + Math.sin(P.aimP) * 40, P.pos.z + Math.cos(P.aimYaw) * c * 40); aimWeapon(dt, _rt); }); }
    if (P.v && P.v.d.ps) { const n = Net.list().filter(r => r.q && r.q[0] === Net.o).map(r => r.name), k = n.join(', '); if (k !== this.crew) { if (n.length > (this.cn || 0)) toast(`함께 탄 대원: ${k}`, 3); this.crew = k; this.cn = n.length; } } else { this.crew = ''; this.cn = 0; }
    const o = this.on; if (!o) return; const r = o.r; if (!Net.R.has(r.id) || r.P.v !== o.v || r.P.dead || P.dead || G.tr || P.v) return this.off(P.dead || G.tr || P.v ? 1 : 0);
    if (Net.list().some(q => q.o < Net.o && q.q && q.q[0] === r.o && q.q[1] === o.i)) { const f = this.free(r.o, o.v)[0]; if (f === undefined) return this.off(); o.i = f; } // 같은 자리에 동시에 탔으면 옮겨 앉는다
    cam.yaw += angDiff(o.v.yaw, o.yaw); o.yaw = o.v.yaw; this.sit(o.v, o.v.d.ps[o.i], dt);
  }
};
