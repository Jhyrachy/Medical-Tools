/* Lettura dell'emogas da una foto o da un testo incollato.
   Parte 1: leggiReferto() estrae i valori dalle righe di testo e non tocca la pagina.
   Parte 2: prepara la foto e la fa leggere a Tesseract, dentro il browser.
   Parte 3: interfaccia. Nessun valore entra nel calcolatore senza la conferma dell'utente. */

/* ---------- 1. Dal testo ai valori ---------- */

//Etichette usate dai diversi analizzatori, già tolleranti agli errori di lettura più comuni (O/0, I/l/1).
//L'ordine conta: l'etichetta di un parametro non deve essere presa per quella di un altro.
const ETICHETTE = {
    ph: /(?<![A-Z])PH(?![A-Z0-9])/,
    paco2: /(?<![A-Z])P\s?A?\s?C[O0Q]\s?[2Z]?(?![A-Z])/,
    pao2: /(?<![A-Z])P\s?A?[O0Q]\s?[2Z]?(?![A-Z])/,
    hco3: /H\s?[C(][O0Q]{1,2}(\s?[35S](?!\d))?/,
    fio2: /(?<![A-Z\/])F\s?[I1L|]?\s?[O0Q]{1,2}\s?[2Z5S,;]?\s?\(?[I1L|]?\)?(?![A-Z])|^\W*F[O0Q][A-Z,;2]{0,2}\)/,
    na: /(?<![A-Z])C?NA(?![A-Z])|SODIO|SODIUM/,
    k: /(?<![A-Z])C?K(?![A-Z])|POTASSI/,
    cl: /(?<![A-Z])C?C[LI1|](?![A-Z0-9])|CLORO|CLORURO|CHLORIDE/,
    lattato: /(?<![A-Z])C?LAC(?![A-Z])|LATTAT|LACTAT/,
    hb: /(?<![A-Z0-9])[CO0]?T?H[B8]C?(?![A-Z0-9])|EMOGLOB|HEMOGLOB/,
    ca: /(?<![A-Z])[CI]?CA(\s?[2Z](?![.,\d])|\+)?(?![A-Z])|CALCIO/,
    glicemia: /(?<![A-Z])[CO0]?GLU(?![A-Z])|GLICEMIA|GLUCOS/,
    albumina: /ALBUMIN/,
    anni: /(?<![A-Z])(ETA['’`]?|ETÀ|AGE)(?![A-Z])/
};

//Righe che contengono un'etichetta ma riportano un'altra grandezza
const ESCLUDI = {
    ph: /PH\s?\(?\s?T\b/,
    paco2: /[2Z]\s?\(?\s?T\b/,
    pao2: /[2Z]\s?\(?\s?T\b|\/\s?F|A\s?[-–,]\s?A|P\s?50/,
    fio2: /P\s?A?[O0Q][2Z]?\s?[\/(]|H\s?B|\/\s?F/,
    //Le frazioni dell'emoglobina (FO2Hb, COHb, MetHb) sono in percentuale: non sono l'emoglobina
    hb: /F\s?[O0QCMH]|[O0Q][,.;2Z]?\s?H\s?B|MET|SAT/,
    ca: /7[.,]4/,
    na: /GAP/, k: /GAP/, cl: /GAP/
};

//I decimali si perdono facilmente: questi valori sono sempre stampati con la virgola
const SEMPRE_DECIMALE = ["ph", "k", "lattato", "hb", "ca"];

const pulisci = s => s.toUpperCase().replace(/[₂²]/g, "2").replace(/[₃³]/g, "3").replace(/[⁺]/g, "+").replace(/[⁻−–—]/g, "-");

//Primo numero dopo l'etichetta, saltando parentesi e intervalli di riferimento
function primoNumero(testo) {
    let s = testo.replace(/[([{][^)\]}]*[)\]}]/g, " ");
    let corretto = false;
    s = s.replace(/(?<=\d[.,]?)[OQ](?![A-Z])|(?<![A-Z])[OQ](?=[.,]\d)/g, () => { corretto = true; return "0"; })
        .replace(/(?<=\d[.,]?)[IL|](?![A-Z])|(?<![A-Z\d])[IL|](?=[.,]?\d)/g, () => { corretto = true; return "1"; });
    const intervallo = /\d+([.,]\d+)?\s?-\s?\d+([.,]\d+)?/g;
    if (/\d/.test(s.replace(intervallo, " "))) s = s.replace(intervallo, " ");
    else if (intervallo.test(s)) return null;
    const m = s.match(/\d{1,5}(\s?[.,]\s?\d{1,3}(?!\d))?/);
    return m ? { grezzo: m[0].replace(/\s/g, "").replace(",", "."), corretto, resto: s.slice(m.index + m[0].length) } : null;
}

//Perché un valore è incerto. Il motivo viene mostrato, e quel valore va confermato a mano.
const MOTIVI = {
    carattere: "Un carattere si leggeva male.",
    virgola: "La virgola non si vedeva: l'ho messa io.",
    unita: "Valore insolito: controlla anche l'unità di misura.",
    discorde: "Due letture della foto hanno dato risultati diversi.",
    unica: "L'ho trovato in una sola lettura su due.",
    sbiadito: "Il numero è poco leggibile.",
    pf: "Non letta: ricavata dal rapporto P/F stampato.",
    vicina: "Letta da una riga vicina.",
    impossibile: "Troppo alta per l'ossigeno respirato.",
    terna: "pH, PaCO₂ e HCO₃⁻ non tornano tra loro.",
    critico: "Valore critico: se è vero cambia tutto."
};

//Trasforma il numero letto in un valore plausibile; dubbio = motivo per cui va confermato, o falso
function interpreta(k, letto) {
    if (k !== "ph" && /\.\d{3}/.test(letto.grezzo)) return null;            //due numeri attaccati
    if (k === "fio2" && /^\s?(°|º|['*]?\s?C\b)/.test(letto.resto)) return null;  //è la temperatura
    let x = Number(letto.grezzo), dubbio = letto.corretto && (letto.corretto === true ? "carattere" : letto.corretto);
    const intero = !letto.grezzo.includes(".");
    if (k === "ph" && intero && /^[678]\d{2,3}$/.test(letto.grezzo)) { x = Number("0." + letto.grezzo) * 10; dubbio = "virgola"; }
    if (k === "paco2" || k === "pao2") {
        if (/^\s*K\s?P\s?A/.test(letto.resto)) x = Math.round(x * 75.006) / 10;
        else if (k === "paco2" && x < 12) dubbio = "unita";   //forse kPa senza unità leggibile
    }
    if (k === "fio2" && x <= 1) x *= 100;
    if (k === "albumina" && x > 10) x /= 10;
    //Unità diverse da quelle del calcolatore: l'unità stampata decide la conversione
    let gia = false;
    if (k === "hb") {
        if (/^\s*%/.test(letto.resto)) return null;
        if (/^\s*G\s?\/\s?[L1I|]/.test(letto.resto)) { x /= 10; gia = true; }
        else if (/^\s*M\s?M/.test(letto.resto)) { x = Math.round(x * 16.11) / 10; dubbio = "unita"; }
    }
    if (k === "ca") {
        if (/^\s*M\s?G/.test(letto.resto)) { x = Math.round(x / 4.008 * 100) / 100; dubbio = "unita"; }
        else if (intero && x >= 30) { x /= 100; dubbio = "virgola"; }
        else if (x > 3) dubbio = "unita";
    }
    if (k === "glicemia") {
        if (/^\s*M\s?M/.test(letto.resto)) { x = Math.round(x * 18.016); dubbio = dubbio || "unita"; }
        else if (x < 40) dubbio = "unita";
    }
    const min = k === "fio2" ? 15 : PLAUSIBILE[k][0], max = k === "fio2" ? 100 : PLAUSIBILE[k][1];
    if (intero && x > max && x / 10 >= min && x / 10 <= max) { x /= 10; dubbio = "virgola"; }
    if (intero && !gia && SEMPRE_DECIMALE.includes(k)) {
        if (x >= 10 && x / 10 >= min && !["hb", "ca"].includes(k)) x /= 10;   //gli analizzatori stampano sempre la virgola: 11 è 1,1
        dubbio = "virgola";
    }
    if (x < min || x > max) return null;
    return { valore: Math.round(x * 1000) / 1000, dubbio };
}

//righe: elenco di stringhe. Restituisce { valori: { k: { valore, dubbio, riga } }, venoso }
function leggiReferto(righe) {
    const valori = {}, testo = righe.map(pulisci);
    testo.forEach((s, i) => {
        for (const k in ETICHETTE) {
            const m = s.match(ETICHETTE[k]);
            if (!m || (ESCLUDI[k] && ESCLUDI[k].test(s))) continue;
            const standard = k === "hco3" && /ST/.test(s.slice(m.index + m[0].length, m.index + m[0].length + 10));
            if (valori[k] && !(valori[k].standard && !standard)) continue;
            //Se sulla stessa riga c'è un secondo parametro, il numero va cercato prima di quello
            let coda = s.slice(m.index + m[0].length), fine = coda.length;
            for (const a in ETICHETTE) if (a !== k) { const q = coda.match(ETICHETTE[a]); if (q && q.index < fine && /\d/.test(coda.slice(0, q.index))) fine = q.index; }
            coda = coda.slice(0, fine);
            //Pedici e apici letti male restano attaccati all'etichetta ("HCO37(P)"): si saltano, se il valore viene dopo
            const attaccato = coda.match(/^[^\s]+/);
            if (["hco3", "fio2", "paco2", "pao2"].includes(k) && attaccato && !/\d[.,]\d/.test(attaccato[0]) && primoNumero(coda.slice(attaccato[0].length))) coda = coda.slice(attaccato[0].length);
            let letto = primoNumero(coda), riga = i;
            //Valore andato a capo: la riga dopo deve iniziare con un numero
            if (!letto && !/\d/.test(coda) && /^\W*\d/.test(testo[i + 1] || "")) { letto = primoNumero(testo[i + 1]); riga = i + 1; }
            //La FiO2 sta nell'intestazione, spesso la parte più storta: il valore può finire sulla riga vicina
            if (!letto && k === "fio2") for (const v of [i - 1, i + 1]) if (!letto && /^\W*\d{2,3}([.,]\d)?\s?%\W*$/.test(testo[v] || "")) { letto = primoNumero(testo[v]); letto.corretto = "vicina"; riga = v; }
            const v = letto && interpreta(k, letto);
            if (v) valori[k] = Object.assign(v, { riga, standard, grezzo: letto.grezzo });
        }
    });
    //Se la FiO2 non si legge, o non torna con il rapporto P/F stampato, si ricava da quello
    const pf = testo.findIndex(s => /[O0Q].{0,8}[\/I|]\s?F\s?[I1L|]?[O0Q]/.test(s) && /P/.test(s));
    if (valori.pao2 && pf >= 0) {
        const m = testo[pf].match(/\s(\d{1,3}([.,]\d{1,2})?)(?=\s|$)/), q = m && Number(m[1].replace(",", ".")), x = q && Math.round(valori.pao2.valore / (q < 10 ? q : q / 100));
        if (x >= 20 && x <= 100 && (!valori.fio2 || Math.abs(valori.fio2.valore - x) > 3)) valori.fio2 = { valore: x, dubbio: "pf", riga: pf, ricavata: true };
    }
    const tutto = testo.join("\n"), venoso = /VENOS|VENOUS|CAPILLAR/.test(tutto) && !/ARTERIOS|ARTERIAL/.test(tutto);
    return { valori, venoso };
}

//Unisce due letture della stessa foto. Se non concordano il valore è dubbio e si tiene
//la combinazione di pH, PaCO2 e HCO3 che rispetta meglio l'equazione di Henderson-Hasselbalch.
function unisci(a, b) {
    const valori = {}, alternative = {};
    for (const k in ETICHETTE) {
        const x = a.valori[k], y = b.valori[k];
        if (!x && !y) continue;
        if (x && y && x.valore === y.valore) valori[k] = Object.assign({}, x, { dubbio: x.dubbio && y.dubbio && x.dubbio });
        else {
            //Se una delle due ha solo perso la virgola (13 e 1,3) vale l'altra
            const virgola = x && y && Math.abs(x.valore - 10 * y.valore) < 0.001;
            valori[k] = Object.assign({}, virgola ? y : x || y, { dubbio: x && y ? "discorde" : (x || y).dubbio || "unica" });
            if (x && y) alternative[k] = [x, y];
        }
    }
    const terna = ["ph", "paco2", "hco3"];
    if (terna.every(k => valori[k]) && terna.some(k => alternative[k])) {
        let migliore = Infinity, scelta = null;
        const di = k => alternative[k] || [valori[k]];
        for (const p of di("ph")) for (const c of di("paco2")) for (const h of di("hco3")) {
            const scarto = Math.abs(phCalcolato(c.valore, h.valore) - p.valore);
            if (scarto < migliore) { migliore = scarto; scelta = [p, c, h]; }
        }
        terna.forEach((k, i) => { valori[k] = Object.assign({}, scelta[i], { dubbio: valori[k].dubbio }); });
    }
    return { valori, venoso: a.venoso || b.venoso };
}

//Controllo finale: se i tre valori non tornano tra loro, almeno uno è letto male
function controlla(r) {
    const { ph, paco2, hco3 } = r.valori;
    //PaO2 impossibile per l'ossigeno respirato: quasi sempre una virgola persa
    const { pao2, fio2 } = r.valori;
    if (pao2 && fio2 && pao2.valore > fio2.valore * 7.2) { pao2.dubbio = "impossibile"; if (Number.isInteger(pao2.valore)) pao2.valore /= 10; }
    r.incoerente = !!(ph && paco2 && hco3 && Math.abs(phCalcolato(paco2.valore, hco3.valore) - ph.valore) > 0.04);
    if (r.incoerente) [ph, paco2, hco3].forEach(v => { v.dubbio = v.dubbio || "terna"; });
    //Valori da emergenza: una lettura sbagliata qui farebbe danni, quindi si confermano sempre
    const critici = { ph: x => x < 7.2 || x > 7.6, k: x => x >= 6 || x <= 2.5, na: x => x < 125 || x > 160, paco2: x => x > 70, pao2: x => x < 45, lattato: x => x >= 4, hb: x => x < 7, ca: x => x < 0.9 || x > 1.6, glicemia: x => x < 70 || x >= 400 };
    for (const k in critici) if (r.valori[k] && !r.valori[k].dubbio && critici[k](r.valori[k].valore)) r.valori[k].dubbio = "critico";
    return r;
}

/* ---------- 2. Lettura della foto ---------- */

let lettore = null;

function caricaLettore(avanzamento) {
    lettore = lettore || new Promise((ok, no) => {
        const s = document.createElement("script");
        s.src = "ocr/tesseract.min.js";
        s.onload = ok;
        s.onerror = () => no(new Error("lettore non disponibile"));
        document.head.append(s);
    }).then(() => {
        const base = new URL("ocr/", location.href).href;
        return Tesseract.createWorker("eng", 1, {
            workerPath: base + "worker.min.js", corePath: base + "tesseract-core-simd-lstm.wasm.js", langPath: base.replace(/\/$/, ""),
            logger: m => lettore.avanzamento && lettore.avanzamento(m)
        });
    });
    lettore.avanzamento = avanzamento;
    lettore.catch(() => { lettore = null; });
    return lettore;
}

//Disegna l'immagine a una misura adatta alla lettura, ruotata di un multiplo di 90 gradi
function inTela(img, quarti) {
    const scala = Math.min(2.5, 2600 / Math.max(img.width, img.height));
    const w = Math.round(img.width * scala), h = Math.round(img.height * scala);
    const c = document.createElement("canvas");
    c.width = quarti % 2 ? h : w; c.height = quarti % 2 ? w : h;
    const g = c.getContext("2d", { willReadFrequently: true });
    g.translate(c.width / 2, c.height / 2);
    g.rotate(quarti * Math.PI / 2);
    g.imageSmoothingQuality = "high";
    g.drawImage(img, -w / 2, -h / 2, w, h);
    return c;
}

//Toglie ombre e luce irregolare dividendo ogni punto per la luminosità della carta intorno.
//Con netto = true il risultato è solo bianco e nero.
function prepara(tela, netto) {
    const w = tela.width, h = tela.height, g = tela.getContext("2d"), im = g.getImageData(0, 0, w, h), d = im.data;
    const grigio = new Float32Array(w * h), somma = new Float64Array((w + 1) * (h + 1));
    for (let i = 0; i < w * h; i++) grigio[i] = 0.3 * d[4 * i] + 0.59 * d[4 * i + 1] + 0.11 * d[4 * i + 2];
    for (let y = 0; y < h; y++) {
        let riga = 0;
        for (let x = 0; x < w; x++) { riga += grigio[y * w + x]; somma[(y + 1) * (w + 1) + x + 1] = somma[y * (w + 1) + x + 1] + riga; }
    }
    const r = Math.round(Math.max(w, h) / 50);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const x0 = Math.max(0, x - r), x1 = Math.min(w, x + r + 1), y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1), W = w + 1;
        const media = (somma[y1 * W + x1] - somma[y0 * W + x1] - somma[y1 * W + x0] + somma[y0 * W + x0]) / ((x1 - x0) * (y1 - y0));
        const q = grigio[y * w + x] / (media + 1), i = 4 * (y * w + x);
        d[i] = d[i + 1] = d[i + 2] = netto ? (q < 0.82 ? 0 : 255) : Math.max(0, Math.min(255, (q - 0.45) / 0.5 * 255));
        d[i + 3] = 255;
    }
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    c.getContext("2d").putImageData(im, 0, 0);
    return c;
}

//Copia ridotta in cui ogni punto vale il suo canale più scuro: la carta resta chiara, guanti e sfondo no
function miniatura(tela, lato) {
    const f = Math.min(1, lato / Math.max(tela.width, tela.height)), w = Math.round(tela.width * f), h = Math.round(tela.height * f);
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const g = c.getContext("2d");
    g.imageSmoothingQuality = "high";
    g.drawImage(tela, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h).data, p = new Uint8Array(w * h);
    for (let i = 0; i < p.length; i++) p[i] = Math.min(d[4 * i], d[4 * i + 1], d[4 * i + 2]);
    return { w, h, p, f };
}

//Cerca il foglio: la zona chiara più grande. Fuori dal foglio mette bianco e ritaglia.
function isolaFoglio(tela) {
    const { w, h, p, f } = miniatura(tela, 320), storia = new Array(256).fill(0);
    p.forEach(x => storia[x]++);
    //Soglia di Otsu tra chiaro e scuro
    let tot = 0, sb = 0, nb = 0, migliore = -1, soglia = 128;
    storia.forEach((q, i) => { tot += q * i; });
    for (let i = 0; i < 256; i++) {
        nb += storia[i]; sb += storia[i] * i;
        if (!nb || nb === p.length) continue;
        const v = nb * (p.length - nb) * Math.pow(sb / nb - (tot - sb) / (p.length - nb), 2);
        if (v > migliore) { migliore = v; soglia = i; }
    }
    const zona = new Int32Array(w * h), aree = [0];
    for (let s = 0; s < p.length; s++) {
        if (zona[s] || p[s] <= soglia) continue;
        const id = aree.length, pila = [s];
        aree.push(0); zona[s] = id;
        while (pila.length) {
            const i = pila.pop(), x = i % w;
            aree[id]++;
            for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < p.length && !zona[j] && p[j] > soglia) { zona[j] = id; pila.push(j); }
        }
    }
    const id = aree.indexOf(Math.max(...aree));
    if (aree[id] < p.length * 0.15) return tela;
    //Per ogni riga il foglio va dal primo all'ultimo punto chiaro: così il testo scuro resta dentro
    const bordi = [];
    let x0 = w, x1 = 0, y0 = h, y1 = 0;
    for (let y = 0; y < h; y++) {
        let a = -1, b = -1;
        for (let x = 0; x < w; x++) if (zona[y * w + x] === id) { if (a < 0) a = x; b = x; }
        bordi.push([a, b]);
        if (a >= 0) { x0 = Math.min(x0, a); x1 = Math.max(x1, b); y0 = Math.min(y0, y); y1 = y; }
    }
    const c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true }), k = 1 / f;
    const larga = (x1 - x0 + 1) * k, alta = (y1 - y0 + 1) * k, ingrandisci = Math.min(2, Math.max(1, 1600 / larga), 3000 / alta);
    c.width = Math.round(larga * ingrandisci); c.height = Math.round(alta * ingrandisci);
    g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
    g.imageSmoothingQuality = "high";
    g.beginPath();
    for (let y = y0; y <= y1; y++) if (bordi[y][0] >= 0) g.rect((bordi[y][0] - x0) * k * ingrandisci, (y - y0) * k * ingrandisci - 1, (bordi[y][1] - bordi[y][0] + 1) * k * ingrandisci, k * ingrandisci + 2);
    g.clip();
    g.drawImage(tela, x0 * k, y0 * k, larga, alta, 0, 0, c.width, c.height);
    return c;
}

//Raddrizza le righe. Su un foglio curvo o ripreso di sbieco la pendenza cambia dall'alto al basso:
//cerca, a più altezze, le pendenze che rendono più netta l'alternanza tra righe di testo e spazi.
const NODI = 7;
function raddrizza(tela, giaGirata) {
    const { w, h, p } = miniatura(prepara(tela, true), 1000), punti = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (p[y * w + x] < 128) punti.push(x - w / 2, y);
    if (punti.length < 1000) return tela;
    const profilo = new Float32Array(h * 2);
    const nettezza = nodi => {
        profilo.fill(0);
        for (let i = 0; i < punti.length; i += 2) {
            const y = punti[i + 1], u = y / h * (NODI - 1), n0 = Math.floor(u);
            const q = Math.round(y - (nodi[n0] + (nodi[n0 + 1] - nodi[n0]) * (u - n0)) * punti[i] + h / 2);
            if (q >= 0 && q < profilo.length) profilo[q]++;
        }
        let s = 0;
        for (let i = 1; i < profilo.length; i++) s += (profilo[i] - profilo[i - 1]) ** 2;
        return s;
    };
    const lineare = (a, b) => Array.from({ length: NODI }, (_, i) => a + (b - a) * i / (NODI - 1));
    let m = { s: nettezza(lineare(0, 0)), a: 0, b: 0, nodi: lineare(0, 0) };
    const prova = (nodi, a, b) => { const s = nettezza(nodi); if (s > m.s) m = { s, a, b, nodi }; };
    for (let a = -0.2; a <= 0.201; a += 0.02) for (let b = -0.2; b <= 0.201; b += 0.02) prova(lineare(a, b), a, b);
    for (const passo of [0.01, 0.005]) { const { a, b } = m; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) prova(lineare(a + i * passo, b + j * passo), a + i * passo, b + j * passo); }
    for (const passo of [0.02, 0.01, 0.005, 0.0025]) for (let giro = 0; giro < 2; giro++) for (let i = 0; i < NODI; i++) for (const verso of [-1, 1]) {
        const nodi = m.nodi.slice();
        nodi[i] += verso * passo;
        prova(nodi, m.a, m.b);
    }
    if (m.nodi.every(x => Math.abs(x) < 0.002)) return tela;
    //Se tutto il foglio è inclinato, prima lo ruota davvero e poi rifinisce
    const inclinazione = (m.a + m.b) / 2;
    if (!giaGirata && Math.abs(inclinazione) > 0.035) {
        const r = document.createElement("canvas"), g = r.getContext("2d", { willReadFrequently: true });
        r.width = tela.width; r.height = tela.height;
        g.fillStyle = "#fff"; g.fillRect(0, 0, r.width, r.height);
        g.translate(r.width / 2, r.height / 2); g.rotate(-Math.atan(inclinazione)); g.translate(-r.width / 2, -r.height / 2);
        g.imageSmoothingQuality = "high";
        g.drawImage(tela, 0, 0);
        return raddrizza(r, true);
    }
    //Ridisegna a colonne sottili: tra un nodo e l'altro lo spostamento verticale è lineare in y
    const c = document.createElement("canvas"), W = tela.width, H = tela.height, g = c.getContext("2d", { willReadFrequently: true });
    c.width = W; c.height = H;
    g.fillStyle = "#fff"; g.fillRect(0, 0, W, H);
    g.imageSmoothingQuality = "high";
    const fascia = H / (NODI - 1);
    for (let x = 0; x < W; x += 2) for (let i = 0; i < NODI - 1; i++) {
        const y0 = i * fascia, d0 = y0 - m.nodi[i] * (x + 1 - W / 2), d1 = y0 + fascia - m.nodi[i + 1] * (x + 1 - W / 2);
        if (d1 > d0) g.drawImage(tela, x, y0, 2, fascia, x, d0, 2, d1 - d0 + 0.5);
    }
    return c;
}

//Rimette insieme le righe dalla posizione delle parole: tra etichetta e valore c'è molto spazio
//e il lettore spesso li considera righe diverse
function componiRighe(parole) {
    const alte = parole.map(p => p.bbox.y1 - p.bbox.y0).sort((a, b) => a - b), media = alte[alte.length >> 1] || 20, righe = [];
    const centro = p => (p.bbox.y0 + p.bbox.y1) / 2;
    parole.filter(p => p.bbox.y1 - p.bbox.y0 < media * 2.5).sort((a, b) => centro(a) - centro(b)).forEach(p => {
        const u = righe[righe.length - 1];
        if (u && centro(p) - u.y < media * 0.6) { u.parole.push(p); u.y += (centro(p) - u.y) / u.parole.length; }
        else righe.push({ y: centro(p), parole: [p] });
    });
    return righe.map(r => {
        r.parole.sort((a, b) => a.bbox.x0 - b.bbox.x0);
        const f = (k, g) => g(...r.parole.map(p => p.bbox[k]));
        return { parole: r.parole, text: r.parole.map(p => p.text).join(" "), bbox: { x0: f("x0", Math.min), y0: f("y0", Math.min), x1: f("x1", Math.max), y1: f("y1", Math.max) } };
    });
}

async function leggiTela(worker, tela) {
    const { data } = await worker.recognize(tela, {}, { text: true, blocks: true });
    const righe = componiRighe((data.blocks || []).flatMap(b => b.paragraphs.flatMap(p => p.lines.flatMap(l => l.words))));
    const r = leggiReferto(righe.map(l => l.text));
    for (const k in r.valori) {
        const v = r.valori[k], riga = righe[v.riga], cifre = x => x.replace(/\D/g, "");
        v.riquadro = riga.bbox;
        //Quanto il lettore è sicuro del numero, da 0 a 100
        const parola = v.grezzo && riga.parole.find(p => cifre(p.text) === cifre(v.grezzo));
        if (!v.dubbio && (!parola || parola.confidence < 70)) v.dubbio = "sbiadito";
    }
    r.testo = righe.map(l => l.text).join("\n");
    return r;
}

async function leggiFoto(file, avanzamento) {
    const url = URL.createObjectURL(file);
    try {
        const img = new Image();
        img.src = url;
        await img.decode();
        const worker = await caricaLettore(m => { if (m.status === "recognizing text") avanzamento(m.progress); });
        await worker.setParameters({ tessedit_pageseg_mode: "6", preserve_interword_spaces: "1" });
        const quanti = r => Object.keys(r.valori).length;
        let tela = null, prima = null;
        //Se la foto è storta di 90 o 180 gradi si riprova girandola
        for (const quarti of [0, 1, 3, 2]) {
            const t = raddrizza(isolaFoglio(inTela(img, quarti))), r = await leggiTela(worker, prepara(t, false));
            if (!prima || quanti(r) > quanti(prima)) { prima = r; tela = t; }
            if (quanti(prima) >= 3) break;
        }
        let r = unisci(prima, await leggiTela(worker, prepara(tela, true)));
        //Se manca qualcosa, terza lettura cercando parole sparse invece di un blocco di testo
        if (["ph", "paco2", "pao2", "hco3", "fio2", "na", "k", "cl", "lattato", "hb", "ca", "glicemia"].some(k => !r.valori[k] || r.valori[k].ricavata)) {
            await worker.setParameters({ tessedit_pageseg_mode: "11" });
            const altra = await leggiTela(worker, prepara(tela, false));
            for (const k in altra.valori) if (!r.valori[k] || (r.valori[k].ricavata && !altra.valori[k].ricavata)) r.valori[k] = Object.assign(altra.valori[k], { dubbio: altra.valori[k].dubbio || "unica" });
        }
        r = controlla(r);
        r.tela = tela;
        r.testo = prima.testo;
        return r;
    } finally { URL.revokeObjectURL(url); }
}

/* ---------- 3. Interfaccia ---------- */

if (typeof document !== "undefined") {
    const $ = id => document.getElementById(id);
    const stato = (testo, errore) => { $("foto-stato").textContent = testo; $("foto-stato").classList.toggle("errore", !!errore); };
    const chiudi = () => { $("verifica").hidden = true; $("verifica").innerHTML = ""; };

    //Pezzo di foto con la riga da cui viene il valore, per confrontarla a colpo d'occhio
    const ritaglio = (tela, b) => {
        const m = (b.y1 - b.y0) * 0.4, y = Math.max(0, b.y0 - m), h = Math.min(tela.height, b.y1 + m) - y;
        const x = Math.max(0, b.x0 - m), w = Math.min(tela.width, b.x1 + m) - x, c = document.createElement("canvas");
        c.width = w; c.height = h;
        c.getContext("2d").drawImage(tela, x, y, w, h, 0, 0, w, h);
        c.setAttribute("role", "img");
        c.setAttribute("aria-label", "Riga del referto fotografato");
        return c;
    };

    //Mostra i valori letti; entrano nel calcolatore solo dopo la conferma
    const mostra = (r, righe) => {
        const trovati = Object.keys(ETICHETTE).filter(k => r.valori[k]), utili = ["ph", "paco2", "pao2", "hco3", "na", "k", "cl", "lattato", "hb", "ca", "glicemia"];
        if (!trovati.length) {
            chiudi();
            stato(r.tela ? "Non sono riuscito a leggere nessun valore. Riprova più da vicino, con il foglio piatto e senza ombre, inquadrando solo la stampa." : "In questo testo non trovo valori di emogas.", true);
            return;
        }
        stato("");
        const box = $("verifica"), mancano = utili.filter(k => !r.valori[k]);
        box.innerHTML = `<h2 tabindex="-1">Controlla i valori letti</h2>
            <p>Confronta ogni numero con il referto: una virgola persa cambia la diagnosi.</p>
            ${r.incoerente ? "<p class=\"attenzione\"><b>pH, PaCO₂ e HCO₃⁻ non tornano tra loro</b>: almeno uno è probabilmente letto male.</p>" : ""}
            ${r.venoso ? "<p class=\"attenzione\"><b>Il campione sembra venoso o capillare</b>: lascio vuota la PaO₂, perché non dice nulla sui polmoni.</p>" : ""}
            <div class="letti"></div>
            ${mancano.length ? `<p><b>Non trovati:</b> ${mancano.map(k => NOMI[k]).join(", ")}. Se ci sono sul referto, li aggiungi a mano dopo.</p>` : ""}
            <p id="restano" role="status"></p>
            <div class="azioni"><button type="button" class="primario" id="usa">Usa questi valori</button><button type="button" id="annulla">Annulla</button></div>`;
        const elenco = box.querySelector(".letti");
        const conta = () => {
            const q = elenco.querySelectorAll(".dubbio").length;
            $("usa").disabled = q > 0;
            $("restano").textContent = q ? (q === 1 ? "Resta un valore" : `Restano ${q} valori`) + " da confermare." : "Tutti i valori incerti sono confermati.";
        };
        const aggiungi = (k, v, motivo) => {
            const d = document.createElement("div");
            d.className = "letto" + (motivo ? " dubbio" : "");
            d.innerHTML = `<label for="l-${k}">${NOMI[k]}</label><input id="l-${k}" data-k="${k}" type="text" inputmode="decimal" autocomplete="off" value="${v ? String(v.valore).replace(".", ",") : ""}">`;
            const input = d.querySelector("input");
            if (v && r.tela) d.append(ritaglio(r.tela, v.riquadro));
            else if (v) { const p = document.createElement("code"); p.textContent = righe[v.riga]; d.append(p); }
            if (motivo) {
                const c = document.createElement("div");
                c.className = "conferma";
                c.innerHTML = `<span><b>Da confermare.</b> ${motivo}</span>` + (k === "fio2" && !v ? "<button type=\"button\">Aria ambiente (21%)</button>" : "<button type=\"button\">È giusto</button>");
                d.append(c);
                const conferma = () => { d.classList.replace("dubbio", "confermato"); c.innerHTML = "<span>Confermato</span>"; conta(); };
                c.querySelector("button").addEventListener("click", () => { if (!input.value.trim()) input.value = "21"; conferma(); });
                //Correggere il numero a mano vale come conferma, se è un valore possibile
                input.addEventListener("change", () => {
                    const x = Number(input.value.trim().replace(",", ".")), y = k === "fio2" && x > 1 ? x / 100 : x;
                    if (input.value.trim() && y >= PLAUSIBILE[k][0] && y <= PLAUSIBILE[k][1] && d.classList.contains("dubbio")) conferma();
                });
            }
            elenco.append(d);
        };
        trovati.filter(k => !(k === "pao2" && r.venoso)).forEach(k => aggiungi(k, r.valori[k], r.valori[k].dubbio && MOTIVI[r.valori[k].dubbio]));
        if (!r.valori.fio2 && r.valori.pao2 && !r.venoso) aggiungi("fio2", null, "Non trovata sul referto. Se il paziente è in ossigeno scrivi la percentuale.");
        conta();
        box.hidden = false;
        $("annulla").addEventListener("click", chiudi);
        $("usa").addEventListener("click", () => {
            const valori = {};
            elenco.querySelectorAll("input").forEach(i => { if (i.value.trim()) valori[i.dataset.k] = i.value.trim(); });
            chiudi();
            $("incolla").value = "";
            inserisciValori(valori);
        });
        box.querySelector("h2").focus({ preventScroll: true });
        box.scrollIntoView({ block: "start" });
    };

    $("foto").addEventListener("change", async e => {
        const file = e.target.files[0];
        e.target.value = "";
        if (!file) return;
        chiudi();
        $("foto").disabled = true;
        stato("Preparo il lettore. La prima volta scarica circa 5 MB.");
        try { mostra(await leggiFoto(file, p => stato(`Leggo la foto… ${Math.round(p * 100)}%`))); }
        catch (err) {
            console.error(err);
            stato(err && err.name === "EncodingError" ? "Non riesco ad aprire questa immagine. Prova con una foto JPG o PNG." : "La lettura della foto non è partita. Controlla la connessione, oppure usa il testo incollato qui sotto.", true);
        }
        $("foto").disabled = false;
    });
    $("leggi-testo").addEventListener("click", () => {
        const righe = $("incolla").value.split(/\r?\n/).filter(x => x.trim());
        if (!righe.length) return stato("Incolla prima il testo del referto.", true);
        mostra(controlla(leggiReferto(righe)), righe);
    });
}

if (typeof module !== "undefined") module.exports = { leggiReferto, unisci, controlla };
