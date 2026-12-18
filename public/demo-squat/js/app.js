// JustMove Challenge: fluxul aplicației, scorul, vocea și cardul de scor.
import { createCoach, WALLS } from './coach.js';
import { EX, TIPS, loadTracker, frameCheck, sample, calibrate, drift } from './pose.js';

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const now = () => performance.now() / 1000;
const RAT = [
  { n: 'PERFECT', c: '#F2B33D', t: '#15232E', p: 300, q: .86 },
  { n: 'SUPER', c: '#8CCBE8', t: '#15232E', p: 220, q: .72 },
  { n: 'GOOD', c: '#4FAE63', t: '#fff', p: 150, q: .56 },
  { n: 'OK', c: '#F4A67F', t: '#15232E', p: 80, q: .36 },
  { n: 'X', c: '#B8492A', t: '#fff', p: 0, q: -1 }
];
const nb = t => String(t || '').replace(/ (\S+)$/, '\u00a0$1'); // fără cuvânt singur pe ultimul rând
const hexCss = h => '#' + h.toString(16).padStart(6, '0');

/* ---------- voce (ElevenLabs, un singur fișier audio cu toate replicile) ---------- */
const V = { ctx: null, buf: null, map: null, src: null, pri: 0, until: 0, muted: false, last: {} };
async function loadVoice() {
  try {
    const j = await (await fetch(CFG_PATH('vo/vo.json'))).json();
    if (window.JM.voiceUrl) V.raw = await (await fetch(window.JM.voiceUrl)).arrayBuffer(); // un singur MP3 cu toate replicile
    else { // în Claude: același MP3, livrat în bucăți text
      const parts = await Promise.all(Array.from({ length: j.parts }, (_, i) => fetch(CFG_PATH(`vo/vo-${i}.txt`)).then(r => r.text())));
      const bin = atob(parts.join('').trim()), u = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      V.raw = u.buffer;
    }
    V.map = j.clips;
    if (V.ctx) V.buf = await V.ctx.decodeAudioData(V.raw.slice(0));
  } catch (e) { console.warn('vocea nu s-a încărcat', e); }
}
function CFG_PATH(p) { return (window.JM.base || '') + p; }
async function unlockAudio() {
  try {
    // iPhone: fără asta, vocea tace când telefonul e pe silențios
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { }
    if (!V.ctx) { V.ctx = new (window.AudioContext || window.webkitAudioContext)(); V.ctx.onstatechange = soundState; }
    // un sunet mut pornit chiar în atingere deblochează audio pe iOS
    const b = V.ctx.createBuffer(1, 1, 22050), z = V.ctx.createBufferSource(); z.buffer = b; z.connect(V.ctx.destination); z.start(0);
    await V.ctx.resume();
    if (!V.buf && V.raw) V.buf = await V.ctx.decodeAudioData(V.raw.slice(0));
  } catch (e) { console.warn(e); }
  soundState();
}
// dacă browserul a oprit sunetul (de ex. după întrebarea pentru cameră), apare butonul „Pornește sunetul"
function soundState() { const b = $('sndBtn'); if (b) b.hidden = V.muted || (V.ctx && V.ctx.state === 'running' && !!V.buf) || mode === 'home' || mode === 'res'; }
document.addEventListener('visibilitychange', () => { if (!document.hidden && V.ctx && V.ctx.state !== 'running') V.ctx.resume().catch(() => { }).finally(soundState); });
// pri: 1 sfat, 2 numărătoare, 3 sistem. O replică nouă de prioritate mai mică nu o întrerupe pe cea curentă.
function say(id, pri = 1, gap = 0) {
  if (window.JM.debug) console.log('say', id, !!V.buf, !!V.map?.[id], V.ctx?.state);
  if (!V.map?.[id]) return 0;
  if (V.muted || !V.buf || V.ctx?.state !== 'running') { // nu se aude acum: păstrăm ritmul, cerem o atingere pentru sunet
    if (V.ctx && V.ctx.state !== 'running') V.ctx.resume().catch(() => { }).finally(soundState);
    soundState(); return V.map[id][1];
  }
  const t = now();
  if (gap && t - (V.last[id] || -99) < gap) return 0;
  if (t < V.until && pri < V.pri) return 0;
  try { V.src?.stop(); } catch (e) { }
  const [o, d] = V.map[id], s = V.ctx.createBufferSource(), g = V.ctx.createGain();
  g.gain.value = 1; s.buffer = V.buf; s.connect(g).connect(V.ctx.destination); s.start(0, o, d);
  V.src = s; V.pri = pri; V.until = t + d; V.last[id] = t; return d;
}
function blip(f, d = .09, v = .05) {
  if (!V.ctx || V.muted) return; const t = V.ctx.currentTime, o = V.ctx.createOscillator(), g = V.ctx.createGain();
  o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + d);
  o.connect(g).connect(V.ctx.destination); o.start(t); o.stop(t + d);
}

/* ---------- antrenorul 3D ---------- */
let coach;
try { coach = createCoach(); } catch (e) { // fără WebGL: aplicația merge mai departe, doar fără antrenorul 3D
  console.warn('WebGL indisponibil', e);
  coach = { el: document.createElement('div'), mount() { }, fit() { }, setExercise() { }, pose() { return 0; }, render() { },
    snapshot(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; } };
}
let exId = 'squat', ex = EX.squat;
function mountCoach(el) { coach.mount(el); }
// pozele și iconițele JustMove (pe justmove.ro vin din site, în Claude sunt fișiere ale paginii)
const PH = id => window.JM.photos[id], IC = n => window.JM.icons + n + '.webp';
const LK = { squat: '#2C6E8F', lunge: '#9A6510', jacks: '#B8492A', plank: '#17483A' };
document.querySelectorAll('img[data-ph]').forEach(i => { i.src = PH(i.dataset.ph); i.loading = 'lazy'; });
document.querySelectorAll('img[data-ic]').forEach(i => { i.src = IC(i.dataset.ic); });
function pickExercise(id) {
  exId = id; ex = EX[id]; coach.setExercise(id);
  document.querySelectorAll('.wcard').forEach(b => b.setAttribute('aria-pressed', b.dataset.ex === id));
  const meta = ex.kind === 'hold' ? `${ex.secs} de secunde` : `${ex.reps} repetări`;
  const hi = $('heroImg'); if (!hi.src.endsWith(PH(id))) { hi.style.opacity = .35; const n = new Image(); n.onload = () => { hi.src = n.src; hi.style.opacity = 1; }; n.src = PH(id); }
  const hw = $('heroWord'); hw.textContent = ex.name; hw.style.fontSize = `min(${(12.4 * 12 / Math.max(12, ex.name.length)).toFixed(1)}vw, 84px)`;
  $('bbName').textContent = ex.name; $('bbMeta').textContent = `${meta} · JustMove Challenge`;
  const r = document.documentElement.style; r.setProperty('--wall', hexCss(WALLS[id])); r.setProperty('--lk', LK[id]);
  document.body.dataset.kind = ex.kind;
}
document.querySelectorAll('.wcard').forEach(b => b.addEventListener('click', () => pickExercise(b.dataset.ex)));
pickExercise('squat');
new ResizeObserver(() => coach.fit()).observe($('coachSlot'));
const nav = $('nav'), heroEl = document.querySelector('.hero');
addEventListener('scroll', () => nav.classList.toggle('solid', scrollY > heroEl.offsetHeight - 90), { passive: true });
window.JM.voiceReady = () => !!V.buf;
let rz = 0; addEventListener('resize', () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { coach.fit(); sizeOv(); }); });

/* ---------- tracker ---------- */
let trk = null;
const goBtn = $('go');
loadTracker(p => { $('loadBar').style.width = Math.round(p * 100) + '%'; })
  .then(t => { trk = t; $('loadRow').hidden = true; })
  .catch(e => { console.error(e); $('loadTxt').textContent = 'Tracking-ul nu s-a putut încărca. Reîncarcă pagina.'; });
loadVoice();

/* ---------- stare ---------- */
const vid = $('vid'), ov = $('ov'), cx = ov.getContext('2d');
let mode = 'home', stream = null, live = true, lastVT = -1;
let B = null, cal = [], okSince = 0, lostSince = 0, lightBad = false, lastHint = '', hintAt = 0;
let t0 = 0, pausedAt = 0, pausedTot = 0, introEnd = 0, cdStart = 0, plankOn = 0, plankOff = 0, seenSince = 0, plankT = 0, plankWin = { g: 0, n: 0 }, plankLast = 0;
let moves = [], score = 0, shown = 0, combo = 0, best = 0, reps = 0, depths = [], lastSaidCount = 0, saidLast = false;
const R = { st: 'up', d: 0, peak: null, tPeak: 0, still: 0 };
let smooth = null;

function clock() { // cu video-antrenor (Cătălin), ceasul e chiar video-ul
  if (ex.video && (mode === 'run' || mode === 'pause' || mode === 'menu')) return $('coachVid').currentTime - (ex.video.start || 0);
  return (mode === 'pause' || mode === 'menu' ? pausedAt : now()) - t0 - pausedTot;
}
function bottoms() { return ex.video?.bottoms || Array.from({ length: ex.reps }, (_, k) => k * ex.T + ex.bot); }

function show(id) { for (const s of ['home', 'play', 'res']) $(s).hidden = s !== id; }
function setStage(cls) { $('play').className = cls; requestAnimationFrame(() => coach.fit()); setTimeout(() => coach.fit(), 420); }

/* ---------- start / stop ---------- */
async function startCamera() {
  await unlockAudio();
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
    vid.srcObject = stream; vid.muted = true; await vid.play();
    try { await V.ctx?.resume(); } catch (e) { }
    live = true; enterSetup();
  } catch (e) {
    console.warn(e);
    $('note').textContent = location.hostname.endsWith('justmove.ro')
      ? 'Camera nu a pornit. Permite accesul la cameră din browser și încearcă din nou, sau filmează-te mai jos.'
      : 'În Claude camera live e blocată. Deschide justmove.ro/demo-squat pe telefon sau filmează-te mai jos.';
    $('note').hidden = false;
  }
}
goBtn.addEventListener('click', startCamera);
$('file').addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f) return; await unlockAudio();
  vid.srcObject = null; vid.src = URL.createObjectURL(f); vid.muted = true; vid.loop = false; live = false;
  enterSetup(); try { await vid.play(); } catch (err) { console.warn(err); } e.target.value = '';
});
vid.addEventListener('ended', () => { if (!live && ['run', 'pause', 'setup', 'intro'].includes(mode)) finish(); });

function resetGame() {
  moves = []; score = 0; shown = 0; combo = 0; best = 0; reps = 0; depths = []; lastSaidCount = 0; saidLast = false;
  Object.assign(R, { st: 'up', d: 0, peak: null, tPeak: 0, still: 0 });
  B = null; cal = []; okSince = 0; lostSince = 0; seenSince = 0; pausedTot = 0; plankOn = 0; plankOff = 0; plankT = 0; plankWin = { g: 0, n: 0 }; plankLast = 0; smooth = null; lastVT = -1;
  popup('', ''); drawBar(-1); $('combo').textContent = ''; $('pauseBox').hidden = true;
}
function enterSetup() {
  resetGame(); show('play'); mountCoach($('coachSlot')); sizeOv(); $('menuBox').hidden = true; soundState();
  try { if (history.state?.jm !== 1) history.pushState({ jm: 1 }, ''); } catch (e) { }
  const cv = $('coachVid'); cv.hidden = !ex.video; if (ex.video && !cv.src.endsWith(ex.video.src)) cv.src = ex.video.src;
  vid.classList.toggle('m', live);
  mode = 'setup'; setStage('setup');
  $('hintKick').innerHTML = '<i></i>Pregătire'; $('repsLbl').textContent = ex.kind === 'hold' ? 'Secunde' : 'Repetări';
  $('hint').textContent = ex.kind === 'hold' ? 'Telefonul jos, tu din profil' : 'Telefonul jos, tu la 2-3 pași';
  setChecks({});
  if (live) say(ex.kind === 'hold' ? 'plank_place' : 'place', 3);
}
function stopAll() {
  if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; }
  vid.pause(); vid.removeAttribute('src'); vid.srcObject = null; vid.load();
  try { V.src?.stop(); } catch (e) { }
  mode = 'home'; show('home'); coach.setExercise(exId); soundState();
}
/* ---------- pauză / ieșire ---------- */
let menuPrev = null;
function openMenu() {
  if (!['setup', 'intro', 'count', 'run', 'pause'].includes(mode)) return;
  menuPrev = mode; if (mode === 'run') pausedAt = now();
  mode = 'menu'; $('menuBox').hidden = false; $('pauseBox').hidden = true;
  try { V.src?.stop(); } catch (e) { } V.until = 0;
  if (ex.video) $('coachVid').pause(); if (!live) vid.pause();
}
function closeMenu() {
  const t = now(); $('menuBox').hidden = true; if (!live) vid.play().catch(() => { });
  if (menuPrev === 'run' || menuPrev === 'pause') { pausedTot += t - pausedAt; mode = 'run'; lostSince = 0; say('resume', 3); if (ex.video) $('coachVid').play().catch(() => { }); }
  else if (menuPrev === 'intro' || menuPrev === 'count') { mode = 'count'; cdStart = t; setStage('count'); popup('', ''); }
  else mode = menuPrev || 'setup';
}
$('pauseBtn').addEventListener('click', openMenu);
$('mResume').addEventListener('click', closeMenu);
$('mRestart').addEventListener('click', () => { $('menuBox').hidden = true; if (!live) { vid.currentTime = 0; vid.play().catch(() => { }); } enterSetup(); });
$('mExit').addEventListener('click', () => { $('menuBox').hidden = true; stopAll(); });
$('sndBtn').addEventListener('click', async () => { await unlockAudio(); if (mode === 'setup') say(ex.kind === 'hold' ? 'plank_place' : 'place', 3); });
addEventListener('keydown', e => { if ((e.key === 'Escape' || e.key === ' ') && !$('play').hidden) { e.preventDefault(); mode === 'menu' ? closeMenu() : openMenu(); } });
// butonul „înapoi" al telefonului deschide pauza, nu închide pagina
addEventListener('popstate', () => { if (!$('play').hidden && mode !== 'res') { openMenu(); try { history.pushState({ jm: 1 }, ''); } catch (e) { } } });
$('back').addEventListener('click', stopAll);
$('again').addEventListener('click', () => { if (live) startCamera(); else { vid.currentTime = 0; vid.play().catch(() => { }); enterSetup(); } });
$('mute').addEventListener('click', async () => { V.muted = !V.muted; $('mute').setAttribute('aria-pressed', V.muted); if (V.muted) { try { V.src?.stop(); } catch (e) { } V.until = 0; } else await unlockAudio(); soundState(); });

/* ---------- ecranul de pregătire ---------- */
const HINT = { back: ['Fă un pas în spate', 'back'], closer: ['Vino un pas mai aproape', 'closer'], center: ['Mută-te spre mijloc', 'center'],
  feet: ['Nu-ți văd picioarele', 'feet'], none: ['Intră în cadru', 'back'], dark: ['E prea întuneric', 'dark'] };
function setChecks(p) { for (const k of ['head', 'hips', 'knees', 'feet']) $('ck-' + k).classList.toggle('on', !!p[k]); }
function setupStep(L, W, t) {
  const fc = frameCheck(L, ex.kind === 'hold' ? 'plank' : 'stand');
  setChecks(fc.parts);
  const hint = lightBad && !fc.ok ? 'dark' : fc.hint;
  if (!live) { if (fc.parts.hips && fc.parts.knees) { cal.push(sample(L, W)); if (cal.length > 12) { B = calibrate(cal); startRun(); } } return; }
  if (!fc.ok) {
    okSince = 0; cal = [];
    const [txt, v] = HINT[hint] || HINT.none; $('hint').textContent = nb(txt);
    if (t - hintAt > 4.5 && V.until < t) { say(v, 1); hintAt = t; }
    return;
  }
  if (!okSince) { okSince = t; $('hint').textContent = 'Perfect, stai drept'; say('ready', 3); }
  if (ex.kind !== 'hold') cal.push(sample(L, W));
  if (t - okSince > 1.4) { if (ex.kind !== 'hold') B = calibrate(cal); enterIntro(t); }
}
function enterIntro(t) {
  mode = 'intro'; setStage('intro');
  $('hintKick').innerHTML = '<i style="--c:var(--iarba)"></i>Urmărește antrenorul'; $('hint').textContent = ex.name;
  $('introCue').textContent = nb(ex.kind === 'hold' ? 'Uită-te la antrenor, apoi coboară în plank' : 'Uită-te la antrenor, apoi faci odată cu el');
  const d = say(ex.intro, 3) || 3.5;
  introEnd = t + d + .5;
  if (ex.video) { const cv = $('coachVid'); cv.loop = true; cv.currentTime = 0; cv.play().catch(() => { }); }
}
function startRun() {
  mode = 'run'; setStage('run'); t0 = now(); pausedTot = 0; popup('', '');
  if (ex.video) { const cv = $('coachVid'); cv.loop = false; cv.currentTime = 0; cv.play().catch(() => { }); }
  if (ex.kind === 'hold') { plankOn = 0; plankT = 0; $('coachLbl').textContent = 'Coboară în plank'; }
  drawBar(0);
}
function pause(t) { if (mode !== 'run') return; mode = 'pause'; pausedAt = t; $('pauseBox').hidden = false; say('lost', 3); if (ex.video) $('coachVid').pause(); }
function resume(t) { pausedTot += t - pausedAt; mode = 'run'; $('pauseBox').hidden = true; say('resume', 3); if (ex.video) $('coachVid').play().catch(() => { }); }

/* ---------- repetări ---------- */
function onRep(peak, tB) {
  const J = ex.judge(peak, B);
  let mv = -1, dt = 0;
  if (live) {
    const bt = bottoms(); let bd = 99;
    for (let k = 0; k < ex.reps; k++) if (!moves[k]) { const x = tB - bt[k]; if (Math.abs(x) < Math.abs(bd)) { bd = x; mv = k; } }
    if (mv < 0 || Math.abs(bd) > ex.tol[1]) { if (J.depthQ > .2) reps++; popup('', TIPS.rhythm); say('rhythm', 1, 4); return; }
    dt = bd;
  } else { mv = moves.findIndex(x => !x); if (mv < 0) mv = moves.length; if (mv >= ex.reps) return; }
  const tQ = live ? clamp(1 - (Math.abs(dt) - ex.tol[0]) / (ex.tol[1] - ex.tol[0]), 0, 1) : 1;
  const q = live ? .6 * J.depthQ + .15 * J.formQ + .25 * tQ : .75 * J.depthQ + .25 * J.formQ;
  let r = RAT.find(x => q >= x.q), tip = '';
  const parts = [...J.parts, [tQ, 'rhythm']].sort((a, b) => a[0] - b[0]);
  if (J.depthQ < .15) { r = RAT[4]; tip = ex.id === 'jacks' ? parts[0][1] : 'lower'; }
  else if (r.n !== 'PERFECT' && parts[0][0] < .8) tip = parts[0][1];
  if (r.n !== 'X') { reps++; depths.push(peak.d); }
  rate(mv, r, tip);
  // vocea: numără repetările bune, la cele slabe dă un sfat
  if (['PERFECT', 'SUPER', 'GOOD'].includes(r.n)) {
    const d = say('n' + Math.min(20, reps), 2);
    if (reps === Math.floor(ex.reps / 2) && ex.reps >= 10) setTimeout(() => say('half', 2), (d + .15) * 1000);
  } else if (tip) say(tip, 1, ex.id === 'jacks' ? 3 : 0);
}
function rate(mv, r, tip) {
  moves[mv] = { r, tip };
  if (['PERFECT', 'SUPER', 'GOOD'].includes(r.n)) combo++; else combo = 0;
  best = Math.max(best, combo);
  score += Math.round(r.p * (1 + Math.min(combo, 5) * .1));
  popup(r.n, tip ? TIPS[tip] : (r.n === 'PERFECT' ? 'Formă perfectă' : ''), r);
  blip(r.n === 'X' ? 220 : 660 + RAT.indexOf(r) * -80);
  drawBar(drawBar.cur ?? -1);
}
let popT = 0;
function popup(big, sub, r) {
  const b = $('big'); b.textContent = big; b.style.color = r ? r.c : '#fff';
  $('sub').textContent = nb(sub);
  if (big) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
  popT = now() + 1.4;
}
function drawBar(cur) {
  $('bar').innerHTML = Array.from({ length: ex.reps }, (_, k) => `<i class="${k === cur ? 'now' : ''}" style="${moves[k] ? 'background:' + moves[k].r.c : ''}"></i>`).join('');
  drawBar.cur = cur;
}

/* ---------- plank ---------- */
function plankStep(L, t) {
  const dtf = Math.min(.5, t - (plankStep.t || t)); plankStep.t = t;
  const asp = (vid.videoWidth || 16) / (vid.videoHeight || 9), m = ex.metric(L, asp);
  plankLast = m;
  if (!m.inPlank) {
    if (!plankOff) plankOff = t;
    if (t - plankOff > .8) $('coachLbl').textContent = plankT > 0 ? 'Revino în plank' : 'Coboară în plank';
    plankOn = 0; return;
  }
  plankOff = 0; if (!plankOn) { plankOn = t; plankStep.t = t; }
  if (t - plankOn < .6) return; // stabil o clipă înainte să pornim cronometrul
  if (plankT === 0) say('hold', 3);
  const prev = plankT; plankT += dtf;
  const good = Math.abs(m.dev) < .045; plankWin.n++; if (good) plankWin.g++;
  if (!good && t - (V.last.hips_up || 0) > 4 && t - (V.last.hips_down || 0) > 4) say(m.dev > 0 ? 'hips_up' : 'hips_down', 1);
  $('coachLbl').textContent = `${Math.max(0, Math.ceil(ex.secs - plankT))} s`;
  if (prev < 20 && plankT >= 20) say('ten_left', 2); if (prev < 25 && plankT >= 25) say('five_left', 2);
  const w = Math.floor(prev / ex.win);
  if (Math.floor(plankT / ex.win) > w && w < ex.reps) {
    const f = plankWin.n ? plankWin.g / plankWin.n : 0, q = f >= .9 ? .9 : f >= .75 ? .75 : f >= .55 ? .6 : f >= .3 ? .4 : 0;
    const r = RAT.find(x => q >= x.q); reps += r.n !== 'X';
    rate(w, r, r.n === 'PERFECT' || r.n === 'SUPER' ? '' : (m.dev > 0 ? 'hips_up' : 'hips_down'));
    plankWin = { g: 0, n: 0 };
    if (w === ex.reps - 1) finish();
  }
}

/* ---------- final ---------- */
function finish() {
  if (mode === 'res') return;
  mode = 'res';
  for (let k = 0; k < ex.reps; k++) if (!moves[k]) moves[k] = { r: RAT[4], tip: '' };
  let max = 0; for (let k = 0; k < ex.reps; k++) max += Math.round(300 * (1 + Math.min(k + 1, 5) * .1));
  const pct = score / max, st = pct >= .85 ? 5 : pct >= .68 ? 4 : pct >= .48 ? 3 : pct >= .28 ? 2 : 1;
  res.st = st;
  $('rTitle').textContent = ['Mai încearcă', 'Bun început', 'Foarte bine', 'Excelent', 'Legendar'][st - 1];
  $('rEx').textContent = 'Rezultat · ' + ex.name; $('rImg').src = PH(exId);
  $('stars').innerHTML = Array.from({ length: 5 }, (_, i) => `<img src="${IC('stea')}" alt="" class="${i < st ? '' : 'off'}">`).join('');
  $('rScore').textContent = score.toLocaleString('ro-RO');
  $('rChips').className = ex.reps > 10 ? 'many' : '';
  $('rChips').innerHTML = moves.map((m, k) => `<span style="background:${m.r.c};color:${m.r.t}"><small>${k + 1}</small>${m.r.n}</span>`).join('');
  const good = moves.filter(m => m.r.n !== 'X').length;
  const avgD = depths.length ? Math.round(Math.min(1.2, depths.reduce((a, b) => a + b, 0) / depths.length) * 100) : 0;
  $('rStats').innerHTML = [['check', ex.kind === 'hold' ? 'Intervale bune' : 'Repetări bune', `${good}/${ex.reps}`], ['reactie', 'Combo maxim', best],
    ex.kind === 'hold' ? ['ceas', 'Timp', ex.secs + ' s'] : ['ceas', 'Adâncime medie', avgD + '%']].map(([i, a, b]) => `<div><img src="${IC(i)}" alt=""><dd>${b}</dd><dt>${a}</dt></div>`).join('');
  $('res').scrollTop = 0;
  show('res'); setTimeout(() => say(st >= 4 ? 'end_great' : st >= 3 ? 'end_good' : 'end_ok', 3), 250);
  if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; }
}
function starsSvg(st, fill = '#F2B33D', off = '#E6DED0') {
  return Array.from({ length: 5 }, (_, i) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.85 6.05 6.6.8-4.86 4.55 1.27 6.55L12 17.3l-5.86 3.25 1.27-6.55L2.55 9.45l6.6-.8z" fill="${i < st ? fill : off}"/></svg>`).join('');
}
const res = { st: 0 };

/* ---------- cardul de scor ---------- */
$('share').addEventListener('click', async () => {
  const blob = await scoreCard();
  const file = new File([blob], 'justmove-scor.png', { type: 'image/png' });
  const text = `Am făcut ${score.toLocaleString('ro-RO')} de puncte la ${ex.name} pe JustMove. Fă și tu provocarea: https://justmove.ro/demo-squat/`;
  try { if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], text }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  $('cardImg').src = URL.createObjectURL(blob); $('cardBox').hidden = false;
});
$('cardClose').addEventListener('click', () => { $('cardBox').hidden = true; });
async function scoreCard() {
  try { await Promise.all(['800 120px Bricolage', '700 40px Jakarta', '800 120px "Bricolage Grotesque"', '700 40px "Plus Jakarta Sans"'].map(f => document.fonts.load(f))); } catch (e) { }
  const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const D = '"Bricolage", "Bricolage Grotesque", system-ui, sans-serif', BF = '"Jakarta", "Plus Jakarta Sans", system-ui, sans-serif';
  g.fillStyle = hexCss(WALLS[exId]); g.fillRect(0, 0, W, H);
  try { // poza exercițiului pe tot cardul
    const img = new Image(); img.crossOrigin = 'anonymous'; img.src = PH(exId); await img.decode();
    // poza coboară puțin, ca textul de sus să nu atingă niciodată capul omului
    const tc = document.createElement('canvas'); tc.width = tc.height = 1; const tx = tc.getContext('2d'); tx.drawImage(img, img.width * .45, 2, img.width * .1, 4, 0, 0, 1, 1);
    const [r, gg, bb] = tx.getImageData(0, 0, 1, 1).data; g.fillStyle = `rgb(${r},${gg},${bb})`; g.fillRect(0, 0, W, H);
    const s = Math.max(W / img.width, (H - 190) / img.height), off = 170; g.drawImage(img, (W - img.width * s) / 2, off, img.width * s, img.height * s);
    const sg = g.createLinearGradient(0, off - 2, 0, off + 180); sg.addColorStop(0, `rgba(${r},${gg},${bb},1)`); sg.addColorStop(1, `rgba(${r},${gg},${bb},0)`); g.fillStyle = sg; g.fillRect(0, off - 2, W, 182);
  } catch (e) { console.warn(e); }
  const gr = g.createLinearGradient(0, 0, 0, 640); gr.addColorStop(0, LK[exId] + 'cc'); gr.addColorStop(1, LK[exId] + '00'); g.fillStyle = gr; g.fillRect(0, 0, W, 640);
  g.textAlign = 'center'; g.fillStyle = '#fff'; g.shadowColor = 'rgba(21,35,46,.25)'; g.shadowBlur = 24;
  g.font = `700 32px ${BF}`; g.fillText(`JUSTMOVE CHALLENGE · ${ex.name.toUpperCase()}`, W / 2, 100);
  g.font = `800 210px ${D}`; g.fillText(score.toLocaleString('ro-RO'), W / 2, 300);
  g.font = `700 38px ${BF}`; g.fillText('puncte', W / 2, 356); g.shadowBlur = 0;
  for (let i = 0; i < 5; i++) star(g, W / 2 - 160 + i * 80, 420, 28, i < res.st ? '#F2B33D' : 'rgba(255,255,255,.45)');
  g.textAlign = 'left'; g.fillStyle = '#FBF6EE'; g.fillRect(0, H - 190, W, 190);
  g.fillStyle = '#15232E'; g.font = `800 58px ${D}`; g.fillText('Just', 64, H - 108); const jw = g.measureText('Just').width;
  g.fillStyle = '#E8693F'; g.fillText('Move', 64 + jw, H - 108);
  g.fillStyle = '#58636E'; g.font = `700 30px ${BF}`; g.fillText('Fă și tu provocarea', 64, H - 56);
  g.textAlign = 'right'; g.fillStyle = '#15232E'; g.font = `800 34px ${BF}`; g.fillText('justmove.ro/demo-squat', W - 64, H - 82);
  return new Promise(r => c.toBlob(r, 'image/png'));
}
function star(g, x, y, r, col) {
  g.fillStyle = col; g.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  g.closePath(); g.fill();
}

/* ---------- desen peste cameră ---------- */
function sizeOv() { const d = Math.min(devicePixelRatio, 2); ov.width = innerWidth * d; ov.height = innerHeight * d; }
const EDGES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28], [27, 31], [28, 32]];
function mapper() {
  const W = ov.width, H = ov.height, vw = vid.videoWidth || 1, vh = vid.videoHeight || 1, s = Math.max(W / vw, H / vh), ox = (W - vw * s) / 2, oy = (H - vh * s) / 2;
  return { X: x => { const v = ox + x * vw * s; return live ? W - v : v; }, Y: y => oy + y * vh * s, W, H, s: W / 400 };
}
function drawOv(L) {
  const { X, Y, W, H, s } = mapper(); cx.clearRect(0, 0, W, H);
  if (!L) return;
  if (!smooth) smooth = L.map(p => ({ ...p }));
  else for (let i = 0; i < L.length; i++) { smooth[i].x += (L[i].x - smooth[i].x) * .72; smooth[i].y += (L[i].y - smooth[i].y) * .72; smooth[i].visibility = L[i].visibility; }
  const P = smooth, ok = i => (P[i].visibility ?? 1) > .4;
  const hit = R.d >= 1;
  cx.lineCap = 'round'; cx.lineWidth = 3.2 * s; cx.strokeStyle = 'rgba(255,255,255,.8)';
  for (const [a, b] of EDGES) if (ok(a) && ok(b)) { cx.beginPath(); cx.moveTo(X(P[a].x), Y(P[a].y)); cx.lineTo(X(P[b].x), Y(P[b].y)); cx.stroke(); }
  cx.fillStyle = '#fff';
  for (const i of [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28]) if (ok(i)) { cx.beginPath(); cx.arc(X(P[i].x), Y(P[i].y), 3.6 * s, 0, 7); cx.fill(); }
  if (mode !== 'run' && mode !== 'pause') return;
  const Y_ = (a, b) => Y((P[a].y + P[b].y) / 2), Xm = (a, b) => (X(P[a].x) + X(P[b].x)) / 2;
  const half = Math.abs(X(P[11].x) - X(P[12].x)) * 1.1 + 40 * s;
  cx.setLineDash([10 * s, 8 * s]); cx.lineWidth = 3 * s;
  if (ex.id === 'squat' || ex.id === 'lunge') { // linia-țintă pentru șolduri
    const ty = ex.id === 'squat' ? Y_(25, 26) : Y(B.hipY + B.leg * .3), mx = Xm(23, 24);
    cx.strokeStyle = '#F2B33D'; cx.beginPath(); cx.moveTo(mx - half, ty); cx.lineTo(mx + half, ty); cx.stroke(); cx.setLineDash([]);
    cx.fillStyle = hit ? '#4FAE63' : '#F2B33D'; cx.beginPath(); cx.arc(mx, Y_(23, 24), 9 * s, 0, 7); cx.fill();
    cx.lineWidth = 3 * s; cx.strokeStyle = '#fff'; cx.stroke();
  } else if (ex.id === 'jacks') { // cercuri pentru mâini și picioare
    const shY = Y_(11, 12), head = Math.max(shY - Y(P[0].y), 20 * s), mx = Xm(11, 12), sw = Math.abs(X(P[11].x) - X(P[12].x));
    const m = R.last || { armO: 0, legO: 0 };
    for (const sd of [-1, 1]) {
      ring(mx + sd * sw * .75, shY - head * 2.1, 22 * s, m.armO >= .85);
      ring(mx + sd * sw * 1.05, Y_(27, 28), 20 * s, m.legO >= .85);
    }
    cx.setLineDash([]);
  } else if (ex.id === 'plank' && plankLast) { // linia dreaptă umăr - gleznă
    const [a, h, k] = plankLast.s; const good = Math.abs(plankLast.dev) < .045;
    cx.strokeStyle = '#F2B33D'; cx.beginPath(); cx.moveTo(X(P[a].x), Y(P[a].y)); cx.lineTo(X(P[k].x), Y(P[k].y)); cx.stroke(); cx.setLineDash([]);
    cx.fillStyle = good ? '#4FAE63' : '#E8693F'; cx.beginPath(); cx.arc(X(P[h].x), Y(P[h].y), 10 * s, 0, 7); cx.fill(); cx.strokeStyle = '#fff'; cx.lineWidth = 3 * s; cx.stroke();
  }
  cx.setLineDash([]);
  function ring(x, y, r, on) { cx.setLineDash([]); cx.lineWidth = 4 * s; cx.strokeStyle = on ? '#4FAE63' : '#F2B33D'; cx.fillStyle = on ? 'rgba(79,174,99,.35)' : 'rgba(242,179,61,.18)'; cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.fill(); cx.stroke(); }
}

/* ---------- lumina din cameră ---------- */
const lc = document.createElement('canvas'); lc.width = lc.height = 16; const lx = lc.getContext('2d', { willReadFrequently: true }); let lightAt = 0;
function checkLight(t) {
  if (t - lightAt < .7 || !vid.videoWidth) return; lightAt = t;
  try { lx.drawImage(vid, 0, 0, 16, 16); const d = lx.getImageData(0, 0, 16, 16).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11; lightBad = s / 256 < 42; } catch (e) { }
}

/* ---------- bucla ---------- */
let lastT = now();
function loop() {
  requestAnimationFrame(loop);
  const t = now(), dtf = Math.min(.1, t - lastT); lastT = t;
  // antrenorul
  let tt = 0, k = 0;
  if (mode === 'home' || mode === 'intro' || mode === 'setup') { tt = t % (ex.T || 3); k = Math.floor(t / (ex.T || 3)); if (mode === 'setup' && ex.kind !== 'hold') tt = 0; }
  else if (mode === 'run' || mode === 'pause') { const c = clock(); if (ex.kind !== 'hold') { k = Math.floor(c / ex.T); tt = k < ex.reps && c >= 0 ? c - k * ex.T : 0; } }
  if (mode !== 'home' && !ex.video) { coach.pose(tt, ex.T || 3, k, t); coach.render(); }
  if (mode === 'home' || mode === 'res') return;

  if (live) checkLight(t);
  if (trk && vid.readyState >= 2 && vid.currentTime !== lastVT) {
    lastVT = vid.currentTime;
    let L = null, W = null; try { ({ L, W } = trk.detect(vid, performance.now())); } catch (e) { console.warn(e); }
    drawOv(L);
    const fc = frameCheck(L, ex.kind === 'hold' ? 'plank' : 'stand');
    if (mode === 'setup') setupStep(L, W, t);
    else if (mode === 'run' || mode === 'pause') {
      // pauză automată dacă ieși din cadru (doar cu camera live)
      const visible = ex.kind === 'hold' ? fc.parts.hips && fc.parts.feet : fc.ok || (fc.parts.hips && fc.parts.knees && fc.parts.feet);
      if (live) {
        if (!visible) { seenSince = 0; if (!lostSince) lostSince = t; if (mode === 'run' && t - lostSince > 1.3) pause(t); }
        else { lostSince = 0; if (!seenSince) seenSince = t; if (mode === 'pause' && t - seenSince > .7) resume(t); }
      }
      if (mode === 'run' && L) {
        if (ex.kind === 'hold') plankStep(L, t);
        else {
          const m = ex.metric(L, W, B); R.last = m;
          const k = ex.id === 'jacks' ? .85 : .6; R.d = R.d * (1 - k) + m.d * k;
          if (R.st === 'up') {
            if (R.d > ex.start) { R.st = 'down'; R.peak = { ...m, d: R.d }; R.tPeak = clock(); }
            else if (B && R.d < .08 && ex.id !== 'jacks') { R.still += dtf; if (R.still > 1) drift(B, sample(L, W)); }
          } else {
            R.still = 0;
            if (R.d > R.peak.d) { R.peak = { ...m, d: R.d }; R.tPeak = clock(); }
            if (R.d < ex.end) { R.st = 'up'; onRep(R.peak, R.tPeak); }
          }
        }
      }
    }
  }
  if (mode === 'intro' && t > introEnd) { mode = 'count'; cdStart = t; setStage('count'); }
  if (mode === 'count') {
    const n = 3 - Math.floor(t - cdStart), txt = n > 0 ? String(n) : 'START';
    if ($('big').textContent !== txt) { popup(txt, '', n > 0 ? null : RAT[0]); say(n > 0 ? 'c' + n : 'go', 3); }
    if (t - cdStart >= 3.5) startRun();
  }
  if (mode === 'run') {
    if (ex.kind !== 'hold') {
      const c = clock(), bt = bottoms(), cur = Math.min(ex.reps - 1, Math.max(0, Math.floor(c / ex.T)));
      for (let i = 0; i < ex.reps; i++) if (!moves[i] && c > bt[i] + Math.min(1.7, ex.T * .75) && !(R.st === 'down' && R.tPeak - bt[i] < ex.tol[1])) rate(i, RAT[4], '');
      if (live && !saidLast && ex.T > 2 && c > bt[ex.reps - 1] - ex.bot - .1) { saidLast = true; say('last', 2); }
      if (live && c > bt[ex.reps - 1] + Math.min(1.7, ex.T * .75) + .5 && R.st === 'up') finish();
      if (!ex.video) $('coachLbl').textContent = `${Math.min(ex.reps, cur + 1)} / ${ex.reps}`;
      if (cur !== drawBar.cur) drawBar(cur);
    } else if (plankT > 0) { const c = Math.min(ex.reps - 1, Math.floor(plankT / ex.win)); if (c !== drawBar.cur) drawBar(c); }
    if (popT && t > popT) { popup('', ''); popT = 0; }
  }
  // HUD
  $('mute').classList.toggle('talk', !V.muted && t < V.until);
  shown += (score - shown) * .2; if (Math.abs(score - shown) < 1) shown = score;
  $('score').textContent = Math.round(shown).toLocaleString('ro-RO');
  $('combo').textContent = combo >= 2 ? `Combo x${combo}` : '';
  $('reps').textContent = ex.kind === 'hold' ? `${Math.floor(plankT)} / ${ex.secs} s` : `${reps} / ${ex.reps}`;
}
drawBar(-1); loop();
