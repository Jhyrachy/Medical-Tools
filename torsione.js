/* Scroto acuto: sospetta torsione del testicolo.
   Regola di fondo: la pagina non rassicura mai se mancano risposte, e il sospetto clinico vince sempre sul punteggio. */

const SEGNI = [
    ["gonfio", 2, "Testicolo gonfio", ""],
    ["duro", 2, "Testicolo duro", "alla palpazione"],
    ["cremastere", 1, "Riflesso cremasterico assente", "sfiora la faccia interna della coscia: il testicolo non sale"],
    ["nausea", 1, "Nausea o vomito", ""],
    ["risalito", 1, "Testicolo risalito", "più in alto dell'altro, spesso orizzontale"]
];

//Mellick 2019, tabella 1, gruppo I: % di testicoli salvati per durata dei sintomi; poi % di atrofia tra quelli salvati (Anderson 1988, citato a p. 824)
const SALVATI = [[6, "0–6 ore", 97, 0], [12, "7–12 ore", 79, 1], [18, "13–18 ore", 61, 16], [24, "19–24 ore", 43, 36], [48, "25–48 ore", 24, 81], [Infinity, "oltre 48 ore", 7, 67]];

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
    //La soglia originale è 3. Qui è 2: in Hisamatsu 2022 una torsione su 15 aveva 2 punti
    if (punti >= 2) return Object.assign(base, { esito: eco === "normale" ? "eco-normale" : "eco" });
    return Object.assign(base, { esito: "basso" });
}

const FONTI_TORSIONE = [
    ["eau", "EAU Guidelines on Paediatric Urology, aggiornamento marzo 2026. Capitolo 8, Acute scrotum, p. 29–32.", "https://uroweb.org/guidelines/paediatric-urology/chapter/acute-scrotum", true],
    ["adulti", "Barbosa JABA et al. Validation of the TWIST score for testicular torsion in adults. Int Urol Nephrol 2021;53:7–11.", "https://doi.org/10.1007/s11255-020-02618-4", true],
    ["valida", "Hisamatsu E et al. Validation of testicular workup for ischemia and suspected torsion score in patients with acute scrotum. J Pediatr Urol 2022;18:684–90.", "https://doi.org/10.1016/j.jpurol.2022.07.013", true],
    ["mellick", "Mellick LB et al. A systematic review of testicle survival time after a torsion event. Pediatr Emerg Care 2019;35:821–5. Percentuali: tabella 1, gruppo I. Atrofia: p. 824.", "https://doi.org/10.1097/PEC.0000000000001287", true],
    ["trauma", "EAU Guidelines on Urological Trauma, aggiornamento marzo 2026: trauma testicolare, p. 34–39.", "https://uroweb.org/guidelines/urological-trauma", true],
    ["infezioni", "EAU Guidelines on Urological Infections, aggiornamento marzo 2026: epididimite acuta, p. 44–46.", "https://uroweb.org/guidelines/urological-infections", true],
    ["verso", "Sessions AE, Rabinowitz R, Hulbert WC, Goldstein MM, Mevorach RA. Testicular torsion: direction, degree, duration and disinformation. J Urol 2003;169(2):663–665. doi:10.1097/01.ju.0000047381.36380.0e.", "https://pubmed.ncbi.nlm.nih.gov/12544339/", true],
    ["twist", "Barbosa JA, Tiseo BC, Barayan GA, et al. Development and initial validation of a scoring system to diagnose testicular torsion in children. J Urol 2013;189(5):1859–1864. doi:10.1016/j.juro.2012.10.056.", "https://doi.org/10.1016/j.juro.2012.10.056", true],
    ["brescia", "Ruffoli M, Bulotta AL, Boroni G, et al. Preoperative Manual Detorsion in Children With Intravaginal Testicular Torsion: A Single-Center Experience. World J Surg 2026;50:2380–2382. doi:10.1002/wjs.70455.", "https://doi.org/10.1002/wjs.70455", true]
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
        `<b>Consenso</b>: esplorazione, possibile orchiectomia, fissazione anche dell'altro testicolo. Spiega che un testicolo salvato può atrofizzarsi: succede fino a metà dei casi.${rif("eau")}`,
        `<b>Non fare un'ecografia per conferma</b> se allunga i tempi.${rif("eau")}`,
        "<b>Se non puoi operare lì</b>: trasferisci subito, avvisando chi riceve. Intanto prova la detorsione manuale."];
    const DETORSIONE = [
        `<b>Solo se non ritarda la sala</b>, con analgesia.${rif("eau")}`,
        `<b>Ruota verso l'esterno</b>, verso la coscia, come aprire un libro.${rif("eau")} Possono servire più giri.`,
        `<b>Se il dolore aumenta o senti resistenza, fermati.</b>${rif("eau")} Puoi provare al contrario: in circa 1 caso su 3 la torsione è nell'altro verso.${rif("verso")}`,
        `<b>Riesce</b> se i sintomi passano subito e l'esame torna normale.${rif("eau")} In 187 ragazzi sotto i 14 anni è riuscita in circa 3 casi su 4, ma dopo 20 ore solo in 2 su 27.${rif("brescia")}`,
        `<b>Va operato comunque, subito</b>: dopo la manovra in sala c'era ancora una torsione residua in 17 pazienti su 53, e solo 6 di loro avevano ancora sintomi chiari.${rif("verso", "eau")} Nello studio del 2026 era 24 su 136, anche dopo una manovra riuscita.${rif("brescia")}`];
    const INTERVENTO = ["Detorci e avvolgi il testicolo in garze calde. Rivaluta dopo alcuni minuti: colore e sanguinamento al taglio dell'albuginea.", `Se è vitale, fissalo. Orchiectomia solo se è chiaramente necrotico.${rif("eau")}`, `Fissa anche l'altro testicolo nello stesso intervento, non in un secondo tempo.${rif("eau")}`];
    const ALTRE = [`<b>Torsione dell'idatide</b>: dolore solo al polo superiore. Il punto bluastro si vede in meno di 1 caso su 4. Si cura con analgesici; si opera se il dubbio o il dolore restano.${rif("eau")}`, `<b>Epididimo-orchite</b>: esordio graduale, dolore all'epididimo, a volte febbre. Fai esame urine e urinocoltura, ma <b>non decidono</b>: urine alterate non escludono la torsione, urine normali non escludono l'epididimite.${rif("eau")}`, `<b>Antibiotico nell'adulto con epididimite</b>, dopo aver raccolto urine e tampone o PCR per clamidia e gonococco. Le compresse vanno prese per 10–14 giorni; poi si adatta all'esito.${rif("infezioni")}<ul><li><b>Senza rischio sessuale</b>: levofloxacina 500 mg al giorno, oppure cotrimoxazolo 160/800 mg ogni 12 ore.</li><li><b>Sessualmente attivo, senza secrezione uretrale</b>: levofloxacina 500 mg al giorno, oppure doxiciclina (200 mg la prima dose, poi 100 mg ogni 12 ore) più cotrimoxazolo.</li><li><b>Con secrezione uretrale, probabile gonococco</b>: ceftriaxone 1 g im o ev in dose unica, più doxiciclina come sopra.</li><li><b>Ricovera</b> se c'è febbre alta, dolore forte o ascesso.</li></ul>`, `<b>Antibiotico nel bambino prima della pubertà</b>: di solito non serve, a meno che urine o coltura mostrino un'infezione batterica.${rif("eau")}`, `<b>Trauma</b>: non esclude la torsione. Ecografia per tutti; esplora se il testicolo è rotto, se l'ecografia non chiarisce, o se l'ematocele supera 3 volte l'altro testicolo. Operando presto si salva in oltre 9 casi su 10, tardi in circa la metà.${rif("trauma")}`, "<b>Ernia strozzata, colica renale</b>.", "<b>Gangrena di Fournier</b>: dolore sproporzionato, crepitio, cute scura, paziente settico. È un'altra emergenza chirurgica."];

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
        $("tempo").innerHTML = SALVATI.map((s, i) => `<tr${i === riga ? " class=\"qui\"" : ""}><td>${s[1]}${i === riga ? " <b>(questo paziente)</b>" : ""}</td><td>${s[2]}%</td><td>${s[3]}%</td></tr>`).join("");
        $("percorso").innerHTML = percorso([
            ["Durata dei sintomi", ore == null ? "Da inserire. Conta dall'inizio del dolore, non dall'arrivo" : `${String(ore).replace(".", ",")} ore`, ore == null],
            ["Punteggio TWIST", `${r.punti} su 7${r.mancano ? `, mancano ${r.mancano} ${r.mancano === 1 ? "risposta" : "risposte"}` : ""}`, r.mancano > 0],
            ["Sospetto clinico", $("forte").checked ? "Forte: vince sul punteggio" : "Non segnato come forte", !$("forte").checked],
            ["Ecocolordoppler", { no: "Non fatto", assente: "Flusso assente o ridotto", vortice: "Funicolo attorcigliato", normale: "Flusso presente" }[eco], eco === "no"]
        ]);
        const tardi = ore > 24 ? " Anche dopo 24 ore una parte dei testicoli si salva: la durata non è un motivo per rinunciare." : "";
        const presto = ore != null && ore <= 6 ? " Il dolore è iniziato da poco: gonfiore e durezza possono mancare e il punteggio può essere falsamente basso." : "";

        if (r.esito === "sala") return mostra("rosso", "In sala adesso", ({ eco: "L'ecografia è a favore di una torsione.", sospetto: "Il sospetto clinico forte basta, qualunque sia il punteggio.", punteggio: `Punteggio ${r.punti}: rischio alto.` })[r.motivo] + " Esplorazione chirurgica il prima possibile." + tardi + ($("risolto").checked ? " Il dolore passato non esclude una torsione residua." : ""),
            [["Cosa fare subito", SALA], ["Detorsione manuale, mentre aspetti", DETORSIONE], ["In sala", INTERVENTO]]);
        if (r.esito === "neonato") return mostra("rosso", "Chiama il chirurgo pediatra adesso", "Nel neonato il punteggio TWIST non vale. Il dolore può mancare: basta uno scroto duro, gonfio o scuro.",
            [["Cosa sapere", [`<b>Tempi</b>: valutazione urgente. Se era già presente alla nascita l'EAU consiglia un'esplorazione precoce di entrambi i testicoli, ma non d'emergenza.${rif("eau")} Se è comparsa dopo la nascita, trattala come un'emergenza.`, `<b>Altro testicolo</b>: l'EAU consiglia di fissarlo (raccomandazione debole). Nelle forme perinatali la torsione è bilaterale nell'11–21% dei casi.${rif("eau")}`]]]);
        if (r.esito === "incompleto") return mostra("", r.mancano === SEGNI.length ? "Rispondi alle domande" : "Continua: non posso ancora escluderla", "Se il sospetto è già forte, segnalo e vai in sala. Non serve finire il punteggio." + tardi, []);
        if (r.esito === "intermittente") return mostra("viola", "Possibile torsione intermittente", "Il dolore è passato, ma il testicolo può torcersi di nuovo.",
            [["Cosa fare", ["<b>Visita urologica oggi</b>, con ecocolordoppler. Un esame normale non la esclude.", "<b>Se la storia è tipica</b> (dolore improvviso, forte, che passa da solo): programma presto la fissazione dei due testicoli.", "<b>Istruzioni scritte</b>: se il dolore torna, pronto soccorso subito, senza aspettare."]], ["Altre cause", ALTRE]]);
        if (r.esito === "eco") return mostra("viola", "Ecocolordoppler immediato", `Punteggio ${r.punti}: ${r.punti === 2 ? "lo schema originale lo chiama basso, ma una torsione può avere solo 2 punti. Se l'ecografia non si può fare subito, rivaluta di persona e nel dubbio esplora." : "rischio intermedio. Se non si può fare subito, esplora."}` + presto + tardi,
            [["Cosa fare subito", [`<b>L'ecografia non deve ritardare l'intervento</b>.${rif("eau")} Allerta la sala mentre la fai.`, `<b>Chiedi anche il funicolo</b>: il segno del vortice riconosce circa 97 torsioni su 100. <b>Un flusso presente non esclude la torsione</b>: c'era in circa 1 caso su 4.${rif("eau")}`, "<b>Se è dubbia</b>, esplora."]], ["Detorsione manuale, mentre aspetti", DETORSIONE], ["Altre cause", ALTRE]]);
        if (r.esito === "eco-normale") return mostra("viola", "Il flusso presente non basta a escluderla", `Punteggio ${r.punti}. In circa 1 torsione su 4 il flusso era normale o aumentato. Rivaluta adesso il paziente.` + presto,
            [["Cosa fare", [`<b>Se il dubbio o il dolore restano, esplora</b>.${rif("eau")}`, "<b>Se un'altra diagnosi è convincente</b>, trattala e rivaluta a breve, nella stessa giornata.", "<b>Fatti dire com'è il funicolo</b>: se non è stato guardato, l'esame è incompleto."]], ["Altre cause", ALTRE]]);
        return mostra("blu", "Torsione poco probabile, non esclusa", `Punteggio ${r.punti}. Cerca un'altra causa, e se qualcosa non torna esplora lo stesso.` + presto + tardi,
            [["Cosa fare", [`<b>Ecocolordoppler</b> se la diagnosi non è chiara. Nessun punteggio la esclude da solo.${rif("eau")}`, "<b>Rivaluta di persona</b> prima di dimetterlo.", "<b>Istruzioni scritte</b>: se il dolore aumenta o torna, rientro immediato."]], ["Altre cause", ALTRE]]);
    }

    document.querySelector("form").addEventListener("input", aggiorna);
    //Sul telefono la decisione sta sotto il modulo: col sospetto forte ci si arriva subito
    $("forte").addEventListener("change", e => { if (e.target.checked && matchMedia("(max-width: 900px)").matches) $("decisione").scrollIntoView(); });
    document.querySelector("form").addEventListener("submit", e => e.preventDefault());
    $("svuota").addEventListener("click", () => { document.querySelector("form").reset(); aggiorna(); scrollTo(0, 0); });
    $("stampa").addEventListener("click", () => print());
    aggiorna();
}
