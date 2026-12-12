function buildBioTable(d, eye) {
  const K = Km(d).toFixed(2);
  const astig = d.K2 && d.K1 ? Math.abs(d.K2 - d.K1).toFixed(2) : '—';
  // Kaxis = eje de K2 (meridiano más curvo). K1 está perpendicular = (Kaxis + 90) % 180
  const axisK2 = d.Kaxis || null;
  const axisK1 = axisK2 ? ((axisK2 + 90 - 1) % 180) + 1 : null;
  const k1str = `${d.K1||'—'} D${axisK1 ? ' @ '+axisK1+'°' : ''}`;
  const k2str = `${d.K2||'—'} D${axisK2 ? ' @ '+axisK2+'°' : ''}`;
  return `
    <table class="prt-bio">
      <tr>
        <td class="bh">AL</td><td class="bv">${d.AL||'—'} mm</td>
        <td class="bh">K1 (plana)</td><td class="bv">${k1str}</td>
        <td class="bh">ACD</td><td class="bv">${d.ACD||'—'} mm</td>
      </tr>
      <tr>
        <td class="bh">LT</td><td class="bv">${d.LT||'—'} mm</td>
        <td class="bh">K2 (curva)</td><td class="bv">${k2str}</td>
        <td class="bh">CCT</td><td class="bv">${d.CCT||'—'} µm</td>
      </tr>
      <tr>
        <td class="bh">WTW</td><td class="bv">${d.WTW||'—'} mm</td>
        <td class="bh">Avg. K</td><td class="bv">${K} D</td>
        <td class="bh">Cte-A</td><td class="bv">${d.A||'—'}</td>
      </tr>
      <tr>
        <td class="bh">Astigm.</td><td class="bv">${astig} D</td>
        <td class="bh">Sexo</td><td class="bv">${d.Sex==='F'?'Femenino':'Masculino'}</td>
        <td class="bh">Objetivo</td><td class="bv">${(d.T||0)>=0?'+':''}${(d.T||0).toFixed(2)} D</td>
      </tr>
    </table>`;
}

/* ============================================================
   BASE DE DATOS DE LIOs
   Constantes A: fuente ULIB / datos de fabricante (2024)
   Saltos: esférico 0.5D | cilíndrico tórico 0.25D
   ============================================================ */
const IOL_DB = {
  "Alcon": {
    "AcrySof IQ SN60WF": { tipo:"Monofocal asférica",material:"Acrílico hidrofóbico",A:119.0,acd:5.73,rango:[6,30],paso:0.5,torico:false,notas:"Referencia mundial monofocal" },
    "AcrySof SA60AT": { tipo:"Monofocal asférica 1 pieza",material:"Acrílico hidrofóbico",A:118.7,acd:5.67,sf:1.50,pACD:5.47,rango:[6,30],paso:0.5,torico:false,notas:"1 pieza · A=118.7 ULIB · Muy usado en Paraguay" },
    "AcrySof MA60AC": { tipo:"Monofocal 3 piezas",material:"Acrílico hidrofóbico",A:118.4,acd:5.62,sf:1.22,pACD:5.19,rango:[6,30],paso:0.5,torico:false,notas:"3 piezas · A=118.4 ULIB · Clásico multipieza" },
    "AcrySof IQ Toric SN6AT": { tipo:"Tórico",material:"Acrílico hidrofóbico",A:119.0,acd:5.73,rango:[6,30],paso:0.5,torico:true,paso_cyl:0.25,cyl_lio:[1.00,1.50,2.25,3.00,3.75,4.50,5.25,6.00],notas:"T2(1.5D)→T9(6.0D) en plano LIO" },
    "AcrySof IQ PanOptix TFNT00": { tipo:"Trifocal",material:"Acrílico hidrofóbico",A:119.0,acd:5.73,rango:[6,30],paso:0.5,torico:false,notas:"+2.17D / +3.25D adds" },
    "AcrySof IQ PanOptix Toric TFNT": { tipo:"Trifocal tórico",material:"Acrílico hidrofóbico",A:119.0,acd:5.73,rango:[6,30],paso:0.5,torico:true,paso_cyl:0.25,cyl_lio:[1.00,1.50,2.25,3.00,3.75,4.50,5.25,6.00],notas:"Trifocal tórico" },
    "Clareon Monofocal CNA0T0": { tipo:"Monofocal asférica",material:"Acrílico hidrofóbico",A:119.1,acd:5.74,rango:[6,30],paso:0.5,torico:false,notas:"Nueva plataforma Clareon (2020)" },
    "Clareon Toric": { tipo:"Tórico",material:"Acrílico hidrofóbico",A:119.1,acd:5.74,rango:[6,30],paso:0.5,torico:true,paso_cyl:0.25,cyl_lio:[1.00,1.50,2.25,3.00,3.75,4.50,5.25,6.00],notas:"Plataforma Clareon tórico" }
  },
  "Johnson & Johnson": {
    "Tecnis 1-Piece ZCB00": { tipo:"Monofocal asférica",material:"Acrílico hidrofóbico",A:119.3,acd:5.77,rango:[5,34],paso:0.5,torico:false,notas:"Alto rango — excelente para ojos largos" },
    "Tecnis Toric 1-Piece ZCT": { tipo:"Tórico",material:"Acrílico hidrofóbico",A:119.3,acd:5.77,rango:[5,34],paso:0.5,torico:true,paso_cyl:0.25,cyl_lio:[1.00,1.50,2.25,3.00,3.75,4.50,5.25,6.00],notas:"ZCT150→ZCT600" },
    "Tecnis Symfony ZXR00": { tipo:"EDOF",material:"Acrílico hidrofóbico",A:119.3,acd:5.77,rango:[5,34],paso:0.5,torico:false,notas:"Extended Depth of Focus" },
    "Tecnis Multifocal ZMB00": { tipo:"Multifocal bifocal",material:"Acrílico hidrofóbico",A:119.3,acd:5.77,rango:[5,34],paso:0.5,torico:false,notas:"+4.00D add difractivo" },
    "Sensar 1 AAB00": { tipo:"Monofocal 1 pieza",material:"Acrílico hidrofóbico",A:118.97,acd:5.56,haigis:{a0:-0.423,a1:0.397,a2:0.180},sf:1.78,pACD:5.56,rango:[5,30],paso:0.5,torico:false,notas:"A=118.97 ULIB · Haigis personalizado: a0=-0.423 a1=0.397 a2=0.180" },
    "Sensar AR40e": { tipo:"Monofocal 3 piezas OptiEdge",material:"Acrílico hidrofóbico",A:118.4,acd:5.41,haigis:{a0:-2.420,a1:0.157,a2:0.288},sf:1.63,pACD:5.41,rango:[5,30],paso:0.5,torico:false,notas:"3 piezas · A=118.4 ULIB · Haigis: a0=-2.420 a1=0.157 a2=0.288" }
  },
  "Carl Zeiss": {
    "CT LUCIA 621P": { tipo:"Monofocal asférica",material:"Acrílico hidrofóbico",A:119.0,acd:5.72,rango:[0,32],paso:0.5,torico:false,notas:"Haigis a0=1.31 a1=0.40 a2=0.10" },
    "CT LUCIA 611P": { tipo:"Monofocal esférica",material:"Acrílico hidrofóbico",A:118.8,acd:5.68,rango:[0,32],paso:0.5,torico:false,notas:"Versión esférica CT LUCIA" },
    "CT ASPHINA 409MP": { tipo:"Monofocal asférica",material:"Acrílico hidrofílico",A:118.6,acd:5.64,rango:[0,32],paso:0.5,torico:false,notas:"Hidrofílico con superficie hidrofóbica" },
    "AT TORBI 709MP": { tipo:"Tórico",material:"Acrílico hidrofílico",A:118.6,acd:5.64,rango:[0,32],paso:0.5,torico:true,paso_cyl:0.25,cyl_lio:[1.00,1.50,2.00,2.50,3.00,3.50,4.00,4.50,5.00,5.50,6.00],notas:"Amplio rango cilíndrico" },
    "AT LISA tri 839MP": { tipo:"Trifocal",material:"Acrílico hidrofílico",A:118.6,acd:5.64,rango:[0,32],paso:0.5,torico:false,notas:"+3.33D / +1.66D adds" }
  },
  "Bausch + Lomb": {
    "enVista MX60": { tipo:"Monofocal asférica",material:"Acrílico hidrofóbico",A:119.1,acd:5.74,rango:[6,30],paso:0.5,torico:false,notas:"Baja aberración cromática" },
    "Akreos AO MI60": { tipo:"Monofocal asférica",material:"Acrílico hidrofílico",A:118.0,acd:5.44,rango:[0,35],paso:0.5,torico:false,notas:"4 hápticos, alta estabilidad" },
    "SofPort AO LI61AO": { tipo:"Monofocal asférica",material:"Silicona",A:119.7,acd:5.90,rango:[10,30],paso:0.5,torico:false,notas:"Silicona asférica" }
  },
  "Hoya": {
    "Vivinex XY1": { tipo:"Monofocal asférica",material:"Acrílico hidrofóbico",A:119.2,acd:5.76,rango:[0,35],paso:0.5,torico:false,notas:"Alta resistencia al glistening" },
    "Vivinex Toric XY1A": { tipo:"Tórico",material:"Acrílico hidrofóbico",A:119.2,acd:5.76,rango:[0,35],paso:0.5,torico:true,paso_cyl:0.25,cyl_lio:[1.00,1.50,2.25,3.00,3.75,4.50,5.25,6.00],notas:"Plataforma tórica Hoya" }
  },
  "Rayner": {
    "RayOne EMV": { tipo:"Monofocal asférica",material:"Acrílico hidrofóbico",A:119.1,acd:5.74,rango:[0,35],paso:0.5,torico:false,notas:"Enhanced Monofocal Vision" },
    "RayOne Toric": { tipo:"Tórico",material:"Acrílico hidrofóbico",A:119.1,acd:5.74,rango:[0,35],paso:0.5,torico:true,paso_cyl:0.25,cyl_lio:[1.00,1.50,2.25,3.00,3.75,4.50,5.25,6.00],notas:"Plataforma tórica Rayner" }
  }
};

// Inicializar selector de fabricantes

function printReport(mode, cfg) {
  // mode: 'formulas' (by formula, IOLMaster style) or 'lenses' (by IOL comparison)
  if (!window._lastCalc) { notify('Primero realizá un cálculo de LIO.', 'error'); return; }
  mode = mode || 'formulas';
  // Merge config: passed cfg → saved user pref → default
  const savedCfg = user?.report_config || {};
  cfg = cfg || { ...PRINT_CFG_DEFAULT, ...savedCfg };

  // Apply config to report generation
  const cfgFormulas  = new Set(cfg.formulas || PRINT_CFG_DEFAULT.formulas);
  const cfgRange     = cfg.range     ?? 1.5;
  const cfgBrand     = cfg.lenteBrand || '';
  const cfgModel     = cfg.lenteModel || '';
  const cfgSecBio    = cfg.secBio    ?? true;
  const cfgSecSpec   = cfg.secSpec   ?? false;
  const cfgSecObs    = cfg.secObs    ?? true;
  const cfgSecIOLBlock = cfg.secIOLBlock ?? true;
  const cfgSecFormulas = cfg.secFormulas ?? true;
  const cfgSecCompare  = cfg.secCompare  ?? false;
  const cfgOIFirst   = cfg.eyeOrder === 'OI_first';

  const calc = window._lastCalc;
  const mod  = calc.mod;
  const modNames = ['Estándar','Tórico','Post-LASIK/PRK','Queratocono','KR'];
  const now  = new Date();
  const dateStr = now.toLocaleDateString('es-PY',{day:'2-digit',month:'2-digit',year:'numeric'});
  const timeStr = now.toLocaleTimeString('es-PY',{hour:'2-digit',minute:'2-digit'});
  const dob  = calc.patDOB ? new Date(calc.patDOB+' ').toLocaleDateString('es-PY') : '---';
  // hasF: fórmula activa en el reporte = intersección entre lo calculado y la config del médico
  const calcSel = calc.selectedFormulas ? new Set(calc.selectedFormulas) : null;
  // Las fórmulas del módulo estándar se filtran también por la config del reporte.
  const hasF = k => (!calcSel || calcSel.has(k)) && (FORMULA_SETS[0].includes(k) ? cfgFormulas.has(k) : true);
  // Fórmulas calculadas por LIOmetría y calculadoras externas de este cálculo
  const modKeys  = FORMULA_SETS[mod] || [];
  const calcKeys = modKeys.filter(k => isCalcFormula(k) && hasF(k));
  const extKeys  = modKeys.filter(k => isExternalFormula(k) && (!calcSel || calcSel.has(k)));
  const inst = user?.institucion || '';
  const medico = `Dr. ${user?.nombre||''} ${user?.apellido||''} · ${user?.matricula||''}`;

  // ── helpers ──────────────────────────────────────────────
  function fmt(v, dec=2, sign=false) {
    if (v == null || isNaN(v)) return '---';
    const s = Math.abs(v).toFixed(dec);
    if (sign) return (v >= 0 ? '+' : '-') + s;
    return (v < 0 ? '-' : '') + s;
  }
  function r2v(v) { return v != null ? Math.round(v*2)/2 : null; }
  function emmeStr(v) { return v != null ? fmt(v,2,true) : '---'; }

  // ── compute emme per formula for one eye ─────────────────
  function calcEmme(d) {
    return Object.fromEntries(calcKeys.map(k => [k, calcFormula(k, d)]));
  }

  // ── compute emme per formula with custom A for a specific IOL ─
  function calcEmmeForIOL(d, iolA) {
    const dd = { ...d, A: iolA };
    return calcEmme(dd);
  }

  // ── IOL power range HTML — rango configurable ────────────────
  function rangeRows(emme, targetRx, bgRec, formulaKey, d) {
    if (emme == null) return '<tr><td colspan="2" style="color:#aaa;font-size:7pt;text-align:center;">---</td></tr>';
    const rec  = r2v(emme);
    const half = cfgRange;
    const steps = [];
    for (let s = -half; s <= half + 0.001; s += 0.5) steps.push(parseFloat(s.toFixed(1)));
    let rows = steps.map(s => {
      const p  = Math.round((rec + s) * 2) / 2;
      const rx = predRx(formulaKey, d, p);
      const isR = Math.abs(s) < 0.01;
      const bg  = isR ? `background:${bgRec||'#e8f5e9'};` : '';
      const fw  = isR ? 'font-weight:900;' : '';
      return `<tr style="${bg}${fw}">
        <td style="text-align:right;padding:1px 4px;border:0.5px solid #ddd;">${fmt(p,2,true)}</td>
        <td style="text-align:right;padding:1px 4px;border:0.5px solid #ddd;">${fmt(rx,2,true)}</td>
      </tr>`;
    }).join('');
    rows += `<tr><td colspan="2" style="padding:1px 5px;border-top:1px solid #999;font-size:6.5pt;background:#f5f5f5;">
      ${fmt(emme,2,true)} &nbsp;Emetropía</td></tr>`;
    return rows;
  }

  // ── Biometry block ────────────────────────────────────────
  function bioBlock(d, eye, spec) {
    if (!d || !d.AL) return '<div style="color:#aaa;font-size:8pt;">Sin datos</div>';
    const K = ((d.K1||0)+(d.K2||0))/2;
    const axK2 = d.Kaxis ? parseInt(d.Kaxis) : null;
    const axK1 = axK2 ? (((axK2+90-1)%180)+1) : null;
    const dK   = d.K2&&d.K1 ? (d.K2-d.K1) : null;
    const A    = d.A || '---';
    return `<div style="font-size:7.5pt;line-height:1.6;display:grid;grid-template-columns:auto 1fr auto 1fr;gap:0 6px;">
      <b>AL</b><span>${d.AL} mm</span>       <b>Avg.K</b><span>${K.toFixed(2)} D</span>
      <b>ACD</b><span>${d.ACD||'---'} mm</span>  <b>K1</b><span>${d.K1||'---'} D${axK1?' @ '+axK1+'°':''}</span>
      <b>LT</b><span>${d.LT||'---'} mm</span>    <b>K2</b><span>${d.K2||'---'} D${axK2?' @ '+axK2+'°':''}</span>
      <b>CCT</b><span>${d.CCT||'---'} µm</span>  <b>ΔK</b><span>${dK!=null?fmt(dK,2,true)+' D':'---'}</span>
      <b>WTW</b><span>${d.WTW||'---'} mm</span>  <b>Sexo</b><span>${d.Sex==='F'?'Femenino':'Masculino'}</span>
      <b>Cte-A</b><span>${A}</span>              <b>Objetivo</b><span>Refr. dest.: ${fmt(d.T||0,2,true)} D</span>
    </div>
    ${spec ? `<div style="font-size:7pt;margin-top:4px;padding:3px 6px;background:#f5f5f5;border-radius:4px;color:#333;">
      <b>Microscopía especular:</b>
      ${spec.CD!=null?`CD: <b style="color:${spec.CD<1000?'#993C1D':spec.CD<2000?'#633806':'#27500A'}">${spec.CD} cél/mm²</b>`:''}&nbsp;
      ${spec.CV!=null?`CV: <b>${spec.CV}%</b>`:''}&nbsp;
      ${spec.A6!=null?`6A: <b>${spec.A6}%</b>`:''}&nbsp;
      ${spec.CCT_esp!=null?`CCT: <b>${spec.CCT_esp} µm</b>`:''}
    </div>` : ''}`;
  }

  // ── COMMON HEADER ─────────────────────────────────────────
  function pageHeader(modeLabel) {
    return `
    <div style="border-bottom:2px solid #000;padding-bottom:5px;margin-bottom:6px;">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;">
        <div>
          <div style="font-size:15pt;font-weight:900;letter-spacing:1px;">LIOmetría</div>
          <div style="font-size:7pt;color:#555;">Calculador de Lentes Intraoculares · Para oftalmólogos de Paraguay</div>
        </div>
        <div style="text-align:right;font-size:7.5pt;line-height:1.6;">
          <b>${inst}</b><br>${medico}<br>${dateStr} ${timeStr}
        </div>
      </div>
    </div>
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:2px 10px;font-size:7.5pt;padding-bottom:5px;border-bottom:1px solid #ccc;margin-bottom:6px;">
      <span><b>Paciente:</b> ${calc.patName||'---'}</span>
      <span><b>Fecha nac.:</b> ${dob}</span>
      <span><b>HC/ID:</b> ${calc.patHC||'---'}</span>
      <span><b>Módulo:</b> ${modNames[mod]} &nbsp;·&nbsp; <i>${modeLabel}</i></span>
    </div>
    ${calc.patObs ? `<div style="font-size:7pt;color:#333;background:#f9f9f9;border-radius:4px;
        padding:3px 8px;margin-bottom:4px;border-left:2px solid #ccc;">
      <b>Observaciones:</b> ${calc.patObs}
    </div>` : ''}`;
  }

  // ── STATUS BAR ────────────────────────────────────────────
  function statusBar() {
    return `<div style="background:#f5f5f5;border:0.5px solid #ccc;padding:3px 8px;font-size:6.5pt;margin-bottom:6px;">
      LS: Fáquica &nbsp;·&nbsp; VS: Humor vítreo &nbsp;·&nbsp; LVC: No tratado &nbsp;·&nbsp; n = 1,3375
    </div>`;
  }

  // ── OD/OS SECTION HEADER ──────────────────────────────────
  function eyeSecHeader() {
    return `<hr style="border:none;border-top:1.5px solid #000;margin:0 0 4px 0;">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
      <span style="font-size:20pt;font-weight:900;line-height:1;">OD <span style="font-size:8pt;font-weight:400;">derecho</span></span>
      <span style="font-size:9pt;font-weight:700;letter-spacing:.5px;">CÁLCULO DE IOL</span>
      <span style="font-size:20pt;font-weight:900;line-height:1;"><span style="font-size:8pt;font-weight:400;">izquierdo </span>OS</span>
    </div>
    <hr style="border:none;border-top:0.5px solid #888;margin:0 0 6px 0;">`;
  }

  // ── Calculadoras oficiales (fórmulas con derechos de autor) ──
  function externalPrintBlock() {
    if (!extKeys.length) return '';
    return `<div style="font-size:7pt;border:0.5px solid #ccc;border-radius:4px;padding:4px 8px;margin-top:6px;">
      <b>Verificar en calculadoras oficiales (algoritmos propietarios, no calculados por LIOmetría):</b>
      ${extKeys.map(k => `${FL[k]} — ${EXTERNAL_CALCS[k].url}`).join(' &nbsp;·&nbsp; ')}
    </div>`;
  }

  // ── Bloque tórico (cálculo vectorial) ──
  function toricPrintBlock(dA, dB) {
    const one = (d, lbl) => {
      if (!d || !d.AL) return '';
      const tr = calcToric(d);
      return `<div><b>${lbl}</b> · Astigm. neto ${tr.netCyl.toFixed(2)} D @ ${tr.suggestedAxis}° ·
        Cil. plano LIO <b>${tr.toricPow.toFixed(2)} D</b> · Eje <b>${tr.suggestedAxis}°</b> ·
        Esf. (Holladay 1) <b>${tr.spherePow!=null?r2(tr.spherePow).toFixed(1):'---'} D</b></div>`;
    };
    return `<div style="font-size:7.5pt;border:1px solid #888;border-radius:4px;padding:4px 8px;margin-top:6px;">
      <b>LIO TÓRICO — cálculo vectorial</b>${one(dA, cfgOIFirst?'OS':'OD')}${one(dB, cfgOIFirst?'OD':'OS')}</div>`;
  }

  // ══════════════════════════════════════════════════════════
  // MODE A: BY FORMULA (IOLMaster style)
  // ══════════════════════════════════════════════════════════
  function buildFormulaMode() {
    const odData = calc.eyes?.OD, oiData = calc.eyes?.OI;
    const emOD = odData?.AL ? calcEmme(odData) : null;
    const emOS = oiData?.AL ? calcEmme(oiData) : null;

    // Constantes mostradas según la definición publicada de cada fórmula
    function constStrFor(k, d) {
      const A = d.A || 0;
      if (/^SRKT|^Masket/.test(k)) return `A: ${A}`;
      if (/^HofferQ/.test(k)) return `pACD: ${(0.58357*A - 63.896).toFixed(2)}`;
      if (/^Holladay1|^DoubleK/.test(k)) return `SF: ${(0.5663*A - 65.60).toFixed(2)}`;
      if (/^Haigis/.test(k)) return d.haigis ? `a0:${d.haigis.a0} a1:${d.haigis.a1} a2:${d.haigis.a2}` : 'Sin constantes a0/a1/a2';
      if (k === 'Shammas') return `C: ${(0.5835*A - 64.40).toFixed(2)}`;
      return '';
    }
    const FORMULA_DEFS = calcKeys.map(k => ({ k, label: FL[k], const_fn: d => constStrFor(k, d) }));

    // Build 3-column grid of formula blocks
    function formulaBlock(label, constStr, emODv, emOSv, targetOD, targetOS, formulaKey, dOD, dOI) {
      return `
      <div style="border:1px solid #ccc;padding:3px 5px;flex:1;min-width:0;">
        <div style="font-size:7pt;font-weight:700;border-bottom:1px solid #888;margin-bottom:2px;
                    display:flex;justify-content:space-between;white-space:nowrap;overflow:hidden;">
          <span>${label}</span>
        </div>
        <div style="font-size:6pt;color:#555;margin-bottom:2px;white-space:nowrap;overflow:hidden;">${constStr}</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:0 4px;">
          <div>
            <table style="width:100%;border-collapse:collapse;font-size:7.5pt;">
              <tr style="background:#ccc;"><th style="padding:1px 4px;text-align:right;font-size:6.5pt;">IOL (D)</th>
                  <th style="padding:1px 4px;text-align:right;font-size:6.5pt;">Res.SE</th></tr>
              ${rangeRows(emODv, targetOD, '#e8f5e9', formulaKey, dOD)}
            </table>
          </div>
          <div>
            <table style="width:100%;border-collapse:collapse;font-size:7.5pt;">
              <tr style="background:#ccc;"><th style="padding:1px 4px;text-align:right;font-size:6.5pt;">IOL (D)</th>
                  <th style="padding:1px 4px;text-align:right;font-size:6.5pt;">Res.SE</th></tr>
              ${rangeRows(emOSv, targetOS, '#fce4ec', formulaKey, dOI)}
            </table>
          </div>
        </div>
      </div>`;
    }

    let gridRows = '';
    for (let i=0; i<FORMULA_DEFS.length; i+=3) {
      const chunk = FORMULA_DEFS.slice(i, i+3);
      gridRows += `<div style="display:flex;gap:5px;margin-bottom:5px;">`;
      chunk.forEach(f => {
        const constStr = (odData||oiData) ? f.const_fn(odData||oiData) : '';
        const emODv = emOD ? emOD[f.k] : null;
        const emOSv = emOS ? emOS[f.k] : null;
        gridRows += formulaBlock(f.label, constStr, emODv, emOSv, odData?.T||0, oiData?.T||0, f.k, odData, oiData);
      });
      // pad to 3
      for(let p=chunk.length; p<3; p++) gridRows += `<div style="flex:1;"></div>`;
      gridRows += `</div>`;
    }

    // ── Bloque "Lente seleccionada" estilo markdown ───────────
    function selectedIOLBlock() {
      const brand = calc.iolBrand || '', model = calc.iolModel || '';
      if (!brand && !model) return '';

      // Fórmula principal para este bloque: Kane → Barrett → primera disponible
      // Fórmula principal: la primera fórmula calculada seleccionada
      const primaryKey = FORMULA_DEFS[0]?.k;
      if (!primaryKey) return '';
      const primaryLabel = FL[primaryKey];

      function lensConst(d) { return d ? constStrFor(primaryKey, d) : ''; }

      // Tabla ±1.5D para un ojo
      function eyeTable(emmeVal, targetRx, bgHeader, eyeLabel) {
        if (!emmeVal) return '';
        const rec = r2v(emmeVal);
        const steps = [-1.5, -1.0, -0.5, 0.0, 0.5, 1.0, 1.5];
        const tRows = steps.map(s => {
          const p  = Math.round((rec + s) * 2) / 2;
          const rx = predRx(primaryKey, eyeLabel==='OD'?odData:oiData, p);
          const isR = Math.abs(s) < 0.01;
          const rowBg = isR ? bgHeader.replace('33','18') : '';
          const fw    = isR ? 'font-weight:900;' : '';
          return `<tr style="background:${rowBg};${fw}">
            <td style="text-align:right;padding:2px 7px;border:0.5px solid #ccc;">${fmt(p,2,true)}</td>
            <td style="text-align:right;padding:2px 7px;border:0.5px solid #ccc;
              color:${rx!=null&&Math.abs(rx)<0.125?'#1a5c1a':rx!=null&&Math.abs(rx)<0.625?'#333':'#993C1D'}">${fmt(rx,2,true)}</td>
          </tr>`;
        }).join('');
        return `
          <div>
            <div style="font-size:7.5pt;font-weight:700;color:#444;margin-bottom:2px;">
              ${eyeLabel}
            </div>
            <div style="font-size:6.5pt;color:#666;margin-bottom:3px;">${lensConst(eyeLabel==='OD'?odData:oiData)}</div>
            <table style="border-collapse:collapse;font-size:8pt;width:100%;">
              <thead><tr style="background:${bgHeader};">
                <th style="padding:2px 7px;text-align:right;font-size:7pt;border:0.5px solid #bbb;">IOL (D)</th>
                <th style="padding:2px 7px;text-align:right;font-size:7pt;border:0.5px solid #bbb;">Ref. SE (D)</th>
              </tr></thead>
              <tbody>${tRows}</tbody>
              <tfoot><tr><td colspan="2" style="padding:2px 7px;border-top:1.5px solid #999;
                font-size:6.5pt;background:#f0f0f0;text-align:right;">
                <b>Emetropía:</b> ${fmt(emmeVal,2,true)} D
              </td></tr></tfoot>
            </table>
          </div>`;
      }

      const emODp = emOD ? emOD[primaryKey] : null;
      const emOSp = emOS ? emOS[primaryKey] : null;
      const hasOD = odData?.AL && emODp != null;
      const hasOS = oiData?.AL && emOSp != null;
      if (!hasOD && !hasOS) return '';

      const cols = [
        hasOD ? eyeTable(emODp, odData?.T||0, '#c8e6c9', 'OD') : null,
        hasOS ? eyeTable(emOSp, oiData?.T||0, '#fce4ec', 'OS') : null,
      ].filter(Boolean);

      return `
      <div style="border:2px solid #222;border-radius:4px;padding:7px 10px;margin-bottom:8px;background:#fafafa;">
        <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:6px;border-bottom:1px solid #ccc;padding-bottom:4px;">
          <div>
            <span style="font-size:11pt;font-weight:900;letter-spacing:.3px;">${brand} ${model}</span>
            <span style="font-size:7pt;color:#666;margin-left:8px;">Lente seleccionada</span>
          </div>
          <div style="font-size:7.5pt;color:#444;">
            Fórmula: <b>${primaryLabel}</b>
            &nbsp;·&nbsp; Objetivo: <b>${fmt(odData?.T||oiData?.T||0,2,true)} D</b>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:${cols.length>1?'1fr 1fr':'1fr'};gap:0 18px;">
          ${cols.join('')}
        </div>
        <div style="font-size:6pt;color:#888;margin-top:4px;">
          ★ Fila resaltada = potencia recomendada para implantación &nbsp;·&nbsp;
          Verde: emetropía ±0.12D &nbsp;·&nbsp; Rojo: error &gt;0.62D &nbsp;·&nbsp;
          Rx esperada por inversión exacta de ${primaryLabel}
        </div>
      </div>`;
    }

      // Lente override: config > calculadora
      const reportBrand = cfgBrand || calc.iolBrand || '';
      const reportModel = cfgModel || calc.iolModel || '';
      // Override calc object brand/model for selectedIOLBlock
      const _origBrand = calc.iolBrand, _origModel = calc.iolModel;
      if (cfgBrand) calc.iolBrand = cfgBrand;
      if (cfgModel) calc.iolModel = cfgModel;

      // Eye order
      let eyeODData = odData, eyeOSData = oiData;
      let eyeODLabel = 'OD — Valores biométricos', eyeOSLabel = 'OS — Valores biométricos';
      let eyeODSpec = calc.specOD, eyeOSSpec = calc.specOS;
      if (cfgOIFirst) {
        [eyeODData, eyeOSData] = [oiData, odData];
        [eyeODLabel, eyeOSLabel] = ['OS — Valores biométricos','OD — Valores biométricos'];
        [eyeODSpec, eyeOSSpec]   = [calc.specOS, calc.specOD];
      }

      const result = `
    ${pageHeader('Por fórmula')}
    ${statusBar()}
    ${eyeSecHeader()}
    ${cfgSecBio ? `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:0 12px;margin-bottom:6px;
                padding-bottom:5px;border-bottom:0.5px solid #ccc;">
      <div><div style="font-size:7pt;font-weight:700;color:#444;margin-bottom:3px;">${eyeODLabel}</div>
        ${bioBlock(eyeODData, cfgOIFirst?'OS':'OD', eyeODSpec)}</div>
      <div><div style="font-size:7pt;font-weight:700;color:#444;margin-bottom:3px;">${eyeOSLabel}</div>
        ${bioBlock(eyeOSData, cfgOIFirst?'OD':'OS', eyeOSSpec)}</div>
    </div>` : ''}
    ${cfgSecObs && calc.patObs ? `<div style="font-size:7pt;color:#333;background:#f9f9f9;border-radius:4px;
        padding:3px 8px;margin-bottom:6px;border-left:2px solid #ccc;">
      <b>Observaciones:</b> ${calc.patObs}</div>` : ''}
    ${cfgSecIOLBlock ? selectedIOLBlock() : ''}
    ${cfgSecFormulas ? `
    <div style="display:flex;gap:16px;font-size:6.5pt;margin-bottom:4px;">
      <span><span style="display:inline-block;width:10px;height:10px;background:#e8f5e9;border:0.5px solid #ccc;vertical-align:middle;"></span> ${cfgOIFirst?'OS':'OD'} recomendada</span>
      <span><span style="display:inline-block;width:10px;height:10px;background:#fce4ec;border:0.5px solid #ccc;vertical-align:middle;"></span> ${cfgOIFirst?'OD':'OS'} recomendada</span>
    </div>
    ${gridRows}` : ''}
    ${mod === 1 ? toricPrintBlock(eyeODData, eyeOSData) : ''}
    ${externalPrintBlock()}`;

      // Restore
      calc.iolBrand = _origBrand; calc.iolModel = _origModel;
      return result;
  }

  // ══════════════════════════════════════════════════════════
  // MODE B: BY IOL (comparison across manufacturers)
  // ══════════════════════════════════════════════════════════
  function buildLensMode() {
    const odData = calc.eyes?.OD, oiData = calc.eyes?.OI;
    const selectedBrand = calc.iolBrand || '';
    const selectedModel = calc.iolModel || '';

    // Gather all IOLs to compare — use all monofocal non-toric by default
    // If a specific IOL was selected, highlight it; show all others for comparison
    const allIOLs = [];
    Object.entries(IOL_DB).forEach(([brand, models]) => {
      Object.entries(models).forEach(([model, iol]) => {
        if (!iol.torico && iol.rango) {  // only spherical IOLs
          allIOLs.push({ brand, model, iol });
        }
      });
    });

    // Sort: selected first, then alphabetical by brand/model
    allIOLs.sort((a,b) => {
      if (a.model === selectedModel) return -1;
      if (b.model === selectedModel) return 1;
      return (a.brand+a.model).localeCompare(b.brand+b.model);
    });

    // For each IOL compute emme with its specific A-constant
    // Show: IOL name | Fórmula | OD IOL(D) | OD Res.SE | OS IOL(D) | OS Res.SE
    // Use the primary selected formula (Kane if available, else Barrett, else SRKT)
    // Fórmulas calculadas seleccionadas (máx. 3); por defecto SRK/T + Hoffer Q + Holladay 1
    const keyFormulas = calcKeys.length ? calcKeys : ['SRKT','HofferQ','Holladay1'];
    const formulasToShow = keyFormulas.slice(0,3).map(k => ({ k, label: FL[k] }));

    // Datos del ojo con la Cte-A (y constantes Haigis) de cada LIO del catálogo
    function eyeForIOL(d, iol) {
      if (!d || !d.AL) return null;
      const dd = { ...d, A: iol.A };
      if (iol.haigis) dd.haigis = { ...iol.haigis }; else delete dd.haigis;
      return dd;
    }

    // Build comparison table
    // Header spans: IOL info | Formula1 OD/OS | Formula2 OD/OS | Formula3 OD/OS
    let tableHTML = `
    <table style="width:100%;border-collapse:collapse;font-size:7pt;">
      <thead>
        <tr style="background:#333;color:#fff;">
          <th style="padding:2px 5px;text-align:left;border:0.5px solid #555;" rowspan="2">LIO</th>
          <th style="padding:2px 5px;text-align:left;border:0.5px solid #555;" rowspan="2">Fabricante</th>
          <th style="padding:2px 5px;text-align:center;border:0.5px solid #555;" rowspan="2">Cte-A</th>`;

    formulasToShow.forEach(f => {
      tableHTML += `<th style="padding:2px 5px;text-align:center;border:0.5px solid #555;" colspan="4">${f.label}</th>`;
    });
    tableHTML += `</tr><tr style="background:#555;color:#fff;">`;
    formulasToShow.forEach(() => {
      tableHTML += `
        <th style="padding:1px 4px;text-align:right;border:0.5px solid #666;font-size:6pt;">OD IOL</th>
        <th style="padding:1px 4px;text-align:right;border:0.5px solid #666;font-size:6pt;">OD Res.</th>
        <th style="padding:1px 4px;text-align:right;border:0.5px solid #666;font-size:6pt;">OS IOL</th>
        <th style="padding:1px 4px;text-align:right;border:0.5px solid #666;font-size:6pt;">OS Res.</th>`;
    });
    tableHTML += `</tr></thead><tbody>`;

    allIOLs.forEach(({ brand, model, iol }) => {
      const isSelected = model === selectedModel;
      const rowBg = isSelected ? 'background:#e8f5e9;font-weight:700;' : '';
      tableHTML += `<tr style="${rowBg}border-bottom:0.5px solid #eee;">
        <td style="padding:2px 5px;border:0.5px solid #ddd;white-space:nowrap;">
          ${isSelected?'★ ':''}${model}
        </td>
        <td style="padding:2px 5px;border:0.5px solid #ddd;white-space:nowrap;font-size:6.5pt;color:#444;">${brand}</td>
        <td style="padding:2px 5px;border:0.5px solid #ddd;text-align:center;">${iol.A}</td>`;

      formulasToShow.forEach(f => {
        const dOD = eyeForIOL(odData, iol), dOS = eyeForIOL(oiData, iol);
        const emOD = dOD ? calcFormula(f.k, dOD) : null;
        const emOS = dOS ? calcFormula(f.k, dOS) : null;
        const pOD  = emOD != null ? r2v(emOD) : null;
        const pOS  = emOS != null ? r2v(emOS) : null;
        const rxOD = pOD != null ? predRx(f.k, dOD, pOD) : null;
        const rxOS = pOS != null ? predRx(f.k, dOS, pOS) : null;

        tableHTML += `
          <td style="padding:2px 4px;border:0.5px solid #ddd;text-align:right;font-weight:600;">
            ${pOD!=null?fmt(pOD,1,true):'---'}</td>
          <td style="padding:2px 4px;border:0.5px solid #ddd;text-align:right;color:${rxOD!=null&&Math.abs(rxOD)<0.25?'#27500A':'#333'};">
            ${rxOD!=null?fmt(rxOD,2,true):'---'}</td>
          <td style="padding:2px 4px;border:0.5px solid #ddd;text-align:right;font-weight:600;">
            ${pOS!=null?fmt(pOS,1,true):'---'}</td>
          <td style="padding:2px 4px;border:0.5px solid #ddd;text-align:right;color:${rxOS!=null&&Math.abs(rxOS)<0.25?'#27500A':'#333'};">
            ${rxOS!=null?fmt(rxOS,2,true):'---'}</td>`;
      });
      tableHTML += `</tr>`;
    });
    tableHTML += `</tbody></table>`;

    return `
    ${pageHeader('Por LIO — Comparativo entre fabricantes')}
    ${statusBar()}
    ${eyeSecHeader()}
    <!-- Biometry OD | OS -->
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:0 12px;margin-bottom:6px;
                padding-bottom:5px;border-bottom:0.5px solid #ccc;">
      <div>
        <div style="font-size:7pt;font-weight:700;color:#444;margin-bottom:3px;">OD — Valores biométricos</div>
        ${bioBlock(odData,'OD', calc.specOD)}
      </div>
      <div>
        <div style="font-size:7pt;font-weight:700;color:#444;margin-bottom:3px;">OS — Valores biométricos</div>
        ${bioBlock(oiData,'OS', calc.specOS)}
      </div>
    </div>
    <!-- Legend -->
    <div style="display:flex;gap:16px;font-size:6.5pt;margin-bottom:5px;">
      <span>★ LIO seleccionado</span>
      <span style="color:#27500A;">● Res.SE verde = dentro de ±0.25D del objetivo</span>
      <span>IOL (D) = potencia redondeada a 0.5D implantable &nbsp;·&nbsp; Res.SE = refracción estimada</span>
    </div>
    ${tableHTML}`;
  }

  // ── BUILD & PRINT ─────────────────────────────────────────
  // Si secCompare está activo, incluimos ambas secciones; si no, solo fórmulas
  let body = '';
  if (cfgSecCompare && !cfgSecFormulas) {
    body = buildLensMode();
  } else if (cfgSecCompare && cfgSecFormulas) {
    body = buildFormulaMode() + '<div style="page-break-before:always;"></div>' + buildLensMode();
  } else {
    body = buildFormulaMode();
  }

  // ── Helper para bloque de microscopía especular ─────────────
  function specBlock(spec, eyeLabel) {
    if (!spec || (!spec.CD && !spec.CV && !spec.A6 && !spec.CCT_esp)) return '';
    const cdColor = spec.CD != null
      ? (spec.CD < 1000 ? '#993C1D' : spec.CD < 1500 ? '#993C1D' : spec.CD < 2000 ? '#633806' : '#27500A')
      : '#333';
    const items = [
      spec.CD  != null ? `CD: <b style="color:${cdColor}">${spec.CD} cél/mm²</b>` : '',
      spec.CV  != null ? `CV: <b>${spec.CV}%</b>` : '',
      spec.A6  != null ? `6A: <b>${spec.A6}%</b>` : '',
      spec.CCT_esp != null ? `CCT: <b>${spec.CCT_esp} µm</b>` : '',
    ].filter(Boolean).join(' &nbsp;·&nbsp; ');
    // Evaluación global
    let riesgo = 0;
    if (spec.CD  != null && spec.CD  < 1000) riesgo = 3;
    else if (spec.CD != null && spec.CD < 1500) riesgo = Math.max(riesgo, 2);
    else if (spec.CD != null && spec.CD < 2000) riesgo = Math.max(riesgo, 1);
    if (spec.CV  != null && spec.CV  > 40) riesgo = Math.max(riesgo, 2);
    else if (spec.CV != null && spec.CV > 33) riesgo = Math.max(riesgo, 1);
    if (spec.A6  != null && spec.A6  < 40) riesgo = Math.max(riesgo, 2);
    else if (spec.A6 != null && spec.A6 < 60) riesgo = Math.max(riesgo, 1);
    const evalLabels = ['Apto', 'Riesgo moderado', 'Riesgo alto', 'Contraindicación relativa'];
    const evalColors = ['#27500A', '#633806', '#993C1D', '#993C1D'];
    const evalBgs    = ['#EAF3DE', '#FAEEDA', '#FDECEA', '#FDECEA'];
    return `<div style="margin-bottom:4px;">
      <div style="font-size:6.5pt;font-weight:700;color:#444;margin-bottom:2px;">
        <i>Microscopía especular — ${eyeLabel}</i>
      </div>
      <div style="background:${evalBgs[riesgo]};border-radius:4px;padding:3px 7px;font-size:7pt;color:${evalColors[riesgo]};">
        <b>${evalLabels[riesgo]}</b> &nbsp;·&nbsp; ${items}
      </div>
    </div>`;
  }

  const hasSpecOD = calc.specOD && Object.values(calc.specOD).some(v => v != null);
  const hasSpecOS = calc.specOS && Object.values(calc.specOS).some(v => v != null);
  const hasObs    = calc.patObs && calc.patObs.trim().length > 0;

  const footer = `
  <!-- ══ MICROSCOPÍA + OBSERVACIONES ══════════════════════ -->
  ${(hasSpecOD || hasSpecOS) ? `
  <div style="margin-top:10px;border-top:1px solid #ccc;padding-top:7px;">
    <div style="font-size:7pt;font-weight:700;text-transform:uppercase;color:#555;
                letter-spacing:.4px;margin-bottom:5px;">
      Microscopía especular
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px 12px;">
      <div>${specBlock(calc.specOD, 'OD derecho')}</div>
      <div>${specBlock(calc.specOS, 'OS izquierdo')}</div>
    </div>
  </div>` : ''}

  <!-- ══ OBSERVACIONES + FIRMA ══════════════════════════════ -->
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;
              margin-top:8px;border-top:1px solid #ccc;padding-top:7px;">
    <div style="border:1px solid #bbb;border-radius:5px;min-height:52px;
                padding:6px 9px;font-size:7.5pt;color:#222;line-height:1.5;">
      <div style="font-size:6.5pt;font-weight:700;color:#555;margin-bottom:3px;
                  text-transform:uppercase;letter-spacing:.4px;">Observaciones</div>
      ${hasObs ? calc.patObs : '<span style="color:#aaa;">—</span>'}
    </div>
    <div style="border:1px solid #bbb;border-radius:5px;min-height:52px;
                padding:6px 9px;font-size:7.5pt;color:#888;">
      <div style="font-size:6.5pt;font-weight:700;color:#555;margin-bottom:3px;
                  text-transform:uppercase;letter-spacing:.4px;">Firma y sello del médico</div>
    </div>
  </div>

  <!-- ══ FOOTER ════════════════════════════════════════════ -->
  <div style="text-align:center;font-size:6.5pt;color:#999;margin-top:6px;
              border-top:1px solid #eee;padding-top:4px;">
    LIOmetría v2.3 &nbsp;·&nbsp; Resultados orientativos.
    La responsabilidad clínica es exclusiva del médico tratante.
    &nbsp;·&nbsp; ${dateStr} ${timeStr}
  </div>`;

  // ── Nombre de archivo inteligente ─────────────────────────────
  // Formato: LIOmetria_YYYYMMDD_HHMMSS_NombreApellido_HC_OD|OI|OU
  function buildFilename() {
    // Fecha/hora compacta
    const pad  = n => String(n).padStart(2,'0');
    const ts   = `${now.getFullYear()}${pad(now.getMonth()+1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
    // Nombre del paciente — normalizado (sin tildes, sin espacios especiales)
    const normalize = s => (s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'')
      .replace(/[^a-zA-Z0-9]/g,'').substring(0,24);
    const patRaw  = (calc.patName||'Paciente').trim();
    const patNorm = normalize(patRaw) || 'Paciente';
    // HC / cédula
    const hcRaw  = (calc.patHC||'').trim();
    const hcNorm = hcRaw ? normalize(hcRaw).substring(0,12) : '';
    // Ojos calculados
    const eyes = calc.eyes || {};
    const hasOD = !!(eyes.OD?.AL), hasOI = !!(eyes.OI?.AL);
    const eyeStr = hasOD && hasOI ? 'OU' : hasOD ? 'OD' : 'OI';
    // Ensamblar
    const parts = ['LIOmetria', ts, patNorm, hcNorm, eyeStr].filter(Boolean);
    return parts.join('_');
  }
  const filename = buildFilename();

  const win = window.open('', '_blank', 'width=860,height=1100');
  win.document.write(`<!DOCTYPE html><html lang="es"><head>
    <meta charset="UTF-8">
    <title>${filename}</title>
    <style>
      *{box-sizing:border-box;margin:0;padding:0;}
      body{background:#fff;font-family:Arial,Helvetica,sans-serif;font-size:8pt;color:#000;padding:8mm 10mm;}
      @media print{@page{margin:5mm;size:A4 portrait;}body{padding:0;}}
    </style>
  </head><body>
    ${body}
    ${footer}
  </body></html>`);
  win.document.close();
  win.focus();
  setTimeout(()=>{ win.print(); }, 500);
}



/* ============================================================
   LIMPIAR
   ============================================================ */
function clearAll() {
  ['OD','OI'].forEach(e => ['AL','K1','K2','Kaxis','ACD','LT','CCT','WTW','A','T'].forEach(f => { const el = document.getElementById(e+'_'+f); if(el) el.value=''; }));
  ['patName','patDOB','patHC','toricCyl','toricCylAxis','toricACP','SIA_mag','SIA_axis',
   'preRxSph','preK1','preK2','yrsSurg','Kmax','Kmin','kcPachy','rkOZ','rkYears','rkRxAM','rkRxPM','rkDiurnal'].forEach(id => { const el = document.getElementById(id); if(el) el.value=''; });
  document.getElementById('resultsArea').innerHTML = '';
}

/* ============================================================
   EVENTOS
   ============================================================ */
document.getElementById('rkRxAM')?.addEventListener('input', () => {
  const am = gn('rkRxAM')||0, pm = gn('rkRxPM')||0;
  const el = document.getElementById('rkDiurnal'); if(el) el.value = Math.abs(pm-am).toFixed(2);
});
document.getElementById('rkRxPM')?.addEventListener('input', () => {
  const am = gn('rkRxAM')||0, pm = gn('rkRxPM')||0;
  const el = document.getElementById('rkDiurnal'); if(el) el.value = Math.abs(pm-am).toFixed(2);
});

