# RM-02/I7 · Medidas visuales para el bote y la cebolla

La lista muestra la parte que hay que usar. «Ver cuánto usar» amplía el dibujo en un panel inferior con instrucciones y una medida exacta opcional. «Tengo…» abre el ajuste de la receta en su propia acción.

| Caso | Cantidad exacta en el panel | Comparación |
| --- | --- | --- |
| Medio bote de salsa, de 8 a 11 raciones | `11/16` | [Lista anterior, lista nueva y panel](comparativa-salsa.png) |
| Una cebolla y media, de 4 a 7 raciones | `2⅝` | [Lista anterior, lista nueva y panel](comparativa-cebolla.png) |

Cada comparación contrasta el commit base `915ca3c` con I7, a 320 × 720 en oscuro y 393 × 850 en claro. La [grabación del gesto móvil](gesto-movil.mp4) muestra la apertura, el nivel que sube hasta la marca, la consulta de la cifra y el cierre.

## Comprobaciones

- En Chromium, la lectura de ambas miniaturas coincide con el texto y el panel. El bote marca el 68,75 % de la capacidad. La cebolla muestra dos piezas enteras y un sector de la tercera del 62,5 %. El dibujo de porciones muy cercanas a cero o a una unidad completa deja paso a la lectura numérica. Las ilustraciones sirven como guía para medir a ojo.
- Las 34 pruebas de navegador de Receta a medida pasan en los proyectos Chromium de escritorio y móvil. Las pruebas de I7 cubren apertura táctil y con Enter, cierre con Escape y con el botón, reposición del foco, desplazamiento estable, consulta accesible de la cantidad y los dos ajustes de movimiento. Axe devuelve cero infracciones en los dos paneles examinados, en ES y EN. La prueba de componentes cubre también rangos, cantidades en gramos y cebolla en polvo.
- La regresión del repositorio pasa con 585 pruebas unitarias, 41 de componentes y 200 de navegador. También pasan tipos, lint, formato, validación local de alojamiento y las integraciones de modularidad, publicación y promoción. Playwright reutilizó la vista previa local de la compilación. La integración de modularidad se repitió después de liberar el puerto que ocupaba la vista previa de la base.
- La salida de copia de los dos casos coincide carácter por carácter con la base a ambos anchos. La regresión de Receta a medida incluye también ajuste por ingrediente, recuperación de sesión y copia sin conexión.
- El JS y CSS propios suman 38 260 B sin comprimir en cada idioma frente a los 31 066 B de la base. El límite vigente es de 40 KiB. Arte vectorial y estilos salen con el módulo local.
- Revisión manual en un solo contexto con Impeccable 4.9.2 y la adaptación de Web Design Guidelines del repositorio. Se revisaron señales de uso y sobrante, contraste, reflujo, nombres de controles y foco. El detector de fuentes devolvió cero hallazgos. La prueba física de iPhone y Android se integra en I9.
