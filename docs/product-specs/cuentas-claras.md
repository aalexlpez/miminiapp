# Cuentas claras · All Square

## Identificación y propósito

| Campo | Valor |
| --- | --- |
| Estado | Ficha funcional v01 en `Borrador`, 2026-12-02. El propietario identifica Cuentas claras como nueva miniapp y pide una rama desde `staging`. |
| Fuente | «Cuentas claras · All Square — definición de producto: experiencia», borrador v01 del 2026-12-02 aportado por el propietario. |
| Responsable y plan | Propietario de MiMiniApp. [Propuesta CC-01](../exec-plans/active/CC-01-cuentas-claras.md). |
| Nombre y slug propuestos | Cuentas claras (ES), All Square (EN), `cuentas-claras`. Categoría `calculator`. |

Al cerrar una cena o un viaje, una persona registra quiénes estaban, qué puso cada quien y a quién le tocaba cada gasto. La herramienta muestra en vivo el mínimo de pagos para quedar a mano y de dónde sale cada monto. El resultado se puede copiar al chat del grupo.

## Entradas y edición

| Entrada | Regla propuesta |
| --- | --- |
| Personas | Hasta 15, en orden de alta estable. Enter agrega y mantiene el foco en el campo. Los nombres iguales piden una distinción, como «Ana G.». Después de escribirlos se eligen con fichas que conservan el nombre accesible. |
| Moneda | Selección explícita antes del primer monto, sin inferir ubicación. MXN, COP, ARS, CLP, PEN, USD y EUR. CLP y COP se proponen sin centavos. Mostrar código y formato del grupo. La moneda se puede cambiar con ambos recorridos vacíos. |
| Monto | Hasta 100,000,000 unidades de la moneda por entrada. El campo admite sumas como `350+120`, con el separador decimal correspondiente y sin agrupadores de miles. Una aportación vacía equivale a cero. Un gasto guardado requiere un monto mayor que cero. |
| Una cuenta | Una aportación por persona. El total se reparte entre todas. Enter pasa al siguiente monto. |
| Varios gastos | Hasta 100 gastos. Requiere pagador, monto y al menos una persona a quien le toque el gasto. El concepto es opcional. Se precarga a todos como participantes y se sugiere el último pagador al agregar otro gasto. La selección de un gasto guardado queda fija hasta editarlo. |

Ambos recorridos comparten las personas y la moneda y conservan sus propios gastos, aportaciones y pagos marcados. Cambiar de recorrido cambia el cálculo activo. Agregar una persona la incorpora al reparto de Una cuenta y a los nuevos gastos por defecto. Los gastos guardados conservan su lista de participantes.

Una entrada incompleta o inválida muestra una indicación junto al campo. El total conserva la última cifra válida mientras se edita y el resumen espera a que se resuelva la entrada. Un monto al menos 100 veces mayor que la mediana de las otras aportaciones o gastos positivos se señala al salir del campo con «Ese monto se ve raro. ¿Lo revisas?», sin bloquear el cálculo.

Quitar una persona quita su aportación y los gastos que pagó, y la retira del reparto de los demás gastos. Si alguno queda sin participantes, se muestra para corregir y queda fuera del cálculo hasta que se asigne. Los pagos marcados que incluyen a esa persona se quitan de los dos recorridos. Al borrar una persona, un gasto o las cuentas completas, «Deshacer» restaura el estado anterior durante seis segundos y el aviso indica qué se quitó.

## Reparto y pagos

1. **Importes enteros.** Convertir cada importe al leerlo a centavos o unidades enteras, según la moneda. Los límites mantienen las sumas dentro del intervalo de enteros seguros. Usar aritmética entera para las proporciones. «Total» y «Repartido» coinciden y la suma de las diferencias entre lo que se puso y lo que tocaba es cero.
2. **Centavos visibles.** Dividir cada gasto entre sus participantes. Repartir el residuo de a una unidad mínima en el orden de las personas. Mostrar quién recibe cada unidad extra en el desglose. Con 100 MXN entre Ana, Beto y Carla, les tocan 33.34, 33.33 y 33.33 MXN.
3. **Propina opcional en Una cuenta (D-C5).** Las aportaciones base excluyen la propina. Seleccionar 10 %, 15 % o monto fijo e indicar quién la puso. El porcentaje se calcula sobre el total base y se redondea a la unidad mínima más cercana, con los empates hacia arriba. La propina se divide proporcionalmente a las partes iguales antes del redondeo. La parte de propina de cada persona es su parte del total con propina menos su parte del total base. Así el total final conserva un único orden de reparto. Si el total base es 100 MXN entre tres, con 10 % les tocan 36.67, 36.67 y 36.66 MXN, respectivamente.
4. **Pagos antes de simplificar.** Cada participante le devuelve al pagador la parte que le tocó en cada gasto, salvo cuando es quien pagó. En Una cuenta, recorrer las aportaciones en orden de lista. Para cada aportación, asignar una parte a cada integrante en proporción a su cuota base que aún no se ha asignado. Repartir las unidades mínimas sobrantes por mayor residuo y desempatar por orden de lista. La propina usa su propio pagador y sus partes. Contar una flecha por par con el mismo origen y destino, después de sumar sus montos. Las direcciones opuestas cuentan por separado.
5. **Mínimo exacto.** Repartir las diferencias distintas de cero en la mayor cantidad posible de grupos independientes cuyas diferencias sumen cero. El mínimo es la cantidad de personas con diferencia distinta de cero menos la cantidad de grupos. Elegir siempre la misma solución ante empates y comprobar que las flechas llevan las diferencias a cero. El detalle de persona y pago reconcilia lo que puso, lo que le tocó, los pagos registrados y lo que queda por poner o recibir.
6. **Pagado (D-C7).** Marcar un pago lo registra por persona y monto en el recorrido activo. Queda visible y se puede desmarcar. Si se editan los gastos, las transferencias registradas siguen contando y el cálculo vuelve a minimizar únicamente los pagos pendientes. La comparación con los pagos sin simplificar corresponde al cálculo antes de registrar pagos. Al quedar todas las diferencias en cero, mostrar «Listo, quedaron a mano».

## Experiencia y demostración

Al llegar se ve «¿Quiénes estaban?», un campo, las opciones «Una cuenta» y «Varios gastos» y «Ver un ejemplo». En el celular, la lista, la comprobación de totales y los pagos son legibles en una columna, con las acciones de resumen al alcance del pulgar. En computadora, los gastos pueden quedar junto a lo que le toca a cada persona. Probar teclado numérico, Enter, foco al agregar o deshacer y dianas de 48 px. La suma debe poder escribirse o pegarse aunque el teclado numérico del dispositivo no muestre `+`.

Las fichas y barras centradas identifican a cada persona y lo que le toca poner o recibir con texto. Usar los temas de MiMiniApp, coral suave y lima, Space Grotesk con cifras tabulares y DM Sans para ayudas. Cuando aparece el resultado, las flechas pasan del enredo al mínimo en unos 400 ms. El resultado y sus acciones ya están disponibles durante la transición. Con movimiento reducido se muestra el resultado directamente. La lista es la representación accesible de los pagos y el cierre aparece con un fundido suave.

| Ejemplo | Valores | Resultado esperado |
| --- | --- | --- |
| `cena` | MXN. Ana 400, Beto 300, Carla 200, Dani 200, Eli 100, Fer 0. | Total 1,200 MXN, 200 por persona. Fer → Ana 200 y Eli → Beto 100. Carla y Dani ya están a mano. |
| `viaje` | MXN. Ana 2,400 de hospedaje, Luis 1,200 de gasolina y Marta 800 del súper. Cada gasto se reparte entre esas tres personas y Pablo. | Total 4,400 MXN, con nueve flechas antes de simplificar. Los tres pagos mínimos son Pablo → Ana 1,100, Marta → Ana 200 y Marta → Luis 100. |

«Ver un ejemplo» abre `cena` con datos ficticios en un espacio editable propio. Volver a las cuentas recupera lo que la persona venía anotando. Si se aprueba D-C4, las rutas ES/EN aceptan solo `?ejemplo=cena` o `?ejemplo=viaje` con los mismos datos, y un identificador desconocido abre el recorrido normal. El video de cada demo enlaza a su ejemplo fijo cuando esté disponible.

El texto copiado incluye total y parte por persona si aplica, pagos pendientes con «le paga» y quienes ya están a mano. Se valida en texto plano y sin emojis. «Compartir» usa la función del dispositivo si admite texto y muestra «La app que elijas recibirá el resumen con nombres y montos». Si el dispositivo no admite compartir o copiar, presentar el resumen seleccionable. Cancelar el diálogo de compartir conserva el estado.

Textos, metadatos y nombres accesibles completos en ES neutro y EN. La voz usa «le toca poner», «le toca recibir» y «ya están a mano». El catálogo muestra «Reparte gastos con el mínimo de pagos» y su equivalente en inglés. Para el enlace, la definición de experiencia propone el título «Cuentas claras — reparte gastos sin enredos» y la descripción «¿Quién le debe a quién? Anota lo que puso cada quien y resuélvelo con el mínimo de pagos. Gratis y sin cuenta».

## Persistencia y privacidad

Todo el cálculo ocurre en el navegador. El alcance comprende texto en el portapapeles o en el destino de compartir que la persona elija. Las URL llevan únicamente la ruta y, si se aprueba, el identificador público de un ejemplo. La app opera gratis y sin cuenta, analítica, publicidad, servicios externos ni movimientos de dinero.

Para continuar un viaje al día siguiente se propone `localStorage` versionado, en una clave propia y con borrado visible. Guardar personas, moneda, los dos recorridos y pagos marcados. Al regresar se ofrecen «Seguir con estas cuentas» y «Empezar unas nuevas». Si guardar falla, usar memoria y avisar «Tu navegador no permite guardar estas cuentas. Se conservarán mientras esta página siga abierta». Los ejemplos y el estado temporal de deshacer viven en memoria. [Propuesta para D-C1 y D-C4](../design-docs/index.md#registro).

## Decisiones para la primera versión

| Decisión del borrador de experiencia | Propuesta para revisión del propietario |
| --- | --- |
| D-C1 · Persistencia | `localStorage` propio, validación al recuperar, borrado y alternativa en memoria. |
| D-C2 · Compartir | Resumen de texto. La edición compartida queda para una decisión posterior. |
| D-C3 · Monedas | Las siete monedas de la tabla, elegidas explícitamente, con sus formatos y decimales. |
| D-C4 · Enlaces | Identificadores fijos `cena` y `viaje`; sin datos del grupo en la URL. |
| D-C5 · Propina | En Una cuenta, con 10 %, 15 % o monto fijo y un pagador explícito. |
| D-C6 · Repartos desiguales | Incluir o quitar personas por gasto. Proporciones editables y cuotas personalizadas quedan fuera de esta versión. |
| D-C7 · Pagos hechos | Registrar y desmarcar los pagos sin perderlos al editar otros montos. |
| D-C8 · Nombre y slug | Cuentas claras / All Square, `cuentas-claras`. |
| D-C9 · Icono | Usar el recurso local del propietario al incorporarlo al catálogo. La maqueta puede usar el monograma de reserva. |

## Aceptación y evidencia prevista

| Criterio observable | Comprobación prevista |
| --- | --- |
| Todas las cuentas cuadran y los pagos son mínimos | Pruebas unitarias de ambos ejemplos, redondeo, importes extremos, grupos con soluciones distintas, comparación con búsqueda exhaustiva independiente en grupos pequeños y medición con 15 personas. |
| Los dos recorridos conservan datos y actualizan los pagos | Componentes y navegador en ES/EN con entradas parciales, cambio de recorrido, adición, exclusión, edición, propina, pagos registrados y deshacer. |
| El resumen se entiende en el chat y la persona controla sus datos | Verificar texto copiado, alternativa manual, cancelación, URL de ejemplo, recarga, borrado, almacenamiento bloqueado y ausencia de peticiones externas. |
| Se puede usar con una mano y entender sin color ni movimiento | Revisar dianas, teclado abierto, foco, 320 px, formato 9:16 a 1080 × 1920, zoom 200 %, claro/oscuro, movimiento reducido, axe y lector de pantalla. |
| La experiencia responde con rapidez y deja leer el resultado | Medir una cena de seis en menos de 60 s, un viaje de cuatro con 10 gastos en unos 3 min, actualización visible en menos de 100 ms e INP de hasta 200 ms. Registrar condiciones y resultados en el plan. |
| El resto del sitio conserva su comportamiento | Ejecutar la regresión del catálogo, rutas, aislamiento de herramientas y publicación selectiva. |
