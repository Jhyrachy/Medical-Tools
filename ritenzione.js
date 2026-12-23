/* Ritenzione urinaria acuta e cronica: svuotare, sorvegliare, togliere il catetere. */
const FONTI_RITENZIONE = [
    ["fitz", "Fitzpatrick JM, Desgrandchamps F, Adjali K, et al. Management of acute urinary retention: a worldwide survey of 6074 men with benign prostatic hyperplasia. BJU Int 2012;109(1):88–95. doi:10.1111/j.1464-410X.2011.10430.x.", "https://pmc.ncbi.nlm.nih.gov/articles/PMC3272343/", "passaggi"],
    ["twoc", "Christensen VS, Skow M, Flottorp SA, et al. Immediate or delayed trial without catheter in acute urinary retention in males: A systematic review. BJUI Compass 2024;5(8):732–747. doi:10.1002/bco2.369.", "https://pmc.ncbi.nlm.nih.gov/articles/PMC11327489/", "passaggi"],
    ["relief", "Protocollo dello studio RELIEF: rimozione del catetere al giorno 3 o al giorno 14 dopo ritenzione urinaria acuta. PLoS One 2026;21(8). doi:10.1371/journal.pone.0354879.", "https://pmc.ncbi.nlm.nih.gov/articles/PMC13446707/", "passaggi"],
    ["luts", "EAU Guidelines on the Management of Non-neurogenic Male Lower Urinary Tract Symptoms (LUTS), aggiornamento marzo 2026.", "https://uroweb.org/guidelines/management-of-non-neurogenic-male-luts", "passaggi"],
    ["poliuria", "Rigonalli U, Sigg S, von Moos S, et al. Prevalence and Clinical Implications of Post-obstruction Hyperdiuresis Among Patients with Urinary Retention: A Mini Review. Eur Urol Open Sci 2025;73:68–70. doi:10.1016/j.euros.2025.01.017.", "https://pmc.ncbi.nlm.nih.gov/articles/PMC11879703/", true],
    ["rapida", "Etafy MH, Saleh FH, Ortiz-Vanderdys C, et al. Rapid versus gradual bladder decompression in acute urinary retention. Urol Ann 2017;9(4):339–342. doi:10.4103/0974-7796.216320.", "https://pmc.ncbi.nlm.nih.gov/articles/PMC5656958/", "passaggi"],
    ["cronica", "Odeyemi PO, Idowu NA. Comparison of post-decompressive haematuria in rapid versus gradual bladder decompression in patients with chronic urinary retention. J West Afr Coll Surg 2024;14(3):249–254. doi:10.4103/jwas.jwas_5_24.", "https://pmc.ncbi.nlm.nih.gov/articles/PMC11232780/", "passaggi"],
    ["donne", "Mevcha A, Drake MJ. Etiology and management of urinary retention in women. Indian J Urol 2010;26(2):230–235. doi:10.4103/0970-1591.65396.", "https://pmc.ncbi.nlm.nih.gov/articles/PMC2938548/", "passaggi"],
    ["anziane", "Sridhar R, Marantidis J, Cameron AP. Management of Urinary Retention in Older Women. Drugs Aging 2026;43(10):885–895. doi:10.1007/s40266-026-01323-8.", "https://pmc.ncbi.nlm.nih.gov/articles/PMC13672572/", "passaggi"]
];

/* d: sesso M/F, forma acuta/cronica, eta, volume ml, creat mg/dl, prostata ml, scatenante, ipss grave, ipp, neuro, trauma, coaguli, febbre, fallito, diuresi */
function valutaRitenzione(d) {
    const urgenza = ["neuro", "trauma", "coaguli"].find(k => d[k]) || null, uomo = d.sesso === "M";
    const contro = [];
    if (uomo) {
        if (d.eta >= 70) contro.push("70 anni o più");
        if (d.prostata >= 50) contro.push("prostata di 50 ml o più");
        if (d.volume >= 1000) contro.push("almeno 1000 ml usciti");
        if (d.lutsgravi) contro.push("disturbi urinari gravi prima");
        if (!d.scatenante) contro.push("nessuna causa scatenante");
    }
    //105 µmol/l = 1,19 mg/dl
    const reneAlto = d.creat != null && d.creat * 88.4 > 105, sorveglia = reneAlto || d.volume >= 1000 || d.forma === "cronica";
    const quadro = urgenza || (d.fallito ? "fallito" : !d.forma || !d.sesso ? "manca" : d.forma === "cronica" ? "cronica" : uomo ? "uomo" : "donna");
    return { quadro, contro, reneAlto, sorveglia };
}

if (typeof module !== "undefined") module.exports = { valutaRitenzione };

if (typeof document !== "undefined") {
    const $ = id => document.getElementById(id), rif = creaRif(FONTI_RITENZIONE), scelto = n => { const e = document.querySelector(`input[name=${n}]:checked`); return e ? e.value : ""; };
    const LIMITI = { eta: [18, 110], volume: [50, 6000], creat: [0.2, 25], prostata: [5, 500] };
    const TESTI = {
        neuro: ["rosso", "Urgenza neurologica", "Metti il catetere e chiama subito il neurochirurgo: serve una RM della colonna oggi."],
        trauma: ["rosso", "Non mettere il catetere alla cieca", "Prima uretrografia o cistoscopia. Se la vescica è piena, epicistostomia."],
        coaguli: ["rosso", "Vescica piena di coaguli", "Serve un catetere grosso a tre vie con lavaggio a mano, non un catetere normale."],
        fallito: ["viola", "Non urina senza catetere", "Rimetti il catetere, poi scegli tra un secondo tentativo e l'intervento."],
        manca: ["", "Indica sesso e tipo di ritenzione", "Acuta: di colpo e dolorosa. Cronica: vescica piena, poco o niente dolore."],
        cronica: ["viola", "Svuota, sorveglia, non togliere subito il catetere", "Prima deve stabilizzarsi la creatinina."],
        uomo: ["viola", "Catetere, alfa-litico, prova dopo 2–3 giorni", "Svuota subito, poi togli il catetere quando il farmaco ha fatto effetto."],
        donna: ["viola", "Svuota e cerca la causa", "Nella donna la ritenzione è rara: va sempre spiegata."]
    };
    const giorno = (data, n) => { const x = new Date(data + "T12:00"); x.setDate(x.getDate() + n); return x.toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" }); };

    function aggiorna() {
        const d = { sesso: scelto("sesso"), forma: scelto("forma") };
        for (const k in LIMITI) {
            const x = numero($(k).value), male = x != null && (isNaN(x) || x < LIMITI[k][0] || x > LIMITI[k][1]);
            $(k + "-stato").textContent = male ? `Da ${String(LIMITI[k][0]).replace(".", ",")} a ${LIMITI[k][1]}` : "";
            d[k] = male ? null : x;
        }
        ["neuro", "trauma", "coaguli", "febbre", "fallito", "scatenante", "lutsgravi", "ipp", "diuresi"].forEach(k => { d[k] = $(k).checked; });
        $("solo-uomo").hidden = d.sesso === "F";
        const r = valutaRitenzione(d), q = r.quadro, [c, t, x] = TESTI[q], sez = [], avvisi = [], uomo = d.sesso === "M", data = $("data").value;
        $("decisione").className = "decisione " + c;
        $("decisione").innerHTML = `<h2>${t}</h2><p>${x}</p>`;
        if (d.diuresi) avvisi.push(`<b>Poliuria dopo lo svuotamento</b>: ricovera, controlla pressione, sodio, potassio e creatinina. Se è sveglio, che beva; vena se è instabile.${rif("poliuria")} Chiama l'internista se il sodio cambia o la pressione scende.`);
        if (d.febbre) avvisi.push(`<b>Febbre</b>: urinocoltura, emocolture, antibiotico subito. ${uomo ? "Pensa alla prostatite acuta. " : ""}<a href="antibiogramma.html">Antibiogramma</a>`);
        if (r.reneAlto && q !== "manca") avvisi.push(`<b>Creatinina alta</b>: ecografia renale e potassio adesso. <a href="emogas.html">Emogas e potassio</a>`);
        if (q === "coaguli") sez.push(["Cosa fare", [`<a href="ematuria.html#macro">Apri il percorso della macroematuria.</a>`]]);
        if (q === "neuro") sez.push(["Cosa cercare", ["<b>Sospetta cauda equina</b>: anestesia a sella, debolezza alle gambe, perdita di feci, dolore lombare."]]);
        if (q === "trauma") sez.push(["Cosa fare", ["<b>Uretrografia retrograda</b> dopo trauma, o con sangue al meato.", "<b>Se il catetere non passa</b>: niente forzature. Tentativo sotto visione, o epicistostomia ecoguidata."]]);
        if (!["manca", "neuro", "trauma", "coaguli", "fallito"].includes(q)) {
            sez.push(["Adesso", [
                q === "cronica" ? `<b>Svuota la vescica.</b> A quale velocità non è chiaro: in uno studio su 60 pazienti sanguinava il 50% con lo svuotamento rapido e il 23% con quello graduale.${rif("cronica")} Altri studi non trovano differenze.${rif("poliuria")}` : `<b>Svuota tutto subito</b>, senza chiudere a tappe: gli studi non mostrano differenze importanti.${rif("rapida", "poliuria")}`,
                "<b>Scrivi quanti ml escono</b> nei primi 15 minuti: decide i controlli dopo.",
                "<b>Esame urine e urinocoltura, creatinina, sodio, potassio.</b> Il PSA no: adesso può essere falsamente alto.",
                uomo ? `<b>Cerca la causa</b>: farmaci anticolinergici e decongestionanti, stipsi, prostatite, stenosi, coaguli, cause neurologiche.${rif("twoc")}` : `<b>Cerca la causa</b>: visita ginecologica e neurologica, infezione, prolasso, farmaci, interventi recenti, sling. Ecografia pelvica.${rif("donne", "anziane")}`]]);
            sez.push(["Sorveglianza", r.sorveglia ? [
                `<b>Diuresi ogni ora</b>: ${[r.reneAlto && "creatinina alta", d.volume >= 1000 && "volume grande", d.forma === "cronica" && "ritenzione cronica"].filter(Boolean).join(", ")}. Il rischio di poliuria sale con creatinina e volume.${rif("poliuria")}`,
                `<b>È poliuria</b> se supera 200 ml all'ora per 2 ore, o 3 litri in 24 ore.${rif("poliuria")}`,
                `<b>Liquidi</b>: nessun protocollo condiviso. Uno studio rimpiazza circa due terzi delle urine, in parte per bocca. Non inseguire tutto quello che esce.${rif("poliuria")}`,
                "<b>Ripeti sodio, potassio e creatinina</b> dopo 6–12 ore."] : [`<b>Rischio di poliuria più basso</b>, ma avvisa di tornare se urina moltissimo o gli gira la testa. È poliuria oltre 200 ml all'ora per 2 ore.${rif("poliuria")}`, (d.creat == null || d.volume == null) && "<b>Manca creatinina o volume</b>: aspettali prima di mandarlo a casa."].filter(Boolean)]);
        }
        if (q === "uomo") {
            sez.push(["Togliere il catetere", [
                `<b>Alfa-litico da subito</b>: quasi raddoppia le probabilità di riuscita (odds ratio 1,92).${rif("fitz")} Attento alla pressione bassa.${rif("luts:21/22")}`,
                `<b>Prova dopo 2–3 giorni</b>${data ? `: tra ${giorno(data, 2)} e ${giorno(data, 3)}` : ""}. Oltre 3 giorni non riesce di più e ci sono più complicanze.${rif("fitz")}`,
                `<b>È riuscita</b> se urina almeno 100 ml e ne restano non più di 200.${rif("relief")}`,
                `<b>In media riesce</b> in 6 uomini su 10.${rif("fitz")}`]]);
            const contro = r.contro.concat(d.ipp ? ["prostata che sporge oltre 10 mm in vescica"] : []);
            sez.push(["Cosa gioca contro", contro.length ? [`<b>In questo paziente</b>: ${contro.join(", ")}.${rif("fitz")}${d.ipp ? rif("luts:17") : ""}`, "<b>Prova lo stesso</b>, ma programma già il controllo urologico."] : ["<b>Nessun fattore sfavorevole</b> tra quelli inseriti."]]);
        }
        if (q === "donna") sez.push(["Togliere il catetere", [`<b>Prova quando la causa è corretta.</b> Se c'è stato un evento o un farmaco scatenante, spesso bastano 3–7 giorni di drenaggio.${rif("anziane")}`, `<b>Cateterismo intermittente</b>: buona alternativa, e mostra da solo quando la vescica riprende.${rif("donne")}`, "<b>Sling recente</b>: chi l'ha operata va sentito subito."]]);
        if (q === "cronica") sez.push(["Dopo", ["<b>Ecografia renale</b>: cerca l'idronefrosi.", "<b>Tieni il catetere</b> finché la creatinina non è stabile, poi decidi tra intervento, cateterismo intermittente o catetere fisso.", "<b>Esame urodinamico</b> se non è chiaro se la vescica si contrae ancora."]]);
        if (q === "fallito") sez.push(["Cosa fare", uomo ? [`<b>Secondo tentativo</b>: riesce in circa 3 uomini su 10.${rif("fitz")}`, `<b>Intervento programmato</b>: meglio che operare in urgenza. ${rif("fitz")}<a href="antibiogramma.html">Urinocoltura prima della TURP</a>`, "<b>Non operabile</b>: cateterismo intermittente, catetere o epicistostomia.", "<b>Prima di operare</b>: chiediti se la vescica si contrae. Se hai dubbi, esame urodinamico."] : [`<b>Cateterismo intermittente</b> e rivalutazione della causa.${rif("donne")}`, "<b>Esame urodinamico</b> se la causa non si trova."]]);
        $("avvisi").innerHTML = avvisi.map(y => `<li>${y}</li>`).join("");
        $("corpo").innerHTML = sez.map(([a, v]) => `<section><h2>${a}</h2>${elenco(v)}</section>`).join("");
    }
    $("fonti").innerHTML = elencoFonti(FONTI_RITENZIONE);
    riempiRif(rif);
    document.querySelector("form").addEventListener("input", aggiorna);
    document.querySelector("form").addEventListener("submit", e => e.preventDefault());
    $("svuota").addEventListener("click", () => { document.querySelector("form").reset(); aggiorna(); scrollTo(0, 0); });
    $("stampa").addEventListener("click", () => print());
    aggiorna();
}
