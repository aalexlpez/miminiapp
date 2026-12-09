# ES-01 · Inventario del español visible y tabla de cambios

**Estado:** propuesta de la fase 1 de [ES-01](../../exec-plans/completed/ES-01-espanol-latinoamericano-neutro.md), pendiente de aprobación. No se ha modificado código ni texto de la aplicación.
**Base:** staging `468a41c` (merge de PR #46). Preparado el 2026-12-02 en una sesión de Claude Code.
**Decisiones relacionadas:** [paquete de aprobación](../../design-docs/es01-approval-proposal.md). Las filas marcadas con **D1–D7** dependen de esas decisiones.

## Método

1. Lectura completa de los diccionarios en español: `src/i18n/common/es.ts`, `src/miniapps/plan-b/i18n/es.ts`, `calendar-messages.ts`, `src/miniapps/receta-a-medida/copy.ts` y los `metadata.ts`.
2. Búsqueda de texto en español fuera de los diccionarios: literales con tildes, `¿`, `¡`, `«` o `»` en `src/**/*.{ts,tsx,astro}`; atributos literales `aria-label`, `title`, `alt` y `placeholder`. Solo aparecen nombres propios (`MiMiniApp`), separadores `·` y `×`, y el mensaje de `src/lib/validation.ts`, que pertenece a un fixture de pruebas (`EnvironmentFixture`) y no se publica.
3. Salidas: el texto del `.ics` y de Google Calendar sale de `calendar-messages.ts`; el PNG de Plan B y el de Receta a medida, el texto copiado y los anuncios `aria-live` salen de los diccionarios. Los nombres de archivo (`plan-b`, `receta-a-medida`) son identificadores y no cambian.
4. `public/`: los SVG de marca solo contienen «MiMiniApp». `public/brand/plan-b/icon.png` y `public/brand/receta-a-medida/icon.webp` son ilustraciones sin texto en español.
5. Comprobación de `Intl` en Node 24.22.2 (ICU 78.3) y en el Chromium 156.0.8078.4 de las pruebas; ambos coinciden. Resultados en el [paquete de aprobación](../../design-docs/es01-approval-proposal.md#d1--etiqueta-de-idioma).
6. Prueba del ejemplo propuesto de Receta a medida con el analizador real (`readRecipe`) mediante una prueba temporal no versionada: las siete líneas se leen como cantidades, salvo «una pizca de sal», que queda «Tal cual» como en el ejemplo actual.

## Resumen

| Archivo | Textos revisados | Cambian | Dependen de una decisión |
| --- | ---: | ---: | ---: |
| `src/i18n/common/es.ts` | 41 | 0 | 0 |
| `src/miniapps/plan-b/i18n/es.ts` | 179 | 19 | 1 (D2/D3) |
| `src/miniapps/plan-b/i18n/calendar-messages.ts` | 2 | 0 | 0 |
| `src/miniapps/plan-b/metadata.ts` | 2 | 0 | 0 |
| `src/miniapps/receta-a-medida/copy.ts` | 108 | 15 | 1 (D3) |
| `src/miniapps/receta-a-medida/metadata.ts` | 2 | 1 | 0 |
| **Total** | **334** | **35** | **2** |

Además cambia el **formato de hora visible** de Plan B si se aprueba D2 (no es un texto del diccionario, sino una opción de `Intl`).

Los recuentos de textos revisados cuentan cada cadena hoja, incluidas las de listas y ejemplos, calculados importando los diccionarios con Node 24.

## Reglas aplicadas

| Código | Regla |
| --- | --- |
| R3 | Comillas inglesas “ ” en lugar de « ». |
| G-móvil | móvil → celular. |
| G-añadir | añadir → agregar. |
| G-pulsar | pulsar → tocar. |
| G-ración | ración / raciones → porción / porciones (ampliación del glosario). |
| G-pretérito | Pretérito perfecto compuesto de España («has abandonado», «ha pasado») → pretérito simple («abandonaste», «pasó»), cuando la acción está terminada (ampliación). |
| G-ajustes | ajustes (del navegador, del sistema) → configuración (ampliación; caso dudoso, véase abajo). |
| G-comprobar | comprobar (una descarga) → revisar (ampliación). |
| G-apetecer | apetecer → tener ganas (ampliación). |
| G-nada-más | «nada más + infinitivo» → «al + infinitivo» (ampliación). |
| G-bote | bote → frasco (ampliación). |

## Plataforma común · `src/i18n/common/es.ts`

Sin cambios. Todos los textos ya son neutros: cabecera, navegación, portada, catálogo, pie, apariencia, movimiento y 404. Se revisaron en particular «Saltar al contenido», «A su ritmo», «Esta página se salió del laboratorio» y «Volver al catálogo en español».

`src/pages/index.astro`, `404.astro`, `SiteLayout.astro` y los componentes no contienen texto en español propio: lo toman de este diccionario.

## Plan B · `src/miniapps/plan-b/i18n/es.ts`

| # | Clave | Texto actual | Texto propuesto | Regla |
| --- | --- | --- | --- | --- |
| PB-1 | `flow.prefixHint` | Escribe solo lo que sigue a «{prefix}». | Escribe solo lo que sigue a “{prefix}”. | R3 |
| PB-2 | `flow.removePrefix` | Quitar «{prefix}» repetido | Quitar “{prefix}” repetido | R3 |
| PB-3 | `flow.quickActions.sleep[0]` | dejo el móvil fuera de la cama | dejo el celular fuera de la cama | G-móvil |
| PB-4 | `flow.quickActions.phone[0]` | dejo el móvil en otra habitación | dejo el celular en otra habitación | G-móvil |
| PB-5 | `flow.calendarOptional` | Añadir recordatorio | Agregar recordatorio | G-añadir |
| PB-6 | `ui.headline` | Es {month} y ya has abandonado tu propósito. | Es {month} y ya abandonaste tu propósito. | G-pretérito |
| PB-7 | `ui.obstacleQuestion` | Imagina que es 1 de {month} y lo has dejado. ¿Qué ha pasado? | Imagina que es 1 de {month} y lo dejaste. ¿Qué pasó? | G-pretérito |
| PB-8 | `ui.privacy` | … Puedes borrarlo con «Empezar otra vez». … | … Puedes borrarlo con “Empezar otra vez”. … | R3 |
| PB-9 | `ui.deleteFailed` | … eliminar los datos de este sitio en los ajustes del navegador. | … eliminar los datos de este sitio en la configuración del navegador. | G-ajustes |
| PB-10 | `ui.noTime` | Añade una hora para crear el recordatorio. | Agrega una hora para crear el recordatorio. | G-añadir |
| PB-11 | `ui.addTime` | Añadir hora | Agregar hora | G-añadir |
| PB-12 | `ui.calendarHint` | El aviso depende de los ajustes de tu calendario. | El aviso depende de la configuración de tu calendario. | G-ajustes |
| PB-13 | `exports.google` | Añadir a Google Calendar | Agregar a Google Calendar | G-añadir |
| PB-14 | `exports.imageInstructions` | Comprueba la descarga o el destino elegido. … Después, elige la imagen desde los ajustes de fondo de pantalla. | Revisa la descarga o el destino elegido. … Después, elige la imagen desde la configuración del fondo de pantalla. | G-comprobar, G-ajustes |
| PB-15 | `exports.filePrepared` | Archivo preparado. Comprueba la descarga o la aplicación de destino. | Archivo preparado. Revisa la descarga o la aplicación de destino. | G-comprobar |
| PB-16 | `suggestions.purpose[5]` | Usar menos el móvil | Usar menos el celular | G-móvil |
| PB-17 | `suggestions.situation.motivation[0]` | no me apetece nada | no tengo ganas de nada | G-apetecer |
| PB-18 | `suggestions.situation.forgetting[0]` | llega la hora y no me he acordado | llega la hora y no me acordé | G-pretérito |
| PB-19 | `suggestions.action.time[1]` | lo hago nada más levantarme | lo hago al levantarme | G-nada-más |
| PB-20 | `example.situation` | llego a casa después de las 20:00 | **D2/D3:** llego a casa después de las 8 de la noche | Coherencia con el formato de hora |

**Formato de hora (D2).** Con la recomendación de D2, el resumen «{days} a las {time}, durante 4 semanas» y el editor de horario muestran «8:00 p. m.» en lugar de «20:00». El control nativo `<input type="time">` no cambia: lo dibuja el navegador. El `.ics` y Google Calendar no cambian: usan la hora como dato.

### Plan B · textos que ya son neutros

Se conservan sin cambios los 159 textos restantes, entre ellos: «Elige una opción o escribe la tuya», «¿Qué podría ponértelo difícil?», «¿Qué harás para seguir?», «¿Necesitas una idea?», «Recuérdamelo», «Algo se cruzó», «Perdí las ganas», «Se me olvidó», «Cuéntalo en pocas palabras», «¿Lo podrías ver en una foto? Si no, concrétalo más.», «Descargar PNG», «Tu fondo de pantalla», las sugerencias de propósito salvo PB-16, las de acción salvo PB-19, y `calendar-messages.ts` («Si {situation}, entonces {action}. Tu propósito: {purpose} · Hecho con MiMiniApp»).

## Receta a medida · `src/miniapps/receta-a-medida/copy.ts`

| # | Clave | Texto actual | Texto propuesto | Regla |
| --- | --- | --- | --- | --- |
| RM-1 | `examples.es.text` | 1 yogur natural · 3 huevos · 1 vaso de yogur de aceite · 2 vasos de yogur de azúcar · 3 vasos de yogur de harina · 1 sobre de levadura química (16 g por sobre) · una pizca de sal | **D3:** 2 tazas de harina · 1 taza de azúcar · 3 huevos · 1 taza de leche · ½ taza de aceite · 2 cdtas de polvo para hornear · una pizca de sal | Contenido del ejemplo |
| RM-2 | `labels.es.originalLabel` | Raciones de la receta (opcional) | Porciones de la receta (opcional) | G-ración |
| RM-3 | `labels.es.exampleTip` | Pulsa «Ajustar» junto a los huevos y escribe 2. | Toca “Ajustar” junto a los huevos y escribe 2. | G-pulsar, R3 |
| RM-4 | `labels.es.byServings` | Por raciones | Por porciones | G-ración |
| RM-5 | `labels.es.noAmounts` | No se ha reconocido ninguna cantidad. Empieza una línea con una cantidad, como «200 g de harina». | No se reconoció ninguna cantidad. Empieza una línea con una cantidad, como “200 g de harina”. | G-pretérito, R3 |
| RM-6 | `labels.es.hint` | Con «Ajustar», adapta la receta a lo que tienes de un ingrediente. | Con “Ajustar”, adapta la receta a lo que tienes de un ingrediente. | R3 |
| RM-7 | `labels.es.targetLabel` | Raciones que quiero | Porciones que quiero | G-ración |
| RM-8 | `labels.es.back` | Volver a raciones | Volver a porciones | G-ración |
| RM-9 | `labels.es.serving` | ración | porción | G-ración |
| RM-10 | `labels.es.servings` | raciones | porciones | G-ración |
| RM-11 | `labels.es.lost` | Se ha quitado la referencia porque la línea cambió o está repetida. | Se quitó la referencia porque la línea cambió o está repetida. | G-pretérito |
| RM-12 | `labels.es.noOrigin` | Indica las raciones originales para ajustar por raciones. | Indica las porciones originales para ajustar por porciones. | G-ración |
| RM-13 | `labels.es.visualMeasure.jar.one` | Usa un bote entero y la parte marcada de otro. | Usa un frasco entero y la parte marcada de otro. | G-bote |
| RM-14 | `labels.es.visualMeasure.jar.many` | Usa {count} botes enteros y la parte marcada de otro. | Usa {count} frascos enteros y la parte marcada de otro. | G-bote |
| RM-15 | `labels.es.less` | Reducir una ración | Reducir una porción | G-ración |
| RM-16 | `labels.es.more` | Añadir una ración | Agregar una porción | G-añadir, G-ración |
| RM-17 | `examples.es.servings` | 8 | 8 (sin cambio; el ejemplo propuesto rinde unas 8 porciones) | — |

`receta-a-medida/metadata.ts`:

| # | Clave | Texto actual | Texto propuesto | Regla |
| --- | --- | --- | --- | --- |
| RM-18 | `copy.es.description` | Ajusta una receta a tus raciones o a la cantidad que tienes de un ingrediente. | Ajusta una receta a tus porciones o a la cantidad que tienes de un ingrediente. | G-ración |

RM-17 se lista para dejar constancia y no cuenta como cambio.

### Receta a medida · textos que ya son neutros

Se conservan los 92 textos restantes, entre ellos: «Pega los ingredientes», «Una línea por ingrediente, con la cantidad delante.», «Probar con 2 huevos», «Tal cual», «Pon cada cantidad con su ingrediente en una línea aparte.», «Pesa {amount} g», «Lo que sobra», «Guía para medir a ojo.», las fracciones en palabras («un cuarto», «{whole} y medio»), «Rinde», «Según», y todos los textos de imagen y sesión.

## Fuera de la interfaz, sin cambios

* **Analizador de recetas** (`domain/recipe.ts`). Su vocabulario («vasos de yogur», «botes», «sobres», «cdtas», «taza») reconoce lo que escribe la persona. Es lógica, no texto visible: se conserva para no dejar de leer recetas de España. Ya reconoce las medidas latinoamericanas habituales del ejemplo propuesto.
* **Separador decimal** de Receta a medida: hoy escribe coma en español («5,3 porciones»). Véase D6.
* **Nombres de archivo** (`plan-b.png`, `plan-b.ics`, `receta-a-medida-*.png`), slugs, rutas, claves de almacenamiento e identificadores.
* **Documentación del repositorio.** El encargo afecta al español visible de la web; la documentación interna queda fuera (véase D7).

## Pruebas que fijan textos afectados

Recuento de líneas con términos afectados; se confirmará al implementar. Ninguna se debilita: se actualiza el texto esperado.

| Archivo | Líneas | Motivo |
| --- | ---: | --- |
| `src/miniapps/plan-b/tests/App.test.tsx` | 5 | Textos de Plan B y hora |
| `src/miniapps/plan-b/tests/flow.spec.ts` | 3 | Recorrido ES |
| `src/miniapps/plan-b/tests/calendar.test.ts`, `helpers/calendar-samples.ts` | 4 | Ejemplo «20:00» (D2/D3) |
| `src/miniapps/plan-b/tests/session.test.ts`, `domain.test.ts`, `ExportPanel.test.tsx`, `regression.spec.ts` | 5 | Ejemplo y botones |
| `src/miniapps/receta-a-medida/tests/App.test.tsx` | 6 | «raciones», ejemplo |
| `src/miniapps/receta-a-medida/tests/visual-measure.spec.ts` | 10 | Ejemplo del vaso de yogur (D3) |
| `src/miniapps/receta-a-medida/tests/candidate.spec.ts`, `image-export.spec.ts`, `motion.spec.ts` | 7 | Ejemplo y «raciones» |
| `src/miniapps/receta-a-medida/tests/domain.test.ts` | 12 | Entradas del analizador con «vaso de yogur»: **no cambian**, porque prueban la lectura de recetas de España |

## Casos dudosos

* **ajustes → configuración (PB-9, PB-12, PB-14).** «Ajustes» se usa también en Latinoamérica, sobre todo en iPhone, pero «Configuración» es el nombre más extendido en Android y Windows en español latinoamericano. Recomendación: «configuración».
* **habitación (PB-4).** Es neutra; «cuarto» o «recámara» serían regionales. Se conserva.
* **apenas / en cuanto / al levantarme (PB-19).** «Apenas me levanto» significa «en cuanto me levanto» en gran parte de Latinoamérica, pero «casi no» en otros usos. «Al levantarme» evita la ambigüedad.
* **porción / porciones.** Es el término general latinoamericano para la cantidad por persona de una receta. «Raciones» se entiende, pero suena a España.
* **Pretérito perfecto compuesto.** Solo se cambia donde la acción está terminada y el uso de España sería marcado. «No se pudo…» ya usa el pretérito simple.
* **Comillas en placeholders.** PB-1 y PB-2 rodean texto de la persona; las comillas inglesas no afectan a la validación porque son parte de la plantilla, no del valor.
