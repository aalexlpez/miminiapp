# SP-01 · Sopesa

## Control

* **Estado:** `En curso`
* **ID del plan:** SP-01.
* **Rama de trabajo estable:** `feature/sp01-sopesa`, creada desde `staging` en `fbe460f`.
* **Iteración actual:** I1 · Dominio.
* **Responsable de aprobación, autorización y aceptación:** propietario de MiMiniApp.
* **Agente ejecutor:** Claude Code; único para este plan, su rama y la miniapp `sopesa`, según H-009. Codex no trabaja en Sopesa mientras el plan siga abierto.
* **Creado / última actualización:** 2026-12-02 / 2026-12-02.
* **Autorización vigente:** el 2026-12-02 el propietario responde «apruebo y autorizo»: aprueba la [ficha v02](../../product-specs/sopesa.md), la [experiencia v01](../../product-specs/sopesa-experiencia.md), ADR-MMA-027 y este plan, y autoriza I1–I4 con alta en el catálogo de staging. No depende de otros planes abiertos.

## Objetivo y resultado esperado

Entregar Sopesa en ES/EN: una pantalla donde la persona arma un dilema, dice qué le importa y qué tanto, califica sus opciones y ve en vivo cuál gana, de dónde sale y qué tan firme es, con un «¿Y si…?» para explorar. Incluye dilemas de arranque, ejemplo completo, enlaces a ejemplos, resumen para copiar o compartir, sesión temporal y alta en el catálogo de staging. El ejemplo de la mudanza da Mudarme 58 a 56 y se da vuelta al subir un paso la importancia de Barrio.

## Alcance

El contrato de la ficha v02 y la experiencia v01. El código vive en `src/miniapps/sopesa/`, con su registro en `src/miniapps/registry.ts`, su icono en `public/brand/sopesa/`, su entrada en el manifiesto de recursos de publicación si la miniapp lo necesita, y su diccionario en `tests/unit/spanish-variant.test.ts`.

## Exclusiones relevantes

Las de la ficha. Además: promoción a producción, cambios en otras miniapps o en la plataforma salvo el registro, dependencias nuevas, automatizaciones y merge, que es humano.

## Decisiones aprobadas aplicables

* ADR-MMA-001/002/003/005/006/008/011/015/016: stack, procesamiento local, aislamiento de módulos, herramientas, catálogo e idiomas.
* ADR-MMA-017/019/022/023/025: identidad, apariencia, estándar frontend, marco `focused` e icono local.
* Circuito de entrega según las enmiendas vigentes de ADR-MMA-004/009/014, PROD-03 y la [norma de idioma](../../standards/LANGUAGE.md).
* H-005 (regresión final), H-007 (una rama, commits por iteración) y H-009 (coordinación de agentes).

## Cuestiones pendientes

| # | Cuestión | Propuesta | Bloquea |
| --- | --- | --- | --- |
| Q1 | ADR-MMA-027: `sessionStorage` bajo `miminiapp.sopesa.v1`, enlaces `?ejemplo=` con tres identificadores fijos y compartir el resumen como texto con el menú nativo. | Aprobada el 2026-12-02. | — |
| Q2 | Icono. | Lo prepara el agente; el propietario puede sustituirlo. Aprobado el 2026-12-02. | — |
| Q3 | D-E2 a D-E5 de la experiencia. | Adoptadas como se recomiendan. Aprobado el 2026-12-02. | — |

## Cadencia

Las iteraciones avanzan seguidas, sin esperar revisión entre ellas, mientras se cumplan sus condiciones de salida y no aparezca una decisión nueva. Cada una termina con su verificación local y un commit `tipo(SP-01/Ix): descripción en inglés`. Al final de I4 se abre una sola PR hacia `staging` con capturas para la revisión visual del propietario. Si el propietario pide cambios de dirección en la revisión, se corrigen en la misma rama y se repiten las verificaciones afectadas.

## Trabajo previsto

### I1 · Dominio

* **Entrada.** Plan autorizado. Registrar la base (`fbe460f`, árbol y versiones) y que `npm run verify` pasa sobre ella.
* **Trabajo.** Modelo de estado puro en `src/miniapps/sopesa/domain/`: validación de nombres y límites, puntaje con enteros exactos, clasificación, redondeo visible con desempate de decimales, ganadora y empates, aportes de «De dónde sale», firmeza, sugerencia, desempate, progreso «Faltan {n}», dilemas y ejemplo, resumen de texto y validación del esquema de sesión.
* **Salida.** Pruebas unitarias de tabla con expectativas calculadas aparte: el ejemplo (58/56, ±12, Barrio → 58/57), empates de dos y tres opciones, empate sin desempate posible, niveles ajustado/claro/firme, coincidencia de redondeo, 5 × 8 y nombres repetidos con mayúsculas y acentos. Cubre el dominio de SP-01, SP-02 y SP-05.

### I2 · Interfaz en vivo ES/EN

* **Entrada.** I1 completada.
* **Trabajo.** `entry.astro`, `App.tsx`, estilos y traducciones ES/EN con paridad. Arranque, escritura encadenada, etiquetas sugeridas, importancia en bloques con nombre que crece, calificaciones con avance de foco, progreso, revelación, clasificación compacta fija en el celular, «De dónde sale», «¿Y si…?» con vista previa, empate y desempate, corazonada, borrado y «Empezar otra vez» con deshacer, anuncio único y movimiento reducido. Revisión de la dirección visual con capturas claro/oscuro a 320/393/1440 px sobre un build aislado.
* **Salida.** Pruebas de componentes y E2E ES/EN del recorrido con toque y teclado, límites y errores, vista previa y deshacer. Sin desplazamiento horizontal desde 320 px y 5 × 8 en 1440 × 900. Cubre la interfaz de SP-02, SP-03 y SP-07.

### I3 · Salidas, sesión, ejemplos y catálogo

* **Entrada.** I2 completada y ADR-MMA-027 aprobada.
* **Trabajo.** Copiar resumen con alternativa manual, compartir cuando exista, enlaces `?ejemplo=` con sustitución deshacible y retiro del parámetro, sesión con fallos previstos, icono, metadatos de la página, descriptor `published` con `publishedAt` y registro, diccionario en la prueba de español neutro.
* **Salida.** E2E de copia y compartir simulados, enlaces, recarga y cambio de idioma, almacenamiento bloqueado y corrupto, red y uso sin conexión. Catálogo y ambas rutas en el build. `npm run verify` pasa. Cubre SP-04, SP-05, SP-06 y prepara SP-08.

### I4 · Regresión y análisis final

* **Entrada.** I1–I3 completadas y candidato identificado por SHA.
* **Trabajo.** Contrastar el candidato con SP-01 a SP-08 y con la experiencia. Revisar el diff completo, el recorrido de Plan B, Receta a medida, catálogo y 404, y la carga aislada del módulo. Medir respuesta de interacción y cálculo con CPU 4×, y el peso propio y total servido frente a la base. Axe en ES/EN, teclado, movimiento reducido y ambos temas. Revisar todos los textos contra la norma de idioma. `npm run verify` final y PR a `staging`.
* **Salida.** Criterios trazados a evidencia, hallazgos con impacto y corrección, límites declarados. Tras el merge humano, confirmar el despliegue a staging y pasar a `Verificado` para la aceptación del propietario.

## Entorno y herramientas

Node 24.22.2 y npm 11.19.1 de `/opt/node24/bin`, Chromium 156 de Playwright, datos sintéticos. `npm run test:unit`, `npm run test:components`, `npm run test:e2e` según la iteración, `npm run test:integration` para el aislamiento y `npm run verify` en I3 e I4. La comprobación en dispositivos físicos (Safari en iPhone, Chrome en Android, lectores de pantalla) requiere al propietario y queda declarada como pendiente si no se hace.

## Riesgos y recuperación

* **Densidad en el celular con 5 × 8.** La matriz se presenta por criterio en una columna; si no cabe con legibilidad, se reduce la densidad, nunca se añade desplazamiento horizontal.
* **La revelación como momento único.** Si el asentamiento distrae en la revisión, se quita el sobrepaso (D-E3) sin tocar el resto.
* **Rollback.** La miniapp es un módulo aislado; retirarla es quitar su entrada del registro. Producción no cambia en este plan.

## Punto de parada

Tras I4 se entrega la PR con la evidencia de SP-01 a SP-08. El propietario decide el merge, revisa staging y acepta el resultado.

## Progreso

| Iteración | Inicio | Fin | Evidencia y commit | Siguiente condición |
| --- | --- | --- | --- | --- |
| I1 · Dominio | 2026-12-02 | — | — | En curso. |
| I2 · Interfaz | — | — | — | I1. |
| I3 · Salidas, sesión, catálogo | — | — | — | I2 y ADR-MMA-027. |
| I4 · Regresión | — | — | — | I3. |

## Historial de estado

| Fecha | Estado | Actor | Evidencia o motivo |
| --- | --- | --- | --- |
| 2026-12-02 | `Borrador` | Propietario / Claude Code | El propietario aporta la experiencia de Sopesa y pide al agente hacer el resto. Claude Code prepara la ficha v02, ADR-MMA-027 y este plan para su aprobación. |
| 2026-12-02 | `Aprobado` → `Autorizado` | Propietario | «apruebo y autorizo». Aprueba ficha, experiencia, ADR-MMA-027 y plan, y autoriza I1–I4. |
| 2026-12-02 | `En curso` | Claude Code | Empieza I1 sobre la base `fbe460f`. |
