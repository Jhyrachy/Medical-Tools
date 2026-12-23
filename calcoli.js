/* Calcoli urinari: urgenza, attesa o trattamento, scelta della tecnica */

/* ---------- 1. Regole ---------- */

//Espulsione spontanea entro 20 settimane per larghezza del calcolo alla TC (Jendeberg 2017)
const ESPULSIONE = [[3.5, "fino a 3 mm", 98], [4.5, "4 mm", 81], [5.5, "5 mm", 65], [6.5, "6 mm", 33], [Infinity, "6,5 mm o più", 9]];
const probabilita = mm => ESPULSIONE.find(r => mm < r[0])[2];

//Rango 1 = prima scelta, 2 = seconda. Restano fuori le tecniche controindicate
function tecniche({ sede, mm, hu, sfavorevole, sangue, obeso }) {
    const t = { swl: 1, urs: 1, pcnl: 0 };
    if (sede === "prossimale" || sede === "distale") { if (mm > 10) t.swl = 2; }
    else if (mm > 20) { t.pcnl = 1; t.urs = 2; t.swl = 2; }
    else if (mm >= 10) { t.pcnl = 1; if (sede === "inferiore" && sfavorevole) t.swl = 2; }
    else t.pcnl = 2;
    if ((hu > 1000 || obeso) && t.swl === 1) t.swl = 2;
    if (sangue) { t.swl = 0; t.pcnl = 0; t.urs = 1; }
    return t;
}

/* sede: ignota, prossimale, distale, rene, inferiore, vescica. idro (solo rene): "si", "no", "boh" */
function pianoCalcolo(d) {
    const ureter = d.sede === "prossimale" || d.sede === "distale", rene = d.sede === "rene" || d.sede === "inferiore";
    const ostruito = ureter || (rene && d.idro === "si"), dubbio = d.sede === "ignota" || (rene && d.idro === "boh");
    if (d.infezione) return ostruito || d.anuria ? { esito: "drena", motivo: "infezione" } : dubbio ? { esito: "imaging", motivo: "infezione" } : { esito: "infetto" };
    if (d.anuria) return { esito: "drena", motivo: "anuria" };
    if (d.sede === "ignota") return { esito: "imaging", motivo: d.unico || d.creatinina ? "funzione" : d.dolore ? "dolore" : null };
    if (d.sede === "vescica") return { esito: "vescica" };
    if (d.unico || d.creatinina) {
        if (ostruito) return { esito: "drena", motivo: "funzione" };
        if (dubbio) return { esito: "imaging", motivo: "funzione" };
    }
    if (d.dolore && ostruito) return { esito: "dolore" };
    if (d.gravidanza) return { esito: "gravidanza" };
    if (rene && d.idro === "boh") return { esito: "imaging", motivo: null };
    if (d.mm == null) return { esito: "manca" };
    if (ureter && d.mm <= 10 && !d.atteso) return { esito: "attesa", met: d.sede === "distale" && d.mm > 5, probabilita: probabilita(d.mm) };
    if (rene && !d.sintomi && !d.dolore && !ostruito && d.mm <= 20) return { esito: "osserva" };
    return { esito: "attivo", tecniche: tecniche(d) };
}

/* ---------- 2. Fonti ---------- */

const PMC = "https://pmc.ncbi.nlm.nih.gov/articles/";
const FONTI_CALCOLI = [
    ["eau", "EAU Guidelines on Urolithiasis, 2026, p. 8–79.", "https://uroweb.org/guidelines/urolithiasis", true],
    ["aua", "Pearle MS, Matlaga BR et al. Surgical Management of Kidney and Ureteral Stones: AUA Guideline (2026). Raccomandazioni 1–61, p. 2–6.", "https://www.auanet.org/guidelines-and-quality/guidelines/kidney-stones-surgical-management-guideline", true],
    ["size", "Jendeberg J et al. Size matters: the width and location of a ureteral stone accurately predict the chance of spontaneous passage. Eur Radiol 2017;27:4775.", PMC + "PMC5635101/", "passaggi"],
    ["met", "Efficacy of alpha-blockers in medical expulsive therapy for ureteral stones: a systematic review and meta-analysis, 2010–2025. Arab J Urol.", PMC + "PMC12777816/", "passaggi"],
    ["colica", "Krieger A et al. Questionable role of opioids for analgesia in renal colic and its urological interventions. BJUI Compass 2025;6:e70038.", PMC + "PMC12152362/", "passaggi"],
    ["fans", "Tessitore A et al. Ketorolac analgesia in the emergency department in adults: a systematic review and meta-analysis. Clin Exp Emerg Med 2026;13:140. Dosi nella colica renale.", PMC + "PMC13346938/", "passaggi"],
    ["core", "Kidney Stone Pathophysiology, Evaluation and Management: Core Curriculum 2023. Am J Kidney Dis.", PMC + "PMC11370273/", "passaggi"]
];

if (typeof module !== "undefined") module.exports = { ESPULSIONE, probabilita, tecniche, pianoCalcolo, FONTI_CALCOLI };

/* ---------- 3. Interfaccia ---------- */

if (typeof document !== "undefined") {
    const $ = id => document.getElementById(id), rif = creaRif(FONTI_CALCOLI);
    const scelto = nome => (document.querySelector(`input[name=${nome}]:checked`) || {}).value;
    const it = x => String(Math.round(x * 10) / 10).replace(".", ",");
    $("fonti").innerHTML = elencoFonti(FONTI_CALCOLI);
    riempiRif(rif);

    const DOLORE = [
        `<b>FANS per primo</b>,${rif("eau")} se i reni funzionano e non ci sono controindicazioni: diclofenac 75 mg im, oppure ketorolac 10 mg ev, che in uno studio ha funzionato quanto 20 e 30 mg.${rif("fans")}`,
        `<b>Paracetamolo 1 g ev</b> se il FANS non si può dare: gravidanza, insufficienza renale, rene unico, ulcera, anticoagulanti, cuore a rischio (soprattutto il diclofenac).${rif("colica")}`,
        `<b>Oppioide solo se non bastano</b>: dà più vomito e più richieste di altri farmaci.${rif("colica")} Per esempio tramadolo, non petidina.${rif("eau")}`,
        `<b>Antispastici</b>: aggiunti al FANS non danno altro sollievo.${rif("eau")}`,
        "<b>Non forzare i liquidi</b> per spingere il calcolo: idrata solo se è disidratato."];
    const ESAMI = [
        `<b>Creatinina, sodio, potassio, calcio, acido urico, emocromo, PCR</b>. Coagulazione se si interviene.${rif("eau")}`,
        "<b>Esame urine</b>, e urinocoltura se c'è il minimo sospetto di infezione.",
        "<b>Test di gravidanza</b> nella donna in età fertile, prima della TC.",
        "<b>Oltre i 60 anni o con un cardiovascolare a rischio</b>, pensa all'aneurisma dell'aorta: può sembrare una colica."];
    const DRENA = [
        `<b>Stent o nefrostomia: si equivalgono.</b>${rif("eau")} Scegli quello che si fa prima. Se il paziente è instabile, la nefrostomia evita l'anestesia generale.`,
        "<b>Manipola il meno possibile</b>: poca pressione, poco contrasto, niente ureteroscopia.",
        `<b>Il calcolo si tratta dopo</b>, quando l'infezione è passata e l'antibiotico è finito.${rif("eau")}`];
    const RIENTRO = "<b>Rientro immediato</b> per febbre o brividi, dolore che non passa, vomito continuo o se non urina.";
    const NOMI = { swl: ["Litotrissia extracorporea (SWL)", "Meno invasiva, ma più spesso va ripetuta."], urs: ["Ureteroscopia (URS o RIRS)", "Possibile anche se l'antitrombotico non si può sospendere."], pcnl: ["Percutanea (PCNL)", "Libera di più dai calcoli grandi, ma sanguina di più."] };

    const mostra = (colore, titolo, testo, sezioni) => {
        $("decisione").className = "decisione " + colore;
        $("decisione").innerHTML = `<h2>${titolo}</h2><p>${testo}</p>`;
        $("corpo").innerHTML = sezioni.filter(Boolean).map(([t, voci]) => `<section><h2>${t}</h2>${Array.isArray(voci) ? elenco(voci) : voci}</section>`).join("");
    };

    function campo(id, min, max) {
        const x = numero($(id).value), male = x != null && !(x >= min && x <= max);
        $(id + "-stato").textContent = male ? "da controllare" : "";
        return male ? null : x;
    }

    function aggiorna() {
        const sede = scelto("sede"), rene = sede === "rene" || sede === "inferiore", ureter = sede === "prossimale" || sede === "distale", s = id => $(id).checked;
        $("solo-rene").hidden = !rene;
        $("solo-inferiore").hidden = sede !== "inferiore";
        $("solo-ureter").hidden = !ureter;
        const d = { sede, mm: campo("mm", 1, 100), hu: campo("hu", 50, 3000), idro: scelto("idro"), sintomi: rene && s("sintomi"), sfavorevole: sede === "inferiore" && s("sfavorevole"), atteso: ureter && s("atteso"), infezione: s("infezione"), anuria: s("anuria"), unico: s("unico"), creatinina: s("creatinina"), dolore: s("dolore"), gravidanza: s("gravidanza"), sangue: s("sangue"), obeso: s("obeso") };
        const r = pianoCalcolo(d), urico = s("urico");
        const riga = ureter && d.mm != null ? ESPULSIONE.findIndex(x => d.mm < x[0]) : -1;
        $("espulsione").innerHTML = ESPULSIONE.map((x, i) => `<tr${i === riga ? " class=\"qui\"" : ""}><td>${x[1]}${i === riga ? " <b>(questo calcolo)</b>" : ""}</td><td>${x[2]}%</td></tr>`).join("");
        const urgenze = [["infezione", "infezione"], ["anuria", "anuria o ostruzione bilaterale"], ["unico", "rene unico"], ["creatinina", "creatinina in aumento"], ["dolore", "dolore non controllato"]].filter(([k]) => d[k]).map(x => x[1]);
        $("percorso").innerHTML = percorso([
            ["Segni d'urgenza", urgenze.length ? urgenze.join(", ") : "Nessuno segnato", !urgenze.length],
            ["Sede", { ignota: "Ancora da vedere", prossimale: "Uretere prossimale", distale: "Uretere medio o distale", rene: "Pelvi, calice superiore o medio", inferiore: "Calice inferiore", vescica: "Vescica" }[sede], sede === "ignota"],
            ["Dimensione", d.mm == null ? "Da inserire" : it(d.mm) + " mm", d.mm == null],
            ["Ostruzione", ureter ? "Presunta: il calcolo è nell'uretere" : rene ? { si: "Presente", no: "Assente", boh: "Da verificare" }[d.idro] : "Da valutare", !ureter && !(rene && d.idro !== "boh")]
        ]);
        $("avvisi").innerHTML = [
            d.gravidanza && r.esito !== "gravidanza" && "<b>Gravidanza</b>: ecografia per prima, niente FANS, niente litotrissia. Chiama il ginecologo.",
            d.sangue && r.esito === "drena" && "<b>Rischio di sanguinamento</b>: preferisci lo stent alla nefrostomia, se si può.",
            d.dolore && rene && d.idro === "no" && "<b>Un calcolo renale che non ostruisce spiega male una colica</b>: cerca un'altra causa.",
            d.mm > 30 && ureter && "<b>Dimensione insolita per un calcolo ureterale</b>: ricontrolla il numero."
        ].filter(Boolean).map(x => `<li>${x}</li>`).join("");
        const scioglie = urico && !d.infezione && ["Se è acido urico: scioglierlo", [
            `<b>Citrato di potassio per bocca</b>, regolato sul pH urinario. Punta a 7,0–7,2 e controllalo con le strisce più volte al giorno: più è alto, più scioglie, ma può depositarsi fosfato di calcio.${rif("eau")}`,
            `<b>Dose</b>: la decide il pH, non uno schema fisso. Insegna al paziente a misurarlo e correggerla.${rif("eau")}`,
            ureter && `<b>Aggiungi tamsulosina</b>: nell'uretere le due insieme funzionano meglio, soprattutto oltre 8 mm.${rif("eau")}`,            `<b>Attento al potassio</b> se la funzione renale è ridotta.${rif("core")} In quel caso valuta il bicarbonato di sodio.`,
            "<b>Se ostruisce, prima si drena</b>: con lo stent la terapia raggiunge comunque il calcolo.",
            "<b>Controlla con ecografia o TC</b>: è radiotrasparente, la lastra diretta non lo vede."].filter(Boolean)];
        const tratta = t => ["Quale tecnica", `<div class="tavola"><table><thead><tr><th>Tecnica</th><th>Per questo calcolo</th></tr></thead><tbody>${Object.keys(t).sort((a, b) => (t[a] || 9) - (t[b] || 9)).filter(k => t[k] || k !== "pcnl" || rene).map(k => `<tr><td><b>${NOMI[k][0]}</b><br>${NOMI[k][1]}</td><td>${t[k] === 1 ? "<b>Prima scelta</b>" : t[k] === 2 ? "Seconda scelta" : "Da evitare in questo paziente"}</td></tr>`).join("")}</tbody></table></div><p class="aiuto">Più prime scelte si equivalgono nelle linee guida: decidi con il paziente e con quello che hai a disposizione. ${rif("eau")}</p>`];

        if (r.esito === "drena") {
            const infetto = r.motivo === "infezione";
            return mostra("rosso", "Drenare adesso", { infezione: "Un rene ostruito e infetto è un'emergenza: può diventare shock settico in poche ore.", anuria: "Anuria o ostruzione bilaterale: il rene non può aspettare.", funzione: "C'è ostruzione e la funzione renale è a rischio: non si aspetta l'espulsione." }[r.motivo],
                [["Cosa fare subito", infetto ? [
                    `<b>Emocolture e urinocoltura, poi antibiotico ev subito</b>, senza aspettare i risultati. Ripeti l'urinocoltura sull'urina drenata.${rif("eau", "aua")}`,
                    `<b>Non rimandare il drenaggio</b>: con 2 giorni o più di ritardo la probabilità di morte sale di circa il 30%.${rif("aua")}`,
                    "<b>Quale antibiotico</b>: ampio spettro secondo le resistenze locali e la funzione renale.",
                    "<b>Lattato, creatinina, potassio</b> e liquidi. Se ipoteso, trattalo come sepsi."] : [
                    "<b>Potassio ed ECG adesso</b>: l'iperkaliemia uccide prima dell'uremia. <a href=\"emogas.html\">Apri l'emogas</a>.",
                    "<b>Niente FANS</b>. Sospendi i farmaci tossici per il rene.",
                    "<b>Se non c'è infezione</b>, si può anche togliere il calcolo subito in ureteroscopia, se è semplice e si fa presto."]],
                ["Il drenaggio", infetto ? DRENA : [DRENA[0], "<b>Dopo il drenaggio</b> controlla diuresi ed elettroliti: può urinare moltissimo."]],
                ["Chi chiamare", [infetto ? "<b>Anestesista o rianimatore</b> subito: per la sala e perché può peggiorare dopo il drenaggio." : "<b>Anestesista</b> per la sala. <b>Nefrologo</b> se potassio alto o creatinina molto alta.", "<b>Radiologo interventista</b> se fai la nefrostomia."]]]);
        }
        if (r.esito === "imaging") return mostra(r.motivo ? "rosso" : "viola", r.motivo ? "Imaging adesso" : rene ? "Verifica se il rene è ostruito" : "Togli il dolore e fai l'imaging",
            { infezione: "Febbre e possibile calcolo: è un rene ostruito e infetto finché l'imaging non dice il contrario.", funzione: "Rene unico o creatinina in aumento: serve sapere subito se c'è ostruzione.", dolore: "Il dolore non passa: serve la diagnosi oggi, non domani." }[r.motivo] || (rene ? "Basta un'ecografia. Da questo dipende tutto il resto." : "L'imaging non deve ritardare l'analgesia."),
            [["Quale esame", [`<b>Ecografia per prima</b>: subito, al letto, mostra l'idronefrosi.${rif("eau")}`, `<b>Poi TC senza contrasto a bassa dose</b> per confermare: dà sede, dimensione e densità.${rif("eau")}`, `<b>Imaging immediato</b> con febbre, rene unico o diagnosi incerta.${rif("eau")}`, `<b>In gravidanza</b>: dopo l'ecografia, la risonanza. TC a bassa dose solo per ultima.${rif("eau")}`]], r.motivo === "infezione" ? ["Intanto", ["<b>Emocolture, urinocoltura e antibiotico ev</b>: non aspettare la TC.", "<b>Avvisa sala e anestesista</b> che potresti dover drenare."]] : ["Contro il dolore", DOLORE], ["Esami", ESAMI]]);
        if (r.esito === "infetto") return mostra("viola", "Cura prima l'infezione", "Non risulta ostruzione, quindi non serve drenare. Ma nessun trattamento del calcolo finché l'infezione è attiva.",
            [["Cosa fare", ["<b>Urinocoltura, poi antibiotico</b> secondo la clinica.", "<b>Se non migliora in 48 ore o peggiora</b>, ripeti l'imaging: l'ostruzione può comparire dopo.", `<b>Litotrissia e percutanea sono controindicate</b> con un'infezione non trattata.${rif("eau")}`, "<b>Infezioni che tornano</b>: pensa a un calcolo da infezione. Va tolto del tutto."]]]);
        if (r.esito === "vescica") return mostra("blu", "Calcolo in vescica", "Quasi sempre c'è una causa sotto: ostruzione prostatica, vescica neurologica o corpo estraneo.",
            [["Cosa fare", [`<b>Se è sceso dal rene e non dà fastidio</b>, puoi aspettare che esca.${rif("eau")}`, `<b>Se si è formato in vescica</b>: cistolitotrissia transuretrale. Percutanea se non si può.${rif("eau")} Se è radiotrasparente si può provare a scioglierlo, con pH oltre 6,5.${rif("eau")}`, "<b>Tratta la causa</b>, se possibile nella stessa seduta. Cerca il residuo dopo minzione."]]]);
        if (r.esito === "dolore") return mostra("viola", "Non aspettare: drenaggio o ureteroscopia", "Il dolore resiste alla terapia: l'attesa non è più ragionevole.",
            [["Cosa fare", [`<b>Stent, nefrostomia o ureteroscopia</b>: sono tutte indicate.${rif("eau")}`, "<b>Prima controlla la terapia</b>: FANS a dose piena più paracetamolo, se possibili.", "<b>Ricontrolla febbre e creatinina</b>: cambiano l'urgenza."]], ["Contro il dolore", DOLORE], scioglie]);
        if (r.esito === "gravidanza") return mostra("viola", "Gravidanza: prima si aspetta", "Decidi insieme al ginecologo. Se i sintomi si controllano, l'attesa è la prima scelta.",
            [["Cosa fare", [`<b>Ecografia</b>, poi risonanza. TC a bassa dose solo come ultima possibilità.${rif("eau")}`, "<b>Paracetamolo</b> per il dolore. Evita i FANS.", `<b>Se l'attesa fallisce</b>: ureteroscopia, meglio nel secondo trimestre, oppure stent o nefrostomia. Vanno cambiati spesso, ogni 4–6 settimane, perché si incrostano in fretta.${rif("eau", "aua")}`,
                `<b>Quanto aspettare</b>: esce da solo in 40–60 donne su 100, in media in 17–35 giorni.${rif("aua")}`, `<b>Mai litotrissia.</b> La percutanea è controindicata, salvo casi scelti in centri molto esperti.${rif("eau")}`, RIENTRO]]]);
        if (r.esito === "manca") return mostra("", "Inserisci la dimensione", "Nessun segno d'urgenza che obblighi a drenare. Per scegliere tra attesa e trattamento serve la misura.", [["Contro il dolore", DOLORE], scioglie]);
        if (r.esito === "attesa") return mostra("blu", d.mm > 5 ? "Si può aspettare, ma con una data" : "Si può aspettare", `Entro 20 settimane esce da solo in circa ${r.probabilita} casi su 100, in base alla larghezza.` + (r.probabilita < 50 ? " È poco: proponi già adesso anche il trattamento." : ""),
            [["Cosa fare", [
                r.met ? `<b>Tamsulosina 0,4 mg al giorno</b>, per circa 30 giorni.${rif("aua")} Consigliata nell'uretere distale oltre 5 mm: circa un calcolo espulso in più ogni 6 trattati.${rif("eau", "met")} È fuori indicazione: dillo al paziente, e avvisalo di capogiri ed eiaculazione retrograda.` : sede === "distale" ? `<b>Tamsulosina</b>: sotto i 5 mm aggiunge poco.${rif("met")} L'AUA la propone comunque, per circa 30 giorni.${rif("aua")}` : `<b>Tamsulosina</b>: le linee guida la consigliano per l'uretere distale.${rif("eau")} Qui per l'AUA si può proporre, ma la sua metanalisi non trova un vantaggio.${rif("aua")}`,
                `<b>FANS al bisogno</b>, o per 3–10 giorni se il dolore torna.${rif("colica")}`,
                "<b>Filtra le urine</b> e fai analizzare il calcolo. Se lo vede uscire, di solito non serve altro imaging.",
                `<b>Controllo clinico entro 2 settimane, imaging dopo circa 30 giorni</b>: TC, oppure ecografia più lastra.${rif("aua")} Se è ancora lì, proponi di trattarlo. Quelli che escono da soli impiegano in media 17 giorni.${rif("eau")}`,
                `<b>Il dolore passato non vuol dire calcolo uscito</b>: dopo 3 giorni senza sintomi, 26 pazienti su 100 lo avevano ancora. Conferma con l'imaging: un'ostruzione silenziosa rovina il rene.${rif("aua")}`, RIENTRO]],
            ["Quando non aspettare più", ["Febbre, dolore non controllato, creatinina che sale, rene unico, ostruzione dei due lati.", "Il paziente preferisce toglierlo: segnalo nel modulo per vedere le tecniche."]], scioglie]);
        if (r.esito === "osserva") return mostra("blu", "Si può tenere sotto controllo", "Calcolo renale senza sintomi e senza ostruzione.",
            [["Cosa fare", [`<b>Ecografia o lastra a 6 mesi</b>, poi una volta l'anno se è fermo.${rif("eau")}`, d.mm >= 10 && `<b>Da 10 mm in su proponi anche di trattarlo</b>: lo studio che sostiene i soli controlli riguarda calcoli sotto 10 mm.${rif("eau")} Per l'AUA controlli e trattamento sono proponibili a qualunque dimensione.${rif("aua")}`, `<b>Trattalo se</b> cresce e supera 5 mm, ostruisce, dà dolore, sangue o infezioni. Anche se è ad alto rischio di recidive, se per lavoro non può rischiare una colica, o se lo preferisce.${rif("eau")}`, "<b>Prevenzione</b>: comincia adesso, vedi sotto.", RIENTRO].filter(Boolean)], scioglie]);

        const t = r.tecniche, prime = Object.keys(t).filter(k => t[k] === 1).map(k => ({ swl: "litotrissia", urs: "ureteroscopia", pcnl: "percutanea" })[k]);
        return mostra("viola", "Da trattare", `Prima scelta: ${prime.join(" o ")}.` + (rene && d.mm > 20 && !d.sintomi ? " Oltre 20 mm non lo lascerei in osservazione, anche senza sintomi." : ""),
            [tratta(t), ["Perché", [
                d.sangue && `<b>Antitrombotico o difetto di coagulazione</b>: resta l'ureteroscopia.${rif("eau")} Se si può sospendere, vedi <a href="doac.html">Anticoagulanti e interventi</a>.`,
                d.sangue && d.mm > 20 && "<b>Oltre 20 mm</b> l'ureteroscopia richiede spesso più sedute.",
                d.hu > 1000 && `<b>Oltre 1000 HU</b> il calcolo è duro: la litotrissia spesso non basta.${rif("eau")}`,
                d.obeso && `<b>Obesità grave</b>: la litotrissia rende meno.${rif("eau")}`,
                d.sfavorevole && d.mm >= 10 && `<b>Calice inferiore sfavorevole</b>: i frammenti non scendono.${rif("eau")}`,
                ureter && d.mm > 10 && `<b>Uretere, oltre 10 mm</b>: meglio l'ureteroscopia.${rif("eau")}`,
                !d.sangue && ureter && d.mm <= 10 && sede === "distale" && `<b>Uretere distale fino a 10 mm</b>: litotrissia e ureteroscopia sono entrambe proponibili,${rif("eau", "aua")} ma con l'ureteroscopia si libera più spesso in una volta: 92% contro 65%.${rif("aua")}`,
                !d.sangue && sede === "prossimale" && d.mm > 10 && d.mm < 20 && `<b>Uretere prossimale tra 10 e 20 mm</b>: per l'AUA la litotrissia è proponibile alla pari.${rif("aua")}`,
                !d.sangue && ureter && d.mm > 20 && `<b>Uretere, oltre 20 mm</b>: l'AUA propone l'accesso percutaneo anterogrado.${rif("aua")}`,
                !d.sangue && sede === "inferiore" && d.mm > 10 && `<b>Calice inferiore oltre 10 mm</b>: per l'AUA la litotrissia non è una prima scelta. La percutanea libera il rene più spesso.${rif("aua")}`,
                !d.sangue && rene && d.mm >= 10 && d.mm <= 20 && `<b>Tra 10 e 20 mm</b>: la mini-percutanea, se c'è, libera il rene più spesso dell'ureteroscopia.${rif("aua")}`,
                "<b>La sede e la dimensione</b> decidono il resto: vedi lo schema completo."].filter(Boolean)],
            ["Prima dell'intervento", [`<b>Urinocoltura sempre</b>, e trattala se positiva.${rif("eau")}`, `<b>Antibiotico</b>: dose singola prima di ureteroscopia e percutanea. Per la litotrissia no, se le urine sono sterili.${rif("eau")}`, d.sangue && `<b>Aspirina a basso dosaggio</b>: di solito si può continuare, anche per la percutanea.${rif("eau", "aua")}`, `<b>Stent prima dell'intervento</b>: non di routine.${rif("eau")}`, `<b>Litotrissia controindicata</b> anche con ostruzione a valle o aneurisma vicino al calcolo.${rif("eau")}`, `<b>Dopo, se lo stent dà fastidio</b>: alfa-litico.${rif("eau")}`].filter(Boolean)], scioglie]);
    }

    document.querySelector("form").addEventListener("input", aggiorna);
    document.querySelector("form").addEventListener("submit", e => e.preventDefault());
    $("svuota").addEventListener("click", () => { document.querySelector("form").reset(); aggiorna(); scrollTo(0, 0); });
    $("stampa").addEventListener("click", () => print());
    aggiorna();
}
