# ES-01 · Paquete de aprobación: español latinoamericano neutro

**Estado:** `Resuelta` el 2026-12-02 (véase abajo). Las enmiendas se aplican en sus fuentes canónicas durante ES-01. Una decisión solo queda aprobada cuando figura así en su fuente canónica: [definición](../product-specs/index.md), [registro técnico](index.md), fichas de miniapps o [ExecPlan ES-01](../exec-plans/completed/ES-01-espanol-latinoamericano-neutro.md).
**Responsable de aprobación:** propietario de MiMiniApp.
**Preparado:** 2026-12-02, por el agente (Claude Code), a petición del propietario.
**Inventario completo:** [tabla de cambios](../reports/es01/inventory.md).

## Resumen

El español de la web ya es mayoritariamente neutro. De 334 textos en español revisados, cambian 35, y otros 2 dependen de decisiones: 19 de Plan B, 15 de Receta a medida y 1 de su descripción en el catálogo. La plataforma común no necesita cambios. Las diferencias de variante se concentran en cinco palabras (móvil, añadir, ración, ajustes, bote), en el pretérito perfecto compuesto de España, en las comillas « » y en dos ejemplos.

## Resolución del propietario (2026-12-02)

Aprobado salvo cualquier cambio de lógica: solo textos. D2 se resuelve en **24 h sin cambios** y el ejemplo de Plan B no cambia; el resto, según las recomendaciones. La documentación interna existente no se toca (D7). Registro canónico en el [ExecPlan](../exec-plans/completed/ES-01-espanol-latinoamericano-neutro.md#decisiones-del-propietario-2026-12-02).

## Decisiones pendientes

| ID | Decisión | Recomendación | Tipo |
| --- | --- | --- | --- |
| D1 | Etiqueta de idioma | Mantener `es` | Técnica (ADR-MMA-016) |
| D2 | Formato de hora de Plan B | 12 h, «8:00 p. m.», con `hourCycle: 'h12'` | Contrato de Plan B |
| D3 | Contenido de los ejemplos | Receta: «pastel sencillo» en tazas. Plan B: «después de las 8 de la noche» | Contratos de miniapps |
| D4 | Dónde vive el glosario | `docs/standards/LANGUAGE.md` y enmienda de PROD-03 | Definición y norma |
| D5 | Comprobación automática | Prueba unitaria de términos prohibidos, sin dependencias | Herramienta nueva |
| D6 | Separador decimal en español | Conservar la coma en ES-01 y decidir aparte | Contrato de Receta a medida |
| D7 | Alcance documental | Solo el español visible de la web; la documentación interna no cambia | Alcance |

### D1 — Etiqueta de idioma

Comprobado en Node 24.22.2 (ICU 78.3) y en el Chromium 156.0.8078.4 de las pruebas, con resultados idénticos:

| Etiqueta | Hora 20:00 por defecto | Número 1500,5 | Mes / días |
| --- | --- | --- | --- |
| `es` (actual) | `20:00` | `1500,5` | septiembre · lun, mar, mié… |
| `es-419` | `8:00 p.m.` | `1,500.5` | igual |
| `es-MX` | `8:00 p.m.` | `1,500.5` | igual |
| `es-AR` / `es-CO` | `8:00 p. m.` | `1.500,5` | igual |
| `es` + `hourCycle: 'h12'` | `8:00 p. m.` | `1500,5` | igual |

**Recomendación: mantener `es`** en `lang`, `hreflang`, el tipo `Locale` y las llamadas a `Intl`.

* `es-419` cambiaría a la vez la hora **y** el formato numérico (punto decimal, coma de miles). Afectaría a cualquier número formateado con `Intl` y abriría la cuestión del separador decimal (D6) en toda la plataforma.
* `hreflang="es"` ya cubre a todos los hispanohablantes; `es-419` excluiría a España y a Estados Unidos sin aportar nada a un sitio con una sola variante.
* Cambiar la etiqueta exigiría enmendar ADR-MMA-016, `Locale`, rutas internas y pruebas, sin cambiar las URL `/es/`.
* La variante queda fijada por el contenido y por la norma de idioma (D4), no por la etiqueta. Si en el futuro hiciera falta, cambiarla es reversible.

### D2 — Formato de hora en Plan B

* **Recomendación: 12 h, «8:00 p. m.».** Es el formato cotidiano en la mayor parte de Latinoamérica y coincide con lo que muestran los celulares de la región. Se obtiene manteniendo `es` y añadiendo `hourCycle: 'h12'` a las tres llamadas que muestran la hora (`ScheduleEditor.tsx` y `ExportPanel.tsx`).
* **Alternativa: mantener 24 h, «20:00».** Se entiende en toda la región y no exige cambios de código, pero se percibe más formal y más propio de España.
* **No cambian:** el control nativo de hora (lo dibuja el navegador según el sistema), el `.ics` y Google Calendar (usan la hora como dato) y las claves de sesión.
* **Contrato afectado:** la ficha de Plan B dice «La hora visible se formatea según idioma». La enmienda propuesta lo concreta abajo.

### D3 — Contenido de los ejemplos

**Receta a medida.** El bizcocho de yogur medido con el vaso del yogur es una receta muy de España. Propuesta, verificada con el analizador real:

```text
2 tazas de harina
1 taza de azúcar
3 huevos
1 taza de leche
½ taza de aceite
2 cdtas de polvo para hornear
una pizca de sal
```

* Conserva lo que la demostración necesita: 3 huevos que se ajustan a 2, 8 porciones de partida, fracciones y una línea «Tal cual».
* Usa la taza, la medida doméstica común en la región, y «polvo para hornear» en lugar de «levadura química».
* Riesgo: las pruebas visuales y de guía de medida usan hoy el vaso de yogur y su dibujo. La guía de taza ya existe (`cup`), pero su recorrido con este ejemplo se comprobará en I3. Si no resulta igual de clara, se propondrá otra variante antes de cerrar I3.
* «Pastel» puede significar torta o pastel salado según el país. En el ejemplo no aparece la palabra: solo se muestran ingredientes.

**Plan B.** «llego a casa después de las 20:00» → «llego a casa después de las 8 de la noche». Es coherente con D2 y se lee igual en toda la región. Si D2 se queda en 24 h, el ejemplo no cambia.

### D4 — Dónde vive el glosario

* Crear `docs/standards/LANGUAGE.md` («Norma de idioma»), con las reglas de variante y el glosario ampliado de este paquete. Sigue la convención de `docs/standards/` (FRONTEND, SECURITY, QUALITY_SCORE, RELIABILITY).
* Enmendar PROD-03 para que la variante sea un requisito durable del producto (texto propuesto abajo).
* Enlazar la norma desde la [guía de miniapps](../guides/miniapps.md) y su lista de comprobación, para que cada miniapp nueva nazca en la variante correcta.

### D5 — Comprobación automática

Propuesta de **herramienta nueva**, sin dependencias, que se añade solo si se aprueba:

* `tests/unit/spanish-variant.test.ts`, en el proyecto `unit` de Vitest existente, incluido por tanto en `npm run verify` y en CI.
* Importa los diccionarios en español (`common/es.ts`, `plan-b/i18n/es.ts`, `calendar-messages.ts`, `receta-a-medida/copy.ts` y `copy.es` de cada `metadata.ts` del registro) y recorre todas sus cadenas.
* Falla si encuentra « o », o una palabra completa de la lista prohibida de `LANGUAGE.md` (móvil, ordenador, vídeo, coste, pulsa, coger, vale, vosotros, ración, añadir y sus flexiones, apetecer, bote…), con un mensaje que indica archivo, clave y término.
* No analiza la entrada de la persona ni el vocabulario del analizador de recetas.
* Limitación: una lista no detecta construcciones (por ejemplo, el pretérito compuesto). Se complementa con la revisión manual de la norma.
* Se introduce en I1 cubriendo la plataforma común y se amplía a cada miniapp en su iteración, para no fijar un rojo intermedio.

### D6 — Separador decimal

Receta a medida escribe hoy la coma decimal en español («Rinde ≈ 5,3 porciones») mediante una regla propia (`locale === 'es' ? ',' : '.'`) y su analizador acepta coma y punto. La región está dividida: México, Centroamérica, el Caribe y Perú usan punto; Argentina, Chile, Colombia, Venezuela y Uruguay usan coma. La Ortografía de 2010 de la RAE y la ASALE recomienda el punto, pero admite ambos.

**Recomendación:** conservar la coma en ES-01, porque cambia comportamiento y pruebas del dominio y no es una cuestión de vocabulario. Registrarla como cuestión abierta en la norma de idioma y decidirla aparte si el propietario quiere unificarla.

### D7 — Alcance documental

El encargo cubre el español visible de la web y sus salidas. La documentación del repositorio (fichas, planes, informes) seguirá con su redacción actual; los nuevos documentos de ES-01 ya usan la variante neutra donde no citan textos existentes. Las citas de texto contractual dentro de las fichas sí se actualizan en sus enmiendas.

## Borrador · Enmienda de PROD-03

Estado propuesto: `Propuesta`. Sustituiría la fila actual de [la definición](../product-specs/index.md#alcance-inicial):

| ID | Requisito |
| --- | --- |
| PROD-03 | Español e inglés completos desde lanzamiento, incluidos errores y metadatos. **El español visible es latinoamericano neutro**: trato de tú, vocabulario comprensible en México, Centroamérica, el Caribe y Sudamérica, sin modismos de España ni regionalismos de un país concreto, y comillas “ ”. Incluye interfaz, errores, etiquetas accesibles, metadatos y salidas generadas (imágenes, calendarios, texto copiado o compartido). Reglas y glosario en la [norma de idioma](../standards/LANGUAGE.md). |

Se añadiría al historial: «Enmienda de PROD-03 aprobada el AAAA-MM-DD por el propietario (ES-01)».

## Borrador · Enmienda v09 de la ficha de Plan B

Estado propuesto: `Propuesta`. Se añadiría a [plan-b.md](../product-specs/plan-b.md) como «Enmienda v09», sin reescribir las versiones aprobadas:

* **Variante.** Los textos ES de la ficha se leen conforme a PROD-03 enmendado. Sustituciones aprobadas: PB-1 a PB-20 del [inventario](../reports/es01/inventory.md#plan-b--srcminiappsplan-bi18nests).
* **Tabla de textos (§6).** `p1_sugerencias` pasa a «… Dormir mejor · Usar menos el celular»; `rec_sin_hora`, «Agrega una hora para crear el recordatorio.»; `rec_nota`, «El aviso depende de la configuración de tu calendario.»; `fondo_android` usa comillas “ ”.
* **Hora visible (§6).** «La hora visible en español usa el reloj de 12 horas (`8:00 p. m.`); en inglés, el formato del idioma. El control nativo y los datos exportados no cambian.» Solo si se aprueba D2.
* **Ejemplo.** «llego a casa después de las 8 de la noche». Solo si se aprueba D3.
* Sin cambios en claves, slug, almacenamiento, cálculo de fechas, `.ics` ni privacidad.

## Borrador · Enmienda v04 de la ficha de Receta a medida

Estado propuesto: `Propuesta`. Se añadiría a [receta-a-medida.md](../product-specs/receta-a-medida.md) como «Enmienda v04»:

* **Variante.** Textos ES conforme a PROD-03 enmendado. Sustituciones RM-2 a RM-18 del [inventario](../reports/es01/inventory.md#receta-a-medida--srcminiappsreceta-a-medidacopyts). «raciones» pasa a «porciones» en la interfaz, la copia y la imagen: «Por porciones», «Volver a 8 porciones», «Rinde ≈ 5,3 porciones».
* **Ejemplo (D3).** El ejemplo ES pasa a la receta en tazas propuesta; conserva 8 porciones de partida y el ajuste de 3 a 2 huevos. La maqueta textual de la ficha se actualiza con el resultado real calculado en I3.
* **Analizador.** Sigue aceptando las medidas de España («vaso de yogur», «bote», «sobre») además de las latinoamericanas. No cambia el cálculo.
* **Separador decimal.** Sin cambio (D6).

## Borrador · Norma de idioma (`docs/standards/LANGUAGE.md`)

Contenido propuesto para crear en I1 si se aprueba D4:

1. **Variante.** Español latinoamericano neutro, según PROD-03.
2. **Trato.** Tú, con imperativos de tuteo. Sin vosotros, voseo ni usted.
3. **Tiempos.** Pretérito simple para acciones terminadas («¿Qué pasó?», «No se reconoció»), no el compuesto de España.
4. **Comillas.** “ ” en el texto visible; ‘ ’ dentro de otras comillas.
5. **Sin coloquialismos** de España ni de un país concreto.
6. **Mismo significado.** Adaptar la variante, no reescribir.
7. **No se traducen** nombres propios, slugs, rutas, IDs, claves ni el texto que escribe la persona.
8. **Cuestiones abiertas:** separador decimal (D6).

Glosario: el mínimo indicado por el propietario más estas ampliaciones, comprobadas en el inventario.

| Evitar (España) | Usar |
| --- | --- |
| ración, raciones (de una receta) | porción, porciones |
| ajustes (del navegador, del sistema) | configuración |
| comprobar (una descarga, un archivo) | revisar |
| apetecer | tener ganas |
| nada más + infinitivo | al + infinitivo |
| bote (envase) | frasco |
| levadura química | polvo para hornear |
| vaso de yogur (como medida) | taza |
| has hecho, ha pasado (acción terminada) | hiciste, pasó |

## Riesgos

* **Coordinación con otros planes.** RM-02 (Receta a medida) sigue `En curso` y PB-01, FE-01 y FE-02 (Plan B) también. Según H-009, dos agentes no trabajan a la vez en la misma miniapp. Antes de I2 e I3 hay que confirmar que ningún otro plan tiene cambios sin integrar en esa miniapp, o esperar a que se integren.
* **Longitud.** «celular» y «porciones» son algo más largos que «móvil» y «raciones». Pueden mover saltos de línea en botones, en la barra fija de Receta a medida y en el PNG de Plan B. Se revisa en 393 px y en las imágenes generadas.
* **Espacios en «p. m.».** El navegador puede insertar espacios normales o finos según la versión de ICU. Las pruebas deben comparar con la salida de `Intl`, no con un literal.
* **Ejemplo nuevo de Receta a medida.** Cambia las capturas y las pruebas de guía visual basadas en el vaso de yogur.
* **Lista de términos (D5).** Una palabra prohibida puede ser correcta en otro sentido (por ejemplo «vale» como verbo: «vale la pena»). La prueba usará frases o excepciones explícitas para esos casos.
