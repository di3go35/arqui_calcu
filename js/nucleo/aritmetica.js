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
