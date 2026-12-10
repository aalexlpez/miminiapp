# Norma de idioma

**Estado:** vigente desde el 2026-12-02, aprobada por el propietario de MiMiniApp en [ES-01](../exec-plans/completed/ES-01-espanol-latinoamericano-neutro.md#decisiones-del-propietario-2026-12-02). Desarrolla [PROD-03](../product-specs/index.md#alcance-inicial).

## Alcance

Todo el español visible de la web (`/es/…`): interfaz, errores, etiquetas accesibles (`aria-label`, `alt`, `title`, anuncios), metadatos y salidas que genera cada miniapp (imágenes, calendarios, texto copiado o compartido). No se aplica al texto que escribe la persona ni a la documentación interna del repositorio.

## Reglas

1. **Variante.** Español latinoamericano neutro: comprensible en México, Centroamérica, el Caribe y Sudamérica, sin modismos de España ni regionalismos de un país concreto.
2. **Trato de tú,** con imperativos de tuteo («Escribe», «Elige»). Sin vosotros, voseo ni usted.
3. **Pretérito simple** para acciones terminadas («¿Qué pasó?», «No se reconoció»), no el pretérito perfecto compuesto propio de España.
4. **Comillas inglesas** “ ” en el texto visible; ‘ ’ dentro de otras comillas.
5. **Sin coloquialismos** («vale», «guay», «chido», «bacán», «ahorita», «platicar»).
6. **Mismo significado.** Una adaptación de variante no cambia el sentido, el tono ni, de forma notable, la longitud.
7. **No se adaptan** nombres propios (MiMiniApp, Plan B, Receta a medida), slugs, rutas, IDs, claves de almacenamiento, nombres de archivo ni identificadores de código.
8. **Solo texto.** Aplicar esta norma no cambia lógica: la etiqueta de idioma sigue siendo `es`, la hora de `Intl` con `es` se muestra en 24 h y el separador decimal no cambia (decisiones D1, D2 y D6 de ES-01).

## Glosario

Si una palabra cambia mucho entre países, elegir la más neutra o reformular.

| Evitar (España) | Usar |
| --- | --- |
| móvil | celular |
| ordenador | computadora |
| vídeo | video |
| coste | costo |
| pulsar, pulsa | tocar, presionar |
| coger | tomar, agarrar |
| vale, venga, guay, mola, currar, flipar | lenguaje neutro sin coloquialismos |
| vosotros, os, vuestro | ustedes, les, su |
| puntuación, puntuar (de un usuario) | calificación, calificar |
| lo bien que / lo mucho que | qué tan bien / qué tanto |
| me hace ilusión | me emociona |
| me da igual | me da lo mismo |
| ¿cómo te sienta? | ¿cómo te sientes con…? |
| enhorabuena | felicidades |
| piso | departamento, vivienda |
| alquiler | costo mensual, renta (según contexto) |
| aparcar | estacionar |
| zumo | jugo |
| patata | papa |
| bizcocho | pastel (si el contexto lo permite) |
| gafas | lentes |
| ordenar (mandar) | pedir, indicar |
| añadir | agregar |
| apuntar(se) | anotar(se), registrar(se) |
| ración, raciones (de una receta) | porción, porciones |
| ajustes (del navegador, del sistema) | configuración |
| comprobar (una descarga, un archivo) | revisar |
| apetecer | tener ganas |
| nada más + infinitivo | al + infinitivo |
| bote (envase) | frasco |
| levadura química | polvo para hornear |
| vaso de yogur (como medida) | taza |
| has hecho, ha pasado (acción terminada) | hiciste, pasó |

«vale la pena» es neutro y se mantiene.

## Comprobación automática

`tests/unit/spanish-variant.test.ts` recorre los diccionarios en español de la plataforma y de cada miniapp registrada y falla si encuentra « », vosotros o un término de su lista, indicando archivo, clave y término. Una miniapp nueva añade su diccionario a esa prueba. La lista no detecta construcciones (por ejemplo, el pretérito compuesto): la revisión manual con esta norma sigue siendo necesaria.

## Cuestiones abiertas

* **Separador decimal.** Receta a medida escribe coma decimal en español. La región está dividida y la Ortografía de 2010 recomienda el punto. Se mantiene la coma hasta una decisión propia.
  * **Cuentas claras (D-C10, enmendada el 2026-12-10).** Una sola moneda con el signo `$`: en español, punto de miles y coma decimal («$1.234,50»), como el resto; en inglés, el formato inglés. La versión del 2026-12-09 hacía seguir el formato a siete monedas. No cambia Receta a medida ni las demás miniapps. [Ficha](../product-specs/cuentas-claras.md#formato-de-montos-y-lectura-d-c10).
