# RM-01 · Receta a medida

## Control

* **Estado.** `Aceptado`.
* **Rama de trabajo estable.** `feature/rm01-receta-a-medida`, creada desde `staging` en `fa6a0ad7fb112865e8a4a12118656386998a3820`.
* **Iteración actual.** Ninguna; plan cerrado. I1–I5 integradas en staging por [PR #35](https://github.com/aalexlpez/miminiapp/pull/35); la experiencia móvil continuó en [RM-02](RM-02-receta-a-medida-experiencia-movil.md). Aceptado el 2026-12-09 con las pruebas en dispositivos físicos como límite declarado.
* **Responsable de aprobación, autorización y aceptación.** Propietario de MiMiniApp.
* **Creado y actualizado.** 2026-11-27 / 2026-12-09.
* **Autorización vigente.** El propietario aprueba la [ficha v03](../../product-specs/receta-a-medida.md) y RM-01 y autoriza I1 el 2026-11-27. El 2026-11-28 valida la dirección de I1 y autoriza I2 e I3. El 2026-11-29 autoriza I4, aprueba ADR-MMA-026 y autoriza el alta en el catálogo de la rama candidata. Después acepta I4 y autoriza I5.

## Objetivo y alcance

Entregar una miniapp ES/EN que permite pegar una lista de ingredientes, ajustarla en la misma pantalla por raciones o por una cantidad disponible y copiar el resultado. La persona ve el origen de cada cantidad, las aproximaciones y las líneas que requieren revisión. El ejemplo del bizcocho permite pasar de tres huevos a dos y comprobar el factor `2/3` en la lista.

El contrato y las exclusiones de la primera versión son los de la [ficha](../../product-specs/receta-a-medida.md#investigación-y-decisiones-de-alcance). El código previsto se concentra en `src/miniapps/receta-a-medida/`, con el alta en el registro y las pruebas de plataforma pertinentes.

## Decisiones aplicables y cuestiones pendientes

* **Base aprobada.** ADR-MMA-001/002/003/005/006/008/011/015/016 fijan el stack, procesamiento local, aislamiento, herramientas, catálogo e idiomas. ADR-MMA-017/019/022/023 aportan identidad, temas, estándar frontend y la opción de marco `focused`. El circuito de entrega se rige por las enmiendas vigentes de ADR-MMA-004/009/014. [Registro técnico](../../design-docs/index.md), [guía de miniapps](../../guides/miniapps.md).
* **Dirección de la pantalla.** I1 recoge la decisión del propietario sobre la maqueta y la presentación del marco. Si cambia un requisito material, actualizar primero la ficha y el alcance que se someterá a aprobación.
* **Sesión e incorporación.** ADR-MMA-026 aprobada y alta en el catálogo de la rama candidata autorizada el 2026-11-29. La base efectiva incorpora el contrato opcional de icono de ADR-MMA-025 y el manifiesto de recursos de publicación selectiva.

## Cadencia por iteración

El nombre de los avisos sigue **`feat - rm01-receta-a-medida I1`**, con el número de cada iteración. El título Git usa `tipo(RM-01/Ix): descripción en inglés` según [H-007](../../harness-decisions.md#h-007--una-rama-por-execplan-y-commits-por-iteración). La misma rama reúne todas las iteraciones.

1. Completar el trabajo de la iteración, ejecutar sus verificaciones y anotar el resultado. Si falla una condición de salida, corregirla y volver a comprobar. Comunicar los bloqueos que requieran una decisión.
2. Avisar al propietario con el nombre de la iteración, lo entregado y el resultado de las comprobaciones.
3. Hacer el commit local de la iteración y registrar su SHA en la tabla de progreso. Si la verificación de CI necesita el commit, comunicar primero el resultado local y registrar la evidencia de CI cuando se obtenga.
4. Continuar con la iteración siguiente cuando se cumplan las condiciones de salida y su entrada esté cubierta por la autorización vigente. Las revisiones humanas son las previstas en este plan y en el circuito de entrega.

| Nombre en el aviso | Ejemplo de título Git |
| --- | --- |
| `feat - rm01-receta-a-medida I1` | `feat(RM-01/I1): prototype the recipe resizer flow` |
| `feat - rm01-receta-a-medida I2` | `feat(RM-01/I2): parse and scale ingredient amounts` |
| `feat - rm01-receta-a-medida I3` | `feat(RM-01/I3): build the live recipe editor` |
| `feat - rm01-receta-a-medida I4` | `feat(RM-01/I4): integrate recipe copy, session and catalogue` |
| `feat - rm01-receta-a-medida I5` | `test(RM-01/I5): verify recipe resizer and platform regressions` |

## Trabajo previsto

### I1 · Maqueta y base de comparación

* **Entrada.** Ficha y plan aprobados, ejecución autorizada. Comprobar el `staging` vigente y crear la rama estable desde esa revisión. La copia `c918c4c` sirve de referencia para redactar el plan. Registrar el SHA y el árbol de la base efectiva, las versiones, `npm run verify` y la carga inicial del catálogo y de Plan B.
* **Trabajo.** Preparar una maqueta navegable aislada con los textos y ejemplos de la ficha. Mostrar el recorrido de pegar, encontrar «Tengo…», volver a raciones y localizar la copia y los avisos. Revisar móvil y escritorio, teclado abierto y apariencia clara y oscura. Comprobar si el marco `focused` deja más espacio útil para la lista.
* **Salida.** El propietario revisa y valida la dirección de pantalla y el gesto con el ejemplo de los dos huevos. Quedan registradas la base de regresión, las capturas útiles, la decisión visual y las comprobaciones de la maqueta. Cubre la revisión de diseño de RM-05.

### I2 · Lectura y cálculo de ingredientes

* **Entrada.** I1 completada. Aplicar el contrato funcional de la ficha aprobada.
* **Trabajo.** Implementar en `domain/` la lectura de una línea por ingrediente, los rangos, las fracciones y la detección de ambigüedad. Calcular el factor por raciones o ingrediente de referencia desde las cantidades originales. Preparar el formato que conserva medidas, fracciones y valores positivos pequeños, con el valor exacto disponible.
* **Salida.** Las pruebas unitarias de tabla reproducen las demos ES/EN y verifican, entre otros, `1,500 g`, `2 latas de 400 g`, los pasos de preparación, 4 → 11, 12 → 1 y 3 → 2 huevos sin raciones originales. Los resultados se contrastan con expectativas calculadas aparte. Cubre el dominio de RM-01 a RM-03.

### I3 · Interfaz en vivo ES/EN

* **Entrada.** I2 completada y dirección de pantalla validada.
* **Trabajo.** Integrar el dominio con el punto de entrada Astro y la interfaz React. Implementar pegado y edición, raciones, previsualización con «Tengo…», confirmación, cancelación, cambio de referencia, líneas «Revisar», ejemplo, reinicio y «Deshacer» en memoria. Completar las traducciones y los estados de foco, error y movimiento reducido. Validar el recorrido sobre un build aislado.
* **Salida.** Las pruebas de componentes y navegador en ES/EN cubren pegar sin perder el foco, el ajuste con datos inválidos, la recuperación del valor confirmado y el recorrido con teclado. Comprobar la lista y los controles a 320/393/1440 px y con zoom al 200 %. Cubre RM-02/04/05 en la interfaz. La sesión y el portapapeles se comprueban en I4.

### I4 · Copia, sesión y catálogo

* **Entrada.** I3 completada. ADR-MMA-026 aprobada para implementar sesión. Permiso de incorporación al catálogo para el alta en el registro real. La copia y las pruebas aisladas pueden avanzar dentro de la autorización vigente.
* **Trabajo.** Implementar la copia con cabecera y marcas **≈**, el texto seleccionable ante fallo y el bloqueo durante un borrador. Implementar restauración y borrado con la clave de sesión y los fallos previstos en la ficha. En la rama candidata, incorporar el descriptor y comprobar rutas directas, selector de idioma, metadatos y carga del módulo. Usar fixtures aisladas mientras se prepara el alta.
* **Salida.** El resultado copiado conserva orden, unidades y avisos. El estado confirmado se restaura tras recarga o cambio ES/EN y responde a datos corruptos, fallos de almacenamiento y borrado. El catálogo y ambas rutas funcionan en el build de la candidata. `npm run verify` pasa sobre el candidato local. Cubre las salidas de RM-01/03/04 y prepara RM-06/08.

### I5 · Regresión y análisis final

* **Entrada.** I1–I4 completadas, base identificada en I1 y candidato identificado por SHA.
* **Trabajo.** Contrastar el candidato con todos los criterios de la ficha y revisar el recorrido de Plan B, catálogo, 404 y carga aislada. Revisar el diff completo para detectar problemas de mantenimiento o deuda introducida. Comprobar red, sesión, teclado, lector de pantalla, movimiento reducido, rendimiento con 60 líneas y tamaño propio y total servido. Completar la matriz física de Safari en iPhone y Chrome en Android, incluido modo avión tras cargar. Ejecutar `npm run verify` y contrastar el SHA de CI y la versión servida en staging por el circuito autorizado.
* **Salida.** Los ocho criterios de ficha quedan trazados a evidencia del candidato vigente. Registrar hallazgos, impacto, corrección y nueva comprobación sobre el candidato final. Registrar los bloqueos que impidan concluir, incluidos CI, acceso a una candidata HTTPS o una comprobación física esencial. Las correcciones posteriores al primer commit de verificación se identifican también como RM-01/I5 y se vuelven a verificar. Con la evidencia completa, pasar a `Verificado` y entregar para la aceptación del propietario.

## Entorno, verificaciones y evidencia

* Verificar la disponibilidad del Node/npm fijado y del Chromium de Playwright de la base efectiva. Usar las herramientas ya declaradas en `package.json` y datos sintéticos para las pruebas y el material visual.
* Usar `npm run test:unit`, `npm run test:components` y `npm run test:e2e` según la iteración. Cubrir aislamiento con `npm run test:integration` y ejecutar `npm run verify` en las entregas de producto. La verificación remota usa `npm run test:remote` en el flujo existente con la identidad de la candidata.
* Registrar en Progreso la revisión evaluada, comandos, resultados y límites. En I5, distinguir evidencia del build local, CI, staging y dispositivos físicos. Comparar rendimiento con la base de I1 y con los objetivos de RM-07. [Política de evidencias](../../standards/QUALITY_SCORE.md#política-de-evidencias).
* Si un fallo aparece en staging, asociarlo a la revisión servida, conservar las trazas y corregirlo en la rama del plan. El propietario decide la integración y cualquier retirada de una versión conforme al [flujo vigente](../../../CONTRIBUTING.md#flujo-de-un-cambio).

## Punto de parada

Tras I5 se entrega la revisión con los resultados de [RM-01 a RM-08 de la ficha](../../product-specs/receta-a-medida.md#aceptación-y-evidencia) y la identificación del candidato. El propietario acepta el resultado verificado y el plan se archiva conforme a [PLANS.md](../../PLANS.md#finalización).

## Progreso

| Iteración | Inicio | Fin | Evidencia y commit | Siguiente condición |
| --- | --- | --- | --- | --- |
| I1 · Maqueta | 2026-11-27 | 2026-11-28 | Candidata `b0e6829`. Verificación local sobre `fa6a0ad` y [capturas](../../review/rm01-i1/README.md). El propietario da el visto bueno al marco compacto y al ajuste desde la fila. | I2 autorizada. |
| I2 · Dominio | 2026-11-28 | 2026-11-28 | `8b591c0`. Lectura ES/EN y cálculo con fracciones exactas. `npm run verify` pasa en local con 585 unitarias, 27 de componentes, 166 de navegador e integraciones. | I3 autorizada. |
| I3 · Interfaz | 2026-11-28 | 2026-11-28 | `573cc68`. Build aislado ES/EN con pegado real, teclado, recuperación y reflujo a 320/393/1440 px. Zoom nativo al 200 %. Pasan 585 unitarias, 29 de componentes, 170 de navegador y las integraciones. Se repite promoción tras registrar en el índice de Git el traslado del auxiliar compartido. | I4 autorizada. |
| I4 · Copia, sesión y catálogo | 2026-11-29 | 2026-11-29 | `a4cf638`. `npm run verify` pasa en local con 585 unitarias, 38 de componentes, 174 de navegador e integraciones. Chromium de escritorio y emulación móvil comprueban copia real y manual, recarga, cambio ES/EN, borrado y deshacer. Axe comprueba la copia manual en ES a 1440 px y EN a 393 px. El build solo incluye el módulo y CSS de la herramienta en sus dos rutas y el selector de producción la excluye cuando queda fuera del manifiesto. | I4 aceptada. I5 autorizada. |
| I5 · Regresión | 2026-11-29 | 2026-11-29 | Commit `test(RM-01/I5): verify recipe resizer and platform regressions`. `npm run verify` termina con código 0 en local: 585 unitarias, 38 de componentes, 176 de navegador y las integraciones modular, de publicación selectiva y de promoción. Evidencia en el apartado siguiente. PR #35 con CI `quality` en verde (Actions 46247189281), merge en `69e739c` y Staging satisfactorio (Actions 46248937518). | Aceptado el 2026-12-09. Matriz física y lector de pantalla como límite declarado, sin ejecutar. |

## Evidencia de regresión de I5

Base de plataforma `fa6a0ad7fb112865e8a4a12118656386998a3820` (árbol `754a6015170b8c84cc8c92496c43392d18bff667`). Base funcional I4 `a4cf63882751fffcd604c35d82b6c48a20cf6872`. Revisión del diff completo y de la interfaz con las Web Design Guidelines adaptadas a MiMiniApp, snapshot `434b7f91364665f2f733b310ec54809bf8f37937`, aplicado manualmente.

| Hallazgo | Impacto | Corrección y comprobación |
| --- | --- | --- |
| Factor por raciones fuera de la región de estado | Al cambiar raciones con teclado no se actualizaba el anuncio del resultado. | El factor, la base y el rendimiento comparten un estado atómico. Navegación con Enter, foco y árbol de accesibilidad de Chromium comprueban la actualización. |
| Botones de raciones de menos de 48 px de ancho y estado ambiguo sin cantidades | Era más difícil pulsar el control en pantalla táctil o entender por qué no se podía copiar. | Dianas de 48 × 48 px y explicación con acceso al ejemplo. El E2E desconectado mide el control y verifica el aviso y el bloqueo de copia. |
| Relectura de las 60 líneas al variar el ajuste y búsqueda repetida de duplicados | La previsualización de cantidad alcanzó 18 ms de p95 a CPU 4× en I4. | Reutilizar la lectura mientras el texto no cambie, identificar duplicados en una pasada y evitar operaciones decimales cuando la salida es exacta. Se repiten dominio, interfaz y perfil. |
| Las traducciones vivían juntas en el módulo del navegador y el build no verificaba su paridad | Era posible cargar textos de ambos idiomas y pasar al build con una traducción vacía. | Astro valida las etiquetas y ejemplos con la validación común y entrega solo el idioma de la ruta. Se verifican los builds ES/EN y el aislamiento. |

### Criterios de aceptación

| ID | Evidencia local | Pendiente para el cierre |
| --- | --- | --- |
| RM-01 | Dominio ES/EN para viñetas, rangos, envases y preparación. La prueba de copia conserva orden, unidades, aviso y líneas ambiguas. | — |
| RM-02 | Factores exactos 4 → 11, 12 → 1 y 3 → 2. E2E verifica referencia, cambio ES/EN y vuelta a las raciones previas. | — |
| RM-03 | Pruebas de fracciones y cantidades pequeñas. Copia exacta de la marca **≈** y del texto de la alternativa manual. | — |
| RM-04 | Pegado con foco, borrador y tecla Escape, confirmación, retiro de referencia, sesión corrupta o bloqueada, recarga, cambio ES/EN y borrado/deshacer. | — |
| RM-05 | Teclado con foco devuelto, árbol accesible con estado atómico, movimiento reducido y cuatro análisis axe sin infracciones detectadas. Reflujo a 320, 393 y 1440 px, incluida altura de 480 px, y zoom nativo de Chromium al 200 % (1440 → 720 CSS px). | VoiceOver/Safari en iPhone y TalkBack/Chrome en Android físicos, con teclado virtual y revisión de lectura. |
| RM-06 | Chromium de escritorio y móvil emulado desconectados tras cargar. Ejemplo ajustado por raciones, copia real de 60 líneas, cero peticiones durante el ejercicio y URL y título estables. | Modo avión y portapapeles en los dos dispositivos físicos. |
| RM-07 | Perfil y peso del build recogidos abajo. | — |
| RM-08 | Ambas rutas y catálogo ES/EN, Plan B, 404 e integración modular. El HTML de portada y Plan B carece del módulo y CSS de Receta a medida. | CI del head y recepción en staging del merge que lo integra. |

### Rendimiento y transferencia

Chromium 156.0.8078.4, Node 24.22.2 y npm 11.19.1. Build local, CPU 4× vía CDP, 30 muestras por acción tras dos de calentamiento. Tiempo desde el evento hasta quedar aplicado el resultado al DOM. Receta de 60 líneas y valores alternados. Tiempos en ms.

| Acción | I4 p50 / p95 | I5 p50 / p95 | I5 máx. observado |
| --- | ---: | ---: | ---: |
| Editar receta completa | 6,7 / 10,4 | 4,6 / 10,6 | 16,1 |
| Cambiar raciones | 9,9 / 14,2 | 5,5 / 7,8 | 10,1 |
| Previsualizar cantidad disponible | 9,6 / 18,0 | 6,1 / 12,5 | 13,0 |

Los tres p95 quedan por debajo de 16 ms. La muestra más lenta del pegado fue de 16,1 ms. El JS y CSS propios suman 18 392 B sin comprimir, frente a 21 531 B en I4. Los atributos de hidratación suman 3580 B en ES y 3420 B en EN dentro del HTML entregado.

| Ruta | Base I1, peticiones / B decodificados | I5, peticiones / B decodificados |
| --- | ---: | ---: |
| `/es/` | 5 / 225 498 | 5 / 226 233 |
| `/en/` | 5 / 225 427 | 5 / 226 148 |
| `/es/apps/plan-b/` | 8 / 515 759 | 10 / 515 979 |
| `/en/apps/plan-b/` | 8 / 515 311 | 10 / 515 529 |
| `/es/apps/receta-a-medida/` | — | 9 / 445 672 |
| `/en/apps/receta-a-medida/` | — | 9 / 445 434 |

Medición de carga inicial a 1440 × 900, con contexto nuevo por ruta. Los dos recursos nuevos solicitados por Plan B son fragmentos compartidos de JSX y del runtime de empaquetado. La portada incluye la segunda tarjeta y conserva cinco peticiones.

### CI, staging y dispositivos

Al comenzar I5, la rama `staging` y la identidad HTTPS de `/release-manifest.json` apuntan a la base `fa6a0ad`. Las dos rutas de Receta a medida devuelven 404. [Despliegue base de staging](https://github.com/aalexlpez/miminiapp/actions/runs/45364069621).

La verificación de la candidata en staging requiere el merge humano y el contraste del SHA servido. La matriz física y el lector de pantalla requieren acceso a esa versión HTTPS y a los dispositivos.

## Historial de estado

| Fecha | Estado | Actor | Evidencia o motivo |
| --- | --- | --- | --- |
| 2026-11-27 | `Borrador` | Propietario / Codex | El propietario pide un ExecPlan propio, iteraciones secuenciales y aviso y commit en cada cierre. Codex prepara RM-01 para revisión. |
| 2026-11-27 | `Aprobado` → `Autorizado` | Propietario | «Vale, perfecto. Vamos con la primera iteración». Aprueba ficha y plan, y autoriza I1. |
| 2026-11-27 | `En curso` | Codex | Recupera el staging vigente, crea la rama estable y prepara la base reproducible de I1. |
| 2026-11-28 | `En curso` | Propietario / Codex | «por ahora si, continuemos». Se cierra I1 con la dirección revisada y empieza I2. |
| 2026-11-29 | `En curso` | Propietario / Codex | «vamos con la siguiente iteracion» y «Apruebo la sesión y el alta en la candidata». Empieza I4, con aprobación de ADR-MMA-026 y autorización de alta en la rama candidata. |
| 2026-11-29 | `En curso` | Propietario / Codex | «aceptado, continua con la proxima». Aceptada I4 y autorizada la regresión final I5. |
| 2026-11-29 | `Verificado` | Propietario / Claude Code | PR #35 con CI `quality` en verde (Actions 46247189281), merge del propietario en `69e739c` y Staging publicado y probado en remoto (Actions 46248937518). Registrado el 2026-12-09. |
| 2026-12-09 | `Aceptado` | Propietario de MiMiniApp | Responde «si» a dejar las pruebas en dispositivos físicos como límite declarado de Plan B y Receta a medida y, tras revisar Receta a medida en staging `ffb86c1` (merge de la PR #70; Actions 48317274137, preparación y prueba remota satisfactorias), «Si, estàn bien en esta versiòn». Acepta RM-01 a RM-08 de la ficha con la versión vigente, que incluye RM-02. Las pruebas en dispositivos físicos no se han realizado: Safari/iPhone y Chrome/Android, teclados virtuales, VoiceOver y TalkBack, zoom y desconexión en el móvil. El propietario las acepta el 2026-12-09 como límite declarado; no se presentan como superadas. Plan archivado en `completed/`. |
