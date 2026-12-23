# PL-01 · Plataforma: correcciones de las pruebas adversariales

## Control

* **Estado:** `Aceptado` el 2026-12-23 por el propietario («Acepto PL-01»), tras revisarlo en `staging`. Plan cerrado en `completed/`. Producción no está autorizada.
* **ID del plan:** PL-01. El 2026-12-23 estaba libre en `staging` y en todas las ramas remotas.
* **Rama de trabajo estable:** `claude/pl-01-correcciones-plataforma`, creada el 2026-12-23 desde `staging` en `0cb5d43` (merge de la PR #93). El propietario la autoriza con el plan; no se usa para otro plan.
* **Iteración actual:** ninguna; I1 e I2 terminadas. [PR #94](https://github.com/aalexlpez/miminiapp/pull/94) fusionada en `staging` el 2026-12-23 (`78a17d0`), con el despliegue en verde. Producción sigue sin autorizar.
* **Responsable de aprobación, autorización y aceptación:** propietario de MiMiniApp.
* **Agente ejecutor:** Claude Code. Según H-009, es el único agente para este plan y su rama. Mientras el plan esté abierto, también para los archivos compartidos de la plataforma que toca (`src/components/`, `src/layouts/`, `src/styles/`, `src/i18n/` y `public/licenses/`) y para la parte de Sopesa de la falla 4.
* **Creado / última actualización:** 2026-12-23 / 2026-12-23.
* **Dependencias / bloqueos de inicio:** ninguno. [TP-01](../active/TP-01-taller-pdf.md) sigue `En curso`, pero su rama solo tiene commits de documentos pendientes y no toca estos archivos. [PS-03](../active/PS-03-instalacion-selectiva-catalogo-vacio.md) trata la promoción a producción, que este plan no toca. Los planes de la plataforma y de Sopesa que tocaron estas partes están `Aceptado` y cerrados; según [PLANS.md](../../PLANS.md), un defecto posterior se corrige en un plan nuevo y no se reabren.
* **Autorización vigente:** el 2026-12-23, tras recibir el informe de pruebas adversariales de la plataforma, el propietario responde «Corregir las ocho» a la pregunta «¿Qué fallas de la plataforma corrijo?». Para la falla 7 elige «Texto en el pie (Recommended)», con el texto que se le mostró en español y en inglés. Aprueba este plan, la [enmienda del producto](../../product-specs/index.md#enmienda--pruebas-adversariales-de-la-plataforma-pl-01), con las correcciones recomendadas en el informe, y la rama, y autoriza I1 e I2. No autoriza abrir la PR, fusionar ni producción. A «¿Abro la PR de PL-01 hacia staging?» el propietario responde «Abrir la PR»: autoriza abrir la [PR #94](https://github.com/aalexlpez/miminiapp/pull/94). Con «Vigilar y fusionar», autoriza fusionarla en `staging` cuando sus comprobaciones pasen; producción sigue sin autorizar.

## Objetivo y resultado esperado

Corregir las ocho fallas de la plataforma encontradas en las pruebas adversariales del 2026-12-23. Cada corrección llega con una prueba que falla con el código anterior y pasa con el nuevo. La enmienda del producto recoge los dos textos que cambian: el pie de página y los textos de licencia en Créditos.

## Alcance

Las ocho fallas, confirmadas en local y en staging (`0cb5d43`) con los mismos resultados:

1. **P1 · El catálogo desaparecía con la letra grande (gravedad alta).** Al 200 % en celulares de 320 a 412 px, la columna de texto de cada fila medía de 0 a 26 px y la lista llegaba a 11 800 px de alto. Las filas esperan a que se vea el 12 % de la lista para aparecer, y solo se veía el 5 %, así que nunca aparecían. Al 150 % en 320 px, el texto quedaba en 42 px, con una palabra por línea.
2. **P2 · La cabecera se encimaba (gravedad media).** Con letra al 200 % a 320 y 360 px, el logo quedaba debajo de «ES», el texto de «Catálogo» y «El proyecto» era más ancho que su enlace, y los botones de animaciones y apariencia quedaban sobre ellos. La prueba de PEND-013 solo mide el desplazamiento lateral.
3. **P3 · Las páginas legales y el 404 se desplazaban de lado (gravedad media).** A 320 px con letra al 200 %: Privacidad 67 px en español y 51 px en inglés (la lista de lo que se guarda y la tabla de cambios), Aviso legal 60 px (el correo) y el 404, 27 px («404» y «laboratorio.»). A 393 px, Privacidad todavía 2 px.
4. **P4 · Sopesa se pasaba 8 px (gravedad baja).** A 320 px con letra al 200 %, sus campos, sugerencias y botones eran más anchos que la pantalla.
5. **P5 · El botón de idioma se leía con la voz equivocada (gravedad media).** En las páginas en español, «EN · Ver en inglés» estaba marcado como inglés (`lang="en"`); en las páginas en inglés, «ES · View in Spanish» estaba marcado como español. Un lector de pantalla lo pronuncia con la voz del otro idioma.
6. **P6 · Faltaban textos de licencia en Créditos (gravedad media, legal).** El sitio entrega el código de React, React DOM y su planificador (`scheduler`), Astro y Tailwind, pero no publicaba sus avisos MIT: el paquete de React que se descarga no trae ninguno. Las librerías de MimoPDF sí tienen sus textos.
7. **P7 · «El proyecto» no llevaba a nada sobre el proyecto (gravedad baja).** El enlace de la cabecera baja al pie, que solo decía «Hecho para explorar» y tenía los tres enlaces legales.
8. **P8 · Aviso en consola en 7 de 21 páginas (gravedad baja).** Las páginas legales y el 404 esperaban un catálogo que no tienen (`<link rel="expect" href="#catalogo">`): mostraban un aviso en la consola y no se dibujaban hasta terminar de leer todo el documento.

## Exclusiones relevantes

* Lo que el informe revisó sin falla: las rutas y redirecciones de staging, la ausencia de cookies y de peticiones a otros sitios, el reflujo con la letra al 100 % y con más espacio entre letras y líneas, la vuelta desde una miniapp, el sitio sin JavaScript y en alto contraste, los enlaces internos y los textos de licencia existentes.
* Los detalles menores del 404 que el informe no propuso corregir: «ES» marcado como página actual y un título traducido sin usar.
* Si el aviso «Animaciones activas» se lee en voz alta al cargar cada página, que necesita un lector de pantalla real.
* Las decisiones de lanzamiento: vista previa al compartir, indexación de staging, cabeceras de seguridad e icono para la pantalla de inicio del iPhone.
* Las pruebas en dispositivos físicos y con lectores de pantalla reales.
* Dependencias nuevas y cambios en otras miniapps fuera de la falla 4.
* Abrir la PR o fusionar, que esperan la indicación del propietario. Producción.

## Decisiones aprobadas aplicables

* ADR-MMA-016 (rutas e idiomas), 017 (sistema visual), 018 (movimiento), 019 (apariencia), 022 (estándar frontend), 025 y CAT-09 con [CA-01](CA-01-catalogo-vivo.md) (catálogo), 027 (Sopesa) y 030 (páginas institucionales).
* PROD-03, PROD-15 y PRIV-01, con la [norma de idioma](../../standards/LANGUAGE.md), y la enmienda de este plan.
* H-005, H-007 y H-009.

## Trabajo previsto

### I1 · Correcciones con pruebas

* **Entrada.** Plan autorizado y enmienda aprobada; rama desde `staging` (`0cb5d43`).
* **Trabajo.** Para cada falla, primero una prueba que falla con el código actual, con el número que lo demuestra; después la corrección mínima en la plataforma y, para P4, en `src/miniapps/sopesa/`.
* **Salida.** Pruebas nuevas en verde; pruebas de la plataforma y de Sopesa, `astro check`, ESLint y Prettier sin errores.

### I2 · Regresión y análisis final

* **Entrada.** I1 completada.
* **Trabajo.** `npm run verify` completo, repaso del diff y de las reproducciones del informe sobre el build final.
* **Salida.** Evidencia en este plan y commit en la rama. Parada: el propietario decide la PR.

## Entorno y herramientas

* Node 24 de `/opt/node24/bin`, `ASTRO_TELEMETRY_DISABLED=1` y Chromium de Playwright.
* La letra grande se simula con `html { font-size: 200% }`, como la prueba de PEND-013.
* Ningún dato real: las páginas de la plataforma no reciben datos de la persona.

## Criterios de aceptación

* Las ocho fallas dejan de reproducirse, cada una con su prueba nueva.
* Las pruebas existentes de la plataforma y de Sopesa pasan sin debilitarse.
* `npm run verify` en verde.

## Pruebas adversariales (2026-12-23)

A pedido del propietario, se atacó la plataforma sobre un build local: las rutas y redirecciones, la cabecera, el catálogo, el pie, las páginas legales, el 404 y la carcasa de las miniapps, en la computadora y en celulares de 320 a 412 px, con la letra del 100 % al 200 %, en modo oscuro, en alto contraste, sin JavaScript y con la consola y la red vigiladas. Ninguna prueba usa datos de la persona.

Cada falla se confirmó también en staging (`0cb5d43`), con los mismos resultados, antes de corregirla. Las ocho se corrigieron en I1; cada una tiene una prueba que falló con el código anterior, con el resultado que lo mostró.

**Fallas corregidas:**

1. **P1 · El catálogo con la letra grande.** Cuando la fila es angosta para el tamaño de la letra, el ícono pasa arriba y el texto ocupa todo el ancho; con la letra normal, las filas no cambian desde 320 px. Las filas aparecen cuando su borde superior entra en la pantalla, sin depender del alto de la lista. Antes, la parte de la fila que quedaba para el texto era del 15 % a 320 px con letra al 150 %, del 0 % a 320 y 360 px con letra al 200 %, del 2 % a 393 px y del 8 % a 412 px; y las 6 filas seguían ocultas tras llegar a ellas a 320, 360, 393 y 412 px con letra al 200 %. Ahora la columna de texto más angosta mide de 194 a 270 px con letra al 200 % y las filas aparecen.
2. **P2 · La cabecera.** Cuando la letra no cabe en dos filas, cada parte de la cabecera va en su propia fila: logo, idioma, enlaces y controles. Antes, en las 9 combinaciones probadas (inicio, Sopesa y Privacidad a 320, 360 y 393 px con letra al 200 %) había piezas encimadas o texto fuera de su enlace; a 320 px, el logo bajo «ES» (50 × 96 px) y «Pausar animaciones» sobre «Catálogo» (32 × 29 px) y «El proyecto» (32 × 35 px). Ahora no hay encimados ni texto fuera de su enlace en 168 combinaciones, de 320 a 1280 px y del 100 % al 200 %, ni en otras 561 cerca del cambio de diseño.
3. **P3 · Las páginas legales y el 404.** Una palabra que no cabe se corta, también el correo. La tabla de cambios conserva enteras las palabras de sus encabezados y de la columna del cambio; solo la fecha puede cortarse. El «404» decorativo no pasa de un tercio de la pantalla. Antes se desplazaban de lado, a 320 px con letra al 200 %: Privacidad 67 px en español y 51 px en inglés, Aviso legal 60 px en los dos idiomas y el 404, 27 px; a 393 px, Privacidad 2 px. Ahora, 0 px.
4. **P4 · Sopesa.** Sus campos, sugerencias y botones quedan dentro de la pantalla: una sola columna del ancho disponible, el botón principal nunca más ancho que su fila y los botones de abajo pasan a otra línea si no caben. Antes la página se desplazaba 8 px de lado a 320 px con letra al 200 %, y la prueba más estricta, que también cuenta lo que queda cortado fuera de la pantalla, encontró contenido 142 px más allá del borde a 320 px y 77 px a 393 px. Ahora, 0 px en los cuatro pasos.
5. **P5 · El botón de idioma.** Los enlaces de idioma ya no llevan `lang`: su nombre está en el idioma de la página y `hreflang` sigue indicando el idioma de la página a la que llevan. Antes, en las 5 páginas probadas, los dos enlaces estaban marcados con otro idioma que el de su texto.
6. **P6 · Licencias en Créditos.** Se publican `/licenses/react.txt`, `/licenses/astro.txt` y `/licenses/tailwindcss.txt`, copias exactas de los paquetes instalados, y Créditos los enlaza en los dos idiomas. Una prueba comprueba que React DOM, `scheduler` y `@astrojs/react` tienen el mismo texto que el publicado. Antes fallaron 7 pruebas unitarias: los tres archivos no existían y había 13 textos publicados en lugar de 16.
7. **P7 · «El proyecto».** El pie dice ahora, con los textos aprobados en la enmienda, qué es MiMiniApp, y el enlace lleva a ese párrafo, que queda a la vista. Antes decía «Hecho para explorar».
8. **P8 · El aviso en la consola.** Solo el inicio y las páginas de las miniapps retienen el primer dibujo hasta tener el elemento al que llega la transición. Antes, 7 páginas esperaban `#catalogo`, que no tienen: las tres legales en cada idioma y el 404. Ahora ninguna de las 21 páginas muestra avisos en la consola.

**Pruebas nuevas:**

* `tests/e2e/platform-adversarial.spec.ts`: 8 pruebas en la computadora y en el celular emulado; las 16 corridas fallaron con el código anterior.
* `tests/unit/third-party-licenses.test.ts`: los tres textos nuevos y los tres paquetes que comparten texto; 7 casos fallaron con el código anterior.
* `tests/unit/common-i18n.test.ts`: los dos textos exactos del pie; falló con el código anterior.

**Sin falla:** lo que figura en las exclusiones, comprobado en local y en staging.

**Reproducciones del informe sobre el build final:** la columna de texto más angosta mide 194 px a 320 px con letra al 200 % y todas las filas aparecen; la cabecera no tiene encimados; las páginas legales, el 404 y las 12 páginas de miniapps tienen 0 px de desplazamiento y nada cortado fuera de la pantalla a 320 y 393 px; los enlaces de idioma no llevan otro idioma; los 16 textos de licencia de Créditos responden; «El proyecto» deja el párrafo a la vista; y ninguna de las 21 páginas muestra avisos en la consola.

**En staging.** El despliegue de `78a17d0` (Actions 51329981039) terminó en verde, con la preparación y la prueba remota completas. Las reproducciones del informe, repetidas en staging, ya no fallan: la columna de texto más angosta mide de 194 a 270 px con letra al 200 % y ninguna fila queda oculta; la cabecera no tiene encimados en 168 combinaciones; las páginas legales, el 404 y las 12 páginas de miniapps tienen 0 px de desplazamiento y nada cortado fuera de la pantalla a 320 y 393 px, también en los cuatro pasos de Sopesa; los enlaces de idioma no llevan otro idioma; los 16 textos de licencia de Créditos responden; «El proyecto» deja el párrafo a la vista; y ninguna de las 21 páginas muestra avisos en la consola.

**Sin cambios con la letra normal:** la cabecera y el contenido de cada página, sin el pie, se compararon píxel a píxel con staging, sin animaciones, a 320, 768 y 1440 px. La cabecera es idéntica en todas. El contenido también, en el inicio ES/EN, Aviso legal, Minifoto y el 404. Cambia, como se buscaba, la columna del cambio en la tabla de Privacidad, que tiene 4 px menos de margen, y Créditos, que suma los enlaces a las licencias. Las pequeñas diferencias en Sopesa y Plan B aparecen igual al comparar staging consigo mismo. El pie cambia por P7.

**Comprobaciones no realizadas:** un lector de pantalla real, Safari en un iPhone real y Chrome en un Android real, que siguen como límite declarado.

**Verificación.** `npm run verify` terminó en verde sobre `db2a279` en unos 15 minutos:

* `astro check` sin errores, avisos ni sugerencias;
* ESLint y Prettier limpios;
* 1073 pruebas unitarias y 128 de componentes;
* 493 E2E en verde y 61 omitidas, las de un solo tamaño de pantalla;
* integración, publicación y promoción en verde.

Durante I1, dos ajustes salieron de mirar el resultado y no de las pruebas: la cabecera apilada necesitaba selectores más específicos para ocupar todo el ancho, y una tabla de cambios con columnas iguales cortaba «Cambio» y «Primera»; ambos se corrigieron antes de la verificación.

## Punto de parada

Tras I2, el propietario revisa la evidencia y decide si se abre la PR hacia `staging`.

## Progreso

| Iteración interna | Inicio | Fin | Condiciones de salida comprobadas / commits, PR y evidencia | Siguiente paso o bloqueo |
| --- | --- | --- | --- | --- |
| I1 · Correcciones con pruebas | 2026-12-23 | 2026-12-23 | Pruebas que fallaban antes (`15bc362`) y las ocho correcciones (`db2a279`). Pruebas de la plataforma y de Sopesa, `astro check`, ESLint y Prettier sin errores. | Terminada. |
| I2 · Regresión y análisis final | 2026-12-23 | 2026-12-23 | `npm run verify` en verde, reproducciones repetidas sobre el build final y esta evidencia. | El propietario pidió abrir la PR y fusionarla: [PR #94](https://github.com/aalexlpez/miminiapp/pull/94) fusionada en `staging` (`78a17d0`), despliegue en verde y reproducciones repetidas en staging sin fallas. Aceptado por el propietario. |

## Historial de estado

| Fecha | Estado | Actor | Evidencia o motivo |
| --- | --- | --- | --- |
| 2026-12-23 | `Borrador` | Claude Code | Informe de pruebas adversariales de la plataforma con ocho fallas confirmadas en local y en staging. |
| 2026-12-23 | `Aprobado` y `Autorizado` | Propietario | «Corregir las ocho», en respuesta a «¿Qué fallas de la plataforma corrijo?», y «Texto en el pie (Recommended)» para la falla 7. Aprueba también la enmienda del producto, con las correcciones recomendadas en el informe, y la rama. Registrado por Claude Code. |
| 2026-12-23 | `En curso` | Claude Code | Inicio de I1. |
| 2026-12-23 | `En curso` → `Verificado` | Claude Code | Ocho fallas corregidas, cada una con su prueba; `npm run verify` en verde. Falta la aceptación del propietario. |
| 2026-12-23 | `Verificado` → `Aceptado` | Propietario | A «¿Pruebas PL-01 en staging y me dices si lo aceptas?» el propietario responde «Acepto PL-01». Antes, la [PR #94](https://github.com/aalexlpez/miminiapp/pull/94) se integró en `staging` en `78a17d0`, con el despliegue en verde. Registrado por Claude Code. |
