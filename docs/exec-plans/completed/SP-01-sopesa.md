# SP-01 · Sopesa

## Control

* **Estado:** `Aceptado`
* **ID del plan:** SP-01.
* **Rama de trabajo estable:** `feature/sp01-sopesa`, creada desde `staging` en `fbe460f`.
* **Iteración actual:** ninguna; plan cerrado. La interfaz sigue en [SP-02](../active/SP-02-sopesa-guiada.md).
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
* **Salida.** Pruebas de componentes y E2E ES/EN del recorrido con toque y teclado, límites y errores, vista previa y deshacer. Sin desplazamiento horizontal desde 320 px y 5 × 8 a lo ancho de 1440 px. Cubre la interfaz de SP-02, SP-03 y SP-07.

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
| I1 · Dominio | 2026-12-02 | 2026-12-02 | `b66da39`: modelo, textos y resumen; 28 pruebas de dominio y 15 de resumen. | Completada. |
| I2 · Interfaz | 2026-12-02 | 2026-12-02 | `c2f2a64`: interfaz ES/EN; `7c06da2`: corrección del aviso del catálogo al desplazar (ver hallazgos). | Completada. |
| I3 · Salidas, sesión, catálogo | 2026-12-02 | 2026-12-02 | `9c990f7`: resumen, compartir, sesión, `?ejemplo=`, icono, registro y catálogo. | Completada. |
| I4 · Regresión | 2026-12-02 | 2026-12-03 | `5185782`; [evidencia](#evidencia-de-i4). PR [#50](https://github.com/aalexlpez/miminiapp/pull/50) fusionada en `8daa3dd`; [staging 47074041331](https://github.com/aalexlpez/miminiapp/actions/runs/47074041331) en verde. | Aceptación del propietario. |

## Evidencia de I4

Resultados locales con Node 24.22.2, npm 11.19.1 y Chromium 156 de Playwright sobre el candidato de esta rama (base `fbe460f`; `staging` no se ha movido). La evidencia consultable es el run de CI de la PR.

**Verificación.** `npm run verify` pasa: formato, lint, `astro check` sin errores ni avisos, 672 pruebas unitarias y 64 de componentes, 234 E2E en escritorio y celular (2 omitidas por diseño), integración modular, selección de publicación y promoción. Las pruebas propias de Sopesa son 43 de dominio y resumen, 22 de componentes y 10 E2E por proyecto (una omitida en cada uno por diseño: portapapeles solo en escritorio, clasificación compacta solo en el celular).

**Trazabilidad.**

| Criterio | Evidencia |
| --- | --- |
| SP-01 | `domain.test.ts`: ejemplo 58/56 con ±12, empates de dos y tres, decimales que coinciden al redondear y 5 × 8, con expectativas calculadas aparte. |
| SP-02 | `domain.test.ts`: ajustado, claro y firme, sugerencia «Barrio un poco más» que da 58/57, empate con y sin desempate. E2E: vista previa, aplicar y deshacer. |
| SP-03 | Componentes: límites, nombres vacíos o repetidos con mayúsculas y acentos, borrado con deshacer, «Faltan {n}». E2E EN: 12 celdas calificadas solo con teclado y foco que avanza. |
| SP-04 | E2E: dilemas, ejemplo completo y `?ejemplo=mudanza` con el parámetro retirado de la URL. Componentes: sustitución con deshacer y valores desconocidos ignorados. |
| SP-05 | `summary.test.ts`: texto exacto ES/EN, empate y «nada en contra». E2E: portapapeles real. Componentes: alternativa manual y menú nativo simulado, cancelación sin error. |
| SP-06 | E2E: recarga, cambio de idioma, «Empezar otra vez» que borra la sesión, cero peticiones de red, título sin datos y uso sin conexión. Componentes: almacenamiento bloqueado y corrupto. |
| SP-07 | E2E: sin desplazamiento horizontal a 320 px ni con 5 × 8 a 1440 px, axe sin infracciones en el ejemplo (ES, E2E) y, con un script local, en arranque, resultado y vista previa (EN, claro y oscuro, 393 y 1440 px), movimiento reducido. Rendimiento abajo. [Capturas](../../review/sp01-i4/manifest.json) a 320/393/1440 px en claro y oscuro. |
| SP-08 | `miniapp-registry` y `publication-selector` con Sopesa; aislamiento: solo `/{es,en}/apps/sopesa/` cargan su chunk; Plan B, Receta a medida, catálogo y 404 pasan sus E2E. CI y staging quedan para tras el merge. |

**Rendimiento** (CPU ralentizada 4× en Chromium, escritorio). Cálculo completo 5 × 8 con firmeza y sugerencia, 200 repeticiones en tres corridas: mediana 0,6–0,8 ms y p95 1,3–1,7 ms, por debajo de 2 ms; algún máximo aislado de 2,1–2,7 ms por recolección de memoria o temporizador. Calificar una celda en una matriz 5 × 8 hasta dos fotogramas pintados: mediana 34 ms y p95 50–66 ms, máximo 85 ms, por debajo de 100 ms. Una corrida previa, simultánea con la batería completa, dio valores peores por CPU compartida y no se usa.

**Peso.** Chunk propio `App.*.js` de 23 230 B (7 458 B con gzip), CSS en línea dentro de la página e icono SVG de 489 B. La página de Sopesa pesa 50,7 KB de HTML (14,3 KB con gzip) y comparte con las demás el renderer de React y `global.css`. Frente a la base, con build de `fbe460f`: se añaden el chunk, el icono y las dos páginas de Sopesa; el catálogo crece 752 B (82 B con gzip) por la tarjeta; Plan B, Receta a medida y 404 crecen unos 70 B por el script común del catálogo, y `global.css` 51 B porque Tailwind detecta las palabras `collapse` y `table` en el código de Sopesa y genera esas dos utilidades. Los chunks de las otras miniapps y el renderer no cambian.

**Hallazgos y correcciones.**

* **Aviso del catálogo que se cerraba al enfocar** (plataforma, `7c06da2`). Con tres miniapps, enfocar una tarjeta con teclado en el celular la desplaza y el desplazamiento cerraba su aviso; la prueba E2E del catálogo fallaba de forma intermitente. Ahora el aviso se reposiciona si la tarjeta tiene el foco y se cierra si no. Cuatro ejecuciones seguidas en verde.
* **Marca que tapaba el clic** en la escala de escritorio: `pointer-events: none` en la marca decorativa.
* **Desbordamiento de 49 px a 320 px** en la escala con etiqueta: la escala se envuelve y la etiqueta tiene un ancho base.
* **`aria-pressed` inalcanzable** en «¿Y si…?»: el botón no se muestra durante la vista previa, así que el atributo nunca podía ser verdadero; se retira (lo detectó `astro check`).
* **Clasificación compacta encima del resultado** en el celular: al llegar a la balanza tapaba su borde superior. Ahora se aparta cuando la balanza entra en pantalla y vuelve al subir; prueba E2E nueva.
* **Nombres cortados con «…»** en «De dónde sale»: ahora pasan a varias líneas.
* **Contraste durante el fundido.** axe mide un contraste de 1,12 en la clasificación compacta si analiza dentro de los 160 ms en que se aparta; un segundo después no hay infracciones. Es un estado de transición, decorativo y oculto a lectores de pantalla, y se deja así.

**Desviaciones y límites declarados.**

* Título de la página: «Sopesa · MiMiniApp», el de la plataforma. El título propio para compartir requiere metadatos por miniapp, un cambio de contrato común fuera de este plan. Registrado como ajuste propuesto en la ficha.
* En la computadora, 5 × 8 cabe a lo ancho de 1440 px, pero no entero en 900 px de alto; la balanza queda fija a la vista mientras se desplaza la matriz. Ajuste propuesto en la ficha.
* La tabla de escritorio pide puntero preciso; una pantalla táctil ancha conserva la presentación por tarjetas con dianas de 48 px.
* Sin comprobar: Safari en iPhone, Chrome en Android y lectores de pantalla en dispositivos físicos. Requieren al propietario.

## Historial de estado

| Fecha | Estado | Actor | Evidencia o motivo |
| --- | --- | --- | --- |
| 2026-12-02 | `Borrador` | Propietario / Claude Code | El propietario aporta la experiencia de Sopesa y pide al agente hacer el resto. Claude Code prepara la ficha v02, ADR-MMA-027 y este plan para su aprobación. |
| 2026-12-02 | `Aprobado` → `Autorizado` | Propietario | «apruebo y autorizo». Aprueba ficha, experiencia, ADR-MMA-027 y plan, y autoriza I1–I4. |
| 2026-12-02 | `En curso` | Claude Code | Empieza I1 sobre la base `fbe460f`. |
| 2026-12-03 | `En curso` | Propietario / Claude Code | El propietario pide «sube a staging y mantenme al tanto». Claude Code fusiona la PR [#50](https://github.com/aalexlpez/miminiapp/pull/50) por esa indicación expresa (merge `8daa3dd`, CI `quality` en verde); las PR anteriores las fusionó el propietario. |
| 2026-12-03 | `Verificado` | Claude Code | El [run de staging 47074041331](https://github.com/aalexlpez/miminiapp/actions/runs/47074041331) publica el SHA exacto y sus 34 pruebas remotas pasan, entre ellas el catálogo derivado del registro con la tarjeta de Sopesa. Quedan sin comprobar el recorrido de Sopesa sobre staging (la red de este entorno no alcanza el dominio y la batería remota no lo incluye), los dispositivos físicos y los lectores de pantalla. El propietario decide además los tres ajustes de la ficha. |
| 2026-12-03 | `Aceptado` | Propietario | Tras revisar Sopesa en staging, el propietario pide más acabado y un recorrido guiado, y acepta SP-01 como base funcional con «apruebo y autorizo», junto con la experiencia v02, la ficha v03 y SP-02. Se aceptan el dominio, los textos, las salidas, la sesión y la integración; la interfaz se rehace en SP-02. Quedan sin comprobar los dispositivos físicos y los lectores de pantalla. Los tres ajustes propuestos de la ficha se resuelven en la ficha v03 y en D-G5. |
