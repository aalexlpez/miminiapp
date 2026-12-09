# Receta a medida · Revisión de I1

Prototipo aislado de RM-02 sobre la base de staging `69e739c`. Reutiliza el motor de fracciones y los ejemplos de Receta a medida. La cabecera de revisión permite alternar ES/EN y modo claro u oscuro. [ExecPlan RM-02](../../exec-plans/completed/RM-02-receta-a-medida-experiencia-movil.md).

## Abrir la maqueta

Desde la raíz, con las dependencias del proyecto instaladas:

```sh
node docs/review/rm02-i1/build.mjs /tmp/receta-a-medida-prototipo.html
```

Abrir el HTML generado. Incluye el icono, las fuentes con licencia y el script. El mismo archivo funciona con la red desconectada. Si el navegador deniega el portapapeles, aparece el texto seleccionable.

1. Pulsar **Probar con 2 huevos**, tocar la cantidad de los huevos, escribir **2** y confirmar. El rendimiento indica **≈ 5,3 raciones** y el acento lima conecta la fila con la regla.
2. Pulsar **Volver a raciones**, escribir **13** y copiar. El botón indica **Copiado** dentro del mismo espacio y vuelve al nombre de la acción.
3. Cambiar el tema. En 320 px, abrir «Tengo…» y probar **Cancelar** o Escape. El foco regresa a la cantidad.

| Evidencia | Qué revisar |
| --- | --- |
| [Comparación a 393 × 850 px](comparacion-393.png) | Base a la izquierda y prototipo a la derecha, tras el ajuste a 2 huevos. El prototipo usa su cabecera de revisión. |
| [Copia con 13 raciones](copia-13-raciones.png) | Reposo a la izquierda y confirmación a la derecha. El botón, el control de raciones y la primera fila mantienen su posición. |
| [Editor a 320 px en oscuro](editar-320-oscuro.png) | Previsualización con el campo enfocado y editor de cantidad en la propia fila. |
| [Gesto de medida en móvil](gesto-de-medida.mp4) | Captura de la interacción real del prototipo con movimiento habilitado. |
| [Icono provisional](icono-propuesto.webp) | Versión WebP transparente de 192 × 192 px, disponible para revisar la identidad. |

## Evidencia local

- Chromium 156.0.8078.4 comprobó pegado con foco, acceso al ajuste, validación de cantidad, Escape, confirmación y copia real a 320 × 720, 393 × 850 y 459 × 620 px. El ensayo de copia compara posición, tamaño y desplazamiento, con tolerancia de 1 px. Cubre la barra fija y en flujo. El resumen y las primeras dos filas se ven juntos a 393 × 850 px.
- El recorrido EN comprobó movimiento reducido, texto alternativo con portapapeles denegado y retorno de foco. El gesto confirmado ejecuta dos efectos de 195 ms con movimiento habilitado. Con movimiento reducido se comprueba el mismo cálculo y no se ejecutan esos efectos.
- Axe no detectó infracciones en dos estados probados, resultado claro y edición oscura. La prueba abrió el HTML desconectado sin solicitudes externas ni errores de ejecución. Pasaron el chequeo estricto de TypeScript del prototipo, el lint y el diagnóstico de Astro.
- Revisión manual en un solo contexto con Impeccable 4.9.2. La aprobación de la composición, la paleta, el icono y el gesto corresponde al propietario. La verificación en teléfonos físicos pertenece a I6.
