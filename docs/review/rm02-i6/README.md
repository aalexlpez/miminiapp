# RM-02/I6 · Regresión móvil y entrega

![Bizcocho ajustado a 13 raciones antes de copiar a la izquierda y con la confirmación en el botón a la derecha](copia-13-raciones.png)

A 393 × 850 px, el botón, el campo de raciones, la primera fila y el desplazamiento conservaron exactamente su geometría al aparecer «Copiado». El portapapeles contenía las siete líneas ajustadas, con `4⅞ huevos`, `1⅝ sobre` y el dato original de `16 g por sobre`. [Ver la captura a tamaño original](copia-13-raciones.png).

## Regresión en el navegador

`npm run verify` finalizó en local con 585 pruebas unitarias, 40 de componentes, 192 de navegador y las integraciones de modularidad, publicación y promoción.

| Recorrido | Comprobación en Chromium 156.0.8078.4 |
| --- | --- |
| Ejemplo y receta propia | Ajuste por raciones y por ingrediente, cantidades enteras y fraccionarias, separadores ambiguos, foco al pegar y al saltar a una línea marcada, valor exacto y retorno al modo por raciones. |
| Área visible reducida | Con una receta propia, el campo «Tengo» siguió enfocado y visible al reducir la altura de 850 a 480 px y al introducir una cantidad inválida. La barra pasó al flujo y el aviso se mostró junto al campo. |
| Teclado y zoom | A 200 % de zoom nativo se pasó de 1440 a 720 px CSS, con reflujo y foco devuelto al cerrar el editor. Se comprobó el campo y el error en claro y oscuro a 320 × 720, 393 × 480, 393 × 850 y 1440 × 900 px. |
| Copia y uso sin conexión | Pasaron la copia real de 60 líneas sin peticiones durante el recorrido, la copia manual y la matriz de geometría y foco en ES/EN a 320, 393 y 459 px con ambas preferencias de movimiento. |
| Accesibilidad | Axe pasó en las cuatro vistas de la matriz manual. El árbol de Chromium expuso la región de resultado como estado atómico con prioridad `polite`. La prueba de copia registró una actualización de la región por operación completada. |

## Rendimiento y carga

Comparación entre la base `49f1180` y la candidata en el mismo entorno local, Chromium 156.0.8078.4 y Node 24.22.2. Se usó una receta de 60 líneas, CPU ralentizada 4× y 30 muestras por acción después de dos de calentamiento. La medición termina cuando React aplica el resultado al DOM. Cada celda indica el p95 en milisegundos.

| Acción | I2 · base | I5 · inicio de I6 | I6 · dos corridas finales |
| --- | ---: | ---: | ---: |
| Editar receta completa | 11,0 | 11,2 / 12,1 | 8,0 / 8,6 |
| Cambiar raciones | 7,2 | 9,1 / 11,6 | 10,8 / 9,3 |
| Previsualizar cantidad disponible | 15,8 | 17,5 / 19,3 | 14,3 / 14,5 |

Los resultados intermedios de vista previa fueron 14,1 / 15,4 ms y 15,5 / 18,7 ms. La última corrección reutiliza el formato exacto y los datos de la receta que permanecen iguales durante el ajuste, además de mantener estables las referencias al foco. En las dos corridas finales el p95 quedó dentro del objetivo de 16 ms. La muestra individual más lenta de vista previa fue de 16,8 ms.

Los 20 367 B de JavaScript y 8968 B de CSS propios suman 29 335 B decodificados frente al presupuesto de 40 KiB. El icono añade 9760 B en su propia petición.

| Ruta ES | I2 · peticiones / B decodificados | I6 · peticiones / B decodificados |
| --- | ---: | ---: |
| Catálogo | 5 / 226 233 | 6 / 236 099 |
| Plan B | 10 / 515 978 | 10 / 516 037 |
| Receta a medida | 9 / 447 172 | 10 / 468 212 |

El módulo y la hoja de Receta a medida permanecen aislados en sus dos rutas. La portada incorpora el icono del catálogo según el manifiesto de recursos. Plan B mantiene su módulo de 38 113 B y sus diez peticiones en ambos idiomas.

## Staging y matriz física

Como comprobación previa a la publicación de I6, el manifiesto HTTPS de staging coincidió con el commit `49f1180c30e41586a8b9a9d6df1bf82bee6e5ce9` y su árbol `76a5e3fdc5b22586b65359e003edd1fe7e508a47`. Las dos rutas del catálogo, Receta a medida y Plan B devolvieron HTTP 200. El propietario solicitó publicar la candidata por la PR #37 una vez verificada. [Manifiesto de staging](https://miminiapp-staging.miminiapp-lab.workers.dev/release-manifest.json) · [PR #37](https://github.com/aalexlpez/miminiapp/pull/37).

La PR #37 se fusionó tras la validación satisfactoria de `c73e77ee57b9c1401264b811561d667dc81ffae5`. El flujo de staging pasó la preparación y las pruebas remotas. El manifiesto público confirmó `sourceSha` `91da311b4aa79300ceafb826fdbbfe6e3c31d9e1`, `sourceTree` `be704c44cb999acc4a568246e7c6284c682b2b96` y `payloadSha256` `61f620aa496dabc782b790ea5c00173fb5aabb46bca997971a4238db9f1050e1`. [CI de la candidata](https://github.com/aalexlpez/miminiapp/actions/runs/46311630277) · [Publicación y pruebas remotas](https://github.com/aalexlpez/miminiapp/actions/runs/46312471881).

En staging, la imagen es idéntica al recurso del repositorio y aparece en ambas portadas y las dos rutas de la miniapp. Chromium emulado verificó la copia a 13 raciones sin desplazamiento, el texto del portapapeles y la visibilidad del campo enfocado a 480 px antes de confirmar dos huevos. La sesión aislada de Chromium usó la huella de la clave pública del certificado validado previamente con curl. [Receta a medida en staging](https://miminiapp-staging.miminiapp-lab.workers.dev/es/apps/receta-a-medida/).

La matriz presencial sigue pendiente en Safari con VoiceOver en iPhone y en Chrome con TalkBack en Android. En ambos, registrar el SHA servido, el modelo, el sistema y el navegador. Abrir el ejemplo, pasar de tres a dos huevos con el teclado virtual, escribir cero y corregirlo, revisar el foco y los anuncios, repetir con zoom y movimiento reducido, y comprobar el texto del portapapeles tras activar el modo avión con la página ya cargada. [ExecPlan RM-02](../../exec-plans/completed/RM-02-receta-a-medida-experiencia-movil.md).
