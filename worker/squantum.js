// Squantum Gym (justmove.ro/squantum): aplicația stă într-un singur loc, în workerul audhd-site (aud-hd.studio/squantum).
// O cerem de acolo prin binding-ul AUDHD, deci orice schimbare făcută acolo apare și aici, fără o a doua copie.
// Pe justmove.ro vizitele NU se numără: politica de confidențialitate spune că adunăm doar datele date de oameni.

const HOME = 'https://aud-hd.studio/squantum/';

export async function squantum(request, env, url) {
  if (url.pathname.startsWith('/api/')) return new Response(null, { status: /\/ev\/?$/.test(url.pathname) ? 204 : 404, headers: { 'cache-control': 'no-store' } });
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('method', { status: 405 });
  const headers = new Headers(request.headers);
  headers.delete('cookie'); // cookie-ul Reboot 15 rămâne la JustMove
  let res;
  try { res = await env.AUDHD.fetch(new Request(request, { headers })); } catch (e) { console.log('squantum', e && e.message); }
  if (!res) return new Response('Squantum Gym se întoarce imediat. Încearcă din nou.', { status: 502, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
  if (!(res.headers.get('content-type') || '').includes('text/html')) return res;
  // Singura pagină de aici e aplicația. Orice altă pagină (statistici, probe, adrese greșite) duce la ea.
  if (url.pathname !== '/squantum/') return Response.redirect(url.origin + '/squantum/', 302);
  const out = new Headers(res.headers);
  for (const h of ['content-length', 'content-encoding', 'etag']) out.delete(h);
  return new Response((await res.text()).replaceAll(HOME, url.origin + '/squantum/'), { status: res.status, headers: out });
}
