# SP-02 · Sopesa guiada

## Control

* **Estado:** `Aceptado`
* **ID del plan:** SP-02.
* **Rama de trabajo estable:** `feature/sp02-sopesa-guiada`, creada desde `staging` en `8daa3dd` (merge de SP-01).
* **Iteración actual:** ninguna; plan cerrado.
* **Responsable de aprobación, autorización y aceptación:** propietario de MiMiniApp.
* **Agente ejecutor:** Claude Code; único para este plan, su rama y la miniapp `sopesa`, según H-009.
* **Creado / última actualización:** 2026-12-03 / 2026-12-03.
* **Dependencias / bloqueos de inicio:** ninguno. El propietario acepta SP-01 como base funcional el 2026-12-03; su cierre se registra en la [PR #51](https://github.com/aalexlpez/miminiapp/pull/51), fusionada en `staging` el 2026-12-03.
* **Autorización vigente:** el 2026-12-03 el propietario responde «apruebo y autorizo»: aprueba la experiencia v02, la ficha v03, D-G1–D-G5 y este plan, y autoriza I1–I4, con parada para su aprobación visual tras I1. Producción no está autorizada.

## Objetivo y resultado esperado

Sopesa pasa de una pantalla única que se alarga a un recorrido guiado por pasos, pulido y profesional, según la [experiencia v02](../../product-specs/sopesa-experiencia.md) y la [ficha v03](../../product-specs/sopesa.md):

* cuatro pasos que caben en la pantalla del celular;
* la clasificación «Hasta ahora» viva arriba;
* una revelación del resultado como momento principal;
* panel «¿Y si…?» con fondo desenfocado;
* controles compactos y movimiento con significado.

El propietario aprueba la dirección visual sobre un prototipo antes de que se complete el resto.

## Alcance

* Nueva interfaz de `src/miniapps/sopesa/` (App, estilos, textos ES/EN) para G1–G8.
* Dominio: clasificación «Hasta ahora» (D-G1) y derivación del paso inicial (D-G4). Las fórmulas, el redondeo, la firmeza, el resumen y la sesión de v02 no cambian.
* Pruebas de dominio, componentes y E2E nuevas o actualizadas; capturas y videos cortos para la revisión del propietario.

## Exclusiones relevantes

* Producción.
* El título propio de la página: requiere metadatos por miniapp en la plataforma (D-G5).
* Cambios en la plataforma, el catálogo, otras miniapps, tokens o fuentes.
* Dependencias nuevas: el movimiento se hace con CSS y la Web Animations API.
* Todo lo excluido en la ficha.

## Decisiones aprobadas aplicables

* ADR-MMA-017/019/022/023/025: identidad, apariencia, calidad, marco `focused` e icono.
* ADR-MMA-027: sesión, `?ejemplo=` y compartir; sin cambios de clave ni esquema.
* FRONTEND FE-Q04/FE-Q05/FE-M06 y H-008, para las skills Impeccable y Web Design Guidelines.
* Experiencia v02 con D-G1–D-G5 y ficha v03, aprobadas el 2026-12-03.

## Cuestiones pendientes

* Ninguna antes de I1. La aprobación visual del prototipo es la parada de I1.

## Método de diseño

* **Impeccable 4.9.2** con la adaptación local de H-008, en modo Operate.
  - Ya se usaron *shape*, con una ronda de preguntas y tres decisiones del propietario el 2026-12-03, y *animate*, para el contrato de movimiento.
  - En la ejecución: *craft-floor* antes de cada edición de interfaz, el detector del motor fijado sobre lo cambiado, y *polish* y *audit* en la revisión.
  - El contrato de dirección vive en la experiencia v02 (§6–§9) y no en un brief de Impeccable, porque la adaptación local no autoriza crear PRODUCT.md, DESIGN.md ni briefs.
* **Revisión de un solo contexto, no independiente.** La adaptación no autoriza los subagentes de revisión de Impeccable; si el propietario quiere una revisión independiente, se pide aparte.
* **Web Design Guidelines** revisa la implementación con el snapshot local de reglas.

## Cadencia

Cada iteración termina con su verificación local y un commit `tipo(SP-02/Ix): descripción en inglés`.

1. **I1 se detiene en un punto de revisión humana:** se envían al propietario capturas y videos del prototipo y se espera su aprobación visual.
2. Con esa aprobación, I2 a I4 avanzan seguidas.
3. Al final de I4 se abre una sola PR hacia `staging` con capturas para la revisión del propietario.

## Trabajo previsto

### I1 · Prototipo navegable de la dirección

* **Entrada.** Plan autorizado y SP-01 aceptado. Base `8daa3dd` con `npm run verify` en verde.
* **Trabajo.**
  - Recorrido de cuatro pasos sobre el módulo real, con los datos y el dominio existentes: barra de pasos, «Siguiente» y «Atrás», Opciones, Importancia, Califica (un criterio por pantalla con avance automático) y Resultado con revelación.
  - Clasificación «Hasta ahora» y panel de resultado en la computadora.
  - Movimiento principal: paso, criterio, entrada y salida, y revelación.
  - Densidad compacta en claro y oscuro.
  - Detector de Impeccable sobre lo cambiado.
* **Salida.**
  - Capturas a 393 × 851 y 1440 × 900 de cada paso, en claro y oscuro (ES, y EN en uno), y un video corto de cada transición principal, en normal y reducido.
  - Las pruebas existentes de dominio y resumen siguen pasando; las de interfaz pueden quedar pendientes hasta I2.
  - **Parada:** el propietario aprueba la dirección o pide cambios, que se hacen en I1.

### I2 · Recorrido completo y estados

* **Entrada.** Prototipo aprobado.
* **Trabajo.**
  - Todos los estados de la ficha dentro del recorrido: límites y errores, borrado y deshacer, sugerencias, empate y desempate, firmeza, panel «¿Y si…?» con desenfoque (D-G2), corazonada, copiar y compartir, «Empezar otra vez», sesión y apertura (G4), `?ejemplo=` y movimiento reducido.
  - Teclado completo, foco y anuncio de paso.
  - Dominio para «Hasta ahora» y el paso inicial, con pruebas de tabla.
* **Salida.** Componentes y E2E ES/EN de SP-03 a SP-06 y SP-09, que sustituyen las pruebas de la pantalla única. Geometría a 393 × 851 con 5 × 8 y sin desplazamiento horizontal desde 320 px.

### I3 · Movimiento y acabado

* **Entrada.** I2 completada.
* **Trabajo.**
  - Contrato de movimiento completo (G7), interrupción y variante reducida.
  - Desenfoque acotado con alternativa.
  - Pase de Impeccable *polish* y *audit* y revisión con Web Design Guidelines.
  - Capturas de movimiento con el verbo del motor o Playwright, en normal y reducido.
* **Salida.** SP-10 con evidencia: duraciones, ausencia de saltos de diseño, perfil con CPU 4× y hallazgos corregidos o declarados.

### I4 · Regresión y análisis final

* **Entrada.** I1–I3 completadas, candidato identificado por SHA y rama sincronizada desde `staging`.
* **Trabajo.**
  - Contrastar con SP-01 a SP-10 y con la experiencia v02.
  - Revisar el diff completo, Plan B, Receta a medida, el catálogo, la página 404 y la carga aislada.
  - Medir respuesta, cálculo y peso frente a la base.
  - Axe en ES y EN, ambos temas y movimiento reducido.
  - Revisar los textos contra la norma de idioma.
  - `npm run verify` final y PR a `staging`.
* **Salida.** Criterios trazados a evidencia, hallazgos, límites y capturas mínimas en `docs/review/sp02-i4/`. Tras el merge humano, confirmar el despliegue y pasar a `Verificado`.

## Entorno y herramientas

* Node 24 de `/opt/node24/bin` y Chromium de Playwright, con datos sintéticos.
* Motor de Impeccable 0.1.25 fijado y verificado por SHA-256 en `.local/skills/impeccable`, con el lanzador local.
* `npm run test:unit`, `npm run test:components`, `npm run test:e2e` y `npm run verify` en I2–I4.
* Los dispositivos físicos (Safari en iPhone, Chrome en Android) y los lectores de pantalla requieren al propietario; si no se hacen, quedan declarados como pendientes.

## Criterios de aceptación

Los de la ficha v03: SP-01 a SP-08 conservados con los ajustes v03, y SP-09 y SP-10 nuevos.

## Evidencia de I4

Candidato `0343c63` y siguientes en `feature/sp02-sopesa-guiada`, sincronizada con `staging` (`13dc866`). Capturas mínimas en [`docs/review/sp02-i4/`](../../review/sp02-i4/manifest.json).

| Criterio | Evidencia |
| --- | --- |
| SP-01 | Pruebas de dominio sin cambios de resultado: 29 de `domain.test.ts`, incluida una comparación de firmeza y desempate contra el recálculo completo en 400 decisiones aleatorias, que detecta una mutación deliberada (6 fallos). |
| SP-02 | Sin cambios de textos ni de reglas en I2–I4; resumen y cifras cubiertos por `summary.test.ts` y el E2E del portapapeles. |
| SP-03 | Componentes: nombres repetidos, vacíos y de más de 40 caracteres; límites de 5 opciones y 8 criterios; borrado con deshacer y foco devuelto. E2E ES/EN con teclado: lo mismo, «Faltan {n}», pasos bloqueados y avance automático del foco. |
| SP-04 | E2E ES/EN: `?ejemplo=` desconocido ignorado y retirado, sustitución deshacible; dominio en tabla: el ejemplo abre en Resultado y cada arranque en Importancia, en ES y EN. |
| SP-05 | E2E: texto exacto en el portapapeles (EN); ES/EN: menú nativo simulado, cancelación sin error y copia manual con el mismo texto. |
| SP-06 | E2E ES/EN: estado ilegible y almacenamiento bloqueado; «Empezar otra vez» con deshacer que restaura la clave; recarga y cambio de idioma; sin red ni datos en URL o título; sin conexión tras cargar. |
| SP-07 | Sin desplazamiento horizontal a 320 px, 393 px (también durante el movimiento) y 1440 px, ni con texto al 200 %. axe sin infracciones en los cuatro pasos y la hoja, ES/EN, claro y oscuro, con movimiento reducido. Foco visible y nunca bajo las barras fijas. Dianas de 48 px medidas con el punto que alcanza el dedo. Cálculo 5 × 8 con CPU 4×: mediana 0,1–0,2 ms, p95 ≤ 1,4 ms (antes de I3: 1,1 y 2,0 ms). Del clic al siguiente fotograma con CPU 4×: 33–55 ms al cambiar de criterio. |
| SP-08 | `npm run verify` completo (Plan B, Receta a medida, catálogo, 404, carga aislada y CI de staging tras el merge). |
| SP-09 | Dominio en tabla del paso inicial; componentes y E2E ES/EN con toque y teclado; altura natural a 393 × 851 con 5 × 8: Opciones 544 px, Importancia 738 px, Califica 578 px (≤ 851); panel lateral a 1440 × 900 en capturas. |
| SP-10 | E2E del contrato: paso 280/160 ms, criterio 240/160 ms sin reinicio, salida de fila 120 ms y reacomodo 200 ms, revelación con barras de 480 ms y escalonado que termina antes de 800 ms, solo `transform` y `opacity`. Medido además: añadir 160 ms, toque 120 ms, hoja 280/180 ms con velo de 200/180 ms; sin saltos de diseño ajenos a la acción (CLS 0); fotograma peor con CPU 4× ≤ 67 ms y casi siempre ≤ 33 ms, también con el desenfoque. Vídeos normal y reducido. |

**Peso frente a la base** (`13dc866`): el módulo de Sopesa pasa de 30 955 a 31 908 bytes (9 855 → 10 135 gzip); la hoja de estilo de la miniapp, de 26 426 a 27 847 bytes de fuente. El resto de módulos no cambia.

**Límites declarados.**

* Los campos de texto conservan 44 px de diana, el tamaño visible que fija la ficha; un campo no admite el anillo invisible. Cumple WCAG 2.5.8 (24 px).
* Los bloques de importancia (32 px), los puntos de calificación (40 px) y los puntos de criterio (20 px) son segmentos contiguos de un mismo grupo con 48 px de alto. Los puntos de criterio tienen como alternativa equivalente las flechas con nombre.
* El tiempo que mide el navegador para un toque sintético en un cambio de paso con CPU 4× oscila entre 64 y 128 ms. Incluye el despacho del toque emulado: medido en la página, del clic al fotograma, son 33–55 ms. La respuesta de pulsación (`:active`) se pinta antes.
* No se han probado dispositivos físicos ni lectores de pantalla (requieren al propietario).
* El logotipo de la plataforma se monta al entrar en vista también con movimiento reducido, conforme a ADR-MMA-018; no forma parte de SP-02.

## Riesgos y recuperación

* **Que no se sienta mejor.** El punto de parada de I1 existe para eso: la dirección se aprueba sobre algo visible antes de invertir en estados y pruebas.
* **Rendimiento del desenfoque en celulares modestos.** Se acota a dos superficies, se mide con CPU 4× y tiene alternativa opaca; si no cumple, se retira sin tocar el resto.
* **Pasos que no caben con 8 criterios y nombres largos.** La lista de Importancia usa una fila por criterio. Si no cabe, se reduce la densidad o se agrupa, nunca se recurre al desplazamiento horizontal ni se ocultan controles.
* **Rollback.** SP-01 sigue en staging y en el historial; volver a él es revertir el merge de SP-02. Producción no cambia.

## Punto de parada

Dos paradas:

1. Tras I1, la aprobación visual del propietario.
2. Tras I4, la PR con la evidencia. El propietario decide el merge, revisa staging y acepta el resultado.

## Progreso

| Iteración | Inicio | Fin | Evidencia y commit | Siguiente condición |
| --- | --- | --- | --- | --- |
| I1 · Prototipo | 2026-12-03 | 2026-12-03 | `7a719c2`. Recorrido de cuatro pasos con `domain/flow.ts`, «Hasta ahora», panel lateral, hoja «¿Y si…?» con velo desenfocado y revelación. Lint y `astro check` sin errores; 672 pruebas unitarias en verde; detector de Impeccable sin hallazgos. Las 15 pruebas de componente de la pantalla única de SP-01 fallan, como prevé I1, y se sustituyen en I2. Capturas en 393 × 851 y 1440 × 900 (claro y oscuro en ES, claro en EN) y vídeos en movimiento normal y reducido, enviados al propietario. Hallazgo: la plataforma usa `data-motion` para pausar su arte animado; la miniapp usa `data-move`. Publicado en staging ([PR #52](https://github.com/aalexlpez/miminiapp/pull/52)) y aprobado por el propietario el 2026-12-03 («si, aprobado»). | I2. |
| I2 · Recorrido completo | 2026-12-03 | 2026-12-03 | `359386f`. Inventario de la ficha frente a la interfaz: los estados ya existían salvo el foco al borrar y deshacer, que caía en la página; ahora pasa a la fila vecina o al campo de añadir, y «Deshacer» lo devuelve al elemento restaurado. Pruebas de tabla de `domain/flow.ts` (paso inicial según datos, ejemplo y arranques ES/EN). Componentes: límites de 40 caracteres y 8 criterios, foco tras borrar y deshacer. E2E ES/EN: nombres, límites, pasos bloqueados, «Faltan {n}», «Atrás» sin perder datos y anuncio de paso con teclado; almacenamiento ilegible y bloqueado; «Empezar otra vez» con deshacer; `?ejemplo=` desconocido y con sustitución deshacible; recorrido por toque en el celular; compartir con menú nativo simulado, cancelación y copia manual; geometría a 393 × 851 con 5 × 8 (Opciones 544 px, Importancia 738 px, Califica 578 px). `npm run verify` en verde: 697 unitarias, 68 de componentes y 276 E2E (4 omitidas por proyecto). | I3. |
| I3 · Movimiento y acabado | 2026-12-03 | 2026-12-03 | `0343c63`. Medido en Chromium con CPU 4× (detalle en [Evidencia de I4](#evidencia-de-i4)). Corregido: el reacomodo FLIP de 200 ms nunca se ejecutaba (React recreaba la referencia de cada fila y se perdía su posición; ahora una referencia estable por clave y posiciones anotadas en cada render, también para la clasificación); el deslizamiento de criterio se reiniciaba como entrada de paso a los 180 ms; dos transiciones de tamaño (letra y ancho de punto) pasan a instantáneas; «De dónde sale» limita el escalonado para acabar antes de 800 ms con 8 criterios; el panel que viaja 24 px desbordaba 4 px a 393 px y ahora se recorta dentro del margen; los controles compactos tienen dianas de 48 px con anillo invisible; el foco ya no queda bajo las barras fijas; firmeza y desempate suman un término en vez de recalcular la tabla. Detector de Impeccable sin hallazgos; auditoría y Web Design Guidelines aplicadas con comprobaciones medibles. Vídeos de movimiento normal y reducido enviados al propietario. | I4. |
| I4 · Regresión | 2026-12-03 | 2026-12-03 | `32cc884`. Criterios trazados en [Evidencia de I4](#evidencia-de-i4) y capturas en `docs/review/sp02-i4/`. `npm run verify` en verde: lint, `astro check`, 698 unitarias, 68 de componentes y 285 E2E (11 omitidas por proyecto). [PR #56](https://github.com/aalexlpez/miminiapp/pull/56) fusionada en `staging` (`c43ec45`); el flujo «Staging» (ejecución 47153279422) pasa `npm run verify`, publica y pasa las pruebas remotas. | Aceptación del propietario. |

## Historial de estado

| Fecha | Estado | Actor | Evidencia o motivo |
| --- | --- | --- | --- |
| 2026-12-03 | `Borrador` | Propietario / Claude Code | El propietario revisa SP-01 en staging y pide más acabado, un recorrido tipo wizard sin scroll que crece y controles menos grandes. Aprueba preparar la experiencia v02, la ficha v03 y este plan con un prototipo primero («Aprobado, vamos a ello»), y elige en una ronda de *shape* la estructura por pasos con resultado vivo, la revelación al final y el panel en la computadora. |
| 2026-12-03 | `Aprobado` → `Autorizado` | Propietario | «apruebo y autorizo»: aprueba la experiencia v02, la ficha v03, D-G1–D-G5 y este plan, autoriza I1–I4 y acepta SP-01 como base funcional. |
| 2026-12-03 | `En curso` | Claude Code | Empieza I1 sobre la base `8daa3dd`. |
| 2026-12-03 | `En curso` | Claude Code | Prototipo de I1 entregado (`7a719c2`); espera la aprobación visual del propietario. |
| 2026-12-03 | `En curso` | Propietario / Claude Code | Tras ver capturas y vídeos, el propietario pide publicar el prototipo en staging para revisarlo él mismo («haz push a staging para verificarlo yo mismo en la web»). Como staging solo publica commits de una PR fusionada con `npm run verify` en verde, se adelanta de I2 la sustitución de las pruebas de la pantalla única (componente y E2E) y se añaden pruebas de `domain/flow.ts`. La PR del prototipo a `staging` se fusiona por indicación expresa del propietario. La parada de aprobación visual sigue vigente: I2 no empieza hasta que el propietario apruebe la dirección. Producción no está autorizada. |
| 2026-12-03 | `En curso` | Claude Code | [PR #52](https://github.com/aalexlpez/miminiapp/pull/52) fusionada en `staging` (`55829d2`) por indicación del propietario. El flujo «Staging» (ejecución 47099138938) pasa `npm run verify`, publica el Worker de staging y pasa las pruebas remotas. Espera la aprobación visual del propietario. |
| 2026-12-03 | `En curso` | Propietario / Claude Code | A «¿Apruebas el diseño de su primera iteración, el que ya está en staging, para empezar la segunda?» el propietario responde «si, aprobado». Termina la parada de I1 y empieza I2 desde `staging` (rama sincronizada). |
| 2026-12-03 | `En curso` | Propietario / Claude Code | A «y ahora que sigue?» el propietario responde «Vale, avanza todas las iteraciones y al final subimos a staging, no hace falta subir una a una»: I2–I4 avanzan seguidas sin publicar cada iteración, y al final de I4 se abre la PR a `staging` y se fusiona con `npm run verify` en verde. Producción no está autorizada. I2 se cierra (`359386f`) y empieza I3. |
| 2026-12-03 | `En curso` | Claude Code | I3 cerrada (`0343c63`) con el contrato de movimiento medido y los hallazgos corregidos o declarados. Empieza I4: evidencia y capturas en `docs/review/sp02-i4/`. |
| 2026-12-03 | `En curso` → `Verificado` | Claude Code | Con el check `quality` en verde, la [PR #56](https://github.com/aalexlpez/miminiapp/pull/56) se fusiona en `staging` (`c43ec45`) por la indicación del propietario de subir al final de I4. El flujo «Staging» (ejecución 47153279422) pasa `prepare` y `remote-test`. Espera la aceptación del propietario; producción no está autorizada. |
| 2026-12-03 | `Verificado` → `Aceptado` | Propietario / Claude Code | A «¿Aceptas SP-02 (Sopesa guiada) tal como está en staging? Si me dices que sí, cierro el plan.» el propietario responde «Acepto». El plan pasa a `completed/` y se actualizan sus enlaces. Producción no está autorizada. |
