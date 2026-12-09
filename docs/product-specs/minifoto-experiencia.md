# Minifoto · Photo Shrinker — definición de producto: experiencia

**v01 · `Aprobada` · 4 de diciembre de 2026.** Preparada por el agente (Claude Code) a petición del propietario, a partir de la [investigación de webs útiles](../references/investigacion-webs-utiles.md) y de su complemento (§15). El propietario elige la idea el 2026-12-04: «Foto para trámite» junto con «Quita la ubicación de tus fotos». Del nombre descarta «Foto para trámite» («demasiado formal») y los nombres que no decían que es un compresor; elige **Minifoto** y, en inglés, **Photo Shrinker** («Photo Shrinker está bien»). El propietario la aprueba el mismo día con «vale, acepto todo lo que propones», junto con la [ficha v01](minifoto.md), ADR-MMA-028 y D-M1 a D-M5 tal como se recomiendan (§17). La aprobación no autoriza implementación: eso corresponde al ExecPlan [MF-01](../exec-plans/completed/MF-01-minifoto.md).

Si este documento y la [ficha funcional](minifoto.md) difieren en un cálculo, un límite o un dato, prevalece la ficha. En tono, voz y lenguaje visual prevalece este documento.

---

## 1. En una frase

**Minifoto deja tu foto en el peso y la medida que te piden, sin que salga de tu celular.**

El valor no es comprimir. Es el momento en que el formulario por fin acepta la foto, y la tranquilidad de no haberla subido a un sitio desconocido.

---

## 2. Para quién y en qué momento llega

Llega a mitad de un trámite: una solicitud de empleo, una inscripción escolar, una visa, una beca, un registro del gobierno. El formulario dice «JPG, máximo 200 KB» y la foto del celular pesa 4 MB. La persona:

* tiene prisa y algo de frustración, porque el formulario ya la rechazó;
* muchas veces está en el celular; otras, en una computadora prestada o en un cibercafé;
* no sabe qué es un KB ni qué es «calidad JPEG», y no tiene por qué saberlo;
* desconfía, con razón, de subir su foto de identificación a una página cualquiera.

**Consecuencia de diseño:** cero conceptos técnicos por delante. La persona copia lo que dice el formulario y Minifoto hace el resto.

---

## 3. Cómo debe sentirse

* **Alivio:** «listo, ya pasa».
* **Certeza:** el resultado dice el peso exacto y la medida exacta, en grande, y una marca de que cumple.
* **Confianza:** se nota que la foto no se sube. No basta con decirlo: la app funciona sin conexión.
* **Rapidez:** de elegir la foto a tenerla lista, menos de 10 segundos.

**Prueba rápida para cualquier pantalla:** si alguien con el formulario abierto en otra pestaña la mira, ¿sabe qué tocar en menos de 2 segundos? Si no, la pantalla está mal.

---

## 4. Personalidad y voz

### 4.1 Personalidad

Un amigo que sabe de computadoras y te lo resuelve sin hacerte sentir torpe. Concreto, rápido, un poco cómplice con la burocracia («los formularios son así»), nunca condescendiente.

### 4.2 Reglas de redacción

* Trato de tú, español latinoamericano neutro (PROD-03).
* Hablar con las palabras del formulario: «peso», «tamaño», «medida», «JPG». «KB» y «MB» sí, porque los formularios los usan; «calidad JPEG», «compresión» o «metadatos», no, salvo en una explicación opcional.
* Números siempre con unidad y en grande cuando son el resultado.
* Nunca prometer que el trámite aceptará la foto. Prometer lo que se controla: «Pesa 196 KB y mide 600 × 600».

### 4.3 Ejemplos

| Situación | Sí | No |
| --- | --- | --- |
| Invitación inicial | «Elige la foto que quieres reducir.» | «Cargue un archivo de imagen para su procesamiento.» |
| Pedir el requisito | «¿Cuánto puede pesar como máximo?» | «Defina el tamaño de compresión objetivo.» |
| Resultado | «Lista: 196 KB · 600 × 600. Pesa 95 % menos.» | «Compresión completada con calidad 0,72.» |
| Datos ocultos | «Tu foto decía dónde y cuándo la tomaste, y con qué celular. La copia ya no lo dice.» | «Se han eliminado los metadatos EXIF.» |
| No cabe | «Para pesar menos de 20 KB, la foto se vería borrosa. Prueba con una medida más chica.» | «Error: no se pudo alcanzar el objetivo.» |

---

## 5. Principios de experiencia

1. **Copia el formulario, no aprendas fotografía.** Los campos se llaman como en los formularios y aceptan lo que dicen: «200 KB», «2,5 × 3 cm», «600 × 600 px».
2. **Un resultado, no un menú de opciones.** Minifoto elige la mejor calidad que cabe en el peso. No hay deslizador de calidad.
3. **El peso manda.** Si el peso pedido obliga a reducir la medida y la persona no fijó una, se reduce sola y lo dice.
4. **La foto nunca sale.** Ni se sube, ni se guarda en el navegador, ni aparece en la dirección de la página.
5. **Lo que entra, sale reconocible.** El encuadre lo decide la persona; Minifoto no recorta caras ni «mejora» la foto.

---

## 6. El recorrido: tres pasos

En el celular, un paso por pantalla. En la computadora, los tres caben juntos: la foto a la izquierda, el requisito y el resultado a la derecha.

### Paso 1 — Elige la foto

* Botón grande: «Elegir foto». En el celular abre la galería o la cámara; en la computadora también se puede arrastrar o pegar.
* Debajo, más discreto: «Probar con un ejemplo», que carga una foto ilustrada pesada (§12.3).
* Al cargar, se muestra en grande lo que pesa y mide: «4,2 MB · 4032 × 3024». Si trae datos ocultos, aparece una línea: «Esta foto dice dónde y cuándo la tomaste».

### Paso 2 — ¿Qué te piden?

* **Peso máximo**, el único dato obligatorio: un campo numérico con «KB» y atajos de un toque (100, 200, 500 KB, 1 MB).
* **Medida**, opcional y plegada al principio:
  * «Como está» (por defecto): conserva la proporción y solo se reduce si hace falta para el peso.
  * «En píxeles»: ancho × alto, por ejemplo 600 × 600.
  * «En centímetros»: ancho × alto, por ejemplo 2,5 × 3, a 300 píxeles por pulgada.
  * Atajos genéricos: «Cuadrada», «Tamaño carné 2,5 × 3 cm», «Pasaporte común 3,5 × 4,5 cm». Ninguno dice ser el requisito oficial de un país.
* Si la foto quedó de lado, **«Girar»** la gira 90° a la derecha cada vez (enmienda del 2026-12-04, a petición del propietario).
* Si la medida cambia la proporción, aparece el **encuadre**: un marco sobre la foto que se mueve con el dedo, se agranda o se achica desde los puntos de sus esquinas, se acerca con pellizco y también funciona con teclado.

### Paso 3 — Lista

* El momento principal (§8): el peso baja, en número y en una barra, de 4,2 MB a 196 KB.
* Una marca de cumplimiento por requisito: «Pesa menos de 200 KB ✓», «Mide 600 × 600 ✓».
* Antes y después, lado a lado, con zoom para comprobar que la cara se ve bien.
* Acciones: **«Guardar foto»** (descarga `minifoto.jpg`) y, donde el celular lo permita, **«Compartir»** (para guardarla en la galería o mandarla).
* «Otra foto» vuelve al paso 1 conservando el requisito.
* Tras guardar, una invitación breve: «¿Alguien más necesita reducir una foto?», con «Compartir Minifoto» y «Compartir MiMiniApp». Solo viaja el enlace de la página (enmienda del 2026-12-04, a petición del propietario: «Luego de guardar foto mostrar opciones de compartir la app o la web»).

**Tiempo total objetivo:** con el ejemplo, menos de 10 segundos hasta «Lista». Con una foto propia y un requisito de peso, menos de 15.

---

## 7. Lenguaje visual

### 7.1 Metáfora central: la báscula que baja

La foto «pesa». El peso es el protagonista: un número grande con su unidad y una barra horizontal que representa el límite. Antes del ajuste, la barra se desborda en rojo coral; después, queda dentro, con su margen en lima.

### 7.2 Identidad

* Los colores de la plataforma: violeta para las acciones, lima para «cumple», coral solo para «se pasa».
* Icono propuesto: una foto (montañas y sol) que sale más chica de un marco con flechas hacia adentro, con la familia de siluetas de los demás iconos (violeta, zona blanca grande, acento lima). Lo prepara el agente y el propietario puede sustituirlo.

### 7.3 Composición

* **Celular:** la foto ocupa la mitad superior; la acción principal queda fija abajo, al alcance del pulgar.
* **Computadora (desde 1100 px):** foto a la izquierda, requisito y resultado a la derecha; arrastrar y soltar en toda la zona izquierda.
* La foto nunca se deforma: se recorta con el encuadre o se escala entera.

---

## 8. Movimiento con significado

**Momento principal:** el peso que baja. El número cuenta de 4,2 MB a 196 KB en menos de 800 ms mientras la barra se encoge hasta quedar dentro del límite y cambia de coral a lima.

* Encuadre: la foto sigue al dedo sin retraso; al soltar, se asienta en 160 ms.
* Cambio de paso: deslizamiento de 280 ms, como en Sopesa.
* Movimiento reducido: el número aparece ya final y la barra cambia sin animarse.
* Solo `transform` y `opacity`.

**Prohibido:** confeti, rebotes, barras de progreso falsas o esperas simuladas «para que parezca que trabaja».

---

## 9. Sensación táctil y velocidad

* Áreas táctiles de al menos 48 px.
* La foto elegida aparece en menos de 1 s, aunque sea de 48 megapíxeles.
* El resultado aparece en menos de 1,5 s en un celular de gama media. Si tarda más de 400 ms, una sola línea: «Reduciendo…».
* Cambiar el peso o la medida recalcula solo, sin botón «Aplicar».

---

## 10. Momentos difíciles

| Momento | Qué pasa |
| --- | --- |
| El peso pedido es imposible para esa medida | Se explica y se propone la medida más grande que sí cabe: «Con 600 × 600, lo mínimo razonable es 35 KB. ¿La hacemos 400 × 400?». |
| Foto HEIC en un navegador que no la abre | «Este navegador no abre fotos HEIC del iPhone. Ábrela en Safari, o en el iPhone elige “Más compatible” en Ajustes › Cámara › Formatos.» |
| No es una imagen, o está dañada | «No pudimos abrir este archivo como foto. Prueba con un JPG o PNG.» |
| Foto enorme | Se reduce al abrirla, sin bloquear la pantalla; la medida original se sigue mostrando. |
| Sin conexión | Todo funciona igual. |
| Recarga la página | La foto no se guardó, a propósito; el pie lo dice desde el principio. |

---

## 11. Confianza y privacidad

* Pie fijo: «Gratis y sin cuenta. Tu foto no sale de este dispositivo: no se sube ni se guarda».
* Todo ocurre en el navegador; la app funciona sin conexión una vez cargada.
* Los datos ocultos (ubicación, fecha, modelo de celular) se muestran como presencia («tenía ubicación»), nunca con las coordenadas, para no exponerlas en pantalla ni en un video.
* La copia sale sin esos datos.

---

## 12. Cómo llega al público

### 12.1 En el catálogo de MiMiniApp

«Reduce tus fotos al peso que te piden» / «Shrink photos to the size a form asks for». Categoría «Productividad».

### 12.2 Cuando se comparte el enlace

Título y descripción de la miniapp en su idioma, con su icono. El enlace no lleva ningún dato de la persona.

### 12.3 Videos (vertical 9:16)

* **Gancho (2 s):** «El formulario no acepta tu foto».
* **Recorrido:** elegir la foto (4,2 MB) → escribir 200 → el peso baja → «Lista».
* **Remate:** «Y nunca salió de tu celular» (modo avión visible).
* **Segundo video:** «Esta foto dice dónde vives», con el ejemplo ilustrado y una ubicación ficticia.

**Requisitos para que se vea bien en video:**

* Ejemplo propio: un retrato ilustrado, nunca una persona real, generado pesado a propósito (unos 4 MB) y con una ubicación ficticia incluida.
* Números grandes y legibles a 393 px de ancho.

### 12.4 El salto del video a la web

El enlace del video lleva a `/es/apps/minifoto/` o `/en/apps/minifoto/`, con el botón «Elegir foto» visible sin desplazarse.

---

## 13. Lo que nunca debe pasar

* Subir la foto, o cualquier dato de ella, a ningún servidor.
* Guardar la foto en el navegador.
* Prometer que una institución aceptará la foto, o presentar un atajo como requisito oficial de un país.
* Quitar fondos, retocar caras o «mejorar» la foto.
* Entregar un archivo que pese más de lo pedido.
* Mostrar coordenadas de ubicación.

---

## 14. Cambios que propone este documento a la definición funcional

Se recogen directamente en la [ficha v01](minifoto.md), que se presenta junto con este documento.

---

## 15. Complemento de la investigación (2026-12-04)

Búsquedas hechas por el agente para cubrir el §9 de la investigación, que dejaba sin medir la demanda en español:

* **Demanda y hueco.** Al buscar «reducir foto a 200 kb para trámite» salen primero Smallpdf, Fotor y Cloudinary. Todos procesan en su servidor, y la compresión fuerte de Smallpdf en español es de pago. Las propias guías advierten del riesgo de subir identificaciones a compresores desconocidos y recomiendan dejar margen por debajo del límite. Fuentes: [Smallpdf](https://smallpdf.com/es/blog/comprimir-jpg-online-200-kb), [Fotor](https://www.fotor.com/es/features/image-compressor/), [Cloudinary](https://cloudinary.com/tools/compress-image-to-200kb).
* **Los requisitos varían por trámite.** La visa de EE. UU. pide JPEG de hasta 240 KB, cuadrado y de 600 a 1200 px de lado; la renovación del pasaporte en línea acepta de 54 KB a 10 MB. Por eso Minifoto no precarga requisitos por país. Fuentes: [Departamento de Estado, visas](https://travel.state.gov/content/travel/en/us-visas/inmigracion/requisitos-de-imagen-digital.html), [Departamento de Estado, pasaportes](https://travel.state.gov/es/pasaportes/renovar-o-reemplazar/renueve-en-linea/subir-una-foto-digital.html), [PhotoAid](https://photoaid.com/es-es/visado-para-eeuu).
* **Nombre.** No se encontró ninguna app ni herramienta llamada «Minifoto», ni un compresor llamado «MiniPhoto». Es una búsqueda web, no una consulta de registro de marcas.

---

## 16. Cómo sabremos que la experiencia funciona

* Con el ejemplo, una persona que no conoce la app llega a «Lista» en menos de 10 segundos y sin ayuda.
* La foto resultante nunca pesa más del límite. Se comprueba con fotos reales de celulares Android e iPhone.
* En modo avión, el recorrido completo funciona.
* En la revisión del propietario, el número que baja se entiende sin explicación.

---

## 17. Decisiones de este documento

Aprobadas por el propietario el 2026-12-04 tal como se recomiendan («vale, acepto todo lo que propones»).

| ID | Decisión | Decisión aprobada |
| --- | --- | --- |
| D-M1 | Categoría del catálogo. | `productivity` («Productividad»), que ya existe y está sin uso. Crear una categoría nueva cambiaría un contrato compartido. |
| D-M2 | Formato de salida. | Solo JPG en v01: es lo que piden casi todos los formularios. PNG o WebP, si se piden, en una versión posterior. |
| D-M3 | Atajos de medida. | Solo genéricos («Cuadrada», «Tamaño carné 2,5 × 3 cm», «Pasaporte común 3,5 × 4,5 cm»), con una nota de que hay que confirmar el requisito del trámite. Ninguno por país o institución. |
| D-M4 | Qué se muestra de los datos ocultos. | Solo su presencia (ubicación, fecha y hora, modelo de celular), sin valores. |
| D-M5 | Ejemplo de demostración. | Retrato ilustrado generado en el navegador a partir de una semilla fija, con una ubicación ficticia, en lugar de un archivo pesado en el repositorio. Su tiempo de generación se mide en el prototipo; si impide llegar a «Lista» en menos de 10 segundos en un celular de gama media, el ejemplo se reduce a unos 3000 × 2250 sin cambiar la idea. |

---

## 18. Historial

| Fecha | Estado | Actor | Motivo |
| --- | --- | --- | --- |
| 2026-12-04 | v01 `Propuesta` | Agente (Claude Code), a petición del propietario | El propietario elige la idea y el nombre (Minifoto / Photo Shrinker) y pide preparar los documentos. Pendiente de su revisión y aprobación. |
| 2026-12-04 | v01 `Aprobada` | Propietario | Tras repasar D-M1 a D-M5 y ADR-MMA-028 con el agente, y confirmar que el peso máximo lo escribe la persona (Minifoto solo elige la calidad y, en «Como está», la medida), responde «vale, acepto todo lo que propones». Aprueba esta experiencia, la ficha v01, ADR-MMA-028 con sus tres precisiones y D-M1 a D-M5 como se recomiendan. No autoriza implementación. |
| 2026-12-04 | v01 `Aprobada`, enmendada | Propietario / Claude Code | Al revisar el prototipo, el propietario pide girar la foto y compartir la app o la web tras guardar; se añaden al §6. |
| 2026-12-04 | v01 `Aprobada`, enmendada | Propietario / Claude Code | Al revisar Minifoto en staging, el propietario pide agrandar y achicar el encuadre desde puntos en las esquinas, «como normalmente es». Se incorporan a la ficha; la rueda sigue acercando y, en el límite de zoom, desplaza la página. |
