// Reboot 15: clipurile video pentru cumpărători, păstrate în R2 (binding VIDEO, bucket justmove-video).
//
// Cumpărători:  POST /api/r15/login {cod}  -> cookie jm_r15
//               GET  /api/r15/clipuri      -> lista clipurilor (doar cu cookie valid)
//               GET  /api/r15/media/<fis>  -> video/poster cu suport Range (doar cu cookie valid)
// Admin:        /api/r15/admin/*  cu antetul x-admin-key (cheia nu stă în cod, doar hash-ul ei)
//
// Configurația (coduri de acces + clipuri) stă în R2, în reboot15/config.json.

const ADMIN_HASH = 'c2dbc34b150ae6b7f49cbb75a2ec4736322844fa136c310b986fbc9d3331277d';
const CFG_KEY = 'reboot15/config.json';
const NAME_RE = /^[a-z0-9][a-z0-9._-]{0,80}$/;
const COOKIE = 'jm_r15';

const json = (data, status = 200, extra = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra } });

const normCod = (c) => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

function emptyCfg() {
  return { coduri: [], clipuri: [1, 2, 3, 4].map((n) => ({ n, titlu: '', durata: '', video: '', poster: '' })) };
}

let cache = { t: 0, cfg: null };
async function getCfg(env, fresh = false) {
  if (!fresh && cache.cfg && Date.now() - cache.t < 30000) return cache.cfg;
  const o = await env.VIDEO.get(CFG_KEY);
  const cfg = o ? await o.json() : emptyCfg();
  cache = { t: Date.now(), cfg };
  return cfg;
}

function cookieCod(req) {
  const m = (req.headers.get('cookie') || '').match(new RegExp('(?:^|;\\s*)' + COOKIE + '=([A-Z0-9]+)'));
  return m ? m[1] : '';
}

async function hasAccess(req, env) {
  const c = cookieCod(req);
  if (!c) return false;
  const cfg = await getCfg(env);
  return cfg.coduri.some((x) => normCod(x) === c);
}

const mediaUrl = (key) => (key ? '/api/r15/media/' + key.replace(/^reboot15\//, '') : '');
function publicClips(cfg) {
  return cfg.clipuri.map((c) => ({ n: c.n, titlu: c.titlu, durata: c.durata, gata: !!c.video, video: mediaUrl(c.video), poster: mediaUrl(c.poster) }));
}

async function sha256hex(s) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

const sizes = new Map(); // cache mic pentru mărimea fișierelor

async function media(req, env, name) {
  if (!NAME_RE.test(name) || name === 'config.json') return new Response('Nu există', { status: 404 });
  if (!(await hasAccess(req, env))) return new Response('Acces doar pentru cursanții Reboot 15', { status: 403 });
  const key = 'reboot15/' + name;

  let meta = sizes.get(key);
  if (!meta) {
    const head = await env.VIDEO.head(key);
    if (!head) return new Response('Nu există', { status: 404 });
    const h = new Headers();
    head.writeHttpMetadata(h);
    meta = { size: head.size, etag: head.httpEtag, type: h.get('content-type') || 'application/octet-stream' };
    sizes.set(key, meta);
  }
  const { size } = meta;
  const headers = new Headers({
    'content-type': meta.type,
    etag: meta.etag,
    'accept-ranges': 'bytes',
    'cache-control': 'private, max-age=86400',
    'content-disposition': 'inline',
    'x-robots-tag': 'noindex',
  });

  let start = 0, end = size - 1, partial = false;
  const m = (req.headers.get('range') || '').match(/^bytes=(\d*)-(\d*)$/);
  if (m && (m[1] !== '' || m[2] !== '')) {
    if (m[1] === '') start = Math.max(0, size - Number(m[2]));
    else {
      start = Number(m[1]);
      if (m[2] !== '') end = Math.min(Number(m[2]), size - 1);
    }
    if (start >= size || start > end) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${size}` } });
    partial = true;
  }
  if (partial) headers.set('content-range', `bytes ${start}-${end}/${size}`);
  const status = partial ? 206 : 200;
  if (req.method === 'HEAD') {
    headers.set('content-length', String(end - start + 1));
    return new Response(null, { status, headers });
  }
  const obj = await env.VIDEO.get(key, partial ? { range: { offset: start, length: end - start + 1 } } : {});
  if (!obj) return new Response('Nu există', { status: 404 });
  return new Response(obj.body, { status, headers });
}

function cleanCfg(input, old) {
  const cfg = emptyCfg();
  cfg.coduri = (Array.isArray(input.coduri) ? input.coduri : [])
    .map((c) => String(c).trim().toUpperCase().slice(0, 40))
    .filter((c) => normCod(c).length >= 6)
    .slice(0, 200);
  const key = (k) => (typeof k === 'string' && k.startsWith('reboot15/') && NAME_RE.test(k.slice(9)) ? k : '');
  for (const c of cfg.clipuri) {
    const src = (input.clipuri || []).find((x) => Number(x.n) === c.n) || (old.clipuri || []).find((x) => x.n === c.n) || {};
    c.titlu = String(src.titlu || '').slice(0, 80);
    c.durata = String(src.durata || '').slice(0, 10);
    c.video = key(src.video);
    c.poster = key(src.poster);
  }
  return cfg;
}

async function admin(req, env, path, url) {
  const k = req.headers.get('x-admin-key') || '';
  if (!k || (await sha256hex(k)) !== ADMIN_HASH) return json({ ok: false, error: 'cheie' }, 401);
  const nameKey = (n) => (NAME_RE.test(n || '') && n !== 'config.json' ? 'reboot15/' + n : null);

  if (path === 'config' && req.method === 'GET') return json({ ok: true, cfg: await getCfg(env, true) });

  if (path === 'config' && req.method === 'POST') {
    const old = await getCfg(env, true);
    const cfg = cleanCfg(await req.json(), old);
    // șterge fișierele înlocuite, ca să nu ocupe loc
    const used = new Set(cfg.clipuri.flatMap((c) => [c.video, c.poster]).filter(Boolean));
    const gone = old.clipuri.flatMap((c) => [c.video, c.poster]).filter((x) => x && !used.has(x));
    if (gone.length) await env.VIDEO.delete(gone);
    gone.forEach((g) => sizes.delete(g));
    await env.VIDEO.put(CFG_KEY, JSON.stringify(cfg, null, 1), { httpMetadata: { contentType: 'application/json' } });
    cache = { t: Date.now(), cfg };
    return json({ ok: true, cfg });
  }

  if (path === 'up/start' && req.method === 'POST') {
    const b = await req.json();
    const key = nameKey(b.name);
    if (!key) return json({ ok: false, error: 'nume' }, 400);
    const up = await env.VIDEO.createMultipartUpload(key, { httpMetadata: { contentType: String(b.type || 'video/mp4') } });
    return json({ ok: true, key, uploadId: up.uploadId });
  }

  if (path === 'up/part' && req.method === 'PUT') {
    const key = nameKey(url.searchParams.get('name'));
    const n = Number(url.searchParams.get('n'));
    if (!key || !(n >= 1 && n <= 10000) || !req.body) return json({ ok: false, error: 'parametri' }, 400);
    const up = env.VIDEO.resumeMultipartUpload(key, url.searchParams.get('uploadId'));
    const part = await up.uploadPart(n, req.body);
    return json({ ok: true, part });
  }

  if (path === 'up/done' && req.method === 'POST') {
    const b = await req.json();
    const key = nameKey(b.name);
    if (!key) return json({ ok: false, error: 'nume' }, 400);
    const up = env.VIDEO.resumeMultipartUpload(key, b.uploadId);
    const obj = await up.complete(b.parts);
    sizes.delete(key);
    return json({ ok: true, key, size: obj.size });
  }

  if (path === 'up/abort' && req.method === 'POST') {
    const b = await req.json();
    const key = nameKey(b.name);
    if (key) await env.VIDEO.resumeMultipartUpload(key, b.uploadId).abort().catch(() => {});
    return json({ ok: true });
  }

  if (path === 'put' && req.method === 'PUT') {
    const key = nameKey(url.searchParams.get('name'));
    if (!key || !req.body) return json({ ok: false, error: 'nume' }, 400);
    await env.VIDEO.put(key, req.body, { httpMetadata: { contentType: url.searchParams.get('type') || 'image/jpeg' } });
    sizes.delete(key);
    return json({ ok: true, key });
  }

  return json({ ok: false, error: 'ruta' }, 404);
}

export async function handleReboot15(req, env, url) {
  const path = url.pathname.slice('/api/r15/'.length);
  try {
    if (path.startsWith('media/') && (req.method === 'GET' || req.method === 'HEAD')) return await media(req, env, path.slice(6));

    if (path === 'clipuri' && req.method === 'GET') {
      if (!(await hasAccess(req, env))) return json({ ok: false }, 401);
      return json({ ok: true, clipuri: publicClips(await getCfg(env)) });
    }

    if (path === 'login' && req.method === 'POST') {
      const b = await req.json().catch(() => ({}));
      const c = normCod(b.cod);
      const cfg = await getCfg(env, true);
      if (!c || !cfg.coduri.some((x) => normCod(x) === c)) {
        await new Promise((r) => setTimeout(r, 700));
        return json({ ok: false, error: 'cod' }, 401);
      }
      return json({ ok: true, clipuri: publicClips(cfg) }, 200, {
        'set-cookie': `${COOKIE}=${c}; Path=/; Max-Age=31536000; HttpOnly; Secure; SameSite=Lax`,
      });
    }

    if (path === 'iesire' && req.method === 'POST')
      return json({ ok: true }, 200, { 'set-cookie': `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax` });

    if (path.startsWith('admin/')) return await admin(req, env, path.slice(6), url);
    return json({ ok: false, error: 'ruta' }, 404);
  } catch (e) {
    console.log('r15 error', e && e.message);
    return json({ ok: false, error: 'server' }, 500);
  }
}
