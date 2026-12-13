/* ============================================================
   LIOmetría — FÓRMULAS DE CÁLCULO DE LIO
   ------------------------------------------------------------
   Solo se calculan aquí fórmulas PUBLICADAS en la literatura
   (dominio público), implementadas tal como fueron publicadas:

     · SRK/T      — Retzlaff, Sanders, Kraff. JCRS 1990;16:333 (+ errata p.528)
     · Holladay 1 — Holladay et al. JCRS 1988;14:17
     · Hoffer Q   — Hoffer. JCRS 1993;19:700 (+ errata JCRS 2007;33:2)
     · Haigis     — Haigis. En: Shammas, Intraocular Lens Power Calculations, 2004
     · Haigis-L   — Haigis. JCRS 2008;34:1658
     · Shammas-PL — Shammas & Shammas. JCRS 2007;33:31
     · Masket     — Masket & Masket. JCRS 2006;32:430
     · Double-K   — Aramberri. JCRS 2003;29:2063 (aplicado a Holladay 1)

   Las fórmulas con derechos de autor / algoritmo propietario
   (Kane, Barrett, EVO, PEARL-DGS, Holladay 2, etc.) NO se
   calculan: la app redirige a su calculadora oficial
   (ver EXTERNAL_CALCS en config.js).

   Convención: cada fórmula expone power(d, Ref) = potencia de LIO
   (D) que deja la refracción espectacular Ref (D) en el ojo d.
   La refracción esperada para una potencia dada se obtiene
   invirtiendo exactamente esa misma fórmula (predRx).
   ============================================================ */

function getBio(eye) {
  const d = {
    AL: gn(eye+'_AL'), K1: gn(eye+'_K1'), K2: gn(eye+'_K2'),
    Kaxis: gn(eye+'_Kaxis'), ACD: gn(eye+'_ACD'), LT: gn(eye+'_LT'),
    CCT: gn(eye+'_CCT'), WTW: gn(eye+'_WTW'), A: gn(eye+'_A'),
    T: gn(eye+'_T') || 0,
    Sex: gv(eye+'_Sex') || 'M'
  };
  // Constantes Haigis específicas del LIO seleccionado (si coinciden con la Cte-A)
  const iol = typeof getSelectedIOL === 'function' ? getSelectedIOL() : null;
  if (iol && iol.haigis && d.A != null && Math.abs(iol.A - d.A) < 0.001) d.haigis = { ...iol.haigis };
  // Datos de cirugía refractiva previa (módulo Post-LASIK) y KR
  d.prevType = gv('prevType') || null;
  d.preRxSph = gn('preRxSph');
  d.preK1    = gn('preK1');
  d.preK2    = gn('preK2');
  return d;
}

function Km(d) { return (d.K1 && d.K2) ? (d.K1 + d.K2) / 2 : (d.K1 || null); }
function r4(v) { return Math.round(v * 4) / 4; }
function r2(v) { return v != null ? Math.round(v * 2) / 2 : null; }  // Redondeo a 0.5D (salto real de LIO esférico)
function _r(v) { return Math.round(v * 100) / 100; }

/* ============================================================
   SRK/T — Retzlaff 1990
   ============================================================ */
function srktPower(d, Ref) {
  const L = d.AL, K = Km(d), A = d.A;
  if (!L || !K || !A) return null;
  const na = 1.336, ncm1 = 0.333, V = 12;
  const r = 337.5 / K;
  const LCOR = L <= 24.2 ? L : -3.446 + 1.716 * L - 0.0237 * L * L;
  const Cw = -5.41 + 0.58412 * LCOR + 0.098 * K;
  const w = r * r - (Cw * Cw) / 4;
  if (w < 0) return null;
  const H = r - Math.sqrt(w);
  const ACDconst = 0.62467 * A - 68.747;
  const ACDest = H + ACDconst - 3.336;
  const LOPT = L + (0.65696 - 0.02029 * L);   // + grosor retiniano
  const num = 1000 * na * (na * r - ncm1 * LOPT - 0.001 * Ref * (V * (na * r - ncm1 * LOPT) + LOPT * r));
  const den = (LOPT - ACDest) * (na * r - ncm1 * ACDest - 0.001 * Ref * (V * (na * r - ncm1 * ACDest) + ACDest * r));
  return den > 0 ? num / den : null;
}

/* ============================================================
   HOLLADAY 1 — Holladay 1988
   opts.Kelp: K usada SOLO para predecir el ELP (Double-K, Aramberri 2003).
   ============================================================ */
function holladay1Power(d, Ref, opts) {
  const L = d.AL, K = Km(d), A = d.A;
  if (!L || !K || !A) return null;
  const Kelp = (opts && opts.Kelp) || K;
  const na = 1.336, ncm1 = 1 / 3, V = 12;
  const SF = 0.5663 * A - 65.60;
  const rElp = 337.5 / Kelp;
  const Rag = rElp < 7 ? 7 : rElp;
  const AG = Math.min(12.5 * L / 23.45, 13.5);
  const w = Rag * Rag - (AG * AG) / 4;
  if (w < 0) return null;
  const ACD = 0.56 + Rag - Math.sqrt(w);
  const ELP = ACD + SF;
  const r = 337.5 / K;              // radio para la vergencia (K medida)
  const ALm = L + 0.2;              // + grosor retiniano
  const num = 1000 * na * (na * r - ncm1 * ALm - 0.001 * Ref * (V * (na * r - ncm1 * ALm) + ALm * r));
  const den = (ALm - ELP) * (na * r - ncm1 * ELP - 0.001 * Ref * (V * (na * r - ncm1 * ELP) + ELP * r));
  return den > 0 ? num / den : null;
}

/* ============================================================
   HOFFER Q — Hoffer 1993 (con errata 2007)
   ============================================================ */
function hofferQPower(d, Ref) {
  const AL = d.AL, K = Km(d), A = d.A;
  if (!AL || !K || !A) return null;
  const deg = Math.PI / 180;
  const pACD = 0.58357 * A - 63.896;
  const ALc = Math.min(31, Math.max(18.5, AL));   // límites solo para el ACD
  const M = ALc <= 23 ? 1 : -1;
  const G = ALc <= 23 ? 28 : 23.5;
  const ACD = pACD + 0.3 * (ALc - 23.5) + Math.pow(Math.tan(K * deg), 2)
            + 0.1 * M * Math.pow(23.5 - ALc, 2) * Math.tan(0.1 * Math.pow(G - ALc, 2) * deg)
            - 0.99166;
  const R = Ref / (1 - 0.012 * Ref);              // Rx en plano corneal
  const d1 = AL - ACD - 0.05;
  const d2 = 1.336 / (K + R) - (ACD + 0.05) / 1000;
  if (d1 <= 0 || d2 <= 0) return null;
  return 1336 / d1 - 1.336 / d2;
}

/* ============================================================
   HAIGIS — Haigis 2004
   Requiere las constantes a0/a1/a2 propias del LIO (IOLCon/ULIB).
   No se estiman desde la Cte-A: la conversión genérica introduce
   errores de ~1 D, así que sin constantes la fórmula no se calcula.
   opts.radius: radio corneal (mm) a usar (Haigis-L).
   ============================================================ */
function haigisConsts(d) {
  const h = d.haigis;
  return (h && h.a0 != null && h.a1 != null && h.a2 != null) ? h : null;
}
function haigisPower(d, Ref, opts) {
  const AL = d.AL, K = Km(d), A = d.A, ACD = d.ACD;
  if (!AL || !K || !A || !ACD) return null;
  const hc = haigisConsts(d);
  if (!hc) return null;
  const { a0, a1, a2 } = hc;
  const n = 1.336, nC = 1.3315, dx = 0.012;
  const Rmm = (opts && opts.radius) || 337.5 / K;
  const dm = (a0 + a1 * ACD + a2 * AL) / 1000;
  const L = AL / 1000;
  const DC = (nC - 1) / (Rmm / 1000);
  const z = DC + Ref / (1 - Ref * dx);
  const d1 = L - dm, d2 = n / z - dm;
  if (d1 <= 0 || d2 <= 0) return null;
  return n / d1 - n / d2;
}

/* ============================================================
   POST-LASIK/PRK MIÓPICO — métodos publicados sin historia
   ============================================================ */
const MYOPIC_TYPES = new Set(['myopicLASIK', 'myopicPRK', 'SMILE']);

// Haigis-L: corrige el radio medido por IOLMaster (solo miópico)
function haigisLPower(d, Ref) {
  if (d.prevType && !MYOPIC_TYPES.has(d.prevType)) return null;
  const K = Km(d); if (!K) return null;
  const Rmeas = 337.5 / K;
  const Rcorr = 331.5 / (-5.1625 * Rmeas + 82.2603 - 0.35);
  return haigisPower(d, Ref, { radius: Rcorr });
}

// Shammas-PL (sin historia, solo miópico)
function shammasPLPower(d, Ref) {
  if (d.prevType && !MYOPIC_TYPES.has(d.prevType)) return null;
  const L = d.AL, K = Km(d), A = d.A;
  if (!L || !K || !A) return null;
  const Kc = 1.14 * K - 6.8;
  const C = 0.5835 * A - 64.40;
  const d1 = L - 0.1 * (L - 23) - (C + 0.05);
  const d2 = 1.0125 / (Kc + Ref) - (C + 0.05) / 1336;
  if (d1 <= 0 || d2 <= 0) return null;
  return 1336 / d1 - 1 / d2;
}

// Masket: ajuste = ΔMR × (−0.326) + 0.101 sobre la fórmula estándar con K post.
// ΔMR = cambio refractivo inducido por el láser (miópico < 0). Se toma la
// "Rx preop. esférica" ingresada como ΔMR (asume emetropía tras el láser).
// Fórmula base: SRK/T (AL ≥ 22 mm) o Hoffer Q (AL < 22 mm).
function masketPower(d, Ref) {
  if (d.preRxSph == null) return null;
  const base = d.AL < 22 ? hofferQPower(d, Ref) : srktPower(d, Ref);
  if (base == null) return null;
  return base + (d.preRxSph * -0.326 + 0.101);
}

// Double-K Holladay 1 para KR: ELP con K pre-quirúrgica (43.86 D si se desconoce)
const DOUBLEK_DEFAULT_KPRE = 43.86;
function doubleKPower(d, Ref) {
  const Kpre = (d.preK1 && d.preK2) ? (d.preK1 + d.preK2) / 2 : DOUBLEK_DEFAULT_KPRE;
  return holladay1Power(d, Ref, { Kelp: Kpre });
}

/* ============================================================
   REGISTRO DE FÓRMULAS CALCULADAS
   ============================================================ */
const FORMULA_CALC = {
  SRKT:        { fn: srktPower,      needs: [] ,     note: 'Retzlaff 1990 · AL/K' },
  HofferQ:     { fn: hofferQPower,   needs: [],      note: 'Hoffer 1993 · AL/K' },
  Holladay1:   { fn: holladay1Power, needs: [],      note: 'Holladay 1988 · AL/K' },
  Haigis:      { fn: haigisPower,    needs: ['ACD','haigis'], note: 'Haigis · AL/K/ACD + constantes a0/a1/a2 del LIO' },
  // Post-LASIK/PRK
  HaigisL:     { fn: haigisLPower,   needs: ['ACD','haigis'], note: 'Haigis-L 2008 · solo miópico, sin historia' },
  Shammas:     { fn: shammasPLPower, needs: [],      note: 'Shammas-PL 2007 · solo miópico, sin historia' },
  Masket:      { fn: masketPower,    needs: ['preRxSph'], note: 'Masket 2006 · requiere Rx tratada' },
  // Queratocono: fórmulas estándar con K medida (sin ajustes empíricos)
  SRKT_KC:     { fn: srktPower,      needs: [],      note: 'SRK/T con K medida' },
  HofferQ_KC:  { fn: hofferQPower,   needs: [],      note: 'Hoffer Q con K medida' },
  Holladay1_KC:{ fn: holladay1Power, needs: [],      note: 'Holladay 1 con K medida' },
  Haigis_KC:   { fn: haigisPower,    needs: ['ACD','haigis'], note: 'Haigis con K medida' },
  // KR
  DoubleK:     { fn: doubleKPower,   needs: [],      note: 'Holladay 1 Double-K (Aramberri 2003)' },
};

function isCalcFormula(key) { return !!FORMULA_CALC[key]; }
function isExternalFormula(key) { return typeof EXTERNAL_CALCS !== 'undefined' && !!EXTERNAL_CALCS[key]; }

/** Potencia de LIO (D, sin redondear a pasos) para el objetivo d.T. null si no aplica. */
function calcFormula(key, d) {
  const f = FORMULA_CALC[key];
  if (!f || !d || !d.AL || !Km(d) || !d.A) return null;
  if (f.needs.some(n => d[n] == null || d[n] === '')) return null;
  const P = f.fn(d, d.T || 0);
  if (P == null || !isFinite(P) || P < -10 || P > 60) return null;
  return _r(P);
}

/** Refracción espectacular esperada al implantar P (inversión exacta de la fórmula). */
function predRx(key, d, P) {
  const f = FORMULA_CALC[key];
  if (!f || P == null) return null;
  const g = R => f.fn(d, R);           // potencia decrece al aumentar Ref
  let lo = -20, hi = 20;
  const plo = g(lo), phi = g(hi);
  if (plo == null || phi == null || P > plo || P < phi) return null;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2, pm = g(mid);
    if (pm == null) return null;
    if (pm > P) lo = mid; else hi = mid;
  }
  return Math.round(((lo + hi) / 2) * 1000) / 1000;
}

// Envoltorios de compatibilidad
function calcSRKT(d)      { return calcFormula('SRKT', d); }
function calcHofferQ(d)   { return calcFormula('HofferQ', d); }
function calcHolladay1(d) { return calcFormula('Holladay1', d); }
function calcHaigis(d)    { return calcFormula('Haigis', d); }

/** Primera fórmula calculable disponible (para disponibilidad de LIO). */
function bestCalcPower(keys, d) {
  for (const k of keys) { const v = calcFormula(k, d); if (v != null) return v; }
  return null;
}

/* ============================================================
   TÓRICO — cálculo vectorial (doble ángulo), sin fórmulas propietarias
   1. Astigmatismo corneal: "cilindro corneal total" si se ingresó
      (p.ej. Pentacam); si no, K2−K1 @ eje K2 + ACP (contra la regla).
   2. SIA: aplana el meridiano de la incisión (curvo a 90° de ella).
   3. Cilindro en plano LIO: diferencia exacta Holladay 1 entre los
      meridianos plano y curvo del astigmatismo neto.
   ============================================================ */
function _vec(mag, axisSteep) { const t = 2 * axisSteep * Math.PI / 180; return [mag * Math.cos(t), mag * Math.sin(t)]; }
function _fromVec([x, y]) {
  const mag = Math.hypot(x, y);
  let ax = Math.atan2(y, x) * 90 / Math.PI;
  if (ax <= 0) ax += 180;
  return { mag, axis: Math.round(ax) || 180 };
}

function calcToric(d) {
  const totCyl  = gn('toricCyl');
  const totAxis = gn('toricCylAxis');
  const useTotal = totCyl != null && totAxis != null;
  const ACP = useTotal ? 0 : (gn('toricACP') ?? 0.30);
  const SIA = gn('SIA_mag') ?? 0.25;
  const SIAaxis = gn('SIA_axis') ?? 180;

  const antCyl = useTotal ? totCyl : (d.K2 && d.K1 ? d.K2 - d.K1 : 0);
  const antAxis = useTotal ? totAxis : (d.Kaxis || 90);

  const v = [0, 0];
  [_vec(antCyl, antAxis), _vec(ACP, 180), _vec(SIA, (SIAaxis + 90) % 180)]
    .forEach(([x, y]) => { v[0] += x; v[1] += y; });
  const net = _fromVec(v);

  const Kmean = Km(d);
  const spherePow = calcFormula('Holladay1', d);
  let toricPow = 0;
  if (Kmean && net.mag > 0) {
    // ELP fijo (predicho con la K media); solo cambia la potencia corneal por meridiano
    const flat  = holladay1Power({ ...d, K1: Kmean - net.mag / 2, K2: Kmean - net.mag / 2 }, d.T || 0, { Kelp: Kmean });
    const steep = holladay1Power({ ...d, K1: Kmean + net.mag / 2, K2: Kmean + net.mag / 2 }, d.T || 0, { Kelp: Kmean });
    if (flat != null && steep != null) toricPow = _r(flat - steep);
  }
  return {
    netCyl: _r(net.mag), toricPow, spherePow,
    suggestedAxis: net.axis, cylAxis: antAxis,
    acpApplied: ACP, siaApplied: SIA, usedTotal: useTotal
  };
}
