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

//Cancella le linee delle tabelle da una tela già preparata: il lettore altrimenti salta il contenuto delle celle.
//Una linea è un tratto scuro continuo molto più grande di una lettera.
function togliLinee(tela) {
    const w = tela.width, h = tela.height, g = tela.getContext("2d"), im = g.getImageData(0, 0, w, h), d = im.data;
    const scuro = new Uint8Array(w * h), pila = new Int32Array(w * h), limite = Math.max(w, h) * 0.045;
    for (let i = 0; i < scuro.length; i++) scuro[i] = d[4 * i] < 150 ? 1 : 0;
    for (let s = 0; s < scuro.length; s++) {
        if (scuro[s] !== 1) continue;
        let n = 0, x0 = w, x1 = 0, y0 = h, y1 = 0;
        pila[n++] = s; scuro[s] = 2;
        for (let k = 0; k < n; k++) {
            const i = pila[k], x = i % w, y = (i - x) / w;
            if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
            for (let b = Math.max(0, y - 1); b <= Math.min(h - 1, y + 1); b++) for (let a = Math.max(0, x - 1); a <= Math.min(w - 1, x + 1); a++) { const j = b * w + a; if (scuro[j] === 1) { scuro[j] = 2; pila[n++] = j; } }
        }
        if (x1 - x0 < limite && y1 - y0 < limite) continue;
        for (let k = 0; k < n; k++) {
            const x = pila[k] % w, y = (pila[k] - x) / w;
            for (let b = Math.max(0, y - 2); b <= Math.min(h - 1, y + 2); b++) for (let a = Math.max(0, x - 2); a <= Math.min(w - 1, x + 2); a++) { const j = 4 * (b * w + a); d[j] = d[j + 1] = d[j + 2] = 255; }
        }
    }
    g.putImageData(im, 0, 0);
    return tela;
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

//Spiana un foglio incurvato: la pendenza delle righe cambia anche da sinistra a destra.
//La misura in tante finestre, la descrive con una superficie liscia e segue le righe punto per punto.
function spiana(tela) {
    const { w, h, p } = miniatura(prepara(tela, true), 1000), COLONNE = 11, RIGHE = 13, misure = [];
    const lw = w / 6, lh = h / 8;
    for (let r = 0; r < RIGHE; r++) for (let c = 0; c < COLONNE; c++) {
        const x0 = Math.round((w - lw) * c / (COLONNE - 1)), y0 = Math.round((h - lh) * r / (RIGHE - 1)), xc = x0 + lw / 2, punti = [];
        for (let y = y0; y < y0 + lh && y < h; y++) for (let x = x0; x < x0 + lw && x < w; x++) if (p[y * w + x] < 140) punti.push(x - xc, y - y0);
        if (punti.length < 300) continue;
        let somma = 0, n = 0, meglio = 0, pendenza = 0;
        for (let s = -0.24; s <= 0.2401; s += 0.01) {
            const file = new Float32Array(Math.ceil(lh + lw * 0.5) + 4), m = lw * 0.25;
            for (let i = 0; i < punti.length; i += 2) file[Math.round(punti[i + 1] - s * punti[i] + m)]++;
            let v = 0;
            for (let i = 1; i < file.length; i++) v += (file[i] - file[i - 1]) ** 2;
            somma += v; n++;
            if (v > meglio) { meglio = v; pendenza = s; }
        }
        const nettezza = meglio / (somma / n) - 1;
        if (nettezza > 0.25 && Math.abs(pendenza) < 0.235) misure.push({ x: xc / w * 2 - 1, y: (y0 + lh / 2) / h * 2 - 1, s: pendenza, peso: Math.min(2, nettezza) });
    }
    if (misure.length < 15) return tela;
    //Minimi quadrati con pesi che scartano via via le finestre fuori posto
    const base = (x, y) => [1, x, y, x * x, x * y, y * y, x * x * x, x * x * y, x * y * y, y * y * y], N = 10;
    let k = null;
    for (let giro = 0; giro < 8; giro++) {
        const A = Array.from({ length: N }, (_, i) => { const v = new Array(N + 1).fill(0); v[i] = i > 5 ? 0.2 : i ? 0.1 : 0; return v; });
        for (const m of misure) {
            const b = base(m.x, m.y), e = k ? m.s - b.reduce((t, v, i) => t + v * k[i], 0) : 0, q = m.peso / (1 + (e / 0.02) ** 2);
            for (let i = 0; i < N; i++) { for (let j = 0; j < N; j++) A[i][j] += q * b[i] * b[j]; A[i][N] += q * b[i] * m.s; }
        }
        for (let i = 0; i < N; i++) {
            let z = i;
            for (let r = i; r < N; r++) if (Math.abs(A[r][i]) > Math.abs(A[z][i])) z = r;
            [A[i], A[z]] = [A[z], A[i]];
            for (let r = 0; r < N; r++) if (r !== i) { const f = A[r][i] / A[i][i]; for (let j = i; j <= N; j++) A[r][j] -= f * A[i][j]; }
        }
        k = A.map((v, i) => v[N] / v[i]);
    }
    const pendenza = (x, y) => Math.max(-0.25, Math.min(0.25, base(x / w * 2 - 1, y / h * 2 - 1).reduce((t, v, i) => t + v * k[i], 0)));
    if (Math.max(...misure.map(m => Math.abs(pendenza((m.x + 1) * w / 2, (m.y + 1) * h / 2)))) < 0.012) return tela;
    //Altezza di partenza → percorso della riga, dal centro verso i lati
    const PASSO = 8, nx = Math.ceil(w / PASSO) + 1, margine = Math.ceil(w * 0.06), ny = Math.ceil((h + 2 * margine) / PASSO) + 1, via = new Float32Array(nx * ny), centro = nx >> 1;
    for (let j = 0; j < ny; j++) {
        const y0 = j * PASSO - margine;
        via[j * nx + centro] = y0;
        for (const verso of [1, -1]) {
            let y = y0;
            for (let i = centro; i + verso >= 0 && i + verso < nx; i += verso) { y += verso * PASSO * pendenza((i + verso / 2) * PASSO, Math.max(0, Math.min(h, y))); via[j * nx + i + verso] = y; }
        }
    }
    const f = tela.width / w, W = tela.width, H = tela.height, m = Math.round(margine * f), H2 = H + 2 * m;
    const da = tela.getContext("2d").getImageData(0, 0, W, H).data, c = document.createElement("canvas");
    c.width = W; c.height = H2;
    const g = c.getContext("2d", { willReadFrequently: true }), im = g.createImageData(W, H2), a = im.data;
    a.fill(255);
    for (let y = 0; y < H2; y++) {
        const v = y / f / PASSO, j = Math.min(ny - 2, Math.floor(v)), fv = v - j;
        for (let x = 0; x < W; x++) {
            const u = x / f / PASSO, i = Math.min(nx - 2, Math.floor(u)), fu = u - i, o = j * nx + i;
            const sy = ((via[o] * (1 - fu) + via[o + 1] * fu) * (1 - fv) + (via[o + nx] * (1 - fu) + via[o + nx + 1] * fu) * fv) * f, yi = Math.floor(sy);
            if (yi < 0 || yi >= H - 1) continue;
            const t = sy - yi, z = 4 * (yi * W + x), q = 4 * (y * W + x);
            for (let n = 0; n < 3; n++) a[q + n] = da[z + n] * (1 - t) + da[z + 4 * W + n] * t;
        }
    }
    g.putImageData(im, 0, 0);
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
