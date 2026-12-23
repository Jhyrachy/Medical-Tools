/* IPSS: calcolo del punteggio e lettura del risultato. */
//chiave, domanda, gruppo: S svuotamento, R riempimento
const DOMANDE_IPSS = [
    ["q1", "Dopo aver urinato, ha avuto la sensazione di non aver svuotato del tutto la vescica?", "S"],
    ["q2", "Ha dovuto urinare di nuovo meno di due ore dopo?", "R"],
    ["q3", "Il getto si è interrotto ed è ripartito più volte?", "S"],
    ["q4", "Ha fatto fatica a rimandare quando sentiva lo stimolo?", "R"],
    ["q5", "Il getto era debole?", "S"],
    ["q6", "Ha dovuto spingere o sforzarsi per iniziare?", "S"],
    ["q7", "Quante volte si è alzato di notte per urinare?", "R"]
];
const FREQUENZE = ["Mai", "Meno di 1 su 5", "Meno della metà", "Circa la metà", "Più della metà", "Quasi sempre"], NOTTI = ["0", "1", "2", "3", "4", "5 o più"];
const VITA = ["Molto contento", "Contento", "Abbastanza soddisfatto", "Così così", "Abbastanza insoddisfatto", "Scontento", "Malissimo"];
const PMC = "https://pmc.ncbi.nlm.nih.gov/articles/";
const FONTI_IPSS = [
    ["luts", "EAU Guidelines on the Management of Non-neurogenic Male Lower Urinary Tract Symptoms (LUTS), aggiornamento marzo 2026.", "https://uroweb.org/guidelines/management-of-non-neurogenic-male-luts", "passaggi"],
    ["residuo", "Lammers HA, Teunissen TAM, Bor H, et al. No Relationship Between the International Prostate Symptom Score and Post-Void Residual Volume in Primary Care. Res Rep Urol 2020;12:167–174. doi:10.2147/RRU.S241961.", PMC + "PMC7211310/", "passaggi"],
    ["mid", "Wiemer L, Lehmacher W, Schönburg S, et al. Defining the Minimal Important Difference in International Prostate Symptom Score for Men with Lower Urinary Tract Symptoms Using a Patient-centered Anchor Measure. Eur Urol Open Sci 2025;81. doi:10.1016/j.euros.2025.09.003.", PMC + "PMC12509103/", true]
];

/* d: q1–q7 da 0 a 5, vita da 0 a 6, prima (IPSS precedente), segnali (elenco) */
function valutaIPSS(d) {
    const r = DOMANDE_IPSS.map(q => d[q[0]]), mancano = r.filter(x => x == null).length, somma = g => DOMANDE_IPSS.reduce((t, q) => t + (q[2] === g ? d[q[0]] || 0 : 0), 0);
    if (mancano) return { mancano };
    const S = somma("S"), R = somma("R"), totale = S + R, grado = totale <= 7 ? "lieve" : totale <= 19 ? "moderato" : "grave";
    //In proporzione al massimo di ciascun gruppo: 20 e 15 punti
    const a = S / 20, b = R / 15, prevale = Math.abs(a - b) < 0.15 ? "misti" : a > b ? "svuotamento" : "riempimento";
    const cambio = d.prima == null ? null : totale - d.prima, soglia = d.prima == null ? null : d.prima >= 20 ? 8 : 4;
    const esito = cambio == null ? null : cambio <= -soglia ? "meglio" : cambio >= soglia ? "peggio" : "uguale";
    return { mancano: 0, totale, S, R, grado, prevale, cambio, soglia, esito, notti: d.q7 >= 2 };
}

if (typeof module !== "undefined") module.exports = { DOMANDE_IPSS, valutaIPSS };

if (typeof document !== "undefined") {
    const $ = id => document.getElementById(id), rif = creaRif(FONTI_IPSS), scelto = n => { const e = document.querySelector(`input[name=${n}]:checked`); return e ? Number(e.value) : null; };
    const SEGNALI = { sangue: ["Sangue nelle urine", "<b>Sangue nelle urine</b>: cistoscopia e studio delle alte vie, prima di attribuirlo alla prostata."], febbre: ["Febbre o bruciore", "<b>Infezione</b>: esame urine e urinocoltura. Il punteggio va rifatto dopo la cura."], ritenzione: ["Non urina, o ha avuto una ritenzione", "<b>Ritenzione</b>: misura il residuo adesso e svuota la vescica se è piena."], letto: ["Perde urina nel sonno", "<b>Perdita di urina nel sonno</b>: pensa a una ritenzione cronica. Residuo, creatinina, ecografia renale."], neuro: ["Malattia neurologica, o disturbi a gambe e retto", "<b>Causa neurologica</b>: se è comparsa di colpo con debolezza alle gambe, è un'urgenza."], prostata: ["PSA alto o prostata sospetta", "<b>Sospetto tumore</b>: studia prima quello."] };
    const DOVE = { sangue: ` <a href="ematuria.html">Apri ematuria.</a>`, ritenzione: ` <a href="ritenzione.html">Apri ritenzione.</a>`, prostata: ` <a href="prostata.html">Apri il rischio di tumore della prostata.</a>` };
    const voci = (nome, v) => v.map((x, i) => `<label><input type="radio" name="${nome}" value="${i}"><span>${x}</span></label>`).join("");
    $("domande").innerHTML = DOMANDE_IPSS.map((q, i) => `<fieldset><legend>${i + 1}. ${q[1]}</legend><div class="scelte">${voci(q[0], q[0] === "q7" ? NOTTI : FREQUENZE)}</div></fieldset>`).join("") + `<fieldset><legend>8. Se dovesse restare così per tutta la vita, come si sentirebbe?</legend><div class="scelte">${voci("vita", VITA)}</div></fieldset>`;
    $("segnali").innerHTML = Object.keys(SEGNALI).map(k => `<label class="spunta"><input type="checkbox" id="s-${k}"><span>${SEGNALI[k][0]}</span></label>`).join("");
    function aggiorna() {
        const d = { vita: scelto("vita") }, p = numero($("prima").value), male = p != null && (isNaN(p) || p < 0 || p > 35 || p % 1);
        DOMANDE_IPSS.forEach(q => { d[q[0]] = scelto(q[0]); });
        $("prima-stato").textContent = male ? "Da 0 a 35" : "";
        for (const [k, max] of [["residuo", 3000], ["volume", 500]]) {
            const x = numero($(k).value), no = x != null && (isNaN(x) || x < 0 || x > max);
            $(k + "-stato").textContent = no ? `Da 0 a ${max}` : "";
            d[k] = no ? null : x;
        }
        d.prima = male ? null : p;
        const r = valutaIPSS(d), segni = Object.keys(SEGNALI).filter(k => $("s-" + k).checked);
        const titolo = r.mancano ? (r.mancano === 7 ? "Rispondi alle domande" : `Mancano ${r.mancano === 1 ? "una risposta" : r.mancano + " risposte"}`) : `IPSS ${r.totale} su 35: ${r.grado}`;
        const testo = r.mancano ? "Riguardano l'ultimo mese. Il punteggio compare quando ci sono tutte e sette." : `Disturbi ${r.prevale === "misti" ? "misti" : "soprattutto di " + r.prevale}.` + (d.vita == null ? " Manca la domanda sulla qualità di vita." : ` Qualità di vita ${d.vita} su 6: ${VITA[d.vita].toLowerCase()}.`);
        $("decisione").className = "decisione" + (r.mancano ? "" : r.grado === "lieve" ? " blu" : " viola");
        $("decisione").innerHTML = `<h2>${titolo}</h2><p>${testo}</p>`;
        $("avvisi").innerHTML = segni.map(k => `<li>${SEGNALI[k][1]}${DOVE[k] || ""}</li>`).join("");
        const sez = [];
        if (!r.mancano) {
            sez.push(["I due gruppi", [`<b>Svuotamento: ${r.S} su 20</b>. Residuo, getto intermittente o debole, sforzo.${rif("residuo")}`, `<b>Riempimento: ${r.R} su 15</b>. Frequenza, urgenza, notte.${rif("residuo")}`]]);
            sez.push(["Cosa fare adesso", [`<b>Sempre</b>: esplorazione rettale, esame urine, residuo dopo minzione, farmaci che prende.${rif("luts:10/11/13")}`, `<b>Misura il residuo comunque</b>: il punteggio non lo fa prevedere.${rif("residuo")}`, r.prevale !== "svuotamento" && `<b>Diario minzionale di almeno 3 giorni</b>: distingue vescica iperattiva da troppa urina prodotta.${rif("luts:11")}`, r.notti && `<b>Si alza almeno 2 volte</b>: cerca liquidi la sera, diuretici, edemi, apnee, diabete.${rif("luts:60/64")}`, r.prevale !== "riempimento" && `<b>Flussometria</b> prima di farmaci o intervento, con almeno 150 ml urinati.${rif("luts:14")}`, d.vita != null && (d.vita <= 2 && r.grado === "lieve" ? "<b>Lo disturba poco</b>: rassicura, consigli su liquidi e caffeina, rivedilo." : d.vita >= 4 && "<b>Lo disturba molto</b>: parla di terapia anche se il punteggio non è alto.")].filter(Boolean)]);
            const alto = d.residuo > 150, grossa = d.volume > 40, T = [];
            if (r.grado === "lieve") T.push(`<b>Poco disturbo: vigile attesa</b>, con controllo a 6 mesi e poi ogni anno.${rif("luts:91")}`, `<b>Consigli</b>: meno liquidi la sera, meno caffeina e alcol, doppia minzione.${rif("luts:20")}`);
            else {
                T.push(`<b>Alfa-litico</b>: di solito il primo farmaco, agisce in ore o giorni. Chiedi di cataratta da operare, pressione bassa, eiaculazione.${rif("luts:21/22")}`);
                T.push(grossa ? `<b>Aggiungi un inibitore della 5-alfa-reduttasi</b>: prostata oltre 40 ml. Serve qualche mese; il PSA si dimezza circa, quindi rifai il valore di base a 6 mesi.${rif("luts:23/32/91")}` : d.volume == null && `<b>Misura la prostata</b>: oltre 40 ml si aggiunge un inibitore della 5-alfa-reduttasi.${rif("luts:32")}`);
                if (r.prevale !== "svuotamento") T.push(alto ? `<b>Niente antimuscarinici</b>: il residuo supera 150 ml.${rif("luts:25/33")}` : `<b>Se resta l'urgenza</b>: antimuscarinico, ${d.residuo == null ? "<b>solo dopo aver misurato il residuo</b> (non oltre 150 ml)" : "con controllo del residuo"}, oppure mirabegron.${rif("luts:25/27/33")}`);
                T.push(`<b>Tadalafil 5 mg al giorno</b>: alternativa, soprattutto se c'è disfunzione erettile. Mai con i nitrati.${rif("luts:28")}`, `<b>Rivedilo dopo 4–6 settimane</b>, 12 se prende un inibitore della 5-alfa-reduttasi. Poi a 6 mesi e ogni anno.${rif("luts:91")}`);
            }
            if (alto) T.push("<b>Residuo oltre 150 ml</b>: ricontrollalo e fai creatinina ed ecografia renale.");
            sez.push([segni.length ? "Terapia, dopo aver chiarito gli avvisi qui sopra" : "Terapia", T.filter(Boolean)]);
            if (r.esito) sez.push(["Rispetto a prima", [`<b>${r.cambio > 0 ? "+" : ""}${r.cambio} punti</b>: ${{ meglio: "miglioramento che di solito il paziente avverte", peggio: "peggioramento rilevante", uguale: "variazione troppo piccola per essere sicura" }[r.esito]}. Partendo da un punteggio ${d.prima >= 20 ? "grave servono circa 8" : "lieve o moderato bastano circa 4"} punti.${rif("mid")}`]]);
        }
        $("corpo").innerHTML = sez.map(([t, v]) => `<section><h2>${t}</h2>${elenco(v)}</section>`).join("");
    }
    $("fonti").innerHTML = elencoFonti(FONTI_IPSS);
    riempiRif(rif);
    document.querySelector("form").addEventListener("input", aggiorna);
    document.querySelector("form").addEventListener("submit", e => e.preventDefault());
    $("svuota").addEventListener("click", () => { document.querySelector("form").reset(); aggiorna(); scrollTo(0, 0); });
    $("stampa").addEventListener("click", () => print());
    aggiorna();
}
