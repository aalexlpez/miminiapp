# RM-02/I4 · Lectura de cantidades y avisos

[Ver las capturas a tamaño original](lectura-movil.png).

![Bizcocho a 13 raciones, referencia de dos huevos y revisión de cantidades en inglés](lectura-movil.png)

De izquierda a derecha, sobre el build de la miniapp con movimiento reducido.

1. Español, 393 × 850 px, claro. El bizcocho de 8 a 13 raciones pide 4 huevos enteros más ⅞ de otro batido y 1 sobre entero más ⅝ de otro. Los 16 g por sobre se leen en su propia línea.
2. Español, 320 × 720 px, oscuro. La fila de dos huevos identifica la referencia confirmada. La levadura indica usar ⅔ de un sobre. La copia queda en el flujo de la página.
3. Inglés, 393 × 850 px, oscuro. El rango conserva ambos extremos y «See exact amount» revela el valor exacto de la aproximación. Los tres avisos resaltados explican cómo corregir cada entrada. La pizca de sal conserva su indicación original.

En Chromium 156.0.8078.4 se comprobó el texto completo del portapapeles a 13 raciones, el foco al confirmar la referencia y al saltar a la primera línea que requiere revisión, y el reflujo. A 320 px, «≈ 133,33» se lee de una vez y Enter muestra `133⅓` en el detalle exacto. Axe no detectó infracciones en los tres estados de las capturas. La comprobación física corresponde a I6. [ExecPlan RM-02](../../exec-plans/completed/RM-02-receta-a-medida-experiencia-movil.md).
