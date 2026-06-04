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

  const Binario = { bigIntABits, rango, validarRango, complementoBooleano, sumarUno };

  global.Nucleo = global.Nucleo || {};
  global.Nucleo.Binario = Binario;
  if (typeof module !== 'undefined' && module.exports) module.exports = Binario;
})(typeof self !== 'undefined' ? self : this);
