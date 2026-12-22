# Sopesa · Weigh It Up

**Ficha v04 · Aprobada · 21 de diciembre de 2026.** Corrige «Deshacer» tras las pruebas adversariales del 2026-12-21 ([ExecPlan SP-03](../exec-plans/completed/SP-03-sopesa-correcciones-adversariales.md)). Cualquier otro cambio cierra el aviso, y la cuenta atrás se pausa mientras el foco del teclado está en «Deshacer» o el puntero sobre el aviso. Si vence con el foco en él, el foco pasa al título del paso. Dos borrados seguidos quitan los dos. El propietario la aprueba ese día con «Corregir las tres», junto con SP-03, cuya ejecución autoriza. El resto de la v03 se conserva.

**Ficha v03 · Aprobada · 3 de diciembre de 2026.** La v03 aplica la [experiencia v02](sopesa-experiencia.md) (§14.1, G1–G8): recorrido por pasos, clasificación «Hasta ahora», densidad y contrato de movimiento. Los cálculos, límites, salidas y la persistencia de v02 se conservan, salvo lo marcado «v03». El propietario la aprueba el mismo día con «apruebo y autorizo», junto con la experiencia v02, D-G1–D-G5 y el ExecPlan SP-02, cuya ejecución autoriza. Lo construido en SP-01 sigue v02 hasta que SP-02 se integre.

**Ficha v02 · Aprobada · 2 de diciembre de 2026.** Contrato funcional preparado por el agente a petición del propietario («te di lo que quiero, lo demás hazlo tú»), a partir de la [definición de experiencia v01](sopesa-experiencia.md). Fija cálculos, límites, salidas y criterios de prueba. Ya incorpora los cambios E1–E9 de la experiencia, que no necesitan una enmienda aparte. El propietario la aprueba el mismo día con «apruebo y autorizo», junto con la experiencia v01, ADR-MMA-027 y el ExecPlan SP-01, cuya ejecución autoriza.

Si esta ficha y la definición de experiencia difieren en un cálculo, un límite o un dato, prevalece esta ficha. En tono, voz y lenguaje visual prevalece la experiencia.

## Identificación y propósito

| Campo | Propuesta |
| --- | --- |
| Nombre ES / EN | **Sopesa** / **Weigh It Up** |
| ID, slug y categoría | `sopesa` · `everyday` |
| Rutas | `/es/apps/sopesa/` y `/en/apps/sopesa/` |
| Presentación | `focused`, como Receta a medida, para dejar el máximo espacio a la matriz. |
| Usuario | Alguien que le da vueltas a una decisión entre pocas opciones, a menudo de noche y en el celular, solo o con otra persona. |
| Catálogo (CAT-09) | «Compara opciones según lo que te importa» / «Compare options by what matters to you». |

**Promesa.** Escribe tus opciones, di qué te importa y qué tanto, califica cada opción y mira cuál pesa más y de dónde sale. La decisión es tuya.

## Contrato funcional

### Entradas y límites

| Dato | Regla |
| --- | --- |
| Pregunta | Texto opcional, hasta 80 caracteres. Vacía, se muestra la indicación «¿Qué estás decidiendo?». |
| Opciones | De 2 a 5 para obtener un resultado; se puede tener 0 o 1 mientras se arma. Nombre de 1 a 40 caracteres. |
| Criterios | De 1 a 8. Nombre de 1 a 40 caracteres. |
| Importancia de un criterio | Vacía o un entero de 1 a 5: Poco, Algo, Bastante, Mucho, Muchísimo. |
| Calificación de una opción en un criterio | Vacía o un entero de 1 a 5: Muy mal, Mal, Regular, Bien, Muy bien. |

* **Nombres.** Se recortan los espacios del principio y del final y se colapsan los internos. Un nombre vacío no se crea. Dos opciones o dos criterios no pueden tener el mismo nombre si coinciden sin distinguir mayúsculas ni acentos: «Ese nombre ya está. ¿Le pones otro?».
* **Al llegar al límite** se ocultan «+ Opción» o «+ Criterio» y una línea explica el máximo.
* **Borrar** una opción o un criterio elimina también sus calificaciones. Se puede deshacer durante 6 s. Borrar otra antes de que termine la salida de la primera quita las dos, y «Deshacer» devuelve la última (v04).
* **«Deshacer»** (v04). Vale para borrar, aplicar una sugerencia, empezar otra vez y sustituir el trabajo. Cualquier otro cambio cierra el aviso, para que deshacer no se lleve lo que se cambió después. Cambiar de paso no lo cierra. La cuenta atrás de 6 s se pausa mientras el foco del teclado está en «Deshacer» o el puntero del mouse sobre el aviso, y sigue con el tiempo que quedaba al salir (WCAG 2.2.1).
* El texto que escribe la persona no se interpreta ni se traduce.

### Cálculo del puntaje

Cada opción `o` recibe un puntaje de 0 a 100 a partir de los criterios `c`, con importancia `w(c)` y calificación `r(o, c)`:

```
puntos(o) = Σ w(c) · (r(o, c) − 1)
máximo    = Σ w(c) · 4
puntaje(o) = 100 · puntos(o) / máximo
```

* Todas las opciones comparten el máximo, así que la comparación usa `puntos(o)`, que es un entero exacto. Así no hay errores de redondeo en el orden ni en los empates.
* **Puntaje visible.** Redondeado al entero más cercano, con medios hacia arriba. Si dos opciones con puntos distintos se mostrarían con el mismo entero, ambas se muestran con un decimal (por ejemplo 57,5 y 58,1). Con puntos iguales se muestran iguales.
* **Clasificación.** Se ordena por `puntos` de mayor a menor. Las opciones con los mismos puntos comparten posición y se muestran en el orden en que se crearon.

**Resultado completo.** Hay resultado cuando existen al menos 2 opciones y 1 criterio, todos los criterios tienen importancia y todas las celdas tienen calificación. Mientras tanto se muestra el progreso: «Faltan {n}», donde `n` cuenta importancias y calificaciones vacías. No hay botón «Calcular»: en cuanto el resultado está completo aparece, y cualquier cambio posterior lo actualiza en vivo. Si un cambio lo deja incompleto, la clasificación se oculta y vuelve el progreso.

### Ganadora, empate y «de dónde sale»

* **Ganadora.** La única opción con más puntos. Si dos o más comparten los puntos máximos, hay **empate** entre ellas.
* **De dónde sale.** Compara la ganadora con la segunda. Para cada criterio, `aporte(c) = w(c) · (r(ganadora, c) − r(segunda, c))`. Las barras divergentes muestran los aportes distintos de cero: a favor en lima y en contra en coral, con el nombre del criterio. «Lo que más pesa a favor» es el mayor aporte positivo y «lo que más pesa en contra» el más negativo. Si coinciden en valor, se elige el primer criterio creado. Sin aportes negativos se dice «Nada pesa en contra».
* **Hasta ahora** (v03, D-G1). Mientras falten calificaciones, una clasificación provisional usa solo los criterios completos (con importancia y todas sus calificaciones), con las mismas fórmulas, el mismo redondeo y el mismo orden. Se rotula «Hasta ahora». No tiene ganadora anunciada, firmeza, «De dónde sale», corazonada ni resumen. Con ningún criterio completo no se muestra.
* **Empate.** «Empate. Tú eliges el desempate: ¿qué criterio te importa un poco más?». Se resalta el primer criterio, en orden de creación, que cumpla dos cosas: su importancia puede subir un paso y ese paso deja una sola ganadora entre las empatadas. Tocarlo abre la vista previa. Si ningún criterio lo consigue (por ejemplo, porque las opciones empatadas tienen las mismas calificaciones), se dice: «Empatan en todo. ¿Falta algo que te importe?» con acceso a «+ Criterio».

### Firmeza y «¿Y si…?»

La firmeza mide qué tanto haría falta cambiar la importancia de **un solo criterio** para que la ganadora deje de serlo, es decir, que otra la supere o empate con ella. Se prueban todas las importancias de 1 a 5 distintas de la actual, criterio por criterio.

| Nivel | Condición | Texto ES |
| --- | --- | --- |
| Ajustado | Basta con subir o bajar un paso la importancia de algún criterio. | «Ganas por poco. ¿Y si {criterio} te importara un poco más?» (o «un poco menos») |
| Claro | Hace falta cambiar dos pasos o más. | «Gana con claridad. Solo cambiaría si {criterio} te importara mucho más.» (o «mucho menos») |
| Firme | Ningún cambio en la importancia de un solo criterio le da la vuelta. | «Resultado firme: ningún cambio de importancia en un solo criterio le da la vuelta.» |

* **Sugerencia.** De entre los cambios del nivel, se prefiere el que da una ganadora distinta antes que un empate; después, subir antes que bajar; después, el primer criterio creado.
* **Vista previa.** Tocar la sugerencia muestra la clasificación y las barras como quedarían, con contorno punteado y la importancia propuesta marcada en el criterio. «Aplicar» la deja así, con opción de deshacer. «Cancelar», Escape o tocar fuera vuelven al estado real. Cualquier edición directa cancela la vista previa. La vista previa nunca se guarda.
* Durante un empate no hay nivel de firmeza; se muestra el desempate.

### Arranque, ejemplos y corazonada

* **Tres dilemas para empezar** (E1, D-E2). Cada uno llena la pregunta, las opciones y cuatro criterios. Importancias y calificaciones quedan vacías.

  | ID | ES | EN |
  | --- | --- | --- |
  | `mudanza` | ¿Me mudo o no? · Quedarme, Mudarme · Costo mensual, Tiempo de traslado, Espacio, Barrio | Should I move? · Stay, Move · Monthly cost, Commute time, Space, Neighborhood |
  | `trabajo` | ¿Acepto la oferta de trabajo? · Seguir donde estoy, Aceptar la oferta · Sueldo, Crecimiento, Horario, Ambiente | Should I take the job offer? · Stay where I am, Take the offer · Salary, Growth, Schedule, Team |
  | `laptop` | ¿Qué laptop compro? · Laptop A, Laptop B, Laptop C · Precio, Batería, Peso, Rendimiento | Which laptop should I buy? · Laptop A, Laptop B, Laptop C · Price, Battery, Weight, Performance |

* **Ejemplo completo.** «Ver un ejemplo completo» carga el dilema de la mudanza con cinco criterios, importancias y calificaciones. Es el ejemplo de los videos y de las pruebas:

  | Criterio | Importancia | Quedarme | Mudarme |
  | --- | ---: | ---: | ---: |
  | Costo mensual | 5 | 4 | 2 |
  | Tiempo de traslado | 4 | 2 | 5 |
  | Espacio | 3 | 2 | 4 |
  | Barrio | 4 | 5 | 2 |
  | Luz | 2 | 2 | 5 |

  Resultado esperado, calculado aparte: máximo 72; Mudarme 42 puntos (58), Quedarme 40 puntos (56). A favor: Tiempo de traslado (+12). En contra: Barrio (−12). Nivel ajustado, con la sugerencia «¿Y si Barrio te importara un poco más?»: con Barrio en 5, el máximo pasa a 76, Quedarme a 44 puntos (58) y Mudarme a 43 (57).

* **Dónde se abre** (v03, G4). Un dilema de arranque abre el paso Importancia. El ejemplo completo y `?ejemplo=mudanza` abren Resultado, con la revelación. Al restaurar la sesión se abre el primer paso incompleto, o Resultado si todo está completo.
* **Sustituir el trabajo actual.** Un dilema de arranque o el ejemplo solo se cargan directamente si no hay nada escrito. Si lo hay, reemplazan el contenido y ofrecen «Deshacer» durante 6 s. El contenido se carga en el idioma de la página; después es texto de la persona y no cambia al cambiar de idioma.
* **Criterios sugeridos** como etiquetas: Costo, Tiempo, Ubicación, Espacio, Tranquilidad, Futuro y Me emociona. «Me emociona» aparece siempre. Una etiqueta cuyo nombre ya existe no se muestra.
* **Corazonada.** Con resultado completo y sin empate: «¿Cómo te sientes con este resultado?» → Bien · Me da lo mismo · Me decepciona. «Me decepciona» muestra «A veces la corazonada sabe algo que la tabla no. ¿Falta algo que te importe?», con «+ Criterio» y «Revisar importancias». La respuesta se olvida cuando cambia la ganadora. No entra en el resumen.

### Salidas

* **Copiar resumen.** Texto plano pensado para WhatsApp, en el idioma de la página:

  ```
  ¿Me mudo o no?

  1. Mudarme — 58
  2. Quedarme — 56

  A favor: Tiempo de traslado. En contra: Barrio.
  Resultado ajustado.

  Hecho con Sopesa · MiMiniApp
  ```

  Sin pregunta, se omite la primera línea. Con empate, las empatadas comparten número y la línea de nivel dice «Empate.». Sin aportes en contra, «En contra: nada.». Si falla el portapapeles, se muestra el mismo texto seleccionable. La confirmación espera a que el navegador complete la copia. Solo está disponible con resultado completo.
* **Compartir.** Si el navegador ofrece el menú nativo para compartir texto, «Compartir» envía el mismo resumen, con el aviso «La app que elijas recibirá el resumen». Si no lo ofrece, no aparece. Cancelar el menú no es un error.
* **Enlaces a ejemplos** (E7, D-E1). `/es/apps/sopesa/?ejemplo=mudanza` abre el ejemplo completo; `?ejemplo=trabajo` y `?ejemplo=laptop` abren esos dilemas de arranque. Solo se aceptan esos tres identificadores fijos; cualquier otro valor se ignora sin aviso. Al cargarlo se aplica la regla de sustitución, y el parámetro se retira de la barra de direcciones para que una recarga no vuelva a reemplazar el trabajo. Sopesa nunca escribe datos de la persona en la URL. Requiere aprobar ADR-MMA-027.

### Persistencia y privacidad

**Propuesta ADR-MMA-027.** Guardar la pregunta, opciones, criterios, importancias y calificaciones en `sessionStorage` bajo `miminiapp.sopesa.v1`, con esquema validado. Se conserva al recargar y al cambiar de idioma en la misma pestaña. La vista previa, la corazonada y «Deshacer» viven en memoria. Si el almacenamiento está bloqueado: «Tu navegador no permite guardar el progreso. Se conservará mientras esta página siga abierta». Si el estado guardado es ilegible o incompatible, se empieza vacío con una línea que lo explica. «Empezar otra vez» borra la clave y ofrece «Deshacer». En v03 el paso actual no se guarda: se deriva de los datos (D-G4), así que la clave y el esquema no cambian.

Todo se calcula en el navegador. Los datos de la persona quedan fuera de la URL, del título, del registro y de las peticiones de red. Solo salen del dispositivo con «Copiar resumen» o «Compartir», que son acciones explícitas. Tras cargar, funciona sin conexión. Pie fijo: «Gratis y sin cuenta. Lo que escribes se queda en este navegador. Solo sale si lo copias o compartes».

## Experiencia

La [definición de experiencia](sopesa-experiencia.md) fija la voz, los momentos, el lenguaje visual y el movimiento. Desde aquí se concretan los puntos que se verifican.

* **Recorrido por pasos** (v03, G1). Cuatro pasos: Opciones, Importancia, Califica y Resultado.
  - Arriba, fijas: la barra de pasos, con los completos tocables, y la clasificación «Hasta ahora» cuando existe.
  - Abajo: «Siguiente» (en Califica, «Ver resultado») y «Atrás».
  - Opciones pide 2 opciones, Importancia pide al menos 1 criterio con importancia en todos, y Califica muestra un criterio por pantalla.
  - Un paso futuro solo se alcanza con los anteriores completos. Volver nunca borra nada. Si un cambio deja incompleto el resultado, Resultado se desactiva hasta completarlo.
* **Cabe en pantalla** (v03). En el celular, el área de la miniapp, desde la barra de pasos hasta la acción principal, cabe en 393 × 851 en Opciones, Importancia y Califica con 5 opciones y 8 criterios, con el teclado cerrado. En Resultado, la clasificación y la frase de la ganadora se ven sin desplazarse; «De dónde sale» y lo demás pueden seguir debajo.
* **Computadora** (v03, G8). Desde 1100 px: el recorrido en una columna central y el panel de resultado fijo a la derecha, con «Hasta ahora» y, en Resultado, la clasificación final, la firmeza y «¿Y si…?». La columna central de Resultado no repite la clasificación. En ningún ancho, desde 320 px, hay desplazamiento horizontal.
* **Importancia visible** (E3). Cinco bloques por criterio. El nombre del criterio crece con su importancia en una escala fija de cinco tamaños, sin mover los controles de calificación.
* **El foco avanza solo** (E2, v03 G3). En Califica, calificar con un toque, Enter o la barra espaciadora pasa el foco a la siguiente opción sin calificar del criterio. Al completar el criterio, tras ≈ 400 ms, se pasa al siguiente criterio pendiente. Al completar el último, se pasa a Resultado con la revelación. Corregir una calificación ya hecha no hace avanzar. Las flechas solo cambian el valor. Las flechas ‹ ›, el gesto de deslizar y la fila de puntos permiten moverse entre criterios a mano.
* **Escritura encadenada.** Enter en «+ Opción» o «+ Criterio» crea el elemento y deja el campo listo para el siguiente. Escape cancela el campo.
* **Movimiento** (v03, G7). El contrato de duraciones de la [experiencia §8](sopesa-experiencia.md#8-movimiento-con-significado), verificable en captura:
  - cambio de paso: entra en 280 ms y sale en 160 ms;
  - cambio de criterio: 240 ms;
  - elementos: entran en 160 ms, salen en 120 ms y los vecinos se reacomodan en 200 ms;
  - respuesta al toque: 120 ms;
  - cambio de orden: 200 ms;
  - revelación: barras escalonadas en ≈ 480 ms con sobrepaso ≤ 2 % y «De dónde sale» en 240 ms, en total menos de 800 ms;
  - panel «¿Y si…?»: 280 ms al abrir y 180 ms al cerrar.

  Solo `transform` y `opacity`, salvo el desenfoque de D-G2. Toda animación es interrumpible y ninguna bloquea un toque. Con `prefers-reduced-motion` no hay desplazamientos: fundidos de 120 ms o cambios al instante.
* **Panel «¿Y si…?»** (v03, G5). Sube desde abajo en el celular y se abre dentro del panel lateral en la computadora. Muestra la importancia propuesta y la clasificación resultante, con «Aplicar» y «Cancelar». Escape o tocar fuera lo cierran y el foco vuelve a la sugerencia. El fondo se vela y se desenfoca (D-G2), con una alternativa opaca si el navegador no lo admite.
* **Respuesta.** Cada toque cambia algo visible en menos de 100 ms. El cálculo completo con 5 opciones y 8 criterios tarda menos de 2 ms con la CPU ralentizada 4×.
* **Densidad** (v03, G6). Áreas táctiles de al menos 48 px con controles visibles compactos: campos de 44 px, fichas de 36 px, puntos de 24–28 px y bloques de 28 × 20 px. El nombre del valor elegido se escribe una sola vez, junto a su fila.
* **Accesibilidad.** Dianas de al menos 48 px. Importancia y calificación son grupos de opciones con nombre accesible («Importancia de Barrio», «Mudarme en Barrio») y flechas para cambiar el valor. Un único anuncio cortés con la ganadora y el nivel tras cada cambio que modifique el resultado. Al cambiar de paso, el foco va al título del paso y se anuncia «Paso {n} de 4: {paso}»; «Hasta ahora» no se anuncia en cada toque. Foco visible y devuelto al lugar lógico al borrar, deshacer o cerrar la vista previa. Cuando vence «Deshacer» con el foco en él, el foco pasa al título del paso (v04). Reflujo a 320 px y zoom al 200 %. [WCAG 2.2](https://www.w3.org/TR/WCAG22/).
* **Identidad** (E9). Tokens claro, oscuro y sistema de Laboratorio creativo (ADR-MMA-017/019); se respeta la preferencia del sistema (D-E4). Violeta para lo activo, lima para la ganadora y lo que suma, coral con texto para lo que resta. Space Grotesk en pregunta, nombres y puntajes con cifras tabulares; DM Sans en el resto. Revisión con el mismo nivel de exigencia en ambos temas.
* **Icono** (D7). Dos formas en equilibrio ligeramente desigual. Si el propietario no aporta uno, el agente prepara un icono propio y local según ADR-MMA-025, que el propietario puede sustituir.
* **Metadatos de la página.** La plataforma da a cada miniapp el título «{nombre} · MiMiniApp» y usa la descripción del catálogo, así que Sopesa usa «Sopesa · MiMiniApp» y «Compara opciones según lo que te importa». El título propio para compartir («Sopesa — tus razones, a la vista») y su descripción quedan para cuando la plataforma admita metadatos por miniapp, que es un cambio de contrato común fuera de este plan.

### Textos de referencia ES / EN

| Uso | ES | EN |
| --- | --- | --- |
| Pregunta vacía | ¿Qué estás decidiendo? | What are you deciding? |
| Ejemplo | Ver un ejemplo completo | See a full example |
| Opciones / criterios | + Opción / + Criterio / ¿Qué te importa? | + Option / + Criterion / What matters to you? |
| Importancia | ¿Qué tanto te importa {criterio}? · Poco, Algo, Bastante, Mucho, Muchísimo | How much does {criterion} matter to you? · A little, Some, Quite a bit, A lot, A great deal |
| Calificación | Muy mal, Mal, Regular, Bien, Muy bien | Very poor, Poor, Okay, Good, Very good |
| Progreso | Faltan {n} | {n} to go |
| Pasos (v03) | Opciones · Importancia · Califica · Resultado · Paso {n} de 4: {paso} | Options · Importance · Rate · Result · Step {n} of 4: {step} |
| Navegación (v03) | Siguiente / Atrás / Ver resultado · {criterio} · {i} de {n} | Next / Back / See result · {criterion} · {i} of {n} |
| Provisional (v03) | Hasta ahora | So far |
| Resultado | Gana {opción}. | {option} wins. |
| De dónde sale | De dónde sale · Lo que más pesa a favor: {criterio}. Lo que más pesa en contra: {criterio}. | Where it comes from · Weighs most in favor: {criterion}. Weighs most against: {criterion}. |
| Vista previa | Aplicar / Cancelar | Apply / Cancel |
| Corazonada | ¿Cómo te sientes con este resultado? · Bien · Me da lo mismo · Me decepciona | How do you feel about this result? · Good · Indifferent · Disappointed |
| Cierre | Esto ordena tus razones. La decisión es tuya. | This puts your reasons in order. The decision is yours. |
| Acciones | Copiar resumen / Compartir / Empezar otra vez / Deshacer | Copy summary / Share / Start over / Undo |

El catálogo completo de textos, errores, nombres accesibles y plurales se completa en ES y EN con paridad validada. El español sigue la [norma de idioma](../standards/LANGUAGE.md) y su diccionario se añade a `tests/unit/spanish-variant.test.ts`.

### Demostración y video

Video 9:16 «¿Me mudo o no?»: abrir `?ejemplo=mudanza`, mostrar la revelación (gana Mudarme 58 a 56), tocar «¿Y si Barrio te importara un poco más?» y ver cómo se da vuelta (Quedarme 58 a 57). La pregunta, la clasificación y la frase de resultado se leen a 1080 × 1920 sin zoom. El mismo ejemplo da siempre el mismo resultado.

## Encaje con MiMiniApp

Seguir la [guía de miniapps](../guides/miniapps.md) y el [estándar frontend](../standards/FRONTEND.md). Módulo en `src/miniapps/sopesa/`, con metadatos ES/EN, dominio puro separado, traducciones validadas y estilos propios. Alta en `src/miniapps/registry.ts` con las rutas genéricas de ADR-MMA-011/016. ADR-MMA-017/019/022/023/025 cubren identidad, apariencia, calidad, marco `focused` e icono. Sin dependencias nuevas.

## Exclusiones

Fuera de esta versión: plantillas guardadas, historial, varias decisiones a la vez, pesos con decimales o porcentajes, calificaciones con números libres, comparación entre personas en el mismo dilema, importar o exportar archivos, imagen PNG del resultado, IA, cuentas y analítica.

## Aceptación y evidencia

| ID | Resultado verificable | Evidencia prevista |
| --- | --- | --- |
| SP-01 | El puntaje, la clasificación, los empates y el redondeo visible siguen las fórmulas. El ejemplo da 58/56, a favor Tiempo de traslado, en contra Barrio. | Pruebas de tabla con expectativas calculadas aparte, incluidos empates, decimales que coinciden al redondear y el máximo de 5 × 8. |
| SP-02 | Firmeza, sugerencia y desempate siguen sus reglas. El ejemplo es «ajustado» y sugiere Barrio un poco más; aplicarla da Quedarme 58 a 57. | Pruebas de dominio con casos ajustado, claro, firme, empate con y sin desempate posible. |
| SP-03 | Límites, nombres repetidos o vacíos, borrado con deshacer, resultado incompleto con «Faltan {n}» y foco que avanza solo; en v03, también entre criterios y hacia Resultado. En v04, «Deshacer» que se cierra con otro cambio, se pausa con el foco o el puntero y devuelve el foco al vencer, y dos borrados seguidos. | Componentes y E2E ES/EN, con teclado. |
| SP-04 | Dilemas de arranque, ejemplo completo, enlaces `?ejemplo=` con sustitución deshacible y parámetro retirado; valores desconocidos ignorados. | E2E ES/EN y prueba de URL tras cargar. |
| SP-05 | Resumen copiado con el formato exacto, alternativa manual, compartir solo si existe y sin error al cancelar. | Prueba del texto en ES/EN, portapapeles real y simulado, y menú nativo simulado. |
| SP-06 | Sesión conservada al recargar y cambiar de idioma; almacenamiento bloqueado o corrupto; «Empezar otra vez» con deshacer. Ninguna petición de red ni dato en URL o título durante el uso; funciona sin conexión tras cargar. | E2E con almacenamiento bloqueado y corrupto, registro de red y navegador desconectado. |
| SP-07 | Sin desplazamiento horizontal desde 320 px; 5 × 8 a lo ancho de 1440 px; teclado completo, nombres accesibles, anuncio único, movimiento reducido, ambos temas. Respuesta < 100 ms y cálculo < 2 ms con CPU 4×. | Capturas claro/oscuro a 320/393/1440 px, axe, perfil de interacción y revisión del propietario. |
| SP-09 | v03. Recorrido por pasos: requisitos de cada paso, navegación que conserva datos, pasos futuros bloqueados, apertura según dilema, ejemplo o sesión, «Hasta ahora» con los criterios completos y panel lateral en la computadora. Opciones, Importancia y Califica caben en 393 × 851 con 5 × 8. | Dominio, componentes y E2E ES/EN con toque y teclado; geometría a 393 × 851 y 1440 × 900. |
| SP-10 | v03. Movimiento y acabado: duraciones del contrato, animaciones interrumpibles, variante reducida, desenfoque acotado sin caída de fotogramas y sin saltos de diseño. Aprobación del prototipo por el propietario antes de completar el resto. | Capturas de movimiento normal y reducido de paso, criterio, entrada y salida, revelación y panel; perfil con CPU 4×; revisión del propietario. |
| SP-08 | Rutas, catálogo, metadatos, icono y carga aislada del módulo; Plan B y Receta a medida conservan su recorrido. | `npm run verify`, CI y staging tras el merge humano. |

**Plan de ejecución.** [ExecPlan SP-01](../exec-plans/completed/SP-01-sopesa.md) para v02 y [ExecPlan SP-02](../exec-plans/completed/SP-02-sopesa-guiada.md) para v03. [ExecPlan SP-03](../exec-plans/completed/SP-03-sopesa-correcciones-adversariales.md) para v04.

## Decisiones resueltas

Aprobadas por el propietario el 2026-12-02 con «apruebo y autorizo»:

* Esta ficha v02 y la [definición de experiencia v01](sopesa-experiencia.md).
* ADR-MMA-027: sesión temporal, enlaces `?ejemplo=` y compartir el resumen como texto.
* D-E1 a D-E5 de la experiencia, tal como se recomiendan.
* Icono preparado por el agente, sustituible por el propietario.

## Historial

| Fecha | Estado | Actor | Motivo |
| --- | --- | --- | --- |
| 2026-12-02 | `Borrador` v02 | Agente (Claude Code), a petición del propietario | El propietario aporta la experiencia y pide al agente completar el resto. Se fijan cálculos, límites, salidas y criterios, con E1–E9 incorporados. |
| 2026-12-02 | Aprobada v02 | Propietario | «apruebo y autorizo». Aprueba ficha, experiencia, ADR-MMA-027 y SP-01, y autoriza su ejecución. |
| 2026-12-02 | Aprobada v02, con tres ajustes propuestos | Agente (Claude Code), SP-01/I4 | Se ajustan a lo construido y quedan a la espera de que el propietario los acepte al revisar la PR de SP-01: «Pantalla» (la tabla de escritorio pide puntero preciso y 5 × 8 cabe a lo ancho de 1440 px, no entero en 900 px de alto), «El foco avanza solo» (las flechas solo cambian el valor) y «Metadatos de la página» (título de plataforma; el título propio queda para un cambio de contrato común). Si no los acepta, se corrige la rama. |
| 2026-12-03 | v03 `Propuesta` | Agente (Claude Code), a petición del propietario | Aplica la experiencia v02 (G1–G8): recorrido por pasos, «Hasta ahora», dónde se abre, panel «¿Y si…?», densidad, movimiento y computadora. Añade SP-09 y SP-10. Pendiente de aprobación con el ExecPlan SP-02. |
| 2026-12-03 | Aprobada v03 | Propietario | «apruebo y autorizo», con la experiencia v02, D-G1–D-G5 y SP-02. |
| 2026-12-03 | Aprobada v03, implementada | Propietario | Acepta SP-02 tal como está en `staging` («Acepto»). Producción no está autorizada. |
| 2026-12-21 | v04 `Aprobada` | Propietario | Tras las pruebas adversariales del 2026-12-21 (tres fallas confirmadas en local y en `staging`), el propietario responde «Corregir las tres» a «¿Preparo SP-03 y la ficha v04 para corregir las tres fallas de Sopesa, o solo las de gravedad alta y media?». Cambian el borrado y «Deshacer» del contrato, la accesibilidad (foco al vencer «Deshacer») y SP-03 de la aceptación. Plan [SP-03](../exec-plans/completed/SP-03-sopesa-correcciones-adversariales.md). Registrado por Claude Code. |
| 2026-12-22 | Aprobada v04, implementada | Propietario | Acepta SP-03 tras revisarlo en `staging` («I accept SP-03»), integrado con la [PR #87](https://github.com/aalexlpez/miminiapp/pull/87). Producción no está autorizada. |
