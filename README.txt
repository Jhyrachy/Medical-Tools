MEDICAL TOOLS
Raccolta di strumenti per la pratica medica, pensati per un urologo: primo livello, poi si chiama lo specialista.
Online: https://jhyrachy.github.io/Medical-Tools
Medical decision support pages, in Italian. They support clinical judgement and do not replace it.

GLI STRUMENTI
Una pagina per ogni strumento. [foto] = legge i dati dal referto fotografato, sempre con conferma.
priapismo.html          Priapismo. Ischemico o no, aspirazione, fenilefrina, shunt [foto]
frattura.html           Frattura del pene. Quando esplorare subito, quando fare l'ecografia, l'uretra
erezione.html           Disfunzione erettile. Rischio cardiaco, quale farmaco, cosa fare se non basta
testosterone.html       Testosterone basso. Quando è davvero basso, chi trattare, chi no, controlli [foto]
infertilita.html        Infertilità maschile. Esami, genetica, tipo di azoospermia, varicocele, coppia [foto]
curvatura.html          Curvatura del pene. Peyronie e curvatura dalla nascita: quando e come operare
raddoppio-psa.html      Raddoppio del PSA. Tempo di raddoppio e velocità, e cosa cambia nelle diverse situazioni [foto]
volume-prostata.html    Volume della prostata. Dai tre diametri, con la PSA density [foto]
residuo.html            Residuo vescicale. Dai tre diametri della vescica dopo la minzione [foto]
volume-testicoli.html   Volume dei testicoli. Dai diametri ecografici, con la differenza tra i due lati [foto]
filtrato.html           Filtrato renale. CKD-EPI 2021, da creatinina, età e sesso [foto]
conversioni.html        Conversioni. Creatinina, testosterone, acido urico, glicemia, calcio, urea
nefrometria.html        Massa renale: RENAL e PADUA. Punteggi con disegni e TC, e quale intervento proporre [foto]
rene-controlli.html     Tumore del rene operato. Rischio di recidiva e date delle TC [foto]
bosniak.html            Cisti renale: Bosniak. Cosa vuol dire ogni classe e cosa fare [foto]
imdc.html               Tumore del rene metastatico. Prognosi IMDC e nefrectomia citoriduttiva [foto]
rischio.html            Tumore della prostata: classe di rischio. Classe EAU 2026, CAPRA, stadiazione, cosa proporre [foto]
capra-s.html            Dopo prostatectomia: CAPRA-S. Probabilità di recidiva e radioterapia [foto]
massa-testicolo.html    Massa del testicolo. Cosa fare prima dell'orchiectomia
testicolo.html          Tumore del testicolo operato. Stadio, prognosi IGCCCG, terapia, controlli [foto]
prostata.html           Biopsia della prostata: sì o no. Da PSA, PSA density e PI-RADS [foto]
tumore-indolente.html   Sorveglianza attiva della prostata. Tumore già trovato: sorvegliare o curare, e quanto è probabile che sia indolente [foto]
torsione.html           Sospetta torsione testicolare. Punteggio TWIST, quando andare in sala, detorsione manuale
calcoli.html            Colica e calcoli urinari. Quando drenare, quando aspettare, quale intervento, prevenzione [foto]
ematuria.html           Ematuria. Classe di rischio, esami da fare, coaguli in vescica [foto]
ritenzione.html         Ritenzione urinaria. Svuotamento, poliuria, quando togliere il catetere [foto]
vescica.html            Tumore della vescica dopo TURBT. Classe di rischio EAU, seconda resezione, instillazioni, controlli [foto]
ipss.html               IPSS. Sintomi urinari maschili: lo compila il paziente [foto]
diario.html             Diario minzionale. Poliuria notturna e capacità vescicale
doac.html               Anticoagulanti e interventi. Quando sospendere e riprendere DOAC e warfarin, urgenze [foto]
warfarin.html           Dosaggio del warfarin. Nuova dose settimanale in base all'INR, giorno per giorno [foto]
spermiogramma.html      Spermiogramma. I valori spiegati, quando ripeterlo, quali esami chiedere [foto]
antibiogramma.html      Antibiogramma urologico. Il farmaco adatto alla sede e all'intervento, e la profilassi con urine sterili [foto]
emogas.html             Analisi emogas. Interpretazione spiegata, e cosa fare subito [foto]
andrologia.html, misure.html e rene.html sono i vecchi indirizzi: portano alle pagine nuove.
In fondo a ogni pagina il riquadro "Regole, limiti e fonti" spiega come decide.

COME SONO FATTI
Pagine statiche in HTML, CSS e JavaScript, senza librerie esterne e senza server. Nessun dato viene salvato o inviato.
emogas.js       Calcoli, fonti, terapie, testi e interfaccia dell'emogas.
lettore.js      Lettore di foto comune: raddrizza, pulisce e restituisce righe di testo. Usato da tutte le pagine con la foto.
referto.js      Cosa cercare nel referto per ogni pagina (PAGINE), dalle righe ai valori, e la conferma. Usa lettore.js.
pagina.js       Striscia con la risposta sul telefono e apertura delle fonti.
emogas-ocr.js   Dalle righe ai valori dell'emogas, con controlli e conferme.
antibiogramma.js  Farmaci, resistenze naturali, regole per sede (consiglia), lettura del referto e interfaccia.
ocr/            Il lettore Tesseract con i suoi dati e la licenza (vedi ocr/LEGGIMI.txt).
Gli altri .js   Regole, fonti e interfaccia di uno strumento o di una famiglia:
                andrologia.js (priapismo, frattura, erezione, testosterone, infertilita, curvatura),
                misure.js (raddoppio-psa, volume-prostata, residuo, volume-testicoli, filtrato, conversioni),
                rene.js (nefrometria, rene-controlli, bosniak, imdc), rischio.js (rischio, capra-s),
                testicolo.js (testicolo, massa-testicolo), prostata.js (prostata, tumore-indolente).
                Il campo nascosto della pagina dice quale parte usare; data-fonti sul body elenca le sue fonti.
strumenti.js    Parti comuni: rimandi alle fonti, elenchi, numeri con la virgola.
emogas.css      Colori e stile di base di tutte le pagine. strumenti.css aggiunge percorsi, calendario e schemi.
tools.js        Vecchio calcolatore del warfarin. Non più usato: conteneva errori.

COME MODIFICARLI
- Le regole stanno in funzioni separate dalla pagina e si possono provare con Node, per esempio:
  node -e 'console.log(require("./warfarin.js").pianoWarfarin({inr:4.2,target:2.5,quarti:28,passo:1,sangue:"no",stabile:false}))'
- Soglie: NORMA e PLAUSIBILE in emogas.js; pianoDoac, pianoUrgente e pianoAvk in doac.js; valutaTorsione in torsione.js;
  pianoCalcolo e tecniche in calcoli.js; una funzione per problema in andrologia.js; pianoWarfarin in warfarin.js.
- Se cambi una soglia, aggiorna anche lo schema e "Regole, limiti e fonti" della stessa pagina: sono scritti a mano.
- Fonti: ogni voce ha una chiave, richiamata nei testi con rif("chiave") o data-rif="chiave". Il numero si calcola da solo.
  Segna una fonte come letta per intero solo se l'hai davvero riscontrata sul testo completo; "passaggi" se hai letto
  nell'originale solo le parti usate.

PUBBLICAZIONE
GitHub Pages pubblica il branch master: ogni modifica unita a master va online in pochi minuti.
