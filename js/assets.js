// ─────────────────────────────────────────────────────────────
// assets.js : Blender 에서 구운 모델(js/models/*.js) 디코드 & 조립
// ─────────────────────────────────────────────────────────────
const GEO = {}, PIV = {};   // GEO['car.body'], PIV['tank.turret']
async function loadModels(onp) {
  let done = 0; const total = Object.keys(window.MODELS).length;
  for (const k in window.MODELS) {
    const { man, data } = window.MODELS[k], bin = atob(data), gz = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) gz[i] = bin.charCodeAt(i);
    const buf = new Uint8Array(await new Response(new Blob([gz]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    for (const a in man) for (const pn in man[a]) {
      const [off, n, io, ni, sc, px, py, pz] = man[a][pn], P16 = new Int16Array(buf.buffer, off, n * 3), P = new Float32Array(n * 3);
      for (let i = 0; i < n * 3; i++) P[i] = P16[i] * sc;
      const N = new Int8Array(buf.buffer, off + n * 6, n * 3).slice(), rec = new Uint8Array(buf.buffer, off + n * 9, n * 6), C = new Uint8Array(n * 4), X = new Uint8Array(n * 2);
      for (let i = 0; i < n; i++) { C[i * 4] = rec[i * 6]; C[i * 4 + 1] = rec[i * 6 + 1]; C[i * 4 + 2] = rec[i * 6 + 2]; C[i * 4 + 3] = rec[i * 6 + 3]; X[i * 2] = rec[i * 6 + 4]; X[i * 2 + 1] = rec[i * 6 + 5]; }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3, true));
      g.setAttribute('aC', new THREE.BufferAttribute(C, 4, true)); g.setAttribute('aX', new THREE.BufferAttribute(X, 2, true));
      g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(buf.buffer, io, ni) : new Uint16Array(buf.buffer, io, ni), 1)); g.computeBoundingSphere();
      GEO[a + '.' + pn] = g; PIV[a + '.' + pn] = [px, py, pz];
    }
    window.MODELS[k].data = null; onp && onp(++done / total); await new Promise(r => setTimeout(r));
  }
}
// 에셋 전체를 파트 계층 없이 피벗 위치에 배치한 Group 으로 만든다. group.p.<파트> 로 접근
function M(name, mat = MAT.std) {
  const g = new THREE.Group(); g.p = {};
  for (const k in GEO) if (k.startsWith(name + '.') && !k.includes('@')) { const pn = k.slice(name.length + 1), m = mesh(GEO[k], mat); m.position.fromArray(PIV[k]); m.rest = m.position.clone(); g.p[pn] = m; g.add(m); }
  return g;
}
const reparent = (g, child, parent) => { const c = g.p[child], p = g.p[parent]; c.position.sub(p.rest); c.rest = c.position.clone(); p.add(c); };
