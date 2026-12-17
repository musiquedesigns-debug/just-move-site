// Worker JustMove: servește site-ul din public/ și trimite formularele pe email.
// POST /api/form -> email către TO_EMAIL prin Cloudflare Email Service (binding EMAIL).

const KINDS = {
  proba: 'Rezervare EU POT (prima ședință gratuită)',
  rezervare: 'Cerere de programare',
  workshop: 'Înscriere la workshop',
  interes: 'Înscriere pe lista de așteptare',
  oferta: 'Cerere de ofertă pentru companie',
};

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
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

  const kind = KINDS[d.kind] || 'Mesaj de pe site';
  const program = clean(d.program, 80);
  const nume = (fields.find(([k]) => /nume|prenume/i.test(k)) || [])[1] || '';
  const telefon = (fields.find(([k, v]) => /telefon|contact/i.test(k) && /\d{6,}/.test(v.replace(/\D/g, ''))) || [])[1] || '';
  const replyTo = (fields.find(([, v]) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) || [])[1];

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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/form') return handleForm(request, env);
    return env.ASSETS.fetch(request);
  },
};
