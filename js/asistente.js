/* ============================================================
   ASISTENTE LIOmetría
   El cirujano dicta (Web Speech API), escribe o envía fotos/PDF de la
   biometría. El asistente (Claude, vía /api/asistente) extrae los datos y
   pregunta lo que falta; la app completa el formulario, calcula con las
   fórmulas publicadas y resume las limitaciones de forma determinística.
   ============================================================ */

const ASST_MOD_KEYS = ['estandar', 'torico', 'post_lasik', 'queratocono', 'kr'];
const ASST_FIELDS = ['AL', 'K1', 'K2', 'Kaxis', 'ACD', 'LT', 'CCT', 'WTW', 'T'];
const ASST_FIELD_LABEL = { AL:'AL', K1:'K1', K2:'K2', Kaxis:'eje K2', ACD:'ACD', LT:'LT', CCT:'CCT', WTW:'WTW', T:'objetivo' };
const ASST_MAX_IMG_SIDE = 1600;
const ASST_MAX_PDF_BYTES = 3 * 1024 * 1024;

const asst = {
  history: [],          // [{role, content}] solo texto
  files: [],            // adjuntos pendientes [{media_type, data, name, preview}]
  eyesConfirmed: false, // el cirujano dijo qué ojo(s)
  lioConfirmed: false,  // el cirujano eligió LIO (catálogo) o cargó Cte-A
  busy: false,
  speak: false,
  recog: null,
};

/* ── Estado del formulario que se envía al asistente ── */
function asstCatalog() {
  return Object.entries(IOL_DB).flatMap(([brand, models]) => Object.keys(models).map(m => `${brand}|${m}`));
}

function asstEstado() {
  const pick = eye => Object.fromEntries(ASST_FIELDS.map(f => [f, gn(`${eye}_${f}`)]).concat([['A', gn(`${eye}_A`)]]));
  const brand = gv('iolBrand'), model = gv('iolModel');
  return {
    modulo: ASST_MOD_KEYS[curMod],
    ojos: asst.eyesConfirmed ? gv('eyeSel') : null,
    lio: asst.lioConfirmed && brand && model ? `${brand}|${model}` : null,
    OD: pick('OD'), OI: pick('OI'),
    cirugia_previa: curMod === 2 ? gv('prevType') : null,
    rx_preop_esferica: gn('preRxSph'),
    faltantes: asstMissing(),
    catalogo_lio: asstCatalog(),
  };
}

/* ── Qué falta para poder calcular ── */
function asstEyes() {
  const s = gv('eyeSel');
  return s === 'both' ? ['OD', 'OI'] : [s || 'OD'];
}

function asstMissing() {
  const miss = [];
  if (!asst.eyesConfirmed) miss.push('ojo a operar (OD, OI o ambos)');
  if (!asst.lioConfirmed) miss.push('LIO a implantar');
  if (asst.eyesConfirmed) {
    asstEyes().forEach(eye => {
      const f = ['AL', 'K1', 'K2', 'A'].filter(k => gn(`${eye}_${k}`) == null)
        .map(k => k === 'A' ? 'constante A' : k);
      if (f.length) miss.push(`${eye}: ${f.join(', ')}`);
    });
  }
  return miss;
}

/* ── Aplicar al formulario lo que devolvió el asistente ── */
function asstSetField(id, v) {
  const el = document.getElementById(id);
  if (!el || v == null || !isFinite(v)) return false;
  el.value = v;
  el.classList.add('asst-filled');
  setTimeout(() => el.classList.remove('asst-filled'), 2500);
  return true;
}

function applyAssistantTurn(t) {
  const changes = [];
  if (t.modulo && ASST_MOD_KEYS.indexOf(t.modulo) >= 0 && ASST_MOD_KEYS.indexOf(t.modulo) !== curMod) {
    setMod(ASST_MOD_KEYS.indexOf(t.modulo));
    changes.push(`módulo ${MOD_NAMES[curMod]}`);
  }
  if (t.ojos) {
    const sel = document.getElementById('eyeSel');
    if (sel) sel.value = t.ojos === 'ambos' ? 'both' : t.ojos;
    asst.eyesConfirmed = true;
    if (t.ojos !== 'ambos') swEye(t.ojos);
    changes.push(`ojo: ${t.ojos}`);
  }
  ['OD', 'OI'].forEach(eye => {
    const d = t.datos && t.datos[eye];
    if (!d) return;
    const set = ASST_FIELDS.filter(f => asstSetField(`${eye}_${f}`, d[f]));
    if (set.length) changes.push(`${eye}: ${set.map(f => ASST_FIELD_LABEL[f]).join(', ')}`);
  });
  if (t.lio) {
    const [brand, model] = t.lio.split('|');
    if (IOL_DB[brand]?.[model]) {
      const b = document.getElementById('iolBrand');
      b.value = brand; filterIOLs();
      document.getElementById('iolModel').value = model; applyIOL();
      asst.lioConfirmed = true;
      changes.push(`LIO: ${brand} ${model}`);
    }
  }
  if (t.cirugia_previa) { asstSetSelect('prevType', t.cirugia_previa); changes.push('cirugía previa'); }
  if (t.rx_preop_esferica != null && asstSetField('preRxSph', t.rx_preop_esferica)) changes.push('Rx preop.');
  // Si el cirujano cargó la Cte-A a mano en todos los ojos, el LIO queda definido
  if (!asst.lioConfirmed && asst.eyesConfirmed && asstEyes().every(e => gn(`${e}_A`) != null)) asst.lioConfirmed = true;
  return changes;
}

function asstSetSelect(id, v) { const el = document.getElementById(id); if (el) el.value = v; }

/* ── Resumen determinístico tras calcular (no lo genera la IA) ── */
function buildLimitationsSummary(eyes) {
  const keys = FORMULA_SETS[curMod].filter(k => activeF.has(k));
  const lines = [];
  eyes.forEach(eye => {
    const d = getBio(eye);
    if (!d.AL) return;
    const res = [], lim = [];
    keys.forEach(k => {
      if (k === 'Toric_Vector') {
        const tr = calcToric(d);
        res.push(`Tórico: ${tr.spherePow != null ? r2(tr.spherePow).toFixed(1) : '—'} D esf. + ${tr.toricPow.toFixed(2)} D cil. eje ${tr.suggestedAxis}°`);
        return;
      }
      if (isExternalFormula(k)) return;
      const v = calcFormula(k, d);
      if (v == null) lim.push(`${FL[k]}: ${formulaUnavailableReason(k, d)}`);
      else res.push(`${FL[k]} ${r2(v).toFixed(1)} D`);
    });
    const val = validateBio(d, eye);
    lim.push(...val.warnings);
    lines.push({ eye, res, lim });
  });
  const ext = keys.filter(isExternalFormula);
  return { lines, ext, note: MOD_NOTES[curMod](getBio(eyes[0]).AL || 23.5) };
}

function summaryHTML(s) {
  const eyeBlocks = s.lines.map(l => `
    <div class="asst-sum-eye"><strong>${l.eye}</strong> — ${l.res.length ? escapeHTML(l.res.join(' · ')) : 'sin fórmulas calculables'}
      ${l.lim.length ? `<ul>${l.lim.map(x => `<li>${escapeHTML(x)}</li>`).join('')}</ul>` : ''}</div>`).join('');
  const ext = s.ext.length ? `<div class="asst-sum-ext">Verificar en calculadora oficial:<div class="asst-sum-links">${s.ext.map(k => externalLinkHTML(k, true)).join('')}</div></div>` : '';
  return `<div class="asst-sum"><div class="asst-sum-title"><i class="ti ti-calculator"></i> Calculado por LIOmetría (fórmulas publicadas)</div>
    ${eyeBlocks}<div class="asst-sum-note">${escapeHTML(s.note)}</div>${ext}</div>`;
}

function summarySpeech(s) {
  return s.lines.map(l => `${l.eye === 'OD' ? 'Ojo derecho' : 'Ojo izquierdo'}: ${l.res.join(', ') || 'sin resultado'}.`
    + (l.lim.length ? ` Atención: ${l.lim.join('. ')}.` : '')).join(' ');
}

/* ── UI del panel ── */
function toggleAssistant(open) {
  const p = document.getElementById('asstPanel');
  const show = open ?? p.classList.contains('hidden');
  p.classList.toggle('hidden', !show);
  if (show && !asst.history.length) {
    asstAddMsg('assistant', 'Hola. Dictame o escribime la biometría, o mandame una foto/PDF del biómetro. ¿Qué ojo vamos a operar?');
  }
  if (show) document.getElementById('asstInput').focus();
}

function asstAddMsg(role, text, extraHTML = '') {
  const box = document.getElementById('asstMsgs');
  const div = document.createElement('div');
  div.className = `asst-msg ${role}`;
  div.innerHTML = `${text ? `<div>${escapeHTML(text)}</div>` : ''}${extraHTML}`;
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
  if (text) asst.history.push({ role, content: text });
  if (role === 'assistant' && text && asst.speak) asstSay(text);
  return div;
}

function asstSay(text) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'es-ES';
  speechSynthesis.speak(u);
}

function asstToggleSpeak() {
  asst.speak = !asst.speak;
  document.getElementById('asstSpeakBtn').classList.toggle('on', asst.speak);
  if (!asst.speak && 'speechSynthesis' in window) speechSynthesis.cancel();
}

/* ── Dictado (Web Speech API) ──
   El navegador pide permiso de micrófono la primera vez que se toca "Dictar".
   Funciona en Chrome, Edge y Safari (incluido iPhone); no en Firefox. */
const ASST_MIC_ERRORS = {
  'not-allowed': 'El micrófono está bloqueado para LIOmetría. Tocá el candado junto a la dirección del sitio → Micrófono → Permitir, y volvé a tocar «Dictar».',
  'service-not-allowed': 'El dictado está desactivado en este navegador o dispositivo. En iPhone: Ajustes → General → Teclado → Activar dictado.',
  'audio-capture': 'No se encontró un micrófono. Revisá que esté conectado y que otra app no lo esté usando.',
  'network': 'El dictado necesita conexión a internet. Revisá la conexión y probá de nuevo.',
};

function asstSetMicState(recording) {
  document.getElementById('asstMicBtn')?.classList.toggle('rec', recording);
  const lbl = document.getElementById('asstMicLbl');
  if (lbl) lbl.textContent = recording ? 'Escuchando… tocá para terminar' : 'Dictar';
}

function asstToggleMic(lang = 'es-PY') {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    asstAddMsg('assistant', 'Este navegador no permite dictado. Usá Chrome, Edge o Safari; mientras tanto podés escribir o usar el micrófono del teclado del celular.');
    return;
  }
  if (asst.recog) { asst.recog.stop(); return; }
  const r = new SR();
  r.lang = lang;
  r.interimResults = true;
  r.continuous = false;
  const input = document.getElementById('asstInput');
  let finalText = '', retried = false;
  r.onresult = e => {
    let interim = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      if (e.results[i].isFinal) finalText += e.results[i][0].transcript;
      else interim += e.results[i][0].transcript;
    }
    input.value = (finalText + interim).trim();
  };
  r.onerror = e => {
    if (e.error === 'language-not-supported' && lang !== 'es-ES') { retried = true; return; }
    if (e.error === 'no-speech') { notify('No escuché nada. Tocá «Dictar» y hablá cerca del micrófono.', 'error'); return; }
    if (e.error === 'aborted') return;
    asstAddMsg('assistant', ASST_MIC_ERRORS[e.error] || `No se pudo dictar (${e.error}). Probá de nuevo o escribí.`);
  };
  r.onend = () => {
    asst.recog = null; asstSetMicState(false);
    if (retried) { asstToggleMic('es-ES'); return; }   // el navegador no tiene es-PY
    if (finalText.trim()) asstSend();
  };
  asst.recog = r; asstSetMicState(true);
  try { r.start(); }
  catch { asst.recog = null; asstSetMicState(false); notify('No se pudo iniciar el dictado.', 'error'); }
}

/* ── Adjuntos: imágenes (redimensionadas) y PDF ── */
function asstReadAsDataURL(file) {
  return new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(file); });
}

async function asstResizeImage(file) {
  const url = await asstReadAsDataURL(file);
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
  const scale = Math.min(1, ASST_MAX_IMG_SIDE / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  const out = c.toDataURL('image/jpeg', 0.9);
  return { media_type: 'image/jpeg', data: out.split(',')[1], name: file.name, preview: out };
}

async function asstAttach(event) {
  const files = [...event.target.files];
  event.target.value = '';
  for (const f of files) {
    try {
      if (f.type === 'application/pdf') {
        if (f.size > ASST_MAX_PDF_BYTES) { notify(`${f.name}: el PDF supera 3 MB`, 'error'); continue; }
        const url = await asstReadAsDataURL(f);
        asst.files.push({ media_type: 'application/pdf', data: url.split(',')[1], name: f.name, preview: null });
      } else if (f.type.startsWith('image/')) {
        asst.files.push(await asstResizeImage(f));
      } else {
        notify(`${f.name}: formato no admitido (usá imagen o PDF)`, 'error');
      }
    } catch { notify(`No se pudo leer ${f.name}`, 'error'); }
  }
  asstRenderAttachments();
}

function asstRenderAttachments() {
  document.getElementById('asstAttach').innerHTML = asst.files.map((f, i) => `
    <span class="asst-chip">${f.preview ? `<img src="${f.preview}" alt="">` : '<i class="ti ti-file-type-pdf"></i>'}
      ${escapeHTML(f.name || 'archivo')} <button onclick="asst.files.splice(${i},1);asstRenderAttachments()" title="Quitar">×</button></span>`).join('');
}

/* ── Envío de un turno ── */
async function asstSend() {
  if (asst.busy) return;
  const input = document.getElementById('asstInput');
  const text = input.value.trim();
  if (!text && !asst.files.length) return;
  const files = asst.files.splice(0);
  asstRenderAttachments();
  input.value = '';
  const thumbs = files.map(f => f.preview ? `<img class="asst-thumb" src="${f.preview}" alt="">` : `<span class="asst-chip"><i class="ti ti-file-type-pdf"></i> ${escapeHTML(f.name)}</span>`).join('');
  const history = asst.history.slice();
  asstAddMsg('user', text || (files.length ? '(biometría adjunta)' : ''), thumbs);

  asst.busy = true;
  const typing = asstAddMsg('assistant', '', '<div class="spinner"></div>');
  try {
    const { data: { session } } = await supa.auth.getSession();
    const resp = await fetch('/api/asistente', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token || ''}` },
      body: JSON.stringify({ history, message: text, files: files.map(({ media_type, data }) => ({ media_type, data })), estado: asstEstado() }),
    });
    const out = await resp.json().catch(() => ({ error: `Error ${resp.status}` }));
    typing.remove();
    if (!resp.ok || out.error) { asstAddMsg('assistant', out.error || `Error ${resp.status}`); return; }
    await asstHandleTurn(out.turno);
  } catch (e) {
    typing.remove();
    asstAddMsg('assistant', 'No pude conectarme con el asistente. Revisá la conexión e intentá de nuevo.');
  } finally {
    asst.busy = false;
  }
}

async function asstHandleTurn(t) {
  const changes = applyAssistantTurn(t);
  const extra = [
    changes.length ? `<div class="asst-changes"><i class="ti ti-forms"></i> Cargado: ${escapeHTML(changes.join(' · '))}</div>` : '',
    t.dudas_lectura?.length ? `<div class="asst-doubts"><i class="ti ti-alert-triangle"></i> Verificar: ${escapeHTML(t.dudas_lectura.join(' · '))}</div>` : '',
  ].join('');
  asstAddMsg('assistant', t.respuesta, extra);

  if (!t.calcular) return;
  const miss = asstMissing();
  if (miss.length) { asstAddMsg('assistant', `Antes de calcular falta: ${miss.join('; ')}.`); return; }
  await calcAll();
  const s = buildLimitationsSummary(asstEyes());
  asstAddMsg('assistant', '', summaryHTML(s));
  asst.history.push({ role: 'assistant', content: `[Resultados de LIOmetría] ${summarySpeech(s)}` });
  if (asst.speak) asstSay(summarySpeech(s));
}

function asstKey(e) {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); asstSend(); }
}

function asstReset() {
  asst.history = []; asst.files = []; asst.eyesConfirmed = false; asst.lioConfirmed = false;
  document.getElementById('asstMsgs').innerHTML = '';
  asstRenderAttachments();
  toggleAssistant(true);
}
