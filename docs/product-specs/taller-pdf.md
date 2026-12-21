# MimoPDF (antes Taller PDF · PDF Workshop)

**Ficha v01 · `Aprobada` · 16 de diciembre de 2026.** Contrato funcional y de experiencia preparado por el agente (Claude Code) a petición del propietario, a partir de la investigación de herramientas PDF y de la priorización V1, investigación previa en la sesión de Claude Code del 2026-12-16 (no se guardó en el repositorio). Fija el alcance de la V1, entradas, salidas, privacidad, experiencia y criterios de prueba. Depende de **ADR-MMA-031** (librerías PDF; identificador reservado según H-009 al integrar en `staging` el documento que lo crea), registrada en el [registro de decisiones](../design-docs/index.md#registro) y desarrollada en [Taller PDF: librerías PDF](../design-docs/taller-pdf-librerias.md).

El propietario la aprueba el mismo día con «Apruebo lo que propusiste pero si en el camino algo se complica o falla podemos plantear otros caminos». La aprobación incluye la ficha, el ADR y las decisiones D-T1 a D-T9 tal como se recomiendan.

**Precisión del propietario.** Si durante el prototipo o la implementación algo se complica o falla, se plantean caminos alternativos. Cualquier cambio a lo aprobado (alcance, dependencias, límites o recorrido) se presenta al propietario y se aprueba antes de implementarlo; no se adopta por iniciativa del agente.

La aprobación no autoriza implementación: eso corresponde al ExecPlan TP-01, que requiere su propia aprobación y autorización.

**Enmienda del 2026-12-16 (TP-01/I1).** Tras el prototipo técnico, el propietario responde «Acepto las cuatro» a las cuatro recomendaciones del [informe de I1](../exec-plans/active/TP-01-taller-pdf.md#informe-de-i1). Quedan así: el límite de peso baja a 50 MB (D-T5), «Como la foto» toma el lado mayor de Carta, los presupuestos de rendimiento se confirman, y la vista previa no corrige color con perfiles ICC (ADR-MMA-031, enmienda de A3 y A8).

**Enmienda del 2026-12-17 (nombre).** Después de revisar la miniapp en staging, el propietario pidió llamarla «LovePDF» o «PDFLove», en referencia a iLovePDF. El agente desaconsejó ambos nombres: imitar a propósito una marca comercial conocida puede llevar a un reclamo por confusión de marca. Propuso MimoPDF, y el propietario responde «Usar MimoPDF». El nombre pasa a ser **MimoPDF** en español y en inglés. El slug `taller-pdf`, la dirección `/apps/taller-pdf/`, las clases `tp-` y los identificadores ADR-MMA-031 y TP-01 no cambian. Los textos con el nombre («Compartir MimoPDF», Privacidad, Créditos y el aviso sin JavaScript) se actualizan. Las menciones de Taller PDF en el historial quedan como estaban.

**Enmienda del 2026-12-21 (pruebas adversariales).** En la segunda ronda de pruebas adversariales de TP-01 se confirmaron nueve fallas, en local y en `staging`. El propietario responde «Corregir las nueve» a la lista con sus propuestas. Cambian:

- **Quitar.** Cualquier otro cambio en la mesa cierra el aviso «Quitaste… · Deshacer», para que «Deshacer» no se lleve lo que se hizo después. La cuenta de 6 s se pausa mientras el foco del teclado está en «Deshacer» o el puntero sobre el aviso. El aviso también aparece si la mesa queda vacía.
- **Empezar de nuevo.** No está disponible mientras se abren archivos o se guarda.
- **Por rangos.** El signo menos (−) y los guiones tipográficos (‐ ‑) cuentan como guiones.
- **Foco.** Después de una acción, el foco nunca cae al inicio de la página. Va a la página que sigue en la mesa, o vuelve al botón que abrió la hoja, el menú o la confirmación.

Si esta ficha y el ADR difieren en un punto técnico, prevalece el ADR una vez aprobado.

## Identificación y propósito

| Campo                | Propuesta                                                                                                                                                                                         |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Nombre ES / EN       | **MimoPDF** / **MimoPDF** (enmienda del 2026-12-17; antes **Taller PDF** / **PDF Workshop**, D-T1)                                                                                                |
| ID, slug y categoría | `taller-pdf` · `productivity` (D-T1, D-T2)                                                                                                                                                        |
| Rutas                | `/es/apps/taller-pdf/` y `/en/apps/taller-pdf/`                                                                                                                                                   |
| Presentación         | `focused`, como Minifoto: las páginas necesitan todo el ancho (D-T3).                                                                                                                             |
| Usuario              | Alguien que tiene que entregar «todo en un solo PDF» para un trámite, una escuela o un trabajo, a menudo desde el celular, con documentos sensibles que no quiere subir a una página desconocida. |
| Catálogo (CAT-09)    | «Une, separa, ordena y gira tus PDF sin subirlos» / «Merge, split, reorder and rotate PDFs without uploading them».                                                                               |

**Promesa.** Suelta tus PDF o fotos, acomoda las páginas como quieras y llévate el resultado. Nada se sube: todo pasa en tu navegador.

### Las 9 herramientas de iLovePDF que cubre la V1

| iLovePDF         | En MimoPDF                                                                     |
| ---------------- | ------------------------------------------------------------------------------ |
| Unir PDF         | Soltar varios archivos: sus páginas quedan en una sola mesa → «Descargar PDF». |
| Dividir PDF      | «Separar» por rangos, página por página o cada N páginas.                      |
| Eliminar páginas | Quitar en cada miniatura, con deshacer.                                        |
| Extraer páginas  | Seleccionar → «Guardar solo estas».                                            |
| Ordenar PDF      | Arrastrar miniaturas, o moverlas con teclado y botones.                        |
| Rotar PDF        | Girar una página, las seleccionadas o todas.                                   |
| JPG a PDF        | Las fotos soltadas se vuelven páginas.                                         |
| Escanea a PDF    | En el celular, «Tomar foto» abre la cámara y la foto entra como página.        |
| PDF a JPG        | «Guardar como imágenes».                                                       |

## Contrato funcional

### Entradas y límites

| Dato                   | Regla                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Formas de agregar      | Botón «Elegir archivos» (selección múltiple), arrastrar y soltar sobre la mesa, pegar (Ctrl/Cmd+V) en la computadora, y «Tomar foto» en el celular (cámara trasera). Se puede agregar más en cualquier momento; lo nuevo entra al final.                                                                                                                                                                                                                              |
| Tipos admitidos        | PDF, JPG, PNG y WebP. HEIC/HEIF solo si el navegador lo abre; si no, el mismo mensaje que Minifoto. Otros tipos se rechazan sin afectar a los demás archivos.                                                                                                                                                                                                                                                                                                         |
| Límites (D-T5)         | Hasta **20 archivos, 200 páginas y 50 MB en total**, fijados tras el prototipo (enmienda del 2026-12-16). Se pueden subir a 100 MB si, tras reducir las copias en memoria, una prueba en un celular real de gama media lo permite; el cambio se presenta antes al propietario. Al superarlos, lo que ya está en la mesa se conserva y se explica qué no entró.                                                                                                        |
| PDF protegido (D-T6)   | Cualquier PDF cifrado, también los que abren sin contraseña pero tienen restricciones, se rechaza con su mensaje. Desbloquear queda para una versión posterior.                                                                                                                                                                                                                                                                                                       |
| PDF dañado             | Si no se puede leer, se rechaza con su mensaje. Si solo falla la vista previa de una página, la página se muestra con un marcador «Sin vista previa» y se sigue pudiendo usar (la salida no depende de la vista previa).                                                                                                                                                                                                                                              |
| Fotos                  | Se decodifican respetando la orientación de la cámara. Mayores de 16 000 000 de píxeles se reducen conservando la proporción (límite de Canvas en Safari para iOS), como en Minifoto.                                                                                                                                                                                                                                                                                 |
| Hoja para fotos (D-T4) | «Carta» (21,6 × 27,9 cm) por defecto, «A4» (21 × 29,7 cm) o «Como la foto»: la proporción de la foto con el lado mayor de Carta (27,94 cm), así una foto de 4000 × 3000 px da una hoja de 27,94 × 20,96 cm (enmienda del 2026-12-16). Vertical u horizontal según la foto. Margen de 1 cm por defecto, o «Sin margen». La foto se ajusta completa y centrada, sin recortar. La elección vale para todas las fotos y se recuerda solo mientras la página siga abierta. |

### La mesa (estado de trabajo)

La mesa es una lista ordenada de páginas. Cada página guarda: archivo de origen, número de página en el origen (o la foto) y giro acumulado (0, 90, 180 o 270°). Las operaciones cambian solo esa lista; los archivos de origen nunca se modifican.

| Operación          | Regla                                                                                                                                                                                                                                                                                                                                 |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ordenar            | Arrastrar con el mouse o, en pantallas táctiles, mantener presionado 300 ms y arrastrar (así el desplazamiento normal sigue funcionando). Desplazamiento automático cerca de los bordes. Con teclado: la página enfocada se mueve con `Alt` + flechas; también con los botones «Mover antes» y «Mover después» del menú de la página. |
| Girar              | 90° a la derecha por toque. Sobre una página, las seleccionadas o «Girar todas». Es un giro sin pérdida: se guarda como rotación de la página, no se redibuja.                                                                                                                                                                        |
| Quitar             | Por página o las seleccionadas. Aviso «Quitaste 1 página · Deshacer» durante 6 s, también si la mesa queda vacía. Otro cambio lo cierra, y la cuenta se pausa mientras el foco del teclado está en «Deshacer» o el puntero sobre el aviso (enmienda del 2026-12-21).                                                                  |
| Seleccionar        | Casilla en cada miniatura; «Seleccionar todas» / «Quitar selección». Con teclado: `Espacio`.                                                                                                                                                                                                                                          |
| Deshacer / Rehacer | Hasta 50 pasos, con botones y `Ctrl/Cmd+Z` / `Ctrl/Cmd+Shift+Z`. Agregar archivos también se puede deshacer.                                                                                                                                                                                                                          |
| Ver en grande      | Tocar una miniatura abre la página a todo el ancho, con flechas para pasar de página y las mismas acciones (girar, quitar, seleccionar). `Esc` cierra.                                                                                                                                                                                |
| Empezar de nuevo   | Vacía la mesa con confirmación y libera la memoria. No está disponible mientras se abren archivos o se guarda (enmienda del 2026-12-21).                                                                                                                                                                                              |

Cada archivo de origen recibe una marca de color (violeta, lima, coral y sus variantes, en ciclo) y su nombre en una etiqueta, para que se vea de dónde viene cada página después de mezclar.

### Salidas

| Salida                        | Regla                                                                                                                                                                                                                                                                                                                                         |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Descargar PDF                 | Todas las páginas de la mesa, en su orden y con su giro, en un solo PDF. Botón principal, siempre visible: «Descargar PDF · {n} páginas».                                                                                                                                                                                                     |
| Guardar solo estas            | Con selección activa: solo las seleccionadas, en el orden de la mesa.                                                                                                                                                                                                                                                                         |
| Separar                       | Tres modos: «Cada página en un PDF», «Cada {N} páginas» (N de 1 a 100) y «Por rangos» (texto como `1-3, 5, 8-`, numerado según la mesa; el signo menos y los guiones tipográficos cuentan como guiones, enmienda del 2026-12-21). Los rangos inválidos o fuera de la mesa muestran el error junto al campo. Varios PDF se entregan en un ZIP. |
| Guardar como imágenes         | Cada página (o las seleccionadas) en JPG, a 150 ppp («Normal») o 300 ppp («Alta»), con calidad 0,90 y fondo blanco. Ninguna imagen supera 16 MP: si hace falta se reduce y se dice. Una sola página → un JPG; varias → un ZIP.                                                                                                                |
| Compartir                     | Junto a cada descarga, solo si el navegador puede compartir ese archivo (`navigator.canShare({ files })`). Cancelar no muestra error.                                                                                                                                                                                                         |
| Compartir MimoPDF o MiMiniApp | Tras la primera descarga, igual que en Minifoto: comparte solo el enlace de la página en el idioma actual, nunca archivos ni datos de ellos.                                                                                                                                                                                                  |

**Nombres de archivo.** Con un solo origen: `{nombre}-editado.pdf` / `{name}-edited.pdf`. Con varios: `unido.pdf` / `merged.pdf`. Separar: `{nombre}-parte-{k}.pdf` dentro de `{nombre}-separado.zip` / `{name}-part-{k}.pdf` dentro de `{name}-split.zip`. Imágenes: `{nombre}-pagina-{kk}.jpg` dentro de `{nombre}-imagenes.zip` / `{name}-page-{kk}.jpg` dentro de `{name}-images.zip`. `{nombre}` es el del primer archivo, sin extensión y sin caracteres no válidos.

**Fidelidad.**

- Las páginas de un PDF se copian tal cual: el texto sigue siendo seleccionable, y las imágenes y gráficos no pierden calidad.
- Las fotos entran sin recomprimir cuando son JPG sin giro pendiente. En los demás casos se codifican una vez a JPG con calidad 0,92 (o PNG si tienen transparencia).
- Se pueden perder el índice o marcadores, los enlaces internos entre páginas y los campos rellenables. Se avisa en «Cómo funciona» y no en cada descarga.

**Datos ocultos.**

- El PDF resultante no copia los datos de documento de los originales (autor, título, programa). Solo lleva el programa productor que ponga la librería.
- Las fotos JPG pierden sus bloques Exif, XMP e IPTC (ubicación, fecha, modelo) antes de entrar al PDF, sin recomprimir: se quitan esos bloques de los bytes.
- Las pruebas lo comprueban analizando la salida.

### Persistencia y privacidad

Según PRIV-01 y ADR-MMA-031:

- Nada se guarda en `localStorage`, `sessionStorage`, IndexedDB ni caché. Recargar empieza de cero.
- Si hay páginas en la mesa, salir o recargar pide confirmación con el aviso nativo del navegador (D-T8).
- Los archivos y sus nombres quedan fuera de la URL, del título, del registro y de las peticiones de red. Las direcciones `blob:` se liberan al descargar, al quitar archivos y al salir.
- Solo salen del dispositivo con «Descargar» o «Compartir», que son acciones explícitas.
- La única actividad de red es la carga de la propia página y de sus librerías y recursos, todos servidos desde el mismo sitio.
- **Sin conexión:** con la página abierta y sus librerías ya cargadas (empiezan a descargarse solas al abrirla), todo funciona sin conexión. Algunos PDF necesitan recursos extra solo para la vista previa (fuentes no incrustadas, ciertos escaneos). Si se usan sin conexión, la miniatura puede verse incompleta, pero la salida no cambia.

**Página de Privacidad.** Agregar la entrada de MimoPDF: «Los archivos que eliges se procesan en tu navegador; no se suben ni se guardan. MimoPDF no usa almacenamiento del navegador». Sin cambios en la tabla de almacenamiento.

**Página de Créditos.** Agregar las librerías y recursos de terceros con su licencia (lista en el ADR).

Pie fijo: «Gratis y sin cuenta. Tus archivos no salen de este dispositivo: no se suben ni se guardan».

## Experiencia

### Cómo debe sentirse

Como **una mesa grande donde extiendes hojas impresas**. Nada de elegir antes una herramienta: pones los papeles, los ves todos y los acomodas con las manos. La sensación buscada es «esto fue más fácil que iLovePDF y no tuve que subir nada».

**Voz.** Directa, tranquila y concreta, en español latino neutro con tuteo: «Suelta tus PDF o fotos aquí», «Listo: 12 páginas», «Este PDF está protegido. Por ahora no podemos abrirlo». Sin tecnicismos («rasterizar», «cifrado», «metadatos»): se dice lo que pasa («se convierte en imagen», «tiene contraseña», «datos ocultos»).

### Recorrido

1. **Mesa vacía.** Zona grande «Suelta tus PDF o fotos aquí», con «Elegir archivos», «Tomar foto» (solo en pantallas táctiles) y «Probar con un ejemplo». Debajo, la promesa en una línea: «Une, separa, ordena y gira. Sin subir nada».
2. **Llegan las páginas: el momento principal.** Las miniaturas aparecen repartidas como cartas, una tras otra, con su color de origen. Las vistas previas se dibujan de forma progresiva: primero un marcador con la proporción correcta y el número, después la imagen.
3. **Acomodar.** Arrastrar, girar y quitar con respuesta inmediata. Al soltar una página, las demás se hacen a un lado con animación de posición.
4. **Llevarse el resultado.** Barra fija abajo con «Descargar PDF · {n} páginas» y «Más formas de guardar» (Separar, Guardar solo estas, Como imágenes). Al terminar, una hoja «Listo: {n} páginas · {peso}» con «Compartir», «Seguir editando» y la invitación a compartir la app.

**Con selección activa,** la barra inferior cambia a «{n} seleccionadas: Girar · Quitar · Guardar solo estas · Cancelar».

### Movimiento

Contrato del sitio (FE-Q01–Q09, ADR-MMA-018 y ADR-MMA-022):

- solo `transform` y `opacity`;
- duraciones: reparto de cartas a 40 ms entre páginas (máximo 600 ms en total; las que no se ven aparecen sin animación), reacomodo al arrastrar 160 ms y hojas 280 ms;
- con movimiento reducido, todo aparece sin desplazamiento.

### Pantalla y accesibilidad

- Sin desplazamiento horizontal desde 320 px. Dos miniaturas por fila en 320 px, tres en 393 px y de 6 a 8 en escritorio.
- Áreas táctiles de 48 px.
- La mesa es una cuadrícula navegable con flechas. `Espacio` selecciona, `Alt` + flechas mueve, `R` gira y `Supr` quita.
- Cada acción se anuncia en una región accesible: «Página 3 movida a la posición 1», «Página 5 girada», «Quitaste 2 páginas».
- Arrastrar nunca es la única forma de hacer algo.
- Después de una acción, el foco no cae al inicio de la página: va a la página que sigue en la mesa, o vuelve al botón que abrió la hoja, el menú o la confirmación (enmienda del 2026-12-21).
- Contraste y axe en claro y oscuro.

### Rendimiento (con la CPU limitada 4×)

- Primera miniatura en menos de 1 s y las 20 primeras en menos de 3 s para un PDF de 20 páginas.
- Descargar la unión de 3 PDF con 30 páginas en total en menos de 2 s.
- Ninguna tarea larga de más de 200 ms en el hilo principal mientras se arrastra (INP ≤ 200 ms).
- Confirmadas tal cual tras el prototipo (enmienda del 2026-12-16); las mediciones están en el ExecPlan.

### Textos de referencia ES / EN

| Uso             | ES                                                                                    | EN                                                                           |
| --------------- | ------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Vacío           | Suelta tus PDF o fotos aquí · Elegir archivos · Tomar foto · Probar con un ejemplo    | Drop your PDFs or photos here · Choose files · Take photo · Try an example   |
| Promesa         | Une, separa, ordena y gira. Sin subir nada.                                           | Merge, split, reorder and rotate. Nothing gets uploaded.                     |
| Barra principal | Descargar PDF · {n} páginas · Más formas de guardar                                   | Download PDF · {n} pages · More ways to save                                 |
| Página          | Girar · Quitar · Mover antes · Mover después · Ver en grande                          | Rotate · Remove · Move earlier · Move later · View larger                    |
| Selección       | {n} seleccionadas · Guardar solo estas · Cancelar                                     | {n} selected · Save only these · Cancel                                      |
| Deshacer        | Quitaste {n} página(s) · Deshacer                                                     | Removed {n} page(s) · Undo                                                   |
| Separar         | Cada página en un PDF · Cada {N} páginas · Por rangos · Ejemplo: 1-3, 5, 8-           | Each page as a PDF · Every {N} pages · By ranges · Example: 1-3, 5, 8-       |
| Imágenes        | Guardar como imágenes · Normal · Alta                                                 | Save as images · Normal · High                                               |
| Hoja para fotos | Tamaño de hoja · Carta · A4 · Como la foto · Margen                                   | Page size · Letter · A4 · Same as photo · Margin                             |
| Listo           | Listo: {n} páginas · {peso} · Compartir · Seguir editando                             | Done: {n} pages · {size} · Share · Keep editing                              |
| Protegido       | Este PDF está protegido con contraseña o restricciones. Por ahora no podemos abrirlo. | This PDF is protected with a password or restrictions. We can't open it yet. |
| Dañado          | No pudimos leer «{archivo}». Puede estar dañado.                                      | We couldn't read “{file}”. It may be damaged.                                |
| Límite          | No cabe todo: el máximo es {límite}. Agregamos lo que entró.                          | That's too much: the limit is {limit}. We added what fit.                    |
| Salir           | (aviso nativo del navegador)                                                          | (browser's native prompt)                                                    |

### Demostración y video

- **Ejemplo (D-T9).** «Probar con un ejemplo» genera en el navegador, con la misma librería, dos documentos ficticios y deterministas: «Contrato de renta» (3 páginas) y «Comprobante de domicilio» (1 página, **acostada**). Así la demo muestra unir y girar sin usar datos reales ni archivos en el repositorio. Se usan textos en español con acentos y «ñ», en una fuente estándar de PDF.
- **Resultado esperado:** girar la página 4 y moverla a la posición 1 da un PDF de 4 páginas con el comprobante derecho al inicio. Se reproduce en las pruebas.
- **Guion (20–30 s):** activar el modo avión en pantalla → «¿Cuántas veces subiste tu INE a una página que no conoces?» → soltar dos PDF y una foto → arrastrar, girar → «Descargar PDF» → «Nunca salió de mi celular». Enlace directo en su idioma.

## Encaje con MiMiniApp

- Usa el contrato de miniapps existente (registro, metadatos, icono propio en `public/brand/taller-pdf/` y carga aislada).
- Las librerías y recursos se cargan solo en esta miniapp; el catálogo y las demás miniapps no descargan nada nuevo (ADR).
- No depende de Minifoto, Cuentas claras, Sopesa, Receta a medida ni Plan B, ni las modifica. Repite a propósito la lógica de orientación de fotos de Minifoto: compartirla sería un contrato común, que queda para otra decisión.

## Exclusiones de la V1

- Comprimir, numerar páginas, marca de agua y firmar: van en la V2.
- Recortar fotos o páginas (D-T7), corregir la perspectiva de las fotos y mejorar escaneos.
- Abrir o crear PDF con contraseña.
- OCR, conversiones con Word, Excel, PowerPoint o HTML, y PDF/A.
- Editar el contenido de las páginas o rellenar formularios.
- Conservar índices, marcadores y enlaces internos.
- Guardar el trabajo en el navegador.
- Tamaño Oficio (D-T4).

## Aceptación y evidencia

| ID    | Resultado verificable                                                                                                                                                                                                                                      | Evidencia prevista                                                                                      |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| TP-01 | Unir: la salida tiene la suma de páginas en el orden de la mesa, y el texto de cada página es idéntico al del origen.                                                                                                                                      | Pruebas de dominio y E2E con PDF de prueba que llevan un texto marcador por página, leído de la salida. |
| TP-02 | Ordenar, girar, quitar y deshacer/rehacer se reflejan exactamente en la salida (orden, rotación 0/90/180/270).                                                                                                                                             | Dominio (lista de la mesa) y E2E con lectura de la rotación de cada página.                             |
| TP-03 | Separar en sus tres modos: el número y el contenido de las partes son correctos; los rangos inválidos dan error; el ZIP es válido (CRC correcto) y se abre en Windows, macOS y Android.                                                                    | Dominio (análisis de rangos, ZIP) y E2E descomprimiendo el resultado.                                   |
| TP-04 | «Guardar solo estas» respeta la selección y el orden de la mesa.                                                                                                                                                                                           | Componentes y E2E.                                                                                      |
| TP-05 | Fotos a páginas: hoja Carta, A4 y «Como la foto» con las medidas exactas, el margen y la orientación correctos; fotos giradas por la cámara quedan derechas; ninguna imagen incrustada lleva Exif, XMP ni IPTC; un JPG sin giro entra sin recomprimir.     | Dominio y análisis de bytes de la salida con fotos de prueba (con orientación y ubicación).             |
| TP-06 | Imágenes: un JPG por página a 150 o 300 ppp con las dimensiones esperadas y sin superar 16 MP; una página → JPG, varias → ZIP.                                                                                                                             | E2E con decodificación de los resultados.                                                               |
| TP-07 | Errores: PDF protegido (con y sin contraseña de apertura), dañado, tipo no admitido y límites superados. Cada caso muestra su mensaje y no afecta a lo que ya está en la mesa.                                                                             | E2E ES/EN con archivos de prueba.                                                                       |
| TP-08 | Privacidad: ninguna petición de red fuera de los recursos del propio sitio; nada en almacenamiento, URL ni título; direcciones `blob:` liberadas; funciona sin conexión con la página ya cargada; la salida no copia datos de documento de los originales. | E2E con registro de red, inspección de almacenamiento, navegador desconectado y análisis de la salida.  |
| TP-09 | Seguridad: la configuración del visor no evalúa código ni ejecuta scripts de PDF; un PDF malformado o enorme no bloquea la pestaña (se cancela con un tiempo máximo y se explica).                                                                         | Pruebas con un conjunto de PDF malformados y revisión de la configuración.                              |
| TP-10 | Accesibilidad y pantalla: ES/EN completos; sin desplazamiento horizontal desde 320 px; todas las operaciones con teclado y anunciadas; arrastre táctil y con mouse; 48 px; movimiento reducido; axe en ambos temas.                                        | Capturas a 320/393/1440 px en claro y oscuro, axe y E2E con teclado y toque.                            |
| TP-11 | Rendimiento: presupuestos de la sección Experiencia con CPU 4× y los límites D-T5 medidos en un celular de gama media.                                                                                                                                     | Perfil y medición registrados en el ExecPlan.                                                           |
| TP-12 | Integración: rutas, catálogo, metadatos, icono, Créditos y Privacidad actualizados; las librerías no aparecen en otras páginas; la publicación selectiva incluye los recursos solo con esta miniapp; las demás miniapps conservan su recorrido.            | `npm run verify`, inspección de `dist/`, prueba de publicación selectiva, CI y staging.                 |
| TP-13 | Archivos reales: al menos tres PDF reales (un estado de cuenta, un escaneo y uno con muchas páginas) y fotos de un Android y un iPhone dan un resultado correcto.                                                                                          | Revisión manual con archivos que aporte el propietario, o límite declarado.                             |

## Decisiones del propietario

Aprobadas el 2026-12-16 tal como se recomiendan.

| #    | Decisión                                 | Resolución                                                                                                                                                 |
| ---- | ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D-T1 | Nombre y slug                            | Taller PDF / PDF Workshop, `taller-pdf` (alternativa: PDF a la mano / PDF at Hand). Enmendado el 2026-12-17: MimoPDF en ambos idiomas, con el mismo slug.  |
| D-T2 | Categoría                                | `productivity`, como Minifoto.                                                                                                                             |
| D-T3 | Presentación                             | `focused`.                                                                                                                                                 |
| D-T4 | Hoja para fotos                          | Carta por defecto, más A4 y «Como la foto». Oficio fuera de la V1, porque su medida cambia según el país.                                                  |
| D-T5 | Límites                                  | 20 archivos, 200 páginas y 100 MB como punto de partida; se fijan tras medir en el prototipo. **Fijados el 2026-12-16:** 20 archivos, 200 páginas y 50 MB. |
| D-T6 | PDF protegidos                           | Rechazarlos en la V1 con un mensaje claro. Desbloquear queda para la V3.                                                                                   |
| D-T7 | Recorte de fotos                         | Fuera de la V1. En la V2, evaluar si compartir el recorte de Minifoto (requeriría decidir un componente común).                                            |
| D-T8 | Aviso al salir con trabajo sin descargar | Sí, con el aviso nativo del navegador.                                                                                                                     |
| D-T9 | Ejemplo                                  | Dos documentos ficticios generados en el navegador, uno con una página acostada.                                                                           |
| ADR  | Librerías y recursos                     | ADR-MMA-031 en el [registro de decisiones](../design-docs/index.md#registro).                                                                              |

## Historial

| Fecha      | Estado                     | Actor                                            | Motivo                                                                                                                                                                                                                                                                                                             |
| ---------- | -------------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 2026-12-16 | v01 `Propuesta`            | Agente (Claude Code), a petición del propietario | Tras la investigación y la priorización de herramientas PDF, el propietario pide «Preparar ficha y ADR» para la V1 de 9 herramientas.                                                                                                                                                                              |
| 2026-12-16 | v01 `Aprobada`             | Propietario                                      | «Apruebo lo que propusiste pero si en el camino algo se complica o falla podemos plantear otros caminos»: aprueba esta ficha, el ADR y D-T1 a D-T9 como se recomiendan, con la precisión de plantear alternativas si algo falla. No autoriza implementación.                                                       |
| 2026-12-16 | v01 `Aprobada`, registrada | Agente (Claude Code)                             | Se registra en el repositorio con el ExecPlan [TP-01](../exec-plans/active/TP-01-taller-pdf.md) en `Borrador`. Sin cambios de contenido: el identificador provisional pasa a ADR-MMA-031 y los enlaces a la investigación previa, que no está en el repositorio, se sustituyen por su descripción.                 |
| 2026-12-16 | v01 `Aprobada`, enmendada  | Propietario / Claude Code                        | «Acepto las cuatro»: tras el informe de I1 de TP-01, D-T5 queda en 20 archivos, 200 páginas y 50 MB; «Como la foto» toma el lado mayor de Carta; los presupuestos de rendimiento se confirman; y la vista previa no corrige color con perfiles ICC.                                                                |
| 2026-12-21 | v01 `Aprobada`, enmendada  | Propietario / Claude Code                        | «Corregir las nueve»: tras la segunda ronda de pruebas adversariales de TP-01, cambian Quitar (otro cambio cierra el aviso, pausa con el foco o el puntero y aviso con la mesa vacía), Empezar de nuevo (no disponible mientras se abre o se guarda), Por rangos (otros guiones) y el foco después de cada acción. |
