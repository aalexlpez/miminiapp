# MF-02 · Minifoto: correcciones de las pruebas adversariales

## Control

* **Estado:** `En curso`
* **ID del plan:** MF-02.
* **Rama de trabajo estable:** `claude/fervent-mayer-w2ghbc`, creada el 2026-12-17 desde `staging` en `f739921` (merge de la PR #81). Es la rama que la sesión de Claude Code tiene asignada; no se usa para otro plan.
* **Iteración actual:** I1 — correcciones con pruebas.
* **Responsable de aprobación, autorización y aceptación:** propietario de MiMiniApp.
* **Agente ejecutor:** Claude Code. Según H-009, es el único agente para este plan, su rama y la miniapp `minifoto` mientras el plan esté abierto.
* **Creado / última actualización:** 2026-12-17 / 2026-12-17.
* **Dependencias / bloqueos de inicio:** ninguno. [MF-01](../completed/MF-01-minifoto.md) está `Aceptado` y cerrado; según [PLANS.md](../../PLANS.md), un defecto posterior se corrige en un plan nuevo y MF-01 no se reabre.
* **Autorización vigente:** el 2026-12-17, tras recibir el informe de pruebas adversariales, el propietario responde «Corregir las nueve» a la pregunta «¿Apruebas corregir las 9 fallas en un ExecPlan nuevo MF-02 y dejar los riesgos como límites declarados?». Aprueba este plan y autoriza I1 e I2. No autoriza abrir la PR ni producción.

## Objetivo y resultado esperado

Corregir las nueve fallas de Minifoto encontradas en las pruebas adversariales del 2026-12-17, dentro de lo que ya dicen la [ficha v01](../../product-specs/minifoto.md) y la [experiencia v01](../../product-specs/minifoto-experiencia.md). Cada corrección llega con una prueba que falla con el código anterior y pasa con el nuevo. Los riesgos que necesitan una decisión quedan registrados como límites, sin cambiar la ficha.

## Alcance

Las nueve fallas, confirmadas en local y en staging:

1. **Resultado viejo con el límite nuevo.** Durante la espera de 250 ms tras cambiar el peso, la medida o el encuadre, se mostraba el resultado anterior con «Pesa menos de {nuevo límite} ✓», y «Guardar foto» lo entregaba: 192 995 bytes con «Pesa menos de 15 KB».
2. **Aperturas superpuestas.** Una foto soltada o pegada mientras se preparaba el ejemplo (u otra foto) quedaba reemplazada por la anterior.
3. **Callejón sin salida en el celular.** Con la medida incompleta o con un error oculto en «Medida» plegada, «Reducir foto» llevaba a «Lista» sin resultado ni explicación.
4. **Texto al 200 % en el celular.** «Atrás» quedaba fuera de la pantalla por la izquierda, y «Medida» y el zoom de la comparación desplazaban la página de costado.
5. **Foco perdido con el teclado** al abrir la foto o el ejemplo, al girar, en los límites del zoom, con «Otra foto», «Hacerla de…» e «Intentar de nuevo».
6. **SVG que no se puede reducir.** Un SVG con `foreignObject` se abría, pero el lienzo quedaba bloqueado y «Intentar de nuevo» fallaba siempre.
7. **Propuesta fuera de rango.** La propuesta de «No cabe» podía tener un lado de menos de 16 px.
8. **Descargas repetidas.** Tres clics seguidos en «Guardar foto» daban tres descargas.
9. **Marco fuera de la foto.** Con movimiento activo, «Centrar» o alejar junto a un borde dibujaba el marco hasta 190 px fuera de la foto durante unos 140 ms.

## Exclusiones relevantes

* Los riesgos que necesitan decisión (ver «Límites declarados»): no se cambian límites, textos de la ficha, el *worker* (Q2 de MF-01) ni el despliegue.
* Dependencias nuevas, cambios en otras miniapps, en la plataforma o en contratos compartidos.
* Abrir la PR o fusionar, que esperan la indicación del propietario. Producción.

## Decisiones aprobadas aplicables

* ADR-MMA-028 y sus precisiones, la ficha v01 con sus enmiendas (incluidas Q7 y Q8) y la experiencia v01 con D-M1 a D-M5.
* ADR-MMA-022 (estándar frontend), FE-Q04/FE-Q05/FE-M06, PROD-03 y la [norma de idioma](../../standards/LANGUAGE.md).
* H-005, H-007 y H-009.

## Trabajo previsto

### I1 · Correcciones con pruebas

* **Entrada.** Plan autorizado; rama desde `staging` (`f739921`).
* **Trabajo.** Para cada falla, primero una prueba que falla con el código actual, con el número que lo demuestra; después la corrección mínima en `src/miniapps/minifoto/`.
* **Salida.** Pruebas nuevas en verde; pruebas de Minifoto, `astro check`, ESLint y Prettier sin errores.

### I2 · Regresión y análisis final

* **Entrada.** I1 completada.
* **Trabajo.** `npm run verify` completo, repaso del diff y de las reproducciones del informe sobre el build final.
* **Salida.** Evidencia en este plan y commit en la rama. Parada: el propietario decide la PR.

## Entorno y herramientas

* Node 24 de `/opt/node24/bin`, `ASTRO_TELEMETRY_DISABLED=1` y Chromium de Playwright.
* Fotos y archivos sintéticos generados en la propia prueba; nunca archivos reales.

## Criterios de aceptación

* Las nueve fallas dejan de reproducirse, cada una con su prueba nueva.
* MF-01 a MF-11 de la ficha siguen cumpliéndose: las pruebas existentes de Minifoto pasan sin debilitarse.
* `npm run verify` en verde.

## Punto de parada

Tras I2, el propietario revisa la evidencia y decide si se abre la PR hacia `staging`.

## Progreso

| Iteración | Inicio | Fin | Evidencia y commit | Siguiente condición |
| --- | --- | --- | --- | --- |
| I1 | 2026-12-17 | — | — | Pruebas nuevas y correcciones. |
| I2 | — | — | — | `npm run verify` y repaso final. |

## Historial de estado

| Fecha | Estado | Actor | Motivo |
| --- | --- | --- | --- |
| 2026-12-17 | `Borrador` → `Aprobado` → `Autorizado` → `En curso` | Propietario / Claude Code | Pruebas adversariales de Minifoto a pedido del propietario. Con el informe de nueve fallas y cuatro riesgos, responde «Corregir las nueve»: aprueba este plan y autoriza I1 e I2. Empieza I1. |
