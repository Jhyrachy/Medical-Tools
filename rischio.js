/* Classi di rischio del tumore della prostata: EAU 2026, CAPRA, CAPRA-S. */
const PMCK = "https://pmc.ncbi.nlm.nih.gov/articles/";
const FONTI_RISCHIO = [
    ["eau", "EAU-EANM-ESTRO-ESUR-ISUP-SIOG Guidelines on Prostate Cancer, aggiornamento limitato marzo 2026.", "https://uroweb.org/guidelines/prostate-cancer", "passaggi"],
    ["capra", "Kang HW, Jung HD, Lee JY, et al. The Within-Group Discrimination Ability of the Cancer of the Prostate Risk Assessment Score for Men with Intermediate-Risk Prostate Cancer. J Korean Med Sci 2018;33(5):e36. doi:10.3346/jkms.2018.33.e36. Tabella 3: punti CAPRA.", PMCK + "PMC5773849/", "passaggi"],
    ["capras", "Cooperberg MR, Hilton JF, Carroll PR. The CAPRA-S score: a straightforward tool for improved prediction of outcomes after radical prostatectomy. Cancer 2011;117(22):5039–5046. doi:10.1002/cncr.26169.", PMCK + "PMC3170662/", "passaggi"],
    ["punti", "Yıkılmaz TN, Öztürk E, Güven EO, Başar H. External Validation of the Cancer of the Prostate Risk Assessment Postsurgical Score for Prediction of Disease Recurrence after Radical Prostatectomy. Adv Med 2016;2016:8639041. doi:10.1155/2016/8639041. Tabella 1: punti CAPRA-S.", PMCK + "PMC5090071/", "passaggi"],
    ["cooper", "Cooperberg MR, Pasta DJ, Elkin EP, et al. The University of California, San Francisco Cancer of the Prostate Risk Assessment (CAPRA) score: a straightforward and reliable preoperative predictor of disease recurrence after radical prostatectomy. J Urol 2005;173(6):1938–1942. doi:10.1097/01.ju.0000158155.33890.e7. Articolo originale.", "https://doi.org/10.1097/01.ju.0000158155.33890.e7", false]
];
//t: "1","2a","2b","2c","3a","3b","4"
function classeEAU(x) {
    if (["3a", "3b", "4"].includes(x.t) || x.n) return "avanzato";
    if (x.isup >= 4 || x.psa > 20) return "alto";
    if (x.isup === 3 || x.isup === 2 && x.psa >= 10) return "sfavorevole";
    if (x.isup === 2 || x.psa >= 10) return "favorevole";
    return "basso";
}
function capra(x) {
    if (["3b", "4"].includes(x.t) || x.n || x.eta == null || x.pct == null) return null;
    return (x.psa <= 6 ? 0 : x.psa <= 10 ? 1 : x.psa <= 20 ? 2 : x.psa <= 30 ? 3 : 4) + (x.isup === 1 ? 0 : x.isup === 2 || x.g35 ? 1 : 3) + (x.t === "3a" ? 1 : 0) + (x.pct >= 34 ? 1 : 0) + (x.eta >= 50 ? 1 : 0);
}
const capraS = x => (x.psa <= 6 ? 0 : x.psa <= 10 ? 1 : x.psa <= 20 ? 2 : 3) + [0, 1, 2, 3, 3][x.isup - 1] + (x.margine ? 2 : 0) + (x.epe ? 1 : 0) + (x.svi ? 2 : 0) + (x.n ? 1 : 0);
//Liberi da recidiva a 3 e 5 anni, tabella 2 di Cooperberg 2011
const LIBERI = [[96, 95], [95, 91], [90, 83], [81, 73], [75, 70], [63, 43], [49, 26], [51, 27], [27, 12], [7, 0]];

if (typeof module !== "undefined") module.exports = { classeEAU, capra, capraS, LIBERI };

if (typeof document !== "undefined") {
    const rif = creaRif(FONTI_RISCHIO), gruppo = p => p <= 2 ? "basso" : p <= 5 ? "intermedio" : "alto";
    const NOMI = { basso: ["blu", "Rischio basso"], favorevole: ["blu", "Rischio intermedio favorevole"], sfavorevole: ["viola", "Rischio intermedio sfavorevole"], alto: ["rosso", "Rischio alto, localizzato"], avanzato: ["rosso", "Localmente avanzato"] };
    function prima(S) {
        const psa = S.n("psa"), isup = Number(S.v("isup")), t = S.v("t"), eta = S.n("eta"), pos = S.n("positivi"), tot = S.n("totali"), vita = S.v("vita"), n = S.c("cn"), crib = S.c("crib");
        S.mostra("riga-g35", isup === 4);
        if (psa == null || !isup || !t) return ["", "Inserisci PSA, ISUP e cT", "Il cT è quello dell'esplorazione rettale, non della risonanza.", [], []];
        const storto = pos != null && tot != null && pos > tot, pct = pos != null && tot != null && !storto ? pos / tot * 100 : null, k = classeEAU({ psa, isup, t, n }), c = capra({ psa, isup, t, n, eta, pct, g35: isup === 4 && S.c("g35") });
        const perche = [["3a", "3b", "4"].includes(t) && "cT" + t, n && "cN+", isup > 1 && "ISUP " + isup, psa >= 10 && (psa > 20 ? "PSA oltre 20" : "PSA 10–20")].filter(Boolean).join(", ") || "ISUP 1, PSA sotto 10, cT1–2";
        const alti = [["3a", "3b", "4"].includes(t), isup >= 4, psa >= 40].filter(Boolean).length;
        const STAD = k === "basso" || k === "favorevole" ? `<b>Nessun altro esame</b> oltre alla risonanza prostatica.${rif("eau:56")}` : `<b>PET PSMA</b>, se disponibile. Altrimenti TC o risonanza addome-pelvi e scintigrafia ossea.${rif("eau:56")}${k === "sfavorevole" ? " Raccomandazione debole." : ""}`;
        const breve = `<b>Vigile attesa</b> se non ha sintomi: meno di 10 anni di vita attesa.${rif(k === "basso" ? "eau:86" : k === "alto" ? "eau:89" : "eau:88")}`;
        const chir = `<b>Prostatectomia</b>${k === "alto" || k === "avanzato" ? " in pazienti selezionati" + (k === "avanzato" ? ", solo se cN0 e dentro un percorso con altre terapie" : "") : ""}.${rif(k === "alto" ? "eau:89" : k === "avanzato" ? "eau:93" : "eau:88")}`;
        const C = {
            basso: [crib ? `<b>No alla sorveglianza attiva</b>: c'è istologia cribriforme o intraduttale.${rif("eau:69")} Discuti chirurgia o radioterapia.` : `<b>Sorveglianza attiva</b>: è lo standard.${rif("eau:69/86")}`],
            favorevole: [crib ? `<b>No alla sorveglianza attiva</b>: c'è istologia cribriforme o intraduttale.${rif("eau:69")}` : `<b>Sorveglianza attiva</b> solo se selezionato: ${isup === 2 ? "pattern 4 sotto il 10%, massimo 3 prelievi con ISUP 2, 50% o meno per prelievo, cT2a al massimo" : "un solo elemento di rischio intermedio e poca malattia a risonanza e biopsia"}.${rif("eau:88")}`, chir, `<b>Radioterapia</b>: esterna, con ormonoterapia di 4–6 mesi. In alternativa brachiterapia, o stereotassica da sola, se urina bene.${rif("eau:88")}`],
            sfavorevole: [chir, `<b>Radioterapia</b> con ormonoterapia di 4–6 mesi.${rif("eau:88")}`, isup === 3 && `<b>No alla sorveglianza attiva</b> con ISUP 3.${rif("eau:88")}`],
            alto: [chir, `<b>Radioterapia</b> con ormonoterapia di 2–3 anni.${rif("eau:90")}`, `<b>Solo ormonoterapia</b>: unicamente se rifiuta o non può fare cure locali, con PSA che raddoppia in meno di 12 mesi e PSA oltre 50 o tumore poco differenziato.${rif("eau:90")}`],
            avanzato: [`<b>Radioterapia</b> con almeno 2 anni di ormonoterapia${n ? ", su prostata e pelvi, più abiraterone per 2 anni" : alti >= 2 ? ", più abiraterone per 2 anni: ha almeno 2 fattori tra cT3–4, ISUP 4–5 e PSA da 40 in su" : ""}.${rif("eau:94")}`, !n && chir]
        }[k];
        const sez = [["Stadiazione", [STAD, `<b>Il cT della risonanza</b> va scritto a parte: non cambia la classe.${rif("eau:21")}`]], ["Cosa proporre", vita === "breve" ? k === "avanzato" ? ["<b>Vigile attesa o terapia</b>: decidi su sintomi, salute generale e velocità del PSA. Discuti il caso in gruppo multidisciplinare."] : [breve] : [!vita && `<b>Prima stima la vita attesa</b>: sotto 10 anni le cure locali di solito non servono.${rif("eau:58/61")}`, ...C]]];
        sez.push(["CAPRA", c != null ? [`<b>${c} su 10: rischio ${gruppo(c)}</b> di recidiva dopo la chirurgia.${rif("capra")}`, pct != null && `<b>Prelievi positivi</b>: ${Math.round(pct)}%.`, `<b>Quanto pesa</b>: rispetto a 0–2 punti, la recidiva era circa 4 volte più frequente con 3–5 e 7,5 con 6–10, in uomini a rischio intermedio.${rif("capra")}`] : ["3b", "4"].includes(t) || n ? ["<b>Non si calcola</b> con cT3b, cT4 o linfonodi positivi."] : ["<b>Aggiungi età e prelievi positivi</b> per calcolarlo."]]);
        return [...NOMI[k], `Classe EAU 2026: ${perche}.`, [storto && "<b>I prelievi positivi superano il totale</b>: ricontrolla."], sez];
    }
    function dopo(S) {
        const psa = S.n("s-psa"), isup = Number(S.v("s-isup"));
        if (psa == null || !isup) return ["", "Inserisci PSA prima dell'intervento e ISUP", "L'ISUP è quello del pezzo operatorio.", [], []];
        const x = { psa, isup, margine: S.c("margine"), epe: S.c("epe"), svi: S.c("svi"), n: S.c("s-pn") }, p = capraS(x), [a, b] = LIBERI[Math.min(p, 9)], k = gruppo(p), t3 = x.epe || x.svi;
        return [{ basso: "blu", intermedio: "viola", alto: "rosso" }[k], `CAPRA-S ${p}: rischio ${k}`, `Liberi da recidiva: ${a}% a 3 anni, ${b}% a 5 anni.${rif("capras")}`, [], [["Radioterapia subito o dopo?", [
            x.n ? `<b>pN1</b>: tre strade, secondo quanti linfonodi sono coinvolti. Ormonoterapia, ormonoterapia più radioterapia, oppure osservazione se 1–2 linfonodi e PSA non dosabile.${rif("eau:98")}` : isup >= 4 && t3 ? `<b>Adiuvante da proporre</b>: ISUP 4–5 e pT3, anche con margini negativi.${rif("eau:98")}` : "<b>Di solito si aspetta</b>: PSA nel tempo, e radioterapia di salvataggio precoce se risale.",
            !x.n && `<b>Niente ormonoterapia adiuvante</b> se pN0.${rif("eau:98")}`]], ["PSA dopo l'intervento", [`<b>Prima misura a 4–8 settimane</b>. Da 0,1 in su si parla di PSA persistente.${rif("eau:98")}`, `<b>Fatto prima delle 5 settimane</b> può essere falsamente alto: ripetilo.${rif("eau:98")}`, `<b>Se risale</b>: <a href="raddoppio-psa.html">calcola il tempo di raddoppio</a>.`]]]];
    }
    avviaPagina(FONTI_RISCHIO, { psa: [0.01, 5000], eta: [30, 100], positivi: [0, 60], totali: [1, 60], "s-psa": [0.01, 500] }, S => {
        const q = S.v("quale");
        S.mostra("q-prima", q === "prima");
        S.mostra("q-dopo", q === "dopo");
        return q === "prima" ? prima(S) : dopo(S);
    });
}
