/* Parti comuni ai percorsi decisionali: fonti numerate e lettura del modulo */

//fonti: [chiave, testo, indirizzo, letta]. letta = true: riscontrata sul testo completo; "passaggi": letti nell'originale solo i passaggi usati; false: solo estratti
function creaRif(fonti) {
    //"eau:40/45" rimanda alla fonte "eau", pagine 40 e 45
    return (...chiavi) => "<sup class=\"rif\">" + chiavi.map(chiave => {
        const [k, pagine] = chiave.split(":");
        const i = fonti.findIndex(f => f[0] === k);
        if (i < 0) throw new Error("Fonte sconosciuta: " + k);
        return `<a href="#fonte-${i + 1}">${i + 1}${pagine ? `, p. ${pagine.split("/").join(", ")}` : ""}</a>`;
    }).join(chiavi.some(c => c.includes(":")) ? "; " : ",") + "</sup>";
}

function elencoFonti(fonti) {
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

if (typeof module !== "undefined") module.exports = { creaRif, elencoFonti, elenco, percorso, numero };
