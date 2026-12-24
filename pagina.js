/* Comportamenti uguali in tutte le pagine: striscia con la risposta sempre in vista, fonti che si aprono dal loro numero */
{
    const risposta = document.getElementById("decisione") || document.getElementById("verdetto");
    const vai = document.querySelector("form .vai");

    //Sul telefono la risposta è sotto il modulo: una striscia in basso la mostra mentre si compila
    if (risposta && document.querySelector("form fieldset, form .campi")) {
        const striscia = document.createElement("a"), testo = document.createElement("b"), freccia = document.createElement("span");
        striscia.href = "#" + risposta.id;
        striscia.append(testo, freccia);
        freccia.textContent = "Leggi tutto";
        striscia.hidden = true;
        document.body.append(striscia);
        const scrivi = () => {
            const h = risposta.querySelector("h2");
            testo.textContent = h ? h.textContent : "";
            striscia.className = "risposta-breve " + risposta.className.replace(/decisione|verdetto/g, "").trim();
        };
        new MutationObserver(scrivi).observe(risposta, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["class"] });
        new IntersectionObserver(([e]) => { striscia.hidden = e.isIntersecting || e.boundingClientRect.top < 0; }).observe(risposta);
        scrivi();
        if (vai) vai.remove();
    }

    //Il numero di una fonte apre il riquadro in fondo, altrimenti il collegamento porta a un punto nascosto
    const apri = () => {
        const e = location.hash.startsWith("#fonte-") && document.getElementById(location.hash.slice(1)), d = e && e.closest("details");
        if (d && !d.open) { d.open = true; e.scrollIntoView({ block: "center" }); }
    };
    document.addEventListener("click", e => {
        const a = e.target.closest("a[href^=\"#fonte-\"]"), f = a && document.getElementById(a.getAttribute("href").slice(1)), d = f && f.closest("details");
        if (d) d.open = true;
    });
    addEventListener("hashchange", apri);
    apri();
}
