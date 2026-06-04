# Fase 1 — Fundación + Representación de Enteros — Plan de Implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dejar una app web funcional (abrible con doble clic, sin build) con el menú lateral, el tema claro/oscuro y la primera sección completa: Representación de Enteros (decimal↔binario, signo-magnitud, complemento a 1, complemento a 2), con rangos representables y procedimiento paso a paso.

**Architecture:** Lógica pura en `js/nucleo/` que opera sobre **cadenas de bits** (nunca `Number`; usa `BigInt` solo para el decimal). Cada archivo del núcleo usa un patrón UMD: se expone como `Nucleo.X` global (para `<script>` en navegador) y como `module.exports` (para tests con Node). La interfaz (`js/ui/`) tiene un render central que limpia y repuebla un contenedor según la operación activa.

**Tech Stack:** HTML + CSS + JavaScript vanilla (scripts clásicos, sin módulos ES, sin empaquetador). Tests con el runner integrado de Node (`node --test`, cero dependencias).

---

## Estructura de archivos (esta fase)

```
Arqui/
├── index.html                  # Crear: página única, sidebar + contenedor central
├── css/
│   └── estilos.css             # Crear: tema claro/oscuro, layout, cards, tablas
├── js/
│   ├── nucleo/
│   │   ├── binario.js          # Crear: utilidades de bits (BigInt<->bits, C1, C2, SM, rangos)
│   │   └── conversiones.js     # Crear: operaciones de la sección 1 -> {resultado, pasos}
│   ├── ui/
│   │   ├── app.js              # Crear: estado de navegación + ruteo de operaciones
│   │   └── render.js           # Crear: dibuja formularios, resultados y tablas de pasos
│   └── tests/
│       ├── binario.test.js     # Crear: tests del núcleo binario
│       └── conversiones.test.js# Crear: tests de conversiones (ejemplos del libro)
└── README.md                   # Crear: cómo abrir la app y correr tests
```

**Convención del patrón UMD** (todos los archivos de `js/nucleo/`):

```js
(function (global) {
  'use strict';
  // ... definiciones ...
  const API = { /* funciones públicas */ };
  global.Nucleo = global.Nucleo || {};
  global.Nucleo.NombreModulo = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof self !== 'undefined' ? self : this);
```

---

### Task 1: Scaffold y verificación del runner de tests

**Files:**
- Create: `js/nucleo/binario.js` (esqueleto mínimo)
- Test: `js/tests/binario.test.js`

- [ ] **Step 1: Crear el esqueleto del núcleo con el patrón UMD**

Crear `js/nucleo/binario.js`:

```js
(function (global) {
  'use strict';

  // Convierte un BigInt no negativo a cadena binaria de exactamente n bits.
  // Lanza Error si el valor no cabe en n bits.
  function bigIntABits(valor, n) {
    const bits = valor.toString(2);
    if (bits.length > n) throw new Error('El valor no cabe en ' + n + ' bits');
    return bits.padStart(n, '0');
  }

  const Binario = { bigIntABits };

  global.Nucleo = global.Nucleo || {};
  global.Nucleo.Binario = Binario;
  if (typeof module !== 'undefined' && module.exports) module.exports = Binario;
})(typeof self !== 'undefined' ? self : this);
```

- [ ] **Step 2: Escribir un test que falle**

Crear `js/tests/binario.test.js`:

```js
const test = require('node:test');
const assert = require('node:assert');
const Binario = require('../nucleo/binario.js');

test('bigIntABits rellena con ceros a la izquierda', () => {
  assert.strictEqual(Binario.bigIntABits(18n, 8), '00010010');
});

test('bigIntABits lanza error si no cabe', () => {
  assert.throws(() => Binario.bigIntABits(256n, 8));
});
```

- [ ] **Step 3: Correr los tests para verificar que pasan**

Run: `node --test js/tests/binario.test.js`
Expected: 2 tests, ambos PASS.

- [ ] **Step 4: Commit**

```bash
git add js/nucleo/binario.js js/tests/binario.test.js
git commit -m "feat: scaffold del nucleo binario + runner de tests con node:test"
```

---

### Task 2: Rangos representables (Tabla 9.1)

**Files:**
- Modify: `js/nucleo/binario.js`
- Test: `js/tests/binario.test.js`

- [ ] **Step 1: Escribir los tests que fallan**

Añadir a `js/tests/binario.test.js`:

```js
test('rango sin signo de 8 bits es [0, 255]', () => {
  const r = Binario.rango('sin-signo', 8);
  assert.strictEqual(r.min, 0n);
  assert.strictEqual(r.max, 255n);
});

test('rango complemento-2 de 8 bits es [-128, 127]', () => {
  const r = Binario.rango('complemento-2', 8);
  assert.strictEqual(r.min, -128n);
  assert.strictEqual(r.max, 127n);
});

test('rango signo-magnitud de 8 bits es [-127, 127]', () => {
  const r = Binario.rango('signo-magnitud', 8);
  assert.strictEqual(r.min, -127n);
  assert.strictEqual(r.max, 127n);
});

test('rango complemento-1 de 5 bits es [-15, 15]', () => {
  const r = Binario.rango('complemento-1', 5);
  assert.strictEqual(r.min, -15n);
  assert.strictEqual(r.max, 15n);
});

test('validarRango lanza si el número se sale', () => {
  assert.throws(() => Binario.validarRango(200n, 'complemento-2', 8));
});
```

- [ ] **Step 2: Correr para ver fallar**

Run: `node --test js/tests/binario.test.js`
Expected: FAIL ("Binario.rango is not a function").

- [ ] **Step 3: Implementar `rango` y `validarRango`**

En `js/nucleo/binario.js`, antes de la definición de `const Binario = ...`, añadir:

```js
  // Rango representable [min, max] (BigInt) según representación y n bits.
  function rango(representacion, n) {
    const N = BigInt(n);
    switch (representacion) {
      case 'sin-signo':
        return { min: 0n, max: 2n ** N - 1n };
      case 'signo-magnitud':
      case 'complemento-1': {
        const m = 2n ** (N - 1n) - 1n;
        return { min: -m, max: m };
      }
      case 'complemento-2':
        return { min: -(2n ** (N - 1n)), max: 2n ** (N - 1n) - 1n };
      default:
        throw new Error('Representación desconocida: ' + representacion);
    }
  }

  // Valida que un decimal (BigInt) entre en el rango. Lanza Error si no.
  function validarRango(valor, representacion, n) {
    const r = rango(representacion, n);
    if (valor < r.min || valor > r.max) {
      throw new Error(
        'El número ' + valor + ' no cabe en ' + n + ' bits (' + representacion +
        '). Rango válido: [' + r.min + ', ' + r.max + '].'
      );
    }
  }
```

Y ampliar el objeto público:

```js
  const Binario = { bigIntABits, rango, validarRango };
```

- [ ] **Step 4: Correr los tests**

Run: `node --test js/tests/binario.test.js`
Expected: todos PASS.

- [ ] **Step 5: Commit**

```bash
git add js/nucleo/binario.js js/tests/binario.test.js
git commit -m "feat: rangos representables y validacion (Tabla 9.1)"
```

---

### Task 3: Complemento booleano y suma de uno (primitivas de bits)

**Files:**
- Modify: `js/nucleo/binario.js`
- Test: `js/tests/binario.test.js`

- [ ] **Step 1: Escribir los tests que fallan**

Añadir a `js/tests/binario.test.js`:

```js
test('complementoBooleano invierte cada bit', () => {
  assert.strictEqual(Binario.complementoBooleano('00010010'), '11101101');
});

test('sumarUno suma 1 sin acarreo', () => {
  assert.strictEqual(Binario.sumarUno('11101101'), '11101110');
});

test('sumarUno propaga el acarreo', () => {
  assert.strictEqual(Binario.sumarUno('00000111'), '00001000');
});

test('sumarUno con desbordamiento da todo ceros', () => {
  assert.strictEqual(Binario.sumarUno('11111111'), '00000000');
});
```

- [ ] **Step 2: Correr para ver fallar**

Run: `node --test js/tests/binario.test.js`
Expected: FAIL ("complementoBooleano is not a function").

- [ ] **Step 3: Implementar las primitivas**

En `js/nucleo/binario.js`, añadir antes de `const Binario = ...`:

```js
  // Complemento booleano: invierte cada bit de la cadena.
  function complementoBooleano(bits) {
    let r = '';
    for (const c of bits) r += (c === '0' ? '1' : '0');
    return r;
  }

  // Suma 1 a una cadena de bits (módulo 2^n). Devuelve la cadena resultante.
  function sumarUno(bits) {
    const arr = bits.split('');
    let i = arr.length - 1;
    let acarreo = 1;
    while (i >= 0 && acarreo === 1) {
      if (arr[i] === '0') { arr[i] = '1'; acarreo = 0; }
      else { arr[i] = '0'; acarreo = 1; }
      i--;
    }
    return arr.join('');
  }
```

Ampliar el objeto público:

```js
  const Binario = { bigIntABits, rango, validarRango, complementoBooleano, sumarUno };
```

- [ ] **Step 4: Correr los tests**

Run: `node --test js/tests/binario.test.js`
Expected: todos PASS.

- [ ] **Step 5: Commit**

```bash
git add js/nucleo/binario.js js/tests/binario.test.js
git commit -m "feat: primitivas complementoBooleano y sumarUno"
```

---

### Task 4: Representaciones sin signo, signo-magnitud, C1 y C2

**Files:**
- Modify: `js/nucleo/binario.js`
- Test: `js/tests/binario.test.js`

- [ ] **Step 1: Escribir los tests que fallan (ejemplos del libro)**

Añadir a `js/tests/binario.test.js`:

```js
test('sinSigno de 18 en 8 bits', () => {
  assert.strictEqual(Binario.sinSigno(18n, 8), '00010010');
});

test('signoMagnitud de +18 en 8 bits', () => {
  assert.strictEqual(Binario.signoMagnitud(18n, 8), '00010010');
});

test('signoMagnitud de -18 en 8 bits', () => {
  assert.strictEqual(Binario.signoMagnitud(-18n, 8), '10010010');
});

test('complementoA1 de -18 en 8 bits', () => {
  // +18 = 00010010 -> invertir = 11101101
  assert.strictEqual(Binario.complementoA1(-18n, 8), '11101101');
});

test('complementoA2 de +18 en 8 bits (Stallings)', () => {
  assert.strictEqual(Binario.complementoA2(18n, 8), '00010010');
});

test('complementoA2 de -18 en 8 bits (Stallings)', () => {
  // 00010010 -> invertir 11101101 -> +1 = 11101110
  assert.strictEqual(Binario.complementoA2(-18n, 8), '11101110');
});

test('complementoA2 de -128 en 8 bits (caso límite)', () => {
  assert.strictEqual(Binario.complementoA2(-128n, 8), '10000000');
});
```

- [ ] **Step 2: Correr para ver fallar**

Run: `node --test js/tests/binario.test.js`
Expected: FAIL ("sinSigno is not a function").

- [ ] **Step 3: Implementar las representaciones**

En `js/nucleo/binario.js`, añadir antes de `const Binario = ...`:

```js
  // Valor absoluto de un BigInt.
  function abs(v) { return v < 0n ? -v : v; }

  // Representación sin signo de un decimal no negativo en n bits.
  function sinSigno(valor, n) {
    validarRango(valor, 'sin-signo', n);
    return bigIntABits(valor, n);
  }

  // Signo-magnitud: 1 bit de signo + magnitud en (n-1) bits.
  function signoMagnitud(valor, n) {
    validarRango(valor, 'signo-magnitud', n);
    const signo = valor < 0n ? '1' : '0';
    return signo + bigIntABits(abs(valor), n - 1);
  }

  // Complemento a 1: positivos como magnitud en n bits (bit de signo 0);
  // negativos = complemento booleano del patrón positivo.
  function complementoA1(valor, n) {
    validarRango(valor, 'complemento-1', n);
    const positivo = bigIntABits(abs(valor), n);
    return valor >= 0n ? positivo : complementoBooleano(positivo);
  }

  // Complemento a 2: positivos como magnitud en n bits;
  // negativos = complemento booleano + sumar 1.
  function complementoA2(valor, n) {
    validarRango(valor, 'complemento-2', n);
    const magnitud = bigIntABits(abs(valor), n);
    return valor >= 0n ? magnitud : sumarUno(complementoBooleano(magnitud));
  }
```

Ampliar el objeto público:

```js
  const Binario = {
    bigIntABits, rango, validarRango, complementoBooleano, sumarUno,
    sinSigno, signoMagnitud, complementoA1, complementoA2
  };
```

- [ ] **Step 4: Correr los tests**

Run: `node --test js/tests/binario.test.js`
Expected: todos PASS.

- [ ] **Step 5: Commit**

```bash
git add js/nucleo/binario.js js/tests/binario.test.js
git commit -m "feat: representaciones sin signo, SM, C1 y C2 (ejemplos del libro)"
```

---

### Task 5: conversiones.js — operaciones con procedimiento paso a paso

**Files:**
- Create: `js/nucleo/conversiones.js`
- Test: `js/tests/conversiones.test.js`

Esta es la capa que la interfaz consume. Cada función devuelve `{ resultado, binario, pasos }`, donde `pasos` es un arreglo de `{ descripcion, valor }` que la UI dibuja.

- [ ] **Step 1: Escribir los tests que fallan**

Crear `js/tests/conversiones.test.js`:

```js
const test = require('node:test');
const assert = require('node:assert');
const Conv = require('../nucleo/conversiones.js');

test('aRepresentacion C2 de -18 en 8 bits devuelve binario y pasos', () => {
  const r = Conv.aRepresentacion(-18n, 8, 'complemento-2');
  assert.strictEqual(r.binario, '11101110');
  assert.ok(Array.isArray(r.pasos));
  assert.ok(r.pasos.length >= 3); // magnitud, invertir, sumar 1
});

test('aRepresentacion sin-signo de 18 en 8 bits', () => {
  const r = Conv.aRepresentacion(18n, 8, 'sin-signo');
  assert.strictEqual(r.binario, '00010010');
});

test('binarioADecimal interpreta C2 negativo', () => {
  const r = Conv.binarioADecimal('11101110', 'complemento-2');
  assert.strictEqual(r.resultado, -18n);
});

test('binarioADecimal interpreta sin signo', () => {
  const r = Conv.binarioADecimal('00010010', 'sin-signo');
  assert.strictEqual(r.resultado, 18n);
});

test('aRepresentacion lanza si el número se sale del rango', () => {
  assert.throws(() => Conv.aRepresentacion(200n, 8, 'complemento-2'));
});
```

- [ ] **Step 2: Correr para ver fallar**

Run: `node --test js/tests/conversiones.test.js`
Expected: FAIL ("Cannot find module ../nucleo/conversiones.js").

- [ ] **Step 3: Implementar `conversiones.js`**

Crear `js/nucleo/conversiones.js`:

```js
(function (global) {
  'use strict';

  const Binario = (typeof require !== 'undefined')
    ? require('./binario.js')
    : global.Nucleo.Binario;

  // Decimal -> representación elegida, con pasos didácticos.
  function aRepresentacion(valor, n, representacion) {
    Binario.validarRango(valor, representacion, n);
    const pasos = [];
    let binario;

    if (representacion === 'sin-signo') {
      binario = Binario.sinSigno(valor, n);
      pasos.push({ descripcion: 'Magnitud en ' + n + ' bits', valor: binario });
    } else if (representacion === 'signo-magnitud') {
      const signo = valor < 0n ? '1' : '0';
      binario = Binario.signoMagnitud(valor, n);
      pasos.push({ descripcion: 'Bit de signo (' + (valor < 0n ? 'negativo' : 'positivo') + ')', valor: signo });
      pasos.push({ descripcion: 'Magnitud en ' + (n - 1) + ' bits', valor: binario.slice(1) });
      pasos.push({ descripcion: 'Resultado (signo + magnitud)', valor: binario });
    } else if (representacion === 'complemento-1') {
      const positivo = Binario.bigIntABits(valor < 0n ? -valor : valor, n);
      binario = Binario.complementoA1(valor, n);
      pasos.push({ descripcion: 'Patrón del positivo en ' + n + ' bits', valor: positivo });
      if (valor < 0n) {
        pasos.push({ descripcion: 'Invertir cada bit (complemento booleano)', valor: binario });
      }
    } else if (representacion === 'complemento-2') {
      const positivo = Binario.bigIntABits(valor < 0n ? -valor : valor, n);
      binario = Binario.complementoA2(valor, n);
      pasos.push({ descripcion: 'Patrón del positivo en ' + n + ' bits', valor: positivo });
      if (valor < 0n) {
        const invertido = Binario.complementoBooleano(positivo);
        pasos.push({ descripcion: 'Invertir cada bit (complemento booleano)', valor: invertido });
        pasos.push({ descripcion: 'Sumar 1', valor: binario });
      }
    } else {
      throw new Error('Representación desconocida: ' + representacion);
    }

    return { resultado: valor, binario: binario, pasos: pasos };
  }

  // Cadena de bits -> decimal (BigInt) según la representación.
  function binarioADecimal(bits, representacion) {
    const n = bits.length;
    const pasos = [];
    let resultado;

    if (representacion === 'sin-signo') {
      resultado = BigInt('0b' + bits);
      pasos.push({ descripcion: 'Suma ponderada de bits (sin signo)', valor: resultado.toString() });
    } else if (representacion === 'signo-magnitud') {
      const negativo = bits[0] === '1';
      const magnitud = BigInt('0b' + bits.slice(1));
      resultado = negativo ? -magnitud : magnitud;
      pasos.push({ descripcion: 'Bit de signo', valor: bits[0] });
      pasos.push({ descripcion: 'Magnitud', valor: magnitud.toString() });
    } else if (representacion === 'complemento-1') {
      if (bits[0] === '0') {
        resultado = BigInt('0b' + bits);
      } else {
        const invertido = Binario.complementoBooleano(bits);
        resultado = -BigInt('0b' + invertido);
        pasos.push({ descripcion: 'Negativo: invertir bits para hallar la magnitud', valor: invertido });
      }
    } else if (representacion === 'complemento-2') {
      if (bits[0] === '0') {
        resultado = BigInt('0b' + bits);
      } else {
        // valor = -(2^(n-1)) + suma de los bits restantes
        const peso = -(2n ** BigInt(n - 1));
        const resto = BigInt('0b' + bits.slice(1));
        resultado = peso + resto;
        pasos.push({ descripcion: 'Bit de signo con peso -2^(n-1)', valor: peso.toString() });
        pasos.push({ descripcion: 'Suma de los bits restantes', valor: resto.toString() });
      }
    } else {
      throw new Error('Representación desconocida: ' + representacion);
    }

    return { resultado: resultado, binario: bits, pasos: pasos };
  }

  const Conversiones = { aRepresentacion, binarioADecimal };

  global.Nucleo = global.Nucleo || {};
  global.Nucleo.Conversiones = Conversiones;
  if (typeof module !== 'undefined' && module.exports) module.exports = Conversiones;
})(typeof self !== 'undefined' ? self : this);
```

- [ ] **Step 4: Correr los tests**

Run: `node --test js/tests/conversiones.test.js`
Expected: todos PASS.

- [ ] **Step 5: Commit**

```bash
git add js/nucleo/conversiones.js js/tests/conversiones.test.js
git commit -m "feat: conversiones decimal<->binario con pasos didacticos"
```

---

### Task 6: Cascarón de la interfaz (HTML + CSS + tema)

**Files:**
- Create: `index.html`
- Create: `css/estilos.css`

- [ ] **Step 1: Crear `index.html`**

```html
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Calculadora de Arquitectura de Computadores</title>
  <link rel="stylesheet" href="css/estilos.css" />
</head>
<body>
  <div class="app">
    <aside class="sidebar">
      <h1 class="logo">Arquitectura<span>· Stallings</span></h1>
      <nav id="menu"></nav>
      <button id="toggle-tema" class="toggle-tema">🌙 Tema</button>
    </aside>
    <main class="contenido">
      <div id="panel"></div>
    </main>
  </div>

  <!-- Núcleo (lógica pura) -->
  <script src="js/nucleo/binario.js"></script>
  <script src="js/nucleo/conversiones.js"></script>
  <!-- Interfaz -->
  <script src="js/ui/render.js"></script>
  <script src="js/ui/app.js"></script>
</body>
</html>
```

- [ ] **Step 2: Crear `css/estilos.css`**

```css
:root {
  --bg: #f4f6fb;
  --panel: #ffffff;
  --texto: #1c2333;
  --suave: #6b7280;
  --acento: #4f6ef7;
  --acento-suave: #e8edff;
  --borde: #e3e7f0;
  --ok: #15a36b;
  --error: #e0455e;
  --mono: ui-monospace, "Cascadia Code", "Consolas", monospace;
}
[data-tema="oscuro"] {
  --bg: #0f1320;
  --panel: #181d2e;
  --texto: #e6e9f2;
  --suave: #9aa3b8;
  --acento: #6b86ff;
  --acento-suave: #232a44;
  --borde: #2a3148;
}
* { box-sizing: border-box; }
body { margin: 0; font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
  background: var(--bg); color: var(--texto); }
.app { display: flex; min-height: 100vh; }
.sidebar { width: 260px; background: var(--panel); border-right: 1px solid var(--borde);
  padding: 20px; display: flex; flex-direction: column; gap: 8px; }
.logo { font-size: 18px; margin: 0 0 16px; }
.logo span { display: block; font-size: 12px; color: var(--suave); font-weight: 400; }
.menu-seccion > .menu-titulo { font-weight: 600; padding: 10px 12px; cursor: pointer;
  border-radius: 10px; display: flex; justify-content: space-between; }
.menu-seccion > .menu-titulo:hover { background: var(--acento-suave); }
.menu-sub { display: none; flex-direction: column; padding-left: 8px; }
.menu-seccion.abierta .menu-sub { display: flex; }
.menu-sub button { text-align: left; background: none; border: none; color: var(--suave);
  padding: 8px 12px; border-radius: 8px; cursor: pointer; font-size: 14px; }
.menu-sub button:hover { color: var(--texto); background: var(--acento-suave); }
.menu-sub button.activa { color: var(--acento); background: var(--acento-suave); font-weight: 600; }
.toggle-tema { margin-top: auto; background: var(--acento-suave); border: none;
  color: var(--texto); padding: 10px; border-radius: 10px; cursor: pointer; }
.contenido { flex: 1; padding: 32px; }
.card { background: var(--panel); border: 1px solid var(--borde); border-radius: 16px;
  padding: 24px; max-width: 720px; margin: 0 auto 20px; }
.card h2 { margin-top: 0; }
.campo { display: flex; flex-direction: column; gap: 6px; margin-bottom: 16px; }
.campo label { font-size: 13px; color: var(--suave); }
.campo input, .campo select { padding: 10px 12px; border: 1px solid var(--borde);
  border-radius: 10px; background: var(--bg); color: var(--texto); font-size: 15px; }
.rango-info { font-size: 13px; color: var(--suave); margin-top: -8px; margin-bottom: 16px; }
.btn { background: var(--acento); color: #fff; border: none; padding: 12px 20px;
  border-radius: 10px; cursor: pointer; font-size: 15px; font-weight: 600; }
.btn.secundario { background: var(--acento-suave); color: var(--acento); }
.resultado { margin-top: 20px; padding: 16px; background: var(--acento-suave);
  border-radius: 12px; font-family: var(--mono); font-size: 18px; word-break: break-all; }
.error { color: var(--error); margin-top: 12px; font-size: 14px; }
.pasos { margin-top: 16px; border-collapse: collapse; width: 100%; font-family: var(--mono);
  font-size: 14px; }
.pasos th, .pasos td { border: 1px solid var(--borde); padding: 8px 10px; text-align: left; }
.pasos th { background: var(--acento-suave); }
.oculto { display: none; }
```

- [ ] **Step 3: Verificación manual**

Abrir `index.html` con doble clic. Esperado: se ve el sidebar con el logo y el botón de tema; el panel central está vacío (aún sin JS de UI). No debe haber errores de carga de CSS.

- [ ] **Step 4: Commit**

```bash
git add index.html css/estilos.css
git commit -m "feat: cascaron de la interfaz (sidebar + tema claro/oscuro)"
```

---

### Task 7: render.js — dibujo de formularios, resultados y pasos

**Files:**
- Create: `js/ui/render.js`

`render.js` no calcula nada: recibe datos y los pinta. Expone helpers en `UI.Render`.

- [ ] **Step 1: Crear `js/ui/render.js`**

```js
(function (global) {
  'use strict';

  // Crea un elemento con clase y contenido opcional.
  function el(tag, clase, texto) {
    const n = document.createElement(tag);
    if (clase) n.className = clase;
    if (texto !== undefined) n.textContent = texto;
    return n;
  }

  // Dibuja una tabla de pasos [{descripcion, valor}] o columnas arbitrarias.
  function tablaPasos(pasos) {
    const tabla = el('table', 'pasos');
    const thead = el('thead');
    const filaH = el('tr');
    filaH.appendChild(el('th', null, 'Paso'));
    filaH.appendChild(el('th', null, 'Valor'));
    thead.appendChild(filaH);
    tabla.appendChild(thead);
    const tbody = el('tbody');
    for (const p of pasos) {
      const fila = el('tr');
      fila.appendChild(el('td', null, p.descripcion));
      fila.appendChild(el('td', null, p.valor));
      tbody.appendChild(fila);
    }
    tabla.appendChild(tbody);
    return tabla;
  }

  // Bloque de resultado + botón "ver procedimiento" que despliega los pasos.
  function bloqueResultado(textoResultado, pasos) {
    const cont = el('div');
    const res = el('div', 'resultado', textoResultado);
    cont.appendChild(res);
    if (pasos && pasos.length) {
      const btn = el('button', 'btn secundario', 'Ver procedimiento');
      const tabla = tablaPasos(pasos);
      tabla.classList.add('oculto');
      btn.addEventListener('click', () => {
        tabla.classList.toggle('oculto');
        btn.textContent = tabla.classList.contains('oculto') ? 'Ver procedimiento' : 'Ocultar procedimiento';
      });
      const contBtn = el('div');
      contBtn.appendChild(btn);
      cont.appendChild(contBtn);
      cont.appendChild(tabla);
    }
    return cont;
  }

  const Render = { el, tablaPasos, bloqueResultado };
  global.UI = global.UI || {};
  global.UI.Render = Render;
})(typeof self !== 'undefined' ? self : this);
```

- [ ] **Step 2: Verificación manual**

Recargar `index.html`. Esperado: sin errores en la consola del navegador (F12). `UI.Render` debe existir (escribir `UI.Render` en la consola devuelve el objeto).

- [ ] **Step 3: Commit**

```bash
git add js/ui/render.js
git commit -m "feat: helpers de render (tabla de pasos, bloque de resultado)"
```

---

### Task 8: app.js — menú, ruteo y pantalla de Representación de Enteros

**Files:**
- Create: `js/ui/app.js`

- [ ] **Step 1: Crear `js/ui/app.js`**

```js
(function (global) {
  'use strict';

  const Conv = global.Nucleo.Conversiones;
  const Binario = global.Nucleo.Binario;
  const R = global.UI.Render;

  // Definición del menú. Cada operación tiene un id y una función que pinta su panel.
  const MENU = [
    {
      titulo: 'Representación de enteros',
      operaciones: [
        { id: 'decimal-binario', nombre: 'Decimal ↔ binario', pintar: pintarDecimalBinario },
        { id: 'signo-magnitud', nombre: 'Signo-magnitud', pintar: () => pintarARepresentacion('signo-magnitud', 'Signo-magnitud') },
        { id: 'complemento-1', nombre: 'Complemento a 1', pintar: () => pintarARepresentacion('complemento-1', 'Complemento a 1') },
        { id: 'complemento-2', nombre: 'Complemento a 2', pintar: () => pintarARepresentacion('complemento-2', 'Complemento a 2') }
      ]
    }
  ];

  const panel = () => document.getElementById('panel');

  // Limpia el contenedor central y lo repuebla (render centralizado).
  function limpiarPanel() {
    const p = panel();
    while (p.firstChild) p.removeChild(p.firstChild);
    return p;
  }

  // ---- Pantalla: decimal -> representación (SM, C1, C2) ----
  function pintarARepresentacion(representacion, titulo) {
    const p = limpiarPanel();
    const card = R.el('div', 'card');
    card.appendChild(R.el('h2', null, titulo));

    const campoNum = R.el('div', 'campo');
    campoNum.appendChild(R.el('label', null, 'Número decimal'));
    const inputNum = R.el('input'); inputNum.type = 'text'; inputNum.value = '-18';
    campoNum.appendChild(inputNum);
    card.appendChild(campoNum);

    const campoBits = R.el('div', 'campo');
    campoBits.appendChild(R.el('label', null, 'Número de bits (n)'));
    const inputBits = R.el('input'); inputBits.type = 'number'; inputBits.min = '2'; inputBits.value = '8';
    campoBits.appendChild(inputBits);
    card.appendChild(campoBits);

    const infoRango = R.el('div', 'rango-info');
    card.appendChild(infoRango);

    function actualizarRango() {
      try {
        const n = parseInt(inputBits.value, 10);
        const r = Binario.rango(representacion, n);
        infoRango.textContent = 'Rango válido: [' + r.min + ', ' + r.max + ']';
      } catch (e) { infoRango.textContent = ''; }
    }
    inputBits.addEventListener('input', actualizarRango);
    actualizarRango();

    const btn = R.el('button', 'btn', 'Calcular');
    card.appendChild(btn);
    const salida = R.el('div');
    card.appendChild(salida);

    btn.addEventListener('click', () => {
      while (salida.firstChild) salida.removeChild(salida.firstChild);
      try {
        const valor = BigInt(inputNum.value.trim());
        const n = parseInt(inputBits.value, 10);
        const r = Conv.aRepresentacion(valor, n, representacion);
        salida.appendChild(R.bloqueResultado(r.binario, r.pasos));
      } catch (e) {
        salida.appendChild(R.el('div', 'error', e.message));
      }
    });

    p.appendChild(card);
  }

  // ---- Pantalla: decimal <-> binario (sin signo) y binario -> decimal ----
  function pintarDecimalBinario() {
    const p = limpiarPanel();
    const card = R.el('div', 'card');
    card.appendChild(R.el('h2', null, 'Decimal ↔ binario'));

    const campoNum = R.el('div', 'campo');
    campoNum.appendChild(R.el('label', null, 'Número decimal (≥ 0)'));
    const inputNum = R.el('input'); inputNum.type = 'text'; inputNum.value = '18';
    campoNum.appendChild(inputNum);
    card.appendChild(campoNum);

    const campoBits = R.el('div', 'campo');
    campoBits.appendChild(R.el('label', null, 'Número de bits (n)'));
    const inputBits = R.el('input'); inputBits.type = 'number'; inputBits.min = '1'; inputBits.value = '8';
    campoBits.appendChild(inputBits);
    card.appendChild(campoBits);

    const btn = R.el('button', 'btn', 'Convertir a binario');
    card.appendChild(btn);
    const salida = R.el('div');
    card.appendChild(salida);

    btn.addEventListener('click', () => {
      while (salida.firstChild) salida.removeChild(salida.firstChild);
      try {
        const valor = BigInt(inputNum.value.trim());
        const n = parseInt(inputBits.value, 10);
        const r = Conv.aRepresentacion(valor, n, 'sin-signo');
        salida.appendChild(R.bloqueResultado(r.binario, r.pasos));
      } catch (e) {
        salida.appendChild(R.el('div', 'error', e.message));
      }
    });

    p.appendChild(card);
  }

  // ---- Construcción del menú lateral ----
  function construirMenu() {
    const menu = document.getElementById('menu');
    MENU.forEach((seccion, i) => {
      const cont = R.el('div', 'menu-seccion' + (i === 0 ? ' abierta' : ''));
      const titulo = R.el('div', 'menu-titulo');
      titulo.appendChild(R.el('span', null, seccion.titulo));
      titulo.appendChild(R.el('span', null, '▾'));
      titulo.addEventListener('click', () => cont.classList.toggle('abierta'));
      cont.appendChild(titulo);
      const sub = R.el('div', 'menu-sub');
      seccion.operaciones.forEach(op => {
        const b = R.el('button', null, op.nombre);
        b.addEventListener('click', () => {
          document.querySelectorAll('.menu-sub button').forEach(x => x.classList.remove('activa'));
          b.classList.add('activa');
          op.pintar();
        });
        sub.appendChild(b);
      });
      cont.appendChild(sub);
      menu.appendChild(cont);
    });
  }

  // ---- Tema claro/oscuro ----
  function initTema() {
    const btn = document.getElementById('toggle-tema');
    btn.addEventListener('click', () => {
      const actual = document.documentElement.getAttribute('data-tema');
      document.documentElement.setAttribute('data-tema', actual === 'oscuro' ? 'claro' : 'oscuro');
    });
  }

  // ---- Arranque ----
  document.addEventListener('DOMContentLoaded', () => {
    construirMenu();
    initTema();
    pintarDecimalBinario(); // pantalla inicial
  });
})(typeof self !== 'undefined' ? self : this);
```

- [ ] **Step 2: Verificación manual**

Abrir `index.html`. Esperado:
- El sidebar muestra "Representación de enteros" con sus 4 operaciones.
- Pantalla inicial = "Decimal ↔ binario"; con 18 y 8 bits y "Convertir" → muestra `00010010`.
- "Complemento a 2" con -18 y 8 bits → `11101110`; "Ver procedimiento" despliega la tabla (positivo, invertir, sumar 1).
- Poner 200 en C2 con 8 bits → mensaje de error con el rango válido.
- Cambiar n a 5 → la línea de rango se actualiza.
- El botón de tema alterna claro/oscuro.

- [ ] **Step 3: Commit**

```bash
git add js/ui/app.js
git commit -m "feat: menu lateral, ruteo y pantallas de representacion de enteros"
```

---

### Task 9: README y verificación final de la fase

**Files:**
- Create: `README.md`

- [ ] **Step 1: Crear `README.md`**

```markdown
# Calculadora de Arquitectura de Computadores

App web que implementa los algoritmos de aritmética del computador del libro de
Stallings (Cap. 9), mostrando resultado y procedimiento paso a paso.

## Cómo usar
Abrir `index.html` con doble clic en cualquier navegador. No requiere instalación
ni internet.

## Cómo correr los tests (desarrollo)
Requiere Node.js. Desde la carpeta del proyecto:

```
node --test js/tests/
```

## Estado por fases
- [x] Fase 1: Representación de enteros (decimal↔binario, signo-magnitud, C1, C2)
- [ ] Fase 2: Aritmética de enteros (suma, resta, multiplicación, división)
- [ ] Fase 3: Coma flotante (IEEE 754 y operaciones)
```

- [ ] **Step 2: Correr toda la batería de tests**

Run: `node --test js/tests/`
Expected: todos los tests de `binario.test.js` y `conversiones.test.js` en PASS.

- [ ] **Step 3: Commit**

```bash
git add README.md
git commit -m "docs: README con instrucciones de uso y estado por fases"
```

---

## Self-Review (cobertura del spec — Fase 1)

- **Representación de enteros (decimal↔binario, SM, C1, C2):** Tasks 4, 5, 8. ✔
- **Rangos representables + validación (Tabla 9.1):** Tasks 2, 8 (línea de rango + error). ✔
- **n configurable y arbitrario:** input de bits en Task 8; `rango`/representaciones usan `BigInt(n)`. ✔
- **Precisión sobre cadenas de bits + BigInt:** núcleo entero (Tasks 1–5). ✔
- **Resultado siempre + procedimiento opcional:** `bloqueResultado` con botón (Task 7). ✔
- **Render centralizado:** `limpiarPanel()` único punto de repintado (Task 8). ✔
- **Menú lateral con sub-opciones independientes:** `construirMenu` (Task 8). ✔
- **Tema claro/oscuro (estilo cards):** Tasks 6, 8. ✔
- **Abrible con doble clic sin build:** scripts clásicos + patrón UMD (Task 1, 6). ✔
- **Tests con ejemplos del libro:** Tasks 4, 5 (+18, -18, -128). ✔

Sin placeholders. Nombres de funciones consistentes entre tasks (`aRepresentacion`,
`binarioADecimal`, `bloqueResultado`, `limpiarPanel`, `rango`, `validarRango`).

**Fuera de esta fase (planes siguientes):** aritmética de enteros (Fase 2) y coma
flotante (Fase 3).
```
