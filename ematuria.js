/* Ematuria: classi di rischio AUA/SUFU 2025 per la microematuria e prime cose da fare nella macroematuria. */
const FONTI_EMATURIA = [
    ["aua", "Barocas DA, Lotan Y, Matulewicz RS, et al. Microhematuria: AUA/SUFU Guideline (2020, amended 2025). American Urological Association, febbraio 2025. Aggiornamento in J Urol 2025;213(5):547–557. doi:10.1097/JU.0000000000004490.", "https://www.auanet.org/guidelines-and-quality/guidelines/microhematuria", true],
    ["nmibc", "EAU Guidelines on Non-muscle-invasive Bladder Cancer, 2026. Fattori di rischio: p. 8–10.", "https://uroweb.org/guidelines/non-muscle-invasive-bladder-cancer", true],
    ["fattori", "Manivasagam SS, et al. Diagnosis, evaluation, and management of patients with non-muscle invasive bladder cancer. Future Sci OA 2026;12(1):2622297. doi:10.1080/20565623.2026.2622297. Cateteri a lungo termine e corpi estranei.", "https://pmc.ncbi.nlm.nih.gov/articles/PMC12893692/", true],
    ["cistite", "Jefferson FA, Linder BJ. Hemorrhagic Cystitis: Making Rapid and Shrewd Clinical and Surgical Decisions for Improving Patient Outcomes. Res Rep Urol 2023;15:291–303. doi:10.2147/RRU.S320684.", "https://pmc.ncbi.nlm.nih.gov/articles/PMC10317550/", true],
    ["groninger", "Groninger H, Phillips JM. Gross Hematuria: Assessment and Management at the End of Life. J Hosp Palliat Nurs 2012;14(3):184–188. doi:10.1097/NJH.0b013e31824fc169.", "https://pmc.ncbi.nlm.nih.gov/articles/PMC4016967/", true],
    ["coaguli", "Nimate AS, AlBdour SF, Abunaja BM, et al. Clot Retention and Advanced Age as Predictors of Intervention in Patients Presenting With Gross Hematuria: A Retrospective Cohort Study. Cureus 2026;18(8). doi:10.7759/cureus.114056.", "https://pmc.ncbi.nlm.nih.gov/articles/PMC13545980/", true]
];
const NOMI_RISCHIO = ["basso o trascurabile", "intermedio", "alto"], TUMORE = ["0–0,4%", "0,2–3,1%", "1,3–6,3%"];

/* Tabella 4 AUA/SUFU 2025. d: sesso M/F, eta, gr "3" "11" "26", fumo 0 (<10 pacchetti-anno) 1 (10–30) 2 (>30), storia, ripetuta, fattori (numero).
   Vale il criterio più alto; quello che manca può solo alzare la classe. */
function rischioMicro(d) {
    const v = [], manca = [];
    if (d.gr === "26") v.push([2, "più di 25 emazie per campo"]);
    else if (d.gr === "11") v.push([1, "11–25 emazie per campo"]);
    else if (!d.gr) manca.push("numero di emazie");
    if (d.ripetuta) v.push([1, "ancora presente al secondo esame"]);
    if (d.storia) v.push([2, "macroematuria in passato"]);
    if (d.eta == null) manca.push("età");
    else if (!d.sesso) manca.push("sesso");
    else if (d.sesso === "M" && d.eta >= 40) v.push(d.eta >= 60 ? [2, "uomo di 60 anni o più"] : [1, "uomo tra 40 e 59 anni"]);
    else if (d.sesso === "F" && d.eta >= 60) v.push([1, "donna di 60 anni o più"]);
    if (d.fumo == null) manca.push("fumo");
    else if (d.fumo) v.push(d.fumo === 2 ? [2, "più di 30 pacchetti-anno"] : [1, "10–30 pacchetti-anno"]);
    if (d.fattori) v.push([1, d.fattori === 1 ? "un fattore di rischio aggiuntivo" : d.fattori + " fattori di rischio aggiuntivi"]);
    const r = Math.max(0, ...v.map(x => x[0]));
    return { r, perche: v.filter(x => r && x[0] === r).map(x => x[1]), manca: r === 2 ? [] : manca };
}

if (typeof module !== "undefined") module.exports = { rischioMicro };

if (typeof document !== "undefined") {
    const $ = id => document.getElementById(id), rif = creaRif(FONTI_EMATURIA), scelto = n => { const e = document.querySelector(`input[name=${n}]:checked`); return e ? e.value : ""; };
    const SPUNTE = ["instabile", "coaguli", "storia", "ripetuta", "irritativi", "radio", "ciclo", "famiglia", "lavoro", "estraneo", "infezione", "benigna", "rene", "renale", "lynch", "gravidanza", "contrasto", "anticoag"];
    const FATTORI = ["irritativi", "radio", "ciclo", "famiglia", "lavoro", "estraneo"];
    const mostra = (c, t, x) => { $("decisione").className = "decisione " + c; $("decisione").innerHTML = `<h2>${t}</h2><p>${x}</p>`; };

    function alteVie(d, r) {
        if (d.gravidanza) return `<b>Ecografia renale adesso</b>; uro-TC o uro-RM dopo il parto, se serve.${rif("aua:23")}`;
        if (r === 1 && !d.renale && !d.lynch) return `<b>Ecografia renale.</b>${rif("aua:3/19")}`;
        return d.contrasto ? `<b>Uro-RM</b> al posto dell'uro-TC. Se non si può: pielografia retrograda con TC senza contrasto o ecografia.${rif("aua:3/23")}` : `<b>Uro-TC multifasica</b>, con fase escretoria.${rif("aua:3/23")}`;
    }

    function aggiorna() {
        const tipo = scelto("tipo"), x = numero($("eta").value), male = x != null && (isNaN(x) || x < 18 || x > 110), d = { eta: male ? null : x, sesso: scelto("sesso"), gr: scelto("gr"), fumo: scelto("fumo") === "" ? null : Number(scelto("fumo")) };
        $("eta-stato").textContent = male ? "Da 18 a 110" : "";
        SPUNTE.forEach(k => { d[k] = $(k).checked; });
        d.fattori = FATTORI.filter(k => d[k]).length;
        $("g-macro").hidden = tipo !== "macro";
        $("g-micro").hidden = tipo !== "micro";
        $("riga-gravidanza").hidden = d.sesso === "M";
        if (d.sesso === "M") d.gravidanza = false;
        const avvisi = [], sez = [], FARMACI = `<b>Prende anticoagulanti o antiaggreganti</b>: si studia come tutti gli altri, il farmaco non basta a spiegare il sangue.${rif("aua:2/14")}`;
        if (d.anticoag && tipo) avvisi.push(FARMACI + ` <a href="doac.html">Anticoagulanti</a> · <a href="warfarin.html">Warfarin</a>`);
        if (!tipo) mostra("", "Che ematuria è?", "Visibile a occhio, trovata al microscopio o solo allo stick.");
        else if (tipo === "stick") {
            mostra("blu", "Conferma con l'esame al microscopio", "Lo stick da solo non basta per dire microematuria.");
            sez.push(["Cosa fare", [`<b>Esame urine con sedimento</b>, mitto intermedio. Serve trovare almeno 3 emazie per campo ad alto ingrandimento.${rif("aua:2/12")}`, `<b>Non raccogliere</b> la prima urina del mattino, né dopo sforzo intenso o rapporti, né durante le mestruazioni.${rif("aua:12")}`, `<b>Falsi positivi</b>: mioglobina, disidratazione, sforzo, sangue mestruale, iodopovidone.${rif("aua:12")}`]]);
        } else if (tipo === "macro") {
            const urgente = d.instabile || d.coaguli;
            mostra(urgente ? "rosso" : "viola", d.instabile ? "Stabilizza e chiama aiuto" : d.coaguli ? "Svuota la vescica dai coaguli" : "Cistoscopia e uro-TC, senza aspettare", d.instabile ? "Accessi venosi, sangue pronto, anestesista. Intanto libera la vescica." : d.coaguli ? "Catetere grosso a tre vie, lavaggio a mano, poi lavaggio continuo." : "Il sangue visibile va studiato anche se è già passato.");
            if (urgente) sez.push(["Adesso", [
                `<b>Pressione, frequenza, emocromo, coagulazione, creatinina, gruppo.</b> Liquidi e trasfusioni secondo necessità.${rif("cistite")}`,
                `<b>Catetere a tre vie da almeno 22 Ch</b>, poi lavaggio a mano con fisiologica finché non escono più coaguli.${rif("cistite", "groninger")}`,
                `<b>Lavaggio continuo</b> solo dopo aver tolto i coaguli. Conta entrate e uscite: se esce meno di quanto entra, fermalo e rilava a mano.${rif("groninger")}`,
                `<b>Anticoagulanti</b>: valuta la sospensione contro il rischio di trombosi.${rif("cistite")} <a href="doac.html">DOAC</a> · <a href="warfarin.html">Warfarin</a>`,
                `<b>Non si pulisce</b>: cistoscopia in sala con evacuazione dei coaguli e coagulazione. Un centro aspetta al massimo 48–72 ore di lavaggio, se è stabile.${rif("cistite")}`,
                `<b>Ancora instabile</b>: valuta l'embolizzazione con il radiologo.${rif("cistite")}`]]);
            if (urgente) sez.push(["Quanto pesa", [`<b>I coaguli in vescica quadruplicano circa le probabilità di dover intervenire</b>: odds ratio 4,1 su 330 ricoverati.${rif("coaguli")}`]]);
            sez.push([urgente ? "Appena è stabile" : "Cosa fare", [`<b>Cistoscopia</b> e citologia urinaria.${rif("aua:4")}`, d.gravidanza ? "<b>Ecografia renale e vescicale</b>, perché è incinta. Il resto si decide con il ginecologo." : d.contrasto ? "<b>Uro-RM</b>, oppure TC senza contrasto con pielografia retrograda." : `<b>Studio delle alte vie</b>, di regola con uro-TC.${rif("aua:4")}`, `<b>Il motivo</b>: in uno studio su oltre 3.500 pazienti aveva un tumore il 13,2% di chi aveva macroematuria, contro il 3,1% con sola microematuria.${rif("aua:4")}`, d.infezione && "<b>C'è infezione</b>: urinocoltura e cura, ma gli accertamenti si fanno lo stesso."].filter(Boolean)]);
        } else if (d.gr === "0") {
            mostra("blu", "Non è microematuria", "Meno di 3 emazie per campo.");
            sez.push(["Cosa fare", [`<b>Nessun accertamento urologico</b> per questo motivo.${rif("aua:12")}`, `<b>Se il sospetto resta</b>, ripeti l'esame.${rif("aua:12")}`]]);
        } else {
            const e = rischioMicro(d), r = e.r, prima = d.infezione || d.benigna, forse = e.manca.length > 0;
            const COSA = ["Ripeti l'esame urine entro 6 mesi. Niente cistoscopia per ora.", "Cistoscopia ed ecografia renale.", d.gravidanza ? "Cistoscopia ed ecografia renale." : `Cistoscopia e ${d.contrasto ? "uro-RM" : "uro-TC"}.`][r];
            if (prima) mostra("blu", d.infezione ? "Prima cura l'infezione" : "Prima cura la causa benigna", `Poi ripeti l'esame urine tra 3 settimane e 3 mesi. Se il sangue resta: rischio ${forse ? "almeno " : ""}${NOMI_RISCHIO[r]}.`);
            else if (forse && r === 0) mostra("", "Mancano dei dati", `Servono: ${e.manca.join(", ")}.`);
            else mostra(["blu", "viola", "rosso"][r], `Rischio ${forse ? "almeno " : ""}${NOMI_RISCHIO[r]}`, COSA);
            if (forse && (r || prima)) avvisi.push(`<b>Manca</b>: ${e.manca.join(", ")}. La classe può solo salire.`);
            if (prima) avvisi.push(`<b>Non fermarti alla prima spiegazione</b>: se dopo la cura il sangue resta, si studia in base al rischio.${rif("aua:2/15")}`);
            if (d.rene) avvisi.push(`<b>Segni di malattia renale</b>: manda dal nefrologo, ma fai comunque lo studio urologico.${rif("aua:2/15")}`);
            if ((d.renale || d.lynch) && r < 2) avvisi.push(`<b>Rischio ereditario</b>: studia le alte vie qualunque sia la classe.${d.lynch ? " Con sindrome di Lynch meglio uro-TC, uro-RM o pielografia retrograda." : ""}${rif("aua:3/24")}`);
            if (!(forse && r === 0)) {
                if (e.perche.length) sez.push(["Perché", [`<b>Basta un criterio</b>: ${e.perche.join(", ")}.${rif("aua:16")}`]]);
                sez.push([prima ? "Se il sangue resta dopo la cura" : "Cosa fare", (r === 0 ? [
                    `<b>Esame urine entro 6 mesi.</b>${rif("aua:3/18")}`, `<b>Se è negativo</b>: basta così.${rif("aua:19")}`, `<b>Se è ancora positivo</b>: diventa intermedio, o alto con più di 25 emazie. Spunta «Ancora presente al secondo esame».${rif("aua:3/16")}`,
                    (d.renale || d.lynch) && alteVie(d, 2)
                ] : r === 1 ? [
                    `<b>Cistoscopia</b> a luce bianca.${rif("aua:3/19")}`, alteVie(d, 1),
                    `<b>Se rifiuta la cistoscopia</b>: citologia o marcatore urinario, più ecografia di reni e vescica. Se si evita, esame urine entro 12 mesi; se è positivo, cistoscopia.${rif("aua:3/20")}`
                ] : [
                    `<b>Cistoscopia</b> a luce bianca, sempre.${rif("aua:3/23")}`, alteVie(d, 2),
                    `<b>Citologia</b>: non di routine. Utile se la cistoscopia è dubbia, o se il sangue resta con disturbi irritativi.${rif("aua:4/25")}`
                ]).filter(Boolean)]);
                sez.push(["Per tutti", [`<b>Pressione e creatinina</b>, fumo, farmaci, visita.${rif("aua:2/13")}`, `<b>Cerca proteinuria, cilindri, emazie dismorfiche</b>: fanno pensare al rene.${rif("aua:15")}`, `<b>Se fuma</b>, aiutalo a smettere.${rif("aua:13")}`]]);
                if (r) sez.push(["Se è tutto negativo", [`<b>Decidi con il paziente</b> se ripetere l'esame urine. Se torna negativo, basta controlli.${rif("aua:4")}`, `<b>Riapri lo studio</b> se compare sangue visibile, se le emazie aumentano molto o se ci sono sintomi nuovi.${rif("aua:4")}`]]);
                sez.push(["Probabilità di tumore", [`<b>${TUMORE[r]}</b> negli studi su questa classe. Riguarda la versione 2020 delle classi, leggermente diversa per le donne.${rif("aua:16")}`]]);
            }
        }
        $("avvisi").innerHTML = avvisi.map(y => `<li>${y}</li>`).join("");
        $("corpo").innerHTML = sez.map(([t, v]) => `<section><h2>${t}</h2>${elenco(v)}</section>`).join("");
    }
    $("fonti").innerHTML = elencoFonti(FONTI_EMATURIA);
    riempiRif(rif);
    document.querySelector("form").addEventListener("input", aggiorna);
    document.querySelector("form").addEventListener("submit", e => e.preventDefault());
    $("svuota").addEventListener("click", () => { document.querySelector("form").reset(); aggiorna(); scrollTo(0, 0); });
    $("stampa").addEventListener("click", () => print());
    if (location.hash === "#macro") document.querySelector("input[name=tipo][value=macro]").checked = true;
    aggiorna();
}
