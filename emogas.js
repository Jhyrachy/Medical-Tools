/* Analisi dell'emogas.
   Parte 1: analizza() fa solo i conti e non tocca la pagina.
   Parte 2: elenco delle fonti.
   Parte 3: correzioni proposte.
   Parte 4: testi delle spiegazioni.
   Parte 5: interfaccia. */

/* ---------- 1. Calcoli ---------- */

const NORMA = {
    ph: [7.35, 7.45], paco2: [35, 45], hco3: [22, 26], pao2: [80, 100],
    na: [135, 145], k: [3.5, 5], cl: [98, 106], lattato: [0, 2],
    hb: [12, 17], ca: [1.15, 1.33], glicemia: [70, 140]
};

//Limiti oltre i quali il valore è quasi certamente un errore di battitura
const PLAUSIBILE = {
    ph: [6.5, 8], paco2: [5, 200], hco3: [1, 80], pao2: [10, 700], fio2: [0.15, 1], anni: [0, 120],
    na: [90, 200], k: [1, 12], cl: [50, 160], albumina: [0.5, 7], lattato: [0, 40],
    hb: [2, 25], ca: [0.3, 4], glicemia: [10, 1500],
    patm: [250, 800], ph2o: [20, 80], rq: [0.6, 1.2]
};

const NOMI = {
    ph: "pH", paco2: "PaCO₂", hco3: "HCO₃⁻", pao2: "PaO₂", fio2: "FiO₂", anni: "Età", na: "Na⁺", k: "K⁺",
    cl: "Cl⁻", albumina: "Albumina", lattato: "Lattato", hb: "Emoglobina", ca: "Ca²⁺", glicemia: "Glicemia", patm: "Pressione atmosferica", ph2o: "Pressione del vapore acqueo", rq: "Quoziente respiratorio"
};

const DISTURBI = {
    ma: "acidosi metabolica", mk: "alcalosi metabolica",
    ra: "acidosi respiratoria", rk: "alcalosi respiratoria"
};

//-1 basso, 0 normale, 1 alto
function livello(valore, norma) {
    return valore < norma[0] ? -1 : valore > norma[1] ? 1 : 0;
}

//Henderson-Hasselbalch: pH = 6.1 + log10(HCO3 / (0.0301 * PaCO2))
function phCalcolato(paco2, hco3) { return 6.1 + Math.log10(hco3 / (0.0301 * paco2)); }
function hco3Calcolato(ph, paco2) { return 0.0301 * paco2 * Math.pow(10, ph - 6.1); }

//Compenso atteso per ogni disturbo primario
const COMPENSO = {
    ma: h => { const c = 1.5 * h + 8; return { min: c - 2, max: c + 2 }; },                               //formula di Winter -> PaCO2
    mk: h => { const c = Math.min(55, 40 + 0.7 * (h - 24)); return { min: c - 5, max: c + 5 }; },         //-> PaCO2
    ra: c => ({ acuto: 24 + (c - 40) / 10, cronico: 24 + 4 * (c - 40) / 10 }),                            //-> HCO3
    rk: c => ({ acuto: 24 - 2 * (40 - c) / 10, cronico: 24 - 4 * (40 - c) / 10 })                         //-> HCO3
};

//Cerca il disturbo primario: quale tra CO2 e HCO3 spinge il pH dalla parte in cui si trova?
function disturboPrimario(ph, paco2, hco3) {
    const p = livello(ph, NORMA.ph), c = livello(paco2, NORMA.paco2), h = livello(hco3, NORMA.hco3);
    if (!p && !c && !h) return { tipo: "normale" };
    //Con pH normale si guarda da che parte di 7.40 pende
    const acido = p ? p < 0 : ph < 7.4;
    const resp = acido ? c > 0 : c < 0;
    const metab = acido ? h < 0 : h > 0;
    if (resp && metab) return { tipo: "misto", lista: acido ? ["ra", "ma"] : ["rk", "mk"] };
    if (resp) return { tipo: "singolo", chiave: acido ? "ra" : "rk" };
    if (metab) return { tipo: "singolo", chiave: acido ? "ma" : "mk" };
    //pH normale e un solo valore appena fuori norma: conta quello
    if (!p && Math.abs(phCalcolato(paco2, hco3) - ph) <= 0.05) return { tipo: "singolo", chiave: h ? (h < 0 ? "ma" : "mk") : (c < 0 ? "rk" : "ra") };
    return { tipo: c || h ? "incoerente" : "limite" };
}

function valutaCompenso(chiave, paco2, hco3) {
    if (chiave === "ma" || chiave === "mk") {
        const a = COMPENSO[chiave](hco3);
        const extra = paco2 > a.max ? "ra" : paco2 < a.min ? "rk" : null;
        return { chiave, su: "paco2", min: a.min, max: a.max, extra };
    }
    const a = COMPENSO[chiave](paco2);
    //Tolleranza di 2 mmol/l; il compenso cronico può arrivare a 5 mmol/l ogni 10 mmHg (Berend 2014)
    const estremo = 24 + 5 * (paco2 - 40) / 10;
    const min = Math.min(a.acuto - 2, a.cronico - 2, estremo), max = Math.max(a.acuto + 2, a.cronico + 2, estremo);
    const extra = hco3 < min ? "ma" : hco3 > max ? "mk" : null;
    let fase = null;
    if (!extra) {
        const pos = (hco3 - a.acuto) / (a.cronico - a.acuto);
        fase = Math.abs(a.cronico - a.acuto) < 2 ? "indistinguibile" : pos < 1 / 3 ? "acuta" : pos > 2 / 3 ? "cronica" : "intermedia";
    }
    return { chiave, su: "hco3", min, max, acuto: a.acuto, cronico: a.cronico, extra, fase };
}

function valutaGap(v, lista) {
    if (v.na == null || v.cl == null) return null;
    const conK = v.k != null;
    const norma = conK ? [12, 16] : [8, 12];
    const grezzo = v.na + (conK ? v.k : 0) - v.cl - v.hco3;
    const correzione = v.albumina != null ? 2.5 * (4 - v.albumina) : 0;
    const gap = Math.round((grezzo + correzione) * 10) / 10;   //un decimale, come quello mostrato
    const eccesso = gap - norma[1];
    const g = { conK, norma, grezzo, correzione, gap, eccesso, livello: livello(gap, norma), rapporto: null, nascosta: false, aggiunti: [] };
    if (eccesso <= 0) return g;
    if (lista.includes("ma")) {
        if (24 - v.hco3 >= 2) {
            g.rapporto = eccesso / (24 - v.hco3);
            //Con una ritenzione di CO2 i bicarbonati sono già alti per compenso: non si aggiunge un'alcalosi
            if (g.rapporto > 2 && eccesso - (24 - v.hco3) > 5 && !lista.includes("mk") && !lista.includes("ra")) g.aggiunti.push("mk");
        }
    } else if (eccesso > 5) {
        g.nascosta = true;
        g.aggiunti.push("ma");
        if (!lista.length) g.aggiunti.push("mk");
    }
    return g;
}

function valutaOssigeno(v) {
    if (v.pao2 == null || v.fio2 == null) return null;
    const o = { pf: v.pao2 / v.fio2, ariaAmbiente: v.fio2 <= 0.215 };
    o.grado = v.pao2 >= 80 ? 0 : v.pao2 >= 60 ? 1 : v.pao2 >= 40 ? 2 : 3;
    o.gradoPf = o.pf > 400 ? 0 : o.pf > 300 ? 1 : o.pf > 200 ? 2 : o.pf > 100 ? 3 : 4;
    if (v.patm != null && v.ph2o != null && v.rq != null) {
        o.alveolare = v.fio2 * (v.patm - v.ph2o) - v.paco2 / v.rq;
        o.gradiente = o.alveolare - v.pao2;
        if (v.anni != null) o.atteso = v.anni / 4 + 4;
        o.alterato = o.ariaAmbiente && o.atteso != null ? o.gradiente > o.atteso : null;
    }
    o.insufficienza = v.pao2 < 60 || (!o.ariaAmbiente && o.pf < 300);
    o.tipo = o.insufficienza ? (v.paco2 > 45 ? 2 : 1) : 0;
    return o;
}

//Riceve i numeri (null = non inserito). FiO2 può essere 0.21 o 21, albumina g/dl o g/l.
function analizza(input) {
    const v = Object.assign({ patm: 760, ph2o: 47, rq: 0.8 }, input);
    if (v.fio2 > 1) v.fio2 /= 100;
    if (v.albumina > 10) v.albumina /= 10;

    const errori = Object.keys(PLAUSIBILE)
        .filter(k => v[k] != null && (v[k] < PLAUSIBILE[k][0] || v[k] > PLAUSIBILE[k][1]));
    const mancanti = ["ph", "paco2"].filter(k => v[k] == null);
    if (errori.length || mancanti.length) return { ok: false, errori, mancanti };

    const r = { ok: true, v };
    r.hco3Stimato = v.hco3 == null;
    if (r.hco3Stimato) v.hco3 = hco3Calcolato(v.ph, v.paco2);
    r.phAtteso = phCalcolato(v.paco2, v.hco3);
    r.incongruente = Math.abs(r.phAtteso - v.ph) > 0.05;

    r.statoPh = livello(v.ph, NORMA.ph);
    r.primario = disturboPrimario(v.ph, v.paco2, v.hco3);
    r.lista = [];
    if (r.primario.tipo === "misto") r.lista = r.primario.lista.slice();
    if (r.primario.tipo === "singolo") {
        r.lista = [r.primario.chiave];
        r.compenso = valutaCompenso(r.primario.chiave, v.paco2, v.hco3);
        if (r.compenso.extra) r.lista.push(r.compenso.extra);
    }
    r.gap = valutaGap(v, r.lista);
    if (r.gap) r.lista = r.lista.concat(r.gap.aggiunti);
    r.ossigeno = valutaOssigeno(v);
    return r;
}

/* ---------- 2. Fonti ---------- */

//[chiave, gruppo, testo, indirizzo, dove]. "dove" c'è solo per le fonti riscontrate sul testo completo: pagine e raccomandazioni. Il numero mostrato nella pagina è la posizione nell'elenco.
const FONTI = [
    ["abg", "Valori normali e ossigeno", "Arterial blood gas. StatPearls, NCBI Bookshelf NBK536919.", "https://www.ncbi.nlm.nih.gov/books/NBK536919/"],
    ["insuff", "", "Respiratory failure. StatPearls, NCBI Bookshelf NBK526127.", "https://www.ncbi.nlm.nih.gov/books/NBK526127/"],
    ["ahrf", "", "Acute hypoxemic respiratory failure. MSD Manual Professional.", "https://www.msdmanuals.com/professional/critical-care-medicine/respiratory-failure-and-mechanical-ventilation/acute-hypoxemic-respiratory-failure-ahrf-ards"],
    ["pf", "", "PaO2/FiO2 ratio. LITFL.", "https://litfl.com/pao2-fio2-ratio/"],
    ["berlin", "", "ARDS Definition Task Force. Acute respiratory distress syndrome: the Berlin definition. JAMA 2012;307:2526–33.", "https://doi.org/10.1001/jama.2012.5669"],
    ["alveolare", "", "Alveolar gas equation. StatPearls. Come limite del gradiente usa (età + 10)/4, cioè 1,5 mmHg in meno di età/4 + 4.", "https://www.statpearls.com/point-of-care/17417"],
    ["mellemgaard", "", "Mellemgaard K. The alveolar-arterial oxygen difference: its size and components in normal man. Acta Physiol Scand 1966;67:10–20.", "https://pubmed.ncbi.nlm.nih.gov/5963295/"],
    ["fio2", "", "Fraction of inspired oxygen. StatPearls, NCBI Bookshelf NBK560867.", "https://www.ncbi.nlm.nih.gov/books/NBK560867/"],

    ["berend", "Acido-base e compensi", "Berend K, de Vries APJ, Gans ROB. Physiological approach to assessment of acid-base disturbances. N Engl J Med 2014;371:1434–45.", "https://doi.org/10.1056/NEJMra1003327", "Compensi tabella 1, p. 1435; gap anionico, albumina e derivazioni urinarie p. 1437–1439; cloro urinario p. 1439; delta p. 1441; gradiente p. 1442. Usa valori normali più stretti: pH 7,38–7,42, PaCO2 38–42. La correzione pubblicata riguarda solo la formula dell'osmolarità urinaria, che qui non è usata."],
    ["k360", "", "Formule lineari del compenso per i quattro disturbi, tabella 3. Kidney360 2022;3:1458–66. doi:10.34067/KID.0008102021.", "https://pmc.ncbi.nlm.nih.gov/articles/PMC9416819/table/T3"],
    ["winter", "", "Albert MS, Dell RB, Winters RW. Quantitative displacement of acid-base equilibrium in metabolic acidosis. Ann Intern Med 1967;66:312–22.", "https://doi.org/10.7326/0003-4819-66-2-312"],
    ["javaheri", "", "Javaheri S et al. Compensatory hypoventilation in metabolic alkalosis. Chest 1982;81:296–301.", "https://doi.org/10.1378/chest.81.3.296"],
    ["brackett", "", "Brackett NC, Cohen JJ, Schwartz WB. Carbon dioxide titration curve of normal man. N Engl J Med 1965;272:6–12.", "https://doi.org/10.1056/NEJM196501072720102"],
    ["martinu", "", "Martinu T, Menzies D, Dial S. Re-evaluation of acid-base prediction rules in patients with chronic respiratory acidosis. Can Respir J 2003;10:311–5. In 18 pazienti con BPCO stabile il compenso cronico era più alto: 5,1 ogni 10 mmHg invece dei 3,5 della regola classica.", "https://pubmed.ncbi.nlm.nih.gov/14530822/"],
    ["arbus", "", "Arbus GS et al. Characterization and clinical application of the “significance band” for acute respiratory alkalosis. N Engl J Med 1969;280:117–23.", "https://doi.org/10.1056/NEJM196901162800301"],
    ["krapf", "", "Krapf R et al. Chronic respiratory alkalosis. N Engl J Med 1991;324:1394–401.", "https://pubmed.ncbi.nlm.nih.gov/1902283/"],
    ["adrogue", "", "Adrogué HJ, Madias NE. Management of life-threatening acid-base disorders. N Engl J Med 1998;338:26–34 e 107–11.", "https://pubmed.ncbi.nlm.nih.gov/9420343/"],

    ["gapnorma", "Gap anionico e lattato", "Anion gap. AMBOSS. Riporta 10–16 con il potassio e 6–12 senza.", "https://www.amboss.com/us/snippet/Anion_gap"],
    ["kraut", "", "Kraut JA, Madias NE. Serum anion gap: its uses and limitations in clinical medicine. Clin J Am Soc Nephrol 2007;2:162–74.", "https://doi.org/10.2215/CJN.03020906"],
    ["figge", "", "Figge J et al. Anion gap and hypoalbuminemia. Crit Care Med 1998;26:1807–10.", "https://pubmed.ncbi.nlm.nih.gov/9824071/"],
    ["delta", "", "Delta gap and delta ratio. Deranged Physiology.", "https://derangedphysiology.com/main/cicm-primary-exam/acid-base-physiology/Chapter-705/delta-gap-and-delta-ratio"],
    ["rastegar", "", "Rastegar A. Use of the ΔAG/ΔHCO3 ratio in the diagnosis of mixed acid-base disorders. J Am Soc Nephrol 2007;18:2429–31. Invita alla cautela: nel singolo paziente il rapporto varia molto.", "https://doi.org/10.1681/ASN.2006121408"],
    ["batlle", "", "Batlle DC, Hizon M, Cohen E et al. The use of the urinary anion gap in the diagnosis of hyperchloremic metabolic acidosis. N Engl J Med 1988;318:594–9. Non affidabile se la funzione renale è ridotta.", "https://pubmed.ncbi.nlm.nih.gov/3344005/"],
    ["lattato", "", "Lactic acidosis. StatPearls, NCBI Bookshelf NBK470202.", "https://www.ncbi.nlm.nih.gov/books/NBK470202/"],

    ["msdma", "Cause e trattamento dei disturbi", "Metabolic acidosis. MSD Manual Professional.", "https://www.msdmanuals.com/professional/nephrology/acid-base-regulation-and-disorders/metabolic-acidosis"],
    ["msdmk", "", "Metabolic alkalosis. MSD Manual Professional.", "https://www.msdmanuals.com/professional/nephrology/acid-base-regulation-and-disorders/metabolic-alkalosis"],
    ["msdra", "", "Respiratory acidosis. MSD Manual Professional.", "https://www.msdmanuals.com/professional/nephrology/acid-base-regulation-and-disorders/respiratory-acidosis"],
    ["msdrk", "", "Respiratory alkalosis. MSD Manual Professional.", "https://www.msdmanuals.com/professional/nephrology/acid-base-regulation-and-disorders/respiratory-alkalosis"],
    ["sglt2", "", "Peters AL et al. Euglycemic diabetic ketoacidosis: a potential complication of treatment with sodium–glucose cotransporter 2 inhibition. Diabetes Care 2015;38:1687–93.", "https://read.qxmd.com/read/26078479/euglycemic-diabetic-ketoacidosis-a-potential-complication-of-treatment-with-sodium-glucose-cotransporter-2-inhibition"],
    ["dka", "", "Umpierrez GE, Davis GM, ElSayed NA et al. Hyperglycaemic crises in adults with diabetes: a consensus report. Diabetologia 2024;67:1455–79.", "https://doi.org/10.1007/s00125-024-06183-8", "Liquidi p. 1463; insulina p. 1465; potassio e bicarbonato p. 1467; schema p. 1464."],
    ["ssc", "", "Evans L, Rhodes A, Alhazzani W et al. Surviving Sepsis Campaign: international guidelines for management of sepsis and septic shock 2021. Intensive Care Med 2021;47:1181–247.", "https://pmc.ncbi.nlm.nih.gov/articles/PMC8486643/", "Liquidi racc. 5; pressione media racc. 9; noradrenalina racc. 37; antibiotico racc. 12; drenaggio della sede infetta racc. 27, p. 1201; trasfusione racc. 61; glicemia racc. 69; bicarbonato racc. 71–72."],
    ["fomepizolo", "", "Fomepizole, Australian Public Assessment Report. Therapeutic Goods Administration 2017.", "https://www.tga.gov.au/sites/default/files/auspar-fomepizole-170817.docx"],
    ["extrip", "", "Ghannoum M et al. Extracorporeal treatment for ethylene glycol poisoning: recommendations from the EXTRIP workgroup. Crit Care 2023;27:56.", "https://doi.org/10.1186/s13054-022-04227-2", "Indicazioni e tecnica: tabella 8. Gap anionico calcolato con il potassio."],
    ["niv", "", "Rochwerg B et al. Official ERS/ATS clinical practice guidelines: noninvasive ventilation for acute respiratory failure. Eur Respir J 2017;50:1602426.", "https://pubmed.ncbi.nlm.nih.gov/28860265/", "BPCO domanda 1, p. 4–6; edema polmonare domanda 2, p. 6."],
    ["bts", "", "O'Driscoll BR et al. BTS guideline for oxygen use in adults in healthcare and emergency settings. Thorax 2017;72(Suppl 1):ii1–90.", "https://pubmed.ncbi.nlm.nih.gov/28507176/"],
    ["naloxone", "", "Naloxone a basse dosi titolate. University of Maryland, Emergency Medicine Educational Pearls.", "https://www.medschool.umaryland.edu/em/cme/umem-educational-pearls/?id=3089"],

    ["ukka", "Potassio e sodio", "UK Kidney Association. Management of hyperkalaemia in adults. 2023, aggiornata a luglio 2026.", "https://guidelines.ukkidney.org/wp-content/uploads/2026/06/FINAL-VERSION-UKKA-CLINICAL-PRACTICE-GUIDELINE-MANAGEMENT-OF-HYPERKALAEMIA-IN-ADULTS-UPDATED-JULY-2026.pdf", "ECG e monitor racc. 14.1–14.2; calcio 16.2; insulina e glucosio 16.3; salbutamolo 16.4; bicarbonato 16.5; ciclosilicato 16.6 e p. 107; ritenzione urinaria p. 107; controlli 17.1–17.2; dialisi 19.6; furosemide 7.1; schema p. 176."],
    ["kalto", "", "Hyperkalemia. StatPearls, NCBI Bookshelf NBK470284.", "https://www.ncbi.nlm.nih.gov/books/NBK470284/"],
    ["aafp", "", "Kim MJ, Valerio C, Knobloch GK. Potassium disorders: hypokalemia and hyperkalemia. Am Fam Physician 2023;107:59–70.", "https://www.aafp.org/afp/2023/0100/potassium-disorders-hypokalemia-hyperkalemia", "Potassio basso figura 1 e tabella 4, p. 62–63; potassio alto figura 2 e tabella 6, p. 65–67; ECG tabella A, p. 70A."],
    ["kcl", "", "Potassium chloride. StatPearls, NCBI Bookshelf NBK557785.", "https://www.ncbi.nlm.nih.gov/books/NBK557785/"],
    ["msdk", "", "Hypokalemia. MSD Manual Professional.", "https://www.msdmanuals.com/professional/nephrology/electrolyte-disorders/hypokalemia"],
    ["ambossk", "", "Electrolyte repletion. AMBOSS.", "https://www.amboss.com/us/knowledge/electrolyte-repletion"],
    ["iponatremia", "", "Spasovski G et al. Clinical practice guideline on diagnosis and treatment of hyponatraemia. Eur J Endocrinol 2014;170:G1–47.", "https://doi.org/10.1530/EJE-13-1020", "Sintomi p. G10; TURP p. G20; sintomi gravi racc. 7.1; moderati 7.2; limiti 7.1.2.4 e 7.4; correzione troppo rapida 7.5."],
    ["hillier", "", "Hillier TA et al. Hyponatremia: evaluating the correction factor for hyperglycemia. Am J Med 1999;106:399–403.", "https://pubmed.ncbi.nlm.nih.gov/10225241/"],
    ["ipernatremia", "", "Hypernatremia. StatPearls, NCBI Bookshelf NBK441960.", "https://www.ncbi.nlm.nih.gov/books/NBK441960/"],
    ["iperna12", "", "Kim SW. Hypernatremia: successful treatment. Electrolyte Blood Press 2006;4:66–71.", "https://pmc.ncbi.nlm.nih.gov/articles/PMC3894528", "Deficit di acqua, velocità di correzione ed errori comuni: sezione Treatments."],

    ["aabb", "Emoglobina, calcio e glicemia", "Carson JL et al. Red blood cell transfusion: 2023 AABB international guidelines. JAMA 2023;330:1892–902.", "https://pubmed.ncbi.nlm.nih.gov/37824153/", "Soglie negli adulti: raccomandazioni 1 e 2, riassunto p. 1892."],
    ["ipocalcemia", "", "Turner J et al. Emergency management of acute hypocalcaemia in adult patients. Society for Endocrinology. Endocr Connect 2016;5:G7–8.", "https://doi.org/10.1530/EC-16-0056", "Dosi, monitoraggio e limiti in dialisi: p. G8."],
    ["catrauma", "", "Ionized calcium in the trauma patient. University of Maryland, Emergency Medicine Educational Pearls. Definisce grave un calcio ionizzato sotto 0,9 mmol/l.", "https://www.medschool.umaryland.edu/em/cme/umem-educational-pearls/?id=4228"],
    ["ipercalcemia", "", "Walsh J et al. Emergency management of acute hypercalcaemia in adult patients. Society for Endocrinology. Endocr Connect 2016;5:G9–11.", "https://doi.org/10.1530/EC-16-0055", "Reidratazione, diuretici e bifosfonati: p. G10."],
    ["ipercagradi", "", "Hypercalcemia: practice essentials. Medscape. Gradi secondo il calcio ionizzato.", "https://www.emedicine.com/med/topic1068.htm"],
    ["jbds", "", "Joint British Diabetes Societies. The hospital management of hypoglycaemia in adults with diabetes mellitus. Gennaio 2023.", "https://abcd.care/sites/default/files/site_uploads/JBDS_Guidelines_Current/JBDS_01_Hypo_Guideline_with_QR_code_January_2023.pdf", "Trattamento in ospedale: algoritmi A–D."],
    ["ada", "", "American Diabetes Association. Diabetes care in the hospital: Standards of Care in Diabetes 2024.", "https://pmc.ncbi.nlm.nih.gov/articles/PMC10725815"]
];

//Rimando numerato alle fonti: rif("winter", "k360")
function rif(...chiavi) {
    return "<sup class=\"rif\">" + chiavi.map(k => {
        const i = FONTI.findIndex(f => f[0] === k);
        if (i < 0) throw new Error("Fonte sconosciuta: " + k);
        return `<a href="#fonte-${i + 1}" title="${FONTI[i][2].replace(/"/g, "&quot;")}">${i + 1}</a>`;
    }).join(",") + "</sup>";
}

/* ---------- 3. Correzioni proposte ---------- */

//Primo livello: subito (in ordine di priorità) e chiama. Approfondimento, chiuso: voci e attenzione
function correzioni(r) {
    const v = r.v, l = r.lista, s = [];
    const lattatoAlto = v.lattato != null && v.lattato > 2;

    if (v.k != null && v.k >= 6) s.push({
        titolo: `Potassio alto (${n(v.k, 1)})`, urgente: v.k >= 6.5,
        subito: [
            "<b>Prima di tutto</b>: ECG a 12 derivazioni e ripeti il prelievo se sospetti emolisi. Non aspettare il risultato se l'ECG è alterato." + `${v.k >= 6.5 ? " Tieni il paziente sotto monitor." : ""}${rif("ukka")}`,
            `<b>Proteggere il cuore, se l'ECG è alterato</b> (T appuntite, P piatte o assenti, QRS largo, bradicardia): calcio gluconato 10% 30 ml ev in 10 minuti, in una vena grossa. Ripeti l'ECG e valuta un'altra dose dopo 5 minuti se le alterazioni restano. In arresto o quasi: calcio cloruro 10% 10 ml in 5 minuti. L'effetto dura circa un'ora.${rif("ukka")} Non abbassa il potassio.`,
            `<b>Glucosata con insulina, per abbassarlo in fretta</b>: insulina rapida 10 unità in 25 g di glucosio ev, in 15–30 minuti. Sono 250 ml di glucosata al 10%, 125 ml al 20% o 50 ml al 50%. ${v.k >= 6.5 ? "Raccomandata da 6,5 in su." : "Tra 6,0 e 6,4 è un'opzione, non un obbligo."}${rif("ukka")}`,
            `<b>Attenzione all'ipoglicemia</b>: controlla la glicemia prima, ogni 30 minuti per 2 ore, poi ogni ora fino a 6 ore. Se parte sotto 126 mg/dl (7 mmol/l), continua con glucosata 10% a 50 ml/h per 5 ore.${rif("ukka")}` + (v.glicemia != null && v.glicemia < 126 ? ` <strong>Qui parte da ${n(v.glicemia)}: serve.</strong>` : ""),
            `<b>Furosemide, per eliminarlo con le urine</b>: 20–40 mg ev, solo se urina ed è sovraccarico. Se è ipovolemico, prima fisiologica.${rif("aafp")} Si aggiunge all'insulina, non la sostituisce: l'effetto è imprevedibile.${rif("kalto")}`,
            `<b>Cerca un'ostruzione</b>: globo vescicale, idronefrosi, catetere chiuso. Se c'è, il drenaggio è la cura della causa; la ritenzione urinaria è tra quelle reversibili.${rif("ukka")} Ma con l'ECG alterato prima viene il calcio.`,
            "<b>Sospendi</b> ACE-inibitori, sartani, antialdosteronici, FANS e supplementi di potassio."],
        chiama: v.k >= 6.5 ? `<b>Anestesista e nefrologo subito</b>, mentre inizi la terapia.${rif("ukka")}` : "<b>Internista o nefrologo</b>. Anestesista subito se l'ECG è alterato, se il paziente è debole o se il potassio sale in fretta.",
        voci: [
            `<b>Sulla furosemide le fonti non concordano</b>: quella americana la mette tra le opzioni dell'emergenza,${rif("aafp")} la linea guida inglese solo nell'iperkaliemia cronica.${rif("ukka")} 20–40 mg è la dose abituale per l'edema: per il potassio non ne esiste una riconosciuta.${rif("aafp", "kalto")}`,
            `<b>In aggiunta</b>: salbutamolo 10–20 mg in aerosol. ${v.k >= 6.5 ? "Mai da solo." : "Tra 6,0 e 6,4 è un'opzione."} Nei cardiopatici non più di 10 mg, con monitor.${rif("ukka")}`,
            `<b>Eliminarlo con l'intestino</b>: sodio zirconio ciclosilicato 10 g per bocca 3 volte al giorno, fino a 72 ore. ${v.k >= 6.5 ? "Raccomandato da 6,5 in su." : "Tra 6,0 e 6,4 è un'opzione."} Fermalo quando il potassio è ≤ 5,0.${rif("ukka")}`,
            `<b>Ricontrolla il potassio</b> a 1, 2, 4, 6 e 24 ore: dopo l'insulina può risalire. Se dopo 2 ore non è sotto 6,0, valuta una seconda infusione.${rif("ukka")}`,
            `<b>Se resta ≥ 6,5 o è anurico</b>: chiama subito il nefrologo o il rianimatore per la dialisi.${rif("ukka")}`],
        attenzione: `Il bicarbonato non va usato di routine per abbassare il potassio${rif("ukka")}: ha senso solo se c'è un'acidosi metabolica, e non nell'insufficienza renale terminale.${rif("aafp")} Se è una chetoacidosi, il potassio scenderà già con la terapia insulinica.`
    });
    else if (v.k != null && v.k > 5) s.push({
        titolo: `Potassio un po' alto (${n(v.k, 1)})`,
        subito: ["Escludi l'emolisi e ripeti il dosaggio.", "Rivedi i farmaci: ACE-inibitori, sartani, antialdosteronici, FANS, supplementi.", v.k >= 5.5 ? "Fai un ECG." : "Fai un ECG se sta salendo o se c'è insufficienza renale.", "Se le urine sono poche, ecografia: cerca globo vescicale o idronefrosi.",
            `<b>Glucosata con insulina: di solito non ancora.</b> La linea guida la prevede da 6,0 in su.${rif("ukka")} Può dare ipoglicemia.`,
            `<b>Furosemide: solo se urina ed è sovraccarico</b>, 20–40 mg ev. Non se è disidratato.${rif("aafp")}`,
            `<b>Se l'ECG è alterato o il potassio sale in fretta</b>, non aspettare il 6: calcio gluconato 10% 30 ml ev in 10 minuti${rif("ukka")} e chiama subito l'anestesista, che decide anche per l'insulina.`],
        chiama: "<b>Internista</b> se resta alto al secondo prelievo o se la creatinina sale."
    });

    if (v.k != null && v.k < 3.5) s.push({
        titolo: `Potassio basso (${n(v.k, 1)})`, urgente: v.k <= 2.5,
        subito: [
            "<b>ECG</b>, e monitor se è alterato o se il potassio è ≤ 2,5.",
            `<b>Per bocca</b> se è sopra 2,5, senza sintomi gravi e l'intestino funziona: potassio cloruro 40–120 mEq al giorno in 2–4 dosi.${rif("aafp")} Dosi singole alte irritano lo stomaco.${rif("msdk")}`,
            `<b>Controlla il magnesio</b> e correggilo prima: se è basso il rene continua a perdere potassio.${rif("ambossk", "msdk")}`],
        chiama: v.k <= 2.5 ? "<b>Anestesista o internista subito</b>: serve la via endovenosa sotto monitor." : "<b>Internista</b> se non risale. Subito, con l'anestesista, se ci sono aritmie, debolezza grave o ECG alterato.",
        voci: [
            `<b>Se c'è un'aritmia, paralisi, debolezza grave o il respiro è compromesso</b>: potassio cloruro 5–10 mEq ev in 15–30 minuti, sotto monitor. Ripeti finché l'ECG si normalizza e il potassio supera 3.${rif("aafp")}`,
            `<b>Endovena</b> se è ≤ 2,5, se l'ECG è alterato (T basse, onde U, QT lungo), se ci sono sintomi o se non può assumerlo per bocca: 20–40 mEq, fino a 10 mEq/h in vena periferica e 20 mEq/h in vena centrale. Monitor da 10 mEq/h in su.${rif("aafp", "kcl")}`,
            `<b>Quanto sale</b>: circa 0,1 mEq/l ogni 10 mEq dati, meno se le perdite continuano. Ricontrolla ogni 2–4 ore durante l'infusione.${rif("aafp")}`,
            `<b>Diluisci in fisiologica, non in glucosata</b>: il glucosio stimola l'insulina e abbassa ancora il potassio.${rif("aafp", "ambossk")}`],
        attenzione: "Mai in bolo. Prudenza se il rene funziona poco." + (l.includes("ma") ? ` Con un'acidosi il potassio totale è ancora più basso di quanto sembri. Se è una chetoacidosi e il potassio è sotto 3,5, rimanda l'insulina e reintegra a 10 mmol/h (10–20 secondo lo schema della stessa fonte).${rif("dka")}` : "")
    });

    if (l.includes("ma")) {
        const voci = [], alto = !r.gap || r.gap.livello > 0;
        voci.push(`<b>Si cura la causa</b>, non il numero.${rif("msdma")}`);
        if (alto) {
            voci.push(`<b>Se è sepsi o ipoperfusione${lattatoAlto ? " (il lattato è alto)" : ""}</b>: cristalloidi almeno 30 ml/kg nelle prime 3 ore, noradrenalina come primo vasopressore, pressione media di 65 mmHg.${rif("ssc")}`);
            voci.push(`<b>Se è chetoacidosi, liquidi</b>: fisiologica o soluzione bilanciata, 500–1000 ml/h per le prime 2–4 ore. Meno, e con cautela, se è anziano, cardiopatico o nefropatico.${rif("dka")}`);
            voci.push(`<b>Se è chetoacidosi, insulina</b>: 0,1 unità/kg/h ev, ma non prima che il potassio sia sopra 3,5. Sotto 250 mg/dl di glicemia aggiungi glucosata 5–10% e dimezza l'insulina a 0,05, senza fermarla finché la chetoacidosi non è risolta.${rif("dka")}`);
            voci.push(`<b>Se è chetoacidosi, potassio</b>: quando è tra 3,5 e 5,0 e il paziente urina, aggiungilo a ogni litro di infusione per tenerlo tra 4 e 5. La fonte non è coerente sulla dose: 20–30 mmol per litro nel testo, 10–20 nello schema. Ricontrollalo dopo 2 ore, poi ogni 4.${rif("dka")}`);
            voci.push(`<b>Se sospetti metanolo o glicole etilenico</b>: fomepizolo 15 mg/kg ev di carico${rif("fomepizolo")}, e chiama il centro antiveleni e il nefrologo per la dialisi. Per il glicole etilenico è raccomandata con coma, convulsioni, danno renale acuto di stadio 2–3 o gap anionico (con il potassio) sopra 27.${rif("extrip")}`);
        }
        if (!r.gap || r.gap.livello <= 0 || r.gap.rapporto < 0.8) voci.push(`<b>Se si perdono bicarbonati</b> (diarrea, acidosi tubulare): reintegra liquidi e potassio. Se la causa è troppa fisiologica, passa a una soluzione bilanciata.${rif("msdma")}`);
        voci.push(`<b>Bicarbonato di sodio</b>: solo in casi scelti. Nello shock settico se pH ≤ 7,20 con danno renale AKIN 2–3, non per migliorare l'emodinamica.${rif("ssc")} Nella chetoacidosi solo se pH &lt; 7,0: 100 mmol in 400 ml di acqua sterile, ripetibili ogni 2 ore finché il pH supera 7,0.${rif("dka")}`
            + (v.ph > 7.2 ? ` <strong>Qui il pH è ${n(v.ph, 2)}: per queste due indicazioni non è previsto.</strong>` : ""));
        const subito = [
            "<b>Parametri vitali, diuresi, glicemia e chetoni</b>. Aggiungi lattato e creatinina se mancano.",
            `<b>Se sospetti una sepsi</b>: emocolture, poi antibiotico entro 1 ora se c'è shock o la sepsi è probabile. Cristalloidi almeno 30 ml/kg nelle prime 3 ore.${rif("ssc")}`,
            `<b>Se le vie urinarie sono ostruite e infette</b>: vanno drenate il prima possibile, dopo la prima rianimazione. Non aspettare che il paziente si stabilizzi con la sola terapia.${rif("ssc")}`];
        if (!alto || (r.gap && r.gap.rapporto != null && r.gap.rapporto < 0.8)) subito.push(`<b>Se ha una derivazione urinaria</b> (neovescica, condotto ileale): può essere lei la causa, perché l'intestino perde bicarbonati e assorbe cloro.${rif("berend")} Controlla che dreni bene, il potassio e la creatinina.`);
        const chiama = v.ph < 7.2 || (v.lattato != null && v.lattato >= 4) || l.includes("ra")
            ? "<b>Anestesista subito</b>." + (v.ph < 7.2 ? " Il pH è sotto 7,20." : "") + (v.lattato >= 4 ? " Il lattato è ≥ 4." : "") + (l.includes("ra") ? " Il paziente non riesce a compensare con il respiro." : "")
            : "<b>Internista</b> per la causa. Anestesista subito se è ipoteso, confuso o affaticato, o se al controllo peggiora.";
        s.push({
            titolo: "Acidosi metabolica", urgente: v.ph < 7.2, subito, chiama, voci,
            attenzione: `Il bicarbonato può dare sovraccarico di sodio e liquidi, ipokaliemia e aumento della CO<sub>2</sub>.${rif("msdma")}` + (l.includes("ra") ? " <strong>Qui la CO<sub>2</sub> è già più alta dell'atteso: senza una ventilazione adeguata può peggiorare l'acidosi.</strong>" : "")
        });
    }

    if (l.includes("mk")) s.push({
        titolo: "Alcalosi metabolica", urgente: v.ph > 7.6,
        subito: [
            "<b>Togli la causa</b>: antiemetici, riduci diuretici o aspirazione gastrica.",
            "<b>Valuta la volemia</b> e controlla potassio, magnesio e creatinina.",
            `<b>Se è ipovolemico o il cloro urinario è sotto 20–25</b>: fisiologica ev, 50–100 ml/h in più delle perdite, finché il cloro urinario supera 25.${rif("msdmk", "berend")}`],
        chiama: v.ph > 7.6 ? "<b>Anestesista o internista subito</b>: il pH è sopra 7,60." : "<b>Internista</b> se è sovraccarico, se il potassio è basso o se non migliora con la fisiologica.",
        voci: [
            `<b>Potassio e magnesio</b>: reintegrali, soprattutto nelle forme che non rispondono alla fisiologica.${rif("msdmk")}`,
            `<b>Se è sovraccarico</b> (scompenso, diuretici) o dopo un'ipercapnia: acetazolamide 250–375 mg per bocca o ev, 1–2 volte al giorno.${rif("msdmk")}`],
        attenzione: "L'acetazolamide fa perdere potassio: correggilo prima. Evitala se il paziente trattiene CO<sub>2</sub> e non riesce a ventilare di più."
    });

    if (l.includes("ra")) s.push({
        titolo: "Acidosi respiratoria", urgente: v.ph < 7.25,
        subito: [
            `<b>Si corregge ventilando</b>: libera le vie aeree e tratta la causa.${rif("msdra")}`,
            "<b>Sospendi oppioidi e sedativi</b>, alza la testata, controlla frequenza respiratoria e coscienza.",
            `<b>Ossigeno titolato</b>: SpO<sub>2</sub> 88–92% se è a rischio di ritenzione.${rif("bts")}`,
            `<b>Se sospetti oppioidi</b>: naloxone 0,04 mg ev ogni 2–3 minuti, finché respira bene.${rif("naloxone")} Il bersaglio è il respiro, non il risveglio. L'effetto può finire prima di quello dell'oppioide.`],
        chiama: v.paco2 <= 45 ? "<b>Anestesista subito</b> se è affaticato, sonnolento o respira male. La CO<sub>2</sub> sembra normale, ma con questa acidosi dovrebbe essere più bassa." : v.ph <= 7.35 ? `<b>Anestesista subito</b>: con pH ≤ 7,35 e CO<sub>2</sub> alta va valutata la ventilazione non invasiva${rif("niv")}, o l'intubazione se perde coscienza o si esaurisce.` : "<b>Internista o pneumologo</b>. Anestesista se diventa sonnolento o affaticato.",
        voci: [
            `<b>Ventilazione non invasiva</b>: nella BPCO riacutizzata con pH ≤ 7,35, PaCO<sub>2</sub> > 45 e frequenza oltre 20–24 nonostante la terapia. Non c'è un pH sotto cui sia vietato provarla, ma più è basso più spesso fallisce: tieni pronta l'intubazione. Se la CO<sub>2</sub> è alta ma il pH è normale, non serve.${rif("niv")}`,
            "<b>Intubazione</b> se perde coscienza, si esaurisce o non migliora con la NIV."],
        attenzione: `Il bicarbonato è quasi sempre controindicato. Se la CO<sub>2</sub> è alta da tempo falla scendere piano, in ore: altrimenti compare un'alcalosi.${rif("msdra")}`
    });

    if (l.includes("rk")) s.push({
        titolo: "Alcalosi respiratoria",
        subito: [
            `<b>Si cura la causa</b>: di per sé non è pericolosa e il pH di solito non va corretto.${rif("msdrk")}`,
            "<b>Cerca</b> ipossia, dolore, febbre, embolia polmonare. Se c'è febbre, pensa a una sepsi: spesso inizia così."],
        chiama: "<b>Internista</b> se la causa non è evidente. Anestesista subito se è ipossico, ipoteso o confuso.",
        voci: [
            "<b>Se è ventilato</b>: riduci frequenza o volume corrente."],
        attenzione: `Evita il sacchetto di carta: può causare ipossia.${rif("msdrk")}` + (l.includes("ma") ? " Se l'alcalosi compensa anche un'acidosi metabolica, sedare il paziente può farla precipitare." : "")
    });

    if (r.ossigeno && (r.ossigeno.tipo || r.ossigeno.grado > 1)) {
        const rischio = v.paco2 > 45;
        s.push({
            titolo: "Ossigeno basso", urgente: v.pao2 < 60,
            subito: [
            `<b>Bersaglio per questo paziente</b>: SpO<sub>2</sub> ${rischio ? "88–92%, perché la CO<sub>2</sub> è alta" : "94–98%, oppure 88–92% se è a rischio di ritenzione"}.${rif("bts")}`,
            `<b>Come iniziare</b>: occhialini 2–6 l/min o maschera semplice 5–10 l/min. Se la SpO<sub>2</sub> è sotto 85%, maschera con reservoir.${rif("bts")}`,
            "<b>Ripeti l'emogas</b> dopo 30–60 minuti, prima se peggiora, per controllare anche la CO<sub>2</sub>."],
        chiama: r.ossigeno.tipo ? "<b>Anestesista subito</b> se la saturazione non risale con l'ossigeno, se è affaticato o sonnolento. Altrimenti internista per la causa." : "<b>Internista</b> per la causa, se non è già nota.",
        voci: [
                `<b>Se è edema polmonare cardiogeno</b>: CPAP o NIV, raccomandate entrambe.${rif("niv")}`,
                "<b>Se non basta</b>: alti flussi, CPAP, NIV o intubazione, con il rianimatore."]
        });
    }

    if (v.na != null && v.na < 135) s.push({
        titolo: `Sodio basso (${n(v.na)})`, urgente: v.na < 125,
        subito: [
            `<b>Guarda la glicemia</b>: ogni 100 mg/dl sopra 100 abbassano il sodio di circa 2,4.${rif("hillier")} In quel caso si cura la glicemia.` + (v.glicemia > 180 ? ` <strong>Qui, corretto per la glicemia di ${n(v.glicemia)}, il sodio sarebbe circa ${n(v.na + 2.4 * (v.glicemia - 100) / 100)}.</strong>` : ""),
            `<b>Se è durante o dopo una TURP</b>: pensa all'assorbimento del liquido di irrigazione. Ferma l'irrigazione con glicina e misura l'osmolarità: spesso è normale, e allora l'ipertonica non è la risposta automatica.${rif("iponatremia")}`,
            "<b>Guarda i sintomi</b>: vomito, sonnolenza, convulsioni e coma sono gravi; nausea, confusione e cefalea moderati.",
            "<b>Non dare soluzioni ipotoniche</b> (glucosata 5%) e rivedi i farmaci, soprattutto i tiazidici."],
        chiama: "<b>Anestesista subito</b> se ci sono sintomi gravi. Internista subito se sono moderati o il sodio è sotto 125, in giornata negli altri casi.",
        voci: [
            `<b>Se i sintomi sono gravi</b> (vomito, distress cardiorespiratorio, sonnolenza profonda, convulsioni, coma): soluzione ipertonica al 3%, 150 ml in 20 minuti. Ricontrolla il sodio e ripeti fino a 2 volte, o finché sale di 5.${rif("iponatremia")}`,
            `<b>Se i sintomi sono moderati</b> (nausea senza vomito, confusione, cefalea): cerca subito la causa e valuta una sola infusione da 150 ml al 3% in 20 minuti.${rif("iponatremia")}`,
            `<b>Se non ci sono sintomi</b>: hai tempo. Osmolarità, sodio urinario e volemia guidano la terapia.${rif("iponatremia")}`],
        attenzione: `Non correggere più di 10 mmol/l nelle prime 24 ore e 8 al giorno dopo, fino a 130: rischio di demielinizzazione osmotica. Se sale troppo in fretta, ferma la terapia e chiama subito un esperto per riabbassarlo. Correggere il potassio fa salire anche il sodio.${rif("iponatremia")}`
    });
    if (v.na != null && v.na > 145) {
        const f = v.na / 140 - 1;
        s.push({
            titolo: `Sodio alto (${n(v.na)})`, urgente: v.na > 160,
            subito: [
            `<b>Se è in shock o molto disidratato</b>: prima fisiologica.${rif("ipernatremia")}`,
            "<b>Fallo bere</b> se è sveglio e deglutisce. Misura diuresi e glicemia.",
            "<b>Se urina molto dopo aver tolto un'ostruzione</b>: controlla diuresi ed elettroliti ogni poche ore."],
        chiama: v.na > 160 ? "<b>Anestesista o internista subito</b>." : "<b>Internista</b>, per la velocità di correzione. Subito se è confuso o sonnolento.",
        voci: [
                `<b>Poi acqua libera</b>: per bocca o sondino se possibile, altrimenti glucosata 5% ev.${rif("ipernatremia")}`,
                `<b>Quanta</b>: peso × 0,6 (uomo) o 0,5 (donna) × (Na/140 − 1). Per 70 kg sono circa ${n(70 * 0.5 * f, 1)}–${n(70 * 0.6 * f, 1)} litri, più le perdite in corso.${rif("ipernatremia", "iperna12")} Se è molto disidratato o anziano usa 0,5 e 0,4.${rif("iperna12")}`,
                `<b>La fisiologica non corregge il sodio</b>: serve solo a ristabilire la circolazione, poi si passa a liquidi ipotonici.${rif("iperna12")}`],
            attenzione: `Se dura da più di 48 ore o non sai da quanto, non scendere più di 12 mmol/l al giorno: rischio di edema cerebrale.${rif("iperna12", "ipernatremia")}`
        });
    }

    if (v.hb != null && v.hb < 12) s.push({
        titolo: `Emoglobina bassa (${n(v.hb, 1)})`, urgente: v.hb < 7,
        subito: [
            "<b>Cerca un sanguinamento</b>: ematuria con coaguli, drenaggi, ferita, addome, feci nere. Controlla pressione, frequenza e diuresi.",
            "<b>Conferma con un emocromo</b> e confronta con i valori precedenti. Se il campione è diluito da un'infusione il numero è falso.",
            v.hb < 10 ? "<b>Gruppo e prove crociate</b>, coagulazione, due accessi venosi se sanguina. Rivedi anticoagulanti e antiaggreganti." : "<b>Ripeti il controllo</b> se è un calo recente o se è appena operato. Rivedi anticoagulanti e antiaggreganti.",
            `<b>Quando trasfondere, se è stabile e non sanguina</b>: sotto 7 g/dl. Sotto 8 se è cardiopatico o dopo chirurgia ortopedica, sotto 7,5 dopo cardiochirurgia.${rif("aabb")} `
                + (v.hb < 7 ? "<strong>Qui è sotto 7: valuta la trasfusione adesso.</strong>" : v.hb < 8 ? "<strong>Qui è tra 7 e 8: decidono cuore e sintomi.</strong>" : "<strong>Qui è sopra queste soglie.</strong>")],
        chiama: v.hb < 7 ? "<b>Anestesista subito</b> se sanguina o è instabile. Altrimenti internista o centro trasfusionale adesso."
            : "<b>Anestesista subito</b> se sanguina, è ipoteso o tachicardico, anche con un'emoglobina discreta. Altrimenti internista se la causa non è chiara.",
        voci: [
            "<b>Se è stabile</b>: un'unità alla volta, poi rivaluta il paziente e ripeti l'emoglobina.",
            `<b>Non guardare solo il numero</b>: ischemia cardiaca, ipossia grave ed emorragia in corso giustificano una soglia più alta.${rif("ssc")}`,
            "<b>La saturazione può ingannare</b>: può essere 100% e l'ossigeno trasportato essere comunque poco." + (lattatoAlto ? " Qui il lattato è alto: è un motivo in più per non aspettare." : "")],
        attenzione: "In un'emorragia acuta l'emoglobina scende tardi: all'inizio può sembrare normale. Le soglie qui sopra non valgono se sta sanguinando."
    });

    if (v.ca != null && v.ca < NORMA.ca[0]) s.push({
        titolo: `Calcio ionizzato basso (${n(v.ca, 2)})`, urgente: v.ca < 0.9,
        subito: [
            "<b>Cerca i sintomi</b>: formicolii a bocca e dita, crampi, spasmi, laringospasmo, convulsioni.",
            "<b>ECG</b>: guarda se il QT è lungo.",
            "<b>Controlla magnesio, fosforo, creatinina e potassio</b>. Se il magnesio è basso il calcio non risale finché non lo correggi.",
            v.ph > 7.45 ? "<b>Attenzione al pH</b>: l'alcalosi abbassa da sola il calcio ionizzato. Qui il pH è alto: curarla può bastare." : "<b>Pensa alle cause</b>: trasfusioni massive, sepsi, insufficienza renale, pancreatite, chirurgia di collo o tiroide."],
        chiama: v.ca < 0.9 ? `<b>Anestesista subito</b>: sotto 0,9 è considerato grave.${rif("catrauma")}` : "<b>Anestesista subito</b> se ci sono sintomi o il QT è lungo. Altrimenti internista, in giornata.",
        voci: [
            `<b>Se ci sono sintomi o il QT è lungo</b>: calcio gluconato 10% 10–20 ml in 50–100 ml di glucosata 5%, ev in 10 minuti sotto monitor. Si può ripetere finché i sintomi passano.${rif("ipocalcemia")}`,
            `<b>Poi infusione</b>: 100 ml di calcio gluconato 10% in 1 litro di fisiologica o glucosata 5%, a 50–100 ml/h. Non nell'insufficienza renale terminale o in dialisi.${rif("ipocalcemia")}`,
            `<b>Se prende digossina o ha aritmie</b>: ECG continuo durante il calcio ev.${rif("ipocalcemia")}`],
        attenzione: "Non mescolarlo con il bicarbonato: precipita. Prudenza se prende digossina. Usa una vena grossa: fuori vena danneggia i tessuti."
    });
    if (v.ca != null && v.ca > NORMA.ca[1]) s.push({
        titolo: `Calcio ionizzato alto (${n(v.ca, 2)})`, urgente: v.ca >= 2,
        subito: [
            "<b>Ripeti il dosaggio</b> con calcio totale, albumina, creatinina e paratormone.",
            "<b>Cerca i sintomi</b>: sete, poliuria, stipsi, vomito, confusione. Fai un ECG.",
            "<b>Sospendi</b> tiazidici, calcio e vitamina D.",
            "<b>Pensa alle cause</b>: iperparatiroidismo (spesso con calcoli) e tumori, compresi rene e metastasi ossee.",
            `<b>Se è disidratato</b>: fisiologica ev, è la prima terapia.${rif("ipercalcemia")}`],
        chiama: v.ca >= 2 ? `<b>Anestesista o internista subito</b>: da 2,0 in su l'aumento è almeno moderato.${rif("ipercagradi")}` : "<b>Internista</b>. Subito se è confuso, disidratato o l'ECG è alterato.",
        voci: [
            `<b>Quanta fisiologica</b>: 4–6 litri nelle 24 ore, meno se è anziano, cardiopatico o nefropatico.${rif("ipercalcemia")} Altre indicazioni si fermano a circa 3 litri.`,
            `<b>Dopo aver reidratato</b>, se resta alto: acido zoledronico 4 mg ev in 15 minuti, più lento e a dose ridotta se il rene funziona poco. Il calcio tocca il minimo dopo 2–4 giorni.${rif("ipercalcemia")}`,
            `<b>La furosemide non abbassa il calcio</b>: serve solo se compare un sovraccarico di liquidi.${rif("ipercalcemia")}`],
        attenzione: "Se c'è un'ostruzione da calcoli, i liquidi non bastano: va drenata."
    });

    if (v.glicemia != null && v.glicemia < 70) s.push({
        titolo: `Glicemia bassa (${n(v.glicemia)})`, urgente: true,
        subito: [
            "<b>Tratta subito</b>, poi conferma con lo stick. Non aspettare il laboratorio.",
            `<b>Se è sveglio e deglutisce</b>: 15–20 g di zuccheri rapidi per bocca.${rif("jbds")}`,
            `<b>Se è sonnolento, confuso o digiuno</b>: glucosio ev, 100 ml al 20% o 200 ml al 10%, in 15 minuti. Senza vena: glucagone 1 mg im.${rif("jbds")}`,
            `<b>Ricontrolla dopo 10–15 minuti</b> e ripeti se è ancora bassa.${rif("jbds")} Quando è risalita, dai 20 g di carboidrati lenti, 40 g dopo il glucagone.${rif("jbds")}`,
            "<b>Ferma l'insulina in infusione</b> e rivedi insulina e ipoglicemizzanti, soprattutto le sulfaniluree."],
        chiama: "<b>Anestesista subito</b> se non è sveglio o ha convulsioni. Internista se si ripete, se prende sulfaniluree o se non è diabetico.",
        voci: [
            `<b>Sotto 54 mg/dl</b> compaiono i sintomi neurologici.${rif("ada")}`,
            `<b>Il glucagone può non funzionare</b> con sulfaniluree, alcol, epatopatia o malnutrizione.${rif("jbds")}`],
        attenzione: `Con le sulfaniluree e l'insulina lenta può ripetersi fino a 24–36 ore dopo l'ultima dose, soprattutto se il rene funziona poco. Continua i controlli per 24–48 ore.${rif("jbds")}`
    });
    if (v.glicemia != null && v.glicemia > 180) s.push({
        titolo: `Glicemia alta (${n(v.glicemia)})`, urgente: v.glicemia >= 600 || (v.glicemia >= 200 && r.gap && r.gap.livello > 0 && l.includes("ma")),
        subito: [
            l.includes("ma") ? `<b>Misura subito i chetoni</b>: glicemia alta e acidosi metabolica insieme fanno pensare a una chetoacidosi.${rif("dka")}` : "<b>Misura i chetoni</b> se è diabetico, vomita o sta male. Qui non risulta un'acidosi metabolica.",
            "<b>Conferma con lo stick</b> dall'altro braccio: un'infusione di glucosata falsa il risultato.",
            "<b>Cerca la causa</b>: infezione, cortisone, insulina saltata, nutrizione artificiale.",
            "<b>Controlla idratazione, potassio e creatinina</b>."],
        chiama: v.glicemia >= 600 ? "<b>Internista subito</b>, anestesista se è sonnolento: può essere uno stato iperosmolare." : l.includes("ma") ? "<b>Internista subito</b> se i chetoni sono alti. Anestesista se è sonnolento o ipoteso." : "<b>Internista o diabetologo</b> se resta sopra 180.",
        voci: [
            `<b>Se resta sopra 180</b>: si inizia l'insulina, con obiettivo 140–180 mg/dl.${rif("ada", "ssc")}`],
        attenzione: `Non dare insulina prima di conoscere il potassio: lo abbassa.${v.k != null && v.k < 3.5 ? " <strong>Qui è già basso: va reintegrato prima.</strong>" : ""} Con gli SGLT2-inibitori (gliflozine) la chetoacidosi può esserci anche con glicemia sotto 200.${rif("dka")}`
    });
    return s.sort((a, b) => !!b.urgente - !!a.urgente);
}

/* ---------- 4. Testi ---------- */

const n = (x, d = 0) => { const s = x.toFixed(d); return (Number(s) === 0 ? (0).toFixed(d) : s).replace(".", ",").replace("-", "−"); };
const maiuscola = s => s[0].toUpperCase() + s.slice(1);
const CO2 = "PaCO<sub>2</sub>", HCO3 = "HCO<sub>3</sub><sup>−</sup>", PO2 = "PaO<sub>2</sub>", FIO2 = "FiO<sub>2</sub>";

const CAUSE = {
    maAlto: ["Acidosi metabolica a gap aumentato", "Si è accumulato un acido che non si misura.", [
        "<b>Lattato</b>: shock, sepsi, ipossia, ischemia, convulsioni, metformina",
        "<b>Chetoni</b>: diabete, alcol, digiuno. Occhio agli SGLT2-inibitori: chetoacidosi anche con glicemia quasi normale" + rif("sglt2"),
        "<b>Insufficienza renale</b> avanzata (solfati, fosfati)",
        "<b>Tossici</b>: metanolo, glicole etilenico, salicilati; paracetamolo cronico (5-oxoprolina)"],
        "Da chiedere: lattato, chetoni, glicemia, creatinina. Se non torna, osmolarità misurata e tossicologico."],
    maNormale: ["Acidosi metabolica a gap normale (ipercloremica)", "Si sono persi bicarbonati, o il rene non elimina acidi, e il cloro ha preso il loro posto.", [
        "<b>Intestino</b>: diarrea, fistole, derivazioni urinarie",
        "<b>Rene</b>: acidosi tubulari, insufficienza renale iniziale",
        "<b>Iatrogena</b>: tanta soluzione fisiologica, acetazolamide"],
        "Se la causa non è evidente, il gap anionico urinario (Na + K − Cl) aiuta: negativo fa pensare all'intestino, positivo al rene. Non vale se la funzione renale è ridotta, il sodio urinario è sotto 20 o il pH urinario è sopra 6,5." + rif("batlle", "berend")],
    ma: ["Acidosi metabolica", "Per restringere le cause serve il gap anionico: inserisci sodio e cloro.", [
        "<b>Gap aumentato</b>: lattato, chetoni, insufficienza renale, tossici",
        "<b>Gap normale</b>: diarrea, acidosi tubulare renale, eccesso di fisiologica"], ""],
    mk: ["Alcalosi metabolica", "Si sono persi acidi o guadagnati bicarbonati, e il rene non riesce a eliminarli.", [
        "<b>Con ipovolemia</b> (cloro urinario sotto 25, risponde alla fisiologica): vomito, sondino nasogastrico, diuretici sospesi da poco",
        "<b>Senza ipovolemia</b> (cloro urinario sopra 40): iperaldosteronismo, Cushing, ipokaliemia grave",
        "<b>Altro</b>: diuretici in corso, bicarbonato, correzione troppo rapida di un'ipercapnia cronica"],
        "Da guardare: volemia, potassio, magnesio, cloro urinario. Finché manca potassio l'alcalosi tende a non correggersi." + rif("berend")],
    ra: ["Acidosi respiratoria", "Il paziente ventila troppo poco e trattiene CO<sub>2</sub>.", [
        "<b>Polmoni e vie aeree</b>: BPCO riacutizzata, asma grave con esaurimento, edema polmonare grave",
        "<b>Centro del respiro</b>: oppioidi, benzodiazepine, lesioni cerebrali",
        "<b>Pompa</b>: malattie neuromuscolari, obesità-ipoventilazione, deformità toraciche"],
        "Nella BPCO riacutizzata, pH fino a 7,35 con PaCO<sub>2</sub> sopra 45 nonostante la terapia è la zona in cui si valuta la ventilazione non invasiva." + rif("niv")],
    rk: ["Alcalosi respiratoria", "Il paziente ventila troppo ed elimina CO<sub>2</sub> in eccesso.", [
        "<b>Ipossia</b>: polmonite, embolia polmonare, edema polmonare, alta quota",
        "<b>Stimolo centrale</b>: dolore, ansia, febbre, sepsi iniziale, ictus, salicilati",
        "<b>Altro</b>: gravidanza, cirrosi, ventilatore impostato troppo alto"],
        "L'ansia è una diagnosi di esclusione: prima pensa a embolia, sepsi e ipossia."]
};

function testoCausa(chiave, gap) {
    if (chiave === "ma" && gap) return CAUSE[gap.livello > 0 ? "maAlto" : "maNormale"];
    return CAUSE[chiave];
}

function titoloVerdetto(r) {
    if (!r.lista.length) return {
        normale: "Equilibrio acido-base normale",
        limite: r.statoPh < 0 ? "Acidemia lieve, valori al limite" : "Alcalemia lieve, valori al limite",
        incoerente: "Valori che non tornano tra loro"
    }[r.primario.tipo];
    if (r.lista.length > 1) return "Disturbo misto: " + r.lista.map(k => DISTURBI[k]).join(" + ");
    const k = r.lista[0], c = r.compenso;
    let t = maiuscola(DISTURBI[k]);
    if (k === "ma" && r.gap) t += r.gap.livello > 0 ? " a gap anionico aumentato" : " a gap anionico normale";
    if (c && (c.fase === "acuta" || c.fase === "cronica")) t += " " + c.fase;
    return t;
}

function frasiVerdetto(r) {
    const f = [], c = r.compenso;
    if (r.primario.tipo === "normale" && !r.lista.length) f.push("pH, " + CO2 + " e " + HCO3 + " sono tutti nella norma.");
    if (r.primario.tipo === "limite") f.push(CO2 + " e " + HCO3 + " sono nella norma ma entrambi verso lo stesso estremo, e insieme bastano a spostare il pH.");
    if (r.primario.tipo === "incoerente") f.push("Nessun disturbo spiega questa combinazione. Ricontrolla i valori inseriti.");
    if (r.primario.tipo === "misto") f.push("Respiro e metabolismo spingono il pH dalla stessa parte: nessuno dei due sta compensando l'altro.");
    if (c && !c.extra) f.push("Il compenso è quello atteso" + (c.fase === "intermedia" ? ", a metà tra acuto e cronico" : c.fase === "indistinguibile" ? "; lo spostamento è troppo piccolo per distinguere acuto e cronico" : "") + ".");
    if (c && c.extra) f.push("Il compenso non è quello atteso: oltre all'" + DISTURBI[c.chiave] + " c'è un secondo disturbo.");
    if (r.gap && r.gap.nascosta) f.push("Il gap anionico alto svela un'acidosi metabolica che il pH non mostra.");
    if (r.gap && r.gap.rapporto > 2 && r.gap.aggiunti.includes("mk")) f.push("Il gap è aumentato molto più di quanto siano scesi i bicarbonati: probabile alcalosi metabolica associata.");
    if (r.ossigeno && r.ossigeno.tipo) f.push("Insufficienza respiratoria di tipo " + r.ossigeno.tipo + (r.ossigeno.tipo === 2 ? " (ipossiemia e CO<sub>2</sub> alta)." : " (ipossiemia senza ritenzione di CO<sub>2</sub>)."));
    return f.join(" ");
}

function avvisi(r) {
    const v = r.v, a = [];
    if (r.incongruente) a.push(`<b>I tre valori non sono coerenti.</b> Con ${CO2} ${n(v.paco2)} e ${HCO3} ${n(v.hco3, 1)} il pH dovrebbe essere ${n(r.phAtteso, 2)}, non ${n(v.ph, 2)}. Controlla la trascrizione, o che ${HCO3} venga dallo stesso prelievo.`);
    if (v.ph < 7.2) a.push("<b>Acidemia grave</b> (pH sotto 7,20): rischio di aritmie, ipotensione e scarsa risposta alle amine. Quanto pesa dipende soprattutto dalla causa." + rif("adrogue"));
    if (v.ph > 7.6) a.push("<b>Alcalemia grave</b> (pH sopra 7,60): rischio di aritmie, convulsioni e vasocostrizione cerebrale." + rif("adrogue"));
    if (v.pao2 != null && v.pao2 < 60) a.push(`<b>${PO2} sotto 60.</b> Qui la saturazione crolla rapidamente.` + (v.pao2 < 45 ? " Confronta con il saturimetro: potrebbe essere un prelievo venoso." : ""));
    if (v.k != null && v.k >= 6) a.push("<b>Potassio ≥ 6.</b> Fai un ECG e escludi l'emolisi del campione.");
    if (v.k != null && v.k < 3) a.push("<b>Potassio sotto 3.</b> Rischio aritmico, soprattutto se c'è alcalosi. Controlla ECG e magnesio.");
    if (v.hb != null && v.hb < 7) a.push("<b>Emoglobina sotto 7.</b> Cerca un sanguinamento e valuta la trasfusione." + rif("aabb"));
    else if (v.hb != null && v.hb < 12) a.push("<b>Emoglobina bassa.</b> Cerca un sanguinamento e confrontala con i valori precedenti. Nell'uomo il limite è 13.");
    if (v.hb != null && v.hb > 17) a.push("<b>Emoglobina alta.</b> Spesso è disidratazione o ipossia cronica. Ripeti con un emocromo.");
    if (v.ca != null && v.ca < NORMA.ca[0]) a.push(`<b>Calcio ionizzato ${v.ca < 0.9 ? "molto basso" : "basso"}.</b> Guarda QT e sintomi, e controlla il magnesio.`);
    if (v.ca != null && v.ca > NORMA.ca[1]) a.push("<b>Calcio ionizzato alto.</b> Ripeti il dosaggio e controlla idratazione ed ECG.");
    if (v.glicemia != null && v.glicemia < 70) a.push("<b>Ipoglicemia.</b> Va trattata subito, prima di tutto il resto." + rif("jbds"));
    if (v.glicemia != null && v.glicemia > 180) a.push("<b>Glicemia alta.</b>" + (r.lista.includes("ma") ? " Con un'acidosi metabolica misura subito i chetoni." : " Ricontrollala e cerca la causa."));
    if (v.lattato != null && v.lattato >= 4) a.push("<b>Lattato ≥ 4.</b> Cerca segni di ipoperfusione e ripeti il dosaggio per vedere l'andamento." + rif("lattato"));
    return a;
}

function passi(r) {
    const v = r.v, p = [];
    const direzione = ["basso", "normale", "alto"];

    p.push({
        titolo: "Il pH è acido o basico?",
        esito: ["Acidemia", "pH nella norma", "Alcalemia"][r.statoPh + 1],
        conto: `pH ${n(v.ph, 2)} · normale 7,35–7,45${rif("abg")}`,
        testo: "Il pH ti dice chi sta vincendo, non quanti disturbi ci sono. " + (r.statoPh
            ? "Il compenso non riporta quasi mai il pH del tutto alla norma, quindi il lato in cui si trova indica il disturbo principale."
            : r.primario.tipo === "normale" ? "Un pH normale però non basta: due disturbi opposti possono annullarsi, per questo si guardano comunque CO<sub>2</sub>, bicarbonati e gap."
                : `Qui è normale, ma ${CO2} o ${HCO3} non lo sono. Si guarda da che parte di 7,40 pende (${v.ph < 7.4 ? "acida" : "basica"}): o è un disturbo lieve ben compensato, o due disturbi opposti che si annullano.`)
    });

    const c2 = livello(v.paco2, NORMA.paco2), h2 = livello(v.hco3, NORMA.hco3), t = r.primario.tipo;
    p.push({
        titolo: "La colpa è del respiro o del metabolismo?",
        esito: t === "singolo" ? maiuscola(DISTURBI[r.primario.chiave]) : t === "misto" ? "Tutti e due" : t === "normale" ? "Nessun disturbo primario" : "Non determinabile",
        conto: `${CO2} ${n(v.paco2)} mmHg (${["bassa", "normale", "alta"][c2 + 1]}, 35–45) · ${HCO3} ${n(v.hco3, 1)} mmol/l (${direzione[h2 + 1]}, 22–26)${rif("abg")}${r.hco3Stimato ? " · calcolato da pH e PaCO<sub>2</sub>" : ""}`,
        testo: `La CO<sub>2</sub> è un acido e la governa il polmone, in minuti. Il bicarbonato è una base e lo governa il rene, in giorni. Cerca quale dei due spinge il pH dalla parte in cui si trova: quello è il colpevole, l'altro sta compensando. `
            + ({ ma: "Qui il bicarbonato basso spiega l'acidità.", mk: "Qui il bicarbonato alto spiega l'alcalinità.", ra: "Qui la CO<sub>2</sub> alta spiega l'acidità.", rk: "Qui la CO<sub>2</sub> bassa spiega l'alcalinità." }[r.primario.chiave] || (t === "misto" ? "Qui spingono entrambi nella stessa direzione." : ""))
            + ` <span class="trucco">Trucco: se pH e ${CO2} si muovono nella stessa direzione il disturbo è metabolico, se vanno in direzioni opposte è respiratorio.</span>`
    });

    const c = r.compenso;
    if (c) {
        const met = c.su === "paco2";
        const formula = { ma: `Winter: 1,5 × ${n(v.hco3, 1)} + 8 ± 2`, mk: `40 + 0,7 × (${n(v.hco3, 1)} − 24) ± 5` }[c.chiave];
        const spiega = {
            ma: "Il paziente iperventila per eliminare CO<sub>2</sub> (il respiro di Kussmaul). La formula di Winter dice quanto dovrebbe scendere. Se la CO<sub>2</sub> è più alta dell'atteso, il paziente non ce la fa a compensare: è un segnale di esaurimento, anche se il numero sembra normale.",
            mk: "Il paziente ipoventila per trattenere CO<sub>2</sub>, ma l'ipossia mette un freno: la PaCO<sub>2</sub> da compenso raramente supera 55. È il compenso meno prevedibile, quindi qui il margine è largo: ± 5, mentre altre fonti usano ± 2.",
            ra: "Il rene trattiene bicarbonati, ma impiega 2–5 giorni. Per ogni 10 mmHg di CO<sub>2</sub> in più l'HCO<sub>3</sub><sup>−</sup> sale di 1 se il problema è acuto, di 4–5 se è cronico. Quindi i bicarbonati ti dicono da quanto tempo dura.",
            rk: "Il rene elimina bicarbonati, in 2–5 giorni. Per ogni 10 mmHg di CO<sub>2</sub> in meno l'HCO<sub>3</sub><sup>−</sup> scende di 2 se il problema è acuto, di 4–5 se è cronico."
        }[c.chiave];
        const extra = c.extra && {
            ra: "La CO<sub>2</sub> è più alta dell'atteso: si aggiunge un'acidosi respiratoria.",
            rk: "La CO<sub>2</sub> è più bassa dell'atteso: si aggiunge un'alcalosi respiratoria.",
            ma: "I bicarbonati sono più bassi dell'atteso: si aggiunge un'acidosi metabolica.",
            mk: "I bicarbonati sono più alti dell'atteso: si aggiunge un'alcalosi metabolica."
        }[c.extra];
        p.push({
            titolo: "Il compenso è quello giusto?",
            esito: c.extra ? "No: c'è anche un'" + DISTURBI[c.extra]
                : "Sì" + ({ acuta: ", da disturbo acuto", cronica: ", da disturbo cronico", intermedia: ", tra acuto e cronico" }[c.fase] || ""),
            conto: met ? `${CO2} attesa ${n(c.min)}–${n(c.max)} · misurata ${n(v.paco2)}<br>${formula}${c.chiave === "ma" ? rif("winter", "berend") : rif("javaheri", "berend")}`
                : `${HCO3} atteso ${n(c.acuto, 1)} se acuto, ${n(c.cronico, 1)} se cronico (± 2) · misurato ${n(v.hco3, 1)}${c.chiave === "ra" ? rif("brackett", "martinu", "berend") : rif("arbus", "krapf", "berend")}`,
            testo: spiega + (extra ? ` <strong>${extra}</strong>` : c.fase === "intermedia" ? " <strong>Un valore a metà fa pensare a un disturbo di pochi giorni, o a una riacutizzazione su cronico.</strong>" : "")
                + (met ? "" : " Acuto o cronico va sempre confermato con la storia clinica.")
        });
    } else p.push({
        titolo: "Il compenso è quello giusto?",
        esito: t === "misto" ? "Non c'è compenso" : "Non applicabile",
        conto: "",
        testo: t === "misto" ? "Il compenso va sempre nella direzione opposta al disturbo. Qui CO<sub>2</sub> e bicarbonati peggiorano entrambi il pH, quindi sono due disturbi distinti e vanno trattati tutti e due."
            : "Il compenso si valuta solo quando c'è un disturbo primario riconoscibile."
    });

    const g = r.gap;
    if (!g) p.push({
        titolo: "Ci sono acidi nascosti? (gap anionico)", esito: "Mancano sodio e cloro", conto: "",
        testo: "Il gap anionico va calcolato sempre, anche con pH normale: può svelare un'acidosi coperta da un'alcalosi. Inserisci almeno Na<sup>+</sup> e Cl<sup>−</sup>."
    });
    else {
        let testo = "Nel sangue cariche positive e negative si equivalgono, ma non le misuriamo tutte. Il gap è la quota di negative non misurate, soprattutto albumina. Se compare un acido in più (lattato, chetoni, tossici) il gap sale. ";
        if (g.livello > 0) testo += g.nascosta ? "<strong>Un gap così alto indica un'acidosi metabolica anche se pH e bicarbonati non la mostrano.</strong> "
            : r.lista.includes("ma") ? "" : "Qui è solo poco aumentato e senza acidosi metabolica: da solo è poco specifico. ";
        if (g.livello < 0) testo += "Un gap sotto la norma di solito non conta; se è molto basso pensa ad albumina bassa, errore di laboratorio o paraproteine. ";
        if (g.rapporto != null) testo += `<br><br><b>Delta ratio ${n(g.rapporto, 1)}</b> (${n(g.eccesso, 1)} / ${n(24 - v.hco3, 1)}). Confronta quanto è salito il gap con quanto sono scesi i bicarbonati${rif("delta")}. È un indizio, non una prova${rif("rastegar", "berend")}. `
            + (g.rapporto < 0.4 ? "Sotto 0,4: prevale la perdita di bicarbonati, cioè una componente ipercloremica."
                : g.rapporto < 0.8 ? "Tra 0,4 e 0,8: acidosi a gap aumentato e a gap normale insieme."
                    : g.rapporto <= 2 ? "Tra 0,8 e 2: basta la sola acidosi a gap aumentato a spiegare tutto."
                        : !g.aggiunti.includes("mk") && g.eccesso - (24 - v.hco3) <= 5 ? "Sopra 2, ma la differenza è di soli 5 punti o meno: può essere un'acidosi semplice."
                        : "Sopra 2: i bicarbonati partivano già alti, per un'alcalosi metabolica o per una ritenzione cronica di CO<sub>2</sub>.")
            + (v.lattato > 2 ? ` Nell'acidosi lattica il rapporto è più alto di suo, circa 1,6.${rif("berend")}` : "");
        testo += v.albumina == null ? "<br><br><b>Albumina non inserita.</b> Se è bassa, il gap vero è più alto di questo: aggiungi 2,5 per ogni g/dl sotto 4." + rif("figge")
            : "";
        if (v.lattato != null) testo += `<br><br><b>Lattato ${n(v.lattato, 1)}</b>: ` + (v.lattato > 2
            ? `sopra 2 è aumentato.${rif("lattato")}` + (g.eccesso > v.lattato + 5 ? " Però non basta a spiegare tutto il gap: cerca anche chetoni, insufficienza renale e tossici." : "") : "normale" + (g.livello > 0 ? ": cerca un altro acido." : "."));
        p.push({
            titolo: "Ci sono acidi nascosti? (gap anionico)",
            esito: g.livello > 0 ? "Gap aumentato" : g.livello < 0 ? "Gap sotto la norma" : "Gap normale",
            conto: `(${n(v.na)}${g.conK ? " + " + n(v.k, 1) : ""}) − (${n(v.cl)} + ${n(v.hco3, 1)}) = ${n(g.grezzo, 1)}`
                + (v.albumina != null ? ` · corretto per albumina ${n(g.gap, 1)}${rif("figge", "berend")}` : "")
                + `<br>Normale ${g.norma[0]}–${g.norma[1]} ${g.conK ? "con il potassio" : "senza il potassio"}${rif("gapnorma", "kraut")}`,
            testo
        });
    }

    const o = r.ossigeno;
    if (!o) p.push({
        titolo: "Come sta l'ossigeno?", esito: "Mancano PaO<sub>2</sub> o FiO<sub>2</sub>", conto: "",
        testo: `Senza ${PO2} e ${FIO2} l'ossigenazione non si valuta. Se il prelievo è venoso lascia ${PO2} vuota: non dice nulla sui polmoni.`
    });
    else {
        let testo = `<b>${PO2}</b>: sotto 80 è ipossiemia, sotto 60 è insufficienza respiratoria. Se il paziente è in ossigeno si usa invece il P/F, sotto 300. Con l'età qualche punto in meno è normale.${rif("insuff", "ahrf")}<br><br>`
            + `<b>P/F</b> è ${PO2} diviso ${FIO2}: serve a confrontare pazienti con quantità di ossigeno diverse. Una ${PO2} di 90 è ottima in aria ambiente e pessima al 60%. Sopra 400 è normale; a 300, 200 e 100 stanno le soglie dell'ARDS, che però richiede anche il quadro clinico, la radiologia e una PEEP di almeno 5.${rif("pf", "berlin")}`;
        if (o.gradiente != null) {
            testo += `<br><br><b>Gradiente alveolo-arterioso</b>: quanto ossigeno si perde tra alveolo e sangue. L'alveolo dovrebbe contenerne ${n(o.alveolare)} mmHg, nel sangue ce ne sono ${n(v.pao2)}.${rif("alveolare")} `;
            if (o.gradiente < -5) testo += `<strong>Un gradiente negativo è impossibile: la ${FIO2} reale è probabilmente più alta di quella inserita.</strong>`;
            else if (!o.ariaAmbiente) testo += "Il limite per età vale solo in aria ambiente: con l'ossigeno il gradiente sale anche nei sani, quindi qui guarda il P/F.";
            else if (o.alterato == null) testo += "Inserisci l'età per sapere se è normale: il limite è età/4 + 4." + rif("berend", "mellemgaard");
            else if (o.alterato) testo += "È sopra il limite per età, quindi il problema è nel polmone o nel suo circolo: polmonite, embolia, edema, fibrosi, shunt.";
            else testo += o.grado ? (v.paco2 > 45 ? "È normale: il polmone scambia bene, il paziente semplicemente ventila poco. Pensa a sedativi, sistema nervoso, muscoli."
                : "È normale nonostante la PaO<sub>2</sub> ridotta: controlla la pressione atmosferica (quota) e i valori inseriti.") : "È entro il limite per età: lo scambio funziona.";
        }
        p.push({
            titolo: "Come sta l'ossigeno?",
            esito: o.tipo ? "Insufficienza respiratoria di tipo " + o.tipo : o.grado ? "Ipossiemia lieve" : o.gradoPf > 1 ? "P/F ridotto" : o.alterato ? "PaO<sub>2</sub> normale, gradiente aumentato" : "Ossigenazione nella norma",
            conto: `${PO2} ${n(v.pao2)} mmHg con ${FIO2} ${n(v.fio2 * 100)}% · P/F ${n(o.pf)} (${["normale", "poco ridotto", "ridotto", "molto ridotto", "gravemente ridotto"][o.gradoPf]})`
                + (o.gradiente != null ? `<br>Gradiente A-a ${n(o.gradiente)} mmHg${o.ariaAmbiente && o.atteso != null ? ` · limite per età ${n(o.atteso)}${rif("berend", "mellemgaard")}` : ""}` : ""),
            testo
        });
    }
    return p;
}

/* ---------- 5. Interfaccia ---------- */

const ESEMPI = [
    ["Chetoacidosi diabetica", { ph: 7.12, paco2: 19, hco3: 6, pao2: 112, fio2: 21, anni: 24, na: 134, k: 5.6, cl: 99, lattato: 1.8, hb: 15.2, ca: 1.2, glicemia: 480 }],
    ["BPCO riacutizzata", { ph: 7.26, paco2: 72, hco3: 31, pao2: 58, fio2: 28, anni: 72, na: 139, k: 4.4, cl: 97 }],
    ["Vomito ripetuto", { ph: 7.51, paco2: 47, hco3: 37, pao2: 88, fio2: 21, anni: 40, na: 137, k: 2.9, cl: 89 }],
    ["Embolia polmonare", { ph: 7.50, paco2: 28, hco3: 21.5, pao2: 62, fio2: 21, anni: 55, na: 139, k: 3.9, cl: 107 }],
    ["Sepsi con albumina bassa", { ph: 7.24, paco2: 34, hco3: 14, pao2: 78, fio2: 40, anni: 68, na: 136, k: 4.8, cl: 106, albumina: 2, lattato: 6.5, hb: 8.4, ca: 1.02, glicemia: 195 }],
    ["Overdose da oppioidi", { ph: 7.18, paco2: 72, hco3: 26, pao2: 55, fio2: 21, anni: 30, na: 140, k: 4.5, cl: 103 }],
    ["Insufficienza renale con potassio alto", { ph: 7.29, paco2: 26, hco3: 12, pao2: 96, fio2: 21, anni: 70, na: 136, k: 7.1, cl: 100, hb: 9.1, ca: 1.08, glicemia: 104 }],
    ["Tutto normale", { ph: 7.41, paco2: 39, hco3: 24, pao2: 95, fio2: 21, anni: 35, na: 140, k: 4.1, cl: 105, hb: 14, ca: 1.22, glicemia: 92 }]
];

//Mappa: PaCO2 in orizzontale, HCO3 in verticale. A pH costante i punti stanno su una retta per l'origine.
function disegnaMappa(v) {
    const W = 640, H = 460, L = 46, R = 74, T = 40, B = 46, X = [10, 90], Y = [0, 48];
    const x = c => L + (c - X[0]) / (X[1] - X[0]) * (W - L - R), y = h => H - B - (h - Y[0]) / (Y[1] - Y[0]) * (H - T - B);
    const pt = ([c, h]) => x(c).toFixed(1) + "," + y(h).toFixed(1);
    const pend = ph => hco3Calcolato(ph, 1);
    const poligono = punti => punti.map(pt).join(" ");
    const verticale = (f, da, a) => { //fascia di PaCO2 attesa al variare di HCO3
        const sx = [], dx = [];
        for (let h = da; h <= a; h++) { const e = f(h); sx.push([e.min, h]); dx.unshift([e.max, h]); }
        return poligono(sx.concat(dx));
    };
    const orizzontale = (f, tipo, da, a) => poligono([[da, f(da)[tipo] - 2], [a, f(a)[tipo] - 2], [a, f(a)[tipo] + 2], [da, f(da)[tipo] + 2]]);
    const fasce = [
        ["ac", verticale(COMPENSO.ma, 4, 22), "Acidosi metabolica compensata"], ["al", verticale(COMPENSO.mk, 26, 47), "Alcalosi metabolica compensata"],
        ["ac", orizzontale(COMPENSO.ra, "acuto", 45, 90), "Acidosi respiratoria acuta"], ["ac", orizzontale(COMPENSO.ra, "cronico", 45, 90), "Acidosi respiratoria cronica"],
        ["al", orizzontale(COMPENSO.rk, "acuto", 13, 35), "Alcalosi respiratoria acuta"], ["al", orizzontale(COMPENSO.rk, "cronico", 13, 35), "Alcalosi respiratoria cronica"]
    ];
    let s = "";
    for (let c = 10; c <= 90; c += 10) s += `<text class="tacca" x="${x(c)}" y="${H - B + 20}" text-anchor="middle">${c}</text>`;
    for (let h = 0; h <= 40; h += 10) s += `<line class="griglia" x1="${L}" x2="${W - R}" y1="${y(h)}" y2="${y(h)}"/><text class="tacca" x="${L - 8}" y="${y(h) + 4}" text-anchor="end">${h}</text>`;
    const bordo = k => k * X[1] <= Y[1] ? [X[1], k * X[1]] : [Y[1] / k, Y[1]];
    const a = pend(7.35), b = pend(7.45);
    s += `<polygon class="cuneo" points="${poligono([[X[0], a * X[0]], bordo(a), bordo(b), [X[0], b * X[0]]])}"/>`;
    s += fasce.map(f => `<polygon class="fascia ${f[0]}" points="${f[1]}"><title>${f[2]}</title></polygon>`).join("");
    s += [7.0, 7.2, 7.4, 7.6].map(ph => {
        const f = bordo(pend(ph)), destra = f[0] === X[1];
        return `<line class="iso" x1="${x(X[0])}" y1="${y(pend(ph) * X[0])}" x2="${x(f[0])}" y2="${y(f[1])}"/>`
            + `<text class="tacca" x="${x(f[0]) + (destra ? 6 : 0)}" y="${y(f[1]) + (destra ? 4 : -7)}" text-anchor="${destra ? "start" : "middle"}">pH ${n(ph, 1)}</text>`;
    }).join("");
    s += `<rect class="norma" x="${x(35)}" y="${y(26)}" width="${x(45) - x(35)}" height="${y(22) - y(26)}" rx="3"/>`;
    const et = (c, h, t, anc = "start") => `<text class="etichetta" x="${x(c)}" y="${y(h)}" text-anchor="${anc}">${t.split("|").map((r, i) => `<tspan x="${x(c)}" dy="${i ? "1.15em" : 0}">${r}</tspan>`).join("")}</text>`;
    s += et(23, 7, "Acidosi|metabolica") + et(41, 41, "Alcalosi|metabolica", "end")
        + et(88, 23, "Acidosi|resp. acuta", "end") + et(60, 43, "Acidosi|resp. cronica")
        + et(11, 31, "Alcalosi resp.|acuta (sopra)|cronica (sotto)");
    s += `<text class="asse" x="${(L + W - R) / 2}" y="${H - 6}" text-anchor="middle">PaCO₂ (mmHg)</text><text class="asse" x="${L - 36}" y="17">HCO₃⁻ (mmol/l)</text>`;
    let fuori = false;
    if (v) {
        const c = Math.min(X[1], Math.max(X[0], v.paco2)), h = Math.min(Y[1], Math.max(Y[0], v.hco3));
        fuori = c !== v.paco2 || h !== v.hco3;
        s += `<circle class="punto" cx="${x(c)}" cy="${y(h)}" r="9"><title>PaCO₂ ${n(v.paco2)}, HCO₃⁻ ${n(v.hco3, 1)}, pH ${n(v.ph, 2)}</title></circle>`;
    }
    return { svg: `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Mappa di PaCO₂ e bicarbonati con le zone dei disturbi${v ? `; paziente a PaCO₂ ${n(v.paco2)} e HCO₃⁻ ${n(v.hco3, 1)}` : ""}">${s}</svg>`, fuori };
}

if (typeof document !== "undefined") {
    const $ = id => document.getElementById(id);
    const campi = Object.keys(PLAUSIBILE);
    const predefiniti = { fio2: "21", patm: "760", ph2o: "47", rq: "0,8" };
    let esempio = null;

    //Accetta sia la virgola che il punto; NaN se non è un numero
    const leggi = k => { const s = $(k).value.trim().replace(",", "."); return s === "" ? null : Number(s); };

    const stato = (k, valore) => {
        if (valore == null) return "";
        if (Number.isNaN(valore)) return "non è un numero";
        const x = k === "fio2" && valore > 1 ? valore / 100 : k === "albumina" && valore > 10 ? valore / 10 : valore;
        if (x < PLAUSIBILE[k][0] || x > PLAUSIBILE[k][1]) return "da controllare";
        if (k === "albumina") return x < 3.5 ? "↓ bassa" : "";
        if (!NORMA[k]) return "";
        return (["hb", "glicemia"].includes(k) ? ["↓ bassa", "", "↑ alta"] : ["↓ basso", "", "↑ alto"])[livello(x, NORMA[k]) + 1];
    };

    const mostraCorrezioni = r => {
        const schede = correzioni(r), minore = r.v.anni != null && r.v.anni < 18;
        const elenco = x => `<ul>${x.map(y => `<li>${y}</li>`).join("")}</ul>`;
        $("correzioni").innerHTML = !schede.length ? "" : `<h2>Cosa fare subito</h2>` + (minore
            ? `<p class="premessa">Le indicazioni di questa sezione valgono solo per gli adulti, quindi per questo paziente non le mostro. Chiama il pediatra o l'anestesista.</p>`
            : `<p class="premessa">Primo livello, per adulti. Controlla allergie, funzione renale e controindicazioni prima di prescrivere.${r.incongruente || r.primario.tipo === "incoerente" ? " <strong>I valori inseriti non sono coerenti tra loro: verificali prima di trattare.</strong>" : ""}</p>
            <div class="schede">${schede.map(c => `<article><h3>${c.titolo}${c.urgente ? " <span class=\"urgente\">Urgente</span>" : ""}</h3>${elenco(c.subito)}<p class="chiama"><b>Chi chiamare.</b> ${c.chiama}</p>`
                + (c.voci ? `<details><summary>Approfondisci: il secondo livello</summary>${elenco(c.voci)}${c.attenzione ? `<p class="attenzione"><b>Attenzione.</b> ${c.attenzione}</p>` : ""}</details>` : "") + "</article>").join("")}</div>`);
    };

    const aggiorna = () => {
        const v = {}, nonNumeri = [];
        campi.forEach(k => {
            v[k] = leggi(k);
            const s = stato(k, v[k]);
            $(k + "-stato").textContent = s;
            $(k).setAttribute("aria-invalid", /numero|controllare/.test(s));
            if (Number.isNaN(v[k])) { nonNumeri.push(k); v[k] = null; }
            else if (v[k] == null && ["patm", "ph2o", "rq"].includes(k)) delete v[k]; //vuoto = predefinito
        });
        const r = nonNumeri.length ? { ok: false, errori: nonNumeri, mancanti: [] } : analizza(v);
        const vuoto = campi.every(k => $(k).value.trim() === (predefiniti[k] || ""));
        const mappa = disegnaMappa(r.ok ? r.v : null);
        $("mappa").innerHTML = mappa.svg;
        $("mappa-nota").textContent = r.ok ? "Il punto è il tuo paziente." + (mappa.fuori ? " È fuori scala: è disegnato sul bordo." : "") : "Qui comparirà il punto del tuo paziente.";
        $("verdetto").className = "verdetto " + (r.ok ? ["acido", "neutro", "basico"][r.statoPh + 1] : "vuoto");
        $("ago").hidden = !r.ok;
        if (!r.ok) {
            $("titolo").textContent = r.errori.length ? "Controlla i valori" : vuoto ? "Inserisci pH e PaCO₂ per iniziare" : "Manca " + r.mancanti.map(k => NOMI[k]).join(" e ");
            $("sintesi").textContent = r.errori.length ? "Sembra un errore di battitura: " + r.errori.map(k => NOMI[k]).join(", ") + "."
                : "Il risultato si aggiorna mentre scrivi. Se non ricordi come funziona, prova un esempio qui sopra.";
            $("avvisi").innerHTML = $("passi").innerHTML = $("cause").innerHTML = "";
            //Senza pH o PaCO2 potassio, sodio, emoglobina, calcio e glicemia si trattano lo stesso
            if (r.errori.length) $("correzioni").innerHTML = "";
            else mostraCorrezioni({ v, lista: [], gap: null, primario: { tipo: "" } });
            $("dettagli").hidden = true;
            return;
        }
        $("dettagli").hidden = false;
        $("ago").style.left = Math.min(100, Math.max(0, (r.v.ph - 6.9) / 0.9 * 100)) + "%";
        $("ago").textContent = n(r.v.ph, 2);
        $("titolo").textContent = titoloVerdetto(r);
        $("sintesi").innerHTML = (esempio ? `<b>Esempio: ${esempio}.</b> ` : "") + frasiVerdetto(r);
        $("avvisi").innerHTML = avvisi(r).map(a => `<li>${a}</li>`).join("");
        $("passi").innerHTML = passi(r).map(p => `<li><h3>${p.titolo}</h3><p class="esito">${p.esito}</p>${p.conto ? `<p class="conto">${p.conto}</p>` : ""}<p class="spiega">${p.testo}</p></li>`).join("");
        mostraCorrezioni(r);
        $("cause").innerHTML = r.lista.length ? "<h2>A cosa pensare</h2><div class=\"griglia-cause\">" + r.lista.map(k => {
            const [t, perche, voci, poi] = testoCausa(k, r.gap), fonte = rif({ ma: "msdma", mk: "msdmk", ra: "msdra", rk: "msdrk" }[k]);
            return `<article><h3>${t}</h3><p>${perche}${fonte}</p><ul>${voci.map(x => `<li>${x}</li>`).join("")}</ul>${poi ? `<p class="poi">${poi}</p>` : ""}</article>`;
        }).join("") + "</div>" : "";
    };

    const riempi = valori => campi.forEach(k => { $(k).value = valori[k] != null ? String(valori[k]).replace(".", ",") : predefiniti[k] || ""; });

    $("esempi").innerHTML = "<option value=\"\">Prova un esempio</option>" + ESEMPI.map((e, i) => `<option value="${i}">${e[0]}</option>`).join("");
    $("esempi").addEventListener("change", e => {
        if (e.target.value === "") return;
        esempio = ESEMPI[e.target.value][0];
        riempi(ESEMPI[e.target.value][1]);
        aggiorna();
    });
    $("modulo").addEventListener("input", e => {
        if (e.target.id === "esempi") return;
        esempio = null;
        $("esempi").value = "";
        aggiorna();
    });
    $("modulo").addEventListener("submit", e => { e.preventDefault(); $("verdetto").scrollIntoView(); });
    $("svuota").addEventListener("click", () => { esempio = null; $("esempi").value = ""; riempi({}); aggiorna(); $("ph").focus(); });
    $("mostra").addEventListener("change", e => document.body.classList.toggle("compatto", !e.target.checked));
    document.body.classList.toggle("compatto", !$("mostra").checked);
    document.querySelectorAll("[data-rif]").forEach(e => { e.innerHTML = rif(...e.dataset.rif.split(" ")); });
    $("conta-fonti").textContent = `${FONTI.filter(f => !f[4]).length} fonti su ${FONTI.length} sono state viste solo in abstract o estratti.`;
    $("fonti").innerHTML = FONTI.map((f, i) => (f[1] ? `${i ? "</ol>" : ""}<h4>${f[1]}</h4><ol start="${i + 1}">` : "")
        + `<li id="fonte-${i + 1}">${f[3] ? `<a href="${f[3]}" target="_blank" rel="noopener">${f[2]}</a>` : f[2]}${f[4] ? `<br>${f[4]}` : " Consultata solo su estratti: aprila prima di affidartici."}</li>`).join("") + "</ol>";
    //Usata da emogas-ocr.js dopo la conferma: sostituisce tutti i valori precedenti
    window.inserisciValori = valori => {
        esempio = null;
        $("esempi").value = "";
        riempi(valori);
        aggiorna();
        $("verdetto").scrollIntoView();
    };
    riempi({});
    aggiorna();
}

if (typeof module !== "undefined") module.exports = { analizza, correzioni, FONTI, PLAUSIBILE, phCalcolato };
