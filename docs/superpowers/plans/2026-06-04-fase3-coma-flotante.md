# Fase 3 — Coma Flotante (IEEE 754) — Plan de Implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Añadir la sección "Coma flotante" (§9.4 y §9.5 de Stallings): conversión de un decimal a IEEE 754 (simple 32 bits y doble 64 bits) mostrando todo el proceso, y las operaciones suma, resta, multiplicación y división en coma flotante (entrada en decimal puro, con el procedimiento de alineación/normalización/redondeo).

**Architecture:** Continúa la arquitectura del proyecto. Núcleo nuevo en `js/nucleo/flotante.js` (patrón UMD). Como un `Number` de JS ya es un IEEE 754 de 64 bits, el patrón de bits exacto se obtiene con `DataView` (32 y 64 bits) y `Math.fround` (para redondear operandos/resultados a precisión simple). Los pasos didácticos (signo, magnitud en binario, normalización, exponente sesgado, alineación) se construyen a partir de los campos reales del patrón, garantizando que lo mostrado coincide con el estándar. La UI extiende el menú lateral con una nueva sección de 5 pantallas.

**Tech Stack:** HTML + CSS + JavaScript vanilla. Tests con `node --test js/tests/*.test.js`.

**Recordatorio del patrón UMD** (todo `js/nucleo/`):

```js
(function (global) {
  'use strict';
  // ... definiciones ...
  const API = { /* públicas */ };
  global.Nucleo = global.Nucleo || {};
  global.Nucleo.NombreModulo = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof self !== 'undefined' ? self : this);
```

---

## Estructura de archivos (esta fase)

```
js/nucleo/
  └── flotante.js        # Crear: aIEEE754, operar
js/tests/
  └── flotante.test.js   # Crear
js/ui/
  └── app.js             # Modificar: nueva sección de menú + 5 pantallas
index.html               # Modificar: cargar flotante.js
README.md                # Modificar: marcar Fase 3
```

---

### Task 1: flotante.js — conversión decimal → IEEE 754

**Files:**
- Create: `js/nucleo/flotante.js`
- Test: `js/tests/flotante.test.js`

- [ ] **Step 1: Escribir los tests que fallan (patrones conocidos)**

Crear `js/tests/flotante.test.js`:

```js
const test = require('node:test');
const assert = require('node:assert');
const F = require('../nucleo/flotante.js');

test('aIEEE754 de 1.0 simple', () => {
  const r = F.aIEEE754('1', 'simple');
  assert.strictEqual(r.patron.length, 32);
  assert.strictEqual(r.signo, '0');
  assert.strictEqual(r.exp, '01111111');
  assert.strictEqual(r.mantisa, '0'.repeat(23));
});

test('aIEEE754 de -118.625 simple (1 10000101 1101101010...)', () => {
  const r = F.aIEEE754('-118.625', 'simple');
  assert.strictEqual(r.signo, '1');
  assert.strictEqual(r.exp, '10000101');
  assert.strictEqual(r.mantisa, '11011010100000000000000');
  assert.strictEqual(r.patron, '11000010111011010100000000000000');
});

test('aIEEE754 de 0 simple es todo ceros', () => {
  const r = F.aIEEE754('0', 'simple');
  assert.strictEqual(r.patron, '0'.repeat(32));
});

test('aIEEE754 de 1.0 doble', () => {
  const r = F.aIEEE754('1', 'doble');
  assert.strictEqual(r.patron.length, 64);
  assert.strictEqual(r.exp, '01111111111');
  assert.strictEqual(r.mantisa, '0'.repeat(52));
});

test('aIEEE754 rechaza un número inválido', () => {
  assert.throws(() => F.aIEEE754('abc', 'simple'));
});
```

- [ ] **Step 2: Correr para ver fallar**

Run: `node --test js/tests/flotante.test.js`
Expected: FAIL ("Cannot find module ../nucleo/flotante.js").

- [ ] **Step 3: Implementar `aIEEE754`**

Crear `js/nucleo/flotante.js`:

```js
(function (global) {
  'use strict';

  // Separa un patrón de bits en signo, exponente y mantisa según el tamaño.
  function descomponer(patron, bits) {
    if (bits === 32) {
      return { signo: patron[0], exp: patron.slice(1, 9), mantisa: patron.slice(9), sesgo: 127 };
    }
    return { signo: patron[0], exp: patron.slice(1, 12), mantisa: patron.slice(12), sesgo: 1023 };
  }

  // Decimal -> patrón IEEE 754. precision: 'simple' (32 bits) o 'doble' (64 bits).
  function aIEEE754(decimalStr, precision) {
    const bits = precision === 'doble' ? 64 : 32;
    const num = Number(decimalStr);
    if (Number.isNaN(num)) throw new Error('Número inválido: ' + decimalStr);
    const stored = bits === 32 ? Math.fround(num) : num;

    const buf = new ArrayBuffer(8);
    const dv = new DataView(buf);
    let patron;
    if (bits === 32) {
      dv.setFloat32(0, num);
      patron = dv.getUint32(0).toString(2).padStart(32, '0');
    } else {
      dv.setFloat64(0, num);
      const hi = dv.getUint32(0).toString(2).padStart(32, '0');
      const lo = dv.getUint32(4).toString(2).padStart(32, '0');
      patron = hi + lo;
    }

    const campos = descomponer(patron, bits);
    const eReal = parseInt(campos.exp, 2) - campos.sesgo;

    // Magnitud en binario (ilustrativo).
    const abs = Math.abs(stored);
    const enteroParte = Math.trunc(abs);
    let fracParte = abs - enteroParte;
    let fracBin = '';
    let guard = 0;
    const maxFrac = bits === 32 ? 26 : 55;
    while (fracParte > 0 && guard < maxFrac) {
      fracParte *= 2;
      const bit = Math.floor(fracParte);
      fracBin += bit;
      fracParte -= bit;
      guard++;
    }
    const binarioMagnitud = enteroParte.toString(2) + (fracBin ? '.' + fracBin : '');

    const pasos = [
      { descripcion: 'Signo', valor: campos.signo === '1' ? 'negativo (1)' : 'positivo (0)' },
      { descripcion: 'Magnitud en binario', valor: binarioMagnitud },
      { descripcion: 'Forma normalizada', valor: stored === 0 ? '0 (cero exacto)' : '1.' + campos.mantisa + ' × 2^' + eReal },
      { descripcion: 'Exponente real E = ' + eReal + ' → sesgado = E + ' + campos.sesgo, valor: campos.exp + ' (' + parseInt(campos.exp, 2) + ')' },
      { descripcion: 'Mantisa (tras el 1 implícito)', valor: campos.mantisa },
      { descripcion: 'Patrón IEEE 754 (' + bits + ' bits)', valor: patron }
    ];

    return {
      patron, signo: campos.signo, exp: campos.exp, mantisa: campos.mantisa,
      sesgo: campos.sesgo, bits, valor: stored, pasos
    };
  }

  const Flotante = { aIEEE754 };

  global.Nucleo = global.Nucleo || {};
  global.Nucleo.Flotante = Flotante;
  if (typeof module !== 'undefined' && module.exports) module.exports = Flotante;
})(typeof self !== 'undefined' ? self : this);
```

- [ ] **Step 4: Correr los tests**

Run: `node --test js/tests/flotante.test.js`
Expected: 5 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add js/nucleo/flotante.js js/tests/flotante.test.js
git commit -m "feat: conversion decimal a IEEE 754 (simple y doble)"
```

(Cada commit termina con línea en blanco y `Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>`. Usa `git -c user.name="diego" -c user.email="dr734537@gmail.com" commit`.)

---

### Task 2: flotante.js — operaciones (suma, resta, multiplicación, división)

**Files:**
- Modify: `js/nucleo/flotante.js`
- Test: `js/tests/flotante.test.js`

- [ ] **Step 1: Escribir los tests que fallan**

Añadir a `js/tests/flotante.test.js`:

```js
test('operar suma 0.5 + 0.25 = 0.75 (simple)', () => {
  const r = F.operar('0.5', '0.25', 'suma', 'simple');
  assert.strictEqual(r.valor, 0.75);
  assert.strictEqual(r.resultadoInfo.exp, '01111110');
});

test('operar resta 1 - 0.25 = 0.75 (simple)', () => {
  assert.strictEqual(F.operar('1', '0.25', 'resta', 'simple').valor, 0.75);
});

test('operar mult 1.5 × 2 = 3 (simple)', () => {
  assert.strictEqual(F.operar('1.5', '2', 'mult', 'simple').valor, 3);
});

test('operar div 1 ÷ 2 = 0.5 (simple)', () => {
  assert.strictEqual(F.operar('1', '2', 'div', 'simple').valor, 0.5);
});

test('operar mult en doble 0.1 × 10 ≈ 1', () => {
  const r = F.operar('0.1', '10', 'mult', 'doble');
  assert.ok(Math.abs(r.valor - 1) < 1e-9);
});

test('operar devuelve pasos y patrón del resultado', () => {
  const r = F.operar('0.5', '0.25', 'suma', 'simple');
  assert.ok(Array.isArray(r.pasos));
  assert.strictEqual(r.patron.length, 32);
});
```

- [ ] **Step 2: Correr para ver fallar**

Run: `node --test js/tests/flotante.test.js`
Expected: FAIL ("F.operar is not a function").

- [ ] **Step 3: Implementar `operar`**

En `js/nucleo/flotante.js`, añadir antes de `const Flotante = { aIEEE754 };`:

```js
  // Operación en coma flotante. operacion: 'suma' | 'resta' | 'mult' | 'div'.
  function operar(aStr, bStr, operacion, precision) {
    const bits = precision === 'doble' ? 64 : 32;
    let a = Number(aStr), b = Number(bStr);
    if (Number.isNaN(a) || Number.isNaN(b)) throw new Error('Número inválido');
    if (bits === 32) { a = Math.fround(a); b = Math.fround(b); }

    let res, simbolo;
    switch (operacion) {
      case 'suma': res = a + b; simbolo = '+'; break;
      case 'resta': res = a - b; simbolo = '−'; break;
      case 'mult': res = a * b; simbolo = '×'; break;
      case 'div': res = a / b; simbolo = '÷'; break;
      default: throw new Error('Operación desconocida: ' + operacion);
    }
    if (bits === 32) res = Math.fround(res);

    const infoA = aIEEE754(String(a), precision);
    const infoB = aIEEE754(String(b), precision);
    const infoR = aIEEE754(String(res), precision);
    const expA = parseInt(infoA.exp, 2) - infoA.sesgo;
    const expB = parseInt(infoB.exp, 2) - infoB.sesgo;

    const pasos = [
      { descripcion: 'Operando A = ' + a, valor: infoA.signo + ' | ' + infoA.exp + ' | ' + infoA.mantisa },
      { descripcion: 'Operando B = ' + b, valor: infoB.signo + ' | ' + infoB.exp + ' | ' + infoB.mantisa }
    ];
    if (operacion === 'suma' || operacion === 'resta') {
      const d = Math.abs(expA - expB);
      pasos.push({ descripcion: 'Alinear exponentes (A=' + expA + ', B=' + expB + ')', valor: 'desplazar la mantisa menor ' + d + ' bit(s) a la derecha' });
      pasos.push({ descripcion: 'Operar significandos (' + simbolo + ') y normalizar', valor: '' });
    } else if (operacion === 'mult') {
      pasos.push({ descripcion: 'Sumar exponentes y restar el sesgo', valor: expA + ' + ' + expB + ' = ' + (expA + expB) });
      pasos.push({ descripcion: 'Multiplicar significandos (signo = XOR de signos)', valor: '' });
    } else {
      pasos.push({ descripcion: 'Restar exponentes y sumar el sesgo', valor: expA + ' − ' + expB + ' = ' + (expA - expB) });
      pasos.push({ descripcion: 'Dividir significandos (signo = XOR de signos)', valor: '' });
    }
    pasos.push({ descripcion: 'Resultado normalizado y redondeado', valor: infoR.signo + ' | ' + infoR.exp + ' | ' + infoR.mantisa });
    pasos.push({ descripcion: 'Patrón IEEE 754 del resultado', valor: infoR.patron });

    return { patron: infoR.patron, valor: res, simbolo, operandoA: infoA, operandoB: infoB, resultadoInfo: infoR, pasos };
  }
```

Y actualizar el objeto público:

```js
  const Flotante = { aIEEE754, operar };
```

- [ ] **Step 4: Correr los tests**

Run: `node --test js/tests/flotante.test.js`
Expected: todos PASS (11 en total).

- [ ] **Step 5: Commit**

```bash
git add js/nucleo/flotante.js js/tests/flotante.test.js
git commit -m "feat: operaciones en coma flotante (suma, resta, mult, div)"
```

---

### Task 3: index.html + app.js — sección "Coma flotante" (5 pantallas)

**Files:**
- Modify: `index.html`
- Modify: `js/ui/app.js`

- [ ] **Step 1: Cargar el script en `index.html`**

En `index.html`, en el bloque de scripts del núcleo, después de la línea de `division.js`, añadir:

```html
  <script src="js/nucleo/flotante.js"></script>
```

El orden final del bloque núcleo: `binario.js`, `conversiones.js`, `aritmetica.js`, `division.js`, `flotante.js`, y luego los de UI.

- [ ] **Step 2: Añadir la referencia al núcleo en `app.js`**

En `js/ui/app.js`, debajo de la línea `const Div = global.Nucleo.Division;`, añadir:

```js
  const Flot = global.Nucleo.Flotante;
```

- [ ] **Step 3: Añadir la nueva sección al array `MENU`**

En `js/ui/app.js`, dentro del array `MENU`, después del objeto de "Aritmética de enteros" (añadir una coma tras su `}` de cierre), insertar:

```js
    {
      titulo: 'Coma flotante',
      operaciones: [
        { id: 'ieee', nombre: 'Conversión IEEE 754', pintar: pintarConversionFloat },
        { id: 'fsuma', nombre: 'Suma', pintar: () => pintarOperacionFloat('suma', 'Suma en coma flotante') },
        { id: 'fresta', nombre: 'Resta', pintar: () => pintarOperacionFloat('resta', 'Resta en coma flotante') },
        { id: 'fmult', nombre: 'Multiplicación', pintar: () => pintarOperacionFloat('mult', 'Multiplicación en coma flotante') },
        { id: 'fdiv', nombre: 'División', pintar: () => pintarOperacionFloat('div', 'División en coma flotante') }
      ]
    }
```

- [ ] **Step 4: Añadir las funciones de pantalla en `app.js`**

En `js/ui/app.js`, antes de la sección `// ---- Construcción del menú lateral ----`, añadir:

```js
  // Helper: añade un selector de precisión (simple/doble) a una card. Devuelve el <select>.
  function selectorPrecision(card) {
    const campo = R.el('div', 'campo');
    campo.appendChild(R.el('label', null, 'Precisión'));
    const sel = R.el('select');
    const o1 = R.el('option', null, 'Simple (32 bits)'); o1.value = 'simple';
    const o2 = R.el('option', null, 'Doble (64 bits)'); o2.value = 'doble';
    sel.appendChild(o1); sel.appendChild(o2);
    campo.appendChild(sel);
    card.appendChild(campo);
    return sel;
  }

  // ---- Conversión IEEE 754 ----
  function pintarConversionFloat() {
    const p = limpiarPanel();
    const card = R.el('div', 'card');
    card.appendChild(R.el('h2', null, 'Conversión IEEE 754'));
    const inNum = campoTexto(card, 'Número decimal (ej. -118.625)', '-118.625');
    const sel = selectorPrecision(card);
    const btn = R.el('button', 'btn', 'Convertir');
    card.appendChild(btn);
    const salida = R.el('div');
    card.appendChild(salida);
    btn.addEventListener('click', () => {
      while (salida.firstChild) salida.removeChild(salida.firstChild);
      try {
        const r = Flot.aIEEE754(inNum.value.trim(), sel.value);
        const texto = r.signo + ' | ' + r.exp + ' | ' + r.mantisa + '   =   ' + r.valor;
        salida.appendChild(R.bloqueResultado(texto, r.pasos));
      } catch (e) {
        salida.appendChild(R.el('div', 'error', e.message));
      }
    });
    p.appendChild(card);
  }

  // ---- Operaciones en coma flotante ----
  function pintarOperacionFloat(operacion, titulo) {
    const p = limpiarPanel();
    const card = R.el('div', 'card');
    card.appendChild(R.el('h2', null, titulo));
    const inA = campoTexto(card, 'Operando A', '0.5');
    const inB = campoTexto(card, 'Operando B', '0.25');
    const sel = selectorPrecision(card);
    const btn = R.el('button', 'btn', 'Calcular');
    card.appendChild(btn);
    const salida = R.el('div');
    card.appendChild(salida);
    btn.addEventListener('click', () => {
      while (salida.firstChild) salida.removeChild(salida.firstChild);
      try {
        const r = Flot.operar(inA.value.trim(), inB.value.trim(), operacion, sel.value);
        const texto = 'Resultado: ' + r.valor + '   ·   patrón: ' + r.patron;
        salida.appendChild(R.bloqueResultado(texto, r.pasos));
      } catch (e) {
        salida.appendChild(R.el('div', 'error', e.message));
      }
    });
    p.appendChild(card);
  }
```

- [ ] **Step 5: Verificación manual**

Abrir `index.html`. Esperado:
- El menú tiene 3 secciones; "Coma flotante" con 5 operaciones.
- **Conversión IEEE 754**: `-118.625` simple → `1 | 10000101 | 11011010100000000000000`; "Ver procedimiento" muestra signo, magnitud en binario (`1110110.101`), normalización, exponente sesgado, mantisa y patrón.
- **Suma**: `0.5 + 0.25` simple → `0.75`; pasos con alineación de exponentes.
- **Multiplicación**: `1.5 × 2` → `3`.
- **División**: `1 ÷ 2` → `0.5`.
- Cambiar a "Doble (64 bits)" produce patrones de 64 bits.
- Sin errores en consola.

- [ ] **Step 6: Commit**

```bash
git add index.html js/ui/app.js
git commit -m "feat: seccion Coma flotante en la interfaz (5 operaciones)"
```

---

### Task 4: README y verificación final del proyecto

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Marcar la Fase 3 en `README.md`**

Reemplazar la línea:

```markdown
- [ ] Fase 3: Coma flotante (IEEE 754 y operaciones)
```

por:

```markdown
- [x] Fase 3: Coma flotante (IEEE 754: conversión + suma, resta, multiplicación, división)
```

- [ ] **Step 2: Correr toda la batería de tests**

Run: `node --test js/tests/*.test.js`
Expected: todas las suites (binario, conversiones, aritmetica, division, flotante) en PASS, 0 fallas.

- [ ] **Step 3: Commit**

```bash
git add README.md
git commit -m "docs: marcar Fase 3 completada"
```

---

## Self-Review (cobertura del spec — Fase 3)

- **Conversión a IEEE 754 (simple 32 / doble 64, signo, exponente sesgado, mantisa, bit implícito):** Task 1. ✔
- **Entrada en decimal puro:** `aIEEE754` y `operar` reciben strings decimales. ✔
- **Suma y resta (alineación de exponentes, normalización, redondeo):** Task 2 + pasos. ✔
- **Multiplicación (sumar exponentes − sesgo):** Task 2 + pasos. ✔
- **División (restar exponentes + sesgo):** Task 2 + pasos. ✔
- **Cada operación es sub-opción independiente:** Task 3 (5 entradas de menú; conversión separada de las 4 operaciones; nunca se ejecutan las 4 juntas). ✔
- **Resultado siempre + procedimiento opcional:** Task 3 (`bloqueResultado` con "Ver procedimiento"). ✔
- **Fidelidad al estándar:** patrón de bits obtenido del propio IEEE 754 de JS (`DataView`/`Math.fround`), exacto por construcción; pasos didácticos derivados de los campos reales. ✔

Consistencia de tipos: la UI (Task 3) consume `signo`, `exp`, `mantisa`, `valor`, `patron`, `pasos` de `aIEEE754`, y `valor`, `patron`, `pasos` de `operar`, exactamente como los define el núcleo (Tasks 1–2). `campoTexto` ya existe (Fase 2). Sin placeholders.

**Proyecto completo tras esta fase:** las 3 secciones del Cap. 9 de Stallings (representación de enteros, aritmética de enteros, coma flotante).
