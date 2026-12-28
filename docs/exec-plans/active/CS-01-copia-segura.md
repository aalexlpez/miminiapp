# CS-01 · Copia segura

## Control

* **Estado:** `Verificado`
* **ID del plan:** CS-01, por reservar al integrarse en `staging` según [H-009](../../harness-decisions.md#h-009--coordinación-de-varios-agentes-en-paralelo). El 2026-12-27 está libre en todas las ramas remotas.
* **Rama de trabajo estable:** `feature/cs01-copia-segura`, creada desde `staging` (`b05d9f5`) más los commits de documentación de `claude/charming-mendel-jpxgx9`.
* **Iteración actual:** I3 · Regresión y análisis, terminada. Faltan la prueba Q4 y la aceptación del propietario.
* **Responsable de aprobación, autorización y aceptación:** propietario de MiMiniApp.
* **Agente ejecutor:** Claude Code.
* **Creado / última actualización:** 2026-12-27.
* **Dependencias / bloqueos de inicio:** ninguno para I1. [Ficha v01](../../product-specs/copia-segura.md), D-S1 a D-S5 y ADR-MMA-034 están aprobadas. **No se fusiona nada en `staging` hasta que termine la publicación de Plan B en producción**; el trabajo en la rama no la afecta. No depende de EP-01, pero se propone hacerla después.

## Objetivo y resultado esperado

Entregar Copia segura / Safe Copy en ES/EN en `staging`, según su ficha: elegir la foto de una identificación, marcarla con «Solo para…», tapar lo que no hace falta y llevarse un JPG nuevo sin que la foto salga del dispositivo.

## Alcance

* Módulo nuevo en `src/miniapps/copia-segura/`: dominio puro (geometría de la marca y de las zonas), capa de Canvas, interfaz React, estilos, textos ES/EN y pruebas.
* Entradas propias en archivos comunes: `src/miniapps/registry.ts`, icono en `public/brand/copia-segura/`, `scripts/publication/public-assets.json`, prueba de español neutro y la página de Privacidad, si su lista de miniapps lo pide.

## Exclusiones relevantes

Las de la ficha, producción, dependencias nuevas, cambios en Minifoto, en otras miniapps o en la plataforma, y el merge, que es humano.

## Decisiones aprobadas aplicables

ADR-MMA-001/002/003/005/006/008/011/015/016/017/019/022/023/025, PROD-03, PRIV-01, H-005, H-007, H-008 y H-009. ADR-MMA-028 es el precedente de la decisión nueva.

## Cuestiones pendientes

| # | Cuestión | Bloquea |
| --- | --- | --- |
| Q1 | Aprobación de la ficha, D-S1 a D-S5 y la decisión técnica. **Resuelta el 2026-12-27** («Las dos (Recommended)»). | — |
| Q2 | Aprobación visual del prototipo: marca, intensidades y legibilidad. **Resuelta el 2026-12-27** («Aprobar las dos»). | — |
| Q3 | Alta en el catálogo de `staging`. **Resuelta el 2026-12-27** con la misma respuesta. El merge sigue siendo humano y espera a Plan B. | — |
| Q4 | Prueba con fotos reales en un Android y un iPhone, hecha por el propietario en su propio dispositivo. | Solo CS-A10 |

## Trabajo previsto

| Iteración | Trabajo | Salida |
| --- | --- | --- |
| **I1 · Prototipo** | La identificación ficticia con la marca en vivo, las tres intensidades y una zona tapada. Medición con una foto grande y CPU 4×. Módulo en `draft`, sin registrar. | Capturas en celular y computadora, claro y oscuro, un video corto y una copia de ejemplo. **Parada: el propietario aprueba o pide cambios.** |
| **I2 · Completo** | Frente y vuelta, girar, zonas con dedo, ratón y teclado, JPG final, guardar, compartir y todos los errores en ES/EN. | CS-A01, CS-A02 y CS-A04 a CS-A07 en verde. |
| **I3 · Regresión y análisis** | Icono, registro y Privacidad; accesibilidad; revisión de seguridad y privacidad; pruebas adversariales; comparación con `staging` y corrección de hallazgos. | CS-A03, CS-A08 y CS-A09, `npm run verify` en verde y evidencia para aceptar. |

## Verificaciones y evidencia

`npm run verify` en la rama y en CI, análisis de píxeles de las copias, capturas y video, y comprobación de las rutas ES/EN en `staging` tras el merge humano. **Solo documentos sintéticos**: ninguna identificación real en el repositorio, las capturas ni los videos.

## Regresión y análisis final

* **Base:** `staging` en el commit desde el que se cree la rama, con `npm run verify` en verde.
* **Se conserva:** todas las miniapps, el catálogo y los presupuestos de carga. Solo cambian las entradas propias de esta miniapp.
* **Hallazgos:** cada uno con evidencia, corrección y repetición de la prueba afectada.

## Riesgos y recuperación

| Riesgo | Respuesta |
| --- | --- |
| La marca se interpreta como una garantía. | El límite está siempre visible y se revisa en ES y EN antes de aceptar. |
| La marca tapa datos que hacen falta. | Tres intensidades, vista previa en vivo y recordatorio antes de guardar. |
| Dos fotos grandes agotan la memoria del celular. | Tope de píxeles de trabajo, liberar cada Canvas y medir en I1. |
| Una herramienta de IA borra la marca. | No se promete lo contrario; la ondulación y la posición cambian en cada copia. |

Para retirarla basta con quitar su registro; no guarda datos.

## Punto de parada

Tras I1, para la aprobación visual. Al terminar I3, para la aceptación.

## Progreso

| Iteración interna | Inicio | Fin | Condiciones de salida comprobadas / commits, PR y evidencia | Siguiente paso o bloqueo |
| --- | --- | --- | --- | --- |
| I1 · Prototipo | 2026-12-27 | 2026-12-27 | Módulo `src/miniapps/copia-segura/` en `draft`, sin registrar: no llega al catálogo ni a `dist`. Recorrido navegable en ES/EN con la identificación ficticia dibujada en Canvas: marca en vivo al escribir, destinatario, fecha, tres intensidades, rectángulos que se mueven y ajustan, y un JPG nuevo sin Exif con otra marca en cada copia. El límite «Dificulta que la usen para otra cosa; no lo impide.» queda siempre junto a la vista previa. **Pruebas nuevas:** 7 unitarias y 3 de componentes. La prueba de cobertura encontró huecos de más de una quinta parte del ancho en fotos verticales; el tamaño de la letra sigue ahora el ancho y no quedan, en cuatro proporciones, tres intensidades y 25 semillas. Esto mide la posición de las letras; el análisis de píxeles de CS-A01 y CS-A02 es de I2. **Medición** en Chromium de este entorno, con una foto de 4896 × 3264 y CPU 4×: abrirla, 2,8 s; escribir, 40 ms de mediana y 56 ms en el percentil 90; la primera vez que aparece la marca, 160 ms, por encima de los 100 ms de CS-A09 y pendiente de resolver; guardar, 1,4 s. Al principio escribir tardaba 144 ms de mediana: las letras giran ahora en pasos de 2° y en píxeles enteros para que el navegador reutilice sus formas. **Revisión** sobre una compilación local temporal con la miniapp publicada, que no se versiona: axe sin infracciones, ES/EN, claro y oscuro, a 320, 393 y 1440 px; sin desplazamiento lateral; ninguna petición de red ni dato guardado. **Adelantos sobre lo previsto:** elegir una foto propia, varios rectángulos, flechas del teclado y guardar, porque forman parte de la pantalla que se aprueba. **No incluido, por ser de I2:** vuelta del documento, girar, menú nativo y el detalle de cada error. **Verificación completa** (`npm run verify`, Node 24) en `aeb06a1`: tipos, estilo, hosting, 1.081 unitarias, 131 de componentes, 493 E2E (61 omitidas), integración y publicación pasan; promoción falló solo por la telemetría de Astro, que esta red no permite, y se repite en I3 con `ASTRO_TELEMETRY_DISABLED=1`, como en CI. | Q2 y Q3 aprobadas el 2026-12-27. Sigue I2. |
| I2 · Completo | 2026-12-27 | 2026-12-27 | `2f8c6ca`. **Frente y vuelta:** «Agregar la vuelta», una pestaña por cara, «Girar» (las zonas giran con la foto) y «Quitar la vuelta». Las dos caras salen en un solo JPG, el frente arriba, y cada una lleva su propia marca. **Zonas:** además del botón «Tapar un dato», un trazo con el dedo o el mouse sobre el dato lo tapa; con el dedo, arriba o abajo sigue desplazando la página. Las flechas mueven y ajustan, Suprimir quita, y el límite es de 20 entre las dos caras. **Salidas:** «Guardar copia» y, si el dispositivo admite archivos, «Compartir»; cerrar el menú no cambia nada y, si no se abre, la copia se guarda y se dice. **Errores:** PDF, HEIC sin soporte, archivo dañado o de otro tipo y más de 50 MB, cada uno con su respuesta; el tipo se reconoce por los primeros bytes. Una foto que todavía se abre se descarta si la persona sale. **Memoria:** la foto se abre con hasta 16 megapíxeles y se conserva al tamaño de la copia (2000 px), así que dos caras ocupan como máximo 32 MB. **CS-A02:** al reducir una foto, los píxeles del borde de una zona mezclan los de adentro; el rectángulo se pinta 3 px más grande para taparlos también. **CS-A09**, con una foto de 4896 × 3264 y CPU 4×, sin otra carga en el equipo: escribir, 40 ms de mediana, 56 ms en el percentil 90 y 88 ms como máximo en 5 recorridos; la primera marca bajó de 160 ms a entre 56 y 88 ms en 18 mediciones, porque sus letras se dibujan una vez, sin verse, después de abrir la foto. Con otras tareas pesadas a la vez subió hasta 136 ms. Guardar pasó de 1,4 s a 0,6 s; abrir, unos 2,7 s. **Pruebas:** 10 unitarias y 9 de componentes en la miniapp. | Sigue I3. |
| I3 · Regresión y análisis | 2026-12-27 | 2026-12-27 | `dbaf86f`, `243f85c`, `56bad8f`, `4049692` y `84a68a2`. **Integración:** icono, registro, catálogo, una frase nueva sobre Copia segura en la página de Privacidad en ES/EN, mapa de arquitectura y pruebas comunes. `publishedAt` es `2026-12-28`, la fecha prevista del merge; se ajusta si cambia. **Sobre los JPG descargados, en E2E:** ningún cuadro de una quinta parte del ancho queda sin marca, en las tres intensidades y sobre fondos claros, oscuros y mezclados (CS-A01); dos fotos que solo difieren bajo la zona dan copias idénticas byte a byte con la misma semilla (CS-A02); dos copias seguidas son distintas (CS-A04); sin Exif, derechas y con un nombre que no revela el uso (CS-A05). **CS-A06:** ninguna petición de red ni dato guardado. **CS-A07:** cada archivo no admitido tiene su respuesta en ES/EN. **CS-A08:** zonas con teclado, axe, 48 px, 320 px y texto al 200 %, claro y oscuro. **CS-A09:** cumple, con las mediciones de I2. **CS-A03:** el propietario aprobó la lectura con el ejemplo; falta con un documento propio, junto con Q4. **Pruebas adversariales:** textos largos, emojis, árabe y HTML, fotos muy alargadas y girar mientras se guarda, sin errores ni desplazamiento lateral. **Hallazgos corregidos:** al desplazar la página con el dedo se creaba una zona; con texto al 200 % a 320 px, el título se salía 12 px, y ahora cabe; un comentario del dominio contenía una palabra reservada por el control de límites. La prueba de los iconos del catálogo baja hasta cada uno, porque siete miniapps ya no caben en un celular. **Verificación completa** (`npm run verify`, Node 24, `ASTRO_TELEMETRY_DISABLED=1`), por partes: 520 E2E pasan (62 omitidas por diseño) en `4049692`, donde la integración falló por ese comentario. En `84a68a2`, que solo lo cambia, pasan tipos, estilo, hosting, 1.086 unitarias, 137 de componentes, integración, publicación y promoción. Los E2E no se repitieron: la compilación de los dos commits es idéntica byte a byte. **Junto con EP-01**, en una fusión de prueba local que no se publica: pasan 1.131 unitarias, 149 de componentes, 544 E2E (62 omitidas), integración, publicación y promoción. La segunda rama en fusionarse tendrá cuatro conflictos de lista, que se resuelven conservando las dos entradas: `src/miniapps/registry.ts`, `tests/e2e/catalogue.spec.ts`, `tests/unit/miniapp-registry.test.ts` y `tests/unit/publication-selector.test.ts`. **Revisión:** un solo contexto; no independiente. **Límites:** solo Chromium; sin Safari, Firefox ni celulares físicos. La marca escribe las letras árabes sin unir. CI no se ha ejecutado, porque no hay PR. | Q4 y aceptación del propietario. El merge es humano y espera a la publicación de Plan B; las rutas de `staging` se comprueban después. |

## Historial de estado

| Fecha | Estado | Actor | Evidencia o motivo |
| --- | --- | --- | --- |
| 2026-12-27 | `Borrador` | Claude Code | El propietario pide investigar las mejores miniapps y montar «un par más esta semana». Plan preparado para su decisión; esa petición no lo aprueba ni lo autoriza. |
| 2026-12-27 | `Aprobado` | Propietario | «Las dos (Recommended)», en respuesta a «¿Qué miniapps apruebas y me autorizas a construir?». La pregunta decía: «Autorizar aprueba su ficha y su plan con las decisiones que recomiendo. Trabajaré en una rama propia para cada una, me detendré en el prototipo para que lo revises y no fusionaré nada en staging.» Registrado por Claude Code. |
| 2026-12-27 | `Autorizado` | Propietario | La misma respuesta autoriza la ejecución. I2 e I3 esperan la aprobación visual de I1 (Q2). No incluye PR, merge, alta en el catálogo ni producción. |
| 2026-12-27 | `En curso` | Claude Code | Empieza y termina I1. I2 no empieza hasta que el propietario responda Q2. |
| 2026-12-27 | `En curso` | Propietario | «Aprobar las dos», en respuesta a «¿Apruebas el diseño de las dos, que las termine y que las prepare para el catálogo de staging?». Aprueba el prototipo de I1 (Q2), autoriza I2 e I3 y el alta en el catálogo en la rama (Q3). El mensaje advertía que antes de fusionar se vuelve a preguntar y que no será antes de publicar Plan B. Registrado por Claude Code. |
| 2026-12-27 | `Verificado` | Claude Code | I2 e I3 terminadas; CS-A01, CS-A02 y CS-A04 a CS-A09 comprobados con la evidencia y los límites de la tabla de progreso. CS-A03 con un documento propio y CS-A10 quedan declarados como prueba del propietario (Q4). No equivale a aceptación ni autoriza PR o merge. |
| 2026-12-28 | `Verificado` | Propietario | «Abrir las dos PR», en respuesta a «¿Abro una PR de cada miniapp hacia `staging`, sin fusionarlas?». Autoriza solo abrir la PR. El merge sigue siendo humano y espera a la publicación de Plan B en producción. `staging` sigue en `b05d9f5`, así que la rama ya está sincronizada. Registrado por Claude Code. |
