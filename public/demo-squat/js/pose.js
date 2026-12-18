// Tracking-ul corpului (MediaPipe Pose) + definițiile exercițiilor: ce măsurăm și cum notăm.
const CFG = window.JM;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const avg = (a, b) => (a + b) / 2;
const vis = (L, i) => L[i].visibility ?? 1;
const med = a => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };

/* ---------- încărcare model ---------- */
async function fetchModel(url, onP) {
  const res = await fetch(url);
  if (!res.ok) throw new Error('model ' + res.status);
  const total = +res.headers.get('content-length') || 0, rd = res.body.getReader(), parts = []; let got = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; if (total) onP(got / total); }
  const all = new Uint8Array(got); let o = 0; for (const c of parts) { all.set(c, o); o += c.length; }
  if (!CFG.b64) return all;
  const bin = atob(new TextDecoder().decode(all).trim()), buf = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
  return buf;
}
export async function loadTracker(onP) {
  const abs = u => new URL(u, document.baseURI).href;
  const { PoseLandmarker } = await import(abs(CFG.vision));
  const fs = { wasmLoaderPath: abs(CFG.wasm + 'vision_wasm_internal.js'), wasmBinaryPath: abs(CFG.wasm + 'vision_wasm_internal.wasm') };
  const opt = (buf, d) => ({ baseOptions: { modelAssetBuffer: buf, delegate: d }, runningMode: 'VIDEO', numPoses: 1,
    minPoseDetectionConfidence: .4, minPosePresenceConfidence: .4, minTrackingConfidence: .45 });
  let lm, model = 'full';
  const full = await fetchModel(CFG.models.full, p => onP(p * .88));
  onP(.92);
  try { lm = await PoseLandmarker.createFromOptions(fs, opt(full, 'GPU')); }
  catch (e) { // fără GPU: modelul mic, ca să rămână fluid
    console.warn('GPU indisponibil', e); model = 'lite';
    const lite = await fetchModel(CFG.models.lite, p => onP(.92 + p * .06));
    lm = await PoseLandmarker.createFromOptions(fs, opt(lite, 'CPU'));
  }
  onP(1);
  return { model, detect(video, ts) { const r = lm.detectForVideo(video, ts); return { L: r.landmarks?.[0] || null, W: r.worldLandmarks?.[0] || null }; } };
}

/* ---------- geometrie ---------- */
const sub = (p, q) => [p.x - q.x, p.y - q.y, p.z - q.z];
function ang(W, a, b, c) {
  const u = sub(W[a], W[b]), w = sub(W[c], W[b]);
  return Math.acos(clamp((u[0] * w[0] + u[1] * w[1] + u[2] * w[2]) / (Math.hypot(...u) * Math.hypot(...w) + 1e-9), -1, 1)) * 57.2958;
}
function lean3(W) { // unghiul trunchiului față de verticală, în 3D
  const vx = avg(W[11].x, W[12].x) - avg(W[23].x, W[24].x), vy = avg(W[11].y, W[12].y) - avg(W[23].y, W[24].y), vz = avg(W[11].z, W[12].z) - avg(W[23].z, W[24].z);
  return Math.acos(clamp(Math.abs(vy) / (Math.hypot(vx, vy, vz) + 1e-9), 0, 1)) * 57.2958;
}
const kneeA = W => avg(ang(W, 23, 25, 27), ang(W, 24, 26, 28));

/* ---------- verificarea cadrului (ecranul de pregătire) ---------- */
export function frameCheck(L, kind) {
  const none = { head: false, hips: false, knees: false, feet: false };
  if (!L) return { ok: false, parts: none, hint: 'none' };
  const inF = i => L[i].y > .005 && L[i].y < .992 && L[i].x > .005 && L[i].x < .995;
  const side = kind === 'plank';
  const P = {
    head: vis(L, 0) > .5 && inF(0),
    hips: side ? (vis(L, 23) > .5 || vis(L, 24) > .5) : vis(L, 23) > .5 && vis(L, 24) > .5,
    knees: side ? (vis(L, 25) > .4 || vis(L, 26) > .4) : vis(L, 25) > .4 && vis(L, 26) > .4,
    feet: side ? ((vis(L, 27) > .3 && inF(27)) || (vis(L, 28) > .3 && inF(28))) : vis(L, 27) > .3 && vis(L, 28) > .3 && inF(27) && inF(28)
  };
  let hint = null;
  if (!side) {
    const top = L[0].y, bot = Math.max(L[27].y, L[28].y), h = bot - top, mx = avg(L[23].x, L[24].x);
    if (top < .03 || h > .9) hint = 'back';
    else if (P.head && P.feet && h < .3) hint = 'closer';
    else if (mx < .2 || mx > .8) hint = 'center';
  }
  if (!hint && !P.feet && P.head && P.hips) hint = 'feet';
  if (!hint && !(P.head && P.hips && P.knees && P.feet)) hint = 'back';
  return { ok: !hint, parts: P, hint };
}

/* ---------- calibrare (o secundă în picioare) ---------- */
export function sample(L, W) {
  const hy = avg(L[23].y, L[24].y), ky = avg(L[25].y, L[26].y), ay = avg(L[27].y, L[28].y);
  return { r: (ky - hy) / Math.max(ay - ky, .02), hipY: hy, leg: ay - hy, A: W ? kneeA(W) : 172, lean: W ? lean3(W) : 8 };
}
export function calibrate(S) {
  const B = {}; for (const k of ['r', 'hipY', 'leg', 'A', 'lean']) B[k] = med(S.map(s => s[k]));
  B.r = Math.max(.35, B.r); B.A = clamp(B.A, 150, 180); B.lean = clamp(B.lean, 0, 25); return B;
}
// recalibrare lentă cât stai drept între repetări (dacă te muți puțin, nu se strică măsurătoarea)
export function drift(B, s) { for (const k of ['r', 'hipY', 'leg', 'A']) B[k] += (s[k] - B[k]) * .04; B.r = Math.max(.35, B.r); B.A = clamp(B.A, 150, 180); }

/* ---------- exercițiile ---------- */
// d = cât de „adânc" e mișcarea: 0 = start, 1 = ținta atinsă
export const TIPS = { lower: 'Coboară mai jos', knees: 'Genunchii în afară', chest: 'Pieptul sus, spatele drept', rhythm: 'Ține ritmul antrenorului',
  arms: 'Brațele sus, deasupra capului', wider: 'Sari mai larg', hips_up: 'Ridică șoldurile', hips_down: 'Coboară șoldurile' };

// video: antrenorul filmat (Cătălin) în loc de 3D, ex. { src: 'video/catalin-squat.mp4', start: 0, bottoms: [1.4, 4.6, ...] }
//        bottoms = secundele din video în care antrenorul e jos la fiecare repetare
export const EX = {
  squat: {
    id: 'squat', name: 'Genuflexiuni', reps: 10, T: 3.2, bot: 1.41, start: .35, end: .15, tol: [.45, 1.6], kind: 'rep', intro: 'ex_squat', cue: 'Coboară șoldurile până la linie',
    metric(L, W, B) {
      const hy = avg(L[23].y, L[24].y), ky = avg(L[25].y, L[26].y), ay = avg(L[27].y, L[28].y);
      const r = (ky - hy) / Math.max(ay - ky, .02), d2 = (B.r - r) / B.r / .8;
      let d = d2, lean = B.lean;
      if (W) { d = .6 * (B.A - kneeA(W)) / Math.max(B.A - 92, 40) + .4 * d2; lean = lean3(W); }
      const aw = Math.abs(L[27].x - L[28].x);
      return { d, lean, kv: aw > .045 ? Math.abs(L[25].x - L[26].x) / aw : 1 };
    },
    judge(m, B) {
      const depthQ = clamp((m.d - .45) / .55, 0, 1), leanPen = clamp((m.lean - B.lean - 42) / 20, 0, 1) * .6, kvPen = m.kv < .78 ? clamp((.78 - m.kv) / .2, 0, 1) * .5 : 0;
      return { depthQ, formQ: clamp(1 - leanPen - kvPen, 0, 1), parts: [[depthQ, 'lower'], [1 - kvPen * 2, 'knees'], [1 - leanPen / .6, 'chest']] };
    }
  },
  lunge: {
    id: 'lunge', name: 'Fandări', reps: 10, T: 3.6, bot: 1.58, start: .35, end: .15, tol: [.5, 1.8], kind: 'rep', intro: 'ex_lunge', cue: 'Coboară până la linie, alternează picioarele',
    metric(L, W, B) {
      const hy = avg(L[23].y, L[24].y), d2 = (hy - B.hipY) / (B.leg * .3);
      let d = d2, lean = B.lean;
      if (W) { d = .55 * (B.A - Math.min(ang(W, 23, 25, 27), ang(W, 24, 26, 28))) / Math.max(B.A - 95, 40) + .45 * d2; lean = lean3(W); }
      return { d, lean };
    },
    judge(m, B) {
      const depthQ = clamp((m.d - .45) / .55, 0, 1), leanPen = clamp((m.lean - B.lean - 22) / 18, 0, 1) * .6;
      return { depthQ, formQ: 1 - leanPen, parts: [[depthQ, 'lower'], [1 - leanPen / .6, 'chest']] };
    }
  },
  jacks: {
    id: 'jacks', name: 'Jumping jacks', reps: 20, T: 1.25, bot: .62, start: .45, end: .25, tol: [.2, .62], kind: 'rep', intro: 'ex_jacks', cue: 'Mâinile în cercurile de sus, picioarele larg',
    metric(L) {
      const sw = Math.max(Math.abs(L[11].x - L[12].x), .03), legO = clamp((Math.abs(L[27].x - L[28].x) / sw - 1) / .65, 0, 1.2);
      const shY = avg(L[11].y, L[12].y), head = Math.max(shY - L[0].y, .03);
      const armO = avg(clamp((shY - L[15].y) / head / 1.8, 0, 1.2), clamp((shY - L[16].y) / head / 1.8, 0, 1.2));
      return { d: (legO + armO) / 2, armO, legO };
    },
    judge(m) {
      const depthQ = clamp((m.d - .5) / .42, 0, 1);
      return { depthQ, formQ: clamp(Math.min(m.armO, m.legO) / .85, 0, 1), parts: [[m.armO / .85, 'arms'], [m.legO / .85, 'wider']] };
    }
  },
  plank: {
    id: 'plank', name: 'Plank', reps: 10, secs: 30, win: 3, kind: 'hold', intro: 'ex_plank', cue: 'Șoldurile pe linia galbenă',
    metric(L, asp) { // vedere din profil: umăr, șold, gleznă de pe partea care se vede mai bine
      const s = vis(L, 11) + vis(L, 23) + vis(L, 27) >= vis(L, 12) + vis(L, 24) + vis(L, 28) ? [11, 23, 27] : [12, 24, 28];
      const P = s.map(i => ({ x: L[i].x * asp, y: L[i].y }));
      const dx = P[2].x - P[0].x, dy = P[2].y - P[0].y, len = Math.hypot(dx, dy) || 1;
      const flat = Math.atan2(Math.abs(dy), Math.abs(dx)) * 57.3;
      const dev = ((P[1].y - P[0].y) * dx - (P[1].x - P[0].x) * dy) / (len * len) * Math.sign(dx || 1);
      return { inPlank: flat < 35 && len > .25 && vis(L, s[0]) > .4 && vis(L, s[1]) > .4, dev, s };
    }
  }
};
