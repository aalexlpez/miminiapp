# PB-02 · Plan B: correcciones de las pruebas adversariales

## Control

* **Estado:** `Aceptado` el 2026-12-23 por el propietario («Acepto PB-02»), tras revisarlo en `staging`. Plan cerrado en `completed/`. Producción no está autorizada.
* **ID del plan:** PB-02. No confundir con los criterios PB-AC-xx de la [ficha](../../product-specs/plan-b.md#7-calidad-tiempo-y-aceptación).
* **Rama de trabajo estable:** `claude/pb-02-correcciones-adversariales`, creada el 2026-12-22 desde `staging` en `6fa404b` (merge de la PR #91). El propietario la autoriza con el plan; no se usa para otro plan.
* **Iteración actual:** ninguna; I1 e I2 terminadas. [PR #92](https://github.com/aalexlpez/miminiapp/pull/92) fusionada en `staging` el 2026-12-23 (`906d177`), con el despliegue en verde. Producción sigue sin autorizar.
* **Responsable de aprobación, autorización y aceptación:** propietario de MiMiniApp.
* **Agente ejecutor:** Claude Code. Según H-009, es el único agente para este plan, su rama y la miniapp `plan-b` mientras el plan esté abierto.
* **Creado / última actualización:** 2026-12-22 / 2026-12-23.
* **Dependencias / bloqueos de inicio:** ninguno. [PB-01](../completed/PB-01-plan-b.md), [FE-01](../completed/FE-01-estandar-frontend-y-piloto-plan-b.md) y [FE-02](../completed/FE-02-plan-b-seleccion-y-marca.md) están `Aceptado` y cerrados; según [PLANS.md](../../PLANS.md), un defecto posterior se corrige en un plan nuevo y no se reabren.
* **Autorización vigente:** el 2026-12-22, tras recibir el informe de pruebas adversariales, el propietario responde «Corregir los cinco» a la pregunta «¿Qué hallazgos de Plan B corrijo?». Aprueba este plan, la [enmienda v10 de la ficha](../../product-specs/plan-b.md#enmienda-v10--aprobada-el-2026-12-22), con las correcciones recomendadas en el informe, y la rama, y autoriza I1 e I2. No autoriza abrir la PR, fusionar ni producción. A «¿Abro la PR de PB-02 hacia staging?» el propietario responde «Abrir la PR»: autoriza abrir la [PR #92](https://github.com/aalexlpez/miminiapp/pull/92). Fusionarla y producción siguen sin autorizar. Con «Vigilar y fusionar», autoriza fusionarla en `staging` cuando sus comprobaciones pasen; producción sigue sin autorizar.

## Objetivo y resultado esperado

Corregir las cinco fallas de Plan B encontradas en las pruebas adversariales del 2026-12-22. Cada corrección llega con una prueba que falla con el código anterior y pasa con el nuevo. La enmienda v10 recoge lo que cambia del contrato: el texto en edición al recargar, Enter en Situación y Acción, «Deshacer» tras el ejemplo, la etiqueta del ejemplo y los caracteres de control.

## Alcance

Las cinco fallas, confirmadas en local y en staging (`6fa404b`) con los mismos resultados:

1. **B1 · Un texto inválido hacía perder el plan entero (gravedad alta).** La app guardaba lo que se escribía aunque superara el máximo o tuviera un salto de línea, y al cargar rechazaba esa copia y la borraba. Con una Acción de 91 caracteres y una recarga, volvía al inicio con «No se pudo recuperar el progreso guardado» y sin datos guardados. Lo mismo con un Propósito de 81 caracteres al cambiar a inglés. Con 61 caracteres en «Otra cosa», luego «No tuve tiempo» y el plan terminado, la recarga perdía el plan.
2. **B2 · Enter en Situación o Acción escribía un salto de línea (gravedad media).** «leo una página» y Enter dejaba `leo una página\n` con «Escribe una sola línea, sin saltos de línea.», y una recarga posterior perdía el plan por B1. En Propósito, Enter avanza.
3. **B3 · «Ver un ejemplo» borraba lo escrito sin deshacer (gravedad media).** Con los cuatro pasos llenos y de vuelta en el paso 1, el ejemplo reemplazaba propósito, obstáculo, situación, acción, hora y días, y la copia guardada. No había «Deshacer» ni confirmación.
4. **B4 · La etiqueta «Ejemplo» se perdía al repetir un valor (gravedad baja).** En el ejemplo, tocar «De lunes a viernes», ya elegido, quitaba la etiqueta y marcaba la sesión como editada.
5. **B5 · Un carácter de control pegado rompía el calendario (gravedad baja).** «leo una página» seguido de U+0007 pasaba la validación; el plan y la imagen salían bien, pero el `.ics` y Google fallaban siempre con «No se pudo preparar el archivo… inténtalo de nuevo».

## Exclusiones relevantes

* Lo que el informe revisó sin falla: la imagen con 90 «W», emojis, texto chino y japonés, «﷽», cuneiforme y acentos encimados; el reflujo a 320 px con palabras de 80 a 90 letras; el orden de las sugerencias rápidas en ambos idiomas.
* «Empezar otra vez» sigue sin confirmación ni «Deshacer», como define la ficha.
* Las pruebas en dispositivos físicos, que siguen como límite declarado de PB-01.
* Dependencias nuevas, cambios en otras miniapps, en la plataforma o en contratos compartidos.
* Abrir la PR o fusionar, que esperan la indicación del propietario. Producción.

## Decisiones aprobadas aplicables

* ADR-MMA-020, 021, 023, 024 y 025, y la [ficha](../../product-specs/plan-b.md) con su enmienda v10, aprobada el 2026-12-22 con este plan.
* ADR-MMA-022 (estándar frontend), PROD-03 y la [norma de idioma](../../standards/LANGUAGE.md).
* H-005, H-007 y H-009.

## Trabajo previsto

### I1 · Correcciones con pruebas

* **Entrada.** Plan autorizado y enmienda v10 aprobada; rama desde `staging` (`6fa404b`).
* **Trabajo.** Para cada falla, primero una prueba que falla con el código actual, con el número que lo demuestra; después la corrección mínima en `src/miniapps/plan-b/`.
* **Salida.** Pruebas nuevas en verde; pruebas de Plan B, `astro check`, ESLint y Prettier sin errores.

### I2 · Regresión y análisis final

* **Entrada.** I1 completada.
* **Trabajo.** `npm run verify` completo, repaso del diff y de las reproducciones del informe sobre el build final.
* **Salida.** Evidencia en este plan y commit en la rama. Parada: el propietario decide la PR.

## Entorno y herramientas

* Node 24 de `/opt/node24/bin`, `ASTRO_TELEMETRY_DISABLED=1` y Chromium de Playwright.
* Textos sintéticos escritos en la propia prueba; nunca datos reales.

## Criterios de aceptación

* Las cinco fallas dejan de reproducirse, cada una con su prueba nueva.
* PB-AC-01 a PB-AC-12 de la ficha siguen cumpliéndose en lo que se comprueba automáticamente: las pruebas existentes pasan sin debilitarse.
* `npm run verify` en verde.

## Pruebas adversariales (2026-12-22)

A pedido del propietario, se atacó Plan B sobre un build local con textos sintéticos escritos en la propia prueba, en la computadora, en un celular emulado y a 320 px:

* la validación y la copia guardada: textos de más, saltos de línea, Enter, caracteres de control pegados, recarga y cambio de idioma;
* el ejemplo sobre un plan escrito y su etiqueta;
* el calendario, la imagen con textos anchos o raros y el reflujo.

Cada falla se confirmó también en staging (`6fa404b`), con los mismos resultados, antes de corregirla. Las cinco se corrigieron en I1; cada una tiene una prueba que falló con el código anterior, con el resultado que lo mostró.

**Fallas corregidas:**

1. **B1 · El texto en edición sobrevive a la recarga.** La carga acepta cualquier texto en un campo que todavía se está escribiendo; los pasos completados siguen exigiendo texto válido. La app ya no guarda una copia que no podría recuperar: si un texto pegado no cabe, conserva la anterior. El error vuelve a verse tras recargar o volver atrás. Antes, una Acción de 91 caracteres y una recarga llevaban al inicio con «No se pudo recuperar el progreso guardado»; ahora vuelve a la Acción con sus 91 caracteres y «Escribe entre 3 y 90 caracteres.». Con 81 caracteres en Propósito y el cambio a inglés, la página en inglés conserva los 81 con «Enter between 3 and 80 characters.». El plan terminado con un «Otra cosa» abandonado de 61 caracteres sigue en el resultado tras recargar.
2. **B2 · Enter avanza en Situación y Acción.** «leo una página» y Enter llevan al resultado con la frase «Si llego tarde a casa, entonces leo una página.», en la computadora y en el celular emulado. Enter no avanza mientras se compone texto con un método de entrada, tampoco en el orden de eventos de Safari. Antes quedaba `leo una página\n` con el error de salto de línea.
3. **B3 · «Deshacer» tras el ejemplo.** Si había algo escrito, el ejemplo ofrece «Deshacer», que devuelve el texto, el obstáculo, la hora, los días y la copia guardada idéntica. Cualquier cambio lo cierra. Con un plan vacío no aparece. Antes había 0 botones «Deshacer».
4. **B4 · La etiqueta del ejemplo.** Tocar «De lunes a viernes», ya elegido, deja la etiqueta y la sesión como ejemplo; «Todos los días» sí la quita. Antes la etiqueta pasaba de 1 a 0.
5. **B5 · Caracteres de control.** Un carácter de control, incluido U+0007, o un sustituto suelto se rechaza en su campo con «Hay un carácter invisible que no se puede usar. Vuelve a escribir el texto.» y «Ver mi plan» no avanza. El tabulador sigue permitido. Antes el texto pasaba y el calendario fallaba siempre.

**Pruebas nuevas:**

* `domain.test.ts`: 7 casos de caracteres de control, todos fallidos con el código anterior.
* `session.test.ts`: 9 casos, de los que 7 fallaron con el código anterior: seis borradores que antes se descartaban y la copia que no se guarda si no se podría recuperar. Los otros 2 son guardas que ya pasaban: los pasos completados siguen exigiendo texto válido, y un borrador con un carácter de control también se recupera.
* `App.test.tsx`: 9 pruebas de componentes, todas fallidas con el código anterior: los tres textos inválidos que sobreviven a la recarga o al cambio de idioma, el plan terminado con «Otra cosa» abandonado, Enter, los dos casos de «Deshacer», la etiqueta y el carácter de control.

Las pruebas que ya tenía Plan B pasan sin cambios: 166 unitarias, 18 de componentes y 80 E2E.

**Sin falla:**

* La imagen se genera completa con 90 «W» o «M», emojis, texto chino y japonés, «﷽», cuneiforme y acentos encimados.
* A 320 px, palabras de 80 a 90 letras sin espacios no desbordan la pantalla, en el paso de la acción ni en el resultado.
* El enlace «Más miniapps» lleva a un ancla que existe en ambos idiomas, y las sugerencias rápidas coinciden en orden entre español e inglés.
* En ninguna corrida hubo errores de consola.

**Reproducciones del informe sobre el build final:** B1 vuelve a la Acción con sus 91 caracteres tras recargar, conserva los 81 del Propósito al cambiar a inglés y el plan terminado sigue en el resultado; B2 avanza con Enter al resultado; B3 ofrece 1 «Deshacer»; B4 deja la etiqueta; B5 muestra el error en el campo y no avanza.

**En staging.** El despliegue de `906d177` (Actions 51285458771) terminó en verde, con la preparación y la prueba remota completas. Las reproducciones del informe, repetidas en staging, ya no fallan: B1 vuelve a la Acción con sus 91 caracteres tras recargar, conserva los 81 del Propósito al cambiar a inglés con «Enter between 3 and 80 characters.» y el plan terminado sigue en el resultado; B2 avanza con Enter al resultado en la computadora y en el celular emulado; B3 ofrece 1 «Deshacer»; B4 deja la etiqueta; B5 muestra el error en el campo y no avanza. No hubo errores de consola.

**Comprobaciones no realizadas:** un lector de pantalla real, Safari en un iPhone real y Chrome en un Android real, que siguen como límite declarado.

**Verificación.** `npm run verify` terminó en verde sobre `5893bb4` en unos 14 minutos:

* `astro check` sin errores, avisos ni sugerencias;
* ESLint y Prettier limpios;
* 1066 pruebas unitarias y 128 de componentes;
* 477 E2E en verde y 61 omitidas, las de un solo tamaño de pantalla;
* integración, publicación y promoción en verde.

Una primera corrida sobre `1abbbac` también terminó en verde, pero `astro check` dejó una sugerencia por usar `keyCode`, que está obsoleto, para detectar la composición de texto. `5893bb4` la reemplaza por la marca de fin de composición y agrega ese caso a la prueba de Enter.

Las pruebas de Plan B solas: 182 unitarias, 27 de componentes y 80 E2E en verde.

## Punto de parada

Tras I2, el propietario revisa la evidencia y decide si se abre la PR hacia `staging`.

## Progreso

| Iteración interna | Inicio | Fin | Condiciones de salida comprobadas / commits, PR y evidencia | Siguiente paso o bloqueo |
| --- | --- | --- | --- | --- |
| I1 · Correcciones con pruebas | 2026-12-22 | 2026-12-22 | Pruebas que fallaban antes (`64d7a0e`), cinco correcciones (`1abbbac`) y la guarda de Enter al componer texto (`5893bb4`). Pruebas de Plan B, `astro check`, ESLint y Prettier sin errores. | Terminada. |
| I2 · Regresión y análisis final | 2026-12-22 | 2026-12-22 | `npm run verify` en verde, reproducciones repetidas sobre el build final y esta evidencia. | El propietario pidió abrir la PR y fusionarla: [PR #92](https://github.com/aalexlpez/miminiapp/pull/92) fusionada en `staging` (`906d177`), despliegue en verde y reproducciones repetidas en staging sin fallas. Aceptado por el propietario. |

## Historial de estado

| Fecha | Estado | Actor | Evidencia o motivo |
| --- | --- | --- | --- |
| 2026-12-22 | `Borrador` | Claude Code | Informe de pruebas adversariales de Plan B con cinco fallas confirmadas en local y en staging. |
| 2026-12-22 | `Aprobado` y `Autorizado` | Propietario | «Corregir los cinco», en respuesta a «¿Qué hallazgos de Plan B corrijo?». Aprueba también la enmienda v10 de la ficha, con las correcciones recomendadas en el informe, y la rama. Registrado por Claude Code. |
| 2026-12-22 | `En curso` | Claude Code | Inicio de I1. |
| 2026-12-22 | `En curso` → `Verificado` | Claude Code | Cinco fallas corregidas, cada una con su prueba; `npm run verify` en verde. Falta la aceptación del propietario. |
| 2026-12-23 | `Verificado` → `Aceptado` | Propietario | A «¿Pruebas Plan B en staging y me dices si aceptas PB-02?» el propietario responde «Acepto PB-02». Antes, la [PR #92](https://github.com/aalexlpez/miminiapp/pull/92) se integró en `staging` en `906d177`, con el despliegue en verde. Registrado por Claude Code. |
