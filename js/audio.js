// Sonido 100% generado en el navegador (no usa archivos de audio)

// ======================================================================
//  AJUSTES DE VOLUMEN  (0 = silencio, 1 = nivel original, puedes pasar de 1)
// ======================================================================
const VOL = {
  general:   0.7,  // ← volumen MAESTRO: sube/baja absolutamente todo
  pagina:    1.0,  // ← cajita de música de las pantallas iniciales
  campanilla:1.0,  // ← sonido de "¡Felicidades!" cuando sale "Es niño/niña" (ya no hay música en la revelación)
  subida:    0.5,  // ← mecha chisporroteante cuando sube el cohete
  explosion: 0.5   // ← silbidos al explotar
};
// Velocidad de la cajita de música (segundos por nota: menor = más rápido)
const VEL = { pagina: 0.5 };
// ======================================================================

const Sonido = (() => {
  let ctx, master, bus, nb, activo = false, timer, paso = 0, prox = 0, silencio = false;
  let mus, fin = false;
  const midi = n => 440 * Math.pow(2, (n - 69) / 12);
  let PASO = VEL.pagina;
  let MEL = [72,76,79,76,72,76,79,0, 77,81,84,81,77,81,84,0, 74,79,83,79,74,79,83,0, 84,79,76,72,76,79,72,0];
  let BAJO = [48, 53, 55, 48];

  function init() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = silencio ? 0 : VOL.general;
    const comp = ctx.createDynamicsCompressor(); master.connect(comp); comp.connect(ctx.destination);
    bus = ctx.createGain(); bus.connect(master);
    mus = ctx.createGain(); mus.connect(bus);   // la música pasa por aquí para poder apagarla sin tocar la campanilla
    const d = ctx.createDelay(); d.delayTime.value = .34;
    const fb = ctx.createGain(); fb.gain.value = .3;
    bus.connect(d); d.connect(fb); fb.connect(d); d.connect(master);
    return true;
  }
  // Timbre de CAJITA DE MÚSICA: tono puro + parciales metálicos con caída corta
  function cajita(f, t, v = .11, d = 1.3, dest = bus) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .005); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    g.connect(dest);
    [[1, 1], [3, .22], [5.4, .07]].forEach(([r, a]) => {
      const o = ctx.createOscillator(), og = ctx.createGain();
      o.frequency.value = f * r; og.gain.value = a;
      o.connect(og); og.connect(g); o.start(t); o.stop(t + d);
    });
  }
  function agenda() {
    const vol = VOL.pagina;
    while (prox < ctx.currentTime + 1.2) {
      const n = MEL[paso % 32];
      if (n) cajita(midi(n), prox, .13 * vol, 1.3, mus);
      if (paso % 8 === 0) cajita(midi(BAJO[(paso / 8) % 4]), prox, .1 * vol, 2.2, mus);
      paso++; prox += PASO;
    }
  }
  function arrancar() {
    if (!init()) return;
    if (ctx.state !== 'running' && !silencio) ctx.resume();
    if (!activo && !fin) { activo = true; prox = ctx.currentTime + .15; timer = setInterval(agenda, 250); }
  }
  function ruido() {
    if (!nb) { nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const a = nb.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
    const s = ctx.createBufferSource(); s.buffer = nb; return s;
  }
  // SUBIDA: mecha chisporroteante (siseo + chispazos sueltos)
  function whoosh(dur = 1) {
    if (!ctx || ctx.state !== 'running') return;
    dur = Math.max(.5, Math.min(dur, 2.2));
    const V = VOL.subida, t = ctx.currentTime;
    const s = ruido(), h = ctx.createBiquadFilter(), sg = ctx.createGain();
    h.type = 'highpass'; h.frequency.value = 3000;
    sg.gain.setValueAtTime(.05 * V, t); sg.gain.linearRampToValueAtTime(.0001, t + dur);
    s.connect(h); h.connect(sg); sg.connect(master); s.start(t, Math.random()); s.stop(t + dur);
    const n = Math.floor(dur * 30);
    for (let i = 0; i < n; i++) {
      const tt = t + Math.random() * dur, c = ruido(), b = ctx.createBiquadFilter(), cg = ctx.createGain();
      b.type = 'bandpass'; b.frequency.value = 2500 + Math.random() * 5000; b.Q.value = 1.5;
      cg.gain.setValueAtTime(.18 * V * (.4 + Math.random() * .6), tt); cg.gain.exponentialRampToValueAtTime(.0001, tt + .03);
      c.connect(b); b.connect(cg); cg.connect(master); c.start(tt, Math.random()); c.stop(tt + .04);
    }
  }
  // EXPLOSIÓN: pop + silbidos que caen
  function boom() {
    if (!ctx || ctx.state !== 'running') return;
    const V = VOL.explosion, t = ctx.currentTime;
    const s = ruido(), h = ctx.createBiquadFilter(), g = ctx.createGain();
    h.type = 'highpass'; h.frequency.value = 800;
    g.gain.setValueAtTime(.35 * V, t); g.gain.exponentialRampToValueAtTime(.0001, t + .1);
    s.connect(h); h.connect(g); g.connect(master); s.start(t); s.stop(t + .12);
    const o = ctx.createOscillator(), og = ctx.createGain();
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(40, t + .4);
    og.gain.setValueAtTime(.22 * V, t); og.gain.exponentialRampToValueAtTime(.0001, t + .5);
    o.connect(og); og.connect(master); o.start(t); o.stop(t + .55);
    for (let i = 0; i < 7; i++) {   // silbidos
      const tt = t + .03 + Math.random() * .4, d = .4 + Math.random() * .6, f0 = 2200 + Math.random() * 2800;
      const w = ctx.createOscillator(), wg = ctx.createGain();
      w.type = 'sine'; w.frequency.setValueAtTime(f0, tt); w.frequency.exponentialRampToValueAtTime(f0 * .3, tt + d);
      wg.gain.setValueAtTime(.0001, tt); wg.gain.linearRampToValueAtTime(.06 * V, tt + .02); wg.gain.exponentialRampToValueAtTime(.0001, tt + d);
      w.connect(wg); wg.connect(master); w.start(tt); w.stop(tt + d + .02);
    }
  }
  function fiesta() {
    if (!ctx) return;
    fin = true; activo = false; clearInterval(timer);   // se apaga la música; solo queda la campanilla
    mus.gain.setTargetAtTime(0, ctx.currentTime, .1);
  }
  function chime() {
    if (!ctx || ctx.state !== 'running') return;
    [72, 76, 79, 84, 88].forEach((n, i) => cajita(midi(n), ctx.currentTime + i * .13, .16 * VOL.campanilla, 2.4));
  }
  function alternar() {
    silencio = !silencio;
    if (!ctx) { if (!silencio) arrancar(); return silencio; }
    master.gain.setTargetAtTime(silencio ? 0 : VOL.general, ctx.currentTime, .05);
    if (!silencio && ctx.state !== 'running') ctx.resume();
    return silencio;
  }
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else if (!silencio) ctx.resume();
  });
  return { arrancar, whoosh, boom, chime, fiesta, alternar };
})();
