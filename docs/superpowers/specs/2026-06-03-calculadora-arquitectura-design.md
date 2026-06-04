# Diseño — Calculadora de Arquitectura de Computadores

**Fecha:** 2026-06-03
**Curso:** Arquitectura de Computadores
**Base teórica:** Stallings, *Organización y Arquitectura de Computadores*, Capítulo 9 (Aritmética del Computador)

---

## 1. Objetivo

Aplicación web (JavaScript, sin frameworks ni instalación) que implementa los
algoritmos de aritmética del computador del libro de Stallings, mostrando tanto
el **resultado** como el **procedimiento paso a paso** (tablas de registros) tal
como aparecen en el libro. El proyecto se construye completo desde el inicio pero
de forma **modular**, para ir revelando cada parte conforme avanza la teoría en
clase.

### Criterios de éxito
- **Fidelidad al libro:** cada algoritmo sigue exactamente el método de Stallings
  (registros, pasos, reglas y diagramas de flujo del Cap. 9). No se usan atajos ni
  fórmulas alternativas que no aparezcan en el libro.
- Cada operación y cada algoritmo es una **sub-opción independiente** que el usuario
  selecciona explícitamente (sin modos combinados).
- Cada algoritmo da el resultado **correcto**, verificado contra los ejemplos del libro.
- Se puede mostrar el **paso a paso** (tabla de registros) de las operaciones clave.
- Funciona abriendo `index.html` con **doble clic**, sin instalar nada, sin internet.
- Interfaz limpia y moderna (estilo "cards"), con menú lateral de navegación.
- Soporta un **número de bits configurable y arbitrario** (5, 7, 12, etc.) para enteros.

---

## 2. Decisiones de diseño

| Decisión | Elección |
|----------|----------|
| Lenguaje | JavaScript web, **vanilla** (sin React/build). Se abre con doble clic. |
| Profundidad | **Mixta**: resultado siempre visible + botón "ver procedimiento" opcional. |
| Alcance | Las 3 secciones completas desde ya, **modular**, revelando por semana. |
| Nº de bits | **Configurable y arbitrario** (cualquier n) para enteros. Coma flotante usa 32/64 fijos (estándar IEEE 754). |
| Representación interna | El núcleo opera sobre **cadenas de bits** (no sobre `Number` de JS). Esto evita la pérdida de precisión de JS más allá de 53 bits y es **más fiel al hardware** del libro (registros bit a bit). El equivalente decimal se calcula con `BigInt` solo para mostrar. |
| Estilo visual | **Moderno limpio (cards)**, con modo claro/oscuro. |
| Organización | **3 secciones espejando el libro** (no por operación suelta). |
| Navegación | **Menú lateral** con secciones y sub-operaciones desplegables. |

---

## 3. Organización funcional (espeja las secciones de Stallings)

**Principio de granularidad:** cada operación —y cada algoritmo distinto del libro—
es una **sub-opción independiente** que el usuario selecciona explícitamente. No hay
modos combinados (p. ej., en coma flotante el usuario elige *una* operación; nunca se
ejecutan las cuatro de una sola vez). Cada hoja del árbol = una pantalla con su propio
formulario, su resultado y su procedimiento paso a paso.

```
1. REPRESENTACIÓN DE ENTEROS  (§9.2)
   - Decimal <-> binario
   - Signo-magnitud
   - Complemento a 1
   - Complemento a 2

2. ARITMÉTICA DE ENTEROS  (§9.3)   -- cada una es su propia sub-opción
   - Suma en C2 (con regla de desbordamiento/overflow)
   - Resta en C2 (sumar el C2 del sustraendo; con regla de overflow)
   - Multiplicación sin signo (registros C, A, Q: sumas y desplazamientos)
   - Multiplicación con signo: Algoritmo de Booth (registros A, Q, Q-1)
   - División sin signo (con restauración: registros A, Q, M)
   - División con signo en C2

3. COMA FLOTANTE  (§9.4 y §9.5)   -- cada una es su propia sub-opción
   - Conversión IEEE 754: el usuario ingresa un decimal (ej. -118.625) y se muestra
     TODO el proceso -> binario, normalización (1.xxx x 2^E), exponente sesgado,
     bit implícito, patrón final (simple 32 bits / doble 64 bits).
   - Suma en coma flotante (dos decimales)
   - Resta en coma flotante (dos decimales)
   - Multiplicación en coma flotante (dos decimales)
   - División en coma flotante (dos decimales)
```

Cada operación aritmética de coma flotante es su propia sub-opción: el usuario ingresa
DOS decimales, el núcleo los convierte a IEEE 754, opera y muestra el procedimiento
(alineación, operación, normalización, redondeo).

**Entrada de coma flotante:** siempre **decimal puro**. La conversión a IEEE 754
ocurre dentro del núcleo; el usuario nunca ingresa campos descompuestos a mano.

La división vive conceptualmente **dentro de Aritmética de enteros** (como en el libro).

---

## 4. Estructura de archivos

```
Arqui/
├── index.html              # Página única; menú lateral + área de contenido
├── css/
│   └── estilos.css         # Tema claro/oscuro, cards modernas, tablas de registros
├── js/
│   ├── nucleo/             # LÓGICA PURA de bits (cero dependencia de la interfaz)
│   │   ├── binario.js      # Utilidades base: decimal<->binario, C1, C2, signo-mag, n bits
│   │   ├── conversiones.js # Sección 1
│   │   ├── aritmetica.js   # Sección 2: suma/resta, mult. sin signo, Booth
│   │   ├── division.js     # Sección 2 (archivo aparte por tamaño): división con/sin signo
│   │   └── flotante.js     # Sección 3: IEEE 754 y sus operaciones
│   ├── ui/                 # INTERFAZ
│   │   ├── app.js          # Navegación del menú lateral, ruteo entre operaciones
│   │   └── render.js       # Dibuja resultados y las tablas de "ver procedimiento"
│   └── tests/
│       └── tests.js        # Casos tomados de los ejemplos del libro
└── README.md
```

**Principio central:** `nucleo/` no sabe nada de HTML ni botones. Recibe números,
devuelve resultados + pasos. `ui/` los dibuja. Esto hace cada algoritmo testeable
de forma aislada y mantiene los archivos enfocados.

> Nota técnica (carga de scripts): los scripts se cargan con etiquetas `<script>`
> clásicas (no módulos ES) para evitar restricciones de CORS al abrir el archivo con
> `file://` por doble clic. Cada archivo expone sus funciones en un espacio de nombres
> global (p. ej. `Nucleo.Aritmetica.booth(...)`). Se evita deliberadamente cualquier
> herramienta de build (Vite/empaquetadores) y los ES Modules, porque ambos requieren
> servidor o paso de compilación —justo la fricción que se quiere evitar en clase—.

> Nota técnica (precisión): el núcleo **nunca** confía la aritmética al tipo `Number`
> de JS (doble precisión, pierde exactitud entera > 53 bits). Todas las operaciones se
> hacen manipulando **cadenas de bits** de longitud n. La conversión a decimal para
> mostrar usa `BigInt`. Esto soporta cualquier n y refleja el funcionamiento real de
> los registros del libro.

> Nota técnica (render centralizado): la interfaz no muta el DOM de forma dispersa.
> `ui/app.js` mantiene el estado de la operación activa y llama a una función de render
> principal en `ui/render.js` que **limpia el contenedor central y lo repuebla** según
> esa operación. Así el estado visual queda en un solo lugar.

---

## 5. Contrato entre lógica e interfaz

Cada función del núcleo devuelve un objeto con **resultado** y **traza de pasos**.
La interfaz solo recorre `pasos` para dibujar la tabla del libro.

Ejemplo (Booth):

```js
booth(multiplicando, multiplicador, nBits) -> {
  resultado: -54,
  binario: "11001110",
  overflow: false,
  pasos: [
    { ciclo: "init", A: "00000", Q: "10011", Qm1: "0", operacion: "valores iniciales" },
    { ciclo: 1, A: "01110", Q: "10011", Qm1: "0", operacion: "Q0Q-1 = 10 -> A <- A - M" },
    { ciclo: 1, A: "00111", Q: "01001", Qm1: "1", operacion: "desplazamiento aritmético" },
    // ...
  ]
}
```

- El **resultado** se muestra siempre.
- Los **pasos** se despliegan solo al pulsar "ver procedimiento" (enfoque mixto).

Estructuras análogas para:
- Multiplicación sin signo: pasos con campos `C, A, Q, operacion`.
- División: pasos con `A, Q, operacion` (desplazar / restar / restaurar).
- Conversiones: pasos describiendo inversión de bits y suma de 1.
- Coma flotante: pasos de descomposición (signo/exp/mantisa), alineación,
  operación, normalización y redondeo.

---

## 6. Algoritmos (resumen fiel al libro)

### 6.1 Representación de enteros

**Rangos representables (Tabla 9.1, §9.2).** Al elegir n bits y la representación, la
app muestra el rango válido y valida la entrada (si un número no cabe, avisa antes de
operar):

| Representación | Rango con n bits | Cero |
|----------------|------------------|------|
| Sin signo | `0` a `2^n - 1` | uno |
| Signo-magnitud | `-(2^(n-1) - 1)` a `+(2^(n-1) - 1)` | doble (+0 y -0) |
| Complemento a 1 | `-(2^(n-1) - 1)` a `+(2^(n-1) - 1)` | doble (+0 y -0) |
| Complemento a 2 | `-2^(n-1)` a `+(2^(n-1) - 1)` | uno |

- **Signo-magnitud:** bit más significativo = signo; resto = magnitud.
- **Complemento a 1:** positivos igual que signo-magnitud; negativos = complemento
  booleano (invertir cada bit).
- **Complemento a 2:** negación = complemento booleano + sumar 1.

### 6.2 Aritmética de enteros
- **Suma/resta C2:** sumar como enteros sin signo; el acarreo más allá del bit de
  signo se **ignora**. Resta = sumar el C2 del sustraendo.
- **Regla de overflow:** si ambos operandos tienen el mismo signo y el resultado
  tiene signo opuesto -> desbordamiento.
- **Multiplicación sin signo (C, A, Q):** init C=A=0, M=multiplicando, Q=multiplicador,
  Cuenta=n. Por ciclo: si Q0=1 -> A<-A+M (acarreo en C); desplazar C,A,Q a la derecha;
  Cuenta--. Producto de 2n bits en A,Q.
- **Booth (A, Q, Q-1):** init A=0, Q-1=0, Cuenta=n. Por ciclo, según Q0Q-1:
  `10`->A<-A-M, `01`->A<-A+M, `00`/`11`->nada; luego desplazamiento **aritmético**
  a la derecha de A,Q,Q-1; Cuenta--. Producto en A,Q.
- **División sin signo (con restauración):** init A=0, M=divisor, Q=dividendo,
  Cuenta=n. Por ciclo: desplazar A,Q a la izquierda; A<-A-M; si A>=0 -> Q0=1; si A<0
  -> Q0=0 y restaurar A<-A+M; Cuenta--. Cociente en Q, resto en A.
- **División con signo C2:** dividendo extendido en signo a 2n bits; según signos de
  M y A se suma o resta; ajuste final de signo del cociente (C2 de Q si los signos de
  divisor y dividendo difieren).

### 6.3 Coma flotante (IEEE 754)
- **Entrada:** siempre decimal puro; el núcleo hace la conversión a IEEE 754.
- **Conversión:** decimal -> parte entera y fraccionaria en binario -> normalizar a
  `1.xxx x 2^E` -> exponente sesgado -> ensamblar signo + exponente + mantisa (con bit
  implícito). Se muestra cada sub-paso.
- **Formatos:** simple (1 signo + 8 exp, sesgo 127 + 23 mantisa); doble (1 + 11,
  sesgo 1023 + 52). Bit implícito 1 a la izquierda de la coma.
- **Suma/resta:** comprobar ceros; alinear exponentes desplazando la mantisa menor a
  la derecha; sumar/restar mantisas; normalizar (desplazar hasta bit más significativo
  = 1, ajustando exponente); redondear. Detectar overflow/underflow de exponente.
- **Multiplicación:** sumar exponentes y **restar el sesgo** una vez; multiplicar
  mantisas (signo por XOR); normalizar y redondear.
- **División:** restar exponentes y **sumar el sesgo**; dividir mantisas; normalizar y
  redondear.

---

## 7. Flujo de uso

1. Abrir `index.html` -> menú lateral con las 3 secciones.
2. Elegir sección -> se despliegan sus operaciones.
3. Elegir operación -> formulario (números + nº de bits). Al fijar n y la
   representación, se muestra el **rango válido** (sección 6.1) bajo el campo.
4. "Calcular" -> resultado inmediato.
5. (Opcional) "Ver procedimiento" -> tabla de registros paso a paso.
6. Validaciones: número fuera del **rango representable** para esa n/representación,
   overflow, división por cero, entradas no válidas. Se avisa antes de operar.

---

## 8. Testing

`js/tests/tests.js` con casos tomados **directamente de los ejemplos del libro**
(p. ej. Booth que da -54; sumas con overflow de la Figura 9.3; división de la
Figura 9.15). Se ejecutan desde una página de tests o la consola del navegador.
Garantiza correctitud antes de presentar en clase.

---

## 9. Estrategia semanal (revelar por fases)

El proyecto se construye completo, pero modular. Cada semana se "activa"/presenta la
parte que corresponde a la teoría vista:

1. Semana actual: Representación de enteros + Aritmética (suma, resta, multiplicación).
2. Siguiente: División.
3. Después: Coma flotante.
4. Cierre: pulido visual final de la interfaz.

---

## 10. Fuera de alcance (YAGNI)

- Frameworks (React/Vue) y herramientas de build.
- Backend / base de datos.
- Operaciones no incluidas en el Cap. 9 de Stallings.
- Persistencia de historial entre sesiones (se puede evaluar más adelante si la
  profe lo pide).
