function toggleRxPanel(rowId) {
  const expandRow = document.getElementById('rxrow_' + rowId);
  if (!expandRow) return;
  const isOpen = expandRow.classList.contains('open');
  // Close all open panels in the same table
  const table = expandRow.closest('table');
  if (table) table.querySelectorAll('.rx-expand.open').forEach(r => r.classList.remove('open'));
  if (!isOpen) expandRow.classList.add('open');
}

function buildInlineRxTable(emme, target, formulaKey, rowId, d) {
  if (emme == null) return '';
  const rec = Math.round(emme * 2) / 2;
  const steps = [-1.5, -1.0, -0.5, 0.0, +0.5, +1.0, +1.5];
  const fmt = (v, sign=false) => { const s = Math.abs(v).toFixed(2); return (sign && v>=0?'+':'') + (v<0?'-':'') + s; };
  const rows = steps.map(s => {
    const p = Math.round((rec + s) * 2) / 2;
    const rx = predRx(formulaKey, d, p);
    if (rx == null) return `<tr><td>${fmt(p, true)} D</td><td>—</td></tr>`;
    const isRec = Math.abs(s) < 0.01;
    const cls = isRec ? 'rx-rec' : (rx < -0.01 ? 'rx-myopic' : rx > 0.01 ? 'rx-hyperopic' : '');
    return `<tr class="${cls}"><td>${fmt(p, true)} D</td><td>${fmt(rx, true)} D</td></tr>`;
  }).join('');
  return `<td colspan="4" style="padding:0;border-bottom:.5px solid var(--border);">
    <div class="rx-panel">
      <div class="rx-panel-title"><i class="ti ti-arrows-diff" style="font-size:11px;vertical-align:-1px"></i> Refracción esperada — clic en otra fórmula para comparar</div>
      <table class="rx-table">
        <thead><tr><th>Potencia LIO</th><th>Rx Esperada</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <div style="font-size:9px;color:var(--text3);margin-top:4px;">Emetropía/objetivo exacto: ${fmt(emme,true)} D &nbsp;·&nbsp; Objetivo: ${fmt(target||0,true)} D &nbsp;·&nbsp; Inversión exacta de ${FL[formulaKey]}</div>
    </div>
  </td>`;
}

/** Motivo por el que una fórmula calculable no dio resultado. */
function formulaUnavailableReason(k, d) {
  const f = FORMULA_CALC[k];
  if (!f) return '';
  if (f.needs.includes('ACD') && !d.ACD) return 'Requiere ACD medida';
  if (f.needs.includes('haigis') && !d.haigis) return 'Requiere constantes a0/a1/a2 del LIO (seleccionar un LIO con constantes Haigis)';
  if (f.needs.includes('preRxSph') && d.preRxSph == null) return 'Requiere la Rx corregida con el láser (Rx preop. esférica)';
  if ((k === 'HaigisL' || k === 'Shammas') && d.prevType && !MYOPIC_TYPES.has(d.prevType)) return 'Validada solo para láser miópico';
  return 'Biometría fuera del rango de la fórmula';
}

function externalRow(k) {
  const e = EXTERNAL_CALCS[k];
  return `<tr class="formula-row ext-row">
    <td><i class="ti ti-external-link" style="font-size:11px"></i> <strong>${FL[k]}</strong></td>
    <td colspan="2">${externalLinkHTML(k)}</td>
    <td style="color:var(--text2);font-size:11px">Algoritmo propietario (${e.owner}) — calcular en la web oficial</td>
  </tr>`;
}

/* ============================================================
   RENDER RESULTADO
   ============================================================ */
function renderEyeResult(eye, d) {
  const isOD = eye === 'OD';
  const K = Km(d).toFixed(2);
  const keys = FORMULA_SETS[curMod].filter(k => activeF.has(k));
  let rows = '', toricBlock = '';

  keys.forEach(k => {
    if (isExternalFormula(k)) { rows += externalRow(k); return; }

    if (k === 'Toric_Vector') {
      const tr = calcToric(d);
      const selIOL = getSelectedIOL();
      let cylAvailStr = '';
      if (selIOL && selIOL.torico && selIOL.cyl_lio && tr.toricPow > 0) {
        const nearest = selIOL.cyl_lio.reduce((a,b) => Math.abs(b-tr.toricPow)<Math.abs(a-tr.toricPow)?b:a);
        cylAvailStr = `<span style="color:var(--blue)">Cil. LIO disponible: <strong>${nearest.toFixed(2)} D</strong> (pasos de ${selIOL.paso_cyl}D)</span>`;
      }
      toricBlock = `<div class="toric-box"><p style="font-weight:600; margin-bottom:4px"><i class="ti ti-rotate-clockwise" style="font-size:12px"></i> Cálculo vectorial tórico</p>
        <div style="display:flex; gap:16px; flex-wrap:wrap; margin-top:4px; font-size:12px;">
          <span>Astigm. corneal neto: <strong>${tr.netCyl.toFixed(2)} D @ ${tr.suggestedAxis}°</strong></span>
          <span>Cilindro en plano LIO: <strong>${tr.toricPow.toFixed(2)} D</strong></span>
          <span>Eje de implantación: <strong>${tr.suggestedAxis}°</strong></span>
          ${tr.spherePow != null ? `<span>Esférico equivalente (Holladay 1): <strong>${r2(tr.spherePow).toFixed(1)} D</strong></span>` : ''}
          ${cylAvailStr}
        </div>
        <p style="font-size:10px;color:var(--text3);margin-top:4px;">${tr.usedTotal ? 'Usa el cilindro corneal total ingresado (sin ACP adicional)' : `Usa K2−K1 + ACP ${tr.acpApplied.toFixed(2)} D contra la regla`} · SIA ${tr.siaApplied.toFixed(2)} D</p></div>`;
      rows += `<tr class="formula-row"><td><i class="ti ti-math-function" style="font-size:11px"></i> <strong>${FL[k]}</strong></td>
        <td style="font-weight:600">${tr.spherePow!=null ? r2(tr.spherePow).toFixed(1)+' D esf.' : '—'} + ${tr.toricPow.toFixed(2)} D cil.</td>
        <td>—</td><td>Eje ${tr.suggestedAxis}°</td></tr>`;
      return;
    }

    const v = calcFormula(k, d);
    if (v == null) {
      rows += `<tr class="formula-row" style="opacity:.65"><td><strong>${FL[k]}</strong></td><td>—</td><td>—</td>
        <td style="color:var(--text2);font-size:11px">${formulaUnavailableReason(k, d)}</td></tr>`;
      return;
    }
    const P_impl = r2(v);
    const rx = predRx(k, d, P_impl);
    const rowId = eye + '_' + k;
    const rxCell = rx == null ? '—' : `${rx>=0?'+':''}${rx.toFixed(2)} D`;
    const rxColor = rx == null ? 'var(--text2)' : Math.abs(rx)<0.25?'var(--green)':Math.abs(rx)<0.75?'var(--text)':'var(--orange)';
    rows += `<tr class="formula-row" onclick="toggleRxPanel('${rowId}')" title="Clic para ver refracción esperada por potencia">
        <td><i class="ti ti-math-function" style="font-size:11px"></i> <strong>${FL[k]}</strong> <i class="ti ti-chevron-down" style="font-size:10px;color:var(--text3);margin-left:3px;vertical-align:-1px"></i></td>
        <td style="font-weight:600">${P_impl.toFixed(1)} D</td>
        <td style="font-weight:600;color:${rxColor}">${rxCell}</td>
        <td style="color:var(--text2);font-size:11px">${FORMULA_CALC[k].note}</td>
      </tr>
      <tr id="rxrow_${rowId}" class="rx-expand">${buildInlineRxTable(v, d.T || 0, k, rowId, d)}</tr>`;
  });

  if (curMod === 4) {
    const rxAM = gn('rkRxAM')||0, rxPM = gn('rkRxPM')||0;
    const diurnal = Math.abs(rxPM - rxAM);
    if (diurnal > 1.5) rows += `<tr class="warn"><td colspan="4" style="color:#412402"><i class="ti ti-alert-triangle" style="font-size:12px; vertical-align:-1px"></i> Variación diurna de ${diurnal.toFixed(2)}D — inestabilidad refractiva significativa. Considerar mayor margen de objetivo.</td></tr>`;
  }

  const note = MOD_NOTES[curMod](d.AL || 23.5);
  const calcKeys = keys.filter(isCalcFormula);
  const bestP = curMod === 1 ? calcToric(d).spherePow : bestCalcPower(calcKeys, d);

  return `<div class="card" style="margin-bottom:.75rem;">
    <div style="display:flex; align-items:center; gap:8px; margin-bottom:10px;">
      <span class="eind ${isOD?'od':'oi'}"></span>
      <span style="font-weight:600; font-size:13px;">${isOD ? 'Ojo Derecho (OD)' : 'Ojo Izquierdo (OI)'}</span>
      <span class="badge ${MOD_BADGES[curMod]}" style="margin-left:4px;">${MOD_NAMES[curMod]}</span>
    </div>
    <div class="metric-row">
      <div class="metric"><div class="lbl">AL</div><div class="val">${d.AL||'—'} mm</div></div>
      <div class="metric"><div class="lbl">Km</div><div class="val">${K} D</div></div>
      <div class="metric"><div class="lbl">ACD</div><div class="val">${d.ACD||'—'} mm</div></div>
      <div class="metric"><div class="lbl">Cte-A</div><div class="val">${d.A||'—'}</div></div>
      <div class="metric"><div class="lbl">Objetivo</div><div class="val">${(d.T||0)>=0?'+':''}${(d.T||0).toFixed(2)} D</div></div>
    </div>
    ${toricBlock}
    <table class="rt">
      <thead><tr><th>Fórmula</th><th>Potencia LIO</th><th>Rx Esp.</th><th>Nota clínica</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <div class="warn-box"><i class="ti ti-info-circle" style="font-size:12px; vertical-align:-1px"></i> ${note}</div>
    ${buildAvailabilityBlock(bestP, getSelectedIOL())}
  </div>`;
}

/* ============================================================
   CALCULAR
   ============================================================ */
/* ============================================================
   VALIDACIÓN DE DATOS — verifica parámetros disponibles
   ============================================================ */
function validateBio(d, eye) {
  const eyeLabel = eye === 'OD' ? 'Ojo Derecho' : 'Ojo Izquierdo';
  const missing = [], warnings = [], incompatible = [];

  // Requeridos mínimos
  if (!d.AL)  missing.push('AL (Longitud axial)');
  if (!d.K1)  missing.push('K1 (Queratometría plana)');
  if (!d.K2)  missing.push('K2 (Queratometría curva)');
  if (!d.A)   missing.push('Constante A del LIO');

  // Opcionales que afectan fórmulas específicas
  const missingOpt = [];
  if (!d.ACD) missingOpt.push('ACD');
  if (!d.LT)  missingOpt.push('LT');
  if (!d.CCT) missingOpt.push('CCT');
  if (!d.WTW) missingOpt.push('WTW');

  // Fórmulas afectadas por datos faltantes
  const affected = [];
  if (!d.ACD) affected.push('Haigis / Haigis-L (no se calculan sin ACD medida)');
  if (!d.ACD || !d.LT || !d.CCT || !d.WTW) affected.push('Calculadoras oficiales (Kane, Barrett, EVO): ingresar allí la biometría completa para máxima precisión');

  // Advertencias clínicas
  if (d.AL && d.AL < 22.0) warnings.push(`AL corta (${d.AL}mm) — Hoffer Q tiene la mejor evidencia entre las fórmulas publicadas`);
  if (d.AL && d.AL > 26.0) warnings.push(`AL larga (${d.AL}mm) — comparar con Kane/Barrett oficiales`);
  if (d.ACD && d.ACD < 2.5) warnings.push(`ACD muy baja (${d.ACD}mm) — verificar medición`);
  if (d.K1 && d.K2 && Math.abs(d.K2-d.K1) > 3.0) warnings.push(`Astigmatismo corneal elevado (${Math.abs(d.K2-d.K1).toFixed(2)}D) — considerar LIO tórico`);

  // Alerta crítica de derivación
  const needsReferral = d.AL && d.AL > 26.0;

  return { eyeLabel, missing, missingOpt, affected, warnings,
           hasMinData: missing.length === 0, needsReferral };
}

function buildValidationBanner(valOD, valOS, eyeSel) {
  const eyes = eyeSel === 'both' ? [valOD, valOS] : eyeSel === 'OD' ? [valOD] : [valOS];
  let html = '';

  // ── Advertencia nanoftalmos / ojo muy corto ──────────────────────────────
  eyes.forEach(v => {
    if (!v || !v.data) return;
    const AL = v.data.AL, K = v.data ? (v.data.K1 + (v.data.K2||v.data.K1)) / 2 : 0;
    if (AL && AL < 20.0) {
      html += `<div style="background:#FDF2F8;border:.5px solid #D946EF;border-radius:var(--radius);
                            padding:10px 14px;margin-bottom:8px;">
        <p style="font-size:12px;font-weight:700;color:#701A75;margin-bottom:4px;">
          <i class="ti ti-alert-triangle" style="font-size:14px;vertical-align:-2px"></i>
          ${v.eyeLabel} — Ojo muy corto (AL ${AL.toFixed(2)} mm) · Alta hipermetropía / Nanoftalmos
        </p>
        <ul style="font-size:11px;color:#701A75;margin-left:16px;line-height:1.7">
          <li><strong>SRK/T no aplica</strong> para AL &lt; 20mm — resultados pueden ser erróneos</li>
          <li><strong>Hoffer Q</strong> es la fórmula con mayor evidencia para este rango (Hoffer 2000, Kora 1995)</li>
          <li>En este caso, la potencia esperada puede ser <strong>40–60+ D</strong> — es correcto para este AL</li>
          <li>Verificar con biómetro de inmersión A-scan si hay dudas sobre el AL óptico</li>
          ${K > 48 ? '<li><strong>K &gt; 48D:</strong> considerar medición manual con queratómetro de Javal para confirmar</li>' : ''}
        </ul>
      </div>`;
    } else if (AL && AL < 22.0 && K && K > 46.0) {
      html += `<div style="background:#FFFBEB;border:.5px solid #D97706;border-radius:var(--radius);
                            padding:8px 12px;margin-bottom:8px;">
        <p style="font-size:11px;font-weight:600;color:#78350F;">
          <i class="ti ti-info-circle" style="font-size:12px;vertical-align:-1px"></i>
          ${v.eyeLabel} — Ojo corto (AL ${AL.toFixed(2)}mm) con K alta (${K.toFixed(1)}D):
          Preferir <strong>Hoffer Q</strong> y verificar resultado con calculadora online de referencia.
        </p>
      </div>`;
    }
  });

  eyes.forEach(v => {
    if (!v) return;
    if (!v.hasMinData) {
      html += `<div style="background:#FDECEA;border:.5px solid #F0997B;border-radius:var(--radius);padding:10px 14px;margin-bottom:8px;">
        <p style="font-size:12px;font-weight:600;color:#993C1D;margin-bottom:4px;">
          <i class="ti ti-alert-circle" style="font-size:14px;vertical-align:-2px"></i>
          ${v.eyeLabel} — Faltan datos obligatorios
        </p>
        <ul style="font-size:11px;color:#993C1D;margin-left:16px;">
          ${v.missing.map(m => `<li>${m}</li>`).join('')}
        </ul>
      </div>`;
      return;
    }

    let bannerHtml = '';

    // Missing optional params
    if (v.missingOpt.length > 0) {
      bannerHtml += `
        <div style="margin-bottom:6px;">
          <p style="font-size:11px;font-weight:600;color:#633806;margin-bottom:3px;">
            <i class="ti ti-info-circle" style="font-size:12px;vertical-align:-1px"></i>
            Parámetros opcionales no ingresados: <strong>${v.missingOpt.join(', ')}</strong>
          </p>
          <p style="font-size:11px;color:#633806;">
            Las siguientes fórmulas usarán valores promedio poblacionales — resultado menos preciso:
          </p>
          <ul style="font-size:11px;color:#633806;margin-left:16px;margin-top:2px;">
            ${v.affected.map(a => `<li>${a}</li>`).join('')}
          </ul>
          <p style="font-size:11px;color:#633806;margin-top:3px;">
            Fórmulas con datos suficientes: <strong>SRK/T · Hoffer Q · Holladay 1</strong>
          </p>
        </div>`;
    }

    // Clinical warnings
    if (v.warnings.length > 0) {
      bannerHtml += `
        <div>
          <p style="font-size:11px;font-weight:600;color:#0C447C;margin-bottom:3px;">
            <i class="ti ti-eye" style="font-size:12px;vertical-align:-1px"></i>
            Alertas clínicas:
          </p>
          <ul style="font-size:11px;color:#0C447C;margin-left:16px;">
            ${v.warnings.map(w => `<li>${w}</li>`).join('')}
          </ul>
        </div>`;
    }

    // ── Alerta crítica: ojo largo (AL>26mm) ────────────────
    if (v.needsReferral) {
      html += `<div style="background:#FDECEA;border:1.5px solid #993C1D;border-radius:var(--radius);padding:10px 14px;margin-bottom:8px;">
        <p style="font-size:12px;font-weight:700;color:#993C1D;margin-bottom:4px;">
          <i class="ti ti-alert-triangle" style="font-size:14px;vertical-align:-2px"></i>
          ${v.eyeLabel} — OJO LARGO (AL>26mm): verificar en calculadora oficial
        </p>
        <p style="font-size:11px;color:#993C1D;line-height:1.5;">
          La longitud axial supera 26mm. Las fórmulas publicadas de 3ª generación tienden a dejar hipermetropía en ojos largos.
          <strong>Verificar obligatoriamente con:</strong>
        </p>
        <div style="margin-top:5px;display:flex;gap:12px;flex-wrap:wrap;">
          ${externalLinkHTML('Kane')} ${externalLinkHTML('Barrett')} ${externalLinkHTML('EVO')}
        </div>
      </div>`;
    }

    if (bannerHtml) {
      const bg   = v.missingOpt.length > 0 ? '#FAEEDA' : '#E6F1FB';
      const bdr  = v.missingOpt.length > 0 ? '#EF9F27' : '#378ADD';
      html += `<div style="background:${bg};border:.5px solid ${bdr};border-radius:var(--radius);padding:10px 14px;margin-bottom:8px;">
        <p style="font-size:12px;font-weight:600;color:${v.missingOpt.length>0?'#412402':'#0C447C'};margin-bottom:6px;">
          <i class="ti ti-${v.missingOpt.length>0?'alert-triangle':'info-circle'}" style="font-size:14px;vertical-align:-2px"></i>
          ${v.eyeLabel}
        </p>
        ${bannerHtml}
      </div>`;
    }
  });

  return html;
}

async function calcAll() {
  if (!user) return;
  const eyeSel = gv('eyeSel'), patName = gv('patName') || 'Paciente';
  const eyes = eyeSel === 'both' ? ['OD','OI'] : [eyeSel];
  const ctxKeys = ['standard','toric','postLasik','kc','rk'];
  const ra = document.getElementById('resultsArea');
  // Validate biometry before calculating
  const bioOD = getBio('OD'), bioOS = getBio('OI');
  const valOD = eyeSel !== 'OI' ? validateBio(bioOD, 'OD') : null;
  const valOS = eyeSel !== 'OD' ? validateBio(bioOS, 'OI') : null;

  // Block if missing required data
  const blocked = [valOD, valOS].filter(Boolean).some(v => !v.hasMinData);
  if (blocked) {
    document.getElementById('resultsArea').innerHTML =
      '<div style="margin-top:.75rem;">' + buildValidationBanner(valOD, valOS, eyeSel) + '</div>';
    return;
  }

  ra.innerHTML = '<div class="loading"><div class="spinner"></div> Calculando...</div>';

  let html = `<div style="margin-top:.75rem;">
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:.75rem;">
      <p style="font-size:13px; font-weight:600;">${patName} — ${MOD_NAMES[curMod]}</p>
      <div style="display:flex; gap:6px;">
        <div style="display:flex;gap:4px;align-items:center;">
          <button class="btn btn-s" style="font-size:11px;" onclick="openPrintModal()" title="Configurar e imprimir reporte">
            <i class="ti ti-printer"></i> Imprimir reporte
          </button>
        </div>
        <button class="btn btn-g" style="font-size:11px;" onclick="saveToHistory()"><i class="ti ti-device-floppy"></i> Guardar</button>
      </div>
    </div>
    ${buildValidationBanner(valOD, valOS, eyeSel)}`;

  // También verificar AL durante el renderizado y agregar alerta inline si >26mm
  // (esto corre DESPUÉS de calcular, para que el médico vea el resultado Y la alerta)

  for (const eye of eyes) {
    const d = getBio(eye);
    if (!d.AL || !d.K1 || !d.K2) {
      html += `<div class="card"><p style="color:var(--text2); font-size:12px;"><i class="ti ti-alert-circle" style="font-size:13px; vertical-align:-1px"></i> Faltan datos para ${eye==='OD'?'Ojo Derecho':'Ojo Izquierdo'} (AL, K1, K2 requeridos mínimo).</p></div>`;
      continue;
    }
    html += renderEyeResult(eye, d);
  }

  html += `<p style="font-size:11px; color:var(--text3); margin-top:8px; text-align:center;">Los resultados son orientativos. La responsabilidad clínica es exclusiva del médico tratante. · LIOmetría v2.3</p></div>`;
  ra.innerHTML = html;
  const selBrand = document.getElementById('iolBrand')?.value || '';
  const selModel = document.getElementById('iolModel')?.value || '';
  window._lastCalc = { patName, patHC: gv('patHC'), patDOB: gv('patDOB'), patObs: gv('patObs') || null, mod: curMod, eyes: Object.fromEntries(eyes.map(e => [e, getBio(e)])), iolBrand: selBrand, iolModel: selModel, selectedFormulas: [...activeF], specOD: getSpecular('OD'), specOS: getSpecular('OI'), date: new Date().toISOString(), doctor: user.nombre + ' ' + user.apellido };
}

