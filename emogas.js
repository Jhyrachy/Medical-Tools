/* Analisi dell'emogas.
   Parte 1: analizza() fa solo i conti e non tocca la pagina.
   Parte 2: testi delle spiegazioni.
   Parte 3: interfaccia. */

/* ---------- 1. Calcoli ---------- */

const NORMA = {
    ph: [7.35, 7.45], paco2: [35, 45], hco3: [22, 26], pao2: [80, 105],
    na: [135, 145], k: [3.5, 5], cl: [98, 106], lattato: [0, 2]
};

//Limiti oltre i quali il valore è quasi certamente un errore di battitura
const PLAUSIBILE = {
    ph: [6.5, 8], paco2: [5, 200], hco3: [1, 80], pao2: [10, 700], fio2: [0.15, 1], anni: [0, 120],
    na: [90, 200], k: [1, 12], cl: [50, 160], albumina: [0.5, 7], lattato: [0, 40],
    patm: [250, 800], ph2o: [20, 80], rq: [0.6, 1.2]
};

const NOMI = {
    ph: "pH", paco2: "PaCO₂", hco3: "HCO₃⁻", pao2: "PaO₂", fio2: "FiO₂", anni: "Età", na: "Na⁺", k: "K⁺",
    cl: "Cl⁻", albumina: "Albumina", lattato: "Lattato", patm: "Pressione atmosferica", ph2o: "Pressione del vapore acqueo", rq: "Quoziente respiratorio"
};

const DISTURBI = {
    ma: "acidosi metabolica", mk: "alcalosi metabolica",
    ra: "acidosi respiratoria", rk: "alcalosi respiratoria"
};

//-1 basso, 0 normale, 1 alto
function livello(valore, norma) {
    return valore < norma[0] ? -1 : valore > norma[1] ? 1 : 0;
}

//Henderson-Hasselbalch: pH = 6.1 + log10(HCO3 / (0.0301 * PaCO2))
function phCalcolato(paco2, hco3) { return 6.1 + Math.log10(hco3 / (0.0301 * paco2)); }
function hco3Calcolato(ph, paco2) { return 0.0301 * paco2 * Math.pow(10, ph - 6.1); }

//Compenso atteso per ogni disturbo primario
const COMPENSO = {
    ma: h => { const c = 1.5 * h + 8; return { min: c - 2, max: c + 2 }; },                               //formula di Winter -> PaCO2
    mk: h => { const c = Math.min(55, 40 + 0.7 * (h - 24)); return { min: c - 5, max: c + 5 }; },         //-> PaCO2
    ra: c => ({ acuto: 24 + (c - 40) / 10, cronico: 24 + 3.5 * (c - 40) / 10 }),                          //-> HCO3
    rk: c => ({ acuto: 24 - 2 * (40 - c) / 10, cronico: 24 - 4 * (40 - c) / 10 })                         //-> HCO3
};

//Cerca il disturbo primario: quale tra CO2 e HCO3 spinge il pH dalla parte in cui si trova?
function disturboPrimario(ph, paco2, hco3) {
    const p = livello(ph, NORMA.ph), c = livello(paco2, NORMA.paco2), h = livello(hco3, NORMA.hco3);
    if (!p && !c && !h) return { tipo: "normale" };
    //Con pH normale si guarda da che parte di 7.40 pende
    const acido = p ? p < 0 : ph < 7.4;
    const resp = acido ? c > 0 : c < 0;
    const metab = acido ? h < 0 : h > 0;
    if (resp && metab) return { tipo: "misto", lista: acido ? ["ra", "ma"] : ["rk", "mk"] };
    if (resp) return { tipo: "singolo", chiave: acido ? "ra" : "rk" };
    if (metab) return { tipo: "singolo", chiave: acido ? "ma" : "mk" };
    //pH normale e un solo valore appena fuori norma: conta quello
    if (!p && Math.abs(phCalcolato(paco2, hco3) - ph) <= 0.05) return { tipo: "singolo", chiave: h ? (h < 0 ? "ma" : "mk") : (c < 0 ? "rk" : "ra") };
    return { tipo: c || h ? "incoerente" : "limite" };
}

function valutaCompenso(chiave, paco2, hco3) {
    if (chiave === "ma" || chiave === "mk") {
        const a = COMPENSO[chiave](hco3);
        const extra = paco2 > a.max ? "ra" : paco2 < a.min ? "rk" : null;
        return { chiave, su: "paco2", min: a.min, max: a.max, extra };
    }
    const a = COMPENSO[chiave](paco2);
    const min = Math.min(a.acuto, a.cronico) - 2, max = Math.max(a.acuto, a.cronico) + 2;
    const extra = hco3 < min ? "ma" : hco3 > max ? "mk" : null;
    let fase = null;
    if (!extra) {
        const pos = (hco3 - a.acuto) / (a.cronico - a.acuto);
        fase = Math.abs(a.cronico - a.acuto) < 2 ? "indistinguibile" : pos < 1 / 3 ? "acuta" : pos > 2 / 3 ? "cronica" : "intermedia";
    }
    return { chiave, su: "hco3", min, max, acuto: a.acuto, cronico: a.cronico, extra, fase };
}

function valutaGap(v, lista) {
    if (v.na == null || v.cl == null) return null;
    const conK = v.k != null;
    const norma = conK ? [12, 16] : [8, 12];
    const grezzo = v.na + (conK ? v.k : 0) - v.cl - v.hco3;
    const correzione = v.albumina != null ? 2.5 * (4 - v.albumina) : 0;
    const gap = Math.round((grezzo + correzione) * 10) / 10;   //un decimale, come quello mostrato
    const eccesso = gap - norma[1];
    const g = { conK, norma, grezzo, correzione, gap, eccesso, livello: livello(gap, norma), rapporto: null, nascosta: false, aggiunti: [] };
    if (eccesso <= 0) return g;
    if (lista.includes("ma")) {
        if (24 - v.hco3 >= 2) {
            g.rapporto = eccesso / (24 - v.hco3);
            //Con una ritenzione di CO2 i bicarbonati sono già alti per compenso: non si aggiunge un'alcalosi
            if (g.rapporto > 2 && !lista.includes("mk") && !lista.includes("ra")) g.aggiunti.push("mk");
        }
    } else if (eccesso > 4) {
        g.nascosta = true;
        g.aggiunti.push("ma");
        if (!lista.length) g.aggiunti.push("mk");
    }
    return g;
}

function valutaOssigeno(v) {
    if (v.pao2 == null || v.fio2 == null) return null;
    const o = { pf: v.pao2 / v.fio2, ariaAmbiente: v.fio2 <= 0.215 };
    o.grado = v.pao2 >= 80 ? 0 : v.pao2 >= 60 ? 1 : v.pao2 >= 40 ? 2 : 3;
    o.gradoPf = o.pf > 400 ? 0 : o.pf > 300 ? 1 : o.pf > 200 ? 2 : o.pf > 100 ? 3 : 4;
    if (v.patm != null && v.ph2o != null && v.rq != null) {
        o.alveolare = v.fio2 * (v.patm - v.ph2o) - v.paco2 / v.rq;
        o.gradiente = o.alveolare - v.pao2;
        if (v.anni != null) o.atteso = v.anni / 4 + 4;
        o.alterato = o.ariaAmbiente && o.atteso != null ? o.gradiente > o.atteso : null;
    }
    o.insufficienza = v.pao2 < 60 || (!o.ariaAmbiente && o.pf < 300);
    o.tipo = o.insufficienza ? (v.paco2 > 45 ? 2 : 1) : 0;
    return o;
}

//Riceve i numeri (null = non inserito). FiO2 può essere 0.21 o 21, albumina g/dl o g/l.
function analizza(input) {
    const v = Object.assign({ patm: 760, ph2o: 47, rq: 0.8 }, input);
    if (v.fio2 > 1) v.fio2 /= 100;
    if (v.albumina > 10) v.albumina /= 10;

    const errori = Object.keys(PLAUSIBILE)
        .filter(k => v[k] != null && (v[k] < PLAUSIBILE[k][0] || v[k] > PLAUSIBILE[k][1]));
    const mancanti = ["ph", "paco2"].filter(k => v[k] == null);
    if (errori.length || mancanti.length) return { ok: false, errori, mancanti };

    const r = { ok: true, v };
    r.hco3Stimato = v.hco3 == null;
    if (r.hco3Stimato) v.hco3 = hco3Calcolato(v.ph, v.paco2);
    r.phAtteso = phCalcolato(v.paco2, v.hco3);
    r.incongruente = Math.abs(r.phAtteso - v.ph) > 0.05;

    r.statoPh = livello(v.ph, NORMA.ph);
    r.primario = disturboPrimario(v.ph, v.paco2, v.hco3);
    r.lista = [];
    if (r.primario.tipo === "misto") r.lista = r.primario.lista.slice();
    if (r.primario.tipo === "singolo") {
        r.lista = [r.primario.chiave];
        r.compenso = valutaCompenso(r.primario.chiave, v.paco2, v.hco3);
        if (r.compenso.extra) r.lista.push(r.compenso.extra);
    }
    r.gap = valutaGap(v, r.lista);
    if (r.gap) r.lista = r.lista.concat(r.gap.aggiunti);
    r.ossigeno = valutaOssigeno(v);
    return r;
}

if (typeof module !== "undefined") module.exports = { analizza };

/* ---------- 2. Testi ---------- */

const n = (x, d = 0) => { const s = x.toFixed(d); return (Number(s) === 0 ? (0).toFixed(d) : s).replace(".", ",").replace("-", "−"); };
const maiuscola = s => s[0].toUpperCase() + s.slice(1);
const CO2 = "PaCO<sub>2</sub>", HCO3 = "HCO<sub>3</sub><sup>−</sup>", PO2 = "PaO<sub>2</sub>", FIO2 = "FiO<sub>2</sub>";

const CAUSE = {
    maAlto: ["Acidosi metabolica a gap aumentato", "Si è accumulato un acido che non si misura.", [
        "<b>Lattato</b>: shock, sepsi, ipossia, ischemia, convulsioni, metformina",
        "<b>Chetoni</b>: diabete, alcol, digiuno. Occhio agli SGLT2-inibitori: chetoacidosi anche con glicemia quasi normale",
        "<b>Insufficienza renale</b> avanzata (solfati, fosfati)",
        "<b>Tossici</b>: metanolo, glicole etilenico, salicilati; paracetamolo cronico (5-oxoprolina)"],
        "Da chiedere: lattato, chetoni, glicemia, creatinina. Se non torna, osmolarità misurata e tossicologico."],
    maNormale: ["Acidosi metabolica a gap normale (ipercloremica)", "Si sono persi bicarbonati, o il rene non elimina acidi, e il cloro ha preso il loro posto.", [
        "<b>Intestino</b>: diarrea, fistole, derivazioni urinarie",
        "<b>Rene</b>: acidosi tubulari, insufficienza renale iniziale",
        "<b>Iatrogena</b>: tanta soluzione fisiologica, acetazolamide"],
        "Se la causa non è evidente, il gap anionico urinario (Na + K − Cl) aiuta: negativo fa pensare all'intestino, positivo al rene."],
    ma: ["Acidosi metabolica", "Per restringere le cause serve il gap anionico: inserisci sodio e cloro.", [
        "<b>Gap aumentato</b>: lattato, chetoni, insufficienza renale, tossici",
        "<b>Gap normale</b>: diarrea, acidosi tubulare renale, eccesso di fisiologica"], ""],
    mk: ["Alcalosi metabolica", "Si sono persi acidi o guadagnati bicarbonati, e il rene non riesce a eliminarli.", [
        "<b>Con ipovolemia</b> (cloro urinario basso, risponde alla fisiologica): vomito, sondino nasogastrico, diuretici sospesi da poco",
        "<b>Senza ipovolemia</b> (cloro urinario alto): iperaldosteronismo, Cushing, ipokaliemia grave",
        "<b>Altro</b>: diuretici in corso, bicarbonato, correzione troppo rapida di un'ipercapnia cronica"],
        "Da guardare: volemia, potassio, magnesio, cloro urinario. Finché manca potassio l'alcalosi tende a non correggersi."],
    ra: ["Acidosi respiratoria", "Il paziente ventila troppo poco e trattiene CO<sub>2</sub>.", [
        "<b>Polmoni e vie aeree</b>: BPCO riacutizzata, asma grave con esaurimento, edema polmonare grave",
        "<b>Centro del respiro</b>: oppioidi, benzodiazepine, lesioni cerebrali",
        "<b>Pompa</b>: malattie neuromuscolari, obesità-ipoventilazione, deformità toraciche"],
        "Nella BPCO riacutizzata, pH sotto 7,35 con PaCO<sub>2</sub> sopra 45 nonostante la terapia è la zona in cui si valuta la ventilazione non invasiva. L'ossigeno va titolato, di solito a SpO<sub>2</sub> 88–92%."],
    rk: ["Alcalosi respiratoria", "Il paziente ventila troppo ed elimina CO<sub>2</sub> in eccesso.", [
        "<b>Ipossia</b>: polmonite, embolia polmonare, edema polmonare, alta quota",
        "<b>Stimolo centrale</b>: dolore, ansia, febbre, sepsi iniziale, ictus, salicilati",
        "<b>Altro</b>: gravidanza, cirrosi, ventilatore impostato troppo alto"],
        "L'ansia è una diagnosi di esclusione: prima pensa a embolia, sepsi e ipossia."]
};

function testoCausa(chiave, gap) {
    if (chiave === "ma" && gap) return CAUSE[gap.livello > 0 ? "maAlto" : "maNormale"];
    return CAUSE[chiave];
}

function titoloVerdetto(r) {
    if (!r.lista.length) return {
        normale: "Equilibrio acido-base normale",
        limite: r.statoPh < 0 ? "Acidemia lieve, valori al limite" : "Alcalemia lieve, valori al limite",
        incoerente: "Valori che non tornano tra loro"
    }[r.primario.tipo];
    if (r.lista.length > 1) return "Disturbo misto: " + r.lista.map(k => DISTURBI[k]).join(" + ");
    const k = r.lista[0], c = r.compenso;
    let t = maiuscola(DISTURBI[k]);
    if (k === "ma" && r.gap) t += r.gap.livello > 0 ? " a gap anionico aumentato" : " a gap anionico normale";
    if (c && (c.fase === "acuta" || c.fase === "cronica")) t += " " + c.fase;
    return t;
}

function frasiVerdetto(r) {
    const f = [], c = r.compenso;
    if (r.primario.tipo === "normale" && !r.lista.length) f.push("pH, " + CO2 + " e " + HCO3 + " sono tutti nella norma.");
    if (r.primario.tipo === "limite") f.push(CO2 + " e " + HCO3 + " sono nella norma ma entrambi verso lo stesso estremo, e insieme bastano a spostare il pH.");
    if (r.primario.tipo === "incoerente") f.push("Nessun disturbo spiega questa combinazione. Ricontrolla i valori inseriti.");
    if (r.primario.tipo === "misto") f.push("Respiro e metabolismo spingono il pH dalla stessa parte: nessuno dei due sta compensando l'altro.");
    if (c && !c.extra) f.push("Il compenso è quello atteso" + (c.fase === "intermedia" ? ", a metà tra acuto e cronico" : c.fase === "indistinguibile" ? "; lo spostamento è troppo piccolo per distinguere acuto e cronico" : "") + ".");
    if (c && c.extra) f.push("Il compenso non è quello atteso: oltre all'" + DISTURBI[c.chiave] + " c'è un secondo disturbo.");
    if (r.gap && r.gap.nascosta) f.push("Il gap anionico alto svela un'acidosi metabolica che il pH non mostra.");
    if (r.gap && r.gap.rapporto > 2 && r.gap.aggiunti.includes("mk")) f.push("Il gap è aumentato molto più di quanto siano scesi i bicarbonati: probabile alcalosi metabolica associata.");
    if (r.ossigeno && r.ossigeno.tipo) f.push("Insufficienza respiratoria di tipo " + r.ossigeno.tipo + (r.ossigeno.tipo === 2 ? " (ipossiemia e CO<sub>2</sub> alta)." : " (ipossiemia senza ritenzione di CO<sub>2</sub>)."));
    return f.join(" ");
}

function avvisi(r) {
    const v = r.v, a = [];
    if (r.incongruente) a.push(`<b>I tre valori non sono coerenti.</b> Con ${CO2} ${n(v.paco2)} e ${HCO3} ${n(v.hco3, 1)} il pH dovrebbe essere ${n(r.phAtteso, 2)}, non ${n(v.ph, 2)}. Controlla la trascrizione, o che ${HCO3} venga dallo stesso prelievo.`);
    if (v.ph < 7.2) a.push("<b>Acidemia grave</b> (pH sotto 7,20): rischio di aritmie, ipotensione e scarsa risposta alle amine.");
    if (v.ph > 7.6) a.push("<b>Alcalemia grave</b> (pH sopra 7,60): rischio di aritmie, convulsioni e vasocostrizione cerebrale.");
    if (v.pao2 != null && v.pao2 < 60) a.push(`<b>${PO2} sotto 60.</b> Qui la saturazione crolla rapidamente.` + (v.pao2 < 45 ? " Confronta con il saturimetro: potrebbe essere un prelievo venoso." : ""));
    if (v.k != null && v.k >= 6) a.push("<b>Potassio ≥ 6.</b> Fai un ECG e escludi l'emolisi del campione.");
    if (v.k != null && v.k < 3) a.push("<b>Potassio sotto 3.</b> Rischio aritmico, soprattutto se c'è alcalosi. Controlla ECG e magnesio.");
    if (v.lattato != null && v.lattato >= 4) a.push("<b>Lattato ≥ 4.</b> Cerca segni di ipoperfusione e ripeti il dosaggio per vedere l'andamento.");
    return a;
}

function passi(r) {
    const v = r.v, p = [];
    const direzione = ["basso", "normale", "alto"];

    p.push({
        titolo: "Il pH è acido o basico?",
        esito: ["Acidemia", "pH nella norma", "Alcalemia"][r.statoPh + 1],
        conto: `pH ${n(v.ph, 2)} · normale 7,35–7,45`,
        testo: "Il pH ti dice chi sta vincendo, non quanti disturbi ci sono. " + (r.statoPh
            ? "Il compenso non riporta quasi mai il pH del tutto alla norma, quindi il lato in cui si trova indica il disturbo principale."
            : r.primario.tipo === "normale" ? "Un pH normale però non basta: due disturbi opposti possono annullarsi, per questo si guardano comunque CO<sub>2</sub>, bicarbonati e gap."
                : `Qui è normale, ma ${CO2} o ${HCO3} non lo sono. Si guarda da che parte di 7,40 pende (${v.ph < 7.4 ? "acida" : "basica"}): o è un disturbo lieve ben compensato, o due disturbi opposti che si annullano.`)
    });

    const c2 = livello(v.paco2, NORMA.paco2), h2 = livello(v.hco3, NORMA.hco3), t = r.primario.tipo;
    p.push({
        titolo: "La colpa è del respiro o del metabolismo?",
        esito: t === "singolo" ? maiuscola(DISTURBI[r.primario.chiave]) : t === "misto" ? "Tutti e due" : t === "normale" ? "Nessun disturbo primario" : "Non determinabile",
        conto: `${CO2} ${n(v.paco2)} mmHg (${["bassa", "normale", "alta"][c2 + 1]}, 35–45) · ${HCO3} ${n(v.hco3, 1)} mmol/l (${direzione[h2 + 1]}, 22–26)${r.hco3Stimato ? " · calcolato da pH e PaCO<sub>2</sub>" : ""}`,
        testo: `La CO<sub>2</sub> è un acido e la governa il polmone, in minuti. Il bicarbonato è una base e lo governa il rene, in giorni. Cerca quale dei due spinge il pH dalla parte in cui si trova: quello è il colpevole, l'altro sta compensando. `
            + ({ ma: "Qui il bicarbonato basso spiega l'acidità.", mk: "Qui il bicarbonato alto spiega l'alcalinità.", ra: "Qui la CO<sub>2</sub> alta spiega l'acidità.", rk: "Qui la CO<sub>2</sub> bassa spiega l'alcalinità." }[r.primario.chiave] || (t === "misto" ? "Qui spingono entrambi nella stessa direzione." : ""))
            + ` <span class="trucco">Trucco: se pH e ${CO2} si muovono nella stessa direzione il disturbo è metabolico, se vanno in direzioni opposte è respiratorio.</span>`
    });

    const c = r.compenso;
    if (c) {
        const met = c.su === "paco2";
        const formula = { ma: `Winter: 1,5 × ${n(v.hco3, 1)} + 8 ± 2`, mk: `40 + 0,7 × (${n(v.hco3, 1)} − 24) ± 5` }[c.chiave];
        const spiega = {
            ma: "Il paziente iperventila per eliminare CO<sub>2</sub> (il respiro di Kussmaul). La formula di Winter dice quanto dovrebbe scendere. Se la CO<sub>2</sub> è più alta dell'atteso, il paziente non ce la fa a compensare: è un segnale di esaurimento, anche se il numero sembra normale.",
            mk: "Il paziente ipoventila per trattenere CO<sub>2</sub>, ma l'ipossia mette un freno: la PaCO<sub>2</sub> da compenso raramente supera 55. È il compenso meno prevedibile, quindi il margine è largo.",
            ra: "Il rene trattiene bicarbonati, ma impiega 3–5 giorni. Per ogni 10 mmHg di CO<sub>2</sub> in più l'HCO<sub>3</sub><sup>−</sup> sale di 1 se il problema è acuto, di 3,5 se è cronico. Quindi i bicarbonati ti dicono da quanto tempo dura.",
            rk: "Il rene elimina bicarbonati, in 2–3 giorni. Per ogni 10 mmHg di CO<sub>2</sub> in meno l'HCO<sub>3</sub><sup>−</sup> scende di 2 se il problema è acuto, di 4 se è cronico."
        }[c.chiave];
        const extra = c.extra && {
            ra: "La CO<sub>2</sub> è più alta dell'atteso: si aggiunge un'acidosi respiratoria.",
            rk: "La CO<sub>2</sub> è più bassa dell'atteso: si aggiunge un'alcalosi respiratoria.",
            ma: "I bicarbonati sono più bassi dell'atteso: si aggiunge un'acidosi metabolica.",
            mk: "I bicarbonati sono più alti dell'atteso: si aggiunge un'alcalosi metabolica."
        }[c.extra];
        p.push({
            titolo: "Il compenso è quello giusto?",
            esito: c.extra ? "No: c'è anche un'" + DISTURBI[c.extra]
                : "Sì" + ({ acuta: ", da disturbo acuto", cronica: ", da disturbo cronico", intermedia: ", tra acuto e cronico" }[c.fase] || ""),
            conto: met ? `${CO2} attesa ${n(c.min)}–${n(c.max)} · misurata ${n(v.paco2)}<br>${formula}`
                : `${HCO3} atteso ${n(c.acuto, 1)} se acuto, ${n(c.cronico, 1)} se cronico (± 2) · misurato ${n(v.hco3, 1)}`,
            testo: spiega + (extra ? ` <strong>${extra}</strong>` : c.fase === "intermedia" ? " <strong>Un valore a metà fa pensare a un disturbo di pochi giorni, o a una riacutizzazione su cronico.</strong>" : "")
                + (met ? "" : " Acuto o cronico va sempre confermato con la storia clinica.")
        });
    } else p.push({
        titolo: "Il compenso è quello giusto?",
        esito: t === "misto" ? "Non c'è compenso" : "Non applicabile",
        conto: "",
        testo: t === "misto" ? "Il compenso va sempre nella direzione opposta al disturbo. Qui CO<sub>2</sub> e bicarbonati peggiorano entrambi il pH, quindi sono due disturbi distinti e vanno trattati tutti e due."
            : "Il compenso si valuta solo quando c'è un disturbo primario riconoscibile."
    });

    const g = r.gap;
    if (!g) p.push({
        titolo: "Ci sono acidi nascosti? (gap anionico)", esito: "Mancano sodio e cloro", conto: "",
        testo: "Il gap anionico va calcolato sempre, anche con pH normale: può svelare un'acidosi coperta da un'alcalosi. Inserisci almeno Na<sup>+</sup> e Cl<sup>−</sup>."
    });
    else {
        let testo = "Nel sangue cariche positive e negative si equivalgono, ma non le misuriamo tutte. Il gap è la quota di negative non misurate, soprattutto albumina. Se compare un acido in più (lattato, chetoni, tossici) il gap sale. ";
        if (g.livello > 0) testo += g.nascosta ? "<strong>Un gap così alto indica un'acidosi metabolica anche se pH e bicarbonati non la mostrano.</strong> "
            : r.lista.includes("ma") ? "" : "Qui è solo poco aumentato e senza acidosi metabolica: da solo è poco specifico. ";
        if (g.livello < 0) testo += "Un gap sotto la norma di solito non conta; se è molto basso pensa ad albumina bassa, errore di laboratorio o paraproteine. ";
        if (g.rapporto != null) testo += `<br><br><b>Delta ratio ${n(g.rapporto, 1)}</b> (${n(g.eccesso, 1)} / ${n(24 - v.hco3, 1)}). Confronta quanto è salito il gap con quanto sono scesi i bicarbonati. `
            + (g.rapporto < 0.4 ? "Sotto 0,4: prevale la perdita di bicarbonati, cioè una componente ipercloremica."
                : g.rapporto < 0.8 ? "Tra 0,4 e 0,8: acidosi a gap aumentato e a gap normale insieme."
                    : g.rapporto <= 2 ? "Tra 0,8 e 2: basta la sola acidosi a gap aumentato a spiegare tutto."
                        : "Sopra 2: i bicarbonati partivano già alti, per un'alcalosi metabolica o per una ritenzione cronica di CO<sub>2</sub>.");
        testo += v.albumina == null ? "<br><br><b>Albumina non inserita.</b> Se è bassa, il gap vero è più alto di questo: aggiungi 2,5 per ogni g/dl sotto 4."
            : "";
        if (v.lattato != null) testo += `<br><br><b>Lattato ${n(v.lattato, 1)}</b>: ` + (v.lattato > 2
            ? "sopra 2 è aumentato." + (g.eccesso > v.lattato + 5 ? " Però non basta a spiegare tutto il gap: cerca anche chetoni, insufficienza renale e tossici." : "") : "normale" + (g.livello > 0 ? ": cerca un altro acido." : "."));
        p.push({
            titolo: "Ci sono acidi nascosti? (gap anionico)",
            esito: g.livello > 0 ? "Gap aumentato" : g.livello < 0 ? "Gap sotto la norma" : "Gap normale",
            conto: `(${n(v.na)}${g.conK ? " + " + n(v.k, 1) : ""}) − (${n(v.cl)} + ${n(v.hco3, 1)}) = ${n(g.grezzo, 1)}`
                + (v.albumina != null ? ` · corretto per albumina ${n(g.gap, 1)}` : "")
                + `<br>Normale ${g.norma[0]}–${g.norma[1]} ${g.conK ? "con il potassio" : "senza il potassio"}`,
            testo
        });
    }

    const o = r.ossigeno;
    if (!o) p.push({
        titolo: "Come sta l'ossigeno?", esito: "Mancano PaO<sub>2</sub> o FiO<sub>2</sub>", conto: "",
        testo: `Senza ${PO2} e ${FIO2} l'ossigenazione non si valuta. Se il prelievo è venoso lascia ${PO2} vuota: non dice nulla sui polmoni.`
    });
    else {
        let testo = `<b>${PO2}</b>: sotto 80 è ipossiemia, sotto 60 è insufficienza respiratoria. Se il paziente è in ossigeno si usa invece il P/F, sotto 300. Con l'età qualche punto in meno è normale.<br><br>`
            + `<b>P/F</b> è ${PO2} diviso ${FIO2}: serve a confrontare pazienti con quantità di ossigeno diverse. Una ${PO2} di 90 è ottima in aria ambiente e pessima al 60%. Sopra 400 è normale; a 300, 200 e 100 stanno le soglie dell'ARDS, che però richiede anche il quadro clinico, la radiologia e una PEEP di almeno 5.`;
        if (o.gradiente != null) {
            testo += `<br><br><b>Gradiente alveolo-arterioso</b>: quanto ossigeno si perde tra alveolo e sangue. L'alveolo dovrebbe contenerne ${n(o.alveolare)} mmHg, nel sangue ce ne sono ${n(v.pao2)}. `;
            if (o.gradiente < -5) testo += `<strong>Un gradiente negativo è impossibile: la ${FIO2} reale è probabilmente più alta di quella inserita.</strong>`;
            else if (!o.ariaAmbiente) testo += "Il limite per età vale solo in aria ambiente: con l'ossigeno il gradiente sale anche nei sani, quindi qui guarda il P/F.";
            else if (o.alterato == null) testo += "Inserisci l'età per sapere se è normale: il limite è età/4 + 4.";
            else if (o.alterato) testo += "È sopra il limite per età, quindi il problema è nel polmone o nel suo circolo: polmonite, embolia, edema, fibrosi, shunt.";
            else testo += o.grado ? (v.paco2 > 45 ? "È normale: il polmone scambia bene, il paziente semplicemente ventila poco. Pensa a sedativi, sistema nervoso, muscoli."
                : "È normale nonostante la PaO<sub>2</sub> ridotta: controlla la pressione atmosferica (quota) e i valori inseriti.") : "È entro il limite per età: lo scambio funziona.";
        }
        p.push({
            titolo: "Come sta l'ossigeno?",
            esito: o.tipo ? "Insufficienza respiratoria di tipo " + o.tipo : o.grado ? "Ipossiemia lieve" : o.gradoPf > 1 ? "P/F ridotto" : o.alterato ? "PaO<sub>2</sub> normale, gradiente aumentato" : "Ossigenazione nella norma",
            conto: `${PO2} ${n(v.pao2)} mmHg con ${FIO2} ${n(v.fio2 * 100)}% · P/F ${n(o.pf)} (${["normale", "poco ridotto", "ridotto", "molto ridotto", "gravemente ridotto"][o.gradoPf]})`
                + (o.gradiente != null ? `<br>Gradiente A-a ${n(o.gradiente)} mmHg${o.ariaAmbiente && o.atteso != null ? ` · limite per età ${n(o.atteso)}` : ""}` : ""),
            testo
        });
    }
    return p;
}

/* ---------- 3. Interfaccia ---------- */

const ESEMPI = [
    ["Chetoacidosi diabetica", { ph: 7.12, paco2: 19, hco3: 6, pao2: 112, fio2: 21, anni: 24, na: 134, k: 5.6, cl: 99, lattato: 1.8 }],
    ["BPCO riacutizzata", { ph: 7.26, paco2: 72, hco3: 31, pao2: 58, fio2: 28, anni: 72, na: 139, k: 4.4, cl: 97 }],
    ["Vomito ripetuto", { ph: 7.51, paco2: 47, hco3: 37, pao2: 88, fio2: 21, anni: 40, na: 137, k: 2.9, cl: 89 }],
    ["Embolia polmonare", { ph: 7.50, paco2: 28, hco3: 21.5, pao2: 62, fio2: 21, anni: 55, na: 139, k: 3.9, cl: 107 }],
    ["Sepsi con albumina bassa", { ph: 7.24, paco2: 34, hco3: 14, pao2: 78, fio2: 40, anni: 68, na: 136, k: 4.8, cl: 106, albumina: 2, lattato: 6.5 }],
    ["Overdose da oppioidi", { ph: 7.18, paco2: 72, hco3: 26, pao2: 55, fio2: 21, anni: 30, na: 140, k: 4.5, cl: 103 }],
    ["Tutto normale", { ph: 7.41, paco2: 39, hco3: 24, pao2: 95, fio2: 21, anni: 35, na: 140, k: 4.1, cl: 105 }]
];

//Mappa: PaCO2 in orizzontale, HCO3 in verticale. A pH costante i punti stanno su una retta per l'origine.
function disegnaMappa(v) {
    const W = 640, H = 460, L = 46, R = 74, T = 40, B = 46, X = [10, 90], Y = [0, 48];
    const x = c => L + (c - X[0]) / (X[1] - X[0]) * (W - L - R), y = h => H - B - (h - Y[0]) / (Y[1] - Y[0]) * (H - T - B);
    const pt = ([c, h]) => x(c).toFixed(1) + "," + y(h).toFixed(1);
    const pend = ph => hco3Calcolato(ph, 1);
    const poligono = punti => punti.map(pt).join(" ");
    const verticale = (f, da, a) => { //fascia di PaCO2 attesa al variare di HCO3
        const sx = [], dx = [];
        for (let h = da; h <= a; h++) { const e = f(h); sx.push([e.min, h]); dx.unshift([e.max, h]); }
        return poligono(sx.concat(dx));
    };
    const orizzontale = (f, tipo, da, a) => poligono([[da, f(da)[tipo] - 2], [a, f(a)[tipo] - 2], [a, f(a)[tipo] + 2], [da, f(da)[tipo] + 2]]);
    const fasce = [
        ["ac", verticale(COMPENSO.ma, 4, 22), "Acidosi metabolica compensata"], ["al", verticale(COMPENSO.mk, 26, 47), "Alcalosi metabolica compensata"],
        ["ac", orizzontale(COMPENSO.ra, "acuto", 45, 90), "Acidosi respiratoria acuta"], ["ac", orizzontale(COMPENSO.ra, "cronico", 45, 90), "Acidosi respiratoria cronica"],
        ["al", orizzontale(COMPENSO.rk, "acuto", 13, 35), "Alcalosi respiratoria acuta"], ["al", orizzontale(COMPENSO.rk, "cronico", 13, 35), "Alcalosi respiratoria cronica"]
    ];
    let s = "";
    for (let c = 10; c <= 90; c += 10) s += `<text class="tacca" x="${x(c)}" y="${H - B + 20}" text-anchor="middle">${c}</text>`;
    for (let h = 0; h <= 40; h += 10) s += `<line class="griglia" x1="${L}" x2="${W - R}" y1="${y(h)}" y2="${y(h)}"/><text class="tacca" x="${L - 8}" y="${y(h) + 4}" text-anchor="end">${h}</text>`;
    const bordo = k => k * X[1] <= Y[1] ? [X[1], k * X[1]] : [Y[1] / k, Y[1]];
    const a = pend(7.35), b = pend(7.45);
    s += `<polygon class="cuneo" points="${poligono([[X[0], a * X[0]], bordo(a), bordo(b), [X[0], b * X[0]]])}"/>`;
    s += fasce.map(f => `<polygon class="fascia ${f[0]}" points="${f[1]}"><title>${f[2]}</title></polygon>`).join("");
    s += [7.0, 7.2, 7.4, 7.6].map(ph => {
        const f = bordo(pend(ph)), destra = f[0] === X[1];
        return `<line class="iso" x1="${x(X[0])}" y1="${y(pend(ph) * X[0])}" x2="${x(f[0])}" y2="${y(f[1])}"/>`
            + `<text class="tacca" x="${x(f[0]) + (destra ? 6 : 0)}" y="${y(f[1]) + (destra ? 4 : -7)}" text-anchor="${destra ? "start" : "middle"}">pH ${n(ph, 1)}</text>`;
    }).join("");
    s += `<rect class="norma" x="${x(35)}" y="${y(26)}" width="${x(45) - x(35)}" height="${y(22) - y(26)}" rx="3"/>`;
    const et = (c, h, t, anc = "start") => `<text class="etichetta" x="${x(c)}" y="${y(h)}" text-anchor="${anc}">${t.split("|").map((r, i) => `<tspan x="${x(c)}" dy="${i ? "1.15em" : 0}">${r}</tspan>`).join("")}</text>`;
    s += et(23, 7, "Acidosi|metabolica") + et(41, 41, "Alcalosi|metabolica", "end")
        + et(88, 23, "Acidosi|resp. acuta", "end") + et(64, 39.5, "Acidosi|resp. cronica")
        + et(11, 31, "Alcalosi resp.|acuta (sopra)|cronica (sotto)");
    s += `<text class="asse" x="${(L + W - R) / 2}" y="${H - 6}" text-anchor="middle">PaCO₂ (mmHg)</text><text class="asse" x="${L - 36}" y="17">HCO₃⁻ (mmol/l)</text>`;
    let fuori = false;
    if (v) {
        const c = Math.min(X[1], Math.max(X[0], v.paco2)), h = Math.min(Y[1], Math.max(Y[0], v.hco3));
        fuori = c !== v.paco2 || h !== v.hco3;
        s += `<circle class="punto" cx="${x(c)}" cy="${y(h)}" r="9"><title>PaCO₂ ${n(v.paco2)}, HCO₃⁻ ${n(v.hco3, 1)}, pH ${n(v.ph, 2)}</title></circle>`;
    }
    return { svg: `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Mappa di PaCO₂ e bicarbonati con le zone dei disturbi${v ? `; paziente a PaCO₂ ${n(v.paco2)} e HCO₃⁻ ${n(v.hco3, 1)}` : ""}">${s}</svg>`, fuori };
}

if (typeof document !== "undefined") {
    const $ = id => document.getElementById(id);
    const campi = Object.keys(PLAUSIBILE);
    const predefiniti = { fio2: "21", patm: "760", ph2o: "47", rq: "0,8" };
    let esempio = null;

    //Accetta sia la virgola che il punto; NaN se non è un numero
    const leggi = k => { const s = $(k).value.trim().replace(",", "."); return s === "" ? null : Number(s); };

    const stato = (k, valore) => {
        if (valore == null) return "";
        if (Number.isNaN(valore)) return "non è un numero";
        const x = k === "fio2" && valore > 1 ? valore / 100 : k === "albumina" && valore > 10 ? valore / 10 : valore;
        if (x < PLAUSIBILE[k][0] || x > PLAUSIBILE[k][1]) return "da controllare";
        if (k === "albumina") return x < 3.5 ? "↓ bassa" : "";
        if (!NORMA[k]) return "";
        return ["↓ basso", "", "↑ alto"][livello(x, NORMA[k]) + 1];
    };

    const aggiorna = () => {
        const v = {}, nonNumeri = [];
        campi.forEach(k => {
            v[k] = leggi(k);
            const s = stato(k, v[k]);
            $(k + "-stato").textContent = s;
            $(k).setAttribute("aria-invalid", /numero|controllare/.test(s));
            if (Number.isNaN(v[k])) { nonNumeri.push(k); v[k] = null; }
            else if (v[k] == null && ["patm", "ph2o", "rq"].includes(k)) delete v[k]; //vuoto = predefinito
        });
        const r = nonNumeri.length ? { ok: false, errori: nonNumeri, mancanti: [] } : analizza(v);
        const vuoto = campi.every(k => $(k).value.trim() === (predefiniti[k] || ""));
        const mappa = disegnaMappa(r.ok ? r.v : null);
        $("mappa").innerHTML = mappa.svg;
        $("mappa-nota").textContent = r.ok ? "Il punto è il tuo paziente." + (mappa.fuori ? " È fuori scala: è disegnato sul bordo." : "") : "Qui comparirà il punto del tuo paziente.";
        $("verdetto").className = "verdetto " + (r.ok ? ["acido", "neutro", "basico"][r.statoPh + 1] : "vuoto");
        $("ago").hidden = !r.ok;
        if (!r.ok) {
            $("titolo").textContent = r.errori.length ? "Controlla i valori" : vuoto ? "Inserisci pH e PaCO₂ per iniziare" : "Manca " + r.mancanti.map(k => NOMI[k]).join(" e ");
            $("sintesi").textContent = r.errori.length ? "Sembra un errore di battitura: " + r.errori.map(k => NOMI[k]).join(", ") + "."
                : "Il risultato si aggiorna mentre scrivi. Se non ricordi come funziona, prova un esempio qui sopra.";
            $("avvisi").innerHTML = $("passi").innerHTML = $("cause").innerHTML = "";
            $("dettagli").hidden = true;
            return;
        }
        $("dettagli").hidden = false;
        $("ago").style.left = Math.min(100, Math.max(0, (r.v.ph - 6.9) / 0.9 * 100)) + "%";
        $("ago").textContent = n(r.v.ph, 2);
        $("titolo").textContent = titoloVerdetto(r);
        $("sintesi").innerHTML = (esempio ? `<b>Esempio: ${esempio}.</b> ` : "") + frasiVerdetto(r);
        $("avvisi").innerHTML = avvisi(r).map(a => `<li>${a}</li>`).join("");
        $("passi").innerHTML = passi(r).map(p => `<li><h3>${p.titolo}</h3><p class="esito">${p.esito}</p>${p.conto ? `<p class="conto">${p.conto}</p>` : ""}<p class="spiega">${p.testo}</p></li>`).join("");
        $("cause").innerHTML = r.lista.length ? "<h2>A cosa pensare</h2><div class=\"griglia-cause\">" + r.lista.map(k => {
            const [t, perche, voci, poi] = testoCausa(k, r.gap);
            return `<article><h3>${t}</h3><p>${perche}</p><ul>${voci.map(x => `<li>${x}</li>`).join("")}</ul>${poi ? `<p class="poi">${poi}</p>` : ""}</article>`;
        }).join("") + "</div>" : "";
    };

    const riempi = valori => campi.forEach(k => { $(k).value = valori[k] != null ? String(valori[k]).replace(".", ",") : predefiniti[k] || ""; });

    $("esempi").innerHTML = "<option value=\"\">Prova un esempio</option>" + ESEMPI.map((e, i) => `<option value="${i}">${e[0]}</option>`).join("");
    $("esempi").addEventListener("change", e => {
        if (e.target.value === "") return;
        esempio = ESEMPI[e.target.value][0];
        riempi(ESEMPI[e.target.value][1]);
        aggiorna();
    });
    $("modulo").addEventListener("input", e => {
        if (e.target.id === "esempi") return;
        esempio = null;
        $("esempi").value = "";
        aggiorna();
    });
    $("modulo").addEventListener("submit", e => { e.preventDefault(); $("verdetto").scrollIntoView(); });
    $("svuota").addEventListener("click", () => { esempio = null; $("esempi").value = ""; riempi({}); aggiorna(); $("ph").focus(); });
    $("mostra").addEventListener("change", e => document.body.classList.toggle("compatto", !e.target.checked));
    document.body.classList.toggle("compatto", !$("mostra").checked);
    riempi({});
    aggiorna();
}
