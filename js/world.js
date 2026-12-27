// ─────────────────────────────────────────────────────────────
// world.js : 한 변 4km 의 평면 맵 = 9개 지역(3x3), 도로망, 청크 지형, 소품 인스턴싱, 하늘/구름/물
// 북쪽 = -Z, 동쪽 = +X
// ─────────────────────────────────────────────────────────────
const HALF = 2000, CELL = HALF * 2 / 3, CH = 160, VIEW = 5;
const GRID = [[6, 5, 7], [4, 3, 2], [0, 1, 8]]; // 북→남, 서→동
const hx = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
// props: [이름, 청크당 개수, 최소크기, 최대크기]
const BIOMES = [
  { name: '아레스 기지 폐허', g: '#b3aaa2', g2: '#968d89', rock: '#7f7775', top: '#7f95ad', mid: '#bcc3cb', fog: '#dcd6cf', water: '#75a9a4', mob: ['crab', 'crab', 'blob'],
    props: [['scrap', 20, .7, 2], ['barrier', 3, .9, 1.1], ['rockC', 3, .6, 1.4], ['pebble', 26, .6, 1.8], ['panel', 9, .7, 1.6], ['pipe', 4.6, .8, 1.3], ['container', 3.4, .9, 1.1], ['mast', 2.2, .8, 1.2], ['solar', 3.4, .9, 1.2], ['silo', 1, .8, 1.2], ['dome', .62, .8, 1.5], ['ftower', .06, .5, .8], ['bush', 4, .6, 1.2], ['grass', 60, .5, .9]] },
  { name: '장밋빛 사구', g: '#e8c6c0', g2: '#dcafb1', rock: '#c08d95', top: '#8e9ac6', mid: '#dcc6d8', fog: '#f5ddd8', water: '#75a9a4', mob: ['blob', 'blob', 'worm'],
    props: [['ribs', 1.9, .8, 2.4], ['flower', 34, .7, 1.4], ['succ', 7, .6, 1.8], ['bush', 5, .6, 1.3], ['pebble', 7, .5, 1.2], ['rockC', 1.2, .6, 1.3], ['spire', .22, .7, 1.2], ['grass', 40, .6, 1.1]] },
  { name: '끊어진 고속도로', g: '#c4b594', g2: '#ab9a7b', rock: '#857b63', top: '#7fa3b8', mid: '#c5d3cf', fog: '#e9e4c9', water: '#75a9a4', mob: ['crab', 'blob', 'crab'],
    props: [['scrap', 13.65, .7, 1.6], ['bush', 12, .6, 1.4], ['panel', 1.2, .7, 1.2], ['rockA', 3, .6, 1.4], ['pebble', 16, .6, 1.5], ['wreck', 4.6, .9, 1.1], ['barrier', 6, .9, 1.1], ['lamp', 2.4, .9, 1.1], ['container', 3, .9, 1.1], ['grass', 900, .8, 1.7], ['silo', .3, .8, 1]] },
  { name: '붉은 돌산 협곡', g: '#b06c57', g2: '#965849', rock: '#7c3f37', top: '#5f9aa3', mid: '#afc9c0', fog: '#f0cfa9', water: '#75a9a4', mob: ['worm', 'crab', 'blob'],
    props: [['bush', 6, .6, 1.4], ['grass', 30, .6, 1.1], ['rockA', 9, .7, 2.8], ['rockB', 9.5, .7, 2.6], ['rockC', 7, .7, 2.2], ['pebble', 28, .6, 2], ['hoodoo', 8, .8, 2.8], ['spire', 3, .7, 2], ['mesaA', .95, .8, 1.8], ['mesaB', 1.15, .8, 2], ['mesaC', .6, .7, 1.5], ['arch', .7, .8, 1.6], ['cactus', 6.5, .7, 1.7]] },
  { name: '실패한 숲', g: '#8fab80', g2: '#a3a279', rock: '#7c7f68', top: '#85b3ad', mid: '#c6d8c7', fog: '#ebe9d0', water: '#75a9a4', mob: ['stalker', 'blob', 'stalker'],
    props: [['bush', 14.4, .7, 1.7], ['succ', 5.6, .7, 1.6], ['scrap', 2.1, .8, 1.4], ['treeA', 11.5, .7, 1.7], ['treeB', 11.5, .7, 1.7], ['treeC', 7.6, .7, 1.4], ['shroom', 12.8, .6, 2.6], ['rockA', 5.1, .6, 1.8], ['rockC', 3.4, .6, 1.6], ['grass', 2127.6, .7, 1.6], ['flower', 171.5, .7, 1.5], ['fern', 97.8, .6, 1.6], ['pebble', 7.14, .6, 1.4], ['spire', 0.51, .7, 1.4], ['panel', 0.61, .8, 1.2], ['dome', 0.12, .7, 1]] },
  { name: '거울 호수', g: '#cfd3c4', g2: '#b9c2b6', rock: '#8f9a9c', top: '#83b0cf', mid: '#c9dee4', fog: '#e2ebe6', water: '#6aaaa7', mob: ['ray', 'ray', 'blob'],
    props: [['bush', 9, .7, 1.4], ['pebble', 8.4, .7, 1.5], ['fern', 19.2, .6, 1.3], ['rockA', 3.4, .6, 1.8], ['rockC', 3.4, .6, 1.8], ['reed', 76.5, .7, 1.4], ['lily', 44.2, .7, 1.6], ['crystal', 5.1, .6, 2.2], ['treeA', 4.1, .7, 1.3], ['treeB', 2.5, .7, 1.2], ['grass', 549, .7, 1.4], ['flower', 57.4, .7, 1.4], ['spire', 1.19, .7, 1.8], ['arch', 0.28, .8, 1.5], ['shroom', 2.5, .6, 1.6]] },
  { name: '서리 평원', g: '#dce4ee', g2: '#c3cedf', rock: '#9596ad', top: '#7a89b2', mid: '#c1c5d8', fog: '#e4dbe5', water: '#84a3b9', mob: ['stalker', 'golem', 'blob'],
    props: [['bush', 12.6, .7, 1.5], ['scrap', 2.62, .8, 1.4], ['rockB', 2, .6, 1.8], ['snowrock', 15.3, .7, 2.6], ['ice', 10.2, .7, 2.6], ['pine', 17.9, .7, 1.7], ['crystal', 2.72, .6, 1.8], ['container', 0.68, .9, 1.1], ['mast', 1.19, .8, 1.2], ['wreck', 0.68, .9, 1.1], ['dome', 0.12, .8, 1.2], ['pebble', 7.14, .6, 1.4]] },
  { name: '아틀라스 발사장', g: '#837788', g2: '#6c6274', rock: '#564e60', top: '#525d8c', mid: '#a98ea8', fog: '#d9ae9f', water: '#75a9a4', mob: ['crab', 'crab', 'ray'],
    props: [['scrap', 9, .7, 1.6], ['panel', 1.4, .7, 1.3], ['rockB', 7, .8, 2.4], ['rockA', 6, .6, 2], ['spire', .9, .6, 1.3], ['pebble', 19.63, .6, 1.8], ['crystal', 3.2, .6, 1.8], ['container', 5, .9, 1.2], ['lamp', 3.2, .9, 1.1], ['silo', 1.5, .8, 1.3], ['barrier', 3.4, .9, 1.1], ['mast', 2.6, .8, 1.4], ['pipe', 3.4, .8, 1.3], ['ftower', .1, .5, .8]] },
  { name: '가라앉은 거주지', g: '#dcc08e', g2: '#c8a675', rock: '#a57f4f', top: '#a79f86', mid: '#dcc99c', fog: '#f0d9a0', water: '#75a9a4', mob: ['worm', 'crab', 'blob'],
    props: [['scrap', 11, .7, 1.7], ['container', 1.6, .9, 1.1], ['panel', 6, .7, 1.4], ['dome', .5, .5, 1], ['silo', .5, .7, 1], ['solar', 3.6, .9, 1.2], ['mast', 1.9, .8, 1.1], ['pebble', 14, .6, 1.5], ['rockC', 2, .6, 1.3], ['cactus', 5.5, .7, 1.4], ['succ', 6, .6, 1.5], ['grass', 30, .5, 1]] },
];
// 바위와 풀을 그 지역 땅에 맞춰 물들인다 (모델의 바탕색에 곱하는 값)
const TROCK = 'rockA rockB rockC hoodoo mesaA mesaB mesaC spire arch pebble'.split(' '), TINT = [
  { r: [.82, 1.02, 1.08], v: [.95, .86, .9] }, { r: [1.2, 1.22, 1.32], v: [1.22, .92, 1.05] }, { r: [.88, 1.1, .92], v: [1.4, 1.02, .66] },
  { r: [.98, .8, .74], v: [1.1, .9, .62] }, { r: [.8, 1.08, .92], v: [1, 1, 1] }, { r: [.95, 1.3, 1.42], v: [.92, 1.04, 1.1] },
  { r: [1, 1.2, 1.4], v: [1, 1, 1] }, { r: [.58, .74, .92], v: [.8, .72, .95] }, { r: [1.12, 1.15, .82], v: [1.3, 1.08, .66] }];
const tintOf = (n, b) => TROCK.includes(n) ? TINT[b].r : n === 'grass' || n === 'bush' || n === 'succ' || n === 'fern' ? TINT[b].v : null;
BIOMES.forEach(b => { for (const k of ['g', 'g2', 'rock', 'top', 'mid', 'fog', 'water']) b[k + 'c'] = hx(b[k]); });
// ── 도로망: 순환로 1 + 가로지르는 길 2 + 양 끝의 짧은 진입로 ──
const S0 = { x: -1560, z: 1560 };
const ROADS = [
  [[-1380, 1370], [-1010, 1230], [-640, 1330], [-260, 1240], [40, 1370], [420, 1260], [760, 1350], [1090, 1420], [1390, 1370], [1270, 1010], [1390, 640], [1290, 330], [1390, 20], [1270, -330], [1370, -690], [1250, -1010], [1370, -1370], [1010, -1260], [640, -1370], [300, -1270], [-20, -1370], [-380, -1250], [-720, -1370], [-1050, -1290], [-1370, -1370], [-1260, -1010], [-1380, -660], [-1270, -330], [-1390, 0], [-1260, 340], [-1380, 690], [-1270, 1020]],
  [[40, 1370], [-70, 1040], [90, 720], [-60, 380], [0, 0], [80, -340], [-90, -700], [60, -1040], [-20, -1370]],
  [[-1390, 0], [-1040, 90], [-690, -70], [-340, 60], [0, 0], [350, -70], [700, 80], [1050, -60], [1390, 20]],
  [[S0.x, S0.z - 14], [S0.x + 8, S0.z - 80], [-1480, 1420], [-1380, 1370]],
  [[1370, -1370], [1430, -1420], [1505, -1500]],
];
const RP = []; // 11.7m 간격의 도로 점 {x, z, ry(진행 방향), k(길 번호), x0(교차로)}
ROADS.forEach((r, k) => {
  const c = new THREE.CatmullRomCurve3(r.map(p => new V3(p[0], 0, p[1])), k === 0, 'catmullrom', .5), n = Math.round(c.getLength() / 11.7), P_ = c.getSpacedPoints(n); if (!k) P_.pop();
  P_.forEach((p, i) => { const a = P_[Math.max(0, i - 1)], b = P_[Math.min(P_.length - 1, i + 1)]; RP.push({ x: p.x, z: p.z, ry: Math.atan2(b.x - a.x, b.z - a.z), k, i }); });
});
for (const p of RP) p.x0 = p.k > 0 && RP.some(q => q.k < p.k && Math.hypot(q.x - p.x, q.z - p.z) < 10.5);
const RCH = {}; for (const p of RP) (RCH[Math.floor(p.x / CH) + ',' + Math.floor(p.z / CH)] ||= []).push(p);
// 도로까지의 거리장 (8m 격자, 100m 에서 끊음)
const RN = 560, RO = -2240, RF = new Float32Array(RN * RN).fill(100);
RP.forEach((p, i) => { const q = RP[i + 1] && RP[i + 1].k === p.k ? RP[i + 1] : p.k === 0 ? RP[0] : p, dx = q.x - p.x, dz = q.z - p.z, L = dx * dx + dz * dz || 1; const i0 = Math.max(0, Math.floor((Math.min(p.x, q.x) - 100 - RO) / 8)), i1 = Math.min(RN - 1, Math.ceil((Math.max(p.x, q.x) + 100 - RO) / 8)), j0 = Math.max(0, Math.floor((Math.min(p.z, q.z) - 100 - RO) / 8)), j1 = Math.min(RN - 1, Math.ceil((Math.max(p.z, q.z) + 100 - RO) / 8)); for (let j = j0; j <= j1; j++) for (let k = i0; k <= i1; k++) { const x = RO + k * 8 - p.x, z = RO + j * 8 - p.z, t = clamp((x * dx + z * dz) / L, 0, 1), d = Math.hypot(x - dx * t, z - dz * t), o = j * RN + k; if (d < RF[o]) RF[o] = d; } });
function roadD(x, z) { const u = (x - RO) / 8, v = (z - RO) / 8, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= RN - 1 || j >= RN - 1) return 100; const a = u - i, b = v - j, o = j * RN + i; return (RF[o] * (1 - a) + RF[o + 1] * a) * (1 - b) + (RF[o + RN] * (1 - a) + RF[o + RN + 1] * a) * b; }
// 가장 가까운 도로 점. min 을 주면 그 거리보다 먼 점 중에서 고른다
function nearRoad(x, z, min = 0) { let b = RP[0], bd = 1e9; for (const p of RP) { const d = Math.hypot(p.x - x, p.z - z); if (d >= min && d < bd) { bd = d; b = p; } } return b; }

const SITES = [
  { x: -1135, z: 1400, geo: 's_power', item: 'i_power', ped: 4.5, col: [[-4.6, -3, 2.4], [4.6, -3, 2.4], [0, -4, 3]] },
  { x: 175, z: 1575, geo: 's_antenna', item: 'i_antenna', ped: 4, col: [[0, -3, 3]] },
  { x: 1185, z: -165, geo: 's_chip', item: 'i_chip', ped: 9.5, col: [[-3.2, 1.5, 4], [3.2, 1.5, 4], [-3.2, -4, 4], [3.2, -4, 4], [0, 2.4, 3.6]] },
  { x: 135, z: -150, geo: 's_fuel', item: 'i_fuel', ped: 3, col: [[-6.4, -4.5, 2.7], [0, -4.5, 2.7], [6.4, -4.5, 2.7]] },
  { x: -1590, z: -130, geo: 's_filter', item: 'i_filter', ped: 7.5, col: [] },
  { x: -215, z: -1560, geo: 's_nav', item: 'i_nav', ped: 0, y: .5, r: 30, col: [] },
  { x: -1600, z: -1230, geo: 's_igniter', item: 'i_igniter', ped: 4, col: [[0, -4, 4.4]] },
  { x: 1540, z: -1535, geo: 'pad', r: 46, col: [[-11.5, 0, 2.6]] },
];
SITES.forEach(t => { const n = nearRoad(t.x, t.z); t.r = t.r || 42; t.yaw = Math.atan2(n.x - t.x, n.z - t.z); });
// 부품이 없는 시설: 조립동(발사대 옆), 기록 보관소(가라앉은 거주지)
const FSITE = [{ x: 1660, z: -1660, r: 40, yaw: Math.atan2(-120, 125) }, { x: 1590, z: 1590, r: 40, yaw: 0 }]; { const t = FSITE[1], n = nearRoad(t.x, t.z); t.yaw = Math.atan2(n.x - t.x, n.z - t.z); }
// 보스 싸움터: 길에서 떨어진 넓은 평지. 순서는 보스 번호 (고속도로와 발사장은 따로 정한다)
const BARS = { cret: { x: -1525, z: 1025 }, skole: { x: -475, z: 750 }, memo: { x: 875, z: 925 }, drag: { x: -825, z: 300 }, tex: { x: 425, z: -425 }, snoex: { x: -1725, z: -1525 }, manta: { x: -475, z: -1550, y: -.3 } }, BR = 125, BL = Object.values(BARS);
const NOFLAT = [{ x: S0.x + 14, z: S0.z + 12, r: 14 }];
// 지역마다 하나씩 서 있는 거대 대기 처리탑: [x, z, 크기]. 어디서나 보이는 길잡이
const TOWERS = [[-1010, 1610, 1.5], [350, 960, 1.35], [960, 330, 1.7], [-330, 330, 1.5], [-960, -330, 1.4], [420, -1010, 1.8], [-1010, -1610, 1.6], [1060, -1610, 1.9], [1660, 1010, 1.3]];
// 손으로 놓은 소품: 고가도로 잔해, 모래에 묻힌 마을
const FIX = [];
RP.forEach(p => { if (p.k === 0 && p.x > 1100 && Math.abs(p.z) < 640 && p.i % 4 === 0 && noise(p.i * .37, 9) > -.55) { const s = -1, x = p.x + Math.cos(p.ry) * 38 * s, z = p.z - Math.sin(p.ry) * 38 * s; if (SITES.every(t => Math.hypot(t.x - x, t.z - z) > 42) && roadD(x, z) > 20) FIX.push({ n: 'bridge', x, z, s: 1, ry: p.ry, dy: -.4 }); } });
{ const r = rng(42); for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const x = 1590 + i * 47 + (r() - .5) * 14, z = 1590 + j * 47 + (r() - .5) * 14, k = r(); if (Math.hypot(i, j) > 3.7 || Math.hypot(x - 1590, z - 1590) < 58) continue; if (k < .62) FIX.push({ n: 'dome', x, z, s: lerp(.55, 1.25, r()), ry: r() * TAU, dy: -lerp(.6, 4.6, r()) }); else if (k < .8) FIX.push({ n: 'silo', x, z, s: lerp(.7, 1.1, r()), ry: r() * TAU, dy: -lerp(.5, 4, r()) }); else for (const q of [-4, 3]) FIX.push({ n: 'container', x: x + q, z: z + q * .6, s: 1, ry: r() * TAU, dy: -r() }); FIX.push({ n: 'lamp', x: x + 21, z: z + 20, s: 1, ry: r() * TAU, dy: -.4 }); } }
{ const r = rng(77), K_ = ['shroom', 'fern', 'crystal', 'flower', 'treeC', 'flower', 'fern', 'shroom', 'treeB', 'fern']; for (let i = 0; i < 110; i++) { const a = i * 2.4, d = 20 + 34 * Math.sqrt((i + .5) / 110), n = K_[i % 10]; if (n[0] === 't') continue; FIX.push({ n, x: 960 + Math.sin(a) * d, z: -860 + Math.cos(a) * d, s: n === 'shroom' ? .5 + r() * .7 : n === 'crystal' ? .5 + r() * .9 : .8 + r() * .9, ry: r() * TAU, dy: -.08 }); } }
const FCH = {}; for (const f of FIX) (FCH[Math.floor(f.x / CH) + ',' + Math.floor(f.z / CH)] ||= []).push(f);

// 지역 혼합: 경계 90m 에서 이웃과 섞인다. 모서리에서는 최대 4개
const _b = { n: 0, i: [0, 0, 0, 0], w: [0, 0, 0, 0] }, _ax = [[0, 0, 0], [0, 0, 0]], BB = .07;
function axis(o, v) { const f = clamp(v, 0, 2.999), c = Math.floor(f), u = f - c; if (u > 1 - BB && c < 2) { o[0] = c; o[1] = c + 1; o[2] = sstep(1 - BB, 1 + BB, u); } else if (u < BB && c > 0) { o[0] = c - 1; o[1] = c; o[2] = sstep(-BB, BB, u); } else { o[0] = o[1] = c; o[2] = 0; } }
function biomeAt(x, z) {
  axis(_ax[0], (x + HALF + noise(x * .008 + 50, z * .008) * 50 + noise(x * .0021 + 7, z * .0026) * 260) / CELL); axis(_ax[1], (z + HALF + noise(x * .008, z * .008) * 50 + noise(x * .0026 + 31, z * .0021) * 260) / CELL); const [a, c, t] = _ax[0], [d, e, u] = _ax[1]; _b.n = 0;
  const put = (j, i, w) => { if (w > 0) { _b.i[_b.n] = GRID[j][i]; _b.w[_b.n++] = w; } }; put(d, a, (1 - t) * (1 - u)); if (t) put(d, c, t * (1 - u)); if (u) put(e, a, (1 - t) * u); if (t && u) put(e, c, t * u); return _b;
}
const bioAt = (x, z) => { const b = biomeAt(x, z); let k = 0; for (let i = 1; i < b.n; i++) if (b.w[i] > b.w[k]) k = i; return b.i[k]; };
function hBiome(i, x, z, a) { // a: 도로에서 멀수록 1
  const R_ = i === 5 ? 0 : 2 + noise(x / 310 + 40, z / 310) * 8 + sstep(.05, .6, noise(x / 150 + 9, z / 150 + 4)) * 15 * a; // 도로까지 오르내리는 완만한 땅 + 들판의 언덕
  switch (i) {
    case 0: return 9 + R_ + noise(x / 95, z / 95) * 5 * a + noise(x / 34, z / 34) * 1.2 * a;
    case 1: { const w = noise(x / 160, z / 160) * 60, r = 1 - Math.abs(Math.sin((z * .7 + x * .45 + w) / 48)); return 8.5 + R_ + (r * r * 16 + noise(x / 120, z / 120) * 5) * (.15 + .85 * a); }
    case 2: return 10 + R_ * .4 + noise(x / 130, z / 130) * 2.4 * a + noise(x / 38, z / 38) * .5 * a; // 탁 트인 평지
    case 3: { const n = noise(x / 105 + 5, z / 105) * .7 + noise(x / 44, z / 44 + 9) * .3, t = sstep(.02, .11, n) * 18 + sstep(.24, .33, n) * 18 + sstep(.43, .52, n) * 15; return 10 + R_ + t * a * a + noise(x / 60, z / 60) * 2.5 * a; }
    case 4: return 10 + R_ + noise(x / 85, z / 85) * 6.5 * (.2 + .8 * a) + noise(x / 32, z / 32) * 1.5 * a;
    case 5: { const n = noise(x / 90 + 3, z / 90 + 1) * .7 + noise(x / 36, z / 36) * .3; return -3.6 + sstep(.12, .5, n) * 8 * (.25 + .75 * a) + noise(x / 28, z / 28) * .5; }
    case 6: { const r = 1 - Math.abs(noise(x / 130, z / 130)); return 9 + R_ + r * r * r * 17 * a * a + noise(x / 60, z / 60) * 3 * a; }
    case 8: { const r = 1 - Math.abs(Math.sin((x * .8 - z * .3 + noise(x / 140, z / 140) * 50) / 60)); return 9 + R_ + r * r * 5 * a + noise(x / 80, z / 80) * 3.5 * a + noise(x / 26, z / 26) * .6 * a; }
    default: return 9 + R_ + noise(x / 120, z / 120) * 3 * a + noise(x / 36, z / 36) * .7 * a;
  }
}
function H0(x, z) {
  const a = sstep(5, 60, roadD(x, z)), b = biomeAt(x, z); let h = 0; for (let k = 0; k < b.n; k++) h += hBiome(b.i[k], x, z, a) * b.w[k];
  const e = Math.max(Math.abs(x), Math.abs(z)); if (e > 1880) h += sstep(1880, 2180, e) * 80 * (1 + .4 * noise(x / 70, z / 70)); // 맵 가장자리의 산줄기
  return h;
}
const AREN = { x: -1530, z: -400, r: 30 }; // 고철 투기장 터
NOFLAT.push(...FSITE, AREN); SITES.forEach(t => { if (t.y === undefined) t.y = Math.max(3, H0(t.x, t.z)); });
NOFLAT.forEach(t => t.y = H0(t.x, t.z)); const FLATS = [...SITES, ...NOFLAT];
for (const t of BL) if (t.y === undefined) { let s = 0; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, r = i & 1 ? 60 : 130; s += H0(t.x + Math.sin(a) * r, t.z + Math.cos(a) * r); } t.y = Math.max(3, s / 24 - 2); }
// 코어가 폭발한 자리: 둥글게 패인 분화구 (f 는 바닥 높이)
const CR = { x: 960, z: -860, s: 1.25 }; CR.y = Math.max(19, H0(CR.x, CR.z)); CR.f = CR.y - 13;
function H(x, z) {
  if (IN) return IN.h(x, z);
  let h = H0(x, z);
  for (const t of FLATS) { const dz = z - t.z; if (dz > 80 || dz < -80) continue; const dx = x - t.x; if (dx > 80 || dx < -80) continue; const d = Math.sqrt(dx * dx + dz * dz); if (d < t.r * 1.7) h = lerp(t.y, h, sstep(t.r * .8, t.r * 1.7, d)); }
  for (const t of BL) { const dx = x - t.x, dz = z - t.z; if (dx > 200 || dx < -200 || dz > 200 || dz < -200) continue; const d = Math.sqrt(dx * dx + dz * dz); if (d < 200) h = lerp(t.y + noise(x * .05, z * .05) * .12, h, sstep(BR + 6, 200, d)); }
  const u = x - CR.x, v = z - CR.z; if (u < 160 && u > -160 && v < 160 && v > -160) { const d = Math.sqrt(u * u + v * v); if (d < 160) { const a = noise(u * .035 + 9, v * .035) * 4 * sstep(40, 80, d); h = lerp(CR.f + noise(u * .09, v * .09) * .35 + (21 + a) * sstep(44, 92, d), h, sstep(90, 158, d)); } }
  return h;
}
const nrm = (x, z, o, e = 1.2) => o.set(H(x - e, z) - H(x + e, z), 2 * e, H(x, z - e) - H(x, z + e)).normalize();

// ── 소품 정의: r=충돌 반경, far=그리는 거리, lod=고품질 거리 ──
// 모양대로 막는 물체. 숫자: 길에서 이만큼 떨어진 것만 막는다 (0 은 언제나)
const SOLID = { rockA: 0, rockB: 0, rockC: 0, hoodoo: 0, cactus: 0, ribs: 15, mesaA: 0, mesaB: 0, mesaC: 0, spire: 0, arch: 0, treeA: 0, treeB: 0, treeC: 0, shroom: 0, crystal: 0, ice: 0, snowrock: 0, pine: 0, panel: 9, pipe: 0, container: 0, mast: 0, lamp: 0, wreck: 0, barrier: 0, solar: 0, silo: 0, dome: 0, bridge: 0 }, _vb = {};
const PROP = {
  pebble: { far: 150, lod: 26 }, scrap: { far: 170, lod: 34 }, bush: { far: 210, lod: 36, sway: 1 }, grass: { far: 78, lod: 20, sway: 1 }, flower: { far: 100, lod: 24, sway: 1 }, fern: { far: 130, lod: 30, sway: 1 }, reed: { far: 170, lod: 30, water: 1, sway: 1 }, lily: { far: 200, lod: 34, water: 2 },
  rockA: { r: 1, h: 1.2 }, rockB: { r: .8, h: 2.1 }, rockC: { r: 1.35, h: .7 }, hoodoo: { r: 1, h: 5 }, succ: { far: 190, lod: 40 }, cactus: { r: .5, h: 3, far: 380 }, ribs: { lod: 160 },
  mesaA: { r: 13, h: 25, big: 1 }, mesaB: { r: 11, h: 35, big: 1 }, mesaC: { r: 18, h: 16, big: 1 }, spire: { r: 3.2, h: 20, big: 1 }, arch: { r: 0, big: 1, legs: 1 },
  treeA: { r: .5, h: 8 }, treeB: { r: .45, h: 6 }, treeC: { r: .4, h: 8 }, shroom: { r: .4, h: 3 }, crystal: { r: .8, h: 3 }, ice: { r: 1.3, h: 4 }, snowrock: { r: 1.35, h: 1.4 }, pine: { r: .45, h: 6 },
  panel: { far: 380 }, pipe: { r: 1.1, h: 1.2 }, container: { r: 2.1, h: 2.6 }, mast: { r: .35, h: 9 }, lamp: { r: .25, h: 6 }, wreck: { r: 1.6, h: 1.4 }, barrier: { r: .9, h: 1 }, solar: { r: .3, h: 2 },
  silo: { r: 3.4, h: 9, big: 1, lod: 90 }, dome: { r: 9.3, h: 9, big: 1, lod: 90 }, ftower: { r: 14, h: 90, big: 1 }, slab: { lod: 60 }, bridge: { r: 0, big: 1, pil: 1 },
};
// 주먹으로 부술 수 있는 것 (값은 파편 색, 1 이면 땅 색)
const ROCKS = { rockA: 1, rockB: 1, rockC: 1, hoodoo: 1, snowrock: '#dfe6ef', crystal: '#b59ad0', ice: '#cfe2f0', barrier: '#c9bba4', container: '#a5634c' };
const World = {
  chunks: new Map(), queue: [], last: new V3(1e9, 0, 0), lastC: '', statics: [], tod: .27, bio: 0,
  init(scene) {
    this.scene = scene; this.tg = new THREE.Group(); scene.add(this.tg);
    for (const k in PROP) {
      const P = PROP[k]; P.far = P.far || 880; P.lod = P.lod || (P.big ? 230 : 95); P.im = [];
      for (const L of [0, 1, 2]) { const g = GEO[k + '.body' + (L ? '@' + L : '')] || GEO[k + '.body@1'] || GEO[k + '.body']; P.im.push(this.mkInst(g, P.sway ? MAT.sway : MAT.std, 64, L < 2)); }
    }
    // 물
    this.water = mesh(new THREE.PlaneGeometry(2600, 2600).rotateX(-Math.PI / 2), MAT.water, false); this.water.geometry.setAttribute('aC', new THREE.Float32BufferAttribute(new Float32Array(16).fill(0), 4)); this.water.geometry.setAttribute('aX', new THREE.Float32BufferAttribute([.1, 1, .1, 1, .1, 1, .1, 1], 2)); scene.add(this.water);
    // 지평선까지 깔리는 바닥판
    const rg = new THREE.RingGeometry(760, 4000, 48, 1).rotateX(-Math.PI / 2), n = rg.attributes.position.count; rg.setAttribute('aC', new THREE.Float32BufferAttribute(new Float32Array(n * 4), 4)); rg.setAttribute('aX', new THREE.Float32BufferAttribute(new Float32Array(n * 2).fill(.2), 2)); this.ring = mesh(rg, mkMat(0), false); scene.add(this.ring);
    this.sky(scene); this.landmarks(scene);
  },
  mkInst(g, mat, cap, sh) { const m = new THREE.InstancedMesh(g, mat, cap); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3); m.frustumCulled = false; m.count = 0; if (sh) m.layers.enable(1); this.scene.add(m); return m; },
  sky(scene) {
    const m = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { ...U, uMoon: { value: 0 } },
      vertexShader: `out vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);}`,
      fragmentShader: `layout(location=0) out vec4 oC;layout(location=1) out vec4 oN;in vec3 vD;uniform vec3 uTop,uMid,uFog,uSun;uniform float uNight,uTime;${GLSL_NOISE}
void main(){vec3 d=normalize(vD);float y=d.y;vec3 c=mix(uFog,uMid,smoothstep(.0,.2,y));c=mix(c,uTop,smoothstep(.14,.62,y));
 // 붓자국 같은 얇은 구름 띠
 vec2 q=d.xz/(max(y,0.)+.16)*vec2(.9,1.5)+vec2(3.,7.);float w=vn(q+vec2(uTime*.004,0.))*.6+vn(q*2.7)*.4;float b=smoothstep(.6,.63,w)*smoothstep(.02,.1,y)*(1.-smoothstep(.3,.5,y));c=mix(c,mix(uFog,vec3(1.,.98,.95),.6*(1.-uNight)),b*.42*(1.-.6*uNight));
 // 태양/달: 동심원 무리 (뫼비우스)
 float a=acos(clamp(dot(d,uSun),-1.,1.));vec3 sc=mix(vec3(1.,.97,.86),vec3(.93,.95,1.),uNight);float r=mix(.045,.036,uNight);
 c=mix(c,sc,.13*(1.-smoothstep(.16,.163,a)));c=mix(c,sc,.18*(1.-smoothstep(.095,.098,a)));c=mix(c,sc,1.-smoothstep(r,r+.0025,a));
 // 포보스
 vec3 pd=normalize(vec3(-.62,.42,-.66));float p=acos(clamp(dot(d,pd),-1.,1.));if(p<.062){float l=dot(normalize(d-pd*cos(.0)+pd*.03),normalize(uSun-pd*.4));vec3 pc=mix(mix(uTop,uFog,.55),vec3(1.,.95,.88),smoothstep(-.02,.0,l)*.6);float cr=smoothstep(.62,.66,vn(d.xy*90.));pc*=1.-.1*cr;c=mix(pc,c,.28);if(p>.0595)c*=.72;}
 // 별 + 지구
 vec3 g=floor(d*170.);float s=h21(g.xy+g.z*7.3);vec3 f=fract(d*170.)-.5;c+=uNight*step(.993,s)*(1.-smoothstep(.05,.3,length(f)))*smoothstep(.05,.2,y);
 float e=acos(clamp(dot(d,normalize(vec3(.2,.5,-.8))),-1.,1.));c=mix(c,vec3(.55,.86,1.),(1.-smoothstep(.004,.0065,e))*(.45+.55*uNight));
 oC=vec4(c,1.);oN=vec4(.5,.5,.5,0.);}` });
    const d = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 20), m); d.frustumCulled = false; d.renderOrder = -10; scene.add(d);
    this.clouds = ['cloudA', 'cloudB', 'cloudC'].map(k => { const im = new THREE.InstancedMesh(GEO[k + '.body'], MAT.cloud, 8); im.frustumCulled = false; scene.add(im); return im; }); const r = rng(5);
    this.cl = this.clouds.map((im, k) => Array.from({ length: 8 }, () => { const s = lerp(5, 12, r()); return { a: r() * TAU, d: lerp(1500, 3000, r()), y: k === 1 ? lerp(180, 620, r()) : lerp(-20, 260, r() * r()), s: k === 1 ? s * .7 : s, sp: lerp(.0004, .0012, r()) }; }));
  },
  landmarks(scene) {
    const r = rng(77); this.lm = []; this.lmG = new THREE.Group(); scene.add(this.lmG);
    const put = (n, x, z, s, y, ry = r() * 6) => { const m = mesh(GEO[n + '.body@1'] || GEO[n + '.body'], MAT.far, false); m.scale.setScalar(s); m.position.set(x, y, z); m.rotation.y = ry; m.updateMatrix(); m.matrixAutoUpdate = false; this.lmG.add(m); this.lm.push(m); };
    for (let q = -2500; q < 2500; q += 150) for (let sd = 0; sd < 4; sd++) { // 맵 바깥을 두르는 돌산
      const o = lerp(2230, 2950, r()), v = q + r() * 90, x = [v, v, -o, o][sd], z = [-o, o, v, v][sd], b = bioAt(x, z);
      const n = b === 4 ? pick0(r, ['mesaA', 'mesaC', 'arch']) : b === 5 ? pick0(r, ['spire', 'arch', 'mesaB']) : pick0(r, ['mesaA', 'mesaB', 'mesaC', 'mesaB']);
      put(n, x, z, lerp(4, 10, r()) * (n === 'spire' ? 2 : 1), -10);
    }
    for (const [x, z, k] of TOWERS) { put('ftower', x, z, k, H(x, z) - 3); { const g = new THREE.Object3D(); g.position.copy(this.lm.at(-1).position); g.rotation.copy(this.lm.at(-1).rotation); g.scale.setScalar(k); g.updateMatrixWorld(true); this.statics.push(Solid.put(Solid.prep('ftower'), g.matrixWorld)); } }
  },
  // ── 청크 ──
  build(cx, cz, hi) {
    const seg = hi ? 64 : 20, n = seg + 3, st = CH / seg, x0 = cx * CH, z0 = cz * CH, hs = new Float32Array(n * n), N = n * n;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) hs[j * n + i] = H(x0 + (i - 1) * st, z0 + (j - 1) * st);
    const P = new Float32Array(N * 3), Nn = new Float32Array(N * 3), C = new Uint8Array(N * 4), R_ = new Uint8Array(N * 3), at = (i, j) => hs[clamp(j, 0, n - 1) * n + clamp(i, 0, n - 1)];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const k = j * n + i, ci = clamp(i, 1, n - 2), cj = clamp(j, 1, n - 2), sk = ci !== i || cj !== j, x = x0 + (ci - 1) * st, z = z0 + (cj - 1) * st;
      P[k * 3] = x; P[k * 3 + 1] = at(ci, cj) - (sk ? 5 : 0); P[k * 3 + 2] = z;
      _v.set(at(ci - 1, cj) - at(ci + 1, cj), 2 * st, at(ci, cj - 1) - at(ci, cj + 1)).normalize(); Nn[k * 3] = _v.x; Nn[k * 3 + 1] = _v.y; Nn[k * 3 + 2] = _v.z;
      const b = biomeAt(x, z), m = sstep(-.25, .3, noise(x / 55 + 3, z / 55) * .7 + noise(x / 17, z / 17) * .3);
      for (let q = 0; q < 3; q++) { let g = 0, o = 0; for (let e = 0; e < b.n; e++) { const A = BIOMES[b.i[e]]; g += lerp(A.gc[q], A.g2c[q], m) * b.w[e]; o += A.rockc[q] * b.w[e]; } C[k * 4 + q] = 255 * clamp(g, 0, 1); R_[k * 3 + q] = 255 * clamp(o, 0, 1); }
    }
    const I = new Uint16Array((n - 1) * (n - 1) * 6); let q = 0; for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, b = a + 1, c = a + n, d = c + 1; I[q++] = a; I[q++] = c; I[q++] = b; I[q++] = b; I[q++] = c; I[q++] = d; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Nn, 3)); g.setAttribute('aC', new THREE.BufferAttribute(C, 4, true)); g.setAttribute('aR', new THREE.BufferAttribute(R_, 3, true)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere();
    const m = mesh(g, MAT.terrain, hi); this.tg.add(m); return m;
  },
  // small=true 는 풀·자갈 같은 근거리 소품만 (가까운 청크에서만 생성)
  scatter(cx, cz, small) {
    const r = rng(cx * 73856093 ^ cz * 19349663 ^ (small ? 991 : 0)), out = [], cols = [], x0 = cx * CH, z0 = cz * CH, bi = biomeAt(x0 + 80, z0 + 80), mix = bi.i.slice(0, bi.n), wt = bi.w.slice(0, bi.n), c = new THREE.Color(), nn = new V3(), up = new V3(0, 1, 0), q2 = new THREE.Quaternion();
    if (Math.max(Math.abs(x0 + 80), Math.abs(z0 + 80)) > 2300) return small ? out : { out, cols };
    const add = (n, x, z, s, ry, y, tilt = 0, tint) => {
      const P = PROP[n]; _q.setFromEuler(_e.set(0, ry, 0)); if (tilt) { nrm(x, z, nn, 2.5); q2.setFromUnitVectors(up, nn); const id = new THREE.Quaternion(); q2.slerp(id, 1 - tilt); _q.premultiply(q2); }
      _m.compose(_v.set(x, y, z), _q, _s.set(s, s * lerp(.88, 1.14, r()), s)); const t = [lerp(.92, 1.06, r()), lerp(.92, 1.06, r()), lerp(.92, 1.06, r())]; if (tint) for (let q = 0; q < 3; q++) t[q] *= tint[q];
      out.push({ n, x, z, m: _m.toArray(), c: t });
      if (SOLID[n] !== undefined) { if (!SOLID[n] || roadD(x, z) > SOLID[n]) { const c = Solid.put(Solid.prep(n), _m); c.x = x; c.z = z; cols.push(c); } return; }
      if (P.r) cols.push({ x, z, r: P.r * s, y: y + P.h * s }); if (P.legs) for (const k of [-1, 1]) cols.push({ x: x + Math.cos(ry) * 14 * s * k, z: z - Math.sin(ry) * 14 * s * k, r: 4.6 * s, y: y + 8 * s });
      if (P.pil) for (const a of [-2.8, 2.8]) for (const b of [-8, 7]) cols.push({ x: x + Math.cos(ry) * a + Math.sin(ry) * b, z: z - Math.sin(ry) * a + Math.cos(ry) * b, r: 1.15, y: y + 8 });
    };
    for (let w = 0; w < mix.length; w++) {
      const f = wt[w], B = BIOMES[mix[w]];
      for (const [n, cnt, a, b] of B.props) {
        const P = PROP[n]; if (P.far < 300 !== !!small) continue; let k = cnt * f; k = Math.floor(k) + (r() < k % 1 ? 1 : 0);
        for (let i = 0; i < k; i++) {
          const x = x0 + r() * CH, z = z0 + r() * CH, s = lerp(a, b, r() * r()), y = H(x, z), rd = roadD(x, z); let ry = r() * TAU;
          if (rd < (P.r || (P.legs ? 6 : 0)) * s + (P.r ? 9 : 5.5) && !(P.legs && rd < 5)) continue; if (P.far < 300 && Math.max(Math.abs(x), Math.abs(z)) > 2040) continue;
          if (P.legs && rd < 12) ry = nearRoad(x, z).ry; if (P.legs && [-14, 14].some(k => roadD(x + Math.cos(ry) * k * s, z - Math.sin(ry) * k * s) < 4.6 * s + 4)) { for (let q = 0; q < 4; q++) r(); continue; } // 다리가 길을 막는 아치는 세우지 않는다
          let bad = false; for (const t of FLATS) if (Math.hypot(x - t.x, z - t.z) < t.r * .95 + (P.r || 0) * s) bad = true; if (P.r && Math.hypot(x - CR.x, z - CR.z) < 104 + P.r * s) bad = true; if ((SOLID[n] !== undefined || P.big) && Math.hypot(x - CR.x, z - CR.z) < 90) bad = true; if (P.r || SOLID[n] !== undefined || P.big) for (const t of BL) if (Math.hypot(x - t.x, z - t.z) < BR + 4 + (P.r || 4) * s) bad = true; if (P.r) for (const t of TOWERS) if (Math.hypot(x - t[0], z - t[1]) < 17 * t[2] + P.r * s) bad = true; if (bad) continue;
          if (P.water === 2) { if (y > -.6) continue; } else if (P.water) { if (y > .8 || y < -1.7) continue; } else if (y < .7) { if (!(P.big && y > -4)) continue; }
          if (!P.big && !P.water && !P.sway) { nrm(x, z, nn, 1.5); if (nn.y < .82) continue; }
          if ((n === 'grass' || n === 'fern' || n === 'flower') && noise(x / 26, z / 26) < -.25) continue;
          add(n, x, z, s, ry, P.water === 2 ? .02 : y - (P.big ? 1.2 * s : .05 * s), P.big || P.h > 2 || P.sway || P.water ? 0 : .8, tintOf(n, mix[w]));
        }
      }
    }
    if (small) return out;
    // 부서진 도로: 지역마다 남아 있는 비율이 다르다
    const keep = [.62, .3, .86, .45, .36, 0, .4, .9, .4], key = cx + ',' + cz;
    for (const p of RCH[key] || []) {
      if (p.x0 || Math.hypot(p.x - S0.x, p.z - S0.z) < 26 || Math.hypot(p.x - SITES[7].x, p.z - SITES[7].z) < 44) continue; const { x, z } = p, b = bioAt(x, z), hw = b === 2 || b === 7, gap = noise(p.i * .15 + p.k * 31, 4.2) > (hw ? -.5 : -.05);
      if (r() > keep[b] * (gap ? 1.25 : .35)) continue; const y = H(x, z); if (y < .8) continue;
      add('slab', x + (r() - .5) * .5, z + (r() - .5) * .5, 1, p.ry + (r() - .5) * .05, y + .04 + r() * .04, 1); if (hw && r() < .3) { const sd = (r() < .5 ? -1 : 1) * 6.4, lx = x + Math.cos(p.ry) * sd, lz = z - Math.sin(p.ry) * sd; add('lamp', lx, lz, 1, p.ry + (sd > 0 ? Math.PI : 0), H(lx, lz), 0); }
    }
    for (const f of FCH[key] || []) add(f.n, f.x, f.z, f.s, f.ry, H(f.x, f.z) + f.dy, 0);
    if (this.gone.size) { const g = o => !this.gone.has(o.x.toFixed(2) + ',' + o.z.toFixed(2)); return { out: out.filter(g), cols: cols.filter(g) }; }
    return { out, cols };
  },
  update(p, dt, first) {
    if (IN) { this.ring.position.set(p.x, IY - 1.2, p.z); this.cloudT(p); this.moodIn(); return; }
    const cx = Math.floor(p.x / CH), cz = Math.floor(p.z / CH), key = cx + ',' + cz; let changed = false;
    if (key !== this.lastC) {
      this.lastC = key; this.queue = [];
      for (let j = -VIEW; j <= VIEW; j++) for (let i = -VIEW; i <= VIEW; i++) { if (i * i + j * j > 31) continue; const d = Math.max(Math.abs(i), Math.abs(j)); this.queue.push({ x: cx + i, z: cz + j, hi: d <= 1, d: i * i + j * j }); }
      this.queue.sort((a, b) => a.d - b.d);
      for (const [k, c] of this.chunks) if (Math.max(Math.abs(c.cx - cx), Math.abs(c.cz - cz)) > VIEW + 1) { this.tg.remove(c.mesh); c.mesh.geometry.dispose(); this.chunks.delete(k); }
    }
    const t0 = performance.now();
    while (this.queue.length && (first || performance.now() - t0 < 5)) {
      const q = this.queue.shift(), k = q.x + ',' + q.z; let c = this.chunks.get(k);
      if (c && c.hi === q.hi) continue; if (c && c.hi && !q.hi) { if (this.chunks.size < 200 && q.d < 9) continue; }
      const m = this.build(q.x, q.z, q.hi); if (c) { this.tg.remove(c.mesh); c.mesh.geometry.dispose(); c.mesh = m; c.hi = q.hi; } else { c = { cx: q.x, cz: q.z, hi: q.hi, mesh: m, ...this.scatter(q.x, q.z) }; this.chunks.set(k, c); changed = true; }
    }
    for (const c of this.chunks.values()) { const d = Math.max(Math.abs(c.cx - cx), Math.abs(c.cz - cz)); if (d > 2) c.sm = null; else if (!c.sm && (first || performance.now() - t0 < 4)) { c.sm = this.scatter(c.cx, c.cz, true); changed = true; } }
    if (first || Math.hypot(p.x - this.last.x, p.z - this.last.z) > 14 || Math.abs(angDiff(R.camYaw(), this.yaw || 0)) > .2 || (changed && !this.queue.length)) this.instances(p);
    // 분위기: 지역 + 시간
    this.tod = (this.tod + dt / 840) % 1; this.mood(p, first ? 1 : 1 - Math.exp(-dt * .8));
    const sx = Math.round(p.x / 40) * 40, sz = Math.round(p.z / 40) * 40; this.water.position.set(sx, 0, sz); this.ring.position.set(p.x, 1.5, p.z);
    this.cloudT(p);
  },
  cloudT(p) {
    this.clouds.forEach((im, k) => { this.cl[k].forEach((c, i) => { const a = c.a + U.uTime.value * c.sp; _m.compose(_v.set(p.x + Math.sin(a) * c.d, c.y, p.z + Math.cos(a) * c.d), _q.setFromEuler(_e.set(0, a, 0)), _s.set(c.s, c.s, c.s)); im.setMatrixAt(i, _m); }); im.instanceMatrix.needsUpdate = true; });
  },
  instances(p) {
    this.last.copy(p); const L = {}; for (const k in PROP) L[k] = [[], [], []]; const cy = this.yaw = R.camYaw(), fx = Math.sin(cy), fz = Math.cos(cy), ex = R.cam.position.x, ez = R.cam.position.z, all = this.wide || G.state !== 'play';
    for (const c of this.chunks.values()) { const dx = Math.max(Math.abs(c.cx * CH + 80 - p.x) - 80, 0), dz = Math.max(Math.abs(c.cz * CH + 80 - p.z) - 80, 0), cd = Math.hypot(dx, dz); for (const A of [c.out, c.sm]) if (A) for (const o of A) { const P = PROP[o.n], far = P.big ? P.far : P.far * R.fm, lod = P.lod * R.lm; if (cd > far) continue; const d = Math.hypot(o.x - p.x, o.z - p.z); if (d < far) { if (!all && d > 58) { const qx = o.x - ex, qz = o.z - ez, f = qx * fx + qz * fz, sd = Math.abs(qx * fz - qz * fx); if (sd > f * R.tanH + 34 + (P.big ? 14 : 0)) continue; } L[o.n][d < lod ? 0 : d < lod * 2.1 ? 1 : 2].push(o); } } }
    for (const k in PROP) for (const l of [0, 1, 2]) {
      const P = PROP[k], A = L[k][l]; let im = P.im[l]; if (A.length > im.instanceMatrix.count) { this.scene.remove(im); im.dispose(); im = P.im[l] = this.mkInst(im.geometry, im.material, Math.ceil(A.length * 1.4), l < 2); }
      im.count = A.length; im.visible = A.length > 0; const M_ = im.instanceMatrix.array, C = im.instanceColor.array; for (let i = 0; i < A.length; i++) { M_.set(A[i].m, i * 16); C.set(A[i].c, i * 3); } im.instanceMatrix.needsUpdate = im.instanceColor.needsUpdate = true;
    }
  },
  // 실내: 안개는 옅게, 햇빛은 천장 구멍으로 비스듬히
  moodIn() { U.uSun.value.set(.42, .84, .34).normalize(); U.uFogD.value = 210; const n = this.night; U.uLight.value.setRGB(lerp(1.12, .6, n), lerp(1.02, .7, n), lerp(.86, 1, n)); U.uShade.value.setRGB(.6, .56, .68); },
  mood(p, k) {
    const bw = biomeAt(p.x, p.z), av = f => { let v = 0; for (let e = 0; e < bw.n; e++) v += f(bw.i[e]) * bw.w[e]; return v; }; let bk = 0; for (let e = 1; e < bw.n; e++) if (bw.w[e] > bw.w[bk]) bk = e; this.bio = bw.i[bk];
    const a = this.tod * TAU, el = Math.sin(a) + .3, night = sstep(.02, -.2, el), dusk = sstep(.42, .08, Math.abs(el - .06)) * (1 - night * .6); this.night = night;
    const day = el > -.09, ang = day ? a : a + Math.PI; U.uSun.value.set(Math.cos(ang) * .85, Math.max(Math.abs(Math.sin(ang)), .34), -.38 + .2 * Math.cos(ang)).normalize();
    const mixc = (o, ka, nightC, nk, duskC, dk) => { const c = o.value, N = hx0(nightC), D = hx0(duskC); const st = Ev.storm * .85, SC = hx0('#c99a78'); const f = i => lerp(lerp(lerp(av(e => BIOMES[e][ka][i]), D[i], dusk * dk), N[i], night * nk), SC[i] * (1 - night * .55), ka === 'waterc' ? st * .3 : st); c.r = lerp(c.r, f(0), k); c.g = lerp(c.g, f(1), k); c.b = lerp(c.b, f(2), k); };
    mixc(U.uTop, 'topc', '#232642', .92, '#666999', .5); mixc(U.uMid, 'midc', '#393f66', .9, '#c998a2', .6); mixc(U.uFog, 'fogc', '#565b85', .86, '#eab99a', .55); mixc(U.uWater, 'waterc', '#384e73', .75, '#6e8e9d', .4);
    const s3 = (o, d, du, n) => { for (const [i, q] of [[0, 'r'], [1, 'g'], [2, 'b']]) o.value[q] = lerp(o.value[q], lerp(lerp(d[i], du[i], dusk), n[i], night), k); };
    s3(U.uLight, [1.03, 1.0, .95], [1.06, .91, .81], [.56, .64, .95]); s3(U.uShade, [.62, .54, .66], [.58, .47, .62], [.31, .35, .62]); U.uNight.value = lerp(U.uNight.value, night, k);
    const f = [600, 680, 760, 640, 480, 760, 460, 680, 430]; U.uFogD.value = lerp(U.uFogD.value, lerp(av(e => f[e]), 130, Ev.storm), k);
    const c = this.ring.geometry.attributes.aC; const g = i => av(e => (e === 5 ? BIOMES[e].waterc : BIOMES[e].gc)[i]); if (Math.abs(c.array[0] - g(0)) + Math.abs(c.array[2] - g(2)) > .01) { for (let i = 0; i < c.count; i++) c.setXYZW(i, g(0), g(1), g(2), 0); c.needsUpdate = true; }
  },
  // 부술 수 있는 바위: 가까운 것 찾기, 부수기 (한 번 부순 것은 다시 나타나지 않는다)
  gone: new Set(),
  rock(x, z, r) { if (IN) return null; let b = null, bd = 1e9; const cx = Math.floor(x / CH), cz = Math.floor(z / CH); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const c = this.chunks.get((cx + i) + ',' + (cz + j)); if (c) for (const o of c.out) if (ROCKS[o.n]) { const d = Math.hypot(o.x - x, o.z - z); if (d < r && d < bd) { bd = d; b = { o, c, x: o.x, z: o.z, d }; } } } return b; },
  smash(x, z, r, quiet) {
    if (IN) return 0; let n = 0; const cx = Math.floor(x / CH), cz = Math.floor(z / CH); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const c = this.chunks.get((cx + i) + ',' + (cz + j)); if (c) for (let k = c.out.length - 1; k >= 0; k--) { const o = c.out[k]; if (!ROCKS[o.n]) continue; const s = Math.hypot(o.m[0], o.m[1], o.m[2]), P_ = PROP[o.n]; if (Math.hypot(o.x - x, o.z - z) > r + (quiet ? 0 : P_.r * s)) continue; n++; c.out.splice(k, 1); for (let q = c.cols.length - 1; q >= 0; q--) if (c.cols[q].x === o.x && c.cols[q].z === o.z) c.cols.splice(q, 1); this.gone.add(o.x.toFixed(2) + ',' + o.z.toFixed(2)); if (quiet || n > 7) continue; const y = o.m[13], h = P_.h * s, col = ROCKS[o.n] === 1 ? G.dustC() : ROCKS[o.n]; for (let q = 0; q < 12; q++) FX.add('a', o.x + rand(-1, 1) * s, y + rand(.2, h), o.z + rand(-1, 1) * s, rand(-7, 7), rand(3, 9), rand(-7, 7), rand(.12, .4) * Math.min(s, 2), rand(.7, 1.3), col, { g: 20, grow: .7, drag: .3 }); FX.dust(o.x, y + h * .4, o.z, G.dustC(), 8, 4, .6); } }
    if (n) { this.last.x = 1e9; if (!quiet) { Snd.boom(.6); G.shake = Math.max(G.shake, .35); G.hs = Math.max(G.hs || 0, .05); } } return n;
  },
  // 원기둥 충돌: pos 를 밀어내고 부딪힌 깊이를 반환
  collide(pos, r, hi = 2.1) {
    if (IN) return IN.collide(pos, r);
    let hit = 0; const cx = Math.floor(pos.x / CH), cz = Math.floor(pos.z / CH);
    const test = c => { if (pos.y > c.y) return; if (c.sh) { if (Math.abs(pos.x - c.x) < c.r + r && Math.abs(pos.z - c.z) < c.r + r) hit = Math.max(hit, Solid.push(c, pos, r, .5, hi)); return; } if (c.hw) { const dx = pos.x - c.x, dz = pos.z - c.z; if (Math.abs(dx) + Math.abs(dz) > (c.r + r) * 1.5) return; const u = dx * c.c - dz * c.s, v = dx * c.s + dz * c.c, qx = clamp(u, -c.hw, c.hw), qz = clamp(v, -c.hd, c.hd); let eu = u - qx, ev = v - qz; const d = Math.hypot(eu, ev); if (d >= r) return; if (d > 1e-4) { eu *= (r - d) / d; ev *= (r - d) / d; } else if (c.hw - Math.abs(u) < c.hd - Math.abs(v)) { eu = Math.sign(u || 1) * (c.hw + r - Math.abs(u)); ev = 0; } else { ev = Math.sign(v || 1) * (c.hd + r - Math.abs(v)); eu = 0; } pos.x += eu * c.c + ev * c.s; pos.z += -eu * c.s + ev * c.c; hit = Math.max(hit, r - d); return; } const dx = pos.x - c.x, dz = pos.z - c.z, R_ = c.r + r, d2 = dx * dx + dz * dz; if (d2 < R_ * R_ && d2 > 1e-6) { const d = Math.sqrt(d2), k = (R_ - d) / d; pos.x += dx * k; pos.z += dz * k; hit = Math.max(hit, R_ - d); } };
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const c = this.chunks.get((cx + i) + ',' + (cz + j)); if (c) for (const q of c.cols) test(q); }
    for (const q of this.statics) if (!q.co || Net.on) test(q); for (const q of Fauna.cols) test(q);
    for (const k of VK) { const v = Vs[k], b = VBOX[k]; if (!v || v === P.v || b[2] < 1 || k === 'board' || k === 'kick' || Math.abs(v.pos.x - pos.x) > 9 || Math.abs(v.pos.z - pos.z) > 9 || pos.y < v.pos.y - 4) continue; _vb.x = v.pos.x; _vb.z = v.pos.z; _vb.hw = b[0]; _vb.hd = b[1]; _vb.r = b[0] + b[1]; _vb.c = Math.cos(v.yaw); _vb.s = Math.sin(v.yaw); _vb.y = v.pos.y + b[2]; test(_vb); }
    const L = HALF - 25; if (Math.abs(pos.x) > L) { pos.x = clamp(pos.x, -L, L); hit = 1; } if (Math.abs(pos.z) > L) { pos.z = clamp(pos.z, -L, L); hit = 1; } return hit;
  }
};
const pick0 = (r, a) => a[r() * a.length | 0]; const _hc = {}; const hx0 = h => _hc[h] || (_hc[h] = hx(h));
