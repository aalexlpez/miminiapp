# MF-01 · Minifoto

## Control

* **Estado:** `Aceptado`
* **ID del plan:** MF-01.
* **Rama de trabajo estable:** `feature/mf01-minifoto`, creada el 2026-12-04 desde `docs/minifoto-definicion` (`a5c3cdb`), que es `staging` en `c12907b` más los tres commits de documentación de la [PR #62](https://github.com/aalexlpez/miminiapp/pull/62). El propietario prefiere desarrollar antes de fusionar ninguna PR; la rama se sincroniza desde `staging` antes de cada PR.
* **Iteración actual:** ninguna; plan cerrado.
* **Responsable de aprobación, autorización y aceptación:** propietario de MiMiniApp.
* **Agente ejecutor:** Claude Code. Según H-009, es el único agente para este plan, su rama y la miniapp `minifoto`.
* **Creado / última actualización:** 2026-12-04 / 2026-12-09.
* **Dependencias / bloqueos de inicio:** ninguno. No depende de otros planes abiertos ni modifica Plan B, Receta a medida ni Sopesa. La [PR #49](https://github.com/aalexlpez/miminiapp/pull/49) (Cuentas claras, de Codex, en pausa) también propone un ADR-MMA-028; según H-009 conserva el número quien integra primero en `staging`. La PR #62 se integró primero (`010e4d1`), así que Minifoto conserva ADR-MMA-028.
* **Autorización vigente:** el 2026-12-04 el propietario responde «si, apruebo y autorizo»: aprueba este plan y autoriza I1–I5. Pide desarrollar las iteraciones antes de fusionar ninguna PR y fusionar cuando haya un avance considerable, de una en una y esperando cada despliegue. El 2026-12-04, tras ver los cambios de la revisión, responde «Aprobado y autorizado»: aprueba el prototipo (Q1) y autoriza el alta en el catálogo de staging (Q4). Producción no está autorizada.

## Objetivo y resultado esperado

Entregar Minifoto / Photo Shrinker en ES/EN según la [experiencia v01](../../product-specs/minifoto-experiencia.md) y la [ficha v01](../../product-specs/minifoto.md). La persona:

1. elige una foto;
2. escribe el peso máximo que le pide el formulario y, si quiere, una medida;
3. se lleva una copia en JPG que cumple, sin datos ocultos y sin que la foto salga de su dispositivo.

El momento principal es el peso que baja. El propietario aprueba la dirección visual sobre un prototipo antes de completar el resto, como en Sopesa.

## Alcance

* Módulo nuevo en `src/miniapps/minifoto/`:
  - dominio puro en `domain/`;
  - interfaz con React (`App.tsx` y componentes);
  - estilos;
  - textos ES/EN con paridad;
  - punto de entrada `entry.astro`.
* Registro en `src/miniapps/registry.ts`, con descriptor `productivity` (D-M1), `presentation: 'focused'` e icono propio en `public/brand/minifoto/`.
* Estado `draft` hasta que se autorice el alta en el catálogo de staging (I3).
* Diccionario de Minifoto en `tests/unit/spanish-variant.test.ts`.
* Fotos de prueba sintéticas y pequeñas en `tests/fixtures/minifoto/`, nunca de personas reales. Las fotos grandes (48 MP, más de 50 MB) se generan durante la prueba y no se guardan.
* Pruebas de dominio, componentes y E2E; capturas y videos cortos para la revisión del propietario.

## Exclusiones relevantes

* Todo lo excluido en la ficha:
  - fondos, caras y retoques;
  - varias fotos y PDF;
  - salida PNG o WebP (D-M2);
  - requisitos por país (D-M3);
  - mostrar coordenadas (D-M4);
  - guardar la foto o el requisito.
* Producción.
* Cambios en la plataforma, el catálogo, otras miniapps, tokens o fuentes, salvo el registro de la miniapp.
* Dependencias nuevas, *service worker* y automatizaciones.
* El merge, que es humano.

## Decisiones aprobadas aplicables

* ADR-MMA-001/002/003/005/006/008/011/015/016: stack, procesamiento local, aislamiento de módulos, herramientas, catálogo e idiomas.
* ADR-MMA-017/019/022/023/025: identidad, apariencia, estándar frontend, marco `focused` e icono local.
* **ADR-MMA-028**, aprobada el 2026-12-04, con sus tres precisiones:
  - «sin conexión» significa con la página ya abierta, con todo el código cargado con ella y sin *service worker*;
  - 1 KB = 1000 bytes;
  - el *worker* se decide midiendo en I1.
* Experiencia v01 con D-M1 a D-M5 y ficha v01, aprobadas el 2026-12-04 («vale, acepto todo lo que propones»).
* Circuito de entrega según ADR-MMA-004/009/014, PROD-03 y la [norma de idioma](../../standards/LANGUAGE.md).
* FRONTEND FE-Q04/FE-Q05/FE-M06 y H-008, para las skills Impeccable y Web Design Guidelines.
* H-005 (regresión final), H-007 (una rama, commits por iteración) y H-009 (coordinación de agentes).

## Cuestiones pendientes

| # | Cuestión | Propuesta | Bloquea |
| --- | --- | --- | --- |
| Q1 | Aprobación visual del prototipo. | **Aprobado el 2026-12-04** («Aprobado y autorizado»), tras incorporar «Girar», compartir tras guardar y etiquetas en una línea. La fusión a `staging` espera a que el propietario la indique. | — |
| Q2 | ¿*Worker* con `OffscreenCanvas` o hilo principal? | **Decidido en I1 (2026-12-04): hilo principal.** Con CPU 4× cumple los presupuestos de tiempo y el encuadre no produce fotogramas largos; el cálculo de 12 MP produce un fotograma de 283 ms (ver Progreso). Se revisa en I4. Ambas opciones están cubiertas por ADR-MMA-028. | — |
| Q3 | Tamaño del ejemplo (D-M5). | **Decidido en I1: se mantiene 4000 × 3000.** Con CPU 4× se abre en unos 3 s y el resultado de 200 KB tarda 2,2 s, lejos de los 10 s. | — |
| Q4 | Alta en el catálogo de staging (`status: 'published'` con `publishedAt`). | **Autorizada el 2026-12-04** («Aprobado y autorizado»). Solo staging; producción no está autorizada. | — |
| Q5 | Fotos reales de un Android y un iPhone (MF-10). | El 2026-12-04 el propietario aporta una foto ficticia de un Xiaomi Poco F5 «para que tengas una referencia»: JPG de 2,57 MB y 3280 × 2464, sin etiqueta de orientación, con marca, modelo y fechas, y un bloque GPS **vacío**. Se usa en local y nunca se guarda en el repositorio. Falta un iPhone; si no es posible, MF-10 queda como límite declarado para iPhone. | Solo MF-10 |
| Q7 | En «Como está», ¿reducir la medida antes de bajar la calidad por debajo de 0,50? | **Aprobado el 2026-12-09** («Si, haz todo lo que me recomiendas. Acepto»). En «Como está» la búsqueda de calidad empieza en 0,50 y la medida se reduce antes; solo en 320 px de lado mayor se baja hasta 0,30, con el aviso. La ficha queda enmendada. | — |
| Q8 | Con un límite mayor que la foto, ¿la copia puede pesar más que el original? | **Aprobado el 2026-12-09** («Si, haz todo lo que me recomiendas. Acepto»). En «Como está», si la foto pesa menos que el límite, se busca primero la mayor calidad, de 0,50 a 0,95, que no supere su peso; si no la hay, rige el límite. La ficha queda enmendada. | — |
| Q6 | Icono. | Lo prepara el agente con la familia de siluetas; el propietario puede sustituirlo (experiencia §7.2). | — |

## Método de diseño

* **Impeccable** con la adaptación local de H-008, en modo Operate.
  - El motor se prepara con `.agents/skills/impeccable/scripts/miminiapp-impeccable prepare`, verificado por SHA-256.
  - En la ejecución:
    - *craft-floor* antes de cada edición de interfaz;
    - el detector sobre lo cambiado;
    - *animate* para el contrato del peso que baja;
    - *polish* y *audit* en I4.
  - El contrato de dirección vive en la experiencia v01 (§3–§9). La adaptación local no autoriza crear PRODUCT.md, DESIGN.md ni briefs.
* **Revisión de un solo contexto, no independiente.** La adaptación no autoriza los subagentes de revisión de Impeccable.
* **Web Design Guidelines** revisa la implementación con el snapshot local de reglas.

## Cadencia

Cada iteración termina con su verificación local y un commit `tipo(MF-01/Ix): descripción en inglés`.

1. **I1 se detiene en un punto de revisión humana.** Se envían al propietario capturas y videos del prototipo, y se espera su aprobación visual.
2. Con esa aprobación, I2 a I5 avanzan seguidas, mientras se cumplan sus condiciones de salida y no aparezca una decisión nueva.
3. No se fusiona ninguna PR hasta que el propietario lo indique, cuando haya un avance considerable (indicación del 2026-12-04). Las PR se fusionan de una en una y se espera a que termine cada despliegue a `staging`. La PR #62 puede fusionarse antes que la de este plan o quedar incluida en ella, según indique el propietario.

## Trabajo previsto

### I1 · Prototipo navegable de la dirección

* **Entrada.**
  - Plan autorizado y PR #62 fusionada.
  - Rama creada desde `staging`.
  - Base registrada por SHA, con `npm run verify` en verde.
* **Trabajo.**
  - Módulo `minifoto` como `draft`, con los tres pasos de la experiencia (§6) en celular y computadora:
    - elegir foto, también con el ejemplo;
    - peso con atajos y medida plegada;
    - «Lista», con el antes y el después.
  - Núcleo real del cálculo para que las cifras del prototipo sean verdaderas:
    - decodificación con la orientación correcta;
    - límite de 16 MP;
    - búsqueda binaria de calidad entre 0,30 y 0,95 con un máximo de 8 codificaciones;
    - reducción en «Como está».
    - El dominio recibe el codificador inyectado, para probarlo sin navegador.
  - Ejemplo generado con semilla fija y su bloque Exif ficticio (D-M5).
  - Detección de la presencia de datos ocultos, en su forma mínima.
  - Encuadre básico con dedo y ratón.
  - El peso que baja: número y barra de coral a lima en menos de 800 ms, y su variante con movimiento reducido.
  - Claro y oscuro.
  - Mediciones en Chromium con CPU 4×, para resolver Q2 y Q3:
    - generación del ejemplo;
    - apertura de una foto de 12 MP;
    - resultado de 600 × 600 y a tamaño completo;
    - tareas largas durante el encuadre.
  - Detector de Impeccable sobre lo cambiado.
* **Salida.**
  - Capturas a 393 × 851 y 1440 × 900 de cada paso, en claro y oscuro (ES, y EN en uno).
  - Un video corto del recorrido con el ejemplo, en movimiento normal y reducido.
  - Mediciones con la decisión de Q2 y Q3.
  - Pruebas unitarias de la búsqueda de calidad y de la reducción, con un codificador simulado.
  - Las pruebas existentes siguen pasando.
  - **Parada:** el propietario aprueba la dirección o pide cambios, que se hacen en I1.

### I2 · Dominio y cálculo completos

* **Entrada.** Prototipo aprobado.
* **Trabajo.** El contrato de cálculo completo de la ficha:
  - conversión de centímetros a píxeles (`round(cm ÷ 2,54 × ppp)`, de 72 a 600 ppp);
  - geometría del encuadre (proporción, zoom de 1× a 5×, nunca fuera de la foto, «Centrar»);
  - escalado por pasos de mitad;
  - transparencias sobre blanco;
  - «No cabe»:
    - con medida fijada, no se entrega archivo y se propone la mayor medida con la misma proporción que cabe;
    - en «Como está», se reduce con el factor `0,9 × √(límite ÷ obtenido)` y un mínimo de 320 px;
  - aviso de calidad baja por debajo de 0,50;
  - comprobación final: los bytes no superan el límite y, al volver a decodificar, las dimensiones son las esperadas;
  - recálculo tras 250 ms, descartando el cálculo anterior;
  - *worker*, si Q2 lo decidió.
  - Lector Exif propio y acotado: primeros 256 KB y presencia de GPS, `DateTimeOriginal`/`DateTime` y `Make`/`Model`. Un bloque dañado se ignora.
* **Salida.**
  - Pruebas unitarias de tabla con expectativas calculadas aparte: 2,5 × 3 cm → 295 × 354 px, encuadres en los bordes, factor de reducción, propuesta de medida y lector Exif con fotos de prueba válidas, dañadas y truncadas.
  - E2E en Chromium con codificación real (MF-01):
    - una colección de fotos de distintos tamaños, formatos y orientaciones, con límites de 20 a 2000 KB;
    - cada resultado ≤ límite en bytes y redecodificado con sus dimensiones;
    - sin bloques Exif, XMP ni IPTC en los bytes de salida.
  - Cubre MF-01, MF-02, MF-04 y el dominio de MF-03.

### I3 · Recorrido completo, salidas y catálogo

* **Entrada.** I2 completada.
* **Trabajo.**
  - Todos los estados de la ficha y los momentos difíciles de la experiencia (§10):
    - errores junto al campo;
    - HEIC no admitido;
    - archivos que no son imagen, dañados o de más de 50 MB;
    - fotos de más de 16 MP;
    - arrastrar y pegar en la computadora.
  - Encuadre completo: pellizco, rueda, botones, flechas, `+`/`-` y «Centrar».
  - «Guardar foto» con el nombre por idioma.
  - «Compartir» solo con `navigator.canShare({ files })`; cancelar no muestra error.
  - «Otra foto», que conserva el requisito y libera la anterior.
  - Privacidad: sin almacenamiento, `blob:` liberados, nada en la URL, el título ni el registro, y uso sin conexión tras cargar.
  - Teclado completo y anuncio accesible al terminar.
  - Pie de privacidad.
  - Icono, metadatos de la página y registro.
  - `published` con `publishedAt` solo si Q4 está autorizado.
  - Diccionario en la prueba de español neutro.
* **Salida.**
  - Componentes y E2E ES/EN con toque y teclado (MF-03, MF-05, MF-06, MF-07, MF-08), entre ellos:
    - descarga real;
    - menú nativo simulado;
    - registro de red vacío;
    - almacenamiento inspeccionado;
    - navegador desconectado;
    - foto de 48 MP medida en tiempo y memoria.
  - Catálogo, si se autorizó, y ambas rutas en el build.
  - `npm run verify` en verde.
  - Revisión de MF-10 con las fotos del propietario, si las ha aportado.

### I4 · Movimiento, rendimiento y acabado

* **Entrada.** I3 completada.
* **Trabajo.**
  - Contrato de movimiento completo, solo con `transform` y `opacity`:
    - paso 280 ms;
    - encuadre 160 ms;
    - peso que baja en menos de 800 ms.
  - Interrupción y variante reducida.
  - Presupuestos de rendimiento con CPU 4×: abrir 12 MP en menos de 1 s, 600 × 600 en menos de 1,5 s, tamaño completo en menos de 3 s, y sin tareas largas de más de 200 ms durante el encuadre.
  - «Reduciendo…» solo si tarda más de 400 ms.
  - Pase de Impeccable *polish* y *audit*, y revisión con Web Design Guidelines.
* **Salida.**
  - MF-09 con evidencia: duraciones, ausencia de saltos de diseño, perfil con CPU 4×, áreas táctiles de 48 px y axe en ambos temas.
  - Videos en movimiento normal y reducido.
  - Hallazgos corregidos o declarados.

### I5 · Regresión y análisis final

* **Entrada.** I1–I4 completadas, candidato identificado por SHA y rama sincronizada desde `staging`.
* **Trabajo.**
  - Contrastar el candidato con MF-01 a MF-11 y con la experiencia v01, incluida la prueba de los 10 segundos con el ejemplo.
  - Revisar el diff completo, Plan B, Receta a medida, Sopesa, el catálogo, la página 404 y la carga aislada del módulo.
  - Medir el peso propio y total servido frente a la base.
  - Axe en ES y EN, ambos temas y movimiento reducido.
  - Revisar los textos contra la norma de idioma.
  - Revisar la privacidad sobre el diff: ninguna petición, ningún almacenamiento y ninguna dirección `blob:` sin liberar.
  - `npm run verify` final y PR a `staging`.
* **Salida.**
  - Criterios trazados a evidencia, hallazgos y límites.
  - Capturas mínimas en `docs/review/mf01-i5/`.
  - Tras el merge humano, confirmar el despliegue y pasar a `Verificado` para la aceptación del propietario.

## Entorno y herramientas

* Node 24 de `/opt/node24/bin` y Chromium de Playwright, con datos y fotos sintéticos.
* Comandos:
  - `npm run test:unit`, `npm run test:components` y `npm run test:e2e`, según la iteración;
  - `npm run test:integration` para el aislamiento;
  - `npm run verify` en I3–I5.
* `npm run verify` tarda unos 6 minutos; no se edita código mientras corre.
* Antes de las E2E se cierra cualquier vista previa con `pkill -f "astro.mjs preview"`, porque Playwright necesita el puerto 4321.
* La codificación JPG real solo existe en el navegador. Por eso:
  - el dominio se prueba con un codificador simulado en las unitarias;
  - el contrato de bytes y dimensiones (MF-01, MF-04) se prueba en E2E con Chromium.
* Motor de Impeccable fijado y verificado por SHA-256 en `.local/skills/impeccable`, con el lanzador local.
* Los dispositivos físicos y los lectores de pantalla requieren al propietario. Incluye Safari en iPhone (límite de Canvas, HEIC, compartir) y Chrome en Android. Si no se prueban, quedan declarados como pendientes.

## Criterios de aceptación

MF-01 a MF-11 de la [ficha v01](../../product-specs/minifoto.md#aceptación-y-evidencia), y los indicadores de la experiencia (§16) que se pueden comprobar sin personas externas.

## Evidencia de I5

Candidato `ed89513` en `feature/mf01-minifoto`, que contiene `staging` (`c12907b`) sin cambios desde la creación de la rama. Capturas mínimas en [`docs/review/mf01-i5/`](../../review/mf01-i5/manifest.json).

| Criterio | Evidencia |
| --- | --- |
| MF-01 | `encoding.spec.ts` con codificación real en Chromium: 12 MP con metadatos, PNG, WebP, 24 MP y límites de 20, 100, 200, 500 y 2000 KB. En cada caso, bytes ≤ límite y JPG redecodificado con las dimensiones pedidas. Dominio: búsqueda de la mayor calidad que cabe con un codificador simulado. |
| MF-02 | Unitarias en tabla de centímetros a píxeles, encuadres en bordes y con zoom, y `turnSize`. E2E: orientación Exif 6 derecha al medir y al dibujar; «Girar» 90° a la derecha con la medida intercambiada; transparencia sobre blanco; 2,5 × 3 cm → 295 × 354. |
| MF-03 | E2E: medida fija que no cabe en 20 KB, sin archivo y con una propuesta que luego cabe; «Como está» reducido y dicho; aviso de calidad baja. Componentes y recorrido ES/EN. |
| MF-04 | Lector Exif en orden Intel y Motorola, solo en los primeros 256 KB, con bloques dañados y con el GPS vacío del Poco F5. E2E: se avisa de ubicación, fecha y modelo sin mostrar valores; el resultado no lleva bloques Exif, XMP ni IPTC. |
| MF-05 | E2E ES/EN: archivos que no son foto, HEIC con su mensaje, más de 50 MB, `accept` del selector, soltar y pegar en la computadora; 48 MP (15,5 MB) abierta en 3,0 s y reducida a 200 KB en 1,5 s, trabajada bajo 16 MP. |
| MF-06 | Componentes: teclado, Shift, `+`/`-`, botones, rueda entre 1× y 5× y «Centrar». E2E: arrastre, pellizco con toque CDP, rueda y bordes del encuadre con teclado. |
| MF-07 | E2E: descarga real `minifoto.jpg`/`photo-shrinker.jpg`; compartir el archivo solo con `canShare({ files })` y cancelar sin error; tras guardar, «Compartir Minifoto» y «Compartir MiMiniApp» con menú nativo simulado que recibe solo título, texto y URL, copia al portapapeles y enlace para copiar a mano. |
| MF-08 | E2E del recorrido ES/EN: ninguna petición tras cargar, sin almacenamiento ni cookies, URL y título sin cambios, sin conexión tras cargar, y `URL.revokeObjectURL` registrado para cada dirección `blob:` al cambiar de foto. Revisión del diff: ningún `fetch`, `localStorage`, `sessionStorage`, `indexedDB` ni `document.cookie` en el módulo. |
| MF-09 | Textos ES/EN completos y en la prueba de español neutro. Sin desplazamiento horizontal a 320, 393 y 1440 px, ni con texto al 200 % (corregido en `ed89513`: los segmentos pasan de línea y las columnas no crecen más que la página). axe sin infracciones en cada paso y tras guardar, ES/EN, claro y oscuro, con movimiento reducido. Contrato de movimiento y presupuestos con CPU 4× en I4 (abrir 12 MP < 1 s, 600 × 600 < 1,5 s, 200 KB < 3 s, CLS 0). Prueba de los 10 segundos con el ejemplo: unos 3 s para abrirlo y 2,2 s para el resultado de 200 KB con CPU 4×. |
| MF-10 | Foto del Poco F5 del propietario revisada en local (nunca guardada): resultado bajo 200 KB y derecho. Falta un iPhone. |
| MF-11 | Rutas ES/EN, catálogo con icono animado (CA-01), metadatos y selector de publicación. `npm run verify` con `ASTRO_TELEMETRY_DISABLED=1`: `astro check`, lint y formato sin errores; 766 unitarias, 76 de componentes y 326 E2E (24 omitidas), incluidos Plan B, Receta a medida, Sopesa, catálogo, 404 y carga aislada. El comando se cortó por el límite de tiempo de la sesión justo después de las E2E; `test:integration`, `test:publication` y `test:promotion` se ejecutaron por separado, en verde. CI y staging, tras el merge. |

**Peso frente a la base** (`c12907b`): el módulo de Minifoto ocupa 38,5 KB de JavaScript (12,8 KB gzip) y 15,4 KB de CSS (3,7 KB gzip), y solo se carga en su página. La página de inicio crece 0,5 KB gzip y cada página de las demás miniapps unos 0,2 KB gzip (registro, icono y estilos del catálogo). El total servido pasa de 0,996 a 1,144 MB.

**Límites declarados.**

* Los campos de número conservan 44 px de diana, el tamaño visible de la ficha; se alcanzan también por su etiqueta. Cumple WCAG 2.5.8 (24 px).
* El cálculo deja una tarea larga de 190–280 ms con CPU 4×, 250 ms después de soltar el marco, nunca durante el arrastre. Un *worker* (Q2) queda como mejora si las pruebas en celulares reales lo piden.
* No se han probado dispositivos físicos ni lectores de pantalla (requieren al propietario), ni Safari en iPhone (límite de Canvas, HEIC y compartir).
* MF-10: falta una foto de iPhone (Q5).
* Con texto al 200 % la cabecera de la plataforma desborda (7 px en las páginas de miniapp y 188 px en el inicio). Ya ocurre en `staging` y no forma parte de MF-01; se registra como PEND-013 en el [registro de pendientes](../tech-debt-tracker.md).
* La E2E de Receta a medida «keeps the mobile summary…» falló en el primer intento de los despliegues de las PR #64 y #65 y pasó al reejecutar. No forma parte de MF-01; se registra como PEND-012.
* Desde España, en días de partido, staging puede no abrir por los bloqueos de LaLiga a IP de Cloudflare. Se registra como PEND-014, con una comparación de alternativas.

## Riesgos y recuperación

* **Diferencias entre navegadores al codificar JPG.**
  - Riesgo: el mismo ajuste de calidad da tamaños distintos en Chromium, Safari y Firefox.
  - Respuesta: el contrato se basa en comprobar los bytes reales de cada resultado y no en tablas fijas. Ningún archivo que supere el límite se entrega en ningún navegador.
* **Memoria y límite de Canvas en iPhone.**
  - Riesgo: fotos grandes que superen la memoria o el límite de Canvas.
  - Respuesta: el límite de 16 MP se aplica al abrir. La foto de 48 MP se mide en I3. Safari real queda pendiente de la revisión del propietario.
* **Que el peso que baja no se entienda.** El punto de parada de I1 existe para eso: la dirección se aprueba sobre algo visible antes de invertir en estados y pruebas.
* **Rendimiento del cálculo en celulares modestos.** Si el hilo principal no cumple, se añade el *worker* (Q2) sin cambiar el resto.
* **Rollback.**
  - La miniapp es un módulo aislado: retirarla es quitar su entrada del registro o revertir el merge.
  - No toca datos persistentes, y producción no cambia en este plan.

## Punto de parada

Dos paradas:

1. Tras I1, la aprobación visual del propietario.
2. Tras I5, la PR con la evidencia. El propietario decide el merge, revisa staging y acepta el resultado.

## Progreso

| Iteración | Inicio | Fin | Evidencia y commit | Siguiente condición |
| --- | --- | --- | --- | --- |
| I1 · Prototipo | 2026-12-04 | 2026-12-04 | `eb193d0`. Módulo `src/miniapps/minifoto/` como `draft`, sin registrar: dominio puro (`requirement`, `geometry`, `fit` con codificador inyectado, `exif` con lector acotado y escritor del ejemplo), capa de navegador (`image`, `shrink`, `example`), App con tres pasos en el celular y dos columnas desde 1100 px, báscula, encuadre con marco y teclado, antes y después con zoom, textos ES/EN e icono. 37 pruebas unitarias nuevas, incluida una con un bloque GPS sin latitud como el de la foto del Poco F5. `astro check`, lint y formato sin errores; 740 unitarias y 68 de componentes en verde; detector de Impeccable sin hallazgos. **Base** `1963fac`: `npm run verify` en verde (287 E2E, 11 omitidas) con `ASTRO_TELEMETRY_DISABLED=1`, como en CI. **Mediciones con CPU 4×** (Chromium, Pixel 7 emulado, compilación local temporal con Minifoto publicada): ejemplo abierto en 2,8–3,1 s; Poco F5 abierta en 0,63–0,78 s; 200 KB «Como está» en 2,2 s (ejemplo, reducido a 2441 × 1831, 199 KB) y 2,0 s (Poco F5, 2499 × 1877, 200 KB); 600 × 600 en 0,21–0,37 s; peor fotograma al arrastrar el marco, 17 ms; durante el cálculo, 283 ms una vez con el ejemplo de 12 MP y 183 ms con el Poco F5. Lector Exif con la foto del Poco F5: fecha y modelo sí, ubicación no. Sin peticiones de red en el recorrido (solo direcciones `blob:` locales). Ajustes tras revisar capturas: la báscula del paso 2 muestra el peso original y la bajada ocurre al llegar a «Lista»; el veredicto aparece al terminar la cuenta; «Pesa n % menos» redondea hacia abajo (19 KB de 4,4 MB es 99 %, no 100 %); en la computadora «Guardar foto» sube junto al resultado. El texto HEIC usa «Configuración», según la norma de idioma (la ficha decía «Ajustes»). Capturas a 393 × 851 y 1440 × 900 (claro y oscuro en ES, claro en EN) con el ejemplo, el encuadre carné y la foto del propietario, y videos del recorrido en movimiento normal y reducido, enviados al propietario. **Revisión del propietario (2026-12-04).** Pide etiquetas de medida en una sola línea, compartir la app o la web tras guardar y girar la foto; se enmiendan ficha y experiencia (`2e35256`) y se implementan (`b973a69`): «Girar» junto a la medida de la foto (90° a la derecha, encuadre recentrado, medida intercambiada; 0,2 s con el Poco F5, 3280 × 2464 → 2464 × 3280); tras «Guardar foto», la tarjeta «¿Alguien más necesita reducir una foto?» con «Compartir Minifoto» y «Compartir MiMiniApp», que comparten solo el enlace en el idioma actual con el título y la descripción ya publicados (metadatos de la miniapp y del sitio), con menú nativo o copiando el enlace («Enlace copiado.»), o mostrándolo para copiarlo a mano; segmentos de medida en una línea, comprobados a 320, 360 y 393 px en ES y EN sin desbordar. Nueva prueba unitaria de `turnSize` (38 en Minifoto). `astro check`, lint y formato sin errores. Comprobado con Playwright en la compilación temporal: descarga `minifoto.jpg`, menú nativo simulado (recibe solo título, texto y URL) y copia al portapapeles. | Aprobación visual del propietario: concedida el 2026-12-04. |
| I2 · Dominio y cálculo | 2026-12-04 | 2026-12-04 | `dae08d3`. Con Q4 autorizado, Minifoto se publica en la rama (`published`, `publishedAt: '2026-12-04'`, registro, propietario de `brand/minifoto/**` en el selector de publicación y diccionario en la prueba de español neutro); se adelanta de I3 a I2 para que las E2E usen la ruta real. Las pruebas compartidas del registro y del selector incluyen Minifoto; producción sigue vacía. El núcleo de cálculo de la ficha ya estaba completo desde I1 y no cambia. **E2E con codificación real** (`encoding.spec.ts`, Chromium de computadora; el celular usa el mismo codificador): fotos generadas en la prueba, nunca guardadas; 12 MP con Exif de ubicación, XMP e IPTC a 200 KB «Como está»; orientación Exif 6 aplicada al medir y al dibujar; «Girar»; PNG con transparencia a 400 × 400 sobre blanco; WebP a 2,5 × 3 cm → 295 × 354; 24 MP trabajada bajo 16 MP mostrando 6000 × 4000; medida fija que no cabe en 20 KB, sin archivo y con propuesta que luego cabe; límites de 20, 100, 500 y 2000 KB. En cada caso: bytes ≤ límite, JPG redecodificado con sus dimensiones y sin bloques Exif, XMP ni IPTC. 11 de 11 en 21 s. **Unitarias** (61 en Minifoto): tablas de centímetros a píxeles y de encuadres en bordes y con zoom, factor de reducción, propuestas que conservan la proporción y caben, Exif en orden de bytes Intel y Motorola, Exif solo en los primeros 256 KB. Lint, formato y `astro check` sin errores. | I3. |
| I3 · Recorrido, salidas y catálogo | 2026-12-04 | 2026-12-04 | `8349e5d`. **Encuadre completo:** pellizco con dos dedos sobre la foto y rueda sobre la foto (el navegador ya no amplía la página al pellizcar, pero sí se puede desplazar), además de dedo, ratón, botones, flechas, `+`/`-` y «Centrar». **Computadora:** soltar una foto en cualquier parte de la herramienta, también sobre la actual, y «Otra foto» junto a la foto, porque antes solo aparecía con un resultado y no había forma de cambiarla sin él. **Catálogo:** el contrato de CA-01 exige que cada icono «respire» con su gesto; la prueba de la plataforma falló al publicar Minifoto (3 de 4 iconos animados). Se aplica el mismo patrón que Sopesa, Receta y Plan B en `src/styles/catalogue.css`: la foto se encoge entre las esquinas en bucle (3,2 s), las esquinas aprietan en el relevo de 7,2 s y la foto se comprime al pasar o tocar; se pausa con el botón de la cabecera. La prueba del catálogo admite la clase `icon-shrink`. **Pruebas:** `flow.spec.ts` en celular y computadora (18 + 2 omitidas por ser gestos de computadora o medición única): recorrido ES y EN con axe en cada paso, sin desbordamiento, descarga `minifoto.jpg`/`photo-shrinker.jpg`, tarjeta tras guardar con menú nativo simulado (solo título, texto y URL de la página, nunca archivos), «Otra foto» conserva el peso y libera las dos direcciones `blob:`, ninguna petición de red tras cargar, almacenamiento, cookies, URL y título sin cambios; archivos que no son foto, HEIC, más de 50 MB, errores de peso y de píxeles; encuadre con teclado (bordes y 5×), arrastre, pellizco (CDP táctil) y rueda; soltar y pegar; sin conexión tras cargar; compartir el archivo solo si `canShare({ files })` y cancelar sin error; 48 MP (15,5 MB) abierta en 3,0 s y reducida a 200 KB en 1,5 s en Chromium sin limitar CPU. 8 pruebas de componentes (inicio en ES y EN, báscula, encuadre con teclado, botones, rueda y «Centrar»). `npm run verify` en verde con `ASTRO_TELEMETRY_DISABLED=1`: 766 unitarias, 76 de componentes y 316 E2E (24 omitidas), en 7,2 min. MF-10: la foto del Poco F5 ya se revisó en I1; falta un iPhone. | I4. |
| I4 · Movimiento, rendimiento y acabado | 2026-12-04 | 2026-12-04 | `7579102`. **Movimiento:** el marco del encuadre animaba `left`, `top`, `width` y `height`; ahora se coloca con `transform` en unidades del contenedor (`container-type: size`) centrado en su punto, de modo que mover anima solo `transform` (160 ms) y acercar conserva el centro sin animar el diseño. Paso 280 ms, báscula 720 ms y aparición del veredicto siguen con `transform` y `opacity`; con movimiento reducido todo es inmediato. Al arrastrar no hay transición. **Rendimiento con CPU 4×** (Chromium headless, Pixel 7 emulado, con y sin aceleración de lienzo): abrir una foto de 12 MP (4000 × 3000, 4 MB) desde que se elige hasta que se pinta, 0,78–0,96 s (< 1 s); 600 × 600, 0,26–0,33 s (< 1,5 s); 200 KB a tamaño completo, 2,1–2,6 s (< 3 s); arrastrar el marco, peor fotograma 17 ms y ninguna tarea larga. El cálculo, que empieza 250 ms después de soltar, deja una tarea de 190–280 ms: es el primer dibujo a la mitad desde 12 MP y no se puede partir sin juntas visibles; se probó cediendo el hilo entre pasos y forzar el dibujo lo empeoró (313 ms), y quitar los rellenos blancos solo traslada el coste al primer dibujo. Ambos intentos se revirtieron. Un *worker* (Q2) queda como mejora si las pruebas en celulares reales lo piden. Sin saltos de diseño en el recorrido (CLS 0). **Acabado:** áreas táctiles de 48 px en los segmentos de medida y en «Girar» y «Otra foto»; la barra de pasos ya tenía 48 px con su `::before` y los campos se tocan también por su etiqueta. axe en ES y EN, claro y oscuro, con movimiento reducido, en cada paso y tras guardar (8 E2E nuevas). Detector de Impeccable sin hallazgos. Capturas y videos del recorrido en movimiento normal y reducido regenerados. | I5. |
| I5 · Regresión y análisis final | 2026-12-04 | 2026-12-04 | `ed89513` y este registro. Recorrido contrastado con MF-01 a MF-11 y la experiencia v01 (ver «Evidencia de I5»). Corregido el reflujo a 320 px y con texto al 200 %, con su E2E. Peso medido frente a `c12907b`; privacidad revisada sobre el diff; capturas mínimas en `docs/review/mf01-i5/`. | Que el propietario indique fusionar: primero la PR #62 (documentación) y después la PR de Minifoto, de una en una y esperando cada despliegue a staging. Después, `Verificado` y su aceptación. |
| I5 · Corrección tras la revisión en staging | 2026-12-04 | 2026-12-04 | `1f428e9` y la corrección de los puntos. **Encuadre desde las esquinas:** un punto en cada esquina agranda o achica el marco con el dedo o el ratón, con la esquina opuesta fija, la proporción de la medida, sin salir de la foto y entre 1× y 5× (`resizeView`, 6 casos de dominio en tabla). Tras ver una primera versión con los puntos dentro del marco, el propietario los pide «encima de la esquina del recuadro, no dentro»: cada punto queda centrado sobre su esquina. Para que el borde de la foto no los corte, la foto y la sombra se recortan en una capa propia y el marco con sus puntos va encima. Su alcance (48 px) sobresale solo 0,75rem de la esquina, para no provocar desplazamiento lateral a 320 px, y se reduce con un marco pequeño para que su centro siga moviéndolo. **Computadora:** el primer arrastre dejaba una selección sobre la foto, y al presionar de nuevo el navegador empezaba a arrastrarla y cancelaba el gesto (`pointercancel`), así que el marco dejaba de seguir al ratón. La foto ya no se selecciona ni se arrastra. Primero la rueda pasó a desplazar la página y a acercar solo con Ctrl; el propietario pide «que acerque sin ctrl», así que la rueda vuelve a acercar el marco y, cuando ya está en su límite (1× o 5×), desplaza la página. Texto de ayuda en ES/EN con las esquinas. **Pruebas:** componentes (rueda sin Ctrl ignorada, esquina que achica) y E2E en celular y computadora: arrastrar, achicar y volver a agrandar desde una esquina en gestos seguidos, rueda que acerca y, en el límite, desplaza la página. `npm run verify` completo en verde sobre `2dd3981` (puntos centrados y rueda sin Ctrl), en 9,3 min: `astro check`, lint y formato sin errores, 772 unitarias, 77 de componentes y 326 E2E (24 omitidas), además de integración, publicación y promoción. | Aceptación del propietario. |
| I5 · Auditoría de controles y cálculos | 2026-12-09 | 2026-12-09 | A petición del propietario («Puedes hacer pruebas sobre todos estos botones y todos estos calculos y verificar que todo funciona bien»), auditoría en Chromium a 1440 × 900 sobre la compilación local, con el ejemplo de 12 MP. Cubre atajos de peso, pesos escritos (de 10 a 10 000 KB, en KB y MB), errores de cada campo, «Como está», «En píxeles» (de 16 × 16 a 8000 × 100), «En centímetros» con los tres atajos a 72, 150, 300 y 600 ppp y medidas de 0,5 a 30 cm, propuesta de «no cabe», «Girar», «Acercar», «Alejar», flechas, «Centrar», «Guardar foto», compartir y «Otra foto». Cada resultado se descarga y se vuelve a decodificar: pesa lo que permite el límite o menos, mide lo pedido, es JPG sin bloques Exif, XMP ni IPTC, y el resumen y las marcas coinciden con el archivo. La lectura de campos se comprobó además con cada decimal de 0,5 a 30 cm. **Dos fallos corregidos:** «10.000», como se escribe en español, se leía como 10 KB sin avisar, y «1.000» o «10 000» daban error aunque el propio mensaje escribe «10 000 KB»; ahora, en KB, un punto, una coma o un espacio seguido de tres cifras separa miles (en MB siguen los decimales: «1,5 MB»). Al vaciar el campo de peso no aparecía «Escribe el peso máximo que te piden.»; ahora aparece una vez que la persona escribió en él. Resultado: 89 de 89 comprobaciones correctas; 13 casos nuevos en la prueba de dominio y E2E de peso vacío y con miles. `npm run verify` completo en verde sobre `3e38e5a`, en 9,6 min: `astro check`, lint y formato sin errores, 787 unitarias, 77 de componentes y 326 E2E (24 omitidas), además de integración, publicación y promoción. **Observaciones para el propietario:** con un límite mayor que la foto (10 MB), la copia a calidad 0,95 pesa 5,4 MB frente a 4,4 MB del original; cumple la ficha, pero pesa más (propuesta Q8). La memoria del navegador se mantuvo en torno a 1,1 GB durante toda la auditoría. | Verificación completa; el propietario indica abrir y fusionar la PR. |
| I5 · Q7 y Q8 | 2026-12-09 | 2026-12-09 | «Si, haz todo lo que me recomiendas. Acepto»: el propietario aprueba Q7 y Q8, y la ficha se enmienda. En «Como está», la búsqueda de calidad empieza en 0,50 y la medida se reduce antes de bajar de ahí; solo en 320 px de lado mayor se admite hasta 0,30 con el aviso. Si la foto pesa menos que el límite, se busca primero la mayor calidad, de 0,50 a 0,95, que no supere su peso. Las medidas fijadas no cambian. Cada combinación de medida y calidad se codifica una sola vez aunque la pidan dos búsquedas. Cinco casos nuevos en la prueba de dominio y una E2E con el codificador real (con 10 000 KB, la copia de una foto de 2400 × 1600 no pesa más que ella). Comprobación en la compilación local: el ejemplo con 10 MB da 4,39 MB a 4000 × 3000 (antes 5,4 MB, con el original en 4,4 MB); la foto del Poco F5 con 10 MB da 2,4 MB frente a 2,6 MB, y con 200 KB da 197 KB a 1994 × 1498 sin aviso de calidad baja (antes cabía a 3280 × 2464 con el aviso); con 50 y 15 KB, 997 × 749 y 459 × 344. | Ver la verificación de la PR. |

## Historial de estado

| Fecha | Estado | Actor | Evidencia o motivo |
| --- | --- | --- | --- |
| 2026-12-04 | `Borrador` | Propietario / Claude Code | El propietario aprueba la experiencia v01, la ficha v01, ADR-MMA-028 y D-M1 a D-M5 («vale, acepto todo lo que propones») y había pedido preparar el ExecPlan con el formato de SP-02, empezando por un prototipo para su aprobación visual. Pendiente de su aprobación y autorización. |
| 2026-12-04 | `Borrador` → `Autorizado` | Propietario | «si, apruebo y autorizo»: aprueba este plan y autoriza I1–I5. «Antes de fusionar ninguna PR, prefiero que comiences el desarrollo, las iteraciones, todo. Cuando tengas un avance considerable, empezamos a fusionar.» Anuncia una foto de un Xiaomi Poco F5 para MF-10. |
| 2026-12-04 | `En curso` | Claude Code | Empieza I1 en `feature/mf01-minifoto`, creada desde `docs/minifoto-definicion` (`a5c3cdb`). |
| 2026-12-04 | `En curso` | Claude Code | Prototipo de I1 entregado (`eb193d0`); espera la aprobación visual del propietario. Q2 y Q3 decididos midiendo. |
| 2026-12-04 | `En curso` | Propietario / Claude Code | El propietario revisa el prototipo y pide «Girar», compartir la app o la web tras guardar y etiquetas en una línea; se registran en la ficha y se implementan (`2e35256`, `b973a69`). Sigue pendiente su aprobación visual. |
| 2026-12-04 | `En curso` | Propietario | «Aprobado y autorizado»: aprueba el prototipo (Q1) y autoriza el alta en el catálogo de staging (Q4). Cierra I1 y empieza I2. Q7 (calidad baja en «Como está») queda sin aprobar. |
| 2026-12-04 | `En curso` | Claude Code | I2–I5 completadas (`dae08d3`, `8349e5d`, `7579102`, `ed89513`). Candidato listo; la fusión a `staging` espera a que el propietario la indique. |
| 2026-12-04 | `En curso` | Propietario / Claude Code | «Vamos a ello»: el propietario indica fusionar. La [PR #62](https://github.com/aalexlpez/miminiapp/pull/62) se fusiona en `staging` (`010e4d1`) y su despliegue termina en verde; la rama se sincroniza desde `staging` y se abre la PR de Minifoto. |
| 2026-12-04 | `En curso` → `Verificado` | Claude Code | Con el check `quality` en verde, la [PR #63](https://github.com/aalexlpez/miminiapp/pull/63) se fusiona en `staging` (`4775783`) por la indicación del propietario («Fusiona para revisar»). El flujo «Staging» (ejecución 47331720782) pasa `prepare` y `remote-test`, que publica el Worker de staging y prueba la aplicación en vivo. Espera la aceptación del propietario; Q7 sigue sin aprobar y producción no está autorizada. |
| 2026-12-04 | `Verificado` → `En curso` | Propietario / Claude Code | Al revisar staging, el propietario escribe: «Este recuadro para manipularlo tiene problemas en la versión web. En la mobile me funcionó relativamente bien, pero para achicar y agrandar el cuadro, no es nada intuitivo. Me gustaría que se pueda agrandar y editar desde unos puntitos guias de las esquinas como normalmente es.» Corrección dentro del alcance autorizado: se enmienda la ficha (puntos en las esquinas del encuadre, rueda que no atrapa la página, MF-06) y se repiten las verificaciones afectadas. |
| 2026-12-04 | `En curso` → `Verificado` | Propietario / Claude Code | «cuando termines abre la PR y fusiona a staging»: con el check `quality` en verde, la [PR #64](https://github.com/aalexlpez/miminiapp/pull/64) se fusiona en `staging` (`4a8c803`). En el primer intento del flujo «Staging» (ejecución 47350959132), `npm run verify` falló en una E2E de Receta a medida en celular: el resumen quedó 16 px por encima del borde. La PR solo cambia archivos de Minifoto y documentación, y esa prueba pasó en el CI de la PR y en local (80 de 80 repeticiones). Se reejecuta una vez el trabajo fallido y pasan `prepare` y `remote-test`. La inestabilidad de esa prueba queda propuesta como tarea aparte. Espera la aceptación del propietario; Q7 sigue sin aprobar y producción no está autorizada. |
| 2026-12-09 | `Verificado` → `En curso` | Propietario / Claude Code | El propietario pide probar todos los controles y cálculos. La auditoría encuentra dos fallos dentro del alcance: el separador de miles en el peso y el peso vaciado sin mensaje. Se corrigen y se repiten las verificaciones afectadas. Se abre Q8. |
| 2026-12-09 | `En curso` → `Verificado` | Propietario / Claude Code | «Si, haz todo lo que me recomiendas. Acepto»: con `npm run verify` en verde en local y el check `quality` en verde, la [PR #65](https://github.com/aalexlpez/miminiapp/pull/65) se fusiona en `staging` (`e2d27b3`). Lleva las correcciones de la auditoría y Q7 y Q8. En el primer intento del flujo «Staging» (ejecución 48277139754) falló la misma E2E de Receta a medida que en la PR #64, ahora en `chromium-desktop` y con −16,2 px. La PR no toca Receta, así que se reejecuta una vez el trabajo fallido y pasan `prepare` y `remote-test`. La inestabilidad queda en PEND-012. |
| 2026-12-09 | `Verificado` → `Aceptado` | Propietario / Claude Code | La recomendación que el propietario acepta con «Si, haz todo lo que me recomiendas. Acepto» incluye cerrar MF-01 como `Aceptado` una vez desplegado en staging. Es una aceptación dada por adelantado: el propietario todavía no ha revisado Q7 y Q8 en staging. Un defecto posterior se trata como una nueva corrección, según [PLANS.md](../../PLANS.md). Límites aceptados: Q5 (iPhone para MF-10), dispositivos físicos y lectores de pantalla sin probar. Quedan fuera del plan PEND-012, PEND-013 y PEND-014. El plan pasa a `completed/` y se actualizan sus enlaces. Producción no está autorizada. |
