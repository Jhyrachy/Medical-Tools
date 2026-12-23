/* Warfarin: aggiustamento della dose settimanale in compresse da 5 mg.
   Parte 1: regole (senza pagina, si possono provare con node). Parte 2: fonti. Parte 3: interfaccia.
   Le dosi sono contate in quarti di compressa (1,25 mg). */

const MG = 1.25, GIORNI = ["Lunedì", "Martedì", "Mercoledì", "Giovedì", "Venerdì", "Sabato", "Domenica"];

//In quali giorni mettere le n frazioni che avanzano dopo la parte uguale per tutti
const DISTRIBUZIONE = [[0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 1, 0, 0, 0], [0, 1, 0, 0, 0, 1, 0], [0, 1, 0, 1, 0, 1, 0], [1, 0, 1, 0, 1, 0, 1], [1, 1, 0, 1, 0, 1, 1], [1, 1, 1, 0, 1, 1, 1]];

//passo: 1 = quarti, 2 = solo metà
function distribuisci(quarti, passo) {
    const frazioni = quarti / passo, base = Math.floor(frazioni / 7);
    return DISTRIBUZIONE[frazioni % 7].map(x => (x + base) * passo);
}

//Nuova dose con una variazione tra min e max per cento, la più vicina al centro. null se le compresse non lo permettono
function nuovaDose(attuale, segno, min, max, passo) {
    let meglio = null;
    for (let q = 0; q <= attuale * 1.5 + passo; q += passo) {
        const p = (q - attuale) / attuale * 100 * segno;
        if (p <= 0 || p > 20) continue;
        const fuori = p < min ? min - p : p > max ? p - max : 0, distanza = fuori * 100 + Math.abs(p - (min + max) / 2);
        if (!meglio || distanza < meglio.distanza) meglio = { quarti: q, percento: p * segno, distanza, fuori: fuori > 0 };
    }
    return meglio;
}

/* target: 2.5 o 3 (fascia ±0,5). sangue: "no", "minore", "maggiore".
   stabile: INR precedenti nella fascia, true/false/null. causa: motivo temporaneo. inizio: terapia iniziata da poco */
function pianoWarfarin({ inr, target, quarti, passo, sangue, stabile, causa, inizio }) {
    if (sangue === "maggiore") return { esito: "emergenza" };
    if (sangue === "minore") return { esito: "sanguina", alto: inr != null && inr > target + 0.5 };
    if (inr == null) return { esito: "manca" };
    if (inr > 10) return { esito: "oltre10" };
    if (inr >= 5) return { esito: inr > 8 ? "oltre8" : "oltre5" };
    const x = Math.round((inr - target) * 100) / 100, lieve = Math.abs(x) <= 1 && Math.abs(x) > 0.5;
    if (inizio) return { esito: "inizio", alto: x > 0.5 };
    if (Math.abs(x) <= 0.5) return { esito: "invariata" };
    if (lieve && !causa && stabile == null) return { esito: "serve-stabile" };
    const salta = x > 1.5 ? 1 : x > 1 ? 0.5 : 0;             //0,5 = da nessuna a una dose
    if (causa || (lieve && stabile)) return { esito: "aspetta", salta, basso: x < 0, motivo: causa ? "causa" : "isolato" };
    if (!quarti) return { esito: "manca-dose" };
    const [segno, min, max] = x < -1 ? [1, 10, 20] : x < 0 ? [1, 5, 10] : x <= 1.5 ? [-1, 5, 10] : [-1, 10, 15];
    const dose = nuovaDose(quarti, segno, min, max, passo);
    return { esito: "cambia", segno, min, max, salta, dose };
}

const FONTI_WARFARIN = [
    ["chest", "Holbrook A et al. Evidence-based management of anticoagulant therapy. CHEST 2012;141(2 Suppl):e152S–84S. INR isolato fuori fascia, vitamina K.", "https://pmc.ncbi.nlm.nih.gov/articles/PMC3278055/", false],
    ["cfp", "Warfarin tips & dosing nomograms. Canadian Family Physician 2013;59:856. INR basso.", "https://www.cfp.ca/content/59/8/856", false],
    ["uw", "UW Health. Ambulatory warfarin management guideline. INR tra 3 e 5.", "https://bynder.uwhealth.org/m/64c31419dcfcc54c/original/Ambulatory-Warfarin-Management-Guideline.pdf", false],
    ["fcsa", "Consensus SIMG-FCSA sulle corrette procedure di anticoagulazione, 2018. INR alto e controlli.", "https://simg.it/documenti/pdf/doc_finale_simg_fcsa_febbraio_2018.pdf", false],
    ["fcsamg", "FCSA. Guida alla terapia anticoagulante orale per medici di medicina generale. Vitamina K per bocca.", "https://www.praximedica.it/download/documenti/praximedica/terapia-anticoagulante-orale.pdf", false],
    ["ash", "American Society of Hematology. VTE: optimal management of anticoagulation, 2018 (guida tascabile). INR alto ed emorragia grave.", "https://www.hematology.org/-/media/hematology/files/education/clinicians/guidelines-quality/documents/ash-vte-anticoagulation-pocket-guide.pdf", false],
    ["rcp", "Coumadin, riassunto delle caratteristiche del prodotto, 2021. Fasce di INR, controlli quando cambiano i farmaci.", "https://www.teofarmasrl.it/wp-content/uploads/2021/02/IT_Coumadin_RCP_11-2021.pdf", false]
];

if (typeof module !== "undefined") module.exports = { distribuisci, nuovaDose, pianoWarfarin, FONTI_WARFARIN };

/* ---------- 3. Interfaccia ---------- */

if (typeof document !== "undefined") {
    const $ = id => document.getElementById(id), rif = creaRif(FONTI_WARFARIN);
    const scelto = nome => (document.querySelector(`input[name=${nome}]:checked`) || {}).value;
    const it = x => String(Math.round(x * 100) / 100).replace(".", ",");
    const FRAZIONI = ["", "¼", "½", "¾"];
    const compresse = q => q === 0 ? "niente" : [Math.floor(q / 4) || "", FRAZIONI[q % 4]].filter(Boolean).join(" e ");

    const opzioni = Array.from({ length: 17 }, (_, q) => `<option value="${q}">${q ? `${compresse(q)} (${it(q * MG)} mg)` : "niente"}</option>`).join("");
    $("tutti").innerHTML = "<option value=\"\">Scegli</option>" + opzioni;
    $("giorni").innerHTML = GIORNI.map((g, i) => `<label class="giorno" for="g${i}"><span>${g}</span><select id="g${i}">${opzioni}</select></label>`).join("");
    $("fonti").innerHTML = elencoFonti(FONTI_WARFARIN);

    const mostra = (colore, titolo, testo, corpo) => {
        $("decisione").className = "decisione " + colore;
        $("decisione").innerHTML = `<h2>${titolo}</h2><p>${testo}</p>`;
        $("corpo").innerHTML = corpo || "";
    };
    const sezione = (t, voci) => `<section><h2>${t}</h2>${elenco(voci)}</section>`;
    const CAUSE = sezione("Perché l'INR è cambiato", [
        "<b>Dosi saltate o doppie</b>: è la prima cosa da chiedere.",
        "<b>Antibiotici e antifungini</b>: cotrimossazolo, ciprofloxacina, levofloxacina, metronidazolo e fluconazolo lo alzano. La rifampicina lo abbassa.",
        `<b>Ogni farmaco iniziato o sospeso</b> richiede un INR in più.${rif("rcp")} Con un antibiotico, dopo 3–5 giorni e alla fine del ciclo.`,
        "<b>Lo alzano anche</b>: poco appetito, diarrea, febbre, alcol, scompenso cardiaco, malattie del fegato.",
        "<b>Lo abbassano</b>: più verdure a foglia verde del solito e integratori con vitamina K."]);

    function settimana(nuovi, vecchi) {
        return `<ol class="calendario">${nuovi.map((q, i) => `<li class="${vecchi && q !== vecchi[i] ? "forse" : q ? "prendi" : "salta"}"><strong>${GIORNI[i]}</strong><span class="dose">${q ? compresse(q) : "niente"}</span><span>${q ? it(q * MG) + " mg" : ""}</span></li>`).join("")}</ol>`;
    }

    function aggiorna() {
        const grezzo = numero($("inr").value), male = grezzo != null && !(grezzo >= 0.8 && grezzo <= 30), inr = male ? null : grezzo;
        $("inr-stato").textContent = male ? "da controllare" : ""; $("inr").setAttribute("aria-invalid", male);
        const vecchi = GIORNI.map((_, i) => Number($("g" + i).value)), quarti = vecchi.reduce((a, b) => a + b, 0);
        const passo = Number(scelto("passo")), target = Number(scelto("target")), sangue = scelto("sangue");
        const st = scelto("stabile"), stabile = st == null ? null : st === "1";
        $("totale").textContent = quarti ? `Totale: ${it(quarti * MG)} mg a settimana, ${compresse(quarti)} ${quarti <= 4 ? "compressa" : "compresse"}.${quarti * MG > 70 ? " È una dose alta: controlla di averla scritta giusta." : ""}` : "";

        const p = pianoWarfarin({ inr, target, quarti, passo, sangue, stabile, causa: $("causa").checked, inizio: $("inizio").checked });
        const fascia = `${it(target - 0.5)}–${it(target + 0.5)}`;
        $("percorso").innerHTML = percorso([
            ["Sanguinamento", { no: "Nessuno", minore: "Minore", maggiore: "Grave" }[sangue]],
            ["INR", inr == null ? "Da inserire" : `${it(inr)}, fascia ${fascia}`, inr == null],
            ["Causa temporanea", $("causa").checked ? "Sì: si corregge quella, non la dose" : "Nessuna segnalata", !$("causa").checked],
            ["INR precedenti", stabile == null ? "Non indicati" : stabile ? "Nella fascia" : "Già fuori fascia", stabile == null]]);
        $("avvisi").innerHTML = $("valvola").checked && inr != null && inr < target - 0.5 && sangue === "no" ? `<li><b>INR basso con valvola meccanica o trombosi recente.</b> Chiama oggi il cardiologo o il centro anticoagulazione: decidono loro se serve eparina. Negli altri casi, per un singolo INR basso, l'eparina di routine è sconsigliata.${rif("chest")}</li>` : "";

        const VITK = `<b>Vitamina K</b>: per CHEST e ASH non serve di routine fino a 10.${rif("chest", "ash")} La guida FCSA propone 2 mg per bocca,${rif("fcsamg")} utili se il rischio di sanguinare è alto. Decidila col centro.`;
        const saltaTesto = { 0: null, 0.5: `<b>Valuta di saltare una dose</b>, la prossima.${rif("uw")}`, 1: `<b>Salta la prossima dose</b>, una sola volta.${rif("uw")}` };

        if (p.esito === "emergenza") return mostra("rosso", "Emergenza: antagonizza e chiama", "Emorragia grave: cervello, addome, retroperitoneo, ematuria con shock o anemizzazione.",
            sezione("Cosa fare subito", [
                "<b>Chiama anestesista ed ematologo adesso</b>. Se sei fuori dall'ospedale, 118.",
                "<b>Sospendi il warfarin</b>. Due accessi venosi, INR, emocromo, gruppo e prove crociate.",
                `<b>Vitamina K ev lenta</b>: 5–10 mg, in infusione. Può dare anafilassi.${rif("ash", "fcsamg")}`,
                `<b>Complesso protrombinico a 4 fattori</b>: preferito al plasma.${rif("ash")} La dose dipende da peso e INR: concordala con l'ematologo.`,
                "<b>Ematuria con coaguli</b>: catetere a tre vie e lavaggio, mentre arriva l'aiuto."])
            + "<p class=\"attenzione\"><b>Con una valvola meccanica</b> antagonizza lo stesso se è in pericolo di vita, ma coinvolgi subito il cardiologo.</p>");
        if (p.esito === "sanguina") return mostra("rosso", inr == null ? "INR urgente" : p.alto ? "Sospendi e chiama il centro oggi" : "Cerca la causa del sanguinamento", "Emorragia minore: epistassi, gengive, ematuria senza coaguli né instabilità.",
            sezione("Cosa fare subito", [
                inr == null ? "<b>INR ed emocromo adesso</b>." : p.alto ? `<b>Non prendere la prossima dose</b> e riporta presto l'INR nella fascia. La vitamina K per bocca è un'opzione da decidere col centro.${rif("fcsa")}` : "<b>L'INR non è alto</b>: non spiega da solo il sanguinamento. Non cambiare la dose senza sentire il centro.",
                "<b>Ripeti INR ed emocromo entro 24 ore</b>.",
                "<b>L'ematuria va indagata comunque</b>, anche con l'INR alto: non attribuirla solo al warfarin.",
                "<b>Se peggiora</b>, compaiono coaguli, ritenzione o instabilità: pronto soccorso."]));
        if (p.esito === "manca") return mostra("", male ? "Controlla l'INR" : "Inserisci l'INR", male ? "Il valore non è plausibile." : "La decisione compare qui.");
        if (p.esito === "oltre10") return mostra("rosso", "Sospendi e chiama subito", `INR ${it(inr)}, sopra 10. Ripeti il prelievo, ma non aspettarlo per fermare il warfarin.`,
            sezione("Cosa fare subito", ["<b>Sospendi il warfarin</b>.", `<b>Vitamina K per bocca</b>, anche se non sanguina.${rif("chest")} 3–5 mg secondo il consenso italiano per INR sopra 8.${rif("fcsa")}`, "<b>INR ogni 24 ore</b> finché non è rientrato.", "<b>Chiama ematologo o centro anticoagulazione</b>: la nuova dose la decidono loro."]) + CAUSE);
        if (p.esito === "oltre8" || p.esito === "oltre5") return mostra("rosso", "Sospendi e chiama il centro oggi", `INR ${it(inr)}, senza sanguinamento. Qui non propongo una dose.`,
            sezione("Cosa fare subito", [`<b>Sospendi per 1–3 giorni</b>.${rif("fcsamg")}`, "<b>Ripeti l'INR dopo 24–48 ore</b>.", p.esito === "oltre8" ? `<b>Vitamina K</b>: il consenso italiano prevede fino a 3–5 mg per bocca sopra 8;${rif("fcsa")} CHEST e ASH non la usano di routine fino a 10.${rif("chest", "ash")} Decidila col centro.` : VITK, "<b>Riprendi solo quando l'INR è tornato vicino alla fascia</b>, con una dose più bassa decisa col centro.", "<b>Controlla il rischio di sanguinare</b>: età, cadute, tumori, insufficienza renale, antiaggreganti."]) + CAUSE);
        if (p.esito === "inizio") return mostra("viola", "Segui lo schema di inizio", "Nelle prime settimane l'INR non è ancora stabile: queste regole non valgono.",
            sezione("Cosa fare", [p.alto ? "<b>INR già sopra la fascia</b>: chiama oggi il centro anticoagulazione prima della prossima dose." : "<b>Chiedi la dose al centro anticoagulazione</b>.", "<b>INR frequenti</b>, fino a due valori di fila nella fascia."]));
        if (p.esito === "invariata") return mostra("blu", "Non cambiare la dose", `INR ${it(inr)}, nella fascia ${fascia}.`,
            (quarti ? `<section><h2>Settimana</h2>${settimana(vecchi)}</section>` : "") + sezione("Prossimo controllo", [`<b>Di solito entro 4 settimane</b>. Se è stabile da mesi, fino a 12.${rif("chest")}`, "<b>Prima, se cambia un farmaco</b> o si ammala."]));
        if (p.esito === "serve-stabile") return mostra("", "Com'erano gli INR precedenti?", `INR ${it(inr)}: è poco fuori dalla fascia. Se prima era stabile non si cambia niente.`);
        if (p.esito === "manca-dose") return mostra("", "Inserisci la dose attuale", `INR ${it(inr)}, fuori dalla fascia ${fascia}. Serve la terapia della settimana.`);
        if (p.esito === "aspetta") return mostra("blu", p.salta === 1 ? "Salta una dose, poi come prima" : "Non cambiare la dose", `INR ${it(inr)}. ` + (p.motivo === "causa" ? "C'è una causa temporanea: correggi quella." : "Un solo valore, fuori di mezzo punto al massimo: di solito rientra da solo."),
            sezione("Cosa fare", [saltaTesto[p.salta], p.motivo === "causa" ? "<b>Ricontrolla l'INR entro una settimana</b>. Con un antibiotico in corso, dopo 3–5 giorni." : `<b>Ricontrolla l'INR entro 1–2 settimane</b>.${rif("chest")}`, "<b>Se è ancora fuori</b>, torna qui e indica che non è stabile."].filter(Boolean))
            + (quarti ? `<section><h2>Settimana, invariata</h2>${settimana(vecchi)}</section>` : "") + CAUSE);

        //cambia
        const verso = p.segno > 0 ? "Aumenta" : "Riduci", fonte = p.segno > 0 ? rif("cfp") : rif("uw", "fcsa");
        const passi = [saltaTesto[p.salta], `<b>Ricontrolla l'INR ${p.segno > 0 ? "entro 1 settimana" : "dopo 4–7 giorni"}</b>.${p.segno > 0 ? "" : rif("fcsa")}`];
        if (!p.dose) return mostra("viola", `${verso} la dose, col centro`, `INR ${it(inr)}. Serve una variazione del ${p.min}–${p.max}%, ma con queste compresse il passo minimo supera il 20%.`, sezione("Cosa fare", [...passi, "<b>Chiedi al centro anticoagulazione</b> come ottenere la dose giusta."].filter(Boolean)) + CAUSE);
        const nuovi = distribuisci(p.dose.quarti, passo);
        mostra("viola", `${verso} a ${it(p.dose.quarti * MG)} mg a settimana`, `Prima ${it(quarti * MG)} mg: ${p.segno > 0 ? "+" : "−"}${Math.round(Math.abs(p.dose.percento))}%. INR ${it(inr)}, fascia ${fascia}.${p.salta === 1 ? " Prima salta una dose." : ""}`,
            `<section><h2>Nuova settimana</h2><p class="aiuto">Compresse da 5 mg. In giallo i giorni che cambiano.</p>${settimana(nuovi, vecchi)}</section>`
            + sezione("Cosa fare", [...passi, `<b>Variazione consigliata: ${p.min}–${p.max}%</b> della dose settimanale.${fonte}${p.dose.fuori ? ` Con queste compresse la più vicina è ${Math.round(Math.abs(p.dose.percento))}%.` : ""}`].filter(Boolean)) + CAUSE);
    }

    const modulo = document.querySelector("form");
    $("tutti").addEventListener("input", e => { if (e.target.value !== "") GIORNI.forEach((_, i) => { $("g" + i).value = e.target.value; }); });
    $("giorni").addEventListener("input", () => { $("tutti").value = ""; });
    modulo.addEventListener("input", aggiorna);
    modulo.addEventListener("submit", e => e.preventDefault());
    $("svuota").addEventListener("click", () => { modulo.reset(); aggiorna(); scrollTo(0, 0); });
    $("stampa").addEventListener("click", () => print());
    aggiorna();
}
