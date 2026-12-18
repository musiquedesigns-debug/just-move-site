// Antrenorul 3D JustMove: manechin stilizat, construit din cod, cu poze pentru fiecare exercițiu.
import * as THREE from 'three';

const ease = x => x * x * (3 - 2 * x);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const LT = .45, LS = .44, ANK = .088, HIPW = .095;

export const WALLS = { squat: 0x8CCBE8, lunge: 0xF2B33D, jacks: 0xE8693F, plank: 0x4FAE63 };

/* ---------- geometrie netedă ---------- */
function limbGeo(r1, r2, len, seg = 22) {
  // profil rotit: capac jos (r2), con ușor, capac sus (r1); vârful de sus în y=0, vârful de jos în y=-len
  const pts = [];
  for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + i / 8 * Math.PI / 2; pts.push(new THREE.Vector2(Math.cos(a) * r2, -len + Math.sin(a) * r2)); }
  for (let i = 1; i <= 6; i++) { const t = i / 7, r = r2 + (r1 - r2) * ease(t); pts.push(new THREE.Vector2(r * (1 + Math.sin(t * Math.PI) * .06), -len + t * len)); }
  for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; pts.push(new THREE.Vector2(Math.cos(a) * r1, Math.sin(a) * r1)); }
  const g = new THREE.LatheGeometry(pts, seg); g.computeVertexNormals(); return g;
}
function profileGeo(prof, seg = 32) {
  const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), seg); g.computeVertexNormals(); return g;
}
function roomEnv(renderer) {
  // lumină de studio pentru reflexii moi (în stilul RoomEnvironment din three.js)
  const s = new THREE.Scene();
  const box = new THREE.Mesh(new THREE.BoxGeometry(10, 6, 10), new THREE.MeshStandardMaterial({ color: 0x8a8a8a, side: THREE.BackSide }));
  box.position.y = 2.5; s.add(box);
  const lamp = (w, h, x, y, z, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: 0xffffff })); m.material.color.multiplyScalar(k); m.position.set(x, y, z); m.lookAt(0, 1, 0); s.add(m); };
  lamp(4, 2, 0, 5.4, 0, 6); lamp(2, 3, -4.8, 2.5, 1.5, 3.5); lamp(2, 3, 4.8, 2.5, 1.5, 3); lamp(3, 2, 0, 2.5, 4.8, 2);
  const pm = new THREE.PMREMGenerator(renderer); const t = pm.fromScene(s, .04).texture; pm.dispose(); return t;
}

export function createCoach() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  scene.environment = roomEnv(renderer);
  const cam = new THREE.PerspectiveCamera(30, 1, .1, 60);

  const key = new THREE.DirectionalLight(0xfff3e6, 2.1); key.position.set(2.4, 4.8, 3.6); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -2.2, right: 2.2, top: 2.6, bottom: -1.2, near: .5, far: 14 });
  key.shadow.radius = 6; key.shadow.bias = -.0005; key.shadow.normalBias = .02; scene.add(key);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xcfc6b5, .55));

  // podea albă și perete plin, culori exacte de brand (fără tone mapping); umbrele cad pe un strat separat
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 12), new THREE.MeshBasicMaterial({ color: 0xFAF7F2, toneMapped: false }));
  floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(20, 12), new THREE.ShadowMaterial({ opacity: .17 }));
  shade.rotation.x = -Math.PI / 2; shade.position.y = .002; shade.receiveShadow = true; scene.add(shade);
  const wallM = new THREE.MeshBasicMaterial({ color: WALLS.squat, toneMapped: false });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(20, 10), wallM); wall.position.set(0, 4.9, -1.9); scene.add(wall);
  // racord curb perete-podea (fundal de studio)
  const cyc = new THREE.Mesh(new THREE.CylinderGeometry(.6, .6, 20, 24, 1, true, Math.PI, Math.PI / 2), wallM);
  cyc.rotation.z = Math.PI / 2; cyc.position.set(0, .6, -1.3); scene.add(cyc);
  // umbră de contact moale
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const cx = cv.getContext('2d');
  const gr = cx.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(0,0,0,.42)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); cx.fillStyle = gr; cx.fillRect(0, 0, 128, 128);
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = .004; scene.add(blob);

  /* ---------- materiale ---------- */
  const fab = (c, sh) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .78, sheen: 1, sheenRoughness: .55, sheenColor: new THREE.Color(sh) });
  const SKIN = new THREE.MeshPhysicalMaterial({ color: 0xD49C77, roughness: .5, clearcoat: .08, sheen: .4, sheenColor: new THREE.Color(0xffd9c4) });
  const TEE = fab(0x17483A, 0x5fa58a), PANT = fab(0x1B2430, 0x6a7a90), HAIR = new THREE.MeshStandardMaterial({ color: 0x2A1D17, roughness: .6 });
  const SHOE = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .4, clearcoat: .5 }), SOLE = new THREE.MeshStandardMaterial({ color: 0xF2B33D, roughness: .55 });
  const mesh = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; return o; };
  const ball = (r, m) => mesh(new THREE.SphereGeometry(r, 28, 20), m);
  const G = () => new THREE.Group();

  /* ---------- corpul ---------- */
  const coach = G(); scene.add(coach);
  const root = G(); coach.add(root);
  const pelvis = mesh(profileGeo([[0, -.07], [.1, -.06], [.135, -.01], [.14, .05], [.132, .12], [0, .125]]), PANT);
  pelvis.scale.set(1.16, 1, .8); root.add(pelvis);
  const spine = G(); spine.position.y = .04; root.add(spine);
  const torso = mesh(profileGeo([[0, .02], [.128, .03], [.125, .1], [.138, .2], [.158, .3], [.164, .37], [.15, .43], [.11, .475], [.05, .49], [0, .49]]), TEE);
  torso.scale.set(1.14, 1, .74); spine.add(torso);
  // sigla JustMove pe piept
  const lc = document.createElement('canvas'); lc.width = 512; lc.height = 128; const lx = lc.getContext('2d');
  lx.font = '800 88px Bricolage, "Bricolage Grotesque", system-ui, sans-serif'; lx.textBaseline = 'middle';
  lx.fillStyle = '#FBF6EE'; lx.fillText('Just', 30, 68); const jw = lx.measureText('Just').width; lx.fillStyle = '#F2B33D'; lx.fillText('Move', 30 + jw, 68);
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(.19, .0475), new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(lc), transparent: true, roughness: .8 }));
  logo.position.set(.01, .33, .122); logo.rotation.y = .05; spine.add(logo);
  const chest = G(); chest.position.y = .45; spine.add(chest);
  const neck = mesh(limbGeo(.045, .05, .07), SKIN); neck.position.y = .1; chest.add(neck);
  const head = G(); head.position.y = .1; chest.add(head);
  const skull = ball(.103, SKIN); skull.scale.set(.9, 1.07, .98); skull.position.y = .1; head.add(skull);
  const hair = mesh(new THREE.SphereGeometry(.109, 28, 14, 0, Math.PI * 2, 0, Math.PI * .55), HAIR);
  hair.position.set(0, .11, -.01); hair.rotation.x = -.42; hair.scale.set(.94, 1.08, 1.04); head.add(hair);
  const bun = ball(.045, HAIR); bun.position.set(0, .17, -.085); head.add(bun);
  for (const sd of [1, -1]) { const e = ball(.02, SKIN); e.scale.set(.5, 1, .8); e.position.set(.092 * sd, .095, -.005); head.add(e); }

  const arms = [1, -1].map(sd => {
    const sh = G(); sh.position.set(.19 * sd, -.02, 0); chest.add(sh);
    const cap = ball(.064, TEE); cap.scale.set(1, .95, .95); sh.add(cap);
    const sleeve = mesh(limbGeo(.064, .056, .1), TEE); sh.add(sleeve);
    const up = mesh(limbGeo(.05, .042, .28), SKIN); up.position.y = -.01; sh.add(up);
    const el = G(); el.position.y = -.29; sh.add(el);
    const fo = mesh(limbGeo(.042, .033, .24), SKIN); el.add(fo);
    const hand = mesh(limbGeo(.033, .03, .085), SKIN); hand.position.y = -.25; hand.scale.set(1.15, 1, .7); el.add(hand);
    return { sh, el, sd };
  });
  const legs = [1, -1].map(sd => {
    const hip = G(); hip.position.set(HIPW * sd, -.01, 0); root.add(hip);
    const th = mesh(limbGeo(.084, .058, LT), PANT); hip.add(th);
    const kn = G(); kn.position.y = -LT; hip.add(kn);
    kn.add(ball(.058, PANT));
    const sn = mesh(limbGeo(.058, .042, LS), PANT); kn.add(sn);
    const an = G(); an.position.y = -LS; kn.add(an);
    const foot = G(); an.add(foot);
    const shoe = mesh(limbGeo(.05, .046, .17), SHOE); shoe.rotation.x = Math.PI / 2; shoe.scale.set(1.05, 1, .8); shoe.position.set(0, -.035, .12); foot.add(shoe);
    const sole = mesh(limbGeo(.054, .05, .18), SOLE); sole.rotation.x = Math.PI / 2; sole.scale.set(1.08, 1, .28); sole.position.set(0, -.07, .125); foot.add(sole);
    return { hip, kn, an, foot, sd };
  });

  /* ---------- cinematică ---------- */
  // unghiuri „înainte de la verticală": coapsa (th), gamba (sh); splay = depărtare laterală
  function setLeg(L, th, shn, splay = .08, pitch = 0, toe = .22) {
    L.hip.rotation.set(-th, 0, splay * L.sd);
    L.kn.rotation.set(th - shn, 0, 0);
    L.an.rotation.set(shn + pitch, toe * L.sd, -splay * L.sd);
  }
  // IK în plan sagital: șold (y,z) -> gleznă (y,z), genunchiul spre înainte
  function ik(hy, hz, ay, az) {
    const dy = ay - hy, dz = az - hz; let d = Math.hypot(dy, dz); d = Math.min(d, LT + LS - 1e-3);
    const phi = Math.atan2(dz, -dy);
    const a1 = Math.acos(clamp((LT * LT + d * d - LS * LS) / (2 * LT * d), -1, 1));
    const a2 = Math.acos(clamp((LS * LS + d * d - LT * LT) / (2 * LS * d), -1, 1));
    return [phi + a1, phi - a2];
  }
  function arm(A, fwd, abd, elbow, lean) { A.sh.rotation.set(-fwd - lean, 0, abd * A.sd); A.el.rotation.set(-elbow, 0, 0); }
  function reset() { coach.rotation.set(0, 0, 0); root.rotation.set(0, 0, 0); spine.rotation.set(0, 0, 0); head.rotation.set(0, 0, 0); }

  function squatCurve(tt, T) { // coborâre ~40%, jos ~8%, urcare ~34%, pauză
    const d = T * .4, h = T * .08, u = T * .34;
    if (tt < d) return ease(tt / d); if (tt < d + h) return 1; if (tt < d + h + u) return 1 - ease((tt - d - h) / u); return 0;
  }
  const POSE = {
    squat(tt, T, k, t) {
      const s = squatCurve(tt, T), b = s * 1.6, a = s * .6, lean = .04 + s * .58 + (1 - s) * Math.sin(t * 2.1) * .01;
      root.position.set(0, ANK + (LS * Math.cos(a) + LT * Math.cos(b)) * Math.cos(.08) + .01, LS * Math.sin(a) - LT * Math.sin(b));
      for (const L of legs) setLeg(L, b, -a, .08);
      spine.rotation.x = lean; head.rotation.x = -lean * .75;
      for (const A of arms) arm(A, s * 1.5, .12 - s * .07, .12 + s * .1, lean);
      return s;
    },
    lunge(tt, T, k, t) {
      const s = squatCurve(tt, T), st = clamp(s * 1.7, 0, 1), dn = clamp((s - .25) / .75, 0, 1);
      const front = k % 2 ? legs[1] : legs[0], back = k % 2 ? legs[0] : legs[1];
      const stand = ANK + LS + LT - .004, fz = .66 * ease(st), fy = ANK + .07 * Math.sin(Math.PI * st) * (s < .6 ? 1 : 0);
      const hy = stand - .44 * ease(dn), hz = fz * .42 - .02 * dn;
      root.position.set(0, hy + .01, hz);
      const [t1, s1] = ik(hy, hz, fy, fz); setLeg(front, t1, s1, .05, 0, .12);
      const by = ANK + .1 * ease(dn), [t2, s2] = ik(hy, hz, by, -.06 * dn); setLeg(back, t2, s2, .05, .95 * ease(dn), .12);
      spine.rotation.x = .05 + .06 * dn; head.rotation.x = -.05;
      for (const A of arms) arm(A, .2 * dn, .18, .25 + .5 * dn, .05);
      return s;
    },
    jacks(tt, T, k, t) {
      const p = tt / T, o = .5 - .5 * Math.cos(2 * Math.PI * p), air = Math.pow(Math.sin(2 * Math.PI * p), 2);
      const land = 1 - Math.abs(Math.sin(2 * Math.PI * p)), bend = .22 * land;
      const fx = .11 + .27 * o, sp = Math.atan2(fx - HIPW, LT + LS);
      const b = bend * 1.1, a = bend * .55;
      root.position.set(0, ANK + .085 * air + (LS * Math.cos(a) + LT * Math.cos(b)) * Math.cos(sp) + .01, LS * Math.sin(a) - LT * Math.sin(b));
      for (const L of legs) setLeg(L, b, -a, sp, .25 * air, .15);
      spine.rotation.x = .03 + bend * .3; head.rotation.x = -.03;
      for (const A of arms) arm(A, .05, .1 + 2.85 * o, .1, spine.rotation.x);
      return o;
    },
    plank(tt, T, k, t) {
      const inc = .17, br = Math.sin(t * 1.6) * .006;
      coach.rotation.y = 0;
      root.rotation.x = Math.PI / 2 - inc;
      root.position.set(0, .262 + br, -.12);
      for (const L of legs) setLeg(L, 0, 0, .05, -.9, 0);
      spine.rotation.x = 0; head.rotation.x = .1;
      for (const A of arms) { A.sh.rotation.set(-(Math.PI / 2 - inc) + .02, 0, .02 * A.sd); A.el.rotation.set(-Math.PI / 2 + .05, 0, -.12 * A.sd); }
      return 0;
    }
  };
  const VIEW = { // unghiul camerei pe exercițiu: rotirea antrenorului, centrul și cât trebuie să încapă
    squat: { yaw: .58, cy: .9, h: 2.15, w: 1.25 },
    lunge: { yaw: 1.0, cy: .9, h: 2.15, w: 1.5 },
    jacks: { yaw: .12, cy: 1.0, h: 2.45, w: 1.6 },
    plank: { yaw: -Math.PI / 2 + .32, cy: .34, h: .95, w: 2.05 }
  };

  let ex = 'squat', el = null;
  function frame(w, h) {
    const asp = w / h, v = VIEW[ex]; cam.aspect = asp;
    const tf = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)), d = Math.max(v.h / 2 / tf, v.w / 2 / (tf * asp)) + .2;
    cam.position.set(0, v.cy + .1 + (ex === 'plank' ? .05 : 0), d); cam.lookAt(0, v.cy - .02, 0); cam.updateProjectionMatrix();
  }
  function fit() {
    if (!el) return; const w = el.clientWidth || 1, h = el.clientHeight || 1;
    renderer.setSize(w, h); frame(w, h);
  }
  return {
    el: renderer.domElement,
    mount(node) { el = node; node.appendChild(renderer.domElement); fit(); },
    fit,
    setExercise(id) { ex = id; wallM.color.setHex(WALLS[id]); reset(); coach.rotation.y = VIEW[id].yaw; fit(); },
    // tt = secunde în repetare, T = durata repetării, k = indexul repetării
    pose(tt, T, k, t) {
      reset(); coach.rotation.y = VIEW[ex].yaw;
      const v = POSE[ex](tt, T, k, t);
      if (ex === 'plank') coach.rotation.y = VIEW.plank.yaw;
      const wp = new THREE.Vector3(); root.getWorldPosition(wp);
      blob.position.x = wp.x; blob.position.z = wp.z;
      blob.scale.set(ex === 'plank' ? 2.1 : .95, ex === 'plank' ? .8 : .7, 1);
      blob.rotation.z = ex === 'plank' ? coach.rotation.y : 0;
      return v;
    },
    render() { renderer.render(scene, cam); },
    cam, renderer,
    snapshot(w, h) { // randare la rezoluție mare pentru cardul de scor
      renderer.setSize(w, h, false); frame(w, h); renderer.render(scene, cam);
      const c = document.createElement('canvas'); c.width = renderer.domElement.width; c.height = renderer.domElement.height;
      c.getContext('2d').drawImage(renderer.domElement, 0, 0); fit(); return c;
    }
  };
}
