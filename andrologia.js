/* Andrologia: priapismo, frattura del pene, disfunzione erettile, testosterone basso, infertilità, curvatura */

/* ---------- 1. Regole ---------- */

//Emogas del sangue aspirato dal corpo cavernoso. Basta un valore ischemico per trattarlo come tale
function classificaGas({ ph, po2, pco2 }) {
    if (ph == null && po2 == null && pco2 == null) return null;
    if ((ph != null && ph < 7.25) || (po2 != null && po2 < 30) || (pco2 != null && pco2 > 60)) return "ischemico";
    return ph != null && po2 != null && pco2 != null && ph >= 7.35 && po2 > 60 && pco2 < 50 ? "arterioso" : "dubbio";
}

//rigido e dolente: true/false. fallito: aspirazione e fenilefrina già fatte senza effetto
function pianoPriapismo({ ore, rigido, gas, trauma, fallito }) {
    const tipo = gas === "ischemico" ? "ischemico" : gas === "arterioso" && !rigido ? "arterioso" : !gas && !rigido && trauma ? "forse-arterioso" : gas === "arterioso" || gas === "dubbio" ? "dubbio" : rigido ? "ischemico" : "dubbio";
    if (tipo !== "ischemico") return { esito: tipo };
    if (ore == null) return { esito: fallito ? "shunt" : "aspira", fascia: null };
    if (ore < 4 && !gas) return { esito: "presto" };
    const fascia = ore <= 24 ? 24 : ore <= 36 ? 36 : ore <= 48 ? 48 : 49;
    return { esito: fallito || fascia === 49 ? "shunt" : "aspira", fascia };
}

function pianoFrattura({ tipica, uretra }) {
    return { esito: tipica ? "esplora" : "eco", uretra: !!uretra };
}

//rischio cardiovascolare: basso, intermedio, alto (Princeton)
function pianoErezione({ rischio, nitrati, fallito, iniezioni }) {
    if (rischio === "alto") return { esito: "cardiologo" };
    if (rischio === "intermedio") return { esito: "sforzo" };
    if (iniezioni) return { esito: "protesi" };
    if (nitrati) return { esito: "senza-compresse" };
    return { esito: fallito ? "fallito" : "compresse" };
}

const NMOL = { ngml: 3.467, nmol: 1, ngdl: 0.03467 };
//t in nmol/l. controindicazioni: elenco di chiavi. ripetuto: due prelievi al mattino
function pianoTestosterone({ sintomi, t, ripetuto, lh, prolattina, figli, controindicazioni = [], libero }) {
    if (t == null) return { esito: "misura" };
    const centrale = prolattina || (t < 5.2 && lh === "basso");
    if (centrale) return { esito: "ipofisi" };
    if (!sintomi) return { esito: "asintomatico" };
    if (t >= 12 && !(libero != null && libero < 225)) return { esito: "normale" };
    if (!ripetuto) return { esito: "ripeti" };
    const origine = lh === "alto" ? "primario" : lh ? "secondario" : null;
    if (figli) return { esito: "figli", origine };
    if (controindicazioni.length) return { esito: "controindicato", origine };
    if (!lh) return { esito: "lh" };
    return { esito: t < 8 || (libero != null && libero < 225) ? "tratta" : "confine", origine };
}

//conc in milioni/ml, motilità totale e forme normali in %. asse: asse maggiore del testicolo in cm
function valutaFertilita({ volume, conc, motili, forme, fsh, asse, deferente, varicocele, testosterone }) {
    const difetti = [volume != null && volume < 1.4 && "volume", conc != null && conc < 16 && "conc", motili != null && motili < 42 && "motili", forme != null && forme < 4 && "forme"].filter(Boolean);
    const esami = [];
    if (conc != null && conc < 10) esami.push("cariotipo");
    if (conc != null && conc < 5) esami.push(conc < 1 ? "y-obbligo" : "y");
    if (deferente) esami.push("cftr");
    if (conc != null && conc > 0 && conc < 4) esami.push("congela");
    const quadro = testosterone ? "testosterone" : conc == null && !difetti.length ? "manca" : conc === 0 ? (deferente || (fsh != null && fsh <= 7.6 && asse != null && asse > 4.6) ? "ostruttiva" : fsh != null && fsh > 7.6 ? "non-ostruttiva" : "azoospermia") : conc != null && conc < 5 ? "grave" : difetti.length ? "alterato" : "normale";
    return { quadro, difetti, esami, operaVaricocele: !!varicocele && !!difetti.length && conc !== 0 };
}

//mesi: dall'inizio. stabile: mesi senza cambiamenti
function pianoCurvatura({ congenita, mesi, stabile, gradi, impedisce, nonErige, complessa }) {
    if (congenita) return { esito: impedisce ? "congenita-opera" : "congenita-lascia" };
    if (mesi == null || stabile == null) return { esito: "manca" };
    if (!(stabile >= 6 || (stabile >= 3 && mesi >= 12))) return { esito: "attiva" };
    if (nonErige) return { esito: "protesi" };
    if (!impedisce) return { esito: "lascia" };
    if (gradi == null && !complessa) return { esito: "misura" };
    return { esito: complessa || gradi > 60 ? "innesto" : "plicatura", collagenasi: !complessa && gradi >= 30 && gradi <= 90 };
}

/* ---------- 2. Fonti ---------- */

const PMC = "https://pmc.ncbi.nlm.nih.gov/articles/";
const FONTI_ANDROLOGIA = [
    ["lue", "Avoiding complications: surgery for ischemic priapism. Transl Androl Urol 2017.", PMC + "PMC5583045/", "passaggi"],
    ["refrattario", "Management of refractory ischemic priapism: current perspectives. Res Rep Urol 2017. Riporta EAU: emogas, fenilefrina, protesi.", PMC + "PMC5587151/", "passaggi"],
    ["gas", "Treatment of Refractory Idiopathic Ischemic Priapism. Cureus 2024. Valori di riferimento dell'emogas.", PMC + "PMC11272148/", "passaggi"],
    ["trauma", "Urotrauma: AUA Guideline. J Urol 2014. Frattura del pene.", PMC + "PMC4104146/", "passaggi"],
    ["de", "Guideline of guidelines: a scoping review on comparison of major clinical guidelines for erectile dysfunction. Transl Androl Urol 2026. Riporta EAU 2025 e Princeton IV.", PMC + "PMC13458603/", "passaggi"],
    ["pde5", "The devil is in the details: an analysis of the subtleties between phosphodiesterase inhibitors for erectile dysfunction. Transl Androl Urol 2016.", PMC + "PMC4837309/", "passaggi"],
    ["nitrati", "Phosphodiesterase type 5 inhibitors as a treatment for erectile dysfunction: current information and new horizons. Arab J Urol. Pasti e intervallo dai nitrati.", PMC + "PMC4443003/", "passaggi"],
    ["avanafil", "Phosphodiesterase-5 (PDE5) Inhibitors In the Management of Erectile Dysfunction. Avanafil: 12 ore prima dei nitrati.", PMC + "PMC3776492/", false],
    ["bssm", "The British Society for Sexual Medicine Guidelines on Male Adult Testosterone Deficiency. World J Mens Health 2023.", PMC + "PMC10307648/", "passaggi"],
    ["fertile", "Contemporary Diagnostic Work-Up for Male Infertility. World J Mens Health. Riporta EAU e AUA.", PMC + "PMC11937355/", "passaggi"],
    ["oms", "Boeri L et al. The impact of different WHO reference criteria for semen analysis. Andrology 2022;10:1134. Valori OMS 2021.", PMC + "PMC9541878/", "passaggi"],
    ["cura", "Clinical Recommendations for the Management of Male Infertility (KSSMA). World J Mens Health. Riporta EAU 2025 e AUA 2024.", PMC + "PMC13646322/", "passaggi"],
    ["varico", "Çayan S et al. Global Andrology Forum guidelines on infertile men with varicocele. World J Mens Health 2026;44:64.", PMC + "PMC12798359/", "passaggi"],
    ["azoo", "Hamoda T et al. Global Andrology Forum guidelines on non-obstructive azoospermia. World J Mens Health 2026;44:90.", PMC + "PMC12798425/", "passaggi"],
    ["peyronie", "Comparing and Contrasting Peyronie's Disease Guidelines: Points of Consensus and Deviation. J Sex Med. Confronta AUA, CUA, EAU e ISSM.", PMC + "PMC8519165/", "passaggi"],
    ["ped", "EAU Guidelines on Paediatric Urology 2026, p. 38–39. Curvatura congenita.", "https://uroweb.org/guidelines/paediatric-urology", "passaggi"]
];

if (typeof module !== "undefined") module.exports = { classificaGas, pianoPriapismo, pianoFrattura, pianoErezione, NMOL, pianoTestosterone, valutaFertilita, pianoCurvatura, FONTI_ANDROLOGIA };

/* ---------- 3. Interfaccia ---------- */

if (typeof document !== "undefined") {
    const $ = id => document.getElementById(id), rif = creaRif(FONTI_ANDROLOGIA), s = id => $(id).checked;
    const scelto = nome => (document.querySelector(`input[name=${nome}]:checked`) || {}).value;
    const it = (x, d = 1) => String(Math.round(x * 10 ** d) / 10 ** d).replace(".", ",");
    $("fonti").innerHTML = elencoFonti(FONTI_ANDROLOGIA);
    riempiRif(rif);

    function campo(id, min, max) {
        const x = numero($(id).value), male = x != null && !(x >= min && x <= max);
        $(id + "-stato").textContent = male ? "da controllare" : "";
        return male ? null : x;
    }
    const tabella = (testa, righe) => `<div class="tavola"><table><thead><tr>${testa.map(t => `<th>${t}</th>`).join("")}</tr></thead><tbody>${righe.map(x => `<tr>${x.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
    //Ogni problema restituisce: [colore, titolo, testo, sezioni, passi del percorso, avvisi]
    const PROBLEMI = {
        priapismo() {
            const ore = campo("ore", 0, 1000), rigido = scelto("rigido") === "si", gas = classificaGas({ ph: campo("ph", 6.3, 7.8), po2: campo("po2", 1, 300), pco2: campo("pco2", 5, 250) });
            const r = pianoPriapismo({ ore, rigido, gas, trauma: s("trauma"), fallito: s("fallito") });
            const passi = [["Durata", ore == null ? "Da inserire" : it(ore) + " ore", ore == null], ["Rigido e dolente", rigido ? "Sì" : "No"], ["Emogas dal corpo cavernoso", gas ? { ischemico: "Ischemico", arterioso: "Arterioso", dubbio: "Intermedio" }[gas] : "Non fatto", !gas]];
            const falce = s("falce") && `<b>Anemia falciforme</b>: chiama l'ematologo, ma non rimandare aspirazione e fenilefrina.${rif("lue")}`;
            const FENILE = ["Fenilefrina nel corpo cavernoso", [
                `<b>Diluizione</b>: 10 mg in 50 ml di fisiologica fanno 200 µg/ml. <b>Leggi la fiala</b>: ne esistono di già diluite.`,
                `<b>Dose</b>: 200 µg (1 ml) ogni 3–5 minuti, <b>fino a 1 mg in un'ora</b>.${rif("refrattario")} Altri usano 250–500 µg per volta, fino a 30 minuti.${rif("lue")}`,
                `<b>Pressione, frequenza ed ECG sotto controllo</b> durante e dopo.${rif("lue")} Dosi più basse, e anestesista vicino, se è cardiopatico o iperteso grave.`,
                "<b>Aspetta tra una dose e l'altra</b>, comprimendo il punto. Riaspira se torna rigido."]];
            const TARDI = { 24: "", 36: " Oltre 24 ore il rischio di perdere l'erezione è già alto.", 48: " Oltre 36 ore il recupero dell'erezione è poco probabile: dillo al paziente prima di cominciare.", 49: " Oltre 48 ore aspirazione e farmaco di solito non bastano." }[r.fascia] || "";
            const avvisi = [falce, gas === "arterioso" && rigido && "<b>Emogas ed esame non concordano</b>: un pene rigido e dolente con sangue arterioso è insolito. Ricontrolla il prelievo e fai un ecocolordoppler."];
            const DOPO = ["Dopo", [`<b>Pene ancora gonfio ma non dolente?</b> Può essere iperemia dopo l'ischemia: ripeti emogas o ecocolordoppler prima di un altro intervento.${rif("lue")}`, "<b>Cerca la causa</b>: iniezioni intracavernose, trazodone, antipsicotici, cocaina, malattie del sangue. Emocromo in tutti.", "<b>Consenso scritto</b> sul rischio di disfunzione erettile, con l'ora d'inizio in cartella."]];
            if (r.esito === "presto") return ["viola", "Meno di 4 ore: non è ancora priapismo", "Ma non mandarlo a casa. Se arriva a 4 ore, si interviene.", [["Intanto", ["<b>Tienilo in osservazione</b> e segna l'ora d'inizio.", "Analgesia, minzione, camminata, freddo locale: si possono provare, senza perdere tempo.", "<b>Prepara</b> ago da 19–21G, siringhe, siringa da emogas e fenilefrina."]], FENILE], passi, avvisi];
            if (r.esito === "aspira") return ["rosso", "Priapismo ischemico: aspira adesso", "È una sindrome compartimentale: ogni ora conta." + TARDI, [["Cosa fare subito", [
                `<b>Blocco anestetico del pene</b>, poi ago da 21G o più grande di lato, nel corpo cavernoso.${rif("lue")} Basta un lato: i due corpi comunicano.`,
                `<b>Emogas sul primo sangue</b>: ischemico se pH sotto 7,25, pO₂ sotto 30 e pCO₂ sopra 60.${rif("refrattario", "gas")}`,
                `<b>Aspira il sangue scuro</b> finché diventa rosso, con o senza lavaggio. Da sola funziona in circa 1 caso su 3.${rif("refrattario")}`,
                "<b>Poi fenilefrina</b>, senza aspettare di vedere se torna.",
                `<b>Non perdere tempo con farmaci per bocca.</b>${rif("lue")}`]], FENILE, ["Se non passa", ["<b>Dopo un'ora di tentativi</b> prepara lo shunt distale. Segna nel modulo «già provato».", "<b>Avvisa subito sala e anestesista</b>, non all'ultimo."]], DOPO], passi, avvisi];
            if (r.esito === "shunt") return ["rosso", "Shunt distale", "Aspirazione e fenilefrina non bastano." + TARDI, [["Cosa fare", [
                r.fascia === 49 && !s("fallito") ? `<b>Un tentativo rapido</b> di aspirazione è ragionevole, ma non deve ritardare la sala.${rif("lue")}` : null,
                `<b>Shunt distale</b> (Winter, Ebbehoj, T-shunt, Al-Ghorab). Oltre 48 ore: T-shunt con tunnellizzazione dei corpi.${rif("lue")}`,
                `<b>Shunt prossimale</b>: mancano prove che aggiunga qualcosa.${rif("lue")}`,
                `<b>Protesi precoce</b>: parlane se dura da oltre 36–48 ore o se lo shunt fallisce. È più facile che impiantarla dopo, nel tessuto fibrotico.${rif("refrattario")} Chiama un centro che le fa.`,
                "<b>Niente fasciature strette</b> dopo lo shunt: lo richiudono."].filter(Boolean)], DOPO], passi, avvisi];
            if (r.esito === "arterioso" || r.esito === "forse-arterioso") return ["blu", r.esito === "arterioso" ? "Priapismo non ischemico" : "Forse non ischemico: conferma con l'emogas", "Non è un'emergenza: il tessuto è ossigenato.", [["Cosa fare", [
                r.esito === "arterioso" ? `<b>Ecocolordoppler</b> di pene e perineo per cercare la fistola.${rif("refrattario")}` : `<b>Emogas dal corpo cavernoso o ecocolordoppler</b> adesso. Finché non hai la risposta, non mandarlo via.${rif("refrattario")}`,
                "<b>Osservazione</b>: spesso passa da solo. Ghiaccio e compressione del perineo.", "<b>Se persiste e dà fastidio</b>: embolizzazione selettiva, dal radiologo interventista.", "<b>Niente fenilefrina</b>: non serve e passa in circolo."]]], passi, avvisi];
            return ["viola", "Non è chiaro: emogas o ecocolordoppler subito", "Finché resta il dubbio, trattalo come ischemico.", [["Cosa fare", [`<b>Emogas dal corpo cavernoso</b>, il test più affidabile. Ecocolordoppler: flusso assente nell'ischemico, normale o alto nell'altro.${rif("refrattario")}`, "<b>Se non puoi farli subito</b> e il pene è rigido o fa male: aspira."]], FENILE], passi, avvisi];
        },
        frattura() {
            const tipica = scelto("tipica") === "si", r = pianoFrattura({ tipica, uretra: s("uretra") });
            const passi = [["Storia ed esame", tipica ? "Tipici" : "Dubbi"], ["Segni di lesione uretrale", r.uretra ? "Presenti" : "Non segnati"]];
            const URETRA = r.uretra ? `<b>Studia l'uretra</b>: uretroscopia in sala o uretrografia. Non mettere il catetere alla cieca.${rif("trauma")}` : `<b>Cerca i segni di lesione dell'uretra</b>, presente nel 10–22% dei casi: sangue al meato, ematuria, non riesce a urinare.${rif("trauma")}`;
            const SALA = ["In sala", ["<b>Incisione</b> sub-coronale con scollamento, oppure sopra la lesione se è chiara.", "<b>Evacua l'ematoma, trova la rottura, suturala</b> con filo riassorbibile. Controlla anche il corpo spongioso e l'altro corpo cavernoso.", "<b>Ripara l'uretra</b> nella stessa seduta, su catetere.", "<b>Dopo</b>: antibiotico, niente rapporti per circa 6 settimane, controllo di erezione e curvatura."]];
            if (r.esito === "esplora") return ["rosso", "Esplora e ripara, senza aspettare l'imaging", "Schiocco, perdita immediata dell'erezione ed ematoma bastano per la diagnosi.", [["Cosa fare subito", [`<b>Esplorazione e sutura appena possibile</b>: meno disfunzione erettile e meno curvatura.${rif("trauma")}`, URETRA, "<b>Consenso</b>: disfunzione erettile, curvatura, noduli, lesione dell'uretra.", "<b>Chiama</b> sala e anestesista."]], SALA], passi, []];
            return ["viola", "Ecografia, e nel dubbio esplora", "Può essere anche la rottura di una vena dorsale: l'erezione di solito si perde più lentamente.", [["Cosa fare", [`<b>Ecografia</b>, o risonanza se c'è subito.${rif("trauma")}`, `<b>Se resta il dubbio, esplora</b>: un'esplorazione negativa pesa meno di una frattura non vista.${rif("trauma")}`, URETRA]], SALA], passi, []];
        },
        erezione() {
            const rischio = scelto("cuore"), nitrati = s("nitrati"), r = pianoErezione({ rischio, nitrati, fallito: s("de-fallito"), iniezioni: s("de-iniezioni") });
            const passi = [["Rischio cardiovascolare", { basso: "Basso", intermedio: "Intermedio", alto: "Alto" }[rischio]], ["Nitrati", nitrati ? "Sì: niente compresse" : "No"], ["Tentativi già fatti", s("de-iniezioni") ? "Compresse e iniezioni" : s("de-fallito") ? "Compresse" : "Nessuno"]];
            const avvisi = [nitrati && `<b>Nitrati e inibitori della PDE5 insieme mai</b>: ipotensione grave.${rif("de")} Vale anche per i nitrati al bisogno, per le droghe «popper» e per il riociguat.`];
            const ESAMI = ["Da fare in tutti", [`<b>Glicemia o emoglobina glicata, colesterolo, testosterone al mattino.</b>${rif("de")}`, `<b>Il cuore</b>: la disfunzione erettile può precedere l'infarto di 2–5 anni. Pressione, fumo, familiarità.${rif("de")}`, "<b>Farmaci</b>: antidepressivi, beta-bloccanti, tiazidici, antiandrogeni. Chiedi anche di ansia, coppia e curvatura.", `<b>Stile di vita</b>: peso, movimento, fumo e alcol migliorano l'erezione.${rif("de")}`]];
            const FARMACI = ["Le compresse", tabella(["Farmaco", "Dose al bisogno", "Quando", "Durata", "Nitrati solo dopo"], [["Sildenafil", "50–100 mg", "1 ora prima, lontano da pasti grassi", "4 ore", "24 ore"], ["Tadalafil", "10–20 mg, o 5 mg ogni giorno", "da 1 a 12 ore prima", "36 ore", "48 ore"], ["Vardenafil", "10–20 mg", "1 ora prima, lontano da pasti grassi", "4 ore", "24 ore"], ["Avanafil", "50–200 mg", "30 minuti prima", "6 ore", "12 ore"]]) + `<p class="aiuto">${rif("pde5", "nitrati", "avanafil")} Parti basso con alfa-litici, età avanzata, malattie di fegato o reni. Con l'alfa-litico la terapia deve essere già stabile. Vardenafil da evitare con QT lungo.</p>`];
            const ALTRE = [`<b>Dispositivo a vuoto</b> o <b>iniezione di alprostadil</b> nel corpo cavernoso: per l'EAU sono valide anche come prima linea.${rif("de")}`, "<b>Alprostadil</b>: prima dose in ambulatorio, partendo basso. <b>Erezione oltre 4 ore: pronto soccorso.</b>", `<b>Onde d'urto</b>: raccomandazione debole. Plasma ricco di piastrine e staminali: solo negli studi.${rif("de")}`];
            if (r.esito === "cardiologo") return ["rosso", "Prima il cardiologo", "Rischio cardiaco alto: niente attività sessuale né terapia finché non è stabile.", [["Chi è ad alto rischio", ["Angina instabile o non controllata, infarto recente, scompenso grave, aritmie pericolose, ipertensione non controllata, stenosi valvolare grave.", `<b>Invia al cardiologo</b>, poi rivaluta.${rif("de")}`]], ESAMI], passi, avvisi];
            if (r.esito === "sforzo") return ["viola", "Prima un test da sforzo", "Il rischio intermedio va riclassificato: diventa basso o alto.", [["Cosa fare", [`<b>Test da sforzo o parere cardiologico</b>.${rif("de")} In pratica: sale due piani di scale senza sintomi?`, "<b>Se risulta basso</b>, torna qui e scegli «basso»."]], ESAMI], passi, avvisi];
            if (r.esito === "protesi") return ["viola", "Parla di protesi", "Compresse e iniezioni non bastano o non sono accettate.", [["Cosa fare", [`<b>Protesi peniena</b>: soddisfazione alta, ma è irreversibile.${rif("de")}`, "<b>Prima controlla</b> testosterone, uso corretto dei farmaci, vuoto associato alle compresse.", "<b>Consenso</b>: infezione, guasto, erosione, perdita definitiva dell'erezione naturale. Diabete controllato prima."]], ESAMI], passi, avvisi];
            if (r.esito === "senza-compresse") return ["viola", "Niente compresse: vuoto o iniezioni", "Con i nitrati gli inibitori della PDE5 sono controindicati.", [["Cosa fare", [...ALTRE, "<b>Chiedi al cardiologo</b> se il nitrato è ancora necessario. Non sospenderlo da solo."]], ESAMI], passi, avvisi];
            if (r.esito === "fallito") return ["viola", "Prima controlla come le ha prese", `Molti fallimenti dipendono dall'uso sbagliato: tra il 56 e l'81% negli studi.${rif("de")}`, [["Cosa fare", [`<b>Almeno 4 tentativi</b> a dose piena, al momento giusto e con stimolo sessuale.${rif("de")}`, "<b>Stomaco vuoto</b> per sildenafil e vardenafil. Poi prova un'altra molecola, o tadalafil ogni giorno.", `<b>Testosterone basso</b>: correggerlo può far funzionare le compresse.${rif("bssm")}`, ...ALTRE]], FARMACI, ESAMI], passi, avvisi];
            return ["blu", "Inibitore della PDE5", "Prima scelta, insieme allo stile di vita. Scegli secondo durata e abitudini.", [FARMACI, ["Cosa dire al paziente", ["<b>Serve lo stimolo sessuale</b>: la compressa da sola non dà erezione.", `<b>Provala almeno 4 volte</b> prima di dire che non funziona.${rif("de")}`, "<b>Mai con i nitrati.</b> Dolore al petto dopo averla presa: 112, e dillo ai soccorritori."]], ESAMI, ["Alternative", ALTRE]], passi, avvisi];
        },
        testosterone() {
            const unita = $("unita").value, limiti = { ngml: [0.05, 20], nmol: [0.2, 70], ngdl: [5, 2000] }[unita], grezzo = campo("tt", ...limiti), t = grezzo == null ? null : grezzo * NMOL[unita];
            const ht = campo("ht", 15, 70), psa = campo("psa", 0, 5000), lh = scelto("lh") === "boh" ? null : scelto("lh"), sintomi = s("t-sintomi");
            const contro = [ht > 54 && "ematocrito sopra 54%", psa > 4 && "PSA sopra 4 da valutare", s("c-prostata") && "tumore della prostata attivo o avanzato, o nodulo sospetto", s("c-mammella") && "tumore della mammella", s("c-cuore") && "scompenso cardiaco grave (NYHA IV)", s("c-apnee") && "apnee del sonno gravi non trattate", s("c-luts") && "sintomi urinari gravi (IPSS oltre 19)"].filter(Boolean);
            const r = pianoTestosterone({ sintomi, t, ripetuto: s("ripetuto"), lh, prolattina: s("prolattina"), figli: s("figli"), controindicazioni: contro, libero: campo("libero", 5, 2000) });
            const passi = [["Sintomi", sintomi ? "Presenti" : "Non segnati", !sintomi], ["Testosterone totale", t == null ? "Da inserire" : `${it(t)} nmol/l, cioè ${it(t / NMOL.ngml, 2)} ng/ml`, t == null], ["Due prelievi", s("ripetuto") ? "Sì" : "No", !s("ripetuto")], ["LH", { alto: "Alto: il difetto è nel testicolo", normale: "Normale: difetto centrale o funzionale", basso: "Basso: difetto centrale" }[lh] || "Da dosare", !lh]];
            const PRELIEVO = `<b>Due prelievi in giorni diversi, tra le 8 e le 11</b>, a digiuno.${rif("bssm")} Non durante una malattia acuta: scende da solo.`;
            const ORIGINE = r.origine === "primario" ? "<b>LH alto</b>: il testicolo non risponde. Se è giovane con testicoli piccoli, fai il cariotipo (Klinefelter)." : "<b>LH normale o basso</b>: dosa la prolattina e cerca obesità, diabete, oppioidi, cortisone, anabolizzanti.";
            const CONTROLLI = ["Se cominci", ["<b>Gel ogni giorno</b> o <b>testosterone undecanoato im</b> a lunga durata. Il gel può passare ad altri per contatto: attento a donne e bambini.", `<b>Prima</b>: PSA, esplorazione rettale, ematocrito.`, `<b>Controlli a 3, 6 e 12 mesi</b>, poi ogni anno: testosterone (obiettivo 15–30 nmol/l), ematocrito, PSA.${rif("bssm")}`, `<b>Riduci o sospendi</b> se l'ematocrito supera 54%. <b>Studia la prostata</b> se il PSA sale di oltre 1,4 in un anno.${rif("bssm")}`, `<b>Blocca la produzione di spermatozoi</b>: dillo sempre. Dopo la sospensione possono servire 12 mesi.${rif("bssm")}`]];
            if (r.esito === "misura") return ["", "Inserisci il testosterone totale", "Si dosa solo se ci sono sintomi: calo del desiderio, meno erezioni mattutine, stanchezza, disfunzione erettile.", [["Il prelievo", [PRELIEVO, "<b>Nella stessa occasione</b>: LH, FSH, SHBG, prolattina, ematocrito, PSA."]]], passi, []];
            if (r.esito === "ipofisi") return ["rosso", "Chiama l'endocrinologo: escludi un problema dell'ipofisi", "Testosterone molto basso con LH basso, o prolattina alta.", [["Cosa fare", [`<b>Risonanza dell'ipofisi</b> e invio all'endocrinologo.${rif("bssm")}`, "<b>Chiedi di mal di testa e campo visivo</b>. Se la vista cala o il mal di testa è improvviso, pronto soccorso.", "<b>Controlla anche</b> cortisolo e tiroide. Non cominciare il testosterone prima.", "<b>Prolattina alta</b>: ripetila, e guarda i farmaci (antipsicotici, metoclopramide)."]]], passi, []];
            if (r.esito === "asintomatico") return ["blu", "Senza sintomi non si tratta", "Un numero basso da solo non è una malattia da curare.", [["Cosa fare", ["<b>Chiedi in modo diretto</b> di desiderio, erezioni mattutine, energia e fratture.", "<b>Cerca le cause</b>: peso, diabete, sonno, farmaci."]]], passi, []];
            if (r.esito === "normale") return ["blu", "Il testosterone non spiega i sintomi", `Da 12 nmol/l in su (circa 3,5 ng/ml) non serve terapia.${rif("bssm")}`, [["Cosa fare", ["<b>Cerca altro</b>: depressione, sonno, farmaci, tiroide, coppia.", `<b>Se è vicino al limite</b> e c'è obesità, diabete o età avanzata: calcola il testosterone libero con SHBG e albumina. È basso sotto 225 pmol/l (65 pg/ml).${rif("bssm")}`]]], passi, []];
            if (r.esito === "ripeti") return ["viola", "Basso: ripeti il prelievo", "Un solo valore non basta per la diagnosi.", [["Il secondo prelievo", [PRELIEVO, "<b>Aggiungi LH, FSH, SHBG e prolattina</b>."]]], passi, []];
            if (r.esito === "figli") return ["rosso", "Vuole figli: niente testosterone", "Il testosterone blocca gli spermatozoi, fino all'azoospermia.", [["Cosa fare", [`<b>Mai testosterone</b> se vuole figli, adesso o tra poco.${rif("bssm", "cura")}`, ORIGINE, `<b>Difetto centrale</b>: gonadotropine (hCG, con o senza FSH), con l'endocrinologo.${rif("cura")}`, "<b>Spermiogramma</b> adesso: vedi «Infertilità»."]]], passi, []];
            if (r.esito === "controindicato") return ["rosso", "Prima risolvi le controindicazioni", `Trovate: ${contro.join("; ")}.`, [["Cosa fare", ["<b>PSA o prostata sospetta</b>: prima lo studio per tumore.", "<b>Ematocrito alto</b>: cerca fumo, apnee, disidratazione.", `<b>Apnee e sintomi urinari gravi</b>: trattali, poi rivaluta. Possono non essere un divieto assoluto.${rif("bssm")}`, "<b>Tumore della prostata già trattato</b>: decisione da centro esperto."]]], passi, []];
            if (r.esito === "lh") return ["viola", "Manca l'LH", "Il testosterone è basso. Prima di trattare, serve sapere dove sta il difetto.", [["Cosa fare", ["<b>LH e FSH</b>, più prolattina se non sono alti."]]], passi, []];
            if (r.esito === "confine") return ["viola", "Zona di confine: valuta una prova", `Tra 8 e 12 nmol/l il beneficio è meno sicuro.`, [["Cosa fare", [`<b>Testosterone libero</b>: sotto 225 pmol/l (65 pg/ml) sostiene la terapia.${rif("bssm")}`, "<b>Se è obeso</b>, il calo di peso fa salire il testosterone da solo.", `<b>Prova di 6 mesi</b>, e continua solo se i sintomi migliorano.${rif("bssm")}`, ORIGINE]], CONTROLLI], passi, []];
            return ["viola", "Terapia indicata", "Sintomi e valori bassi confermati, senza controindicazioni segnate.", [["Cosa fare", [ORIGINE, `<b>Rivaluta a 6 mesi</b>: se i sintomi non cambiano, la causa era un'altra.${rif("bssm")}`]], CONTROLLI], passi, []];
        },
        fertilita() {
            const d = { volume: campo("volume", 0, 20), conc: campo("conc", 0, 1000), motili: campo("motili", 0, 100), forme: campo("forme", 0, 100), fsh: campo("fsh", 0, 200), asse: campo("asse", 0.5, 8), deferente: s("deferente"), varicocele: s("varicocele"), testosterone: s("prende-t") };
            const r = valutaFertilita(d), nomi = { volume: "volume", conc: "concentrazione", motili: "motilità", forme: "forma" };
            const passi = [["Spermiogramma", r.quadro === "manca" ? "Da inserire" : r.difetti.length ? "Sotto i limiti: " + r.difetti.map(x => nomi[x]).join(", ") : "Nei limiti, per i valori inseriti", r.quadro === "manca"], ["FSH", d.fsh == null ? "Da inserire" : it(d.fsh) + " UI/l", d.fsh == null], ["Varicocele palpabile", d.varicocele ? "Sì" : "Non segnato"]];
            const VOCI = { cariotipo: `<b>Cariotipo</b>: sotto 10 milioni/ml per l'EAU, sotto 5 per l'AUA.${rif("fertile")}`, y: `<b>Microdelezioni del cromosoma Y</b>: indicate sotto 5 milioni/ml.${rif("fertile")}`, "y-obbligo": `<b>Microdelezioni del cromosoma Y</b>: obbligatorie sotto 1 milione/ml.${rif("fertile")}`, cftr: `<b>Gene CFTR</b>, anche alla partner prima di una fecondazione assistita, ed <b>ecografia renale</b>: può mancare un rene.${rif("fertile")}`, congela: `<b>Congela il seme</b>: sotto 4 milioni/ml può peggiorare.${rif("fertile")}` };
            const ESAMI = ["Esami", [`<b>Ripeti lo spermiogramma</b> se è alterato, dopo 2–7 giorni di astinenza.`, `<b>Testosterone al mattino, FSH e LH.</b>${rif("fertile")}`, "<b>Ecografia scrotale</b>: cerca anche un tumore, più frequente negli uomini infertili.", ...r.esami.map(x => VOCI[x])]];
            const VARICO = d.varicocele && ["Varicocele", [r.operaVaricocele ? `<b>Proponi la correzione</b>: è palpabile e il seme è alterato. Ha senso se la partner può concepire e c'è tempo.${rif("varico", "cura")}` : d.conc === 0 ? `<b>Con l'azoospermia non operarlo di routine</b>: solo in casi scelti.${rif("varico")}` : `<b>Se il seme è normale</b> non c'è indicazione per la fertilità, salvo DNA degli spermatozoi molto frammentato.${rif("varico")}`, `<b>Tecnica</b>: la microchirurgica dà il miglioramento più affidabile. Spermiogramma dopo 3 mesi, poi a 6.${rif("varico", "cura")}`, `<b>Visto solo all'ecografia</b>: non si opera.${rif("cura")}`]];
            const COPPIA = ["La coppia", [`<b>La partner va studiata insieme</b>: l'età di lei decide quanto tempo c'è.${rif("cura")}`, `<b>Mai testosterone</b>: blocca gli spermatozoi.${rif("cura")}`, "<b>Togli</b> fumo, anabolizzanti, calore. Rivedi i farmaci."]];
            const avvisi = [d.volume != null && d.volume < 1.4 && `<b>Volume sotto 1,4 ml</b>: chiedi se ha perso parte del campione. Poi pensa a ostruzione dei dotti eiaculatori, deferenti assenti o eiaculazione retrograda (cerca gli spermatozoi nelle urine).${rif("azoo")}`, d.varicocele && s("varico-destro") && "<b>Varicocele solo destro o comparso all'improvviso</b>: ecografia dell'addome, per escludere una massa."];
            const S = (...x) => [...x, VARICO, COPPIA].filter(Boolean);
            const Q = {
                manca: ["", "Inserisci lo spermiogramma", `Si studia dopo 12 mesi di tentativi, o 6 se la partner ha più di 35 anni.`, [ESAMI, COPPIA]],
                testosterone: ["rosso", "Sospendi testosterone o anabolizzanti", "Sono una causa frequente e reversibile di azoospermia. Prima di altri esami, si toglie questa.", S(["Cosa fare", [`<b>Con l'endocrinologo</b>: sospensione guidata, a volte con hCG.${rif("cura")}`, `<b>Il recupero può richiedere 12 mesi.</b>${rif("bssm")}`, "<b>Spermiogramma ogni 3 mesi.</b>"]], ESAMI)],
                ostruttiva: ["viola", "Azoospermia, probabilmente ostruttiva", "La produzione sembra conservata: gli spermatozoi non riescono a uscire.", S(["Cosa fare", ["<b>Conferma</b> con un secondo campione centrifugato.", `<b>Due strade</b>: ricostruzione microchirurgica, oppure prelievo degli spermatozoi e ICSI. Decide soprattutto l'età di lei.${rif("cura")}`, "<b>Chiedi</b> di vasectomia, ernia inguinale operata, epididimiti."]], ESAMI)],
                "non-ostruttiva": ["viola", "Azoospermia, probabilmente non ostruttiva", "FSH alto: il testicolo produce poco o niente.", S(["Cosa fare", ["<b>Conferma</b> con un secondo campione centrifugato.", `<b>Prima la genetica</b>: con delezione completa AZFa o AZFb il prelievo è inutile.`, `<b>Micro-TESE</b> in un centro esperto, con congelamento.${rif("cura")}`, `<b>Se FSH e LH sono bassi</b>, è un difetto centrale e si cura con gonadotropine.${rif("cura")}`]], ESAMI)],
                azoospermia: ["viola", "Azoospermia: trova il tipo", "Servono FSH e dimensioni dei testicoli.", S(["Come distinguerle", [`<b>FSH fino a 7,6 e asse del testicolo oltre 4,6 cm</b>: ostruttiva in 96 casi su 100.${rif("azoo")}`, "<b>FSH alto e testicoli piccoli</b>: non ostruttiva.", `<b>Un testicolo normale non basta</b>: anche un blocco della maturazione può averlo.${rif("azoo")}`, "<b>FSH e LH molto bassi</b>: difetto centrale, endocrinologo."]], ESAMI)],
                grave: ["viola", "Pochissimi spermatozoi", `${d.conc != null ? it(d.conc) : ""} milioni/ml: serve la genetica.`, S(ESAMI)],
                alterato: ["viola", "Spermiogramma alterato", "Sotto i limiti: " + r.difetti.map(x => nomi[x]).join(", ") + ". Non vuol dire sterile: va ripetuto e interpretato con la coppia.", S(ESAMI)],
                normale: ["blu", "Spermiogramma nei limiti", "Non esclude un fattore maschile.", S(["Cosa fare", ["<b>Visita comunque</b>, e controlla che i rapporti siano nei giorni fertili.", "<b>Se tutto è normale anche in lei</b>: centro di procreazione assistita."]])]
            }[r.quadro];
            return [...Q, passi, avvisi];
        },
        curvatura() {
            const d = { congenita: scelto("origine") === "nascita", mesi: campo("mesi", 0, 600), stabile: campo("stabile", 0, 600), gradi: campo("gradi", 0, 180), impedisce: s("impedisce"), nonErige: s("non-erige"), complessa: s("complessa") }, r = pianoCurvatura(d);
            $("solo-acquisita").hidden = d.congenita;
            const passi = d.congenita ? [["Origine", "Dalla nascita"], ["Rapporti", d.impedisce ? "Impediti" : "Possibili"]] : [["Fase", d.mesi == null || d.stabile == null ? "Da inserire" : r.esito === "attiva" ? "Attiva" : "Stabile", d.mesi == null || d.stabile == null], ["Rapporti", d.impedisce ? "Impediti o dolorosi" : "Possibili"], ["Erezione", d.nonErige ? "Insufficiente anche con farmaci" : "Sufficiente"], ["Curvatura", d.gradi == null ? "Da misurare in erezione" : it(d.gradi) + "°", d.gradi == null]];
            const avvisi = [!d.congenita && d.stabile != null && d.mesi != null && d.stabile > d.mesi && "<b>I mesi di stabilità superano la durata</b>: ricontrolla i numeri."];
            const NON = `<b>Non usare terapie per bocca</b> per la placca: mancano prove, vitamina E compresa.${rif("peyronie")}`;
            const CONSENSO = "<b>Consenso</b>: accorciamento, curvatura residua, perdita di sensibilità, disfunzione erettile.";
            const PRIMA = `<b>Misura in erezione</b> (foto o erezione indotta), con ecocolordoppler se c'è dubbio sull'erezione.`;
            if (r.esito === "congenita-opera") return ["viola", "Correzione chirurgica", "Curvatura dalla nascita che impedisce la funzione.", [["Cosa fare", [`<b>Accorciamento del lato convesso</b>: Nesbit o plicatura. Riesce nel 90–100% dei casi.${rif("ped")}`, `<b>Foto in erezione prima</b>, ed erezione artificiale all'inizio e alla fine dell'intervento.${rif("ped")}`, "<b>Escludi un'ipospadia.</b>", CONSENSO]]], passi, []];
            if (r.esito === "congenita-lascia") return ["blu", "Non serve operare", `Si opera solo se crea un problema funzionale.${rif("ped")}`, [["Cosa fare", ["<b>Rassicura</b>: non peggiora con il tempo.", "<b>Se è comparsa da adulto</b>, scegli «Comparsa dopo»: è un'altra malattia."]]], passi, []];
            if (r.esito === "manca") return ["", "Inserisci da quanto dura e da quanto è stabile", "Da questo dipende se si può operare.", [["Intanto", [PRIMA, NON]]], passi, avvisi];
            if (r.esito === "attiva") return ["viola", "Fase attiva: non operare", "La placca può ancora cambiare: in quasi metà dei casi la curvatura peggiora, il dolore invece di solito passa.", [["Cosa fare", [`<b>FANS per il dolore.</b>${rif("peyronie")}`, `<b>Trazione o dispositivo a vuoto</b>: possono ridurre la deformità, con prove deboli.${rif("peyronie")}`, `<b>Tadalafil</b> se c'è anche disfunzione erettile.${rif("peyronie")}`, NON, `<b>Onde d'urto</b>: solo per il dolore, non raddrizzano.${rif("peyronie")}`, "<b>Rivedilo ogni 3–6 mesi</b> con foto. Diventa stabile quando non cambia da almeno 3 mesi, con almeno 12 dall'inizio, o da 6 mesi."]]], passi, avvisi];
            if (r.esito === "protesi") return ["viola", "Protesi, con raddrizzamento", "La curvatura è stabile ma l'erezione non basta nemmeno con i farmaci: raddrizzare soltanto non serve.", [["Cosa fare", [`<b>Protesi idraulica</b> con raddrizzamento nella stessa seduta.${rif("peyronie")}`, "<b>Prima controlla</b> che i farmaci siano stati provati bene: vedi «Disfunzione erettile».", CONSENSO]]], passi, avvisi];
            if (r.esito === "lascia") return ["blu", "Stabile e non dà problemi: non operare", "Si opera la funzione, non l'aspetto.", [["Cosa fare", ["<b>Rassicura</b>: non è un tumore.", "<b>Torna</b> se cambia o se i rapporti diventano difficili.", `<b>Cerca</b> disfunzione erettile, diabete e Dupuytren.`]]], passi, avvisi];
            if (r.esito === "misura") return ["viola", "Misura la curvatura", "È stabile e impedisce i rapporti: per scegliere l'intervento servono i gradi.", [["Cosa fare", [PRIMA]]], passi, avvisi];
            const COLL = r.collagenasi && `<b>Collagenasi nella placca</b>: alternativa tra 30 e 90°.${rif("peyronie")} Verifica prima se è disponibile in Italia.`;
            if (r.esito === "innesto") return ["viola", "Incisione della placca con innesto", d.complessa ? "Deformità complessa o pene già accorciato: la plicatura non basta o accorcerebbe troppo." : "Oltre 60°: la plicatura accorcerebbe troppo.", [["Cosa fare", [`<b>Serve una buona erezione prima</b>: l'innesto può peggiorarla. Se è incerta, pensa alla protesi.${rif("peyronie")}`, `<b>Niente innesti sintetici.</b>${rif("peyronie")}`, `<b>I 60° non sono un limite netto</b>: gli esperti EAU non sono unanimi.${rif("peyronie")}`, COLL, PRIMA, CONSENSO].filter(Boolean)]], passi, avvisi];
            return ["viola", "Plicatura o Nesbit", "Curvatura fino a 60°, senza deformità complesse e con erezione valida.", [["Cosa fare", [`<b>Accorciamento del lato convesso</b>: nessuna tecnica è chiaramente migliore.${rif("peyronie")}`, COLL, PRIMA, CONSENSO].filter(Boolean)]], passi, avvisi];
        }
    };

    function aggiorna() {
        const p = scelto("problema");
        Object.keys(PROBLEMI).forEach(k => { $("p-" + k).hidden = k !== p; $("d-" + k).hidden = k !== p; });
        const [colore, titolo, testo, sezioni, passi, avvisi] = PROBLEMI[p]();
        $("decisione").className = "decisione " + colore;
        $("decisione").innerHTML = `<h2>${titolo}</h2><p>${testo}</p>`;
        $("corpo").innerHTML = sezioni.map(([t, voci]) => `<section><h2>${t}</h2>${Array.isArray(voci) ? elenco(voci) : voci}</section>`).join("");
        $("percorso").innerHTML = percorso(passi);
        $("avvisi").innerHTML = avvisi.filter(Boolean).map(x => `<li>${x}</li>`).join("");
    }

    //andrologia.html#frattura apre direttamente quel problema
    const daIndirizzo = () => { const e = document.querySelector(`input[name=problema][value="${location.hash.slice(1).replace(/\W/g, "")}"]`); if (e) e.checked = true; return !!e; };
    daIndirizzo();
    addEventListener("hashchange", () => { if (daIndirizzo()) aggiorna(); });
    document.querySelector("form").addEventListener("input", aggiorna);
    document.querySelector("form").addEventListener("submit", e => e.preventDefault());
    $("svuota").addEventListener("click", () => { const p = scelto("problema"); document.querySelector("form").reset(); document.querySelector(`input[name=problema][value=${p}]`).checked = true; aggiorna(); scrollTo(0, 0); });
    $("stampa").addEventListener("click", () => print());
    aggiorna();
}
