// audio.js : WebAudio 로 합성하는 효과음 (로봇 발소리와 오토바이만 녹음 파일: wav.js) + 앰비언트 음악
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
  // 로봇 발소리: 녹음 파일. 다음 발을 디디면 앞 소리의 꼬리를 짧게 줄여 겹쳐 웅웅거리지 않게 한다
  forge(c) { const get = (k, f) => { const s = atob(WAV[k]), b = new Uint8Array(s.length); for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i); c.decodeAudioData(b.buffer, f, () => { }); }; get('step', q => { this.sb = q; }); get('rev', q => { this.mr = q; }); get('loop', q => { const s = this.mo = c.createBufferSource(), g = this.mg = c.createGain(); s.buffer = q; s.loop = true; g.gain.value = 0; s.connect(g).connect(this.m); s.start(); }); },
  // 오토바이: 타거나 부스터를 켤 때 부르릉, 달리는 동안은 속도에 따라 높아지는 엔진
  moto(on, sp, boost) { const c = this.c; if (!c || !this.mo || !this.mr) return; const t = c.currentTime; if (on && (!this.mt || boost && !this.mb) && !(t < this.mw)) { const s = c.createBufferSource(), g = c.createGain(); s.buffer = this.mr; s.playbackRate.value = this.mt ? 1.12 : 1; g.gain.value = .5; s.connect(g).connect(this.m); s.start(); this.ms = g; this.mw = t + 2.2; } if (!on && this.mt && this.ms) this.ms.gain.setTargetAtTime(0, t, .08);
    this.mt = on; this.mb = boost; this.mg.gain.setTargetAtTime(on ? t < this.mw - .9 ? .08 : .13 + sp * .16 : 0, t, on ? .25 : .12); this.mo.playbackRate.setTargetAtTime(.55 + sp * .65 + (boost ? .14 : 0), t, .18); },
  stomp(v = .8, r = 1, own) { const c = this.c; if (!c || !this.sb || v < .01) return; if (own && this.sg) this.sg.gain.setTargetAtTime(0, c.currentTime + .02, .09); const s = c.createBufferSource(), g = c.createGain(); s.buffer = this.sb; s.playbackRate.value = r * rand(.97, 1.03); g.gain.value = v; s.connect(g).connect(this.m); s.start(); if (own) this.sg = g; },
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
  engine(on, sp, boost, base = 60, moto) { if (!this.c) return; this.moto(!!(on && moto), Math.min(sp, 1.4), boost); const t = this.c.currentTime; this.eg.gain.setTargetAtTime(on && !moto ? .035 + sp * .05 : 0, t, .15); const f = base * (1 + sp * 1.1 + (boost ? .35 : 0)); this.eo.forEach(o => o.frequency.setTargetAtTime(f * o._r, t, .12)); this.ef.frequency.setTargetAtTime(260 + sp * 900, t, .15); this.wg.gain.setTargetAtTime(.04 + sp * .16, t, .3); this.wf.frequency.setTargetAtTime(340 + sp * 700, t, .3); }
};
