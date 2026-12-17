# Genereaza public/termeni.html si public/confidentialitate.html
# Rulare: python3 src/legal/build_legal.py
import os, html
here=os.path.dirname(os.path.abspath(__file__))
pub=os.path.join(here,'..','..','public')
UPD='18 decembrie 2026'
FIRMA='JUSTMOVEMEDIA SRL'
DATE_FIRMA=('<b>JUSTMOVEMEDIA SRL</b>, CUI 41663825, Nr. Reg. Com. J2019012489404, '
 'cu sediul în Str. Paralutelor nr. 7, bl. P22, ap. 18, Sector 6, București. '
 'Academia de Mișcare JustMove funcționează în Str. Compasului nr. 8, lângă Plaza România, București.')
CONTACT=('Telefon: <a href="tel:+40751997036">0751 997 036</a> · Email: '
 '<a href="mailto:catalin187@yahoo.com">catalin187@yahoo.com</a>')

CSS='''@font-face{font-family:Bricolage;font-weight:800;font-display:swap;src:url(fonts/bricolage-800.woff2) format("woff2")}
@font-face{font-family:Bricolage;font-weight:700;font-display:swap;src:url(fonts/bricolage-700.woff2) format("woff2")}
@font-face{font-family:Jakarta;font-weight:500;font-display:swap;src:url(fonts/jakarta-500.woff2) format("woff2")}
@font-face{font-family:Jakarta;font-weight:700;font-display:swap;src:url(fonts/jakarta-700.woff2) format("woff2")}
:root{--nisip:#FBF6EE;--noapte:#15232E;--ceata:#4A5A66;--soare:#F2B33D;--mand:#E8693F;--brad:#17483A;--linie:#E7DDCC}
*{box-sizing:border-box}
body{margin:0;background:var(--nisip);color:var(--noapte);font:500 17px/1.65 Jakarta,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
a{color:#B8492A;text-underline-offset:3px}
header{border-bottom:1px solid var(--linie);background:var(--nisip);position:sticky;top:0;z-index:2}
header .in{max-width:860px;margin:0 auto;padding:16px 22px;display:flex;align-items:center;justify-content:space-between;gap:16px}
.wm{font:800 24px/1 Bricolage,sans-serif;letter-spacing:-.02em;color:var(--noapte);text-decoration:none}.wm b{color:var(--mand)}
.back{font:700 15px Jakarta,sans-serif;color:var(--noapte);text-decoration:none;white-space:nowrap}
main{max-width:860px;margin:0 auto;padding:48px 22px 80px}
h1{font:800 clamp(34px,6vw,52px)/1.05 Bricolage,sans-serif;letter-spacing:-.02em;margin:0 0 12px;text-wrap:balance}
.upd{color:var(--ceata);font-size:15px;margin:0 0 28px}
.box{background:#fff;border:1px solid var(--linie);border-radius:18px;padding:20px 22px;margin:0 0 32px;font-size:16px}
h2{font:700 clamp(22px,3.4vw,27px)/1.2 Bricolage,sans-serif;letter-spacing:-.01em;margin:40px 0 10px;text-wrap:balance}
p,li{text-wrap:pretty}ul{padding-left:22px}li{margin:6px 0}
.toc{columns:2;column-gap:28px;padding-left:20px;font-size:15.5px}
footer{background:var(--brad);color:#E8F0EA;padding:28px 22px;font-size:14px;text-align:center}
footer a{color:#fff}
@media(max-width:640px){.toc{columns:1}body{font-size:16.5px}main{padding-top:32px}}'''

def page(fname,title,intro,sections):
    toc=''.join(f'<li><a href="#s{i}">{html.escape(h)}</a></li>' for i,(h,_) in enumerate(sections,1))
    body=''.join(f'<h2 id="s{i}">{i}. {html.escape(h)}</h2>{b}' for i,(h,b) in enumerate(sections,1))
    doc=f'''<!DOCTYPE html>
<html lang="ro"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{html.escape(title)} · JustMove</title><meta name="robots" content="index,follow">
<style>{CSS}</style></head>
<body><header><div class="in"><a class="wm" href="/">Just<b>Move</b></a><a class="back" href="/">← Înapoi la site</a></div></header>
<main><h1>{html.escape(title)}</h1><p class="upd">Ultima actualizare: {UPD}</p>
<div class="box">{intro}</div>
<ol class="toc">{toc}</ol>
{body}
</main>
<footer>© 2026 JustMoveMedia SRL · CUI 41663825 · <a href="termeni.html">Termeni și condiții</a> · <a href="confidentialitate.html">Confidențialitate și cookies</a> · <a href="https://anpc.ro/">ANPC</a></footer>
</body></html>'''
    assert '\u2014' not in doc
    open(os.path.join(pub,fname),'w',encoding='utf-8').write(doc)
    print('scris',fname,len(doc)//1024,'KB')

P=lambda *xs: ''.join(f'<p>{x}</p>' for x in xs)
U=lambda *xs: '<ul>'+''.join(f'<li>{x}</li>' for x in xs)+'</ul>'

termeni=[
 ('Cine suntem', P(f'Site-ul justmove.ro și serviciile Academiei de Mișcare JustMove sunt oferite de {DATE_FIRMA}', CONTACT)),
 ('Ce servicii oferim', P('Prin Academia de Mișcare JustMove oferim:')+U(
   '<b>EU POT</b>: program de mișcare pentru copii de 6–14 ani, în grupe mici;',
   '<b>Vacanța Activă</b>: program pentru copii în vacanțe;',
   '<b>Orice, Oricând</b>: clase în grupe mici și ședințe individuale (1 la 1) pentru adulți;',
   '<b>Workshopuri</b> de mișcare, pentru adulți și pentru companii;',
   '<b>Reboot 15</b>: program online de mișcare, cu clipuri video și un PDF de progres;',
   '<b>Nutriție fără dietă</b>: consultanță 1 la 1 și clase de nutriție la școli.')
   +P('Detaliile fiecărui program (program, durată, număr de locuri, preț) sunt cele afișate pe site la momentul rezervării.')),
 ('Rezervări și prima ședință', P(
   'Rezervarea se face prin formularele de pe site, telefonic sau prin mesaj. Rezervarea îți păstrează locul în grupă.',
   'Prima ședință EU POT este gratuită, ca să vedeți amândoi, tu și copilul, cum e. Consultanța de nutriție 1 la 1 este gratuită și durează 20 de minute.',
   'Ne rezervăm dreptul de a refuza o rezervare dacă grupa este completă sau dacă programul nu este potrivit pentru participant. În acest caz îți propunem o alternativă.')),
 ('Prețuri și plată', P(
   'Prețurile sunt cele afișate pe site la momentul rezervării și sunt exprimate în lei.',
   'Plata se face prin transfer bancar, în avans, pentru abonamente, workshopuri și programul Reboot 15. Pentru workshopuri, locul se confirmă după plata avansului.')),
 ('Ședințe ratate, anulări și reprogramări', P(
   'Pentru cele mai bune rezultate și ca să încurajăm consecvența și disciplina, ședințele ratate din abonament nu se recuperează.',
   'Dacă noi anulăm o ședință sau un workshop, îți propunem o altă dată sau îți returnăm suma plătită pentru acea ședință.',
   'Dacă nu mai poți ajunge la o ședință rezervată, te rugăm să ne anunți cât mai devreme, ca locul să poată fi oferit altcuiva.')),
 ('Sănătate și siguranță', P(
   'Activitățile JustMove presupun efort fizic. Participi doar dacă starea ta de sănătate îți permite. Dacă ai o afecțiune, o accidentare recentă sau ești însărcinată, discută întâi cu medicul tău.',
   'Te rugăm să ne spui înainte de prima ședință orice problemă de sănătate relevantă pentru mișcare, ca să adaptăm exercițiile. Programele noastre nu înlocuiesc un tratament sau un sfat medical.',
   'Respectă indicațiile antrenorului, folosește echipamentul doar așa cum ți se arată și oprește-te dacă simți durere sau disconfort.')),
 ('Copiii', P(
   'Pentru copii, rezervarea se face de părinte sau de tutorele legal, care acceptă acești termeni în numele copilului.',
   'Părintele ne spune orice informație importantă despre sănătatea sau nevoile copilului. Copilul este predat antrenorului la începutul ședinței și preluat de părinte la final.')),
 ('Reboot 15 (conținut online)', P(
   'Clipurile și PDF-ul de progres din programul Reboot 15 sunt pentru uzul tău personal. Nu pot fi copiate, distribuite sau vândute mai departe.',
   'Ca și consumator, ai dreptul să te retragi dintr-un contract încheiat la distanță în 14 zile. Dacă ceri să primești conținutul online înainte de expirarea acestui termen și confirmi că ai înțeles asta, pierzi dreptul de retragere pentru conținutul deja livrat, conform legii (OUG nr. 34/2014).')),
 ('Fotografii și filmări', P(
   'În timpul ședințelor putem face fotografii sau filmări pentru Instagram și site. Publicăm imagini cu tine sau cu copilul tău doar cu acordul tău, respectiv al părintelui. Îți poți retrage oricând acordul.')),
 ('Proprietate intelectuală', P(
   'Textele, imaginile, clipurile, numele programelor și metoda NeuroFlow prezentate pe site aparțin JustMoveMedia SRL sau sunt folosite cu acordul autorilor. Nu le poți folosi fără acordul nostru scris.')),
 ('Răspundere', P(
   'Facem tot ce ține de noi ca ședințele să fie sigure și bine organizate. Nu răspundem pentru accidentări produse prin nerespectarea indicațiilor antrenorului sau prin ascunderea unor probleme de sănătate, și nici pentru obiectele personale lăsate nesupravegheate.')),
 ('Datele tale personale', P(
   'Felul în care folosim datele tale este explicat în <a href="confidentialitate.html">Politica de confidențialitate și cookies</a>.')),
 ('Reclamații și litigii', P(
   f'Dacă ceva nu a mers bine, scrie-ne sau sună-ne și încercăm să rezolvăm împreună. {CONTACT}.',
   'Ca și consumator, te poți adresa și Autorității Naționale pentru Protecția Consumatorilor (<a href="https://anpc.ro/">anpc.ro</a>) sau poți folosi soluționarea alternativă a litigiilor (<a href="https://anpc.ro/ce-este-sal/">SAL</a>). Litigiile care nu se rezolvă amiabil sunt de competența instanțelor din România.')),
 ('Modificări', P('Putem actualiza acești termeni. Versiunea în vigoare este cea publicată pe această pagină, cu data ultimei actualizări.')),
]
page('termeni.html','Termeni și condiții',
 P('Acești termeni se aplică atunci când folosești site-ul justmove.ro și când rezervi sau participi la un program JustMove. Am încercat să-i scriem simplu și scurt.'),termeni)

conf=[
 ('Cine prelucrează datele', P(f'Operatorul datelor tale este {DATE_FIRMA}', f'Pentru orice întrebare despre datele tale: {CONTACT}.')),
 ('Ce date colectăm', P('Colectăm doar datele pe care ni le dai tu:')+U(
   'din formularele de rezervare și de programare: numele, telefonul, ziua și grupa aleasă și, dacă vrei, un mesaj;',
   'din formularul de înscriere pe lista de așteptare: emailul și, opțional, prenumele;',
   'din formularul pentru companii: numele tău, compania, numărul de participanți, formatul ales și un email sau un telefon de contact;',
   'din formularul de contact: numele, emailul sau telefonul și întrebarea ta;',
   'când ne scrii sau ne suni: datele din mesaj sau din conversație;',
   'când cumperi un abonament sau un program: datele necesare pentru plată și factură.')),
 ('De ce le folosim', U(
   'ca să răspundem la cererea ta, să confirmăm rezervarea și să organizăm ședințele (temei: pașii făcuți la cererea ta înainte de încheierea unui contract și executarea contractului, art. 6 alin. (1) lit. b din GDPR);',
   'ca să emitem facturi și să ținem evidența contabilă (temei: obligație legală, art. 6 alin. (1) lit. c);',
   'ca să te anunțăm când se lansează un program sau un workshop la care te-ai înscris pe listă (temei: consimțământul tău, art. 6 alin. (1) lit. a, pe care îl poți retrage oricând);',
   'ca să publicăm fotografii sau clipuri din ședințe (temei: consimțământul tău sau al părintelui).')
   +P('Nu vindem datele tale și nu le folosim pentru publicitate.')),
 ('Datele copiilor', P(
   'Pentru programele de copii, datele ne sunt date de părinte sau de tutorele legal. Folosim doar ce e necesar ca să organizăm ședințele și să comunicăm cu părintele.')),
 ('Date despre sănătate', P(
   'Dacă ne spui informații despre sănătatea ta sau a copilului (de exemplu o accidentare), le folosim doar ca să adaptăm exercițiile și siguranța în ședință. Le prelucrăm pe baza acordului tău explicit (art. 9 alin. (2) lit. a din GDPR) și nu le transmitem nimănui.')),
 ('Cui transmitem datele', P('Datele pot ajunge, strict cât e nevoie, la:')+U(
   'Cloudflare, care găzduiește site-ul și ne trimite pe email mesajele din formulare;',
   'furnizorii noștri de email și de telefonie, prin care primim și trimitem mesaje;',
   'contabilul nostru, pentru facturi și evidența contabilă;',
   'autorități publice, doar când legea ne obligă.')
   +P('Dacă ne scrii pe Instagram sau pe WhatsApp, acele mesaje sunt prelucrate și de Meta, după propriile reguli.')),
 ('Transferuri în afara Uniunii Europene', P(
   'Unii furnizori (de exemplu Cloudflare) pot prelucra date și în afara Spațiului Economic European. În aceste cazuri, transferul se face cu garanțiile cerute de GDPR, cum ar fi clauzele contractuale standard ale Comisiei Europene.')),
 ('Cât timp păstrăm datele', U(
   'cererile care nu ajung la o rezervare: cel mult 12 luni;',
   'datele clienților: pe durata colaborării și cel mult 3 ani după ultima ședință;',
   'facturile și documentele contabile: cât cere legislația fiscală și contabilă;',
   'înscrierea pe lista de așteptare: până te dezabonezi sau până lansăm programul.')),
 ('Drepturile tale', P('Ai dreptul să ceri acces la datele tale, să le corectezi, să le ștergi, să restricționezi prelucrarea, să le primești într-un format portabil, să te opui prelucrării și să îți retragi oricând consimțământul. Ne scrii la datele de contact de mai sus și îți răspundem în cel mult o lună.',
   'Poți depune o plângere la Autoritatea Națională de Supraveghere a Prelucrării Datelor cu Caracter Personal (<a href="https://www.dataprotection.ro/">dataprotection.ro</a>).')),
 ('Cookie-uri', P(
   'Site-ul justmove.ro nu folosește cookie-uri de analiză sau de publicitate și nu te urmărește de la un site la altul. Fonturile și clipurile sunt găzduite pe site-ul nostru, nu la terți.',
   'Furnizorul de găzduire, Cloudflare, poate folosi cookie-uri strict necesare pentru securitatea site-ului (de exemplu, ca să deosebească vizitatorii reali de roboți). Acestea nu au nevoie de acordul tău.',
   'Linkurile către Instagram, Google Maps sau ANPC te duc pe site-uri care au propriile politici de cookie-uri.')),
 ('Securitate', P('Site-ul folosește o conexiune criptată (HTTPS). Avem acces la datele tale doar noi și furnizorii de mai sus, cât e nevoie.')),
 ('Modificări', P('Putem actualiza această politică. Versiunea în vigoare este cea publicată pe această pagină, cu data ultimei actualizări.')),
]
page('confidentialitate.html','Confidențialitate și cookies',
 P('Pe scurt: colectăm doar datele pe care ni le dai, le folosim ca să te programăm și să-ți răspundem, nu le vindem și nu folosim cookie-uri de urmărire.'),conf)
