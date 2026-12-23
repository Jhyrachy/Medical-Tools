/* Tumore della vescica non muscolo-invasivo: classe di rischio EAU 2021, terapia e controlli (EAU 2026). */
const FONTI_VESCICA = [
    ["eau", "EAU Guidelines on Non-muscle-invasive Bladder Cancer (TaT1 and CIS), aggiornamento marzo 2026.", "https://uroweb.org/guidelines/non-muscle-invasive-bladder-cancer", "passaggi"],
    ["valida", "Miyake M, Kitamura H, Nishimura N, et al. Validation of non-muscle-invasive bladder cancer risk stratification updated in the 2021 European Association of Urology guidelines. BJUI Compass 2024;5(2):269–280. doi:10.1002/bco2.305.", "https://pmc.ncbi.nlm.nih.gov/articles/PMC10869660/", "passaggi"]
];
const CLASSI = ["basso", "intermedio", "alto", "molto alto"];
//Probabilità di progressione a 1, 5 e 10 anni senza BCG (tabella 6.3)
const PROGRESSIONE = {
    who2004: [["0,06%", "0,93%", "3,7%"], ["1,0%", "4,9%", "8,5%"], ["3,5%", "9,6%", "14%"], ["16%", "40%", "53%"]],
    who1973: [["0,12%", "0,57%", "3,0%"], ["0,65%", "3,6%", "7,4%"], ["3,8%", "11%", "14%"], ["20%", "44%", "59%"]]
};

//Tabella 6.2 con un solo sistema di grado: "LG" "HG" oppure "G1" "G2" "G3". n: fattori clinici aggiuntivi, 0-3
function classe(stadio, grado, cis, n) {
    const alto = grado === "HG" || grado === "G3", basso = grado === "LG" || grado === "G1", t1 = stadio === "T1";
    if (cis) {
        if (alto && !t1 && n === 3 || grado === "G2" && t1 && n >= 2 || alto && t1 && n >= 1) return 3;
        return 2;
    }
    if (t1 && alto) return n === 3 ? 3 : 2;
    if (basso && (n === 0 || !t1 && n === 1)) return 0;
    if (!t1 && alto) return n >= 2 ? 2 : 1;
    if (!t1) return n === 3 && grado !== "G1" ? 2 : 1;
    return n >= { LG: 2, G1: 3, G2: 1 }[grado] ? 2 : 1;
}

/* d: stadio (Ta T1 CIS), g04, g73, cis, eta, multipli, grande, recidiva, uretra, lvi, sottotipo, muscolo (si no nd), completa (si no), seconda (già rifatta) */
function valutaVescica(d) {
    const n = [d.eta != null && d.eta > 70, d.multipli, d.grande].filter(Boolean).length, speciali = ["uretra", "lvi", "sottotipo"].filter(k => d[k]);
    if (d.stadio === "T2") return { invasivo: true };
    if (!d.stadio) return { manca: "stadio" };
    const puro = d.stadio === "CIS", per = {};
    if (!puro) {
        if (d.g04) per.who2004 = classe(d.stadio, d.g04, d.cis, n);
        if (d.g73) per.who1973 = classe(d.stadio, d.g73, d.cis, n);
    }
    const v = Object.values(per);
    if (speciali.length) v.push(3);
    if (puro) v.push(2);
    if (!v.length) return { manca: "grado" };
    let r = Math.max(...v);
    if (d.recidiva && r === 0) r = 1;
    const altoGrado = d.g04 === "HG" || d.g73 === "G3", bassoTa = d.stadio === "Ta" && !altoGrado && (d.g04 === "LG" || d.g73 === "G1");
    const seconda = [];
    if (!d.seconda) {
        if (d.completa === "no") seconda.push("incompleta");
        if (d.stadio === "T1") seconda.push("t1");
        if (d.muscolo === "no" && !bassoTa && !puro) seconda.push("muscolo");
    }
    //L'età mancante può solo alzare la classe: si segnala se cambierebbe il risultato
    const conEta = d.eta == null && !speciali.length && !puro ? valutaVescica(Object.assign({}, d, { eta: 80 })).r : r;
    return { r, per, n, puro, speciali, discordi: new Set(Object.values(per)).size > 1, seconda, altoGrado, comeAlto: r >= 2 || r === 1 && altoGrado, percentuali: !puro && !speciali.length && !d.recidiva, etaConta: conEta !== r };
}

//Mesi dalla TURBT in cui fare la cistoscopia (tabella 8.2), fino a 5 anni
function controlli(r, comeAlto) {
    if (comeAlto) return [3, 6, 9, 12, 15, 18, 21, 24, 30, 36, 42, 48, 54, 60];
    return r === 0 ? [3, 12, 24, 36, 48, 60] : [3, 9, 15, 21, 27, 39, 51, 63];
}

if (typeof module !== "undefined") module.exports = { classe, valutaVescica, controlli, PROGRESSIONE };

if (typeof document !== "undefined") {
    const $ = id => document.getElementById(id), rif = creaRif(FONTI_VESCICA), scelto = n => { const e = document.querySelector(`input[name=${n}]:checked`); return e ? e.value : ""; };
    const TERAPIA = [
        [`<b>Una sola instillazione di chemioterapia</b> subito dopo la TURBT. Poi nessun'altra.${rif("eau:48")}`],
        [`<b>Chemioterapia endovescicale</b>: prima scelta per la maggior parte, non oltre un anno.${rif("eau:47/48")}`, `<b>In alternativa BCG per 1 anno</b>: 6 instillazioni settimanali, poi 3 settimanali a 3, 6 e 12 mesi.${rif("eau:34/48")}`, `<b>Decidi in base a</b> rischio di recidiva, effetti collaterali e disponibilità.${rif("eau:48")}`],
        [`<b>BCG a dose piena per 1–3 anni</b>: 6 instillazioni settimanali, poi 3 settimanali a 3, 6, 12, 18, 24, 30 e 36 mesi.${rif("eau:35/47")}`, `<b>Parla anche di cistectomia radicale subito.</b>${rif("eau:47/48")}`, `<b>Discuti il caso nel gruppo multidisciplinare</b>, compresa l'aggiunta di sasanlimab o durvalumab al BCG.${rif("eau:47")}`],
        [`<b>Proponi la cistectomia radicale subito.</b>${rif("eau:47/48")}`, `<b>BCG a dose piena per 1–3 anni</b> se rifiuta o non può essere operato.${rif("eau:47/48")}`, `<b>Discuti il caso nel gruppo multidisciplinare</b>, compresa l'aggiunta di sasanlimab o durvalumab al BCG.${rif("eau:47")}`]
    ];
    const PERCHE = { incompleta: "la prima era incompleta o dubbia", t1: "è un T1", muscolo: "manca il muscolo nel pezzo" };
    const dopo = (data, mesi) => { const x = new Date(data + "T12:00"), g = x.getDate(); x.setDate(1); x.setMonth(x.getMonth() + mesi); x.setDate(Math.min(g, new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate())); return x.toLocaleDateString("it-IT", { month: "short", year: "numeric" }); };

    function aggiorna() {
        const x = numero($("eta").value), male = x != null && (isNaN(x) || x < 18 || x > 110), d = { eta: male ? null : x };
        $("eta-stato").textContent = male ? "Da 18 a 110" : "";
        ["stadio", "g04", "g73", "muscolo", "completa"].forEach(k => { d[k] = scelto(k); });
        ["cis", "multipli", "grande", "recidiva", "uretra", "lvi", "sottotipo", "seconda"].forEach(k => { d[k] = $(k).checked; });
        $("gradi").hidden = d.stadio === "CIS" || d.stadio === "T2";
        $("riga-cis").hidden = d.stadio === "CIS";
        const r = valutaVescica(d), sez = [], avvisi = [];
        const TESTI = r.invasivo ? ["rosso", "Muscolo-invasivo: questa pagina non vale", "Stadia con TC torace-addome e discuti nel gruppo multidisciplinare chemioterapia e cistectomia, o trattamento trimodale."]
            : r.manca ? ["", r.manca === "stadio" ? "Scegli lo stadio" : "Scegli il grado", r.manca === "stadio" ? "Serve il referto istologico della TURBT." : "Basta un sistema: basso o alto grado, oppure G1–G3."]
            : [["blu", "viola", "rosso", "rosso"][r.r], `Rischio ${CLASSI[r.r]}`, ["Una sola instillazione, poi cistoscopie per 5 anni.", "Instillazioni di chemioterapia fino a un anno, oppure BCG.", "BCG per 1–3 anni, parlando anche di cistectomia.", "Cistectomia radicale da proporre subito; BCG se non si opera."][r.r]];
        $("decisione").className = "decisione " + TESTI[0];
        $("decisione").innerHTML = `<h2>${TESTI[1]}</h2><p>${r.seconda && r.seconda.length ? "Prima rifai la TURBT: la classe può cambiare. " : ""}${TESTI[2]}</p>`;
        if (r.r != null) {
            if (r.seconda.length) avvisi.push(`<b>Seconda TURBT tra 2 e 6 settimane</b>: ${r.seconda.map(k => PERCHE[k]).join(", ")}. Resecando anche la sede del primo tumore.${rif("eau:23")}`);
            if (r.discordi) avvisi.push(`<b>I due sistemi di grado danno classi diverse</b>: ${CLASSI[r.per.who2004]} con basso/alto grado, ${CLASSI[r.per.who1973]} con G1–G3. Uso la più alta.`);
            if (r.etaConta) avvisi.push(`<b>Manca l'età</b>: oltre 70 anni la classe salirebbe.${rif("eau:26")}`);
            if (r.speciali.length) avvisi.push(`<b>Rischio molto alto a prescindere</b>: ${r.speciali.map(k => ({ uretra: "CIS nell'uretra prostatica", lvi: "invasione linfovascolare", sottotipo: "sottotipo istologico aggressivo" })[k]).join(", ")}.${rif("eau:26")}`);
            if (d.recidiva) avvisi.push(`<b>Recidiva</b>: mai rischio basso. La tabella nasce da tumori primitivi, quindi qui vale come orientamento.${rif("eau:26")}`);
            sez.push(["Terapia", TERAPIA[r.r].concat(r.speciali.includes("uretra") ? [`<b>Se si conserva la vescica con CIS nell'uretra prostatica</b>: TURP, poi BCG.${rif("eau:47")}`] : [], `<b>Se fuma, deve smettere</b>: aiutalo già attorno all'intervento.${rif("eau:28/47")}`)]);
            sez.push(["Instillazione subito dopo la TURBT", [`<b>Quando</b>: entro 24 ore, meglio entro 2.${rif("eau:29/47")}`, `<b>A chi</b>: se il tumore sembra a basso rischio, o se è una piccola recidiva comparsa dopo più di un anno.${rif("eau:47")}`, `<b>Mai</b> con perforazione certa o sospetta, o sanguinamento che richiede lavaggio.${rif("eau:47")}`, `<b>Se non si può</b>: lavaggio continuo con fisiologica o acqua.${rif("eau:47")}`]]);
            if (r.r > 0) sez.push(["Prima di ogni BCG", [`<b>Non farlo</b> nelle prime 2 settimane dalla TURBT, con sangue visibile nelle urine, dopo un cateterismo traumatico o con infezione sintomatica.${rif("eau:48")}`, `<b>Febbre oltre 38,5 °C per più di 48 ore dopo il BCG</b>: sospendi il BCG per sempre e chiama subito l'infettivologo.${rif("eau:33")}`]]);
            if (r.percentuali) {
                const righe = Object.keys(r.per).map(k => `<tr><td>${k === "who2004" ? "Basso/alto grado" : "G1–G3"}: ${CLASSI[r.per[k]]}</td>${PROGRESSIONE[k][r.per[k]].map(y => `<td><b>${y}</b></td>`).join("")}</tr>`).join("");
                sez.push(["Rischio di diventare muscolo-invasivo", `<div class="scorri"><table class="regole"><thead><tr><th>Sistema</th><th>1 anno</th><th>5 anni</th><th>10 anni</th></tr></thead><tbody>${righe}</tbody></table></div><p class="aiuto"><b>Senza BCG.</b>${rif("eau:27")} Con il BCG è più basso: a 5 anni circa 16% nel rischio molto alto.${rif("valida")}</p>`]);
            }
            const data = $("data").value, mesi = controlli(r.r, r.comeAlto);
            sez.push(["Controlli", (r.r === 1 && r.comeAlto ? `<p><b>Rischio intermedio ma alto grado: si controlla come il rischio alto.</b>${rif("eau:51")}</p>` : "") + `<ul class="calendario">${mesi.map(m => `<li><strong>${m} mesi</strong>${data ? `<span>${dopo(data, m)}</span>` : ""}</li>`).join("")}</ul>` + elenco([
                `<b>Cistoscopia</b>${r.comeAlto ? " e <b>citologia</b>" : ""} a queste scadenze, se sono negative.${rif("eau:51/52")}`,
                r.comeAlto ? "<b>Poi ogni anno per tutta la vita.</b>" + rif("eau:51/52") : r.r === 0 ? `<b>Dopo 5 anni si può smettere.</b>${rif("eau:49/51")}` : `<b>Poi ogni anno fino a 10 anni.</b>${rif("eau:51")}`,
                r.comeAlto ? `<b>Uro-TC</b> ogni anno fino a 5 anni, poi ogni 2 fino a 10.${rif("eau:51")}` : `<b>Citologia e TC</b>: non di routine.${rif("eau:50/51")}`,
                r.comeAlto && `<b>Citologia positiva senza tumore visibile</b>: biopsie multiple o a fluorescenza, uro-TC, biopsia dell'uretra prostatica.${rif("eau:52")}`].filter(Boolean))]);
        }
        $("avvisi").innerHTML = avvisi.map(y => `<li>${y}</li>`).join("");
        $("corpo").innerHTML = sez.map(([t, v]) => `<section><h2>${t}</h2>${Array.isArray(v) ? elenco(v) : v}</section>`).join("");
    }
    $("fonti").innerHTML = elencoFonti(FONTI_VESCICA);
    riempiRif(rif);
    document.querySelector("form").addEventListener("input", aggiorna);
    document.querySelector("form").addEventListener("submit", e => e.preventDefault());
    $("svuota").addEventListener("click", () => { document.querySelector("form").reset(); aggiorna(); scrollTo(0, 0); });
    $("stampa").addEventListener("click", () => print());
    aggiorna();
}
