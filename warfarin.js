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
    if (inr >= 5) {                                          //dose con cui riprendere: -10-20% (SIMG-FCSA). Non proposta se la causa è passeggera o la terapia è appena iniziata
        const dose = quarti && !causa && !inizio ? nuovaDose(quarti, -1, 10, 20, passo) : null;
        return { esito: inr > 10 ? "oltre10" : inr > 8 ? "oltre8" : inr > 6 ? "oltre6" : "oltre5", dose };
    }
    const x = Math.round((inr - target) * 100) / 100, lieve = Math.abs(x) <= 1 && Math.abs(x) > 0.5;
    if (inizio) return { esito: "inizio", alto: x > 0.5 };
    if (Math.abs(x) <= 0.5) return { esito: "invariata" };
    if (lieve && !causa && stabile == null) return { esito: "serve-stabile" };
    const salta = x > 1.5 ? 1 : x > 1 ? 0.5 : 0;             //0,5 = dimezzata o saltata
    if (causa || (lieve && stabile)) return { esito: "aspetta", salta, basso: x < 0, motivo: causa ? "causa" : "isolato" };
    if (!quarti) return { esito: "manca-dose" };
    const [segno, min, max] = x < -1 ? [1, 10, 20] : x < 0 ? [1, 5, 10] : x <= 1 ? [-1, 5, 10] : [-1, 10, 20];
    const dose = nuovaDose(quarti, segno, min, max, passo);
    return { esito: "cambia", segno, min, max, salta, dose };
}

const FONTI_WARFARIN = [
    ["chest", "Holbrook A et al. Evidence-based management of anticoagulant therapy. CHEST 2012;141(2 Suppl):e152S–84S. INR isolato fuori fascia racc. 3.2, p. e161; eparina racc. 3.3; fascia 2–3 racc. 4.1; vitamina K racc. 9.1, p. e173–4; emorragia grave racc. 9.3.", "https://pmc.ncbi.nlm.nih.gov/articles/PMC3278055/", true],
    ["cfp", "Dumont Z, Mordasiewicz M, Kosar L, Schuster B. Warfarin: its highs and lows. Can Fam Physician 2013;59(8):856–860. Schema per fascia di INR: tabella 2, p. 858, su dati della University of Wisconsin-Madison.", "https://www.cfp.ca/content/59/8/856", true],
    ["uw", "UW Health. Ambulatory Warfarin Management Guideline, maggio 2021. Dosi per fascia di INR: tabelle 6 e 7, p. 2–3. Interazioni: tabella 11, p. 4.", "https://bynder.uwhealth.org/m/64c31419dcfcc54c/original/Ambulatory-Warfarin-Management-Guideline.pdf", true],
    ["rcp", "Coumadin, riassunto delle caratteristiche del prodotto, Teofarma, novembre 2021. Fasce di INR: p. 3. Interazioni: p. 13.", "https://www.teofarmasrl.it/wp-content/uploads/2021/02/IT_Coumadin_RCP_11-2021.pdf", true],
    ["fcsa", "Consensus SIMG-FCSA sulle corrette procedure di anticoagulazione, 2018. INR alto p. 28–29; controlli p. 27; emorragie p. 33–35; interazioni p. 55–59.", "https://simg.it/documenti/pdf/doc_finale_simg_fcsa_febbraio_2018.pdf", true],
    ["ash", "Witt DM, Nieuwlaat R, Clark NP, et al. American Society of Hematology 2018 guidelines for management of venous thromboembolism: optimal management of anticoagulation therapy. Blood Adv 2018;2(22):3257–3291. INR alto ed emorragia grave: racc. 16–17.", "https://doi.org/10.1182/bloodadvances.2018024893", true]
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
    riempiRif(rif);

    const mostra = (colore, titolo, testo, corpo) => {
        $("decisione").className = "decisione " + colore;
        $("decisione").innerHTML = `<h2>${titolo}</h2><p>${testo}</p>`;
        $("corpo").innerHTML = corpo || "";
    };
    const sezione = (t, voci) => `<section><h2>${t}</h2>${elenco(voci)}</section>`;
    const CAUSE = sezione("Perché l'INR è cambiato", [
        "<b>Dosi saltate o doppie</b>: è la prima cosa da chiedere.",
        `<b>Antibiotici e antifungini</b>: cotrimossazolo, metronidazolo, chinoloni, amoxicillina, ceftriaxone e fluconazolo aumentano l'effetto. La rifampicina lo riduce.${rif("fcsa")}`,
        `<b>Altri farmaci che lo aumentano</b>: amiodarone, paracetamolo e tramadolo.${rif("fcsa")} I FANS vanno evitati: fanno sanguinare anche con l'INR giusto.${rif("chest", "fcsa")}`,
        `<b>Ogni farmaco iniziato o sospeso</b> richiede controlli più frequenti.${rif("fcsa")} Con un antibiotico, dopo 2–3 giorni e alla fine del ciclo.${rif("uw:4")}`,
        `<b>Cotrimossazolo, metronidazolo, fluconazolo</b>: se puoi, scegli altro. Se servono, la UW Health riduce la dose settimanale di circa il 30%; col cotrimossazolo prima di iniziare. Concordalo col centro.${rif("uw:4")}`,
        `<b>Lo alzano anche</b>: diarrea, febbre, alcol, cambi di dieta, malattie del fegato e della tiroide.${rif("fcsa")}`,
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

        const saltaTesto = { 0: null, 0.5: `<b>Dimezza o salta la prossima dose</b>, una sola volta. Saltala se il rischio di sanguinare è alto.${rif("fcsa")}`, 1: `<b>Salta la prossima dose</b>, una sola volta.${rif("fcsa", "cfp")}` };

        if (p.esito === "emergenza") return mostra("rosso", "Emergenza: antagonizza e chiama", `Emorragia grave: in un organo critico (cervello, retroperitoneo), oppure emoglobina scesa di almeno 2 g/dl o almeno 2 unità trasfuse.${rif("fcsa")}`,
            sezione("Cosa fare subito", [
                "<b>Chiama anestesista ed ematologo adesso</b>. Se sei fuori dall'ospedale, 118.",
                "<b>Sospendi il warfarin</b>. Due accessi venosi, INR, emocromo, gruppo e prove crociate.",
                `<b>Vitamina K ev lenta</b>: 5–10 mg, in infusione. L'anafilassi è rara, ma per questo va data piano.${rif("chest")} L'obiettivo è un INR sotto 1,5.${rif("fcsa")}`,
                `<b>Complesso protrombinico a 4 fattori</b>: preferito al plasma.${rif("chest", "ash")} La dose dipende da peso e INR: concordala con l'ematologo.`,
                "<b>Ematuria con coaguli</b>: catetere a tre vie e lavaggio, mentre arriva l'aiuto."])
            + "<p class=\"attenzione\"><b>Con una valvola meccanica</b> antagonizza lo stesso se è in pericolo di vita, ma coinvolgi subito il cardiologo.</p>");
        if (p.esito === "sanguina") return mostra("rosso", inr == null ? "INR urgente" : p.alto ? "Sospendi e chiama il centro oggi" : "Cerca la causa del sanguinamento", "Emorragia minore: epistassi, gengive, ematuria senza coaguli né instabilità.",
            sezione("Cosa fare subito", [
                inr == null ? "<b>INR ed emocromo adesso</b>." : p.alto ? `<b>Non prendere la prossima dose</b> e riporta presto l'INR nella fascia, anche con vitamina K per bocca se serve. Decidila col centro.${rif("fcsa")}` : `<b>L'INR non è alto</b>: cerca una causa locale e mantieni l'INR nella fascia.${rif("fcsa")}`,
                "<b>Ripeti INR ed emocromo entro 24 ore</b>.",
                `<b>Se è ematuria</b>: se continua con l'INR rientrato, valuta di normalizzarlo.${rif("fcsa")} Va indagata comunque, anche con l'INR alto.`,
                "<b>Se peggiora</b>, compaiono coaguli, ritenzione o instabilità: pronto soccorso."]));
        if (p.esito === "manca") return mostra("", male ? "Controlla l'INR" : "Inserisci l'INR", male ? "Il valore non è plausibile." : "La decisione compare qui.");
        if (/^oltre/.test(p.esito)) {
            const meno = p.dose ? `${it(p.dose.quarti * MG)} mg a settimana (−${Math.round(Math.abs(p.dose.percento))}%)` : "";
            const riprendi = $("causa").checked ? "<b>La dose con cui riprendere</b> decidila col centro: se la causa è passeggera può tornare quella di prima."
                : `<b>Riprendi con una dose ridotta del 10–20%</b>${p.dose ? `: circa ${meno}` : ""}.${rif("fcsa")}`;
            const nuovaSettimana = p.dose ? `<section><h2>Settimana alla ripresa</h2><p class="aiuto">Compresse da 5 mg. In giallo i giorni che cambiano.</p>${settimana(distribuisci(p.dose.quarti, passo), vecchi)}</section>` : "";
            if (p.esito === "oltre10") return mostra("rosso", "Sospendi e chiama subito", `INR ${it(inr)}, sopra 10. Ripeti il prelievo, ma non aspettarlo per fermare il warfarin.`,
                sezione("Cosa fare subito", ["<b>Sospendi il warfarin</b>.", `<b>Vitamina K per bocca</b>, anche se non sanguina.${rif("chest")} 3–5 mg secondo il consenso italiano per INR sopra 8.${rif("fcsa")}`, "<b>INR ogni 24 ore</b> finché non è rientrato.", "<b>Chiama ematologo o centro anticoagulazione</b>: quando e con che dose riprendere lo decidono loro."]) + CAUSE);
            if (p.esito === "oltre5") return mostra("rosso", "Salta una dose e senti il centro oggi", `INR ${it(inr)}, senza sanguinamento.`,
                sezione("Cosa fare subito", [`<b>Sospendi per un giorno</b>.${rif("fcsa")}`, riprendi, `<b>Ricontrolla l'INR dopo 4–7 giorni</b>.${rif("fcsa")} Prima, se è fragile o la causa è ancora presente.`, `<b>Niente vitamina K</b> di routine.${rif("chest", "ash")}`]) + nuovaSettimana + CAUSE);
            return mostra("rosso", "Sospendi e chiama il centro oggi", `INR ${it(inr)}, senza sanguinamento.`,
                sezione("Cosa fare subito", [`<b>Sospendi per un giorno e ripeti l'INR domani</b>.${rif("fcsa")}`,
                    `<b>Vitamina K per bocca: le fonti non concordano</b>. Il consenso italiano prevede ${p.esito === "oltre8" ? "2 mg, fino a 3–5 sopra 8" : "2 mg"};${rif("fcsa")} CHEST e ASH la sconsigliano di routine fino a 10: abbassa prima l'INR, ma non riduce le emorragie.${rif("chest", "ash")} Decidila col centro.`,
                    `<b>Se domani è ancora alto</b>, non riprendere: richiama il centro.`, riprendi]) + nuovaSettimana + CAUSE);
        }
        if (p.esito === "inizio") return mostra("viola", "Segui lo schema di inizio", "Nelle prime settimane l'INR non è ancora stabile: queste regole non valgono.",
            sezione("Cosa fare", [p.alto ? "<b>INR già sopra la fascia</b>: chiama oggi il centro anticoagulazione prima della prossima dose." : "<b>Chiedi la dose al centro anticoagulazione</b>.", "<b>INR frequenti</b>, fino a due valori di fila nella fascia."]));
        if (p.esito === "invariata") return mostra("blu", "Non cambiare la dose", `INR ${it(inr)}, nella fascia ${fascia}.`,
            (quarti ? `<section><h2>Settimana</h2>${settimana(vecchi)}</section>` : "") + sezione("Prossimo controllo", [`<b>Se è stabile, dopo 4–6 settimane</b>.${rif("fcsa")} CHEST arriva fino a 12.${rif("chest")}`, "<b>Prima, se cambia un farmaco</b> o si ammala."]));
        if (p.esito === "serve-stabile") return mostra("", "Com'erano gli INR precedenti?", `INR ${it(inr)}: è poco fuori dalla fascia. Se prima era stabile non si cambia niente.`);
        if (p.esito === "manca-dose") return mostra("", "Inserisci la dose attuale", `INR ${it(inr)}, fuori dalla fascia ${fascia}. Serve la terapia della settimana.`);
        if (p.esito === "aspetta") return mostra("blu", p.salta === 1 ? "Salta una dose, poi come prima" : "Non cambiare la dose", `INR ${it(inr)}. ` + (p.motivo === "causa" ? "C'è una causa temporanea: correggi quella." : "Un solo valore, fuori di mezzo punto al massimo: di solito rientra da solo."),
            sezione("Cosa fare", [saltaTesto[p.salta], p.motivo === "causa" ? "<b>Ricontrolla l'INR entro una settimana</b>. Con un antibiotico in corso, dopo 2–3 giorni." : `<b>Ricontrolla l'INR entro 1–2 settimane</b>.${rif("chest")}`, "<b>Se è ancora fuori</b>, torna qui e indica che non è stabile."].filter(Boolean))
            + (quarti ? `<section><h2>Settimana, invariata</h2>${settimana(vecchi)}</section>` : "") + CAUSE);

        //cambia
        const verso = p.segno > 0 ? "Aumenta" : "Riduci", fonte = p.segno > 0 || p.max <= 10 ? rif("cfp", "uw") : rif("fcsa");
        const passi = [saltaTesto[p.salta], `<b>Ricontrolla l'INR ${"entro 1 settimana"}</b>.${p.segno > 0 ? "" : rif("fcsa")}`];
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
