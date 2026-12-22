# SP-03 · Sopesa: correcciones de las pruebas adversariales

## Control

* **Estado:** `Aceptado` el 2026-12-22 por el propietario («I accept SP-03»), tras revisarlo en `staging`. Plan cerrado en `completed/`. Producción no está autorizada.
* **ID del plan:** SP-03. No confundir con el criterio SP-03 de la [ficha](../../product-specs/sopesa.md#aceptación-y-evidencia), que comprueba los límites, los nombres y el borrado con deshacer.
* **Rama de trabajo estable:** `claude/sp-03-correcciones-adversariales`, creada el 2026-12-21 desde `staging` en `58098b7` (merge de la PR #86). El propietario la autoriza con el plan; no se usa para otro plan.
* **Iteración actual:** ninguna; I1 e I2 terminadas. [PR #87](https://github.com/aalexlpez/miminiapp/pull/87) fusionada en `staging` el 2026-12-22 (`1ad8a04`), con el despliegue en verde. Producción sigue sin autorizar.
* **Responsable de aprobación, autorización y aceptación:** propietario de MiMiniApp.
* **Agente ejecutor:** Claude Code. Según H-009, es el único agente para este plan, su rama y la miniapp `sopesa` mientras el plan esté abierto.
* **Creado / última actualización:** 2026-12-21 / 2026-12-22.
* **Dependencias / bloqueos de inicio:** ninguno. [SP-02](../completed/SP-02-sopesa-guiada.md) está `Aceptado` y cerrado; según [PLANS.md](../../PLANS.md), un defecto posterior se corrige en un plan nuevo y SP-02 no se reabre.
* **Autorización vigente:** el 2026-12-21, tras recibir el informe de pruebas adversariales, el propietario responde «Corregir las tres» a la pregunta «¿Preparo SP-03 y la ficha v04 para corregir las tres fallas de Sopesa, o solo las de gravedad alta y media?». Aprueba este plan, la [ficha v04](../../product-specs/sopesa.md) y la rama, y autoriza I1 e I2. No autoriza abrir la PR, fusionar ni producción. El 2026-12-21, a «¿Abro la PR de SP-03 hacia staging?» el propietario responde «Open the PR»: autoriza abrir la [PR #87](https://github.com/aalexlpez/miminiapp/pull/87). Fusionarla y producción siguen sin autorizar. El 2026-12-22, con «Watch and merge», autoriza fusionarla en `staging` cuando sus comprobaciones pasen; producción sigue sin autorizar.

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

## Pruebas adversariales (2026-12-21)

A pedido del propietario, se atacó Sopesa sobre un build local con los ejemplos de la propia miniapp y nombres sintéticos escritos en la prueba: «Deshacer», doble clic y doble toque, borrados seguidos, navegación por pasos, panel «¿Y si…?», pantallas angostas, teclado y foco. Cada falla se confirmó también en staging (`58098b7`), con los mismos números, antes de corregirla. Las tres se corrigieron en I1; cada una tiene una prueba que falló con el código anterior, con el número que lo mostró.

**Fallas corregidas:**

1. **S1 · «Deshacer» se cierra con el siguiente cambio.** Quitar, calificar, cambiar una importancia, renombrar, escribir la pregunta o agregar cierra el «Deshacer» pendiente. Quitar, aplicar una sugerencia, empezar otra vez y sustituir el trabajo abren el suyo, que reemplaza al anterior. Confirmar la importancia que ya estaba no es un cambio. Antes, después de quitar Luz y subir Barrio a «Muchísimo» quedaba 1 «Deshacer» abierto, y tocarlo devolvía Barrio a 4. Ahora quedan 0 y Barrio sigue en 5.
2. **S2 · La cuenta atrás espera.** Se pausa mientras el foco del teclado (`:focus-visible`) está en «Deshacer» o el puntero del mouse sobre el aviso, y sigue con el tiempo que quedaba al salir. Si vence con el foco dentro, el foco pasa al título del paso. Antes, con el teclado en «Deshacer», a los 10 s no quedaba ningún aviso; con el mouse encima, tampoco; y el foco caía al `body` (`BODY`). Ahora el aviso sigue mientras el teclado o el mouse están en él, vence 3 s después de salir si quedaban 3 s, y el foco queda en el título del paso.
3. **S3 · Dos borrados seguidos.** El borrado termina sobre la decisión tal como está al acabar su salida de 120 ms, no sobre la de cuando empezó. Antes, quitar Laptop A y Laptop B en el mismo instante dejaba `["Quitar Laptop A", "Quitar Laptop C"]`. Ahora queda solo Laptop C, el aviso dice «Se quitó “Laptop B”.» y «Deshacer» devuelve Laptop B.

**Pruebas nuevas:** `src/miniapps/sopesa/tests/undo.spec.ts`, cinco pruebas en la computadora y en el celular, salvo la del mouse, que solo corre en la computadora. Las cuentas atrás se miden con un reloj simulado (`page.clock`). Todas fallaron con el código anterior, en los dos tamaños, con los números de arriba. Las que ya tenía Sopesa pasan sin cambios: 90 de Vitest y 55 E2E, con 11 omitidas porque corren en un solo tamaño de pantalla.

**Sin falla:**

* Un doble clic en «Siguiente» avanza un solo paso.
* Escape en «¿Y si…?» devuelve el foco a la sugerencia.
* El panel que se cierra mientras se vuelve a abrir no se alcanza: el velo bloquea los clics.
* En el celular (Pixel 7), el aviso no tapa «Siguiente».
* A 320 px, con nombres realistas, no hay desplazamiento lateral.
* En ninguna corrida hubo errores de consola, respuestas 4xx ni pedidos fuera del sitio.

**Riesgo que no es falla,** fuera del alcance según «Exclusiones relevantes»: con un nombre de 40 letras sin espacios, 5 opciones y 8 criterios, a 320 px, los puntajes de la clasificación salen de la pantalla.

**Reproducciones del informe sobre el build final:** S1 deja 0 avisos y Barrio en 5; S2 conserva el aviso y el foco en «Deshacer» a los 7 s; S3, con los dos clics a 40 ms como en el informe, deja solo Laptop C.

**En staging.** Después del despliegue de `1ad8a04` (Actions 51009347719, en verde al primer intento), las tres reproducciones del informe, repetidas en staging, ya no fallan: S1 deja 0 avisos y Barrio en 5; S2 conserva el aviso y el foco en «Deshacer» a los 7 s; S3 deja solo Laptop C. No hubo errores de consola.

**Comprobaciones no realizadas:** un lector de pantalla real y Safari en un iPhone real.

**Verificación.** `npm run verify` terminó en verde sobre `e3d2299` en unos 14 minutos:

* `astro check` sin errores, avisos ni sugerencias;
* ESLint y Prettier limpios;
* 1032 pruebas unitarias y 115 de componentes;
* 477 E2E en verde y 61 omitidas, las de un solo tamaño de pantalla;
* integración, publicación y promoción en verde.

Las pruebas de Sopesa solas: 90 de Vitest y 64 E2E en verde, con 12 omitidas por la misma razón. Las cinco nuevas, repetidas cinco veces en los dos tamaños, no fallaron ninguna vez.

## Punto de parada

Tras I2, el propietario revisa la evidencia y decide si se abre la PR hacia `staging`.

## Progreso

| Iteración interna | Inicio | Fin | Condiciones de salida comprobadas / commits, PR y evidencia | Siguiente paso o bloqueo |
| --- | --- | --- | --- | --- |
| I1 · Correcciones con pruebas | 2026-12-21 | 2026-12-21 | Pruebas que fallaban antes y tres correcciones; `e3d2299`. Pruebas de Sopesa, `astro check`, ESLint y Prettier sin errores. | Terminada. |
| I2 · Regresión y análisis final | 2026-12-21 | 2026-12-21 | `npm run verify` en verde, reproducciones repetidas sobre el build final y esta evidencia. | El propietario pidió abrir la PR y fusionarla: [PR #87](https://github.com/aalexlpez/miminiapp/pull/87) fusionada en `staging` (`1ad8a04`), despliegue en verde y reproducciones repetidas en staging sin fallas. Aceptado por el propietario. |

## Historial de estado

| Fecha | Estado | Actor | Evidencia o motivo |
| --- | --- | --- | --- |
| 2026-12-21 | `Borrador` | Claude Code | Informe de pruebas adversariales de Sopesa con tres fallas confirmadas en local y en staging. |
| 2026-12-21 | `Aprobado` y `Autorizado` | Propietario | «Corregir las tres», en respuesta a «¿Preparo SP-03 y la ficha v04 para corregir las tres fallas de Sopesa, o solo las de gravedad alta y media?». Aprueba también la ficha v04 y la rama. Registrado por Claude Code. |
| 2026-12-21 | `En curso` | Claude Code | Inicio de I1. |
| 2026-12-21 | `En curso` → `Verificado` | Claude Code | Tres fallas corregidas, cada una con su prueba; `npm run verify` en verde. Falta la aceptación del propietario. |
| 2026-12-22 | `Verificado` → `Aceptado` | Propietario | A «¿Probarás Sopesa en staging y me dirás si aceptas SP-03?» el propietario responde «I accept SP-03». Antes, la [PR #87](https://github.com/aalexlpez/miminiapp/pull/87) se integró en `staging` en `1ad8a04` con el despliegue en verde. El riesgo fuera del alcance queda registrado en «Pruebas adversariales». Registrado por Claude Code. |
