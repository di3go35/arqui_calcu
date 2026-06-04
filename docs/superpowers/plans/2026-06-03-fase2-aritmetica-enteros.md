# Fase 2 — Aritmética de Enteros — Plan de Implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Añadir la sección "Aritmética de enteros" (§9.3 de Stallings): suma y resta en C2 con detección de overflow, multiplicación sin signo (registros C, A, Q), multiplicación con signo (Booth, registros A, Q, Q₋₁), división sin signo (con restauración) y división con signo en C2. Cada operación con resultado + tabla de registros paso a paso.

**Architecture:** Continúa la arquitectura de la Fase 1. Núcleo nuevo en `js/nucleo/aritmetica.js` y `js/nucleo/division.js` (lógica pura, patrón UMD, opera sobre cadenas de bits; usa `BigInt` para valores exactos y para mostrar). La UI extiende el menú lateral (`js/ui/app.js`) con una nueva sección y reusa un nuevo helper de tabla de registros en `js/ui/render.js`.

**Tech Stack:** HTML + CSS + JavaScript vanilla (scripts clásicos). Tests con `node --test js/tests/*.test.js`.

**Recordatorio del patrón UMD** (todo `js/nucleo/`):

```js
(function (global) {
  'use strict';
  const Binario = (typeof require !== 'undefined') ? require('./binario.js') : global.Nucleo.Binario;
  // ... definiciones ...
  const API = { /* públicas */ };
  global.Nucleo = global.Nucleo || {};
  global.Nucleo.NombreModulo = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof self !== 'undefined' ? self : this);
```

El núcleo de la Fase 1 (`js/nucleo/binario.js`) ya expone: `bigIntABits, rango, validarRango, complementoBooleano, sumarUno, sinSigno, signoMagnitud, complementoA1, complementoA2`.

---

## Estructura de archivos (esta fase)

```
js/nucleo/
  ├── aritmetica.js     # Crear: sumarBinario, valorC2, suma, resta, multiplicacionSinSigno, booth
  └── division.js       # Crear: divisionSinSigno, divisionConSigno
js/tests/
  ├── aritmetica.test.js# Crear
  └── division.test.js  # Crear
js/ui/
  ├── render.js         # Modificar: añadir tablaRegistros y bloqueResultadoTabla
  └── app.js            # Modificar: nueva sección de menú + 6 pantallas
index.html              # Modificar: cargar aritmetica.js y division.js
README.md               # Modificar: marcar Fase 2
```

---

### Task 1: aritmetica.js — helpers + suma y resta en C2 (con overflow)

**Files:**
- Create: `js/nucleo/aritmetica.js`
- Test: `js/tests/aritmetica.test.js`

- [ ] **Step 1: Escribir los tests que fallan**

Crear `js/tests/aritmetica.test.js`:

```js
const test = require('node:test');
const assert = require('node:assert');
const Arit = require('../nucleo/aritmetica.js');

test('suma 4 + 3 en 4 bits da 0111 sin overflow', () => {
  const r = Arit.suma(4n, 3n, 4);
  assert.strictEqual(r.binario, '0111');
  assert.strictEqual(r.overflow, false);
  assert.strictEqual(r.resultado, 7n);
});

test('suma 5 + 4 en 4 bits desborda (rango -8..7)', () => {
  const r = Arit.suma(5n, 4n, 4);
  assert.strictEqual(r.overflow, true);
});

test('suma -5 + -4 en 4 bits desborda', () => {
  const r = Arit.suma(-5n, -4n, 4);
  assert.strictEqual(r.overflow, true);
});

test('resta 4 - 7 en 4 bits da -3 (1101)', () => {
  const r = Arit.resta(4n, 7n, 4);
  assert.strictEqual(r.resultado, -3n);
  assert.strictEqual(r.binario, '1101');
});

test('suma -7 + 5 en 4 bits da -2 sin overflow', () => {
  const r = Arit.suma(-7n, 5n, 4);
  assert.strictEqual(r.resultado, -2n);
  assert.strictEqual(r.overflow, false);
});
```

- [ ] **Step 2: Correr para ver fallar**

Run: `node --test js/tests/aritmetica.test.js`
Expected: FAIL ("Cannot find module ../nucleo/aritmetica.js").

- [ ] **Step 3: Implementar `aritmetica.js` (parte 1)**

Crear `js/nucleo/aritmetica.js`:

```js
(function (global) {
  'use strict';

  const Binario = (typeof require !== 'undefined')
    ? require('./binario.js')
    : global.Nucleo.Binario;

  const dosALaN = (n) => 2n ** BigInt(n);

  // Suma dos cadenas de bits de igual longitud (sin signo). Devuelve {suma, acarreo}.
  function sumarBinario(a, b) {
    const n = a.length;
    const total = BigInt('0b' + a) + BigInt('0b' + b);
    const mod = dosALaN(n);
    const suma = (total % mod).toString(2).padStart(n, '0');
    const acarreo = total >= mod ? 1 : 0;
    return { suma, acarreo };
  }

  // Interpreta una cadena de bits como entero con signo en complemento a 2.
  function valorC2(bits) {
    if (bits[0] === '0') return BigInt('0b' + bits);
    return -dosALaN(bits.length) + BigInt('0b' + bits);
  }

  const signo = (bits) => bits[0];

  // Suma en complemento a 2 (con regla de desbordamiento de Stallings).
  function suma(a, b, n) {
    Binario.validarRango(a, 'complemento-2', n);
    Binario.validarRango(b, 'complemento-2', n);
    const pa = Binario.complementoA2(a, n);
    const pb = Binario.complementoA2(b, n);
    const { suma: res, acarreo } = sumarBinario(pa, pb);
    const overflow = signo(pa) === signo(pb) && signo(res) !== signo(pa);
    const pasos = [
      { descripcion: 'Operando A (' + a + ') en C2', valor: pa },
      { descripcion: 'Operando B (' + b + ') en C2', valor: pb },
      { descripcion: 'Suma como enteros sin signo (acarreo final ' + acarreo + ' se ignora)', valor: res },
      { descripcion: overflow ? '¡Desbordamiento! mismo signo → resultado de signo opuesto' : 'Sin desbordamiento', valor: '' }
    ];
    return { binario: res, resultado: valorC2(res), overflow, pasos };
  }

  // Resta en complemento a 2: A - B = A + C2(B).
  function resta(a, b, n) {
    Binario.validarRango(a, 'complemento-2', n);
    Binario.validarRango(b, 'complemento-2', n);
    const pa = Binario.complementoA2(a, n);
    const pb = Binario.complementoA2(b, n);
    const negB = Binario.sumarUno(Binario.complementoBooleano(pb));
    const { suma: res, acarreo } = sumarBinario(pa, negB);
    const overflow = signo(pa) === signo(negB) && signo(res) !== signo(pa);
    const pasos = [
      { descripcion: 'Minuendo A (' + a + ') en C2', valor: pa },
      { descripcion: 'Sustraendo B (' + b + ') en C2', valor: pb },
      { descripcion: 'C2 del sustraendo (representa -B)', valor: negB },
      { descripcion: 'A + (-B) (acarreo ' + acarreo + ' ignorado)', valor: res },
      { descripcion: overflow ? '¡Desbordamiento!' : 'Sin desbordamiento', valor: '' }
    ];
    return { binario: res, resultado: valorC2(res), overflow, pasos };
  }

  const Aritmetica = { sumarBinario, valorC2, suma, resta };

  global.Nucleo = global.Nucleo || {};
  global.Nucleo.Aritmetica = Aritmetica;
  if (typeof module !== 'undefined' && module.exports) module.exports = Aritmetica;
})(typeof self !== 'undefined' ? self : this);
```

- [ ] **Step 4: Correr los tests**

Run: `node --test js/tests/aritmetica.test.js`
Expected: 5 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add js/nucleo/aritmetica.js js/tests/aritmetica.test.js
git commit -m "feat: suma y resta en C2 con deteccion de overflow"
```

(Recuerda: cada commit termina con línea en blanco y `Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>`. Usa `git -c user.name="diego" -c user.email="dr734537@gmail.com" commit`.)

---

### Task 2: Multiplicación sin signo (registros C, A, Q)

**Files:**
- Modify: `js/nucleo/aritmetica.js`
- Test: `js/tests/aritmetica.test.js`

- [ ] **Step 1: Escribir los tests que fallan (ejemplo del libro)**

Añadir a `js/tests/aritmetica.test.js`:

```js
test('multiplicacionSinSigno 11 x 13 en 4 bits = 143 (10001111) (Stallings)', () => {
  const r = Arit.multiplicacionSinSigno(11n, 13n, 4);
  assert.strictEqual(r.binario, '10001111');
  assert.strictEqual(r.resultado, 143n);
});

test('multiplicacionSinSigno 0 x 7 en 4 bits = 0', () => {
  const r = Arit.multiplicacionSinSigno(0n, 7n, 4);
  assert.strictEqual(r.resultado, 0n);
});

test('multiplicacionSinSigno oracle 13 x 9 en 8 bits', () => {
  const r = Arit.multiplicacionSinSigno(13n, 9n, 8);
  assert.strictEqual(r.resultado, 117n);
});
```

- [ ] **Step 2: Correr para ver fallar**

Run: `node --test js/tests/aritmetica.test.js`
Expected: FAIL ("multiplicacionSinSigno is not a function").

- [ ] **Step 3: Implementar `multiplicacionSinSigno`**

En `js/nucleo/aritmetica.js`, añadir antes de `const Aritmetica = ...`:

```js
  // Multiplicación de enteros sin signo (sumas y desplazamientos, registros C, A, Q).
  function multiplicacionSinSigno(mcando, mtor, n) {
    Binario.validarRango(mcando, 'sin-signo', n);
    Binario.validarRango(mtor, 'sin-signo', n);
    const M = Binario.sinSigno(mcando, n);
    let A = '0'.repeat(n);
    let Q = Binario.sinSigno(mtor, n);
    let C = '0';
    const pasos = [{ ciclo: 'Inicial', C, A, Q, M, op: 'C = 0, A = 0' }];

    for (let i = 1; i <= n; i++) {
      if (Q[Q.length - 1] === '1') {
        const { suma: nuevoA, acarreo } = sumarBinario(A, M);
        A = nuevoA; C = String(acarreo);
        pasos.push({ ciclo: i, C, A, Q, M, op: 'Q0 = 1: A = A + M' });
      } else {
        pasos.push({ ciclo: i, C, A, Q, M, op: 'Q0 = 0: sin suma' });
      }
      // Desplazamiento a la derecha de C, A, Q (entra 0 por la izquierda; Q0 se pierde).
      const S = C + A + Q;            // 2n + 1 bits
      const Sp = '0' + S.slice(0, -1);
      C = Sp[0];
      A = Sp.slice(1, n + 1);
      Q = Sp.slice(n + 1);
      pasos.push({ ciclo: i, C, A, Q, M, op: 'Desplazamiento a la derecha' });
    }

    const producto = A + Q;
    return { binario: producto, resultado: BigInt('0b' + producto), pasos };
  }
```

Ampliar el objeto público:

```js
  const Aritmetica = { sumarBinario, valorC2, suma, resta, multiplicacionSinSigno };
```

- [ ] **Step 4: Correr los tests**

Run: `node --test js/tests/aritmetica.test.js`
Expected: todos PASS (8 en total).

- [ ] **Step 5: Commit**

```bash
git add js/nucleo/aritmetica.js js/tests/aritmetica.test.js
git commit -m "feat: multiplicacion sin signo (registros C, A, Q)"
```

---

### Task 3: Multiplicación con signo — Algoritmo de Booth

**Files:**
- Modify: `js/nucleo/aritmetica.js`
- Test: `js/tests/aritmetica.test.js`

- [ ] **Step 1: Escribir los tests que fallan (todas las combinaciones de signo)**

Añadir a `js/tests/aritmetica.test.js`:

```js
test('booth 3 x 4 en 5 bits = 12', () => {
  assert.strictEqual(Arit.booth(3n, 4n, 5).resultado, 12n);
});

test('booth -3 x 4 en 5 bits = -12', () => {
  assert.strictEqual(Arit.booth(-3n, 4n, 5).resultado, -12n);
});

test('booth 3 x -4 en 5 bits = -12', () => {
  assert.strictEqual(Arit.booth(3n, -4n, 5).resultado, -12n);
});

test('booth -3 x -4 en 5 bits = 12', () => {
  assert.strictEqual(Arit.booth(-3n, -4n, 5).resultado, 12n);
});

test('booth 7 x 7 en 5 bits = 49', () => {
  assert.strictEqual(Arit.booth(7n, 7n, 5).resultado, 49n);
});
```

- [ ] **Step 2: Correr para ver fallar**

Run: `node --test js/tests/aritmetica.test.js`
Expected: FAIL ("booth is not a function").

- [ ] **Step 3: Implementar `booth`**

En `js/nucleo/aritmetica.js`, añadir antes de `const Aritmetica = ...`:

```js
  // Multiplicación con signo en C2 — Algoritmo de Booth (registros A, Q, Q-1).
  function booth(mcando, mtor, n) {
    Binario.validarRango(mcando, 'complemento-2', n);
    Binario.validarRango(mtor, 'complemento-2', n);
    const M = Binario.complementoA2(mcando, n);
    const negM = Binario.sumarUno(Binario.complementoBooleano(M)); // -M en C2
    let A = '0'.repeat(n);
    let Q = Binario.complementoA2(mtor, n);
    let Qm1 = '0';
    const pasos = [{ ciclo: 'Inicial', A, Q, Qm1, M, op: 'A = 0, Q-1 = 0' }];

    for (let i = 1; i <= n; i++) {
      const Q0 = Q[Q.length - 1];
      if (Q0 === '1' && Qm1 === '0') {
        A = sumarBinario(A, negM).suma;
        pasos.push({ ciclo: i, A, Q, Qm1, M, op: 'Q0Q-1 = 10: A = A - M' });
      } else if (Q0 === '0' && Qm1 === '1') {
        A = sumarBinario(A, M).suma;
        pasos.push({ ciclo: i, A, Q, Qm1, M, op: 'Q0Q-1 = 01: A = A + M' });
      } else {
        pasos.push({ ciclo: i, A, Q, Qm1, M, op: 'Q0Q-1 = ' + Q0 + Qm1 + ': sin operación' });
      }
      // Desplazamiento ARITMÉTICO a la derecha de A, Q, Q-1 (se conserva el signo de A).
      const sig = A[0];
      const S = A + Q + Qm1;          // 2n + 1 bits
      const Sp = sig + S.slice(0, -1);
      A = Sp.slice(0, n);
      Q = Sp.slice(n, 2 * n);
      Qm1 = Sp.slice(2 * n);
      pasos.push({ ciclo: i, A, Q, Qm1, M, op: 'Desplazamiento aritmético a la derecha' });
    }

    const producto = A + Q;
    return { binario: producto, resultado: valorC2(producto), pasos };
  }
```

Ampliar el objeto público:

```js
  const Aritmetica = { sumarBinario, valorC2, suma, resta, multiplicacionSinSigno, booth };
```

- [ ] **Step 4: Correr los tests**

Run: `node --test js/tests/aritmetica.test.js`
Expected: todos PASS (13 en total).

- [ ] **Step 5: Commit**

```bash
git add js/nucleo/aritmetica.js js/tests/aritmetica.test.js
git commit -m "feat: algoritmo de Booth (multiplicacion con signo)"
```

---

### Task 4: division.js — División sin signo (con restauración)

**Files:**
- Create: `js/nucleo/division.js`
- Test: `js/tests/division.test.js`

- [ ] **Step 1: Escribir los tests que fallan (ejemplo del libro)**

Crear `js/tests/division.test.js`:

```js
const test = require('node:test');
const assert = require('node:assert');
const Div = require('../nucleo/division.js');

test('divisionSinSigno 147 / 11 en 8 bits = 13 resto 4 (Stallings)', () => {
  const r = Div.divisionSinSigno(147n, 11n, 8);
  assert.strictEqual(r.resultado, 13n);     // cociente
  assert.strictEqual(r.restoValor, 4n);     // resto
});

test('divisionSinSigno 13 / 3 en 4 bits = 4 resto 1', () => {
  const r = Div.divisionSinSigno(13n, 3n, 4);
  assert.strictEqual(r.resultado, 4n);
  assert.strictEqual(r.restoValor, 1n);
});

test('divisionSinSigno 200 / 7 en 8 bits = 28 resto 4', () => {
  const r = Div.divisionSinSigno(200n, 7n, 8);
  assert.strictEqual(r.resultado, 28n);
  assert.strictEqual(r.restoValor, 4n);
});

test('divisionSinSigno por cero lanza error', () => {
  assert.throws(() => Div.divisionSinSigno(5n, 0n, 4));
});
```

- [ ] **Step 2: Correr para ver fallar**

Run: `node --test js/tests/division.test.js`
Expected: FAIL ("Cannot find module ../nucleo/division.js").

- [ ] **Step 3: Implementar `divisionSinSigno`**

Crear `js/nucleo/division.js`:

```js
(function (global) {
  'use strict';

  const Binario = (typeof require !== 'undefined')
    ? require('./binario.js')
    : global.Nucleo.Binario;

  // Cadena de n bits a partir de un BigInt no negativo (toma los n bits bajos).
  function bitsN(v, n) {
    return v.toString(2).padStart(n, '0').slice(-n);
  }

  // División de enteros sin signo (con restauración, registros A, Q, M).
  function divisionSinSigno(dividendoDec, divisorDec, n) {
    Binario.validarRango(dividendoDec, 'sin-signo', n);
    Binario.validarRango(divisorDec, 'sin-signo', n);
    if (divisorDec === 0n) throw new Error('División por cero');

    const M = Binario.sinSigno(divisorDec, n);
    const Mval = divisorDec;
    let Aval = 0n;
    let Q = Binario.sinSigno(dividendoDec, n);
    const pasos = [{ ciclo: 'Inicial', A: bitsN(Aval, n), Q, M, op: 'A = 0' }];

    for (let i = 1; i <= n; i++) {
      // Desplazar A, Q a la izquierda (el bit más alto de Q entra a A).
      const qMsb = Q[0];
      Aval = Aval * 2n + BigInt(qMsb);
      Q = Q.slice(1) + '0';
      pasos.push({ ciclo: i, A: bitsN(Aval, n), Q, M, op: 'Desplazar A, Q a la izquierda' });

      // A = A - M; si el resultado es negativo, restaurar y poner Q0 = 0.
      if (Aval >= Mval) {
        Aval = Aval - Mval;
        Q = Q.slice(0, -1) + '1';
        pasos.push({ ciclo: i, A: bitsN(Aval, n), Q, M, op: 'A = A - M ≥ 0 → Q0 = 1' });
      } else {
        pasos.push({ ciclo: i, A: bitsN(Aval, n), Q, M, op: 'A = A - M < 0 → Q0 = 0, restaurar A' });
      }
    }

    return {
      cociente: Q,
      resto: bitsN(Aval, n),
      resultado: BigInt('0b' + Q),
      restoValor: Aval,
      pasos
    };
  }

  const Division = { divisionSinSigno };

  global.Nucleo = global.Nucleo || {};
  global.Nucleo.Division = Division;
  if (typeof module !== 'undefined' && module.exports) module.exports = Division;
})(typeof self !== 'undefined' ? self : this);
```

- [ ] **Step 4: Correr los tests**

Run: `node --test js/tests/division.test.js`
Expected: 4 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add js/nucleo/division.js js/tests/division.test.js
git commit -m "feat: division sin signo con restauracion (registros A, Q, M)"
```

---

### Task 5: División con signo en C2 (método de magnitudes + ajuste de signo)

**Files:**
- Modify: `js/nucleo/division.js`
- Test: `js/tests/division.test.js`

Sigue el método que Stallings describe para signo: dividir las magnitudes con el algoritmo de restauración y ajustar el signo del cociente (XOR de signos) y del resto (signo del dividendo). Semántica de truncamiento hacia cero, consistente con `D = Q·V + R`.

- [ ] **Step 1: Escribir los tests que fallan (4 combinaciones de signo)**

Añadir a `js/tests/division.test.js`:

```js
test('divisionConSigno 7 / 3 en 5 bits = 2 resto 1', () => {
  const r = Div.divisionConSigno(7n, 3n, 5);
  assert.strictEqual(r.cocienteValor, 2n);
  assert.strictEqual(r.restoValor, 1n);
});

test('divisionConSigno -7 / 3 en 5 bits = -2 resto -1', () => {
  const r = Div.divisionConSigno(-7n, 3n, 5);
  assert.strictEqual(r.cocienteValor, -2n);
  assert.strictEqual(r.restoValor, -1n);
});

test('divisionConSigno 7 / -3 en 5 bits = -2 resto 1', () => {
  const r = Div.divisionConSigno(7n, -3n, 5);
  assert.strictEqual(r.cocienteValor, -2n);
  assert.strictEqual(r.restoValor, 1n);
});

test('divisionConSigno -7 / -3 en 5 bits = 2 resto -1', () => {
  const r = Div.divisionConSigno(-7n, -3n, 5);
  assert.strictEqual(r.cocienteValor, 2n);
  assert.strictEqual(r.restoValor, -1n);
});

test('divisionConSigno por cero lanza error', () => {
  assert.throws(() => Div.divisionConSigno(7n, 0n, 5));
});
```

- [ ] **Step 2: Correr para ver fallar**

Run: `node --test js/tests/division.test.js`
Expected: FAIL ("divisionConSigno is not a function").

- [ ] **Step 3: Implementar `divisionConSigno`**

En `js/nucleo/division.js`, añadir antes de `const Division = ...`:

```js
  // División con signo en C2: dividir magnitudes y ajustar signos (método de Stallings).
  function divisionConSigno(dividendoDec, divisorDec, n) {
    Binario.validarRango(dividendoDec, 'complemento-2', n);
    Binario.validarRango(divisorDec, 'complemento-2', n);
    if (divisorDec === 0n) throw new Error('División por cero');

    const signoNegativo = (dividendoDec < 0n) !== (divisorDec < 0n);
    const absD = dividendoDec < 0n ? -dividendoDec : dividendoDec;
    const absV = divisorDec < 0n ? -divisorDec : divisorDec;

    const mag = divisionSinSigno(absD, absV, n);
    const cocienteMag = BigInt('0b' + mag.cociente);
    const cocienteValor = signoNegativo ? -cocienteMag : cocienteMag;
    const restoValor = dividendoDec < 0n ? -mag.restoValor : mag.restoValor;

    let cocienteBits;
    try { cocienteBits = Binario.complementoA2(cocienteValor, n); }
    catch (e) { cocienteBits = '(no cabe en ' + n + ' bits)'; }

    const pasos = [
      { descripcion: 'Signo del cociente (signos distintos → negativo)', valor: signoNegativo ? 'negativo' : 'positivo' },
      { descripcion: 'Dividir magnitudes |' + dividendoDec + '| / |' + divisorDec + '|', valor: absD + ' / ' + absV },
      { descripcion: 'Cociente de magnitudes', valor: cocienteMag.toString() },
      { descripcion: 'Resto de magnitudes', valor: mag.restoValor.toString() },
      { descripcion: 'Aplicar signo al cociente', valor: cocienteValor.toString() },
      { descripcion: 'Resto toma el signo del dividendo', valor: restoValor.toString() }
    ];

    return {
      cociente: cocienteBits,
      cocienteValor,
      restoValor,
      pasosMagnitud: mag.pasos,
      pasos
    };
  }
```

Ampliar el objeto público:

```js
  const Division = { divisionSinSigno, divisionConSigno };
```

- [ ] **Step 4: Correr los tests**

Run: `node --test js/tests/division.test.js`
Expected: todos PASS (9 en total).

- [ ] **Step 5: Commit**

```bash
git add js/nucleo/division.js js/tests/division.test.js
git commit -m "feat: division con signo en C2 (magnitudes + ajuste de signo)"
```

---

### Task 6: render.js — helper de tabla de registros

**Files:**
- Modify: `js/ui/render.js`

- [ ] **Step 1: Añadir helpers a `render.js`**

En `js/ui/render.js`, justo antes de la línea `const Render = { el, tablaPasos, bloqueResultado };`, añadir:

```js
  // Tabla genérica de registros. columnas: [{clave, titulo}]. filas: [{clave: valor, ...}].
  function tablaRegistros(columnas, filas) {
    const tabla = el('table', 'pasos');
    const thead = el('thead');
    const trh = el('tr');
    columnas.forEach(c => trh.appendChild(el('th', null, c.titulo)));
    thead.appendChild(trh);
    tabla.appendChild(thead);
    const tbody = el('tbody');
    filas.forEach(f => {
      const tr = el('tr');
      columnas.forEach(c => {
        const v = f[c.clave] !== undefined && f[c.clave] !== null ? String(f[c.clave]) : '';
        tr.appendChild(el('td', null, v));
      });
      tbody.appendChild(tr);
    });
    tabla.appendChild(tbody);
    return tabla;
  }

  // Bloque de resultado + botón que despliega una tabla ya construida.
  function bloqueResultadoTabla(textoResultado, tabla) {
    const cont = el('div');
    cont.appendChild(el('div', 'resultado', textoResultado));
    if (tabla) {
      const btn = el('button', 'btn secundario', 'Ver procedimiento');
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
```

Y actualizar el objeto público:

```js
  const Render = { el, tablaPasos, bloqueResultado, tablaRegistros, bloqueResultadoTabla };
```

- [ ] **Step 2: Verificación manual**

Recargar `index.html`. En la consola del navegador (F12), `UI.Render.tablaRegistros` y `UI.Render.bloqueResultadoTabla` deben existir (no `undefined`). Sin errores.

- [ ] **Step 3: Commit**

```bash
git add js/ui/render.js
git commit -m "feat: helper de tabla de registros para procedimientos"
```

---

### Task 7: index.html + app.js — sección "Aritmética de enteros" con 6 pantallas

**Files:**
- Modify: `index.html`
- Modify: `js/ui/app.js`

- [ ] **Step 1: Cargar los nuevos scripts del núcleo en `index.html`**

En `index.html`, en el bloque de scripts del núcleo, después de la línea de `conversiones.js`, añadir:

```html
  <script src="js/nucleo/aritmetica.js"></script>
  <script src="js/nucleo/division.js"></script>
```

El orden final del bloque núcleo debe ser: `binario.js`, `conversiones.js`, `aritmetica.js`, `division.js`, y luego los de UI (`render.js`, `app.js`).

- [ ] **Step 2: Añadir referencias al núcleo nuevo en `app.js`**

En `js/ui/app.js`, debajo de las líneas:

```js
  const Conv = global.Nucleo.Conversiones;
  const Binario = global.Nucleo.Binario;
  const R = global.UI.Render;
```

añadir:

```js
  const Arit = global.Nucleo.Aritmetica;
  const Div = global.Nucleo.Division;
```

- [ ] **Step 3: Añadir la nueva sección al array `MENU`**

En `js/ui/app.js`, dentro del array `MENU`, después del objeto de "Representación de enteros" (añadir una coma tras su `}` de cierre), insertar:

```js
    {
      titulo: 'Aritmética de enteros',
      operaciones: [
        { id: 'suma', nombre: 'Suma (C2)', pintar: () => pintarSumaResta('suma', 'Suma en complemento a 2') },
        { id: 'resta', nombre: 'Resta (C2)', pintar: () => pintarSumaResta('resta', 'Resta en complemento a 2') },
        { id: 'mult-sin', nombre: 'Multiplicación sin signo', pintar: pintarMultSinSigno },
        { id: 'booth', nombre: 'Multiplicación con signo (Booth)', pintar: pintarBooth },
        { id: 'div-sin', nombre: 'División sin signo', pintar: pintarDivSinSigno },
        { id: 'div-con', nombre: 'División con signo (C2)', pintar: pintarDivConSigno }
      ]
    }
```

- [ ] **Step 4: Añadir las funciones de pantalla en `app.js`**

En `js/ui/app.js`, antes de la sección `// ---- Construcción del menú lateral ----`, añadir:

```js
  // Helper: crea un campo de texto con etiqueta y valor inicial.
  function campoTexto(card, etiqueta, valorInicial, tipo) {
    const campo = R.el('div', 'campo');
    campo.appendChild(R.el('label', null, etiqueta));
    const input = R.el('input');
    input.type = tipo || 'text';
    input.value = valorInicial;
    campo.appendChild(input);
    card.appendChild(campo);
    return input;
  }

  // ---- Suma / Resta en C2 ----
  function pintarSumaResta(operacion, titulo) {
    const p = limpiarPanel();
    const card = R.el('div', 'card');
    card.appendChild(R.el('h2', null, titulo));
    const inA = campoTexto(card, operacion === 'resta' ? 'Minuendo A' : 'Operando A', '4');
    const inB = campoTexto(card, operacion === 'resta' ? 'Sustraendo B' : 'Operando B', '7');
    const inBits = campoTexto(card, 'Número de bits (n)', '4', 'number');
    const infoRango = R.el('div', 'rango-info');
    card.appendChild(infoRango);
    function actualizarRango() {
      try {
        const n = parseInt(inBits.value, 10);
        const r = Binario.rango('complemento-2', n);
        infoRango.textContent = 'Rango válido (C2): [' + r.min + ', ' + r.max + ']';
      } catch (e) { infoRango.textContent = ''; }
    }
    inBits.addEventListener('input', actualizarRango);
    actualizarRango();
    const btn = R.el('button', 'btn', 'Calcular');
    card.appendChild(btn);
    const salida = R.el('div');
    card.appendChild(salida);
    btn.addEventListener('click', () => {
      while (salida.firstChild) salida.removeChild(salida.firstChild);
      try {
        const a = BigInt(inA.value.trim());
        const b = BigInt(inB.value.trim());
        const n = parseInt(inBits.value, 10);
        const r = (operacion === 'suma') ? Arit.suma(a, b, n) : Arit.resta(a, b, n);
        const texto = r.binario + ' = ' + r.resultado + (r.overflow ? '  ⚠ DESBORDAMIENTO' : '');
        salida.appendChild(R.bloqueResultado(texto, r.pasos));
      } catch (e) {
        salida.appendChild(R.el('div', 'error', e.message));
      }
    });
    p.appendChild(card);
  }

  // Helper para pantallas de multiplicación/división con tabla de registros.
  function pintarConRegistros(titulo, etiquetaA, valA, etiquetaB, valB, valBits, calcular, columnas) {
    const p = limpiarPanel();
    const card = R.el('div', 'card');
    card.appendChild(R.el('h2', null, titulo));
    const inA = campoTexto(card, etiquetaA, valA);
    const inB = campoTexto(card, etiquetaB, valB);
    const inBits = campoTexto(card, 'Número de bits (n)', valBits, 'number');
    const btn = R.el('button', 'btn', 'Calcular');
    card.appendChild(btn);
    const salida = R.el('div');
    card.appendChild(salida);
    btn.addEventListener('click', () => {
      while (salida.firstChild) salida.removeChild(salida.firstChild);
      try {
        const a = BigInt(inA.value.trim());
        const b = BigInt(inB.value.trim());
        const n = parseInt(inBits.value, 10);
        const r = calcular(a, b, n);
        const tabla = R.tablaRegistros(columnas, r.pasos);
        salida.appendChild(R.bloqueResultadoTabla(r.texto, tabla));
        if (r.pasosExtra) {
          salida.appendChild(R.el('div', 'rango-info', r.tituloExtra || ''));
          salida.appendChild(R.tablaRegistros(r.columnasExtra, r.pasosExtra));
        }
      } catch (e) {
        salida.appendChild(R.el('div', 'error', e.message));
      }
    });
    p.appendChild(card);
  }

  function pintarMultSinSigno() {
    pintarConRegistros(
      'Multiplicación sin signo', 'Multiplicando', '11', 'Multiplicador', '13', '4',
      (a, b, n) => {
        const r = Arit.multiplicacionSinSigno(a, b, n);
        r.texto = r.binario + ' = ' + r.resultado;
        return r;
      },
      [
        { clave: 'ciclo', titulo: 'Ciclo' }, { clave: 'C', titulo: 'C' },
        { clave: 'A', titulo: 'A' }, { clave: 'Q', titulo: 'Q' },
        { clave: 'M', titulo: 'M' }, { clave: 'op', titulo: 'Operación' }
      ]
    );
  }

  function pintarBooth() {
    pintarConRegistros(
      'Multiplicación con signo — Booth', 'Multiplicando', '-3', 'Multiplicador', '4', '5',
      (a, b, n) => {
        const r = Arit.booth(a, b, n);
        r.texto = r.binario + ' = ' + r.resultado;
        return r;
      },
      [
        { clave: 'ciclo', titulo: 'Ciclo' }, { clave: 'A', titulo: 'A' },
        { clave: 'Q', titulo: 'Q' }, { clave: 'Qm1', titulo: 'Q-1' },
        { clave: 'M', titulo: 'M' }, { clave: 'op', titulo: 'Operación' }
      ]
    );
  }

  function pintarDivSinSigno() {
    pintarConRegistros(
      'División sin signo', 'Dividendo', '147', 'Divisor', '11', '8',
      (a, b, n) => {
        const r = Div.divisionSinSigno(a, b, n);
        r.texto = 'Cociente: ' + r.cociente + ' (' + r.resultado + ')  ·  Resto: ' + r.resto + ' (' + r.restoValor + ')';
        return r;
      },
      [
        { clave: 'ciclo', titulo: 'Ciclo' }, { clave: 'A', titulo: 'A' },
        { clave: 'Q', titulo: 'Q' }, { clave: 'M', titulo: 'M' },
        { clave: 'op', titulo: 'Operación' }
      ]
    );
  }

  function pintarDivConSigno() {
    pintarConRegistros(
      'División con signo (C2)', 'Dividendo', '-7', 'Divisor', '3', '5',
      (a, b, n) => {
        const r = Div.divisionConSigno(a, b, n);
        r.texto = 'Cociente: ' + r.cocienteValor + '  ·  Resto: ' + r.restoValor;
        r.pasosExtra = r.pasosMagnitud;
        r.tituloExtra = 'División de magnitudes (registros A, Q, M):';
        r.columnasExtra = [
          { clave: 'ciclo', titulo: 'Ciclo' }, { clave: 'A', titulo: 'A' },
          { clave: 'Q', titulo: 'Q' }, { clave: 'M', titulo: 'M' },
          { clave: 'op', titulo: 'Operación' }
        ];
        return r;
      },
      [{ clave: 'descripcion', titulo: 'Paso' }, { clave: 'valor', titulo: 'Valor' }]
    );
  }
```

- [ ] **Step 5: Verificación manual**

Abrir `index.html`. Esperado:
- El menú ahora tiene 2 secciones; "Aritmética de enteros" con sus 6 operaciones.
- **Suma**: 4 + 7 en 4 bits → muestra desbordamiento (rango -8..7); 4 + 3 → `0111 = 7` sin desbordamiento; "Ver procedimiento" lista los pasos.
- **Multiplicación sin signo**: 11 × 13 en 4 bits → `10001111 = 143`; la tabla muestra columnas C, A, Q, M, Operación por ciclo.
- **Booth**: -3 × 4 en 5 bits → `= -12`; tabla con A, Q, Q-1, M.
- **División sin signo**: 147 / 11 en 8 bits → Cociente 13, Resto 4; tabla A, Q, M.
- **División con signo**: -7 / 3 en 5 bits → Cociente -2, Resto -1; muestra pasos de signo y la tabla de magnitudes.
- No hay errores en consola.

- [ ] **Step 6: Commit**

```bash
git add index.html js/ui/app.js
git commit -m "feat: seccion Aritmetica de enteros en la interfaz (6 operaciones)"
```

---

### Task 8: README y verificación final de la fase

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Marcar la Fase 2 en `README.md`**

Reemplazar la línea:

```markdown
- [ ] Fase 2: Aritmética de enteros (suma, resta, multiplicación, división)
```

por:

```markdown
- [x] Fase 2: Aritmética de enteros (suma, resta, multiplicación sin signo, Booth, división sin/con signo)
```

- [ ] **Step 2: Correr toda la batería de tests**

Run: `node --test js/tests/*.test.js`
Expected: todos los tests de las 4 suites (binario, conversiones, aritmetica, division) en PASS, 0 fallas.

- [ ] **Step 3: Commit**

```bash
git add README.md
git commit -m "docs: marcar Fase 2 completada"
```

---

## Self-Review (cobertura del spec — Fase 2)

- **Suma y resta en C2 con regla de overflow:** Task 1 (`suma`, `resta`). ✔
- **Multiplicación sin signo (registros C, A, Q):** Task 2. ✔
- **Multiplicación con signo (Booth, A, Q, Q₋₁, desplazamiento aritmético):** Task 3. ✔
- **División sin signo (con restauración, A, Q, M):** Task 4. ✔
- **División con signo en C2:** Task 5 (método de magnitudes + ajuste de signo descrito por Stallings). ✔
- **Cada operación es sub-opción independiente:** Task 7 (6 entradas de menú). ✔
- **Resultado siempre + procedimiento opcional (tablas de registros):** Tasks 6, 7. ✔
- **n configurable y arbitrario:** inputs de bits en Task 7; núcleo usa `BigInt(n)`. ✔
- **Precisión sobre cadenas de bits + BigInt exacto:** núcleo Tasks 1–5. ✔
- **Tests con ejemplos del libro:** 11×13=143 (Task 2), 147/11 (Task 4), combinaciones de signo (Tasks 3, 5). ✔

Consistencia de tipos entre tasks: las pantallas de UI (Task 7) consumen exactamente las formas de retorno definidas en el núcleo (`binario`, `resultado`, `overflow`, `pasos`, `cociente`, `resto`, `restoValor`, `cocienteValor`, `pasosMagnitud`). Nombres de columnas (`ciclo`, `C`, `A`, `Q`, `Qm1`, `M`, `op`) coinciden con las claves que generan `multiplicacionSinSigno`, `booth`, `divisionSinSigno`. Sin placeholders.

**Fuera de esta fase (Plan 3):** coma flotante (IEEE 754 y operaciones).
```
