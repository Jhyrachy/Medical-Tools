/* Andrologia: priapismo, frattura del pene, disfunzione erettile, testosterone basso, infertilità, curvatura */

/* ---------- 1. Regole ---------- */

//Emogas del sangue aspirato dal corpo cavernoso. Basta un valore ischemico per trattarlo come tale
function classificaGas({ ph, po2, pco2 }) {
    if (ph == null && po2 == null && pco2 == null) return null;
    if ((ph != null && ph < 7.25) || (po2 != null && po2 < 30) || (pco2 != null && pco2 > 60)) return "ischemico";
    return ph != null && po2 != null && pco2 != null && ph >= 7.35 && po2 > 60 && pco2 < 50 ? "arterioso" : "dubbio";
}

//rigido e dolente: true/false. fallito: aspirazione e fenilefrina già fatte per un'ora. iniezione: dopo farmaco intracavernoso
//Il primo tentativo si fa sempre; dopo il fallimento la durata decide: shunt sotto 36 ore, risonanza tra 36 e 48, protesi oltre (EAU, figura 10.3)
function pianoPriapismo({ ore, rigido, gas, trauma, fallito, iniezione }) {
    const tipo = gas === "ischemico" ? "ischemico" : gas === "arterioso" && !rigido ? "arterioso" : !gas && !rigido && trauma ? "forse-arterioso" : gas === "arterioso" || gas === "dubbio" ? "dubbio" : rigido ? "ischemico" : "dubbio";
    if (tipo !== "ischemico") return { esito: tipo };
    if (ore != null && ore < 4 && !gas && !fallito) return { esito: "presto" };
    const fascia = ore == null ? null : ore <= 24 ? 24 : ore < 36 ? 36 : ore <= 48 ? 48 : 49;
    if (fallito) return { esito: fascia === 49 ? "protesi" : fascia === 48 ? "risonanza" : "shunt", fascia };
    return { esito: iniezione && (fascia === null || fascia === 24) ? "inietta" : "aspira", fascia };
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
    const centrale = prolattina || (t < 6 && (lh === "basso" || lh === "normale"));
    if (centrale) return { esito: "ipofisi" };
    if (!sintomi) return { esito: "asintomatico" };
    if (t >= 12 && !(libero != null && libero < 220)) return { esito: "normale" };
    if (!ripetuto) return { esito: "ripeti" };
    const origine = lh === "alto" ? "primario" : lh ? "secondario" : null;
    if (figli) return { esito: "figli", origine };
    if (controindicazioni.length) return { esito: "controindicato", origine };
    if (!lh) return { esito: "lh" };
    return { esito: t < 8 || (libero != null && libero < 220) ? "tratta" : "confine", origine };
}

//conc in milioni/ml, motilità totale, motilità progressiva e forme normali in %. asse: asse maggiore del testicolo in cm
function valutaFertilita({ volume, conc, motili, progressiva, forme, fsh, asse, deferente, varicocele, testosterone }) {
    const difetti = [volume != null && volume < 1.4 && "volume", conc != null && conc < 16 && "conc", volume != null && conc > 0 && volume * conc < 39 && "totale", motili != null && motili < 42 && "motili", progressiva != null && progressiva < 30 && "progressiva", forme != null && forme < 4 && "forme"].filter(Boolean);
    const esami = [];
    if (conc != null && conc < 10) esami.push("cariotipo");
    if (conc != null && conc < 5) esami.push(conc <= 1 ? "y-obbligo" : "y");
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
    ["srh", "EAU Guidelines on Sexual and Reproductive Health, aggiornamento marzo 2026: p. 18–35 (testosterone), 41–59 (erezione), 79–91 (curvatura), 109–126 (priapismo), 128–158 (infertilità).", "https://uroweb.org/guidelines/sexual-and-reproductive-health", true],
    ["aua", "Bivalacqua TJ et al. The Diagnosis and Management of Priapism: an AUA/SMSNA Guideline. 2022.", "https://www.auanet.org/guidelines-and-quality/guidelines/priapism", true],
    ["eaut", "EAU Guidelines on Urological Trauma, aggiornamento marzo 2026: p. 26–32 (uretra), 34–39 (genitali).", "https://uroweb.org/guidelines/urological-trauma", true],
    ["trauma", "Urotrauma: AUA Guideline. J Urol 2014. Frattura del pene.", PMC + "PMC4104146/", "passaggi"],
    ["de", "Guideline of guidelines: a scoping review on comparison of major clinical guidelines for erectile dysfunction. Transl Androl Urol 2026. Riporta EAU 2025 e Princeton IV.", PMC + "PMC13458603/", "passaggi"],
    ["pde5", "The devil is in the details: an analysis of the subtleties between phosphodiesterase inhibitors for erectile dysfunction. Transl Androl Urol 2016.", PMC + "PMC4837309/", "passaggi"],
    ["nitrati", "Phosphodiesterase type 5 inhibitors as a treatment for erectile dysfunction: current information and new horizons. Arab J Urol. Pasti e intervallo dai nitrati.", PMC + "PMC4443003/", "passaggi"],
    ["avanafil", "Swearingen D et al. Hemodynamic effect of avanafil and glyceryl trinitrate coadministration. Drugs Context 2013;2013:212248.", PMC + "PMC3884957/", "passaggi"],
    ["bssm", "The British Society for Sexual Medicine Guidelines on Male Adult Testosterone Deficiency. World J Mens Health 2023.", PMC + "PMC10307648/", "passaggi"],
    ["fertile", "Contemporary Diagnostic Work-Up for Male Infertility. World J Mens Health. Riporta EAU e AUA.", PMC + "PMC11937355/", "passaggi"],
    ["oms", "WHO laboratory manual for the examination and processing of human semen, sesta edizione, 2021: p. 13–15 (raccolta), 211–214 (interpretazione).", "https://www.who.int/publications/i/item/9789240030787", true],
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
            const r = pianoPriapismo({ ore, rigido, gas, trauma: s("trauma"), fallito: s("fallito"), iniezione: s("iniezione") });
            const passi = [["Durata", ore == null ? "Da inserire" : it(ore) + " ore", ore == null], ["Rigido e dolente", rigido ? "Sì" : "No"], ["Emogas dal corpo cavernoso", gas ? { ischemico: "Ischemico", arterioso: "Arterioso", dubbio: "Intermedio" }[gas] : "Non fatto", !gas]];
            const falce = s("falce") && `<b>Anemia falciforme</b>: chiama l'ematologo, ma non rimandare aspirazione e fenilefrina. Niente ghiaccio, né exsanguinotrasfusione come prima cura.${rif("srh", "aua")}`;
            const FENILE = ["Fenilefrina nel corpo cavernoso", [
                `<b>Diluizione</b>: 10 mg in 50 ml di fisiologica fanno 200 µg/ml. <b>Leggi la fiala</b>: ne esistono di già diluite.`,
                `<b>Dose</b>: 200 µg (1 ml) ogni 3–5 minuti, <b>fino a 1 mg in un'ora</b>.${rif("srh")} L'AUA arriva a 500 µg per volta, a distanza di almeno 5 minuti.${rif("aua")}`,
                `<b>Pressione e frequenza</b> durante, poi ogni 15 minuti per un'ora.${rif("srh")} Se è cardiopatico, anestesista vicino.`,
                `<b>Controindicata</b> per l'EAU se ha ipertensione maligna o non controllata, o prende inibitori delle MAO.${rif("srh")} Per l'AUA in questi casi serve cautela.${rif("aua")}`,
                "<b>Aspetta tra una dose e l'altra</b>, comprimendo il punto. Riaspira se torna rigido."]];
            const TARDI = { 24: "", 36: " Oltre 24 ore il rischio di perdere l'erezione è già alto, più di metà dei casi.", 48: " Da 36 ore in poi il recupero dell'erezione è poco probabile: dillo al paziente prima di cominciare.", 49: " Oltre 48 ore il tentativo può togliere il dolore, ma quasi mai salva l'erezione: dillo al paziente." }[r.fascia] || "";
            const avvisi = [falce, gas === "arterioso" && rigido && "<b>Emogas ed esame non concordano</b>: un pene rigido e dolente con sangue arterioso è insolito. Ricontrolla il prelievo e fai un ecocolordoppler."];
            const DOPO = ["Dopo", [`<b>Pene ancora gonfio ma non dolente?</b> Può essere iperemia dopo l'ischemia: ripeti emogas o ecocolordoppler prima di un altro intervento.${rif("aua")}`, "<b>Cerca la causa</b>: iniezioni intracavernose, trazodone, antipsicotici, cocaina, malattie del sangue. Emocromo e coagulazione in tutti.", "<b>Consenso scritto</b> sul rischio di disfunzione erettile, con l'ora d'inizio in cartella."]];
            if (r.esito === "presto") return ["viola", "Meno di 4 ore: non è ancora priapismo", "Ma non mandarlo a casa. Se arriva a 4 ore, si interviene.", [["Intanto", ["<b>Tienilo in osservazione</b> e segna l'ora d'inizio.", "Analgesia, minzione, camminata, freddo locale (mai nell'anemia falciforme): si possono provare, senza perdere tempo.", s("iniezione") && `<b>Dopo un'iniezione intracavernosa</b> puoi già dare fenilefrina, se dura da almeno un'ora.${rif("aua")}`, "<b>Prepara</b> ago da 16–18G, siringhe, siringa da emogas e fenilefrina."].filter(Boolean)], FENILE], passi, avvisi];
            const FALLISCE = ["Se non passa", [`<b>Ripeti aspirazione e fenilefrina</b> per un'ora in tutto. Poi segna nel modulo «già provato».${rif("srh")}`, "<b>Avvisa subito sala e anestesista</b>, non all'ultimo."]];
            if (r.esito === "inietta") return ["rosso", "Fenilefrina adesso, senza aspirare", "Dopo un'iniezione intracavernosa il farmaco viene prima dell'aspirazione." + TARDI, [FENILE, ["Se dopo le prime dosi è ancora rigido", [`<b>Aspira</b> con ago da 16–18G di lato, fai l'emogas e ripeti la fenilefrina.${rif("srh", "aua")}`]], FALLISCE, DOPO], passi, avvisi];
            if (r.esito === "aspira") return ["rosso", "Priapismo ischemico: aspira adesso", "È una sindrome compartimentale: ogni ora conta." + TARDI, [["Cosa fare subito", [
                `<b>Ecocolordoppler prima di aspirare</b>, solo se è lì pronto: dopo è più difficile da leggere.${rif("srh")}`, `<b>Anestesia locale</b>, poi ago da 16–18G di lato, vicino alla base, nel corpo cavernoso.${rif("srh")} Basta un lato: i due corpi comunicano.`,
                `<b>Emogas sul primo sangue</b>: ischemico se pH sotto 7,25, pO₂ sotto 30 e pCO₂ sopra 60.${rif("srh")}`,
                `<b>Aspira il sangue scuro</b> finché diventa rosso, con o senza lavaggio.${rif("srh")}`,
                `<b>Poi fenilefrina</b>: insieme funzionano in oltre 8 casi su 10.${rif("srh")}`,
                `<b>Non perdere tempo con farmaci per bocca.</b>${rif("aua")}`]], FENILE, FALLISCE, DOPO], passi, avvisi];
            if (r.esito === "shunt") return ["rosso", "Shunt distale", "Aspirazione e fenilefrina non bastano." + TARDI, [["Cosa fare", [
                `<b>Shunt distale</b> (Winter, Ebbehoj, T-shunt, Al-Ghorab), con tunnellizzazione dei corpi se serve.${rif("srh")}`, `<b>In alternativa</b>: decompressione peno-scrotale.${rif("srh")}`,
                `<b>Se lo shunt fallisce</b>: parla di protesi e chiama un centro che le fa. Dopo uno shunt l'impianto va rimandato, per il rischio di infezione ed erosione.${rif("srh")}`,
                "<b>Niente fasciature strette</b> dopo lo shunt: lo richiudono."]], DOPO], passi, avvisi];
            const PROTESI = [`<b>Protesi precoce</b>: meno infezioni e meno complicanze che metterla mesi dopo, nel tessuto fibrotico.${rif("srh")} Per l'EAU entro 3 settimane, per l'AUA entro 2.${rif("srh", "aua")}`, `<b>Non fare prima uno shunt</b> se pensi alla protesi: aumenta infezione ed erosione.${rif("srh")}`, "<b>Chiama subito un centro che le impianta.</b>", "<b>Controlla il dolore</b> e scrivi in cartella che l'erezione era già compromessa."];
            if (r.esito === "risonanza") return ["rosso", "Risonanza del pene, poi shunt o protesi", "Tra 36 e 48 ore, con aspirazione e fenilefrina fallite, conta se il muscolo è ancora vivo.", [["Cosa fare", [`<b>Risonanza con contrasto</b>, se si può fare subito.${rif("srh")}`, `<b>Senza necrosi</b>: shunt distale con tunnellizzazione, o decompressione peno-scrotale.${rif("srh")}`, `<b>Con necrosi</b>: protesi precoce.${rif("srh")}`, "<b>Se la risonanza non c'è</b>, non aspettare: decidi con il paziente e con un centro esperto."]], ["Se si va verso la protesi", PROTESI], DOPO], passi, avvisi];
            if (r.esito === "protesi") return ["rosso", "Parla di protesi precoce", "Oltre 48 ore, con aspirazione e fenilefrina fallite, lo shunt di solito non salva l'erezione.", [["Cosa fare", PROTESI], DOPO], passi, avvisi];
            if (r.esito === "arterioso" || r.esito === "forse-arterioso") return ["blu", r.esito === "arterioso" ? "Priapismo non ischemico" : "Forse non ischemico: conferma con l'emogas", "Non è un'emergenza: il tessuto è ossigenato.", [["Cosa fare", [
                r.esito === "arterioso" ? `<b>Ecocolordoppler</b> di pene e perineo per cercare la fistola.${rif("srh")}` : `<b>Emogas dal corpo cavernoso o ecocolordoppler</b> adesso. Finché non hai la risposta, non mandarlo via.${rif("srh")}`,
                `<b>Osservazione</b>, con ghiaccio e compressione del perineo.${rif("srh")} L'AUA suggerisce circa 4 settimane.${rif("aua")}`, `<b>Se persiste</b>: embolizzazione selettiva, la prima volta con materiale riassorbibile.${rif("srh")} Anche questa forma, se dura, può danneggiare l'erezione.`, `<b>Niente aspirazione né fenilefrina</b>: non servono, e il farmaco passa in circolo.${rif("srh")}`]]], passi, avvisi];
            return ["viola", "Non è chiaro: emogas o ecocolordoppler subito", "Finché resta il dubbio, trattalo come ischemico.", [["Cosa fare", [`<b>Emogas dal corpo cavernoso</b>, il test più affidabile. Ecocolordoppler: flusso assente nell'ischemico, normale o alto nell'altro.${rif("srh")}`, "<b>Se non puoi farli subito</b> e il pene è rigido o fa male: aspira."]], FENILE], passi, avvisi];
        },
        frattura() {
            const tipica = scelto("tipica") === "si", r = pianoFrattura({ tipica, uretra: s("uretra") });
            const passi = [["Storia ed esame", tipica ? "Tipici" : "Dubbi"], ["Segni di lesione uretrale", r.uretra ? "Presenti" : "Non segnati"]];
            const URETRA = r.uretra ? `<b>Studia l'uretra</b>: cistoscopia flessibile in sala prima di incidere, o uretrografia. Non mettere il catetere alla cieca.${rif("eaut", "trauma")}` : `<b>Escludi sempre una lesione dell'uretra</b>, presente nel 10–22% dei casi: sangue al meato, ematuria, non riesce a urinare. Se mancano non basta a escluderla: fai l'esame urine e, nel dubbio, la cistoscopia flessibile in sala.${rif("eaut")}`;
            const SALA = ["In sala", ["<b>Incisione</b> sub-coronale con scollamento, oppure sopra la lesione se è chiara.", `<b>Evacua l'ematoma, trova la rottura, suturala</b> con filo riassorbibile.${rif("eaut")} Controlla anche il corpo spongioso e l'altro corpo cavernoso.`, "<b>Ripara l'uretra</b> nella stessa seduta, su catetere.", "<b>Dopo</b>: antibiotico, niente rapporti per circa 6 settimane, controllo di erezione e curvatura."]];
            if (r.esito === "esplora") return ["rosso", "Esplora e ripara, senza aspettare l'imaging", "Schiocco, perdita immediata dell'erezione ed ematoma bastano per la diagnosi.", [["Cosa fare subito", [`<b>Esplorazione e sutura entro 24 ore</b>. Se arriva più tardi, esplora lo stesso.${rif("eaut")}`, `<b>Senza intervento</b> va peggio: curvatura o fibrosi nel 35%, disfunzione erettile fino al 62%.${rif("eaut")}`, URETRA, `<b>Consenso</b>: dopo l'intervento placche o noduli nel 14% circa, curvatura nel 3%, disfunzione erettile nel 2%, di più oltre i 50 anni o se sono rotti entrambi i corpi cavernosi.${rif("eaut")}`, "<b>Chiama</b> sala e anestesista."]], SALA], passi, []];
            return ["viola", "Ecografia, e nel dubbio esplora", "Può essere anche la rottura di una vena dorsale: l'erezione di solito si perde più lentamente.", [["Cosa fare", [`<b>Ecografia</b>, o risonanza se c'è subito: è più precisa.${rif("eaut")}`, `<b>Fanno pensare a una falsa frattura</b>: nessuno schiocco ed erezione persa lentamente.${rif("eaut")}`, `<b>Se l'albuginea è integra</b>, o il pene era flaccido: ghiaccio e FANS, senza operare.${rif("eaut")}`, `<b>Se resta il dubbio, esplora</b>: un'esplorazione negativa pesa meno di una frattura non vista.${rif("trauma")}`, URETRA]], SALA], passi, []];
        },
        erezione() {
            const rischio = scelto("cuore"), nitrati = s("nitrati"), r = pianoErezione({ rischio, nitrati, fallito: s("de-fallito"), iniezioni: s("de-iniezioni") });
            const passi = [["Rischio cardiovascolare", { basso: "Basso", intermedio: "Intermedio", alto: "Alto" }[rischio]], ["Nitrati", nitrati ? "Sì: niente compresse" : "No"], ["Tentativi già fatti", s("de-iniezioni") ? "Compresse e iniezioni" : s("de-fallito") ? "Compresse" : "Nessuno"]];
            const avvisi = [nitrati && `<b>Nitrati e inibitori della PDE5 insieme mai</b>: ipotensione grave.${rif("srh")} Vale anche per i nitrati al bisogno, il nicorandil, le droghe «popper» e il riociguat.`];
            const ESAMI = ["Da fare in tutti", [`<b>Glicemia o emoglobina glicata, colesterolo, testosterone al mattino.</b>${rif("srh")}`, `<b>Il cuore</b>: la disfunzione erettile può precedere l'infarto di 2–5 anni. Pressione, fumo, familiarità.${rif("de")}`, "<b>Farmaci</b>: antidepressivi, beta-bloccanti, tiazidici, antiandrogeni. Chiedi anche di ansia, coppia e curvatura.", `<b>Stile di vita</b>: peso, movimento, fumo e alcol migliorano l'erezione.${rif("srh")}`]];
            const FARMACI = ["Le compresse", tabella(["Farmaco", "Dose al bisogno", "Quando", "Durata", "Nitrati solo dopo"], [["Sildenafil", "50 mg, poi 25–100", "30–60 minuti prima, lontano da pasti grassi", "fino a 12 ore", "24 ore"], ["Tadalafil", "10 mg, poi 20; oppure 5 mg ogni giorno", "almeno 30 minuti prima, meglio 2 ore", "fino a 36 ore", "48 ore"], ["Vardenafil", "10 mg, poi 5–20", "almeno 30 minuti prima, lontano da pasti grassi", "circa 4 ore", "24 ore"], ["Avanafil", "100 mg, poi 50–200", "15–30 minuti prima, lontano da pasti grassi", "circa 6 ore", "12 ore"]]) + `<p class="aiuto">Dosi e tempi.${rif("srh", "pde5")} Intervallo dai nitrati.${rif("nitrati", "avanafil")} Parti basso con età avanzata e malattie di fegato o reni. <b>Con gli alfa-litici</b> si possono usare: attento ai capogiri all'inizio.${rif("srh")} Vardenafil da evitare con QT lungo.</p>`];
            const ALTRE = [`<b>Iniezione di alprostadil</b> nel corpo cavernoso, 5–40 µg: funziona in oltre 7 casi su 10. Prima dose in ambulatorio, partendo basso. No se ha disturbi della coagulazione o rischio di priapismo.${rif("srh")} <b>Erezione oltre 4 ore: pronto soccorso.</b>`, `<b>Alprostadil in crema o nell'uretra</b>: meno invasivo, meno efficace.${rif("srh")}`, `<b>Dispositivo a vuoto</b>: anello non oltre 30 minuti. <b>Controindicato con anticoagulanti</b> o disturbi della coagulazione.${rif("srh")}`, `<b>Onde d'urto</b>: solo per la forma vascolare, raccomandazione debole. Plasma ricco di piastrine: prove insufficienti.${rif("srh")}`];
            if (r.esito === "cardiologo") return ["rosso", "Prima il cardiologo", "Rischio cardiaco alto: niente attività sessuale né terapia finché non è stabile.", [["Chi è ad alto rischio", ["Angina instabile, infarto da meno di 2 settimane, scompenso NYHA IV, aritmie pericolose, scariche frequenti del defibrillatore, ipertensione non controllata.", `<b>Invia al cardiologo</b>, poi rivaluta.${rif("srh")}`]], ESAMI], passi, avvisi];
            if (r.esito === "sforzo") return ["viola", "Prima un test da sforzo", "Il rischio intermedio va riclassificato: diventa basso o alto.", [["Cosa fare", ["<b>Chi è a rischio intermedio</b>: angina stabile lieve o moderata, infarto da 2 a 8 settimane, scompenso NYHA III, ictus, TIA o arteriopatia periferica.", `<b>Test da sforzo o parere cardiologico</b>.${rif("srh")} In pratica: sale due piani di scale senza sintomi?`, "<b>Se risulta basso</b>, torna qui e scegli «basso»."]], ESAMI], passi, avvisi];
            if (r.esito === "protesi") return ["viola", "Parla di protesi", "Compresse e iniezioni non bastano o non sono accettate.", [["Cosa fare", [`<b>Protesi peniena</b>: soddisfazione alta, ma è irreversibile.${rif("srh")}`, "<b>Prima controlla</b> testosterone, uso corretto dei farmaci, vuoto associato alle compresse.", "<b>Consenso</b>: infezione, guasto, erosione, perdita definitiva dell'erezione naturale. Diabete controllato prima."]], ESAMI], passi, avvisi];
            if (r.esito === "senza-compresse") return ["viola", "Niente compresse: vuoto o iniezioni", "Con i nitrati gli inibitori della PDE5 sono controindicati.", [["Cosa fare", [...ALTRE, `<b>Chiedi al cardiologo</b> se il nitrato è ancora necessario.${rif("srh")} Non sospenderlo da solo.`]], ESAMI], passi, avvisi];
            if (r.esito === "fallito") return ["viola", "Prima controlla come le ha prese", `Molti fallimenti dipendono dall'uso sbagliato: tra il 56 e l'81% negli studi.${rif("de")}`, [["Cosa fare", [`<b>Almeno 4 tentativi</b> a dose piena, al momento giusto e con stimolo sessuale.${rif("de")}`, "<b>Stomaco vuoto</b> per sildenafil, vardenafil e avanafil. Poi prova un'altra molecola, o tadalafil ogni giorno.", `<b>Testosterone basso</b>: correggerlo può far funzionare le compresse.${rif("srh")}`, ...ALTRE]], FARMACI, ESAMI], passi, avvisi];
            return ["blu", "Inibitore della PDE5", "Prima scelta, insieme allo stile di vita. Scegli secondo durata e abitudini.", [FARMACI, ["Cosa dire al paziente", ["<b>Serve lo stimolo sessuale</b>: la compressa da sola non dà erezione.", `<b>Provala almeno 4 volte</b> prima di dire che non funziona.${rif("de")}`, "<b>Mai con i nitrati.</b> Dolore al petto dopo averla presa: 112, e dillo ai soccorritori."]], ESAMI, ["Alternative", ALTRE]], passi, avvisi];
        },
        testosterone() {
            const unita = $("unita").value, limiti = { ngml: [0.05, 20], nmol: [0.2, 70], ngdl: [5, 2000] }[unita], grezzo = campo("tt", ...limiti), t = grezzo == null ? null : grezzo * NMOL[unita];
            const ht = campo("ht", 15, 70), psa = campo("psa", 0, 5000), lh = scelto("lh") === "boh" ? null : scelto("lh"), sintomi = s("t-sintomi");
            const contro = [ht >= 54 && "ematocrito da 54% in su", psa > 4 && "PSA sopra 4 da valutare", s("c-prostata") && "tumore della prostata attivo, o nodulo sospetto", s("c-mammella") && "tumore della mammella", s("c-cuore") && "scompenso cardiaco grave o non controllato"].filter(Boolean);
            const cautela = [ht >= 48 && ht < 54 && `<b>Ematocrito tra 48 e 54%</b>: può salire troppo. Cerca fumo, apnee, malattie polmonari, e controllalo ogni 3 mesi.${rif("srh")}`, s("c-luts") && `<b>Sintomi urinari gravi</b> (IPSS oltre 19): controindicazione relativa, mancano dati. Trattali prima.${rif("srh")}`, s("c-trombosi") && `<b>Trombosi in famiglia</b>: escludi una trombofilia prima di cominciare.${rif("srh")}`];
            const r = pianoTestosterone({ sintomi, t, ripetuto: s("ripetuto"), lh, prolattina: s("prolattina"), figli: s("figli"), controindicazioni: contro, libero: campo("libero", 5, 2000) });
            const passi = [["Sintomi", sintomi ? "Presenti" : "Non segnati", !sintomi], ["Testosterone totale", t == null ? "Da inserire" : `${it(t)} nmol/l, cioè ${it(t / NMOL.ngml, 2)} ng/ml`, t == null], ["Due prelievi", s("ripetuto") ? "Sì" : "No", !s("ripetuto")], ["LH", { alto: "Alto: il difetto è nel testicolo", normale: "Normale: difetto centrale o funzionale", basso: "Basso: difetto centrale" }[lh] || "Da dosare", !lh]];
            const PRELIEVO = `<b>Due prelievi in giorni diversi, tra le 7 e le 10</b>, a digiuno.${rif("srh")} Non durante una malattia acuta: scende da solo.`;
            const ORIGINE = r.origine === "primario" ? "<b>LH alto</b>: il testicolo non risponde. Se è giovane con testicoli piccoli, fai il cariotipo (Klinefelter)." : "<b>LH normale o basso</b>: il difetto è centrale. Dosa la prolattina e cerca obesità, diabete, oppioidi, cortisone, anabolizzanti.";
            const CONTROLLI = ["Se cominci", ["<b>Gel ogni giorno</b> o <b>testosterone undecanoato im</b> a lunga durata. Il gel può passare ad altri per contatto: attento a donne e bambini.", `<b>Prima</b>: PSA, esplorazione rettale, ematocrito.`, `<b>Controlli a 3, 6 e 12 mesi</b>, poi ogni anno: testosterone (obiettivo: valori normali del giovane, 9,6–30 nmol/l), ematocrito, PSA. Esplorazione rettale ogni anno.${rif("srh")}`, `<b>Riduci o sospendi</b> se l'ematocrito supera 54%, con salasso se serve.${rif("srh")} <b>Studia la prostata</b> se il PSA sale di oltre 1,4 in un anno.${rif("bssm")}`, `<b>Blocca la produzione di spermatozoi</b>: dillo sempre.${rif("srh")} Dopo la sospensione possono servire 12 mesi.${rif("bssm")}`]];
            if (r.esito === "misura") return ["", "Inserisci il testosterone totale", "Si dosa solo se ci sono sintomi: calo del desiderio, meno erezioni mattutine, stanchezza, disfunzione erettile.", [["Il prelievo", [PRELIEVO, "<b>Nella stessa occasione</b>: LH, FSH, SHBG, prolattina, ematocrito, PSA."]]], passi, cautela];
            if (r.esito === "ipofisi") return ["rosso", "Chiama l'endocrinologo: escludi un problema dell'ipofisi", "Testosterone sotto 6 nmol/l con LH non alto, o prolattina alta.", [["Cosa fare", [`<b>Risonanza dell'ipofisi</b> e invio all'endocrinologo.${rif("srh")}`, "<b>Chiedi di mal di testa e campo visivo</b>. Se la vista cala o il mal di testa è improvviso, pronto soccorso.", "<b>Controlla anche</b> cortisolo e tiroide. Non cominciare il testosterone prima.", "<b>Prolattina alta</b>: ripetila, e guarda i farmaci (antipsicotici, metoclopramide)."]]], passi, cautela];
            if (r.esito === "asintomatico") return ["blu", "Senza sintomi non si tratta", "Un numero basso da solo non è una malattia da curare.", [["Cosa fare", ["<b>Chiedi in modo diretto</b> di desiderio, erezioni mattutine, energia e fratture.", "<b>Cerca le cause</b>: peso, diabete, sonno, farmaci."]]], passi, cautela];
            if (r.esito === "normale") return ["blu", "Il testosterone non spiega i sintomi", `Da 12 nmol/l in su (circa 3,5 ng/ml) la terapia non funziona.${rif("srh")}`, [["Cosa fare", ["<b>Cerca altro</b>: depressione, sonno, farmaci, tiroide, coppia.", `<b>Se è vicino al limite</b> e c'è obesità, diabete o età avanzata: calcola il testosterone libero con SHBG e albumina. È basso sotto 220 pmol/l (64 pg/ml).${rif("srh")}`]]], passi, cautela];
            if (r.esito === "ripeti") return ["viola", "Basso: ripeti il prelievo", "Un solo valore non basta per la diagnosi.", [["Il secondo prelievo", [PRELIEVO, "<b>Aggiungi LH, FSH, SHBG e prolattina</b>."]]], passi, cautela];
            if (r.esito === "figli") return ["rosso", "Vuole figli: niente testosterone", "Il testosterone blocca gli spermatozoi, fino all'azoospermia.", [["Cosa fare", [`<b>Mai testosterone</b> se vuole figli, adesso o tra poco.${rif("srh")}`, ORIGINE, `<b>Difetto centrale</b>: gonadotropine (hCG, con o senza FSH), con l'endocrinologo.${rif("srh")}`, "<b>Spermiogramma</b> adesso: vedi «Infertilità»."]]], passi, cautela];
            if (r.esito === "controindicato") return ["rosso", "Prima risolvi le controindicazioni", `Trovate: ${contro.join("; ")}.`, [["Cosa fare", ["<b>PSA o prostata sospetta</b>: prima lo studio per tumore.", "<b>Ematocrito alto</b>: cerca fumo, apnee, disidratazione.", `<b>Scompenso cardiaco</b>: decide il cardiologo. Il testosterone può far trattenere liquidi.${rif("srh")}`, `<b>Tumore della prostata già operato</b>: solo se a basso rischio, dopo almeno un anno, con PSA sotto 0,01 e senza recidiva. Spiega che mancano dati a lungo termine.${rif("srh")}`]]], passi, cautela];
            if (r.esito === "lh") return ["viola", "Manca l'LH", "Il testosterone è basso. Prima di trattare, serve sapere dove sta il difetto.", [["Cosa fare", ["<b>LH e FSH</b>, più prolattina se non sono alti."]]], passi, cautela];
            if (r.esito === "confine") return ["viola", "Zona di confine: valuta una prova", `Tra 8 e 12 nmol/l l'EAU ammette la terapia, ma il beneficio è minore che sotto 8.${rif("srh")}`, [["Cosa fare", [`<b>Testosterone libero</b>: sotto 220 pmol/l (64 pg/ml) sostiene la terapia.${rif("srh")}`, "<b>Se è obeso</b>, il calo di peso fa salire il testosterone da solo, di poco.", `<b>Prova di 6 mesi</b>, e continua solo se i sintomi migliorano.${rif("bssm")}`, ORIGINE]], CONTROLLI], passi, cautela];
            return ["viola", "Terapia indicata", "Sintomi e valori bassi confermati, senza controindicazioni segnate.", [["Cosa fare", [ORIGINE, `<b>Rivaluta a 6 mesi</b>: se i sintomi non cambiano, la causa era un'altra.${rif("bssm")}`]], CONTROLLI], passi, cautela];
        },
        fertilita() {
            const d = { volume: campo("volume", 0, 20), conc: campo("conc", 0, 1000), motili: campo("motili", 0, 100), progressiva: campo("progressiva", 0, 100), forme: campo("forme", 0, 100), fsh: campo("fsh", 0, 200), asse: campo("asse", 0.5, 8), deferente: s("deferente"), varicocele: s("varicocele"), testosterone: s("prende-t") };
            const r = valutaFertilita(d), nomi = { volume: "volume", conc: "concentrazione", totale: "numero totale", motili: "motilità totale", progressiva: "motilità progressiva", forme: "forma" };
            const passi = [["Spermiogramma", r.quadro === "manca" ? "Da inserire" : r.difetti.length ? "Sotto i limiti: " + r.difetti.map(x => nomi[x]).join(", ") : "Nei limiti, per i valori inseriti", r.quadro === "manca"], ["Numero totale", d.volume != null && d.conc != null ? it(d.volume * d.conc) + " milioni (volume per concentrazione)" : "Servono volume e concentrazione", d.volume == null || d.conc == null], ["FSH", d.fsh == null ? "Da inserire" : it(d.fsh) + " UI/l", d.fsh == null], ["Varicocele palpabile", d.varicocele ? "Sì" : "Non segnato"]];
            const VOCI = { cariotipo: `<b>Cariotipo</b>: sotto 10 milioni/ml per l'EAU,${rif("srh")} sotto 5 per l'AUA.${rif("fertile")}`, y: `<b>Microdelezioni del cromosoma Y</b>: da proporre sotto 5 milioni/ml.${rif("srh")}`, "y-obbligo": `<b>Microdelezioni del cromosoma Y</b>: obbligatorie fino a 1 milione/ml.${rif("srh")}`, cftr: `<b>Gene CFTR</b>, anche alla partner prima di una fecondazione assistita, ed <b>ecografia renale</b>: può mancare un rene.${rif("srh")}`, congela: `<b>Congela il seme</b>: sotto 4 milioni/ml può peggiorare.${rif("fertile")}` };
            const ESAMI = ["Esami", [`<b>Ripeti lo spermiogramma</b> se è alterato, dopo 2–7 giorni di astinenza.${rif("oms")} Se è normale ne basta uno.${rif("srh")}`, `<b>Raccolta</b>: tutto l'eiaculato, senza lubrificanti né preservativi comuni. Se la fa a casa, lo tiene al caldo addosso e lo consegna entro 50 minuti.${rif("oms")}`, `<b>Testosterone al mattino, FSH e LH.</b>${rif("srh")}`, "<b>Ecografia scrotale</b>: cerca anche un tumore, più frequente negli uomini infertili.", ...r.esami.map(x => VOCI[x])]];
            const VARICO = d.varicocele && ["Varicocele", [r.operaVaricocele ? `<b>Proponi la correzione</b>: è palpabile e il seme è alterato. Ha senso se la partner ha una buona riserva ovarica e non c'è altra causa.${rif("srh")}` : d.conc === 0 ? `<b>Con l'azoospermia non operarlo di routine</b>: solo in casi scelti.${rif("srh", "varico")}` : `<b>Se il seme è normale</b> non c'è indicazione per la fertilità, salvo DNA degli spermatozoi molto frammentato o fecondazioni assistite fallite.${rif("srh")}`, `<b>Tecnica</b>: la microchirurgica ha meno recidive e meno complicanze.${rif("srh")} Spermiogramma dopo 3 mesi, poi a 6.${rif("varico", "cura")}`, `<b>Visto solo all'ecografia</b>: non si opera.${rif("srh")}`]];
            const COPPIA = ["La coppia", [`<b>La partner va studiata insieme</b>: l'età di lei decide quanto tempo c'è.${rif("srh")}`, `<b>Mai testosterone</b>: blocca gli spermatozoi.${rif("srh")}`, `<b>Togli</b> fumo, alcol, anabolizzanti. Meno peso, più movimento. Antiossidanti non di routine.${rif("srh")}`]];
            const avvisi = [d.volume != null && d.volume < 1.4 && `<b>Volume sotto 1,4 ml</b>: chiedi se ha perso parte del campione. Poi pensa a ostruzione dei dotti eiaculatori, deferenti assenti o eiaculazione retrograda (cerca gli spermatozoi nelle urine).${rif("srh")}`, d.varicocele && s("varico-destro") && `<b>Varicocele solo destro o comparso all'improvviso</b>: ecografia dell'addome, per escludere una massa.${rif("srh")}`];
            const S = (...x) => [...x, VARICO, COPPIA].filter(Boolean);
            const Q = {
                manca: ["", "Inserisci lo spermiogramma", `Si studia dopo 12 mesi di tentativi, o 6 se la partner ha più di 35 anni.`, [ESAMI, COPPIA]],
                testosterone: ["rosso", "Sospendi testosterone o anabolizzanti", "Sono una causa frequente e reversibile di azoospermia. Prima di altri esami, si toglie questa.", S(["Cosa fare", [`<b>Con l'endocrinologo</b>: sospensione guidata.`, `<b>Il recupero richiede di solito 6–12 mesi.</b> Solo dopo si pensa a hCG o altri farmaci.${rif("srh")}`, "<b>Spermiogramma ogni 3 mesi.</b>"]], ESAMI)],
                ostruttiva: ["viola", "Azoospermia, probabilmente ostruttiva", "La produzione sembra conservata: gli spermatozoi non riescono a uscire.", S(["Cosa fare", ["<b>Conferma</b> con un secondo campione centrifugato.", `<b>Due strade</b>: ricostruzione microchirurgica, oppure prelievo degli spermatozoi e ICSI. Decide soprattutto la riserva ovarica di lei.${rif("srh")}`, "<b>Chiedi</b> di vasectomia, ernia inguinale operata, epididimiti."]], ESAMI)],
                "non-ostruttiva": ["viola", "Azoospermia, probabilmente non ostruttiva", "FSH alto: il testicolo produce poco o niente.", S(["Cosa fare", ["<b>Conferma</b> con un secondo campione centrifugato.", `<b>Prima la genetica</b>: con delezione completa AZFa o AZFb il prelievo è inutile.${rif("srh")}`, `<b>Micro-TESE</b> in un centro esperto, con congelamento: trova spermatozoi in circa metà dei casi.${rif("srh")} Niente biopsia o agoaspirato prima, né ormoni di routine.${rif("srh")}`, `<b>Se FSH e LH sono bassi</b>, è un difetto centrale e si cura con gonadotropine.${rif("srh")}`]], ESAMI)],
                azoospermia: ["viola", "Azoospermia: trova il tipo", "Servono FSH e dimensioni dei testicoli.", S(["Come distinguerle", [`<b>FSH fino a 7,6 e asse del testicolo oltre 4,6 cm</b>: ostruttiva in 96 casi su 100.${rif("azoo")}`, "<b>FSH alto e testicoli piccoli</b>: non ostruttiva.", `<b>Un testicolo normale non basta</b>: anche un blocco della maturazione può averlo.${rif("srh")}`, "<b>FSH e LH molto bassi</b>: difetto centrale, endocrinologo."]], ESAMI)],
                grave: ["viola", "Pochissimi spermatozoi", `${d.conc != null ? it(d.conc) : ""} milioni/ml: serve la genetica.`, S(ESAMI)],
                alterato: ["viola", "Spermiogramma alterato", "Sotto i limiti: " + r.difetti.map(x => nomi[x]).join(", ") + ". Non vuol dire sterile: va ripetuto e interpretato con la coppia.", S(ESAMI)],
                normale: ["blu", "Spermiogramma nei limiti", "Non esclude un fattore maschile, ma basta un solo esame.", S(["Cosa fare", ["<b>Visita comunque</b>, e controlla che i rapporti siano nei giorni fertili.", "<b>Se tutto è normale anche in lei</b>: centro di procreazione assistita."]])]
            }[r.quadro];
            return [...Q, passi, avvisi];
        },
        curvatura() {
            const d = { congenita: scelto("origine") === "nascita", mesi: campo("mesi", 0, 600), stabile: campo("stabile", 0, 600), gradi: campo("gradi", 0, 180), impedisce: s("impedisce"), nonErige: s("non-erige"), complessa: s("complessa") }, r = pianoCurvatura(d);
            $("solo-acquisita").hidden = d.congenita;
            const passi = d.congenita ? [["Origine", "Dalla nascita"], ["Rapporti", d.impedisce ? "Impediti" : "Possibili"]] : [["Fase", d.mesi == null || d.stabile == null ? "Da inserire" : r.esito === "attiva" ? "Attiva" : "Stabile", d.mesi == null || d.stabile == null], ["Rapporti", d.impedisce ? "Impediti o dolorosi" : "Possibili"], ["Erezione", d.nonErige ? "Insufficiente anche con farmaci" : "Sufficiente"], ["Curvatura", d.gradi == null ? "Da misurare in erezione" : it(d.gradi) + "°", d.gradi == null]];
            const avvisi = [!d.congenita && d.stabile != null && d.mesi != null && d.stabile > d.mesi && "<b>I mesi di stabilità superano la durata</b>: ricontrolla i numeri."];
            const NON = `<b>Non usare terapie per bocca</b> per la placca: mancano prove, vitamina E compresa.${rif("peyronie")}`;
            const CONSENSO = `<b>Consenso</b>: accorciamento, curvatura residua o che torna, perdita di sensibilità, disfunzione erettile.${rif("srh")} Misura e scrivi la lunghezza prima e dopo.`;
            const PRIMA = `<b>Misura in erezione</b> (foto o erezione indotta), con ecocolordoppler se c'è dubbio sull'erezione.`;
            if (r.esito === "congenita-opera") return ["viola", "Correzione chirurgica", "Curvatura dalla nascita che impedisce la funzione.", [["Cosa fare", [`<b>Accorciamento del lato convesso</b>: Nesbit o plicatura. Riesce nel 90–100% dei casi.${rif("srh", "ped")}`, `<b>Dopo la pubertà</b>, a qualunque età.${rif("srh")}`, `<b>Foto in erezione prima</b>, ed erezione artificiale all'inizio e alla fine dell'intervento.${rif("ped")}`, "<b>Escludi un'ipospadia.</b>", CONSENSO]]], passi, []];
            if (r.esito === "congenita-lascia") return ["blu", "Non serve operare", `Si opera solo se crea un problema funzionale.${rif("ped")}`, [["Cosa fare", ["<b>Rassicura</b>: non peggiora con il tempo.", "<b>Se è comparsa da adulto</b>, scegli «Comparsa dopo»: è un'altra malattia."]]], passi, []];
            if (r.esito === "manca") return ["", "Inserisci da quanto dura e da quanto è stabile", "Da questo dipende se si può operare.", [["Intanto", [PRIMA, NON]]], passi, avvisi];
            if (r.esito === "attiva") return ["viola", "Fase attiva: non operare", "La placca può ancora cambiare: in quasi metà dei casi la curvatura peggiora, il dolore invece di solito passa.", [["Cosa fare", [`<b>FANS per il dolore.</b>${rif("srh")}`, `<b>Trazione o dispositivo a vuoto</b>: possono ridurre la deformità, con prove deboli.${rif("srh")}`, `<b>Tadalafil</b> se c'è anche disfunzione erettile.${rif("srh")}`, `<b>Acido ialuronico nella placca</b>: può ridurre dolore e curvatura, dati ancora limitati.${rif("srh")}`, NON, `<b>Onde d'urto</b>: solo per il dolore, non raddrizzano.${rif("srh")}`, "<b>Rivedilo ogni 3–6 mesi</b> con foto. Diventa stabile quando non cambia da almeno 3 mesi, con almeno 12 dall'inizio, o da 6 mesi."]]], passi, avvisi];
            if (r.esito === "protesi") return ["viola", "Protesi, con raddrizzamento", "La curvatura è stabile ma l'erezione non basta nemmeno con i farmaci: raddrizzare soltanto non serve.", [["Cosa fare", [`<b>Protesi</b>, con raddrizzamento nella stessa seduta se la curvatura che resta supera 30°.${rif("srh")}`, `<b>Mai la tecnica «sliding»</b>: rischio di necrosi del glande.${rif("srh")}`, "<b>Prima controlla</b> che i farmaci siano stati provati bene: vedi «Disfunzione erettile».", CONSENSO]]], passi, avvisi];
            if (r.esito === "lascia") return ["blu", "Stabile e non dà problemi: non operare", "Si opera la funzione, non l'aspetto.", [["Cosa fare", ["<b>Rassicura</b>: non è un tumore.", "<b>Torna</b> se cambia o se i rapporti diventano difficili.", `<b>Cerca</b> disfunzione erettile, diabete e Dupuytren.`]]], passi, avvisi];
            if (r.esito === "misura") return ["viola", "Misura la curvatura", "È stabile e impedisce i rapporti: per scegliere l'intervento servono i gradi.", [["Cosa fare", [PRIMA]]], passi, avvisi];
            const COLL = r.collagenasi && `<b>Collagenasi nella placca</b>: sarebbe l'alternativa tra 30 e 90°, ma <b>è stata ritirata dal mercato europeo</b>.${rif("srh")}`;
            if (r.esito === "innesto") return ["viola", "Incisione della placca con innesto", d.complessa ? "Deformità complessa o pene già accorciato: la plicatura non basta o accorcerebbe troppo." : "Oltre 60°: la plicatura accorcerebbe troppo.", [["Cosa fare", [`<b>Serve una buona erezione prima</b>: l'innesto può peggiorarla, fino a metà dei casi. Se è incerta, pensa alla protesi.${rif("srh")}`, `<b>Niente innesti sintetici.</b>${rif("srh")} Nessun altro materiale è chiaramente migliore.`, `<b>I 60° non sono un limite netto</b>: nessuno studio li ha verificati.${rif("srh")}`, COLL, PRIMA, CONSENSO].filter(Boolean)]], passi, avvisi];
            return ["viola", "Plicatura o Nesbit", "Curvatura fino a 60°, senza deformità complesse e con erezione valida.", [["Cosa fare", [`<b>Accorciamento del lato convesso</b>: raddrizza in oltre 85 casi su 100. Nessuna tecnica è chiaramente migliore.${rif("srh")}`, COLL, PRIMA, CONSENSO].filter(Boolean)]], passi, avvisi];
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
    const daIndirizzo = () => {
        const [nome, ...dati] = location.hash.slice(1).split("&"), e = document.querySelector(`input[name=problema][value="${nome.replace(/\W/g, "")}"]`);
        if (e) e.checked = true;
        //I valori dello spermiogramma arrivano da spermiogramma.html dopo il cancelletto: non lasciano il telefono
        dati.map(x => x.split("=")).forEach(([k, v]) => {
            if (["volume", "conc", "motili", "progressiva", "forme"].includes(k) && /^\d+(\.\d+)?$/.test(v)) $(k).value = v.replace(".", ",");
            if (["varicocele", "deferente", "prende-t"].includes(k)) $(k).checked = true;
        });
        return !!e;
    };
    daIndirizzo();
    addEventListener("hashchange", () => { if (daIndirizzo()) aggiorna(); });
    document.querySelector("form").addEventListener("input", aggiorna);
    document.querySelector("form").addEventListener("submit", e => e.preventDefault());
    $("svuota").addEventListener("click", () => { const p = scelto("problema"); document.querySelector("form").reset(); document.querySelector(`input[name=problema][value=${p}]`).checked = true; aggiorna(); scrollTo(0, 0); });
    $("stampa").addEventListener("click", () => print());
    aggiorna();
}
