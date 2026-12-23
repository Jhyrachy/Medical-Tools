/* Tumore del testicolo: stadio UICC 2025, prognosi IGCCCG, terapia e controlli EAU 2026. */
const FONTI_TESTICOLO = [
    ["eau", "EAU Guidelines on Testicular Cancer, aggiornamento limitato marzo 2026.", "https://uroweb.org/guidelines/testicular-cancer", "passaggi"],
    ["srh", "EAU Guidelines on Sexual and Reproductive Health, aggiornamento limitato marzo 2026.", "https://uroweb.org/guidelines/sexual-and-reproductive-health", "passaggi"]
];
//ldh in multipli del limite superiore
const categoriaS = m => m.afp > 10000 || m.hcg > 50000 || m.ldh > 10 ? 3 : m.afp >= 1000 || m.hcg >= 5000 || m.ldh >= 1.5 ? 2 : 1;
//pT: is,1,2,3,4; n 0–3; m "0","a","b"; s null o 0–3
function stadio({ pT, n, m, s }) {
    if (m === "b") return "IIIC";
    if (m === "a") return s == null ? "III" : ["IIIA", "IIIA", "IIIB", "IIIC"][s];
    if (n) return s == null ? "II" : s === 2 ? "IIIB" : s === 3 ? "IIIC" : "II" + "ABC"[n - 1];
    if (s == null) return pT === "is" ? "" : "I";
    if (s > 0) return "IS";
    return pT === "is" ? "0" : pT === "1" ? "IA" : "IB";
}
function igcccg({ tipo, m, s, mediastino }) {
    if (tipo === "sem") return m === "b" ? 1 : 0;
    if (mediastino || m === "b" || s === 3) return 2;
    return s == null ? null : s === 2 ? 1 : 0;
}

if (typeof module !== "undefined") module.exports = { categoriaS, stadio, igcccg };

if (typeof document !== "undefined") {
    const rif = creaRif(FONTI_TESTICOLO);
    const VISITE = {
        sem: [["Marcatori e visita", "2 volte", "2 volte", "2 volte", "1 volta"], ["TC o risonanza addome-pelvi", "2 volte", "2 volte", "a 36 mesi", "a 60 mesi"], ["RX torace", "no", "no", "no", "no"]],
        non: lvi => [["Marcatori e visita", lvi ? "4 volte (alcuni esperti 6)" : "4 volte", "4 volte", "2 volte", "1–2 volte"], ["TC o risonanza addome-pelvi", "2 volte", lvi ? "a 18 e 24 mesi" : "a 24 mesi", "a 36 mesi*", "a 60 mesi*"], ["RX torace", "2 volte", "2 volte", lvi ? "1 volta" : "no", lvi ? "a 60 mesi" : "no"]],
        cura: [["Marcatori e visita", "4 volte", "4 volte", "2 volte", "2 volte"], ["TC o risonanza addome-pelvi", "1–2 volte", "a 24 mesi", "a 36 mesi", "a 60 mesi"], ["RX torace", "1–2 volte", "1 volta", "1 volta", "1 volta"], ["TC torace, se c'erano metastasi polmonari", "1–2 volte", "a 24 mesi", "", "a 60 mesi"]]
    };
    const calendario = (v, p, nota) => tabella(["", "Anno 1", "Anno 2", "Anno 3", "Anni 4–5"], v.map(r => [`<b>${r[0]}</b>`, ...r.slice(1)])) + elenco([`Sono i controlli minimi.${rif("eau:" + p)}`, nota].filter(Boolean));
    function sospetto() {
        return ["rosso", "Orchiectomia inguinale", "Prima: ecografia di entrambi i testicoli, marcatori, seme da conservare.", [], [
            ["Prima dell'intervento", [`<b>AFP, beta-hCG e LDH</b>, poi di nuovo dopo l'orchiectomia.${rif("eau:14")}`, `<b>Conservazione del seme</b>: proponila a tutti, prima di qualsiasi cura.${rif("eau:14")}`, `<b>Protesi testicolare</b>: offrila a tutti.${rif("eau:14")}`, `<b>TC torace, addome e pelvi con contrasto</b>. Niente PET né scintigrafia ossea.${rif("eau:14")}`, `<b>Risonanza encefalo</b> se hCG molto alta, molte metastasi polmonari o sintomi neurologici.${rif("eau:14")}`]],
            ["Quando cambiare strada", [`<b>Metastasi estese e pericolo di vita</b>: prima chemioterapia, poi orchiectomia. Chiama subito l'oncologo.${rif("eau:14")}`, `<b>Lesione probabilmente benigna</b>: valuta l'enucleazione con esame estemporaneo.${rif("eau:14")}`]],
            ["L'altro testicolo", [`<b>Biopsia</b> da discutere se il rischio è alto: criptorchidismo, volume sotto 12 ml, seme scarso.${rif("eau:13/14", "srh:140")}`, "<a href=\"misure.html#testicolo\">Calcola il volume dei testicoli</a>"]]]];
    }
    function dopo(S) {
        const tipo = S.v("tipo"), pT = S.v("pt"), m = S.v("m"), n = Number(S.v("n")), stato = S.v("marcatori"), lvi = S.c("lvi");
        S.mostra("valori", stato === "alti");
        S.mostra("gruppo-rete", tipo === "sem");
        S.mostra("gruppo-mediastino", tipo === "non");
        const val = { afp: S.n("afp"), hcg: S.n("hcg"), ldh: S.n("ldh") }, med = tipo === "non" && S.c("mediastino");
        if (!tipo || !pT || !stato) return ["", "Completa istologia, pT e marcatori", "I marcatori sono quelli dopo l'orchiectomia.", [], []];
        const vuoti = stato === "alti" && val.afp == null && val.hcg == null && val.ldh == null, s = stato === "normali" ? 0 : stato === "alti" && !vuoti ? categoriaS({ afp: val.afp || 0, hcg: val.hcg || 0, ldh: val.ldh || 0 }) : null;
        const st = stadio({ pT, n, m, s }), meta = n > 0 || m !== "0" || med, note = [], sez = [];
        if (vuoti) note.push("<b>Scrivi i valori dei marcatori</b>: senza, stadio e prognosi restano incompleti.");
        if (stato === "alti" && !vuoti && Object.values(val).includes(null)) note.push("<b>Marcatori incompleti</b>: quelli vuoti li considero normali.");
        if (tipo === "sem" && val.afp != null && stato === "alti" && val.afp > 20) note.push(`<b>AFP alta con seminoma</b>: sospetta una componente non seminomatosa. Fai rivedere l'istologia: prognosi e cura cambiano.${rif("eau:12")}`);
        if (pT !== "1" && pT !== "is" ? false : lvi) note.push("<b>L'invasione vascolare rende il tumore almeno pT2</b>: ricontrolla.");
        const metastatico = meta || s > 0, g = meta ? igcccg({ tipo, m, s, mediastino: med }) : null;
        if (!meta && s > 0) {
            sez.push(["Marcatori ancora alti", [`<b>Ripetili</b>: l'AFP si dimezza in 5–7 giorni, l'hCG in 1–3.${rif("eau:12")}`, `<b>Se non scendono come previsto</b>, probabilmente ci sono metastasi non visibili: oncologo.${rif("eau:9/12")}`, `<b>Controlla l'altro testicolo.</b>${rif("eau:9")}`]]);
        } else if (metastatico) {
            const P = tipo === "sem" ? [[89, 95], [79, 88]] : [[90, 96], [78, 89], [54, 67]];
            sez.push(["Prognosi IGCCCG", g == null ? ["<b>Servono i marcatori</b>, presi il giorno in cui inizia la chemioterapia."] : [`<b>${["Buona", "Intermedia", "Sfavorevole"][g]}</b>: a 5 anni liberi da progressione ${P[g][0]}%, vivi ${P[g][1]}%.${rif("eau:10")}`, `<b>Usa i marcatori del giorno in cui inizia la chemioterapia</b>, non quelli prima dell'intervento.${rif("eau:10")}`]]);
            const iia = !med && m === "0" && n === 1, iib = !med && m === "0" && n <= 2;
            sez.push(["Terapia, con l'oncologo", [
                tipo === "sem" && iib && `<b>Chemioterapia</b> o, in alternativa, radioterapia. Nel lungo periodo la radioterapia ha più secondi tumori e danni cardiovascolari.${rif("eau:32/33")}`,
                tipo === "sem" && !iib && `<b>BEP</b>: ${g === 1 ? "4 cicli" : "3 cicli"}.${rif("eau:33")}`,
                tipo === "non" && iia && s === 0 && `<b>Linfoadenectomia retroperitoneale</b> in un centro esperto. Se il linfonodo è sotto 2 cm, prima ripeti la stadiazione dopo 6 settimane.${rif("eau:32")}`,
                tipo === "non" && !(iia && s === 0) && g != null && `<b>${["BEP per 3 cicli, o EP per 4", "BEP per 4 cicli, o VIP per 4", "BEP per 4 cicli, o VIP per 4; più intensa se i marcatori scendono poco dopo il primo ciclo"][g]}</b>.${rif(g === 2 ? "eau:26/33" : "eau:26")}`,
                g === 2 && `<b>Centro ad alto volume.</b>${rif("eau:26")}`,
                tipo === "non" && `<b>Residui oltre 1 cm</b> dopo la chemioterapia, con marcatori normali: vanno tolti.${rif("eau:33")}`,
                tipo === "sem" && `<b>Residui oltre 3 cm</b>: PET, ad almeno 2 mesi dalla chemioterapia.${rif("eau:32")}`]]);
            if (g !== 2) sez.push(["Controlli dopo la remissione completa", calendario(VISITE.cura, "35")]);
        } else if (st === "0") sez.push(["Neoplasia in situ", ["<b>Le scelte</b> dipendono da fertilità e altro testicolo: sorveglianza, radioterapia locale o orchiectomia. Discutile in un centro esperto."]]);
        else if (s === 0) {
            const grande = tipo === "sem" && (S.n("dim") || 0) >= 4, rete = tipo === "sem" && S.c("rete"), fatt = [grande, rete].filter(Boolean).length;
            sez.push(["Cosa proporre", tipo === "sem" ? [
                `<b>Sorveglianza attiva</b>: è la scelta preferita, se verrà ai controlli.${rif("eau:16")}`, `<b>Rischio di recidiva a 5 anni</b>: ${fatt ? "15–20%, con almeno un fattore di rischio" : "6–8%, senza fattori di rischio"}. I fattori sono 4 cm o più e invasione della rete testis.${rif("eau:16")}`,
                fatt ? `<b>Alternativa</b>: un ciclo di carboplatino AUC 7. La recidiva scende al 9%.${rif("eau:16")}` : `<b>Nessuna terapia adiuvante</b> senza fattori di rischio.${rif("eau:16")}`, S.n("dim") == null && "<b>Scrivi il diametro</b> per una stima corretta.", `<b>Radioterapia adiuvante</b>: non di routine.${rif("eau:16")}`] : [
                lvi ? `<b>Un ciclo di BEP</b> o sorveglianza: con invasione vascolare la recidiva arriva al 50%. Spiega vantaggi e svantaggi.${rif("eau:18/19")}` : `<b>Sorveglianza attiva</b>, se verrà ai controlli: senza invasione vascolare la recidiva è intorno al 15%.${rif("eau:9/19")}`,
                !lvi && `<b>Un ciclo di BEP</b> se non può o non vuole seguire i controlli.${rif("eau:19")}`, `<b>Linfoadenectomia</b>: solo casi molto selezionati, oppure teratoma con componente somatica maligna.${rif("eau:19/20")}`]]);
            sez.push(["Controlli in sorveglianza", tipo === "sem" ? calendario(VISITE.sem, "34") : calendario(VISITE.non(lvi), "34", "* Consigliata da metà degli esperti.")]);
        } else sez.push(["Cosa manca", ["<b>Marcatori dopo l'orchiectomia</b>, poi torna qui."]]);
        sez.push(["Da non dimenticare", [`<b>Seme</b>: se non l'ha conservato, proponilo prima di chemioterapia, radioterapia o linfoadenectomia.${rif("eau:14")}`, `<b>Autopalpazione</b>: insegnala. Fratelli e figli devono saperlo.${rif("eau:14")}`, `<b>Negli anni</b>: pressione, colesterolo e testosterone.${rif("eau:35")}`]]);
        const nome = med ? "Tumore germinale del mediastino" : st === "" ? "Stadio da completare" : `Stadio ${st}`;
        return [g === 2 || m === "b" ? "rosso" : metastatico ? "viola" : "blu", nome, `${tipo === "sem" ? "Seminoma" : "Non seminoma"}, pT${pT} N${n} M${m === "0" ? 0 : "1" + m} ${s == null ? "SX" : "S" + s}.${rif("eau:8/9")}`, note, sez];
    }
    avviaPagina(FONTI_TESTICOLO, { dim: [0.1, 30], afp: [0, 1e7], hcg: [0, 1e8], ldh: [0.1, 100] }, S => {
        const q = S.v("quale");
        S.mostra("q-dopo", q === "dopo");
        return q === "dopo" ? dopo(S) : sospetto();
    });
}
