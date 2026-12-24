/* Anticoagulanti orali e interventi urologici.
   Parte 1: regole (senza pagina, si possono provare con node). Parte 2: testi e fonti. Parte 3: interfaccia. */

/* ---------- 1. Regole ---------- */

const FARMACI = {
    apixaban: { nome: "Apixaban (Eliquis)", dosi: 2 }, rivaroxaban: { nome: "Rivaroxaban (Xarelto)", dosi: 1 },
    edoxaban: { nome: "Edoxaban (Lixiana)", dosi: 1 }, dabigatran: { nome: "Dabigatran (Pradaxa)", dosi: 2 },
    avk: { nome: "Warfarin o acenocumarolo" }
};

//[nome, rischio, fonti]. Senza fonti = non elencata: classificata per analogia, e la pagina lo dice
const PROCEDURE = [
    ["Cistoscopia senza biopsia", "minimo", ["nota97"]],
    ["Rimozione di stent ureterale", "minimo", ["eaucalcoli"]],
    ["Cambio catetere, urodinamica", "minimo", []],
    ["Biopsia prostatica", "basso", ["nota97"]],
    ["Biopsia vescicale a freddo", "basso", ["nota97"]],
    ["Ureteroscopia, RIRS", "basso", ["eaucalcoli"]],
    ["Posizionamento di stent ureterale", "basso", ["eaucalcoli"]],
    ["Circoncisione, vasectomia", "basso", []],
    ["Idrocele, varicocele, orchiectomia", "basso", []],
    ["TURP", "alto", ["jama", "nota97"]],
    ["TURB", "alto", ["jama"]],
    ["HoLEP o altro laser prostatico", "alto", []],
    ["PCNL", "alto", ["eaucalcoli"]],
    ["Nefrostomia percutanea", "alto", ["eaucalcoli"]],
    ["ESWL", "alto", ["nota97", "eaucalcoli"]],
    ["Biopsia renale", "alto", ["jama", "nota97"]],
    ["Nefrectomia, anche parziale", "alto", ["jama"]],
    ["Prostatectomia, cistectomia", "alto", ["jama"]],
    ["Uretroplastica, protesi, sfintere, sling", "alto", []]
];

//Cockcroft-Gault, ml/min
function clearance({ anni, peso, creatinina, donna }) {
    return (140 - anni) * peso / (72 * creatinina) * (donna ? 0.85 : 1);
}

//Ore minime dall'ultima dose secondo la Nota 97 (EHRA 2018); null se non previste
function oreNota97(farmaco, rischio, crcl) {
    const c = crcl == null ? 100 : crcl;
    if (farmaco === "dabigatran") {
        if (c < 30) return null;
        return rischio === "alto" ? (c < 50 ? 96 : c < 80 ? 72 : 48) : (c < 50 ? 48 : c < 80 ? 36 : 24);
    }
    if (c < 15) return null;
    return rischio === "alto" ? 48 : c < 30 ? 36 : 24;
}

//Intervento programmato con un DOAC. stop = giorni interi senza farmaco prima dell'intervento; ripresa = giorno della ripresa
function pianoDoac({ farmaco, rischio, spinale, crcl }) {
    const dabi = farmaco === "dabigatran", note = [];
    if (dabi && crcl == null) return { errore: "clearance" };
    if (dabi && crcl < 30) return { errore: "controindicato" };
    if (crcl != null && crcl < 15) return { errore: "terminale" };
    if (spinale) rischio = "alto";                      //JAMA, figura 1: ogni intervento in spinale o epidurale
    if (rischio === "minimo") return { rischio, stop: 0, ripresa: 0, ore: null, note };

    let stop = rischio === "alto" ? 2 : 1;
    if (dabi && crcl < 50) stop *= 2;
    else if (dabi && crcl < 80 && rischio === "alto") { stop = 3; note.push("nota97"); }
    if (!dabi && crcl != null && crcl < 30) { stop = rischio === "alto" ? 3 : 2; note.push("rene"); }
    if (spinale) {
        const minimo = dabi || (crcl != null && crcl < 30) ? 4 : 3;
        if (minimo > stop) stop = minimo;
        note.push("spinale");
    }
    return { rischio, stop, ripresa: rischio === "alto" ? 2 : 1, ore: oreNota97(farmaco, rischio, crcl), note };
}

//Urgenze. tempo: "6" (<6 h), "24" (6-24 h), "48" (25-48 h). livello in ng/ml, ore dall'ultima dose; null = non noti
function pianoUrgente({ tempo, livello, ore, rischio, spinale }) {
    if (rischio === "minimo" && !spinale) return "minimo";
    if (livello != null && livello < 50) return "vai";
    if (tempo === "48") return ore != null && ore >= 48 ? "vai" : "aspetta";
    if (livello != null) return tempo === "6" ? "antagonista" : "ripeti";
    return ore != null && ore > 48 ? "vai" : "antagonista";
}

//Warfarin e acenocumarolo, secondo la Nota 97
function pianoAvk({ rischio, spinale, valvola, recente, cha }) {
    if (valvola) return "specialista";
    if (rischio !== "alto" && !spinale) return "continua";
    if (recente) return "bridging";
    if (cha == null) return "serve-cha";
    //CHEST 2022: eparina solo da 7 in su. La Nota 97 la prevede sopra 4, ma cita CHEST 2012
    return cha >= 7 ? "bridging" : cha > 4 ? "discorde" : "stop5";
}

/* ---------- 2. Fonti ---------- */

const FONTI_DOAC = [
    ["jama", "Douketis JD, Spyropoulos AC. Perioperative management of patients taking direct oral anticoagulants. JAMA 2024;332:825–34. Schema figura 1, p. 828; rene e spinale p. 829; urgenze figura 2, p. 830.", "https://doi.org/10.1001/jama.2024.12708", true],
    ["nota97", "AIFA. Nota 97, allegato 2: gestione degli anticoagulanti orali in occasione di procedure e interventi (criteri EHRA 2018).", "https://www.aifa.gov.it/nota-97", true],
    ["eaucalcoli", "EAU Guidelines on Urolithiasis 2026, p. 28–31. Rischio di sanguinamento delle procedure per calcoli.", "https://uroweb.org/guidelines/urolithiasis", true],
    ["chest", "Douketis JD et al. Perioperative management of antithrombotic therapy. CHEST 2022;162:e207–43, con la rettifica del 2023 (164:267). Rischio di trombosi p. e212; warfarin p. e216–e220; DOAC p. e224–e228; antiaggreganti p. e228–e232.", "https://doi.org/10.1016/j.chest.2022.07.025", true],
    ["andexxa", "O'Brien B, et al. Use of reversal agents for factor Xa inhibitors and progression of traumatic intracranial hemorrhage. World J Crit Care Med 2026;15(4):124802. doi:10.5492/wjccm.124802. Riporta il ritiro di andexanet dal mercato statunitense, dicembre 2025.", "https://pmc.ncbi.nlm.nih.gov/articles/PMC13882780/", true]
];

if (typeof module !== "undefined") module.exports = { FARMACI, PROCEDURE, FONTI_DOAC, clearance, oreNota97, pianoDoac, pianoUrgente, pianoAvk };

/* ---------- 3. Interfaccia ---------- */

if (typeof document !== "undefined") {
    const $ = id => document.getElementById(id), rif = creaRif(FONTI_DOAC);
    const scelto = nome => (document.querySelector(`input[name=${nome}]:checked`) || {}).value;
    const NOMI_RISCHIO = { minimo: "minimo", basso: "basso o moderato", alto: "alto" };
    const num = (x, d = 0) => x.toFixed(d).replace(".", ",");

    $("procedura").innerHTML = "<option value=\"\">Scegli la procedura</option>"
        + ["minimo", "basso", "alto"].map(r => `<optgroup label="Rischio ${NOMI_RISCHIO[r]}">` + PROCEDURE.map((p, i) => p[1] === r ? `<option value="${i}">${p[0]}</option>` : "").join("") + `<option value="${r}">Altra procedura a rischio ${NOMI_RISCHIO[r]}</option></optgroup>`).join("");
    $("fonti").innerHTML = elencoFonti(FONTI_DOAC);
    riempiRif(rif);
    $("tabella-procedure").innerHTML = "<div class=\"scorri\"><table class=\"regole\"><thead><tr><th>Procedura</th><th>Rischio</th><th>Fonte</th></tr></thead><tbody>"
        + PROCEDURE.map(p => `<tr><td>${p[0]}</td><td>${NOMI_RISCHIO[p[1]]}</td><td>${p[2].length ? rif(...p[2]) : "per analogia"}</td></tr>`).join("") + "</tbody></table></div>";

    const LIMITI = { anni: [18, 115], peso: [30, 250], creatinina: [0.2, 20], crcl: [1, 250], livello: [0, 2000], ore: [0, 400], cha: [0, 9] };
    const leggi = k => {
        const x = numero($(k).value), male = x != null && !(x >= LIMITI[k][0] && x <= LIMITI[k][1]);
        $(k).setAttribute("aria-invalid", male);
        $(k + "-stato").textContent = male ? "da controllare" : "";
        return male ? NaN : x;
    };

    const giorno = (data, n) => { const d = new Date(data + "T12:00"); d.setDate(d.getDate() + n); return d; };
    const scrivi = d => d.toLocaleDateString("it-IT", { weekday: "short", day: "numeric", month: "short" });

    function calendario(p, farmaco, data) {
        const due = FARMACI[farmaco].dosi === 2, celle = [];
        for (let g = -p.stop - 1; g <= Math.max(p.ripresa + 1, 1); g++) {
            let classe = "prendi", dose = due ? "mattina e sera" : "dose abituale";
            if (g === 0) { classe = "intervento"; dose = p.rischio === "minimo" ? (due ? "salta la mattina, prendi la sera" : "sposta alla sera") : "non prendere"; }
            else if (g < 0 && g >= -p.stop || g > 0 && g < p.ripresa) { classe = "salta"; dose = "non prendere"; }
            else if (g === p.ripresa) { classe = "forse"; dose = "riprendi se non sanguina"; }
            else if (g === -p.stop - 1) dose = due ? "mattina e sera: ultime dosi" : "ultima dose";
            if (p.rischio === "minimo" && g === -1) dose = due ? "mattina e sera" : "dose abituale";
            celle.push(`<li class="${classe}"><strong>${g === 0 ? "Intervento" : "Giorno " + (g > 0 ? "+" : "−") + Math.abs(g)}</strong>${data ? `<span>${scrivi(giorno(data, g))}</span>` : ""}<span class="dose">${dose}</span></li>`);
        }
        return `<ol class="calendario">${celle.join("")}</ol>`;
    }

    const mostra = (colore, titolo, testo, corpo) => {
        $("decisione").className = "decisione " + colore;
        $("decisione").innerHTML = `<h2>${titolo}</h2><p>${testo}</p>`;
        $("corpo").innerHTML = corpo;
    };

    function aggiorna() {
        const farmaco = scelto("farmaco"), tempo = scelto("tempo"), avk = farmaco === "avk", urgente = tempo && tempo !== "programmato";
        const scelta = $("procedura").value, voce = /^\d+$/.test(scelta) ? PROCEDURE[scelta] : null, rischio = voce ? voce[1] : scelta;
        const spinale = $("spinale").checked, data = $("data").value;
        $("blocco-rene").hidden = avk; $("blocco-urgenza").hidden = !urgente || avk; $("blocco-avk").hidden = !avk; $("blocco-data").hidden = !!urgente;

        const v = {}; Object.keys(LIMITI).forEach(k => { v[k] = leggi(k); });
        const calcolata = [v.anni, v.peso, v.creatinina].every(x => x != null && !Number.isNaN(x));
        const crcl = v.crcl != null ? v.crcl : calcolata ? clearance({ anni: v.anni, peso: v.peso, creatinina: v.creatinina, donna: scelto("sesso") === "f" }) : null;
        $("crcl-esito").textContent = crcl != null && !Number.isNaN(crcl) ? `Clearance usata: ${num(crcl)} ml/min${v.crcl != null ? " (scritta da te)" : " (Cockcroft-Gault)"}.` : "Senza questi dati considero il rene normale, tranne che per il dabigatran.";

        //Percorso fatto finora
        const passi = [
            ["Farmaco", farmaco ? FARMACI[farmaco].nome : "Da scegliere", !farmaco],
            ["Tempi", { programmato: "Programmato", 6: "Emergenza, entro 6 ore", 24: "Urgenza, 6–24 ore", 48: "Semiurgenza, 25–48 ore" }[tempo] || "Da scegliere", !tempo],
            ["Rischio di sanguinamento", rischio ? `${spinale ? "alto" : NOMI_RISCHIO[rischio]}${spinale ? ", per la spinale o epidurale" : ""}${voce ? ` (${voce[0]})${voce[2].length ? rif(...voce[2]) : ". Non è elencata nelle fonti: l'ho classificata per analogia, decidi tu"}` : ""}` : "Da scegliere", !rischio]
        ];
        if (!avk) passi.push(["Rene", crcl == null ? "Clearance non inserita" : Number.isNaN(crcl) ? "Valore da controllare" : `${num(crcl)} ml/min`, crcl == null]);
        $("percorso").innerHTML = percorso(passi);

        const avvisi = [];
        if ($("recente").checked) avvisi.push("<b>Trombosi, embolia o ictus negli ultimi 3 mesi.</b> Se l'intervento può aspettare, rimandalo. Altrimenti decidi con cardiologo o ematologo prima di sospendere.");
        if ($("valvola").checked && !avk) avvisi.push(`<b>Con una valvola meccanica i DOAC non vanno usati.</b> Verifica la terapia con il cardiologo.${rif("jama", "nota97")}`);
        if ($("antiaggregante").checked) avvisi.push(`<b>Prende anche un antiaggregante.</b> Il rischio di sanguinare aumenta. Se va sospeso: clopidogrel 5 giorni prima, ticagrelor 3–5, prasugrel 7. L'aspirina di regola si continua; se la togli, al massimo 7 giorni. Riprendi entro 24 ore, se non sanguina.${rif("chest")} <b>Stent coronarico nell'ultimo anno</b>: non sospendere niente senza il cardiologo; nei primi 3 mesi, se puoi, rimanda.${rif("chest")}`);
        $("avvisi").innerHTML = avvisi.map(a => `<li>${a}</li>`).join("");

        if (Object.values(v).some(x => Number.isNaN(x))) return mostra("", "Controlla i valori", "Uno dei numeri inseriti non è plausibile.", "");
        if (!farmaco || !tempo || !rischio) return mostra("", "Rispondi alle domande", "Servono farmaco, tempi e procedura. La decisione compare qui.", "");

        /* Warfarin e acenocumarolo */
        if (avk) {
            if (urgente) return mostra("rosso", "INR subito, poi chiama", "Per le urgenze con warfarin questa pagina non dà dosi.", elenco(["<b>INR urgente</b>, emocromo, gruppo e prove crociate.", "<b>Chiama anestesista ed ematologo</b> (o centro trasfusionale): vitamina K e complesso protrombinico si scelgono su INR, tempi e peso."]));
            const p = pianoAvk({ rischio, spinale, valvola: $("valvola").checked, recente: $("recente").checked, cha: v.cha });
            if (p === "specialista") return mostra("rosso", "Decidi con il cardiologo", "Con una valvola meccanica la sospensione e l'eventuale eparina vanno concordate prima.", elenco([`<b>Di regola l'eparina non serve</b>.${rif("chest")}`, `<b>Può servire</b> con una valvola mitralica e fattori di rischio per ictus, una valvola di vecchio tipo (a palla o a disco), o un ictus o TIA recente.${rif("chest")}`]));
            if (p === "serve-cha") return mostra("", "Manca il CHA₂DS₂-VASc", "Serve per decidere se passare all'eparina.", elenco([`<b>Se lo prende solo per una trombosi venosa</b>, il punteggio non si applica. Oltre 3 mesi dall'evento l'eparina di regola non serve, salvo trombofilia grave, anticorpi antifosfolipidi o alcuni tumori attivi (pancreas, stomaco, esofago, cervello, mieloproliferativi).${rif("chest")}`]));
            if (p === "continua") return mostra("blu", "Non sospendere", "Il rischio di sanguinare è basso: l'anticoagulante può continuare.", elenco([`<b>Controlla l'INR prima</b>: in range o poco sotto. Tra 1,5 e 2 di solito va bene.${rif("nota97")}`, ...(rischio === "basso" ? [`<b>Se temi che sanguini</b>, puoi sospenderlo: CHEST continua il warfarin solo nelle procedure a rischio minimo, e per quelle a rischio basso o moderato prevede lo stop di 5 giorni.${rif("chest")}`] : [])]));
            const stop = [`<b>Sospendi il warfarin 5 giorni prima</b>.${rif("nota97", "chest")} Può volerci di più negli anziani fragili, con dosi molto basse o con INR sopra 3,5.${rif("chest")}`,
                `<b>Con l'acenocumarolo (Sintrom)</b>, che dura meno, per CHEST bastano 2–3 giorni;${rif("chest")} la Nota 97 ne chiede 5 per entrambi.${rif("nota97")} Concordalo con chi segue la terapia.`,
                `<b>INR il giorno prima</b> dell'intervento, soprattutto se era sopra 3,5. Se è ancora sopra 1,5 senti l'anestesista: la vitamina K non va data di routine.${rif("chest")}`];
            const riprendi = `<b>Riprendi entro 24 ore</b>, la sera stessa o la mattina dopo, alla dose abituale e se non sanguina.${rif("chest", "nota97")} Non raddoppiare la prima dose.${rif("chest")}`;
            const pregresso = "<b>Se ha avuto un ictus o un TIA</b>, anche non recente, senti il cardiologo prima di decidere.";
            if (p === "stop5") return mostra("viola", "Sospendi 5 giorni prima, senza eparina", "Il rischio di trombosi è basso.", elenco([...stop, `<b>Eparina</b>: solo la profilassi normale per la trombosi venosa, se l'intervento la richiede.${rif("nota97", "chest")}`, pregresso, riprendi]));
            if (p === "discorde") return mostra("viola", "Sospendi 5 giorni prima, di regola senza eparina", "Il CHA₂DS₂-VASc è 5 o 6: il rischio di trombosi è moderato.", elenco([...stop, `<b>Niente eparina a dose piena</b>: nella fibrillazione atriale aumenta i sanguinamenti maggiori senza ridurre gli ictus. È una raccomandazione forte.${rif("chest")}`, `<b>La Nota 97 la prevede ancora</b> sopra 4 punti,${rif("nota97")} ma cita le linee guida CHEST del 2012, poi sostituite.`, pregresso, riprendi]));
            return mostra("rosso", "Sospendi 5 giorni prima e chiedi per l'eparina", $("recente").checked ? "Ha avuto una trombosi, un'embolia o un ictus negli ultimi 3 mesi: il rischio di trombosi è alto." : "Il CHA₂DS₂-VASc è 7 o più: il rischio di trombosi è alto.", elenco([...stop, `<b>Qui il passaggio all'eparina a basso peso molecolare è suggerito</b>, a dose piena.${rif("chest", "nota97")}`, `<b>Ultima dose di eparina</b> circa 24 ore prima dell'intervento, metà della dose giornaliera.${rif("chest")}`, `<b>Dopo</b>: dose piena non prima di 48–72 ore se la procedura è ad alto rischio. Intanto, se serve, la dose di profilassi.${rif("chest")}`, riprendi, "<b>Concorda dosi e tempi con cardiologo o ematologo</b> prima di sospendere."]));
        }

        /* DOAC, urgenza */
        if (urgente) {
            const e = pianoUrgente({ tempo, livello: v.livello, ore: v.ore, rischio, spinale }), dabi = farmaco === "dabigatran";
            const antagonisti = dabi
                ? [`<b>Idarucizumab 5 g ev</b>, l'antidoto specifico del dabigatran.${rif("jama")}`, `<b>Se manca</b>: complesso protrombinico, anche attivato.${rif("jama")}`]
                : [`<b>Complesso protrombinico</b>: non è specifico, ma è quello che di solito c'è. La dose si concorda con l'ematologo.${rif("jama")}`, `<b>Andexanet alfa</b>: antidoto specifico, con più ictus e trombosi rispetto alle altre cure.${rif("jama")} Negli Stati Uniti è stato ritirato a fine 2025.${rif("andexxa")} Verifica con la farmacia se c'è.`];
            const sempre = [
                `<b>Chiedi il livello del DOAC</b> se il laboratorio lo fa: ${dabi ? "tempo di trombina diluito" : "anti-Xa tarato sul farmaco"}. INR e PTT non bastano.${rif("jama", "nota97")}`,
                "<b>Emocromo, creatinina, gruppo e prove crociate</b>. Scrivi l'ora dell'ultima dose.",
                `<b>Se devi drenare un rene ostruito</b>: lo stent ureterale è a basso rischio di sanguinamento, la nefrostomia ad alto rischio.${rif("eaucalcoli")} Se è infetto non aspettare lo smaltimento del farmaco.`];
            if (crcl != null && crcl < 50) sempre.push(`<b>Il rene elimina poco</b>: il farmaco dura più a lungo, soprattutto il dabigatran. Le 48 ore possono non bastare.${rif("jama")}`);
            if (e === "minimo") return mostra("blu", "Procedi, senza antagonista", "La procedura sanguina pochissimo. Se puoi scegliere l'ora, evita le 2–3 ore dopo la dose.", "");
            if (spinale) sempre.unshift(`<b>Evita la spinale o l'epidurale</b>: servono almeno 3 giorni di stop, 4 per il dabigatran.${rif("jama")} Parlane con l'anestesista.`);
            if (rischio === "basso" && !spinale && e !== "vai") sempre.unshift("<b>Questa procedura è a basso rischio</b>: spesso si può fare senza antagonista. Lo schema qui sotto non distingue tra procedure, quindi decidi con l'anestesista.");
            const chi = "<p class=\"chiama\"><b>Chi chiamare.</b> <b>Anestesista ed ematologo adesso</b>, prima di dare un antagonista: possono causare trombosi.</p>";
            const limite = `<p class="premessa">Schema proposto dagli autori, non provato in studi randomizzati.${rif("jama")}</p>`;
            if (e === "vai") return mostra("blu", "Puoi operare", v.livello != null && v.livello < 50 ? "Il livello è sotto 50 ng/ml: l'effetto residuo è minimo." : "Sono passate almeno 48 ore dall'ultima dose.", elenco(sempre) + limite);
            if (e === "aspetta") return mostra("viola", "Aspetta 48 ore dall'ultima dose", v.ore != null ? `Mancano circa ${num(48 - v.ore)} ore. Se peggiora, trattalo come un'emergenza.` : "Se peggiora, trattalo come un'emergenza.", elenco(sempre) + limite);
            if (e === "ripeti") return mostra("viola", "Ripeti il livello dopo 8–12 ore", "Se scende sotto 50 ng/ml opera. Se resta sopra, valuta l'antagonista e opera.", elenco([...sempre, ...antagonisti]) + chi + limite);
            return mostra("rosso", rischio === "basso" && !spinale ? "Decidi se serve l'antagonista, poi opera" : "Valuta l'antagonista e opera", v.livello != null ? "Il livello è 50 ng/ml o più, e l'intervento non può aspettare." : "Il livello non è noto e l'ultima dose può essere recente.", elenco(rischio === "basso" || spinale ? [sempre[0], ...antagonisti, ...sempre.slice(1)] : [...antagonisti, ...sempre]) + chi + limite);
        }

        /* DOAC, intervento programmato */
        const p = pianoDoac({ farmaco, rischio, spinale, crcl });
        if (p.errore === "clearance") return mostra("", "Serve la clearance", "Il dabigatran si elimina per l'80% dal rene: senza clearance non si può decidere quando sospenderlo." + rif("jama"), "");
        if (p.errore === "controindicato") return mostra("rosso", "Dabigatran controindicato", "Con una clearance sotto 30 ml/min non va usato. Chiama cardiologo o nefrologo prima di programmare l'intervento." + rif("jama", "nota97"), "");
        if (p.errore === "terminale") return mostra("rosso", "Decidi con nefrologo ed ematologo", "Sotto 15 ml/min i dati sono pochi e i tempi di sospensione incerti." + rif("jama"), "");
        const due = FARMACI[farmaco].dosi === 2, punti = [];
        const ultima = data && p.stop ? giorno(data, -p.stop - 1) : null;
        if (p.stop === 0) punti.push(`<b>Il giorno dell'intervento</b>: ${due ? "salta la dose del mattino e prendi quella della sera" : "sposta la dose alla sera"}.${rif("jama", "nota97")}`);
        if (p.note.includes("spinale")) punti.push(`<b>Spinale o epidurale</b>: le società di anestesia chiedono ${farmaco === "dabigatran" ? "4 giorni di stop per il dabigatran" : "3 giorni di stop (almeno 72 ore)"}, uno in più dello schema chirurgico. Il rischio è l'ematoma spinale.${rif("jama")} Concorda i tempi con l'anestesista${farmaco === "dabigatran" && crcl < 50 ? ": con questa clearance potrebbe volerne di più" : ""}.`);
        if (p.note.includes("nota97")) punti.push(p.stop === 3 ? `<b>Qui le fonti non coincidono</b>: per JAMA bastano 2 giorni,${rif("jama")} la Nota 97 chiede almeno 72 ore tra 50 e 79 ml/min.${rif("nota97")} Il calendario segue la più prudente.` : `<b>La Nota 97</b> chiede almeno 72 ore con questa clearance: il calendario le rispetta.${rif("nota97")}`);
        if (p.note.includes("rene")) punti.push(p.rischio === "alto" ? `<b>Clearance sotto 30</b>: il parere degli esperti è 3–4 giorni di stop.${rif("jama")} Il calendario ne mostra ${p.stop}: senti il nefrologo.` : `<b>Clearance sotto 30</b>: la Nota 97 chiede almeno 36 ore.${rif("nota97")} Il calendario mostra 2 giorni interi, per prudenza.`);
        else if (crcl == null) punti.push("<b>Controlla la creatinina</b>: il calendario vale con una clearance di almeno 30 ml/min.");
        if (p.stop) {
            punti.push(`<b>Niente eparina al posto del DOAC</b> prima dell'intervento: aumenta i sanguinamenti e non riduce le trombosi.${rif("jama", "nota97")}`);
            punti.push(p.rischio === "alto" ? `<b>Riprendi dopo 48–72 ore</b>, solo se l'emostasi è sicura. Con ematuria che continua si può aspettare altri 2–3 giorni.${rif("jama")}` : `<b>Riprendi dopo almeno 24 ore</b>, se non sanguina.${rif("jama", "nota97")}`);
            if (p.rischio === "alto") punti.push(`<b>Se il rischio di trombosi venosa è alto</b> (per esempio chirurgia oncologica maggiore): enoxaparina 40 mg al giorno, da entro 24 ore dall'intervento finché non riprendi il DOAC. Non insieme al DOAC.${rif("jama")}`);
            if (voce && ["PCNL", "Nefrostomia percutanea", "ESWL"].includes(voce[0])) punti.push(`<b>Per i calcoli l'EAU è più prudente sulla ripresa</b>: 5 giorni dopo, o quando l'ematuria è finita, la data più tarda tra le due.${rif("eaucalcoli")}`);
        }
        if (voce && voce[0] === "ESWL") punti.push(`<b>Valuta l'ureteroscopia</b>: è l'opzione a minor rischio di sanguinamento per chi è anticoagulato.${rif("eaucalcoli")}`);
        const oggi = new Date(); oggi.setHours(12, 0, 0, 0);
        const tardi = ultima && ultima < giorno(new Date(oggi.getTime() - oggi.getTimezoneOffset() * 6e4).toISOString().slice(0, 10), 0);
        const titolo = p.stop === 0 ? "Non sospendere" : p.stop === 1 ? "Un giorno di stop" : p.stop + " giorni di stop";
        const testo = p.stop === 0 ? "Procedura a rischio minimo: basta evitare il picco del farmaco."
            : `Ultima dose ${ultima ? `${due ? "la sera di " : ""}${ultima.toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" })}` : `${due ? "la sera del" : "il"} ${p.stop + 1}° giorno prima dell'intervento`}. Ripresa dal ${p.ripresa}° giorno dopo.`;
        mostra(p.stop ? "viola" : "blu", titolo, testo,
            (tardi ? "<p class=\"attenzione\"><b>La data dell'ultima dose è già passata.</b> Se ha continuato a prenderlo, sposta l'intervento.</p>" : "")
            + `<section><h2>Calendario</h2>${calendario(p, farmaco, data)}</section><section><h2>Da ricordare</h2>${elenco(punti)}</section>`);
    }

    document.querySelector("form").addEventListener("input", aggiorna);
    document.querySelector("form").addEventListener("submit", e => e.preventDefault());
    $("svuota").addEventListener("click", () => { document.querySelector("form").reset(); aggiorna(); scrollTo(0, 0); });
    $("stampa").addEventListener("click", () => print());
    aggiorna();
}
