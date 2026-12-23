/* Diario minzionale: poliuria, poliuria notturna, capacità vescicale. */
const PMCD = "https://pmc.ncbi.nlm.nih.gov/articles/";
const FONTI_DIARIO = [
    ["luts", "EAU Guidelines on the Management of Non-neurogenic Male Lower Urinary Tract Symptoms (LUTS), aggiornamento marzo 2026.", "https://uroweb.org/guidelines/management-of-non-neurogenic-male-luts", "passaggi"],
    ["f1000", "Fine ND, Weiss JP, Wein AJ. Nocturia: consequences, classification, and management. F1000Research 2017;6. doi:10.12688/f1000research.11979.1. Tabella 2: gli indici del diario.", PMCD + "PMC5583737/", "passaggi"],
    ["wjm", "Hou XY, Zhang L, Zhang ZJ, et al. Nocturia: An overview of current evaluation and treatment strategies. World J Methodol 2025;15(4). doi:10.5662/wjm.v15.i4.104696.", PMCD + "PMC12400380/", "passaggi"],
    ["tzu", "Chang TL, Kuo HC. Nocturia, nocturnal polyuria, and nocturnal enuresis in adults: What we know and what we do not know. Tzu Chi Med J 2024;36(4):370–376. doi:10.4103/tcmj.tcmj_53_24.", PMCD + "PMC11483088/", "passaggi"]
];
//giorni: [{ g: [ml di giorno], n: [ml di notte], m: prima del mattino }]
function analizza(giorni, { eta, peso, sonno }) {
    const N = giorni.length, somma = a => a.reduce((x, y) => x + y, 0), tutti = giorni.flatMap(x => [...x.g, ...x.n, x.m]);
    const totale = somma(tutti) / N, notte = somma(giorni.map(x => somma(x.n) + x.m)) / N, max = Math.max(...tutti), risvegli = somma(giorni.map(x => x.n.length)) / N, diurne = somma(giorni.map(x => x.g.length + 1)) / N;
    const npi = notte / totale * 100, ni = notte / max, nbci = risvegli - (ni - 1), soglia = eta == null ? null : eta <= 35 ? 20 : eta < 65 ? 25 : 33;
    return { N, totale, notte, max, media: somma(tutti) / tutti.length, risvegli, diurne, npi, ni, nbci, soglia, mlkg: peso ? totale / peso : null, ora: sonno ? notte / sonno : null, poliuria: peso ? totale / peso > 40 : null, notturna: soglia == null ? null : npi > soglia, capacita: risvegli > 0 && nbci >= 1 };
}
//"250, 180 300" → [250, 180, 300]; null se c'è qualcosa che non è un volume
function volumi(testo) {
    const a = testo.trim().split(/[\s,;+]+/).filter(Boolean);
    return a.every(x => /^\d{1,4}$/.test(x) && +x >= 5 && +x <= 2000) ? a.map(Number) : null;
}

if (typeof module !== "undefined") module.exports = { analizza, volumi };

if (typeof document !== "undefined") {
    const rif = creaRif(FONTI_DIARIO), f = (x, d = 0) => x.toLocaleString("it-IT", { minimumFractionDigits: d, maximumFractionDigits: d }), $ = id => document.getElementById(id);
    avviaPagina(FONTI_DIARIO, { eta: [18, 110], peso: [30, 250], sonno: [2, 16] }, S => {
        const eta = S.n("eta"), peso = S.n("peso"), sonno = S.n("sonno"), giorni = [], note = [];
        for (const i of [1, 2, 3]) {
            const [g, n, m] = ["g", "n", "m"].map(k => $(k + i).value);
            if (!(g + n + m).trim()) continue;
            const G = volumi(g), N = volumi(n), M = volumi(m);
            if (!G || !N || !M) note.push(`<b>Giorno ${i}</b>: scrivi solo numeri interi in ml, da 5 a 2000, separati da spazi.`);
            else if (!G.length || M.length !== 1) note.push(`<b>Giorno ${i} non usato</b>: servono le minzioni di giorno e una sola prima minzione del mattino.`);
            else giorni.push({ g: G, n: N, m: M[0] });
        }
        if (!giorni.length) return ["", "Inserisci almeno un giorno", "Tre giorni danno un risultato più affidabile.", note, []];
        const r = analizza(giorni, { eta, peso, sonno }), D = [], C = [], notti = r.risvegli > 0;
        if (r.N < 3) note.push(`<b>${r.N === 1 ? "Un giorno solo" : "Solo due giorni"}</b>: l'EAU ne chiede almeno tre.${rif("luts:11")}`);
        if (eta == null) note.push("<b>Scrivi l'età</b>: la soglia della poliuria notturna cambia.");
        if (peso == null) note.push("<b>Scrivi il peso</b>: serve per dire se urina troppo nelle 24 ore.");
        if (r.poliuria) { D.push("poliuria nelle 24 ore"); C.push(["Poliuria nelle 24 ore", ["<b>Quanto beve?</b> È la causa più semplice.", `<b>Glicemia, creatinina, sodio, calcio</b>: cerca diabete, malattia renale, diabete insipido.${rif("f1000")}`, "<b>Farmaci</b>: diuretici, litio, gliflozine.", "<b>Medico curante o internista</b> se l'esame è alterato o la causa non è chiara."]]); }
        if (r.notturna && notti) { D.push("poliuria notturna"); C.push(["Poliuria notturna", [
            `<b>Cerca la causa</b>: apnee del sonno, scompenso, gambe gonfie, malattia renale, diuretico preso la sera.${rif("luts:60/62")}`, `<b>Abitudini</b>: meno liquidi la sera e meno sale.${rif("luts:62", "tzu")}`, "<b>Gambe gonfie</b>: tenerle sollevate nel pomeriggio.",
            `<b>Desmopressina</b>, se le cause sono escluse (dosi per l'uomo): ${eta < 65 ? "0,1 mg la sera, aumentabile ogni settimana fino a 0,4 mg" : "solo a basse dosi, e mai con sodio basso. Prudenza oltre i 75 anni"}. Niente liquidi da un'ora prima a 8 ore dopo.${rif("luts:63/64")}`, `<b>Sodio</b>: prima, al giorno 3, al giorno 7 e dopo un mese${eta >= 65 ? "; più spesso oltre i 65 anni" : ""}.${rif("luts:64")}`]]); }
        if (r.capacita) { D.push("vescica che di notte tiene meno"); C.push(["Vescica che di notte tiene meno", [`<b>Si alza ${f(r.risvegli, 1)} volte</b>, ma per il volume prodotto ne basterebbero ${f(Math.max(0, r.ni - 1), 1)}.${rif("f1000")}`, "<b>Cerca</b>: vescica iperattiva, ostruzione, residuo alto, infezione, calcoli, tumore della vescica.", `<b>Prossimi passi</b>: <a href="ipss.html">IPSS</a>, esame urine, residuo. <a href="misure.html#residuo">Calcola il residuo</a>`]]); }
        if (!D.length) C.push(["Cosa significa", [notti ? "<b>Nessuna causa evidente nel diario</b>: chiedi come dorme. Chi si sveglia per altri motivi spesso ne approfitta per urinare." : "<b>Non si alza di notte</b>: il diario non mostra problemi notturni.", (eta == null || peso == null) && "<b>Mancano dati</b>: completa età e peso prima di concludere."].filter(Boolean)]);
        const righe = [["Volume nelle 24 ore", `${f(r.totale)} ml${r.mlkg ? ` (${f(r.mlkg)} ml/kg)` : ""}`, "fino a 40 ml/kg"], ["Volume di notte, con la prima del mattino", `${f(r.notte)} ml`, ""], ["Quota notturna", `${f(r.npi)}%`, r.soglia ? `fino a ${r.soglia}%` : "dipende dall'età"], ["Risvegli per urinare", f(r.risvegli, 1), ""], ["Minzioni di giorno", f(r.diurne, 1), ""], ["Minzione più abbondante", `${f(r.max)} ml`, ""], ["Minzione media", `${f(r.media)} ml`, ""], ["Indice di nicturia", f(r.ni, 1), "oltre 1 ci si deve alzare"], ["Indice di capacità notturna", notti ? f(r.nbci, 1) : "–", "0 o meno"]];
        if (r.ora) righe.push(["Produzione oraria di notte", `${f(r.ora)} ml/ora`, "fino a 90 ml/ora"]);
        C.push(["I numeri", tabella(["", "Paziente", "Atteso"], righe.map(([a, b, c]) => [a, `<b>${b}</b>`, c])) + elenco([`Medie su ${r.N === 1 ? "un giorno" : r.N + " giorni"}. Formule${rif("f1000")}, soglie${rif("luts:61", "wjm")}.`])]);
        if (eta != null && eta > 35 && eta < 65 && r.npi > 20 && r.npi <= 33) note.push(`<b>Quota notturna in zona grigia</b>: tra 35 e 65 anni le soglie vanno dal 20 al 33%. Qui uso il 25%.${rif("wjm")}`);
        if (notti && r.nbci > 0 && r.nbci < 1) note.push(`<b>Capacità notturna al limite</b>: l'indice è ${f(r.nbci, 1)}, di poco sopra 0. Da solo dice poco.${rif("f1000")}`);
        const t = D.join(" e ") || (notti ? "Nessuna causa evidente" : "Diario senza problemi notturni");
        return [r.poliuria ? "rosso" : D.length ? "viola" : "blu", t[0].toUpperCase() + t.slice(1), `Si alza ${f(r.risvegli, 1)} volte per notte. Di notte produce il ${f(r.npi)}% dell'urina.`, note, C];
    });
}
