/* Spermiogramma: interpretazione secondo il manuale OMS 2021 e le linee guida EAU 2026.
   Parte 1: regole. Parte 2: dal testo ai valori. Parte 3: lettura della foto (lettore.js). Parte 4: interfaccia. */

/* ---------- 1. Regole ---------- */

//chiave: [nome, unità, minimo e massimo accettati, limite inferiore OMS, valori ai centili 2,5 5 10 25 50 75 90 95 97,5]
const PARAMETRI = {
    volume: ["Volume", "ml", 0.05, 15, 1.4, [1, 1.4, 1.8, 2.3, 3, 4.2, 5.5, 6.2, 6.9]],
    ph: ["pH", "", 5, 10, 7.2],
    conc: ["Concentrazione", "milioni/ml", 0, 1000, 16, [11, 16, 22, 36, 66, 110, 166, 208, 254]],
    totale: ["Numero totale", "milioni", 0, 5000, 39, [29, 39, 58, 108, 210, 363, 561, 701, 865]],
    progressiva: ["Motilità progressiva", "%", 0, 100, 30, [24, 30, 36, 45, 55, 63, 71, 77, 81]],
    nonprog: ["Motilità non progressiva", "%", 0, 100],
    immobili: ["Immobili", "%", 0, 100],
    motili: ["Motilità totale", "%", 0, 100, 42, [35, 42, 47, 55, 64, 73, 83, 90, 92]],
    vitalita: ["Vitalità", "%", 0, 100, 54, [45, 54, 60, 69, 78, 88, 95, 97, 98]],
    forme: ["Forme normali", "%", 0, 100, 4, [3, 4, 5, 8, 14, 23, 32, 39, 45]],
    leucociti: ["Leucociti", "milioni/ml", 0, 200],
    astinenza: ["Astinenza", "giorni", 0, 60]
};
const CENTILI = [2.5, 5, 10, 25, 50, 75, 90, 95, 97.5];

const PMC = "https://pmc.ncbi.nlm.nih.gov/articles/";
const FONTI_SPERMIOGRAMMA = [
    ["oms", "World Health Organization. WHO laboratory manual for the examination and processing of human semen, sesta edizione. Ginevra, 2021. Pagine stampate.", "https://www.who.int/publications/i/item/9789240030787", true],
    ["srh", "EAU Guidelines on Sexual and Reproductive Health, aggiornamento marzo 2026, capitolo 11, infertilità maschile.", "https://uroweb.org/guidelines/sexual-and-reproductive-health", true],
    ["fertile", "Pozzi E, Belladelli F, Boeri L, et al. Contemporary Diagnostic Work-Up for Male Infertility: Emphasizing Comprehensive Baseline Assessment. World J Mens Health 2025;43(2):265. doi:10.5534/wjmh.240069.", PMC + "PMC11937355/", "passaggi"],
    ["seconda", "Boeri L, Pozzi E, Capogrosso P, et al. Infertile men with semen parameters above WHO reference limits at first assessment may deserve a second semen analysis: Challenging the guidelines in the real-life scenario. PLoS One 2023;18(1):e0280519. doi:10.1371/journal.pone.0280519.", PMC + "PMC9851544/", "passaggi"]
];

//Tra quali centili cade un valore, nella popolazione di uomini che hanno concepito entro un anno
function centile(k, x) {
    const v = PARAMETRI[k][5];
    if (!v || x == null) return null;
    const i = v.findIndex(y => x < y), n = q => String(CENTILI[q]).replace(".", ",") + "°";
    return i === 0 ? "sotto il 2,5°" : i < 0 ? "oltre il 97,5°" : `tra ${n(i - 1)} e ${n(i)}`;
}

const arrotonda = x => Math.round(x * 100) / 100;

//Ricava dai valori scritti quelli che mancano, senza sostituire quelli inseriti
function completa(d) {
    const r = Object.assign({}, d);
    r.totaleCalcolato = r.volume != null && r.conc != null ? arrotonda(r.volume * r.conc) : null;
    if (r.totale == null) r.totale = r.totaleCalcolato;
    if (r.motili == null && r.progressiva != null && r.nonprog != null && r.progressiva + r.nonprog <= 100) r.motili = arrotonda(r.progressiva + r.nonprog);
    if (r.motili == null && r.immobili != null) r.motili = arrotonda(100 - r.immobili);
    if (r.progressiva == null && r.motili != null && r.nonprog != null && r.motili >= r.nonprog) r.progressiva = arrotonda(r.motili - r.nonprog);
    if (r.immobili == null && r.motili != null) r.immobili = arrotonda(100 - r.motili);
    r.mobiliUtili = r.totale != null && r.progressiva != null ? arrotonda(r.totale * r.progressiva / 100) : null;
    return r;
}

//Valori che non possono stare insieme: [chiavi coinvolte, spiegazione]
function incoerenze(d) {
    const e = [], c = d.volume != null && d.conc != null ? d.volume * d.conc : null;
    if (c != null && d.totale != null && Math.abs(c - d.totale) > Math.max(1, 0.12 * Math.max(c, d.totale))) e.push([["volume", "conc", "totale"], "volume per concentrazione non dà il numero totale"]);
    if (d.progressiva != null && d.motili != null && d.progressiva > d.motili + 1) e.push([["progressiva", "motili"], "la motilità progressiva supera quella totale"]);
    else if (d.progressiva != null && d.motili != null && d.nonprog != null && Math.abs(d.progressiva + d.nonprog - d.motili) > 2) e.push([["progressiva", "nonprog", "motili"], "progressiva e non progressiva non danno la motilità totale"]);
    if (d.motili != null && d.immobili != null && Math.abs(d.motili + d.immobili - 100) > 2) e.push([["motili", "immobili"], "mobili e immobili non fanno 100"]);
    else if (d.motili == null && d.progressiva != null && d.nonprog != null && d.immobili != null && Math.abs(d.progressiva + d.nonprog + d.immobili - 100) > 2) e.push([["progressiva", "nonprog", "immobili"], "le motilità non fanno 100"]);
    if (d.vitalita != null && d.motili != null && d.motili > d.vitalita + 5) e.push([["vitalita", "motili"], "ci sono più spermatozoi mobili che vivi"]);
    if (d.conc === 0 && [d.progressiva, d.motili, d.forme].some(x => x > 0)) e.push([["conc"], "concentrazione zero, ma motilità o forma sono riportate"]);
    return e;
}

/* d: valori di PARAMETRI, più persa, febbre, confermato, testosterone, deferente, varicocele, sintomi, viscoso, agglutinati (veri o falsi) */
function valutaSeme(dati) {
    const d = completa(dati), sotto = k => d[k] != null && d[k] < PARAMETRI[k][4];
    const difetti = ["volume", "conc", "totale", "progressiva", "motili", "vitalita", "forme"].filter(sotto);
    const errori = incoerenze(dati), nomi = [];
    const zero = d.conc === 0 || (d.conc == null && d.totale === 0);
    if (zero) nomi.push("azoospermia");
    else {
        const o = sotto("conc") || sotto("totale"), a = sotto("progressiva") || sotto("motili"), t = sotto("forme"), p = [o && "oligo", a && "asteno", t && "terato"].filter(Boolean);
        if (p.length) nomi.push(p.join("-") + "zoospermia");
        if (sotto("vitalita") && a) nomi.push("necrozoospermia");
    }
    if (sotto("volume")) nomi.push("ipospermia");
    if (d.leucociti != null && d.leucociti >= 1) nomi.push("leucocitospermia");

    const campione = [d.persa && "persa", d.astinenza != null && (d.astinenza < 2 || d.astinenza > 7) && "astinenza", d.febbre && "febbre"].filter(Boolean);
    const esami = [];
    const c = zero ? 0 : d.conc;
    if (c != null && c < 10) esami.push("cariotipo");
    if (c != null && c < 5) esami.push(c <= 1 ? "y-obbligo" : "y");
    if (d.deferente) esami.push("cftr");
    if (c > 0 && c < 4) esami.push("congela");
    const alterato = zero || difetti.length > 0;
    const mancano = [d.conc == null && d.totale == null && "conc", d.volume == null && "volume", d.progressiva == null && d.motili == null && "progressiva", d.forme == null && "forme"].filter(Boolean);
    const quadro = d.testosterone ? "testosterone" : errori.length ? "incoerente" : zero ? (d.confermato ? "azoospermia" : "azoospermia-prima")
        : alterato ? (d.confermato ? "confermato" : "ripeti") : mancano.length === 4 ? "manca" : mancano.length ? "parziale" : "normale";
    //Volume scarso e pH acido insieme: manca la parte delle vescicole seminali
    const ostruzione = d.volume != null && d.ph != null && d.volume < 1.4 && d.ph < 7.2;
    return { quadro, d, difetti, nomi, errori, campione, esami, mancano, ostruzione, zero, grave: c != null && c < 5 };
}

/* ---------- 2. Dal testo ai valori ---------- */

//Una riga appartiene alla prima voce che corrisponde: l'ordine conta
const VOCI_REFERTO = [
    ["leucociti", /LEUCOC|LEUKOC|LEUC\.|WBC/],
    [null, /ERITROC|EMAZIE|GERMINALI|CELLULE ROT|ROUND CELL|AGGLUTIN|MAR.?TEST|FRUTTOS|ZINCO|TERATOZOOSP\w* INDEX|\bTZI\b|ANOMAL|ATIPIC|ANORMAL|AMORF|DIFETT|TESTA|COLLO|CODA|TEMPERATUR/],
    ["astinenza", /ASTINEN|ABSTINEN/],
    ["vitalita", /VITALIT|SPERMATOZOI VIV|FORME VIV|VITALITY/],
    ["forme", /FORM[EA]\s+(NORMAL|TIPIC)|MORFOLOGI\w*\s+(NORMAL|TIPIC)|NORMAL\s+(FORM|MORPH)|NORMOCONFORM|SPERMATOZOI\s+(NORMAL|TIPIC)|MORFOLOGIA|MORPHOLOGY/],
    ["nonprog", /NON\s?-?\s?PROGR|NON\s?-?\s?RETTIL|DISCINET|IN SITU|^\W*NP(?![A-Z])/],
    ["immobili", /IMMOBIL|IMMOTIL|\(IM\)|^\W*IM(?![A-Z])/],
    ["motili", /(MOTIL|MOBIL)\w*\s+(TOT|GLOBAL)|TOTAL\s+MOTIL|PR\s?\+\s?NP|A\s?\+\s?B\s?\+\s?C/],
    ["rapida", /RAPID|(?<!NON )PROGRESS\w*\s*\(?A\)/],
    ["lenta", /(?<![A-Z])LENT|SLOW/],
    ["progressiva", /PROGRESS|RETTILIN|A\s?\+\s?B(?!\s?\+)|^\W*PR(?![A-Z])/],
    ["totale", /(SPERM|NEMASP|NUMERO|CONTA|CONCENTR)\w*.*?(TOTAL|EIACUL)|TOTAL\w*\s+(SPERM|NUMBER|DI SPERM)/],
    ["conc", /CONCENTR|(SPERM|NEMASP|NUMERO)\w*.*?\/\s?M[L1I]|SPERM COUNT|SPERMATOZOI\s*:?\s*ASSENT|AZOOSPERM/],
    ["volume", /VOLUME/],
    ["ph", /(?<![A-Z])PH(?![A-Z])/]
];

const MOTIVI_SEME = {
    carattere: "Un carattere si leggeva male.", virgola: "La virgola non si vedeva: l'ho messa io.", unita: "Numero scritto per intero: l'ho convertito in milioni.",
    discorde: "Due letture della foto hanno dato risultati diversi.", unica: "L'ho trovato in una sola lettura su due.", sbiadito: "Il numero è poco leggibile.",
    minore: "Sul foglio c'è «meno di»: controlla che non sia il valore di riferimento.", parola: "Sul foglio c'è una parola, non un numero.", righe: "Compare su più righe con valori diversi: ho preso il primo.",
    somma: "Somma di progressiva rapida e lenta.", conti: "Non torna con gli altri numeri.", critico: "Valore che cambia tutto: controllalo due volte."
};

const pulisciSeme = s => s.toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/⁶/g, "6").replace(/[≥]/g, ">").replace(/[≤]/g, "<").replace(/[–—−]/g, "-").replace(/×/g, "X")
    .replace(/[X*]\s?1[0O]\s?[\^*°'"E]*\s?[6G%°]?(?=\s|\/|\)|M|$)/g, " ").replace(/\s1[0O]\s?\^?\s?6(?=\s?\/|\s?ML|\s*$)/g, " ");

//Numero del risultato in quel che segue l'etichetta: salta parentesi, orari, intervalli e limiti ("> 16")
function numeroSeme(testo, k) {
    let s = testo.replace(/[([{][^)\]}]*[)\]}]/g, " ").replace(/\d+\s?(H|ORA|ORE|MIN|MINUTI)(?![A-Z])/g, " ").replace(/(?<![A-Z\d])(1[0O]\s?\^\s?6)/g, " ");
    let dubbio = false;
    s = s.replace(/(?<=\d[.,]?)[OQ](?![A-Z])|(?<![A-Z])[OQ](?=[.,]\d)/g, () => { dubbio = "carattere"; return "0"; }).replace(/(?<=\d[.,]?)[IL|](?![A-Z])|(?<![A-Z\d])[IL|](?=[.,]?\d)/g, () => { dubbio = "carattere"; return "1"; });
    const intervallo = /\d+([.,]\d+)?\s?-\s?\d+([.,]\d+)?/g, limite = /[<>]\s?=?\s?\d+([.,]\d+)*/g;
    let pulita = s.replace(intervallo, " ");
    const soloLimiti = !/\d/.test(pulita.replace(limite, " "));
    if (soloLimiti) {
        //"< 1" può essere il risultato solo per leucociti e concentrazione
        const m = ["leucociti", "conc"].includes(k) && pulita.match(/<\s?=?\s?(\d+([.,]\d+)?)/);
        return m ? { x: Number(m[1].replace(",", ".")), grezzo: m[1], dubbio: "minore", minore: true } : null;
    }
    pulita = pulita.replace(limite, " ");
    const m = pulita.match(/\d{1,3}(?:[.']\d{3}){1,3}(?!\d)|\d{1,9}(?:\s?[.,]\s?\d{1,2}(?!\d))?/);
    if (!m) return null;
    if (/^\d{1,3}([.']\d{3})+$/.test(m[0]) || /^\d{5,}$/.test(m[0])) return { x: Number(m[0].replace(/\D/g, "")), grezzo: m[0], dubbio, intero: true };
    return { x: Number(m[0].replace(/\s/g, "").replace(",", ".")), grezzo: m[0], dubbio };
}

function interpretaSeme(k, n) {
    let { x, dubbio } = n;
    const p = PARAMETRI[k] || PARAMETRI.progressiva, decimali = /[.,]/.test(n.grezzo);
    if (n.intero && ["conc", "totale", "leucociti"].includes(k)) { x = arrotonda(x / 1e6); dubbio = "unita"; }
    if (k === "volume" && !decimali && x > 12) { x /= 10; dubbio = "virgola"; }
    if (k === "ph" && !decimali && x >= 50) { x /= x >= 500 ? 100 : 10; dubbio = "virgola"; }
    if (x < p[2] || x > p[3]) return null;
    //"meno di 1" diventa un valore appena sotto, che resta dalla stessa parte del limite
    if (n.minore) x = arrotonda(x * 0.9);
    return { valore: arrotonda(x), dubbio };
}

function leggiSpermiogramma(righe) {
    const valori = {}, testo = righe.map(pulisciSeme);
    testo.forEach((s, i) => {
        const voce = VOCI_REFERTO.find(v => v[1].test(s));
        if (!voce || !voce[0]) return;
        const k = voce[0], m = s.match(voce[1]);
        let coda = s.slice(m.index + m[0].length), riga = i, letto = null, v = null;
        //"Spermatozoi 45 milioni/ml": il numero sta dentro l'etichetta
        const resto = x => x.replace(/[([{][^)\]}]*[)\]}]/g, " ");
        if (/\d/.test(resto(m[0])) && !numeroSeme(coda, k)) coda = resto(m[0]);
        if (["conc", "totale", "leucociti"].includes(k) && /ASSENT|NESSUN|AZOOSPERM/.test(s) && !/\d/.test(resto(coda))) v = { valore: 0, dubbio: "parola" };
        else {
            letto = numeroSeme(coda, k);
            if (!letto && !/\d/.test(resto(coda)) && /^[\s\W]*\d/.test(testo[i + 1] || "")) { letto = numeroSeme(testo[i + 1], k); riga = i + 1; }
            v = letto && interpretaSeme(k, letto);
        }
        if (!v) return;
        if (valori[k]) { if (valori[k].valore !== v.valore && !valori[k].dubbio) valori[k].dubbio = "righe"; return; }
        valori[k] = Object.assign(v, { riga, grezzo: letto ? letto.grezzo : "" });
    });
    const { rapida, lenta } = valori;
    if (!valori.progressiva && rapida && lenta) valori.progressiva = { valore: arrotonda(rapida.valore + lenta.valore), dubbio: "somma", riga: rapida.riga, grezzo: "" };
    delete valori.rapida; delete valori.lenta;
    return { valori };
}

function unisciSeme(a, b) {
    const valori = {};
    for (const k in PARAMETRI) {
        const x = a.valori[k], y = b.valori[k];
        if (!x && !y) continue;
        if (x && y && x.valore === y.valore) valori[k] = Object.assign({}, x, { dubbio: x.dubbio && y.dubbio && x.dubbio });
        else valori[k] = Object.assign({}, x || y, { dubbio: x && y ? "discorde" : (x || y).dubbio || "unica", altro: x && y ? y.valore : undefined });
    }
    return { valori };
}

function controllaSeme(r) {
    const d = {};
    for (const k in r.valori) d[k] = r.valori[k].valore;
    //Se due letture sono in disaccordo e solo una fa tornare i conti, si propone quella: resta da confermare
    for (const k in r.valori) if (r.valori[k].altro !== undefined && incoerenze(d).some(e => e[0].includes(k)) && !incoerenze(Object.assign({}, d, { [k]: r.valori[k].altro })).some(e => e[0].includes(k))) d[k] = r.valori[k].valore = r.valori[k].altro;
    incoerenze(d).forEach(e => e[0].forEach(k => { if (r.valori[k]) r.valori[k].dubbio = r.valori[k].dubbio || "conti"; }));
    const critici = { conc: x => x < 10, totale: x => x < 10, volume: x => x < 1, ph: x => x < 7.2, leucociti: x => x >= 1 };
    for (const k in critici) if (r.valori[k] && !r.valori[k].dubbio && critici[k](r.valori[k].valore)) r.valori[k].dubbio = "critico";
    return r;
}

/* ---------- 3. Lettura della foto ---------- */

async function leggiTelaSeme(worker, tela) {
    const righe = await righeDaTela(worker, tela), r = leggiSpermiogramma(righe.map(l => l.text)), cifre = x => x.replace(/\D/g, "");
    for (const k in r.valori) {
        const v = r.valori[k], riga = righe[v.riga];
        v.riquadro = riga.bbox;
        const parola = v.grezzo && riga.parole.find(p => cifre(p.text) === cifre(v.grezzo));
        if (!v.dubbio && (!parola || parola.confidence < 70)) v.dubbio = "sbiadito";
    }
    return r;
}

async function leggiFotoSeme(file, avanzamento) {
    const url = URL.createObjectURL(file);
    try {
        const img = new Image();
        img.src = url;
        await img.decode();
        const worker = await caricaLettore(m => { if (m.status === "recognizing text") avanzamento(m.progress); });
        await worker.setParameters({ tessedit_pageseg_mode: "6", preserve_interword_spaces: "1" });
        const quanti = r => Object.keys(r.valori).length;
        let tela = null, prima = null;
        const tenta = async (quarti, isola) => {
            const intera = inTela(img, quarti), t = spiana(spiana(raddrizza(isola ? isolaFoglio(intera) : intera))), r = await leggiTelaSeme(worker, togliLinee(prepara(t, false)));
            if (!prima || quanti(r) > quanti(prima)) { prima = r; tela = t; }
        };
        for (const quarti of [0, 1, 3, 2]) {
            await tenta(quarti, true);
            if (quanti(prima) >= 1 && quanti(prima) < 4) await tenta(quarti, false);
            if (quanti(prima) >= 3) break;
        }
        let r = unisciSeme(prima, await leggiTelaSeme(worker, togliLinee(prepara(tela, true))));
        if (["volume", "conc", "progressiva", "forme"].some(k => !r.valori[k])) {
            await worker.setParameters({ tessedit_pageseg_mode: "11" });
            const altra = await leggiTelaSeme(worker, togliLinee(prepara(tela, false)));
            for (const k in altra.valori) if (!r.valori[k]) r.valori[k] = Object.assign(altra.valori[k], { dubbio: altra.valori[k].dubbio || "unica" });
        }
        return Object.assign(controllaSeme(r), { tela });
    } finally { URL.revokeObjectURL(url); }
}

/* ---------- 4. Interfaccia ---------- */

if (typeof document !== "undefined") {
    const $ = id => document.getElementById(id), rif = creaRif(FONTI_SPERMIOGRAMMA), it = x => String(arrotonda(x)).replace(".", ",");
    const SPUNTE = ["persa", "febbre", "confermato", "testosterone", "deferente", "varicocele", "sintomi", "viscoso", "agglutinati"];
    const nomeMin = k => PARAMETRI[k][0] === "pH" ? "pH" : PARAMETRI[k][0].toLowerCase(), maiuscola = x => x.charAt(0).toUpperCase() + x.slice(1);
    const stato = (testo, errore) => { $("foto-stato").textContent = testo; $("foto-stato").classList.toggle("errore", !!errore); };
    const chiudi = () => { $("verifica").hidden = true; $("verifica").innerHTML = ""; };

    //Che cosa significa un valore basso: una frase sola
    const SIGNIFICATO = {
        volume: `Prima causa: campione incompleto. Poi eiaculazione retrograda, ostruzione, vescicole seminali assenti.${rif("oms:10/15", "srh:133/154")}`,
        ph: `Conta solo se è basso: manca il liquido alcalino delle vescicole seminali.${rif("oms:17")}`,
        conc: `Dipende anche da quanto liquido c'è: guarda insieme il numero totale.${rif("oms:10")}`,
        totale: `È il numero che descrive meglio quanto produce il testicolo.${rif("oms:10", "srh:129")}`,
        progressiva: `Quelli che avanzano davvero: è legata ai tassi di gravidanza.${rif("oms:23")}`,
        motili: `Progressivi più non progressivi. Cala se il campione aspetta più di 60 minuti.${rif("oms:15")}`,
        vitalita: `Distingue gli immobili morti dagli immobili vivi. Serve se i mobili sono meno del 40%.${rif("oms:26")}`,
        forme: `Anche tra chi concepisce metà degli uomini ne ha il 14% o meno.${rif("oms:213")}`
    };

    const leggi = () => {
        const d = {}, sbagliati = [];
        for (const k in PARAMETRI) {
            const e = $(k), x = numero(e.value.replace(/^\s*<\s*/, "")), p = PARAMETRI[k], male = x != null && (isNaN(x) || x < p[2] || x > p[3]);
            $(k + "-stato").textContent = male ? `Da ${it(p[2])} a ${it(p[3])}` : "";
            e.setAttribute("aria-invalid", male);
            if (male) sbagliati.push(k); else if (x != null) d[k] = /^\s*</.test(e.value) ? x * 0.9 : x;
        }
        SPUNTE.forEach(k => { d[k] = $(k).checked; });
        return { d, sbagliati };
    };

    const collegamento = d => "andrologia.html#fertilita" + ["volume", "conc", "motili", "progressiva", "forme"].filter(k => d[k] != null).map(k => `&${k}=${d[k]}`).join("") + (d.varicocele ? "&varicocele=1" : "") + (d.deferente ? "&deferente=1" : "") + (d.testosterone ? "&prende-t=1" : "");

    function aggiorna() {
        const { d: dati, sbagliati } = leggi(), r = valutaSeme(dati), d = r.d, nome = maiuscola(r.nomi.join(", ") || "nei limiti");
        const RIPETERE = `<b>Quando</b>: dopo circa 3 mesi, il tempo di un nuovo ciclo di spermatozoi.${rif("seconda")} Prima se il campione era incompleto o raccolto male.`;
        const RACCOLTA = `<b>Come</b>: astinenza di 2–7 giorni, tutto l'eiaculato, analisi entro 60 minuti.${rif("oms:15/212")}`;
        const VOCI = { cariotipo: `<b>Cariotipo</b>: sotto 10 milioni/ml.${rif("srh:132")}`, y: `<b>Microdelezioni del cromosoma Y</b>: da proporre sotto 5 milioni/ml.${rif("srh:134")}`, "y-obbligo": `<b>Microdelezioni del cromosoma Y</b>: obbligatorie fino a 1 milione/ml.${rif("srh:134")}`, cftr: `<b>Gene CFTR</b>, anche alla partner, ed <b>ecografia renale</b>.${rif("srh:133/134")}`, congela: `<b>Congela il seme</b>: sotto 4 milioni/ml può non essercene più in seguito.${rif("fertile")}` };
        const COMPLETO = [`<b>Visita</b>: testicoli, deferenti, varicocele, masse.${rif("srh:129")}`, `<b>FSH e testosterone al mattino.</b> Se sono alterati, aggiungi LH e prolattina.`, `<b>Ecografia scrotale</b>: tra gli uomini infertili il tumore del testicolo è circa il doppio più frequente.${rif("srh:135")}`];
        const inCampione = r.campione.length ? "Il campione era poco affidabile. " : "";
        const difettiTesto = r.difetti.map(nomeMin).join(", ");
        const Q = {
            testosterone: ["rosso", "Sospendi testosterone o anabolizzanti", "Bloccano la produzione di spermatozoi: finché li prende, questo esame non dice com'è il testicolo. Sospensione guidata con l'endocrinologo."],
            incoerente: ["", "I numeri non tornano", maiuscola(r.errori.map(e => e[1]).join("; ")) + ". Ricontrolla il referto prima di concludere."],
            manca: ["", "Inserisci lo spermiogramma", "Fotografa il referto o scrivi almeno volume, concentrazione, motilità progressiva e forme normali."],
            parziale: ["", "Nei limiti, ma mancano dati", "Per concludere servono anche: " + r.mancano.map(nomeMin).join(", ") + "."],
            "azoospermia-prima": ["viola", "Azoospermia: prima conferma", inCampione + "Nessuno spermatozoo visto. Serve un secondo campione, centrifugato: a volte ce ne sono pochissimi."],
            azoospermia: ["viola", "Azoospermia confermata", r.ostruzione ? "Volume scarso e pH acido fanno pensare a un'ostruzione o a deferenti assenti." : "Ora va capito se è ostruttiva o no: servono visita, FSH e volume dei testicoli."],
            ripeti: ["viola", nome + ": ripeti l'esame", inCampione + "Un solo spermiogramma alterato non basta: i valori cambiano molto da una volta all'altra." + (r.grave ? " Con numeri così bassi non aspettare per ormoni e congelamento." : "")],
            confermato: ["viola", nome, "Alterazione confermata: va cercata la causa. Non vuol dire sterile."],
            normale: ["blu", "Spermiogramma nei limiti", "Basta un esame. Non dimostra la fertilità e non esclude un problema maschile."]
        }[r.quadro];
        $("decisione").className = "decisione " + Q[0];
        $("decisione").innerHTML = sbagliati.length ? "<h2>Controlla i valori segnati</h2><p>Un numero è fuori da quello che è possibile.</p>" : `<h2>${Q[1]}</h2><p>${Q[2]}</p>`;
        if (sbagliati.length) $("decisione").className = "decisione";

        const avvisi = [
            d.persa && `<b>Campione incompleto</b>: la perdita più grave è quella della prima parte, la più ricca di spermatozoi.${rif("oms:10")}`,
            r.campione.includes("astinenza") && `<b>Astinenza fuori da 2–7 giorni</b>: i limiti OMS valgono solo lì. ${d.astinenza < 2 ? "Troppo breve abbassa volume e numero." : "Troppo lunga alza il numero, ma può peggiorare la motilità."}${rif("oms:212")}`,
            d.febbre && `<b>Febbre negli ultimi 3 mesi</b>: può abbassare tutti i valori per settimane.${rif("oms:10")}`,
            r.ostruzione && !r.zero && `<b>Volume scarso e pH acido</b>: pensa a un'ostruzione dei dotti eiaculatori o a vescicole assenti.${rif("srh:135")}`,
            d.conc != null && d.conc < 16 && !r.zero && d.totale >= 39 && `<b>Concentrazione bassa ma numero totale normale</b>: il seme è diluito in molto liquido. Conta di più il numero totale.${rif("oms:10", "srh:129")}`,
            d.conc >= 16 && d.totale < 39 && `<b>Concentrazione normale ma numero totale basso</b>: il problema è il volume.${rif("oms:10")}`,
            d.motili != null && d.motili < 40 && d.vitalita == null && !r.zero && `<b>Manca la vitalità</b>: con meno del 40% di mobili serve, per sapere se gli immobili sono vivi o morti.${rif("oms:26", "srh:129")}`
        ].filter(Boolean);
        $("avvisi").innerHTML = avvisi.map(x => `<li>${x}</li>`).join("");

        const sezioni = [], sez = (t, v) => { v = v.filter(Boolean); if (v.length) sezioni.push(`<section><h2>${t}</h2>${elenco(v)}</section>`); };
        if (["azoospermia-prima", "ripeti"].includes(r.quadro)) sez("Cosa fare adesso", [
            r.zero && `<b>Chiedi la centrifugazione</b>: 3.000 g per 15 minuti e ricerca nel sedimento.${rif("srh:130")}`, RIPETERE, RACCOLTA,
            r.zero && d.volume != null && d.volume < 1.4 && `<b>Cerca spermatozoi nelle urine</b> dopo l'eiaculazione.${rif("srh:154")}`,
            r.esami.includes("congela") && VOCI.congela, r.grave && "<b>FSH e testosterone subito</b>: non serve aspettare il secondo esame.", `<b>Visita già ora</b>: se senti una massa, ecografia subito.`]);
        if (["azoospermia", "confermato"].includes(r.quadro)) sez("Cosa fare adesso", [...COMPLETO, ...r.esami.map(x => VOCI[x]),
            r.zero && d.volume != null && d.volume < 1.4 && `<b>Cerca spermatozoi nelle urine</b> dopo l'eiaculazione.${rif("srh:154")}`,
            r.ostruzione && `<b>Palpa i deferenti</b>: la loro assenza sfugge spesso.${rif("srh:133")} <b>Ecografia transrettale</b> se sospetti un'ostruzione.${rif("srh:135")}`,
            d.varicocele && !r.zero && `<b>Varicocele palpabile con seme alterato</b>: valuta la correzione.${rif("srh:147")}`]);
        if (r.quadro === "normale") sez("Cosa fare adesso", ["<b>Se la coppia non concepisce</b>, visita comunque lui e studia lei.", `<b>Un secondo esame</b> ha senso se i testicoli sono piccoli o l'FSH è alto: in uno studio il secondo era alterato più spesso.${rif("seconda")}`]);
        if (r.quadro === "testosterone") sez("Cosa fare adesso", ["<b>Endocrinologo</b> per la sospensione.", "<b>Spermiogramma ogni 3 mesi</b> dopo la sospensione.", "<b>Mai testosterone</b> se vuole figli."]);
        if (d.leucociti >= 1 || d.sintomi || d.agglutinati || d.viscoso) sez("Leucociti, infezione, agglutinati", [
            d.leucociti >= 1 && `<b>Leucociti da 1 milione/ml in su</b>: segno di infiammazione, non per forza di infezione. Conferma con la perossidasi.${rif("srh:148")}`,
            (d.leucociti >= 1 || d.sintomi) && `<b>Con sintomi o germi trovati</b>: urinocoltura, clamidia e micoplasmi. Cura l'infezione e manda la partner a controllo.${rif("srh:148/149")}`,
            d.leucociti >= 1 && !d.sintomi && `<b>Senza sintomi né germi, niente antibiotico</b>: non aumenta i concepimenti.${rif("srh:148")}`,
            d.agglutinati && `<b>Agglutinati di spermatozoi mobili</b>: possono indicare anticorpi. Si cercano con il MAR test, ma non esiste un limite certo.${rif("oms:22", "srh:130")}`,
            d.viscoso && `<b>Viscosità aumentata</b> (filo oltre 2 cm): può accompagnare un'infiammazione e disturbare la conta.${rif("oms:17/116")}`]);
        if (r.nomi.includes("necrozoospermia")) sez("Vitalità bassa", [`<b>Tanti immobili e morti</b>: pensa a un problema dell'epididimo o a un'infezione.${rif("oms:26")}`]);
        else if (d.motili != null && d.motili < 40 && d.vitalita >= 54) sez("Immobili ma vivi", [`<b>Molti vivi che non si muovono</b>: può essere un difetto della coda.${rif("oms:26")} Invia al centro di procreazione assistita.`]);
        if (["azoospermia", "azoospermia-prima", "ripeti", "confermato", "normale"].includes(r.quadro)) sezioni.push(`<section><h2>Continua lo studio</h2><p><a href="${collegamento(d)}">Apri il percorso infertilità</a> con questi valori già inseriti: genetica, varicocele, tipo di azoospermia, coppia.</p></section>`);
        $("corpo").innerHTML = sbagliati.length ? "" : sezioni.join("");

        const righe = ["volume", "ph", "conc", "totale", "progressiva", "motili", "vitalita", "forme"].filter(k => d[k] != null && !(r.zero && ["progressiva", "motili", "vitalita", "forme"].includes(k)));
        $("valori").innerHTML = righe.map(k => { const p = PARAMETRI[k], basso = d[k] < p[4], c = centile(k, d[k]), calc = dati[k] == null; return `<tr class="${basso ? "qui" : ""}"><td><b>${p[0]}</b>${calc ? "<br><small>calcolato</small>" : ""}</td><td><b>${it(d[k])}</b> ${p[1]}${basso ? "<br>basso" : ""}</td><td>${it(p[4])}</td><td>${c || "–"}</td><td>${SIGNIFICATO[k]}</td></tr>`; }).join("") || "<tr><td colspan=\"5\">Ancora nessun valore.</td></tr>";
        $("mobili").innerHTML = d.mobiliUtili != null && !r.zero ? `<b>Spermatozoi progressivi totali: ${it(d.mobiliUtili)} milioni</b> per eiaculato. L'OMS lo considera un numero utile, senza dare un limite.${rif("oms:23")}` : "";
    }

    function mostra(r, righe) {
        const trovati = Object.keys(PARAMETRI).filter(k => r.valori[k]), mancano = ["volume", "ph", "conc", "progressiva", "motili", "forme"].filter(k => !r.valori[k]);
        if (!trovati.length) { chiudi(); return stato(r.tela ? "Non sono riuscito a leggere nessun valore. Riprova più da vicino, con il foglio piatto e senza ombre, oppure scrivi i numeri a mano." : "In questo testo non trovo valori di spermiogramma.", true); }
        stato("");
        const box = $("verifica");
        box.innerHTML = `<h2 tabindex="-1">Controlla i valori letti</h2><p>Confronta ogni numero con il referto, anche quelli non evidenziati.</p><div class="letti"></div>${mancano.length ? `<p><b>Non trovati:</b> ${mancano.map(nomeMin).join(", ")}. Se ci sono sul referto, aggiungili a mano dopo.</p>` : ""}<p id="restano" role="status"></p><div class="azioni"><button type="button" class="primario" id="usa">Usa questi valori</button><button type="button" id="annulla">Annulla</button></div>`;
        const lista = box.querySelector(".letti");
        const conta = () => { const q = lista.querySelectorAll(".dubbio").length; $("usa").disabled = q > 0; $("restano").textContent = q ? (q === 1 ? "Resta un valore" : `Restano ${q} valori`) + " da confermare." : "Tutti i valori incerti sono confermati."; };
        trovati.forEach(k => {
            const v = r.valori[k], div = document.createElement("div");
            div.className = "letto largo" + (v.dubbio ? " dubbio" : "");
            div.innerHTML = `<label for="l-${k}">${PARAMETRI[k][0]}<br><small>${PARAMETRI[k][1]}</small></label><input id="l-${k}" data-k="${k}" type="text" inputmode="decimal" autocomplete="off" value="${it(v.valore)}">`;
            if (r.tela) div.append(ritaglio(r.tela, v.riquadro)); else { const c = document.createElement("code"); c.textContent = righe[v.riga]; div.append(c); }
            if (v.dubbio) {
                const c = document.createElement("div"), input = div.querySelector("input");
                c.className = "conferma";
                c.innerHTML = `<span><b>Da confermare.</b> ${MOTIVI_SEME[v.dubbio]}</span><button type="button" class="giusto">È giusto</button><button type="button" class="togli">Togli</button>`;
                div.append(c);
                const conferma = () => { if (!div.classList.contains("dubbio")) return; div.classList.replace("dubbio", "confermato"); c.innerHTML = "<span>Confermato</span>"; conta(); };
                c.querySelector(".giusto").addEventListener("click", conferma);
                c.querySelector(".togli").addEventListener("click", () => { div.remove(); conta(); });
                input.addEventListener("change", () => { const x = numero(input.value); if (x != null && x >= PARAMETRI[k][2] && x <= PARAMETRI[k][3]) conferma(); });
            }
            lista.append(div);
        });
        conta();
        box.hidden = false;
        $("annulla").addEventListener("click", chiudi);
        $("usa").addEventListener("click", () => {
            //Un referto nuovo sostituisce i numeri del precedente
            Object.keys(PARAMETRI).forEach(k => { $(k).value = ""; });
            lista.querySelectorAll("input").forEach(i => { $(i.dataset.k).value = i.value.trim(); });
            chiudi(); $("incolla").value = ""; aggiorna();
            $("decisione").scrollIntoView({ block: "start" });
        });
        box.querySelector("h2").focus({ preventScroll: true });
        box.scrollIntoView({ block: "start" });
    }

    $("foto").addEventListener("change", async e => {
        const file = e.target.files[0];
        e.target.value = "";
        if (!file) return;
        chiudi();
        $("foto").disabled = true;
        stato("Preparo il lettore. La prima volta scarica circa 7 MB.");
        try { mostra(await leggiFotoSeme(file, p => stato(`Leggo la foto… ${Math.round(p * 100)}%`))); }
        catch (err) { console.error(err); stato(err && err.name === "EncodingError" ? "Non riesco ad aprire questa immagine. Prova con una foto JPG o PNG." : "La lettura della foto non è partita. Controlla la connessione, oppure scrivi i numeri a mano.", true); }
        $("foto").disabled = false;
    });
    $("leggi-testo").addEventListener("click", () => { const righe = $("incolla").value.split(/\r?\n/).filter(x => x.trim()); if (!righe.length) return stato("Incolla prima il testo del referto.", true); mostra(controllaSeme(leggiSpermiogramma(righe)), righe); });
    $("fonti").innerHTML = elencoFonti(FONTI_SPERMIOGRAMMA);
    $("centili").innerHTML = ["volume", "conc", "totale", "motili", "progressiva", "vitalita", "forme"].map(k => `<tr><td>${PARAMETRI[k][0]}${PARAMETRI[k][1] ? ", " + PARAMETRI[k][1] : ""}</td>${[1, 3, 4, 5, 7].map(i => `<td>${it(PARAMETRI[k][5][i])}</td>`).join("")}</tr>`).join("");
    riempiRif(rif);
    document.querySelector("form").addEventListener("input", aggiorna);
    document.querySelector("form").addEventListener("submit", e => e.preventDefault());
    $("svuota").addEventListener("click", () => { document.querySelector("form").reset(); chiudi(); stato(""); aggiorna(); scrollTo(0, 0); });
    $("stampa").addEventListener("click", () => print());
    aggiorna();
}

if (typeof module !== "undefined") module.exports = { PARAMETRI, FONTI_SPERMIOGRAMMA, centile, completa, incoerenze, valutaSeme, leggiSpermiogramma, unisciSeme, controllaSeme, numeroSeme };
