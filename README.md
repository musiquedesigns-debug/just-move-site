# JustMove · justmove.ro

Site-ul Academiei de Mișcare JustMove (București), pentru Cătălin Croitoru.

## Cum e organizat
- `public/` e ce se vede online (Cloudflare servește acest folder): `index.html`, `media/`, `fonts/`.
- `src/` e sursa: `template.html` (HTML + CSS) și `app.js` (date + logică).
- `src/legal/build_legal.py` generează `public/termeni.html` și `public/confidentialitate.html`.
- `public/challenge/` e trackerul personal „2 Week Challenge” (justmove.ro/challenge), nelegat din meniu, noindex. Se poate pune pe ecranul telefonului; datele stau doar pe telefonul fiecăruia (localStorage), nu pe server.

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
