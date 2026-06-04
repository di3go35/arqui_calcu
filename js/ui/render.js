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

  const Render = { el, tablaPasos, bloqueResultado };
  global.UI = global.UI || {};
  global.UI.Render = Render;
})(typeof self !== 'undefined' ? self : this);
