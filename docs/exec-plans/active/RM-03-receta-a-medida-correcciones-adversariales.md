# RM-03 · Receta a medida: correcciones de las pruebas adversariales

## Control

* **Estado:** `En curso`.
* **ID del plan:** RM-03. No confundir con el criterio RM-03 de la [ficha](../../product-specs/receta-a-medida.md#aceptación-y-evidencia), que comprueba los valores pequeños y las fracciones.
* **Rama de trabajo estable:** `claude/rm-03-correcciones-adversariales`, creada el 2026-12-22 desde `staging` en `eb8d943` (merge de la PR #88). El propietario la autoriza con el plan; no se usa para otro plan.
* **Iteración actual:** I1 · Correcciones con pruebas.
* **Responsable de aprobación, autorización y aceptación:** propietario de MiMiniApp.
* **Agente ejecutor:** Claude Code. Según H-009, es el único agente para este plan, su rama y la miniapp `receta-a-medida` mientras el plan esté abierto.
* **Creado / última actualización:** 2026-12-22 / 2026-12-22.
* **Dependencias / bloqueos de inicio:** ninguno. [RM-01](../completed/RM-01-receta-a-medida.md) y [RM-02](../completed/RM-02-receta-a-medida-experiencia-movil.md) están `Aceptado` y cerrados; según [PLANS.md](../../PLANS.md), un defecto posterior se corrige en un plan nuevo y no se reabren.
* **Autorización vigente:** el 2026-12-22, tras recibir el informe de pruebas adversariales, el propietario responde «Corregir las seis» a la pregunta «¿Preparo RM-03 y la ficha v05 para corregir las seis fallas, o solo las de gravedad alta y media?». Aprueba este plan, la [enmienda v05 de la ficha](../../product-specs/receta-a-medida.md#enmienda-v05--aprobada-el-2026-12-22), con las correcciones que proponía el informe, y la rama, y autoriza I1 e I2. No autoriza abrir la PR, fusionar ni producción.

## Objetivo y resultado esperado

Corregir las seis fallas de Receta a medida encontradas en las pruebas adversariales del 2026-12-22. Cada corrección llega con una prueba que falla con el código anterior y pasa con el nuevo. La enmienda v05 recoge lo que cambia del contrato: listas numeradas, rótulos con cantidad, temperaturas, cifras de otros alfabetos, campos de porciones y «Deshacer» tras el ejemplo.

## Alcance

Las seis fallas, confirmadas en local y en staging (`eb8d943`) con los mismos resultados:

1. **R1 · Líneas numeradas o rotuladas sin ajustar (gravedad alta).** Con 4 → 8 porciones, «1. 2 tazas de harina», «3) 100 g de azúcar», «Para la masa: 200 g de harina» y «For the dough: 2 cups flour» quedaban «Tal cual». La copia decía «×2 · 8 porciones», pero conservaba 2 tazas y 100 g sin el aviso de líneas sin ajustar, y la imagen igual. El analizador las tomaba por notas, como «1. Mezcla…» o «Para la salsa».
2. **R2 · El ejemplo borraba la receta sin deshacer (gravedad media).** Con una receta escrita, «Probar con 2 huevos» seguía visible y, al tocarlo, reemplazaba el texto y la sesión guardada sin ofrecer «Deshacer».
3. **R3 · «Porciones que quiero» no se podía vaciar (gravedad media).** Al borrar el 8 volvía a aparecer el 8; escribir después 12 dejaba «812» y un error.
4. **R4 · Temperaturas escaladas (gravedad media-baja).** «180 ºC» pasaba a 360 ºC, «350 F» a 700 F y «180 grados» a 360. Solo `180 °C` se reconocía como nota.
5. **R5 · Espacios en las porciones (gravedad baja).** «8 » mostraba «Escribe un número entero del 1 al 99.».
6. **R6 · Cifras de otros alfabetos (gravedad baja).** «２ huevos» y «٢ tazas de leche» quedaban «Tal cual» en lugar de pedir revisión.

## Exclusiones relevantes

* Lo que el informe revisó sin falla: cantidades enormes o diminutas en «Tengo…» (sin desbordamiento a 320 px), palabras largas sin espacios, doble clic en «Deshacer» y «Empezar otra vez», cambio de idioma con referencia activa y rendimiento con 60 líneas y la CPU 4× más lenta.
* La observación de que una cantidad diminuta en «Tengo…» da fracciones absurdas, como «7/150000000000000000000000000000 g». Queda registrada como riesgo, no se corrige en este plan.
* Dependencias nuevas, cambios en otras miniapps, en la plataforma o en contratos compartidos.
* Abrir la PR o fusionar, que esperan la indicación del propietario. Producción.

## Decisiones aprobadas aplicables

* ADR-MMA-026 y la [ficha](../../product-specs/receta-a-medida.md) con su enmienda v05, aprobada el 2026-12-22 con este plan.
* ADR-MMA-022 (estándar frontend), FE-M06, PROD-03 y la [norma de idioma](../../standards/LANGUAGE.md).
* H-005, H-007 y H-009.

## Trabajo previsto

### I1 · Correcciones con pruebas

* **Entrada.** Plan autorizado y enmienda v05 aprobada; rama desde `staging` (`eb8d943`).
* **Trabajo.** Para cada falla, primero una prueba que falla con el código actual, con el número que lo demuestra; después la corrección mínima en `src/miniapps/receta-a-medida/`.
* **Salida.** Pruebas nuevas en verde; pruebas de Receta a medida, `astro check`, ESLint y Prettier sin errores.

### I2 · Regresión y análisis final

* **Entrada.** I1 completada.
* **Trabajo.** `npm run verify` completo, repaso del diff y de las reproducciones del informe sobre el build final.
* **Salida.** Evidencia en este plan y commit en la rama. Parada: el propietario decide la PR.

## Entorno y herramientas

* Node 24 de `/opt/node24/bin`, `ASTRO_TELEMETRY_DISABLED=1` y Chromium de Playwright.
* Recetas sintéticas escritas en la propia prueba; nunca datos reales.

## Criterios de aceptación

* Las seis fallas dejan de reproducirse, cada una con su prueba nueva.
* RM-01 a RM-08 de la ficha siguen cumpliéndose: las pruebas existentes pasan sin debilitarse.
* `npm run verify` en verde.

## Punto de parada

Tras I2, el propietario revisa la evidencia y decide si se abre la PR hacia `staging`.

## Progreso

| Iteración interna | Inicio | Fin | Condiciones de salida comprobadas / commits, PR y evidencia | Siguiente paso o bloqueo |
| --- | --- | --- | --- | --- |
| I1 · Correcciones con pruebas | 2026-12-22 | | | Pruebas que fallan con el código actual. |
| I2 · Regresión y análisis final | | | | Pendiente de I1. |

## Historial de estado

| Fecha | Estado | Actor | Evidencia o motivo |
| --- | --- | --- | --- |
| 2026-12-22 | `Borrador` | Claude Code | Informe de pruebas adversariales de Receta a medida con seis fallas confirmadas en local y en staging. |
| 2026-12-22 | `Aprobado` y `Autorizado` | Propietario | «Corregir las seis», en respuesta a «¿Preparo RM-03 y la ficha v05 para corregir las seis fallas, o solo las de gravedad alta y media?». Aprueba también la enmienda v05 de la ficha y la rama. Registrado por Claude Code. |
| 2026-12-22 | `En curso` | Claude Code | Inicio de I1. |
