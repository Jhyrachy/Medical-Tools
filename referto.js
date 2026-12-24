/* Fotografia di un referto, uguale per tutti gli strumenti che ne usano uno.
   Parte 1: cosa cercare. Parte 2: dalle righe ai valori. Parte 3: quali valori servono a ogni pagina. Parte 4: foto (lettore.js) e conferma.
   Principio: niente entra nel modulo senza essere mostrato accanto al referto; ciò che è incerto o dedotto dalle parole va confermato. */

/* ---------- 1. Vocabolario ---------- */

//Maiuscole senza accenti, con la stessa lunghezza dell'originale
const pulisci = s => s.toUpperCase().replace(/[ÀÁ]/g, "A").replace(/[ÈÉ]/g, "E").replace(/[ÌÍ]/g, "I").replace(/[ÒÓ]/g, "O").replace(/[ÙÚ]/g, "U").replace(/[’`´]/g, "'").replace(/[µμ]/g, "U").replace(/₂/g, "2");

//Esami con un numero. unita: [come è scritta, moltiplicatore, è quella del modulo?]
const ESAMI = {
    psa: { nome: "PSA", unita: "ng/ml", limiti: [0.001, 20000], parole: /\bP\.? ?S\.? ?A(?:\b|TOT)|ANTIGENE PROSTATICO/, no: /LIBERO|FREE|RAPPORTO|RATIO|DENSIT|\bF ?- ?PSA|%|PSMA/ },
    creatinina: { nome: "Creatinina", unita: "mg/dl", limiti: [0.2, 25], parole: /CREATININ[AE]/, no: /URIN|CLEARANCE|RAPPORTO|ALBUMIN/, scritte: [[/U ?MOL ?\/ ?L|MICROMOL/, 1 / 88.42], [/MG ?\/ ?D/, 1]], sospetto: x => x > 25 ? 1 / 88.42 : 0 },
    testosterone: { nome: "Testosterone totale", unita: "ng/ml", limiti: [0.02, 20], parole: /TESTOSTERONE/, no: /LIBERO|FREE|BIODISP|DIIDRO|URIN/, scritte: [[/NMOL/, 1 / 3.467], [/NG ?\/ ?DL/, 0.01], [/NG ?\/ ?ML|U?G ?\/ ?L/, 1]], serveUnita: true },
    libero: { nome: "Testosterone libero", unita: "pmol/l", limiti: [5, 2000], parole: /TESTOSTERONE LIBERO|FREE TESTOSTERONE|TESTOSTERONE FREE/, no: /%/, scritte: [[/PMOL/, 1], [/PG ?\/ ?ML/, 3.467], [/NG ?\/ ?DL/, 34.67]], serveUnita: true },
    ematocrito: { nome: "Ematocrito", unita: "%", limiti: [10, 75], parole: /EMATOCRITO|\bHCT\b|\bHT\b/ },
    fsh: { nome: "FSH", unita: "UI/l", limiti: [0.05, 200], parole: /\bF\.?S\.?H\b|FOLLICOLO/ },
    lh: { nome: "LH", unita: "UI/l", limiti: [0.05, 200], parole: /\bL\.?H\b|LUTEINIZZANTE/, no: /LDH|LHRH/ },
    prolattina: { nome: "Prolattina", unita: "", limiti: [0.1, 20000], parole: /PROLATTINA|\bPRL\b/ },
    afp: { nome: "AFP", unita: "ng/ml", limiti: [0, 1e7], parole: /\bA\.?F\.?P\b|ALFA ?-? ?(1 ?-? ?)?FETO ?-? ?PROTEINA/ },
    hcg: { nome: "hCG", unita: "UI/l", limiti: [0, 1e8], parole: /\bB?-? ?H\.?C\.?G\b|GONADOTROPINA CORIONICA/ },
    ldh: { nome: "LDH", unita: "U/l", limiti: [20, 1e5], parole: /\bL\.?D\.?H\b|LATTICO ?-? ?DEIDROGENASI|LATTATO DEIDROGENASI/ },
    emoglobina: { nome: "Emoglobina", unita: "", limiti: [2, 250], parole: /EMOGLOBINA|\bHGB?\b|\bHB\b/, no: /GLICATA|A1C|MEDIA|CORPUSCOLARE|MCH/ },
    calcio: { nome: "Calcio", unita: "", limiti: [0.5, 20], parole: /\bCALCIO\b|\bCALCEMIA\b/, no: /IONIZZATO|IONICO|URIN/ },
    neutrofili: { nome: "Neutrofili", unita: "", limiti: [0, 100000], parole: /NEUTROFILI/, no: /%/ },
    piastrine: { nome: "Piastrine", unita: "", limiti: [1, 3000000], parole: /PIASTRINE|\bPLT\b/, no: /MEDIO|VOLUME/ },
    inr: { nome: "INR", unita: "", limiti: [0.5, 20], parole: /[IL1|][.,]? ?N[.,]? ?R\b/, critico: true },
    ph: { nome: "pH", unita: "", limiti: [6.3, 7.8], parole: /\bPH\b/, no: /URIN/, critico: true },
    po2: { nome: "pO₂", unita: "mmHg", limiti: [1, 300], parole: /\bP ?[O0] ?2\b/, critico: true },
    pco2: { nome: "pCO₂", unita: "mmHg", limiti: [5, 250], parole: /\bP ?C[O0] ?2\b/, critico: true },
    peso: { nome: "Peso", unita: "kg", limiti: [30, 250], parole: /\bPESO( CORPOREO)?\b/, no: /SPECIFICO/ },
    eta: { nome: "Età", unita: "anni", limiti: [1, 110], parole: /\bETA\b|\bANNI\b/ },
    doac: { nome: "Livello del DOAC", unita: "ng/ml", limiti: [0, 1000], parole: /APIXABAN|RIVAROXABAN|EDOXABAN|DABIGATRAN|ANTI ?-? ?XA|FATTORE XA/, critico: true }
};

//Perché un valore va confermato
const MOTIVI = {
    discorde: "Due letture della foto hanno dato risultati diversi.", unica: "L'ho trovato in una sola lettura su due.", sbiadito: "Il numero è poco leggibile.",
    carattere: "Una lettera letta come cifra.", unita: "Non ho trovato l'unità di misura: controlla che sia quella indicata.", convertito: "Convertito da un'altra unità di misura.",
    limiti: "È fuori dai valori possibili: correggilo.", riga: "Era sulla riga sotto il nome dell'esame.", parole: "Dedotto dalle parole del referto.", minore: "Sul referto c'è il segno «&lt;»: il valore vero è più basso.",
    maggiore: "Sul referto c'è il segno «&gt;»: il valore vero è più alto.", critico: "Un errore qui cambia la decisione.", calcolato: "Calcolato dai tre diametri × 0,52.", righe: "Sul referto ce n'è più di uno, diversi tra loro.", confronto: "Confrontato con i limiti scritti sul referto.",
    data: "Controlla che sia la data del prelievo.", virgola: "Forse manca la virgola: l'ho rimessa io."
};

/* ---------- 2. Dalle righe ai valori ---------- */

const CIFRE = "\\d{1,3}(?:[.']\\d{3})+(?![\\d,])|\\d+(?:[.,]\\d+)?", tondo = x => Number(x.toPrecision(12));
//"1.250" è milleduecentocinquanta solo dove un numero così grande ha senso
function valoreDi(s, max) {
    const migliaia = /^\d{1,3}([.']\d{3})+$/.test(s), piano = Number(s.replace(",", "."));
    return migliaia && (isNaN(piano) || max > 5000) ? Number(s.replace(/\D/g, "")) : piano;
}
//Rimette le cifre lette come lettere: "1O,5" diventa "10,5"
function cifre(s) {
    let cambiata = false;
    const t = s.replace(/(?<=\d[.,]?)[OQ](?=[\d.,\s]|$)|(?<![A-Z0-9])[OQ](?=[.,]\d)/g, () => { cambiata = true; return "0"; }).replace(/(?<=\d[.,]?)[IL|](?=[\d.,\s]|$)|(?<![A-Z0-9])[IL|](?=[.,]\d)/g, () => { cambiata = true; return "1"; });
    return [t, cambiata];
}

//Limiti di riferimento scritti dopo il risultato: "1,7 - 8,6", "< 4", "fino a 4"
function limitiDi(s, max) {
    let m = s.match(new RegExp(`(${CIFRE})\\s*(?:-|–|—|\\bA\\b)\\s*(${CIFRE})`));
    if (m) return [valoreDi(m[1], max), valoreDi(m[2], max)];
    m = s.match(new RegExp(`(?:<|=<|FINO A|INFERIORE A|MINORE DI)\\s*=?\\s*(${CIFRE})`));
    return m ? [null, valoreDi(m[1], max)] : null;
}

//Primo numero dopo il nome dell'esame che non sia un intervallo di riferimento
function esameIn(k, righe) {
    const E = ESAMI[k], trovati = [];
    righe.forEach((r, i) => {
        const s = pulisci(r), m = s.match(E.parole);
        if (!m || E.no && E.no.test(s)) return;
        const leggi = (testo, sotto) => {
            const [t, lettera] = cifre(testo.replace(/[\[(][^\])]*[\])]/g, x => " ".repeat(x.length)));
            const re = new RegExp(`([<>]?)\\s*(?<![\\d.,/A-Z-])(${CIFRE})(?![\\d]*\\s*[-–—]\\s*\\d)(?!\\s*[/]\\s*\\d)(?![\\d.,]*\\d)`, "g");
            let x;
            while ((x = re.exec(t))) {
                //Il secondo capo di un intervallo e le potenze (10^3) non sono risultati
                if (/\d\s*[-–—]\s*$/.test(t.slice(0, x.index)) || /^\s*[\^*]/.test(t.slice(re.lastIndex))) continue;
                let v = valoreDi(x[2], E.limiti[1]), dubbio = lettera && "carattere";
                const resto = testo.slice(x.index + x[0].length), unita = E.scritte && E.scritte.find(u => u[0].test(testo));
                if (sotto) dubbio = "riga";
                if (unita && unita[1] !== 1) { v = Number((v * unita[1]).toPrecision(3)); dubbio = "convertito"; }
                else if (E.scritte && !unita && E.sospetto && E.sospetto(v)) { v = Number((v * E.sospetto(v)).toPrecision(3)); dubbio = "convertito"; }
                else if (E.serveUnita && !unita) dubbio = "unita";
                if (x[1]) dubbio = x[1] === "<" ? "minore" : "maggiore";
                if (v < E.limiti[0] || v > E.limiti[1]) dubbio = "limiti";
                return { valore: tondo(v), grezzo: x[2], riga: i + (sotto ? 1 : 0), dubbio: dubbio || undefined, limiti: limitiDi(resto + (sotto ? "" : " " + testo.replace(/[^[(]*([\[(][^\])]*[\])])?.*/, "$1")), E.limiti[1]), originale: valoreDi(x[2], E.limiti[1]), minore: x[1] === "<" };
            }
            return null;
        };
        const qui = k === "eta" && /\bANNI\b/.test(s) && !/\bETA\b/.test(s) ? (() => { const a = s.match(/(?:^|[^\d])(\d{1,3})\s*ANNI\b/); return a ? { valore: Number(a[1]), grezzo: a[1], riga: i, dubbio: "parole" } : null; })() : leggi(s.slice(m.index + m[0].length), false);
        const v = qui || (righe[i + 1] && /^\s*[<>]?\s*\d/.test(righe[i + 1]) && k !== "eta" ? leggi(pulisci(righe[i + 1]), true) : null);
        if (v) trovati.push(v);
    });
    if (!trovati.length) return null;
    const v = trovati[0];
    if (!v.dubbio && trovati.some(x => x.valore !== v.valore)) v.dubbio = "righe";
    if (!v.dubbio && E.critico) v.dubbio = "critico";
    return v;
}

//Tre diametri "48 x 50 x 42 mm" vicino al nome di un organo. Restituisce millimetri.
function terne(righe, organo, escludi) {
    const out = [];
    let ultimo = -9, lato = "";
    righe.forEach((r, i) => {
        const s = cifre(pulisci(r))[0];
        if (organo.test(s)) ultimo = i;
        const re = /(\d+(?:[.,]\d+)?)\s*(?:MM|CM)?\s*[X×*]\s*(\d+(?:[.,]\d+)?)\s*(?:MM|CM)?\s*[X×*]\s*(\d+(?:[.,]\d+)?)\s*(MM|CM)?/g;
        let m, da = 0;
        while ((m = re.exec(s))) {
            const prima = s.slice(da, m.index), L = [...prima.matchAll(/DESTR|\bDX\b|SINISTR|\bSN\b|\bSIN\b|\bSX\b/g)].pop();
            if (L) lato = /^D/.test(L[0]) ? "d" : "s";
            da = re.lastIndex;
            const x = [m[1], m[2], m[3]].map(a => Number(a.replace(",", "."))), cm = m[4] === "CM" || !m[4] && (/\bCM\b/.test(s) || Math.max(...x) < 12);
            if (i - ultimo <= 2 && !(escludi && escludi.test(prima))) {
                //In centimetri un organo da 48 non esiste: è 4,8 senza la virgola
                const persa = [m[1], m[2], m[3]].map((a, j) => cm && !/[.,]/.test(a) && x[j] > 25);
                out.push({ x: x.map((a, j) => tondo(cm && !persa[j] ? a * 10 : a)), riga: i, lato, dubbio: persa.some(Boolean) ? "virgola" : cm ? "convertito" : undefined });
            }
        }
        const L = [...s.slice(da).matchAll(/DESTR|\bDX\b|SINISTR|\bSN\b|\bSIN\b|\bSX\b/g)].pop();
        if (L) lato = /^D/.test(L[0]) ? "d" : "s";
    });
    return out;
}

//Misura massima, in millimetri, nelle righe che parlano di una lesione
function misura(righe, soggetto, escludi) {
    let meglio = null, ultimo = -9;
    righe.forEach((r, i) => {
        const s = cifre(pulisci(r))[0];
        if (soggetto.test(s)) ultimo = i;
        if (i - ultimo > 1 || escludi && escludi.test(s)) return;
        for (const m of s.matchAll(/(\d+(?:[.,]\d+)?)\s*(?:(?:MM|CM)?\s*[X×*]\s*(\d+(?:[.,]\d+)?)\s*)?(?:(?:MM|CM)?\s*[X×*]\s*(\d+(?:[.,]\d+)?)\s*)?(MM|CM)\b/g)) {
            const x = Math.max(...[m[1], m[2], m[3]].filter(Boolean).map(a => Number(a.replace(",", ".")))) * (m[4] === "CM" ? 10 : 1);
            if (!meglio || x > meglio.valore) meglio = { valore: tondo(x), riga: i, dubbio: "parole" };
        }
    });
    return meglio;
}

//Un reperto è presente o assente? Guarda la negazione nella stessa frase. null = non nominato.
const NEGA = /\b(NON|NO|ASSENT[EI]|ASSENZA|NEGATIV[OIAE]|SENZA|ESENT[EI]|INDENN[EI]|LIBER[OIAE]|NESSUN[AO]?)\b/;
function reperto(righe, soggetto, positivo) {
    let v = null;
    righe.forEach((r, i) => {
        const s = pulisci(r), m = s.match(soggetto);
        if (!m) return;
        const unita = s + " " + pulisci(righe[i + 1] || ""), da = Math.max(unita.lastIndexOf(". ", m.index), unita.lastIndexOf(";", m.index)) + 1, fine = unita.slice(m.index).search(/\.\s|;|$/) + m.index, frase = unita.slice(da, fine);
        const si = !NEGA.test(frase) && (!positivo || positivo.test(frase));
        if (!si && positivo && !NEGA.test(frase)) return;
        if (!v || si && !v.valore) v = { valore: si, riga: i, dubbio: "parole" };
    });
    return v;
}

//Scelta tra più voci: la prima regola trovata, oppure la più alta
function scelta(righe, regole, massimo) {
    let v = null;
    righe.forEach((r, i) => {
        const s = pulisci(r), k = regole.findIndex(([re, , no]) => re.test(s) && !(no && no.test(s)));
        if (k < 0) return;
        if (!v || massimo && k < v.k) v = { valore: regole[k][1], k, riga: i, dubbio: "parole" };
    });
    return v;
}

//Gradi della prostata: ISUP, grade group o somma di Gleason. Tiene il più alto tra i prelievi.
function isup(righe) {
    let v = null;
    righe.forEach((r, i) => {
        const s = pulisci(r), usa = g => { if (g && (!v || g > v.valore)) v = { valore: g, riga: i, dubbio: "parole" }; };
        for (const m of s.matchAll(/([345])\s*\+\s*([345])/g)) { const a = +m[1], b = +m[2]; usa(a + b === 6 ? 1 : a + b === 7 ? (a === 3 ? 2 : 3) : a + b === 8 ? 4 : 5); }
        for (const m of s.matchAll(/(?:ISUP|GRADE GROUP|GRUPPO(?: DI GRADO)?|\bGG)\s*(?:GRADE|GRADO|GROUP|GRUPPO)?\s*[:=]?\s*([1-5])(?!\s*[+\d])/g)) usa(+m[1]);
    });
    return v && Object.assign(v, { valore: String(v.valore) });
}

function dataIn(righe) {
    let meglio = null;
    righe.forEach((r, i) => {
        const s = pulisci(r);
        if (/NASC|NAT[OA]\b/.test(s)) return;
        for (const m of s.matchAll(/\b(\d{1,2})\s?[/.-]\s?(\d{1,2})\s?[/.-]\s?(\d{4}|\d{2})\b/g)) {
            const a = m[3].length === 2 ? 2000 + +m[3] : +m[3], d = new Date(Date.UTC(a, m[2] - 1, +m[1], 12));
            if (d.getUTCMonth() !== m[2] - 1 || d.getUTCDate() !== +m[1] || d > Date.now() + 864e5 || a < 1985) continue;
            const punti = /PRELIEV|RACCOLTA/.test(s) ? 3 : /ACCETTAZ|ESEGUIT|RICHIEST/.test(s) ? 2 : /REFERT|STAMPA|VALIDA/.test(s) ? 0 : 1;
            if (!meglio || punti > meglio.punti) meglio = { valore: d.toISOString().slice(0, 10), riga: i, punti, dubbio: "data" };
        }
    });
    return meglio;
}

/* ---------- 3. Cosa serve a ogni pagina ---------- */

/* Ogni voce: { id oppure radio, nome, unita, da(righe) }. Il valore di un esame finisce nel campo "id"; una scelta nel gruppo "radio"; un reperto nella casella "id".
   tipo: numero (predefinito), scelta (con opzioni), casella, data */
const esame = (k, id, piu) => Object.assign({ id, nome: ESAMI[k].nome, unita: ESAMI[k].unita, limiti: ESAMI[k].limiti, da: r => esameIn(k, r) }, piu);
const casella = (id, nome, soggetto, positivo) => ({ id, nome, tipo: "casella", da: r => reperto(r, soggetto, positivo) });
const gradi = (radio, nome = "ISUP") => ({ radio, nome, tipo: "scelta", opzioni: [["1", "1 (3+3)"], ["2", "2 (3+4)"], ["3", "3 (4+3)"], ["4", "4 (8)"], ["5", "5 (9–10)"]], da: isup });
const sesso = (radio, m, f) => ({ radio, nome: "Sesso", tipo: "scelta", opzioni: [[m, "Uomo"], [f, "Donna"]], da: r => scelta(r, [[/\bSESSO\b\W*(M\b|MASCH|UOMO)/, m], [/\bSESSO\b\W*(F\b|FEMM|DONNA)/, f]]) });
//Esame confrontato con i limiti del suo laboratorio: serve sapere solo se è alto o basso
const rispetto = (k, id, nome, verso) => ({ id, nome, tipo: "casella", da: r => {
    const v = esameIn(k, r);
    if (!v || !v.limiti || v.limiti[verso === "alto" ? 1 : 0] == null) return null;
    return { valore: verso === "alto" ? v.originale > v.limiti[1] : v.originale < v.limiti[0], riga: v.riga, dubbio: "confronto" };
} });
const terna = (ids, nomi, organo, lato, escludi) => ids.map((id, i) => ({ id, nome: nomi[i], unita: "mm", limiti: [1, 300], da: r => { const t = terne(r, organo, escludi).find(x => !lato || x.lato === lato); return t ? { valore: t.x[i], riga: t.riga, dubbio: t.dubbio || (lato ? "parole" : undefined) } : null; } }));
const PROSTATA = /PROSTAT|GHIANDOLA/, ALTRO_VOLUME = /ADENOMA|LESIONE|NODUL|TRANSIZION|LOBO MEDIO|FOCUS|AREA/;
const volumeProstata = (id, nome = "Volume della prostata") => ({ id, nome, unita: "ml", limiti: [5, 500], da: r => {
    let v = null, ultimo = -9;
    r.forEach((x, i) => {
        for (const s of cifre(pulisci(x))[0].split(/\.\s|;/)) {
            if (PROSTATA.test(s)) ultimo = i;
            const m = i - ultimo <= 2 && !ALTRO_VOLUME.test(s) && !/RESIDUO|MINZ|PSA/.test(s) && s.match(/(\d+(?:[.,]\d+)?)\s*(ML|CC|CM3|CM³|GR?)\b/);
            if (m && !v) v = { valore: Number(m[1].replace(",", ".")), grezzo: m[1], riga: i, dubbio: "parole" };
        }
    });
    if (v) return v;
    const t = terne(r, PROSTATA, ALTRO_VOLUME)[0];
    return t ? { valore: Math.round(t.x[0] * t.x[1] * t.x[2] * Math.PI / 6000), riga: t.riga, dubbio: "calcolato" } : null;
} });
const RESIDUO = /RESIDUO|POST ?-? ?MINZ|VESCIC/, DIDIMO = /DIDIM|TESTICOL/;
const sI = [["si", "Sì"], ["no", "No"]];

const PAGINE = {
    "raddoppio-psa": [{ id: "data", nome: "Data del prelievo", tipo: "data", da: dataIn }, esame("psa", "psa")],
    "volume-prostata": [...terna(["p-l", "p-w", "p-h"], ["Primo diametro", "Secondo diametro", "Terzo diametro"], PROSTATA, "", ALTRO_VOLUME), esame("psa", "p-psa")],
    residuo: terna(["v-a", "v-b", "v-c"], ["Primo diametro", "Secondo diametro", "Terzo diametro"], RESIDUO, "", PROSTATA),
    "volume-testicoli": [...terna(["d-l", "d-w", "d-h"], ["Destro, primo diametro", "Destro, secondo", "Destro, terzo"], DIDIMO, "d", /CISTI|EPIDIDIM|NODUL/), ...terna(["s-l", "s-w", "s-h"], ["Sinistro, primo diametro", "Sinistro, secondo", "Sinistro, terzo"], DIDIMO, "s", /CISTI|EPIDIDIM|NODUL/)],
    filtrato: [esame("creatinina", "g-c"), esame("eta", "g-e"), sesso("g-sesso", "M", "F")],
    testosterone: [esame("testosterone", "tt", { fissa: ["unita", "ngml"] }), esame("libero", "libero"), esame("ematocrito", "ht"), esame("psa", "psa"),
        { radio: "lh", nome: "LH", tipo: "scelta", opzioni: [["basso", "Basso"], ["normale", "Normale"], ["alto", "Alto"]], da: r => { const v = esameIn("lh", r); return v && v.limiti && v.limiti[0] != null ? { valore: v.originale < v.limiti[0] ? "basso" : v.originale > v.limiti[1] ? "alto" : "normale", riga: v.riga, dubbio: "confronto" } : null; } },
        rispetto("prolattina", "prolattina", "Prolattina alta", "alto")],
    infertilita: [esame("fsh", "fsh")],
    priapismo: [esame("ph", "ph"), esame("po2", "po2"), esame("pco2", "pco2")],
    nefrometria: [{ id: "diam", nome: "Diametro massimo", unita: "cm", limiti: [0.3, 30], da: r => { const v = misura(r, /MASSA|LESIONE|NEOFORMAZIONE|NODUL|TUMOR|ETEROPLAS|FORMAZIONE ESPANSIVA|FORMAZIONE SOLIDA/, /LINFONOD|SURREN|EPATIC|CISTI SEMPLIC|POLMON|CALCOL/); return v && Object.assign(v, { valore: tondo(v.valore / 10) }); } },
        { radio: "lato", nome: "Faccia", tipo: "scelta", opzioni: [["a", "Anteriore"], ["p", "Posteriore"], ["x", "Nessuna delle due"]], da: r => scelta(r, [[/ANTERIOR/, "a", /POSTERIOR|PARARENAL|FASCIA/], [/POSTERIOR/, "p", /ANTERIOR|PARARENAL|FASCIA/]]) },
        { radio: "bordo", nome: "Bordo renale", tipo: "scelta", opzioni: [["1", "Laterale"], ["2", "Mediale"]], da: r => scelta(r, [[/(MARGINE|BORDO|VERSANTE|LABBRO)\s+LATERALE/, "1"], [/(MARGINE|BORDO|VERSANTE|LABBRO)\s+MEDIALE/, "2"]]) }],
    "rene-controlli": [{ radio: "tipo", nome: "Istotipo", tipo: "scelta", opzioni: [["cc", "Cellule chiare"], ["pap", "Papillare"], ["altro", "Altro"]], da: r => scelta(r, [[/CELLULE CHIARE/, "cc"], [/PAPILLAR/, "pap", /NECROSI PAPILLARE|PAPILLA RENALE/], [/CROMOFOB|DOTTI COLLETTORI|MIDOLLARE/, "altro"]]) },
        { radio: "pt", nome: "pT", tipo: "scelta", opzioni: [["1a", "1a"], ["1b", "1b"], ["2", "2"], ["3", "3"], ["4", "4"]], da: r => scelta(r, [[/P\s?T\s?1\s?A/, "1a"], [/P\s?T\s?1\s?B/, "1b"], [/P\s?T\s?2/, "2"], [/P\s?T\s?3/, "3"], [/P\s?T\s?4/, "4"]]) },
        { id: "pn", nome: "Linfonodi positivi (pN1)", tipo: "casella", da: r => { const v = scelta(r, [[/P\s?N\s?[1-3]/, true], [/P\s?N\s?[0OX]/, false]]); return v; } },
        { radio: "grado", nome: "Grado", tipo: "scelta", opzioni: [["1", "G1"], ["2", "G2"], ["3", "G3"], ["4", "G4"]], da: r => scelta(r, [4, 3, 2, 1].map(g => [new RegExp(`(?:GRADO|ISUP|FUHRMAN)[^\\d]{0,24}${g}\\b|\\bG\\s?${g}\\b`), String(g)]), true) },
        { id: "pd", nome: "Diametro", unita: "cm", limiti: [0.3, 30], da: r => { const v = misura(r, /DIAMETR|DIMENSION|NEOPLASI|TUMOR|MISURA|LESIONE/, /LINFONOD|MARGIN|SURREN|PEZZO|RENE DI/); return v && Object.assign(v, { valore: tondo(v.valore / 10) }); } },
        casella("necrosi", "Necrosi tumorale", /NECROSI/), casella("trombo", "Trombo tumorale", /TROMB/)],
    bosniak: [{ radio: "bosniak", nome: "Classe di Bosniak", tipo: "scelta", opzioni: [["1", "I"], ["2", "II"], ["2F", "IIF"], ["3", "III"], ["4", "IV"]], da: r => { const B = "BOSNIAK[^IV\\d]{0,20}(?:TIPO |CLASSE |CATEGORIA |GRADO )?"; return scelta(r, [[new RegExp(B + "(IV|4)\\b"), "4"], [new RegExp(B + "(III|3)\\b"), "3"], [new RegExp(B + "(II|2)\\s?-?\\s?F\\b"), "2F"], [new RegExp(B + "(II|2)\\b"), "2"], [new RegExp(B + "(I|1)\\b"), "1"]], true); } }],
    imdc: [rispetto("emoglobina", "i-hb", "Emoglobina sotto il limite", "basso"), rispetto("calcio", "i-ca", "Calcio sopra il limite (va corretto per l'albumina)", "alto"), rispetto("neutrofili", "i-neu", "Neutrofili sopra il limite", "alto"), rispetto("piastrine", "i-plt", "Piastrine sopra il limite", "alto")],
    rischio: [esame("psa", "psa"), gradi("isup"), casella("crib", "Cribriforme o intraduttale", /CRIBRIFORM|INTRADUTTAL/), esame("eta", "eta"),
        ...["positivi", "totali"].map((id, i) => ({ id, nome: i ? "Prelievi totali" : "Prelievi positivi", unita: "n", limiti: [i, 60], da: r => { let v = null; r.forEach((x, n) => { const m = pulisci(x).match(/(\d{1,2})\s*(?:\/|SU|DI)\s*(\d{1,2})\s*(?:PRELIEV|FRUSTOL|BIOPSI|CAMPION|CORE)/) || pulisci(x).match(/(?:PRELIEV|FRUSTOL|CORE)\w*\s*(?:POSITIV\w*)?\s*[:=]?\s*(\d{1,2})\s*(?:\/|SU|DI)\s*(\d{1,2})/); if (m && !v && +m[1] <= +m[2]) v = { valore: +m[i + 1], riga: n, dubbio: "parole" }; }); return v; } }))],
    "capra-s": [esame("psa", "s-psa"), gradi("s-isup", "ISUP del pezzo operatorio"), casella("margine", "Margini positivi", /MARGIN/, /POSITIV|INTERESSAT|COINVOLT|INFILTRAT|RAGGIUNT/),
        { id: "epe", nome: "Oltre la capsula (pT3a)", tipo: "casella", da: r => scelta(r, [[/P\s?T\s?3/, true], [/P\s?T\s?2/, false]]) || reperto(r, /EXTRA ?-? ?(CAPSULAR|PROSTATIC)/) },
        { id: "svi", nome: "Vescicole seminali invase (pT3b)", tipo: "casella", da: r => scelta(r, [[/P\s?T\s?3\s?B/, true], [/P\s?T\s?(2|3\s?A)/, false]]) || reperto(r, /VESCICOL\w* SEMINAL/, /INFILTR|INVAS|INTERESS|COINVOL/) },
        { id: "s-pn", nome: "Linfonodi positivi (pN1)", tipo: "casella", da: r => scelta(r, [[/P\s?N\s?1/, true], [/P\s?N\s?[0OX]/, false]]) }],
    testicolo: [{ radio: "tipo", nome: "Istologia", tipo: "scelta", opzioni: [["sem", "Seminoma puro"], ["non", "Non seminoma o misto"]], da: r => scelta(r, [[/EMBRIONAL|TERATOMA|CORIOCARCINOMA|SACCO VITELLINO|YOLK SAC|TUMORE GERMINALE MISTO|\bMISTO\b|NON ?-? ?SEMINOMA/, "non", /ASSEN|NON SI/], [/SEMINOMA/, "sem"]], true) },
        { radio: "pt", nome: "pT", tipo: "scelta", opzioni: [["is", "in situ"], ["1", "1"], ["2", "2"], ["3", "3"], ["4", "4"]], da: r => scelta(r, [[/P\s?T\s?IS/, "is"], [/P\s?T\s?1/, "1"], [/P\s?T\s?2/, "2"], [/P\s?T\s?3/, "3"], [/P\s?T\s?4/, "4"]]) },
        casella("lvi", "Invasione vascolare o linfatica", /VASCOLAR|LINFO ?-? ?VASCOLAR|ANGIO ?-? ?INVASION|\bLVI\b/), casella("rete", "Invasione della rete testis", /RETE TESTIS/),
        { id: "dim", nome: "Diametro", unita: "cm", limiti: [0.1, 30], da: r => { const v = misura(r, /DIAMETR|DIMENSION|NEOPLASI|TUMOR|LESIONE|NODUL|SEMINOMA/, /LINFONOD|FUNICOLO|MARGIN|DIDIMO DI/); return v && Object.assign(v, { valore: tondo(v.valore / 10) }); } },
        esame("afp", "afp"), esame("hcg", "hcg"),
        { id: "ldh", nome: "LDH, volte il limite", unita: "× limite", limiti: [0.1, 100], da: r => { const v = esameIn("ldh", r); return v && v.limiti && v.limiti[1] ? { valore: Math.round(v.originale / v.limiti[1] * 100) / 100, riga: v.riga, dubbio: "confronto" } : null; } },
        { radio: "marcatori", nome: "Marcatori", tipo: "scelta", opzioni: [["normali", "Normali"], ["alti", "Alti"]], da: r => { const t = ["afp", "hcg", "ldh"].map(k => esameIn(k, r)).filter(v => v && v.limiti && v.limiti[1] != null); if (!t.length) return null; const alto = t.find(v => v.originale > v.limiti[1] && !v.minore); return alto || t.length === 3 ? { valore: alto ? "alti" : "normali", riga: (alto || t[0]).riga, dubbio: "confronto" } : null; } }],
    prostata: [esame("psa", "psa"), volumeProstata("volume"), esame("eta", "eta"), { radio: "pirads", nome: "PI-RADS più alto", tipo: "scelta", opzioni: [1, 2, 3, 4, 5].map(x => [String(x), String(x)]), da: r => scelta(r, [5, 4, 3, 2, 1].map(x => [new RegExp(`PI ?-? ?RADS[^\\d]{0,4}(?:V?\\.? ?2[.,]?[01]?\\)?)?[^\\d]{0,14}${x}(?![.,]?\\d)`), String(x)]), true) }],
    "tumore-indolente": [esame("psa", "psa"), volumeProstata("volume"), gradi("isup"), casella("cribriforme", "Cribriforme o intraduttale", /CRIBRIFORM|INTRADUTTAL/)],
    vescica: [{ radio: "stadio", nome: "Stadio", tipo: "scelta", opzioni: [["Ta", "Ta"], ["T1", "T1"], ["CIS", "Solo CIS"], ["T2", "T2 o più"]], da: r => scelta(r, [[/P\s?T\s?[2-4]/, "T2"], [/P\s?T\s?1/, "T1"], [/P\s?T\s?A\b/, "Ta"], [/P\s?T\s?IS/, "CIS"], [/INFILTRA\w* (LA )?(TONACA )?MUSCOLARE PROPRIA/, "T2", NEGA], [/INFILTRA\w* (IL |LO )?(CONNETTIVO SUBEPITELIALE|LAMINA PROPRIA|CORION)/, "T1", NEGA]], true) },
        { radio: "g04", nome: "Grado", tipo: "scelta", opzioni: [["LG", "Basso grado"], ["HG", "Alto grado"]], da: r => scelta(r, [[/ALTO GRADO|HIGH ?-? ?GRADE/, "HG"], [/BASSO GRADO|LOW ?-? ?GRADE/, "LG"]], true) },
        { radio: "g73", nome: "Grado OMS 1973", tipo: "scelta", opzioni: [["G1", "G1"], ["G2", "G2"], ["G3", "G3"]], da: r => scelta(r, [[/\bG\s?3\b/, "G3"], [/\bG\s?2\b/, "G2"], [/\bG\s?1\b/, "G1"]], true) },
        { id: "cis", nome: "CIS associato", tipo: "casella", da: r => { const v = reperto(r, /CARCINOMA IN SITU|\bCIS\b/); return v; } },
        casella("lvi", "Invasione linfovascolare", /LINFO ?-? ?VASCOLAR|ANGIO ?-? ?INVASION|\bLVI\b|INVASIONE VASCOLAR/), casella("sottotipo", "Sottotipo aggressivo", /MICROPAPILLAR|PLASMOCITOID|SARCOMATOID|NEUROENDOCRIN|A NIDI|NESTED/),
        { radio: "muscolo", nome: "Muscolo nel pezzo", tipo: "scelta", opzioni: sI, da: r => { const v = reperto(r, /MUSCOLARE PROPRIA|TONACA MUSCOLARE|DETRUSOR/); if (!v) return null; const s = pulisci(r[v.riga] + " " + (r[v.riga + 1] || "")); const assente = /(MUSCOLARE PROPRIA|TONACA MUSCOLARE|DETRUSOR\w*)[^.;]{0,20}(NON (E )?(PRESENT|RAPPRESENT|CAMPION|INCLUS)|ASSENT)|(ASSENZA|ASSENTE|SENZA)[^.;]{0,20}(MUSCOLARE PROPRIA|TONACA MUSCOLARE|DETRUSOR)/.test(s); return Object.assign(v, { valore: assente ? "no" : "si" }); } },
        esame("eta", "eta")],
    calcoli: [{ id: "mm", nome: "Dimensione massima", unita: "mm", limiti: [1, 100], da: r => misura(r, /CALCOL|CONCREZION|LITIAS/, /PIELIC\w* DI|PELVI (RENALE )?(DILATATA|DI \d)|CISTI|LINFONOD/) },
        { id: "hu", nome: "Densità", unita: "HU", limiti: [10, 3000], da: r => { let v = null; r.forEach((x, i) => { const m = pulisci(x).match(/(\d{2,4})\s*(?:H\.?U\b|U\.?H\b)|(?:\bHU\b|\bUH\b|UNITA HOUNSFIELD|DENSITA)\D{0,14}(\d{2,4})/); if (m && !v) v = { valore: Number(m[1] || m[2]), grezzo: m[1] || m[2], riga: i, dubbio: "parole" }; }); return v; } },
        { radio: "sede", nome: "Sede", tipo: "scelta", opzioni: [["prossimale", "Uretere prossimale"], ["distale", "Uretere medio o distale"], ["rene", "Pelvi, calice superiore o medio"], ["inferiore", "Calice inferiore"], ["vescica", "Vescica"]], da: r => scelta(r.map((x, i) => /CALCOL|CONCREZION|LITIAS/.test(pulisci(x)) ? x + " " + (r[i + 1] || "") : ""), [[/URETERE (PROSSIMALE|LOMBARE)|GIUNTO PIELO|TRATTO (PROSSIMALE|LOMBARE)/, "prossimale"], [/URETERE (DISTALE|MEDIO|PELVICO|TERMINALE|ILIACO)|GIUNTO (URETERO ?-? ?VESCICALE|VESCICO)|TRATTO (DISTALE|MEDIO|PELVICO|TERMINALE|ILIACO|INTRAMURALE)/, "distale"], [/CALICE INFERIORE|CALICI INFERIORI|GRUPPO CALICEALE INFERIORE|CALICEALE INFERIORE/, "inferiore"], [/PELVI|CALICE (SUPERIORE|MEDIO)|CALICEALE (SUPERIORE|MEDIO)/, "rene"], [/VESCICA|ENDOVESCICAL/, "vescica"]]) },
        { radio: "idro", nome: "Idronefrosi", tipo: "scelta", opzioni: sI, da: r => { const v = reperto(r, /IDRONEFROSI|IDROURETERONEFROSI|DILATAZIONE (DELLE CAVITA|CALICO|PIELO)/); return v && Object.assign(v, { valore: v.valore ? "si" : "no" }); } }],
    ematuria: [{ radio: "gr", nome: "Emazie per campo", tipo: "scelta", opzioni: [["0", "Meno di 3"], ["3", "3–10"], ["11", "11–25"], ["26", "Più di 25"]], da: r => { let v = null; r.forEach((x, i) => { const s = pulisci(x), m = s.match(/EMAZIE|ERITROCITI|GLOBULI ROSSI|\bRBC\b/); if (!m || v || /U ?L\b|MMC|MM3/.test(s.replace(/CAMPO/, ""))) return; const [t] = cifre(s.slice(m.index)), n = t.match(/(\d+)\s*(?:[-–]\s*(\d+))?/), tante = /TAPPET|NUMEROSISSIM/.test(t); if (!n && !tante) return; const g = tante ? 99 : Number(n[2] || n[1]); v = { valore: g < 3 ? "0" : g <= 10 ? "3" : g <= 25 ? "11" : "26", riga: i, dubbio: "parole" }; }); return v; } },
        { radio: "tipo", nome: "Come si vede", tipo: "scelta", opzioni: [["micro", "Al microscopio"]], da: r => { const g = PAGINE.ematuria[0].da(r); return g && { valore: "micro", riga: g.riga, dubbio: "parole" }; } }, esame("eta", "eta"), sesso("sesso", "M", "F")],
    ritenzione: [esame("creatinina", "creat"), esame("eta", "eta"), volumeProstata("prostata")],
    ipss: [{ id: "residuo", nome: "Residuo", unita: "ml", limiti: [0, 3000], da: r => { let v = null; r.forEach((x, i) => { const s = cifre(pulisci(x))[0], m = /RESIDUO|POST ?-? ?MINZ/.test(s) && s.slice(s.search(/RESIDUO|POST ?-? ?MINZ/)).match(/(\d+(?:[.,]\d+)?)\s*(ML|CC)\b/); if (m && !v) v = { valore: Number(m[1].replace(",", ".")), grezzo: m[1], riga: i, dubbio: "parole" }; }); return v; } }, volumeProstata("volume")],
    doac: [esame("creatinina", "creatinina", { critico: true }), esame("eta", "anni"), sesso("sesso", "m", "f"), esame("peso", "peso"), esame("doac", "livello")],
    warfarin: [esame("inr", "inr")]
};
const chiave = v => v.id || v.radio;

//righe di testo → { chiave: { valore, riga, dubbio } }
function leggiReferto(pagina, righe) {
    const valori = {};
    for (const v of PAGINE[pagina]) {
        const x = v.da(righe);
        if (!x) continue;
        if (v.critico && !x.dubbio) x.dubbio = "critico";
        if (typeof x.valore === "number" && v.limiti && (x.valore < v.limiti[0] || x.valore > v.limiti[1])) x.dubbio = "limiti";
        valori[chiave(v)] = x;
    }
    return valori;
}

//Due letture della stessa foto: un valore è sicuro solo se concordano
function unisciLetture(a, b) {
    const out = {};
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
        const x = a[k], y = b[k];
        out[k] = Object.assign({}, x || y);
        if (!x || !y) out[k].dubbio = out[k].dubbio || "unica";
        else if (x.valore !== y.valore) Object.assign(out[k], { dubbio: "discorde", altro: y.valore });
        else out[k].dubbio = x.dubbio || y.dubbio;
    }
    return out;
}

/* ---------- 4. Foto e conferma ---------- */

async function fotoReferto(file, pagina, avanzamento) {
    const url = URL.createObjectURL(file);
    try {
        const img = new Image();
        img.src = url;
        await img.decode();
        const worker = await caricaLettore(m => { if (m.status === "recognizing text") avanzamento(m.progress); });
        await worker.setParameters({ tessedit_pageseg_mode: "6", preserve_interword_spaces: "1" });
        const leggi = async tela => {
            const righe = await righeDaTela(worker, tela), valori = leggiReferto(pagina, righe.map(l => l.text)), soloCifre = x => x.replace(/\D/g, "");
            for (const v of Object.values(valori)) {
                const riga = righe[v.riga], parola = v.grezzo && riga.parole.find(p => soloCifre(p.text) === soloCifre(v.grezzo));
                v.riquadro = riga.bbox;
                if (!v.dubbio && (!parola || parola.confidence < 70)) v.dubbio = "sbiadito";
            }
            //Quante parole vere si leggono: serve a capire se il foglio è dritto
            return { valori, buone: righe.flatMap(r => r.parole).filter(p => p.confidence > 70 && /[A-Za-z]{4}/.test(p.text)).length };
        };
        let meglio = null;
        const voto = r => r.buone + 15 * Object.keys(r.valori).length;
        for (const quarti of [0, 1, 3, 2]) {
            for (const isola of [true, false]) {
                const intera = inTela(img, quarti), tela = spiana(spiana(raddrizza(isola ? isolaFoglio(intera) : intera))), r = await leggi(togliLinee(prepara(tela, false)));
                if (!meglio || voto(r) > voto(meglio)) meglio = Object.assign(r, { tela });
                if (Object.keys(r.valori).length === PAGINE[pagina].length || r.buone < 6) break;
            }
            if (meglio.buone >= 12 || Object.keys(meglio.valori).length >= 2) break;
        }
        const seconda = await leggi(togliLinee(prepara(meglio.tela, true)));
        return { valori: unisciLetture(meglio.valori, seconda.valori), tela: meglio.tela };
    } finally { URL.revokeObjectURL(url); }
}

if (typeof document !== "undefined" && document.body.dataset.referto) {
    const $ = id => document.getElementById(id), pagina = document.body.dataset.referto, VOCI = PAGINE[pagina], modulo = document.querySelector("form");
    const it = x => String(x).replace(".", ",");
    const stato = (testo, errore) => { $("foto-stato").textContent = testo; $("foto-stato").classList.toggle("errore", !!errore); };
    const chiudi = () => { $("verifica").hidden = true; $("verifica").innerHTML = ""; };
    const riempi = (campo, x) => { campo.value = x; campo.dispatchEvent(new Event("input", { bubbles: true })); };

    function applica(scelti) {
        if (pagina === "raddoppio-psa") {
            //Ogni foto è un prelievo in più: va nella prima riga libera
            const righe = () => [...document.querySelectorAll(".prelievo")], libera = () => righe().find(r => [...r.querySelectorAll("input")].every(i => !i.value));
            if (!libera()) $("altra").click();
            const r = libera();
            if (!r) return;
            const [d, p] = r.querySelectorAll("input");
            if (scelti.data) d.value = scelti.data;
            if (scelti.psa) p.value = scelti.psa;
            return riempi(p, p.value);
        }
        for (const v of VOCI) {
            const x = scelti[chiave(v)];
            if (x == null || x === "") continue;
            if (v.fissa) $(v.fissa[0]).value = v.fissa[1];
            if (v.radio) { const e = document.querySelector(`input[name="${v.radio}"][value="${x}"]`); if (e) e.checked = true; }
            else if (v.tipo === "casella") $(v.id).checked = x === "si";
            else $(v.id).value = x;
        }
        modulo.dispatchEvent(new Event("input", { bubbles: true }));
    }

    function mostra(r, righe) {
        const trovate = VOCI.filter(v => r.valori[chiave(v)]), mancano = VOCI.filter(v => !r.valori[chiave(v)]);
        if (!trovate.length) { chiudi(); return stato(r.tela ? "Non ho trovato niente di utile. Riprova più da vicino, con il foglio piatto e senza ombre, oppure scrivi i dati a mano." : "In questo testo non trovo i dati che servono.", true); }
        stato("");
        const box = $("verifica");
        box.innerHTML = `<h2 tabindex="-1">Controlla quello che ho letto</h2><p>Confronta ogni dato con il referto, anche quelli non evidenziati.</p><div class="letti"></div>${mancano.length ? `<p><b>Non trovati:</b> ${mancano.map(v => v.nome).join("; ")}. Se servono, aggiungili a mano dopo.</p>` : ""}<p id="restano" role="status"></p><div class="azioni"><button type="button" class="primario" id="usa">Usa questi dati</button><button type="button" id="annulla">Annulla</button></div>`;
        const lista = box.querySelector(".letti");
        const conta = () => { const q = lista.querySelectorAll(".dubbio").length; $("usa").disabled = q > 0 || !lista.children.length; $("restano").textContent = q ? (q === 1 ? "Resta un dato" : `Restano ${q} dati`) + " da confermare." : ""; };
        trovate.forEach(v => {
            const k = chiave(v), x = r.valori[k], div = document.createElement("div"), scelte = v.tipo === "casella" ? sI : v.opzioni;
            div.className = "letto largo" + (x.dubbio ? " dubbio" : "");
            div.innerHTML = `<label for="l-${k}">${v.nome}${v.unita ? `<br><small>${v.unita}</small>` : ""}</label>` + (scelte
                ? `<select id="l-${k}" data-k="${k}">${scelte.map(([a, b]) => `<option value="${a}">${b}</option>`).join("")}</select>`
                : `<input id="l-${k}" data-k="${k}" type="${v.tipo === "data" ? "date" : "text"}" ${v.tipo === "data" ? "" : "inputmode=\"decimal\""} autocomplete="off">`);
            const campo = div.querySelector("select, input");
            campo.value = v.tipo === "casella" ? (x.valore ? "si" : "no") : v.tipo === "data" ? x.valore : it(x.valore);
            if (r.tela) div.append(ritaglio(r.tela, x.riquadro)); else { const c = document.createElement("code"); c.textContent = righe[x.riga]; div.append(c); }
            if (x.dubbio) {
                const c = document.createElement("div");
                c.className = "conferma";
                c.innerHTML = `<span><b>Da confermare.</b> ${MOTIVI[x.dubbio]}</span><button type="button" class="giusto">È giusto</button><button type="button" class="togli">Togli</button>`;
                div.append(c);
                const possibile = () => { if (scelte || v.tipo === "data") return !!campo.value; const n = Number(campo.value.trim().replace(",", ".")); return campo.value.trim() !== "" && n >= v.limiti[0] && n <= v.limiti[1]; };
                const conferma = () => {
                    if (!div.classList.contains("dubbio")) return;
                    if (!possibile()) { c.querySelector("span").innerHTML = `<b>Correggilo prima.</b> ${v.limiti ? `Deve stare tra ${it(v.limiti[0])} e ${it(v.limiti[1])}.` : ""}`; return campo.focus(); }
                    div.classList.replace("dubbio", "confermato");
                    c.innerHTML = "<span>Confermato</span>";
                    conta();
                };
                c.querySelector(".giusto").addEventListener("click", conferma);
                c.querySelector(".togli").addEventListener("click", () => { div.remove(); conta(); });
                campo.addEventListener("change", () => { if (possibile()) conferma(); });
            }
            lista.append(div);
        });
        conta();
        box.hidden = false;
        $("annulla").addEventListener("click", chiudi);
        $("usa").addEventListener("click", () => {
            const scelti = {};
            lista.querySelectorAll("[data-k]").forEach(e => { scelti[e.dataset.k] = e.value.trim(); });
            applica(scelti);
            chiudi();
            $("incolla").value = "";
            stato(pagina === "raddoppio-psa" ? "Aggiunto. Puoi fotografare il prelievo successivo." : "Dati inseriti: controlla il resto del modulo.");
            (pagina === "raddoppio-psa" ? $("foto-stato") : modulo).scrollIntoView({ block: "start" });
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
        try { mostra(await fotoReferto(file, pagina, p => stato(`Leggo la foto… ${Math.round(p * 100)}%`))); }
        catch (err) { console.error(err); stato(err && err.name === "EncodingError" ? "Non riesco ad aprire questa immagine. Prova con una foto JPG o PNG." : "La lettura della foto non è partita. Controlla la connessione, oppure scrivi i dati a mano.", true); }
        $("foto").disabled = false;
    });
    $("leggi-testo").addEventListener("click", () => {
        const righe = $("incolla").value.split(/\r?\n/).filter(x => x.trim());
        if (!righe.length) return stato("Incolla prima il testo del referto.", true);
        mostra({ valori: leggiReferto(pagina, righe) }, righe);
    });
    modulo.addEventListener("reset", () => { chiudi(); stato(""); });
}

if (typeof module !== "undefined") module.exports = { leggiReferto, unisciLetture, esameIn, reperto, PAGINE, ESAMI };
