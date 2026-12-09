# RM-02/I5 · Respuesta y movimiento

[Ver el gesto en movimiento normal y reducido](gesto-movil.mp4).

El clip de 4,3 segundos compara dos capturas del build en español a 393 × 850 px. Muestra el primer contacto con la cantidad de huevos, la vista previa al escribir 2, la confirmación de la referencia y la copia. Las pausas entre acciones se alinearon para comparar los estados. Las transiciones conservan el tiempo capturado.

| Acción | Movimiento normal | Movimiento reducido |
| --- | --- | --- |
| Tocar una cantidad, cambiar raciones o pulsar copiar | El contenido baja 1 px con una transición de 90 ms. El área táctil conserva su tamaño y posición durante la presión. | El estado de presión se ve al instante y el contenido permanece en su sitio. |
| Escribir 2 | El resultado se recalcula de inmediato. La cifra tiene un fundido de 135 ms y el resumen indica «Vista previa». | La cifra y «Vista previa» aparecen al instante. |
| Confirmar | El punto de la fila y la graduación del resumen pulsan juntos durante 195 ms. | El punto lima y «Referencia» aparecen al confirmar. |
| Copiar | El texto de confirmación aparece dentro del mismo botón con un fundido de 160 ms. | El texto de confirmación cambia al instante en el mismo botón. |

En Chromium 156.0.8078.4 se midió una tolerancia de 1 px para el campo «Tengo» durante la escritura a 320 y 393 px. Se comprobó el foco al confirmar y al usar Escape, la cancelación del contacto, las entradas rápidas y la estabilidad de la copia en barra fija y en flujo. Se observó una publicación en la región de estado por copia completada. Axe pasó en el estado de copia confirmada con ambas preferencias. La comprobación en dispositivos físicos y con lectores de pantalla corresponde a I6. [ExecPlan RM-02](../../exec-plans/completed/RM-02-receta-a-medida-experiencia-movil.md).
