/* Calcolatori rapidi: tempo di raddoppio del PSA, volumi ecografici, filtrato, conversioni. */
const PMC = "https://pmc.ncbi.nlm.nih.gov/articles/";
const FONTI_MISURE = [
    ["eau", "EAU-EANM-ESTRO-ESUR-ISUP-SIOG Guidelines on Prostate Cancer, aggiornamento limitato marzo 2026.", "https://uroweb.org/guidelines/prostate-cancer", "passaggi"],
    ["howard", "Howard LE, Moreira D, De Hoedt A, et al. Cut-points for PSA doubling time in men with non-metastatic castration-resistant prostate cancer. BJU Int 2017;120(5B):E80–E86. doi:10.1111/bju.13856.", PMC + "PMC5617753/", "passaggi"],
    ["guo", "Guo S, Zhang J, Jiao J, et al. Comparison of prostate volume measured by transabdominal ultrasound and MRI with the radical prostatectomy specimen volume: a retrospective observational study. BMC Urol 2023;23. doi:10.1186/s12894-023-01234-5.", PMC + "PMC10111778/", "passaggi"],
    ["wasserman", "Wasserman NF, Niendorf E, Spilseth B. Measurement of Prostate Volume with MRI (A Guide for the Perplexed): Biproximate Method with Analysis of Precision and Accuracy. Sci Rep 2020;10. doi:10.1038/s41598-019-57046-x.", PMC + "PMC6969030/", "passaggi"],
    ["chang", "Chang WL, Lai SH, Cheng CF, et al. Comparative Effectiveness of Two Models of Point-of-Care Ultrasound for Detection of Post-Void Residual Urine during Acute Ischemic Stroke. Diagnostics 2023;13(15):2599. doi:10.3390/diagnostics13152599.", PMC + "PMC10417127/", "passaggi"],
    ["luts", "EAU Guidelines on the Management of Non-neurogenic Male Lower Urinary Tract Symptoms (LUTS), aggiornamento marzo 2026.", "https://uroweb.org/guidelines/management-of-non-neurogenic-male-luts", "passaggi"],
    ["srh", "EAU Guidelines on Sexual and Reproductive Health, aggiornamento limitato marzo 2026.", "https://uroweb.org/guidelines/sexual-and-reproductive-health", "passaggi"],
    ["esur", "Bertolotto M, Freeman S, Richenberg J, et al. Ultrasound evaluation of varicoceles: systematic literature review and rationale of the ESUR-SPIWG Guidelines and Recommendations. J Ultrasound 2020;23(4):487–507. doi:10.1007/s40477-020-00509-z.", PMC + "PMC7588576/", "passaggi"],
    ["esteves", "Esteves SC. Scrotal Ultrasound in the Infertile Male—A Practical Compass for the Urologist (commento). Int Braz J Urol 2026;52(2). doi:10.1590/S1677-5538.IBJU.2025.9920.1.", PMC + "PMC13124173/", "passaggi"],
    ["inker", "Inker LA, Eneanya ND, Coresh J, et al. New Creatinine- and Cystatin C–Based Equations to Estimate GFR without Race. N Engl J Med 2021;385(19):1737–1749. doi:10.1056/NEJMoa2102953.", PMC + "PMC8822996/", "passaggi"],
    ["rule", "Rule AD. Ten myths regarding estimated glomerular filtration rate. Clin Kidney J 2026;19(12). doi:10.1093/ckj/sfag406.", PMC + "PMC13838326/", "passaggi"]
];
const GIORNO = 864e5, MESE = 30.4375;
//t di Student a due code, 95%, per 1–10 gradi di libertà
const T95 = [12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228];

/* punti: [{ t: giorno (numero), psa }]. Retta dei minimi quadrati su ln(PSA) in mesi: raddoppio = ln 2 / pendenza.
   Si usano i valori degli ultimi 12 mesi (365 giorni) dall'ultimo prelievo; se ne restano meno di 3, tutti. */
function cineticaPSA(punti) {
    const p = punti.slice().sort((a, b) => a.t - b.t), doppi = p.some((x, i) => i && x.t === p[i - 1].t);
    if (doppi) return { errore: "date" };
    if (p.length < 2) return { errore: "pochi" };
    const recenti = p.filter(x => p[p.length - 1].t - x.t <= 365), tutti = recenti.length < 3 && p.length > recenti.length, u = tutti ? p : recenti;
    if (u.length < 2) return { errore: "pochi" };
    const n = u.length, x = u.map(a => (a.t - u[0].t) / MESE), y = u.map(a => Math.log(a.psa)), mx = x.reduce((a, b) => a + b) / n, my = y.reduce((a, b) => a + b) / n;
    const sxx = x.reduce((s, a) => s + (a - mx) ** 2, 0), m = x.reduce((s, a, i) => s + (a - mx) * (y[i] - my), 0) / sxx;
    const mesi = x[n - 1], r = { n, m, mesi, tutti, esclusi: p.length - n, primo: u[0], ultimo: u[n - 1], velocita: (u[n - 1].psa - u[0].psa) / (mesi / 12), vicini: u.some((a, i) => i && a.t - u[i - 1].t < 28), raddoppio: m > 1e-9 ? Math.LN2 / m : null };
    if (n >= 4) {
        const res = y.reduce((s, b, i) => s + (b - my - m * (x[i] - mx)) ** 2, 0), e = Math.sqrt(res / (n - 2) / sxx) * T95[Math.min(n - 2, 10) - 1];
        r.da = m + e > 0 ? Math.LN2 / (m + e) : null;
        r.a = m - e > 1e-9 ? Math.LN2 / (m - e) : null;
    }
    return r;
}
const volume = (a, b, c, k) => a * b * c * k / 1000; //mm → ml
const ELLISSE = Math.PI / 6;
//CKD-EPI 2021, creatinina in mg/dl
function ckdepi(creat, eta, donna) {
    const k = donna ? 0.7 : 0.9, a = donna ? -0.241 : -0.302;
    return 142 * Math.min(creat / k, 1) ** a * Math.max(creat / k, 1) ** -1.2 * 0.9938 ** eta * (donna ? 1.012 : 1);
}
//nome: [unità A, unità B, B = A × fattore, decimali A, decimali B]
const CONVERSIONI = {
    creatinina: ["mg/dl", "µmol/l", 88.4, 2, 0], testosterone: ["ng/ml", "nmol/l", 3.467, 2, 1], "acido urico": ["mg/dl", "µmol/l", 59.48, 1, 0], glicemia: ["mg/dl", "mmol/l", 1 / 18.016, 0, 1], calcio: ["mg/dl", "mmol/l", 1 / 4.008, 1, 2], azotemia: ["mg/dl", "mmol/l", 1 / 6.006, 0, 1]
};

if (typeof module !== "undefined") module.exports = { cineticaPSA, volume, ELLISSE, ckdepi, CONVERSIONI };

if (typeof document !== "undefined") {
    const $ = id => document.getElementById(id), rif = creaRif(FONTI_MISURE), scelto = n => { const e = document.querySelector(`input[name=${n}]:checked`); return e ? e.value : ""; };
    const f = (x, d) => x.toLocaleString("it-IT", { minimumFractionDigits: d, maximumFractionDigits: d }), dopoVirgola = x => f(x, x < 10 ? 2 : 1);
    const LIMITI = { "p-l": [10, 150], "p-w": [10, 150], "p-h": [10, 150], "p-psa": [0.01, 5000], "v-a": [5, 300], "v-b": [5, 300], "v-c": [5, 300], "d-l": [5, 90], "d-w": [5, 90], "d-h": [5, 90], "s-l": [5, 90], "s-w": [5, 90], "s-h": [5, 90], "g-c": [0.2, 25], "g-e": [18, 110] };
    const leggi = id => {
        const x = numero($(id).value), [a, b] = LIMITI[id], male = x != null && (isNaN(x) || x < a || x > b);
        $(id + "-stato").textContent = male ? `Da ${String(a).replace(".", ",")} a ${b}` : "";
        return male ? null : x;
    };
    const tempo = m => m < 3 ? `${f(m * MESE / 7, 0)} settimane` : m < 24 ? `${f(m, 1)} mesi` : `${f(m / 12, 1)} anni`;
    let righe = 0;
    function riga() {
        const i = righe++, d = document.createElement("div");
        d.className = "prelievo";
        d.innerHTML = `<input type="date" id="q-d${i}" aria-label="Data del prelievo ${i + 1}"><div class="riga"><input id="q-v${i}" type="text" inputmode="decimal" autocomplete="off" aria-label="PSA del prelievo ${i + 1}"><span class="unita">ng/ml</span></div>`;
        $("prelievi").append(d);
    }

    const CALCOLI = {
        psa() {
            const punti = [], note = [];
            for (let i = 0; i < righe; i++) {
                const d = $("q-d" + i).value, v = numero($("q-v" + i).value);
                if (!d && v == null) continue;
                if (!d || v == null || isNaN(v) || v <= 0 || v > 20000) { note.push(`<b>Riga ${i + 1} non usata</b>: ${v != null && (isNaN(v) || v <= 0) ? "il PSA deve essere un numero maggiore di zero, senza «&lt;»" : "manca la data o il PSA"}.`); continue; }
                punti.push({ t: Math.round(Date.parse(d + "T12:00Z") / GIORNO), psa: v });
            }
            const r = cineticaPSA(punti), contesto = scelto("contesto"), sez = [];
            if (r.errore) return ["", r.errore === "date" ? "Due prelievi hanno la stessa data" : "Inserisci almeno tre PSA con la data", r.errore === "date" ? "Lasciane uno solo per giorno." : "Con due il conto si fa, ma è poco affidabile.", note, []];
            const t = r.raddoppio;
            if (r.n < 3) note.push(`<b>Solo due valori</b>: ne servono almeno tre.${rif("eau:101")}`);
            if (r.vicini) note.push(`<b>Prelievi a meno di 4 settimane</b>: la variazione può essere casuale.${rif("eau:101")}`);
            if (r.tutti) note.push(`<b>Negli ultimi 12 mesi ci sono meno di tre valori</b>: li ho usati tutti, anche i vecchi. Il risultato descrive meno la situazione attuale.${rif("eau:101")}`);
            else if (r.esclusi) note.push(`<b>${r.esclusi === 1 ? "Un valore escluso" : r.esclusi + " valori esclusi"}</b>: ${r.esclusi === 1 ? "è" : "sono"} più di 12 mesi prima dell'ultimo.${rif("eau:101")}`);
            if (t && Math.exp(r.m * r.mesi) < 1.3) note.push(`<b>Aumento piccolo</b>: il PSA varia da solo di circa il 15% tra un prelievo e l'altro.${rif("eau:28")} Ripetilo prima di decidere.`);
            if (r.n >= 4 && t) note.push(r.a ? `<b>Intervallo al 95%</b>: da ${tempo(r.da)} a ${tempo(r.a)}.` : "<b>I valori sono troppo irregolari</b>: non si distingue da un PSA stabile.");
            const D = [];
            if (contesto === "as") D.push(t && t < 36 ? `<b>Sotto 3 anni</b>: ripeti la risonanza e la biopsia.${rif("eau:69")} Non cambiare terapia solo per il PSA.${rif("eau:67")}` : `<b>Non sotto 3 anni</b>: da solo non chiede esami in più.${rif("eau:67/69")}`);
            if (contesto === "rp") {
                const isup = scelto("isup"), alto = isup === "alto" || t && t <= 12;
                $("chiedi-isup").hidden = false;
                D.push(alto ? `<b>Recidiva ad alto rischio EAU</b>: ${[t && t <= 12 && "raddoppio entro 1 anno", isup === "alto" && "ISUP 4–5"].filter(Boolean).join(" e ")}.${rif("eau:102")}` : isup ? `<b>Recidiva a basso rischio EAU</b>: raddoppio oltre 1 anno e ISUP sotto 4.${rif("eau:102")}` : `<b>Indica l'ISUP</b> del pezzo operatorio: con 4–5 il rischio è alto comunque.${rif("eau:102")}`, `<b>PSA oltre 0,4 e in salita</b>: è la soglia che predice meglio le metastasi. Per la radioterapia di salvataggio non aspettare di arrivarci: parlane prima con il radioterapista.${rif("eau:101/104")}`);
            }
            if (contesto === "rt") {
                const q = scelto("ritardo"), isup = scelto("isup"), alto = q === "presto" || isup === "alto";
                D.push(alto ? `<b>Recidiva ad alto rischio EAU</b>: ${[q === "presto" && "comparsa entro 18 mesi", isup === "alto" && "ISUP 4–5"].filter(Boolean).join(" e ")}.${rif("eau:102")}` : q && isup ? `<b>Recidiva a basso rischio EAU</b>: comparsa dopo 18 mesi e ISUP sotto 4.${rif("eau:102")}` : `<b>Indica ISUP e comparsa della recidiva</b>: dopo radioterapia la classe EAU non usa il tempo di raddoppio.${rif("eau:102")}`, `<b>È recidiva</b> solo se il PSA supera di oltre 2 ng/ml il valore più basso raggiunto.${rif("eau:101")}`);
            }
            if (contesto === "crpc") D.push(t && t <= 10 ? `<b>Entro 10 mesi: alto rischio di metastasi.</b> Con testosterone da castrazione e stadiazione negativa, parla con l'oncologo di apalutamide, darolutamide o enzalutamide.${rif("eau:131/149")}` : `<b>Oltre 10 mesi</b>: fuori dai criteri degli studi su quei farmaci.${rif("eau:131")}`, `<b>In 441 uomini</b> con meno di 3 mesi il rischio di metastasi era circa 9 volte quello di chi superava i 15.${rif("howard")}`);
            if (contesto === "ww") D.push(t && t < 12 ? `<b>Sotto 12 mesi</b>: nel tumore localmente avanzato che non riceve cure locali è uno dei criteri per iniziare la terapia ormonale, insieme a PSA oltre 50 o tumore poco differenziato.${rif("eau:90")}` : `<b>Non sotto 12 mesi</b>: da solo non spinge a iniziare la terapia ormonale.${rif("eau:90")}`);
            if (!contesto) D.push("<b>Scegli la situazione</b>: la soglia che conta cambia.");
            sez.push(["Cosa significa", D]);
            sez.push(["I numeri", [`<b>Velocità</b>: ${r.velocita > 0 ? "+" : ""}${f(r.velocita, 2)} ng/ml all'anno, dal primo all'ultimo valore usato.${rif("eau:100")}`, `<b>Valori usati</b>: ${r.n}, in ${f(r.mesi, 1)} mesi.`, "<b>Non mescolare</b> valori presi prima e dopo una terapia, né di laboratori diversi se puoi evitarlo."]]);
            return [t ? "viola" : "blu", t ? `Raddoppia in ${t > 120 ? "più di 10 anni" : tempo(t)}` : "Il PSA non sta salendo", t ? "Se continua a crescere con lo stesso ritmo." : "Il tempo di raddoppio non si calcola.", note, sez];
        },
        prostata() {
            const [l, w, h, psa] = ["p-l", "p-w", "p-h", "p-psa"].map(leggi);
            if (l == null || w == null || h == null) return ["", "Inserisci i tre diametri", "In millimetri, dal referto o dall'ecografo.", [], []];
            const v = volume(l, w, h, ELLISSE), D = psa == null ? null : psa / v, sez = [];
            if (D != null) sez.push(["PSA density", [`<b>${f(D, 2)} ng/ml/ml</b> (PSA ${dopoVirgola(psa)} ÷ ${f(v, 0)} ml).`, D < 0.09 ? `<b>Sotto 0,09</b>: tumore significativo poco probabile, circa 4%.${rif("eau:28")}` : D < 0.15 ? `<b>Tra 0,09 e 0,15</b>: zona intermedia.${rif("eau:28")}` : `<b>Da 0,15 in su</b>: un tumore significativo è più probabile, soprattutto se la prostata è piccola.${rif("eau:28")}`, `<b>Per decidere la biopsia</b> serve anche la risonanza. <a href="prostata.html">Apri il rischio di tumore della prostata</a>`, `<b>Finasteride o dutasteride</b>: dimezzano circa il PSA; la density cambia meno, perché cala anche il volume.${rif("eau:27/28")}`]]);
            sez.push(["A cosa serve", [v > 40 ? `<b>Oltre 40 ml</b>: con disturbi moderati o gravi si aggiunge un inibitore della 5-alfa-reduttasi.${rif("luts:24/32")}` : `<b>Fino a 40 ml</b>: un inibitore della 5-alfa-reduttasi di solito non serve.${rif("luts:24/32")}`, `<a href="ipss.html">Apri l'IPSS</a>`]]);
            sez.push(["Quanto fidarsi", [`<b>Risonanza</b>: entro il 20% del volume vero in 82 casi su 100. <b>Ecografia sovrapubica</b>: in 61 su 100.${rif("guo")}`, `<b>Confronta misure fatte con lo stesso esame</b>: l'ecografia transrettale dà in media l'8% in meno della risonanza.${rif("eau:28")}`]]);
            return ["viola", `Prostata ${f(v, 0)} ml`, "Lunghezza × larghezza × altezza × 0,52.", [], sez];
        },
        residuo() {
            const [a, b, c] = ["v-a", "v-b", "v-c"].map(leggi);
            if (a == null || b == null || c == null) return ["", "Inserisci i tre diametri", "In millimetri, subito dopo aver urinato.", [], []];
            const v = volume(a, b, c, ELLISSE), w = volume(a, b, c, 0.72);
            return ["viola", `Circa ${f(v, 0)}–${f(w, 0)} ml`, "Il primo numero usa 0,52, il secondo 0,72.", [], [
                ["Quale usare", [`<b>${f(v, 0)} ml (× 0,52)</b>: è quello che dà quasi sempre l'ecografo. Tende a sottostimare.${rif("chang")}`, `<b>${f(w, 0)} ml (× 0,72)</b>: in uno studio su 60 misure era il più vicino allo scanner 3D.${rif("chang")}`, "<b>Per confrontare nel tempo</b> usa sempre la stessa formula."]],
                ["Cosa significa", [`<b>Nessuna soglia impone da sola una terapia</b>, ma un residuo di 350 ml o più si associa a progressione.${rif("luts:13")}`, w > 150 && `<b>Oltre 150 ml</b>${v <= 150 ? ", almeno con una delle due formule" : ""}: evita gli antimuscarinici.${rif("luts:25/33")}`, "<b>Se è alto, ripetilo</b>: una vescica troppo piena o l'imbarazzo bastano a falsarlo.", `<a href="ritenzione.html">Apri la ritenzione urinaria</a>`].filter(Boolean)]]];
        },
        testicolo() {
            const lato = p => { const x = ["l", "w", "h"].map(k => leggi(p + "-" + k)); return x.includes(null) ? null : x; }, d = lato("d"), s = lato("s"), sez = [];
            if (!d && !s) return ["", "Inserisci i diametri di un testicolo", "In millimetri. Con tutti e due calcolo anche la differenza.", [], []];
            const v = [["Destro", d], ["Sinistro", s]].filter(x => x[1]).map(([n, x]) => [n, volume(...x, 0.71), volume(...x, ELLISSE)]);
            sez.push(["Volumi", `<div class="scorri"><table class="regole"><thead><tr><th></th><th>Lambert × 0,71</th><th>Ellissoide × 0,52</th></tr></thead><tbody>${v.map(x => `<tr><td>${x[0]}</td><td><b>${f(x[1], 1)} ml</b></td><td>${f(x[2], 1)} ml</td></tr>`).join("")}</tbody></table></div>`]);
            if (v.length === 2) { const [a, b] = v.map(x => x[1]), g = Math.max(a, b), diff = g - Math.min(a, b), p = diff / g * 100; sez.push(["Differenza", [`<b>${f(diff, 1)} ml, cioè il ${f(p, 0)}%</b> del più grande${diff < 0.05 ? "" : `: più piccolo il ${a < b ? "destro" : "sinistro"}`}.`].concat(diff > 2 || p > 20 ? `<b>Adolescente con varicocele</b>: oltre 2 ml o oltre il 20% è il criterio EAU per operare, se resta uguale in due visite a 6 mesi di distanza.${rif("srh:147")}` : [])]); }
            sez.push(["Cosa significa", [`<b>Quale formula</b>: l'EAU indica Lambert.${rif("srh:143")} Molti ecografi usano 0,52, che dà circa un quarto in meno: guarda quale ha usato il referto.${rif("esur")} Un commento recente preferisce 0,52, perché concorda meglio con l'orchidometro.${rif("esteves")}`, `<b>Valori medi con l'orchidometro</b>: 20 ± 5 ml in Europa, 18 ± 5 ml negli uomini infertili. L'orchidometro può sovrastimare rispetto all'ecografia.${rif("srh:129")}`, v.some(x => x[1] < 12) && `<b>Sotto 12 ml</b>: con criptorchidismo o seme scarso aumenta il rischio di neoplasia in situ.${rif("srh:140")}`, `<a href="spermiogramma.html">Apri lo spermiogramma</a>`].filter(Boolean)]);
            return ["viola", v.map(x => `${x[0]} ${f(x[1], 1)} ml`).join(" · "), "Formula di Lambert: lunghezza × larghezza × altezza × 0,71.", [], sez];
        },
        filtrato() {
            const c = leggi("g-c"), e = leggi("g-e"), sesso = scelto("g-sesso");
            if (c == null || e == null || !sesso) return ["", "Inserisci creatinina, età e sesso", "Creatinina in mg/dl.", [], []];
            const g = ckdepi(c, e, sesso === "F"), S = g >= 90 ? ["G1", "normale"] : g >= 60 ? ["G2", "ridotto di poco"] : g >= 45 ? ["G3a", "ridotto"] : g >= 30 ? ["G3b", "ridotto"] : g >= 15 ? ["G4", "molto ridotto"] : ["G5", "insufficienza renale"];
            return [g < 30 ? "rosso" : g < 60 ? "viola" : "blu", `Filtrato ${f(g, 0)} ml/min/1,73 m²`, `Categoria ${S[0]}: ${S[1]}.`, [], [["Attenzione", [
                "<b>Non vale se la creatinina sta cambiando</b>: danno renale acuto, ostruzione, appena dopo aver drenato.", `<b>È una stima</b>: quando dà 60, il valore vero sta tra 52 e 67 solo in metà dei pazienti.${rif("rule")}`, `<b>Malattia renale cronica</b> solo se resta sotto 60 per almeno 3 mesi.${rif("rule")}`, `<b>Per dosare gli anticoagulanti</b> non usare questo numero: serve Cockcroft-Gault, con il peso. <a href="doac.html">Anticoagulanti</a>`]]]];
        },
        conversioni() {
            const k = $("c-cosa").value, [ua, ub, m, da, db] = CONVERSIONI[k], verso = scelto("c-verso"), x = numero($("c-x").value);
            $("c-ab").textContent = `Da ${ua} a ${ub}`;
            $("c-ba").textContent = `Da ${ub} a ${ua}`;
            $("c-unita").textContent = verso === "ab" ? ua : ub;
            if (x == null || isNaN(x) || x < 0) return ["", "Scrivi il valore da convertire", "", [], []];
            const y = verso === "ab" ? x * m : x / m;
            return ["viola", `${f(y, verso === "ab" ? db : da)} ${verso === "ab" ? ub : ua}`, `${k[0].toUpperCase() + k.slice(1)}: 1 ${ua} = ${f(m, m < 1 ? 4 : 2)} ${ub}.`, [], k === "azotemia" ? [["Attenzione", ["<b>Qui si intende l'urea</b>, come nei referti italiani. L'azoto ureico (BUN) americano è un'altra misura: urea = BUN × 2,14."]]] : []];
        }
    };

    function aggiorna() {
        const q = scelto("quale") || "psa", contesto = scelto("contesto");
        Object.keys(CALCOLI).forEach(k => { $("c-" + k).hidden = k !== q; });
        $("chiedi-isup").hidden = !["rp", "rt"].includes(contesto);
        $("chiedi-ritardo").hidden = contesto !== "rt";
        const [c, t, x, note, sez] = CALCOLI[q]();
        $("decisione").className = "decisione " + c;
        $("decisione").innerHTML = `<h2>${t}</h2><p>${x}</p>`;
        $("avvisi").innerHTML = note.map(y => `<li>${y}</li>`).join("");
        $("corpo").innerHTML = sez.map(([a, v]) => `<section><h2>${a}</h2>${Array.isArray(v) ? elenco(v) : v}</section>`).join("");
    }
    function daIndirizzo() { const e = document.querySelector(`input[name=quale][value="${location.hash.slice(1)}"]`); if (e) e.checked = true; aggiorna(); }
    $("c-cosa").innerHTML = Object.keys(CONVERSIONI).map(k => `<option value="${k}">${k[0].toUpperCase() + k.slice(1)}</option>`).join("");
    for (let i = 0; i < 4; i++) riga();
    $("altra").addEventListener("click", () => { if (righe < 12) riga(); $("altra").hidden = righe >= 12; });
    $("fonti").innerHTML = elencoFonti(FONTI_MISURE);
    riempiRif(rif);
    document.querySelector("form").addEventListener("input", aggiorna);
    document.querySelector("form").addEventListener("submit", e => e.preventDefault());
    $("svuota").addEventListener("click", () => { const q = scelto("quale"); document.querySelector("form").reset(); document.querySelector(`input[name=quale][value=${q}]`).checked = true; aggiorna(); scrollTo(0, 0); });
    $("stampa").addEventListener("click", () => print());
    addEventListener("hashchange", daIndirizzo);
    daIndirizzo();
}
