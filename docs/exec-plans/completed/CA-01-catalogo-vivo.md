# CA-01 · Catálogo vivo

## Control

* **Estado:** `Aceptado`
* **ID del plan:** CA-01.
* **Rama de trabajo estable:** `feature/cat-iconos-catalogo`, creada desde `staging` en `55829d2`.
* **Iteración actual:** ninguna; plan cerrado.
* **Autorización vigente:** el 2026-12-03 el propietario responde «si, comienza» a la petición de aprobar D-CA1–D-CA3 y este plan y autorizar I1–I4 con parada tras I1. Tras I1 responde «Si, vamos a ello» a «¿Apruebas la dirección visual? … sigo con I2 y te lo publico en staging»: aprueba el prototipo y pide al agente publicar en staging (merge de la PR a `staging`). Producción no está autorizada.
* **Responsable de aprobación, autorización y aceptación:** propietario de MiMiniApp.
* **Agente ejecutor:** Claude Code; único para este plan y su rama, según H-009.
* **Creado / última actualización:** 2026-12-03 / 2026-12-03.
* **Dependencias / bloqueos de inicio:** ninguno. Toca el catálogo, la cabecera de las miniapps y los iconos de Receta a medida y Sopesa, no su lógica; SP-02 sigue su propio curso en otra rama.

## Objetivo y resultado esperado

El catálogo pasa de una fila de iconos a una lista de herramientas que se entiende de un vistazo y se siente viva: cada app en una fila con icono, nombre, categoría y una frase de utilidad; iconos nuevos de la misma familia que Plan B, con buen contraste en oscuro; y un movimiento propio que sorprende sin estorbar: entrada escalonada, iconos que respiran en bucle, una respuesta rica al pasar o tocar, y el icono que vuela del catálogo a la cabecera de la app al abrirla.

## Alcance

1. **Catálogo en filas (opción A).** Fila por app: icono, nombre, categoría, descripción permanente y flecha. Dos columnas desde 48rem, una en móvil. Toda la fila es el enlace. Se retiran el botón «i» y su globo. Se retira la etiqueta «Por explorar» sobre el título. Las categorías existentes (`everyday`, `calculator`, …) se muestran con su nombre ES/EN.
2. **Iconos.** Receta a medida R1 (vaso medidor lleno) y Sopesa S1 (balanza en silueta), SVG locales; Plan B conserva su PNG original. En tema oscuro, cada icono va sobre una placa clara redondeada, en el catálogo y en la cabecera de la miniapp (enmienda aprobada de ADR-MMA-025, 2026-12-03).
3. **Movimiento.** El contrato de la sección siguiente.
4. Textos ES/EN de categorías y del enlace accesible de cada fila.
5. **Etiqueta «Nueva»** (ampliación aprobada el 2026-12-03, enmienda de CAT-09): la app publicada más reciente encabeza el catálogo en una fila destacada de ancho completo con la etiqueta lima «Nueva» / «New» durante 30 días desde su `publishedAt`. El build decide con su fecha y el navegador vuelve a comprobarla, así que la etiqueta caduca sin desplegar.

## Contrato de movimiento

Un solo lenguaje para todo: ease-out exponencial, nada que tape el contenido y todo legible sin JavaScript.

| Momento | Qué pasa | Duración |
| --- | --- | --- |
| **Entrada** | Al aparecer el catálogo en pantalla, las filas suben 16 px y aparecen escalonadas cada 70 ms. Cada icono «se arma»: crece de 0,6 a 1 con un leve rebote (≤ 6 %) y un giro de −8° a 0°. Una vez por carga. | 420 ms por fila, < 900 ms en total |
| **Bucle de cada icono** | Cada icono respira con su gesto propio, visible a tamaño de móvil: **Sopesa**, la barra oscila unos ±8° sobre el apoyo; **Receta**, la superficie del líquido ondula y la burbuja lima sube y desaparece; **Plan B**, flota e inclina el icono entero (es un PNG). Además, cada 7,2 s un icono hace su gesto marcado, por turnos de arriba abajo («relevo»): el bloque lima de Sopesa salta y cae con rebote, el vaso se llena hasta arriba y Plan B da un salto. Ajuste pedido por el propietario el 2026-12-03 tras ver el prototipo: «No agregaste ninguna animación en bucle? es que los hover en mobile no se perciben». | 2,4–3,6 s el bucle; relevo de 7,2 s |
| **Al pasar o enfocar** | La fila se eleva 2 px y su borde toma el violeta; un brillo suave sigue al puntero dentro de la fila; la flecha avanza 4 px; el icono hace un gesto más marcado (la balanza se inclina del todo y se asienta, el vaso se llena hasta arriba, Plan B da un pequeño salto). | 200–600 ms |
| **Al pulsar o tocar** | La fila se hunde a 0,98, el brillo nace donde cae el dedo y el icono hace su gesto marcado; en móvil sustituye al hover. | 80–120 ms; gesto 560–900 ms |
| **Al abrir la app** | El icono viaja desde su fila hasta la cabecera de la miniapp y el resto de la página se funde (View Transitions entre documentos). Al volver, hace el camino inverso. | ≈ 350 ms |

* **Pausa y visibilidad.** Los bucles se integran en el sistema de movimiento de la plataforma (ADR-MMA-018 y su enmienda del 2026-11-10): se detienen con el botón de pausa de la cabecera, cuando la pestaña está oculta y cuando el icono sale de pantalla.
* **Movimiento reducido.** Entrada, gestos al pasar, brillo y viaje del icono se sustituyen por cambios inmediatos o fundidos de ≤ 150 ms. Los bucles siguen la regla de la plataforma para movimiento decorativo: activos con pausa manual.
* **Rendimiento.** Bucles y entradas solo con `transform` y `opacity`. El brillo del puntero es la única excepción a FE-M06 (gradiente movido con variables CSS) y se mide con CPU 4× en I3.

## Decisiones aplicables

Aprobadas: ADR-MMA-018 y su enmienda (movimiento decorativo con pausa), ADR-MMA-019 (apariencia), ADR-MMA-025 y su enmienda del 2026-12-03 (iconos R1 y S1, placa clara en oscuro), y la elección del catálogo en filas (enmienda de CAT-09, 2026-12-03).

Aprobadas con este plan el 2026-12-03 (en [decisiones técnicas](../../design-docs/index.md)):

* **D-CA1 · Iconos en línea.** El descriptor de cada miniapp conserva `icon` (archivo local); para animar sus partes, la plataforma inserta en el catálogo y en la cabecera el SVG local en línea, leído en build. Plan B, raster, se muestra como imagen y se anima entero.
* **D-CA2 · Viaje del icono.** Transiciones de vista entre documentos (`@view-transition { navigation: auto }`) entre el catálogo y las miniapps, con nombre de transición por app. Mejora progresiva: sin soporte, la navegación es la de siempre.
* **D-CA3 · Brillo que sigue al puntero.** Excepción medida a FE-M06 limitada a las filas del catálogo, solo con puntero fino.

## Exclusiones relevantes

Lógica e interfaz interna de las miniapps; nuevas categorías o filtros; búsqueda; producción.

## Trabajo previsto

### I1 · Prototipo navegable

* Filas, iconos R1 y S1, placa en oscuro y todo el contrato de movimiento sobre la portada real.
* **Salida:** capturas a 393 × 851 y 1440 × 900 en claro y oscuro (ES, y EN una vez) y vídeos de entrada, bucle, hover y viaje del icono, en normal y reducido. Lint, `astro check` y detector de Impeccable sobre lo cambiado.
* **Parada:** el propietario aprueba la dirección o pide cambios, que se hacen en I1.

### I2 · Accesibilidad y pruebas

* Pruebas E2E del catálogo (filas, enlaces, categorías, idiomas, pausa de bucles, movimiento reducido, sin scroll horizontal), axe en ambos temas y actualización de las pruebas que dependen del botón «i».
* Publicación selectiva: nuevos activos de icono en `scripts/publication/public-assets.json`.

### I3 · Acabado y medición

* Impeccable *polish* y *audit*, Web Design Guidelines, medición con CPU 4× de bucles, brillo y viaje del icono.

### I4 · Regresión y PR

* `npm run verify` en verde, revisión del conjunto frente a la portada previa y una PR a `staging`. El propietario decide el merge o pide que lo haga el agente.

## Criterios de aceptación

* Cada app se entiende por su fila sin abrir nada; enlaces y textos correctos en ES/EN.
* Iconos con contraste ≥ 3:1 en ambos temas.
* Movimiento según el contrato, con pausa manual y movimiento reducido verificados.
* Sin regresiones de catálogo (CAT-01–CAT-09), accesibilidad ni publicación selectiva.

## Riesgos y recuperación

* **Movimiento excesivo.** Se mide en I1 con vídeo y se ajusta antes de seguir.
* **View Transitions sin soporte o con fallos.** Se desactiva con una sola regla CSS; la navegación normal queda intacta.
* **Rollback.** Revertir la PR devuelve la portada anterior; los iconos antiguos siguen en el historial.

## Punto de parada

1. Tras I1, la aprobación visual del propietario.
2. Tras I4, la PR con la evidencia.

## Progreso

| Iteración | Inicio | Fin | Evidencia y commit | Siguiente condición |
| --- | --- | --- | --- | --- |
| I1 · Prototipo | 2026-12-03 | 2026-12-03 | Prototipo en la portada real: filas, iconos R1 y S1 en línea, placa en oscuro, entrada, bucles, gesto al pasar, brillo y viaje del icono (inicio ↔ miniapp; se omite al cambiar de idioma o entre miniapps). Capturas 393 × 851 y 1440 × 900 en claro y oscuro (ES y EN) y vídeos normal y reducido. Build, lint, `astro check`, formato y detector de Impeccable sin hallazgos; unitarias y de componentes 744/744. Tres E2E fallan como estaba previsto (tamaño de la ficha compacta, globo «i» e `img` del icono de Sopesa) y se reescriben en I2. El navegador de Playwright por defecto (headless shell) no hace transiciones de vista entre documentos; con Chromium completo sí. Tras la primera revisión («los hover en mobile no se perciben»), bucles más visibles, relevo de gestos y respuesta al toque; vídeos en móvil claro y oscuro. Aprobado por el propietario: «Si, vamos a ello». | — |
| I2 · Accesibilidad y pruebas | 2026-12-03 | 2026-12-03 | E2E del catálogo reescritas para filas: nombre accesible igual al texto visible (título, categoría y descripción; axe `label-content-name-mismatch`, WCAG 2.5.3), categorías ES/EN, icono en línea o imagen, una o dos columnas, teclado; bucles que se pausan con el botón; movimiento reducido sin entrada ni elevación; mismo nombre de transición en fila y cabecera. Axe en claro y oscuro, ES y EN. Pruebas de Sopesa y Receta actualizadas al icono en línea. Hallazgos corregidos: (1) Chromium abortaba a veces la transición entre documentos («ViewTransition opt-in disabled») porque el script previo al pintado de la cabecera se ejecutaba antes de descubrir la hoja enlazada al final de `<head>`; la declaración `@view-transition` pasa a un `<style>` en línea al principio de `<head>` (`ViewTransitionInit`), con `<link rel="expect" blocking="render">` hacia el destino del icono: 24/24 transiciones completas frente a 18/24 antes; se mantiene un único script previo al pintado (CP-02). (2) Cambiar de tema movía el diseño (la placa reducía el icono por tamaño); ahora se escala con `scale` y no hay desplazamiento. Publicación selectiva: el nuevo `brand/receta-a-medida/icon.svg` ya está cubierto por `brand/<slug>/**`. E2E completas 244 aprobadas, 2 omitidas por proyecto. | I3. |
| I3 · Acabado y medición | 2026-12-03 | 2026-12-03 | Medición en Chromium con CPU 4×: bucles del catálogo a 60 fps sin fotogramas de más de 33 ms (móvil y escritorio, 8 s); brillo del puntero a 60 fps; carga del hilo principal en la portada 3,3 % con todo en marcha, 1,4 % sin los bucles de los iconos y 0 % en pausa; tocar Sopesa hasta la app lista, 807 ms. Detector de Impeccable sin hallazgos. Acabado: `touch-action: manipulation` en las filas. | I4. |
| I4 · Regresión y PR | 2026-12-03 | 2026-12-03 | `npm run verify` en verde en `ea0b602`: check, lint, formato, hosting, unitarias y componentes, build y 244 E2E (2 omitidas por proyecto), integración, publicación y promoción. `ARCHITECTURE.md` y la guía de miniapps actualizados al catálogo en filas. [aalexlpez/miminiapp#53](https://github.com/aalexlpez/miminiapp/pull/53) fusionada en `staging` (`e806ab2`) a petición del propietario; despliegue de staging en verde (`prepare` con `npm run verify` y `remote-test` contra la web publicada). El propietario responde «Lo apruebo». | I5. |
| I5 · Etiqueta «Nueva» | 2026-12-03 | 2026-12-03 | Regla en `src/lib/catalogue-news.ts` con pruebas unitarias (ventana de 30 días, relevo a una publicación posterior, empate por orden del registro, apps sin fecha); fila destacada y etiqueta en `CatalogueCard.astro` y `catalogue.css`; caducidad en el navegador en `catalogue.ts` (módulo inline 5005 B, límite 5 KiB). E2E ES/EN: la nueva encabeza, ocupa todo el ancho y lleva la etiqueta; con el reloj del navegador en la fecha de caducidad, desaparece. `npm run verify` en verde (683 unitarias, 66 de componentes, 248 E2E y 2 omitidas por proyecto); [aalexlpez/miminiapp#54](https://github.com/aalexlpez/miminiapp/pull/54) fusionada en `staging` (`68924f5`) a petición del propietario («si, adelante»); despliegue de staging en verde (`prepare` y `remote-test`). | Aceptación del propietario. |

## Historial de estado

| Fecha | Estado | Actor | Evidencia o motivo |
| --- | --- | --- | --- |
| 2026-12-03 | `Borrador` | Propietario / Claude Code | El propietario aprueba la recomendación de iconos (placa clara en oscuro, R1 y S1) y elige el catálogo en filas («La opción uno»), pidiendo «transiciones, entradas, animaciones en bucle, hazlo sorprendente». El agente prepara este plan y el contrato de movimiento para su aprobación. |
| 2026-12-03 | `Aprobado` → `Autorizado` → `En curso` | Propietario / Claude Code | «si, comienza»: aprueba D-CA1–D-CA3 y el plan y autoriza I1–I4, con parada tras I1. Empieza I1. |
| 2026-12-03 | `En curso` | Propietario / Claude Code | Tras «Lo apruebo» sobre staging, el propietario pide recuperar la etiqueta de app nueva de la propuesta C y que cambie sola; elige «Destacada arriba» y «La más reciente, 30 días». Se amplía el alcance (punto 5, enmienda de CAT-09) como I5 antes del cierre. |
| 2026-12-03 | `En curso` | Propietario / Claude Code | Primera revisión del prototipo: «No agregaste ninguna animación en bucle? es que los hover en mobile no se perciben»; se ajustan bucles, relevo y toque en I1. Luego «Si, vamos a ello»: aprueba el prototipo y pide publicarlo en staging. |
| 2026-12-03 | `En curso` → `Verificado` | Claude Code | I5 publicada en staging con `npm run verify` y el despliegue en verde; evidencia en Progreso. |
| 2026-12-03 | `Aceptado` | Propietario | Tras ver la etiqueta en staging, el propietario responde «si, aprobado» a «dime que aceptas el catálogo completo, etiqueta incluida». Se acepta CA-01 (filas, iconos, movimiento, viaje del icono y etiqueta «Nueva»). Quedan sin comprobar dispositivos físicos y lectores de pantalla; el PNG exportado por Receta a medida sigue usando `icon.webp`, fuera de este alcance. |
| 2026-12-03 | `Aceptado` | Propietario / Claude Code | Ajuste local posterior a la aceptación, sin reabrir el plan: el propietario pide la etiqueta «Nueva» «un poco más llamativa, quizá con ángulo y animación recursiva con incremento de tamaño, como si estuviese titilando, no parpadeando, sino creciendo y reduciendo». Se inclina y se anima con escala dentro del sistema de movimiento (visibilidad, pausa y movimiento reducido), con prueba E2E propia; CAT-09 y `ARCHITECTURE.md` lo recogen. |
| 2026-12-03 | `Aceptado` | Propietario / Claude Code | Tras ver los vídeos en teléfono, el propietario acepta el ajuste de la etiqueta «Nueva» y pide publicarlo: «Vale, aceptado. Cierra el cambio y súbelo a staging». La [PR #57](https://github.com/aalexlpez/miminiapp/pull/57) se fusiona en `staging` con el check `quality` en verde. Producción no está autorizada. |
| 2026-12-03 | `Aceptado` | Propietario / Claude Code | Al verla en staging, el propietario rechaza la versión anterior («No, pero no queda bien. Solo la giraste y hiciste parpadear. Yo creo que mejor quedaría en una esquina que te marco en la imagen, como si fuese una oferta nueva o algo así»). Nuevo ajuste local: pegatina «NUEVA» sobre la esquina superior izquierda de la fila, con pulso, reposo y brillo, que se pausa y respeta el movimiento reducido. La prueba E2E comprueba también la posición. Se fusiona solo con la aprobación del propietario. |
| 2026-12-03 | `Aceptado` | Propietario / Claude Code | Tras ver los vídeos y las capturas, el propietario aprueba la pegatina en la esquina y pide fusionarla: «si, me gusta. Haz la fusion». La [PR #59](https://github.com/aalexlpez/miminiapp/pull/59) se fusiona en `staging` con el check `quality` en verde. Producción no está autorizada. |
