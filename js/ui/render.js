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

  // ¿Las columnas son de tipo "registros por ciclo" (tienen la columna 'ciclo')?
  function esRegistro(columnas) {
    return columnas.some(c => c.clave === 'ciclo');
  }

  // Reproductor interactivo: recorre las filas ciclo por ciclo, dibujando cada
  // registro como celdas de bits y resaltando los bits que cambian. Controles:
  // anterior / reproducir / siguiente / reiniciar, con barra de progreso.
  function reproductorRegistros(columnas, filas) {
    const registros = columnas.filter(c => c.clave !== 'ciclo' && c.clave !== 'op');
    const cont = el('div', 'reproductor');

    const head = el('div', 'rep-head');
    const titulo = el('div', 'rep-ciclo');
    const prog = el('div', 'rep-prog');
    head.appendChild(titulo);
    head.appendChild(prog);
    cont.appendChild(head);

    const hosts = {};
    registros.forEach(rg => {
      const row = el('div', 'rep-reg');
      row.appendChild(el('div', 'rep-name', rg.titulo));
      const bitsHost = el('div', 'rep-bits');
      hosts[rg.clave] = bitsHost;
      row.appendChild(bitsHost);
      cont.appendChild(row);
    });

    const opBar = el('div', 'rep-op');
    cont.appendChild(opBar);

    const ctr = el('div', 'rep-controls');
    const bPrev = el('button', 'btn secundario rep-btn', '◀ Anterior');
    const bPlay = el('button', 'btn rep-btn rep-play', '▶ Reproducir');
    const bNext = el('button', 'btn secundario rep-btn', 'Siguiente ▶');
    const sep = el('div', 'rep-spacer');
    const bReset = el('button', 'btn secundario rep-btn', '↺ Reiniciar');
    [bPrev, bPlay, bNext, sep, bReset].forEach(x => ctr.appendChild(x));
    cont.appendChild(ctr);

    let i = 0, prev = null, timer = null;

    function pintarBits(host, str, old) {
      host.innerHTML = '';
      const s = String(str);
      const o = old !== null && old !== undefined ? String(old) : null;
      [...s].forEach((b, k) => {
        const d = el('div', 'rep-bit ' + (b === '1' ? 'uno' : 'cero'));
        if (o && o !== s && o[k] !== b) d.classList.add('cambio');
        if (o && o !== s) d.classList.add('desliza');
        d.textContent = b;
        host.appendChild(d);
      });
    }

    function pintarProg() {
      prog.innerHTML = '';
      for (let k = 0; k < filas.length; k++) {
        prog.appendChild(el('div', 'rep-dot' + (k < i ? ' hecho' : '') + (k === i ? ' ahora' : '')));
      }
    }

    function render() {
      const f = filas[i], old = prev;
      const etiquetaCiclo = f.ciclo !== undefined ? f.ciclo : i;
      titulo.textContent = 'Ciclo ' + etiquetaCiclo + '  ·  paso ' + (i + 1) + ' / ' + filas.length;
      registros.forEach(rg => pintarBits(hosts[rg.clave], f[rg.clave], old ? old[rg.clave] : null));
      opBar.textContent = f.op || '';
      pintarProg();
      bPrev.disabled = i === 0;
      bNext.disabled = i === filas.length - 1;
    }

    function go(n) { prev = filas[i]; i = Math.max(0, Math.min(filas.length - 1, n)); render(); }
    function stop() { if (timer) { clearInterval(timer); timer = null; bPlay.textContent = '▶ Reproducir'; } }

    bNext.addEventListener('click', () => go(i + 1));
    bPrev.addEventListener('click', () => go(i - 1));
    bReset.addEventListener('click', () => { stop(); prev = null; i = 0; render(); });
    bPlay.addEventListener('click', () => {
      if (timer) { stop(); return; }
      if (i === filas.length - 1) { prev = null; i = 0; render(); }
      bPlay.textContent = '⏸ Pausar';
      timer = setInterval(() => { if (i >= filas.length - 1) { stop(); return; } go(i + 1); }, 900);
    });

    render();
    return cont;
  }

  // Devuelve el procedimiento adecuado: reproductor interactivo si las filas son
  // de registros por ciclo, o una tabla estática si son pasos {descripcion, valor}.
  function procedimiento(columnas, filas) {
    return esRegistro(columnas) ? reproductorRegistros(columnas, filas) : tablaRegistros(columnas, filas);
  }

  const Render = { el, tablaPasos, bloqueResultado, tablaRegistros, bloqueResultadoTabla, reproductorRegistros, procedimiento };
  global.UI = global.UI || {};
  global.UI.Render = Render;
})(typeof self !== 'undefined' ? self : this);
