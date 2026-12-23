/* Sospetto di tumore della prostata: biopsia sì o no.
   La decisione viene dalla tabella PI-RADS × PSA density; i modelli danno solo una percentuale di appoggio.
   Non è il calcolatore SWOP: le formule attuali di quello non sono pubblicate. */

const PMCP = "https://pmc.ncbi.nlm.nih.gov/articles/";
const FONTI_PROSTATA = [
    ["matrice", "Schoots IG, Padhani AR. Risk-adapted biopsy decision based on prostate MRI and PSA density. BJU Int 2021;127:175–8. Figura 1 e tabella 1: 3.006 uomini mai biopsiati, 2.199 nelle quattro classi usate qui.", PMCP + "PMC7894174/", true],
    ["radtke", "Radtke JP et al. Prediction of significant prostate cancer in biopsy-naïve men. PLoS ONE 2019;14:e0221350. Formula corretta per la prevalenza.", PMCP + "PMC6710031/", true],
    ["salisburgo", "Grießner H et al. External Validation of MRI-Based Prostate Cancer Risk Calculators. J Clin Med 2026;15:8146. Confronto tra il modello di Radtke e quello di Rotterdam.", PMCP + "PMC13706581/", "passaggi"],
    ["erspc", "Van Calster B, Verbeek JFM, Roobol MJ, Steyerberg EW et al. Reporting and Interpreting Decision Curve Analysis. Eur Urol 2018;74:796–804. Tabella 1: modelli su 3.616 uomini dello studio ERSPC di Rotterdam.", PMCP + "PMC6261531/", "passaggi"],
    ["alberts", "Alberts AR et al. Prediction of High-grade Prostate Cancer Following Multiparametric MRI. Eur Urol 2019;75:310–8. I calcolatori 3 e 4 con la risonanza; i coefficienti non sono pubblicati.", "https://doi.org/10.1016/j.eururo.2018.07.031", true],
    ["volume", "The effects of prostate volume and PI-RADS category on optimal PSA-density thresholds. Eur Radiol 2025. 2.190 pazienti.", PMCP + "PMC13212782/", "passaggi"],
    ["swop", "SWOP, Prostate Cancer Research Foundation. Prostate Cancer Risk Calculators: pagina dei calcolatori, istruzioni e limiti.", "https://www.prostatecancer-riskcalculator.com/seven-prostate-cancer-risk-calculators", true]
];

//Schoots 2021, tabella 1, quattro classi di PSA density: [consiglio, % di tumori significativi]
const CLASSI_DENSITA = [[0.10, "sotto 0,10"], [0.15, "0,10–0,15"], [0.20, "0,15–0,20"], [Infinity, "da 0,20 in su"]];
const MATRICE = {
    basso: [["no", 3], ["no", 7], ["no", 8], ["forte", 18]],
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

//dre: 0, 1 o null; eco: 0, 1 o null; pirads: 1–5 o null; biopsia: "mai" o "negativa"
function valutaProstata({ eta, psa, volume, dre, eco, pirads, biopsia }) {
    const densita = psa != null && volume != null ? psa / volume : null;
    const classe = densita == null ? null : CLASSI_DENSITA.findIndex(c => densita < c[0]);
    const r = { densita, classe, esito: null, tabella: null, modello: null, rischio: null };
    if (pirads != null) {
        if (classe != null) r.tabella = MATRICE[fascia(pirads)][classe];
        if (biopsia === "mai" && dre != null && eta != null && densita != null) { r.modello = "radtke"; r.rischio = rischioRadtke({ eta, psa, volume, dre, pirads }); }
        r.esito = pirads >= 4 ? "si" : r.tabella ? r.tabella[0] : "mancaDensita";
        if (r.esito === "no" && dre === 1) r.esito = "dre";
        return r;
    }
    if (psa == null) { r.esito = "vuoto"; return r; }
    if (biopsia === "mai" && dre != null && psa >= 3) { r.modello = eco != null && volume != null ? "erspcEco" : "erspcBase"; r.rischio = rischioErspc({ psa, volume, dre, eco }); }
    r.esito = "risonanza";
    return r;
}

if (typeof module !== "undefined") module.exports = { FONTI_PROSTATA, MATRICE, CLASSI_DENSITA, rischioRadtke, rischioErspc, valutaProstata };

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
    const LIMITI = { eta: [40, 90], psa: [0.4, 50], volume: [10, 200] };
    function leggi(id) {
        const v = numero($(id).value), [a, b] = LIMITI[id], ok = v != null && v >= a && v <= b;
        $(id + "-stato").textContent = v == null ? "" : ok ? "" : `accetto da ${String(a).replace(".", ",")} a ${b}`;
        return ok ? v : null;
    }
    const binario = nome => { const x = scelto(nome); return x === "1" ? 1 : x === "0" ? 0 : null; };

    function aggiorna() {
        const p = scelto("pirads"), d = { eta: leggi("eta"), psa: leggi("psa"), volume: leggi("volume"), dre: binario("dre"), eco: binario("eco"), pirads: p === "no" ? null : Number(p), biopsia: scelto("biopsia") };
        $("campo-eco").hidden = d.pirads != null;
        const r = valutaProstata(d), psaAlto = numero($("psa").value) > 50;

        const riga = d.pirads == null ? null : fascia(d.pirads);
        $("matrice").innerHTML = [["basso", "PI-RADS 1‑2"], ["medio", "PI-RADS 3"], ["alto", "PI-RADS 4‑5"]].map(([k, nome]) => `<tr><th scope="row">${nome}</th>${MATRICE[k].map(([c, n], i) => `<td${k === riga && i === r.classe ? " class=\"qui\"" : ""}><b>${n}%</b> ${CONSIGLI[c]}${k === riga && i === r.classe ? " <em>(questo paziente)</em>" : ""}</td>`).join("")}</tr>`).join("");

        const avvisi = [];
        if (psaAlto) avvisi.push("PSA oltre 50: è fuori dai limiti di questi modelli. Il sospetto è già alto, non serve una percentuale: imposta la diagnosi e la stadiazione.");
        if (d.volume >= 60 && r.classe != null) avvisi.push("Prostata da 60 ml in su: la PSA density è meno affidabile e può sembrare bassa anche con un tumore significativo." + rif("volume"));
        if (d.eta > 75) avvisi.push("Oltre i 75 anni aumenta il rischio di trovare e trattare tumori che non darebbero problemi: conta l'aspettativa di vita." + rif("swop"));
        if (d.biopsia === "negativa" && d.pirads != null) avvisi.push(`La tabella viene da uomini mai biopsiati. Con una biopsia negativa alle spalle usa anche il calcolatore 4 del ${UFFICIALE}.` + rif("matrice", "alberts"));
        $("avvisi").innerHTML = avvisi.map(a => `<li>${a}</li>`).join("");

        const numeri = [];
        if (r.densita != null) numeri.push(`<b>PSA density</b>: ${it(d.psa, 1)} ÷ ${it(d.volume, 0)} = <b>${it(r.densita, 2)}</b> ng/ml per ml, classe «${CLASSI_DENSITA[r.classe][1]}».`);
        if (r.tabella) numeri.push(`<b>Uomini nella stessa casella</b>: un tumore significativo nel ${r.tabella[1]}%.${rif("matrice")}`);
        if (r.modello === "radtke") numeri.push(`<b>Modello con la risonanza</b>: rischio stimato <b>${perc(r.rischio)}</b>.${rif("radtke")} Tende a dare numeri alti: in uno studio del 2026 prevedeva in media il 51% e i tumori erano il 38%.${rif("salisburgo")}`);
        if (r.modello === "erspcEco") numeri.push(`<b>Modello con ecografia e volume</b>: rischio di tumore di alto grado <b>${perc(r.rischio)}</b>.${rif("erspc")}`);
        if (r.modello === "erspcBase") numeri.push(`<b>Modello con PSA ed esplorazione</b>: rischio di tumore di alto grado <b>${perc(r.rischio)}</b>.${rif("erspc")} Con volume ed esito dell'ecografia transrettale è più preciso.`);
        if (/^erspc/.test(r.modello || "")) numeri.push(`<b>Viene da biopsie a sei prelievi</b>, in uomini di 54–74 anni senza risonanza: con le biopsie di oggi se ne trovano di più.${rif("erspc")}`);
        if (r.rischio == null && d.biopsia === "mai" && d.psa != null) {
            const manca = [d.dre == null && "esplorazione rettale", d.pirads != null && d.eta == null && "età", d.pirads != null && d.volume == null && "volume"].filter(Boolean);
            if (manca.length) numeri.push(`<b>Per la percentuale del modello manca</b>: ${manca.join(", ")}.`);
            else if (d.pirads == null && d.psa < 3) numeri.push(`<b>Nessuna percentuale</b>: il modello vale da PSA 3 in su.${rif("erspc")}`);
        }

        const mostra = (colore, titolo, testo, sezioni) => {
            $("decisione").className = "decisione " + colore;
            $("decisione").innerHTML = `<h2>${titolo}</h2><p>${testo}</p>`;
            $("corpo").innerHTML = (numeri.length ? [["I numeri di questo paziente", numeri]] : []).concat(sezioni).map(([t, v]) => `<section><h2>${t}</h2>${elenco(v)}</section>`).join("");
        };
        const SEGUI = ["<b>Se non fai la biopsia</b>, concorda i controlli: PSA nel tempo e nuova valutazione se sale o se cambia l'esplorazione.", "<b>Decidi con il paziente</b>: familiarità, aspettativa di vita, paura del tumore e della biopsia spostano la scelta."];
        const CONFRONTO = `<b>Seconda opinione</b>: il ${UFFICIALE} con la risonanza (3 se mai biopsiato, 4 se già biopsiato).${rif("alberts")} Di solito dà percentuali più basse di questo modello, e nello studio del 2026 sottostimava.${rif("salisburgo")}`;
        const MIRATI = `<b>Biopsia mirata sulla lesione</b>, con o senza prelievi sistematici.${rif("matrice")}`;

        if (r.esito === "vuoto") return mostra("", psaAlto ? "Sospetto alto" : "Inserisci il PSA", psaAlto ? "Con questi valori i modelli non servono." : "Poi volume, esplorazione e risonanza, se ci sono.", []);
        if (r.esito === "mancaDensita") return mostra("", "Servono PSA e volume", `Con PI-RADS ${d.pirads} la scelta dipende dalla PSA density. Il volume è nel referto della risonanza.`, []);
        if (r.esito === "si") return mostra("rosso", "Biopsia indicata", d.pirads >= 4 ? `PI-RADS ${d.pirads}: la biopsia si fa qualunque sia la PSA density.` + rif("matrice") : "PI-RADS 3 con PSA density alta." + rif("matrice"),
            [["Cosa fare", [d.pirads >= 4 ? MIRATI : `<b>Biopsia mirata e sistematica</b>.${rif("matrice")}`, CONFRONTO, SEGUI[1]]]]);
        if (r.esito === "forte") return mostra("viola", "Valuta seriamente la biopsia", d.pirads <= 2 ? "Risonanza negativa, ma PSA density alta." + rif("matrice") : "PI-RADS 3 con PSA density medio-alta." + rif("matrice"),
            [["Cosa fare", [d.pirads <= 2 ? `<b>Biopsia sistematica</b>: non c'è una lesione da mirare.${rif("matrice")}` : `<b>Prelievi mirati</b> sulla lesione, più i sistematici.`, CONFRONTO].concat(SEGUI)]]);
        if (r.esito === "valuta") return mostra("viola", "Biopsia da valutare", "PI-RADS 3 con PSA density intermedia: zona grigia." + rif("matrice"), [["Cosa fare", [CONFRONTO].concat(SEGUI)]]);
        if (r.esito === "dre") return mostra("viola", "Esplorazione sospetta: valuta la biopsia", "Risonanza e PSA density da sole la farebbero evitare, ma la tabella non considera l'esplorazione rettale.", [["Cosa fare", ["<b>Ripeti l'esplorazione</b> e rivedi le immagini con il radiologo sulla zona sospetta.", CONFRONTO].concat(SEGUI)]]);
        if (r.esito === "no") return mostra("blu", "Biopsia evitabile, con controlli", `PI-RADS ${d.pirads} e PSA density ${CLASSI_DENSITA[r.classe][1]}.` + rif("matrice"), [["Cosa fare", [`<b>Non vuol dire rischio zero</b>: nella stessa casella un tumore significativo c'era nel ${r.tabella[1]}%.${rif("matrice")}`, CONFRONTO].concat(SEGUI)]]);
        return mostra("viola", "Risonanza prima di decidere", "Senza risonanza hai una stima del rischio, non un'indicazione alla biopsia.",
            [["Cosa fare", ["<b>Ricontrolla il PSA</b> se c'era un'infezione, una ritenzione o una manovra recente.", `<b>Risonanza della prostata</b>, poi torna qui con PI-RADS e volume. Riduce le biopsie di circa il 30%.${rif("matrice")}`, `<b>Per decidere se farla</b> puoi usare il numero 3 o 4 del ${UFFICIALE}, senza risonanza.${rif("swop")}`]]]);
    }

    document.querySelector("form").addEventListener("input", aggiorna);
    document.querySelector("form").addEventListener("submit", e => e.preventDefault());
    $("svuota").addEventListener("click", () => { document.querySelector("form").reset(); aggiorna(); scrollTo(0, 0); });
    aggiorna();
}
