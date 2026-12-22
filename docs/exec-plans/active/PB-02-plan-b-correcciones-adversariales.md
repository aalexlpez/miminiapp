# PB-02 · Plan B: correcciones de las pruebas adversariales

## Control

* **Estado:** `En curso`.
* **ID del plan:** PB-02. No confundir con los criterios PB-AC-xx de la [ficha](../../product-specs/plan-b.md#7-calidad-tiempo-y-aceptación).
* **Rama de trabajo estable:** `claude/pb-02-correcciones-adversariales`, creada el 2026-12-22 desde `staging` en `6fa404b` (merge de la PR #91). El propietario la autoriza con el plan; no se usa para otro plan.
* **Iteración actual:** I1 · Correcciones con pruebas.
* **Responsable de aprobación, autorización y aceptación:** propietario de MiMiniApp.
* **Agente ejecutor:** Claude Code. Según H-009, es el único agente para este plan, su rama y la miniapp `plan-b` mientras el plan esté abierto.
* **Creado / última actualización:** 2026-12-22 / 2026-12-22.
* **Dependencias / bloqueos de inicio:** ninguno. [PB-01](../completed/PB-01-plan-b.md), [FE-01](../completed/FE-01-estandar-frontend-y-piloto-plan-b.md) y [FE-02](../completed/FE-02-plan-b-seleccion-y-marca.md) están `Aceptado` y cerrados; según [PLANS.md](../../PLANS.md), un defecto posterior se corrige en un plan nuevo y no se reabren.
* **Autorización vigente:** el 2026-12-22, tras recibir el informe de pruebas adversariales, el propietario responde «Corregir los cinco» a la pregunta «¿Qué hallazgos de Plan B corrijo?». Aprueba este plan, la [enmienda v10 de la ficha](../../product-specs/plan-b.md#enmienda-v10--aprobada-el-2026-12-22), con las correcciones recomendadas en el informe, y la rama, y autoriza I1 e I2. No autoriza abrir la PR, fusionar ni producción.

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

## Punto de parada

Tras I2, el propietario revisa la evidencia y decide si se abre la PR hacia `staging`.

## Progreso

| Iteración interna | Inicio | Fin | Condiciones de salida comprobadas / commits, PR y evidencia | Siguiente paso o bloqueo |
| --- | --- | --- | --- | --- |
| I1 · Correcciones con pruebas | 2026-12-22 | — | — | En curso. |
| I2 · Regresión y análisis final | — | — | — | Espera a I1. |

## Historial de estado

| Fecha | Estado | Actor | Evidencia o motivo |
| --- | --- | --- | --- |
| 2026-12-22 | `Borrador` | Claude Code | Informe de pruebas adversariales de Plan B con cinco fallas confirmadas en local y en staging. |
| 2026-12-22 | `Aprobado` y `Autorizado` | Propietario | «Corregir los cinco», en respuesta a «¿Qué hallazgos de Plan B corrijo?». Aprueba también la enmienda v10 de la ficha, con las correcciones recomendadas en el informe, y la rama. Registrado por Claude Code. |
| 2026-12-22 | `En curso` | Claude Code | Inicio de I1. |
