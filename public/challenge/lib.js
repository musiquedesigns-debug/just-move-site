// Biblioteca de obiceiuri a challenge-ului JustMove.
// O folosesc aplicația (/challenge/) și pagina de creat linkuri (/challenge/creeaza/).
// Fiecare obicei are o poză în img/p-<id>.webp. Rândul "!" apare ca „Atenție”.
window.TWC_LIB = {
  phases: [["dim", "Dimineața"], ["zi", "Peste zi"], ["sea", "Seara"]],
  durations: [7, 14, 21, 30],
  def: { h: ["dans", "turmeric", "neem", "mese", "raw", "branza", "ghimbir", "stop", "triphala"], d: 14, m: 2, c: "Cătălin" },
  sup: ["turmeric", "neem", "triphala"],
  habits: [
    // Dimineața
    { id: "dans", p: "dim", t: "Dans 5\u00a0min", h: "pe muzica ta", f: [["Când", "Dimineața, după trezire"], ["Cât", "5 minute"], ["Cum", "Pui muzica ta și te miști liber. Fără pași, fără reguli."]] },
    { id: "respira", p: "dim", t: "Respirație 5\u00a0min", h: "lent, pe nas", f: [["Când", "Dimineața sau când simți stres"], ["Cât", "5 minute"], ["Cum", "Inspiri pe nas 4 secunde, expiri 6 secunde. Stai comod, cu umerii lăsați."], ["!", "Dacă amețești, revii la respirația normală."]] },
    { id: "lumina", p: "dim", t: "10\u00a0min afară", h: "lumină de dimineață", f: [["Când", "În prima oră după trezire"], ["Cât", "10 minute"], ["Cum", "Ieși afară, chiar dacă e înnorat. O plimbare scurtă sau cafeaua pe balcon."], ["!", "Nu te uita direct în soare."]] },
    { id: "turmeric", p: "dim", t: "Turmeric", h: "stomac gol", f: [["Când", "Dimineața, pe stomacul gol"], ["Cât", "Un vârf de linguriță, cam 2 g"], ["Cum", "Pe limbă sau amestecat în puțină apă"], ["!", "Dacă îți irită stomacul, ia-l lângă micul dejun. Dacă iei anticoagulante, întreabă întâi farmacistul."]] },
    { id: "neem", p: "dim", t: "Neem", h: "pudră, cu apă", f: [["Când", "Dimineața"], ["Cât", "Un vârf de linguriță, cam 2 g"], ["Cum", "Pudră din frunze de neem, pe limbă sau cu apă"], ["!", "Doar pudră de frunze, niciodată ulei de neem înghițit. Dacă iei medicamente pentru glicemie, întreabă întâi farmacistul."]] },
    // Peste zi
    { id: "apa", p: "zi", t: "2\u00a0litri de\u00a0apă", h: "toată ziua", f: [["Când", "Toată ziua, câte un pahar"], ["Cât", "Cam 2 litri, adică 8 pahare"], ["Cum", "Ține o sticlă la vedere. Un pahar la trezire și unul înainte de fiecare masă."], ["Bifezi", "Seara, dacă ai ajuns la 2 litri"], ["!", "Dacă ai o afecțiune de inimă sau de rinichi, întreabă medicul cât să bei."]] },
    { id: "pasi", p: "zi", t: "8.000 de\u00a0pași", h: "oricum, oriunde", f: [["Când", "Pe parcursul zilei"], ["Cât", "8.000 de pași, cam 6 km"], ["Cum", "Mergi pe jos la drumuri scurte, urci pe scări, faci o plimbare după masă. Telefonul îi numără singur."], ["Bifezi", "Seara, după ce te uiți la pași"], ["!", "Dacă pornești de la puțin, crește treptat."]] },
    { id: "miscare", p: "zi", t: "Mișcare 30\u00a0min", h: "antrenament sau sport", f: [["Când", "Oricând în timpul zilei"], ["Cât", "30 de minute"], ["Cum", "Antrenament la JustMove, alergare, bicicletă, înot sau un circuit acasă. Contează să transpiri puțin."], ["!", "Dacă apare o durere ascuțită, te oprești."]] },
    { id: "mese", p: "zi", t: "Doar 2\u00a0mese", h: "fără alte mese", f: [["Când", "Toată ziua"], ["Cât", "2 mese"], ["Cum", "Mănânci de două ori pe zi. Între mese, doar apă și ceai."], ["Bifezi", "Seara, dacă ziua a avut doar 2 mese"]] },
    { id: "raw", p: "zi", t: "50% raw", h: "jumătate crud", f: [["Când", "La fiecare masă"], ["Cât", "Jumătate din farfurie"], ["Cum", "Salate, legume crude, fructe, semințe. Restul poate fi gătit."], ["Bifezi", "Seara, dacă a ieșit jumătate crud"]] },
    { id: "legume", p: "zi", t: "Legume la masă", h: "la fiecare masă", f: [["Când", "La fiecare masă"], ["Cât", "Jumătate din farfurie"], ["Cum", "Crude sau gătite, cât mai colorate. Începi masa cu ele."], ["Bifezi", "Seara, dacă fiecare masă a avut legume"]] },
    { id: "proteine", p: "zi", t: "Proteine la masă", h: "la fiecare masă", f: [["Când", "La fiecare masă"], ["Cât", "Cam cât palma ta"], ["Cum", "Ouă, pește, carne slabă, iaurt, linte, năut sau tofu."], ["Bifezi", "Seara, dacă fiecare masă a avut proteine"], ["!", "Dacă ai o afecțiune de rinichi, întreabă medicul cât să mănânci."]] },
    { id: "zahar", p: "zi", t: "Fără zahăr", h: "fructele sunt ok", f: [["Când", "Toată ziua"], ["Cum", "Fără dulciuri, sucuri și zahăr în cafea. Fructele întregi sunt ok."], ["Bifezi", "Seara, dacă n-ai mâncat zahăr adăugat"], ["!", "Zahărul se ascunde în sosuri, iaurturi cu fructe și batoane. Citește eticheta."]] },
    { id: "branza", p: "zi", t: "Fără brânză", h: "doar parmezan", f: [["Când", "Toată ziua"], ["Cum", "Scoți brânza din meniu. Singura excepție e parmezanul."], ["Bifezi", "Seara, dacă n-ai mâncat altă brânză"]] },
    { id: "ghimbir", p: "zi", t: "Ceai de ghimbir", h: "cald", f: [["Când", "Oricând în timpul zilei"], ["Cât", "O cană sau mai multe"], ["Cum", "Câteva felii de ghimbir proaspăt în apă fierbinte, 5-10 minute. Lămâia e opțională."]] },
    // Seara
    { id: "stretch", p: "sea", t: "Stretching 10\u00a0min", h: "gât, spate, șolduri", f: [["Când", "Seara sau după antrenament"], ["Cât", "10 minute"], ["Cum", "Câte 30 de secunde pe fiecare poziție, cu respirație lentă. Fără smucituri."], ["!", "Întinzi până simți tensiune, nu durere."]] },
    { id: "stop", p: "sea", t: "Stop mâncare", h: "cu 4 ore înainte de somn", f: [["Când", "Seara"], ["Cât", "Ultima masă cu 4 ore înainte de somn"], ["Cum", "Dacă te culci la 23:00, ultima masă e până la 19:00. După aceea, doar apă sau ceai."]] },
    { id: "ecran", p: "sea", t: "Fără telefon", h: "o oră înainte de somn", f: [["Când", "Cu o oră înainte de somn"], ["Cum", "Pui telefonul la încărcat în altă cameră. Citești, te întinzi sau vorbești cu cineva."], ["!", "Setează alarma de dimineață înainte."]] },
    { id: "alcool", p: "sea", t: "Fără alcool", h: "apă cu lămâie în loc", f: [["Când", "Toată ziua"], ["Cum", "Nicio băutură cu alcool. La ieșiri, apă minerală cu lămâie sau limonadă fără zahăr."], ["Bifezi", "Seara, dacă ziua a fost fără alcool"]] },
    { id: "triphala", p: "sea", t: "Triphala", h: "înainte de culcare", f: [["Când", "Seara, înainte de culcare"], ["Cât", "Un vârf de linguriță"], ["Cum", "Pe limbă sau cu apă"], ["!", "E ușor laxativă. Dacă apar crampe sau diaree, redu doza."]] },
    { id: "bune", p: "sea", t: "3\u00a0lucruri bune", h: "scrise seara", f: [["Când", "Seara"], ["Cât", "3 lucruri, câte un rând"], ["Cum", "Scrii trei lucruri bune din ziua de azi, oricât de mici. Poți folosi nota de seară din aplicație."]] },
    { id: "somn", p: "sea", t: "În pat la\u00a023:00", h: "7-8 ore de somn", f: [["Când", "Seara"], ["Cât", "7-8 ore de somn"], ["Cum", "Te culci și te trezești cam la aceeași oră. Cameră răcoroasă, întunecată și liniștită."], ["Bifezi", "Când te bagi în pat la timp"]] }
  ]
};
