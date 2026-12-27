// audio.js : 파일 없이 WebAudio 로 합성하는 효과음 + 앰비언트 음악
const Snd = {
  on: true, init() {
    if (this.c) { this.c.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = this.c = new C();
    this.m = c.createGain(); this.m.gain.value = this.on ? .5 : 0; const cp = c.createDynamicsCompressor(); this.m.connect(cp).connect(c.destination);
    const L = c.sampleRate * 2, b = this.nb = c.createBuffer(1, L, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < L; i++) d[i] = Math.random() * 2 - 1;
    // 잔향
    const ir = c.createBuffer(2, c.sampleRate * 3, c.sampleRate); for (let k = 0; k < 2; k++) { const q = ir.getChannelData(k); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 3); } this.rv = c.createConvolver(); this.rv.buffer = ir; const rg = c.createGain(); rg.gain.value = .35; this.rv.connect(rg).connect(this.m);
    // 바람
    const w = c.createBufferSource(); w.buffer = b; w.loop = true; const wf = c.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 380; wf.Q.value = .6; this.wg = c.createGain(); this.wg.gain.value = .05; w.connect(wf).connect(this.wg).connect(this.m); w.start(); this.wf = wf;
    // 호버 엔진
    this.eg = c.createGain(); this.eg.gain.value = 0; const ef = this.ef = c.createBiquadFilter(); ef.type = 'lowpass'; ef.frequency.value = 400; this.eo = [1, 1.505, 2.01].map((r, i) => { const o = c.createOscillator(); o.type = i ? 'triangle' : 'sawtooth'; o.frequency.value = 60 * r; o._r = r; o.connect(ef); o.start(); return o; }); ef.connect(this.eg).connect(this.m);
    this.forge(c); this.nt = c.currentTime + .5; this.bar = 0; setInterval(() => this.music(), 400);
  },
  // 철컹: 무거운 발이 닿는 쿵, 쇠판이 우는 소리, 조금 늦게 물리는 걸쇠를 미리 섞어 둔다. 위잉은 관절 모터
  forge(c) {
    const S = c.sampleRate, mk = (d, fn) => { const b = c.createBuffer(1, S * d | 0, S), q = b.getChannelData(0); let m = 0; fn(q); for (const v of q) m = Math.max(m, Math.abs(v)); for (let i = 0; i < q.length; i++) q[i] *= .9 / m * Math.min(1, (q.length - i) / (S * .02)); return b; }, N = () => Math.random() * 2 - 1;
    this.ck = [0, 1, 2, 3].map(j => mk(.62, q => {
      const f = 205 + j * 17, ring = [[1, 1, 11], [1.51, .8, 13], [2.27, .72, 15], [2.93, .5, 18], [4.18, .42, 23], [5.63, .3, 30], [7.9, .2, 40]].map(([r, a, k]) => [f * r * (1 + N() * .025), a, k, Math.random() * 6]), t2 = .085 + j * .012; let lp = 0, l2 = 0, hp = 0;
      for (let i = 0; i < q.length; i++) { const t = i / S, u = t - t2, n = N(); lp += (n - lp) * .03; l2 += (n - l2) * .35; hp = n - l2; let v = Math.sin(TAU * (62 * t + 1.5 * (1 - Math.exp(-t * 28)))) * Math.exp(-t * 15) * 1.7 + lp * Math.exp(-t * 26) * 5 + hp * Math.exp(-t * 95) * .9; for (const [w, a, k, p] of ring) { v += Math.sin(TAU * w * t + p) * a * Math.exp(-t * k) * .42; if (u > 0) v += Math.sin(TAU * w * 1.34 * u + p) * a * Math.exp(-u * k * 1.5) * .34; } if (u > 0) v += hp * Math.exp(-u * 120) * .7; q[i] = Math.tanh(v * .8); }
    }));
    this.sv = mk(.3, q => { let p = 0, lp = 0; for (let i = 0; i < q.length; i++) { const t = i / S, e = Math.sin(Math.PI * Math.min(1, t / .28)); p += (150 + 210 * e) / S; lp += ((p % 1 * 2 - 1) * .8 + Math.sin(TAU * p * 3.02) * .35 + N() * .12 - lp) * .22; q[i] = lp * e; } });
  },
  play_(b, v, r = 1, rv = 1) { const c = this.c; if (!c || !b || v < .004) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = r; g.gain.value = v; s.connect(g); g.connect(this.m); if (rv) g.connect(this.rv); s.start(); },
  clank(v = .5, r = 1) { if (this.ck) this.play_(this.ck[this.ci = ((this.ci || 0) + 1 + (Math.random() * 2 | 0)) % 4], v, r * rand(.95, 1.06)); }, servo(v = .1, r = 1) { this.play_(this.sv, v, r * rand(.92, 1.1), 0); },
  toggle() { this.on = !this.on; if (this.m) this.m.gain.value = this.on ? .5 : 0; return this.on; },
  music() { // 느린 패드 + 드문 아르페지오
    const c = this.c; if (!c || c.state !== 'running' || this.nt > c.currentTime + 2) return; const fight = window.G?.fight > 0; const P = [[45, 57, 60, 64, 71], [41, 53, 60, 64, 69], [48, 55, 59, 64, 67], [43, 55, 57, 62, 69]][this.bar++ % 4], D = fight ? 4 : 7, t = this.nt; this.nt += D;
    const hz = n => 440 * 2 ** ((n - 69) / 12);
    P.forEach((n, i) => { for (const dt of [-4, 5]) { const o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter(); o.type = i ? 'triangle' : 'sine'; o.frequency.value = hz(n); o.detune.value = dt; f.type = 'lowpass'; f.frequency.value = 900; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(i ? .022 : .05, t + D * .35); g.gain.linearRampToValueAtTime(0, t + D * 1.25); o.connect(f).connect(g); g.connect(this.m); g.connect(this.rv); o.start(t); o.stop(t + D * 1.3); } });
    const N = fight ? 16 : 6; for (let i = 0; i < N; i++) if (fight || Math.random() < .55) this.tone(hz(P[1 + (Math.random() * 4 | 0)] + 12), fight ? .18 : 1.4, 'sine', .035, t + i * D / N, 0, true);
    if (fight) for (let i = 0; i < 8; i++) this.noise(.12, i % 2 ? 1800 : 160, .12, t + i * D / 8);
  },
  tone(f, d, type = 'sine', v = .1, t, slide = 0, rv) { const c = this.c; if (!c) return; t = t || c.currentTime; const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(this.m); if (rv) g.connect(this.rv); o.start(t); o.stop(t + d); },
  noise(d, f, v, t, type = 'lowpass', to) { const c = this.c; if (!c) return; t = t || c.currentTime; const s = c.createBufferSource(), g = c.createGain(), q = c.createBiquadFilter(); s.buffer = this.nb; q.type = type; q.frequency.setValueAtTime(f, t); if (to) q.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(q).connect(g); g.connect(this.m); g.connect(this.rv); s.start(t, Math.random()); s.stop(t + d); },
  shot(k) { if (k === 'blast') { this.tone(720, .12, 'square', .045, 0, .3); } else if (k === 'cannon') { this.noise(.5, 700, .5, 0, 'lowpass', 60); this.tone(120, .4, 'sine', .4, 0, .3); } else { this.noise(.3, 1600, .22, 0, 'lowpass', 200); this.tone(260, .18, 'triangle', .14, 0, .4); } },
  boom(v = 1) { this.noise(.9, 1100, .5 * v, 0, 'lowpass', 50); this.tone(95, .5, 'sine', .35 * v, 0, .3); },
  hit() { this.tone(180, .1, 'square', .06, 0, .5); }, hurt() { this.tone(140, .25, 'sawtooth', .12, 0, .5); this.noise(.15, 900, .2); },
  jump() { this.noise(.18, 700, .1, 0, 'bandpass', 1600); }, step() { this.noise(.07, 420, .05); },
  get() { [0, 4, 7, 12, 16].forEach((n, i) => this.tone(440 * 2 ** (n / 12), .7, 'triangle', .1, this.c && this.c.currentTime + i * .09, 0, true)); },
  ride() { [0, 7, 12].forEach((n, i) => this.tone(220 * 2 ** (n / 12), .3, 'triangle', .09, this.c && this.c.currentTime + i * .06, 0, true)); },
  chirp() { for (let i = 0; i < 4; i++) this.tone(rand(900, 2100), .07, 'sine', .035, this.c && this.c.currentTime + i * .07, rand(.7, 1.5)); },
  door() { this.noise(.45, 500, .22, 0, 'bandpass', 1500); this.tone(90, .3, 'triangle', .12, 0, 1.6); }, lever() { this.noise(.12, 1200, .3); this.tone(150, .18, 'square', .07, 0, .5); }, power() { this.tone(55, 1.8, 'sawtooth', .12, 0, 2); this.tone(110, 1.8, 'triangle', .12, 0, 2); this.noise(1.2, 300, .2); }, alarm() { for (let i = 0; i < 4; i++) this.tone(i % 2 ? 620 : 820, .35, 'square', .06, this.c && this.c.currentTime + i * .36); }, wind(v) { if (this.wg) this.wg.gain.setTargetAtTime(v, this.c.currentTime, .4); },
  ui() { this.tone(660, .08, 'triangle', .07); },
  engine(on, sp, boost, base = 60) { if (!this.c) return; const t = this.c.currentTime; this.eg.gain.setTargetAtTime(on ? .035 + sp * .05 : 0, t, .15); const f = base * (1 + sp * 1.1 + (boost ? .35 : 0)); this.eo.forEach(o => o.frequency.setTargetAtTime(f * o._r, t, .12)); this.ef.frequency.setTargetAtTime(260 + sp * 900, t, .15); this.wg.gain.setTargetAtTime(.04 + sp * .16, t, .3); this.wf.frequency.setTargetAtTime(340 + sp * 700, t, .3); }
};
