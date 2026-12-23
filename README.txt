MEDICAL TOOLS
Raccolta di strumenti per la pratica medica, pensati per un urologo: primo livello, poi si chiama lo specialista.
Online: https://jhyrachy.github.io/Medical-Tools
Medical decision support pages, in Italian. They support clinical judgement and do not replace it.

GLI STRUMENTI
emogas.html     Emogas passo per passo: disturbo, compenso, gap anionico, ossigeno, elettroliti e cosa fare subito.
                Legge i valori anche dalla foto del referto; la foto resta sul dispositivo.
doac.html       Anticoagulanti e interventi urologici: quando sospendere e riprendere, urgenze, calendario con le date.
torsione.html   Sospetta torsione testicolare: punteggio TWIST e percorso fino alla sala.
calcoli.html    Colica e calcoli urinari: drenaggio urgente, attesa, scelta della tecnica, prevenzione.
andrologia.html Priapismo, frattura del pene, disfunzione erettile, testosterone basso, infertilità, curvatura.
                Ogni problema ha un indirizzo, per esempio andrologia.html#priapismo
prostata.html   Sospetto di tumore della prostata: PSA density, PI-RADS e modelli pubblicati; tumore già trovato: sorvegliare o curare. Non è il calcolatore SWOP.
antibiogramma.html  Dall'antibiogramma (a mano o da foto) al farmaco che arriva nella sede giusta: vescica, rene, prostata.
                Prima di un intervento distingue terapia (urine positive) e profilassi (urine sterili).
warfarin.html   Nuova dose settimanale di warfarin in base all'INR, divisa nei giorni, in compresse da 5 mg.
Ogni pagina ha una sezione "Documentazione" con dati richiesti, regole, un esempio svolto, scelte fatte e limiti.

COME SONO FATTI
Pagine statiche in HTML, CSS e JavaScript, senza librerie esterne e senza server. Nessun dato viene salvato o inviato.
emogas.js       Calcoli, fonti, terapie, testi e interfaccia dell'emogas.
lettore.js      Lettore di foto comune: raddrizza, pulisce e restituisce righe di testo. Usato da emogas e antibiogramma.
emogas-ocr.js   Dalle righe ai valori dell'emogas, con controlli e conferme.
antibiogramma.js  Farmaci, resistenze naturali, regole per sede (consiglia), lettura del referto e interfaccia.
ocr/            Il lettore Tesseract con i suoi dati e la licenza (vedi ocr/LEGGIMI.txt).
doac.js, torsione.js, calcoli.js, andrologia.js, prostata.js, warfarin.js   Regole, fonti e interfaccia di ogni strumento.
strumenti.js    Parti comuni: rimandi alle fonti, elenchi, numeri con la virgola.
emogas.css      Colori e stile di base di tutte le pagine. strumenti.css aggiunge percorsi, calendario e schemi.
tools.js        Vecchio calcolatore del warfarin. Non più usato: conteneva errori.

COME MODIFICARLI
- Le regole stanno in funzioni separate dalla pagina e si possono provare con Node, per esempio:
  node -e 'console.log(require("./warfarin.js").pianoWarfarin({inr:4.2,target:2.5,quarti:28,passo:1,sangue:"no",stabile:false}))'
- Soglie: NORMA e PLAUSIBILE in emogas.js; pianoDoac, pianoUrgente e pianoAvk in doac.js; valutaTorsione in torsione.js;
  pianoCalcolo e tecniche in calcoli.js; una funzione per problema in andrologia.js; pianoWarfarin in warfarin.js.
- Se cambi una soglia, aggiorna anche lo schema e la Documentazione della stessa pagina: sono scritti a mano.
- Fonti: ogni voce ha una chiave, richiamata nei testi con rif("chiave") o data-rif="chiave". Il numero si calcola da solo.
  Segna una fonte come letta per intero solo se l'hai davvero riscontrata sul testo completo; "passaggi" se hai letto
  nell'originale solo le parti usate.

PUBBLICAZIONE
GitHub Pages pubblica il branch master: ogni modifica unita a master va online in pochi minuti.
