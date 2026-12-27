# Copia segura · Safe Copy

**Ficha v01 · `Aprobada` · 27 de diciembre de 2026.** Preparada por el agente (Claude Code) a partir de la [ronda 3 de investigación](../references/investigacion-miniapps-ronda-3.md). El propietario la aprueba ese día con «Las dos (Recommended)», con D-S1 a D-S5 según lo recomendado. Plan: [CS-01](../exec-plans/active/CS-01-copia-segura.md).

## Propósito

Alguien te pide una foto de tu identificación. Eliges la foto, escribes para qué es y tapas lo que no hace falta. Obtienes una copia con la marca «Solo para…» repetida sobre todo el documento, sin que la foto salga de tu dispositivo.

| Campo | Valor |
| --- | --- |
| Slug y categoría | `copia-segura`, `productivity`, presentación `focused` |
| Descripción | ES: «Marca la copia de tu identificación antes de enviarla.» · EN: “Mark your ID copy before you send it.” |
| Usuario | Quien envía su identificación para rentar, trabajar, abrir una cuenta o hacer un trámite |

**Lo que no promete.** La marca dificulta que usen la copia para otra cosa; no lo impide. La interfaz lo dice con esas palabras. No es una firma, no certifica nada y no da consejos legales.

## Contrato funcional

### Entradas y límites

| Entrada | Regla |
| --- | --- |
| Fotos | Una o dos: frente y, si se quiere, vuelta. JPG, PNG o WebP; HEIC solo si el navegador lo abre. Hasta 50 MB cada una y 16 millones de píxeles de trabajo, como Minifoto. Se pueden girar. |
| ¿Para qué es? | Obligatorio, de 3 a 60 caracteres. Sugerencias que se tocan: «Renta», «Empleo», «Trámite». |
| ¿Para quién es? | Opcional, hasta 40 caracteres. |
| Fecha | La de hoy, incluida por defecto. Se puede quitar, pero no cambiar. |
| Zonas tapadas | Hasta 20 rectángulos entre las dos fotos. Se dibujan, mueven, ajustan y quitan con dedo, ratón o teclado. |
| Marca | Tres intensidades: suave, media (por defecto) y fuerte. |

### Resultado

1. **Marca.** «Solo para {uso} · {destinatario} · {fecha}» en líneas diagonales onduladas que cubren toda la imagen. La posición y la ondulación cambian en cada copia, con `crypto.getRandomValues`. Cada letra lleva un tono claro y uno oscuro para verse sobre cualquier fondo.
2. **Zonas tapadas.** Rectángulos opacos pintados en los píxeles de la copia, **antes** de la marca. Nunca difuminado ni pixelado, que a veces se pueden revertir.
3. **Archivo.** Un solo JPG nuevo; con dos fotos, el frente arriba y la vuelta abajo. Cada cara mide como máximo 2000 px de lado mayor. No conserva ubicación, fecha de captura ni modelo de cámara.
4. **Nombre del archivo.** `copia-segura-AAAA-MM-DD.jpg`, sin el uso ni el destinatario.
5. **Salidas, por acción explícita.** «Guardar copia» y «Compartir» con el menú nativo, si el dispositivo puede compartir archivos.

Antes de guardar se muestra el recordatorio: «Pregunta si aceptan una copia marcada y revisa que se lea lo necesario».

### Persistencia y privacidad

**No guarda nada:** ni la foto, ni el texto, ni las zonas, tampoco en `sessionStorage`. Recargar o cerrar la página lo borra todo, y la interfaz lo avisa. No hay peticiones de red durante el recorrido. Con la página ya abierta funciona sin conexión, igual que Minifoto.

## Experiencia

La foto ocupa el centro y la marca aparece **en vivo** mientras se escribe el uso: ese es el momento principal y lo que se graba en el video. Debajo, tres controles en orden: para qué es, qué tapar y qué tan fuerte. La vista previa usa el mismo dibujo que la copia final, a menor tamaño.

| Uso | ES | EN |
| --- | --- | --- |
| Arranque | Elige la foto de tu identificación · Ver un ejemplo | Choose the photo of your ID · See an example |
| Uso | ¿Para qué es esta copia? | What is this copy for? |
| Marca | Solo para {uso} · {fecha} | Only for {use} · {date} |
| Tapar | Tapa lo que no necesitan | Cover what they don't need |
| Límite | Dificulta que la usen para otra cosa; no lo impide. | It makes misuse harder; it can't prevent it. |
| Privacidad | Tu foto no sale de este dispositivo hasta que tú la envías. | Your photo stays on this device until you send it. |

### Demostración

«Ver un ejemplo» dibuja una identificación **ficticia** en Canvas, con el texto «Documento de ejemplo», un nombre inventado y una silueta. No imita el documento de ningún país. Uso de ejemplo: «Renta del departamento». Resultado esperado: la marca cruza la foto y los datos, el número queda tapado y el JPG no tiene bloque Exif.

## Exclusiones

PDF de entrada o de salida, recorte y enderezado, detección automática de datos o de caras, plantillas por país, marcas invisibles, recomendaciones legales por país, historial de copias enviadas, dependencias nuevas y producción.

Un paso para convertir la copia en PDF ya existe en MimoPDF.

## Decisiones del propietario

Aprobadas el 2026-12-27 según la recomendación.

| ID | Decisión | Aprobado |
| --- | --- | --- |
| D-S1 | Nombre | **Copia segura** / **Safe Copy**: es como lo llama la prensa y se entiende al instante. Riesgos: «segura» puede sonar a garantía, por eso el límite está siempre visible, y ya existe un proyecto de código abierto con ese nombre. Alternativa: **Copia marcada** / **Marked Copy**. |
| D-S2 | Guardar algo entre visitas | Nada. Es un documento sensible. |
| D-S3 | Fecha editable | No. Que sea siempre la de hoy ayuda a saber cuándo se envió. |
| D-S4 | Salida | Solo JPG en la primera versión. |
| D-S5 | Compartir código con Minifoto | No por ahora: la miniapp lleva su propia versión de lo que necesita. Convertirlo en pieza común es un cambio de plataforma aparte. |

**Decisión técnica aprobada (identificador previsto ADR-MMA-034, por reservar al integrarse en `staging`):** procesamiento local con Canvas, sin librerías y sin guardar nada, con descarga y menú nativo como acciones explícitas. Repite el patrón aprobado en ADR-MMA-028. Registrada en el [índice de decisiones](../design-docs/index.md).

## Aceptación y evidencia prevista

| ID | Criterio observable | Comprobación |
| --- | --- | --- |
| CS-A01 | La marca cubre toda la imagen: ningún cuadro de una quinta parte del ancho queda sin marca, en las tres intensidades y sobre fondos claros, oscuros y mezclados. | Análisis de píxeles de la copia. |
| CS-A02 | Lo tapado no se puede recuperar: todos los píxeles de la zona tienen el color opaco o el de la marca, sin rastro del original. | Comparación de dos fotos que solo difieren bajo la zona: las copias son idénticas con la misma semilla. |
| CS-A03 | Los datos sin tapar se siguen leyendo con la intensidad media. | Revisión del propietario con el ejemplo y con un documento propio, que no se guarda ni se comparte. |
| CS-A04 | Dos copias seguidas tienen marcas distintas. | Unitarias y E2E. |
| CS-A05 | El JPG no lleva Exif, abre derecho y el nombre no revela el uso. | Lectura del archivo descargado. |
| CS-A06 | Nada en el almacenamiento del navegador y ninguna petición de red. | E2E con ambos inspeccionados. |
| CS-A07 | Formatos no admitidos, archivos dañados, más de 50 MB y fotos de más de 16 megapíxeles tienen respuesta clara. | E2E ES/EN. |
| CS-A08 | Las zonas se crean, mueven, ajustan y quitan también con teclado; 48 px, 320 px y texto al 200 % sin desplazamiento lateral, claro y oscuro, movimiento reducido y axe. | E2E y revisión manual. |
| CS-A09 | La vista previa responde en menos de 100 ms al escribir, con CPU 4×. | Medición en Chromium. |
| CS-A10 | Fotos reales de un Android y un iPhone dan una copia correcta. | Propietario, o límite declarado. |

Las pruebas usan solo documentos sintéticos. **Ninguna identificación real entra en el repositorio, en las capturas ni en los videos.**

## Historial

| Fecha | Versión | Actor | Cambio |
| --- | --- | --- | --- |
| 2026-12-27 | v01 `Propuesta` | Claude Code | Ficha inicial, para que el propietario decida. |
| 2026-12-27 | v01 `Aprobada` | Propietario | «Las dos (Recommended)», en respuesta a «¿Qué miniapps apruebas y me autorizas a construir?», que explicaba que autorizar aprueba la ficha y el plan con las decisiones recomendadas. Registrado por Claude Code. |
