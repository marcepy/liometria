// Tests de las fórmulas publicadas de LIOmetría.
// Ejecutar con:  node --test tests/
// Sin dependencias: carga js/config.js y js/formulas.js en un contexto aislado.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

function loadApp(dom = {}) {
  const ctx = { console, Math, isFinite, window: {} };
  vm.createContext(ctx);
  const root = path.join(__dirname, '..');
  const src = `
    const supabase = { createClient: () => ({}) };
    function gv(id) { return (${JSON.stringify(dom)})[id] ?? ''; }
    function gn(id) { const v = (${JSON.stringify(dom)})[id]; return v == null ? null : v; }
    ${fs.readFileSync(path.join(root, 'js/config.js'), 'utf8')}
    ${fs.readFileSync(path.join(root, 'js/formulas.js'), 'utf8')}
    this.api = { calcFormula, predRx, calcToric, srktPower, holladay1Power, hofferQPower,
                 haigisPower, FORMULA_CALC, FORMULA_SETS, EXTERNAL_CALCS, isExternalFormula, isCalcFormula };
  `;
  vm.runInContext(src, ctx);
  return ctx.api;
}

// SRK/T reescrita aquí de forma independiente, a partir del paper
// (Retzlaff, Sanders, Kraff. JCRS 1990;16:333; errata p.528).
function srktReference(L, K, A, R = 0) {
  const na = 1.336, nc = 0.333, V = 12, r = 337.5 / K;
  const LC = L <= 24.2 ? L : -3.446 + 1.716 * L - 0.0237 * L * L;
  const Cw = -5.41 + 0.58412 * LC + 0.098 * K;
  const H = r - Math.sqrt(r * r - Cw * Cw / 4);
  const ACDe = H + (0.62467 * A - 68.747) - 3.336;
  const LOPT = L + 0.65696 - 0.02029 * L;
  return (1000 * na * (na * r - nc * LOPT - 0.001 * R * (V * (na * r - nc * LOPT) + LOPT * r))) /
         ((LOPT - ACDe) * (na * r - nc * ACDe - 0.001 * R * (V * (na * r - nc * ACDe) + ACDe * r)));
}

const EYES = [
  { AL: 21.0, K: 45.0, ACD: 2.8 },
  { AL: 23.5, K: 43.5, ACD: 3.2 },
  { AL: 25.0, K: 43.0, ACD: 3.4 },
  { AL: 27.0, K: 42.0, ACD: 3.6 },
  { AL: 30.0, K: 41.0, ACD: 3.8 },
];
const eye = (e, extra = {}) => ({ AL: e.AL, K1: e.K, K2: e.K, ACD: e.ACD, A: 118.9, T: 0, ...extra });

test('SRK/T coincide con la fórmula publicada (±0.01 D)', () => {
  const { calcFormula } = loadApp();
  for (const e of EYES) {
    for (const T of [0, -0.5, -1.0]) {
      const got = calcFormula('SRKT', eye(e, { T }));
      const ref = srktReference(e.AL, e.K, 118.9, T);
      assert.ok(Math.abs(got - ref) < 0.01, `AL ${e.AL} T ${T}: ${got} vs ${ref}`);
    }
  }
});

test('SRK/T, Hoffer Q y Holladay 1 concuerdan en ojo promedio (±0.5 D)', () => {
  const { calcFormula } = loadApp();
  const d = eye({ AL: 23.5, K: 43.5, ACD: 3.2 });
  const s = calcFormula('SRKT', d), h = calcFormula('HofferQ', d), o = calcFormula('Holladay1', d);
  assert.ok(s > 20.5 && s < 22, `SRK/T plausible: ${s}`);
  assert.ok(Math.abs(s - h) < 0.5 && Math.abs(s - o) < 0.5, `${s} ${h} ${o}`);
});

test('Objetivo miópico pide más potencia; ojo más largo pide menos', () => {
  const { calcFormula } = loadApp();
  for (const k of ['SRKT', 'HofferQ', 'Holladay1']) {
    const d = eye(EYES[1]);
    assert.ok(calcFormula(k, { ...d, T: -1 }) > calcFormula(k, d), k);
    assert.ok(calcFormula(k, eye(EYES[3])) < calcFormula(k, d), k);
  }
});

test('predRx invierte exactamente cada fórmula', () => {
  const { calcFormula, predRx } = loadApp();
  const h = { a0: -0.769, a1: 0.234, a2: 0.217 };
  for (const k of ['SRKT', 'HofferQ', 'Holladay1', 'Haigis', 'DoubleK']) {
    for (const T of [0, -0.75]) {
      const d = eye(EYES[1], { T, haigis: h });
      const P = calcFormula(k, d);
      assert.ok(Math.abs(predRx(k, d, P) - T) < 0.01, `${k} T=${T}`);
      assert.ok(predRx(k, d, P + 0.5) < T, `${k}: +0.5 D de LIO debe miopizar`);
    }
  }
});

test('Haigis no se calcula sin constantes a0/a1/a2 del LIO', () => {
  const { calcFormula } = loadApp();
  assert.strictEqual(calcFormula('Haigis', eye(EYES[1])), null);
  assert.ok(calcFormula('Haigis', eye(EYES[1], { haigis: { a0: -0.769, a1: 0.234, a2: 0.217 } })) > 0);
});

test('Haigis-L y Shammas-PL solo para láser miópico; Masket requiere la Rx tratada', () => {
  const { calcFormula } = loadApp();
  const h = { a0: -0.769, a1: 0.234, a2: 0.217 };
  const myo = eye({ AL: 25.5, K: 39.5, ACD: 3.4 }, { haigis: h, prevType: 'myopicLASIK', preRxSph: -5 });
  const hyp = { ...myo, prevType: 'hyperopicLASIK' };
  assert.ok(calcFormula('HaigisL', myo) > calcFormula('Haigis', myo), 'Haigis-L corrige hacia más potencia');
  assert.ok(calcFormula('Shammas', myo) > 0);
  assert.strictEqual(calcFormula('HaigisL', hyp), null);
  assert.strictEqual(calcFormula('Shammas', hyp), null);
  assert.ok(calcFormula('Masket', myo) > calcFormula('SRKT', myo), 'Masket suma potencia tras láser miópico');
  assert.strictEqual(calcFormula('Masket', { ...myo, preRxSph: null }), null);
});

test('Double-K usa la K pre-quirúrgica solo para el ELP', () => {
  const { calcFormula } = loadApp();
  const d = eye({ AL: 24, K: 38, ACD: 3.3 });
  const single = calcFormula('Holladay1', d), dk = calcFormula('DoubleK', d);
  assert.ok(dk > single, `K plana post-KR subestima el ELP sin Double-K: ${dk} vs ${single}`);
  assert.strictEqual(calcFormula('DoubleK', { ...d, K1: 43.86, K2: 43.86 }), calcFormula('Holladay1', { ...d, K1: 43.86, K2: 43.86 }));
});

test('Toda fórmula de los módulos es calculada o externa con URL oficial https', () => {
  const api = loadApp();
  for (const set of api.FORMULA_SETS) for (const k of set) {
    if (k === 'Toric_Vector') continue;
    assert.ok(api.isCalcFormula(k) !== api.isExternalFormula(k), k);
    if (api.isExternalFormula(k)) assert.match(api.EXTERNAL_CALCS[k].url, /^https:\/\//);
  }
  for (const k of ['Kane', 'Barrett', 'EVO', 'PearlDGS', 'Holladay2', 'Barrett_Toric', 'Kane_KC', 'BarrettTrueK']) {
    assert.ok(api.isExternalFormula(k) && !api.isCalcFormula(k), `${k} debe redirigir`);
  }
});

test('Tórico: eje en meridiano curvo neto y cilindro en plano LIO > corneal', () => {
  const api = loadApp({ toricACP: 0, SIA_mag: 0 });
  const d = { AL: 23.5, K1: 43, K2: 45, Kaxis: 90, A: 118.9, T: 0 };
  const tr = api.calcToric(d);
  assert.strictEqual(tr.suggestedAxis, 90);
  assert.ok(Math.abs(tr.netCyl - 2) < 0.01);
  assert.ok(tr.toricPow > 2.6 && tr.toricPow < 3.2, `cil LIO ${tr.toricPow}`);
  // ACP contra la regla reduce el astigmatismo con la regla
  const tr2 = loadApp({ toricACP: 0.3, SIA_mag: 0 }).calcToric(d);
  assert.ok(Math.abs(tr2.netCyl - 1.7) < 0.01, `${tr2.netCyl}`);
});
