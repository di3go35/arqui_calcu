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

  const Division = { divisionSinSigno, divisionConSigno };

  global.Nucleo = global.Nucleo || {};
  global.Nucleo.Division = Division;
  if (typeof module !== 'undefined' && module.exports) module.exports = Division;
})(typeof self !== 'undefined' ? self : this);
