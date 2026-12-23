/* Sospetto di tumore della prostata: biopsia sì o no.
   La decisione viene dalla tabella PI-RADS × PSA density; i modelli danno solo una percentuale di appoggio.
   Non è il calcolatore SWOP: le formule attuali di quello non sono pubblicate. */

const PMCP = "https://pmc.ncbi.nlm.nih.gov/articles/";
const FONTI_PROSTATA = [
    ["eau", "EAU-EANM-ESTRO-ESUR-ISUP-SIOG Guidelines on Prostate Cancer 2026, aggiornamento marzo 2026. Accanto a ogni rimando c'è la pagina.", "https://uroweb.org/guidelines/prostate-cancer", true],
    ["matrice", "Schoots IG, Padhani AR. Risk-adapted biopsy decision based on prostate magnetic resonance imaging and prostate-specific antigen density for enhanced biopsy avoidance in first prostate cancer diagnostic evaluation. BJU Int 2021;127:175–8. doi:10.1111/bju.15277. Tabella 1 e figura 1: 2.199 uomini mai biopsiati nelle quattro classi usate qui.", PMCP + "PMC7894174/", true],
    ["radtke", "Radtke JP, Giganti F, Wiesenfarth M et al. Prediction of significant prostate cancer in biopsy-naïve men: validation of a novel risk model combining MRI and clinical parameters and comparison to an ERSPC risk calculator and PI-RADS. PLoS ONE 2019;14:e0221350. doi:10.1371/journal.pone.0221350. Formula corretta per la prevalenza.", PMCP + "PMC6710031/", true],
    ["salisburgo", "Grießner H, Luck SK, Peters JK et al. External validation of MRI-based prostate cancer risk calculators in a contemporary pre-biopsy mpMRI cohort. J Clin Med 2026;15:8146. doi:10.3390/jcm15208146.", PMCP + "PMC13706581/", "passaggi"],
    ["erspc", "Van Calster B, Wynants L, Verbeek JFM et al. Reporting and interpreting decision curve analysis: a guide for investigators. Eur Urol 2018;74:796–804. doi:10.1016/j.eururo.2018.08.038. Tabella 1: modelli su 3.616 uomini dello studio ERSPC di Rotterdam.", PMCP + "PMC6261531/", "passaggi"],
    ["alberts", "Alberts AR, Roobol MJ, Verbeek JFM et al. Prediction of high-grade prostate cancer following multiparametric magnetic resonance imaging: improving the Rotterdam European Randomized Study of Screening for Prostate Cancer risk calculators. Eur Urol 2019;75:310–8. doi:10.1016/j.eururo.2018.07.031. I calcolatori 3 e 4 con la risonanza; non riporta i coefficienti.", "https://doi.org/10.1016/j.eururo.2018.07.031", true],
    ["roobol", "Roobol MJ, Verbeek JFM, van der Kwast T et al. Improving the Rotterdam European Randomized Study of Screening for Prostate Cancer risk calculator for initial prostate biopsy by incorporating the 2014 International Society of Urological Pathology Gleason grading and cribriform growth. Eur Urol 2017;72:45–51. doi:10.1016/j.eururo.2017.01.033. Tabella 4. Riporta gli odds ratio; l'intercetta manca anche nel supplemento.", "https://doi.org/10.1016/j.eururo.2017.01.033", "passaggi"],
    ["indolente", "Steyerberg EW, Roobol MJ, Kattan MW et al. Prediction of indolent prostate cancer: validation and updating of a prognostic nomogram. J Urol 2007;177:107–12. doi:10.1016/j.juro.2006.08.068. Formula e punti: tabelle 4 e 5.", "https://pubmed.ncbi.nlm.nih.gov/17162015/", true],
    ["nejm", "Roobol MJ, de Vos II, Månsson M et al. European Study of Prostate Cancer Screening — 23-year follow-up. N Engl J Med 2025;393:1669–80. doi:10.1056/NEJMoa2503223. Vista anche la correzione del marzo 2026: non cambia i dati usati qui.", "https://doi.org/10.1056/NEJMoa2503223", "passaggi"],
    ["volume", "Durmaz S, Wu SCJ, Lee KL et al. The effects of prostate volume and PI-RADS category on optimal PSA-density thresholds for biopsy decision-making. Eur Radiol 2026;36(6). doi:10.1007/s00330-025-12272-y. 2.190 pazienti.", PMCP + "PMC13212782/", "passaggi"],
    ["swop", "SWOP, Prostate Cancer Research Foundation. Prostate cancer risk calculators: pagina dei calcolatori, istruzioni e limiti. Consultata a dicembre 2026.", "https://www.prostatecancer-riskcalculator.com/seven-prostate-cancer-risk-calculators", true]
];

//Schoots 2021, ripresa dalle linee guida EAU 2026 (tabella 5.5), quattro classi di PSA density: [consiglio, % di tumori significativi]
const CLASSI_DENSITA = [[0.10, "sotto 0,10"], [0.15, "0,10–0,15"], [0.20, "0,15–0,20"], [Infinity, "da 0,20 in su"]];
const MATRICE = {
    basso: [["no", 3], ["no", 7], ["no", 8], ["valuta", 18]],
    medio: [["no", 4], ["valuta", 13], ["forte", 29], ["si", 29]],
    alto: [["si", 31], ["si", 54], ["si", 69], ["si", 77]]
};
const fascia = p => p <= 2 ? "basso" : p === 3 ? "medio" : "alto";
const logistica = x => 1 / (1 + Math.exp(-x));

//Radtke 2019: logaritmo naturale, PI-RADS 1 come riferimento. −3,623 − logit(0,456) + logit(0,245) = −4,572
function rischioRadtke({ eta, psa, volume, dre, pirads }) {
    return logistica(-4.572 + 0.550 * Math.log(psa) - 0.020 * volume + 0.034 * eta + 0.712 * dre + [0, 0.299, 1.198, 1.841, 3.094][pirads - 1]);
}

//Modelli ERSPC 2018: logaritmo in base 2. Con ecografia e volume, o solo PSA ed esplorazione
function rischioErspc({ psa, volume, dre, eco }) {
    return eco == null || volume == null ? logistica(-5.68 + 1.03 * Math.log2(psa) + 1.60 * dre)
        : logistica(-0.20 + 1.21 * Math.log2(psa) - 1.16 * Math.log2(volume) + 1.03 * dre + 1.21 * eco);
}

//dre: 0 normale, 1 sospetta, 2 localmente avanzata, null non fatta; eco: 0, 1 o null; pirads: 1–5 o null; biopsia: "mai" o "negativa"
//ari: prende finasteride o dutasteride, che dimezzano il PSA
function valutaProstata({ eta, psa, volume, dre, eco, pirads, biopsia, famiglia, ari }) {
    const densita = psa != null && volume != null ? psa / volume : null;
    const classe = densita == null ? null : CLASSI_DENSITA.findIndex(c => densita < c[0]);
    const psaVero = psa != null && ari ? psa * 2 : psa, sospetta = dre >= 1;
    const r = { densita, classe, psaVero, esito: null, tabella: null, modello: null, rischio: null };
    const puoModello = biopsia === "mai" && dre != null && !ari;
    if (pirads != null) {
        if (classe != null) r.tabella = MATRICE[fascia(pirads)][classe];
        if (puoModello && eta != null && densita != null) { r.modello = "radtke"; r.rischio = rischioRadtke({ eta, psa, volume, dre: sospetta ? 1 : 0, pirads }); }
        r.esito = pirads >= 4 ? "si" : r.tabella ? r.tabella[0] : "mancaDensita";
        //EAU p. 45: si omette solo senza familiarità; p. 51: il profilo a basso rischio richiede un'esplorazione negativa
        if (r.esito === "no" && (sospetta || famiglia)) r.esito = "eccezione";
    } else if (psa == null) r.esito = "vuoto";
    else {
        if (puoModello && psa >= 3) { r.modello = eco != null && volume != null ? "erspcEco" : "erspcBase"; r.rischio = rischioErspc({ psa, volume, dre: sospetta ? 1 : 0, eco }); }
        r.esito = sospetta ? "risonanza" : psaVero < 3 ? "psaBasso" : psaVero <= 10 ? "ripeti" : "risonanza";
    }
    if (dre === 2) r.esito = "avanzato";
    return r;
}

//Steyerberg 2007, tabella 4. Gleason 3+3 vale 0 punti; 2+2 e 2+3 non si usano più. Trovato per sintomi o fuori screening: −6 punti
function rischioIndolente({ psa, volume, mmTumore, mmSano, screening }) {
    const punti = -5 * (Math.log(psa) - 3) + 0.1 * (volume - 20) - 3 * (Math.log(mmTumore) - 3) + 0.1 * (mmSano - 40) - (screening ? 0 : 6);
    return logistica(-4.196 + 0.25 * punti);
}

//Tumore già trovato. Classi EAU 2026, tabella 4.3; dre 2 = cT3–4
function valutaDiagnosi({ psa, volume, dre, isup, cribriforme, meta, breve, screening, mmTumore, mmSano, ari }) {
    const densita = psa != null && volume != null ? psa / volume : null, psaVero = psa != null && ari ? psa * 2 : psa;
    const r = { densita, psaVero, classe: null, esito: "vuoto", indolente: null };
    if (dre === 2) r.classe = "avanzato";
    else if (isup >= 4 || psaVero > 20) r.classe = "alto";
    else if (isup === 3) r.classe = "sfavorevole";
    else if (isup != null && psaVero != null) r.classe = isup === 1 ? (psaVero < 10 ? "basso" : "favorevole") : psaVero < 10 ? "favorevole" : "sfavorevole";
    if (r.classe == null) return r;
    //EAU p. 86, 88, 89: vigile attesa se l'aspettativa di vita è sotto i 10 anni, anche nel rischio alto localizzato
    if (r.classe === "avanzato") r.esito = "alto";
    else if (breve) r.esito = "attesa";
    else if (r.classe === "alto") r.esito = "alto";
    else if (cribriforme || r.classe === "sfavorevole") r.esito = "curare";
    else r.esito = r.classe === "basso" ? "sorveglianza" : isup === 2 && meta || densita >= 0.25 ? "dubbio" : "selezionati";
    //Solo i pazienti dello studio: Gleason 3+3, PSA fino a 20, non oltre metà dei prelievi positivi, 20 mm o meno di tumore. Tessuto sano: da 40 (criterio) a 80 mm (fine della tabella dei punti)
    if (isup === 1 && dre !== 2 && !cribriforme && !meta && !ari && psa <= 20 && volume != null && mmTumore != null && mmTumore <= 20 && mmSano >= 40 && mmSano <= 80) r.indolente = rischioIndolente({ psa, volume, mmTumore, mmSano, screening });
    return r;
}

if (typeof module !== "undefined") module.exports = { FONTI_PROSTATA, MATRICE, CLASSI_DENSITA, rischioRadtke, rischioErspc, valutaProstata, rischioIndolente, valutaDiagnosi };

if (typeof document !== "undefined") {
    const $ = id => document.getElementById(id), rif = creaRif(FONTI_PROSTATA);
    const scelto = nome => (document.querySelector(`input[name=${nome}]:checked`) || {}).value;
    const it = (x, d) => x.toFixed(d).replace(".", ",");
    const perc = p => p < 0.01 ? "meno dell'1%" : p > 0.95 ? "oltre il 95%" : `${Math.round(p * 100)}%`;
    const CONSIGLI = { no: "Evitabile", valuta: "Da valutare", forte: "Da valutare seriamente", si: "Biopsia" };
    const UFFICIALE = `<a href="https://www.prostatecancer-riskcalculator.com/seven-prostate-cancer-risk-calculators">calcolatore ufficiale di Rotterdam</a>`;
    $("fonti").innerHTML = elencoFonti(FONTI_PROSTATA);
    riempiRif(rif);

    //Limiti dei campi: [minimo, massimo]
    const LIMITI = { eta: [40, 90], psa: [0.4, 50], volume: [10, 200], mmTumore: [1, 200], mmSano: [1, 400] };
    function leggi(id) {
        const v = numero($(id).value), [a, b] = LIMITI[id], ok = v != null && v >= a && v <= b;
        $(id + "-stato").textContent = v == null ? "" : ok ? "" : `accetto da ${String(a).replace(".", ",")} a ${b}`;
        return ok ? v : null;
    }
    const binario = nome => { const x = scelto(nome); return x === "no" ? null : Number(x); };

    const CLASSI = { basso: "basso", favorevole: "intermedio favorevole", sfavorevole: "intermedio sfavorevole", alto: "alto", avanzato: "alto, localmente avanzato" };
    const mostraCon = numeri => (colore, titolo, testo, sezioni) => {
        $("decisione").className = "decisione " + colore;
        $("decisione").innerHTML = `<h2>${titolo}</h2><p>${testo}</p>`;
        $("corpo").innerHTML = (numeri.length ? [["I numeri di questo paziente", numeri]] : []).concat(sezioni).map(([t, v]) => `<section><h2>${t}</h2>${elenco(v)}</section>`).join("");
    };

    function aggiornaDiagnosi() {
        const g = scelto("isup"), d = { psa: leggi("psa"), volume: leggi("volume"), dre: binario("dre"), isup: g ? Number(g) : null, cribriforme: $("cribriforme").checked, meta: $("meta").checked, breve: $("breve").checked, screening: scelto("trovato") === "screening", mmTumore: leggi("mmTumore"), mmSano: leggi("mmSano"), ari: $("ari").checked };
        if (d.psa == null && numero($("psa").value) > 50) d.psa = numero($("psa").value);
        const r = valutaDiagnosi(d), numeri = [], avvisi = [];
        if (d.ari && d.psa != null) avvisi.push(`Finasteride e dutasteride dimezzano il PSA: per la classe di rischio uso ${it(r.psaVero, 1)}.` + rif("eau:27"));
        if (r.classe && d.dre == null) avvisi.push("Manca l'esplorazione rettale: la considero dentro la prostata (cT1–2). Se non lo è, la classe cambia.");
        $("avvisi").innerHTML = avvisi.map(a => `<li>${a}</li>`).join("");
        if (r.classe) numeri.push(`<b>Classe di rischio EAU</b>: ${CLASSI[r.classe]}.${rif("eau:11")}`);
        if (r.densita != null) numeri.push(`<b>PSA density</b>: <b>${it(r.densita, 2)}</b> ng/ml per ml.`);
        if (r.indolente != null) numeri.push(`<b>Probabilità che sia indolente</b>: <b>${perc(r.indolente)}</b>.${rif("indolente")} Indolente vuol dire sotto 0,5 ml, dentro la prostata e senza grado 4 o 5. Viene da biopsie a sei prelievi: è un'indicazione, non decide.`);
        else if (d.isup === 1 && r.classe) {
            const perche = [d.ari && "il paziente prende finasteride o dutasteride", d.meta && "più di metà dei prelievi è positiva", d.cribriforme && "c'è un aspetto cribriforme o intraduttale", d.dre === 2 && "il tumore è oltre la prostata", d.psa > 20 && "il PSA supera 20", d.mmTumore > 20 && "il tumore supera 20 mm", d.mmSano != null && (d.mmSano < 40 || d.mmSano > 80) && "il tessuto sano è fuori da 40–80 mm, i limiti della formula"].filter(Boolean);
            const manca = [d.volume == null && "volume", d.mmTumore == null && "mm di tumore", d.mmSano == null && "mm di tessuto sano"].filter(Boolean);
            numeri.push(perche.length ? `<b>Probabilità che sia indolente: non calcolabile</b>, perché ${perche.join("; ")}.${rif("indolente")}` : `<b>Per la probabilità che sia indolente manca</b>: ${manca.join(", ")}.`);
        }
        const mostra = mostraCon(numeri);
        const CONTROLLI = [`<b>PSA</b> almeno ogni 6 mesi, con esplorazione rettale.${rif("eau:69")}`, `<b>Biopsia</b> ogni 2–3 anni, con o senza risonanza, finché l'aspettativa di vita resta sopra i 10 anni.${rif("eau:69")}`, `<b>PSA che raddoppia in meno di 3 anni</b>: risonanza e nuova biopsia.${rif("eau:69")}`, `<b>Si passa alla cura</b> se peggiora la biopsia, non per il solo PSA, la risonanza o l'esplorazione.${rif("eau:69")}`];
        const PRIMA = [`<b>Risonanza</b>, se non è stata fatta prima della biopsia; poi biopsia di conferma, mirata sulle lesioni da PI-RADS 3 in su.${rif("eau:69")}`, `<b>Se risonanza e prelievi mirati c'erano già</b>, la biopsia di conferma non serve.${rif("eau:69")}`, `<b>Cribriforme o intraduttale nel referto</b>: escludono la sorveglianza. Se non sono citati, chiedi al patologo.${rif("eau:69")}`, `<b>Familiarità per tumore di prostata, mammella od ovaio</b>: considera il test BRCA2.${rif("eau:66")}`];
        const CURA = ["<b>Discussione multidisciplinare</b> con radioterapista e oncologo.", "<b>Opzioni principali</b>: chirurgia o radioterapia, secondo età, altre malattie e preferenze."];

        if (r.esito === "vuoto") return mostra("", "Inserisci grado ISUP e PSA", "Poi volume e lunghezze dal referto, per stimare se il tumore è indolente.", []);
        if (r.esito === "alto") return mostra("rosso", "Rischio alto: niente sorveglianza attiva", "Basta uno tra ISUP 4–5, PSA oltre 20 e tumore oltre la prostata." + rif("eau:11"), [["Cosa fare", ["<b>Completa la stadiazione</b> prima di decidere.", CURA[0]]]]);
        if (r.esito === "attesa") return mostra("blu", "Vigile attesa", "Con un'aspettativa di vita sotto i 10 anni la cura radicale di solito non dà vantaggi. Vale se il tumore non dà sintomi." + rif("eau:86/88/89"), [["Cosa fare", ["<b>Controlli leggeri</b>, senza biopsie programmate. Si tratta se compaiono sintomi." + rif("eau:151"), "<b>Spiega la differenza</b>: la sorveglianza attiva punta a guarire se serve, la vigile attesa a evitare cure inutili."]]]);
        if (r.esito === "curare") return mostra("viola", "Sorveglianza attiva non indicata", (d.cribriforme ? "L'aspetto cribriforme o intraduttale la esclude." : "Rischio intermedio sfavorevole.") + rif("eau:69/88"), [["Cosa fare", CURA]]);
        if (r.esito === "dubbio") return mostra("viola", "Sorveglianza da discutere bene", `Rischio intermedio favorevole, ma ${[d.isup === 2 && d.meta && "più di metà dei prelievi è positiva", r.densita >= 0.25 && "la PSA density è da 0,25 in su"].filter(Boolean).join(" e ")}: fuori dai criteri dello studio PRIAS.` + rif("eau:66"), [["Cosa fare", CURA], ["Se scegliete la sorveglianza", PRIMA.concat(CONTROLLI)]]);
        if (r.esito === "selezionati") return mostra("viola", "Sorveglianza attiva possibile, se selezionato", "Rischio intermedio favorevole. Va spiegato che il rischio di progressione è più alto che nel basso rischio." + rif("eau:65/88"), [["Chi è adatto", [`<b>ISUP 2</b>: PSA sotto 10, meno del 10% di grado 4, non oltre 3 prelievi positivi con ISUP 2 e non oltre metà di ciascuno, tumore piccolo in risonanza.${rif("eau:88")}`, `<b>ISUP 1 con PSA da 10 a 20</b>: tumore poco esteso in risonanza e in biopsia.${rif("eau:88")}`]], ["Prima di iniziare", PRIMA], ["Controlli", CONTROLLI], ["In alternativa", CURA]]);
        return mostra("blu", "Sorveglianza attiva", "Basso rischio: è la scelta standard se l'aspettativa di vita supera i 10 anni." + rif("eau:86") + (r.densita >= 0.25 ? " La PSA density è alta: assicurati che la biopsia non abbia mancato un tumore più aggressivo." : ""), [["Prima di iniziare", PRIMA], ["Controlli", CONTROLLI]]);
    }

    function aggiorna() {
        const diagnosi = scelto("modo") === "diagnosi";
        document.querySelectorAll("[data-modo]").forEach(e => { e.hidden = (e.dataset.modo === "diagnosi") !== diagnosi; });
        if (diagnosi) return aggiornaDiagnosi();
        const p = scelto("pirads"), d = { eta: leggi("eta"), psa: leggi("psa"), volume: leggi("volume"), dre: binario("dre"), eco: binario("eco"), pirads: p === "no" ? null : Number(p), biopsia: scelto("biopsia"), famiglia: $("famiglia").checked, ari: $("ari").checked };
        $("campo-eco").hidden = d.pirads != null;
        const r = valutaProstata(d), psaAlto = numero($("psa").value) > 50;

        const riga = d.pirads == null ? null : fascia(d.pirads);
        $("matrice").innerHTML = [["basso", "PI-RADS 1‑2"], ["medio", "PI-RADS 3"], ["alto", "PI-RADS 4‑5"]].map(([k, nome]) => `<tr><th scope="row">${nome}</th>${MATRICE[k].map(([c, n], i) => `<td${k === riga && i === r.classe ? " class=\"qui\"" : ""}><b>${n}%</b> ${CONSIGLI[c]}${k === riga && i === r.classe ? " <em>(questo paziente)</em>" : ""}</td>`).join("")}</tr>`).join("");

        const avvisi = [];
        if (psaAlto) avvisi.push("PSA oltre 50: è fuori dai limiti di questi modelli. Il sospetto è già alto, non serve una percentuale: imposta la diagnosi e la stadiazione.");
        if (d.volume >= 60 && r.classe != null) avvisi.push("Prostata da 60 ml in su: la PSA density è meno affidabile e può sembrare bassa anche con un tumore significativo." + rif("volume"));
        if (d.ari && d.psa != null) avvisi.push(`Finasteride e dutasteride dimezzano il PSA: quello vero è circa <b>${it(r.psaVero, 1)}</b>. La PSA density cambia meno, perché cala anche il volume, ma può essere un po' bassa. Le percentuali dei modelli non valgono.` + rif("eau:27"));
        if (d.eta > 75) avvisi.push("Con un'aspettativa di vita sotto i 15 anni la diagnosi precoce difficilmente porta un vantaggio." + rif("eau:33"));
        if (d.biopsia === "negativa" && d.pirads != null) avvisi.push(`La tabella viene da uomini mai biopsiati. Dopo una biopsia negativa l'EAU guida la scelta con gli stessi dati, PI-RADS e PSA density.${rif("eau:51")} Usa anche il calcolatore 4 del ${UFFICIALE}.` + rif("alberts"));
        $("avvisi").innerHTML = avvisi.map(a => `<li>${a}</li>`).join("");

        const numeri = [];
        if (r.densita != null) numeri.push(`<b>PSA density</b>: ${it(d.psa, 1)} ÷ ${it(d.volume, 0)} = <b>${it(r.densita, 2)}</b> ng/ml per ml, classe «${CLASSI_DENSITA[r.classe][1]}».`);
        if (r.tabella) numeri.push(`<b>Uomini nella stessa casella</b>: un tumore significativo nel ${r.tabella[1]}%.${rif("eau:40", "matrice")}`);
        if (r.modello === "radtke") numeri.push(`<b>Modello con la risonanza</b>: rischio stimato <b>${perc(r.rischio)}</b>.${rif("radtke")} Tende a dare numeri alti: in uno studio del 2026 prevedeva in media il 51% e i tumori erano il 38%.${rif("salisburgo")}`);
        if (r.modello === "erspcEco") numeri.push(`<b>Modello con ecografia e volume</b>: rischio di tumore di alto grado <b>${perc(r.rischio)}</b>.${rif("erspc")}`);
        if (r.modello === "erspcBase") numeri.push(`<b>Modello con PSA ed esplorazione</b>: rischio di tumore di alto grado <b>${perc(r.rischio)}</b>.${rif("erspc")} Con volume ed esito dell'ecografia transrettale è più preciso.`);
        if (/^erspc/.test(r.modello || "")) numeri.push(`<b>Viene da biopsie a sei prelievi</b>, in uomini di 54–74 anni senza risonanza: con le biopsie di oggi se ne trovano di più.${rif("erspc")}`);
        if (r.rischio == null && d.biopsia === "mai" && !d.ari && d.psa != null) {
            const manca = [d.dre == null && "esplorazione rettale", d.pirads != null && d.eta == null && "età", d.pirads != null && d.volume == null && "volume"].filter(Boolean);
            if (manca.length) numeri.push(`<b>Per la percentuale del modello manca</b>: ${manca.join(", ")}.`);
            else if (d.pirads == null && d.psa < 3) numeri.push(`<b>Nessuna percentuale</b>: il modello vale da PSA 3 in su.${rif("erspc")}`);
        }

        const mostra = mostraCon(numeri);
        const SEGUI = `<b>Se non fai la biopsia</b>, controlla il PSA nel tempo.${rif("eau:45")} Rivaluta se sale o se cambia l'esplorazione.`;
        const INSIEME = `<b>Decidi con il paziente</b>: età, altre malattie, aspettativa di vita e cosa cambierebbe con la diagnosi.${rif("eau:38")}`;
        const CONFRONTO = `<b>Seconda opinione</b>: il ${UFFICIALE} con la risonanza (3 se mai biopsiato, 4 se già biopsiato).${rif("alberts")} Di solito dà percentuali più basse di questo modello, e nello studio del 2026 sottostimava.${rif("salisburgo")}`;
        const MIRATI = `<b>Biopsia mirata sulla lesione, più prelievi intorno</b> alla lesione.${rif("eau:45")}`;
        const TECNICA = ["Se fai la biopsia", [`<b>Via transperineale</b>: meno infezioni. Senza fattori di rischio puoi evitare l'antibiotico.${rif("eau:48")}`, `<b>Se la fai transrettale</b>: iodopovidone nel retto e profilassi mirata sul tampone rettale; se non c'è, due antibiotici di classi diverse.${rif("eau:48")} Le scelte sono nella pagina <a href="antibiogramma.html">Antibiogramma urologico</a>.`]];
        const nome = d.pirads == null ? "" : `PI-RADS ${d.pirads}${r.classe == null ? "" : ` e PSA density ${CLASSI_DENSITA[r.classe][1]}`}.`;

        if (r.esito === "avanzato") return mostra("rosso", "Biopsia diretta", "Tumore chiaramente oltre la prostata all'esplorazione: la risonanza non serve per decidere la biopsia." + rif("eau:45"),
            [["Cosa fare", [`<b>Pochi prelievi bastano</b>: servono a confermare la diagnosi, non a cercare il tumore.${rif("eau:45")}`, "<b>Imposta subito la stadiazione</b>.", "<b>Chiedi</b> di dolore osseo, debolezza alle gambe e disturbi a urinare; controlla la creatinina e che i reni non siano dilatati."]], TECNICA]);
        if (r.esito === "vuoto") return mostra("", psaAlto ? "Sospetto alto" : "Inserisci il PSA", psaAlto ? "Con questi valori i modelli non servono." : "Poi volume, esplorazione e risonanza, se ci sono.", []);
        if (r.esito === "mancaDensita") return mostra("", "Servono PSA e volume", `Con PI-RADS ${d.pirads} la scelta dipende dalla PSA density. Il volume è nel referto della risonanza.`, []);
        if (r.esito === "si") return mostra("rosso", "Biopsia indicata", (d.pirads >= 4 ? `PI-RADS ${d.pirads}: si fa qualunque sia la PSA density.` : nome) + rif("eau:40/45"), [["Cosa fare", [MIRATI, CONFRONTO, INSIEME]], TECNICA]);
        if (r.esito === "forte") return mostra("viola", "Valuta seriamente la biopsia", nome + rif("eau:40/45"), [["Cosa fare", [MIRATI, CONFRONTO, SEGUI, INSIEME]], TECNICA]);
        if (r.esito === "valuta") return mostra("viola", "Biopsia da valutare", nome + (d.pirads <= 2 ? " La risonanza è negativa, ma la density è alta." : " È una zona grigia.") + rif("eau:40"),
            [["Cosa fare", [d.pirads <= 2 ? "<b>Se la fai, è sistematica</b>: non c'è una lesione da mirare." : MIRATI, CONFRONTO, SEGUI, INSIEME]], TECNICA]);
        if (r.esito === "eccezione") {
            const motivi = [d.famiglia && "familiarità", d.dre >= 1 && "esplorazione sospetta"].filter(Boolean).join(" ed ");
            return mostra("viola", "Biopsia da valutare", `${nome} Da sole la farebbero evitare, ma c'è ${motivi}: il rischio non si può chiamare basso.` + rif("eau:45/51"),
                [["Cosa fare", [d.dre >= 1 && "<b>Ripeti l'esplorazione</b> e rivedi le immagini con il radiologo sulla zona sospetta.", d.pirads === 3 && MIRATI, CONFRONTO, SEGUI, INSIEME].filter(Boolean)], TECNICA]);
        }
        if (r.esito === "no") return mostra("blu", "Biopsia evitabile, con controlli del PSA", nome + rif("eau:40/45"), [["Cosa fare", [`<b>Non vuol dire rischio zero</b>: nella stessa casella un tumore significativo c'era nel ${r.tabella[1]}%.${rif("eau:40", "matrice")}`, "<b>Conferma che manchi la familiarità</b> e che l'esplorazione sia normale: altrimenti la risposta cambia.", SEGUI, CONFRONTO, INSIEME]]]);
        if (r.esito === "psaBasso") return mostra("blu", "PSA sotto 3: di solito basta controllarlo", "Vale se l'esplorazione non è sospetta.",
            [["Cosa fare", [`<b>Controllo ogni 2 anni</b> se il PSA è sopra 1 a 40 anni o sopra 2 a 60. Altrimenti si può aspettare fino a 8 anni.${rif("eau:33")}`, `<b>Attento a chi è più a rischio</b>: familiarità, origine africana, mutazione BRCA2.${rif("eau:33")}`, `<b>Esplorazione sospetta</b>: risonanza anche con PSA basso.${rif("eau:27")}`]]]);
        const RISONANZA = `<b>Risonanza prima della biopsia</b>, poi torna qui con PI-RADS e volume.${rif("eau:45")}`;
        const ERRORI = `<b>Alzano il PSA</b>: infezione, ritenzione, biopsia nell'ultimo mese. Dopo un'infezione può restare alto fino a un anno. L'esplorazione rettale non lo cambia.${rif("eau:28")}`;
        const ALTERNATIVA = `<b>In alternativa</b>, il calcolatore 3 o 4 del ${UFFICIALE} aiuta a decidere se fare la risonanza.${rif("eau:33", "swop")}`;
        if (r.esito === "ripeti") return mostra("viola", "Ripeti il PSA, poi risonanza", "PSA tra 3 e 10 senza esplorazione sospetta: prima conferma il valore." + rif("eau:33"),
            [["Cosa fare", [`<b>Ripeti il PSA dopo 4 settimane</b>, stesso laboratorio, senza infezioni, eiaculazione o manovre recenti. Se torna normale, nuovo controllo dopo un anno.${rif("eau:27")}`, RISONANZA.replace("<b>Risonanza", "<b>Se è confermato, risonanza"), ERRORI, ALTERNATIVA].concat(d.dre == null ? ["<b>Fai l'esplorazione rettale</b>: se è sospetta si passa subito alla risonanza."] : [])]]);
        return mostra("viola", "Risonanza prima di decidere", d.dre === 1 ? "L'esplorazione sospetta basta per chiederla, qualunque sia il PSA." + rif("eau:27") : "PSA oltre 10: il sospetto è concreto.",
            [["Cosa fare", [RISONANZA, ERRORI, ALTERNATIVA, `<b>Se il paziente non è candidabile a cure radicali</b>, bastano pochi prelievi senza risonanza.${rif("eau:45")}`]]]);
    }

    document.querySelector("form").addEventListener("input", aggiorna);
    document.querySelector("form").addEventListener("submit", e => e.preventDefault());
    $("svuota").addEventListener("click", () => { document.querySelector("form").reset(); aggiorna(); scrollTo(0, 0); });
    aggiorna();
}
