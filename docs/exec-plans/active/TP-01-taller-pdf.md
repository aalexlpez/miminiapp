# TP-01 · MimoPDF (antes Taller PDF)

## Control

- **Estado:** `En curso`
- **ID del plan:** TP-01, reservado según H-009 al integrarse en `staging` el 2026-12-17 (PR #79, `1b5cfe1`); el 2026-12-16 estaba libre en `staging` y en todas las ramas remotas.
- **Rama de trabajo estable:** `feature/tp01-taller-pdf`, creada el 2026-12-16 desde `docs/tp01-taller-pdf` (`ffec3c1`), que es `staging` en `d79f721` más los tres commits de registro de la ficha, ADR-MMA-031 y este plan, como en MF-01. Es la única rama para todas las iteraciones y se sincroniza desde `staging` antes de cada PR.
- **Iteración actual:** I6 · Seguridad, archivos reales, regresión y análisis final.
- **Responsable de aprobación, autorización y aceptación:** propietario de MiMiniApp.
- **Agente ejecutor:** Claude Code. Según H-009, es el único agente para este plan, su rama y la miniapp `taller-pdf`. Cambiar de agente se registra aquí antes de continuar.
- **Creado:** 2026-12-16.
- **Última actualización:** 2026-12-30 (se pide la PR de la corrección del 2026-12-26: el foco aplazado de una página ya no se lo quita a un control elegido antes).
- **Dependencias / bloqueos de inicio:** la [ficha v01](../../product-specs/taller-pdf.md) y [ADR-MMA-031](../../design-docs/taller-pdf-librerias.md) están aprobadas desde el 2026-12-16. No depende de otros planes abiertos. PS-03, sobre la promoción a producción, se canceló el 2026-12-31 y no afecta a este plan. No modifica Plan B, Receta a medida, Sopesa, Minifoto ni Cuentas claras.
- **Autorización vigente:** el 2026-12-16 el propietario responde «Apruebo y autorizo TP-01»: aprueba este plan y autoriza su ejecución, con las paradas previstas tras I1 y tras I2. La reserva de ADR-MMA-031 y TP-01 se hace efectiva cuando `docs/tp01-taller-pdf` (o esta rama) se integre en `staging`; ante una colisión, según H-009, conserva el número quien integra primero.

## Objetivo y resultado esperado

Entregar Taller PDF / PDF Workshop en ES/EN según la [ficha v01](../../product-specs/taller-pdf.md) y [ADR-MMA-031](../../design-docs/taller-pdf-librerias.md). La persona:

1. suelta o elige sus PDF y fotos, o toma una foto con el celular;
2. ve todas las páginas en una sola mesa y las ordena, gira, quita o selecciona;
3. se lleva un PDF, varios PDF en un ZIP o imágenes JPG, sin que sus archivos salgan del dispositivo.

El momento principal es la llegada de las páginas a la mesa. Antes de construir la interfaz, I1 comprueba con un prototipo técnico que las librerías aprobadas cumplen y fija lo que la ficha deja a la medición.

## Alcance

- Módulo nuevo en `src/miniapps/taller-pdf/`:
  - dominio puro en `domain/`: la mesa (lista de páginas, operaciones, deshacer/rehacer), análisis de rangos, nombres de archivo, geometría de la hoja para fotos, generador ZIP (A4), lector y limpiador de bloques JPG (orientación; Exif, XMP e IPTC);
  - capa de navegador: carga de pdf.js y su _worker_, _worker_ de escritura (A5) con tiempo máximo, decodificación de fotos, cola de miniaturas;
  - interfaz React (`App.tsx` y componentes), estilos propios, textos ES/EN con paridad y `entry.astro`.
- Dependencias de ejecución nuevas, con versión exacta según A1, A2 y A10: `pdfjs-dist` 6.5.438 y `pdf-lib` 1.17.1, salvo lo que resuelva Q1.
- Registro en `src/miniapps/registry.ts` con `productivity` (D-T2), `presentation: 'focused'` (D-T3) e icono propio en `public/brand/taller-pdf/`, más su entrada `brand/taller-pdf/**` en `scripts/publication/public-assets.json`. Estado `draft` hasta que se autorice el alta en el catálogo de staging (Q6).
- Archivos comunes que la ficha y el ADR piden tocar, cada uno solo en sus propias entradas (H-009):
  - `package.json` y el _lockfile_ (A10);
  - páginas de Privacidad y Créditos en `src/i18n/legal/` (ficha y A9);
  - diccionario en `tests/unit/spanish-variant.test.ts`;
  - si Q2 lo resuelve así, `public/taller-pdf/` y su entrada en `public-assets.json`.
- Archivos de prueba sintéticos y pequeños en `tests/fixtures/taller-pdf/`, nunca con datos reales: PDF con un texto marcador por página, PDF protegidos (con y sin contraseña de apertura), dañados y malformados, y fotos con orientación y ubicación ficticias. Los grandes (cientos de páginas, decenas de MB) se generan durante la prueba y no se guardan.
- Pruebas de dominio, componentes y E2E; capturas y videos cortos para la revisión del propietario.

## Exclusiones relevantes

- Todo lo excluido en la ficha: comprimir, numerar, marca de agua y firmar (V2); recortar o enderezar fotos (D-T7); PDF con contraseña (D-T6); OCR y conversiones de oficina; editar contenido o formularios; conservar índices y enlaces internos; guardar el trabajo; tamaño Oficio (D-T4).
- Otras dependencias, `fflate`, el fork `@cantoo/pdf-lib`, _service worker_, CDN y cualquier automatización de actualizaciones (A10).
- Componentes comunes con Minifoto (orientación o recorte): la lógica se repite a propósito, según la ficha.
- Cambios en la plataforma, el catálogo, otras miniapps, tokens o fuentes, salvo el registro y las entradas propias citadas en Alcance.
- Producción y el merge, que es humano.

## Decisiones aprobadas aplicables

- ADR-MMA-001/002/003/005/006/008/011/015/016: stack, procesamiento local, aislamiento de módulos, herramientas, catálogo e idiomas.
- ADR-MMA-017/019/022/023/025: identidad, apariencia, estándar frontend, marco `focused` e icono local. ADR-MMA-018 y FE-Q01–Q09 para el movimiento.
- ADR-MMA-028 como referencia del contrato de fotos que se repite (orientación, 16 MP, quitar bloques sin recomprimir) y del significado de «sin conexión».
- ADR-MMA-030: páginas de Privacidad y Créditos en `src/i18n/legal/`.
- **ADR-MMA-031**, aprobada el 2026-12-16: A1–A10 y las condiciones de consulta de A2 y A8.
- Ficha v01 con D-T1 a D-T9, aprobada el 2026-12-16.
- PROD-03, PROD-05, PROD-07, PROD-15, PRIV-01 y CAT-09. En los diccionarios, las comillas visibles siguen la [norma de idioma](../../standards/LANGUAGE.md) (“ ”); las « » de la ficha son las de la documentación.
- Circuito de entrega según ADR-MMA-004/009/014.
- H-005 (regresión final), H-007 (una rama, commits por iteración), H-008 (skills de frontend) y H-009 (coordinación de agentes).
- **Precisión del propietario (2026-12-16):** si algo se complica o falla, se detiene el trabajo afectado y se plantean alternativas. Cualquier cambio a lo aprobado (alcance, dependencias, límites o recorrido) se presenta y se aprueba antes de implementarlo; el agente no lo adopta por su cuenta.

## Cuestiones pendientes

| #   | Cuestión                                                                                                                                                                                           | Propuesta                                                                                                                                                                                                                                                                                                                                                                                                                                      | Bloquea    |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| Q1  | Condición de A2: ¿basta pdf.js sin pdf-lib para TP-01 a TP-05?                                                                                                                                     | **Resuelta en I1 (2026-12-16): no basta.** `extractPages` une, ordena y quita bien, pero copia el giro de cada página sin poder cambiarlo (TP-02) y crea las páginas de fotos con la medida más común del documento, un margen fijo del 10 % y la imagen recodificada (TP-05). Se sigue con A2 tal como está; no hace falta decidir nada. Ver «Informe de I1».                                                                                 | —          |
| Q2  | Condición de A8: ¿se pueden empaquetar con Vite, dentro de la miniapp, el _worker_ de pdf.js y los recursos de A3?                                                                                 | **Decidida el 2026-12-16** («Acepto las cuatro»): vía de Vite sin gestión de color ni alternativas sin WebAssembly. ADR-MMA-031 queda enmendada en A3 y A8.                                                                                                                                                                                                                                                                                    | —          |
| Q3  | Límites definitivos D-T5 (20 archivos, 200 páginas, 100 MB de partida).                                                                                                                            | **Decidida el 2026-12-16** («Acepto las cuatro»): 20 archivos, 200 páginas y 50 MB. Subir a 100 MB requiere una prueba en un celular real tras reducir copias, y se presenta antes. Ficha enmendada.                                                                                                                                                                                                                                           | —          |
| Q11 | A9: avisos de licencia y Créditos con «enlace al texto completo». El build descarta los comentarios de licencia de todo el sitio y la lista de A9 no incluía los CMaps de Adobe.                   | **Aprobada el 2026-12-17** («Apruebo Q11»): textos completos en `public/licenses/` (compartidos, siempre publicados), enlazados desde Créditos y comprobados contra `node_modules` en `tests/unit/third-party-licenses.test.ts`. ADR-MMA-031 enmendada (A9).                                                                                                                                                                                   | —          |
| Q12 | Licencia de las fuentes Liberation: pdf.js 6.5.438 trae Liberation Sans 1.07.4 (cuatro TTF, 574 KB), con la licencia de Red Hat (GPL v2 con excepción para fuentes), no SIL OFL 1.1 como decía A3. | **Aprobada el 2026-12-17** («Apruebo Q12»): se mantienen sin modificar, su licencia se publica en `/licenses/liberation-fonts.txt` y Créditos las lista con su licencia real. A3 de ADR-MMA-031 corregida.                                                                                                                                                                                                                                     | —          |
| Q4  | Presupuestos de rendimiento de la ficha (provisionales).                                                                                                                                           | **Decidida el 2026-12-16** («Acepto las cuatro»): se mantienen los presupuestos de la ficha. I2 resuelve las tareas largas del dibujo durante el arrastre.                                                                                                                                                                                                                                                                                     | —          |
| Q5  | Aprobación visual de la mesa.                                                                                                                                                                      | **Aprobada el 2026-12-16** («Apruebo Q5 y Q6»), con capturas y videos del recorrido.                                                                                                                                                                                                                                                                                                                                                           | —          |
| Q6  | Alta en el catálogo de staging (`published` con `publishedAt`).                                                                                                                                    | **Aprobada el 2026-12-16** («Apruebo Q5 y Q6»). Solo staging; producción no está autorizada. El registro se adelanta a I3 para que las E2E lean las salidas sobre el build; `publishedAt` se ajusta a la fecha real del merge en I6.                                                                                                                                                                                                           | —          |
| Q7  | TP-13: PDF reales (estado de cuenta, escaneo, uno con muchas páginas) y fotos de un Android y un iPhone.                                                                                           | **Respondida el 2026-12-17** («Los envío»): el propietario aporta los archivos. Se revisan en la sesión, no se guardan en el repositorio ni en la evidencia, y solo se registran resultados sin datos personales. **Enmienda del 2026-12-17** («Apruebo abrir la PR»): el propietario hace la revisión en staging con sus propios archivos y dispositivos, que no pasan por la sesión; se registran solo sus resultados, sin datos personales. | Solo TP-13 |
| Q8  | Icono.                                                                                                                                                                                             | **Preparado en I3 (2026-12-16)**, porque el catálogo exige icono a toda app publicada: dos hojas, la de delante con renglones y un punto lima, con los colores y el trazo de la familia (`public/brand/taller-pdf/icon.svg`). En el catálogo, la hoja de delante se mece y, al tocar o pasar el cursor, se da vuelta. El propietario puede sustituirlo.                                                                                        | —          |
| Q9  | PDF protegidos de prueba.                                                                                                                                                                          | Se generan una vez, pequeños, y se guardan en `tests/fixtures/taller-pdf/`. Si generarlos exige una herramienta de desarrollo nueva, se consulta antes.                                                                                                                                                                                                                                                                                        | Solo TP-07 |
| Q10 | Medida de la hoja en «Como la foto» (la ficha no fija la escala).                                                                                                                                  | **Decidida el 2026-12-16** («Acepto las cuatro»): proporción de la foto con el lado mayor de Carta; con margen, la foto se ajusta dentro. Ficha enmendada.                                                                                                                                                                                                                                                                                     | —          |

## Método de diseño

- **Impeccable** con la adaptación local de H-008, en modo Operate: motor preparado con `.agents/skills/impeccable/scripts/miminiapp-impeccable prepare` y verificado por SHA-256; _craft-floor_ antes de cada edición de interfaz, el detector sobre lo cambiado, _animate_ para el reparto de cartas y el reacomodo, y _polish_ y _audit_ en I5. El contrato de dirección es la sección Experiencia de la ficha; la adaptación no autoriza crear PRODUCT.md, DESIGN.md ni briefs.
- **Revisión de un solo contexto, no independiente**: la adaptación no autoriza los subagentes de revisión de Impeccable.
- **Web Design Guidelines** revisa la implementación con el snapshot local de reglas.

## Cadencia

Cada iteración termina con su verificación local y commits `tipo(TP-01/Ix): descripción en inglés`.

1. **I1 se detiene** para consultar al propietario Q1 a Q4. No se empieza I2 sin su respuesta.
2. **I2 se detiene** para la aprobación visual de la mesa (Q5) y el alta en staging (Q6).
3. Con esas respuestas, I3 a I6 avanzan seguidas mientras se cumplan sus condiciones de salida y no aparezca una decisión nueva, una complicación o una falla (ver Punto de parada).
4. No se abre ni se fusiona ninguna PR hasta que el propietario lo indique. Las PR van a `staging`, de una en una, esperando cada despliegue; el merge es humano.

## Trabajo previsto

### I1 · Prototipo técnico y mediciones

- **Entrada.**
  - Plan aprobado y autorizado.
  - Rama `feature/tp01-taller-pdf` creada y base registrada por SHA, con `npm run verify` en verde.
- **Trabajo.**
  - Instalar `pdfjs-dist` 6.5.438 y `pdf-lib` 1.17.1 con versión exacta. `npm audit` y notas de versión de pdf.js (A10).
  - Módulo `taller-pdf` como `draft`, sin registrar, con un banco de pruebas mínimo: abrir varios PDF y fotos, dibujar miniaturas, girar, reordenar, quitar y descargar el resultado. Sin diseño definitivo.
  - **Condición A2 (Q1).** Implementar unir, extraer, ordenar, quitar y girar, y las páginas de fotos con hoja Carta/A4/«Como la foto» y margen, dos veces: con la `extractPages` de pdf.js y con pdf-lib. Contrastar ambas con TP-01 a TP-05: texto de cada página idéntico al origen, rotación 0/90/180/270, medidas exactas de la hoja, JPG sin recomprimir y sin datos de documento de los originales.
  - **Condición A8 (Q2).** Importar el _worker_ de pdf.js y los recursos de A3 como módulos o URLs de Vite desde `src/miniapps/taller-pdf/`, con cargadores propios para `cmaps` y `standard_fonts`. Comprobar en una compilación local temporal con Taller PDF publicada:
    - el _worker_ y los recursos salen en `dist/` solo con esta miniapp, y las demás páginas no los referencian;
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
- **Salida.**
  - Informe en este plan: resultado de A2 y A8, configuración del visor, mediciones con su método, pesos y una propuesta de límites D-T5 y de presupuestos.
  - Pruebas unitarias de lo que ya sea dominio (mesa mínima, hoja para fotos).
  - Las pruebas existentes siguen pasando.
  - **Parada:** se consulta al propietario Q1 a Q4 y cualquier complicación encontrada, con alternativas. Lo que elija se registra en la ficha o en ADR-MMA-031 antes de implementarlo.

### I2 · La mesa

- **Entrada.** Respuestas del propietario a Q1–Q4 registradas.
- **Trabajo.**
  - Mesa vacía con «Elegir archivos», soltar en la mesa, pegar en la computadora, «Tomar foto» solo en pantallas táctiles y «Probar con un ejemplo» (D-T9: «Contrato de renta» y «Comprobante de domicilio» acostado, generados en el navegador).
  - Tipos admitidos, PDF protegidos (D-T6), dañados, «Sin vista previa» y límites D-T5 definitivos, sin afectar lo que ya está en la mesa.
  - Cuadrícula con miniaturas diferidas (solo las visibles, en cola y con cancelación), marcador con la proporción y el número, y color y etiqueta por archivo de origen.
  - Operaciones: ordenar con mouse, toque con 300 ms y desplazamiento automático, teclado y botones; girar; quitar con «Deshacer» de 6 s; seleccionar; deshacer/rehacer hasta 50 pasos; ver en grande; empezar de nuevo.
  - _Worker_ de escritura con tiempo máximo y reinicio (A5).
  - Aviso nativo al salir con páginas en la mesa (D-T8).
  - Barra inferior con «Descargar PDF · {n} páginas» y la barra de selección.
  - Claro y oscuro, a 320, 393 y 1440 px.
- **Salida.**
  - Pruebas de dominio de la mesa (cada operación, deshacer/rehacer, límites) y de componentes de la cuadrícula.
  - Capturas a 393 × 851 y 1440 × 900 en claro y oscuro (ES, y EN en una), y un video corto con el ejemplo.
  - **Parada:** aprobación visual del propietario (Q5) y respuesta sobre el alta en staging (Q6). Los cambios que pida se hacen en I2.

### I3 · Salidas

- **Entrada.** Q5 aprobado.
- **Trabajo.**
  - «Descargar PDF», «Guardar solo estas», «Separar» en sus tres modos (análisis de rangos `1-3, 5, 8-` con errores junto al campo) y «Guardar como imágenes» a 150 o 300 ppp, calidad 0,90, fondo blanco y máximo 16 MP.
  - ZIP propio (A4) para varios archivos.
  - Nombres de archivo por idioma.
  - Datos ocultos: la salida no copia los datos de documento de los originales.
  - «Compartir» solo con `navigator.canShare({ files })`, cancelar sin error, hoja «Listo: {n} páginas · {peso}» y «Compartir Taller PDF o MiMiniApp» como en Minifoto.
  - Direcciones `blob:` liberadas al descargar, al quitar archivos y al salir.
  - Resultado esperado del ejemplo: girar la página 4 y moverla a la posición 1 da un PDF de 4 páginas con el comprobante derecho al inicio.
- **Salida.**
  - Dominio: rangos, nombres y ZIP (CRC-32 contra valores calculados aparte, nombres UTF-8).
  - E2E con lectura de la salida: texto marcador y rotación por página (TP-01, TP-02), partes y ZIP descomprimido (TP-03), selección (TP-04), imágenes decodificadas con sus dimensiones (TP-06) y el resultado del ejemplo.

### I4 · Fotos

- **Entrada.** I3 completada.
- **Trabajo.**
  - JPG, PNG, WebP y HEIC solo si el navegador lo abre, con el mensaje de Minifoto.
  - Orientación de la cámara y reducción por encima de 16 MP.
  - Hoja para fotos (D-T4): Carta por defecto, A4 y «Como la foto», vertical u horizontal según la foto, margen de 1 cm o «Sin margen», ajustada completa y centrada; recordada solo mientras la página siga abierta.
  - JPG sin giro pendiente sin recomprimir; los demás, una sola codificación a JPG 0,92 (o PNG con transparencia).
  - Quitar Exif, XMP e IPTC de los bytes JPG sin recomprimir.
  - «Tomar foto» con la cámara trasera.
- **Salida.**
  - Dominio y análisis de bytes de la salida con fotos de prueba con orientación y ubicación (TP-05): medidas exactas de cada hoja, margen, orientación, fotos derechas, ningún bloque Exif, XMP ni IPTC y JPG sin giro idéntico byte a byte a su imagen original sin esos bloques.

### I5 · Español, inglés, accesibilidad, movimiento e integración

- **Entrada.** I4 completada.
- **Trabajo.**
  - Textos ES/EN completos, incluidos errores, etiquetas accesibles y metadatos; diccionario en la prueba de español neutro.
  - Cuadrícula navegable con flechas, `Espacio`, `Alt` + flechas, `R` y `Supr`; anuncios en una región accesible; áreas táctiles de 48 px; arrastrar nunca como única forma.
  - Sin desplazamiento horizontal desde 320 px; 2, 3 y de 6 a 8 miniaturas por fila.
  - Movimiento solo con `transform` y `opacity`: reparto de cartas a 40 ms (máximo 600 ms, sin animar las que no se ven), reacomodo 160 ms y hojas 280 ms; variante con movimiento reducido.
  - Presupuestos de rendimiento confirmados en I1.
  - Integración: icono, metadatos, rutas, registro, entradas de Privacidad y Créditos (A9, avisos de licencia conservados en el build), pie fijo y, si Q6 está autorizado, `published` con `publishedAt`.
  - Pase de Impeccable _polish_ y _audit_, y Web Design Guidelines.
- **Salida.**
  - E2E ES/EN con teclado y toque, axe en ambos temas y con movimiento reducido, capturas a 320/393/1440 px (TP-10).
  - Perfil con CPU 4× (TP-11).
  - Privacidad (TP-08): registro de red, almacenamiento, URL y título, navegador desconectado tras cargar y análisis de la salida.
  - `npm run verify` en verde.

### I6 · Seguridad, archivos reales, regresión y análisis final

- **Entrada.** I1–I5 completadas, candidato identificado por SHA y rama sincronizada desde `staging`.
- **Trabajo.**
  - Conjunto de PDF malformados y enormes: ninguno bloquea la pestaña; se cancelan con el tiempo máximo y se explica (TP-09).
  - TP-13 con los archivos que aporte el propietario (Q7).
  - Contrastar el candidato con TP-01 a TP-13 y con la sección Experiencia de la ficha, incluida la demostración con el ejemplo.
  - Revisar el diff completo, las demás miniapps, el catálogo, la página 404, Privacidad y Créditos, y la carga aislada del módulo.
  - Integración (TP-12): `dist/` de otras páginas sin referencias a pdf.js ni pdf-lib; publicación selectiva con y sin Taller PDF; ausencia de `quickjs-eval`.
  - Peso propio y total servido frente a la base.
  - `npm audit` y notas de versión de pdf.js (A10).
  - Textos contra la norma de idioma.
  - `npm run verify` final.
- **Salida.**
  - Criterios trazados a evidencia, hallazgos y límites declarados.
  - Capturas mínimas en `docs/review/tp01-i6/`.
  - PR a `staging` cuando el propietario lo indique. Tras el merge humano, confirmar el despliegue y pasar a `Verificado` para la aceptación del propietario.
  - **Enmienda del 2026-12-17** («Apruebo abrir la PR»): la PR se abre antes de cerrar I6. TP-13, la apertura del ZIP en Windows, macOS y Android (TP-03) y la medición en un celular de gama media (TP-11, o su límite declarado) los hace el propietario en staging después del merge. El plan no pasa a `Verificado` hasta registrar esos resultados; una falla se corrige en otra PR de este plan.

## Entorno y herramientas

- Node 24 y Chromium de Playwright preinstalado, con archivos sintéticos.
- Comandos:
  - `npm run test:unit`, `npm run test:components` y `npm run test:e2e`, según la iteración;
  - `npm run test:integration` para el aislamiento del módulo;
  - `npm run test:publication` para la publicación selectiva (A8);
  - `npm run verify` en I5 e I6, con `ASTRO_TELEMETRY_DISABLED=1` como en CI.
- Antes de las E2E se cierra cualquier vista previa, porque Playwright necesita el puerto 4321.
- Las mediciones de memoria usan las métricas de Chromium por CDP (`Performance.getMetrics` y montón de JavaScript) sobre una compilación local temporal; se registran el método y la máquina.
- La lectura de la salida en E2E usa pdf.js en el navegador (texto y rotación por página) y análisis de bytes (bloques JPG, datos de documento, ZIP).
- Dispositivos físicos, Safari en iPhone y lectores de pantalla requieren al propietario. Si no se prueban, quedan declarados como pendientes.

## Criterios de aceptación

TP-01 a TP-13 de la [ficha v01](../../product-specs/taller-pdf.md#aceptación-y-evidencia), más la verificación de ADR-MMA-031 (§5 del [documento de diseño](../../design-docs/taller-pdf-librerias.md#5-verificación)).

| Criterio            | Iteración principal     |
| ------------------- | ----------------------- |
| TP-01, TP-02        | I1 (contraste A2) e I3  |
| TP-03, TP-04, TP-06 | I3                      |
| TP-05               | I1 (contraste A2) e I4  |
| TP-07               | I2                      |
| TP-08               | I3 e I5                 |
| TP-09               | I1 (configuración) e I6 |
| TP-10               | I5                      |
| TP-11               | I1 (medición) e I5      |
| TP-12               | I1 (A8) e I6            |
| TP-13               | I6                      |

## Pruebas a crear o modificar

- Dominio (`src/miniapps/taller-pdf/tests/*.test.ts`): mesa y operaciones, deshacer/rehacer, rangos, nombres, ZIP, hoja para fotos, bloques JPG y orientación.
- Componentes (`*.test.tsx`): cuadrícula, teclado, selección, anuncios, separar y errores.
- E2E (`*.spec.ts`, con la fixture de `tests/e2e/fixtures`): recorridos ES/EN, salidas leídas, fotos, errores, privacidad, sin conexión, malformados, publicación selectiva y ejemplo.
- Comunes, solo en sus entradas: `tests/unit/spanish-variant.test.ts` y, si cambian, las pruebas del registro y del selector de publicación.

## Verificaciones y evidencia

- **Local:** los comandos de cada iteración y el informe de I1 en este plan.
- **CI:** el check `quality` de la PR.
- **Staging:** el flujo «Staging» tras el merge humano y la revisión del propietario.
- **Producción:** fuera de este plan.

## Regresión y análisis final

- **Base:** `staging` en el SHA registrado al crear la rama, con `npm run verify` en verde.
- **Se conserva:** las demás miniapps, el catálogo, Privacidad, Créditos y la página 404 se comportan igual; el catálogo y las demás páginas no descargan nada nuevo (A6).
- **Cambia:** una miniapp nueva, dos dependencias de ejecución, sus recursos en `dist/` y las entradas de Privacidad y Créditos.
- I6 cubre requisitos, integración, privacidad, seguridad, accesibilidad, rendimiento, peso y deuda, y distingue la deuda previa de la introducida.

## Informe de I1

Prototipo técnico en `src/miniapps/taller-pdf/` como `draft`, sin registrar. Las mediciones usan una compilación local temporal con la miniapp publicada, que no se guarda. Base: `staging` en `d79f721`, con `npm run verify` en verde (954 unitarias, 112 de componentes y 385 E2E con 25 omitidas) en Node 24.22.2.

### A2 · ¿Basta pdf.js?

No. Se probó la `extractPages` de pdf.js 6.5.438 contra pdf-lib 1.17.1, leyendo el código y con PDF de prueba que llevan un texto marcador por página:

- **Unir, ordenar, quitar:** ambas cumplen, con el texto idéntico al origen.
- **Girar (TP-02):** pdf.js copia el `/Rotate` de cada página y no tiene ningún parámetro para cambiarlo. pdf-lib lo fija por página.
- **Fotos (TP-05):** pdf.js crea la página con la medida más común del documento, un margen fijo del 10 % y la imagen recodificada desde un `ImageBitmap`. No hay Carta, A4, margen de 1 cm ni JPG sin recomprimir. pdf-lib incrusta el JPG byte a byte (comprobado en la salida) y la hoja se calcula aparte (`domain/sheet.ts`).
- **Datos de documento:** pdf-lib con `updateMetadata: false` deja solo `Producer: pdf-lib`; no copia autor, título ni programa de los originales. pdf.js pone `Producer: Firefox`.

Se sigue con A2 tal como está aprobada.

### A8 · Empaquetar con Vite

Viable dentro de `src/miniapps/taller-pdf/`, sin tocar contratos compartidos:

- El _worker_ de pdf.js se importa con `?url`. Sale como `.mjs` y la vista previa lo sirve como `text/javascript`; el tipo que dé Cloudflare se comprueba en staging.
- Las 168 tablas de caracteres, las 14 fuentes estándar y los decodificadores `openjpeg.wasm` y `jbig2.wasm` se importan con `import.meta.glob(…, { query: '?url&no-inline', eager: true })`. Así solo viajan sus URL, nunca su contenido.
- pdf.js los pide por nombre. `BundledDataFactory` traduce cada nombre a su URL generada, con `useWorkerFetch: false`.
- **Build normal:** de 50 a 242 archivos. Ninguna otra página referencia pdf.js ni pdf-lib; la portada solo enlaza la ruta.
- **Publicación selectiva:** con Minifoto sola, 30 archivos (0,82 MB) y ningún archivo de Taller PDF. Con Taller PDF, 223 archivos (5,31 MB), 188 de ellos suyos.
- **`quickjs-eval`** no está en el build.
- **Bajo demanda:** un PDF con fuentes sin incrustar pide `LiberationSans-*.ttf`; los escaneos no piden nada.

**Complicación.** Por esta vía, pdf.js desactiva dos piezas de A3 que busca por nombre fijo y no a través de la fábrica:

- la gestión de color (`qcms_bg.wasm` y el perfil CMYK `CGATS001Compat-v2-micro.icc`, CC0);
- las alternativas sin WebAssembly de JPEG 2000 y JBIG2.

Solo afecta a la vista previa: los colores de imágenes con perfil ICC (algunos escaneos CMYK) pueden verse un poco distintos en la miniatura, y en un navegador sin WebAssembly esos escaneos quedan «Sin vista previa». La salida no cambia. Opciones:

1. **Aceptar la vía de Vite sin esas piezas (recomendada).** Es el mecanismo preferido de A8 y se publican 4 archivos menos (unos 0,6 MB).
2. **Servirlas desde `public/taller-pdf/`** con su entrada en `public-assets.json` (alternativa de A8, que requiere consulta).

### Seguridad del visor (A1, parte de TP-09)

- Configuración: `enableXfa: false`, `useSystemFonts: false`, `AnnotationMode.DISABLE`, solo Canvas, sin el módulo de scripts.
- Ni pdf.js 6.5.438 ni pdf-lib ni pako contienen `eval` ni `new Function` (búsqueda en el código distribuido).
- El recorrido del ejemplo con una CSP sin `unsafe-eval` no produce ninguna violación ni error.
- D-T6: un PDF con contraseña de apertura y otro solo con restricciones se rechazan con su mensaje; uno truncado, con el de dañado. Lo que ya estaba en la mesa se conserva. Los de prueba se generaron con pikepdf en un entorno temporal, fuera del repositorio (Q9).

### Peso real

Gzip -9 y Brotli 11 de lo que agrega el build:

| Pieza                           | Archivos | Sin comprimir | gzip       | Brotli     | Cuándo se descarga               |
| ------------------------------- | -------- | ------------- | ---------- | ---------- | -------------------------------- |
| pdf.js                          | 1        | 444 KB        | 132 KB     | 110 KB     | Justo después de abrir la página |
| _worker_ de pdf.js              | 1        | 1272 KB       | 379 KB     | 311 KB     | Al abrir el primer PDF           |
| _worker_ de escritura (pdf-lib) | 1        | 425 KB        | 177 KB     | 162 KB     | Al descargar o con el ejemplo    |
| Interfaz y tablas de URL        | 4        | 51 KB         | 17 KB      | 15 KB      | Con la página                    |
| **Código**                      | **7**    | **2192 KB**   | **705 KB** | **598 KB** | Estimación de A6: unos 720 KB gz |
| Fuentes estándar                | 14       | 774 KB        | 540 KB     | 477 KB     | Solo si un PDF las pide          |
| Tablas de caracteres            | 168      | 1166 KB       | 982 KB     | 845 KB     | Solo si un PDF las pide          |
| Decodificadores WebAssembly     | 2        | 325 KB        | 112 KB     | 92 KB      | Solo si un PDF los pide          |

El archivo más grande pesa 1,27 MB, lejos del límite de Workers Static Assets.

`npm audit`: 18 avisos antes y después, todos de dependencias previas; ninguno de pdf.js, pdf-lib ni sus dependencias. pdfjs-dist trae como dependencia opcional `@napi-rs/canvas` (unos 36 MB nativos en `node_modules`, solo para Node). No se publica, pero alarga la instalación local y en CI.

### Mediciones

Chromium sin interfaz con CPU 4×, a 1440 × 900, o Pixel 7 emulado donde se indica. La memoria es la suma de RSS de los procesos del navegador; en reposo ronda 560–610 MB, y Δ es el pico menos ese reposo. Las miniaturas se dibujan solo cerca de la vista, recorriendo toda la mesa.

| Caso              | Páginas | Abrir  | 1.ª miniatura | Descargar | Pico (Δ)        | Tarea larga mayor |
| ----------------- | ------- | ------ | ------------- | --------- | --------------- | ----------------- |
| PDF de 20 páginas | 20      | 0,21 s | 0,66 / 1,11 s | —         | —               | —                 |
| El mismo, Pixel 7 | 20      | 0,19 s | 0,58 s        | 0,11 s    | 655 MB (+91)    | 159 ms            |
| 3 PDF, 30 páginas | 30      | 0,92 s | 0,66 s        | 0,11 s    | 694 MB (+122)   | 259 ms            |
| PDF de texto      | 200     | 0,23 s | 0,97 s        | 0,24 s    | 879 MB (+286)   | 645 ms            |
| PDF de texto      | 500     | 0,26 s | 1,26 s        | 0,48 s    | 1126 MB (+522)  | 855 ms            |
| Escaneo de 10 MB  | 9       | 0,23 s | 0,46 s        | 0,29 s    | 847 MB (+239)   | 254 ms            |
| Escaneo de 50 MB  | 43      | 0,33 s | 0,67 s        | 1,06 s    | 1494 MB (+882)  | 916 ms            |
| Escaneo de 100 MB | 86      | 0,47 s | 0,99 s        | 1,89 s    | 2179 MB (+1566) | 1167 ms           |
| El mismo, Pixel 7 | 86      | 0,46 s | 0,74 s        | 1,73 s    | 2248 MB (+1688) | 628 ms            |
| 20 archivos       | 250     | 3,43 s | 0,55 s        | 0,27 s    | 1206 MB (+641)  | 895 ms            |

Las 20 primeras miniaturas del PDF de 20 páginas tardan 1,10 y 1,24 s en dos ejecuciones. En ningún caso hubo peticiones fuera del sitio.

**Lectura.**

- **Presupuestos.** Las 20 primeras miniaturas (< 3 s) y la unión de 30 páginas (< 2 s) cumplen con holgura. La primera miniatura (< 1 s) queda al límite.
- **Tareas largas.** Dibujar miniaturas ocupa el hilo principal hasta 1,2 s, porque pdf.js pinta el Canvas allí. El prototipo no arrastra, pero en I2 eso rompería INP ≤ 200 ms. I2 debe pausar el dibujo durante el arrastre y repartirlo en trozos pequeños. Si no basta, pdf.js puede pintar en su propio _worker_ con `OffscreenCanvas` (`pdf.renderer.mjs`, de la misma librería), lo que se informaría antes de adoptarlo.
- **Memoria.** Crece con el peso por las copias de los bytes: página, _worker_ de pdf.js, _worker_ de escritura, salida y `Blob`. También crece con el número de páginas, porque cada miniatura conserva su Canvas (unos 0,5 MB). En I2 se reduce así: los archivos quedan como `File` y se pasan a los _workers_ sin copiarlos, la salida se transfiere, las miniaturas se guardan como imágenes pequeñas y el Canvas se libera fuera de la vista.
- **Límites D-T5.** 20 archivos y 200 páginas caben. 100 MB es arriesgado en un celular hasta reducir las copias. De ahí la propuesta de Q3.

### Para consultar al propietario

1. **Q2:** vía de Vite sin gestión de color ni alternativas sin WebAssembly (recomendada), o esas piezas desde `public/taller-pdf/`.
2. **Q3:** límites de 20 archivos, 200 páginas y 50 MB (recomendado), o mantener 100 MB.
3. **Q4:** mantener los presupuestos de la ficha tal como están (recomendado).
4. **Q10:** «Como la foto» con el lado mayor de Carta (recomendado).

Q1 no requiere decisión: pdf-lib se mantiene. Lo que elija el propietario se registra en la ficha o en ADR-MMA-031 antes de implementarlo.

## Informe de I6

En curso. La PR a `staging` se abre antes de cerrar I6 (enmienda del 2026-12-17). Quedan para staging, con el propietario: TP-13 con sus archivos, la apertura del ZIP en Windows, macOS y Android (TP-03) y la medición en un celular de gama media (TP-11). `publishedAt` queda en 2026-12-17, que fue la fecha real del merge.

**Integración en `staging`.** El propietario pide «Haz la fusión con staging». El agente fusiona la PR #79 con merge commit (`1b5cfe1`) el 2026-12-17, a petición expresa y con la cuenta del propietario, después de comprobar que el _head_ era `c3ae2db`, con `quality` en verde y sin conflictos. El flujo «Staging» (Actions 50053340893) termina en verde: autorización, `npm run verify`, publicación del Worker de staging y pruebas remotas de identidad y aplicación. La rama se adelanta a `1b5cfe1` por _fast-forward_. Comprobación propia en la URL de staging, con el propietario autorizando ese sitio en la red del entorno: tarjeta en el catálogo, el ejemplo con sus 4 páginas, la descarga de `unido.pdf` (un PDF válido), el aviso de un archivo ilegible, `/licenses/pdfjs.txt` y la sección de Créditos. Ninguna petición fuera del sitio ni errores de consola.

### TP-09 · Archivos malformados y enormes

- **Conjunto probado** (generado en la sesión, sin datos reales): archivo vacío, solo cabecera, ruido, truncado, tabla de referencias rota, árbol de páginas cíclico, `/Count` falso, página de 10⁹ puntos, imagen declarada de 60 000 × 60 000, anidamiento de 100 000 niveles, 8,5 MB de operaciones de dibujo, _script_ en `OpenAction`, bomba de compresión (400 MB de ceros) y un PDF de 49 MB.
- **Resultado.** Ninguno bloquea la pestaña: la tarea más larga del hilo principal duró 82 ms. Los ilegibles muestran «No pudimos leer “{nombre}”. Puede estar dañado.» y el vacío, «“{nombre}” no es un PDF ni una foto. Usa PDF, JPG, PNG o WebP.» Los demás se abren. El _script_ no abre diálogos ni hace peticiones.
- **Falla encontrada y corregida (`9193cdc`).** La página con la imagen gigante nunca terminaba su miniatura y dejaba ocupado el _worker_ compartido de pdf.js: los archivos agregados después se quedaban en «Abriendo tus archivos…» sin explicación. Contradecía A5. Ahora cada paso de pdf.js (abrir, leer tamaños, miniatura, visor e imágenes) tiene un tiempo máximo de 20 s. Al superarlo se cancela el paso, se termina el _worker_, se crea uno nuevo y cada documento se vuelve a abrir desde su propio archivo. Los pasos que esperaban en el _worker_ terminado se reintentan una vez. La página detenida muestra «Sin vista previa»; un archivo que no se abre a tiempo se explica como ilegible y una exportación de imágenes detenida usa el aviso de tiempo agotado que ya existía. No hay textos nuevos.
- **Pruebas nuevas.** `robust.spec.ts` (E2E): cuatro ilegibles explicados; la imagen gigante seguida de un PDF bueno, que se abre y dibuja mientras la gigante pasa a «Sin vista previa»; el PDF con _script_ se abre en el _worker_ nuevo sin diálogos; ninguna tarea larga de 1 s o más. `limits.test.ts` (unitarias): resultado y error se transmiten, el tiempo máximo cancela y reemplaza el _worker_, los demás pasos se liberan para reintentar, el tiempo de un arrastre no cuenta.

### TP-12 · Integración y publicación selectiva

- **Otras páginas:** en el build, solo `App` de Taller PDF referencia pdf.js y el escritor. La portada, el catálogo, las demás miniapps, Privacidad, Créditos, Aviso legal y la 404 cargan solo su propio JavaScript y la hoja global.
- **Publicación de producción con tres selecciones** (`build:production` con manifiestos locales, sin red):

  | Selección                  | Archivos | Recursos de Taller PDF                                            | `quickjs-eval` |
  | -------------------------- | -------- | ----------------------------------------------------------------- | -------------- |
  | Las cinco miniapps previas | 63       | Ninguno: ni pdf.js, ni pdf-lib, ni `cmaps`, fuentes o WebAssembly | No             |
  | Las seis                   | 256      | 168 `cmaps`, 14 fuentes, 2 WebAssembly, 3 piezas de código        | No             |
  | Solo Taller PDF            | 231      | Los mismos                                                        | No             |

- **Textos de licencia:** `/licenses/` es un activo compartido (Q11), así que se publica también sin Taller PDF (13 archivos, 58 KB). Privacidad y Créditos nombran a Taller PDF aunque no se publique, igual que hoy nombran a las demás miniapps (ADR-MMA-030).
- **Recursos de A3 solo bajo demanda:** al cargar la página y al abrir un PDF sin texto no se pide ninguna fuente, tabla ni WebAssembly. Un PDF con Helvetica sin incrustar pide `LiberationSans-Regular`, del mismo origen.

### Peso servido frente a la base

Build de `staging` frente a `origin/staging` (`d79f721`), HTML más los archivos que cada página referencia, gzip -9:

| Página               | Base     | Candidato | Diferencia                                                                    |
| -------------------- | -------- | --------- | ----------------------------------------------------------------------------- |
| Portada              | 11,5 KB  | 11,6 KB   | +93 B (hoja global: animación del icono y títulos que parten palabras largas) |
| Catálogo (`/es/`)    | 18,3 KB  | 18,6 KB   | +0,2 KB (la tarjeta de Taller PDF)                                            |
| Minifoto             | 105,4 KB | 105,5 KB  | +97 B (hoja global)                                                           |
| Créditos             | 16,6 KB  | 17,3 KB   | +0,7 KB (sección de Taller PDF)                                               |
| Privacidad           | 18,9 KB  | 19,0 KB   | +0,1 KB                                                                       |
| Taller PDF, al abrir | —        | 111,2 KB  | —                                                                             |

Después de abrir, Taller PDF descarga en segundo plano pdf.js (131,6 KB), su _worker_ (378,1 KB) y el escritor (177,6 KB): 687 KB gz, por debajo de la estimación de A6 (unos 720 KB). Fuentes, tablas y WebAssembly siguen como en el informe de I1, solo si un PDF los pide. El sitio completo pasa de 50 a 256 archivos; el mayor pesa 1,27 MB.

### Mantenimiento (A10)

- `npm audit`: 18 avisos (13 moderados, 3 altos, 2 críticos), los mismos con el _lockfile_ de `origin/staging`. Todos son de herramientas de desarrollo previas (Vite, Astro, ESLint, Wrangler). Con `--omit=dev`, 0. Ninguno es de pdf.js, pdf-lib ni sus dependencias.
- **pdf.js:** 6.5.438 (1 de noviembre de 2026) sigue siendo la última versión. Sus notas no anuncian correcciones de seguridad; incluyen límites de trabajo para funciones PostScript, _charstrings_ y tablas `cmap`. Las dos alertas publicadas (CVE-2024-4367, corregida en 4.2.67, y CVE-2026-16633, en 6.2.108) no afectan a la versión usada, y Taller PDF además tiene los _scripts_ desactivados.
- **pdf-lib** 1.17.1 sigue sin versiones nuevas.

### Verificación

- `npm run verify` en verde sobre `9193cdc`: 1016 unitarias, 112 de componentes y 416 E2E (38 omitidas: las de un solo tamaño de pantalla), más integración, publicación y promoción.
- Capturas mínimas en [`docs/review/tp01-i6/`](../../review/tp01-i6/manifest.json).

### Pruebas adversariales después del merge (2026-12-17)

A pedido del propietario («Puedes hacer pruebas adversariales, intentar conseguir fallos…»), se atacó la miniapp sobre un build local con archivos sintéticos: concurrencia, nombres hostiles, PDF con valores fuera de norma, fotos gigantes, rangos enormes, guardado masivo y secuencias de teclado al azar. También se revisó el resto del repositorio en busca de fallas de seguridad.

**Fallas encontradas y corregidas:**

- **Archivos agregados mientras otros se abrían.** Pegar o soltar archivos durante la apertura saltaba los límites de D-T5: quedaron 24 archivos y 240 páginas en la mesa (máximo 20 y 200). Soltar archivos mientras se escribía un PDF, además, volvía a habilitar los botones antes de tiempo. Ahora los archivos esperan su turno detrás de lo que ya está en curso.
- **Doble clic en «Descargar PDF».** Tres clics seguidos daban tres descargas. Ahora un guardado en curso ignora las pulsaciones repetidas.
- **Anuncio para lectores de pantalla.** Después de agregar archivos se anunciaba el doble de páginas (8 en vez de 4), y con una sola página decía «1 páginas». Se corrige la cuenta y se agrega la forma singular, «Listo: 1 página en la mesa» / "Done: 1 page on the table", como ya tenían los demás textos con número.
- **PDF con giro fuera de norma.** Un PDF con una página de `/Rotate 45` se veía bien en la mesa, pero no se podía guardar: «No pudimos crear el PDF». Ahora la salida toma el giro propio igual que el visor (un valor que no es múltiplo de 90 cuenta como 0, y -90 o 450 se llevan a 0–270).
- **Foto rechazada como PDF.** Un JPG válido con el texto «%PDF-» en sus primeros bytes (un comentario o sus datos XMP) se rechazaba como dañado. Ahora la firma de imagen al inicio tiene prioridad.
- **Nombres de archivo.** Un nombre de 300 caracteres pasaba entero a los nombres de salida y a las entradas del ZIP, por encima de los 255 bytes que aceptan los sistemas de archivos. Las marcas invisibles que invierten el texto (U+202E y similares) pasaban a las entradas del ZIP y podían disfrazar una extensión. Ahora `{nombre}` se corta en 150 bytes sin partir caracteres, y esas marcas se quitan.
- **Memoria de lo quitado.** Un archivo quitado de la mesa, que solo se puede recuperar con «Deshacer», conservaba su documento abierto en pdf.js con todos sus bytes. Ahora conserva solo el `File` y se vuelve a abrir si regresa.

**Pruebas nuevas:**

- En `robust.spec.ts`:
  - pegar 5 archivos mientras se abren 19 respeta 20 archivos y 200 páginas, con su aviso y el anuncio correcto;
  - tres clics dan una sola descarga;
  - `/Rotate` de 45, -90 y 450 se guarda como 0, 270 y 90;
  - el anuncio en singular.
- `sequences.spec.ts`: cinco secuencias de 60 teclas al azar con semilla fija (mover, girar, seleccionar, quitar, deshacer y rehacer). El PDF guardado tiene exactamente las páginas de la mesa, en su orden y con su giro.
- Unitarias: firma de imagen antes que «%PDF-», nombres con marcas invisibles, largos y con emojis, y el giro propio.

**Sin falla:**

- Un nombre `<img src=x onerror=…>` se muestra como texto, sin diálogos.
- Las cajas de página de tamaño 0, de 14 400 puntos y de 3 × 200 000 puntos se abren y se guardan.
- 60 rangos `1-200` sobre 200 páginas (12 000 páginas en un ZIP de 1,9 MB) tardan 3,7 s.
- 200 páginas como imágenes en «Alta» tardan 15 s, sin tareas largas de más de 75 ms.
- Minifoto acepta las mismas fotos gigantes sin bloquear.

`npm run verify` en verde con las correcciones: 1019 unitarias, 112 de componentes y 422 E2E (44 omitidas: las de un solo tamaño de pantalla), más integración, publicación y promoción.

**Riesgos que quedan, para decidir aparte:**

- **Fotos gigantes en Taller PDF.** Un PNG de 20 000 × 20 000 (1,2 MB comprimido) se decodifica completo antes de reducirse a 16 MP. En la computadora bloquea el hilo principal unos 0,8 s; en un celular puede agotar la memoria. Una foto de celular normal (12 a 50 MP) no tiene ese problema. Hay dos caminos: leer las medidas antes de decodificar y pedir al navegador la imagen ya reducida, o rechazar las fotos de más de un límite con un aviso. El segundo agrega un límite y un texto a la ficha.
- **«Guardar como imágenes» de muchas páginas densas.** El ZIP se arma en memoria: imágenes, una copia de cada una y el ZIP. Con 200 páginas con mucho texto a 300 ppp puede pasar de algunos cientos de MB en un celular.
- **Sin cabeceras de seguridad en el sitio.** El sitio no envía `Content-Security-Policy`, `X-Content-Type-Options`, `Referrer-Policy` ni protección contra inclusión en marcos. No hay una falla explotable hoy: no hay datos ni sesiones que robar, y pdf.js ya tiene los _scripts_ apagados. Pero las alertas de pdf.js recomiendan una CSP como segunda barrera. Agregarla (por ejemplo con un archivo `_headers` de Workers Static Assets) es una decisión técnica de seguridad y despliegue que afecta a todo el sitio.
- **Avisos de `npm audit` de desarrollo** (Vite, Astro, ESLint, Wrangler), previos a TP-01. El de Vite (servidor de desarrollo expuesto en la red) no aplica mientras `dev` y `preview` escuchen solo en `127.0.0.1`, como hoy. Actualizarlos cambia versiones aprobadas.

**Resto del repositorio:**

- No se encontró inyección de HTML con datos de la persona: solo `set:html` con CSS e iconos propios, en build.
- No hay `eval`, `new Function` ni `innerHTML` de escritura.
- Los enlaces externos llevan `noopener` o `noreferrer`, y la URL de Google Calendar se arma con `URL`.
- Los datos guardados de Cuentas claras se validan al leerlos, y su búsqueda exponencial está acotada a 15 personas.
- Los flujos de GitHub tienen permisos de solo lectura salvo donde publican, acciones fijadas por SHA y `persist-credentials: false`, y ningún paso `run:` interpola texto de una PR.

Las correcciones entraron en `staging` con la PR #80 (`0d0f310`), a pedido del propietario («Avisame cuando ya todo esté en staging para probar yo»). El flujo de staging quedó en verde (Actions 50085182237). La comprobación en vivo, antes y después del despliegue, mostró el anuncio con 4 páginas en vez de 8 y una sola descarga con tres clics en vez de tres.

### Arrastre con mouse en staging (2026-12-17)

Al probar en staging, el propietario vio que al arrastrar páginas con el mouse «se desaparecen páginas, hay parpadeos».

**Causa.** Cada movimiento del puntero vuelve a dibujar la mesa, y el movimiento FLIP de las demás páginas medía su posición con `getBoundingClientRect`. Ese valor incluye el movimiento que todavía estaba en curso, así que cada nuevo movimiento empezaba desde un lugar equivocado y en sentido contrario. La desviación crecía en cada movimiento del puntero: a los 20 movimientos, las páginas estaban a decenas de miles de píxeles de la mesa. Las pruebas no lo veían porque corren con movimiento reducido, y la de movimiento usaba el teclado (un solo cambio, sin repeticiones).

**Corrección.** El lugar de cada página se mide con su posición en el diseño (`offsetLeft` y `offsetTop`), que no cambia con la animación ni con el desplazamiento de la página. Una página que todavía se está moviendo continúa desde donde se ve, y su movimiento anterior se cancela. El destino del arrastre ya se medía así desde I2.

**Prueba nueva** en `table.spec.ts`: un arrastre lento con mouse y movimiento activo, de ida y vuelta, con temblor. Ninguna página sale de la mesa, cada página tiene a lo sumo un movimiento a la vez, el orden final es el esperado y el movimiento termina. Falla con el código anterior (33 554 428 px fuera de la mesa) y pasa con la corrección. Comprobación aparte con 36 páginas, desplazamiento automático en el borde y seis arrastres al azar: ninguna página fuera de la mesa y el orden siempre correcto. Las E2E de Taller PDF, `astro check`, ESLint y Prettier quedan en verde.

### Ajustes de la revisión del propietario en staging (2026-12-17)

El propietario revisó la mesa y el visor en staging con sus propios archivos y pidió estos ajustes:

- **Aviso «Quitaste 1 página · Deshacer».** Ocupaba todo el ancho encima de la barra, con colores invertidos, y empujaba la mesa. Ahora es una nota pequeña y centrada que flota sobre la mesa, justo encima de la barra, sin mover nada. Mantiene el texto, los 6 s y «Deshacer» con 48 px de alto.
- **Cerrar el visor tocando fuera.** Antes solo cerraba con `Esc` o con la ✕. Ahora también cierra un clic o toque sobre el fondo. Un arrastre que empieza dentro de la página y termina fuera no lo cierra.
- **Visor en celular corrido hacia un lado.** Un nombre de archivo largo ensanchaba la columna de la cuadrícula del diálogo hasta 749 px en una pantalla de 412 px, y el visor quedaba desplazado. Ahora la columna no pasa del ancho del diálogo y el nombre se corta con «…».
- **Botones del visor más discretos.** «Girar», «Seleccionar página n» y «Quitar», junto con las flechas, quedan en una sola fila de botones sin borde ni fondo, con un ícono y una palabra en letra más chica. En el celular queda solo el ícono, con el nombre accesible intacto. Siguen midiendo 48 × 48 px.

**Prueba nueva** en `table.spec.ts`, en computadora y en celular: la nota no cambia el alto de la barra; el visor cabe en la pantalla sin desplazamiento lateral con un nombre largo; un arrastre hacia afuera no lo cierra y un clic afuera sí. Las E2E de Taller PDF, axe incluido, junto con `astro check`, ESLint y Prettier, quedan en verde.

### Cambio de nombre a MimoPDF (2026-12-17)

El propietario pidió llamar la herramienta «LovePDF», o «PDFLove», por su parecido con iLovePDF. El agente lo desaconsejó por el riesgo de confusión con una marca comercial y propuso MimoPDF; el propietario responde «Usar MimoPDF». Se enmienda la ficha (nombre, D-T1 y textos con el nombre).

En el código cambian:

- el título del catálogo y de la página en ES y EN;
- «Compartir MimoPDF» / "Share MimoPDF";
- el aviso sin JavaScript;
- las entradas de Privacidad y Créditos;
- el título del ícono.

El slug `taller-pdf`, la dirección, las carpetas, las clases `tp-` y los identificadores no cambian, para no tocar la publicación selectiva ni las pruebas que dependen del slug. Este plan sigue usando «Taller PDF» en el historial anterior a esta fecha.

### Segunda ronda de pruebas adversariales (2026-12-21)

El propietario pide seguir con las pruebas adversariales recomendadas («Vamos con lo que me recomiendas»). Esta ronda no repite la del 2026-12-17: ataca el deshacer, el foco, el visor, la concurrencia con «Empezar de nuevo», los rangos y los avisos, con PDF sintéticos generados en la propia prueba. Cada falla se reprodujo en un build local de `staging` (`f10def2`) y en `staging` desplegado, con el mismo resultado y sin errores en la consola.

| #   | Falla                                                                                   | Reproducción                                                                                                                                                                                                             | Gravedad |
| --- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- |
| 1   | El «Deshacer» del aviso deshace otra cosa.                                              | Quitar la página 1 y girar otra antes de 6 s: el aviso «Quitaste 1 página · Deshacer» sigue, y al tocarlo se deshace el giro (0 páginas giradas) mientras la página 1 sigue quitada (2 de 3). Igual con agregar o mover. | Alta     |
| 2   | Quitar la última página, o todas las seleccionadas, no se puede deshacer en el celular. | La mesa queda vacía sin aviso y sin ningún botón «Deshacer» (0).                                                                                                                                                         | Alta     |
| 3   | Después de deshacer, la mesa sale del orden de Tab.                                     | Deshacer la carga de un archivo con el foco en una de sus páginas: ninguna página tiene `tabindex="0"` (0 de 2) y Tab salta a «Descargar PDF».                                                                           | Media    |
| 4   | El visor reaparece solo.                                                                | Con el visor abierto, Ctrl+Z quita su página: el visor se cierra y el foco cae al inicio de la página. Ctrl+Shift+Z lo vuelve a abrir (1).                                                                               | Baja     |
| 5   | El aviso se va con el foco en «Deshacer».                                               | Se llega con 4 Tab; a los 5,8 s desaparece y el foco cae al inicio de la página (WCAG 2.2.1).                                                                                                                            | Media    |
| 6   | El foco cae al inicio de la página en 7 casos.                                          | Al cerrar «Listo» tras descargar o separar, con «Cancelar» y «Vaciar la mesa», y en el menú de la página con `Esc`, «Girar» y «Mover después».                                                                           | Media    |
| 7   | «Empezar de nuevo» funciona mientras se guarda.                                         | Vaciar la mesa mientras se escribe un PDF de 200 páginas: igual se descarga (1) y aparece «Listo: 200 páginas» sobre la mesa vacía.                                                                                      | Media    |
| 8   | Los rangos rechazan otros guiones.                                                      | «1−3» (signo menos) y «1‑3» (guion que no se corta) dan «No entendemos».                                                                                                                                                 | Baja     |
| 9   | Avisos repetidos.                                                                       | Dos archivos dañados con el mismo nombre muestran dos líneas idénticas.                                                                                                                                                  | Baja     |

**Sin falla:** doble clic en «Probar con un ejemplo» (4 páginas); a 320 px, en ES y EN, sin desplazamiento lateral con la selección, el aviso, el diálogo de guardar con error o «Listo» con un nombre largo; Ctrl+Z dentro de un campo deshace el texto y no la mesa; deshacer mientras se guarda descarga la mesa como estaba al presionar. **Observación sin propuesta:** a 360 × 640 la barra de selección ocupa el 43 % de la pantalla, por la regla de barra fija ya aprobada.

El propietario responde «Corregir las nueve» a la lista con sus propuestas. Se enmienda la ficha (Quitar, Empezar de nuevo, Por rangos y el foco). Las correcciones entran en este plan, en I6, porque TP-01 sigue `En curso`.

**Correcciones** (`be3dcd3`):

- Cualquier cambio en la mesa cierra «Quitaste…», y quitar abre uno nuevo con las páginas que se llevó. Su «Deshacer» pone el foco en la primera página que vuelve.
- Con la mesa vacía, el aviso queda solo, fijo abajo y a la vista (comprobado a 320 × 568 y en Pixel 7).
- La cuenta de 6 s se pausa mientras el foco del teclado está en «Deshacer» o el mouse sobre el aviso, como en Cuentas claras v06.
- La parada de Tab de la mesa pasa a la primera página cuando un deshacer o rehacer se lleva la página activa. El visor de una página que desaparece se cierra para siempre.
- Cuando un cambio se lleva el control con el foco, el foco vuelve al botón que empezó la acción («Descargar PDF», «Guardar solo estas», «Más formas de guardar», «Empezar de nuevo»), al botón del menú de la página, a la página activa o, con la mesa vacía, a «Elegir archivos».
- «Empezar de nuevo» y «Vaciar la mesa» quedan desactivados mientras se abren archivos o se guarda.
- Los rangos aceptan el signo menos (U+2212) y los guiones U+2010 y U+2011.
- Los avisos repetidos se muestran una sola vez.

**Pruebas nuevas** (`0469428`), que fallan con el código anterior y pasan con la corrección:

- `recover.spec.ts`:
  - otro cambio cierra el aviso: con el código anterior seguía visible (1 en vez de 0);
  - quitar la última página, o las cuatro seleccionadas, ofrece «Deshacer», en computadora y en celular: antes no había aviso (0);
  - después de deshacer, una página tiene la parada de Tab (antes 0) y el foco; el visor no vuelve a abrirse con rehacer;
  - el aviso sigue visible a los 10 s con el foco en «Deshacer» o el mouse encima (antes se iba a los 6 s), se va 6 s después de salir, y «Deshacer» deja el foco en la página que vuelve;
  - el foco vuelve a su origen en los siete casos: antes quedaba en el inicio de la página (`BODY`);
  - «Empezar de nuevo» y «Vaciar la mesa» desactivados mientras se escribe un PDF de 200 páginas (antes, activos);
  - un aviso repetido se ve una vez (antes, 2).
- `outputs.test.ts`: `1−3`, `1‑3` y `1‐3` se leen como `1-3` (antes, error de sintaxis).

Las ocho E2E nuevas pasan 8 veces seguidas (64 de 64). Las E2E de MimoPDF (48 pasan, 26 omitidas por tamaño de pantalla), las unitarias de la miniapp, `astro check`, ESLint y Prettier quedan en verde.

`npm run verify` en verde sobre `be3dcd3`: 1032 unitarias, 115 de componentes y 468 E2E (60 omitidas: las de un solo tamaño de pantalla), más integración, publicación y promoción. Las correcciones llegan a `staging` cuando el propietario pida la PR.

### Foco aplazado que se lo quitaba a otro control (2026-12-26)

**Qué pasó.** En el flujo «Staging» del 2026-12-24 (Actions 51647216792, intento 1, sobre `b05d9f5`) falló la prueba «the focus goes back to where each action started, never to the top of the page» de `recover.spec.ts`: `locator.focus: Test timeout`, esperando «Quitar» en `.tp-menu`. El mismo código había pasado la CI de la PR #96, y el intento 2 quedó en verde. El propietario pide corregir la causa.

**Causa, en la miniapp y no en la prueba.** Tras «Mover después», el foco vuelve a la página al terminar el cambio, y `focusPage` lo ponía otra vez en el fotograma siguiente. Si antes de ese fotograma la persona pasaba a otro control, la página se lo quitaba: `Enter` sobre «Más» abría el visor en lugar del menú. Se reproduce 3 de 3 veces retrasando `requestAnimationFrame` 60 ms (un `dialog[open]` y ningún `.tp-menu`). El mismo aplazamiento lo usan las flechas, `Inicio`, `Fin` y el cierre del visor.

**Corrección** (`a1dc92b`), solo en `focusPage` (`App.tsx`):

- El foco aplazado no se mueve si, mientras tanto, pasó a otro control.
- Solo cuenta la última página pedida. Sin esto, con dos flechas en un mismo fotograma, la primera parecía una elección de la persona y el foco se quedaba una página antes.
- La página que ya tiene el foco lo recibe otra vez, como antes, para quedar a la vista después de moverla con `Alt` + flechas.

La ficha no cambia: ya pide que el foco vaya a la página que sigue o al control de origen.

**Pruebas nuevas** en `recover.spec.ts`, que retienen los fotogramas y los sueltan a mano, sin esperas ni reintentos:

- el control elegido conserva el foco tras «Mover después», una flecha y el cierre del visor, y `Enter` sobre «Más» abre el menú: con el código anterior falla 3 de 3 veces;
- con fotogramas tardíos, dos flechas seguidas, `Inicio`, `Fin`, `Alt` + flecha y el cierre del visor dejan el foco en su página: pasa también con el código anterior, y falla si se quita la cancelación de la petición previa.

La reproducción pasa 10 de 10 veces, y las cinco pruebas de foco de `recover.spec.ts`, 50 de 50.

`npm run verify` en verde sobre `a1dc92b`, con `ASTRO_TELEMETRY_DISABLED=1` como en CI: 1074 unitarias, 128 de componentes y 495 E2E (63 omitidas: las de un solo tamaño de pantalla), más integración, publicación y promoción. Sin esa variable, en el contenedor de la sesión la prueba de promoción falla porque Astro intenta enviar telemetría; ocurre igual en `b05d9f5`, sin este cambio.

**Rama.** Por asignación de la sesión, esta corrección está en `claude/laughing-noether-emwvvw`, creada desde `staging` en `b05d9f5`, y no en la rama estable del plan, que tiene dos commits documentales sin integrar (`3029b9c` y `9256584`). El propietario pide no fusionar nada en `staging` hasta que termine la primera publicación, prevista entonces para el 2026-12-28. La publicación se cierra el 2026-12-29, y el 2026-12-30 el propietario pide abrir la PR («Abrir PR de MimoPDF»). La rama incorpora antes `staging` en `d15f6f3`.

### Trazabilidad

| Criterio     | Evidencia                                                                                                                   | Estado                                                                            |
| ------------ | --------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| TP-01, TP-02 | `outputs.spec.ts` y `domain.test.ts`: orden, texto marcador, giro y deshacer leídos de la salida (I3)                       | Cumple                                                                            |
| TP-03        | `outputs.spec.ts` y `outputs.test.ts`: tres modos, error de rango, ZIP con CRC y lector independiente (I3)                  | Falta abrir el ZIP en Windows, macOS y Android: el propietario, en staging        |
| TP-04        | `outputs.spec.ts`: «Guardar solo estas» respeta selección y orden (I3)                                                      | Cumple                                                                            |
| TP-05        | `photos.spec.ts` y `photo.test.ts`: hojas, giro de cámara, JPG sin recomprimir, sin Exif, XMP ni IPTC (I4)                  | Cumple                                                                            |
| TP-06        | `outputs.spec.ts`: JPG de 1275 × 1650 y 2550 × 3300 px, una página sin ZIP (I3)                                             | Cumple                                                                            |
| TP-07        | `table.spec.ts`: protegidos, dañado, tipo no admitido, HEIC y límites, en ES y EN (I5)                                      | Cumple                                                                            |
| TP-08        | `table.spec.ts` y `outputs.spec.ts`: red, almacenamiento, URL, título, `blob:`, sin conexión y datos de documento (I3 e I5) | Cumple, con el límite de A3 sin conexión                                          |
| TP-09        | Configuración (I1) y este informe: `robust.spec.ts` y `limits.test.ts`                                                      | Cumple                                                                            |
| TP-10        | `table.spec.ts`: teclado, tacto, reflujo, 48 px, movimiento y axe (I5); `recover.spec.ts`: deshacer y foco (2026-12-21)     | Cumple                                                                            |
| TP-11        | Medición con CPU 4× (I5)                                                                                                    | Falta el celular de gama media, o el límite declarado: el propietario, en staging |
| TP-12        | Este informe y las pruebas del registro, el selector y los textos de licencia                                               | Cumple                                                                            |
| TP-13        | Archivos del propietario                                                                                                    | Pendiente: el propietario, en staging (Q7)                                        |

## Riesgos y recuperación

- **Que pdf.js o pdf-lib no cumplan lo previsto, o que algo se complique o falle.** Se detiene el trabajo afectado, se registra la evidencia y se proponen alternativas al propietario (otra librería, quitar una, otro mecanismo de publicación, otra forma de procesar). Nada de eso se implementa sin su aprobación, que se registra antes en la ficha o en ADR-MMA-031.
- **Memoria en celulares con PDF grandes.** Límites D-T5 medidos en I1, miniaturas diferidas y canceladas, y _worker_ con tiempo máximo.
- **PDF malformados o maliciosos.** Visor sin scripts ni evaluación de código, procesamiento en _workers_ con tiempo máximo y conjunto de pruebas de malformados.
- **`pdf-lib` sin mantenimiento activo.** Mitigación de A2; revisión de avisos en cada iteración (A10).
- **Peso.** Solo en esta miniapp, medido en I1 e I6.
- **Rollback.** La miniapp es un módulo aislado: retirarla es quitar su entrada del registro y sus dependencias, o revertir el merge. No toca datos persistentes, y producción no cambia en este plan.

## Punto de parada

1. **Tras I1:** consulta al propietario de Q1 a Q4, con el informe de mediciones.
2. **Tras I2:** aprobación visual de la mesa (Q5) y alta en staging (Q6).
3. **En cualquier iteración:** ante una complicación o falla, o una decisión que no cubran la ficha y ADR-MMA-031, se detiene el trabajo afectado y se proponen alternativas, según la precisión del propietario. El trabajo independiente ya autorizado puede continuar.
4. **Tras I6:** la PR con la evidencia. El propietario decide el merge, revisa staging y acepta el resultado. Por la enmienda del 2026-12-17, la PR se abre antes de cerrar I6 y las comprobaciones con dispositivos y archivos reales se hacen en staging.

## Progreso

| Iteración                                                     | Inicio     | Fin        | Evidencia y commit                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Siguiente condición                                                                         |
| ------------------------------------------------------------- | ---------- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| I1 · Prototipo técnico y mediciones                           | 2026-12-16 | 2026-12-16 | Ver «Informe de I1». Dependencias exactas, prototipo `draft` (dominio de la mesa y de la hoja, visor con `BundledDataFactory`, _worker_ de escritura con tiempo máximo, ejemplo D-T9) y 9 pruebas unitarias. Q1 resuelta; mediciones y pesos registrados.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Respondidas el 2026-12-16 con «Acepto las cuatro».                                          |
| I2 · La mesa                                                  | 2026-12-16 | 2026-12-16 | `9311841`, `40e90e6`. Mesa completa como `draft`, sin registrar. **Agregar:** mesa vacía con «Elegir archivos», «Tomar foto» solo con puntero táctil, «Probar con un ejemplo», soltar en toda la herramienta y pegar. El tipo se detecta por los primeros bytes; WebP y HEIC se pasan a JPG en el navegador y, si el navegador no abre HEIC, se usa el texto de Minifoto. Avisos de protegido, dañado y no admitido. Límites D-T5 (20 archivos, 50 MB, 200 páginas): se agrega lo que cabe y se avisa, sin tocar la mesa. **Mesa:** 2 columnas a 320 px, 3 a 393 px y 7 a 1440 px. Hoja cuadrada con el papel en su proporción y giro, número y etiqueta con color por archivo (6 colores). Las miniaturas se dibujan solo al acercarse a la vista, en cola (la más reciente primero) y en trozos de 15 ms que se pausan durante el arrastre. Se guardan como JPG pequeños y el lienzo se libera. **Operaciones:** arrastre con mouse (4 px) y con toque largo (300 ms; un deslizamiento rápido desplaza la página), con hueco, fantasma, desplazamiento automático en los bordes y movimiento FLIP de 160 ms. Teclado: flechas, Inicio/Fin, Espacio, Alt + flechas, R y Supr. Menú «Más» con Girar, Quitar, Mover antes/después y Ver en grande. Selección con barra (Girar, Quitar, Guardar solo estas, Cancelar). Girar todas; deshacer y rehacer (50 pasos, Ctrl/Cmd+Z y Shift); aviso «Quitaste n páginas» con «Deshacer» durante 6 s; Empezar de nuevo con confirmación; visor `<dialog>` con flechas y las mismas acciones; anuncios en vivo; aviso nativo al salir. **Descarga:** «Descargar PDF · n páginas» con `{nombre}-editado.pdf` (un origen) o `unido.pdf`. Los archivos pasan al _worker_ como `File`, sin copiar los bytes, y el _worker_ de pdf.js se comparte. Reparto de 40 ms por tarjeta (máximo 600 ms) y movimiento reducido. **Pruebas:** 11 unitarias nuevas (historial, límites, tipos y nombres); 20 en Taller PDF. **Comprobado con Playwright** (servidor de desarrollo, con registro temporal revertido): orden y giro por teclado, deshacer/rehacer, arrastre con mouse y con toque (CDP) al lugar indicado, deslizamiento sin arrastre, quitar y «Deshacer», selección y «Guardar solo estas», visor y retorno del foco a la página vista, descarga `unido.pdf`; consola sin errores; sin desbordamiento a 320 px. **Arrastre con 33 páginas a CPU 4×:** tareas largas de 50–87 ms (en I1, el dibujo llegaba a 1,17 s). Corregido al revisar: destino del arrastre estable (se mide el diseño, no la animación), reparto que se repetía al mover tarjetas, visor centrado y ajustado al alto. `npm run verify` en verde: `astro check`, lint y formato sin errores; 974 unitarias, 112 de componentes y 385 E2E (25 omitidas, como en la base), más integración, publicación y promoción. **Pendiente para I5:** pruebas de componentes y E2E de la mesa, porque exigen registrar la miniapp (Q6).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Aprobación visual (Q5) y alta en staging (Q6) concedidas el 2026-12-16 («Apruebo Q5 y Q6»). |
| I3 · Salidas                                                  | 2026-12-16 | 2026-12-16 | `068e9aa`. **Registro:** Taller PDF queda `published` con `publishedAt` 2026-12-16 (Q6); en I6 se ajusta a la fecha real del merge. Se actualizan las pruebas que fijan el registro real (`miniapp-registry`, `publication-selector`), y la de español neutro incluye el diccionario y los metadatos. **Salidas:** «Más formas de guardar» abre un diálogo con «Separar» (cada página, cada N de 1 a 100 y por rangos `1-3, 5, 8-`, con error junto al campo y el número de PDF que se crean) y «Guardar como imágenes» (Normal 150 ppp o Alta 300 ppp, de la selección o de toda la mesa). Las imágenes se dibujan desde el PDF ya escrito, para conservar el giro y las hojas de fotos, en JPG 0,90 sobre blanco y con un máximo de 16 MP (si una página se reduce, se avisa). Varios archivos van en un ZIP propio (STORE, CRC-32, nombres UTF-8). Una sola parte o imagen se entrega sin ZIP. Nombres por idioma según la ficha; `{nombre}` es el del primer archivo de la mesa. Tras guardar aparece «Listo: n páginas · peso», con «Compartir» solo si `navigator.canShare({ files })`, «Seguir editando» y «Compartir Taller PDF / MiMiniApp» (solo el enlace, como en Minifoto). El _worker_ escribe varias partes en un solo trabajo y abre cada origen una vez. Las páginas copiadas pierden `/Metadata` y `/PieceInfo` de página. Las direcciones `blob:` de descarga se liberan a 1 s. Un archivo que ningún paso de deshacer puede recuperar se libera (documento, miniaturas y direcciones). Colores de origen ajustados a la ficha: violeta, lima, coral y sus variantes. **Pruebas:** 11 unitarias nuevas (rangos, cada N, nombres, CRC-32 con valores de catálogo, ZIP leído por un lector independiente). 6 E2E que leen los archivos: orden, texto marcador, giro y datos de documento (TP-01, TP-02 y parte de TP-08); el resultado del ejemplo; selección (TP-04); los tres modos de «Separar» y el error de rango (TP-03); JPG de 1275 × 1650 y 2550 × 3300 px (TP-06); nombres en inglés. El ZIP pasa también `zipfile.testzip` de Python y `unzip -t`. **Integración adelantada por el registro:** icono (Q8), su propietario en `public-assets.json` y su animación en `src/styles/catalogue.css`, siguiendo el patrón de ADR-MMA-025. La prueba del catálogo incluye la clase `.icon-deal`. El título de la página de cada miniapp corta palabras largas (`overflow-wrap: anywhere`) porque «PDF Workshop» desbordaba a 320 px con el texto al 200 %. Los botones de Taller PDF ya pueden partir su texto en varias líneas. `npm run verify` en verde: 987 unitarias, 112 de componentes y 391 E2E (31 omitidas: las 25 de la base y las 6 de salidas en celular), más integración, publicación y promoción. **Pendiente:** abrir el ZIP en Windows, macOS y Android (TP-03) se comprueba con el propietario en I6; las E2E de errores (TP-07) se suman en I5 con PDF protegidos generados en la propia prueba, sin herramientas nuevas (Q9).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | I4.                                                                                         |
| I4 · Fotos                                                    | 2026-12-16 | 2026-12-16 | `2bd0ce7`. **Fotos a páginas:** cada foto se lee con su orientación de cámara (`imageOrientation: 'from-image'`). Un JPG derecho de hasta 16 MP entra en el PDF sin recomprimir: se le quitan los bloques APP1 (Exif y XMP), APP13 (IPTC) y COM, y el resto de los bytes queda idéntico. Un PNG con transparencia de hasta 16 MP entra tal cual. Las demás (JPG con giro de cámara, WebP, PNG sin transparencia y fotos de más de 16 MP, que se reducen y se avisa) se codifican una sola vez: JPG 0,92 sobre blanco, o PNG si tienen transparencia (canal alfa o bloque `tRNS` en PNG; VP8X o VP8L con alfa en WebP). **Hoja para fotos (D-T4):** grupo «Hoja para fotos» visible solo cuando hay fotos en la mesa, con «Carta» (por defecto), «A4» y «Como la foto» (Q10), y la casilla «Sin margen» (sin marcar: margen de 1 cm). Se recuerda mientras la página siga abierta. La miniatura de cada foto ya muestra la hoja elegida, su orientación y su margen. HEIC con el mensaje de Minifoto y «Tomar foto» ya estaban desde I2. **Pruebas:** 8 unitarias nuevas (orientación Exif, quitar bloques sin tocar lo demás, transparencia de PNG y WebP, reducción a 16 MP y colocación en A4). 1 E2E (TP-05) con fotos generadas por el navegador y bloques Exif con orientación y GPS, XMP, IPTC y comentario insertados en la prueba, sin herramientas nuevas: lee el PDF con pdf-lib y comprueba las medidas de Carta y A4 vertical y horizontal, «Como la foto» sin margen (400 × 300 px da 792 × 594 pt), la foto con orientación 6 de pie (300 × 400), el JPG derecho idéntico byte a byte a la imagen original sin sus bloques, el PNG con máscara de transparencia, el WebP como JPG y ningún rastro de Exif, XMP, IPTC, GPS ni del comentario en las imágenes. Revisión visual del grupo en computadora y celular. `npm run verify` en verde: 995 unitarias, 112 de componentes y 392 E2E (32 omitidas: las 31 anteriores y la de fotos en celular), más integración, publicación y promoción.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | I5.                                                                                         |
| I5 · Español, inglés, accesibilidad, movimiento e integración | 2026-12-16 | 2026-12-17 | `6b8df90`, `6147140`, `9028351`, `f3f0d15`, `f8fc69f`, `1a8654b`. **Integración:** entrada de Taller PDF en Privacidad con el texto de la ficha; sección «Taller PDF» en Créditos con cada librería y recurso, su licencia y el enlace a su texto completo en `/licenses/` (Q11 y Q12, ADR-MMA-031 enmendada en A3 y A9); prueba que compara esos textos con los de `node_modules`. **Hallazgos corregidos:** el _worker_ de pdf.js y el escritor (pdf-lib) se descargaban recién al primer archivo, así que sin conexión la mesa no abría nada; ahora empiezan a descargarse al cargar la página, como pide A6. Las casillas y botones redondos de las páginas medían 44 px: ahora 48 px, como las demás áreas táctiles. El modo «Cada N páginas» tenía un radio de 20 px sin etiqueta que lo envolviera. Los botones cambiaban de color con transición: ahora solo `transform` y `opacity`, como pide la ficha. El menú de una página quedaba debajo de la barra inferior y, en la primera columna del celular, salía de la pantalla. La barra inferior pasaba del borde a 320 px con el texto al 200 % y, con letra grande, tapaba casi toda la mesa: ahora parte palabras largas solo si no caben y queda fija abajo solo cuando la pantalla tiene al menos 36 em de alto. El visor en celular: cerrar en la misma línea del título y flechas a los lados. Las páginas enfocadas con teclado quedaban hasta 81 px (computadora) y 137 px (celular) detrás de la barra fija: ahora la altura de la barra se usa como margen de desplazamiento. Los diálogos contienen su propio desplazamiento. **Pruebas nuevas (`table.spec.ts`, 14 casos):** recorrido con teclado en ES y EN (flechas, `Alt` + flechas, `Espacio`, `R`, `Supr`, `Inicio`/`Fin`, `Ctrl+Z`/`Ctrl+Shift+Z`, aviso «Deshacer», menú de la página, visor con flechas y `Esc` que devuelve el foco, «Seleccionar todas», «Girar todas» y «Empezar de nuevo»), cada acción con su anuncio; arrastre táctil manteniendo 300 ms y deslizamiento que solo desplaza (CDP); errores TP-07 en ES y EN con PDF protegidos generados en la propia prueba (RC4 de 40 bits, con y sin contraseña de apertura, sin herramientas nuevas, Q9), dañado, tipo no admitido, HEIC, un archivo bueno junto a uno malo y los tres límites; privacidad TP-08 (ninguna petición fuera del sitio, almacenamiento, cookies, URL y título sin cambios, todas las direcciones `blob:` liberadas, consola sin nombres de archivo) con el navegador desconectado tras cargar; axe WCAG 2.2 AA en ES/EN, claro y oscuro, con movimiento reducido, en mesa vacía, mesa, menú, selección, «Más formas de guardar», error de rango, «Listo» y visor; reflujo sin desplazamiento horizontal a 320, 393 y 1440 px y a 393 px con texto al 200 %, con 2, 3 y de 6 a 8 miniaturas por fila; 48 × 48 px en todos los controles del celular; movimiento solo con `transform` y `opacity`, que termina, y nada se mueve con movimiento reducido; la barra inferior nunca tapa la página enfocada. **Rendimiento con CPU 4× (TP-11, build local, 1440 px, tres corridas):** primera miniatura de un PDF de 20 páginas en 606–685 ms (presupuesto 1 s); las 20 en 1,72–1,81 s (3 s); unir 3 PDF con 30 páginas en 254–320 ms (2 s); arrastrar una página 13 lugares con 20 páginas en la mesa, sin tareas largas de 50 ms o más (200 ms). La medición en un celular de gama media queda para I6 con el propietario o como límite declarado. **Textos:** comparados con la tabla «Textos de referencia» de la ficha; las únicas diferencias son las previstas (marcadores con nombre, plural, comillas “ ” según la norma de idioma y «Sin margen»). **Revisión de diseño (un solo contexto; no independiente):** Impeccable 4.9.2 con el perfil local (motor 0.1.25 verificado) y Web Design Guidelines del repositorio, sobre el resultado real a 320, 393 y 1440 px en claro y oscuro. El detector marca dos avisos que no se corrigen: la franja de color de la etiqueta de cada archivo es la marca de origen que pide la ficha (Q5), y la imagen del visor recibe su dirección desde el código. **Límites:** sin conexión, un PDF que no incrusta sus fuentes se ve en la vista previa con la fuente del sistema, porque las fuentes estándar (A3) no se descargan por adelantado; la salida no cambia. Por eso la prueba sin conexión usa PDF sin texto. `npm run verify` en verde sobre `1a8654b`: 1011 unitarias, 112 de componentes y 415 E2E (37 omitidas: las de un solo tamaño de pantalla), más integración, publicación y promoción. | I6.                                                                                         |
| I6 · Seguridad, archivos reales, regresión y análisis final   | 2026-12-17 | Abierta    | `9193cdc`, `055d635`, `06be157`, `c3ae2db`; PR #79 integrada en `staging` (`1b5cfe1`) y desplegada (Actions 50053340893). Ver «Informe de I6»: TP-09 corregido dentro de A5, integración y publicación selectiva, peso, avisos y trazabilidad. `npm run verify` en verde sobre `9193cdc`. TP-13, el ZIP en tres sistemas y la medición en celular en staging, con el propietario.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |

## Historial de estado

| Fecha      | Estado                    | Actor                     | Evidencia o motivo                                                                                                                                                                                                                                     |
| ---------- | ------------------------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 2026-12-16 | `Borrador`                | Claude Code               | Creación del plan tras la aprobación de la ficha v01, ADR-MMA-031 y D-T1 a D-T9 («Apruebo lo que propusiste pero si en el camino algo se complica o falla podemos plantear otros caminos»). Pendiente de la aprobación y autorización del propietario. |
| 2026-12-16 | `Borrador` → `Autorizado` | Propietario               | «Apruebo y autorizo TP-01»: aprueba el plan y autoriza su ejecución.                                                                                                                                                                                   |
| 2026-12-16 | `En curso`                | Claude Code               | Empieza I1 en `feature/tp01-taller-pdf`, creada desde `docs/tp01-taller-pdf` (`ffec3c1`).                                                                                                                                                              |
| 2026-12-16 | `En curso`                | Claude Code               | I1 completada: A2 resuelta (pdf-lib se mantiene) y A8 viable con una complicación. Se detiene para consultar Q2, Q3, Q4 y Q10.                                                                                                                         |
| 2026-12-16 | `En curso`                | Propietario / Claude Code | «Acepto las cuatro»: acepta las recomendaciones de Q2, Q3, Q4 y Q10; se enmiendan la ficha y ADR-MMA-031. Cierra I1 y empieza I2.                                                                                                                      |
| 2026-12-16 | `En curso`                | Claude Code               | I2 lista para revisión: se detiene para la aprobación visual de la mesa (Q5) y el alta en staging (Q6).                                                                                                                                                |
| 2026-12-16 | `En curso`                | Propietario / Claude Code | «Apruebo Q5 y Q6». Cierra I2 y empieza I3.                                                                                                                                                                                                             |
| 2026-12-16 | `En curso`                | Claude Code               | I3 completada; empieza I4.                                                                                                                                                                                                                             |
| 2026-12-16 | `En curso`                | Claude Code               | I4 completada; empieza I5.                                                                                                                                                                                                                             |
| 2026-12-16 | `En curso`                | Claude Code               | I5: entrada de Privacidad agregada; se consulta Q11 (avisos de licencia y Créditos). El resto de I5 sigue.                                                                                                                                             |
| 2026-12-17 | `En curso`                | Propietario / Claude Code | «Apruebo Q11»: textos de licencia en `/licenses/` y sección de Taller PDF en Créditos. Se consulta Q12 (licencia de las fuentes Liberation).                                                                                                           |
| 2026-12-17 | `En curso`                | Propietario / Claude Code | «Apruebo Q12»: fuentes Liberation en Créditos con su licencia real. El resto de I5 sigue.                                                                                                                                                              |
| 2026-12-17 | `En curso`                | Claude Code               | I5 completada; empieza I6.                                                                                                                                                                                                                             |
| 2026-12-17 | `En curso`                | Propietario / Claude Code | Q7: «Los envío». I6 avanza con TP-09 y la regresión mientras llegan los archivos.                                                                                                                                                                      |
| 2026-12-17 | `En curso`                | Claude Code               | I6: TP-09 encontró que una página imposible de dibujar dejaba ocupado el visor; se corrige dentro de A5 (`9193cdc`). Integración, peso y avisos registrados en «Informe de I6». Sigue a la espera de los archivos de TP-13.                            |
| 2026-12-17 | `En curso`                | Propietario / Claude Code | «Apruebo abrir la PR»: la PR a `staging` se abre antes de cerrar I6; TP-13, el ZIP en tres sistemas y la medición en celular se hacen en staging tras el merge. `publishedAt` pasa a 2026-12-17.                                                       |
| 2026-12-17 | `En curso`                | Propietario / Claude Code | «Haz la fusión con staging»: PR #79 integrada con merge commit (`1b5cfe1`) y desplegada en staging con el flujo en verde. Reservas de ADR-MMA-031 y TP-01 efectivas. El plan sigue `En curso` hasta registrar TP-13, el ZIP y la medición en celular.  |
| 2026-12-17 | `En curso`                | Propietario / Claude Code | Pruebas adversariales a pedido del propietario: siete fallas de Taller PDF corregidas, con pruebas nuevas. Quedan riesgos que se proponen aparte (fotos gigantes, imágenes masivas y cabeceras de seguridad del sitio).                                |
| 2026-12-17 | `En curso`                | Propietario / Claude Code | PR #80 integrada en `staging` (`0d0f310`) y desplegada. El propietario encuentra que el arrastre con mouse hace desaparecer y parpadear páginas; se corrige el movimiento FLIP con una prueba nueva.                                                   |
| 2026-12-17 | `En curso`                | Propietario / Claude Code | Ajustes pedidos por el propietario: aviso de deshacer pequeño y flotante, el visor cierra al tocar fuera, cabe en el celular con nombres largos y tiene botones más discretos.                                                                         |
| 2026-12-17 | `En curso`                | Propietario / Claude Code | «Usar MimoPDF»: la miniapp pasa a llamarse MimoPDF en ES y EN; el slug no cambia. Se enmienda la ficha.                                                                                                                                                |
| 2026-12-21 | `En curso`                | Propietario / Claude Code | Segunda ronda de pruebas adversariales («Vamos con lo que me recomiendas»): nueve fallas confirmadas en local y en `staging`. «Corregir las nueve»: se enmienda la ficha y se corrigen en I6.                                                          |
| 2026-12-26 | `En curso`                | Propietario / Claude Code | A pedido del propietario, se corrige en `focusPage` la causa de la E2E de foco que falló en el flujo «Staging» del 2026-12-24, con dos pruebas nuevas. Sin PR; no se fusiona en `staging` hasta que el propietario confirme el fin de la publicación del 2026-12-28. |
| 2026-12-30 | `En curso` | Propietario / Claude Code | «Abrir PR de MimoPDF», terminada la publicación del 2026-12-29: se abre la PR de la corrección del foco hacia `staging`. |
