# RM-02 · Receta a medida · Experiencia móvil

**Estado** `En curso` · **Creado** 29 de noviembre de 2026 · **Actualizado** 30 de noviembre de 2026 · **Responsable de aprobación** Propietario de MiMiniApp.

**Rama y base** `feature/rm02-receta-a-medida` parte del staging `69e739ca283675ad79bfd450c8bddbe3cb8057e3`, árbol `47fcc7d188fd2655ff0d1a25369fa493012c8494`. El árbol coincide con la candidata `c1d36a9`. Esa es la base de la auditoría visual, hecha en Chromium en un solo contexto. Para I3, la rama se actualiza por fast-forward al staging `49f1180c30e41586a8b9a9d6df1bf82bee6e5ce9`, que incorpora I2.

**Autorización** El propietario solicita «vale, vamos a ejecutar la primera iteración». Tras recibir el prototipo y su evidencia, indica «Vamos con la segunda iteración». Verificada la publicación de I2, pide continuar y autoriza I3. Después de verificar cada entrega, pide continuar con I4, I5 e I6. El 30 de noviembre solicita añadir las iteraciones de cantidades visuales y autoriza I7 con «vamos con la siguiente iteración» después de recibir el plan actualizado. Tras la entrega de I7, autoriza I8 con «continua la siguiente iteración». Después de revisar la maqueta 2D del PNG, autoriza I9 y su publicación en staging.

**Iteración actual** I10, en curso. Controles de los ingredientes unificados y comprobados en local. Sigue pendiente la matriz física de I6.

## Autocrítica

| Prioridad | Observación | Efecto en uso |
| --- | --- | --- |
| Alta | Al copiar el bizcocho de 8 a 13 raciones, «Ingredientes copiados» se inserta debajo del botón. Reproducido en Chromium con movimiento reducido. A 459 × 620 px, el botón sube 38,4 px y los botones de raciones conservan su posición. A 393 × 850 px, con los controles en dos filas, el botón conserva su posición y el primer ingrediente baja 38,4 px. | La misma confirmación rompe la alineación o mueve la lista según el ancho. La prueba actual verifica que el mensaje aparece. Falta comprobar la posición de la acción y del contenido antes y después de copiar. |
| Alta | En la captura de 13 raciones, «Raciones que quiero» y «Copiar ingredientes» parecen formar un grupo, pero el botón de copia queda a la altura de la etiqueta y el mensaje junto al campo numérico. | La alineación sugiere una relación equivocada entre las raciones y la confirmación de copia. |
| Alta | Tras pegar siete líneas a 393 × 850 px, el encabezado del resultado empieza en el píxel 853 del documento. La fila de huevos empieza en el 1145. A 320 × 720 px, las posiciones son 973 y 1305. | El cálculo responde, pero la pantalla sigue ocupada por la entrada. Hay que bajar para descubrir la acción que distingue a la miniapp. |
| Alta | Tras pulsar «Ver resultado», el encabezado queda 51 px por encima del área visible a 393 px y 82 px a 320 px, en la prueba del recorrido. | La lista aparece antes que su explicación. El foco llega al título y el usuario pierde contexto visual sobre el factor y su base. |
| Alta | El ejemplo carga la receta completa. Los números son botones, pero la invitación para ajustar desde un ingrediente queda lejos de la primera cantidad. Ejemplo, reinicio, raciones y copia comparten peso visual. | La interfaz enseña a rellenar un formulario primero. El usuario debe inferir que tocar «3» abre el ajuste de toda la receta. |
| Media | Los contornos de los botones y campos dominan la vista. El violeta se repite en los controles y el lima queda concentrado en el factor. El vaso medidor todavía vive como icono aparte. | El producto carece de un gesto gráfico que una la identidad con la acción de medir. La revisión anterior resolvía la distribución, pero dejaba indefinidos el color, la respuesta al tacto y el carácter del resultado. |
| Media | La barra alterna entre posiciones fija y en flujo. La acción cambia de ubicación al empezar o terminar de escribir. | Al cerrar el teclado, copiar debe seguir siendo fácil de localizar y la barra debe dejar visible el elemento enfocado. |
| Media | A 13 raciones, «4⅞ huevos» va acompañado de «Bate un huevo y mide la parte necesaria». Para «1⅝ sobre», la ayuda pide medir una fracción sin indicar cuánto. El mismo nivel visual agrupa valores anteriores, indicaciones prácticas y avisos de revisión. | Las cantidades son correctas. La indicación deja por deducir cuántas piezas enteras usar y qué fracción medir. Con listas largas también cuesta distinguir qué requiere revisión. |
| Alta | Al ajustar medio bote de salsa de 8 a 11 raciones, `11/16` se parte en dos líneas en la captura móvil del propietario. Expresarlo como «un poco menos de tres cuartos» sigue exigiendo interpretar una fracción. | Mirando la fila cuesta decidir cuánto echar. La ampliación prueba qué entiende una persona al ver la parte que se usa y la que sobra. |

Primero se estabilizan los controles y las confirmaciones. El momento que merece trabajo de movimiento es tocar «3 huevos», escribir «2» y ver que toda la receta responde a ese ingrediente.

## Referencias y decisiones

- Cuadra tu Plato hace reconocible el patrón de pegar ingredientes y elegir raciones. Sirve para comprobar que la entrada de una receta propia sea clara al primer vistazo. [Cuadra tu Plato](https://cuadratuplato.com/escalar-recetas/).
- Dzzz distingue los modos por raciones e ingrediente y presenta las cantidades originales cerca de las ajustadas. En Receta a medida, el acceso por ingrediente sigue ocurriendo desde su fila y el encabezado indica qué ajuste está activo. [Dzzz Recipe Scaler](https://dzzz.ai/tools/recipe-scaler/).
- Paprika separa el momento de escalar de la lectura posterior de ingredientes. La propuesta toma de ahí la importancia de una lista fácil de consultar mientras se cocina, conservando el alcance de una calculadora. [Guía de Paprika para iOS](https://dev.paprikaapp.com/help/ios/).
- Apple recomienda movimiento breve que comunique causa y estado. Google Chrome documenta cómo respetar el movimiento reducido y limitar el trabajo de renderizado. La pulsación, el cambio de referencia y la copia tendrán respuestas visuales distintas. [Apple Motion](https://developer.apple.com/design/human-interface-guidelines/motion) · [Google Chrome Motion](https://github.com/GoogleChrome/modern-web-guidance-src/blob/main/guides/ui-behaviors/motion/guide.md).

## Dirección propuesta

### Una regla de cocina en el móvil

Las tres marcas del vaso medidor reaparecen junto al rendimiento. La cantidad queda como el elemento de mayor tamaño y el punto lima señala la referencia activa. La pantalla se reconoce por esa relación entre regla, cifra y gesto. Las graduaciones orientan la mirada durante el cambio. La medida exacta sigue escrita en números.

| Aplicación | Decisión inicial |
| --- | --- |
| Superficie | Marfil cálido `#F8F5EF` con tinta `#242136` para las cantidades y el texto. La lista se organiza con líneas finas y espacio, con el contraste concentrado en la cifra y el ingrediente. |
| Resumen y acción | Violeta oscuro `#2F1C59` en el resumen de rendimiento. Violeta `#5B35BC` para la acción principal y lavanda `#EDE6FE` en la fila que se está editando. |
| Referencia | Lima `#B9F65A` para el marcador de medida y el detalle de confirmación, acompañado de texto o símbolo. El texto sobre lima usa tinta oscura. |
| Modo oscuro | Superficie ciruela `#242033`, selección `#352B4B` y texto claro `#F7F3FF`. Replicar la jerarquía de la paleta en claro. |
| Tipografía | Space Grotesk tabular para cantidades y raciones, con tamaño y peso suficientes para leer a distancia. DM Sans para acciones, unidades, ingredientes y ayudas. |

Las parejas de texto de la paleta preliminar se comprobaron en valores sRGB. Blanco sobre el violeta de la acción da 7,84:1 y tinta sobre marfil da 14,34:1. I1 contrasta también bordes, foco, mensajes y estados reales del prototipo.

### Cómo responde al toque

| Momento | Respuesta propuesta | Qué comunica |
| --- | --- | --- |
| Tocar «3 huevos» | La superficie interior del control se hunde 1 px durante 80–100 ms. Se abre «Tengo…» en la fila con entrada numérica y unidad visible. En puntero preciso, el hover anticipa ese control con color. | La fila es interactiva. Su área táctil y su foco se quedan en el mismo sitio. |
| Escribir «2» | Las cantidades se actualizan en el acto. La cifra puede cambiar con un fundido breve, dentro de un ancho estable. La previsualización identifica su estado y mantiene el dato confirmado disponible. | Se ve qué cambia mientras se escribe. Se muestran cantidades reales de la receta. |
| Confirmar «Usar cantidad» | En 160–220 ms, un punto lima aparece junto a «2 huevos» y se ilumina la marca equivalente en el resumen. «Según 2 huevos» y «Rinde ≈ 5,3 raciones» quedan visibles. | La fila que se tocó es la referencia de toda la lista. |
| Copiar | El botón responde al toque. Tras el éxito, el texto transita a «✓ Copiado» en la misma caja y el anuncio se hace una vez. El foco, el tamaño del botón y la posición de la lista se conservan. | El portapapeles ya contiene el resultado. |

En movimiento reducido, cada estado conserva su texto, forma y contraste. La respuesta al toque es local y funciona sin conexión. Las pulsaciones rápidas interrumpen el efecto anterior y muestran el ajuste más reciente. El gesto tiene la misma lectura con teclado y lector de pantalla.

La lámina inicial mostraba tres momentos del ajuste con una receta corta. El prototipo de I1 emplea los ejemplos de la app, indica la previsualización en el resumen y deshabilita la copia mientras hay un borrador. [Material navegable y capturas de I1](../../review/rm02-i1/README.md).

### Composición y controles

1. **Entrada corta y útil.** El campo de pegado abre con pocas líneas y conserva el foco al pegar. «Probar con 2 huevos» lleva al ejemplo ya calculable y coloca una pista breve junto a la fila de huevos, donde se necesita. «Ver ajuste» es la acción explícita que pliega el origen. El origen plegado muestra un resumen de una línea con «Editar ingredientes». La pantalla de escritorio conserva acceso simultáneo a editor y resultado.
2. **Resultado orientado a cocinar.** La vista empieza con el ajuste activo y las primeras cantidades. Cuando se ajusta por raciones, el origen y el objetivo se leen juntos, por ejemplo «De 8 a 13 raciones». Al ajustar por ingrediente, el resumen muestra la referencia y el rendimiento si se conoce. El factor exacto queda visible como dato secundario. Las cifras tabulares, el valor anterior y el aviso de revisión tienen jerarquías diferenciadas. Las ayudas usan la cantidad real, por ejemplo «4 huevos enteros + ⅞ de otro batido», a partir del mismo valor exacto. El aviso de revisión lleva a la primera fila afectada y el detalle exacto conserva una acción propia.
3. **La referencia se ve y se siente.** El control táctil de cada cantidad elegible queda dentro de su fila y tiene un área mínima de 48 × 48 px. Al pulsar, abre «Tengo…» junto al ingrediente, con etiqueta y unidad. Cancelar o confirmar recupera el foco. Durante la previsualización se distinguen el valor confirmado y el nuevo sin perder la posición. Al confirmar, el resultado cambia de inmediato, el punto lima identifica la fila y un cambio de opacidad de 160–220 ms vincula la referencia con el resumen. El resto de valores se actualiza en el mismo cuadro.
4. **Copia al alcance y en su sitio.** El botón y los controles de raciones comparten la misma alineación cuando aparecen juntos. Al copiar, la confirmación visual va dentro del área ya reservada y el lector de pantalla recibe un anuncio. La aparición o retirada de ese aviso conserva la geometría de los controles, la posición de la lista y el foco. Con una referencia activa, la barra muestra el rendimiento cuando se conoce. Pasa al flujo con teclado abierto, ancho estrecho, poca altura o zoom. Si la copia falla, se abre la alternativa seleccionable con una instrucción y un camino claro para devolver el foco al botón.
5. **Orden de acciones.** Una acción primaria por estado y reinicio como acción secundaria con Deshacer disponible.

Encuadre propuesto tras confirmar el ajuste en el ejemplo ES.

```text
7 ingredientes                   Editar

Según 2 huevos
Rinde ≈ 5,3 raciones        ×⅔
Volver a raciones

 ⅔   yogur natural          Antes 1
 2   huevos · Referencia    Antes 3
 ⅔   vaso de yogur de aceite

          [ Copiar ingredientes ]
```

### Identidad e icono

La familia visual de Laboratorio creativo aporta tipografía, superficies claro/oscuro y acentos. El icono propuesto es un vaso medidor con cuerpo violeta, graduaciones blancas y un punto lima que identifica una medida. Su silueta se distingue de Plan B. La vista comparativa a 80 y 48 px se ha inspeccionado en claro y oscuro. Cuando se apruebe la incorporación, la imagen será local al módulo y tendrá asignación de recursos en el manifiesto de publicación selectiva según ADR-MMA-025.

### Papel de Remotion

La interacción usa CSS y, si aporta continuidad en el prototipo, Web Animations API. Remotion encaja en el vídeo vertical de demostración ya previsto en la ficha. El guion propuesto dura 8–12 segundos en 9:16. «Solo tengo dos huevos» → tocar la fila de 3 → escribir 2 → mostrar el nuevo rendimiento → copiar. El vídeo se renderiza como pieza independiente y el flujo de ajuste conserva el presupuesto de carga. [Remotion Player](https://www.remotion.dev/docs/player/player) · [Render de vídeo](https://www.remotion.dev/docs/render).

## Iteraciones propuestas

| Hito y entrada | Trabajo | Evidencia para cerrar |
| --- | --- | --- |
| I1 · Recorrido e identidad · Plan autorizado | Prototipo móvil con vacío, receta pegada, ajuste por ingrediente y copia. Llevar la lámina a estados navegables y revisar la densidad del resumen, el marfil, los violetas y el acento lima en claro y oscuro. Comparar lectura a 320/393 px. Revisar el icono al tamaño del catálogo y mostrar el ejemplo de 13 raciones antes y después de copiar. | El propietario puede encontrar la acción de los huevos en la fila y aprueba la composición, la paleta, el icono y el gesto de medida. La revisión incluye ambos estados de copia y una comparación directa con el resultado actual. |
| I2 · Estabilidad de controles · I1 revisada | Aislar la confirmación de la altura de la botonera. Alinear los controles, fijar el espacio de respuesta y separar el error recuperable de la confirmación de éxito. Gestionar el anuncio y el foco de la alternativa manual. | La prueba que reproduce el salto de 38,4 px pasa después de la corrección. Posición y tamaño de los controles, posición de la primera fila, desplazamiento y foco se conservan al copiar y al retirar el aviso. Se verifica barra en flujo y fija, con pulsaciones repetidas, ES/EN y anchos de 320, 393 y 459 px. |
| I3 · Jerarquía y controles · I2 verificada | Aplicar la composición, el resumen temprano, el editor plegable, el acceso a revisión y la barra. Integrar las marcas del vaso, la tipografía y la paleta aprobadas en la miniapp. Diferenciar el ajuste de raciones de la acción de copiar. Integrar el icono en el catálogo. | Tras cargar ejemplo o pulsar «Ver ajuste» a 393 × 850 px, el resumen y las primeras dos filas aparecen en el mismo encuadre. El foco se mantiene visible. A 320 px se completa el recorrido sin desplazamiento horizontal. La referencia, el error y la acción primaria se distinguen en ambos temas. |
| I4 · Lectura de cantidades y avisos · I3 verificada | Jerarquizar cantidad, valor anterior, referencia y avisos. Revisar los textos uno por uno. Mostrar piezas enteras y fracciones cuando el ingrediente admite una ayuda práctica, y mantener el peso por sobre como dato de la receta. | Revisar con 13 raciones, con 2 huevos como referencia y con cantidades enteras. En cada caso se distingue qué usar y qué revisar. Pasan pruebas de fracciones, rangos, envases, ES/EN y texto copiado íntegro. |
| I5 · Respuesta y movimiento · I2–I4 verificadas | Implementar el hundimiento al tocar, el cambio de cifra, el vínculo visual con el punto lima y la confirmación de copia en su caja. Revisar también hover, foco y movimiento reducido. Si se aprueba la pieza vertical, producirla en Remotion fuera de la carga de la miniapp. | Capturar el gesto de 3 a 2 huevos en móvil, a velocidad normal y con movimiento reducido. El ajuste se aplica al instante y se conserva la prueba geométrica de I2. Se comprueban pulsaciones rápidas, cancelación, teclado y que el anuncio de copia se produce una sola vez. |
| I6 · Regresión móvil y entrega · I5 verificada | Recorrer ejemplo y receta propia con pocos ingredientes, con 60 líneas y con datos para revisar. Probar teclados virtuales, VoiceOver y TalkBack, zoom y desconexión en Safari/iPhone y Chrome/Android. Repetir `npm run verify` e identificar CI y staging. | Casos comparables a RM-01, evidencia física, límites de carga y cálculo dentro del presupuesto, aislamiento del catálogo y Plan B. La evidencia incluye el antes y después de copiar con 13 raciones. |

La cadencia usa un aviso por iteración como `feat - rm02-receta-a-medida I1` y un commit con `feat(RM-02/I1): …` o `test(RM-02/I6): …` según el trabajo. Cada cierre se verifica antes de empezar el siguiente.

En la prueba de I2 se comparan geometría y desplazamiento con las fuentes cargadas, bajo el mismo ancho y modo de barra. Se miden los estados de reposo, copia pendiente, confirmación y vuelta al reposo, con hasta 1 px de tolerancia por redondeo. El fallo de copia tiene su propio recorrido. Tras solicitar la copia, el fallo abre el texto seleccionable y su cierre devuelve el foco al botón. I5 e I6 repiten esa matriz y añaden contraste claro/oscuro, zoom al 200 % y teclado virtual.

### Ampliación · Cantidades visuales

La meta es entender qué echar o cortar con una mirada, en una receta real y desde el móvil. La [enmienda de la ficha](../../product-specs/receta-a-medida.md#enmienda--cantidades-visuales) define el nuevo comportamiento. Cupsy aporta la referencia de mostrar un nivel en un recipiente conocido. Fractions muestra cómo distinguir la parte de la unidad completa. En esta miniapp, el dibujo corresponde a lo que se va a usar y el número exacto queda al alcance en el detalle. [Cupsy](https://apps.apple.com/gb/app/cupsy/id6745416298) · [Fractions](https://www.mathlearningcenter.org/apps/fractions).

La base de comparación es `915ca3c42a857e7a2be90435706b21be9cdfffff`, merge de [PR #38](https://github.com/aalexlpez/miminiapp/pull/38), que incorpora las lecturas de cocina y transiciones de `35a5ce3`. Antes de implementar, capturar el bote y la cebolla en esa base y guardar la salida copiada para comparar. El trabajo se limita a la presentación y las ayudas de Receta a medida. Usa su módulo React/TypeScript, sus estilos, las traducciones ES/EN y las pruebas existentes de Vitest, Playwright y axe. El valor racional del cálculo alimenta tanto la guía como el detalle. La copia, la recuperación temporal de sesión y el ajuste continúan sujetos a la ficha vigente y a ADR-MMA-026.

#### I7 · Piloto con salsa y cebolla

* **Entrada.** Enmienda de presentación aprobada, ejecución autorizada y comparación preparada sobre la base indicada.
* **Trabajo.** Mostrar la miniatura del bote con la parte que se usa marcada y, para la cebolla, dos piezas enteras y la porción marcada de una tercera. «Ver cuánto usar» abre un panel inferior que amplía el dibujo, distingue qué echar y qué sobra y ofrece «Cantidad exacta». La edición de «Tengo…» tiene su propio control. Dar respuesta al toque, animar brevemente la apertura y el relleno hasta la marca y respetar el movimiento reducido.
* **Salida y evidencia.** Usar `1/2 bote de salsa` de 8 a 11 raciones y `1 1/2 cebollas` de 4 a 7. Comparar a 320 y 393 px con capturas y una grabación breve. Al revisar cada fila, poder señalar qué usar y qué sobra dejando cerrado el detalle. Verificar `11/16` y `2 5/8` al abrirlo. Comprobar que la instrucción y la cantidad exacta se leen con tecnología de asistencia y que la apertura y el cierre conservan el ajuste, el desplazamiento y el foco de retorno con toque, teclado y Escape. Guardar el resultado de las pruebas de componentes y navegador.
* **Commit previsto.** `feat(RM-02/I7): add visual measures for jars and onions`.

#### I8 · Medidas para el resto de ingredientes

* **Entrada.** Los dos casos de I7 superan las verificaciones de lectura e interacción.
* **Trabajo.** Reutilizar los dibujos por forma de medir. Piezas frescas con enteros más una porción marcada. Huevos enteros y, si hace falta partir otro, un vasito con la instrucción de batirlo y medir. Tazas, cucharas y vasos de yogur con una marca para la última medida parcial. Botes, latas y sobres con una guía del envase y medida en g o ml si esa cantidad por unidad consta inequívocamente en el texto. Para cantidades grandes, resumir las unidades enteras en texto y dibujar la parte pendiente. Los enteros, las mitades y las medidas graduadas legibles van directamente en texto. Las líneas «al gusto» y «una pizca» conservan su indicación. Si el ingrediente es desconocido, ofrecer el valor legible y el detalle exacto. Para rangos y entradas ambiguas, mostrar el rango o el aviso de revisión correspondiente.
* **Salida y evidencia.** Cubrir en ES/EN tazas y cucharas, un huevo partido, fruta o verdura, envases con y sin contenido declarado, g/ml, rangos, indicaciones literales y un ingrediente desconocido. De 8 a 11 raciones, comprobar que medio bote de 400 g da 275 g y medio sobre de 16 g da 11 g. Validar la medida exacta y comparar el texto copiado en ambos modos de ajuste con la base. Registrar pruebas de presentación, casos de componentes y capturas de una lista mixta.
* **Commit previsto.** `feat(RM-02/I8): extend visual measures to kitchen ingredients`.

#### I9 · Descargar imagen

* **Entrada.** El propietario aprueba el PNG con marca y el diseño 2D inspirado en MiMiniApp. «Descargar imagen» pasa a ser la acción principal y «Copiar ingredientes» queda debajo. La base publicada es el merge `0c092ed`. [Maqueta 2D](../../review/rm02-png/ejemplo-miminiapp-6-a-8.png).
* **Trabajo.** Generar en el navegador la imagen del ajuste confirmado, con cantidades, dibujos, marcas de revisión y preparación literal. Paginación de listas largas, enlaces por imagen y recuperación ante fallos de codificación. Preparar los recursos después de la hidratación para que la primera descarga funcione sin conexión.
* **Salida y evidencia.** PNG de 1080 px de ancho, comprobado desde la descarga real. Verificar ajuste por raciones y por ingrediente, ES/EN, recetas con 60 líneas, foco, geometría de copia estable y presupuesto de la carga inicial. Registrar por separado el coste de los recursos de exportación.
* **Commit previsto.** `feat(RM-02/I9): download adjusted recipes as PNG`.

#### I10 · Regresión móvil y entrega

* **Entrada.** I7, I8 e I9 verificadas, con candidato identificable y datos reproducibles de la base.
* **Trabajo.** Comparar el candidato con `915ca3c` en recorridos por raciones, por ingrediente, consulta de ayudas, copia normal y manual, reinicio, recarga y desconexión tras la carga. Repetir `npm run verify`. Comparar la descarga corta y multipágina, el reintento tras error y la descarga en Safari iPhone y Chrome Android. Revisar ES/EN, claro y oscuro, 320/393/459 px y escritorio, zoom al 200 %, movimiento reducido, teclado virtual, axe y foco. Incorporar la matriz de I6 con Safari/VoiceOver en iPhone y Chrome/TalkBack en Android. Con 60 líneas y CPU 4×, comparar el p95 con el objetivo de 16 ms y medir el JS/CSS propio frente al límite de 40 KiB. Revisar separación del catálogo y Plan B.
* **Salida y evidencia.** Registrar resultados antes y después, captura o grabación del toque y cierre, métricas, dispositivos realmente probados y hallazgos con impacto y resolución. Si falta una comprobación física imprescindible, registrarla como pendiente. Corregir los defectos del alcance y repetir las comprobaciones afectadas. En la entrega a staging, identificar candidato, CI y manifiesto publicado y repetir los recorridos de salsa y cebolla en ambos idiomas. El cierre sigue el flujo habitual de revisión y merge. Si hace falta revertir la ampliación, recuperar el candidato previo por ese flujo y verificar ajuste y copia en staging.
* **Commit previsto.** `test(RM-02/I10): verify recipe downloads and mobile flows`.

## Contratos y presupuestos

Se preservan el motor de fracciones, el ajuste por raciones o referencia, el texto literal, las aproximaciones y avisos, los límites de entrada, la copia y su alternativa, la sesión temporal, el procesamiento local, el uso desconectado tras cargar, los idiomas y los modos de apariencia. La versión de referencia midió 18 392 B de JS/CSS propios y 12,5 ms de p95 en la previsualización con 60 líneas y CPU ralentizada 4×. El presupuesto vigente es 40 KiB de JS/CSS propios y un objetivo de 16 ms en ese perfil. El icono y cualquier recurso adicional se cuentan por separado en la carga inicial. Los tiempos de movimiento son hipótesis del prototipo y se ajustan con evidencia.

## Progreso

| Iteración | Estado | Evidencia |
| --- | --- | --- |
| I1 · Recorrido e identidad | Entregada. Paso a I2 autorizado. | `ffcb1d8`. HTML autónomo con paleta, icono provisional, ajuste navegable y gesto de 195 ms. El panel y las dos primeras filas caben a 393 × 850 px. El antes y después de copiar a 13 raciones conserva la geometría en el prototipo a 320, 393 y 459 px. [Informe de I1](../../review/rm02-i1/README.md). |
| I2 · Estabilidad de controles | Publicada en staging | `c2b97b1`. La prueba sobre `ffcb1d8` reprodujo 38,375 px de desplazamiento al confirmar a 393 px con barra fija y a 459 px con barra en flujo. Tras la corrección pasan los 12 casos de geometría, foco y copia repetida en ES/EN a 320, 393 y 459 px, con tolerancia de 1 px. Un recorrido táctil adicional a 459 × 620 px mide 0 px de cambio en botón, raciones, lista y desplazamiento. La copia manual conserva la selección y devuelve el foco al cerrar. Axe pasa en los estados claro de éxito y oscuro de copia manual. `npm run verify` termina con 585 pruebas unitarias, 38 de componentes, 188 de navegador y las integraciones locales. [PR #36](https://github.com/aalexlpez/miminiapp/pull/36) · [Validación remota](https://github.com/aalexlpez/miminiapp/actions/runs/46281273999). |
| I3 · Jerarquía y controles | Completada y verificada | `1d6d4b7`. Vaso medidor en catálogo y cabecera, editor plegable y resumen del ajuste. A 393 × 850 px el resumen y las dos primeras filas quedan a la vista al cargar el ejemplo o pulsar «Ver ajuste». A 320 px la cabecera plegada cabe en una línea y el acceso a revisión enfoca la primera fila afectada. Axe pasa en seis estados de ejemplo, error y referencia confirmada en ambos temas. JS y CSS propios suman 23 851 B sin comprimir y el icono pesa 9760 B. `npm run verify`, con Node 24.22.2 y Chromium 156.0.8078.4, termina con 585 pruebas unitarias, 38 de componentes, 190 de navegador e integraciones de modularidad, publicación y promoción. [Capturas](../../review/rm02-i3/README.md) · [CI de I3](https://github.com/aalexlpez/miminiapp/actions/runs/46286421394). |
| I4 · Lectura de cantidades y avisos | Completada y verificada | `0b0b6af`. A 13 raciones se leen 4 huevos enteros más ⅞ de otro batido y 1 sobre entero más ⅝ de otro, con 16 g por sobre como dato de la receta. Al confirmar dos huevos, la fila indica la referencia y la levadura pasa a ⅔ de sobre. En ES/EN se verifican cantidades enteras, rangos, motivos de revisión y texto íntegro de copia. El valor «≈ 133,33» cabe en una línea a 320 px y Enter muestra `133⅓`. Axe pasa en las tres vistas revisadas. El JS y CSS propios suman 25 672 B sin comprimir. `npm run verify`, con Node 24.22.2 y Chromium 156.0.8078.4, termina con 585 pruebas unitarias, 40 de componentes, 190 de navegador e integraciones. [Capturas](../../review/rm02-i4/README.md) · [CI de I4](https://github.com/aalexlpez/miminiapp/actions/runs/46291743865). |
| I5 · Respuesta y movimiento | Completada y verificada | `9126228`. Presión interior de 1 px en 90 ms, cifra en 135 ms, pulso simultáneo de referencia de 195 ms y confirmación de copia de 160 ms. Cada estado se aplica de inmediato y conserva su texto con movimiento reducido. A 320 y 393 px, el campo «Tengo» conserva la posición al escribir 2. Los 12 casos geométricos prueban ES/EN, 320/393/459 px y ambas preferencias durante la copia, con una actualización de la región de estado por operación completada. Se comprueban puntero, toque cancelado, Escape, entradas rápidas y foco devuelto. El JS y CSS propios suman 28 354 B sin comprimir. `npm run verify`, con Node 24.22.2 y Chromium 156.0.8078.4, termina con 585 pruebas unitarias, 40 de componentes, 192 de navegador e integraciones. [Comparativa grabada](../../review/rm02-i5/README.md) · [CI de I5](https://github.com/aalexlpez/miminiapp/actions/runs/46297252248). |
| I6 · Regresión móvil y entrega | Publicada y comprobada en staging. Matriz física pendiente. | `c73e77e`. `npm run verify` pasa con 585 pruebas unitarias, 40 de componentes, 192 de navegador e integraciones. La copia a 13 raciones conserva la geometría y el campo enfocado queda visible al reducir la altura. La vista previa de 60 líneas a CPU 4× obtiene 14,3 y 14,5 ms de p95. El manifiesto público de staging confirma el merge `91da311` de la PR #37. En la URL publicada se comprueban el icono ES/EN, la copia y el foco a 480 px de altura. [Informe de I6](../../review/rm02-i6/README.md) · [CI de la candidata](https://github.com/aalexlpez/miminiapp/actions/runs/46311630277) · [Publicación y pruebas remotas](https://github.com/aalexlpez/miminiapp/actions/runs/46312471881). |
| I7 · Piloto con salsa y cebolla | Completada y verificada localmente | Comparativas a 320/393 px con `915ca3c`, grabación de apertura y cierre y copia idéntica en ambos casos. Las 34 pruebas de navegador de Receta a medida pasan y axe no señala infracciones en los paneles ES/EN revisados. El JS y CSS propios suman 38 260 B sin comprimir. [Informe de I7](../../review/rm02-i7/README.md). |
| I8 · Medidas para el resto de ingredientes | Completada y verificada localmente | Lista mixta en ES/EN y capturas a 320/393 px. Se verifican 275 g, 11 g y 220 ml, lectura exacta, rangos y copia en ambos modos. Pasan 586 pruebas unitarias, 41 de componentes y las 38 de navegador de la miniapp. El JS y CSS propios suman 40 500 B. [Informe de I8](../../review/rm02-i8/README.md). |
| I9 · Descarga de imagen | Publicada y verificada en staging | PNG real a 1080 px, descarga sin conexión y paginación de 60 líneas. Los recursos propios de entrada suman 40 490 B sin comprimir. Tras hidratar, se preparan 12 825 B adicionales que incluyen la exportación y los paneles de ayuda. El manifiesto de staging confirma `61f59bb` y la descarga de 6 a 8 raciones coincide byte a byte con la muestra local. Pasan 212 pruebas de navegador y las integraciones de `npm run verify`. [PNG descargado](../../review/rm02-png/descarga-6-a-8.png) · [Despliegue](https://github.com/aalexlpez/miminiapp/actions/runs/46495961402). |
| I10 · Regresión móvil y entrega | En curso | Se comprueba el ajuste por ingrediente y la guía de medida a 320 y 393 px en Chromium, con recuperación de foco y controles de 48 px. `npm run verify` pasa con 608 pruebas unitarias, 41 de componentes, 216 de navegador y las integraciones. La carga inicial propia de la miniapp suma 40 092 B por idioma. Matriz física pendiente de I6. |

La entrega parcial de I7 e I8 usa el candidato `295b26a` y el merge `c6879ba`. Ambos comparten el árbol `78094b0`. Pasan `npm run verify` en local con 204 pruebas de navegador, el check `quality` y las pruebas remotas de staging. El manifiesto público confirma el merge. En staging se comprobaron las equivalencias de 275 g y 11 g y la cuchara redibujada con su cantidad exacta y retorno de foco, en español a 320 px y en inglés a 393 px. [PR #39](https://github.com/aalexlpez/miminiapp/pull/39) · [CI](https://github.com/aalexlpez/miminiapp/actions/runs/46433180117) · [Despliegue](https://github.com/aalexlpez/miminiapp/actions/runs/46434731231).

## Historial

| Fecha | Estado | Evidencia |
| --- | --- | --- |
| 2026-11-29 | `Borrador` | Se propone la dirección móvil y el icono. Se añaden estabilidad de controles y legibilidad tras reproducir el salto al copiar. |
| 2026-11-29 | `En curso` | El propietario autoriza ejecutar I1. Rama creada sobre el staging identificado y prototipo preparado para revisión. |
| 2026-11-29 | `En curso` | «Vamos con la segunda iteración». Se entrega I1 y el propietario autoriza I2. |
| 2026-11-29 | `En curso` | I2 queda publicada en staging. El propietario autoriza I3 y se actualiza la rama de trabajo al merge de la PR #36. |
| 2026-11-29 | `En curso` | I3 supera CI y el propietario autoriza I4. La rama conserva I3 mientras la PR #37 espera el merge humano. |
| 2026-11-29 | `En curso` | I4 supera CI y el propietario autoriza I5 sobre la misma rama. |
| 2026-11-29 | `En curso` | I5 supera CI y el propietario autoriza I6. Se contrasta la base publicada y se corrigen dos regresiones reproducibles de rendimiento y visibilidad del campo enfocado. |
| 2026-11-29 | `En curso` | Termina la regresión local de I6. El propietario solicita publicar la candidata en staging por la PR #37. |
| 2026-11-29 | `En curso` | La PR #37 se fusiona tras la autorización del propietario. El manifiesto y el recorrido HTTPS de staging confirman `91da311`. Sigue pendiente la matriz física de I6. |
| 2026-11-30 | `En curso` | En la revisión de la versión publicada, el propietario señala las fracciones poco intuitivas y las apariciones instantáneas de los controles del editor. El ajuste de I6 incorpora lecturas de cocina junto a la cifra exacta y transiciones al editar, ver el resultado y reiniciar. La revisión manual en Chromium cubre claro y oscuro a 320 y 393 px. `npm run verify` pasa con 196 pruebas de navegador, incluidas las transiciones con movimiento normal y reducido. El cambio queda en la rama de trabajo. |
| 2026-11-30 | `Borrador` | El propietario pide incorporar al plan el uso de dibujos para interpretar las cantidades. Codex registra la enmienda de presentación y añade I7–I9 en la misma rama. La evidencia de I1–I6 se conserva y `915ca3c` queda como base de comparación. |
| 2026-11-30 | `Aprobado` → `Autorizado` → `En curso` | El propietario indica «vamos con la siguiente iteración». Se registra la aprobación de la enmienda y comienza I7 con las capturas y la copia de referencia. |
| 2026-11-30 | `En curso` | I7 queda verificada localmente. El panel separa la consulta del ajuste, recibe el foco al abrirse y lo devuelve al cerrarse. I8 amplía la guía a las demás medidas. |
| 2026-11-30 | `En curso` | El propietario pide continuar con la siguiente iteración. I8 amplía los dibujos, ofrece g/ml si el envase declara su contenido y deja documentada la comparación con I7. Sigue la regresión de I9. |
| 2026-11-30 | `En curso` | Tras revisar las capturas de I8, el propietario pide mejorar los dibujos. Se consultan bibliotecas y se afinan las siluetas y el nivel marcado. [Comparativa de I8](../../review/rm02-i8/comparativa-ilustraciones.png). |
| 2026-11-30 | `En curso` | El propietario pide publicar en staging. La PR #39 integra I7 e I8 y se verifica el despliegue del merge `c6879ba` por manifiesto y recorrido en los dos idiomas. |
| 2026-11-30 | `En curso` | El propietario señala el huevo ausente y las medidas «cuchara» y «barra» en la receta de 6 a 8 raciones. I8 recupera el huevo con el número de enteros, añade la guía para esas medidas y amplía el reconocimiento en ES/EN. [Comparativa y evidencia](../../review/rm02-i8/README.md#reconocimiento-de-medidas-habituales). |
| 2026-11-30 | `En curso` | El propietario pide publicar el ajuste de I8 en staging. El manifiesto público confirma el merge `0c092ed` de la PR #40 y las pruebas remotas pasan. Se comprueban los dibujos, el panel, la copia y el foco al pasar de 6 a 8 raciones en español a 320 px e inglés a 393 px. [PR #40](https://github.com/aalexlpez/miminiapp/pull/40) · [Despliegue](https://github.com/aalexlpez/miminiapp/actions/runs/46448835974). |
| 2026-11-30 | `En curso` | El propietario aprueba aplicar la maqueta 2D y publicar I9 en staging. |
| 2026-11-30 | `En curso` | La PR #41 integra la exportación. La preparación de su despliegue falla en verificación. La PR #42 añade la recuperación sin las API de fuentes y decodificación de imagen. El flujo corregido publica `61f59bb` y se comprueba la descarga real en la URL de staging. [PR #41](https://github.com/aalexlpez/miminiapp/pull/41) · [PR #42](https://github.com/aalexlpez/miminiapp/pull/42). |
| 2026-11-30 | `En curso` | El propietario pide recuperar la barra fija inferior en móvil para «Descargar imagen» y situar «Copiar ingredientes» después de la lista. El ajuste de I9 incluye el ancho de 362 px de la captura y conserva el flujo al escribir. |
| 2026-11-30 | `En curso` | La PR #43 publica la barra inferior de descarga y la copia tras la lista en staging con el merge `30ff672`. Pasan 216 pruebas de navegador y la validación remota. A 362 × 685 px se comprueban en la URL publicada la descarga PNG, la copia y el paso de la barra al flujo al enfocar las raciones. La carga inicial propia suma 40 508 B. [Despliegue](https://github.com/aalexlpez/miminiapp/actions/runs/46501526254). |
| 2026-12-01 | `En curso` | El propietario aprueba unificar los botones de los ingredientes. En el ajuste de I10, «Ajustar receta» ocupa el pie de las filas elegibles y «Ver guía de medida» ofrece una acción secundaria con diana de 48 px. La cantidad y los dibujos se presentan en la parte de lectura de la fila. |
| 2026-12-01 | `En curso` | La PR #44 publica los controles unificados en staging. El manifiesto confirma `6909cfb`. A 362 × 685 px se comprueban el nuevo botón de ajuste, la barra fija, la descarga PNG y la copia tras la lista. [Despliegue](https://github.com/aalexlpez/miminiapp/actions/runs/46614817120). |
