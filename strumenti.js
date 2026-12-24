/* Parti comuni ai percorsi decisionali: fonti numerate e lettura del modulo */

//fonti: [chiave, testo, indirizzo, letta]. letta = true: riscontrata sul testo completo; "passaggi": letti nell'originale solo i passaggi usati; false: solo estratti
//Una pagina che usa solo una parte dell'elenco dichiara le sue in <body data-fonti="srh,aua">
const fontiPagina = fonti => {
    const usate = typeof document !== "undefined" && document.body.dataset.fonti;
    return usate ? fonti.filter(f => usate.split(",").includes(f[0])) : fonti;
};

function creaRif(tutte) {
    const fonti = fontiPagina(tutte);
    //"eau:40/45" rimanda alla fonte "eau", pagine 40 e 45
    return (...chiavi) => "<sup class=\"rif\">" + chiavi.map(chiave => {
        const [k, pagine] = chiave.split(":");
        const i = fonti.findIndex(f => f[0] === k);
        if (i < 0) throw new Error("Fonte sconosciuta: " + k);
        return `<a href="#fonte-${i + 1}">${i + 1}${pagine ? `, p. ${pagine.split("/").join(", ")}` : ""}</a>`;
    }).join(chiavi.some(c => c.includes(":")) ? "; " : ",") + "</sup>";
}

function elencoFonti(tutte) {
    const fonti = fontiPagina(tutte);
    return "<ol class=\"elenco\">" + fonti.map((f, i) => `<li id="fonte-${i + 1}"><a href="${f[2]}">${f[1]}</a> ${f[3] === "passaggi" ? "<b>Letti nell'originale i passaggi usati qui.</b>" : f[3] ? "" : "Consultata solo su estratti: aprila prima di affidartici."}</li>`).join("") + "</ol>";
}

const elenco = voci => `<ul class="elenco">${voci.map(v => `<li>${v}</li>`).join("")}</ul>`;
const percorso = passi => `<ol class="percorso">${passi.map(p => `<li${p[2] ? " class=\"aperto\"" : ""}><b>${p[0]}</b><span>${p[1]}</span></li>`).join("")}</ol>`;

//Riempie i rimandi scritti nella pagina: <span data-rif="jama,nota97">
function riempiRif(rif) {
    document.querySelectorAll("[data-rif]").forEach(e => { e.innerHTML = rif(...e.dataset.rif.split(",")); });
}

//Numero scritto all'italiana; null se vuoto, NaN se non è un numero
function numero(testo) {
    const s = testo.trim().replace(",", ".");
    return s === "" ? null : Number(s);
}

//Motore comune delle pagine: calcola(S) restituisce [classe, titolo, testo, avvisi, sezioni]; ogni sezione è [titolo, elenco oppure html]
function avviaPagina(fonti, limiti, calcola) {
    const $ = id => document.getElementById(id);
    const S = {
        v: n => { const e = document.querySelector(`input[name="${n}"]:checked`); return e ? e.value : ""; },
        c: id => $(id).checked,
        n: id => {
            const x = numero($(id).value), [a, b] = limiti[id], male = x != null && (isNaN(x) || x < a || x > b);
            $(id + "-stato").textContent = male ? `Da ${String(a).replace(".", ",")} a ${b}` : "";
            return male ? null : x;
        },
        mostra: (id, si) => { if ($(id)) $(id).hidden = !si; }
    };
    function aggiorna() {
        const [classe, titolo, testo, avvisi, sezioni] = calcola(S);
        $("decisione").className = "decisione " + classe;
        $("decisione").innerHTML = `<h2>${titolo}</h2><p>${testo}</p>`;
        $("avvisi").innerHTML = avvisi.filter(Boolean).map(x => `<li>${x}</li>`).join("");
        $("corpo").innerHTML = sezioni.filter(Boolean).map(([t, v]) => `<section><h2>${t}</h2>${Array.isArray(v) ? elenco(v.filter(Boolean)) : v}</section>`).join("");
    }
    const modulo = document.querySelector("form");
    $("fonti").innerHTML = elencoFonti(fonti);
    riempiRif(creaRif(fonti));
    modulo.addEventListener("input", aggiorna);
    modulo.addEventListener("submit", e => e.preventDefault());
    $("svuota").addEventListener("click", () => { modulo.reset(); aggiorna(); scrollTo(0, 0); });
    $("stampa").addEventListener("click", () => print());
    aggiorna();
}

const tabella = (testa, righe) => `<div class="scorri"><table class="regole"><thead><tr>${testa.map(x => `<th>${x}</th>`).join("")}</tr></thead><tbody>${righe.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
//Data più n mesi; se il giorno non esiste, ultimo del mese
function piuMesi(iso, n) {
    const [a, m, g] = iso.split("-").map(Number), ultimo = new Date(a, m + n, 0).getDate();
    return new Date(a, m - 1 + n, Math.min(g, ultimo), 12);
}
const mese = d => d.toLocaleDateString("it-IT", { month: "short", year: "numeric" });

if (typeof module !== "undefined") module.exports = { avviaPagina, tabella, piuMesi, mese, creaRif, elencoFonti, elenco, percorso, numero };
