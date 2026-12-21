# Cuentas claras · All Square

## Identificación y propósito

| Campo | Valor |
| --- | --- |
| Estado | Ficha funcional v07 `Aprobada` el 2026-12-18 por el propietario, que elige «Al final de los pagos» tras revisar `staging` ([PEND-018](../exec-plans/tech-debt-tracker.md#pend-018--empezar-unas-cuentas-nuevas-desde-los-pagos)): el paso de pagos ofrece «Empezar unas nuevas». La v06, `Aprobada` el 2026-12-18 por el propietario («Si, corrigelo»), con las correcciones de las pruebas adversariales ([CC-02](../exec-plans/completed/CC-02-cuentas-claras-correcciones-adversariales.md)): borrar elimina la clave al momento, «Deshacer» se cierra con el siguiente cambio y se pausa mientras el teclado o el puntero están en él, y al cambiar de idioma la marca decimal de un monto escrito por el campo se adapta. La v05, `Aprobada` el 2026-12-10 por el propietario, como corrección posterior a CC-01 ([PEND-016](../exec-plans/tech-debt-tracker.md#pend-016--montos-limitados-y-otro-gasto-en-cuentas-claras)): el campo de monto solo admite números y centavos, sin sumas ni botón «+», y «+ Agregar otro gasto» se ve mejor. La v04, `Aprobada` el 2026-12-10 por indicación del propietario tras revisar `staging`: una sola moneda con el signo `$`, sin elegirla, y la lista de gastos con su concepto en el resumen ([Q12 y Q13 de CC-01](../exec-plans/completed/CC-01-cuentas-claras.md#cuestiones-pendientes)). La v03, `Aprobada` el 2026-12-10 por el propietario («Apruebo»), pasó la experiencia a un asistente por pasos ([Q11 de CC-01](../exec-plans/completed/CC-01-cuentas-claras.md#cuestiones-pendientes)). La v02, aprobada el 2026-12-09 («Vale, aprobado, continua») con D-C1 a D-C10, revisó la v01 del 2026-12-02 contra `staging` en `98a98f9`; el contrato funcional, el cálculo y las decisiones no cambian en la v03. |
| Fuente | «Cuentas claras · All Square — definición de producto: experiencia», borrador v01 del 2026-12-02 aportado por el propietario. **No está en el repositorio** (Sopesa y Minifoto sí guardan la suya). El propietario aprueba la v02 sin aportarla: esta ficha es la fuente del contrato, y si se aporta la definición se guarda junto a ella ([Q1 de CC-01](../exec-plans/completed/CC-01-cuentas-claras.md#cuestiones-pendientes)). |
| Responsable y plan | Propietario de MiMiniApp. [ExecPlan CC-01](../exec-plans/completed/CC-01-cuentas-claras.md), `Aceptado` el 2026-12-10. Correcciones de la v06 en [CC-02](../exec-plans/completed/CC-02-cuentas-claras-correcciones-adversariales.md), `Aceptado` el 2026-12-18. Enlace «Empezar unas nuevas» de la v07 en [PEND-018](../exec-plans/tech-debt-tracker.md#pend-018--empezar-unas-cuentas-nuevas-desde-los-pagos), aceptado el mismo día. |
| Nombre y slug propuestos | Cuentas claras (ES), All Square (EN), `cuentas-claras`. Categoría `calculator`. Presentación `focused`, como las otras cuatro miniapps (ADR-MMA-023). |
| Decisión técnica | [ADR-MMA-029](../design-docs/index.md#registro), `Aprobada` el 2026-12-09: guardado en el navegador, ejemplos por identificador y resumen compartido como texto. |

Al cerrar una cena o un viaje, una persona registra quiénes estaban, qué puso cada quien y a quién le tocaba cada gasto. La herramienta muestra en vivo el mínimo de pagos para quedar a mano y de dónde sale cada monto. El resultado se puede copiar al chat del grupo.

## Contrato funcional

### Entradas y límites

| Entrada | Regla propuesta |
| --- | --- |
| Personas | De 2 a 15, en orden de alta estable. Enter agrega y mantiene el foco en el campo. Los nombres iguales piden una distinción, como «Ana G.». Desde la v06, un nombre se guarda en forma Unicode normal (NFC) y sin caracteres invisibles de formato ni de dirección, y dos nombres que se ven iguales cuentan como iguales. Después de escribirlos se eligen con fichas que conservan el nombre accesible. |
| Moneda | Una sola, con el signo `$` y sin elegirla: la app no pregunta ni infiere de qué país es el grupo. Admite centavos opcionales ([D-C3 y D-C10](#formato-de-montos-y-lectura-d-c10)). |
| Monto | Hasta $100,000,000 por entrada. Un solo monto por campo, sin sumas: varios montos se anotan como varios gastos. Una aportación vacía equivale a cero. Un gasto guardado requiere un monto mayor que cero. |
| Una cuenta | Una aportación por persona. El total se reparte entre todas. Enter pasa al siguiente monto. |
| Varios gastos | Hasta 100 gastos. Requiere pagador, monto y al menos una persona a quien le toque el gasto. El concepto es opcional. Se precarga a todos como participantes y se sugiere el último pagador al agregar otro gasto. La selección de un gasto guardado queda fija hasta editarlo. |

Ambos recorridos comparten las personas y conservan sus propios gastos, aportaciones y pagos marcados. Cambiar de recorrido cambia el cálculo activo. Agregar una persona la incorpora al reparto de Una cuenta y a los nuevos gastos por defecto. Los gastos guardados conservan su lista de participantes.

Una entrada incompleta o inválida muestra una indicación junto al campo. El total conserva la última cifra válida mientras se edita y el resumen espera a que se resuelva la entrada. Un monto al menos 100 veces mayor que la mediana de las otras aportaciones o gastos positivos se señala al salir del campo con «Ese monto se ve raro. ¿Lo revisas?», sin bloquear el cálculo.

Quitar una persona quita su aportación y los gastos que pagó, y la retira del reparto de los demás gastos. Si alguno queda sin participantes, se muestra para corregir y queda fuera del cálculo hasta que se asigne. Los pagos marcados que incluyen a esa persona se quitan de los dos recorridos. Al borrar una persona, un gasto o las cuentas completas, «Deshacer» restaura el estado anterior durante seis segundos y el aviso indica qué se quitó. Desde la v06, cualquier otro cambio cierra el aviso, para que deshacer no se lleve lo que se anotó después, y la cuenta atrás se pausa mientras el foco del teclado está en «Deshacer» o el puntero sobre el aviso.

### Formato de montos y lectura (D-C10)

Enmendada en la v04 (2026-12-10). La v02 hacía seguir el formato a una de siete monedas elegidas; tras revisar `staging`, el propietario pide una sola moneda con el signo `$` («vamos por lo seguro»). La [norma de idioma](../standards/LANGUAGE.md#cuestiones-abiertas) conserva la coma decimal de Receta a medida (D6 de ES-01), y Cuentas claras la sigue en español:

| Idioma | Formato | Ejemplos |
| --- | --- | --- |
| ES | Signo delante, punto de miles y coma decimal | `$1.200`, `$1.234,50` |
| EN | Signo delante, coma de miles y punto decimal | `$1,200`, `$1,234.50` |

* Los centavos son opcionales, hasta dos; un monto entero se escribe sin ellos: «$1.200».
* El signo acompaña al total, a cada pago, a los campos de monto y al resumen. No se escribe código de país ni nombre de moneda.
* **Campo limitado (v05).** El campo de monto solo deja escribir dígitos y una marca decimal con hasta dos decimales; cualquier otro carácter no se escribe. El punto y la coma valen como marca decimal, porque el teclado numérico del celular muestra uno u otro según su región, y el campo la muestra con la del idioma. Si después de una marca hay tres dígitos o más, era un separador de miles y se quita: escribir o pegar «1.200» deja «1200»; «12.50» deja «12,50» en español. Con varias marcas, solo la última puede ser decimal. La parte entera admite hasta nueve dígitos.
* **Lectura estricta.** Lo que llega al cálculo se lee con el formato del idioma. Un texto guardado que no lo cumpla muestra un error junto al campo con el formato correcto desde que se llega a él, por ejemplo «Escribe los centavos con coma, sin separar miles: 1234,50», y nunca se reinterpreta. Si es la propina fija, el enlace de la propina lo indica.
* **Cambio de idioma (v06).** Un monto que el propio campo pudo escribir (dígitos y una sola marca con hasta dos decimales) no es ambiguo: al recuperar las cuentas en el otro idioma, su marca pasa a la de ese idioma. «1234,50» escrito en español se lee «1234.50» en inglés. Cualquier otro texto sigue la lectura estricta. Las sumas como `350+120` guardadas antes de la v05 se convierten en su total al recuperar las cuentas.
* Las cuentas guardadas con la versión anterior se convierten al recuperarlas: los montos de las monedas sin centavos (COP y CLP) pasan a centavos, y las demás conservan sus cifras.

### Reparto y pagos

1. **Importes enteros.** Cada importe se convierte al leerlo a centavos enteros. Con los límites, las sumas quedan por debajo de 10¹³ y dentro de los enteros seguros de JavaScript. Los productos intermedios de las proporciones (aportación × cuota) sí superan 2⁵³, así que se calculan con `BigInt` y solo el resultado vuelve a número. «Total» y «Repartido» coinciden y la suma de las diferencias entre lo que se puso y lo que tocaba es cero.
2. **Centavos visibles.** Dividir cada gasto entre sus participantes. Repartir el residuo de a una unidad mínima en el orden de las personas. Mostrar quién recibe cada unidad extra en el desglose. Con $100 entre Ana, Beto y Carla, les tocan $33,34, $33,33 y $33,33.
3. **Propina opcional en Una cuenta (D-C5).** Las aportaciones base excluyen la propina. Seleccionar 10 %, 15 % o monto fijo e indicar quién la puso. El porcentaje se calcula sobre el total base y se redondea a la unidad mínima más cercana, con los empates hacia arriba. La parte de propina de cada persona es su parte del total con propina menos su parte del total base, de modo que el total final conserva un único orden de reparto. Si el total base es 100 MXN entre tres, con 10 % les tocan 36.67, 36.67 y 36.66 MXN. Por el redondeo, la propina queda en 3.33, 3.34 y 3.33: el desglose lo explica («Por redondeo, a Beto le toca un centavo más de propina»).
4. **Pagos antes de simplificar.** Cada participante le devuelve al pagador la parte que le tocó en cada gasto, salvo cuando es quien pagó. En Una cuenta, recorrer las aportaciones en orden de lista. Para cada aportación, asignar una parte a cada integrante en proporción a su cuota base que aún no se ha asignado. Repartir las unidades mínimas sobrantes por mayor residuo y desempatar por orden de lista. La propina usa su propio pagador y sus partes. Contar una flecha por par con el mismo origen y destino, después de sumar sus montos. Las direcciones opuestas cuentan por separado.
5. **Mínimo exacto.** Repartir las diferencias distintas de cero en la mayor cantidad posible de grupos independientes cuyas diferencias sumen cero. El mínimo es la cantidad de personas con diferencia distinta de cero menos la cantidad de grupos. Elegir siempre la misma solución ante empates y comprobar que las flechas llevan las diferencias a cero. El detalle de persona y pago reconcilia lo que puso, lo que le tocó, los pagos registrados y lo que queda por poner o recibir.
6. **Pagado (D-C7).** Marcar un pago lo registra por persona y monto en el recorrido activo. Queda visible y se puede desmarcar. Si se editan los gastos, las transferencias registradas siguen contando y el cálculo vuelve a minimizar únicamente los pagos pendientes. La comparación con los pagos sin simplificar corresponde al cálculo antes de registrar pagos. Al quedar todas las diferencias en cero, mostrar «Listo, quedaron a mano».

### Persistencia y privacidad

Todo el cálculo ocurre en el navegador. La app opera gratis y sin cuenta, analítica, publicidad, servicios externos ni movimientos de dinero. No hace ninguna petición de red durante el recorrido. Según [ADR-MMA-029](../design-docs/index.md#registro), aprobado el 2026-12-09:

* **Guardado (D-C1).** `localStorage`, en la clave propia `miminiapp.cuentas-claras.v1`, para poder seguir un viaje al día siguiente. Guarda personas, moneda, los dos recorridos, pagos marcados y la fecha del último cambio. Solo escribe cuando la persona anota algo; visitar la página no guarda nada. Los ejemplos y el estado temporal de deshacer viven en memoria.
* **Aviso y borrado.** Junto a las cuentas se lee «Se guardan solo en este navegador» con la acción «Borrar estas cuentas». Desde la v06, borrar (y «Empezar unas nuevas», que desde la v07 también está en el paso de pagos) elimina la clave al momento; «Deshacer», durante seis segundos, la vuelve a escribir desde la memoria. Así, recargar o cerrar la pestaña después de borrar no recupera nada.
* **Caducidad.** Al abrir la app, unas cuentas sin cambios durante más de 30 días se borran sin mostrarse. En un dispositivo compartido, los nombres y montos de un grupo no quedan a la vista indefinidamente.
* **Recuperación.** Al regresar se ofrecen «Seguir con estas cuentas» y «Empezar unas nuevas». Lo recuperado se valida con un esquema cerrado, con los límites de montos de esta ficha y una fecha de último cambio que no esté en el futuro; si no es válido, se descarta, se borra la clave y se avisa «No se pudieron recuperar las cuentas guardadas». Cambiar de idioma conserva las cuentas.
* **Fallo.** Si guardar, leer o borrar falla, la app sigue en memoria y avisa «Tu navegador no permite guardar estas cuentas. Se conservarán mientras esta página siga abierta».
* **Varias pestañas.** No se sincronizan; prevalece la última que guarda. Es un límite declarado.
* **Ejemplos por URL (D-C4).** Las rutas ES/EN aceptan solo `?ejemplo=cena` o `?ejemplo=viaje`. Al cargar el ejemplo se retira el parámetro de la URL, como en Sopesa (ADR-MMA-027). Un identificador desconocido abre el recorrido normal. Nada del grupo va en la consulta, el fragmento, la ruta ni el título.
* **Compartir (D-C2).** El resumen sale como texto plano, solo por acción explícita: «Copiar» al portapapeles y «Compartir» con el menú nativo si el dispositivo admite texto, con el aviso «La app que elijas recibirá el resumen con nombres y montos». Si no se puede copiar ni compartir, el resumen queda seleccionable. Cancelar el diálogo conserva el estado.

## Experiencia

**Asistente por pasos (v03).** Un paso por pantalla, para que en el celular no haga falta desplazarse:

1. **¿Quiénes estaban?** Un campo para los nombres, sus fichas y «Ver un ejemplo».
2. **¿Cómo pagaron?** Las opciones «Una cuenta» y «Varios gastos», cada una con su explicación. Desde la v04 no se elige moneda.
3. **Montos.** En Una cuenta, persona por persona («¿Cuánto puso Marta?»): Enter pasa a la siguiente y una fila de nombres con su monto permite volver a cualquiera. En Varios gastos, la lista de gastos y «+ Agregar otro gasto», que abre el formulario; sin gastos, el formulario se abre directamente. Al guardar un gasto, el aviso «Gasto guardado.» y el foco en «+ Agregar otro gasto» invitan a anotar el siguiente. Debajo, en vivo, el total y la cantidad de pagos.
4. **Pagos.** Total, mapa de pagos, lista de pagos y «Copiar resumen» como acción principal. Los saldos, el desglose y el redondeo están en «Ver detalle». Debajo de la lista, el enlace «Empezar unas nuevas» borra las cuentas como al regresar y lleva al paso 1; su «Deshacer» vuelve a los pagos (v07). No aparece en los ejemplos, que tienen «Salir del ejemplo».

Arriba, «Atrás», «Paso n de 4» y una barra de progreso; las acciones del paso quedan abajo, al alcance del pulgar, salvo que con texto grande o pantallas bajas ocupen más de un cuarto de la pantalla. Al cambiar de paso, el foco va al título o al campo del paso y la tarjeta se alinea arriba solo si no cabe. En el ejemplo, una franja compacta permite cambiar entre «La cena» y «El viaje» o salir. En computadora se usa el mismo asistente, centrado; en los pagos, el mapa queda junto a la lista. Cada paso cabe sin desplazamiento a 393 × 851 y a 1440 × 900. Probar teclado numérico, Enter, foco al agregar o deshacer y dianas de 48 px. Los campos de monto no tienen botón «+» (v05). Un doble clic o un doble toque en un botón actúa una sola vez, porque lo que había bajo el puntero puede haberse movido (v06). Cuando vence «Deshacer» con el foco en él, el foco pasa al campo o al título del paso.

Las fichas y barras centradas identifican a cada persona y lo que le toca poner o recibir con texto. Usar los temas de MiMiniApp, coral suave y lima, Space Grotesk con cifras tabulares y DM Sans para ayudas.

**Movimiento.** Cuando aparece el resultado, las flechas pasan del enredo al mínimo en unos 400 ms, solo con `transform` y `opacity` ([FE-M06](../standards/FRONTEND.md#matriz-de-adopción-y-conflictos-de-i1)): las flechas sin simplificar se desvanecen mientras las mínimas entran, sin deformar trazos. El espacio del resultado está reservado: nada salta de posición en ningún fotograma, como corrigió Receta a medida en PEND-012. El resultado y sus acciones ya están disponibles durante la transición. Con movimiento reducido se muestra el resultado directamente. La lista es la representación accesible de los pagos y el cierre aparece con un fundido suave.

### Textos de referencia ES / EN

En la interfaz, las comillas son “ ” según la norma de idioma.

| Uso | ES | EN |
| --- | --- | --- |
| Título del descriptor | Cuentas claras | All Square |
| Descripción en el catálogo y la página | Reparte gastos con el mínimo de pagos. | Split expenses with the fewest payments. |
| Arranque | ¿Quiénes estaban? · Ver un ejemplo | Who was there? · See an example |
| Pasos | Paso 2 de 4 · Atrás · Siguiente · Ver pagos · Ver detalle | Step 2 of 4 · Back · Next · See payments · See details |
| Forma de pago | Una cuenta · Varios gastos | One bill · Several expenses |
| Saldo | le toca poner · le toca recibir · ya están a mano | owes · gets back · already square |
| Pago | Fer le paga $200 a Ana | Fer pays Ana $200 |
| Gasto en el resumen | Luis pagó $1.200 · gasolina | Luis paid $1,200 · gas |
| Otro gasto | + Agregar otro gasto · Gasto guardado. | + Add another expense · Expense saved. |
| Monto raro | Ese monto se ve raro. ¿Lo revisas? | That amount looks off. Want to check it? |
| Cierre | Listo, quedaron a mano. | Done, you're all square. |
| Guardado | Se guardan solo en este navegador. · Borrar estas cuentas | Saved only in this browser. · Delete these accounts |
| Empezar de nuevo (recuperación y pagos) | Empezar unas nuevas · Empezaste unas cuentas nuevas. | Start new ones · You started new accounts. |

La ficha v01 proponía además un título y una descripción propios para el enlace compartido («Cuentas claras — reparte gastos sin enredos»). El descriptor de miniapps solo tiene `title` y `description`, que usan el catálogo y la página. Un texto distinto para el enlace requeriría cambiar el contrato de la plataforma, así que queda fuera de esta versión.

### Demostración

| Ejemplo | Valores | Resultado esperado |
| --- | --- | --- |
| `cena` | Ana 400, Beto 300, Carla 200, Dani 200, Eli 100, Fer 0. | Total $1.200, $200 por persona. Fer → Ana 200 y Eli → Beto 100. Carla y Dani ya están a mano. |
| `viaje` | Ana 2.400 de hospedaje, Luis 1.200 de gasolina y Marta 800 del súper. Cada gasto se reparte entre esas tres personas y Pablo. | Total $4.400, con nueve flechas antes de simplificar. Los tres pagos mínimos son Pablo → Ana 1,100, Marta → Ana 200 y Marta → Luis 100. |

«Ver un ejemplo» abre los pagos de `cena` con datos ficticios en un espacio editable propio, en memoria. Volver a las cuentas recupera lo que la persona venía anotando. El video de cada demo, fuera de este plan, enlaza a su ejemplo fijo.

El texto copiado incluye total y parte por persona si aplica, en Varios gastos la lista de gastos con quién pagó, cuánto y su concepto (D-C11), pagos pendientes con «le paga» y quienes ya están a mano. Se valida en texto plano y sin emojis.

## Encaje con MiMiniApp

* Módulo autocontenido en `src/miniapps/cuentas-claras/`, según la [guía de miniapps](../guides/miniapps.md). Solo cambian del resto del sitio su entrada en el registro, su diccionario en la prueba de español neutro y el propietario de su icono en `scripts/publication/public-assets.json`.
* **Icono (D-C9).** Lo prepara el agente como SVG local en la familia de siluetas de la [enmienda del 2026-12-03](../design-docs/index.md#enmienda-del-2026-12-03--iconos-de-receta-y-sopesa-y-contraste-en-oscuro): forma violeta sin fondo, una zona blanca grande y un acento lima, con `id` internos prefijados. El propietario puede sustituirlo. La maqueta puede usar el monograma de reserva.
* Con `publishedAt`, la app pasa a ser la más reciente del catálogo y toma la etiqueta «Nueva» durante 30 días, que hoy tiene Minifoto.

## Exclusiones

Edición compartida o sincronización entre personas, cuotas o proporciones personalizadas, elegir o convertir monedas, movimientos de dinero, cuentas de usuario, servicios externos, dependencias nuevas, título propio del enlace compartido, videos de las demos y producción.

## Decisiones para la primera versión

Aprobadas el 2026-12-09 por el propietario junto con la ficha v02. D-C1, D-C2 y D-C4 forman ADR-MMA-029.

| Decisión | Resolución aprobada |
| --- | --- |
| D-C1 · Persistencia | `localStorage` propio, aviso y borrado visibles, caducidad a los 30 días sin cambios, validación al recuperar y alternativa en memoria. ADR-MMA-029. |
| D-C2 · Compartir | Resumen de texto por portapapeles o menú nativo, como acción explícita. La edición compartida queda para una decisión posterior. ADR-MMA-029. |
| D-C3 · Monedas | Enmendada en la v04: una sola moneda con el signo `$`, sin elegirla. La v02 tenía siete monedas elegidas explícitamente. |
| D-C4 · Enlaces | Identificadores fijos `cena` y `viaje`, retirados de la URL al cargarse; sin datos del grupo en la URL. ADR-MMA-029. |
| D-C5 · Propina | En Una cuenta, con 10 %, 15 % o monto fijo y un pagador explícito. |
| D-C6 · Repartos desiguales | Incluir o quitar personas por gasto. Proporciones editables y cuotas personalizadas quedan fuera de esta versión. |
| D-C7 · Pagos hechos | Registrar y desmarcar los pagos sin perderlos al editar otros montos. |
| D-C8 · Nombre y slug | Cuentas claras / All Square, `cuentas-claras`. |
| D-C9 · Icono | SVG preparado por el agente en la familia de siluetas; el propietario puede sustituirlo. |
| D-C10 · Formato de montos | Enmendada en la v04: `$1.234,50` en ES y `$1,234.50` en EN, centavos opcionales y lectura estricta sin reinterpretar separadores. Nota en la norma de idioma. Enmendada en la v05: un solo monto por campo, sin sumas, y un campo que solo deja escribir números y centavos. Enmendada en la v06: al cambiar de idioma, la marca decimal de un monto que el campo pudo escribir pasa a la del idioma. |
| D-C11 · Conceptos en el resumen | Añadida en la v04: en Varios gastos, el resumen lista cada gasto con quién pagó, cuánto y su concepto, si lo tiene. |

## Aceptación y evidencia prevista

| ID | Criterio observable | Comprobación prevista |
| --- | --- | --- |
| CC-A01 | Todas las cuentas cuadran: total igual a repartido, diferencias que suman cero y residuos visibles, también con importes extremos. | Unitarias de tabla y de propiedades con expectativas calculadas aparte, incluidos los límites que exigen `BigInt`. |
| CC-A02 | Los pagos son mínimos y siempre los mismos ante empates; los dos ejemplos dan los resultados de la tabla. | Comparación con una búsqueda exhaustiva independiente en grupos pequeños, determinismo y medición con 15 personas y 100 gastos. |
| CC-A03 | Montos: decimales, formato por idioma, campo que solo deja escribir números y centavos, errores de separador sin reinterpretar en lo guardado salvo la marca decimal al cambiar de idioma (v06), límites y aviso de monto raro. | Unitarias de lectura y formato; componentes ES/EN. |
| CC-A04 | Los dos recorridos conservan sus datos y actualizan los pagos al agregar, quitar o editar personas y gastos, con gastos sin participantes y «Deshacer». | Componentes y E2E ES/EN. |
| CC-A05 | Los pagos marcados se registran, se desmarcan, sobreviven a las ediciones y llevan a «Listo, quedaron a mano». | Unitarias y componentes. |
| CC-A06 | Guardado: recuperación tras recargar o cambiar de idioma, datos inválidos o fuera de los límites, caducidad, almacenamiento bloqueado, borrado inmediato con «Deshacer», «Empezar unas nuevas» desde los pagos y ejemplo que no toca las cuentas. | E2E con el almacenamiento inspeccionado y bloqueado. |
| CC-A07 | Ejemplos por URL: `cena` y `viaje` abren su ejemplo y el parámetro desaparece; un identificador desconocido no hace nada; nada del grupo en URL ni título. | E2E ES/EN. |
| CC-A08 | El resumen se entiende en el chat: texto plano completo, copia, menú nativo simulado, cancelación y alternativa seleccionable. | Componentes y E2E. |
| CC-A09 | Se usa con una mano y se entiende sin color ni movimiento: 48 px, teclado y Enter, foco, 320 px y texto al 200 % sin desplazamiento lateral, claro y oscuro, movimiento reducido y axe. Lector de pantalla y celulares físicos con el propietario. | E2E y revisión manual; lo no comprobado queda como límite declarado. |
| CC-A10 | Movimiento y rendimiento: solo `transform` y `opacity`, sin saltos de posición, actualización visible en menos de 100 ms e INP de hasta 200 ms con CPU 4×. Una cena de seis en menos de 60 s y un viaje de cuatro con 10 gastos en unos 3 min, en la revisión del propietario. | Medición en Chromium con CPU 4× y recorrido cronometrado. |
| CC-A11 | Privacidad: ninguna petición de red y ninguna escritura fuera de la clave propia. | E2E con registro de red y almacenamiento. |
| CC-A12 | Integración: rutas ES/EN, catálogo, icono, carga aislada del módulo, build selectivo que lo excluye si no se elige y las demás miniapps sin cambios. | `npm run verify`, CI y `staging` tras el merge humano. |

## Historial

| Fecha | Versión | Actor | Cambio |
| --- | --- | --- | --- |
| 2026-12-02 | v01 `Borrador` | Codex | Ficha preparada a partir de la definición de experiencia del propietario. |
| 2026-12-09 | v02 `Borrador` | Claude Code | Revisión contra `staging` en `98a98f9`: fuente ausente señalada; mínimo de dos personas; formato y lectura de montos por moneda (D-C10); `BigInt` para los productos intermedios; explicación del redondeo de la propina; guardado con aviso, borrado y caducidad; parámetro de ejemplo retirado de la URL; compartir dentro de ADR-MMA-029; animación limitada a `transform` y `opacity` y sin saltos; icono en la familia de siluetas; presentación `focused`; título del enlace fuera de alcance; criterios con identificador. |
| 2026-12-09 | v02 `Aprobada` | Propietario | «Vale, aprobado, continua», en respuesta a la petición de aprobar la ficha v02, ADR-MMA-029, D-C10 y el plan CC-01 y autorizar I1. Registrado por Claude Code. |
| 2026-12-10 | v03 `Aprobada` | Propietario | «Apruebo», en respuesta a la petición de aprobar la dirección de asistente por pasos (Q11) como resultado visual de I1 (Q7), actualizar la ficha y empezar I2. Cambia §Experiencia (cuatro pasos, acciones abajo, mismo asistente en computadora, saldos en «Ver detalle») y los textos de arranque y de pasos. Sin cambios en el contrato funcional, el cálculo ni las decisiones. Prototipo en `262075b` y `3dcbf24`. Registrado por Claude Code. |
| 2026-12-10 | v04 `Aprobada` | Propietario | Tras revisar `staging`, el propietario pide una moneda propia de la app y luego, «mejor vamos por lo seguro. Utilicemos el signo del dolar solamente», descartando la moneda ficticia propuesta; y pide ver el concepto de cada gasto «al menos para el resumen final». Cambian D-C3 y D-C10, se añade D-C11 y cambian §Entradas, §Formato, §Experiencia (paso 2), los textos de referencia, la demostración y las exclusiones. Registrado por Claude Code. |
| 2026-12-10 | v05 `Aprobada` | Propietario | Tras probar `staging`, el propietario señala que el botón «+» del monto añade un «+» al campo, que no logra agregar varios gastos y que el campo admite texto: «Necesito campos que estén limitados a lo que debería escribirse». Varios gastos sí se podían agregar, pero «Agregar gasto» pasaba desapercibido. Aprueba las tres propuestas recomendadas: quitar «+» y las sumas, limitar el campo a números y centavos, y hacer más claro «+ Agregar otro gasto». Cambian D-C10, §Entradas, §Formato, §Experiencia (paso 3), los textos de referencia y CC-A03. Corrección posterior a CC-01 registrada como PEND-016. Registrado por Claude Code. |
| 2026-12-18 | v06 `Aprobada` | Propietario | Tras las pruebas adversariales del 2026-12-18 (diez fallas confirmadas en local y en `staging`), el propietario responde «Si, corrigelo» a «¿Corrijo las 10 en CC-02, en esa rama nueva, con la opción A en C4 y la pausa en C6, o solo lo que no cambia la ficha?». Cambian §Entradas (nombres normalizados), el «Deshacer» del contrato (se cierra con otro cambio y se pausa con el foco o el puntero), §Formato (error al llegar, propina marcada y marca decimal al cambiar de idioma, opción A), §Persistencia (borrado inmediato y límites al recuperar), §Experiencia (doble clic y foco al vencer «Deshacer»), D-C10, CC-A03 y CC-A06. Plan [CC-02](../exec-plans/completed/CC-02-cuentas-claras-correcciones-adversariales.md). Registrado por Claude Code. |
| 2026-12-18 | v07 `Aprobada` | Propietario | Al revisar `staging`, el propietario señala que no hay una forma clara de empezar un cálculo nuevo: «No hay forma de resetear la información por ningún lado». Entre tres ubicaciones, elige «Al final de los pagos». Cambian §Experiencia (paso de pagos), el aviso y borrado de §Persistencia, los textos de referencia y CC-A06. Corrección sin ExecPlan, [PEND-018](../exec-plans/tech-debt-tracker.md#pend-018--empezar-unas-cuentas-nuevas-desde-los-pagos). Registrado por Claude Code. |
