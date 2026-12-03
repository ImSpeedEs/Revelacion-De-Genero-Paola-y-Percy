const $ = s => document.querySelector(s);
const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
$('#padres').textContent = CONFIG.padres;
$('#monto').textContent = CONFIG.monto;
$('#celular').textContent = CONFIG.celular;
$('#cuenta').textContent = CONFIG.cuenta;
$('#cci').textContent = CONFIG.cci;
$('#cci').textContent = CONFIG.cci;
$('#titular').textContent = CONFIG.titular;
$('#wsp').href = `https://wa.me/${CONFIG.whatsapp}?text=` + encodeURIComponent('Hola, ya envié mi cariñito. ¿Me podrías mandar el código de acceso, por favor?');

document.addEventListener('click', Sonido.arrancar, true);
document.addEventListener('touchend', Sonido.arrancar, true);
document.addEventListener('keydown', Sonido.arrancar, true);
$('#musica').onclick = e => { e.stopPropagation(); $('#musica').textContent = Sonido.alternar() ? '🔇' : '🔊'; };

function ir(id) {
  document.querySelectorAll('.pantalla').forEach(p => p.classList.remove('activa'));
  $('#' + id).classList.add('activa');
}
document.querySelectorAll('[data-ir]').forEach(b => b.onclick = () => ir(b.dataset.ir));

async function descifrar(codigo) {
  const m = codigo.match(/^BB(\d{2})-/);
  const e = m && CLAVES.items[+m[1] - 1];
  if (!e) return null;
  try {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(codigo), 'PBKDF2', false, ['deriveKey']);
    const k = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b64(CLAVES.sal), iterations: 150000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    const maestra = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(e.iv) }, k, b64(e.w));
    const mk = await crypto.subtle.importKey('raw', maestra, 'AES-GCM', false, ['decrypt']);
    const t = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(CLAVES.res.iv) }, mk, b64(CLAVES.res.ct));
    return new TextDecoder().decode(t);
  } catch { return null; }
}
const COL = { niño: ['#5b7fa6', '#a9c1dc', '#b08d57', '#fff'], niña: ['#c98a9a', '#e8c4cc', '#b08d57', '#fff'] };
let genero = '';
async function abrir() {
  const cod = $('#cod').value.trim().toUpperCase();
  $('#error').textContent = '';
  if (!crypto.subtle) { $('#error').textContent = 'Abre la página desde un enlace https.'; return; }
  const r = await descifrar(cod);
  if (!r) { $('#error').textContent = 'Ese código no es válido. Revisa que esté completo.'; return; }
  genero = r;
  document.body.classList.add(r === 'niña' ? 'nina' : 'nino');
  $('#resultado').textContent = `¡Es ${r}!`;
  $('#gracias').textContent = 'Gracias por acompañarnos en este momento tan especial.';
  ir('revelacion'); Sonido.chime(); Sonido.fiesta(); fuegos(COL[r]);
}
$('#abrir').onclick = abrir;
$('#cod').addEventListener('keydown', e => e.key === 'Enter' && abrir());
$('#otra').onclick = () => fuegos(COL[genero]);

// Fuegos artificiales: espiral, crisantemo, peonía y cometas
const cv = $('#fuegos'), cx = cv.getContext('2d');
let parts = [], cohetes = [], activo = false, paleta = [], pendientes = 0;
const ajustar = () => { cv.width = innerWidth; cv.height = innerHeight; };
addEventListener('resize', ajustar); ajustar();
const TIPOS = ['espiral', 'crisantemo', 'peonia', 'cometas'];
const pick = a => a[Math.random() * a.length | 0];
const barajar = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);
function mk(x, y, a, v, c, o) {
  parts.push(Object.assign({ x, y, px: x, py: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: 1, c, g: .03, drag: .985, dec: .011, r: 2 }, o));
}
function estallido(x, y, tipo) {
  Sonido.boom();
  const c = pick(paleta);
  if (tipo === 'crisantemo') {
    for (let i = 0; i < 90; i++) mk(x, y, Math.PI * 2 * i / 90, 2 + Math.random() * 3.2, i % 3 ? c : paleta[3], { linea: true, drag: .98, dec: .009 });
  } else if (tipo === 'peonia') {
    for (let i = 0; i < 90; i++) mk(x, y, Math.random() * 7, 0.6 + Math.random() * 3.4, c, { r: 3, drag: .965, dec: .014, g: .02 });
  } else if (tipo === 'espiral') {
    const brazos = 3;
    for (let b = 0; b < brazos; b++) for (let i = 0; i < 26; i++)
      mk(x, y, b * Math.PI * 2 / brazos + i * .32, .6 + i * .14, paleta[b % 3], { r: 2.3, g: .015, dec: .009 });
  } else {   // cometas
    for (let i = 0; i < 9; i++) mk(x, y, Math.PI * 2 * i / 9 + Math.random() * .4, 3.5 + Math.random() * 1.5, i % 2 ? paleta[3] : c, { r: 3, drag: .975, g: .02, dec: .009, cola: 1 });
  }
}
function fuegos(colores) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  paleta = colores; let n = 0; pendientes = 1;
  const orden = barajar([...TIPOS, ...TIPOS, ...TIPOS]);
  const t = setInterval(() => {
    const vy = -(7 + Math.random() * 4), meta = cv.height * (.2 + Math.random() * .3);
    Sonido.whoosh((cv.height - meta) / -vy / 60);
    cohetes.push({ x: cv.width * (.15 + Math.random() * .7), y: cv.height, vy, meta, tipo: orden[n] });
    if (++n >= orden.length) { clearInterval(t); pendientes = 0; }
  }, 550);
  if (!activo) { activo = true; requestAnimationFrame(loop); }
}
function loop(now) {
  const k = Math.min((now - (loop.t || now)) / 16.67, 3); loop.t = now;
  cx.globalCompositeOperation = 'destination-out';
  cx.fillStyle = 'rgba(0,0,0,.18)'; cx.fillRect(0, 0, cv.width, cv.height);
  cx.globalCompositeOperation = 'lighter';
  cohetes = cohetes.filter(c => {
    c.y += c.vy * k; cx.fillStyle = '#fff'; cx.fillRect(c.x, c.y, 2, 8);
    if (c.y <= c.meta) { estallido(c.x, c.y, c.tipo); return false; } return true;
  });
  const nuevas = [];
  parts = parts.filter(p => {
    p.px = p.x; p.py = p.y;
    p.x += p.vx * k; p.y += p.vy * k; p.vy += p.g * k;
    const d = Math.pow(p.drag, k); p.vx *= d; p.vy *= d; p.vida -= p.dec * k;
    if (p.cola && p.vida > .15 && Math.random() < p.cola && parts.length + nuevas.length < 1500)
      nuevas.push({ x: p.x, y: p.y, px: p.x, py: p.y, vx: (Math.random() - .5) * .4, vy: (Math.random() - .5) * .4, vida: .7, c: p.c, g: .01, drag: .95, dec: .035, r: 1.4 });
    cx.globalAlpha = Math.max(p.vida, 0);
    if (p.linea) { cx.strokeStyle = p.c; cx.lineWidth = p.r; cx.beginPath(); cx.moveTo(p.px, p.py); cx.lineTo(p.x, p.y); cx.stroke(); }
    else { cx.fillStyle = p.c; cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, 7); cx.fill(); }
    return p.vida > 0;
  });
  parts.push(...nuevas);
  cx.globalAlpha = 1;
  if (parts.length || cohetes.length || pendientes) requestAnimationFrame(loop);
  else { activo = false; loop.t = 0; cx.clearRect(0, 0, cv.width, cv.height); }
}
