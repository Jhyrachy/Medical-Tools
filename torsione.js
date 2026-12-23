/* Scroto acuto: sospetta torsione del testicolo.
   Regola di fondo: la pagina non rassicura mai se mancano risposte, e il sospetto clinico vince sempre sul punteggio. */

const SEGNI = [
    ["gonfio", 2, "Testicolo gonfio", ""],
    ["duro", 2, "Testicolo duro", "alla palpazione"],
    ["cremastere", 1, "Riflesso cremasterico assente", "sfiora la faccia interna della coscia: il testicolo non sale"],
    ["nausea", 1, "Nausea o vomito", ""],
    ["risalito", 1, "Testicolo risalito", "più in alto dell'altro, spesso orizzontale"]
];

//Mellick 2019: percentuale di testicoli salvati per durata dei sintomi, in ore
const SALVATI = [[6, "0–6 ore", 97], [12, "7–12 ore", 79], [18, "13–18 ore", 61], [24, "19–24 ore", 43], [48, "25–48 ore", 24], [Infinity, "oltre 48 ore", 7]];

//risposte: { gonfio: true/false/undefined, ... }; eco: "no", "assente", "vortice", "normale"
function valutaTorsione({ risposte, eta, forte, risolto, eco }) {
    let punti = 0, mancano = 0;
    SEGNI.forEach(([k, p]) => { if (risposte[k]) punti += p; else if (risposte[k] == null) mancano++; });
    const base = { punti, mancano };
    if (eta === "neonato") return Object.assign(base, { esito: "neonato" });
    if (eco === "assente" || eco === "vortice") return Object.assign(base, { esito: "sala", motivo: "eco" });
    if (forte) return Object.assign(base, { esito: "sala", motivo: "sospetto" });
    if (punti >= 5) return Object.assign(base, { esito: "sala", motivo: "punteggio" });
    if (mancano) return Object.assign(base, { esito: "incompleto" });
    if (risolto) return Object.assign(base, { esito: "intermittente" });
    if (punti >= 3) return Object.assign(base, { esito: eco === "normale" ? "eco-normale" : "eco" });
    return Object.assign(base, { esito: "basso" });
}

const FONTI_TORSIONE = [
    ["eau", "EAU Guidelines on Paediatric Urology 2025. Acute scrotum.", "https://uroweb.org/guidelines/paediatric-urology/chapter/acute-scrotum", false],
    ["twist", "Barbosa JA et al. Development and initial validation of a scoring system to diagnose testicular torsion in children. J Urol 2013;189:1859–64. Punteggio e soglie da Radiopaedia.", "https://radiopaedia.org/articles/twist-score-1", false],
    ["adulti", "Barbosa JABA et al. Validation of the TWIST score for testicular torsion in adults. Int Urol Nephrol 2021.", "https://pubmed.ncbi.nlm.nih.gov/32844355/", false],
    ["valida", "Validation of testicular workup for ischemia and suspected torsion score in patients with acute scrotum. J Pediatr Urol 2022.", "https://pubmed.ncbi.nlm.nih.gov/35970737/", false],
    ["mellick", "Mellick LB et al. A systematic review of testicle survival time after a torsion event. Pediatr Emerg Care 2019;35:821–5. Percentuali da un riassunto: altri riassunti danno numeri un po' diversi.", "https://doi.org/10.1097/PEC.0000000000001287", false],
    ["sessions", "Sessions AE et al. Testicular torsion: direction, degree, duration and disinformation. J Urol 2003;169:663–5.", "https://pubmed.ncbi.nlm.nih.gov/12544339/", false]
];

if (typeof module !== "undefined") module.exports = { SEGNI, SALVATI, FONTI_TORSIONE, valutaTorsione };

if (typeof document !== "undefined") {
    const $ = id => document.getElementById(id), rif = creaRif(FONTI_TORSIONE);
    const scelto = nome => (document.querySelector(`input[name=${nome}]:checked`) || {}).value;
    $("segni").innerHTML = SEGNI.map(([k, p, nome, aiuto]) => `<div class="domanda" role="radiogroup" aria-labelledby="d-${k}"><span id="d-${k}">${nome} <b>(${p})</b>${aiuto ? `<small>${aiuto}</small>` : ""}</span><div class="scelte si-no"><label><input type="radio" name="${k}" value="1">Sì</label><label><input type="radio" name="${k}" value="0">No</label></div></div>`).join("");
    $("fonti").innerHTML = elencoFonti(FONTI_TORSIONE);
    riempiRif(rif);

    const SALA = [
        "<b>Avvisa sala operatoria e anestesista adesso</b>. Digiuno, accesso venoso, analgesia. Il digiuno incompleto non è un motivo per aspettare: decide l'anestesista.",
        "<b>Consenso</b>: esplorazione, possibile orchiectomia, fissazione anche dell'altro testicolo.",
        `<b>Non fare un'ecografia per conferma</b> se allunga i tempi.${rif("eau")}`,
        "<b>Se non puoi operare lì</b>: trasferisci subito, avvisando chi riceve. Intanto prova la detorsione manuale."];
    const DETORSIONE = [
        "<b>Solo se non ritarda la sala</b>, con analgesia.",
        "<b>Ruota verso l'esterno</b>, verso la coscia, come aprire un libro. Possono servire più giri.",
        `<b>Se il dolore aumenta o si blocca, prova al contrario</b>: in 1 caso su 3 la torsione è nell'altro verso.${rif("sessions")}`,
        "<b>Riesce</b> se il dolore passa di colpo e il testicolo scende.",
        `<b>Va operato comunque, subito</b>: dopo la manovra resta una torsione residua in circa 1 caso su 3.${rif("sessions")}`];
    const INTERVENTO = ["Detorci e avvolgi il testicolo in garze calde. Rivaluta dopo alcuni minuti: colore e sanguinamento al taglio dell'albuginea.", "Se è vitale, fissalo. Se è chiaramente necrotico, orchiectomia.", "Fissa anche l'altro testicolo: l'anomalia è spesso da entrambi i lati."];
    const ALTRE = [`<b>Torsione dell'idatide</b>: dolore al polo superiore, a volte un punto bluastro. Si cura con analgesici; si opera se il dubbio o il dolore restano.${rif("eau")}`, "<b>Epididimo-orchite</b>: esordio graduale, febbre, disturbi urinari. Fai esame urine e urinocoltura.", "<b>Ernia strozzata, trauma, colica renale</b>.", "<b>Gangrena di Fournier</b>: dolore sproporzionato, crepitio, cute scura, paziente settico. È un'altra emergenza chirurgica."];

    const mostra = (colore, titolo, testo, sezioni) => {
        $("decisione").className = "decisione " + colore;
        $("decisione").innerHTML = `<h2>${titolo}</h2><p>${testo}</p>`;
        $("corpo").innerHTML = sezioni.map(([t, voci]) => `<section><h2>${t}</h2>${elenco(voci)}</section>`).join("");
    };

    function aggiorna() {
        const risposte = {};
        SEGNI.forEach(([k]) => { const x = scelto(k); if (x != null) risposte[k] = x === "1"; });
        const eta = scelto("eta"), eco = scelto("eco") || "no", x = numero($("ore").value), ore = x != null && x >= 0 && x <= 1000 ? x : null;
        $("ore-stato").textContent = x != null && ore == null ? "da controllare" : "";
        const r = valutaTorsione({ risposte, eta, forte: $("forte").checked, risolto: $("risolto").checked, eco });
        const riga = ore == null ? -1 : SALVATI.findIndex(s => ore <= s[0]);
        $("tempo").innerHTML = SALVATI.map((s, i) => `<tr${i === riga ? " class=\"qui\"" : ""}><td>${s[1]}${i === riga ? " <b>(questo paziente)</b>" : ""}</td><td>circa ${s[2]}%</td></tr>`).join("");
        $("percorso").innerHTML = percorso([
            ["Durata dei sintomi", ore == null ? "Da inserire. Conta dall'inizio del dolore, non dall'arrivo" : `${String(ore).replace(".", ",")} ore`, ore == null],
            ["Punteggio TWIST", `${r.punti} su 7${r.mancano ? `, mancano ${r.mancano} ${r.mancano === 1 ? "risposta" : "risposte"}` : ""}`, r.mancano > 0],
            ["Sospetto clinico", $("forte").checked ? "Forte: vince sul punteggio" : "Non segnato come forte", !$("forte").checked],
            ["Ecocolordoppler", { no: "Non fatto", assente: "Flusso assente o ridotto", vortice: "Funicolo attorcigliato", normale: "Flusso presente" }[eco], eco === "no"]
        ]);
        const tardi = ore > 24 ? " Anche dopo 24 ore una parte dei testicoli si salva: la durata non è un motivo per rinunciare." : "";

        if (r.esito === "sala") return mostra("rosso", "In sala adesso", ({ eco: "L'ecografia è a favore di una torsione.", sospetto: "Il sospetto clinico forte basta, qualunque sia il punteggio.", punteggio: `Punteggio ${r.punti}: rischio alto.` })[r.motivo] + " Esplorazione chirurgica il prima possibile." + tardi + ($("risolto").checked ? " Il dolore passato non esclude una torsione residua." : ""),
            [["Cosa fare subito", SALA], ["Detorsione manuale, mentre aspetti", DETORSIONE], ["In sala", INTERVENTO]]);
        if (r.esito === "neonato") return mostra("rosso", "Chiama il chirurgo pediatra adesso", "Nel neonato il punteggio TWIST non vale. Il dolore può mancare: basta uno scroto duro, gonfio o scuro.",
            [["Cosa sapere", [`<b>Tempi</b>: valutazione urgente. Se era già presente alla nascita l'EAU consiglia un'esplorazione precoce, ma non d'emergenza.${rif("eau")} Se è comparsa dopo la nascita, trattala come un'emergenza.`, `<b>Altro testicolo</b>: l'EAU consiglia di fissarlo (raccomandazione debole).${rif("eau")}`]]]);
        if (r.esito === "incompleto") return mostra("", r.mancano === SEGNI.length ? "Rispondi alle domande" : "Continua: non posso ancora escluderla", "Se il sospetto è già forte, segnalo e vai in sala. Non serve finire il punteggio." + tardi, []);
        if (r.esito === "intermittente") return mostra("viola", "Possibile torsione intermittente", "Il dolore è passato, ma il testicolo può torcersi di nuovo.",
            [["Cosa fare", ["<b>Visita urologica oggi</b>, con ecocolordoppler. Un esame normale non la esclude.", "<b>Se la storia è tipica</b> (dolore improvviso, forte, che passa da solo): programma presto la fissazione dei due testicoli.", "<b>Istruzioni scritte</b>: se il dolore torna, pronto soccorso subito, senza aspettare."]], ["Altre cause", ALTRE]]);
        if (r.esito === "eco") return mostra("viola", "Ecocolordoppler immediato", `Punteggio ${r.punti}: rischio intermedio. Se non si può fare subito, esplora.` + tardi,
            [["Cosa fare subito", [`<b>L'ecografia non deve ritardare l'intervento</b>.${rif("eau")} Allerta la sala mentre la fai.`, `<b>Chiedi anche il funicolo</b>: il segno del vortice. Un flusso presente non esclude la torsione.${rif("eau")}`, "<b>Se è dubbia</b>, esplora."]], ["Detorsione manuale, mentre aspetti", DETORSIONE], ["Altre cause", ALTRE]]);
        if (r.esito === "eco-normale") return mostra("viola", "Il flusso presente non basta a escluderla", `Punteggio ${r.punti}, rischio intermedio. Rivaluta adesso il paziente.`,
            [["Cosa fare", [`<b>Se il dubbio o il dolore restano, esplora</b>.${rif("eau")}`, "<b>Se un'altra diagnosi è convincente</b>, trattala e rivaluta a breve, nella stessa giornata.", "<b>Fatti dire com'è il funicolo</b>: se non è stato guardato, l'esame è incompleto."]], ["Altre cause", ALTRE]]);
        return mostra("blu", "Torsione poco probabile, non esclusa", `Punteggio ${r.punti}. Cerca un'altra causa, e se qualcosa non torna esplora lo stesso.` + tardi,
            [["Cosa fare", [`<b>Ecocolordoppler</b> se la diagnosi non è chiara. Il punteggio basso esclude quasi sempre la torsione, non sempre.${rif("twist", "valida")}`, "<b>Rivaluta di persona</b> prima di dimetterlo.", "<b>Istruzioni scritte</b>: se il dolore aumenta o torna, rientro immediato."]], ["Altre cause", ALTRE]]);
    }

    document.querySelector("form").addEventListener("input", aggiorna);
    //Sul telefono la decisione sta sotto il modulo: col sospetto forte ci si arriva subito
    $("forte").addEventListener("change", e => { if (e.target.checked && matchMedia("(max-width: 900px)").matches) $("decisione").scrollIntoView(); });
    document.querySelector("form").addEventListener("submit", e => e.preventDefault());
    $("svuota").addEventListener("click", () => { document.querySelector("form").reset(); aggiorna(); scrollTo(0, 0); });
    $("stampa").addEventListener("click", () => print());
    aggiorna();
}
