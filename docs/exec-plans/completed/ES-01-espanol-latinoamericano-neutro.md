# ES-01 · Español latinoamericano neutro

## Control

* **Estado:** `Aceptado`.
* **ID del plan:** ES-01.
* **Rama de trabajo estable:** `feature/es01-espanol-neutro`, creada desde staging `468a41c` el 2026-12-02. Única para todas las iteraciones.
* **Iteración actual:** ninguna; plan cerrado. I1–I4 integradas en staging por [PR #48](https://github.com/aalexlpez/miminiapp/pull/48) y aceptadas el 2026-12-09.
* **Responsable de aprobación, autorización, aceptación y cancelación:** propietario de MiMiniApp.
* **Agente ejecutor:** Claude Code. Único a la vez para este plan, según H-009 (integrada en staging por [PR #47](https://github.com/aalexlpez/miminiapp/pull/47)).
* **Creado:** 2026-12-02.
* **Última actualización:** 2026-12-09.
* **Autorización:** el 2026-12-02 el propietario responde «Si, lo que me recomiendas» a la propuesta de ejecutar las cuatro iteraciones seguidas, solo textos, con una única PR final hacia staging. Merge humano.
* **Coordinación (H-009):** el propietario indica que Codex no tiene trabajo en curso. Comprobado el 2026-12-02: las ramas de PB-01, FE-01/FE-02, RM-01 y RM-02 no tienen commits en `src/miniapps` sin integrar en staging `0a484e7`.

## Objetivo y resultado esperado

Que todo el español visible de la web (`/es/…`) y de las salidas de cada miniapp sea español latinoamericano neutro, natural y sin rasgos de España, sin cambiar el significado, el comportamiento ni el inglés.

## Alcance

* Diccionarios en español de la plataforma común, Plan B y Receta a medida, incluidos errores, etiquetas accesibles y anuncios.
* Metadatos en español de cada miniapp.
* Salidas generadas: PNG de Plan B y de Receta a medida, texto del `.ics` y de Google Calendar, texto copiado o compartido.
* Contenido del ejemplo de Receta a medida (D3).
* Norma de idioma, enmienda de PROD-03 y enmiendas de las fichas.
* Prueba automática de términos prohibidos, solo si se aprueba D5.
* Actualización de las pruebas que fijan textos en español.

## Exclusiones relevantes

* Texto en inglés, nombres propios, slugs, rutas, IDs, claves de almacenamiento e identificadores de código.
* Cualquier cambio de lógica: etiqueta de idioma, formato de hora, separador decimal, cálculo y analizador.
* Vocabulario del analizador de recetas: sigue aceptando medidas de España y de Latinoamérica.
* Documentación interna del repositorio (D7).
* Dependencias nuevas, automatizaciones, despliegue a producción y merge.

## Decisiones aprobadas aplicables

* ADR-MMA-016: rutas `/es/` y `/en/` y traducciones separadas y obligatorias (`validateTranslationParity`).
* ADR-MMA-011: contrato de miniapps; los textos viven en la carpeta de cada una.
* ADR-MMA-021 y ADR-MMA-024: exportaciones de Plan B; el texto del `.ics` y del PNG sale de sus diccionarios.
* ADR-MMA-022: estándar frontend y revisión visual.
* H-005: última iteración de regresión y análisis. H-007: una rama por plan y commits `tipo(ES-01/Ix)`. H-009: coordinación entre agentes.

## Decisiones del propietario (2026-12-02)

El propietario aprueba la propuesta con una condición: **solo cambian textos; no se modifica la lógica de cálculo ni ninguna otra lógica.** También confirma que la documentación interna no se toca. Resultado:

* **D1:** se mantiene `es`.
* **D2:** se mantiene la hora de 24 h («20:00»); `hourCycle: 'h12'` cambiaría código y queda descartado.
* **D3:** Receta a medida cambia su ejemplo a la receta en tazas (solo texto del diccionario). Plan B conserva «después de las 20:00» (PB-20 sin cambio).
* **D4:** norma `docs/standards/LANGUAGE.md`, enmienda de PROD-03 y enmiendas de las fichas, como registro canónico de la aprobación.
* **D5:** prueba unitaria de términos prohibidos, sin dependencias; no altera lógica de la aplicación.
* **D6:** se conserva la coma decimal.
* **D7:** la documentación interna existente no se modifica, salvo los registros canónicos de D4 y el progreso de este plan.

## Cuestiones pendientes

Ninguna que bloquee la autorización.

## Trabajo previsto

Las tablas de cambios están en el [inventario](../../reports/es01/inventory.md).

### I1 — Norma y plataforma común

* **Entrada:** plan autorizado.
* **Trabajo:** crear `docs/standards/LANGUAGE.md`; aplicar la enmienda de PROD-03 en `docs/product-specs/index.md`; enlazar la norma desde la guía de miniapps y su lista de comprobación. Revisar de nuevo la plataforma común: el inventario no prevé cambios de texto. Si D5 se aprueba, añadir `tests/unit/spanish-variant.test.ts` cubriendo `src/i18n/common/es.ts`.
* **Salida:** norma y definición enmendadas; prueba en verde; `npm run verify` en verde.

### I2 — Plan B

* **Entrada:** I1 completada; sin cambios ajenos pendientes en Plan B.
* **Trabajo:** aplicar PB-1 a PB-19 (PB-20 no cambia, D2); actualizar las pruebas afectadas; ampliar la prueba de D5 a Plan B; añadir la enmienda v09 a la ficha.
* **Salida:** `npm run verify` en verde; PNG y `.ics` generados y revisados en español.

### I3 — Receta a medida

* **Entrada:** I2 completada; sin cambios ajenos pendientes en Receta a medida.
* **Trabajo:** aplicar RM-1 a RM-18; comprobar el recorrido del ejemplo nuevo, su guía visual de taza y su imagen; actualizar las pruebas afectadas sin tocar las entradas del analizador; ampliar la prueba de D5; añadir la enmienda v04 a la ficha con el resultado real del ejemplo.
* **Salida:** `npm run verify` en verde; PNG y texto copiado revisados en español.

### I4 — Regresión y análisis global

* **Entrada:** I1–I3 completadas.
* **Trabajo:** comparar con la base `468a41c`; recorrer `/es/`, catálogo, 404 y cada miniapp en 393 px y 1440 px, en claro y oscuro; generar las salidas reales; revisar el inglés sin cambios; registrar hallazgos y corregirlos dentro del alcance.
* **Salida:** evidencia completa en este plan; PR hacia staging, con el merge en manos del propietario.

## Entorno y herramientas

* Node 24.22.2 y npm 11.19.1 (`/opt/node24/bin` en el entorno cloud), `npm ci` y el Chromium de Playwright fijado.
* `npm run verify`; Playwright con `--trace off`; `npm run dev` o `npm run preview` para la revisión manual; capturas con Playwright.
* Sin dependencias nuevas.

## Criterios de aceptación

* **ES-AC-01.** Todos los cambios aprobados del inventario están aplicados y ningún texto en inglés cambia (`git diff` de los diccionarios EN vacío).
* **ES-AC-02.** Ningún diccionario en español contiene « », vosotros ni términos de la lista prohibida de la norma; si se aprueba D5, la prueba lo comprueba.
* **ES-AC-03.** Slugs, rutas, IDs, claves de almacenamiento, nombres de archivo y nombres propios no cambian.
* **ES-AC-04.** Ningún archivo de lógica cambia: solo diccionarios, metadatos, pruebas y documentos canónicos de D4. La hora sigue en 24 h y el ejemplo de Receta a medida es el aprobado.
* **ES-AC-05.** El PNG de Plan B, su `.ics`, su URL de Google Calendar, el PNG de Receta a medida y su texto copiado están en la variante aprobada.
* **ES-AC-06.** Las pruebas que fijaban textos esperan el texto nuevo; ninguna se elimina, omite ni debilita.
* **ES-AC-07.** `npm run verify` pasa; sin recortes ni scroll horizontal en 393 px y 1440 px, en claro y oscuro.
* **ES-AC-08.** PROD-03, la norma de idioma y las fichas reflejan las decisiones aprobadas.

## Pruebas a crear o modificar

* Nueva, si se aprueba D5: `tests/unit/spanish-variant.test.ts`.
* Modificadas: las pruebas de Plan B y Receta a medida listadas en el [inventario](../../reports/es01/inventory.md#pruebas-que-fijan-textos-afectados). Las expectativas de hora se calculan con `Intl` para no depender de los espacios de «p. m.».

## Verificaciones y evidencia

* Local por iteración: `npm run verify` y salida resumida en la tabla de progreso.
* Revisión manual en I4 con capturas ligeras, solo las necesarias para aprobar el cambio visual, según la política de evidencias.
* CI de la PR y comprobación en staging tras el merge del propietario.

## Regresión y análisis final

* **Base:** staging `468a41c`, árbol del inventario.
* **Se conserva:** comportamiento, cálculo, rutas, almacenamiento, inglés y accesibilidad.
* **Cambia:** textos ES aprobados y el ejemplo de Receta a medida (D3).
* **Regresión detectable por:** paridad de traducciones, prueba de términos, pruebas E2E en ES y EN, axe y revisión de reflujo.

## Riesgos y recuperación

* Textos más largos que muevan saltos de línea en botones, barras fijas o PNG: revisión en 393 px y de las imágenes generadas.
* Conflictos con planes activos en las mismas miniapps: coordinar antes de I2 e I3 (H-009).
* Recuperación: cada iteración es un conjunto de commits revertible sin migraciones; las claves de sesión no cambian.

## Punto de parada

Fase 1: entregar inventario, propuesta y este plan, y esperar aprobación. Después, avanzar por iteraciones dentro de lo autorizado y entregar la evidencia de I4 para aceptación humana.

## Progreso

| Iteración interna | Inicio | Fin | Condiciones de salida comprobadas / commits, PR y evidencia | Siguiente paso o bloqueo |
| --- | --- | --- | --- | --- |
| Fase 1 — inventario y propuesta | 2026-12-02 | 2026-12-02 | [Inventario](../../reports/es01/inventory.md), [paquete de aprobación](../../design-docs/es01-approval-proposal.md) y este plan. Sin cambios de código ni de texto de la aplicación. Aprobada con la condición de solo textos. | Autorización de I1. |
| I1 — Norma y plataforma común | 2026-12-02 | 2026-12-02 | Norma `docs/standards/LANGUAGE.md`, PROD-03 enmendada, guía de miniapps y mapa documental enlazados. Plataforma común revisada de nuevo: sin cambios de texto. Prueba `tests/unit/spanish-variant.test.ts` (16 casos) cubre `common/es.ts`. `npm run test:unit` 624/624, `prettier` y `eslint` en verde; `npm run verify` completo en la sección de evidencia. | I2. |
| I2 — Plan B | 2026-12-02 | 2026-12-02 | `4436da5`: PB-1 a PB-19 aplicados (PB-20 sin cambio, D2); prueba de variante ampliada a Plan B, que antes del cambio detectaba 16 de los 19 textos; `flow.spec.ts` espera “Si”; enmienda v09 de la ficha. Pruebas de unidad y componentes de Plan B 202/202. | I3. |
| I3 — Receta a medida | 2026-12-02 | 2026-12-02 | `093d613`: RM-1 a RM-18 aplicados; ejemplo en tazas. La prueba de sobres y vaso de yogur pega esa receta como entrada para conservar su cobertura; nueva prueba del ejemplo a 13 porciones con valores calculados a mano (×1⅝; ½ → 13/16). Enmienda v04 de la ficha. Pruebas de Receta a medida 83/83. | I4. |
| I4 — Regresión y análisis global | 2026-12-02 | 2026-12-02 | Véase [evidencia de I4](#evidencia-de-i4). `npm run verify` completo en verde sobre `093d613`. | Integrada en staging por PR #48 (`fbe460f`); despliegue y prueba remota de staging satisfactorios (Actions 46968418546). Plan aceptado. |

## Evidencia de I4

**Candidato:** `093d613`, sobre staging `0a484e7`. Node 24.22.2, Chromium 156.0.8078.4. Comprobaciones locales del 2026-12-02.

* **`npm run verify`:** exit 0. `astro check` 0 errores; lint y formato correctos; unidad 628/628 (incluida `spanish-variant.test.ts`, 20 casos); componentes 42/42; E2E 216/216 en Chromium de escritorio y móvil, con axe; integración modular, publicación selectiva y promoción correctas.
* **Alcance del diff respecto a staging:** en `src/` solo cambian `plan-b/i18n/es.ts`, `receta-a-medida/copy.ts` (bloque `es`), `receta-a-medida/metadata.ts` (`copy.es`) y pruebas. Ningún archivo de lógica, diccionario EN, slug, clave ni nombre de archivo cambia (ES-AC-01, ES-AC-03, ES-AC-04).
* **Revisión visual:** `/es/`, 404, Plan B (inicio y resultado con recordatorio) y Receta a medida (inicio y ejemplo ajustado a 2 huevos), en 393 px y 1440 px, claro y oscuro: 24 capturas, `lang="es"`, sin scroll horizontal. Único error de consola: la respuesta 404 de la página de error, esperada. Capturas no versionadas, según la política de evidencias.
* **Salidas reales (ES-AC-05):**
  * Copia de Receta a medida: «Ingredientes ajustados · ×⅔ · Rinde ≈ 5,3 porciones», «1⅓ tazas de harina», «⅔ taza de azúcar», «2 huevos», «⅔ taza de leche», «⅓ taza de aceite», «1⅓ cdtas de polvo para hornear», «una pizca de sal».
  * PNG de Receta a medida (1080 × 1728): «Según 2 huevos · ≈ 5,3 porciones», guías de taza y cuchara, sin términos de España.
  * PNG de Plan B (1179 × 2556), `.ics` (`SUMMARY:Plan B: …`, `DESCRIPTION:Si … entonces …\nTu propósito: …\nHecho con MiMiniApp`) y enlace de Google Calendar (mismo texto; la petición se bloqueó localmente y no se contactó con Google).
  * Plan B muestra «De lunes a viernes a las 20:00, durante 4 semanas», como decidió D2.
* **Observaciones no introducidas por ES-01:**
  * El control nativo de hora de Chromium sin interfaz muestra «08:00 PM» porque el navegador de pruebas usa la configuración regional en inglés. Lo dibuja el navegador (D2) y no es texto de la aplicación.
  * En 393 px, la fila de referencia de Receta a medida muestra el indicador de referencia junto a «Ajustar», que queda parcialmente cubierto. Ni el texto ni la maquetación cambian en ES-01. Queda como observación para el responsable de Receta a medida.
* **Entrega:** [PR #48](https://github.com/aalexlpez/miminiapp/pull/48) con CI `quality` en verde, integrada por el propietario el 2026-12-02 en `fbe460f`. El workflow Staging (Actions 46968418546) publicó y probó en remoto ese commit con resultado satisfactorio. Aceptado por el propietario el 2026-12-09.

## Historial de estado

| Fecha | Estado | Actor | Evidencia o motivo |
| --- | --- | --- | --- |
| 2026-12-02 | `Borrador` | Agente (Claude Code) | Creación del plan a petición del propietario, con inventario y propuesta de la fase 1. |
| 2026-12-02 | `Aprobado` | Propietario de MiMiniApp | «No, todo bien excepto cambia logica de calculo ni logica de nada. Solo textos principalmente» y «La documentación interna tampoco hace falta tocarla». Aprueba la propuesta con D2 en 24 h y sin cambios de lógica. La ejecución aún no está autorizada. |
| 2026-12-02 | `Autorizado` | Propietario de MiMiniApp | «Si, lo que me recomiendas»: ejecución de I1–I4 seguidas y una sola PR final. |
| 2026-12-02 | `En curso` | Agente (Claude Code) | Rama sincronizada con staging `0a484e7`; inicio de I1. |
| 2026-12-02 | `En curso` | Agente (Claude Code) | I1–I4 completadas en local sobre `093d613`; se mantiene `En curso` hasta tener la CI de la PR y la comprobación en staging. |
| 2026-12-02 | `Verificado` | Propietario / Agente (Claude Code) | PR #48 con CI `quality` en verde, integrada por el propietario en `fbe460f`; Staging (Actions 46968418546) publicado y probado en remoto con éxito. Registrado el 2026-12-09. |
| 2026-12-09 | `Aceptado` | Propietario de MiMiniApp | «Acepto los planes que están listos para cerrar», tras el análisis de planes abiertos que presentaba ES-01 como listo para cerrar. Plan archivado en `completed/`. |
