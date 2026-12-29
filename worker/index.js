// Worker JustMove: servește site-ul din public/ și trimite formularele pe email.
// POST /api/form -> email către TO_EMAIL prin Cloudflare Email Service (binding EMAIL).
// /api/r15/*      -> clipurile Reboot 15 din R2 (vezi reboot15.js).
// /squantum       -> Squantum Gym, luat din workerul audhd-site (vezi squantum.js).

import { handleReboot15 } from './reboot15.js';
import { squantum } from './squantum.js';

const KINDS = {
  proba: 'Rezervare EU POT (prima ședință gratuită)',
  rezervare: 'Cerere de programare',
  workshop: 'Înscriere la workshop',
  interes: 'Înscriere pe lista de așteptare',
  oferta: 'Cerere de ofertă pentru companie',
  intrebare: 'Întrebare de pe site',
};

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export function normTel(v) {
  let d = String(v || '').replace(/[\s().\-\/]/g, '');
  if (/^00/.test(d)) d = '+' + d.slice(2);
  if (/^\+40/.test(d)) d = '0' + d.slice(3);
  else if (/^40[237]\d{8}$/.test(d)) d = '0' + d.slice(2);
  if (/^0[237]\d{8}$/.test(d)) {
    if (/^(\d)\1{7}$/.test(d.slice(2))) return null; // ex. 0700000000
    return /^0[23]1/.test(d) ? d.replace(/^(\d{3})(\d{3})(\d{4})$/, '$1 $2 $3') : d.replace(/^(\d{4})(\d{3})(\d{3})$/, '$1 $2 $3');
  }
  if (/^\+[1-9]\d{7,14}$/.test(d) && !/^\+40/.test(d)) return d; // numere din alte țări
  return null;
}
const isMail = (v) => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(String(v || '').trim());

const clean = (s, max) => String(s ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max);

export async function handleForm(request, env) {
  if (request.method !== 'POST') return json({ ok: false, error: 'method' }, 405);
  const len = Number(request.headers.get('content-length') || 0);
  if (len > 20000) return json({ ok: false, error: 'too_large' }, 413);

  let d;
  try { d = await request.json(); } catch { return json({ ok: false, error: 'bad_json' }, 400); }

  // Câmp capcană pentru roboți: oamenii nu-l văd și nu-l completează.
  if (clean(d.hp, 200)) return json({ ok: true });

  const fields = (Array.isArray(d.fields) ? d.fields : [])
    .slice(0, 12)
    .map((f) => [clean(Array.isArray(f) ? f[0] : '', 60), clean(Array.isArray(f) ? f[1] : '', 1500)])
    .filter(([k, v]) => k && v);
  if (!fields.length) return json({ ok: false, error: 'empty' }, 400);

  // Telefonul trebuie să fie un număr valid (RO: 07xx/02xx/03xx sau internațional cu +).
  for (const f of fields) {
    if (/^telefon/i.test(f[0])) {
      const n = normTel(f[1]);
      if (!n) return json({ ok: false, error: 'bad_phone' }, 400);
      f[1] = n;
    } else if (/email sau telefon/i.test(f[0])) {
      if (isMail(f[1])) continue;
      const n = normTel(f[1]);
      if (!n) return json({ ok: false, error: 'bad_phone' }, 400);
      f[1] = n;
    }
  }

  const kind = KINDS[d.kind] || 'Mesaj de pe site';
  const program = clean(d.program, 80);
  const nume = (fields.find(([k]) => /nume|prenume/i.test(k)) || [])[1] || '';
  const telefon = (fields.find(([k, v]) => /telefon|contact/i.test(k) && /\d{6,}/.test(v.replace(/\D/g, ''))) || [])[1] || '';
  const replyTo = (fields.find(([, v]) => isMail(v)) || [])[1];

  const when = new Date().toLocaleString('ro-RO', { timeZone: 'Europe/Bucharest', dateStyle: 'long', timeStyle: 'short' });
  const subject = [kind, program, nume].filter(Boolean).join(' · ').slice(0, 150);
  const text = [kind, program && `Program: ${program}`, '', ...fields.map(([k, v]) => `${k}: ${v}`), '',
    `Trimis de pe justmove.ro, ${when}`].filter((x) => x !== false && x !== null).join('\n');

  const tel = telefon ? telefon.replace(/[^\d+]/g, '') : '';
  const html = `<!doctype html><html><body style="margin:0;background:#FBF6EE;font-family:Arial,Helvetica,sans-serif;color:#15232E">
<div style="max-width:560px;margin:0 auto;padding:24px">
<p style="margin:0 0 4px;font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#E8693F;font-weight:bold">Site JustMove</p>
<h1 style="margin:0 0 6px;font-size:22px;line-height:1.25">${esc(kind)}</h1>
${program ? `<p style="margin:0 0 16px;font-size:15px;color:#4A5A66">Program: <b>${esc(program)}</b></p>` : ''}
<table style="width:100%;border-collapse:collapse;background:#fff;border:1px solid #E7DDCC;border-radius:12px">
${fields.map(([k, v]) => `<tr><td style="padding:10px 14px;border-bottom:1px solid #F0E8DA;font-size:14px;color:#4A5A66;width:38%;vertical-align:top">${esc(k)}</td><td style="padding:10px 14px;border-bottom:1px solid #F0E8DA;font-size:16px;font-weight:bold;white-space:pre-wrap">${esc(v)}</td></tr>`).join('')}
</table>
${tel ? `<p style="margin:18px 0 0"><a href="tel:${esc(tel)}" style="display:inline-block;background:#F2B33D;color:#15232E;text-decoration:none;font-weight:bold;padding:12px 18px;border-radius:10px">Sună acum: ${esc(telefon)}</a></p>` : ''}
<p style="margin:18px 0 0;font-size:12px;color:#7A8790">Trimis de pe justmove.ro, ${esc(when)}</p>
</div></body></html>`;

  try {
    await env.EMAIL.send({
      to: env.TO_EMAIL,
      from: { email: env.FROM_EMAIL, name: 'Site JustMove' },
      subject,
      text,
      html,
      ...(replyTo ? { replyTo } : {}),
    });
    return json({ ok: true });
  } catch (e) {
    console.log('form email failed', e && e.code, e && e.message);
    return json({ ok: false, error: (e && e.code) || 'send_failed' }, 502);
  }
}

// Manifestul aplicației Challenge pentru linkul personal al fiecărui client (/challenge/?p=...):
// telefonul instalează aplicația cu planul clientului în link, ca să se deschidă mereu cu el.
const CH_TITLE = { 7: '1 Week Challenge', 14: '2 Week Challenge', 21: '3 Week Challenge', 30: '30 Day Challenge' };
export function challengeManifest(url) {
  const p = url.searchParams.get('p') || '';
  const ok = /^[A-Za-z0-9_-]{8,2400}$/.test(p);
  let name = 'Challenge', id = '/challenge/';
  if (ok) {
    id = '/challenge/?p=' + p.slice(0, 40);
    try {
      const bin = atob(p.replace(/-/g, '+').replace(/_/g, '/'));
      const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
      const n = clean(o && o.n, 30).replace(/[<>]/g, '');
      const t = CH_TITLE[+(o && o.d)] || CH_TITLE[14];
      name = n ? `${t} · ${n}` : t;
      if (o && typeof o.i === 'string' && /^[a-z0-9]{4,16}$/.test(o.i)) id = '/challenge/?i=' + o.i;
    } catch { /* link stricat: manifest simplu */ }
  }
  const manifest = {
    name, short_name: 'Challenge', id, start_url: ok ? '/challenge/?p=' + p : '/challenge/', scope: '/challenge/',
    display: 'standalone', background_color: '#FBF6EE', theme_color: '#E1F2E4', lang: 'ro',
    icons: [
      { src: '/challenge/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/challenge/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/challenge/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
  return new Response(JSON.stringify(manifest), {
    headers: { 'content-type': 'application/manifest+json; charset=utf-8', 'cache-control': 'public, max-age=3600' },
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/form') return handleForm(request, env);
    if (url.pathname.startsWith('/api/r15/')) return handleReboot15(request, env, url);
    if (url.pathname === '/api/challenge-manifest') return challengeManifest(url);
    if (/^\/(api\/)?squantum(\/|$)/i.test(url.pathname)) return squantum(request, env, url);
    return env.ASSETS.fetch(request);
  },
};
