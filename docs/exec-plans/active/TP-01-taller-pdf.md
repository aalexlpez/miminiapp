# TP-01 · Taller PDF

## Control

* **Estado:** `En curso`
* **ID del plan:** TP-01. Reservado según H-009 al integrar en `staging` este documento; el 2026-12-16 estaba libre en `staging` y en todas las ramas remotas.
* **Rama de trabajo estable:** `feature/tp01-taller-pdf`, creada el 2026-12-16 desde `docs/tp01-taller-pdf` (`ffec3c1`), que es `staging` en `d79f721` más los tres commits de registro de la ficha, ADR-MMA-031 y este plan, como en MF-01. Es la única rama para todas las iteraciones y se sincroniza desde `staging` antes de cada PR.
* **Iteración actual:** I1 · Prototipo técnico y mediciones.
* **Responsable de aprobación, autorización y aceptación:** propietario de MiMiniApp.
* **Agente ejecutor:** Claude Code. Según H-009, es el único agente para este plan, su rama y la miniapp `taller-pdf`. Cambiar de agente se registra aquí antes de continuar.
* **Creado:** 2026-12-16.
* **Última actualización:** 2026-12-16.
* **Dependencias / bloqueos de inicio:** la [ficha v01](../../product-specs/taller-pdf.md) y [ADR-MMA-031](../../design-docs/taller-pdf-librerias.md) están aprobadas desde el 2026-12-16. No depende de otros planes abiertos. PS-03 sigue `En curso`, pero trata la promoción a producción, que este plan no toca. No modifica Plan B, Receta a medida, Sopesa, Minifoto ni Cuentas claras.
* **Autorización vigente:** el 2026-12-16 el propietario responde «Apruebo y autorizo TP-01»: aprueba este plan y autoriza su ejecución, con las paradas previstas tras I1 y tras I2. La reserva de ADR-MMA-031 y TP-01 se hace efectiva cuando `docs/tp01-taller-pdf` (o esta rama) se integre en `staging`; ante una colisión, según H-009, conserva el número quien integra primero.

## Objetivo y resultado esperado

Entregar Taller PDF / PDF Workshop en ES/EN según la [ficha v01](../../product-specs/taller-pdf.md) y [ADR-MMA-031](../../design-docs/taller-pdf-librerias.md). La persona:

1. suelta o elige sus PDF y fotos, o toma una foto con el celular;
2. ve todas las páginas en una sola mesa y las ordena, gira, quita o selecciona;
3. se lleva un PDF, varios PDF en un ZIP o imágenes JPG, sin que sus archivos salgan del dispositivo.

El momento principal es la llegada de las páginas a la mesa. Antes de construir la interfaz, I1 comprueba con un prototipo técnico que las librerías aprobadas cumplen y fija lo que la ficha deja a la medición.

## Alcance

* Módulo nuevo en `src/miniapps/taller-pdf/`:
  - dominio puro en `domain/`: la mesa (lista de páginas, operaciones, deshacer/rehacer), análisis de rangos, nombres de archivo, geometría de la hoja para fotos, generador ZIP (A4), lector y limpiador de bloques JPG (orientación; Exif, XMP e IPTC);
  - capa de navegador: carga de pdf.js y su *worker*, *worker* de escritura (A5) con tiempo máximo, decodificación de fotos, cola de miniaturas;
  - interfaz React (`App.tsx` y componentes), estilos propios, textos ES/EN con paridad y `entry.astro`.
* Dependencias de ejecución nuevas, con versión exacta según A1, A2 y A10: `pdfjs-dist` 6.5.438 y `pdf-lib` 1.17.1, salvo lo que resuelva Q1.
* Registro en `src/miniapps/registry.ts` con `productivity` (D-T2), `presentation: 'focused'` (D-T3) e icono propio en `public/brand/taller-pdf/`, más su entrada `brand/taller-pdf/**` en `scripts/publication/public-assets.json`. Estado `draft` hasta que se autorice el alta en el catálogo de staging (Q6).
* Archivos comunes que la ficha y el ADR piden tocar, cada uno solo en sus propias entradas (H-009):
  - `package.json` y el *lockfile* (A10);
  - páginas de Privacidad y Créditos en `src/i18n/legal/` (ficha y A9);
  - diccionario en `tests/unit/spanish-variant.test.ts`;
  - si Q2 lo resuelve así, `public/taller-pdf/` y su entrada en `public-assets.json`.
* Archivos de prueba sintéticos y pequeños en `tests/fixtures/taller-pdf/`, nunca con datos reales: PDF con un texto marcador por página, PDF protegidos (con y sin contraseña de apertura), dañados y malformados, y fotos con orientación y ubicación ficticias. Los grandes (cientos de páginas, decenas de MB) se generan durante la prueba y no se guardan.
* Pruebas de dominio, componentes y E2E; capturas y videos cortos para la revisión del propietario.

## Exclusiones relevantes

* Todo lo excluido en la ficha: comprimir, numerar, marca de agua y firmar (V2); recortar o enderezar fotos (D-T7); PDF con contraseña (D-T6); OCR y conversiones de oficina; editar contenido o formularios; conservar índices y enlaces internos; guardar el trabajo; tamaño Oficio (D-T4).
* Otras dependencias, `fflate`, el fork `@cantoo/pdf-lib`, *service worker*, CDN y cualquier automatización de actualizaciones (A10).
* Componentes comunes con Minifoto (orientación o recorte): la lógica se repite a propósito, según la ficha.
* Cambios en la plataforma, el catálogo, otras miniapps, tokens o fuentes, salvo el registro y las entradas propias citadas en Alcance.
* Producción y el merge, que es humano.

## Decisiones aprobadas aplicables

* ADR-MMA-001/002/003/005/006/008/011/015/016: stack, procesamiento local, aislamiento de módulos, herramientas, catálogo e idiomas.
* ADR-MMA-017/019/022/023/025: identidad, apariencia, estándar frontend, marco `focused` e icono local. ADR-MMA-018 y FE-Q01–Q09 para el movimiento.
* ADR-MMA-028 como referencia del contrato de fotos que se repite (orientación, 16 MP, quitar bloques sin recomprimir) y del significado de «sin conexión».
* ADR-MMA-030: páginas de Privacidad y Créditos en `src/i18n/legal/`.
* **ADR-MMA-031**, aprobada el 2026-12-16: A1–A10 y las condiciones de consulta de A2 y A8.
* Ficha v01 con D-T1 a D-T9, aprobada el 2026-12-16.
* PROD-03, PROD-05, PROD-07, PROD-15, PRIV-01 y CAT-09. En los diccionarios, las comillas visibles siguen la [norma de idioma](../../standards/LANGUAGE.md) (“ ”); las « » de la ficha son las de la documentación.
* Circuito de entrega según ADR-MMA-004/009/014.
* H-005 (regresión final), H-007 (una rama, commits por iteración), H-008 (skills de frontend) y H-009 (coordinación de agentes).
* **Precisión del propietario (2026-12-16):** si algo se complica o falla, se detiene el trabajo afectado y se plantean alternativas. Cualquier cambio a lo aprobado (alcance, dependencias, límites o recorrido) se presenta y se aprueba antes de implementarlo; el agente no lo adopta por su cuenta.

## Cuestiones pendientes

| # | Cuestión | Propuesta | Bloquea |
| --- | --- | --- | --- |
| Q1 | Condición de A2: ¿basta pdf.js sin pdf-lib para TP-01 a TP-05? | Se comprueba en I1. Si basta, se propone la variante sin pdf-lib y no se implementa hasta que el propietario la confirme. Si no, se sigue con A2. | Parada de I1 |
| Q2 | Condición de A8: ¿se pueden empaquetar con Vite, dentro de la miniapp, el *worker* de pdf.js y los recursos de A3? | Se comprueba en I1 con el build normal y la publicación selectiva. Si no es viable, se propone `public/taller-pdf/` con `public-assets.json` y se espera la respuesta. | Parada de I1 |
| Q3 | Límites definitivos D-T5 (20 archivos, 200 páginas, 100 MB de partida). | Se miden en I1 (memoria, tiempo y peso) con Chromium emulando un celular de gama media y CPU 4×, y se proponen cifras. Medir en un celular real requiere al propietario; si no es posible, queda declarado. | Parada de I1 |
| Q4 | Presupuestos de rendimiento de la ficha (provisionales). | Se miden en I1. Si se cumplen, se confirman; si alguno no se cumple, se presentan las cifras y las alternativas antes de relajarlo. | Parada de I1 |
| Q5 | Aprobación visual de la mesa. | Tras I2, capturas y video del recorrido para el propietario, como en MF-01. | I3 en adelante |
| Q6 | Alta en el catálogo de staging (`published` con `publishedAt`). | Se pide junto con Q5. Solo staging; producción no está autorizada. | Publicación en staging |
| Q7 | TP-13: PDF reales (estado de cuenta, escaneo, uno con muchas páginas) y fotos de un Android y un iPhone. | Los aporta el propietario; se revisan en local y nunca se guardan. Si no es posible, TP-13 queda como límite declarado. | Solo TP-13 |
| Q8 | Icono. | Lo prepara el agente con la familia de siluetas (violeta, zona blanca y acento lima) y su contraste en ambos temas; el propietario puede sustituirlo. | — |
| Q9 | PDF protegidos de prueba. | Se generan una vez, pequeños, y se guardan en `tests/fixtures/taller-pdf/`. Si generarlos exige una herramienta de desarrollo nueva, se consulta antes. | Solo TP-07 |

## Método de diseño

* **Impeccable** con la adaptación local de H-008, en modo Operate: motor preparado con `.agents/skills/impeccable/scripts/miminiapp-impeccable prepare` y verificado por SHA-256; *craft-floor* antes de cada edición de interfaz, el detector sobre lo cambiado, *animate* para el reparto de cartas y el reacomodo, y *polish* y *audit* en I5. El contrato de dirección es la sección Experiencia de la ficha; la adaptación no autoriza crear PRODUCT.md, DESIGN.md ni briefs.
* **Revisión de un solo contexto, no independiente**: la adaptación no autoriza los subagentes de revisión de Impeccable.
* **Web Design Guidelines** revisa la implementación con el snapshot local de reglas.

## Cadencia

Cada iteración termina con su verificación local y commits `tipo(TP-01/Ix): descripción en inglés`.

1. **I1 se detiene** para consultar al propietario Q1 a Q4. No se empieza I2 sin su respuesta.
2. **I2 se detiene** para la aprobación visual de la mesa (Q5) y el alta en staging (Q6).
3. Con esas respuestas, I3 a I6 avanzan seguidas mientras se cumplan sus condiciones de salida y no aparezca una decisión nueva, una complicación o una falla (ver Punto de parada).
4. No se abre ni se fusiona ninguna PR hasta que el propietario lo indique. Las PR van a `staging`, de una en una, esperando cada despliegue; el merge es humano.

## Trabajo previsto

### I1 · Prototipo técnico y mediciones

* **Entrada.**
  - Plan aprobado y autorizado.
  - Rama `feature/tp01-taller-pdf` creada y base registrada por SHA, con `npm run verify` en verde.
* **Trabajo.**
  - Instalar `pdfjs-dist` 6.5.438 y `pdf-lib` 1.17.1 con versión exacta. `npm audit` y notas de versión de pdf.js (A10).
  - Módulo `taller-pdf` como `draft`, sin registrar, con un banco de pruebas mínimo: abrir varios PDF y fotos, dibujar miniaturas, girar, reordenar, quitar y descargar el resultado. Sin diseño definitivo.
  - **Condición A2 (Q1).** Implementar unir, extraer, ordenar, quitar y girar, y las páginas de fotos con hoja Carta/A4/«Como la foto» y margen, dos veces: con la `extractPages` de pdf.js y con pdf-lib. Contrastar ambas con TP-01 a TP-05: texto de cada página idéntico al origen, rotación 0/90/180/270, medidas exactas de la hoja, JPG sin recomprimir y sin datos de documento de los originales.
  - **Condición A8 (Q2).** Importar el *worker* de pdf.js y los recursos de A3 como módulos o URLs de Vite desde `src/miniapps/taller-pdf/`, con cargadores propios para `cmaps` y `standard_fonts`. Comprobar en una compilación local temporal con Taller PDF publicada:
    - el *worker* y los recursos salen en `dist/` solo con esta miniapp, y las demás páginas no los referencian;
    - la publicación selectiva sin Taller PDF no los incluye, y con ella sí;
    - los recursos de A3 se piden solo con PDF que los necesitan;
    - `quickjs-eval` no está en el build;
    - el número y el tamaño de los archivos nuevos quedan lejos de los límites de Workers Static Assets.
  - **Seguridad del visor (A1, TP-09).** Configuración con solo Canvas, sin anotaciones ni formularios, `enableXfa: false` y sin fuentes del sistema. Comprobar que no se evalúa código (CSP de prueba sin `unsafe-eval` o espía sobre `Function`/`eval`) ni se ejecutan scripts de PDF.
  - **Mediciones (Q3, Q4)** en Chromium emulando un celular de gama media con CPU 4×:
    - memoria y tiempo al abrir y dibujar PDF de 20, 200 y 500 páginas y de 10, 50 y 100 MB, y con 20 archivos;
    - primera miniatura y 20 primeras de un PDF de 20 páginas;
    - unir 3 PDF con 30 páginas y descargar;
    - tareas largas mientras se arrastra;
    - peso real del build (Brotli y gzip) frente a la estimación de A6 (unos 720 KB gz).
* **Salida.**
  - Informe en este plan: resultado de A2 y A8, configuración del visor, mediciones con su método, pesos y una propuesta de límites D-T5 y de presupuestos.
  - Pruebas unitarias de lo que ya sea dominio (mesa mínima, hoja para fotos).
  - Las pruebas existentes siguen pasando.
  - **Parada:** se consulta al propietario Q1 a Q4 y cualquier complicación encontrada, con alternativas. Lo que elija se registra en la ficha o en ADR-MMA-031 antes de implementarlo.

### I2 · La mesa

* **Entrada.** Respuestas del propietario a Q1–Q4 registradas.
* **Trabajo.**
  - Mesa vacía con «Elegir archivos», soltar en la mesa, pegar en la computadora, «Tomar foto» solo en pantallas táctiles y «Probar con un ejemplo» (D-T9: «Contrato de renta» y «Comprobante de domicilio» acostado, generados en el navegador).
  - Tipos admitidos, PDF protegidos (D-T6), dañados, «Sin vista previa» y límites D-T5 definitivos, sin afectar lo que ya está en la mesa.
  - Cuadrícula con miniaturas diferidas (solo las visibles, en cola y con cancelación), marcador con la proporción y el número, y color y etiqueta por archivo de origen.
  - Operaciones: ordenar con mouse, toque con 300 ms y desplazamiento automático, teclado y botones; girar; quitar con «Deshacer» de 6 s; seleccionar; deshacer/rehacer hasta 50 pasos; ver en grande; empezar de nuevo.
  - *Worker* de escritura con tiempo máximo y reinicio (A5).
  - Aviso nativo al salir con páginas en la mesa (D-T8).
  - Barra inferior con «Descargar PDF · {n} páginas» y la barra de selección.
  - Claro y oscuro, a 320, 393 y 1440 px.
* **Salida.**
  - Pruebas de dominio de la mesa (cada operación, deshacer/rehacer, límites) y de componentes de la cuadrícula.
  - Capturas a 393 × 851 y 1440 × 900 en claro y oscuro (ES, y EN en una), y un video corto con el ejemplo.
  - **Parada:** aprobación visual del propietario (Q5) y respuesta sobre el alta en staging (Q6). Los cambios que pida se hacen en I2.

### I3 · Salidas

* **Entrada.** Q5 aprobado.
* **Trabajo.**
  - «Descargar PDF», «Guardar solo estas», «Separar» en sus tres modos (análisis de rangos `1-3, 5, 8-` con errores junto al campo) y «Guardar como imágenes» a 150 o 300 ppp, calidad 0,90, fondo blanco y máximo 16 MP.
  - ZIP propio (A4) para varios archivos.
  - Nombres de archivo por idioma.
  - Datos ocultos: la salida no copia los datos de documento de los originales.
  - «Compartir» solo con `navigator.canShare({ files })`, cancelar sin error, hoja «Listo: {n} páginas · {peso}» y «Compartir Taller PDF o MiMiniApp» como en Minifoto.
  - Direcciones `blob:` liberadas al descargar, al quitar archivos y al salir.
  - Resultado esperado del ejemplo: girar la página 4 y moverla a la posición 1 da un PDF de 4 páginas con el comprobante derecho al inicio.
* **Salida.**
  - Dominio: rangos, nombres y ZIP (CRC-32 contra valores calculados aparte, nombres UTF-8).
  - E2E con lectura de la salida: texto marcador y rotación por página (TP-01, TP-02), partes y ZIP descomprimido (TP-03), selección (TP-04), imágenes decodificadas con sus dimensiones (TP-06) y el resultado del ejemplo.

### I4 · Fotos

* **Entrada.** I3 completada.
* **Trabajo.**
  - JPG, PNG, WebP y HEIC solo si el navegador lo abre, con el mensaje de Minifoto.
  - Orientación de la cámara y reducción por encima de 16 MP.
  - Hoja para fotos (D-T4): Carta por defecto, A4 y «Como la foto», vertical u horizontal según la foto, margen de 1 cm o «Sin margen», ajustada completa y centrada; recordada solo mientras la página siga abierta.
  - JPG sin giro pendiente sin recomprimir; los demás, una sola codificación a JPG 0,92 (o PNG con transparencia).
  - Quitar Exif, XMP e IPTC de los bytes JPG sin recomprimir.
  - «Tomar foto» con la cámara trasera.
* **Salida.**
  - Dominio y análisis de bytes de la salida con fotos de prueba con orientación y ubicación (TP-05): medidas exactas de cada hoja, margen, orientación, fotos derechas, ningún bloque Exif, XMP ni IPTC y JPG sin giro idéntico byte a byte a su imagen original sin esos bloques.

### I5 · Español, inglés, accesibilidad, movimiento e integración

* **Entrada.** I4 completada.
* **Trabajo.**
  - Textos ES/EN completos, incluidos errores, etiquetas accesibles y metadatos; diccionario en la prueba de español neutro.
  - Cuadrícula navegable con flechas, `Espacio`, `Alt` + flechas, `R` y `Supr`; anuncios en una región accesible; áreas táctiles de 48 px; arrastrar nunca como única forma.
  - Sin desplazamiento horizontal desde 320 px; 2, 3 y de 6 a 8 miniaturas por fila.
  - Movimiento solo con `transform` y `opacity`: reparto de cartas a 40 ms (máximo 600 ms, sin animar las que no se ven), reacomodo 160 ms y hojas 280 ms; variante con movimiento reducido.
  - Presupuestos de rendimiento confirmados en I1.
  - Integración: icono, metadatos, rutas, registro, entradas de Privacidad y Créditos (A9, avisos de licencia conservados en el build), pie fijo y, si Q6 está autorizado, `published` con `publishedAt`.
  - Pase de Impeccable *polish* y *audit*, y Web Design Guidelines.
* **Salida.**
  - E2E ES/EN con teclado y toque, axe en ambos temas y con movimiento reducido, capturas a 320/393/1440 px (TP-10).
  - Perfil con CPU 4× (TP-11).
  - Privacidad (TP-08): registro de red, almacenamiento, URL y título, navegador desconectado tras cargar y análisis de la salida.
  - `npm run verify` en verde.

### I6 · Seguridad, archivos reales, regresión y análisis final

* **Entrada.** I1–I5 completadas, candidato identificado por SHA y rama sincronizada desde `staging`.
* **Trabajo.**
  - Conjunto de PDF malformados y enormes: ninguno bloquea la pestaña; se cancelan con el tiempo máximo y se explica (TP-09).
  - TP-13 con los archivos que aporte el propietario (Q7).
  - Contrastar el candidato con TP-01 a TP-13 y con la sección Experiencia de la ficha, incluida la demostración con el ejemplo.
  - Revisar el diff completo, las demás miniapps, el catálogo, la página 404, Privacidad y Créditos, y la carga aislada del módulo.
  - Integración (TP-12): `dist/` de otras páginas sin referencias a pdf.js ni pdf-lib; publicación selectiva con y sin Taller PDF; ausencia de `quickjs-eval`.
  - Peso propio y total servido frente a la base.
  - `npm audit` y notas de versión de pdf.js (A10).
  - Textos contra la norma de idioma.
  - `npm run verify` final.
* **Salida.**
  - Criterios trazados a evidencia, hallazgos y límites declarados.
  - Capturas mínimas en `docs/review/tp01-i6/`.
  - PR a `staging` cuando el propietario lo indique. Tras el merge humano, confirmar el despliegue y pasar a `Verificado` para la aceptación del propietario.

## Entorno y herramientas

* Node 24 y Chromium de Playwright preinstalado, con archivos sintéticos.
* Comandos:
  - `npm run test:unit`, `npm run test:components` y `npm run test:e2e`, según la iteración;
  - `npm run test:integration` para el aislamiento del módulo;
  - `npm run test:publication` para la publicación selectiva (A8);
  - `npm run verify` en I5 e I6, con `ASTRO_TELEMETRY_DISABLED=1` como en CI.
* Antes de las E2E se cierra cualquier vista previa, porque Playwright necesita el puerto 4321.
* Las mediciones de memoria usan las métricas de Chromium por CDP (`Performance.getMetrics` y montón de JavaScript) sobre una compilación local temporal; se registran el método y la máquina.
* La lectura de la salida en E2E usa pdf.js en el navegador (texto y rotación por página) y análisis de bytes (bloques JPG, datos de documento, ZIP).
* Dispositivos físicos, Safari en iPhone y lectores de pantalla requieren al propietario. Si no se prueban, quedan declarados como pendientes.

## Criterios de aceptación

TP-01 a TP-13 de la [ficha v01](../../product-specs/taller-pdf.md#aceptación-y-evidencia), más la verificación de ADR-MMA-031 (§5 del [documento de diseño](../../design-docs/taller-pdf-librerias.md#5-verificación)).

| Criterio | Iteración principal |
| --- | --- |
| TP-01, TP-02 | I1 (contraste A2) e I3 |
| TP-03, TP-04, TP-06 | I3 |
| TP-05 | I1 (contraste A2) e I4 |
| TP-07 | I2 |
| TP-08 | I3 e I5 |
| TP-09 | I1 (configuración) e I6 |
| TP-10 | I5 |
| TP-11 | I1 (medición) e I5 |
| TP-12 | I1 (A8) e I6 |
| TP-13 | I6 |

## Pruebas a crear o modificar

* Dominio (`src/miniapps/taller-pdf/tests/*.test.ts`): mesa y operaciones, deshacer/rehacer, rangos, nombres, ZIP, hoja para fotos, bloques JPG y orientación.
* Componentes (`*.test.tsx`): cuadrícula, teclado, selección, anuncios, separar y errores.
* E2E (`*.spec.ts`, con la fixture de `tests/e2e/fixtures`): recorridos ES/EN, salidas leídas, fotos, errores, privacidad, sin conexión, malformados, publicación selectiva y ejemplo.
* Comunes, solo en sus entradas: `tests/unit/spanish-variant.test.ts` y, si cambian, las pruebas del registro y del selector de publicación.

## Verificaciones y evidencia

* **Local:** los comandos de cada iteración y el informe de I1 en este plan.
* **CI:** el check `quality` de la PR.
* **Staging:** el flujo «Staging» tras el merge humano y la revisión del propietario.
* **Producción:** fuera de este plan.

## Regresión y análisis final

* **Base:** `staging` en el SHA registrado al crear la rama, con `npm run verify` en verde.
* **Se conserva:** las demás miniapps, el catálogo, Privacidad, Créditos y la página 404 se comportan igual; el catálogo y las demás páginas no descargan nada nuevo (A6).
* **Cambia:** una miniapp nueva, dos dependencias de ejecución, sus recursos en `dist/` y las entradas de Privacidad y Créditos.
* I6 cubre requisitos, integración, privacidad, seguridad, accesibilidad, rendimiento, peso y deuda, y distingue la deuda previa de la introducida.

## Riesgos y recuperación

* **Que pdf.js o pdf-lib no cumplan lo previsto, o que algo se complique o falle.** Se detiene el trabajo afectado, se registra la evidencia y se proponen alternativas al propietario (otra librería, quitar una, otro mecanismo de publicación, otra forma de procesar). Nada de eso se implementa sin su aprobación, que se registra antes en la ficha o en ADR-MMA-031.
* **Memoria en celulares con PDF grandes.** Límites D-T5 medidos en I1, miniaturas diferidas y canceladas, y *worker* con tiempo máximo.
* **PDF malformados o maliciosos.** Visor sin scripts ni evaluación de código, procesamiento en *workers* con tiempo máximo y conjunto de pruebas de malformados.
* **`pdf-lib` sin mantenimiento activo.** Mitigación de A2; revisión de avisos en cada iteración (A10).
* **Peso.** Solo en esta miniapp, medido en I1 e I6.
* **Rollback.** La miniapp es un módulo aislado: retirarla es quitar su entrada del registro y sus dependencias, o revertir el merge. No toca datos persistentes, y producción no cambia en este plan.

## Punto de parada

1. **Tras I1:** consulta al propietario de Q1 a Q4, con el informe de mediciones.
2. **Tras I2:** aprobación visual de la mesa (Q5) y alta en staging (Q6).
3. **En cualquier iteración:** ante una complicación o falla, o una decisión que no cubran la ficha y ADR-MMA-031, se detiene el trabajo afectado y se proponen alternativas, según la precisión del propietario. El trabajo independiente ya autorizado puede continuar.
4. **Tras I6:** la PR con la evidencia. El propietario decide el merge, revisa staging y acepta el resultado.

## Progreso

| Iteración | Inicio | Fin | Evidencia y commit | Siguiente condición |
| --- | --- | --- | --- | --- |
| I1 · Prototipo técnico y mediciones | 2026-12-16 | — | En curso. | Parada: consulta de Q1–Q4. |

## Historial de estado

| Fecha | Estado | Actor | Evidencia o motivo |
| --- | --- | --- | --- |
| 2026-12-16 | `Borrador` | Claude Code | Creación del plan tras la aprobación de la ficha v01, ADR-MMA-031 y D-T1 a D-T9 («Apruebo lo que propusiste pero si en el camino algo se complica o falla podemos plantear otros caminos»). Pendiente de la aprobación y autorización del propietario. |
| 2026-12-16 | `Borrador` → `Autorizado` | Propietario | «Apruebo y autorizo TP-01»: aprueba el plan y autoriza su ejecución. |
| 2026-12-16 | `En curso` | Claude Code | Empieza I1 en `feature/tp01-taller-pdf`, creada desde `docs/tp01-taller-pdf` (`ffec3c1`). |
