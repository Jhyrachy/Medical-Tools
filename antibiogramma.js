/* Antibiogramma urologico.
   Parte 1: dati (farmaci, resistenze naturali, adatti per sede). Parte 2: consiglia(), le regole, senza toccare la pagina.
   Parte 3: leggiAntibiogramma(), dal testo della foto agli esiti. Parte 4: interfaccia. */

/* ---------- 1. Dati ---------- */

const PMCA = "https://pmc.ncbi.nlm.nih.gov/articles/";
const FONTI_ANTIBIOGRAMMA = [
    ["eau", "EAU Guidelines on Urological Infections, aggiornamento marzo 2026: batteriuria p. 14–15, cistite p. 19–20, pielonefrite e forme sistemiche p. 27–32, catetere p. 34–35, prostatite p. 42–43, epididimite p. 44–46, profilassi p. 63–69.", "https://uroweb.org/guidelines/urological-infections", true],
    ["tabelle", "EUCAST Clinical Breakpoint Tables v. 16.1, giugno 2026. Letti Enterobacterales, Pseudomonas, stafilococchi, enterococchi.", "https://www.eucast.org", true],
    ["dosi", "EUCAST Dosages used to define breakpoints v. 16.0, 2026.", "https://www.eucast.org", true],
    ["resistenze", "EUCAST Expected Resistant Phenotypes v. 1.2, gennaio 2023.", "https://www.eucast.org", true],
    ["attesi", "EUCAST Expected Susceptible Phenotypes v. 1.1, marzo 2022.", "https://www.eucast.org", true],
    ["prostata", "Ge R, Nian X, Liu B, et al. Antibiotic Pharmacokinetics and Prostate Penetration in Bacterial Prostatitis: A Systematic Review. Infect Dis Ther 2026;15(5):1203–1248, tabella 2. doi:10.1007/s40121-026-01341-4.", PMCA + "PMC13129020/", true],
    ["lettera", "Hamon A, Jullien V, Dinh A, et al. A Letter to the Editor Regarding “Antibiotic Pharmacokinetics and Prostate Penetration in Bacterial Prostatitis: Can We Draw Conclusions from Measured Prostatic Concentrations Reported in the Literature?” Infect Dis Ther 2026;15(10):2835–2837. doi:10.1007/s40121-026-01415-3.", PMCA + "PMC13570851/", true],
    ["aware", "Manuale antibiotici AWaRe, edizione italiana AIFA del libro OMS: allergie p. 28–30, profilassi p. 443–449.", "https://www.aifa.gov.it", true],
    ["brasile", "Truzzi JC, Figueiredo AA, Correia JAP, et al. Infection Prophylaxis in Urological Diagnostic and Surgical Procedures – A narrative review and Recommendations. Int Braz J Urol 2025;51(6):e20250333. doi:10.1590/S1677-5538.IBJU.2025.0333.", PMCA + "PMC12588627/", true],
    ["aua", "American Urological Association. Urologic Procedures and Antimicrobial Prophylaxis, 2019: testo e Tabella V, farmaci per procedura.", "https://www.auanet.org/guidelines-and-quality/quality-and-measurement/quality-improvement/clinical-consensus-statement-and-quality-improvement-issue-brief-(ccs-and-qiib)/urologic-procedures-and-antimicrobial-prophylaxis", true],
    ["protesi", "Bratosin F, Cut TG, Nara Y, et al. Systemic Perioperative Antimicrobial Prophylaxis for Penile Prosthesis Implantation: A Systematic Review. Antibiotics 2026;15(10):958. doi:10.3390/antibiotics15100958.", PMCA + "PMC13700889/", true],
    ["idsa", "Tamma PD, Bonomo RA, Heil EL, Justo JA, Satlin MJ, Mathers AJ. Infectious Diseases Society of America 2026 Guidance on the Treatment of Antimicrobial-Resistant Gram-Negative Infections. Clin Infect Dis 2026. doi:10.1093/cid/ciag481.", "https://doi.org/10.1093/cid/ciag481", true],
    ["escmid", "Paul M, Carrara E, Retamar P, et al. European Society of Clinical Microbiology and Infectious Diseases (ESCMID) guidelines for the treatment of infections caused by multidrug-resistant Gram-negative bacilli. Clin Microbiol Infect 2022;28(4):521–547. doi:10.1016/j.cmi.2021.11.025.", "https://doi.org/10.1016/j.cmi.2021.11.025", true],
    ["sbi", "Zavascki AP, Chebabo A, Cunha CA, et al. Guideline for antimicrobial treatment of multidrug-resistant Gram-negative infections: practice recommendations of the Brazilian Society of Infectious Diseases. Braz J Infect Dis 2025;29(6):104589. doi:10.1016/j.bjid.2025.104589.", PMCA + "PMC12589972/", true],
    ["chinoloni", "Kherroubi L, Bacon J, Rahman KM. Navigating fluoroquinolone resistance in Gram-negative bacteria: a comprehensive evaluation. JAC Antimicrob Resist 2024;6(4):dlae127. doi:10.1093/jacamr/dlae127.", PMCA + "PMC11323783/", true],
    ["consulenza", "Arias Ramos D, Alzate JA, Moreno Gómez GA, et al. Empirical treatment and mortality in bacteremia due to extended spectrum β-lactamase producing Enterobacterales (ESβL-E), a retrospective cross-sectional study in a tertiary referral hospital from Colombia. Ann Clin Microbiol Antimicrob 2023;22:13. doi:10.1186/s12941-023-00566-2.", PMCA + "PMC9933341/", true],
    ["calcoli", "EAU Guidelines on Urolithiasis, 2026: infezione con ostruzione p. 18, litotrissia p. 20, ureteroscopia p. 22–24, percutanea p. 27–28, antibiotici p. 28–29.", "https://uroweb.org/guidelines/urolithiasis", true],
    ["settegiorni", "Danilovic A, Talizin TB, Torricelli FCM, et al. One week pre-operative oral antibiotics for percutaneous nephrolithotomy reduce risk of infection: a systematic review and meta-analysis. Int Braz J Urol 2023;49(2):184–193. doi:10.1590/S1677-5538.IBJU.2022.0544.", PMCA + "PMC10247227/", true],
    ["dosesingola", "Osorio-Ospina F, Bueno-Serrano G, Ruiz-de-Castroviejo J, et al. Targeted Antibiotic Prophylaxis in Percutaneous Nephrolithotomy: Results of a Protocol Based on Preoperative Urine Culture and Risk Assessment. J Clin Med 2025;14(15):5249. doi:10.3390/jcm14155249.", PMCA + "PMC12346912/", true],
    ["calcolo", "Paonessa JE, Gnessin E, Bhojani N, et al. Preoperative Bladder Urine Culture as a Predictor of Intraoperative Stone Culture Results: Clinical Implications and Relationship to Stone Composition. J Urol 2016;196(3):769–774. doi:10.1016/j.juro.2016.03.148.", PMCA + "PMC5867897/", true],
    ["rirs", "Bosio A, Alessandria E, Bertello G, et al. Persistent asymptomatic bacteriuria despite targeted antibiotic treatment predicts infectious complications after RIRS: a 10-year experience with 1122 procedures. World J Urol 2026;44:368. doi:10.1007/s00345-026-06412-2.", PMCA + "PMC13186788/", true],
    ["nitro", "Szlachta-McGinn A, Ackerman AL. Nitrofurantoin treatment and prophylaxis for recurrent urinary tract infections in women: First-line for a reason. PLoS Pathog 2026. doi:10.1371/journal.ppat.1014516.", PMCA + "PMC13472370/", true],
    ["tessuti", "Hamon A, Jullien V, Cattoir V, Dinh A, Lemaitre F, Lafaurie M, Lefort A; IUMACA study group. Antibiotic penetration in the male urinary tract: a critical review of pharmacokinetic and pharmacodynamic evidence. Infect Dis Now 2026;56(6S):105316. doi:10.1016/j.idnow.2026.105316.", "https://doi.org/10.1016/j.idnow.2026.105316", true]
];

//id: [nome, classe, via, dose standard, dose aumentata]. Dosi EUCAST. via: "os", "ev" o "os/ev"
const FARMACI = {
    fosfomicina: ["Fosfomicina (bustina)", "fosfonico", "os", "3 g in dose unica", ""],
    nitrofurantoina: ["Nitrofurantoina", "nitrofurano", "os", "100 mg ogni 12 ore (forma a rilascio prolungato)", ""],
    pivmecillinam: ["Pivmecillinam", "penicillina", "os", "400 mg ogni 8 ore", ""],
    cotrimoxazolo: ["Cotrimoxazolo", "sulfamidico", "os/ev", "160/800 mg ogni 12 ore", "240/1200 mg ogni 12 ore"],
    trimetoprim: ["Trimetoprim", "trimetoprim", "os", "200 mg ogni 12 ore", ""],
    ampicillina: ["Ampicillina o amoxicillina", "penicillina", "os/ev", "ampicillina 2 g ev ogni 8 ore, o amoxicillina 500 mg per bocca ogni 8 ore", "ampicillina 2 g ev ogni 6 ore, o amoxicillina 750 mg–1 g per bocca ogni 8 ore"],
    amoxclav: ["Amoxicillina-clavulanato", "penicillina", "os/ev", "500/125 mg per bocca ogni 8 ore, o 1/0,2 g ev ogni 6–8 ore", "875/125 mg per bocca ogni 8 ore, o 2/0,2 g ev ogni 8 ore"],
    cefalexina: ["Cefalexina o cefadroxil", "cefalosporina", "os", "cefadroxil 500 mg ogni 12 ore", ""],
    cefuroxima: ["Cefuroxima", "cefalosporina", "os/ev", "250 mg per bocca ogni 12 ore, o 750 mg ev ogni 8 ore", "500 mg per bocca ogni 12 ore, o 1,5 g ev ogni 8 ore"],
    cefixima: ["Cefixima", "cefalosporina", "os", "200–400 mg ogni 12 ore", ""],
    cefpodoxima: ["Cefpodoxima", "cefalosporina", "os", "100–200 mg ogni 12 ore", ""],
    ciprofloxacina: ["Ciprofloxacina", "chinolone", "os/ev", "500 mg per bocca o 400 mg ev, ogni 12 ore", "750 mg per bocca ogni 12 ore, o 400 mg ev ogni 8 ore"],
    levofloxacina: ["Levofloxacina", "chinolone", "os/ev", "500 mg una volta al giorno", "500 mg ogni 12 ore"],
    doxiciclina: ["Doxiciclina o tetraciclina", "tetraciclina", "os", "doxiciclina 100 mg al giorno", ""],
    linezolid: ["Linezolid", "oxazolidinone", "os/ev", "600 mg ogni 12 ore", ""],
    cefazolina: ["Cefazolina", "cefalosporina", "ev", "1 g ogni 8 ore", "2 g ogni 8 ore"],
    ceftriaxone: ["Ceftriaxone o cefotaxima", "cefalosporina", "ev", "ceftriaxone 2 g al giorno, o cefotaxima 1 g ogni 8 ore", "ceftriaxone 2 g ogni 12 ore, o cefotaxima 2 g ogni 8 ore"],
    ceftazidima: ["Ceftazidima", "cefalosporina", "ev", "1 g ogni 8 ore", "2 g ogni 8 ore"],
    cefepime: ["Cefepime", "cefalosporina", "ev", "1 g ogni 8 ore, o 2 g ogni 12 ore", "2 g ogni 8 ore"],
    gentamicina: ["Gentamicina", "aminoglicoside", "ev", "6–7 mg/kg una volta al giorno", ""],
    amikacina: ["Amikacina", "aminoglicoside", "ev", "25–30 mg/kg una volta al giorno", ""],
    piptazo: ["Piperacillina-tazobactam", "penicillina", "ev", "4,5 g ogni 6 ore in 30 minuti, o ogni 8 ore in 4 ore", "4,5 g ogni 6 ore in 3 ore"],
    ertapenem: ["Ertapenem", "carbapenemico", "ev", "1 g al giorno", ""],
    meropenem: ["Meropenem", "carbapenemico", "ev", "1 g ogni 8 ore", "2 g ogni 8 ore in 3 ore"],
    imipenem: ["Imipenem", "carbapenemico", "ev", "500 mg ogni 6 ore", "1 g ogni 6 ore"],
    vancomicina: ["Vancomicina", "glicopeptide", "ev", "1 g ogni 12 ore, poi secondo peso e livelli nel sangue", ""],
    teicoplanina: ["Teicoplanina", "glicopeptide", "ev", "400 mg al giorno", ""],
    ceftazavi: ["Ceftazidima-avibactam", "cefalosporina", "ev", "2/0,5 g ogni 8 ore in 2 ore", ""],
    ceftolotazo: ["Ceftolozano-tazobactam", "cefalosporina", "ev", "1/0,5 g ogni 8 ore in 1 ora", ""],
    colistina: ["Colistina", "polimixina", "ev", "la decide l'infettivologo", ""],
    oxacillina: ["Oxacillina o cefoxitina (test)", "test", "", "", ""]
};
const nomeDi = id => FARMACI[id][0], classeDi = id => FARMACI[id][1];
const PER_BOCCA = Object.keys(FARMACI).filter(id => FARMACI[id][2].startsWith("os")), ENDOVENA = Object.keys(FARMACI).filter(id => !FARMACI[id][2].startsWith("os"));

//Resistenze naturali, dalle tabelle 1, 2 e 4 di EUCAST. Le classi si scrivono con il cancelletto.
const GRAM_NEG = ["vancomicina", "teicoplanina", "linezolid", "oxacillina"];
const GERMI = {
    ecoli: ["Escherichia coli", "entero", []],
    kpneumoniae: ["Klebsiella pneumoniae", "entero", ["ampicillina"]],
    koxytoca: ["Klebsiella oxytoca", "entero", ["ampicillina"]],
    kaerogenes: ["Klebsiella (ex Enterobacter) aerogenes", "entero", ["ampicillina", "amoxclav", "cefazolina", "cefalexina"], true],
    pmirabilis: ["Proteus mirabilis", "entero", ["doxiciclina", "colistina", "nitrofurantoina"]],
    pvulgaris: ["Proteus vulgaris", "entero", ["ampicillina", "cefazolina", "cefalexina", "cefuroxima", "doxiciclina", "colistina", "nitrofurantoina"]],
    ecloacae: ["Enterobacter cloacae", "entero", ["ampicillina", "amoxclav", "cefazolina", "cefalexina"], true],
    cfreundii: ["Citrobacter freundii", "entero", ["ampicillina", "amoxclav", "cefazolina", "cefalexina"], true],
    ckoseri: ["Citrobacter koseri", "entero", ["ampicillina"]],
    mmorganii: ["Morganella morganii", "entero", ["ampicillina", "amoxclav", "cefazolina", "cefalexina", "doxiciclina", "colistina", "nitrofurantoina"]],
    providencia: ["Providencia", "entero", ["ampicillina", "amoxclav", "cefazolina", "cefalexina", "doxiciclina", "colistina", "nitrofurantoina"]],
    smarcescens: ["Serratia marcescens", "entero", ["ampicillina", "amoxclav", "cefazolina", "cefalexina", "cefuroxima", "colistina", "nitrofurantoina"], true],
    paeruginosa: ["Pseudomonas aeruginosa", "nonferm", ["ampicillina", "amoxclav", "cefazolina", "cefalexina", "cefuroxima", "cefixima", "cefpodoxima", "ceftriaxone", "ertapenem", "trimetoprim", "cotrimoxazolo", "doxiciclina"]],
    abaumannii: ["Acinetobacter baumannii", "nonferm", ["ampicillina", "amoxclav", "cefazolina", "cefalexina", "cefuroxima", "ceftriaxone", "ertapenem", "trimetoprim", "fosfomicina", "doxiciclina"]],
    efaecalis: ["Enterococcus faecalis", "enterococco", ["#cefalosporina", "#aminoglicoside", "colistina"]],
    efaecium: ["Enterococcus faecium", "enterococco", ["#cefalosporina", "#aminoglicoside", "colistina"]],
    saureus: ["Staphylococcus aureus", "stafilo", ["ceftazidima", "colistina"]],
    ssaprophyticus: ["Staphylococcus saprophyticus", "stafilo", ["ceftazidima", "fosfomicina", "colistina"]],
    cns: ["Altro stafilococco coagulasi-negativo", "stafilo", ["ceftazidima", "colistina"]],
    altro: ["Altro germe", "altro", []]
};

//ESBL segnalato dal laboratorio, o probabile per la resistenza alle cefalosporine di terza generazione
const AMPC_IDSA = ["ecloacae", "kaerogenes", "cfreundii"];
const FORSE_ESBL = ["kpneumoniae", "koxytoca", "ecoli", "pmirabilis"];
//Situazioni in cui l'EAU vuole una copertura larga: paziente grave o vie urinarie ostruite. Con batteri nel sangue si resta prudenti
const critico = d => !!(d.grave || d.ostruzione || d.batteriemia);
const conEsbl = d => !!GERMI[d.germe] && GERMI[d.germe][1] === "entero" && (!!d.esbl || (FORSE_ESBL.includes(d.germe) && d.esiti.ceftriaxone === "R"));

function naturale(germe, id) {
    const g = GERMI[germe];
    if (!g) return false;
    return g[2].includes(id) || g[2].includes("#" + classeDi(id)) || ((g[1] === "entero" || g[1] === "nonferm") && GRAM_NEG.includes(id));
}

//EUCAST ha limiti solo per la cistite non complicata: la "S" del referto non garantisce niente altrove
const SOLO_CISTITE = ["fosfomicina", "nitrofurantoina", "pivmecillinam", "cefalexina", "cefixima", "cefpodoxima", "trimetoprim"];

//Quanto ogni farmaco è adatto alla sede. Quelli non elencati sono "solo se non c'è altro".
const SEDI = {
    vescica: { si: ["fosfomicina", "nitrofurantoina", "pivmecillinam"], alt: ["cotrimoxazolo", "trimetoprim", "cefpodoxima", "cefalexina"], no: ["doxiciclina"] },
    vescicaUomo: { si: ["cotrimoxazolo"], alt: ["pivmecillinam", "nitrofurantoina", "trimetoprim"], no: ["doxiciclina"] },
    rene: { si: ["ciprofloxacina", "levofloxacina", "cotrimoxazolo", "ceftriaxone"], alt: ["ampicillina", "amoxclav", "cefuroxima", "cefazolina", "cefpodoxima", "ceftazidima", "cefepime", "gentamicina", "amikacina", "piptazo"], no: ["nitrofurantoina", "fosfomicina", "pivmecillinam", "cefalexina", "cefixima", "trimetoprim", "doxiciclina"] },
    prostata: { si: ["ciprofloxacina", "levofloxacina", "cotrimoxazolo", "ceftriaxone"], alt: ["ceftazidima", "cefepime", "gentamicina", "amikacina", "piptazo", "ampicillina"], no: ["nitrofurantoina", "fosfomicina", "pivmecillinam", "cefalexina", "cefixima", "trimetoprim", "doxiciclina"] },
    prostataCronica: { si: ["ciprofloxacina", "levofloxacina"], alt: ["cotrimoxazolo"], ris: ["fosfomicina", "trimetoprim"], no: "resto" },
    epididimo: { si: ["levofloxacina", "ciprofloxacina", "cotrimoxazolo"], alt: ["ceftriaxone", "piptazo"], no: ["nitrofurantoina", "fosfomicina", "pivmecillinam", "cefalexina", "cefixima", "trimetoprim"] },
    preProstata: { si: ["cotrimoxazolo"], alt: ["ciprofloxacina", "levofloxacina", "ceftriaxone", "cefuroxima", "cefazolina", "trimetoprim"], no: ["nitrofurantoina", "pivmecillinam", "cefalexina", "cefixima", "cefpodoxima", "doxiciclina"] },
    preRene: { si: ["cotrimoxazolo"], alt: ["ampicillina", "amoxclav", "cefuroxima", "cefazolina", "ceftriaxone", "gentamicina", "amikacina"], no: ["nitrofurantoina", "fosfomicina", "pivmecillinam", "cefalexina", "doxiciclina"] },
    //Uretere, rene e calcolo: si apre la via escretrice e l'urina in pressione può passare nel sangue
    preAlta: { si: ["cotrimoxazolo", "cefuroxima"], alt: ["amoxclav", "ceftriaxone", "cefazolina", "ampicillina", "gentamicina", "amikacina", "trimetoprim"], ris: ["nitrofurantoina", "fosfomicina"], no: ["pivmecillinam", "cefalexina", "doxiciclina"] },
    preVescica: { si: ["cotrimoxazolo", "cefuroxima"], alt: ["ampicillina", "amoxclav", "cefazolina", "ceftriaxone", "gentamicina", "trimetoprim"], ris: ["fosfomicina", "nitrofurantoina", "pivmecillinam", "cefalexina"], no: ["doxiciclina"] }
};
const DI_PROSTATA = ["prostata", "prostataCronica", "preProstata"];

//Rapporto fra concentrazione nella prostata e nel sangue (Ge 2026, tabella 2)
const NELLA_PROSTATA = {
    chinolone: "arriva molto bene nella prostata: più che nel sangue", sulfamidico: "il trimetoprim si concentra nella prostata, oltre 2 volte il sangue", trimetoprim: "si concentra nella prostata, oltre 2 volte il sangue",
    cefalosporina: "nella prostata arriva a metà circa del sangue", penicillina: "nella prostata non infiammata arriva poco: meno del 40% del sangue", carbapenemico: "nella prostata arriva in modo variabile, meglio se è infiammata",
    aminoglicoside: "nella prostata i dati sono pochi, soprattutto sulla tobramicina", fosfonico: "nella prostata arriva a circa il 60–70% del sangue, ma l'efficacia clinica è incerta"
};

const PROCEDURE = {
    turp: ["TURP, HoLEP, adenomectomia", "preProstata"],
    turb: ["TURB", "preVescica"],
    urs: ["Ureteroscopia (URS)", "preAlta"],
    rirs: ["Chirurgia retrograda del rene (RIRS)", "preAlta"],
    pcnl: ["Percutanea (PCNL)", "preAlta"],
    ecirs: ["Percutanea e retrograda insieme (ECIRS)", "preAlta"],
    eswl: ["Litotrissia extracorporea", "preAlta"],
    stent: ["Cambio di stent o nefrostomia", "preAlta"],
    cisto: ["Cistoscopia, urodinamica", null],
    biopsiaP: ["Biopsia prostatica transperineale", "preProstata"],
    biopsiaR: ["Biopsia prostatica transrettale", "preProstata"],
    protesi: ["Protesi peniena o sfintere", "preRene"],
    maggiore: ["Prostatectomia radicale, nefrectomia", "preRene"],
    cistectomia: ["Cistectomia con derivazione", "preRene"],
    uretra: ["Uretroplastica", "preRene"],
    sling: ["Sling e chirurgia vaginale", "preRene"],
    scroto: ["Scroto e inguine: orchiectomia, idrocele, varicocele, vasectomia", null],
    circoncisione: ["Circoncisione, biopsia del pene", null]
};

/* ---------- 2. Regole ---------- */

//d: { situazione, sesso, procedura, coltura, germe, esiti, grave, catetere, prostataEsclusa, gravidanza, vfg, penicillina ("no"|"lieve"|"grave"), sulfa, chinoloni }
/* Che cosa si apre in ogni intervento: [tessuto da proteggere, perché, tempi prima dell'intervento, in sala].
   Ogni voce è [testo, fonti...]. */
const RIPETI = ["<b>Se puoi, ripeti l'urinocoltura</b> a fine cura."];
const PELVI = ["<b>Manda in coltura l'urina della pelvi o il calcolo</b>: prevedono la sepsi meglio dell'urinocoltura fatta prima.", "calcoli:27/28"];
const SETTE = ["<b>7 giorni</b>, non 2: con urinocoltura positiva, stent o nefrostomia la sepsi è scesa di 3 volte.", "calcoli:28", "settegiorni"];
const TAGLIO = {
    turp: { tessuto: "Prostata", perche: ["Si taglia dentro la prostata, dove molti farmaci arrivano poco: conta il trimetoprim, che lì si concentra.", "prostata"], tempi: [["<b>Durata non fissata</b> dall'EAU. Curare la batteriuria riduce molto le infezioni dopo TURP e TURB: rischio 0,20.", "eau:14"], ["<b>Una dose o 3–5 giorni</b>: stessi risultati in un solo studio, su pazienti con lesione midollare.", "eau:14"], RIPETI], sala: [["<b>Sii coperto quando inizi</b>: la dose va data prima di tagliare.", "aua"]] },
    turb: { tessuto: "Parete della vescica", perche: ["Si taglia la parete, non basta un farmaco che resta nell'urina."], tempi: [["<b>Durata non fissata</b> dall'EAU. Curare la batteriuria riduce molto le infezioni dopo TURP e TURB: rischio 0,20.", "eau:14"], ["<b>Una dose o 3–5 giorni</b>: stessi risultati in un solo studio, su pazienti con lesione midollare.", "eau:14"], RIPETI], sala: [["<b>Sii coperto quando inizi</b>: la dose va data prima di tagliare.", "aua"]] },
    urs: { tessuto: "Uretere, rene e sangue", perche: ["L'irrigazione aumenta la pressione nel rene e può spingere urina e batteri nel sangue.", "calcoli:22"], tempi: [["<b>Durata non fissata</b> dall'EAU: basta trattare prima di togliere il calcolo.", "calcoli:29"], RIPETI], sala: [["<b>Tieni bassa la pressione</b> e l'intervento sotto 90 minuti.", "calcoli:22"]] },
    rirs: { tessuto: "Rene, calcolo e sangue", perche: ["Si lavora nel rene con irrigazione in pressione: urina e batteri possono passare nel sangue.", "calcoli:22"], tempi: [["<b>Durata non fissata</b> dall'EAU.", "calcoli:29"], ["<b>Ripeti l'urinocoltura.</b> Se resta positiva nonostante la cura, il rischio di infezione sale (odds ratio 1,8 su 1.122 RIRS): opera sotto antibiotico e valuta se rimandare.", "rirs"]], sala: [["<b>Tieni bassa la pressione</b>, con guaina ureterale se serve, e l'intervento sotto 90 minuti.", "calcoli:22"], ["<b>Se puoi, manda in coltura il calcolo</b>: può avere germi diversi dall'urina. Il dato viene dalla percutanea.", "calcolo"]] },
    pcnl: { tessuto: "Rene, calcolo e sangue", perche: ["Si attraversa il rene e si rompe un calcolo che può contenere batteri.", "calcoli:27"], tempi: [SETTE, ["<b>Non tutti concordano</b>: in una serie di 187 percutanee una dose sola, scelta sull'antibiogramma, non ha dato più infezioni.", "dosesingola"]], sala: [PELVI, ["<b>L'urinocoltura può ingannare</b>: in 776 percutanee il calcolo aveva germi non previsti in quasi un caso su quattro.", "calcolo"]] },
    ecirs: { tessuto: "Rene, uretere, calcolo e sangue", perche: ["Somma i rischi: si attraversa il rene e si irriga anche dall'uretere.", "calcoli:22/27"], tempi: [["<b>Non ho trovato studi solo sull'ECIRS</b>: uso le regole della percutanea."], SETTE], sala: [PELVI, ["<b>Tieni bassa la pressione</b>: due vie di irrigazione, controlla che l'acqua esca.", "calcoli:22"]] },
    eswl: { tessuto: "Rene e calcolo", perche: ["Non si taglia, ma i frammenti possono liberare batteri."], tempi: [["<b>Con urine sterili non serve</b>, nemmeno con stent o nefrostomia.", "calcoli:20"], ["<b>Con batteriuria</b> tratta prima: la durata non è fissata.", "calcoli:29"]], sala: [] },
    stent: { tessuto: "Uretere, rene e sangue", perche: ["Lo stent vecchio è spesso colonizzato e il cambio muove i batteri. È un fattore di rischio per infezione.", "eau:14"], tempi: [["<b>Durata non fissata</b>: basta essere coperto durante il cambio."]], sala: [] },
    biopsiaP: { tessuto: "Prostata", perche: ["L'ago attraversa la prostata, ma non il retto: il rischio è più basso.", "eau:68"], tempi: [RIPETI], sala: [] },
    biopsiaR: { tessuto: "Prostata e sangue", perche: ["L'ago porta nella prostata anche i batteri del retto: l'urinocoltura non li mostra.", "eau:68/69"], tempi: [["<b>Valuta il tampone rettale</b>: la profilassi mirata si sceglie su quello.", "eau:68/69"]], sala: [] },
    protesi: { tessuto: "Pene, scroto e pelle", perche: ["I batteri della pelle contano quanto quelli dell'urina: l'urinocoltura non basta a scegliere la profilassi.", "aua"], tempi: [["<b>Prima urine sterili</b>, poi l'impianto."]], sala: [["<b>Aggiungi la profilassi della protesi</b>: scegli «urine sterili» per vederla."]] },
    maggiore: { tessuto: "Pelle, tessuti profondi e via urinaria", perche: ["Serve un farmaco presente nel sangue e nei tessuti all'incisione."], tempi: [RIPETI], sala: [["<b>Aggiungi la profilassi della ferita</b>: scegli «urine sterili» per vederla."]] },
    cistectomia: { tessuto: "Pelle, intestino e via urinaria", perche: ["Si apre anche l'intestino: l'urinocoltura non ne mostra i batteri."], tempi: [RIPETI], sala: [["<b>Aggiungi la profilassi per l'intestino</b>: scegli «urine sterili» per vederla."]] },
    uretra: { tessuto: "Uretra e innesto", perche: ["Un'infezione può far perdere l'innesto: serve un farmaco nei tessuti."], tempi: [RIPETI], sala: [] },
    sling: { tessuto: "Vagina e tessuti attorno all'uretra", perche: ["Si passa dalla vagina: contano anche i suoi batteri.", "aua"], tempi: [RIPETI], sala: [] }
};
//Quanto arriva nel tessuto operato, quando qualcuno l'ha misurato. Per la prostata vale NELLA_PROSTATA
const NEL_TESSUTO = {
    preAlta: { aminoglicoside: ["Si accumula nel rene, più che nel sangue: profilo favorevole.", "tessuti:5"], ampicillina: ["Nel rene arriva quanto nel sangue.", "tessuti:2/4"], penicillina: ["Nel rene arriva quanto nel sangue.", "tessuti:2/4"], cefalosporina: ["Nel rene arriva quanto nel sangue.", "tessuti:2/4"], carbapenemico: ["Nel rene arriva quanto nel sangue.", "tessuti:2/4"], sulfamidico: ["Nel rene il livello nel sangue è una buona stima. Misure dirette non ne ho trovate.", "tessuti:2"], chinolone: ["Arriva bene in tutti i tessuti, anche dentro le cellule.", "tessuti:4/5"] },
    preVescica: { cefalosporina: ["A dosi adeguate le beta-lattamine arrivano a livelli sufficienti in diversi tessuti. Per la vescica i dati sono pochi.", "tessuti:6"], chinolone: ["Nella mucosa della vescica la levofloxacina arriva a oltre 2 volte il sangue. Tienilo comunque per quando gli altri non vanno.", "tessuti:5"], fosfonico: ["Nella parete della vescica arriva: 17 mg/kg dopo 6 ore. Ma l'AUA la sconsiglia per gli interventi.", "tessuti:4", "aua"], sulfamidico: ["Si distribuisce bene nei tessuti, ma nella parete della vescica non è stato misurato.", "tessuti:4"], aminoglicoside: ["Profilo favorevole per la vescica, ma senza misure nella parete.", "tessuti:5"], nitrofurantoina: ["Pulisce l'urina, ma nella parete è improbabile che ne arrivi abbastanza.", "tessuti:5", "nitro"] }
};

function sedeDi(d) {
    const uomo = d.sesso === "uomo";
    return { asintomatica: null, cistite: uomo ? "vescicaUomo" : "vescica", febbre: uomo ? "prostata" : "rene", cronica: "prostataCronica", epididimite: "epididimo", intervento: d.procedura ? PROCEDURE[d.procedura][1] : null }[d.situazione];
}

//Restituisce { livello: "si"|"alt"|"ris"|"no", perche: [[testo, ...fonti]], dose, durata }
function valutaFarmaco(id, esito, d, sede) {
    const perche = [], classe = classeDi(id), nome = nomeDi(id), g = GERMI[d.germe], tipo = g && g[1];
    const no = (...m) => ({ id, livello: "no", perche: [m] });
    if (esito === "R") return no("Resistente.");
    if (naturale(d.germe, id)) return no(`${g[0]} è resistente per natura: un «${esito}» qui è sospetto. Chiedi conferma al laboratorio.`, "resistenze");
    //Regole di specie
    if (tipo === "enterococco" && ["cotrimoxazolo", "trimetoprim"].includes(id)) return no("Contro gli enterococchi l'attività è incerta, anche se risulta sensibile.", "tabelle");
    if (tipo === "stafilo" && d.esiti.oxacillina === "R" && ["penicillina", "cefalosporina", "carbapenemico"].includes(classe)) return no("Stafilococco resistente alla meticillina: penicilline, cefalosporine e carbapenemi comuni non funzionano.", "tabelle");
    if (tipo === "stafilo" && ["cefixima", "ceftazavi", "ceftolotazo"].includes(id)) return no("Non è un farmaco per gli stafilococchi.", "tabelle");
    if (tipo === "enterococco" && classe === "chinolone" && !/^vescica/.test(sede)) return no("Contro gli enterococchi EUCAST lo valuta solo per la cistite.", "tabelle");
    if (tipo === "enterococco" && ["pivmecillinam", "meropenem", "ertapenem"].includes(id)) return no("Non è un farmaco per gli enterococchi: EUCAST non lo valuta.", "tabelle");
    if (tipo === "stafilo" && id === "pivmecillinam") return no("Non è un farmaco per gli stafilococchi: EUCAST non lo valuta.", "tabelle");
    if (tipo === "nonferm" && ["pivmecillinam", "nitrofurantoina", "fosfomicina"].includes(id)) return no(`EUCAST non lo valuta per ${g[0]}.`, "tabelle");
    if (id === "nitrofurantoina" && ["entero"].includes(tipo) && d.germe !== "ecoli") perche.push(["EUCAST ha un limite solo per E. coli: con questo germe la «S» è poco affidabile.", "tabelle"]);
    if (id === "fosfomicina" && tipo !== "altro" && d.germe !== "ecoli") perche.push(["EUCAST valuta la bustina solo per E. coli: con questo germe la «S» è poco affidabile.", "tabelle"]);
    //Paziente
    if (d.penicillina === "grave" && classe === "penicillina") return no("Allergia grave alle penicilline.");
    if (d.penicillina === "grave" && ["cefalosporina", "carbapenemico"].includes(classe)) return no("Dopo una reazione grave a una penicillina: evita, o decidi con l'allergologo.", "aware");
    if (d.penicillina === "lieve" && classe === "penicillina") return no("Allergia alle penicilline.");
    if (d.penicillina === "lieve" && id === "cefalexina") return no("Somiglia troppo ad amoxicillina e ampicillina: possibile reazione crociata.", "aware");
    if (d.sulfa && id === "cotrimoxazolo") return no("Allergia ai sulfamidici.");
    if (d.chinoloni && classe === "chinolone") return no("Allergia o reazione precedente ai chinoloni.");
    if (d.gravidanza && ["chinolone", "tetraciclina", "aminoglicoside"].includes(classe)) return no("Non è tra i farmaci che l'EAU considera in gravidanza.", "eau:19");
    if (d.gravidanza && classe === "sulfamidico") perche.push(["In gravidanza: no nel primo e nell'ultimo trimestre.", "eau:19/20"]);
    if (d.gravidanza && id === "trimetoprim") perche.push(["In gravidanza: no nel primo trimestre.", "eau:19/20"]);
    if (d.gravidanza && id === "nitrofurantoina") perche.push(["In gravidanza: no verso il termine, né con deficit di G6PD.", "eau:19"]);
    if (id === "nitrofurantoina" && d.vfg != null && d.vfg < 30) return no("Controindicata con filtrato sotto 30: non arriva nelle urine e si accumula.", "eau:19");
    if (classe === "aminoglicoside" && d.vfg != null && d.vfg < 20) return no("Filtrato sotto 20: rischio di danno renale.", "eau:19/63");
    if (classe === "aminoglicoside" && d.vfg != null && d.vfg < 60) perche.push(["Tossico per il rene: con questo filtrato decidi dose e livelli con l'infettivologo."]);

    if (d.grave && FARMACI[id][2] === "os") return no("Solo per bocca: se il paziente è grave serve un farmaco endovena.");

    //Sede
    const s = SEDI[sede];
    let livello = s.si.includes(id) ? "si" : s.alt.includes(id) ? "alt" : (s.ris || []).includes(id) ? "ris" : s.no === "resto" || s.no.includes(id) ? "no" : "ris";
    if (tipo === "enterococco" && id === "ampicillina" && sede !== "prostataCronica" && sede !== "preProstata") livello = "si";
    if (tipo === "enterococco" && id === "ampicillina" && sede === "preProstata") livello = "alt";
    const mrsa = tipo === "stafilo" && d.esiti.oxacillina === "R";
    if (tipo === "stafilo" && classe === "chinolone" && livello === "si") livello = "alt";
    if (mrsa && !/escica/.test(sede) && ["vancomicina", "teicoplanina", "linezolid"].includes(id)) livello = d.grave ? "si" : "alt";
    else if (mrsa && d.grave && livello === "si") livello = "alt";
    if (d.grave && FARMACI[id][2] === "os/ev") perche.push(["Paziente grave: usa la dose endovena."]);
    if (tipo === "stafilo" && id === "cefazolina" && livello === "alt") livello = "si";
    if (tipo === "stafilo" && id === "ceftazidima") livello = "no";
    if (["entero"].includes(tipo) && ["fosfomicina", "nitrofurantoina"].includes(id) && d.germe !== "ecoli" && livello === "si") livello = "alt";
    if (["enterococco", "stafilo"].includes(tipo) && id === "fosfomicina" && livello === "si") livello = "alt";
    if (sede === "vescicaUomo" && ["nitrofurantoina", "pivmecillinam"].includes(id)) {
        if (!d.prostataEsclusa) return no("Nell'uomo solo se sei sicuro che la prostata non c'entra: lì non basta.", "eau:20");
        perche.push(["Va bene perché hai escluso la prostata.", "eau:20"]);
    }
    if (livello === "no") {
        if (DI_PROSTATA.includes(sede) && NELLA_PROSTATA[classe] && !["doxiciclina"].includes(id)) return no(`Sensibile, ma ${NELLA_PROSTATA[classe]}.`, "prostata");
        if (DI_PROSTATA.includes(sede) && id === "nitrofurantoina") return no("Sensibile, ma non è un farmaco per la prostata: si usa solo se la prostata non è coinvolta.", "eau:20");
        if (id === "doxiciclina") return no("Qui l'EAU la prevede solo per clamidia e micoplasmi.", "eau:43");
        if (SOLO_CISTITE.includes(id)) return no("Sensibile, ma il risultato vale solo per la cistite: fuori dalla vescica non basta.", "tabelle");
        return no("Non è adatto a questa sede.");
    }
    if (DI_PROSTATA.includes(sede) && NELLA_PROSTATA[classe]) { const t = NELLA_PROSTATA[classe]; perche.push([t[0].toUpperCase() + t.slice(1) + ".", "prostata"]); }
    if (sede === "preProstata" && id === "cefazolina") perche.push(["Nella TURP è arrivata a circa 0,6 volte il sangue.", "prostata"]);
    if (DI_PROSTATA.includes(sede) && id === "ceftriaxone") perche.push(["Con 2 g ev nella prostata ci sono circa 33 mg/kg dopo 2 ore e 7 dopo 24.", "tessuti:3", "lettera"]);
    if (DI_PROSTATA.includes(sede) && id === "ertapenem") perche.push(["Sulla carta arriva peggio di meropenem e imipenem, perché è molto legato alle proteine.", "tessuti:4"]);
    if (DI_PROSTATA.includes(sede) && id === "linezolid") perche.push(["Ha caratteristiche favorevoli per la prostata, ma mancano misure.", "tessuti:5"]);
    if (DI_PROSTATA.includes(sede) && classe === "glicopeptide") perche.push(["Molecola molto grande: nella prostata è probabile che arrivi poco.", "tessuti:5"]);
    if (DI_PROSTATA.includes(sede) && d.germe === "paeruginosa") {
        const pseudo = { piptazo: "Nella prostata, contro Pseudomonas, nemmeno 4,5 g ogni 6 ore raggiungono il livello voluto.", ceftazidima: "Nella prostata, contro Pseudomonas, servono 2 g ogni 8 ore in infusione di 4 ore.", meropenem: "Nella prostata, contro Pseudomonas, 500 mg ogni 8 ore bastano solo in metà dei casi: usa la dose piena." }[id];
        if (pseudo) perche.push([pseudo, id === "meropenem" ? "tessuti:4" : "tessuti:3"]);
    }
    if (sede === "epididimo") { const e = { sulfamidico: "Nell'epididimo il trimetoprim arriva a circa 2 volte il sangue, il sulfametossazolo a metà.", chinolone: "Nell'epididimo la levofloxacina arriva bene." }[classe]; if (e) perche.push([e, classe === "chinolone" ? "tessuti:5" : "tessuti:4"]); }
    const tessuto = NEL_TESSUTO[sede] && (NEL_TESSUTO[sede][id] || NEL_TESSUTO[sede][classe]);
    if (tessuto) perche.push(tessuto);
    if (sede === "preAlta" && id === "nitrofurantoina") perche.push(["Pulisce l'urina, ma nel rene e nel sangue arriva poco: da sola non copre l'intervento.", "tessuti:5", "nitro"], ["pcnl", "ecirs"].includes(d.procedura) ? ["Negli studi sulla percutanea è stata usata per 7 giorni prima, più una dose endovena di un altro farmaco all'intervento.", "settegiorni"] : ["Gli studi che l'hanno usata prima dell'intervento riguardano solo la percutanea.", "settegiorni"]);
    if (sede === "preAlta" && id === "fosfomicina") perche.push(["Due dosi prima dell'ureteroscopia hanno dato gli stessi risultati della cura abituale, in un solo studio. L'AUA la sconsiglia.", "eau:64", "aua"]);
    if (SOLO_CISTITE.includes(id) && !/^vescica/.test(sede)) perche.push(["Il limite EUCAST per la «S» vale solo per la cistite: qui è meno affidabile.", "tabelle"]);
    if (id === "amoxclav" && !/^vescica/.test(sede)) perche.push(["Per la cistite il limite è più largo: chiedi al laboratorio se la «S» vale anche fuori dalla vescica.", "tabelle"]);
    if (classe === "chinolone" && /^vescica/.test(sede)) perche.push(["L'EAU chiede di non usarlo nella cistite: solo se gli altri non sono possibili.", "eau:20"]);
    else if (classe === "chinolone") perche.push([/^pre/.test(sede) ? "Qui è una terapia mirata, non una profilassi: per la profilassi in Europa l'indicazione è sospesa." : "Può dare effetti indesiderati gravi e duraturi: avvisa il paziente.", "eau:19/68"]);
    const esbl = conEsbl(d);
    let prio = 0;
    if (classe === "carbapenemico" && esbl && ["rene", "prostata", "epididimo"].includes(sede)) {
        const primo = critico(d) && id !== "ertapenem";
        livello = primo ? "si" : "alt"; prio = primo ? -2 : 0;
        perche.push(primo ? ["ESBL con paziente grave, ostruzione o batteri nel sangue: è la prima scelta. Restringi la cura appena possibile.", "eau:30", "idsa:8"] : ["Con un germe ESBL è giustificato: decidilo con l'infettivologo.", "eau:28", "escmid"]);
        if (id === "ertapenem" && d.grave) perche.push(["Paziente grave o albumina bassa: meglio meropenem o imipenem.", "idsa:8", "escmid"]);
    } else if (classe === "carbapenemico") perche.push(["Da tenere per i germi multiresistenti.", "eau:28"]);
    if (esbl && !/^vescica/.test(sede) && (id === "amoxclav" || classe === "cefalosporina" && !["ceftazavi", "ceftolotazo"].includes(id))) { livello = "ris"; perche.push(id === "amoxclav" ? ["Germe ESBL: fuori dalla vescica l'ESCMID lo ammette solo se l'infezione non è grave, l'IDSA non lo elenca. Senti l'infettivologo.", "escmid", "idsa:7"] : id === "cefepime" ? ["Germe ESBL: fuori dalla vescica ESCMID e IDSA dicono di evitarlo, anche se «S».", "escmid", "idsa:10"] : ["Germe ESBL: può risultare «S», ma mancano dati clinici che funzioni.", "sbi"]); }
    if (esbl && /^vescica/.test(sede)) {
        if (id === "amoxclav") { livello = "ris"; perche.push(["Germe ESBL: l'IDSA lo sconsiglia anche nella cistite.", "idsa:6"]); }
        else if (id === "fosfomicina" && livello !== "no") {
            if (d.germe !== "ecoli") livello = "ris"; else if (livello === "si") livello = "alt";
            perche.push(d.germe === "ecoli" ? ["Germe ESBL: per l'IDSA è un'alternativa. In uno studio una bustina ha funzionato meno di 5 giorni di nitrofurantoina (58% contro 70%).", "idsa:4/6"] : ["Germe ESBL diverso da E. coli: l'IDSA sconsiglia la bustina, perché molti hanno un gene che inattiva il farmaco.", "idsa:6"]);
        } else if (id === "nitrofurantoina" || id === "pivmecillinam" || id === "cotrimoxazolo") perche.push(["Con un ESBL è tra le prime scelte IDSA per la cistite.", "idsa:4"]);
    }
    if (esbl && ["rene", "prostata"].includes(sede) && (classe === "chinolone" || id === "cotrimoxazolo")) perche.push(["Con un ESBL sensibile è tra le prime scelte IDSA per l'infezione urinaria complicata, prostatite compresa.", "idsa:2/7"]);
    //AmpC inducibile: solo i germi a rischio moderato per l'IDSA
    if (AMPC_IDSA.includes(d.germe) && ["rene", "prostata", "epididimo"].includes(sede)) {
        if (["ceftriaxone", "ceftazidima", "cefpodoxima", "cefuroxima", "piptazo"].includes(id) && livello !== "no") { livello = "ris"; perche.push([id === "piptazo" || id === "ceftriaxone" || id === "ceftazidima" ? "Il germe può produrre AmpC: l'IDSA lo sconsiglia nelle infezioni invasive, anche se «S»." : "Il germe può produrre AmpC: stessa cautela che l'IDSA indica per il ceftriaxone.", "idsa:14"]); }
        if (id === "cefepime" && !esbl) perche.push(["Il germe può produrre AmpC: se «S», è la cefalosporina che l'IDSA indica.", "idsa:13"]);
    }
    const altroChinolone = { ciprofloxacina: "levofloxacina", levofloxacina: "ciprofloxacina" }[id];
    if (altroChinolone && d.esiti[altroChinolone] === "R") { livello = "ris"; perche.push([`Resiste a ${nomeDi(altroChinolone).toLowerCase()}: la resistenza è spesso comune a tutti i chinoloni.`, "chinoloni"]); }
    if (classe === "aminoglicoside" && ["rene", "prostata"].includes(sede)) perche.push(["Non studiato da solo nella pielonefrite: di solito si associa, e solo nei primi giorni.", "eau:28"]);
    if (classe === "aminoglicoside" && esbl && !d.grave && ["rene", "prostata"].includes(sede)) perche.push(["Con un ESBL è un'alternativa: l'ESCMID lo ammette senza shock settico, l'IDSA nell'infezione urinaria complicata.", "escmid", "idsa:7"]);
    if (["ceftazavi", "ceftolotazo", "colistina"].includes(id)) perche.push(["Farmaco di riserva: decidilo con l'infettivologo."]);
    if (id === "ampicillina" && /^vescica/.test(sede) && tipo !== "enterococco") perche.push(["L'EAU sconsiglia le aminopenicilline nella cistite.", "eau:20"]);
    if (id === "piptazo" && (d.esiti.ceftriaxone === "R" || esbl)) {
        const possibile = esbl && !critico(d) && !AMPC_IDSA.includes(d.germe) && !/^vescica/.test(sede) && sede !== "epididimo";
        livello = livello === "no" ? "no" : possibile && livello !== "ris" ? "alt" : "ris";
        perche.push(possibile ? ["Con un ESBL si può considerare se il paziente non è critico e non ha batteri nel sangue. Il test può dare «S» false: chiedi conferma al laboratorio.", "idsa:9", "sbi"] : esbl && critico(d) ? ["Con un ESBL e un'infezione grave si preferisce un carbapenemico.", "idsa:8/9", "escmid"] : esbl && sede === "epididimo" ? ["Con un ESBL l'IDSA lo ammette solo nelle infezioni urinarie: l'epididimo non è tra quelle.", "idsa:2/9"] : ["Germe resistente alle cefalosporine di terza generazione: senti l'infettivologo.", "sbi"],
            ["Niente dose ridotta (ogni 8 ore in 30 minuti).", "dosi"]);
    }

    //Dose
    let dose = FARMACI[id][3];
    if (esito === "I") {
        if (FARMACI[id][4]) { dose = FARMACI[id][4]; perche.unshift(["«I» vuol dire sensibile a dose aumentata: usa questa dose, non quella normale.", "tabelle", "dosi"]); }
        else { if (livello !== "no") livello = "ris"; perche.unshift(["È segnato «I», ma EUCAST non dà una dose aumentata: chiedi al laboratorio."]); }
    }
    if (id === "cefpodoxima" && ["rene"].includes(sede)) dose = "200 mg ogni 12 ore";
    if (id === "cefpodoxima" && sede === "vescica") dose = "100 mg ogni 12 ore";
    return { id, livello, perche, dose, prio, durata: durata(id, d, sede) };
}

function durata(id, d, sede) {
    const c = classeDi(id);
    if (d.gravidanza && sede === "rene") return ["7–10 giorni in tutto", "eau:29"];
    if (sede === "vescica") {
        const t = { fosfomicina: "1 giorno", nitrofurantoina: "5 giorni", pivmecillinam: "3–5 giorni", cotrimoxazolo: "3 giorni", trimetoprim: "5 giorni", cefpodoxima: "3 giorni", cefalexina: "3 giorni" }[id];
        return t ? [t, "eau:20"] : ["non indicata dall'EAU: chiedi al microbiologo"];
    }
    if (sede === "vescicaUomo") return id === "cotrimoxazolo" ? ["7 giorni", "eau:20"] : ["non stabilita: di solito 7 giorni, come il cotrimoxazolo"];
    if (sede === "rene") return c === "chinolone" ? ["5–7 giorni se migliora in 48–72 ore", "eau:28/31"] : c === "aminoglicoside" ? ["solo all'inizio, poi per bocca"] : ["7–10 giorni", "eau:28/29"];
    if (sede === "prostata") return c === "aminoglicoside" ? ["solo all'inizio, poi per bocca"] : ["almeno 14 giorni in tutto; 2–4 settimane se è prostatite", "eau:29/42"];
    if (sede === "prostataCronica") return c === "chinolone" ? ["4–6 settimane", "eau:43"] : ["da decidere con l'infettivologo"];
    if (sede === "epididimo") return ["10–14 giorni", "eau:45"];
    return ["breve, in modo da essere coperto durante l'intervento: l'EAU non fissa i giorni", "eau:14"];
}

const ORDINE = { si: 0, alt: 1, ris: 2, no: 3 };

function avvisiReferto(d) {
    const a = [], g = GERMI[d.germe], e = d.esiti, tipo = g && g[1];
    const sospetti = Object.keys(e).filter(id => e[id] && e[id] !== "R" && naturale(d.germe, id));
    if (sospetti.length) a.push([`<b>Risultato improbabile</b>: ${g[0]} è resistente per natura a ${sospetti.map(nomeDi).join(", ")}. Potrebbe essere sbagliato il germe, il test o la lettura.`, "resistenze"]);
    if (d.esbl && tipo === "entero") a.push(["<b>Germe ESBL</b>: penicilline e cefalosporine possono funzionare poco anche se «S», soprattutto fuori dalla vescica.", "escmid", "sbi"], ["<b>Perché il laboratorio scrive comunque «S»</b>: EUCAST chiede di riferire il risultato com'è, anche con ESBL.", "tabelle"]);
    else if (FORSE_ESBL.includes(d.germe) && e.ceftriaxone === "R") a.push(["<b>Possibile ESBL</b>: resiste alle cefalosporine di terza generazione. Non è una prova certa: chiedi conferma al laboratorio.", "idsa:4"]);
    if (tipo === "entero" && ["meropenem", "imipenem", "ertapenem"].some(id => e[id] === "R")) a.push(["<b>Resistente a un carbapenemico</b>: avvisa il reparto per l'isolamento. Un carbapenemico può non funzionare anche se risulta «S» o «I».", "tabelle"]);
    if (g && g[3]) a.push(AMPC_IDSA.includes(d.germe) ? ["<b>Può produrre AmpC</b>: ceftriaxone, ceftazidima e piperacillina-tazobactam sono sconsigliati nelle infezioni invasive, anche se «S». Dopo ceftriaxone la resistenza compare in circa 1 caso su 5.", "idsa:12/14", "resistenze"] : ["<b>Può produrre AmpC</b>, ma per l'IDSA il rischio è più basso. Con un'infezione grave resta prudente con le cefalosporine di terza generazione.", "idsa:12", "sbi"]);
    if (d.germe === "saureus") a.push(["<b>S. aureus nelle urine può venire dal sangue</b>: fai le emocolture.", "eau:30"]);
    if (tipo === "stafilo" && e.oxacillina === "R") a.push(["<b>Stafilococco resistente alla meticillina</b>: nessun beta-lattamico tra quelli elencati va bene.", "tabelle"]);
    const strani = tipo === "enterococco" ? ["linezolid"].concat(d.germe === "efaecalis" ? ["ampicillina"] : []) : tipo === "stafilo" ? ["vancomicina", "linezolid"] : [];
    const r = strani.filter(id => e[id] === "R");
    if (r.length) a.push([`<b>Resistenza rara</b> a ${r.map(nomeDi).join(", ")}: chiedi conferma al laboratorio.`, "attesi"]);
    if (e.oxacillina && tipo !== "stafilo" && d.germe) a.push(["<b>Oxacillina e cefoxitina</b> qui sono solo test di laboratorio: non le uso."]);
    return a;
}

function consiglia(d) {
    if (d.ceppi && d.ceppi.length === 1) d = Object.assign({}, d, d.ceppi[0]);
    const piu = d.ceppi && d.ceppi.length > 1;
    const sede = sedeDi(d), out = { sede, farmaci: [], avvisi: piu ? avvisiInsieme(d) : avvisiReferto(d) };
    //Quando l'antibiogramma non serve
    if (d.situazione === "asintomatica" && !d.gravidanza) return Object.assign(out, { tipo: "nontrattare" });
    if (d.situazione === "intervento" && !d.procedura) return Object.assign(out, { tipo: "scegli" });
    if (d.situazione === "intervento" && d.coltura === "negativa") return Object.assign(out, { tipo: "profilassi" });
    if (d.situazione === "intervento" && !sede) return Object.assign(out, { tipo: "nontrattareProcedura" });
    out.sede = sede || (d.gravidanza ? "vescica" : null);
    if (piu) return consigliaInsieme(d, out);
    const provati = Object.keys(d.esiti).filter(id => d.esiti[id] && id !== "oxacillina");
    if (!d.germe || !provati.length) return Object.assign(out, { tipo: "incompleto", manca: !d.germe ? "germe" : "esiti" });
    out.farmaci = provati.map(id => valutaFarmaco(id, d.esiti[id], d, out.sede)).sort((a, b) => ORDINE[a.livello] - ORDINE[b.livello] || (a.prio || 0) - (b.prio || 0) || preferenza(a.id, out.sede, d.grave) - preferenza(b.id, out.sede, d.grave));
    const migliori = out.farmaci.filter(f => f.livello === "si"), alt = out.farmaci.filter(f => f.livello === "alt"), ris = out.farmaci.filter(f => f.livello === "ris");
    return Object.assign(out, { tipo: migliori.length ? "scelta" : alt.length ? "alternativa" : ris.length ? "riserva" : "nessuno", scelti: migliori.length ? migliori : alt.length ? alt : ris });
}

/* Più germi nello stesso referto: un farmaco vale quanto vale contro il germe che copre peggio.
   Un farmaco non provato per un germe non conta come attivo. */
const avvisiInsieme = d => [["<b>Più germi</b>: può essere un'infezione mista, frequente con il catetere, o una contaminazione. Se non torna con i sintomi, ripeti l'urinocoltura.", "eau:32"]]
    .concat(d.ceppi.flatMap(c => avvisiReferto(Object.assign({}, d, c)).map(a => [`<i>${c.germe ? GERMI[c.germe][0] : "Germe da scegliere"}.</i> ${a[0]}`].concat(a.slice(1)))));

function consigliaInsieme(d, out) {
    out.ceppi = d.ceppi;
    const vuoto = d.ceppi.findIndex(c => !c.germe || !Object.keys(c.esiti).some(id => c.esiti[id] && id !== "oxacillina"));
    if (vuoto >= 0) return Object.assign(out, { tipo: "incompleto", manca: d.ceppi[vuoto].germe ? "esiti" : "germe", quale: vuoto });
    const nome = c => GERMI[c.germe][0];
    //EUCAST: per gli enterococchi l'amoxicillina-clavulanato segue l'ampicillina
    const esitoDi = (c, id) => c.esiti[id] || (GERMI[c.germe][1] === "enterococco" && id === "amoxclav" && c.esiti.ampicillina) || null;
    const ids = Object.keys(FARMACI).filter(id => id !== "oxacillina" && d.ceppi.some(c => c.esiti[id]));
    const valuta = (c, id, esito) => valutaFarmaco(id, esito, Object.assign({}, d, c), out.sede);
    const tutti = ids.map(id => {
        const celle = d.ceppi.map(c => {
            const esito = esitoDi(c, id);
            if (esito) return Object.assign(valuta(c, id, esito), { esito, dedotto: !c.esiti[id] });
            if (naturale(c.germe, id)) return { livello: "no", naturale: true, perche: [["resistente per natura.", "resistenze"]] };
            const inutile = conEsbl(Object.assign({}, d, c)) && (id === "ampicillina" || classeDi(id) === "cefalosporina" && !["ceftazavi", "ceftolotazo"].includes(id));   //un ESBL le distrugge: non vale la pena chiedere
            return { livello: "manca", utile: !inutile && valuta(c, id, "S").livello !== "no", perche: [["non provato."]] };
        });
        const coprono = celle.every(x => x.livello !== "no" && x.livello !== "manca");
        const f = { id, celle, coprono, livello: coprono ? celle.map(x => x.livello).sort((a, b) => ORDINE[b] - ORDINE[a])[0] : "no", prio: Math.min(...celle.map(x => x.prio || 0)) };
        if (coprono) {
            const forte = celle.find(x => x.esito === "I") || celle[0], visti = new Set();
            Object.assign(f, { dose: forte.dose, durata: forte.durata, perche: celle.flatMap(x => x.perche).filter(m => !visti.has(m[0]) && visti.add(m[0])) });
            if (celle.some(x => x.dedotto)) f.perche.push(["Per l'enterococco il risultato si ricava dall'ampicillina.", "tabelle"]);
        } else f.perche = celle.flatMap((x, i) => ["no", "manca"].includes(x.livello) ? x.perche.map(m => [`<i>${nome(d.ceppi[i])}</i>: ${m[0][0].toLowerCase()}${m[0].slice(1)}`].concat(m.slice(1))) : []);
        return f;
    });
    const ordina = (a, b) => ORDINE[a.livello] - ORDINE[b.livello] || a.prio - b.prio || preferenza(a.id, out.sede, d.grave) - preferenza(b.id, out.sede, d.grave);
    out.farmaci = tutti.sort(ordina);
    //Coppie: ogni germe coperto da almeno uno dei due, senza contare i farmaci "solo se non c'è altro"
    const buono = x => x.livello === "si" || x.livello === "alt", coppie = [];
    tutti.forEach((a, i) => tutti.slice(i + 1).forEach(b => {
        if (classeDi(a.id) === classeDi(b.id) || a.celle.every(buono) || b.celle.every(buono) || !a.celle.every((x, k) => buono(x) || buono(b.celle[k]))) return;
        const chi = f => f.celle.map((x, k) => buono(x) ? k : -1).filter(k => k >= 0);
        const voto = d.ceppi.reduce((v, _, k) => v + Math.min(...[a, b].filter(f => buono(f.celle[k])).map(f => ORDINE[f.celle[k].livello] * 100 + f.prio * 10 + preferenza(f.id, out.sede, d.grave))), 0);
        coppie.push({ voto, farmaci: [a, b].map(f => { const k = chi(f), x = k.map(n => f.celle[n]).find(c => c.esito === "I") || f.celle[k[0]]; return { id: f.id, dose: x.dose, durata: x.durata, perche: x.perche, contro: k.map(n => nome(d.ceppi[n])) }; }) });
    }));
    //L'amoxicillina-clavulanato non aggiunge niente a una coppia che regge già con l'ampicillina
    const chiave = (c, da, a) => c.farmaci.map(f => f.id === da ? a : f.id).sort().join(), gia = new Set(coppie.map(c => chiave(c)));
    out.coppie = coppie.filter(c => !(c.farmaci.some(f => f.id === "amoxclav") && gia.has(chiave(c, "amoxclav", "ampicillina")))).sort((a, b) => a.voto - b.voto).slice(0, 3);
    out.daChiedere = tutti.filter(f => !f.coprono && f.celle.some(x => x.livello === "manca") && f.celle.every(x => x.livello === "manca" ? x.utile : x.livello !== "no")).map(f => [f.id, f.celle.map((x, i) => x.livello === "manca" ? nome(d.ceppi[i]) : null).filter(Boolean)]);
    const di = l => tutti.filter(f => f.livello === l);
    out.tipo = di("si").length ? "scelta" : di("alt").length ? "alternativa" : out.coppie.length ? "associazione" : di("ris").length ? "riserva" : "nessuno";
    out.scelti = { scelta: di("si"), alternativa: di("alt"), riserva: di("ris") }[out.tipo] || [];
    return out;
}

/* Quando chiamare l'infettivologo: "subito", "prima" (prima di iniziare la cura o di operare) o "no".
   Nessuna linea guida letta dà un elenco: i motivi hanno la fonte del rischio, la soglia è una scelta di questa pagina. */
function infettivologo(d, r) {
    const ceppi = (d.ceppi && d.ceppi.length ? d.ceppi : [d]).filter(c => c.germe), subito = [], prima = [];
    if (["nontrattare", "nontrattareProcedura", "scegli", "profilassi"].includes(r.tipo)) return { quando: "no", motivi: [] };
    const op = d.situazione === "intervento", invasiva = r.sede && !/^vescica/.test(r.sede), attiva = !op && invasiva, R = (c, ...ids) => ids.some(id => c.esiti[id] === "R");
    const critica = critico(d) || !!d.ascesso;
    for (const c of ceppi) {
        const tipo = GERMI[c.germe][1], n = GERMI[c.germe][0], uno = Object.assign({}, d, c);
        if (tipo !== "enterococco" && tipo !== "stafilo" && R(c, "meropenem", "imipenem", "ertapenem") && !(naturale(c.germe, "ertapenem") && !R(c, "meropenem", "imipenem"))) subito.push([`<b>${n} resistente a un carbapenemico</b>: servono farmaci di riserva.`, "idsa:17", "sbi"]);
        if (tipo === "enterococco" && R(c, "vancomicina", "linezolid") && !naturale(c.germe, "vancomicina")) (attiva || critica ? subito : prima).push([`<b>${n} resistente a vancomicina o linezolid</b>: restano poche scelte.`]);
        if (tipo === "stafilo" && R(c, "oxacillina")) (attiva || critica ? subito : prima).push([`<b>${n} resistente alla meticillina</b>: scelta e livelli del farmaco.`, "eau:30"]);
        if (c.germe === "saureus") (attiva || critica ? subito : prima).push(["<b>S. aureus nelle urine</b>: può essere il segno di batteri nel sangue. Fai prima le emocolture.", "eau:30"]);
        if (conEsbl(uno) && critica) subito.push([`<b>${n} ESBL in un'infezione grave o complicata.</b> In uno studio sulle batteriemie da ESBL chi non aveva avuto la consulenza moriva di più.`, "consulenza"]);
        else if (conEsbl(uno) && invasiva) prima.push([`<b>${n} ESBL${op ? " prima di un intervento" : " fuori dalla vescica"}</b>: decidete insieme se serve un carbapenemico.`, "eau:28", "escmid"]);
        if (GERMI[c.germe][3] && attiva && critica) subito.push([`<b>${n} può produrre AmpC</b> e l'infezione è grave.`, "sbi"]);
    }
    if (d.batteriemia) subito.push(["<b>Emocolture positive</b>: farmaco, durata e controlli."]);
    if (d.dispositivo === "protesi") subito.push(["<b>Protesi o sfintere artificiale infetti</b>: la cura dipende anche dalla rimozione, che decidi tu."]);
    if (d.fragile && attiva) subito.push(["<b>Paziente immunodepresso</b>: possibili germi e decorso diversi."]);
    if (r.tipo === "nessuno") (attiva || critica ? subito : prima).push(["<b>Nessun farmaco adatto</b> tra quelli provati."]);
    if (r.tipo === "riserva") (critica ? subito : prima).push(["<b>Restano solo farmaci di ripiego.</b>"]);
    if (r.tipo === "associazione") (critica ? subito : prima).push(["<b>Nessun farmaco da solo copre tutti i germi</b>: l'associazione va concordata."]);
    if (d.ascesso) prima.push(["<b>Ascesso</b>: la cura è più lunga e va decisa con il drenaggio."]);
    if (d.gravidanza && attiva) prima.push(["<b>Gravidanza con febbre</b>: chiama anche il ginecologo.", "eau:29"]);
    if (d.vfg != null && d.vfg < 30 && attiva) prima.push(["<b>Filtrato sotto 30</b>: dosi da adattare."]);
    if (d.penicillina === "grave" && attiva && critica) prima.push(["<b>Allergia grave alla penicillina</b> in un paziente critico."]);
    if (d.situazione === "cronica" && r.scelti && r.scelti.length && !r.scelti.some(f => classeDi(f.id) === "chinolone")) prima.push(["<b>Prostatite cronica senza un chinolone utilizzabile.</b>", "eau:43"]);
    return { quando: subito.length ? "subito" : prima.length ? "prima" : "no", motivi: subito.concat(prima) };
}

function preferenza(id, sede, grave) {
    if (grave && id === "ceftriaxone") return -1;   //nel grave prima il farmaco solo endovena
    const s = SEDI[sede], l = s.si.concat(s.alt, s.ris || []), i = l.indexOf(id);
    return i < 0 ? 50 + Object.keys(FARMACI).indexOf(id) : i;
}

/* ---------- 3. Dal testo del referto agli esiti ---------- */

//Parole che possono comparire sul referto, in italiano e in inglese. Ogni parola porta a un nome interno.
const PAROLE = {
    FOSFOMICINA: "fosfomicina", FOSFOMYCIN: "fosfomicina", NITROFURANTOINA: "nitrofurantoina", NITROFURANTOIN: "nitrofurantoina", MECILLINAM: "pivmecillinam", PIVMECILLINAM: "pivmecillinam",
    COTRIMOXAZOLO: "cotrimoxazolo", SULFAMETOXAZOLO: "cotrimoxazolo", SULFAMETHOXAZOLE: "cotrimoxazolo", SULFAMETOSSAZOLO: "cotrimoxazolo", TRIMETOPRIM: "trimetoprim", TRIMETHOPRIM: "trimetoprim",
    AMPICILLINA: "ampicillina", AMPICILLIN: "ampicillina", AMOXICILLINA: "ampicillina", AMOXICILLIN: "ampicillina", AUGMENTIN: "amoxclav", AMOX: "ampicillina",
    CEFALEXINA: "cefalexina", CEFALEXIN: "cefalexina", CEFADROXIL: "cefalexina", CEFUROXIMA: "cefuroxima", CEFUROXIME: "cefuroxima", CEFIXIMA: "cefixima", CEFIXIME: "cefixima", CEFPODOXIMA: "cefpodoxima", CEFPODOXIME: "cefpodoxima", CEFPODOXIM: "cefpodoxima",
    CIPROFLOXACINA: "ciprofloxacina", CIPROFLOXACIN: "ciprofloxacina", LEVOFLOXACINA: "levofloxacina", LEVOFLOXACIN: "levofloxacina", DOXICICLINA: "doxiciclina", DOXYCYCLINE: "doxiciclina", TETRACICLINA: "doxiciclina", TETRACYCLINE: "doxiciclina", LINEZOLID: "linezolid",
    CEFAZOLINA: "cefazolina", CEFAZOLIN: "cefazolina", CEFTRIAXONE: "ceftriaxone", CEFOTAXIMA: "ceftriaxone", CEFOTAXIME: "ceftriaxone", CEFTAZIDIMA: "ceftazidima", CEFTAZIDIME: "ceftazidima", CEFEPIME: "cefepime", CEFEPIMA: "cefepime",
    GENTAMICINA: "gentamicina", GENTAMICIN: "gentamicina", AMIKACINA: "amikacina", AMIKACIN: "amikacina", PIPERACILLINA: "piperacillina", PIPERACILLIN: "piperacillina", ERTAPENEM: "ertapenem", MEROPENEM: "meropenem", IMIPENEM: "imipenem",
    VANCOMICINA: "vancomicina", VANCOMYCIN: "vancomicina", TEICOPLANINA: "teicoplanina", TEICOPLANIN: "teicoplanina", CEFTOLOZANO: "ceftolozano", CEFTOLOZANE: "ceftolozano", COLISTINA: "colistina", COLISTIN: "colistina", OXACILLINA: "oxacillina", OXACILLIN: "oxacillina", CEFOXITINA: "oxacillina", CEFOXITIN: "oxacillina",
    AVIBACTAM: "+avibactam", TAZOBACTAM: "+tazobactam", CLAVULANICO: "+clavulanato", CLAVULANATO: "+clavulanato", CLAVULANIC: "+clavulanato", CLAV: "+clavulanato", SULBACTAM: "+altro", VABORBACTAM: "+altro", RELEBACTAM: "+altro", ENMETAZOBACTAM: "+altro",
    //Farmaci che la pagina non usa: vanno riconosciuti per non scambiarli con altri
    TOBRAMICINA: "", TOBRAMYCIN: "", NETILMICINA: "", TIGECICLINA: "", TIGECYCLINE: "", MINOCICLINA: "", NORFLOXACINA: "", NORFLOXACIN: "", OFLOXACINA: "", OFLOXACIN: "", MOXIFLOXACINA: "", MOXIFLOXACIN: "", AZTREONAM: "", CEFTAROLINA: "", CEFTAROLINE: "", CEFTOBIPROLO: "", CEFIDEROCOL: "", CEFTIBUTEN: "", CEFACLOR: "", ERITROMICINA: "", CLARITROMICINA: "", AZITROMICINA: "", CLINDAMICINA: "", RIFAMPICINA: "", DAPTOMICINA: "", TEMOCILLINA: "", STREPTOMICINA: "", BENZILPENICILLINA: "", PENICILLINA: "", CLORAMFENICOLO: ""
};
const ELENCO_PAROLE = Object.keys(PAROLE);

function distanza(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let p = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
        const q = [i];
        for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        p = q;
    }
    return p[b.length];
}

//Parola più simile; null se è ambigua o troppo diversa
function riconosci(parola) {
    if (parola in PAROLE) return { nome: PAROLE[parola], esatta: true };
    if (parola.length < 7) return null;
    const max = parola.length >= 10 ? 2 : 1;
    let migliore = null, d1 = 99, d2 = 99;
    for (const p of ELENCO_PAROLE) {
        const d = distanza(parola, p, max + 1);
        if (d < d1) { if (migliore != null && PAROLE[migliore] !== PAROLE[p]) d2 = d1; d1 = d; migliore = p; }
        else if (d < d2 && PAROLE[p] !== PAROLE[migliore]) d2 = d;
    }
    return d1 <= max && d2 > d1 ? { nome: PAROLE[migliore], esatta: false } : null;
}

const GERMI_TESTO = [
    ["ecoli", /ESCHERICHIA|\bE\.?\s?COLI\b/], ["kaerogenes", /(KLEBSIELLA|ENTEROBACTER)\s+AEROGENES/], ["koxytoca", /KLEBSIELLA\s+OXYTOCA/], ["kpneumoniae", /KLEBSIELLA(\s+PNEUM|(?!\s+(OXY|AERO)))/],
    ["pvulgaris", /PROTEUS\s+(VULGARIS|PENNERI)/], ["pmirabilis", /PROTEUS\s+MIRAB/], ["ecloacae", /ENTEROBACTER\s+CLOACAE/], ["cfreundii", /CITROBACTER\s+(FREUNDII|BRAAKII)/], ["ckoseri", /CITROBACTER\s+KOSERI/],
    ["mmorganii", /MORGANELLA/], ["providencia", /PROVIDENCIA/], ["smarcescens", /SERRATIA/], ["paeruginosa", /PSEUDOMONAS\s+AERUG/], ["abaumannii", /ACINETOBACTER/],
    ["efaecalis", /ENTEROCOCCUS\s+FAECALIS|\bE\.?\s?FAECALIS/], ["efaecium", /ENTEROCOCCUS\s+FAECIUM|\bE\.?\s?FAECIUM/], ["saureus", /STAPH\w*\s+AUREUS|\bS\.?\s?AUREUS/], ["ssaprophyticus", /SAPROPHYTICUS/], ["cns", /STAPH\w*\s+(EPIDERMIDIS|HAEMOLYTICUS|HOMINIS|LUGDUNENSIS|CAPITIS)/]
];

const MOTIVI_ESITO = {
    nome: "Il nome del farmaco si leggeva male.", associazione: "Forse è un'associazione di due farmaci: controlla il nome.", manca: "S, I o R non si legge: sceglilo tu.", bnd: "Il laboratorio non dà un giudizio (BND, limite non disponibile): togli la riga.", vicina: "La lettera non è bene in linea con il nome: controlla che non sia della riga vicina.", doppio: "Sulla riga ci sono risultati diversi.",
    discorde: "Due letture della foto hanno dato risultati diversi.", unica: "L'ho trovato in una sola lettura su due.", sbiadito: "La lettera è poco leggibile.", ripetuto: "Compare più volte con risultati diversi: ho messo il più prudente.", mic: "La lettera non torna con la MIC e i limiti scritti accanto: controlla.", naturale: "Risultato improbabile per questo germe.", i: "«I» cambia la dose: controlla."
};

//Controllo incrociato: "S 2 8 8" ha MIC 2 e limiti 8 e 8. Falso solo se la lettera è incompatibile con i numeri.
function tornaConMic(esito, coda) {
    const n = [...coda.matchAll(/([<>≤≥]?)\s*=?\s*(\d+(?:[.,]\d+)?)/g)].slice(0, 3).map(m => [m[1], parseFloat(m[2].replace(",", ".").replace(/^0(\d+)$/, "0.$1"))]);
    if (n.length < 3 || n[1][1] > n[2][1]) return true;
    const [[segno, mic], [, s], [, r]] = n;
    if (/[>≥]/.test(segno)) return mic < r || esito === "R";
    if (/[<≤]/.test(segno)) return mic > r || (mic <= s ? esito === "S" : esito !== "R");
    return esito === (mic <= s ? "S" : mic > r ? "R" : "I");
}

//Una riga → { id, esito, dubbio } oppure null
function leggiRiga(testo, seguente) {
    const tutto = testo.toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    //I limiti per meningite ed endocardite qui non servono
    const altrove = /MENING|ENDOCARD/.test(tutto) && !/NON\s+(MENING|ENDOCARD)/.test(tutto);
    const variante = /\bUTI\b|CISTIT|NON\s+COMP/.test(tutto) ? "cistite" : /\b[IE]\.?V\b/.test(tutto) ? "endovena" : /\bOS\b/.test(tutto) ? "per bocca" : "";
    const s = tutto.replace(/\(\s*(NON\s+)?(ALTR[OEI]|MENING\w*|ENDOCARD\w*)[^A-Z0-9]*/g, " ");
    const parti = [...s.matchAll(/[A-Z0-9|$]{4,}/g)].map(m => ({ parola: m[0].replace(/0/g, "O").replace(/[1|]/g, "I").replace(/5|\$/g, "S"), fine: m.index + m[0].length, inizio: m.index }));
    let base = null, aggiunta = null, fine = 0, dubbio = false, ignote = 0;
    for (const p of parti) {
        const r = riconosci(p.parola);
        if (!r) { if (base && p.inizio - fine < 4 && /[A-Z]{4}/.test(p.parola) && !/^(SENS|RESI|INTE)/.test(p.parola)) ignote++; continue; }
        if (r.nome[0] === "+") aggiunta = r.nome; else if (base == null) base = r.nome; else if (base === "trimetoprim" && r.nome === "cotrimoxazolo" || base === "cotrimoxazolo" && r.nome === "trimetoprim") base = "cotrimoxazolo"; else if (base !== r.nome) return null;
        if (!r.esatta) dubbio = "nome";
        fine = p.fine;
    }
    if (!base) return null;
    //Associazione andata a capo
    if (!aggiunta && seguente) {
        const m = seguente.toUpperCase().match(/^\W*(?:ACIDO\s+|AC\.?\s*)?([A-Z]{7,})/), r = m && riconosci(m[1]);
        if (r && r.nome[0] === "+") { aggiunta = r.nome; dubbio = dubbio || "associazione"; }
        else if (r && r.nome === "cotrimoxazolo" && base === "trimetoprim") base = "cotrimoxazolo";
    }
    const COPPIE = { "ceftazidima+avibactam": "ceftazavi", "ceftolozano+tazobactam": "ceftolotazo", "piperacillina+tazobactam": "piptazo", "ampicillina+clavulanato": "amoxclav" };
    let id = aggiunta ? COPPIE[base + aggiunta] : base;
    if (base === "ampicillina" && /\bCLAV?\b|CLAV\./.test(s) && !aggiunta) id = "amoxclav";
    if (!id || !FARMACI[id]) return null;   //farmaco che la pagina non usa, o associazione non riconosciuta
    if (!aggiunta && (ignote || /^\s*[\/+]/.test(s.slice(fine))) && ["ceftazidima", "ampicillina", "cefepime", "meropenem", "imipenem", "trimetoprim"].includes(id)) dubbio = "associazione";
    //Risultato: solo una S, I o R isolata, non i limiti di riferimento (S<=8 R>8)
    const intera = s.slice(fine), senza = intera.replace(/\b[SIR]\s*(<|>|≤|≥|=)\s*=?\s*[\d.,]+/g, " ");
    const lettere = x => new Set([...x.matchAll(/(?<![A-Z0-9])(SENSIBIL\w*|SUSCEPTIBLE|RESISTENT\w*|RESISTANT|INTERMEDI\w*|SE|S{1,2}|R{1,2}|I)(?![A-Z0-9])/g)].map(m => m[1] === "SE" ? "I" : m[1][0]));
    let coda = senza, trovati = lettere(senza);
    //Tabelle con la lettera prima della MIC: quello che sta dopo i numeri è bordo o sporco, non un risultato
    const limiti = /\bS\s*[<≤=].*\bR\s*[>≥]/.test(intera), davanti = intera.match(/^([^0-9<>≤≥]*?)\s*[<>≤≥=]*\s*\d/);
    if (!limiti && davanti) { const l = lettere(davanti[1]); if (l.size === 1) trovati = l; }
    if (!trovati.size) {
        //Referti con la lettera prima della MIC ("S <=1"): i limiti invece vanno sempre in coppia, S e R
        const l = lettere(intera);
        if (l.size === 1) { trovati = l; if (!/[SIR]\s+[<>≤≥=]/.test(intera)) dubbio = dubbio || "sbiadito"; }
        //Una I isolata si legge spesso come barra, 1 o punto esclamativo: va sempre confermata
        else if (!l.size && (intera.match(/\d+([.,]\d+)?/g) || []).length < 3 && /\d\s+[|!1L\]\[]\s*$/.test(intera)) { trovati = new Set("I"); }
    }
    if (/SENSIBILE\s+(A|AD)\s+(DOSE|ESPOSIZ)/.test(coda)) { trovati.clear(); trovati.add("I"); }
    if (!trovati.size && /\bBND\b/.test(coda)) return { id, esito: null, dubbio: "bnd" };
    if (trovati.size !== 1) return { id, esito: null, dubbio: trovati.size ? "doppio" : "manca" };
    const esito = [...trovati][0];
    if (!limiti && davanti && lettere(davanti[1]).size === 1 && !tornaConMic(esito, intera)) dubbio = "mic";
    return { id, esito, dubbio: dubbio || (esito === "I" ? "i" : false), altrove, variante };
}

function leggiAntibiogramma(righe) {
    const esiti = {}, germi = new Set(), ignote = [], PRUDENTE = { S: 0, I: 1, R: 2 };
    let ceppo = 0, titolo = null, altraTabella = false, esbl = false;
    righe.forEach((t, i) => {
        const s = t.toUpperCase(), qui = GERMI_TESTO.filter(([, re]) => re.test(s)).map(x => x[0]);
        qui.forEach(k => germi.add(k));
        //"Ceppo 1  Proteus mirabilis" è il titolo della tabella; l'elenco dei germi in cima al referto no
        const c0 = s.match(/\b(?:CEPPO|ISOLATO|ATB:?)\s*N?[.°]?\s*([1-9])\b/);
        if (c0 && qui.length === 1) { if (!titolo) { titolo = qui[0]; ceppo = +c0[1]; } else if (titolo !== qui[0]) altraTabella = true; }
        if (altraTabella) return;
        if (/ESBL\W{0,4}\+|ESBL\W{1,4}POS/.test(s)) esbl = true;
        const r = leggiRiga(t, righe[i + 1]);
        //Una riga con S, I o R in fondo ma senza un farmaco noto va mostrata, non persa in silenzio
        if (!r) { if (!/(?<![<>])=|ANTIBIO|\bMIC\b/.test(s) && /[A-Z]{5,}.*(?<![A-Z0-9])[SIR]\W*$/.test(s)) ignote.push(t.trim()); return; }
        if (r.altrove) return;
        const c = esiti[r.id], voce = { esito: r.esito, variante: r.variante, riga: i };
        Object.assign(r, { riga: i, voci: [voce] });
        if (!c) { esiti[r.id] = r; return; }
        const voci = c.voci.concat(voce);
        if (c.esito !== r.esito) {
            //Tiene il risultato più prudente; il limite per la sola cistite vale solo se non c'è altro
            const debole = x => x.variante === "cistite" || x.esito == null, scelto = debole(c) !== debole(r) ? (debole(c) ? r : c) : PRUDENTE[r.esito] > PRUDENTE[c.esito] ? r : c;
            esiti[r.id] = Object.assign({}, scelto, { dubbio: "ripetuto" });
        } else if (c.dubbio && !r.dubbio) esiti[r.id] = r;
        esiti[r.id].voci = voci;
    });
    const altri = titolo ? [...germi].filter(k => k !== titolo) : [];
    return { esiti, germi: titolo ? [titolo] : [...germi], altri, ignote, ceppo, esbl };
}

function unisciEsiti(a, b) {
    const esiti = {};
    for (const id of Object.keys(FARMACI)) {
        const x = a.esiti[id], y = b.esiti[id];
        if (!x && !y) continue;
        if (x && y && x.esito === y.esito) esiti[id] = Object.assign({}, x, { dubbio: x.dubbio && y.dubbio ? x.dubbio : ["associazione", "ripetuto", "mic", "vicina", "i"].find(m => m === x.dubbio || m === y.dubbio) || false });
        else if (x && y) esiti[id] = Object.assign({}, "SIR".indexOf(y.esito || "-") > "SIR".indexOf(x.esito || "-") ? y : x, { dubbio: "discorde" });   //in vista il più prudente
        else esiti[id] = Object.assign({}, x || y, { dubbio: (x || y).dubbio || "unica" });
    }
    //Se solo una lettura ha trovato il titolo della tabella, vale quello
    const t = [a, b].filter(x => x.ceppo && x.germi.length === 1), germi = t.length ? [...new Set(t.map(x => x.germi[0]))] : [...new Set(a.germi.concat(b.germi))];
    return { esiti, germi, altri: [...new Set(a.altri.concat(b.altri))].filter(k => !germi.includes(k)), ignote: a.ignote, ceppo: a.ceppo || b.ceppo, esbl: a.esbl || b.esbl };
}

/* ---------- 4. Interfaccia ---------- */

if (typeof document !== "undefined") {
    const $ = id => document.getElementById(id), rif = creaRif(FONTI_ANTIBIOGRAMMA);
    const scelto = nome => (document.querySelector(`input[name="${nome}"]:checked`) || {}).value;
    const LETTERE = [["S", "Sensibile"], ["I", "Sensibile a dose aumentata"], ["R", "Resistente"]];
    const riga = id => `<div class="domanda esito" role="radiogroup" aria-labelledby="f-${id}"><span id="f-${id}">${nomeDi(id)}</span><div class="scelte si-no">${LETTERE.map(([l, n]) => `<label><input type="radio" name="e-${id}" value="${l}" aria-label="${n}">${l}</label>`).join("")}</div></div>`;
    $("germe").innerHTML = "<option value=\"\">Scegli il germe</option>" + Object.keys(GERMI).map(k => `<option value="${k}">${GERMI[k][0]}</option>`).join("");
    $("procedura").innerHTML = "<option value=\"\">Scegli l'intervento</option>" + Object.keys(PROCEDURE).map(k => `<option value="${k}">${PROCEDURE[k][0]}</option>`).join("");
    const RARI = ["cefixima", "imipenem", "teicoplanina", "ceftazavi", "ceftolotazo", "colistina", "trimetoprim", "cefpodoxima", "cefazolina", "cefepime"];
    const comuni = l => l.filter(id => !RARI.includes(id) && id !== "oxacillina");
    $("bocca").innerHTML = comuni(PER_BOCCA).map(riga).join("");
    $("vena").innerHTML = comuni(ENDOVENA).map(riga).join("");
    $("rari").innerHTML = RARI.concat("oxacillina").map(riga).join("");
    $("tab-resistenze").innerHTML = Object.keys(GERMI).filter(k => k !== "altro").map(k => {
        const g = GERMI[k], neg = g[1] === "entero" || g[1] === "nonferm";
        return `<tr><td>${g[0]}</td><td>${g[2].map(x => x[0] === "#" ? { "#cefalosporina": "tutte le cefalosporine", "#aminoglicoside": "aminoglicosidi da soli" }[x] : nomeDi(x)).concat(neg ? ["vancomicina, teicoplanina, linezolid"] : []).join(", ")}</td></tr>`;
    }).join("");
    $("tab-dosi").innerHTML = Object.keys(FARMACI).filter(id => FARMACI[id][3]).map(id => `<tr><td>${nomeDi(id)}</td><td>${FARMACI[id][3]}</td><td>${FARMACI[id][4] || "—"}</td></tr>`).join("");
    $("fonti").innerHTML = elencoFonti(FONTI_ANTIBIOGRAMMA);
    riempiRif(rif);

    const testo = m => m[0] + (m.length > 1 ? rif(...m.slice(1)) : "");
    const farmaco = f => `<li class="farmaco"><b>${nomeDi(f.id)}</b><p>${f.dose}</p>${scelto("situazione") === "intervento" ? "" : `<p><b>Durata:</b> ${testo(f.durata)}.</p>`}${f.perche.map(m => `<p class="aiuto">${testo(m)}</p>`).join("")}</li>`;
    const lista = (titolo, l, nota) => l.length ? `<section><h2>${titolo}</h2>${nota ? `<p class="aiuto">${nota}</p>` : ""}<ul class="farmaci">${l.map(farmaco).join("")}</ul></section>` : "";
    const sezione = (titolo, voci) => `<section><h2>${titolo}</h2>${elenco(voci)}</section>`;

    $("tab-interventi").innerHTML = Object.keys(TAGLIO).map(k => { const f = TAGLIO[k], v = SEDI[PROCEDURE[k][1]]; return `<tr><td>${PROCEDURE[k][0]}</td><td><b>${f.tessuto}.</b> ${testo(f.perche)}</td><td>${v.si.map((id, i) => i ? nomeDi(id).toLowerCase() : nomeDi(id)).join(", ")}; poi ${v.alt.map(id => nomeDi(id).toLowerCase()).join(", ")}</td></tr>`; }).join("");
    const NOMI_SEDE = { vescica: "la vescica", vescicaUomo: "la vescica, nell'uomo", rene: "il rene e il sangue", prostata: "la prostata, perché nell'uomo con febbre è spesso coinvolta", prostataCronica: "la prostata", epididimo: "l'epididimo", preProstata: "la prostata, dove si taglia", preRene: "i tessuti operati e il sangue, non solo l'urina", preVescica: "la parete della vescica, non solo l'urina", preAlta: "rene, uretere e sangue, non solo l'urina" };

    const PROFILASSI = {
        turp: ["Sì, profilassi prima della TURP", [`<b>Scelte possibili per l'EAU</b>: cotrimoxazolo, trimetoprim, cefalosporina di 2ª o 3ª generazione, amoxicillina-clavulanato.${rif("eau:68")}`, `<b>Nella prostata arriva meglio il trimetoprim</b>, quindi il cotrimoxazolo.${rif("prostata")} Per il ceftriaxone, 2 g prima della TURP hanno dato una buona concentrazione.${rif("lettera")}`, `<b>L'AUA mette prima</b> cefazolina o cotrimoxazolo, in dose singola.${rif("aua")}`]],
        turb: ["Solo se il rischio è alto", [`<b>L'EAU la chiede solo nei pazienti ad alto rischio</b> di sepsi: due studi non hanno trovato beneficio per tutti.${rif("eau:68")}`, `<b>Se la fai</b>: cotrimoxazolo, trimetoprim, cefalosporina di 2ª o 3ª generazione, amoxicillina-clavulanato.${rif("eau:68")}`, `<b>L'AUA invece la consiglia a tutti</b>: cefazolina o cotrimoxazolo in dose singola.${rif("aua")} Qui seguo l'EAU, più recente.`]],
        urs: ["Sì, profilassi (raccomandazione debole)", [`<b>Scelte possibili</b>: cotrimoxazolo, trimetoprim, cefalosporina di 2ª o 3ª generazione, amoxicillina-clavulanato.${rif("eau:68")}`, `<b>Riduce i batteri nelle urine</b>, meno chiaro se riduce le infezioni.${rif("eau:67")}`, `<b>AUA</b>: cotrimoxazolo, o cefalosporina di 1ª o 2ª generazione. Per la sola ureteroscopia diagnostica il beneficio è incerto.${rif("aua")}`]],
        rirs: ["Sì, profilassi (raccomandazione debole)", [`<b>Scelte possibili</b>: cotrimoxazolo, trimetoprim, cefalosporina di 2ª o 3ª generazione, amoxicillina-clavulanato.${rif("eau:68")}`, `<b>Riduce i batteri nelle urine</b>, meno chiaro se riduce le infezioni.${rif("eau:67")}`, `<b>AUA</b>: cotrimoxazolo, o cefalosporina di 1ª o 2ª generazione. ${rif("aua")}`, `<b>In sala</b>: pressione bassa e meno di 90 minuti.${rif("calcoli:22")}`]],
        pcnl: ["Sì, una dose sola", [`<b>Dose singola</b>, raccomandazione forte.${rif("eau:68")}`, `<b>Se ha stent o nefrostomia</b>, anche con urine sterili: valuta 7 giorni prima. La sepsi è scesa di 3 volte rispetto a 2 giorni.${rif("calcoli:28", "settegiorni")}`, `<b>Scelte possibili</b>: cotrimoxazolo, trimetoprim, cefalosporina di 2ª o 3ª generazione, amoxicillina-clavulanato.${rif("eau:68")}`, `<b>AUA</b>: cefalosporina di 1ª o 2ª generazione, o aminoglicoside più metronidazolo o clindamicina, per meno di 24 ore.${rif("aua")}`, `<b>In sala</b>: coltura della pelvi o del calcolo.${rif("calcoli:27/28")}`]],
        ecirs: ["Sì, come per la percutanea", ["<b>Non ho trovato studi solo sull'ECIRS</b>: valgono le regole della percutanea.", `<b>Dose singola</b>, raccomandazione forte.${rif("eau:68")}`, `<b>Se ha stent o nefrostomia</b>, anche con urine sterili: valuta 7 giorni prima. La sepsi è scesa di 3 volte rispetto a 2 giorni.${rif("calcoli:28", "settegiorni")}`, `<b>Scelte possibili</b>: cotrimoxazolo, trimetoprim, cefalosporina di 2ª o 3ª generazione, amoxicillina-clavulanato.${rif("eau:68")}`, `<b>AUA</b>: cefalosporina di 1ª o 2ª generazione, o aminoglicoside più metronidazolo o clindamicina, per meno di 24 ore.${rif("aua")}`, `<b>In sala</b>: coltura della pelvi o del calcolo.${rif("calcoli:27/28")}`]],
        eswl: ["No, con urine sterili", [`<b>Serve solo</b> se sospetti calcoli infetti o c'è batteriuria.${rif("eau:64/68")}`, `<b>Se ci sono fattori di rischio</b>, per l'AUA: cotrimoxazolo o cefazolina in dose singola.${rif("aua")}`]],
        stent: ["Non c'è una regola EAU", [`<b>L'EAU considera il cambio di stent o nefrostomia un fattore di rischio</b> per infezione, ma non indica una profilassi.${rif("eau:14")}`, "<b>Valuta caso per caso</b>: febbre recente, immunodepressione, colture precedenti.", `<b>L'AUA non è univoca</b>: nel testo dice di valutarla secondo il rischio quando si toglie lo stent o la nefrostomia; in tabella mette stent e dilatazioni tra le procedure transuretrali da coprire sempre, con cefazolina o cotrimoxazolo.${rif("aua")}`]],
        cisto: ["No", [`<b>Raccomandazione forte contro</b> la profilassi, sia per la cistoscopia sia per l'urodinamica.${rif("eau:68")}`, `<b>Se fai biopsie o folgorazioni</b>, l'AUA lascia decidere in base al rischio del paziente: cotrimoxazolo in dose singola.${rif("aua")}`]],
        biopsiaP: ["Si può evitare", [`<b>Senza fattori di rischio l'EAU propone di non farla</b>: infezioni simili con e senza.${rif("eau:68")}`, `<b>Disinfetta la cute del perineo.</b>${rif("eau:69")}`]],
        biopsiaR: ["Sì, e pulizia rettale con iodopovidone", [`<b>Meglio la via transperineale</b>: meno sepsi.${rif("eau:68")}`, `<b>Prima scelta</b>: profilassi mirata sul tampone rettale.${rif("eau:68/69")}`, `<b>In alternativa</b>: ceftriaxone 1 g im, o cefixima 400 mg al giorno per 3 giorni da 24 ore prima, o fosfomicina 3 g, o un aminoglicoside.${rif("eau:69")} Sulla fosfomicina i dati non concordano.`, `<b>L'AUA elenca ancora i chinoloni</b>.${rif("aua")} In Europa per la profilassi non si usano.${rif("eau:68")}`]],
        protesi: ["Sì, e basta entro 24 ore", [`<b>Schema</b>: aminoglicoside più cefalosporina di 1ª o 2ª generazione, oppure più vancomicina.${rif("aua", "brasile", "protesi")}`, `<b>Vancomicina non di routine</b>: contro gli stafilococchi sensibili funziona meno.${rif("aua")}`, `<b>Se il rene funziona male</b>: aztreonam al posto dell'aminoglicoside.${rif("aua", "brasile")}`, `<b>Niente antibiotico dopo</b>: non è dimostrato che serva.${rif("brasile", "protesi")}`, `<b>Nessuno schema è chiaramente migliore</b>: gli studi sono osservazionali.${rif("protesi")}`]],
        maggiore: ["Di solito sì, una dose sola", [`<b>L'EAU non dà una raccomandazione</b>: prove troppo deboli.${rif("eau:63")}`, `<b>Uso comune</b>: cefazolina 2 g ev in dose singola${rif("aware")}, o cotrimoxazolo.${rif("aua", "brasile")}`, `<b>Se non apri le vie urinarie</b> (surrene, linfonodi) può non servire.${rif("aua")}`]],
        cistectomia: ["Sì, secondo il tratto di intestino", [`<b>Ileo</b>: cefazolina in dose singola.${rif("aua", "brasile")}`, `<b>Colon</b>: cefazolina più metronidazolo${rif("aua", "brasile")}, con preparazione meccanica e antibiotici per bocca.${rif("aua")}`, `<b>Non oltre 24 ore.</b>${rif("brasile")}`]],
        uretra: ["Probabilmente sì, una dose sola", [`<b>Cefazolina</b> in dose singola.${rif("aua")}`, `<b>In alternativa</b>: cefoxitina o ampicillina-sulbactam.${rif("aua")}`]],
        sling: ["Sì, una dose sola", [`<b>Cefoxitina o altra cefalosporina di 2ª generazione</b>, che copre meglio gli anaerobi della vagina. Per gli sling la cefazolina vale altrettanto.${rif("aua")}`, `<b>Se non può prendere cefalosporine</b>: clindamicina, o aztreonam più metronidazolo o clindamicina.${rif("aua")}`]],
        scroto: ["Valutala, una dose sola", [`<b>L'AUA non è univoca</b>: nel testo la dose singola «può essere considerata», anche per la vasectomia; in tabella la indica per tutti i casi.${rif("aua")}`, `<b>Se la fai</b>: cefazolina; in alternativa ampicillina-sulbactam.${rif("aua")}`, "<b>Se metti una protesi testicolare</b>, segui la voce delle protesi: è una scelta di questa pagina, l'AUA non la nomina."]],
        circoncisione: ["Di solito no", [`<b>Probabilmente non serve</b> nella chirurgia del pene senza protesi.${rif("aua")}`]]
    };
    const REGOLE_PROFILASSI = [`<b>Quando</b>: entro 1 ora dall'incisione, 2 ore per la vancomicina.${rif("aua")} Dose singola, senza proseguire dopo.${rif("aua", "aware")}`, `<b>Mai nitrofurantoina o fosfomicina</b> per interventi sulle vie urinarie: nei tessuti arrivano poco.${rif("aua")} Fa eccezione la fosfomicina per la biopsia transrettale.${rif("eau:69")}`, `<b>Allergia a penicilline e cefalosporine</b>: clindamicina, o aminoglicoside più metronidazolo o clindamicina.${rif("aua")}`, `<b>Protesi d'anca o ginocchio da meno di 2 anni</b>: l'AUA consiglia la profilassi, soprattutto se la procedura è a rischio di batteriemia.${rif("aua")}`, `<b>Niente chinoloni</b>: in Europa l'indicazione per la profilassi è sospesa.${rif("eau:68")}`, `<b>Guarda le colture precedenti</b> e le resistenze del tuo ospedale: l'EAU non sceglie un farmaco preciso.${rif("eau:63")}`, "<b>Controlla allergie e funzione renale</b> prima di scegliere."];
    const SENZA_PROFILASSI = ["cisto", "eswl", "biopsiaP", "circoncisione"];

    const mostra = (colore, titolo, p, corpo) => { $("decisione").className = "decisione " + colore; $("decisione").innerHTML = `<h2>${titolo}</h2><p>${p}</p>`; $("corpo").innerHTML = corpo; };

    //Il riquadro sta subito sotto la decisione: rosso "subito", giallo "prima", altrimenti solo i casi in cui cambiare idea
    function riquadroInfettivologo(d, r) {
        const c = infettivologo(d, r), op = d.situazione === "intervento", box = $("infettivologo");
        box.hidden = ["scegli", "profilassi", "nontrattare", "nontrattareProcedura"].includes(r.tipo) || (r.tipo === "incompleto" && !c.motivi.length);
        box.className = "infettivologo " + c.quando;
        const titolo = { subito: "Chiama subito l'infettivologo", prima: op ? "Senti l'infettivologo prima di operare" : "Senti l'infettivologo prima di decidere la cura", no: "Infettivologo: per ora non indispensabile" }[c.quando];
        const nota = { subito: op ? "Se l'intervento si può rimandare, rimandalo." : "Non aspettare la risposta per emocolture, prima dose e drenaggio.", prima: op ? "Se è programmato, c'è tempo per concordare il farmaco." : "Se il paziente peggiora, chiamalo subito.", no: "" }[c.quando];
        const ceppi = (d.ceppi || []).filter(x => x.germe), dati = [
            ceppi.map(x => GERMI[x.germe][0] + (x.esbl ? " ESBL" : "")).join(" + "), op ? "prima di: " + (PROCEDURE[d.procedura] || [""])[0] : { cistite: "cistite", febbre: "infezione urinaria con febbre", cronica: "prostatite cronica", epididimite: "epididimite", asintomatica: "batteriuria in gravidanza" }[d.situazione],
            d.grave && "paziente grave", d.ostruzione && "ostruzione", d.ascesso && "ascesso", d.batteriemia && "emocolture positive", { catetere: "catetere, stent o nefrostomia", protesi: "protesi infetta" }[d.dispositivo], d.fragile && "immunodepresso", d.gravidanza && "gravidanza",
            d.vfg != null ? `filtrato ${String(d.vfg).replace(".", ",")}` : "filtrato: da controllare", { lieve: "allergia lieve alla penicillina", grave: "allergia grave alla penicillina" }[d.penicillina], d.sulfa && "allergia ai sulfamidici", d.chinoloni && "reazione ai chinoloni"].filter(Boolean);
        box.innerHTML = `<h2>${titolo}</h2>${nota ? `<p>${nota}</p>` : ""}${c.motivi.length ? elenco(c.motivi.map(testo)) : ""}`
            + (c.quando === "no" ? "" : `<p><b>Cosa dirgli:</b> ${dati.join("; ")}. Tieni a portata le MIC del referto.</p>`)
            + `<details${c.quando === "no" ? " open" : ""}><summary>Chiamalo anche se</summary>${elenco([`Dopo <b>48–72 ore</b> di cura giusta non migliora. Prima cerca ostruzione o ascesso.${rif("eau:30/31")}`, "Le <b>emocolture</b> diventano positive.", `Crescono <b>funghi</b> e il paziente ha sintomi o deve essere operato.${rif("eau:60")}`, "L'infezione <b>torna con lo stesso germe</b> dopo una cura giusta.", `Sospetti una <b>gangrena di Fournier</b>: prima di tutto è un'urgenza chirurgica.${rif("eau:47/48")}`])}</details>`;
    }
    const chiama = d => sezione("Chi altro chiamare", ["<b>Laboratorio</b>: risultato improbabile, o farmaco utile che non è stato provato."].concat(d.grave ? ["<b>Anestesista</b>: pressione bassa, lattato alto, respiro rapido o confusione."] : []));

    /* Il modulo mostra un germe alla volta; gli altri restano qui */
    const ceppoVuoto = () => ({ germe: "", esiti: {}, esbl: false });
    let ceppi = [ceppoVuoto()], attuale = 0;
    function mostraCeppo(i) {
        attuale = i;
        const c = ceppi[i];
        $("germe").value = c.germe;
        $("esbl").checked = c.esbl;
        document.querySelectorAll(".esito input").forEach(x => { x.checked = c.esiti[x.name.slice(2)] === x.value; });
        if ($("rari").querySelector("input:checked")) $("rari").parentNode.open = true;
        aggiorna();
    }
    function schede() {
        $("ceppi").innerHTML = ceppi.length > 1 ? ceppi.map((c, i) => `<button type="button" data-ceppo="${i}" aria-pressed="${i === attuale}">${i + 1}. ${c.germe ? GERMI[c.germe][0] : "da scegliere"}</button>`).join("") : "";
        $("togli-ceppo").hidden = ceppi.length < 2;
        $("altro-ceppo").hidden = ceppi.length > 2;
        $("campo-esbl").hidden = (GERMI[$("germe").value] || [])[1] !== "entero";
    }

    function raccogli() {
        const esiti = {};
        Object.keys(FARMACI).forEach(id => { const x = scelto("e-" + id); if (x) esiti[id] = x; });
        ceppi[attuale] = { germe: $("germe").value, esiti, esbl: $("esbl").checked };
        const v = numero($("vfg").value), vfg = v != null && v >= 1 && v <= 200 ? v : null;
        $("vfg-stato").textContent = v != null && vfg == null ? "da controllare" : "";
        const sesso = scelto("sesso");
        return { situazione: scelto("situazione"), sesso, procedura: $("procedura").value, coltura: scelto("coltura"), ceppi: ceppi.slice(), germe: $("germe").value, esiti, esbl: $("esbl").checked, vfg, grave: $("grave").checked, ostruzione: $("ostruzione").checked, ascesso: $("ascesso").checked, batteriemia: $("batteriemia").checked, fragile: $("fragile").checked, dispositivo: $("protesi").checked ? "protesi" : $("dispositivo").checked ? "catetere" : "", prostataEsclusa: $("esclusa").checked, gravidanza: sesso === "donna" && $("gravidanza").checked, penicillina: scelto("penicillina"), sulfa: $("sulfa").checked, chinoloni: $("chinoloni").checked };
    }

    //Una riga per farmaco, una colonna per germe
    function tabellaCeppi(r) {
        const cella = x => x.naturale ? "R per natura" : x.livello === "manca" ? "non provato" : x.esito + (x.dedotto ? " (dall'ampicillina)" : "") + (x.livello === "no" && x.esito !== "R" ? ", escluso" : "");
        return `<section><h2>Cosa copre ogni farmaco</h2><div class="scorri"><table class="regole"><thead><tr><th>Farmaco</th>${r.ceppi.map(c => `<th>${GERMI[c.germe][0]}</th>`).join("")}</tr></thead><tbody>${r.farmaci.map(f => `<tr><td>${f.coprono ? `<b>${nomeDi(f.id)}</b>` : nomeDi(f.id)}</td>${f.celle.map(x => `<td>${cella(x)}</td>`).join("")}</tr>`).join("")}</tbody></table></div><p class="aiuto">In grassetto quelli utilizzabili contro tutti i germi.</p></section>`;
    }

    function aggiorna() {
        const d = raccogli(), op = d.situazione === "intervento";
        schede();
        $("campo-procedura").hidden = !op;
        $("campo-esclusa").hidden = !(d.situazione === "cistite" && d.sesso === "uomo");
        $("campo-gravidanza").hidden = d.sesso !== "donna";
        $("campo-grave").hidden = !["febbre", "epididimite"].includes(d.situazione);
        if ($("campo-grave").hidden) { for (const k of ["grave", "ostruzione", "ascesso", "batteriemia", "fragile"]) d[k] = false; d.dispositivo = ""; }
        $("campo-antibiogramma").hidden = op && d.coltura === "negativa";
        const soloUomo = ["cronica", "epididimite"].includes(d.situazione) || (op && ["turp", "biopsiaP", "biopsiaR", "scroto", "circoncisione"].includes(d.procedura));
        if (soloUomo) { d.gravidanza = false; d.sesso = "uomo"; $("campo-gravidanza").hidden = true; }
        $("campo-sesso").hidden = soloUomo;
        const r = consiglia(d);
        riquadroInfettivologo(d, r);
        $("avvisi").innerHTML = r.tipo === "profilassi" ? "" : r.avvisi.map(a => `<li>${testo(a)}</li>`).join("");
        const no = r.farmaci.filter(f => f.livello === "no");
        const esclusi = no.length ? `<section><h2>${r.ceppi ? "Da soli non bastano, e perché" : "Esclusi, e perché"}</h2><ul class="elenco">${no.map(f => `<li><b>${nomeDi(f.id)}</b>${r.ceppi ? "" : ` (${d.esiti[f.id]})`}. ${f.perche.map(testo).join(" ")}</li>`).join("")}</ul></section>` : "";

        if (r.tipo === "scegli") return mostra("", "Scegli l'intervento", "L'antibiotico cambia secondo dove si opera e se le urine sono sterili.", "");
        if (r.tipo === "nontrattare") return mostra("blu", "Non trattare", "Batteri nelle urine senza sintomi: l'antibiotico non serve, qualunque sia l'antibiogramma." + rif("eau:15"),
            sezione("Cosa sapere", [`<b>Vale anche</b> con catetere, neovescica, diabete e negli anziani.${rif("eau:15")}`, `<b>Fanno eccezione</b> la gravidanza e gli interventi urologici che rompono la mucosa: se è il tuo caso, cambia la scelta nel modulo.${rif("eau:15")}`, "<b>Non ripetere l'urinocoltura</b> se il paziente continua a stare bene."]) + chiama(d));
        if (r.tipo === "nontrattareProcedura" && d.procedura !== "cisto") return mostra("blu", "Batteri nelle urine: di solito non si trattano", "L'intervento non apre le vie urinarie. Se il paziente ha sintomi, rimanda e tratta l'infezione." + rif("eau:14", "aua"),
            sezione("Cosa sapere", [`<b>Batteri senza sintomi</b>: si trattano solo prima di interventi che rompono la mucosa delle vie urinarie.${rif("eau:14")}`, "<b>Per la profilassi della ferita</b> scegli «urine sterili»."]));
        if (r.tipo === "nontrattareProcedura") return mostra("blu", "Di solito non serve", "Cistoscopia e urodinamica semplici non rompono la mucosa. Se il paziente ha sintomi, rimanda e tratta l'infezione." + rif("eau:14"),
            sezione("Cosa sapere", ["<b>Se pensi di fare biopsie, dilatazioni o altro</b>, scegli l'intervento corrispondente.", `<b>Batteri senza sintomi</b>: si trattano solo prima di interventi che rompono la mucosa.${rif("eau:14")}`]));
        if (r.tipo === "profilassi") { const [t, v] = PROFILASSI[d.procedura];
            return mostra(SENZA_PROFILASSI.includes(d.procedura) ? "blu" : "viola", t, `${PROCEDURE[d.procedura][0]}, con urine sterili.`, sezione("Cosa fare", v) + (["cisto", "eswl", "circoncisione"].includes(d.procedura) ? "" : sezione("Regole per tutte le profilassi", REGOLE_PROFILASSI))); }
        const taglio = op && TAGLIO[d.procedura], tessutoOp = taglio ? `<section class="tessuto"><h2>${PROCEDURE[d.procedura][0]}</h2><dl><dt>Tessuto da proteggere</dt><dd><b>${taglio.tessuto}.</b> ${testo(taglio.perche)}</dd>${taglio.tempi.length ? `<dt>Prima</dt><dd>${elenco(taglio.tempi.map(testo))}</dd>` : ""}${taglio.sala.length ? `<dt>In sala</dt><dd>${elenco(taglio.sala.map(testo))}</dd>` : ""}</dl></section>` : "";
        const obiettivo = r.sede ? `Il farmaco deve raggiungere ${NOMI_SEDE[r.sede]}.` : "";
        const urologo = [...(d.ostruzione ? [`<b>Drena d'urgenza</b> con stent o nefrostomia: l'antibiotico da solo non basta. Il calcolo si tratta dopo.${rif("calcoli:18")} Vedi <a href="calcoli.html">calcoli</a>.`] : []),
            ...(d.ascesso ? [r.sede === "prostata" ? `<b>Ascesso prostatico</b>: sotto 1 cm può bastare l'antibiotico, se più grande va drenato.${rif("eau:43")}` : "<b>Ascesso</b>: valuta il drenaggio e manda il pus in coltura."] : []),
            ...(d.dispositivo === "catetere" ? [`<b>Cambia o togli il catetere</b> prima di iniziare l'antibiotico.${rif("eau:35")} Per stent e nefrostomia valuta il cambio.`] : []),
            ...(d.dispositivo === "protesi" ? ["<b>Protesi infetta</b>: valuta la rimozione."] : [])];
        const generali = d.grave || d.ostruzione || d.batteriemia ? [`<b>Emocolture e urinocoltura</b>, poi antibiotico endovena senza aspettare.${rif("eau:30")}`, ...(d.ostruzione ? [] : [`<b>Ecografia, poi TC</b>: se c'è un'ostruzione va drenata d'urgenza.${rif("eau:30", "calcoli:18")}`]), ...(d.grave ? ["<b>Chiama l'anestesista</b> se pressione, respiro o coscienza peggiorano."] : [])] : [];
        const subito = urologo.length || generali.length ? sezione("Cosa fare subito, da urologo", urologo.concat(generali)) : "";
        const prima = op ? sezione("Prima dell'intervento", [`<b>Tratta sempre la batteriuria</b> prima di un intervento che rompe la mucosa.${rif("eau:14")}`, "<b>Se il paziente ha febbre, rimanda</b>, salvo un drenaggio urgente.", ...(d.procedura === "biopsiaR" ? [`<b>Pulizia rettale con iodopovidone</b>, sempre.${rif("eau:68")}`] : [])]) : "";
        const sede = { rene: sezione("Durante la cura", [`<b>Se non migliora in 48–72 ore</b>: TC, cerca ostruzione o ascesso.${rif("eau:30/31")}`, `<b>Catetere presente</b>: cambialo o toglilo prima di iniziare.${rif("eau:35")}`]), prostata: sezione("Durante la cura", [`<b>Non massaggiare la prostata</b> nella fase acuta.${rif("eau:41/42")}`, "<b>Controlla il residuo</b>: se non urina, drena.", `<b>Se non migliora in 48–72 ore</b>: cerca un ascesso.${rif("eau:30/43")}`, `<b>Catetere presente</b>: cambialo prima di iniziare.${rif("eau:35")}`]), epididimo: sezione("Da non dimenticare", ["<b>Escludi la torsione</b>: vai al <a href=\"torsione.html\">percorso dedicato</a>.", `<b>Se c'è rischio sessuale</b> serve coprire anche clamidia e gonococco: l'urinocoltura non basta.${rif("eau:46")}`]), prostataCronica: sezione("Da non dimenticare", [`<b>Clamidia e micoplasmi</b> non crescono nell'urinocoltura: cercali a parte.${rif("eau:42")}`]) }[r.sede] || "";
        if (r.tipo === "incompleto") return mostra("", (r.manca === "germe" ? "Scegli il germe" : "Inserisci S, I o R") + (r.quale != null ? `: germe ${r.quale + 1}` : ""), obiettivo + " Fotografa l'antibiogramma o compila a mano: bastano i farmaci che ti interessano.", subito + tessutoOp + prima);
        const di = l => r.farmaci.filter(f => f.livello === l), primo = r.scelti && r.scelti[0];
        const provvisoria = d.situazione === "asintomatica" ? "In gravidanza l'EAU propone di trattarla, con prove deboli." + rif("eau:15") + " " : "";
        const insieme = r.ceppi ? tabellaCeppi(r) + (r.daChiedere.length ? sezione("Da chiedere al laboratorio", r.daChiedere.map(([id, g]) => `<b>${nomeDi(id)}</b>: non provato per ${g.join(", ")}. Se fosse attivo, coprirebbe tutti i germi.`)) : "") : "";
        const associazioni = r.coppie && r.coppie.length && r.tipo === "associazione" ? `<section><h2>Associazioni possibili</h2><p class="aiuto">Nessun farmaco da solo è una buona scelta. Concorda l'associazione con l'infettivologo.</p>${r.coppie.map(c => `<h3>${c.farmaci.map(f => nomeDi(f.id)).join(" + ")}</h3><ul class="farmaci">${c.farmaci.map(f => `<li class="farmaco"><b>${nomeDi(f.id)}</b><p>Per ${f.contro.join(", ")}: ${f.dose}</p>${op ? "" : `<p><b>Durata:</b> ${testo(f.durata)}.</p>`}${f.perche.map(m => `<p class="aiuto">${testo(m)}</p>`).join("")}</li>`).join("")}</ul>`).join("")}</section>` : "";
        if (r.tipo === "associazione") return mostra(critico(d) ? "rosso" : "viola", r.coppie[0].farmaci.map(f => nomeDi(f.id)).join(" + "), `${provvisoria}${obiettivo} Nessun farmaco da solo copre bene tutti i germi: concorda l'associazione con l'infettivologo.`,
            subito + tessutoOp + associazioni + insieme + lista("Un farmaco solo, se non c'è altro", r.farmaci.filter(f => f.livello === "ris"), "Decidi con l'infettivologo.") + esclusi + prima + sede + chiama(d));
        const colore = { scelta: critico(d) ? "rosso" : "viola", alternativa: critico(d) ? "rosso" : "viola", riserva: "rosso", nessuno: "rosso" }[r.tipo];
        const titolo = r.tipo === "nessuno" ? "Nessun farmaco adatto" : r.tipo === "riserva" ? "Nessuna buona scelta: senti l'infettivologo" : nomeDi(primo.id);
        const frase = r.tipo === "nessuno" ? "Tra quelli inseriti nessuno va bene per questa sede. Chiama l'infettivologo, e chiedi al laboratorio se può provarne altri." : r.tipo === "riserva" ? `Resta ${r.scelti.map(f => nomeDi(f.id)).join(", ")}, ma con le riserve scritte sotto.` : `${primo.dose}.` + (op ? "" : ` Durata: ${testo(primo.durata)}.`);
        mostra(colore, titolo, `${provvisoria}${obiettivo} ${r.ceppi && primo ? "Copre tutti i germi. " : ""}${frase}`, subito + tessutoOp + insieme
            + lista("Adatti a questa sede", di("si")) + lista("Alternative", di("alt")) + lista("Solo se non c'è altro", di("ris"), "Decidi con l'infettivologo.") + esclusi + prima + sede + chiama(d));
    }

    //Un secondo tocco sulla stessa lettera la toglie
    let prima = null;
    document.querySelectorAll(".esito label").forEach(l => {
        l.addEventListener("pointerdown", () => { const i = l.querySelector("input"); prima = i.checked ? i : null; });
        l.querySelector("input").addEventListener("click", e => { if (prima === e.target) { e.target.checked = false; aggiorna(); } prima = null; });
    });
    document.querySelector("form").addEventListener("input", aggiorna);
    document.querySelector("form").addEventListener("submit", e => e.preventDefault());
    $("svuota").addEventListener("click", () => { ceppi = [ceppoVuoto()]; attuale = 0; document.querySelector("form").reset(); chiudi(); stato(""); aggiorna(); });
    $("ceppi").addEventListener("click", e => { const b = e.target.closest("[data-ceppo]"); if (b) { mostraCeppo(+b.dataset.ceppo); $("ceppi").querySelector("[aria-pressed=true]").focus(); } });
    $("altro-ceppo").addEventListener("click", () => { raccogli(); ceppi.push(ceppoVuoto()); mostraCeppo(ceppi.length - 1); $("germe").focus(); });
    $("togli-ceppo").addEventListener("click", () => { ceppi.splice(attuale, 1); mostraCeppo(Math.max(0, attuale - 1)); $("germe").focus(); });
    $("stampa").addEventListener("click", () => print());

    /* Foto */
    const stato = (t, errore) => { $("foto-stato").textContent = t; $("foto-stato").classList.toggle("errore", !!errore); };
    const chiudi = () => { $("verifica").hidden = true; $("verifica").innerHTML = ""; };

    async function leggiFotoAntibiogramma(file, avanzamento) {
        const url = URL.createObjectURL(file);
        try {
            const img = new Image();
            img.src = url;
            await img.decode();
            const worker = await caricaLettore(m => { if (m.status === "recognizing text") avanzamento(m.progress); });
            await worker.setParameters({ tessedit_pageseg_mode: "6", preserve_interword_spaces: "1" });
            const leggi = async tela => {
                const righe = await righeDaTela(worker, tela), r = leggiAntibiogramma(righe.map(l => l.text));
                //Distanza tra due farmaci vicini: serve a capire se la lettera è davvero della stessa riga
                const centro = p => (p.bbox.y0 + p.bbox.y1) / 2, nomeRiga = l => l.parole.find(p => /[a-z]{5}/i.test(p.text)) || l.parole[0];
                const file = Object.values(r.esiti).map(e => centro(nomeRiga(righe[e.riga]))).sort((a, b) => a - b), salti = file.slice(1).map((y, i) => y - file[i]).sort((a, b) => a - b), passo = salti[salti.length >> 1];
                for (const id in r.esiti) {
                    const e = r.esiti[id], l = righe[e.riga], ultima = l.parole.filter(p => /^\W*(SE|S{1,2}|R{1,2}|I)\W*$/i.test(p.text)).pop();
                    const b = e.voci.map(v => righe[v.riga].bbox);
                    e.riquadro = { x0: Math.min(...b.map(x => x.x0)), y0: Math.min(...b.map(x => x.y0)), x1: Math.max(...b.map(x => x.x1)), y1: Math.max(...b.map(x => x.y1)) };
                    if (!e.dubbio && (!ultima || ultima.confidence < 70)) e.dubbio = "sbiadito";
                    if (ultima && passo && Math.abs(centro(ultima) - centro(nomeRiga(l))) > passo * 0.3) e.dubbio = "vicina";
                }
                return r;
            };
            const quanti = r => Object.keys(r.esiti).length, completi = r => Object.values(r.esiti).filter(e => e.esito).length;
            let tela = null, meglio = null;
            const tenta = async (quarti, isola) => {
                const intera = inTela(img, quarti), t = spiana(spiana(raddrizza(isola ? isolaFoglio(intera) : intera))), r = await leggi(togliLinee(prepara(t, false)));
                if (!meglio || completi(r) > completi(meglio) || completi(r) === completi(meglio) && quanti(r) > quanti(meglio)) { meglio = r; tela = t; }
            };
            for (const quarti of [0, 1, 3, 2]) {
                await tenta(quarti, true);
                //Tanti nomi e pochi risultati: forse il foglio è stato ritagliato male, riprova con la foto intera
                if (quanti(meglio) >= 3 && completi(meglio) < quanti(meglio) / 2) await tenta(quarti, false);
                if (quanti(meglio) >= 3) break;
            }
            return Object.assign(unisciEsiti(meglio, await leggi(togliLinee(prepara(tela, true)))), { tela });
        } finally { URL.revokeObjectURL(url); }
    }

    //Mostra gli esiti letti; entrano nella pagina solo dopo la conferma
    function verifica(r, righe) {
        const trovati = Object.keys(FARMACI).filter(id => r.esiti[id]);
        if (!trovati.length) { chiudi(); return stato("Non trovo farmaci con S, I o R. Riprova più da vicino, con il foglio piatto e senza ombre, oppure compila a mano.", true); }
        stato("");
        const germe = r.germi.length === 1 ? r.germi[0] : "", box = $("verifica"), daFare = r.altri.filter(k => !ceppi.some(c => c.germe === k));
        trovati.forEach(id => { const e = r.esiti[id]; if (!e.dubbio && e.esito !== "R" && naturale(germe, id)) e.dubbio = "naturale"; });
        box.innerHTML = `<h2 tabindex="-1">Controlla cosa ho letto</h2><p>Confronta ogni farmaco con il referto: una S al posto di una R cambia la cura.</p>
            ${r.germi.length > 1 ? "<p class=\"attenzione\"><b>Sembrano esserci più germi</b>: fotografa una tabella alla volta, altrimenti gli esiti si mescolano. Poi scegli qui il germe di questa.</p>" : ""}
            ${daFare.length || (r.ceppo > 1 && !r.altri.length && !ceppi.some(c => c.germe && c.germe !== germe)) ? `<p class="attenzione"><b>Questo è il ceppo ${r.ceppo}</b>: nel referto c'è anche ${daFare.length ? daFare.map(k => GERMI[k][0]).join(", ") : "almeno un altro germe"}. Dopo aver confermato, fotografa anche quell'antibiogramma: la cura deve coprirli tutti.</p>` : ""}
            <div class="letto germe${germe ? "" : " dubbio"}"><label for="l-germe">Germe</label><select id="l-germe">${$("germe").innerHTML}</select></div>
            <label class="spunta"><input type="checkbox" id="l-esbl"${r.esbl ? " checked" : ""}><span>Il referto segnala <b>ESBL</b></span></label>
            <div class="letti"></div>
            ${r.ignote.length ? "<div><b>Righe che non uso</b><p class=\"aiuto\">Farmaci non previsti dalla pagina o letti male.</p><ul class=\"elenco\" id=\"ignote\"></ul></div>" : ""}
            <p id="restano" role="status"></p>
            <div class="azioni"><button type="button" class="primario" id="usa">Usa questi risultati</button><button type="button" id="annulla">Annulla</button></div>`;
        r.ignote.forEach(t => { const li = document.createElement("li"); li.textContent = t; $("ignote").append(li); });
        const lista = box.querySelector(".letti"), sg = $("l-germe");
        sg.value = germe;
        const conta = () => {
            const q = box.querySelectorAll(".dubbio").length;
            $("usa").disabled = q > 0;
            $("restano").textContent = q ? (q === 1 ? "Resta una riga" : `Restano ${q} righe`) + " da confermare." : "Tutto confermato.";
        };
        sg.addEventListener("change", () => { sg.parentNode.classList.toggle("dubbio", !sg.value); conta(); });
        trovati.forEach(id => {
            const e = r.esiti[id], v = document.createElement("div");
            v.className = "letto farmaco-letto" + (e.dubbio ? " dubbio" : "");
            v.innerHTML = `<b>${nomeDi(id)}</b><div class="scelte si-no" role="radiogroup" aria-label="${nomeDi(id)}">${LETTERE.map(([l, n]) => `<label><input type="radio" name="l-${id}" value="${l}" aria-label="${n}"${e.esito === l ? " checked" : ""}>${l}</label>`).join("")}</div>`;
            if (r.tela) v.append(ritaglio(r.tela, e.riquadro));
            else { const c = document.createElement("code"); c.textContent = righe[e.riga]; v.append(c); }
            const c = document.createElement("div");
            c.className = "conferma";
            c.innerHTML = `<span>${e.dubbio ? `<b>Da confermare.</b> ${MOTIVI_ESITO[e.dubbio]}${e.dubbio === "ripetuto" ? " Letti: " + e.voci.map(x => `${x.variante ? x.variante + " " : ""}${x.esito || "?"}`).join(", ") + "." : ""}` : ""}</span>${e.dubbio && e.esito ? "<button type=\"button\" class=\"giusto\">È giusto</button>" : ""}<button type="button" class="togli">Togli</button>`;
            v.append(c);
            const conferma = () => { if (v.classList.contains("dubbio")) { v.classList.replace("dubbio", "confermato"); c.querySelector("span").textContent = "Confermato"; const g = c.querySelector(".giusto"); if (g) g.remove(); conta(); } };
            const g = c.querySelector(".giusto");
            if (g) g.addEventListener("click", conferma);
            c.querySelector(".togli").addEventListener("click", () => { v.remove(); conta(); });
            v.querySelectorAll("input").forEach(i => i.addEventListener("change", conferma));
            lista.append(v);
        });
        conta();
        box.hidden = false;
        $("annulla").addEventListener("click", chiudi);
        $("usa").addEventListener("click", () => {
            //Un germe diverso da quello già inserito diventa un ceppo in più
            const pieno = ceppi[attuale].germe && Object.keys(ceppi[attuale].esiti).length, stesso = ceppi.findIndex(c => c.germe === sg.value);
            if (stesso >= 0) attuale = stesso; else if (pieno) { ceppi.push(ceppoVuoto()); attuale = ceppi.length - 1; }
            document.querySelectorAll(".esito input").forEach(i => { i.checked = false; });
            $("esbl").checked = $("l-esbl").checked;
            lista.querySelectorAll("input:checked").forEach(i => { document.querySelector(`input[name="e-${i.name.slice(2)}"][value="${i.value}"]`).checked = true; });
            $("germe").value = sg.value;
            if ([...$("rari").querySelectorAll("input:checked")].length) $("rari").parentNode.open = true;
            $("incolla").value = "";
            const mancano = r.altri.filter(k => !ceppi.some(c => c.germe === k) && k !== sg.value);
            chiudi();
            aggiorna();
            if (mancano.length) stato(`Manca ancora ${mancano.map(k => GERMI[k][0]).join(", ")}: fotografa anche il suo antibiogramma.`);
            $("decisione").scrollIntoView({ block: "start" });
        });
        box.querySelector("h2").focus({ preventScroll: true });
        box.scrollIntoView({ block: "start" });
    }

    $("foto").addEventListener("change", async e => {
        const file = e.target.files[0];
        e.target.value = "";
        if (!file) return;
        chiudi();
        $("foto").disabled = true;
        stato("Preparo il lettore. La prima volta scarica circa 7 MB.");
        try { verifica(await leggiFotoAntibiogramma(file, p => stato(`Leggo la foto… ${Math.round(p * 100)}%`))); }
        catch (err) {
            console.error(err);
            stato(err && err.name === "EncodingError" ? "Non riesco ad aprire questa immagine. Prova con una foto JPG o PNG." : "La lettura della foto non è partita. Controlla la connessione, oppure compila a mano.", true);
        }
        $("foto").disabled = false;
    });
    $("leggi-testo").addEventListener("click", () => {
        const righe = $("incolla").value.split(/\r?\n/).filter(x => x.trim());
        if (!righe.length) return stato("Incolla prima il testo del referto.", true);
        verifica(leggiAntibiogramma(righe), righe);
    });
    aggiorna();
}

if (typeof module !== "undefined") module.exports = { FARMACI, GERMI, SEDI, PROCEDURE, TAGLIO, FONTI_ANTIBIOGRAMMA, consiglia, valutaFarmaco, naturale, leggiRiga, leggiAntibiogramma, unisciEsiti, tornaConMic, conEsbl, infettivologo };
