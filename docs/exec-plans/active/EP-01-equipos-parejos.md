# EP-01 · Equipos parejos

## Control

* **Estado:** `Verificado`
* **ID del plan:** EP-01, por reservar al integrarse en `staging` según [H-009](../../harness-decisions.md#h-009--coordinación-de-varios-agentes-en-paralelo). El 2026-12-27 está libre en todas las ramas remotas.
* **Rama de trabajo estable:** `feature/ep01-equipos-parejos`, creada desde `staging` (`b05d9f5`) más los commits de documentación de `claude/charming-mendel-jpxgx9`.
* **Iteración actual:** I3 · Regresión y análisis, terminada. Falta la aceptación del propietario.
* **Responsable de aprobación, autorización y aceptación:** propietario de MiMiniApp.
* **Agente ejecutor:** Claude Code.
* **Creado / última actualización:** 2026-12-27.
* **Dependencias / bloqueos de inicio:** ninguno para I1. [Ficha v01](../../product-specs/equipos-parejos.md), D-E1 a D-E5 y ADR-MMA-033 están aprobadas. **No se fusiona nada en `staging` hasta que termine la publicación de Plan B en producción**; el trabajo en la rama no la afecta.

## Objetivo y resultado esperado

Entregar Equipos parejos / Even Teams en ES/EN en `staging`, según su ficha: pegar la lista, poner niveles en secreto, obtener el reparto más parejo posible y compartirlo sin revelar niveles.

## Alcance

* Módulo nuevo en `src/miniapps/equipos-parejos/`: dominio puro, capa de navegador, interfaz React, estilos, textos ES/EN y pruebas.
* Entradas propias en archivos comunes: `src/miniapps/registry.ts`, icono en `public/brand/equipos-parejos/`, `scripts/publication/public-assets.json`, prueba de español neutro y la tabla de almacenamiento de la página de Privacidad (PRIV-01, punto 4).

## Exclusiones relevantes

Las de la ficha, producción, dependencias nuevas, cambios en otras miniapps o en la plataforma, y el merge, que es humano.

## Decisiones aprobadas aplicables

ADR-MMA-001/002/003/005/006/008/011/015/016/017/019/022/023/025, PROD-03, PRIV-01, H-005, H-007, H-008 y H-009. ADR-MMA-021 y ADR-MMA-029 son el precedente de la decisión nueva.

## Cuestiones pendientes

| # | Cuestión | Bloquea |
| --- | --- | --- |
| Q1 | Aprobación de la ficha, D-E1 a D-E5 y la decisión técnica. **Resuelta el 2026-12-27** («Las dos (Recommended)»). | — |
| Q2 | Aprobación visual del prototipo. **Resuelta el 2026-12-27** («Aprobar las dos»). | — |
| Q3 | Alta en el catálogo de `staging`. **Resuelta el 2026-12-27** con la misma respuesta. El merge sigue siendo humano y espera a Plan B. | — |

## Trabajo previsto

| Iteración | Trabajo | Salida |
| --- | --- | --- |
| **I1 · Prototipo** | Recorrido navegable con el ejemplo y un reparto real de dos equipos: lista, niveles, reparto animado y resultado. Módulo en `draft`, sin registrar. | Capturas en celular y computadora, claro y oscuro, y un video corto. **Parada: el propietario aprueba o pide cambios.** |
| **I2 · Completo** | Lista pegada, reparto exacto de 2 a 6 equipos, «Uno por equipo», «Otra combinación», texto, PNG, guardado y todos los errores en ES/EN. | EP-A01 a EP-A05 y EP-A07 en verde. |
| **I3 · Regresión y análisis** | Icono, registro y Privacidad; accesibilidad; pruebas adversariales; comparación con `staging` y corrección de hallazgos. | EP-A06 y EP-A08, `npm run verify` en verde y evidencia para aceptar. |

## Verificaciones y evidencia

`npm run verify` en la rama y en CI, capturas y video para la revisión, y comprobación de las rutas ES/EN en `staging` tras el merge humano. Datos siempre ficticios.

## Regresión y análisis final

* **Base:** `staging` en el commit desde el que se cree la rama, con `npm run verify` en verde.
* **Se conserva:** las seis miniapps, el catálogo y los presupuestos de carga. Solo cambian las entradas propias de esta miniapp.
* **Hallazgos:** cada uno con evidencia, corrección y repetición de la prueba afectada.

## Riesgos y recuperación

| Riesgo | Respuesta |
| --- | --- |
| El reparto exacto tarda demasiado con 30 personas y marcas. | Medirlo al empezar I2; si no cumple EP-A07, proponer otra regla antes de cambiar la ficha. |
| Las listas reales del chat traen formatos imprevistos. | Mostrar lo entendido antes de agregar y ampliar la tabla de casos con ejemplos del propietario. |
| Safari borra la lista guardada. | Límite declarado en la ficha. |

Para retirarla basta con quitar su registro; no hay datos remotos ni migraciones.

## Punto de parada

Tras I1, para la aprobación visual. Al terminar I3, para la aceptación.

## Progreso

| Iteración interna | Inicio | Fin | Condiciones de salida comprobadas / commits, PR y evidencia | Siguiente paso o bloqueo |
| --- | --- | --- | --- | --- |
| I1 · Prototipo | 2026-12-27 | 2026-12-27 | Módulo `src/miniapps/equipos-parejos/` en `draft`, sin registrar: no llega al catálogo ni a `dist`. Recorrido navegable en ES/EN con el ejemplo o con una lista propia: pegar o escribir nombres con lo entendido a la vista, niveles con cinco puntos, reparto animado, «Otra combinación» sin repetir, «Ver niveles» y «Copiar para el chat» sin niveles. **Adelantos sobre lo previsto:** el reparto exacto ya sirve de 2 a 6 equipos, porque el número de equipos cambia la pantalla que se aprueba. **Reparto:** cuenta cuántas personas de cada nivel van a cada equipo, así que es exacto y da la misma probabilidad a cada reparto igual de parejo. Coincide con una búsqueda exhaustiva independiente en 60 grupos de 4 a 10 personas, en diferencia y en número de repartos; el ejemplo da 16 contra 16 y 22 combinaciones. **Pruebas nuevas:** 16 unitarias y 4 de componentes. **Revisión** sobre una compilación local temporal con la miniapp publicada, que no se versiona: axe sin infracciones en los cuatro estados, ES/EN, claro y oscuro, 393 y 1440 px; sin desplazamiento lateral a 320 px; botones de 48 px; ninguna petición de red ni dato guardado. Reparto animado en 580 ms, solo con `transform`, y sin animación con movimiento reducido. **Verificación completa** (`npm run verify`, Node 24), por partes: tipos, estilo, hosting, 1.090 unitarias, 132 de componentes y 493 E2E (61 omitidas) pasan en `2070b86`. La integración falló ahí porque el control de límites lee la palabra «window» del dominio como estado del navegador; se cambió el nombre sin tocar el comportamiento. Con ese cambio pasan tipos, las 20 pruebas de la miniapp, integración, publicación y promoción; los E2E no se repitieron, porque la miniapp no está registrada. Promoción necesita `ASTRO_TELEMETRY_DISABLED=1`, como en CI. **Elemento añadido para la aprobación:** un nivel de burbuja que se centra cuando los equipos quedan parejos; es decorativo y la frase dice lo mismo. **No incluido, por ser de I2:** «Uno por equipo», renombrar equipos, imagen PNG, menú nativo, guardado y la medición de EP-A07 con CPU 4×. | Q2 y Q3 aprobadas el 2026-12-27. Sigue I2. |
| I2 · Completo | 2026-12-27 | 2026-12-27 | `d1f7313` y `d0ca528`. «Uno por equipo», nombres de equipo editables, imagen PNG con menú nativo si el dispositivo lo admite, lista guardada con caducidad de 90 días, «Borrar esta lista» y quitar a una persona con «Deshacer» durante 6 segundos, y los errores en ES/EN. **EP-A01:** el reparto coincide con la búsqueda exhaustiva independiente también con marcas y equipos de distinto tamaño. **EP-A02:** «Otra combinación» no repite y avisa cuando no queda ninguna. **EP-A03:** tabla de casos de listas pegadas, con lo entendido a la vista antes de agregar. **EP-A04:** ni el texto ni lo que se dibuja en la imagen llevan niveles, puntos o marcas. **EP-A05:** recuperación, caducidad, datos dañados, almacenamiento bloqueado o lleno; el ejemplo nunca se guarda. **EP-A07:** 114 ms como máximo con 29 y 30 personas en 5 y 6 equipos, de 0 a 6 marcas y CPU 4×, en 72 repartos; el límite es 200 ms. | Sigue I3. |
| I3 · Regresión y análisis | 2026-12-27 | 2026-12-27 | `bd1a168`, `404d45e`, `85d2f88`, `5491fe1` y `856048f`. **Integración:** icono, registro, catálogo, tabla de Privacidad en ES/EN, mapa de arquitectura y pruebas comunes. `publishedAt` es `2026-12-28`, la fecha prevista del merge; se ajusta si cambia. **EP-A06:** recorrido solo con teclado; axe, controles de 48 px y sin desplazamiento lateral a 320, 393 y 1440 px, en ES/EN, claro y oscuro; texto al 200 %; reparto en menos de 600 ms, solo con `transform`. **EP-A08:** ninguna petición de red en el recorrido; el código de las demás miniapps no cambia. **Hallazgos corregidos:** los puntos de nivel no cabían con texto al 200 %; los botones del número de equipos medían 44 × 46 px; «Ana, Beto y Carla» en una línea daba dos personas; las casillas `[ ]` y `[x]` quedaban en el nombre; al agrandar esos botones, «Armar equipos» bajó a otra línea a 393 px y volvió a su lugar. La prueba del catálogo que comprueba los iconos en movimiento esperaba verlos todos a la vez; con siete miniapps ya no caben en un celular, así que ahora baja hasta cada uno, sin dejar de comprobar ninguno. **Verificación completa** sobre `856048f` (`npm run verify`, Node 24, `ASTRO_TELEMETRY_DISABLED=1`): termina en verde con 1.119 unitarias, 140 de componentes y 517 E2E (61 omitidas por diseño), más integración, publicación y promoción. La primera pasada completa falló en esa prueba del catálogo; se corrigió y se repitió entera. **Revisión:** un solo contexto; no independiente. **Límites:** solo Chromium; sin Safari, Firefox ni celulares físicos. Con el ancho de 360 y 375 px en español, el número de equipos y «Armar equipos» van en dos líneas. CI no se ha ejecutado, porque no hay PR. | Aceptación del propietario. El merge es humano y espera a la publicación de Plan B; las rutas de `staging` se comprueban después. |

## Historial de estado

| Fecha | Estado | Actor | Evidencia o motivo |
| --- | --- | --- | --- |
| 2026-12-27 | `Borrador` | Claude Code | El propietario pide investigar las mejores miniapps y montar «un par más esta semana». Plan preparado para su decisión; esa petición no lo aprueba ni lo autoriza. |
| 2026-12-27 | `Aprobado` | Propietario | «Las dos (Recommended)», en respuesta a «¿Qué miniapps apruebas y me autorizas a construir?». La pregunta decía: «Autorizar aprueba su ficha y su plan con las decisiones que recomiendo. Trabajaré en una rama propia para cada una, me detendré en el prototipo para que lo revises y no fusionaré nada en staging.» Registrado por Claude Code. |
| 2026-12-27 | `Autorizado` | Propietario | La misma respuesta autoriza la ejecución. I2 e I3 esperan la aprobación visual de I1 (Q2). No incluye PR, merge, alta en el catálogo ni producción. |
| 2026-12-27 | `En curso` | Claude Code | Empieza y termina I1. I2 no empieza hasta que el propietario responda Q2. |
| 2026-12-27 | `En curso` | Propietario | «Aprobar las dos», en respuesta a «¿Apruebas el diseño de las dos, que las termine y que las prepare para el catálogo de staging?». Aprueba el prototipo de I1 (Q2), autoriza I2 e I3 y el alta en el catálogo en la rama (Q3). El mensaje advertía que antes de fusionar se vuelve a preguntar y que no será antes de publicar Plan B. Registrado por Claude Code. |
| 2026-12-27 | `Verificado` | Claude Code | I2 e I3 terminadas; EP-A01 a EP-A08 comprobados con la evidencia y los límites de la tabla de progreso. No equivale a aceptación ni autoriza PR o merge. |
| 2026-12-28 | `Verificado` | Propietario | «Abrir las dos PR», en respuesta a «¿Abro una PR de cada miniapp hacia `staging`, sin fusionarlas?». Autoriza solo abrir la PR. El merge sigue siendo humano y espera a la publicación de Plan B en producción. `staging` sigue en `b05d9f5`, así que la rama ya está sincronizada. Registrado por Claude Code. |
