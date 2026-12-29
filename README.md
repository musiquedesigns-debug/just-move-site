# JustMove · justmove.ro

Site-ul Academiei de Mișcare JustMove (București), pentru Cătălin Croitoru.

## Cum e organizat
- `public/` e ce se vede online (Cloudflare servește acest folder): `index.html`, `media/`, `fonts/`.
- `src/` e sursa: `template.html` (HTML + CSS) și `app.js` (date + logică).
- `src/legal/build_legal.py` generează `public/termeni.html` și `public/confidentialitate.html`.
- `public/challenge/` e aplicația „Challenge” (justmove.ro/challenge), nelegată din meniu, noindex. Se instalează pe telefon; datele stau doar pe telefonul fiecăruia (localStorage), nu pe server.
  - `challenge/creeaza/` e pagina antrenorului: alege numele, durata (7/14/21/30 zile), obiceiurile și mesele, apoi primește linkul personal + cod QR.
  - Planul clientului stă în link (`?p=` = JSON în base64url). `challenge/lib.js` are biblioteca de obiceiuri, cu poza fiecăruia în `challenge/img/p-<id>.webp`.
  - `/api/challenge-manifest` (în `worker/index.js`) dă manifestul cu linkul personal, ca aplicația instalată să se deschidă cu planul clientului.
  - Butonul „Accountability” face o poză PNG cu ziua sau săptămâna și o trimite prin share (WhatsApp).
- `justmove.ro/squantum` e aplicația „Squantum Gym” (în engleză), nelegată din meniu, noindex. Nu are fișiere aici: `worker/squantum.js` o cere din workerul `audhd-site` (aud-hd.studio/squantum) prin binding-ul `AUDHD`, deci se modifică doar acolo și apare în ambele locuri.
  - Pe justmove.ro vizitele ei nu se numără, ca să rămână adevărată politica de confidențialitate. Dacă se pornește numărarea, se actualizează întâi politica.

## Cum faci o modificare
1. Editezi `src/template.html` sau `src/app.js`.
2. Rulezi `cd src && python3 build.py` (rescrie `public/index.html`).
3. Commit + push pe `main`. Cloudflare publică automat în ~1 minut.

## Publicare pe Cloudflare
Worker conectat la acest repo (Workers Builds), configurat prin `wrangler.jsonc`:
- Build command: (gol)
- Deploy command: `npx wrangler deploy`
- Servește folderul `public/`.

## Formulare
- Toate formularele trimit la `POST /api/form` (`worker/index.js`).
- Worker-ul trimite emailul prin Cloudflare Email Service (binding `EMAIL`) către `TO_EMAIL`, de la `FROM_EMAIL` (vezi `vars` în `wrangler.jsonc`).
- Cerințe în Cloudflare: domeniul justmove.ro onboardat la Email Sending și adresa destinatarului verificată.
- Dacă trimiterea eșuează, formularul arată telefonul 0751 997 036.

## Reguli de conținut
- Fără m-dash în texte.
- Testimoniale și cifre doar reale; placeholderele rămân marcate `[DE COMPLETAT]`.

## Reboot 15 (clipuri video pentru cursanți)

- Clipurile stau în R2, bucket `justmove-video` (binding `VIDEO`), privat. Se servesc doar prin `/api/r15/media/...`, cu suport Range, și doar cu cookie de acces.
- `/reboot15`: pagina cursanților. Intră cu un cod de acces (sau direct cu linkul `justmove.ro/reboot15?cod=COD`). Progresul (unde a rămas, clip făcut) se ține în browser.
- `/reboot15-admin`: pagina de admin (noindex). Cu cheia de admin: urci clipurile 1-4 (în bucăți de 50 MB, poster și durată se fac automat) și setezi codurile de acces. Cheia nu e în repo, doar hash-ul ei în `worker/reboot15.js`.
- Configurația (coduri + clipuri) e în R2: `reboot15/config.json`.
- Clipurile se pregătesc pentru web cu ffmpeg: H.264 CRF 22, max 6 Mbps, AAC 128k, `+faststart` (~500 MB pentru 20 de minute la 1080p).
