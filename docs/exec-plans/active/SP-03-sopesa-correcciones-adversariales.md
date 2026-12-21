# SP-03 · Sopesa: correcciones de las pruebas adversariales

## Control

* **Estado:** `En curso`.
* **ID del plan:** SP-03. No confundir con el criterio SP-03 de la [ficha](../../product-specs/sopesa.md#aceptación-y-evidencia), que comprueba los límites, los nombres y el borrado con deshacer.
* **Rama de trabajo estable:** `claude/sp-03-correcciones-adversariales`, creada el 2026-12-21 desde `staging` en `58098b7` (merge de la PR #86). El propietario la autoriza con el plan; no se usa para otro plan.
* **Iteración actual:** I1 · Correcciones con pruebas.
* **Responsable de aprobación, autorización y aceptación:** propietario de MiMiniApp.
* **Agente ejecutor:** Claude Code. Según H-009, es el único agente para este plan, su rama y la miniapp `sopesa` mientras el plan esté abierto.
* **Creado / última actualización:** 2026-12-21 / 2026-12-21.
* **Dependencias / bloqueos de inicio:** ninguno. [SP-02](../completed/SP-02-sopesa-guiada.md) está `Aceptado` y cerrado; según [PLANS.md](../../PLANS.md), un defecto posterior se corrige en un plan nuevo y SP-02 no se reabre.
* **Autorización vigente:** el 2026-12-21, tras recibir el informe de pruebas adversariales, el propietario responde «Corregir las tres» a la pregunta «¿Preparo SP-03 y la ficha v04 para corregir las tres fallas de Sopesa, o solo las de gravedad alta y media?». Aprueba este plan, la [ficha v04](../../product-specs/sopesa.md) y la rama, y autoriza I1 e I2. No autoriza abrir la PR, fusionar ni producción.

## Objetivo y resultado esperado

Corregir las tres fallas de «Deshacer» en Sopesa encontradas en las pruebas adversariales del 2026-12-21. Cada corrección llega con una prueba que falla con el código anterior y pasa con el nuevo. Dos de ellas cambian lo que decía la ficha v03, y la v04 aprobada lo recoge: el «Deshacer» que se cierra con el siguiente cambio, y la pausa con el foco o el puntero, con el foco que pasa al título del paso al vencer. Es el mismo contrato que la v06 de Cuentas claras.

## Alcance

Las tres fallas, confirmadas en local y en staging (`58098b7`) con los mismos números:

1. **S1 · «Deshacer» pisaba lo posterior (gravedad alta).** En el ejemplo de la mudanza, quitar el criterio Luz, subir Barrio a «Muchísimo» y tocar «Deshacer» devolvía Luz, pero también Barrio a 4: se perdía un cambio hecho después y sin aviso.
2. **S2 · «Deshacer» no esperaba al teclado (gravedad media).** Con el foco del teclado en «Deshacer», el aviso desaparecía igual a los 6 s y el foco caía al `body` (a los 7 s: 0 avisos, foco en `BODY`).
3. **S3 · Dos borrados seguidos (gravedad baja).** En el ejemplo de la laptop, quitar Laptop A y, 40 ms después (dentro de la salida de 120 ms), Laptop B dejaba Laptop A y Laptop C: la primera volvía a aparecer. El segundo borrado partía de las opciones de antes del primero.

## Exclusiones relevantes

* Lo que el informe revisó sin falla: doble clic en «Siguiente», el foco al cerrar «¿Y si…?» con Escape, el panel que se cierra mientras se abre (el velo bloquea los clics), el aviso que no tapa «Siguiente» en el celular y el reflujo a 320 px con nombres realistas.
* La observación de un nombre de 40 letras sin espacios con 5 × 8 a 320 px, que empuja los puntajes de la clasificación fuera de la pantalla. Queda registrada como riesgo, no se corrige en este plan.
* Dependencias nuevas, cambios en otras miniapps, en la plataforma o en contratos compartidos.
* Abrir la PR o fusionar, que esperan la indicación del propietario. Producción.

## Decisiones aprobadas aplicables

* ADR-MMA-027 y la [ficha v04](../../product-specs/sopesa.md), aprobada el 2026-12-21 con este plan.
* ADR-MMA-022 (estándar frontend), FE-M06, PROD-03 y la [norma de idioma](../../standards/LANGUAGE.md).
* H-005, H-007 y H-009.

## Trabajo previsto

### I1 · Correcciones con pruebas

* **Entrada.** Plan autorizado y ficha v04 aprobada; rama desde `staging` (`58098b7`).
* **Trabajo.** Para cada falla, primero una prueba que falla con el código actual, con el número que lo demuestra; después la corrección mínima en `src/miniapps/sopesa/`.
* **Salida.** Pruebas nuevas en verde; pruebas de Sopesa, `astro check`, ESLint y Prettier sin errores.

### I2 · Regresión y análisis final

* **Entrada.** I1 completada.
* **Trabajo.** `npm run verify` completo, repaso del diff y de las reproducciones del informe sobre el build final.
* **Salida.** Evidencia en este plan y commit en la rama. Parada: el propietario decide la PR.

## Entorno y herramientas

* Node 24 de `/opt/node24/bin`, `ASTRO_TELEMETRY_DISABLED=1` y Chromium de Playwright.
* Los ejemplos de la propia miniapp y nombres sintéticos escritos en la prueba; nunca datos reales.

## Criterios de aceptación

* Las tres fallas dejan de reproducirse, cada una con su prueba nueva.
* SP-01 a SP-10 de la ficha siguen cumpliéndose: las pruebas existentes pasan sin debilitarse.
* `npm run verify` en verde.

## Punto de parada

Tras I2, el propietario revisa la evidencia y decide si se abre la PR hacia `staging`.

## Progreso

| Iteración interna | Inicio | Fin | Condiciones de salida comprobadas / commits, PR y evidencia | Siguiente paso o bloqueo |
| --- | --- | --- | --- | --- |
| I1 · Correcciones con pruebas | 2026-12-21 | | | Pruebas que fallan con el código actual. |
| I2 · Regresión y análisis final | | | | Pendiente de I1. |

## Historial de estado

| Fecha | Estado | Actor | Evidencia o motivo |
| --- | --- | --- | --- |
| 2026-12-21 | `Borrador` | Claude Code | Informe de pruebas adversariales de Sopesa con tres fallas confirmadas en local y en staging. |
| 2026-12-21 | `Aprobado` y `Autorizado` | Propietario | «Corregir las tres», en respuesta a «¿Preparo SP-03 y la ficha v04 para corregir las tres fallas de Sopesa, o solo las de gravedad alta y media?». Aprueba también la ficha v04 y la rama. Registrado por Claude Code. |
| 2026-12-21 | `En curso` | Claude Code | Inicio de I1. |
