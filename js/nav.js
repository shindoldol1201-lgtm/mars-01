// nav.js : 길 안내 — 도로를 따라 목적지까지 가는 길 찾기, 플레이 화면의 작은 지도
const RADJ = RP.map(() => []); // 도로 점끼리의 연결 (이웃한 점, 갈림길)
RP.forEach((p, i) => {
  const link = (a, b) => { const d = Math.hypot(RP[a].x - RP[b].x, RP[a].z - RP[b].z); RADJ[a].push([b, d]); RADJ[b].push([a, d]); };
  if (RP[i + 1]?.k === p.k) link(i, i + 1); else if (p.k === 0) link(i, 0);
  const end = RP[i - 1]?.k !== p.k || RP[i + 1]?.k !== p.k; for (let j = 0; j < RP.length; j++) if (RP[j].k !== p.k && (j < i || !end) && Math.hypot(RP[j].x - p.x, RP[j].z - p.z) < 13) link(i, j);
});
// 길 밖으로 가는 값: 멀수록, 가파를수록, 물이 깊을수록 비싸다
function offCost(ax, az, bx, bz) { const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 14)), s = L / n; let c = 0, h = H(ax, az); for (let i = 1; i <= n; i++) { const y = H(ax + (bx - ax) * i / n, az + (bz - az) * i / n), g = Math.abs(y - h) / (s || 1); c += s * (g > 1 ? 8 : g > .6 ? 4 : 2.2) * (y < -.5 ? 1.6 : 1); h = y; } return c; }
function findWay(ax, az, bx, bz) {
  // 길마다 가장 가까운 점 하나씩을 드나드는 곳으로 본다
  const ports = (x, z) => { const m = {}; RP.forEach((p, i) => { const d = Math.hypot(p.x - x, p.z - z); if (!m[p.k] || d < m[p.k][1]) m[p.k] = [i, d]; }); return Object.values(m).sort((a, b) => a[1] - b[1]).slice(0, 4).map(([i]) => [i, offCost(x, z, RP[i].x, RP[i].z)]); };
  const N = RP.length, D = new Float64Array(N).fill(1e9), F = new Int32Array(N).fill(-1), done = new Uint8Array(N), out = new Map(ports(bx, bz)); let best = offCost(ax, az, bx, bz), bi = -1; const Q = []; for (const [i, c] of ports(ax, az)) { D[i] = c; Q.push(i); }
  while (Q.length) { let m = 0; for (let i = 1; i < Q.length; i++) if (D[Q[i]] < D[Q[m]]) m = i; const u = Q[m]; Q[m] = Q[Q.length - 1]; Q.pop(); if (done[u]) continue; done[u] = 1; if (D[u] >= best) break; if (out.has(u) && D[u] + out.get(u) < best) { best = D[u] + out.get(u); bi = u; } for (const [v, w] of RADJ[u]) if (D[u] + w < D[v]) { D[v] = D[u] + w; F[v] = u; Q.push(v); } }
  const W = [[bx, bz]]; for (let i = bi; i >= 0; i = F[i]) W.push([RP[i].x, RP[i].z]); W.push([ax, az]); return W.reverse();
}
const Nav = {
  way: null, at: 0, len: 0, to: null, t: 0, off: 0, mt: 0,
  // 목적지까지 길을 새로 찾는다
  plan(sel) { const g = sel ? G.wp : IN ? null : target(); this.off = 0; if (!g) { this.way = this.to = null; return; } this.to = { x: g.x, z: g.z }; this.way = findWay(P.pos.x, P.pos.z, g.x, g.z); this.at = 0; this.left(); },
  left() { const W = this.way; let l = 0; for (let i = this.at; i < W.length - 1; i++) l += Math.hypot(W[i + 1][0] - W[i][0], W[i + 1][1] - W[i][1]); return this.len = l; },
  // 지나온 만큼 지우고, 길에서 벗어나면 다시 찾는다
  track(dt) {
    const g = target(), p = P.pos; if (!g || Math.hypot(g.x - p.x, g.z - p.z) < 25) { this.way = this.to = null; return; }
    this.t -= dt; if (!this.way || Math.hypot(g.x - this.to.x, g.z - this.to.z) > 30) { if (this.t < 0 || !this.way) { this.t = 1.5; this.plan(); } return; }
    const W = this.way; let b = this.at, bd = 1e9, q = null; for (let i = this.at; i < Math.min(W.length - 1, this.at + 14); i++) { const [x, z] = W[i], dx = W[i + 1][0] - x, dz = W[i + 1][1] - z, t = clamp(((p.x - x) * dx + (p.z - z) * dz) / (dx * dx + dz * dz || 1), 0, 1), d = Math.hypot(x + dx * t - p.x, z + dz * t - p.z); if (d < bd) { bd = d; b = i; q = [x + dx * t, z + dz * t]; } }
    if (bd < 45) { this.at = b; if (q) W[b] = q; this.off = 0; } else if ((this.off += dt) > 1.6 && this.t < 0) { this.t = 3; this.plan(); }
  },
  path(x, at, w) { const W = this.way; if (!W) return; for (const [c, l] of [['#2b2028', w + 2.6], ['#d9502f', w]]) { x.strokeStyle = c; x.lineWidth = l; x.beginPath(); W.slice(this.at).forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](...at(p[0], p[1]))); x.stroke(); } },
  // 큰 지도
  draw(x, at, big) { if (!G.wp && !target()) { this.way = null; return; } if (!this.way || !this.to || G.wp && Math.hypot(G.wp.x - this.to.x, G.wp.z - this.to.z) > 1) this.plan(); this.path(x, at, big ? 4 : 3); },
  bar(gar) {
    if (!G.wp || !this.way) return; const mk = (t, c, f) => { const b = document.createElement('button'); b.textContent = t; b.className = c; b.onclick = f; return b; }, l = this.left();
    gar.prepend(mk(`안내 시작 · ${l > 999 ? (l / 1000).toFixed(1) + ' km' : Math.round(l / 10) * 10 + ' m'}`, 'p nv', () => toggleMap()), mk('안내 지우기', 'nx', () => { G.wp = null; this.way = null; Side.sel = -1; Snd.ui(); drawMap(); }));
  },
  // ── 플레이 화면의 작은 지도: 보는 방향이 위 ──
  update(dt) {
    const on = !IN && !G.cine && !G.talk && !G.pic && !P.dead; $('mini').classList.toggle('on', on); if (!on) return; this.track(dt); if ((this.mt -= dt) > 0) return; this.mt = .066; this.mini();
  },
  mini() {
    const c = $('miC'), S = c.clientWidth, q = Math.min(devicePixelRatio || 1, 2); if (!S) return; if (c.width !== Math.round(S * q)) c.width = c.height = Math.round(S * q); const x = c.getContext('2d'), R_ = S / 2, ink = '#2b2028', p = P.pos;
    this.z = damp(this.z || 150, P.v ? 210 + P.v.sp * 3 : 150, 2, .066); const k = R_ / this.z, a = cam.yaw, s = Math.sin(a), o = Math.cos(a), at = (X, Z) => { const dx = X - p.x, dz = Z - p.z; return [R_ + (dz * s - dx * o) * k, R_ - (dx * s + dz * o) * k]; };
    x.setTransform(q, 0, 0, q, 0, 0); x.clearRect(0, 0, S, S); x.save(); x.beginPath(); x.arc(R_, R_, R_ - 2, 0, TAU); x.clip(); x.fillStyle = '#6b4c50'; x.fillRect(0, 0, S, S);
    x.save(); x.translate(R_, R_); x.scale(k, k); x.transform(-o, -s, s, -o, 0, 0); x.translate(-p.x, -p.z); x.imageSmoothingQuality = 'high'; x.drawImage(mapBg ||= mapBase(), -2000, -2000, 4000, 4000); x.restore();
    x.lineJoin = x.lineCap = 'round'; const r2 = (this.z + 60) ** 2; for (const [col, w] of [[ink, 6.4], ['#f3e3c8', 4]]) { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); for (let i = 0; i < RP.length; i++) { const u = RP[i], v = RP[i + 1]?.k === u.k ? RP[i + 1] : u.k === 0 ? RP[0] : null; if (!v || (u.x - p.x) ** 2 + (u.z - p.z) ** 2 > r2) continue; x.moveTo(...at(u.x, u.z)); x.lineTo(...at(v.x, v.z)); } x.stroke(); }
    this.path(x, at, 3.6); const dot = (X, Y, r, f) => { x.beginPath(); x.arc(X, Y, r, 0, TAU); x.fillStyle = f; x.fill(); x.lineWidth = 1.8; x.strokeStyle = ink; x.stroke(); }, sq = (t, f) => { const [X, Y] = at(t.x, t.z); if (Math.hypot(X - R_, Y - R_) > R_ + 6) return; x.fillStyle = f; x.fillRect(X - 4, Y - 4, 8, 8); x.lineWidth = 1.8; x.strokeStyle = ink; x.strokeRect(X - 4, Y - 4, 8, 8); };
    if (!Net.on) { const act = active(); SITES.forEach((t, i) => sq(t, G.got.includes(i) ? '#5f9b8d' : act.includes(i) ? '#d96f4a' : '#efe2cb')); } FACS.slice(7).forEach(f => sq(f.t, '#efe2cb')); if (P.v === null || !P.v) { const v = Vs[G.lastV]; if (v && v.own && v.pos.y > -100) dot(...at(v.pos.x, v.pos.z), 3.6, '#7d95ab'); } if (Net.on) for (const r of Net.list()) if (!r.z) dot(...at(r.pos0.x, r.pos0.z), 4.2, NCOL[r.c][1]);
    x.restore();
    { const m = R_ - 9, X = R_ - s * m, Y = R_ + o * m; x.font = '400 11px "Black Han Sans",sans-serif'; x.textAlign = 'center'; x.lineWidth = 3; x.strokeStyle = ink; x.strokeText('북', X, Y + 4); x.fillStyle = '#fff6e4'; x.fillText('북', X, Y + 4); }
    const g = target(); if (g) { let [X, Y] = at(g.x, g.z); const d = Math.hypot(X - R_, Y - R_), m = R_ - 9; if (d > m) { X = R_ + (X - R_) * m / d; Y = R_ + (Y - R_) * m / d; } x.beginPath(); x.moveTo(X, Y - 7.5); x.lineTo(X + 6.4, Y); x.lineTo(X, Y + 7.5); x.lineTo(X - 6.4, Y); x.closePath(); x.fillStyle = '#d9502f'; x.fill(); x.lineWidth = 2; x.strokeStyle = ink; x.stroke(); }
    { const b = (P.v ? P.v.yaw : P.yaw) - a, u = -Math.sin(b), v = -Math.cos(b), t = (f, h) => [R_ + u * f - v * h, R_ + v * f + u * h]; x.beginPath(); x.moveTo(...t(9.5, 0)); x.lineTo(...t(-7, 6.4)); x.lineTo(...t(-3.4, 0)); x.lineTo(...t(-7, -6.4)); x.closePath(); x.fillStyle = '#fff6e4'; x.fill(); x.lineWidth = 2.2; x.strokeStyle = ink; x.stroke(); }
  }
};
