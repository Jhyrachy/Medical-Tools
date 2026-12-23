/* Lettore di foto comune agli strumenti: raddrizza e pulisce l'immagine, poi la fa leggere a Tesseract nel browser.
   Non sa niente di medicina: restituisce righe di testo, ognuna con la sua posizione nella foto. */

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

//Legge una tela già preparata e restituisce le righe
async function righeDaTela(worker, tela) {
    const { data } = await worker.recognize(tela, {}, { text: true, blocks: true });
    return componiRighe((data.blocks || []).flatMap(b => b.paragraphs.flatMap(p => p.lines.flatMap(l => l.words))));
}

//Pezzo di foto con la riga da cui viene il valore, per confrontarla a colpo d'occhio
function ritaglio(tela, b) {
    const m = (b.y1 - b.y0) * 0.4, y = Math.max(0, b.y0 - m), h = Math.min(tela.height, b.y1 + m) - y;
    const x = Math.max(0, b.x0 - m), w = Math.min(tela.width, b.x1 + m) - x, c = document.createElement("canvas");
    c.width = w; c.height = h;
    c.getContext("2d").drawImage(tela, x, y, w, h, 0, 0, w, h);
    c.setAttribute("role", "img");
    c.setAttribute("aria-label", "Riga del referto fotografato");
    return c;
}
