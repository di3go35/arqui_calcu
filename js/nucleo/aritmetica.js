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

  const Aritmetica = { sumarBinario, valorC2, suma, resta, multiplicacionSinSigno, booth };

  global.Nucleo = global.Nucleo || {};
  global.Nucleo.Aritmetica = Aritmetica;
  if (typeof module !== 'undefined' && module.exports) module.exports = Aritmetica;
})(typeof self !== 'undefined' ? self : this);
