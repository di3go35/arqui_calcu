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
