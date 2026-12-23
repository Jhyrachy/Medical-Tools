/* Parti comuni ai percorsi decisionali: fonti numerate e lettura del modulo */

//fonti: [chiave, testo, indirizzo, letta]. letta = true se riscontrata sul testo completo
function creaRif(fonti) {
    return (...chiavi) => "<sup class=\"rif\">" + chiavi.map(k => {
        const i = fonti.findIndex(f => f[0] === k);
        if (i < 0) throw new Error("Fonte sconosciuta: " + k);
        return `<a href="#fonte-${i + 1}">${i + 1}</a>`;
    }).join(",") + "</sup>";
}

function elencoFonti(fonti) {
    return "<ol class=\"elenco\">" + fonti.map((f, i) => `<li id="fonte-${i + 1}"><a href="${f[2]}">${f[1]}</a> ${f[3] ? "<b>Letta per intero.</b>" : "Consultata solo su estratti: aprila prima di affidartici."}</li>`).join("") + "</ol>";
}

const elenco = voci => `<ul class="elenco">${voci.map(v => `<li>${v}</li>`).join("")}</ul>`;
const percorso = passi => `<ol class="percorso">${passi.map(p => `<li${p[2] ? " class=\"aperto\"" : ""}><b>${p[0]}</b><span>${p[1]}</span></li>`).join("")}</ol>`;

//Numero scritto all'italiana; null se vuoto, NaN se non è un numero
function numero(testo) {
    const s = testo.trim().replace(",", ".");
    return s === "" ? null : Number(s);
}

if (typeof module !== "undefined") module.exports = { creaRif, elencoFonti, elenco, percorso, numero };
