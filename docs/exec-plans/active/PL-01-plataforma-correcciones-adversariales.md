# PL-01 · Plataforma: correcciones de las pruebas adversariales

## Control

* **Estado:** `En curso`.
* **ID del plan:** PL-01. El 2026-12-23 estaba libre en `staging` y en todas las ramas remotas.
* **Rama de trabajo estable:** `claude/pl-01-correcciones-plataforma`, creada el 2026-12-23 desde `staging` en `0cb5d43` (merge de la PR #93). El propietario la autoriza con el plan; no se usa para otro plan.
* **Iteración actual:** I1 · Correcciones con pruebas.
* **Responsable de aprobación, autorización y aceptación:** propietario de MiMiniApp.
* **Agente ejecutor:** Claude Code. Según H-009, es el único agente para este plan y su rama. Mientras el plan esté abierto, también para los archivos compartidos de la plataforma que toca (`src/components/`, `src/layouts/`, `src/styles/`, `src/i18n/` y `public/licenses/`) y para la parte de Sopesa de la falla 4.
* **Creado / última actualización:** 2026-12-23 / 2026-12-23.
* **Dependencias / bloqueos de inicio:** ninguno. [TP-01](TP-01-taller-pdf.md) sigue `En curso`, pero su rama solo tiene commits de documentos pendientes y no toca estos archivos. [PS-03](PS-03-instalacion-selectiva-catalogo-vacio.md) trata la promoción a producción, que este plan no toca. Los planes de la plataforma y de Sopesa que tocaron estas partes están `Aceptado` y cerrados; según [PLANS.md](../../PLANS.md), un defecto posterior se corrige en un plan nuevo y no se reabren.
* **Autorización vigente:** el 2026-12-23, tras recibir el informe de pruebas adversariales de la plataforma, el propietario responde «Corregir las ocho» a la pregunta «¿Qué fallas de la plataforma corrijo?». Para la falla 7 elige «Texto en el pie (Recommended)», con el texto que se le mostró en español y en inglés. Aprueba este plan, la [enmienda del producto](../../product-specs/index.md#enmienda--pruebas-adversariales-de-la-plataforma-pl-01), con las correcciones recomendadas en el informe, y la rama, y autoriza I1 e I2. No autoriza abrir la PR, fusionar ni producción.

## Objetivo y resultado esperado

Corregir las ocho fallas de la plataforma encontradas en las pruebas adversariales del 2026-12-23. Cada corrección llega con una prueba que falla con el código anterior y pasa con el nuevo. La enmienda del producto recoge los dos textos que cambian: el pie de página y los textos de licencia en Créditos.

## Alcance

Las ocho fallas, confirmadas en local y en staging (`0cb5d43`) con los mismos resultados:

1. **P1 · El catálogo desaparecía con la letra grande (gravedad alta).** Al 200 % en celulares de 320 a 412 px, la columna de texto de cada fila medía de 0 a 26 px y la lista llegaba a 11 800 px de alto. Las filas esperan a que se vea el 12 % de la lista para aparecer, y solo se veía el 5 %, así que nunca aparecían. Al 150 % en 320 px, el texto quedaba en 42 px, con una palabra por línea.
2. **P2 · La cabecera se encimaba (gravedad media).** Con letra al 200 % a 320 y 360 px, el logo quedaba debajo de «ES», el texto de «Catálogo» y «El proyecto» era más ancho que su enlace, y los botones de animaciones y apariencia quedaban sobre ellos. La prueba de PEND-013 solo mide el desplazamiento lateral.
3. **P3 · Las páginas legales y el 404 se desplazaban de lado (gravedad media).** A 320 px con letra al 200 %: Privacidad 67 px en español y 51 px en inglés (la lista de lo que se guarda y la tabla de cambios), Aviso legal 60 px (el correo) y el 404, 27 px («404» y «laboratorio.»). A 393 px, Privacidad todavía 2 px.
4. **P4 · Sopesa se pasaba 8 px (gravedad baja).** A 320 px con letra al 200 %, sus campos, sugerencias y botones eran más anchos que la pantalla.
5. **P5 · El botón de idioma se leía con la voz equivocada (gravedad media).** En las páginas en español, «EN · Ver en inglés» estaba marcado como inglés (`lang="en"`); en las páginas en inglés, «ES · View in Spanish» estaba marcado como español. Un lector de pantalla lo pronuncia con la voz del otro idioma.
6. **P6 · Faltaban textos de licencia en Créditos (gravedad media, legal).** El sitio entrega el código de React, React DOM y su planificador (`scheduler`), Astro y Tailwind, pero no publicaba sus avisos MIT: el paquete de React que se descarga no trae ninguno. Las librerías de MimoPDF sí tienen sus textos.
7. **P7 · «El proyecto» no llevaba a nada sobre el proyecto (gravedad baja).** El enlace de la cabecera baja al pie, que solo decía «Hecho para explorar» y tenía los tres enlaces legales.
8. **P8 · Aviso en consola en 7 de 21 páginas (gravedad baja).** Las páginas legales y el 404 esperaban un catálogo que no tienen (`<link rel="expect" href="#catalogo">`): mostraban un aviso en la consola y no se dibujaban hasta terminar de leer todo el documento.

## Exclusiones relevantes

* Lo que el informe revisó sin falla: las rutas y redirecciones de staging, la ausencia de cookies y de peticiones a otros sitios, el reflujo con la letra al 100 % y con más espacio entre letras y líneas, la vuelta desde una miniapp, el sitio sin JavaScript y en alto contraste, los enlaces internos y los textos de licencia existentes.
* Los detalles menores del 404 que el informe no propuso corregir: «ES» marcado como página actual y un título traducido sin usar.
* Si el aviso «Animaciones activas» se lee en voz alta al cargar cada página, que necesita un lector de pantalla real.
* Las decisiones de lanzamiento: vista previa al compartir, indexación de staging, cabeceras de seguridad e icono para la pantalla de inicio del iPhone.
* Las pruebas en dispositivos físicos y con lectores de pantalla reales.
* Dependencias nuevas y cambios en otras miniapps fuera de la falla 4.
* Abrir la PR o fusionar, que esperan la indicación del propietario. Producción.

## Decisiones aprobadas aplicables

* ADR-MMA-016 (rutas e idiomas), 017 (sistema visual), 018 (movimiento), 019 (apariencia), 022 (estándar frontend), 025 y CAT-09 con [CA-01](../completed/CA-01-catalogo-vivo.md) (catálogo), 027 (Sopesa) y 030 (páginas institucionales).
* PROD-03, PROD-15 y PRIV-01, con la [norma de idioma](../../standards/LANGUAGE.md), y la enmienda de este plan.
* H-005, H-007 y H-009.

## Trabajo previsto

### I1 · Correcciones con pruebas

* **Entrada.** Plan autorizado y enmienda aprobada; rama desde `staging` (`0cb5d43`).
* **Trabajo.** Para cada falla, primero una prueba que falla con el código actual, con el número que lo demuestra; después la corrección mínima en la plataforma y, para P4, en `src/miniapps/sopesa/`.
* **Salida.** Pruebas nuevas en verde; pruebas de la plataforma y de Sopesa, `astro check`, ESLint y Prettier sin errores.

### I2 · Regresión y análisis final

* **Entrada.** I1 completada.
* **Trabajo.** `npm run verify` completo, repaso del diff y de las reproducciones del informe sobre el build final.
* **Salida.** Evidencia en este plan y commit en la rama. Parada: el propietario decide la PR.

## Entorno y herramientas

* Node 24 de `/opt/node24/bin`, `ASTRO_TELEMETRY_DISABLED=1` y Chromium de Playwright.
* La letra grande se simula con `html { font-size: 200% }`, como la prueba de PEND-013.
* Ningún dato real: las páginas de la plataforma no reciben datos de la persona.

## Criterios de aceptación

* Las ocho fallas dejan de reproducirse, cada una con su prueba nueva.
* Las pruebas existentes de la plataforma y de Sopesa pasan sin debilitarse.
* `npm run verify` en verde.

## Punto de parada

Tras I2, el propietario revisa la evidencia y decide si se abre la PR hacia `staging`.

## Progreso

| Iteración interna | Inicio | Fin | Condiciones de salida comprobadas / commits, PR y evidencia | Siguiente paso o bloqueo |
| --- | --- | --- | --- | --- |
| I1 · Correcciones con pruebas | 2026-12-23 | — | — | En curso. |
| I2 · Regresión y análisis final | — | — | — | Espera a I1. |

## Historial de estado

| Fecha | Estado | Actor | Evidencia o motivo |
| --- | --- | --- | --- |
| 2026-12-23 | `Borrador` | Claude Code | Informe de pruebas adversariales de la plataforma con ocho fallas confirmadas en local y en staging. |
| 2026-12-23 | `Aprobado` y `Autorizado` | Propietario | «Corregir las ocho», en respuesta a «¿Qué fallas de la plataforma corrijo?», y «Texto en el pie (Recommended)» para la falla 7. Aprueba también la enmienda del producto, con las correcciones recomendadas en el informe, y la rama. Registrado por Claude Code. |
| 2026-12-23 | `En curso` | Claude Code | Inicio de I1. |
