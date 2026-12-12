/* ============================================================
   SUPABASE
   Las credenciales se cargan desde js/env.js (gitignored).
   Para configurar: copiá js/env.example.js → js/env.js
   ============================================================ */
if (!window.ENV || !window.ENV.SUPABASE_URL) {
  console.error('[LIOmetría] Falta js/env.js — copiá js/env.example.js → js/env.js y completá tus credenciales de Supabase.');
}
const SUPA_URL = window.ENV?.SUPABASE_URL || '';
const SUPA_KEY = window.ENV?.SUPABASE_KEY || '';
const supa = supabase.createClient(SUPA_URL, SUPA_KEY);

/* ============================================================
   STATE
   ============================================================ */
let user = null, curMod = 0, curEye = 'OD', activeF = new Set();
// IA module removed

/* ============================================================
   MÓDULOS Y FÓRMULAS
   ============================================================ */
const MODS = [
  { label:'Estándar', desc:'Ojos sin cirugía corneal previa. Se calculan las fórmulas publicadas SRK/T, Hoffer Q, Holladay 1 y Haigis. Kane, Barrett Universal II, EVO 2.0, PEARL-DGS y Holladay 2 tienen algoritmo propietario: se abren en su calculadora oficial.' },
  { label:'Tórico', desc:'Cálculo vectorial (doble ángulo) del astigmatismo corneal neto con SIA y astigmatismo posterior, y cilindro en plano LIO por vergencia exacta (Holladay 1). Para la indicación final se recomiendan las calculadoras tóricas oficiales (Barrett, Kane, EVO).' },
  { label:'Post-LASIK/PRK', desc:'Métodos publicados para LASIK/PRK miópico: Haigis-L, Shammas-PL y Masket. Barrett True-K y la calculadora ASCRS se abren en su web oficial. Objetivo recomendado: -0.25 a -0.50 D.' },
  { label:'Queratocono', desc:'Fórmulas publicadas con la K medida, sin ajustes empíricos. Kane KC y Barrett True-K KC se abren en su calculadora oficial. Objetivo levemente miópico recomendado.' },
  { label:'KR', desc:'Post-queratotomía radiada: Double-K Holladay 1 (Aramberri 2003). Barrett True-K y la calculadora ASCRS se abren en su web oficial. Objetivo miópico (-0.75 a -1.0 D) recomendado.' }
];

// Orden: primero las fórmulas que LIOmetría calcula, luego las externas.
const FORMULA_SETS = [
  ['SRKT','HofferQ','Holladay1','Haigis','Kane','Barrett','EVO','PearlDGS','Holladay2'],
  ['Toric_Vector','Barrett_Toric','Kane_Toric','EVO_Toric'],
  ['HaigisL','Shammas','Masket','BarrettTrueK','ASCRS_PostRef'],
  ['SRKT_KC','HofferQ_KC','Holladay1_KC','Haigis_KC','Kane_KC','BarrettTrueK_KC'],
  ['DoubleK','BarrettTrueK_RK','ASCRS_KR']
];

const FL = {
  SRKT:'SRK/T', HofferQ:'Hoffer Q', Holladay1:'Holladay 1', Haigis:'Haigis',
  Kane:'Kane', Barrett:'Barrett Universal II', EVO:'EVO 2.0', PearlDGS:'PEARL-DGS', Holladay2:'Holladay 2',
  Toric_Vector:'Vectorial (Holladay 1)', Barrett_Toric:'Barrett Toric', Kane_Toric:'Kane Toric', EVO_Toric:'EVO Toric',
  HaigisL:'Haigis-L', Shammas:'Shammas-PL', Masket:'Masket', BarrettTrueK:'Barrett True-K', ASCRS_PostRef:'ASCRS post-refractiva',
  SRKT_KC:'SRK/T (KC)', HofferQ_KC:'Hoffer Q (KC)', Holladay1_KC:'Holladay 1 (KC)', Haigis_KC:'Haigis (KC)',
  Kane_KC:'Kane KC', BarrettTrueK_KC:'Barrett True-K KC',
  DoubleK:'Double-K Holladay 1', BarrettTrueK_RK:'Barrett True-K (KR)', ASCRS_KR:'ASCRS post-KR'
};

/* ============================================================
   CALCULADORAS OFICIALES — fórmulas con derechos de autor
   LIOmetría no reproduce estos algoritmos: abre la web oficial.
   ============================================================ */
const _URL_KANE    = 'https://www.iolformula.com';
const _URL_BARRETT = 'https://calc.apacrs.org/barrett_universal2105/';
const _URL_TRUEK   = 'https://calc.apacrs.org/Barrett_True_K_Universal_2105/';
const _URL_BTORIC  = 'https://calc.apacrs.org/toric_calculator20/Toric%20Calculator.aspx';
const _URL_EVO     = 'https://www.evoiolcalculator.com';
const _URL_PEARL   = 'https://iolsolver.com';
const _URL_HIC     = 'https://www.hicsoap.com';
const _URL_ASCRS   = 'https://iolcalc.ascrs.org';

const EXTERNAL_CALCS = {
  Kane:            { url:_URL_KANE,    site:'iolformula.com',      owner:'Dr. Jack X. Kane' },
  Barrett:         { url:_URL_BARRETT, site:'APACRS',              owner:'Dr. Graham Barrett / APACRS' },
  EVO:             { url:_URL_EVO,     site:'evoiolcalculator.com', owner:'Dr. Tun Kuan Yeo' },
  PearlDGS:        { url:_URL_PEARL,   site:'IOL Solver',          owner:'Debellemanière, Gatinel, Saad' },
  Holladay2:       { url:_URL_HIC,     site:'Holladay IOL Consultant', owner:'Dr. Jack T. Holladay' },
  Barrett_Toric:   { url:_URL_BTORIC,  site:'APACRS',              owner:'Dr. Graham Barrett / APACRS' },
  Kane_Toric:      { url:_URL_KANE,    site:'iolformula.com',      owner:'Dr. Jack X. Kane' },
  EVO_Toric:       { url:_URL_EVO,     site:'evoiolcalculator.com', owner:'Dr. Tun Kuan Yeo' },
  BarrettTrueK:    { url:_URL_TRUEK,   site:'APACRS',              owner:'Dr. Graham Barrett / APACRS' },
  ASCRS_PostRef:   { url:_URL_ASCRS,   site:'ASCRS',               owner:'ASCRS' },
  Kane_KC:         { url:_URL_KANE,    site:'iolformula.com',      owner:'Dr. Jack X. Kane' },
  BarrettTrueK_KC: { url:_URL_TRUEK,   site:'APACRS',              owner:'Dr. Graham Barrett / APACRS' },
  BarrettTrueK_RK: { url:_URL_TRUEK,   site:'APACRS',              owner:'Dr. Graham Barrett / APACRS' },
  ASCRS_KR:        { url:_URL_ASCRS,   site:'ASCRS',               owner:'ASCRS' },
};

/** Botón/enlace a la calculadora oficial de una fórmula externa. */
function externalLinkHTML(key, compact) {
  const e = EXTERNAL_CALCS[key];
  if (!e) return '';
  return `<a href="${e.url}" target="_blank" rel="noopener noreferrer" class="ext-link"
    style="display:inline-flex;align-items:center;gap:4px;font-size:11px;font-weight:600;color:var(--blue);text-decoration:none;"
    title="Algoritmo propietario de ${e.owner}. Se abre en su calculadora oficial.">
    <i class="ti ti-external-link" style="font-size:12px"></i>${compact ? e.site : 'Calcular en ' + e.site}</a>`;
}

const MOD_NOTES = [
  (AL) => AL < 22 ? 'Ojo corto — Hoffer Q tiene la mejor evidencia entre las fórmulas publicadas. Comparar con Kane/Barrett oficiales.'
        : AL > 26 ? 'Ojo largo (AL>26 mm) — las fórmulas de 3ª generación tienden a dejar hipermetropía. Verificar obligatoriamente con Kane o Barrett en su web oficial.'
        : 'AL normal — las fórmulas publicadas concuerdan en este rango. Para mayor precisión comparar con Kane, Barrett o EVO oficiales.',
  () => 'Verificar el eje de implantación con marcador intraoperatorio o imagen de segmento anterior. Confirmar con una calculadora tórica oficial.',
  () => 'La K clínica sobreestima la potencia corneal tras láser miópico. Comparar varios métodos (calculadora ASCRS). Objetivo: -0.25 a -0.50 D.',
  () => 'En queratocono apuntar a miopía leve (-0.5 a -1.0 D) y comunicar al paciente la mayor incertidumbre refractiva.',
  () => 'KR: hipermetropización progresiva esperada. Objetivo -0.75 a -1.0 D. Una variación diurna > 1.5 D indica inestabilidad significativa.'
];

const MOD_BADGES = ['b-ai','b-toric','b-post','b-kc','b-rk'];
const MOD_NAMES = ['Estándar','Tórico','Post-LASIK/PRK','Queratocono','KR'];
