# JustMove · justmove.ro

Site-ul Academiei de Mișcare JustMove (București), pentru Cătălin Croitoru.

## Cum e organizat
- `public/` e ce se vede online (Cloudflare Pages servește acest folder): `index.html`, `media/`, `fonts/`.
- `src/` e sursa: `template.html` (HTML + CSS) și `app.js` (date + logică).

## Cum faci o modificare
1. Editezi `src/template.html` sau `src/app.js`.
2. Rulezi `cd src && python3 build.py` (rescrie `public/index.html`).
3. Commit + push pe `main`. Cloudflare Pages publică automat în ~1 minut.

## Setări Cloudflare Pages
- Framework preset: None
- Build command: (gol)
- Build output directory: `public`

## Reguli de conținut
- Fără m-dash în texte.
- Testimoniale și cifre doar reale; placeholderele rămân marcate `[DE COMPLETAT]`.
