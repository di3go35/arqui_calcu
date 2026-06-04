(function (global) {
  'use strict';

  // Convierte un BigInt no negativo a cadena binaria de exactamente n bits.
  // Lanza Error si el valor no cabe en n bits.
  function bigIntABits(valor, n) {
    const bits = valor.toString(2);
    if (bits.length > n) throw new Error('El valor no cabe en ' + n + ' bits');
    return bits.padStart(n, '0');
  }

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

  const Binario = {
    bigIntABits, rango, validarRango, complementoBooleano, sumarUno,
    sinSigno, signoMagnitud, complementoA1, complementoA2
  };

  global.Nucleo = global.Nucleo || {};
  global.Nucleo.Binario = Binario;
  if (typeof module !== 'undefined' && module.exports) module.exports = Binario;
})(typeof self !== 'undefined' ? self : this);
