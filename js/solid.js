// solid.js : 물체의 실제 모양으로 막는 충돌.
// 모델을 높이별로 얇게 썰어 거리 지도(가장 가까운 표면까지의 거리, 안쪽은 음수)를 만들어 두고 그 값을 읽어 밀어낸다.
const Solid = {
  S: {}, q: [],
  // cut: 이 높이 아래는 막지 않고 딛고 올라선다(낮은 바닥판), up: 올라설 수 있는 높이
  // parts: [[geometry, matrix|null], …]
  shape(key, parts, o_) {
    if (this.S[key]) return this.S[key]; const P = [], v = new V3(); let n = 0; for (const [g] of parts) n += g.index ? g.index.count : g.attributes.position.count;
    const T = new Float32Array(n * 3); let o = 0; for (const [g, m] of parts) { const p = g.attributes.position, I = g.index; for (let i = 0, c = I ? I.count : p.count; i < c; i++) { v.fromBufferAttribute(p, I ? I.getX(i) : i); if (m) v.applyMatrix4(m); T[o++] = v.x; T[o++] = v.y; T[o++] = v.z; } }
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < T.length; i += 3) { x0 = Math.min(x0, T[i]); x1 = Math.max(x1, T[i]); y0 = Math.min(y0, T[i + 1]); y1 = Math.max(y1, T[i + 1]); z0 = Math.min(z0, T[i + 2]); z1 = Math.max(z1, T[i + 2]); }
    const W = Math.max(x1 - x0, z1 - z0), c = clamp(W / 90, .1, .5), mg = Math.max(c * 3, Math.min(2.6, W)), s = { key, T, c, x0: x0 - mg, z0: z0 - mg, w: Math.ceil((x1 - x0 + mg * 2) / c) + 1, h: Math.ceil((z1 - z0 + mg * 2) / c) + 1, y0, y1, hs: clamp((y1 - y0) / 12, .5, 2.5), cut: -1e9, up: 0, sl: [], ...o_, R: Math.hypot(Math.max(-x0, x1), Math.max(-z0, z1)) };
    s.b0 = Math.min(0, y0); s.nl = Math.max(1, Math.ceil((y1 - s.b0) / s.hs)); return this.S[key] = s;
  },
  // 물체 하나: 놓인 자리의 행렬과 모양
  put(sh, m) { const e = m.elements, s = Math.hypot(e[0], e[1], e[2]); return { x: e[12], z: e[14], r: sh.R * s, y: e[13] + sh.y1 * Math.hypot(e[4], e[5], e[6]) + .6, sh, m: m.clone(), v: m.clone().invert(), s }; },
  group(g, key, o) { g.updateMatrixWorld(true); const q = g.matrixWorld.clone().invert(), L = []; g.traverse(o => { if (o.isMesh && !o.isInstancedMesh) L.push([o.geometry, q.clone().multiply(o.matrixWorld)]); }); return this.put(this.shape(key, L, o), g.matrixWorld); },
  slice(s, i) {
    if (s.sl[i]) return s.sl[i]; const { w, h, c, x0, z0, T } = s, a = s.b0 + i * s.hs, b = a + s.hs, F = new Uint8Array(w * h), top = !s.top && (s.top = new Float32Array(w * h).fill(-1e9));
    // 높이 띠에 걸리는 삼각형을 칸에 칠한다
    const clip = (P, y, up) => { const O = []; for (let k = 0; k < P.length; k++) { const p = P[k], q = P[(k + 1) % P.length], ip = up ? p[1] >= y : p[1] <= y, iq = up ? q[1] >= y : q[1] <= y; if (ip) O.push(p); if (ip !== iq) { const t = (y - p[1]) / (q[1] - p[1]); O.push([p[0] + (q[0] - p[0]) * t, y, p[2] + (q[2] - p[2]) * t]); } } return O; };
    const fill = (A, B, C, f) => { const l = Math.max(Math.hypot(B[0] - A[0], B[2] - A[2]), Math.hypot(C[0] - A[0], C[2] - A[2]), Math.hypot(C[0] - B[0], C[2] - B[2])), n = Math.max(1, Math.ceil(l / (c * .7))); for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const u = i / n, v = j / n, t = 1 - u - v; f((Math.round((A[0] * t + B[0] * u + C[0] * v - x0) / c)) + w * Math.round((A[2] * t + B[2] * u + C[2] * v - z0) / c), A[1] * t + B[1] * u + C[1] * v); } };
    for (let k = 0; k < T.length; k += 9) {
      const A = [T[k], T[k + 1], T[k + 2]], B = [T[k + 3], T[k + 4], T[k + 5]], C = [T[k + 6], T[k + 7], T[k + 8]]; if (top) fill(A, B, C, (q, y) => { if (y > top[q]) top[q] = y; });
      const lo = Math.min(A[1], B[1], C[1]), hi = Math.max(A[1], B[1], C[1]); if (lo > b || hi < Math.max(a, s.cut)) continue; let P = [A, B, C]; if (lo < Math.max(a, s.cut)) P = clip(P, Math.max(a, s.cut), true); if (hi > b) P = clip(P, b, false); for (let q = 1; q + 1 < P.length; q++) fill(P[0], P[q], P[q + 1], q_ => { F[q_] = 1; });
    }
    // 바깥에서 물을 부어 닿지 않는 칸은 속으로 본다
    const St = [0]; F[0] = 2; while (St.length) { const k = St.pop(), x = k % w; if (x > 0 && !F[k - 1]) { F[k - 1] = 2; St.push(k - 1); } if (x < w - 1 && !F[k + 1]) { F[k + 1] = 2; St.push(k + 1); } if (k >= w && !F[k - w]) { F[k - w] = 2; St.push(k - w); } if (k < w * h - w && !F[k + w]) { F[k + w] = 2; St.push(k + w); } }
    const D = new Float32Array(w * h), ot = this.edt(F, w, h, true), inn = this.edt(F, w, h, false); let any = 0; for (let k = 0; k < D.length; k++) { if (F[k] !== 2) any = 1; D[k] = (F[k] === 2 ? Math.sqrt(ot[k]) - .5 : .5 - Math.sqrt(inn[k])) * c; } return s.sl[i] = { D, any };
  },
  edt(F, w, h, solid) { // 가장 가까운 칸까지 거리의 제곱
    const I = 1e6, G_ = new Float32Array(w * h), n = Math.max(w, h), f = new Float32Array(n), v = new Int32Array(n), z = new Float32Array(n + 1); for (let k = 0; k < G_.length; k++) G_[k] = (F[k] !== 2) === solid ? 0 : I;
    const run = (o, st, N) => { for (let i = 0; i < N; i++) f[i] = G_[o + i * st]; let k = 0; v[0] = 0; z[0] = -1e9; z[1] = 1e9; for (let q = 1; q < N; q++) { let s; do { const p = v[k]; s = (f[q] + q * q - f[p] - p * p) / (2 * (q - p)); } while (s <= z[k] && --k >= 0); k++; v[k] = q; z[k] = s; z[k + 1] = 1e9; } k = 0; for (let q = 0; q < N; q++) { while (z[k + 1] < q) k++; const p = v[k]; G_[o + q * st] = (q - p) * (q - p) + f[p]; } };
    for (let x = 0; x < w; x++) run(x, w, h); for (let y = 0; y < h; y++) run(y * w, 1, w); return G_;
  },
  // 거리와 바깥쪽 방향 (물체 좌표)
  gx: 0, gz: 0, at(s, D, x, z) {
    const u = (x - s.x0) / s.c, v = (z - s.z0) / s.c, cu = clamp(u, .001, s.w - 1.001), cv = clamp(v, .001, s.h - 1.001), i = cu | 0, j = cv | 0, a = cu - i, b = cv - j, k = j * s.w + i, p = D[k], q = D[k + 1], r = D[k + s.w], t = D[k + s.w + 1], d = (p * (1 - a) + q * a) * (1 - b) + (r * (1 - a) + t * a) * b;
    this.gx = ((q - p) * (1 - b) + (t - r) * b) / s.c; this.gz = ((r - p) * (1 - a) + (t - q) * a) / s.c; const ex = (u - cu) * s.c, ez = (v - cv) * s.c; return ex || ez ? d + Math.hypot(ex, ez) : d;
  },
  // 몸통 높이(lo~hi)에서 pos 를 r 만큼 밀어낸다. 부딪힌 깊이를 돌려준다
  push(c, pos, r, lo, hi) {
    const s = c.sh, e = c.v.elements; let hit = 0; for (let it = 0; it < 3; it++) {
      const x = pos.x, y = pos.y + lo, z = pos.z, lx = e[0] * x + e[4] * y + e[8] * z + e[12], ly = e[1] * x + e[5] * y + e[9] * z + e[13], lz = e[2] * x + e[6] * y + e[10] * z + e[14], y2 = ly + (hi - lo) * Math.hypot(e[4], e[5], e[6]); if (ly > s.y1) return hit;
      const a = clamp(Math.floor((ly - s.b0) / s.hs), 0, s.nl - 1), b = clamp(Math.floor((y2 - s.b0) / s.hs), a, s.nl - 1); let bd = 1e9, gx = 0, gz = 0; for (let i = a; i <= b; i++) { const L = this.slice(s, i); if (!L.any) continue; const d = this.at(s, L.D, lx, lz); if (d < bd) { bd = d; gx = this.gx; gz = this.gz; } }
      const D = r - bd * c.s; if (D <= .002) return hit; const m = c.m.elements; let nx = m[0] * gx + m[8] * gz, nz = m[2] * gx + m[10] * gz, l = Math.hypot(nx, nz); if (l < 1e-4) { nx = x - c.x; nz = z - c.z; l = Math.hypot(nx, nz) || 1; } pos.x += nx / l * D; pos.z += nz / l * D; hit = Math.max(hit, D);
    } return hit;
  },
  dist(c, x, y, z) { const s = c.sh, e = c.v.elements, ly = e[1] * x + e[5] * y + e[9] * z + e[13]; if (ly > s.y1 || ly < s.b0) return 1e9; const L = this.slice(s, clamp(Math.floor((ly - s.b0) / s.hs), 0, s.nl - 1)); return L.any ? this.at(s, L.D, e[0] * x + e[4] * y + e[8] * z + e[12], e[2] * x + e[6] * y + e[10] * z + e[14]) * c.s : 1e9; },
  top(c, x, y, z) { const s = c.sh, e = c.v.elements, m = c.m.elements; if (!s.top) this.slice(s, 0); const i = Math.round((e[0] * x + e[4] * y + e[8] * z + e[12] - s.x0) / s.c), j = Math.round((e[2] * x + e[6] * y + e[10] * z + e[14] - s.z0) / s.c); if (i < 0 || j < 0 || i >= s.w || j >= s.h) return -1e9; const t = s.top[j * s.w + i]; return t < -1e8 ? t : m[13] + t * Math.hypot(m[4], m[5], m[6]); },
  // 가까운 물체들
  each(x, z, R_, f) { const cx = Math.floor(x / CH), cz = Math.floor(z / CH); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const c = World.chunks.get((cx + i) + ',' + (cz + j)); if (c) for (const q of c.cols) if (q.sh && Math.abs(q.x - x) < q.r + R_ && Math.abs(q.z - z) < q.r + R_) f(q); } for (const q of World.statics) if (q.sh && Math.abs(q.x - x) < q.r + R_ && Math.abs(q.z - z) < q.r + R_) f(q); },
  // 딛고 설 수 있는 윗면. up: 이만큼까지는 걸어서 올라선다
  floor(x, y, z, up = .45) { let g = -1e9; if (IN) return g; this.each(x, z, 0, c => { const t = this.top(c, x, y, z); if (t <= y + Math.max(up, c.sh.up) && t > g) g = t; }); return g; },
  // 점이 물체 속인지 (총알)
  inside(p) { if (IN) return false; let h = false; this.each(p.x, p.z, 0, c => { if (!h && p.y < c.y && this.dist(c, p.x, p.y, p.z) < 0) h = true; }); return h; },
  // a 에서 b 로 가다 막히는 비율 (카메라)
  L: [], ray(a, b, r) { const L = this.L; L.length = 0; const D = a.distanceTo(b); if (IN || D < .01) return 1; this.each((a.x + b.x) / 2, (a.z + b.z) / 2, D / 2 + r, c => { if (c.r > 1.5) L.push(c); }); if (!L.length) return 1; let t = 0; for (let k = 0; k < 48; k++) { const q = t / D, x = lerp(a.x, b.x, q), y = lerp(a.y, b.y, q), z = lerp(a.z, b.z, q); let d = 1e9; for (const c of L) if (y < c.y) d = Math.min(d, this.dist(c, x, y, z)); if (d < r) return k ? q : 1; t += clamp(d - r, .12, .6); if (t >= D) return 1; } return 1; },
  // o 에서 d 쪽으로 나아가다 처음 닿는 겉면까지의 거리 (조준)
  hit(o, d, t0, t1) {
    if (IN) return t1; const L = this.L, n = (t0 + t1) / 2, h = d.x * d.x + d.z * d.z; L.length = 0; this.each(o.x + d.x * n, o.z + d.z * n, (t1 - t0) / 2 * Math.sqrt(h) + 1, c => { const t = h > 1e-6 ? clamp(((c.x - o.x) * d.x + (c.z - o.z) * d.z) / h, t0, t1) : t0; if (Math.hypot(o.x + d.x * t - c.x, o.z + d.z * t - c.z) < c.r) L.push(c); });
    let b = t1; for (const c of L) { const m = h > 1e-6 ? ((c.x - o.x) * d.x + (c.z - o.z) * d.z) / h : t0, w = h > 1e-6 ? c.r / Math.sqrt(h) : t1; let t = Math.max(t0, m - w); const e = Math.min(b, m + w); for (let k = 0; k < 90 && t < e; k++) { const y = o.y + d.y * t, q = y < c.y ? this.dist(c, o.x + d.x * t, y, o.z + d.z * t) : 1; if (q < .03) { b = t; break; } t += clamp(q, .12, 1.2); } } return b;
  },
  // 자주 만나는 모양은 여유 있을 때 한 겹씩 미리 만들어 둔다
  warm() { for (let n = 0; n < 40 && this.q.length; n++) { const [s, i] = this.q.shift(); if (s.sl[i] || i >= s.nl) continue; this.slice(s, i); return; } },
  prep(k, n = 3, o) { if (this.S[k]) return this.S[k]; const s = this.shape(k, [[GEO[k + '.body'], null]], o); for (let i = 0; i < n; i++) this.q.push([s, i]); return s; }
};
// 이동하는 물체의 몸통: [반너비, 반길이, 키]
const VBOX = { bike: [.55, 1.7, 1.2], car: [1.2, 2.5, 1.9], tank: [1.9, 2.8, 2.4], pick: [1.5, 3.1, 2.1], gex: [1.75, 4.7, 3.2], robot: [1.5, 1, 4.6], walker: [1.5, 1.2, 5.5], board: [.55, 1, 1.9], kick: [.5, .9, 1.9], kope: [1.25, 2.3, 2.9] };
