# Minifoto · Photo Shrinker

**Ficha v01 · `Aprobada` · 4 de diciembre de 2026.** Contrato funcional preparado por el agente (Claude Code) a petición del propietario, a partir de la [definición de experiencia v01](minifoto-experiencia.md). Fija entradas, cálculo, salidas, privacidad y criterios de prueba. Incluye ADR-MMA-028 y las decisiones D-M1 a D-M5 de la experiencia. El propietario la aprueba el mismo día con «vale, acepto todo lo que propones», junto con la experiencia v01, ADR-MMA-028 con sus tres precisiones y D-M1 a D-M5 tal como se recomiendan. La aprobación no autoriza implementación: eso corresponde al ExecPlan [MF-01](../exec-plans/completed/MF-01-minifoto.md).

**Enmienda del 2026-12-04 (MF-01/I1).** Al revisar el prototipo, el propietario pide tres cambios: «Estos recuadros que sean de una sola línea (En centimetro)», «Luego de guardar foto mostrar opciones de compartir la app o la web» y «Creo que también hay que agregar la opción de girar la foto por si se sube en orientación equivocada». Se incorporan como **Girar** (entradas) y **Compartir Minifoto o MiMiniApp** (salidas), y amplían MF-02 y MF-07. Siguen ADR-MMA-028: el giro ocurre con Canvas en el navegador y el enlace que se comparte no lleva ningún dato de la foto.

**Enmienda del 2026-12-04 (revisión en staging).** Al revisar Minifoto en staging, el propietario escribe: «Este recuadro para manipularlo tiene problemas en la versión web. En la mobile me funcionó relativamente bien, pero para achicar y agrandar el cuadro, no es nada intuitivo. Me gustaría que se pueda agrandar y editar desde unos puntitos guias de las esquinas como normalmente es.» El **encuadre** gana un punto en cada esquina para agrandarlo o achicarlo con el dedo o el ratón; la esquina opuesta queda fija y se conserva la proporción. El propietario pide después que la rueda siga acercando sin Ctrl («que acerque sin ctrl»): la rueda sobre la foto acerca o aleja el marco y, cuando ya está en su límite (1× o 5×), desplaza la página. Amplía MF-06.

**Enmienda del 2026-12-09 (Q7 y Q8 de MF-01).** Tras la auditoría de controles y cálculos, el propietario responde «Si, haz todo lo que me recomiendas. Acepto» y aprueba dos cambios del cálculo, solo para «Como está»: la medida se reduce antes de bajar la calidad de 0,50 (Q7), y la copia no pesa más que la foto elegida cuando puede igualarla con su medida y una calidad de 0,50 o más (Q8). Con una medida fijada, el cálculo no cambia. Se reflejan en los pasos 4 a 6 de «Cálculo del resultado».

Si esta ficha y la definición de experiencia difieren en un cálculo, un límite o un dato, prevalece esta ficha. En tono, voz y lenguaje visual prevalece la experiencia.

## Identificación y propósito

| Campo | Propuesta |
| --- | --- |
| Nombre ES / EN | **Minifoto** / **Photo Shrinker** |
| ID, slug y categoría | `minifoto` · `productivity` (D-M1) |
| Rutas | `/es/apps/minifoto/` y `/en/apps/minifoto/` |
| Presentación | `focused`, como Receta a medida y Sopesa, para dejar el máximo espacio a la foto. |
| Usuario | Alguien a mitad de un trámite en línea cuyo formulario rechaza su foto por el peso o la medida, en el celular o en una computadora prestada. |
| Catálogo (CAT-09) | «Reduce tus fotos al peso que te piden» / «Shrink photos to the size a form asks for». |

**Promesa.** Elige una foto, escribe lo que pide el formulario y llévate una copia que lo cumple, sin datos ocultos y sin que la foto salga de tu dispositivo.

## Contrato funcional

### Entradas y límites

| Dato | Regla |
| --- | --- |
| Foto | Un archivo a la vez: JPG, PNG o WebP. HEIC/HEIF solo si el navegador lo abre; si no, se muestra el mensaje de la experiencia (§10). Hasta 50 MB. Se elige con el selector de archivos (galería o cámara en el celular), o se arrastra o pega en la computadora. |
| Píxeles de trabajo | Si la foto supera 16 000 000 de píxeles, se reduce al abrirla, conservando la proporción, hasta quedar por debajo. Es el límite práctico de Canvas en Safari para iOS. La medida original se sigue mostrando. |
| Peso máximo | Obligatorio. Entero de 10 a 10 000 KB; atajos de 100, 200 y 500 KB y 1 MB (= 1000 KB). **1 KB = 1000 bytes**, así que el resultado cumple tanto si el formulario cuenta 1000 como 1024 bytes por KB. |
| Medida: «Como está» | Por defecto. Conserva la proporción de la foto; solo se reduce si hace falta para el peso. |
| Medida: «En píxeles» | Ancho × alto, enteros de 16 a 8000. |
| Medida: «En centímetros» | Ancho × alto de 0,5 a 30 cm, con un decimal, a 300 píxeles por pulgada (editable de 72 a 600). Conversión: `px = round(cm ÷ 2,54 × ppp)`. 2,5 × 3 cm a 300 ppp son 295 × 354 px. |
| Atajos de medida (D-M3) | «Cuadrada» (lado a elegir, 600 por defecto), «Tamaño carné 2,5 × 3 cm», «Pasaporte común 3,5 × 4,5 cm». Cada uno, con la nota «Confirma la medida que pide tu trámite». |
| Girar | Botón «Girar» junto a la foto: la gira 90° a la derecha cada vez. Sirve para una foto que quedó de lado; se aplica antes del encuadre, que vuelve a centrarse. La medida mostrada pasa a la girada. |
| Encuadre | Si la medida tiene otra proporción, un rectángulo con esa proporción sobre la foto. Al principio, el más grande posible y centrado. Se mueve con el dedo o el ratón; se agranda o se achica arrastrando un punto de cualquier esquina, con la esquina opuesta fija; también se acerca con pellizco, rueda o botones (de 1× a 5×); en el límite, la rueda desplaza la página y funciona con flechas, `+` y `-`. Nunca sale de la foto. «Centrar» lo restablece. |

Las entradas inválidas (vacío, fuera de rango, texto) muestran el error junto al campo y no recalculan.

### Cálculo del resultado

1. **Abrir.** Se decodifica respetando la orientación guardada por la cámara, para que la foto quede derecha. Se aplica el límite de píxeles de trabajo.
2. **Medida final.** En «Como está», la de la foto. En píxeles o centímetros, la indicada.
3. **Dibujar.** El encuadre se escala a la medida final con suavizado de alta calidad. En reducciones de más de la mitad, se hace por pasos sucesivos de mitad para evitar dientes de sierra. Las zonas transparentes de un PNG o WebP quedan sobre blanco, porque JPG no tiene transparencia.
4. **Ajustar el peso.** Se codifica en JPG buscando la **mayor calidad entre 0,30 y 0,95** cuyo archivo quepa en el peso máximo, por búsqueda binaria con un máximo de 8 codificaciones. Si 0,95 ya cabe, se usa 0,95: subir más no mejora a la vista y engorda el archivo. En «Como está», la calidad mínima de esta búsqueda es 0,50 (Q7) y, si la foto elegida pesa menos que el peso máximo, primero se busca la mayor calidad, de 0,50 a 0,95, que no supere el peso de la foto (Q8). Si no la hay, rige el peso máximo.
5. **Si no cabe con la calidad mínima:**
   * En «Como está», la medida se reduce en el factor `0,9 × √(peso máximo ÷ peso obtenido)` y se repite con calidad mínima 0,50, sin bajar de 320 px de lado mayor. Si ni así cabe, se prueba esa medida de 320 px con calidad desde 0,30. El resultado lo dice: «Para caber, la redujimos a 1280 × 960».
   * Con una medida fijada, no se entrega archivo. Se explica y se propone la mayor medida con la misma proporción que sí cabe, como botón que la aplica.
6. **Calidad baja.** Si solo cabe con una calidad menor que 0,50, se entrega con el aviso «Se ve con menos detalle; revísala con el zoom». En «Como está» solo ocurre en 320 px de lado mayor.
7. **Comprobar.** Antes de mostrar las marcas de cumplimiento, se comprueba el archivo final: su tamaño en bytes es menor o igual que el límite y, al volver a decodificarlo, sus dimensiones son las esperadas. Si algo no coincide, no se entrega y se muestra un error genérico con «Intentar de nuevo».

Cambiar el peso, la medida o el encuadre recalcula solo, con una espera de 250 ms tras el último cambio. Un cálculo en curso se descarta si llega otro.

### Datos ocultos

* **Lectura (D-M4).** Un lector propio y acotado lee solo los primeros 256 KB de un JPG, busca el bloque Exif y detecta la presencia de ubicación (bloque GPS con latitud), fecha y hora (`DateTimeOriginal` o `DateTime`) y marca o modelo de la cámara (`Make`/`Model`). No se muestran valores. Un bloque dañado se ignora sin error. En PNG, WebP y HEIC no se informa nada.
* **Salida.** La copia se genera desde Canvas, así que no lleva Exif, XMP, IPTC ni ningún otro bloque de datos: ni ubicación, ni fecha, ni modelo. Se comprueba en las pruebas analizando los bytes del resultado.

### Salidas

| Salida | Regla |
| --- | --- |
| Vista previa | El resultado real, no una simulación, junto a la original, con zoom para comparar. |
| Resumen | «Lista: {peso} · {ancho} × {alto}. Pesa {n} % menos.» y una marca por requisito: «Pesa menos de {límite} ✓», «Mide {ancho} × {alto} ✓». |
| Guardar foto | Descarga `minifoto.jpg` (ES) o `photo-shrinker.jpg` (EN). |
| Compartir | Solo si el navegador puede compartir ese archivo (`navigator.canShare({ files })`). Abre el menú nativo, para guardarla en la galería o enviarla. Cancelar no muestra error. |
| Otra foto | Vuelve al primer paso conservando el requisito y libera la foto anterior. |
| Compartir Minifoto o MiMiniApp | Tras «Guardar foto» aparece una invitación a pasar la herramienta: «Compartir Minifoto» y «Compartir MiMiniApp». Comparten solo el enlace de la página en el idioma actual (`/es/apps/minifoto/` o `/es/`), con su título y descripción; nunca la foto ni datos de ella. Usan el menú nativo si existe; si no, copian el enlace y lo confirman. Cancelar no muestra error. |

### Persistencia y privacidad

**ADR-MMA-028 (aprobada el 2026-12-04).** Minifoto procesa la foto solo en el navegador, con Canvas y sin librerías de terceros, y no la guarda en ninguna parte:

* Nada en `localStorage`, `sessionStorage`, IndexedDB ni caché. Tampoco se guarda el requisito.
* Recargar empieza de cero.
* Las direcciones temporales de la foto (`blob:`) se liberan al cambiar de foto o al salir.
* La foto y sus datos quedan fuera de la URL, del título, del registro y de las peticiones de red.
* Solo sale del dispositivo con «Guardar foto» o «Compartir», que son acciones explícitas.
* Tras cargar la página, funciona sin conexión: todo el código de Minifoto, incluido el de un *worker* si lo hay, se carga con la página y no al usarlo. No incluye un *service worker*; abrir la app sin conexión desde cero requeriría otra decisión.
* El cálculo empieza en el hilo principal. Solo se añade un *worker* con `OffscreenCanvas`, con alternativa en el hilo principal, si el prototipo no cumple los presupuestos de rendimiento; la medición y la decisión se registran en el ExecPlan.

Pie fijo: «Gratis y sin cuenta. Tu foto no sale de este dispositivo: no se sube ni se guarda».

## Experiencia

El recorrido, la voz, el movimiento y los momentos difíciles siguen la [experiencia v01](minifoto-experiencia.md):

* tres pasos: elige la foto, qué te piden y lista;
* el peso que baja como momento principal;
* contrato de movimiento: paso 280 ms, encuadre 160 ms, revelación del peso en menos de 800 ms y solo `transform` y `opacity`;
* áreas táctiles de 48 px y movimiento reducido.

**Pantalla.**
* Sin desplazamiento horizontal desde 320 px.
* En el celular, un paso por pantalla, con la acción principal fija abajo.
* Desde 1100 px, la foto a la izquierda y el requisito y el resultado a la derecha.
* Teclado completo.
* Un anuncio accesible al terminar: «Foto lista: {peso}, {ancho} por {alto}».

**Rendimiento** (con la CPU limitada 4×, como referencia de gama media):
* abrir una foto de 12 MP en menos de 1 s;
* resultado de 600 × 600 en menos de 1,5 s;
* resultado a tamaño completo en menos de 3 s;
* ninguna tarea larga de más de 200 ms en el hilo principal durante el encuadre.

### Textos de referencia ES / EN

| Uso | ES | EN |
| --- | --- | --- |
| Elegir | Elegir foto · Probar con un ejemplo · o arrástrala aquí | Choose photo · Try an example · or drop it here |
| Foto elegida | {peso} · {ancho} × {alto} | {size} · {width} × {height} |
| Datos ocultos | Esta foto dice dónde y cuándo la tomaste, y con qué celular. La copia ya no lo dirá. | This photo says where and when you took it, and with which phone. The copy won't. |
| Requisito | ¿Cuánto puede pesar como máximo? · Medida · Como está · En píxeles · En centímetros | What's the maximum file size? · Dimensions · As is · In pixels · In centimeters |
| Nota de atajos | Confirma la medida que pide tu trámite. | Check the dimensions your form asks for. |
| Resultado | Lista · Pesa {n} % menos · Guardar foto · Compartir · Otra foto | Ready · {n}% smaller · Save photo · Share · Another photo |
| Girar | Girar · Girar la foto a la derecha | Rotate · Rotate the photo to the right |
| Tras guardar | ¿Alguien más necesita reducir una foto? · Compartir Minifoto · Compartir MiMiniApp · Enlace copiado | Know someone else who needs to shrink a photo? · Share Photo Shrinker · Share MiMiniApp · Link copied |
| No cabe | Con {ancho} × {alto} no cabe en {límite} sin verse borrosa. ¿La hacemos de {ancho2} × {alto2}? | At {width} × {height} it won't fit in {limit} without blurring. Make it {width2} × {height2}? |
| Error | No pudimos abrir este archivo como foto. Prueba con un JPG o PNG. | We couldn't open this file as a photo. Try a JPG or PNG. |

### Demostración y video

* **Ejemplo (D-M5).** «Probar con un ejemplo» genera en el navegador, a partir de una semilla fija, un retrato ilustrado de 4000 × 3000 con grano, codificado a unos 4 MB. Se le añade un bloque Exif ficticio: ubicación 0° N 0° E, fecha 2026-01-01 y modelo «Cámara de ejemplo». Así la demo muestra la detección de datos ocultos sin usar una persona real ni un archivo pesado en el repositorio. Su tiempo de generación se mide en el prototipo; si impide llegar a «Lista» en menos de 10 segundos en un celular de gama media, se reduce a unos 3000 × 2250.
* **Resultado esperado con 200 KB y «Como está».** Un JPG de 4000 × 3000 o reducido, de 200 000 bytes o menos y sin Exif. Las cifras exactas se fijan en el prototipo y se reproducen en las pruebas.
* **Guion:** ver el §12.3 de la experiencia.

## Encaje con MiMiniApp

* Usa el contrato de miniapps existente (registro, metadatos, icono y carga aislada), sin cambios en contratos compartidos si se aprueba D-M1.
* No depende de Plan B, Receta a medida ni Sopesa, ni las modifica.
* El icono lo prepara el agente con la familia de siluetas, y el propietario puede sustituirlo.

## Exclusiones

* Quitar o cambiar fondos.
* Detectar o centrar caras.
* Retocar o «mejorar» la foto.
* Varias fotos a la vez.
* PDF.
* Salida en PNG o WebP (D-M2).
* Requisitos precargados por país o institución.
* Leer o mostrar las coordenadas de ubicación.
* Guardar la foto o el requisito.

## Aceptación y evidencia

| ID | Resultado verificable | Evidencia prevista |
| --- | --- | --- |
| MF-01 | El archivo final nunca supera el peso máximo y usa la mayor calidad que cabe dentro del rango. | Pruebas con un conjunto de fotos de distintos tamaños, formatos y orientaciones y límites de 20 a 2000 KB. Se comprueba el tamaño en bytes y se vuelve a decodificar cada resultado. |
| MF-02 | Medidas en píxeles y centímetros exactas, encuadre con la proporción pedida, fotos giradas por la cámara derechas, «Girar» que gira 90° a la derecha y cambia la medida, y transparencias sobre blanco. | Pruebas de dominio de conversión y encuadre; E2E con fotos de prueba que traen orientación Exif. |
| MF-03 | «No cabe»: con medida fijada no hay archivo y se propone una que cabe; en «Como está», se reduce y se dice; aviso de calidad baja. | Componentes y E2E ES/EN. |
| MF-04 | Detecta ubicación, fecha y modelo en fotos de prueba y nunca muestra sus valores. El resultado no lleva bloques Exif, XMP ni IPTC. Un Exif dañado no rompe nada. | Pruebas del lector con fotos de prueba válidas y dañadas; análisis de bytes del resultado. |
| MF-05 | Formatos admitidos, HEIC no admitido con su mensaje, archivos que no son imágenes, más de 50 MB, fotos de más de 16 MP reducidas sin bloquearse, y arrastrar o pegar en la computadora. | E2E ES/EN y medición de memoria y tiempo con una foto de 48 MP. |
| MF-06 | Encuadre con dedo, pellizco, ratón, rueda, puntos de las esquinas y teclado, sin salir de la foto; en el límite de zoom, la rueda desplaza la página; «Centrar» lo restablece. | Componentes y E2E con toque y teclado. |
| MF-07 | Guardar descarga el nombre correcto. Compartir aparece solo si se puede compartir el archivo, y cancelar no muestra error. Tras guardar, «Compartir Minifoto» y «Compartir MiMiniApp» comparten solo el enlace de la página, con menú nativo o copia. | E2E con descarga real y menú nativo simulado. |
| MF-08 | Ninguna petición de red ni escritura en almacenamiento durante todo el recorrido. Nada en la URL ni en el título. Funciona sin conexión. Las direcciones temporales se liberan. | E2E con registro de red, inspección de almacenamiento y navegador desconectado. |
| MF-09 | ES/EN completos; sin desplazamiento horizontal desde 320 px; axe en ambos temas; teclado; movimiento reducido; contrato de movimiento; áreas de 48 px; presupuestos de rendimiento con CPU 4×. | Capturas a 320/393/1440 px en claro y oscuro, axe, perfil y revisión del propietario. |
| MF-10 | Fotos reales de al menos un Android y un iPhone dan un resultado que cumple y queda derecho. | Revisión manual con fotos que aporte el propietario, o límite declarado si no es posible. |
| MF-11 | Rutas, catálogo, metadatos, icono y carga aislada del módulo; las demás miniapps conservan su recorrido. | `npm run verify`, CI y staging tras el merge. |

## Aprobación

El 2026-12-04 el propietario responde «vale, acepto todo lo que propones» y aprueba:

* esta ficha v01 y la [experiencia v01](minifoto-experiencia.md);
* ADR-MMA-028 con tres precisiones: «sin conexión» significa con la página ya abierta y sin *service worker*; 1 KB = 1000 bytes; el *worker* se decide midiendo en el prototipo;
* D-M1 a D-M5 de la experiencia (§17) tal como se recomiendan, con la salvedad de tamaño de D-M5.

Antes, a su pregunta, se confirma que el peso máximo lo escribe la persona: Minifoto no impone un peso, solo elige la calidad y, en «Como está», la medida.

Queda por aprobar y autorizar el ExecPlan [MF-01](../exec-plans/completed/MF-01-minifoto.md), que empieza con un prototipo para la aprobación visual del propietario. MF-10 depende de que el propietario aporte fotos reales de un Android y un iPhone; si no es posible, se declara como límite.

## Historial

| Fecha | Estado | Actor | Motivo |
| --- | --- | --- | --- |
| 2026-12-04 | v01 `Propuesta` | Agente (Claude Code), a petición del propietario | El propietario elige la idea («Foto para trámite» con «Quita la ubicación de tus fotos») y el nombre (Minifoto / Photo Shrinker), y pide preparar la experiencia y la ficha. Pendiente de su revisión. |
| 2026-12-04 | v01 `Aprobada` | Propietario | «vale, acepto todo lo que propones»: aprueba esta ficha, la experiencia v01, ADR-MMA-028 con sus tres precisiones y D-M1 a D-M5 como se recomiendan. No autoriza implementación. |
| 2026-12-04 | v01 `Aprobada`, enmendada | Propietario / Claude Code | Al revisar el prototipo de MF-01/I1, el propietario pide etiquetas de una sola línea, compartir la app o la web tras guardar y girar la foto. Se añaden «Girar» y «Compartir Minifoto o MiMiniApp», y se amplían MF-02 y MF-07. |
| 2026-12-04 | v01 `Aprobada`, enmendada | Propietario / Claude Code | Al revisar Minifoto en staging, el propietario pide agrandar y achicar el encuadre desde puntos en las esquinas e informa problemas en la computadora. Se añaden los puntos de las esquinas, centrados sobre cada esquina a petición suya. La rueda sigue acercando sin Ctrl, a petición suya, y en el límite de zoom desplaza la página. Se amplía MF-06. |
| 2026-12-09 | v01 `Aprobada`, enmendada | Propietario / Claude Code | «Si, haz todo lo que me recomiendas. Acepto»: aprueba Q7 (en «Como está», reducir la medida antes de bajar la calidad de 0,50) y Q8 (en «Como está», la copia no pesa más que la foto cuando puede igualarla a 0,50 o más). Cambian los pasos 4 a 6 del cálculo; las medidas fijadas siguen igual. |
