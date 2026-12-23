/* Tumore del rene: RENAL, PADUA e SPARE, rischio dopo l'intervento, cisti di Bosniak, IMDC. */
const PMCR = "https://pmc.ncbi.nlm.nih.gov/articles/";
const FONTI_RENE = [
    ["eau", "EAU Guidelines on Renal Cell Carcinoma, aggiornamento limitato marzo 2026.", "https://uroweb.org/guidelines/renal-cell-carcinoma", "passaggi"],
    ["oconnor", "O'Connor E, Timm B, Lawrentschuk N, Ischia J. Open partial nephrectomy: current review. Transl Androl Urol 2020;9(6):3149–3159. doi:10.21037/tau-20-474. Tabella 3: punti di RENAL e PADUA.", PMCR + "PMC7807322/", "passaggi"],
    ["corradi", "Corradi R, Vertosick E, Nguyen D, et al. Nephrometry scores and perioperative outcomes following robotic partial nephrectomy. Int Braz J Urol 2017;43(6):1075–1083. doi:10.1590/S1677-5538.IBJU.2016.0571.", PMCR + "PMC5734070/", "passaggi"],
    ["trifecta", "Karamık K, Aktaş Y, Erdemir AG, et al. Predicting Strict Trifecta Outcomes after Robot-Assisted Partial Nephrectomy: Comparison of RENAL, PADUA, and C-Index Scores. J Kidney Cancer VHL 2021;8(4):1–12. doi:10.15586/jkcvhl.v8i4.183.", PMCR + "PMC8490181/", "passaggi"],
    ["annals", "Arora M, Randhawa LS, Lakhera D, et al. Interobserver reproducibility of RENAL nephrometry score in comparison to simplified PADUA Renal nephrometry score. Urol Ann 2023;15(4):373–382. doi:10.4103/ua.ua_37_23. Punti SPARE e immagini TC.", PMCR + "PMC10699184/", "passaggi"],
    ["kutikov", "Kutikov A, Uzzo RG. The R.E.N.A.L. nephrometry score: a comprehensive standardized system for quantitating renal tumor size, location and depth. J Urol 2009;182(3):844–853. doi:10.1016/j.juro.2009.05.035. Articolo originale.", "https://doi.org/10.1016/j.juro.2009.05.035", false],
    ["ficarra", "Ficarra V, Novara G, Secco S, et al. Preoperative aspects and dimensions used for an anatomical (PADUA) classification of renal tumours in patients who are candidates for nephron-sparing surgery. Eur Urol 2009;56(5):786–793. doi:10.1016/j.eururo.2009.07.040. Articolo originale.", "https://doi.org/10.1016/j.eururo.2009.07.040", false]
];
//d = diametro in cm; eso, vic, polo 1–3; long, bordo, seno, via 1–2
function nefrometria(x) {
    const R = x.d <= 4 ? 1 : x.d < 7 ? 2 : 3, P = x.d <= 4 ? 1 : x.d <= 7 ? 2 : 3;
    const renal = x.eso && x.vic && x.polo ? R + x.eso + x.vic + x.polo : null;
    const padua = x.eso && x.long && x.bordo && x.seno && x.via ? P + x.eso + x.long + x.bordo + x.seno + x.via : null;
    const spare = x.eso && x.bordo && x.seno ? [0, 2, 4][P - 1] + (x.eso - 1) + (x.seno - 1) * 3 + (x.bordo - 1) * 2 : null;
    const fascia = (p, a, b) => p == null ? "" : p <= a ? "bassa" : p <= b ? "intermedia" : "alta";
    return { R, P, renal, padua, spare, fR: fascia(renal, 6, 9), fP: fascia(padua, 7, 9), fS: fascia(spare, 3, 7) };
}
const cT = d => d <= 4 ? "T1a" : d <= 7 ? "T1b" : d <= 10 ? "T2a" : "T2b";
//Tabelle 6.3 e 9.1 EAU 2026. pT: "1a","1b","2","3","4"
function rischioDopo(x) {
    let punti = null, classe;
    if (x.tipo === "cc") {
        punti = { "1a": 0, "1b": 2, "2": 3, "3": 4, "4": 4 }[x.pT] + (x.n ? 2 : 0) + (x.d >= 10 ? 1 : 0) + { 1: 0, 2: 0, 3: 1, 4: 3 }[x.g] + (x.necrosi ? 1 : 0);
        classe = punti <= 2 ? 0 : punti <= 5 ? 1 : 2;
    } else classe = x.n || ["2", "3", "4"].includes(x.pT) ? 2 : x.g >= 3 ? 1 : 0;
    let venuss = null;
    if (x.tipo === "pap") venuss = { "1a": 0, "1b": 0, "2": 1, "3": 2, "4": 2 }[x.pT] + (x.n ? 3 : 0) + (x.d > 4 ? 2 : 0) + (x.g >= 3 ? 2 : 0) + (x.trombo ? 2 : 0);
    return { punti, classe, venuss };
}
const TC_MESI = [[6, 18, 30], [6, 12, 24, 36], [3, 6, 12, 18, 24, 36]];

if (typeof module !== "undefined") module.exports = { nefrometria, cT, rischioDopo, TC_MESI };

if (typeof document !== "undefined") {
    const rif = creaRif(FONTI_RENE), f = (x, d = 1) => x.toLocaleString("it-IT", { maximumFractionDigits: d });
    //Schema originale: margine laterale a sinistra, ilo a destra
    const T = "fill=\"#6f8fd6\" fill-opacity=\".88\" stroke=\"#2f4a8f\" stroke-width=\"1.5\"";
    const rene = (tumori, sopra = "") => `<svg viewBox="-8 0 128 150" aria-hidden="true"><path d="M62 12C30 8 14 40 14 75s16 67 48 63c22-3 28-20 18-38-8-12-8-38 0-50 10-18 4-35-18-38Z" fill="#d98a7d" stroke="#8c3f36" stroke-width="2"/><path d="M78 50c-14-6-30 6-30 25s16 31 30 25c-6-12-6-38 0-50Z" fill="#f6e3b4"/><path d="M58 58l12 12h14l8 62M54 75h18M58 92l12-12" fill="none" stroke="#c79a2b" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>${tumori.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" ${T}/>`).join("")}${sopra}</svg>`;
    const oriz = (y, d) => `<path d="M-6 ${y}H100" stroke="#222" stroke-width="1.3"${d ? " stroke-dasharray=\"4 3\"" : ""}/>`, linee = oriz(50) + oriz(100), vert = "<path d=\"M50 3V147\" stroke=\"#222\" stroke-width=\"1.3\" stroke-dasharray=\"4 3\"/>";
    const FIGURE = {
        eso: [[rene([[9, 75, 14]]), "Metà o più fuori"], [rene([[21, 75, 14]]), "Meno di metà fuori"], [rene([[31, 75, 11]]), "Tutto dentro"]],
        vic: [[rene([[12, 75, 11]]), "7 mm o più"], [rene([[28, 75, 12]]), "Tra 4 e 7 mm"], [rene([[36, 75, 13]]), "4 mm o meno"]],
        polo: [[rene([[32, 30, 11], [34, 122, 10]], linee), "Tutto fuori dalle linee polari"], [rene([[24, 44, 11]], linee), "Attraversa una linea, per metà o meno"], [rene([[20, 53, 8], [18, 76, 9], [34, 91, 7]], linee + oriz(75, 1)), "Più di metà oltre la linea, sulla mezzeria, o tutto in mezzo"]],
        long: [[rene([[32, 30, 11], [34, 122, 10]], linee), "Superiore o inferiore"], [rene([[18, 75, 13]], linee), "In mezzo, per metà o più"]],
        bordo: [[rene([[15, 60, 11]], vert), "Laterale"], [rene([[84, 34, 11]], vert), "Mediale"]],
        seno: [[rene([[15, 60, 11]]), "Non coinvolto"], [rene([[44, 70, 14]]), "Coinvolto"]],
        via: [[rene([[15, 60, 11]]), "Libera"], [rene([[56, 60, 12]]), "Spostata o infiltrata"]]
    };
    document.querySelectorAll("[data-figure]").forEach(e => { const k = e.dataset.figure; e.innerHTML = FIGURE[k].map(([s, t], i) => `<label><input type="radio" name="${k}" value="${i + 1}">${s}<span>${t}</span></label>`).join(""); });

    const VISTE = {
        prima(S) {
            const d = S.n("diam"), x = { d };
            ["eso", "vic", "polo", "long", "bordo", "seno", "via"].forEach(k => { x[k] = Number(S.v(k)); });
            if (d == null) return ["", "Inserisci il diametro massimo", "In centimetri, dalla TC o dalla risonanza.", [], []];
            const r = nefrometria(x), t = cT(d), lato = S.v("lato"), manca = [r.renal == null && "RENAL", r.padua == null && "PADUA", r.spare == null && "SPARE"].filter(Boolean);
            const unico = S.c("unico"), fragile = S.c("fragile"), breve = S.c("breve"), alta = [r.fR, r.fP, r.fS].includes("alta");
            const righe = [["RENAL", r.renal == null ? "–" : r.renal + (lato || ""), "4–12", r.fR || "da completare"], ["PADUA", r.padua == null ? "–" : r.padua + (["a", "p"].includes(lato) ? lato : ""), "6–14", r.fP || "da completare"], ["SPARE", r.spare == null ? "–" : r.spare, "0–10", r.fS || "da completare"]];
            const voce = (n, p) => `${n} ${p}`;
            const sez = [["Punteggi", tabella(["", "Punti", "Intervallo", "Complessità"], righe.map(a => [`<b>${a[0]}</b>`, `<b>${a[1]}</b>`, a[2], a[3]]))]];
            if (r.renal != null) sez.push(["Come si arriva al RENAL", [`${voce("Raggio", r.R)} + ${voce("Esofitico", x.eso)} + ${voce("Vicinanza", x.vic)} + ${voce("Linee polari", x.polo)} = <b>${r.renal}</b>.${rif("oconnor")}`, lato && `<b>Lettera ${lato}</b>: ${{ a: "anteriore", p: "posteriore", x: "né anteriore né posteriore" }[lato]}. Non dà punti.`]]);
            sez.push(["Cosa fare", breve ? [`<b>Vigile attesa</b>: aspettativa di vita ridotta e paziente molto fragile.${rif("eau:44")}`] : [
                t.startsWith("T1") && !fragile && `<b>Nefrectomia parziale</b>, se fattibile. Nei T1 è la raccomandazione forte.${rif("eau:35")}`,
                t.startsWith("T2") && !fragile && (unico ? `<b>Nefrectomia parziale se tecnicamente possibile</b>: rene unico o insufficienza renale.${rif("eau:35")}` : `<b>Nefrectomia radicale</b> laparoscopica o robotica.${rif("eau:40")}`),
                t === "T1a" && `<b>Sorveglianza attiva</b>: possibile se non serve trattare subito${d < 2 ? ", soprattutto sotto 2 cm" : ""}. Biopsia in casi selezionati.${rif("eau:24/44")}`,
                fragile && t.startsWith("T1") && `<b>Non operabile</b>: ablazione o radioterapia stereotassica. Prima biopsia, in un tempo separato.${rif("eau:44")}`,
                fragile && t.startsWith("T1") && (d > 4 ? `<b>Oltre 4 cm</b>: né radiofrequenza né crioablazione di routine.${rif("eau:44")}` : d > 3 && `<b>Oltre 3 cm</b>: evita la radiofrequenza di routine.${rif("eau:44")}`),
                fragile && t.startsWith("T2") && "<b>Non operabile e oltre 7 cm</b>: caso da discutere in gruppo multidisciplinare.",
                alta && !fragile && "<b>Complessità alta</b>: non esclude la parziale. Pesa esperienza del chirurgo e centro, e avvisa della possibile conversione a radicale."]]);
            sez.push(["Prima di decidere", [`<b>Funzione separata dei due reni</b> (scintigrafia) se il filtrato è ridotto, il rene è unico o i tumori sono più di uno.${rif("eau:18")}`, `<b>TC torace</b>: si può evitare solo in cT1a cN0 senza sintomi, anemia o piastrine alte.${rif("eau:20/24")}`, `<b>Visita nefrologica</b> se il filtrato previsto scende sotto 45. <a href="misure.html#filtrato">Calcola il filtrato</a>${rif("eau:30")}`]]);
            if (r.fR || r.fP) sez.push(["Cosa aspettarsi", [`<b>Risultato ideale dopo parziale robotica</b>, su 91 pazienti: RENAL basso 85%, intermedio 50%, alto 20%. PADUA basso 92%, intermedio 61%, alto 28%.${rif("trifecta")}`, `<b>Il più accurato</b> in un confronto su 202 candidati era SPARE.${rif("eau:17/18")}`]]);
            return [alta ? "rosso" : r.fR || r.fP ? "viola" : "", manca.length === 3 ? `c${t}: completa i disegni` : [r.renal != null && `RENAL ${r.renal}${lato}`, r.padua != null && `PADUA ${r.padua}`].filter(Boolean).join(" · ") || `SPARE ${r.spare}`, `c${t}, se limitato al rene.${manca.length && manca.length < 3 ? " Mancano dati per " + manca.join(" e ") + "." : ""}`, [], sez];
        },
        dopo(S) {
            const d = S.n("pd"), pT = S.v("pt"), g = Number(S.v("grado")), tipo = S.v("tipo"), data = document.getElementById("data").value;
            S.mostra("solo-cc", tipo === "cc");
            S.mostra("solo-pap", tipo === "pap");
            if (d == null || !pT || !g || !tipo) return ["", "Completa istotipo, pT, grado e diametro", "Dal referto istologico.", [], []];
            const r = rischioDopo({ d, pT, g, tipo, n: S.c("pn"), necrosi: S.c("necrosi"), trombo: S.c("trombo") }), k = r.classe, nome = ["basso", "intermedio", "alto"][k];
            const strano = pT === "1a" && d > 4 || pT === "1b" && (d <= 4 || d > 7) || pT === "2" && d <= 7;
            const cal = TC_MESI[k].map(m => `<li><strong>${m} mesi</strong><span>${data ? mese(piuMesi(data, m)) : ""}</span><span class="dose">TC</span></li>`).join("");
            return [["blu", "viola", "rosso"][k], `Rischio ${nome} di recidiva`, tipo === "cc" ? `Leibovich 2003: ${r.punti} punti.` : "Criteri EAU per i tumori non a cellule chiare.", [strano && "<b>pT e diametro non tornano</b>: ricontrolla il referto."], [
                ["TC torace e addome", `<ul class="calendario">${cal}</ul>` + elenco([["<b>Dopo 3 anni</b>: una TC ogni 2 anni. Dopo 5 anni di regola si smette.", "<b>Dopo 3 anni</b>: una TC all'anno. <b>Dopo 5 anni</b>: ogni 2 anni, oppure si smette.", "<b>Dopo 3 anni</b>: una TC all'anno. <b>Dopo 5 anni</b>: ogni 2 anni."][k] + rif("eau:79/80"), `<b>Al posto della TC addome</b> va bene la risonanza.${rif("eau:80")}`, !data && "<b>Scrivi la data dell'intervento</b> per avere i mesi esatti."].filter(Boolean))],
                ["Da ricordare", [`<b>Margine positivo dopo parziale</b>: controlli più fitti.${rif("eau:81")}`, `<b>Filtrato sotto 45, o malattia renale nota</b>: nefrologo.${rif("eau:81")}`, `<b>PET e scintigrafia ossea</b>: non di routine.${rif("eau:79")}`, tipo === "cc" && (S.c("pn") || pT === "3" || pT === "4" || pT === "2" && g === 4) && `<b>Pembrolizumab adiuvante</b>: rientra nei criteri. Mandalo subito dall'oncologo: si inizia entro 12–16 settimane.${rif("eau:53")}`, r.venuss != null && `<b>VENUSS</b>: ${r.venuss} punti, rischio ${r.venuss <= 2 ? "basso" : r.venuss <= 5 ? "intermedio" : "alto"}. L'EAU lo consiglia per il papillare, ma il calendario usa i criteri della tabella 9.1.${rif("eau:29/30/80")}`]]]];
        },
        cisti(S) {
            const b = S.v("bosniak"), B = {
                1: ["blu", "Bosniak I: benigna", "Nessun controllo.", "Parete sottile (2 mm o meno), liquido semplice, niente setti né calcificazioni."],
                2: ["blu", "Bosniak II: benigna", "Nessun controllo.", "Da 1 a 3 setti sottili, oppure massa omogenea che non prende contrasto."],
                "2F": ["viola", "Bosniak IIF: da seguire", "Controlli fino a 5 anni: alcune sono maligne.", "Parete o setti lisci di 3 mm che prendono contrasto, oppure 4 o più setti sottili."],
                3: ["viola", "Bosniak III: chirurgia o sorveglianza attiva", "Più della metà è maligna.", "Parete o setti di 4 mm o più, oppure irregolari, che prendono contrasto."],
                4: ["rosso", "Bosniak IV: tratta come un tumore del rene", "La maggior parte è maligna.", "Noduli che prendono contrasto."]
            }[b];
            if (!B) return ["", "Scegli la classe di Bosniak", "È scritta nel referto di TC o risonanza.", [], []];
            return [B[0], B[1], B[2], [], [["Come si riconosce", [`${B[3]}${rif("eau:21")}`]], ["Cosa fare", [b === "2F" && "<b>Prossimo controllo</b>: di solito a 6 mesi, poi ogni anno. Ripeti lo stesso esame.", b === "3" && `<b>Sorveglianza attiva o intervento</b> come per un tumore localizzato.${rif("eau:16")}`, b === "4" && `<b>Intervento</b> come per un tumore localizzato.${rif("eau:16")}`, (b === "3" || b === "4") && `<b>Non fare la biopsia</b>, a meno che ci sia una parte solida ben visibile.${rif("eau:24")}`, ["2F", "3"].includes(b) && `<b>Se la TC è dubbia</b>: risonanza o ecografia con contrasto, più sensibili.${rif("eau:19")}`, ["1", "2"].includes(b) && "<b>Chirurgia solo se dà sintomi.</b>"]]]];
        },
        metastasi(S) {
            const n = ["i-ps", "i-anno", "i-hb", "i-ca", "i-neu", "i-plt"].filter(S.c).length, k = n === 0 ? 0 : n <= 2 ? 1 : 2;
            return [["blu", "viola", "rosso"][k], `IMDC: prognosi ${["favorevole", "intermedia", "sfavorevole"][k]}`, `${n === 1 ? "1 fattore" : n + " fattori"} su 6. Vale se hai controllato tutte le voci.`, [], [["Nefrectomia citoriduttiva", [
                k === 2 ? `<b>Non farla.</b>${rif("eau:55")}` : k === 1 && `<b>Non subito</b> se il tumore primitivo non dà sintomi e serve una terapia sistemica: si comincia con quella.${rif("eau:55")}`,
                k < 2 && `<b>Subito</b> se sta bene e non serve terapia sistemica, oppure se le poche metastasi si possono togliere tutte.${rif("eau:55")}`, `<b>Più avanti</b>: riparlane se la terapia sistemica funziona.${rif("eau:55")}`]], ["Passi successivi", ["<b>Oncologo</b> per la terapia sistemica.", `<b>TC o risonanza encefalo e scintigrafia ossea</b> se ci sono sintomi o segni.${rif("eau:20")}`, `<b>Biopsia</b> prima della terapia sistemica, se manca l'istologia.${rif("eau:24")}`]]]];
        }
    };
    avviaPagina(FONTI_RENE, { diam: [0.3, 30], pd: [0.3, 30] }, S => {
        const q = S.v("quale");
        Object.keys(VISTE).forEach(k => S.mostra("q-" + k, k === q));
        return VISTE[q](S);
    });
}
