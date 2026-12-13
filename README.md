# LIOmetría v2.3

Calculador de lentes intraoculares (LIO) para oftalmólogos de Paraguay. Calcula la potencia del LIO con las fórmulas publicadas (de dominio público) y redirige a la calculadora oficial de las fórmulas con derechos de autor. Incluye módulos para ojos especiales (post-LASIK, queratocono, queratotomía radiada).

---

## Características

- **5 módulos de cálculo:** Estándar, Tórico, Post-LASIK/PRK, Queratocono, Queratotomía Radiada (KR)
- **Fórmulas publicadas calculadas en la app:** SRK/T, Hoffer Q, Holladay 1, Haigis, Haigis-L, Shammas-PL, Masket, Double-K Holladay 1
- **Fórmulas propietarias → calculadora oficial:** Kane, Barrett (Universal II, True-K, Toric), EVO 2.0, PEARL-DGS, Holladay 2, calculadora ASCRS
- **Cálculo bilateral** (OD + OI) con biometría independiente por ojo
- **Microscopía especular** con alertas automáticas por densidad celular
- **Historial de pacientes** con base de datos en la nube (Supabase)
- **Seguimiento postoperatorio** con error de predicción por fórmula (compatible PEARL-DGS dataset)
- **Reporte imprimible** configurable, estilo Zeiss IOLMaster
- **Simulación de fórmulas** con biometría sintética y comparativa vs. literatura publicada
- **Dark mode** nativo (respeta `prefers-color-scheme`)
- **Acceso por rol médico** con autenticación segura (Supabase Auth)

---

## Estructura del proyecto

```
liometria/
├── index.html          # Estructura HTML
├── .gitignore
├── css/
│   └── styles.css      # Estilos y temas (light/dark)
└── js/
    ├── env.example.js  # Plantilla de credenciales (va al repo)
    ├── env.js          # Credenciales reales (gitignored — NO commitear)
    ├── config.js       # Supabase + estado + fórmulas por módulo + enlaces oficiales
    ├── auth.js         # Login, registro, logout, sesión
    ├── ui.js           # Helpers base (gv, gn, showTab, setMod…)
    ├── formulas.js     # Fórmulas publicadas (SRK/T, Hoffer Q, Holladay 1, Haigis…)
    ├── calcular.js     # Orquestación calcAll + rendering resultados
    ├── historial.js    # CRUD historial (Supabase)
    ├── perfil.js       # Perfil médico + cambio de contraseña
    ├── reporte.js      # Generador HTML para impresión + clearAll
    ├── iol-selector.js # Selector de LIO (catálogo + filtros)
    ├── especular.js    # Microscopía especular (CD, CV, 6A)
    ├── print-modal.js  # Modal de configuración del reporte
    ├── postop.js       # Seguimiento postoperatorio + error de predicción
    ├── resultados.js   # renderResults + exportación CSV PEARL-DGS
    ├── simulacion.js   # Simulación con población sintética
    └── main.js         # Init: setMod, initIOLSelector, initSession
tests/
└── formulas.test.js    # Tests de las fórmulas (node --test)
```

---

## Uso

### Requisitos

- Navegador moderno con JavaScript habilitado (Chrome 90+, Firefox 88+, Safari 14+)
- Conexión a internet (para autenticación y sincronización con Supabase)

### Instalación local

```bash
git clone https://github.com/tu-usuario/liometria.git
cd liometria
```

Abrí `index.html` directamente en el navegador, o servilo con cualquier servidor estático:

```bash
# Con Python
python3 -m http.server 8080

# Con Node.js
npx serve .
```

Ingresá a `http://localhost:8080`.

### Primer uso

1. Creá una cuenta con tu matrícula profesional en la pantalla de login
2. Confirmá el correo electrónico (revisar bandeja de entrada)
3. Ingresá y completá los datos biométricos del paciente
4. Seleccioná el módulo y las fórmulas a calcular
5. Hacé clic en **Calcular LIO**

---

## Módulos de cálculo

| Módulo | Fórmulas disponibles | Indicación |
|--------|---------------------|------------|
| Módulo | Calculadas por LIOmetría | Calculadora oficial (enlace) | Indicación |
|--------|--------------------------|------------------------------|------------|
| **Estándar** | SRK/T, Hoffer Q, Holladay 1, Haigis* | Kane, Barrett Universal II, EVO 2.0, PEARL-DGS, Holladay 2 | Ojos sin cirugía corneal previa |
| **Tórico** | Cálculo vectorial + cilindro en plano LIO (Holladay 1) | Barrett Toric, Kane Toric, EVO Toric | Astigmatismo corneal |
| **Post-LASIK/PRK** | Haigis-L*, Shammas-PL (solo miópico), Masket | Barrett True-K, calculadora ASCRS | Cirugía refractiva previa |
| **Queratocono** | SRK/T, Hoffer Q, Holladay 1, Haigis* con K medida | Kane KC, Barrett True-K KC | Ectasia corneal |
| **KR** | Double-K Holladay 1 | Barrett True-K, calculadora ASCRS | Queratotomía radiada |

\* Haigis y Haigis-L requieren las constantes a0/a1/a2 propias del LIO (catálogo). Sin ellas no se calculan.

---

## Variables biométricas

| Campo | Unidad | Rango válido | Notas |
|-------|--------|-------------|-------|
| AL (longitud axial) | mm | 14 – 36 | Obligatorio |
| K1 plana / K2 curva | D | 35 – 55 | Obligatorio |
| Eje K2 | ° | 1 – 180 | Requerido para módulo tórico |
| ACD (profundidad CA) | mm | 1.5 – 5 | Requerido para Haigis, EVO, PEARL-DGS |
| LT (grosor del cristalino) | mm | 2 – 7 | Mejora precisión en Kane, Barrett, EVO |
| CCT (paquimetría central) | µm | 400 – 700 | Requerido para Kane |
| WTW (blanco a blanco) | mm | 9 – 14 | Requerido para Kane |
| Constante A | — | 115 – 125 | Específica del modelo de LIO |
| Objetivo Rx | D | -3 – +0.5 | Default 0.00 (emetropía) |

---

## Configuración (Supabase)

Las credenciales **no están hardcodeadas** en el código. Se cargan desde `js/env.js`, que está en `.gitignore` y **nunca se sube al repositorio**.

### Setup inicial

```bash
cp js/env.example.js js/env.js
```

Editá `js/env.js` con tus propias credenciales de Supabase (Settings → API en el dashboard):

```js
window.ENV = {
  SUPABASE_URL: 'https://tu-proyecto.supabase.co',
  SUPABASE_KEY: 'tu-clave-anon-aqui'
};
```

> ⚠️ La clave `anon` es pública por diseño en Supabase, pero asegurate de tener **Row Level Security (RLS) habilitado** en todas las tablas antes de ir a producción.

### Tablas requeridas en Supabase

**`medicos`**
```sql
id          uuid primary key references auth.users
nombre      text not null
apellido    text not null
matricula   text not null
institucion text
ciudad      text
```

**`calculos`**
```sql
id              bigserial primary key
medico_id       uuid references medicos(id)
paciente_nombre text
paciente_hc     text
paciente_dob    date
observaciones   text
modulo          int
datos_od        jsonb
datos_oi        jsonb
formulas        text[]
resultados_od   jsonb
resultados_oi   jsonb
postop_od       jsonb
postop_oi       jsonb
created_at      timestamptz default now()
```

### Políticas RLS mínimas

```sql
-- medicos: cada médico solo ve y edita su propio perfil
create policy "medico_own" on medicos
  using (auth.uid() = id);

-- calculos: cada médico solo accede a sus cálculos
create policy "calculos_own" on calculos
  using (auth.uid() = medico_id);
```

---

## Fórmulas — notas de implementación

LIOmetría **solo calcula fórmulas publicadas**, implementadas exactamente como en su publicación original (`js/formulas.js`):

| Fórmula | Referencia |
|---------|-----------|
| SRK/T | Retzlaff, Sanders, Kraff. JCRS 1990;16:333 (+ errata) |
| Holladay 1 | Holladay et al. JCRS 1988;14:17 |
| Hoffer Q | Hoffer. JCRS 1993;19:700 (+ errata JCRS 2007;33:2) |
| Haigis | Haigis, en Shammas: *Intraocular Lens Power Calculations*, 2004 |
| Haigis-L | Haigis. JCRS 2008;34:1658 |
| Shammas-PL | Shammas & Shammas. JCRS 2007;33:31 |
| Masket | Masket & Masket. JCRS 2006;32:430 |
| Double-K | Aramberri. JCRS 2003;29:2063 |

- La **refracción esperada** para cada potencia se obtiene invirtiendo exactamente la misma fórmula (sin factores de vértice aproximados).
- Las fórmulas con **derechos de autor / algoritmo propietario** (Kane, Barrett, EVO, PEARL-DGS, Holladay 2) **no se reproducen**: la app muestra un enlace a su calculadora oficial (`EXTERNAL_CALCS` en `js/config.js`).
- No se aplican correcciones empíricas propias ni se modifica el objetivo refractivo del médico.

### Tests

```bash
node --test tests/formulas.test.js
```

Verifican SRK/T contra una implementación independiente del paper, la inversión exacta de cada fórmula, las restricciones de uso (Haigis sin constantes, Haigis-L/Shammas solo miópico) y que toda fórmula propietaria redirija a una URL oficial.

---

## Seguridad

- Autenticación via Supabase Auth (email + contraseña)
- RLS en Supabase: cada médico accede únicamente a sus datos
- Validación de email con regex RFC 5322
- Sanitización de inputs en `innerHTML` mediante `escapeHTML()`
- Perfil pendiente guardado en `sessionStorage` (no persiste entre sesiones)
- Sin almacenamiento de datos de pacientes en el cliente

---

## Limitaciones conocidas

- Las fórmulas de 5ª generación (Kane, Barrett, EVO, PEARL-DGS) no se calculan localmente: hay que usarlas en su web oficial
- Para AL > 26mm, la app muestra una advertencia y recomienda verificar con Kane/Barrett oficiales
- El cálculo tórico es vectorial con astigmatismo posterior fijo (ACP ingresado); para la indicación final usar una calculadora tórica oficial
- La extracción de datos de autorrefractómetro vía foto (módulo postop) depende de disponibilidad del modelo de IA conectado
- Sin soporte offline (requiere conexión para auth y datos)

---

## Feedback y contacto

**liometria@gmail.com**

Para uso exclusivo de oftalmólogos. Los resultados son orientativos — la responsabilidad clínica es del médico tratante.

---

*LIOmetría v2.3 · Paraguay*
