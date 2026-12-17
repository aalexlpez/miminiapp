# ADR-MMA-031 — Taller PDF: librerías PDF locales, cargadas solo en la miniapp

**Estado:** `Aprobada` · 2026-12-16 · propuesta por el agente (Claude Code) a petición del propietario y aprobada el mismo día con «Apruebo lo que propusiste pero si en el camino algo se complica o falla podemos plantear otros caminos». Aprueba A1–A10 y las dos condiciones de consulta (A2 y A8).
**Precisión del propietario:** si algo se complica o falla en el camino, se plantean alternativas. Cualquier cambio (otra librería, quitar una, otro mecanismo de publicación, otra forma de procesar) se propone y se aprueba antes de implementarlo.
**Responsable de aprobación:** propietario de MiMiniApp.
**Identificador:** ADR-MMA-031, reservado según H-009 al integrarse en `staging` el 2026-12-17 (PR #79, `1b5cfe1`). El 2026-12-16 estaba libre en `staging` (`d79f721`) y en todas las ramas remotas, sin PR abiertas.
**Relacionada con:** [ficha de Taller PDF v01](../product-specs/taller-pdf.md), PROD-05, PROD-07, PRIV-01, PROD-15 (Créditos), ADR-MMA-011 (registro modular), ADR-MMA-022 (estándar de frontend), ADR-MMA-025 (iconos y activos), ADR-MMA-028 (Minifoto: procesamiento local).

**Enmienda del 2026-12-16 (A3 y A8, TP-01/I1).** El prototipo confirma la vía de Vite, pero por ella pdf.js no puede usar las piezas que busca por nombre fijo: la gestión de color (`qcms_bg.wasm` y el perfil CMYK `CGATS001Compat-v2-micro.icc`) y las alternativas sin WebAssembly de JPEG 2000 y JBIG2. El propietario acepta con «Acepto las cuatro» la opción recomendada: no se publican esas piezas y no se usa `public/`. Efecto solo en la vista previa: colores un poco distintos en imágenes con perfil ICC, y «Sin vista previa» para esos escaneos en un navegador sin WebAssembly. La salida no cambia. Por lo tanto qcms sale de los créditos de A9. Evidencia: [informe de I1](../exec-plans/active/TP-01-taller-pdf.md#informe-de-i1).

**Enmienda del 2026-12-17 (A9, Q11 de TP-01/I5).** El build del sitio descarta los comentarios de licencia de los *chunks* (también los `@license` de React); solo el *worker* de pdf.js conserva el suyo porque se copia tal cual. El propietario aprueba con «Apruebo Q11» la opción recomendada: los textos completos de licencia se publican como archivos del sitio en `public/licenses/`, compartidos y siempre publicados, como `/fonts/*-OFL.txt`; Créditos enlaza cada uno, y una prueba unitaria comprueba que son copias exactas de los de `node_modules`. «Se conservan en el build» significa que se publican con él. Se agregan los CMaps de Adobe (BSD-3), que se publican y faltaban en la lista. **Q12 (aprobada el 2026-12-17 con «Apruebo Q12»):** las fuentes Liberation que trae pdf.js son la versión 1.07.4, con la licencia de Red Hat (GPL v2 con excepción para fuentes), no SIL OFL 1.1 como decía A3. Se mantienen sin modificar, su licencia se publica en `/licenses/` y Créditos las lista con su licencia real; A3 queda corregida.

Se registra en el [registro de decisiones](index.md#registro) como `Aprobada`; el identificador queda reservado al integrar en `staging`. La aprobación no autoriza instalar dependencias ni implementar: eso corresponde al ExecPlan TP-01.

---

## 1. Contexto

* Hoy el sitio solo tiene `react` y `react-dom` como dependencias de ejecución. Minifoto (ADR-MMA-028) demostró que un procesamiento serio de archivos puede ser 100 % local, pero lo hizo sin librerías porque Canvas alcanza para fotos.
* **Un PDF no se puede manejar con APIs del navegador.** Leer su estructura (referencias cruzadas, flujos de objetos, compresión, cifrado), dibujar sus páginas y escribir uno nuevo exige una implementación completa del formato. Escribirla a mano sería un proyecto en sí mismo y una fuente de errores de seguridad.
* Por lo tanto, la V1 de Taller PDF (9 herramientas) solo es posible incorporando **dependencias relevantes**, que es una decisión técnica según `docs/design-docs/index.md`.
* El sitio es estático (ADR-MMA-001/004) y su publicación es selectiva por miniapp. Lo que se agregue no debe afectar al peso ni al comportamiento de la portada ni de otras miniapps.

## 2. Decisión propuesta

### A1. Visor: `pdfjs-dist` (pdf.js de Mozilla)

* Versión exacta **6.5.438** (la vigente el 2026-12-16), Apache-2.0, mantenida por Mozilla (es el visor de Firefox).
* **Uso:** abrir los PDF, detectar si están protegidos, contar las páginas, dibujar miniaturas y vistas en grande, y convertir páginas a JPG.
* **Configuración de seguridad:**
  * solo se dibuja en Canvas, sin capa de anotaciones, enlaces ni formularios interactivos;
  * sin scripts de PDF: no se publica el motor `quickjs-eval`;
  * sin XFA (`enableXfa: false`);
  * sin fuentes del sistema;
  * la opción `isEvalSupported` ya no existe en la v6, así que se verifica en el prototipo que el visor no evalúa código.
* **Su *worker* propio** se sirve desde el mismo sitio, nunca desde un CDN.

### A2. Escritura: `pdf-lib`

* Versión exacta **1.17.1**, MIT.
* **Uso:**
  * copiar páginas entre documentos (unir, separar, extraer, ordenar y quitar, sin pérdida);
  * fijar la rotación de cada página;
  * crear las páginas de fotos (JPG o PNG incrustados);
  * generar el ejemplo de la demo.
* **Se elige el original y no el fork mantenido (`@cantoo/pdf-lib`) para la V1** porque:
  * la V1 no necesita cifrado, que es la principal ventaja del fork;
  * el original tiene 4 dependencias pequeñas y estables (`@pdf-lib/standard-fonts`, `@pdf-lib/upng`, `pako`, `tslib`);
  * el fork suma `culori`, `fflate` y `node-html-better-parser` con rangos abiertos (`>=`) y pesa más (253 KB gz frente a 207 KB gz);
  * el original lleva años sin cambios y está muy usado. Su riesgo es no recibir correcciones; se mitiga procesando en un *worker* con tiempo máximo y con pruebas de PDF malformados.
* **Revisión al llegar a la V3:** si se aprueba «Proteger PDF», se reevalúa el cambio al fork en una decisión aparte.

**Condición del prototipo (día 1): ¿basta con pdf.js?**
La v6 de pdf.js trae una función `extractPages` que une documentos, incluye o excluye páginas, las ordena e inserta imágenes como páginas. En su API pública no encontré cómo girar páginas ni cómo controlar el tamaño de hoja y la calidad de las fotos.

* El primer día del prototipo se comprueba si pdf.js por sí solo cumple TP-01 a TP-05 de la ficha.
* Si los cumple, se propone al propietario **la variante sin `pdf-lib`**: un ahorro de unos 207 KB gz y una dependencia menos. No se implementa hasta su confirmación.
* Si no los cumple, se sigue con A2 tal como está aquí.

### A3. Recursos extra de pdf.js

Algunos PDF necesitan recursos adicionales **solo para la vista previa**:
* fuentes estándar no incrustadas (`standard_fonts`, 820 KB);
* tablas de caracteres de idiomas asiáticos (`cmaps`, 1,7 MB);
* decodificadores de imagen de escaneos JPEG 2000 y JBIG2, y gestión de color (`openjpeg.wasm`, `jbig2.wasm`, `qcms_bg.wasm` y sus alternativas sin WebAssembly).

La decisión sobre estos recursos:
* Se publican desde el mismo sitio y **se descargan solo cuando un PDF los pide**.
* No se publica `quickjs-eval` (469 KB), porque es el motor de scripts de PDF.
* Licencias: Apache-2.0, MIT, BSD-2/BSD-3 (OpenJPEG, PDFium JBIG2, fuentes Foxit, CMaps de Adobe), todas permisivas, y la licencia de Red Hat para las fuentes Liberation 1.07.4: GPL v2 con una excepción para fuentes incrustadas en documentos (corregido el 2026-12-17, Q12; antes decía SIL OFL 1.1). Se publican sin modificar, como archivos aparte que el navegador descarga, así que la GPL no alcanza al código del sitio.
* Sin estos recursos, la salida no cambia, porque `pdf-lib` copia los datos de la página tal cual. Solo la miniatura podría verse incompleta.

### A4. ZIP con código propio

* Separar y «Guardar como imágenes» entregan varios archivos en un ZIP.
* Se escribe un generador propio y acotado: método «sin compresión» (STORE; los PDF y JPG ya vienen comprimidos), CRC-32, nombres en UTF-8, unas 100 líneas con pruebas.
* Alternativa válida: `fflate` (MIT, unos 8 KB gz). Se descarta para no sumar dependencias por algo tan acotado.

### A5. Dónde corre cada cosa

* **pdf.js** usa su propio *worker*.
* **pdf-lib** corre en un *worker* de módulo propio de la miniapp. Unir o separar decenas de MB bloquearía el hilo principal y rompería el INP ≤ 200 ms.
* El hilo principal solo maneja la interfaz y dibuja las miniaturas que recibe.
* Cada operación tiene un **tiempo máximo**. Si se supera, se termina el *worker*, se crea uno nuevo y se explica el error.
* Las miniaturas se dibujan de forma diferida (solo las visibles), en cola y con cancelación.
* **Diferencia con Minifoto:** ADR-MMA-028 empezaba en el hilo principal y dejaba el *worker* condicionado a una medición. Aquí el *worker* es parte de la decisión desde el inicio, porque el tamaño de los PDF lo hace necesario.

### A6. Carga y peso

* **El catálogo, la portada y las otras miniapps no descargan nada nuevo.** Las librerías solo entran en el grafo de módulos de Taller PDF.
* La página se vuelve interactiva sin esperar a las librerías. Inmediatamente después empiezan a descargarse en segundo plano, para que estén listas cuando la persona elija archivos.
* **Costo medido** (archivos minificados de npm, gzip -9):

  | Pieza | Peso aproximado (gz) |
  |---|---|
  | pdf-lib | 207 KB |
  | pdf.js | 136 KB |
  | *worker* de pdf.js | 378 KB |
  | **Total** | **unos 720 KB, una vez por visita** |

  Las cifras reales dentro del build (Brotli, *tree-shaking*) se miden en el prototipo y se registran en el ExecPlan.
* **«Sin conexión»** significa lo mismo que en Minifoto: con la página abierta y sus librerías ya descargadas, sin *service worker*. Los recursos de A3 pueden faltar sin conexión, con el efecto descrito en A3.

### A7. Privacidad (PRIV-01)

* Los archivos se procesan solo en el navegador. No se guardan en ningún almacenamiento ni aparecen en la URL ni en el título.
* La única actividad de red es la carga de los recursos del propio sitio.
* Solo salen del dispositivo con «Descargar» o «Compartir», que son acciones explícitas.
* La salida no copia los datos de documento de los originales (autor, título, programa) y quita Exif, XMP e IPTC de las fotos JPG sin recomprimirlas.
* Se actualiza la página de Privacidad con la entrada de Taller PDF. La tabla de almacenamiento no cambia.

### A8. Publicación selectiva y activos

* Las librerías, los *workers* y los recursos de A3 **pertenecen a la miniapp**. La publicación selectiva los incluye solo cuando Taller PDF está seleccionada.
* **Mecanismo preferido:** importarlos como módulos o URLs de Vite desde `src/miniapps/taller-pdf/`, para que sigan el grafo de la miniapp sin tocar contratos compartidos. Para `cmaps` y `standard_fonts`, eso implica cargadores propios que traduzcan cada nombre de archivo a su URL generada.
* **Si el prototipo muestra que no es viable,** la alternativa es `public/taller-pdf/` registrado en `scripts/publication/public-assets.json`. En ese caso se informa antes de implementar, porque amplía el uso de ese registro más allá de iconos.
* **Límites de Cloudflare:** se suman unos 200 archivos, todos por debajo de 2 MB. Está lejos de los límites del plan gratuito de Workers Static Assets. Costo: 0 USD.

### A9. Créditos y licencias (PROD-15)

La página de Créditos agrega estas piezas con su licencia y enlace al texto completo:

* **Librerías:** pdf.js (Apache-2.0), pdf-lib (MIT), `@pdf-lib/standard-fonts` (MIT), `@pdf-lib/upng` (MIT), `pako` (MIT y Zlib), `tslib` (0BSD).
* **Recursos de pdf.js:** OpenJPEG (BSD-2), decodificador JBIG2 de PDFium (BSD-3 y Apache-2.0), fuentes Foxit (BSD-3), CMaps de Adobe (BSD-3, agregados el 2026-12-17) y fuentes Liberation 1.07.4 (GPL v2 con excepción para fuentes, Q12). qcms (MIT) no se publica desde la enmienda del 2026-12-16.

Los avisos de licencia se conservan en el build: desde la enmienda del 2026-12-17, sus textos completos se publican en `/licenses/` y Créditos los enlaza.

### A10. Mantenimiento

* Versiones exactas en `package.json` y el *lockfile*, como el resto del proyecto.
* En cada iteración que toque Taller PDF se revisan los avisos de seguridad de estas dependencias (`npm audit` y las notas de versión de pdf.js).
* Ante una corrección de seguridad de pdf.js, se actualiza en una iteración propia con sus pruebas.
* No se activa ninguna automatización de actualizaciones: eso requeriría su propia aprobación.

## 3. Alternativas consideradas

| Alternativa | Por qué no |
| --- | --- |
| Sin librerías (lector y escritor de PDF propios) | El formato es enorme y está lleno de casos especiales. El riesgo de errores y fallas de seguridad es alto y el costo, desproporcionado. |
| Solo pdf.js (sin pdf-lib) | **Prometedora, pero sin confirmar.** No vi en su API pública cómo girar páginas ni cómo controlar la hoja de las fotos. Queda como condición del prototipo (A2). |
| Fork `@cantoo/pdf-lib` | Mantenido y con cifrado, pero más pesado y con más dependencias de rango abierto. Se reconsidera para la V3. |
| MuPDF.js, Ghostscript WASM, BentoPDF | Licencia AGPL: obligaría a publicar el código del sitio, que es privado (`UNLICENSED`). |
| Motores PDFium compilados a WebAssembly | Varios MB de WebAssembly para lo que pdf.js ya resuelve. No los evalué a fondo. |
| Servicios en línea (API de iLovePDF o similares) | Contrarios a PROD-05, PROD-07 y PRIV-01: los archivos saldrían del dispositivo. |
| `fflate` para el ZIP | Válida, pero suma una dependencia para unas 100 líneas de código. |
| Cargar las librerías desde un CDN | Petición externa contraria a PROD-05, y dependencia de un tercero en tiempo de ejecución. |

## 4. Consecuencias

**Positivas**
* Habilita la V1 de 9 herramientas y deja la base para la V2 (comprimir, numerar, marca de agua y firmar) sin nuevas dependencias.
* La privacidad se puede demostrar en video (modo avión).
* Ninguna otra página paga el peso.

**Negativas y riesgos**
* Primeras dependencias de ejecución de terceros fuera de React: más superficie que mantener y auditar.
* Unos 720 KB gz por visita a esta miniapp.
* `pdf-lib` original sin mantenimiento activo.
* Memoria limitada en celulares con PDF grandes, que se mitiga con los límites D-T5 medidos.
* PDF protegidos rechazados en la V1.

**Reversión**
* El costo es moderado y queda confinado a la miniapp: quitarla elimina las dependencias sin tocar otras partes.
* Cambiar `pdf-lib` por el fork o por la variante solo pdf.js afecta únicamente al *worker* de escritura.

## 5. Verificación

Se acredita con los criterios TP-08, TP-09, TP-11 y TP-12 de la ficha, más:
* comprobación de que `dist/` de otras páginas no referencia ningún archivo de pdf.js ni de pdf-lib;
* publicación selectiva sin Taller PDF que no contiene sus recursos, y con Taller PDF que sí los contiene;
* registro de red en E2E con solo peticiones al mismo origen, y recursos de A3 pedidos únicamente con PDF que los necesitan;
* ausencia de `quickjs-eval` en el build;
* pesos reales registrados en el ExecPlan.

## 6. Qué se aprobó

1. **A1–A10** tal como están: pdf.js 6.5.438 + pdf-lib 1.17.1, recursos extra bajo demanda, ZIP propio, *workers*, carga solo en la miniapp, privacidad, publicación selectiva, créditos y mantenimiento.
2. **La condición del prototipo de A2:** si pdf.js basta, se vuelve a consultar antes de quitar pdf-lib.
3. **La condición de A8:** si hay que usar `public/` y `public-assets.json`, se vuelve a consultar.

## Historial

| Fecha | Estado | Actor | Motivo |
| --- | --- | --- | --- |
| 2026-12-16 | `Propuesta` | Agente (Claude Code), a petición del propietario | El propietario pide «Preparar ficha y ADR» para la V1 de Taller PDF. Versiones, licencias y pesos verificados contra el registro de npm ese mismo día. |
| 2026-12-16 | `Aprobada` | Propietario | «Apruebo lo que propusiste pero si en el camino algo se complica o falla podemos plantear otros caminos»: aprueba A1–A10 y las condiciones de A2 y A8, con la precisión de plantear alternativas si algo falla. No autoriza implementación. |
| 2026-12-16 | `Aprobada`, registrada | Agente (Claude Code) | Se registra en el repositorio con el identificador ADR-MMA-031 y la ejecución prevista en el ExecPlan [TP-01](../exec-plans/active/TP-01-taller-pdf.md), en `Borrador`. Sin cambios de contenido. |
| 2026-12-16 | `Aprobada`, enmendada | Propietario / Claude Code | «Acepto las cuatro»: A3 y A8 por la vía de Vite, sin gestión de color ni alternativas sin WebAssembly, tras el informe de I1 de TP-01. |
| 2026-12-17 | `Aprobada`, enmendada | Propietario / Claude Code | «Apruebo Q11»: textos de licencia publicados en `/licenses/` y enlazados desde Créditos; se agregan los CMaps de Adobe. Queda abierta Q12 (licencia de las fuentes Liberation). |
| 2026-12-17 | `Aprobada`, enmendada | Propietario / Claude Code | «Apruebo Q12»: las fuentes Liberation 1.07.4 se mantienen, con su licencia real (GPL v2 con excepción para fuentes) publicada y en Créditos; A3 corregida. |
