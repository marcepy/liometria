// Build de Vercel: genera js/env.js desde las variables de entorno y copia
// SOLO los archivos del sitio a dist/ (así no se publican node_modules, api/,
// tests/ ni package.json). Las funciones de api/ las despliega Vercel aparte.
// Este archivo SÍ va al repositorio. js/env.js NO.
const fs = require('fs');
const path = require('path');

const url = process.env.SUPABASE_URL || '';
const key = process.env.SUPABASE_KEY || '';

if (!url || !key) {
  console.error('[build] SUPABASE_URL o SUPABASE_KEY no definidas. Revisá las Environment Variables en Vercel.');
  process.exit(1);
}

fs.writeFileSync('js/env.js', `window.ENV={SUPABASE_URL:'${url}',SUPABASE_KEY:'${key}'};`);
console.log('[build] js/env.js generado correctamente.');

// Archivos y carpetas públicas del sitio
const PUBLIC = ['index.html', 'index_seguro.html', 'favicon.ico', 'css', 'js', 'img', 'assets'];
const OUT = 'dist';
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT);
for (const p of PUBLIC) {
  if (fs.existsSync(p)) fs.cpSync(p, path.join(OUT, p), { recursive: true });
}
console.log(`[build] sitio copiado a ${OUT}/`);
