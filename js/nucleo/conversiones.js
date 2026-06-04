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
