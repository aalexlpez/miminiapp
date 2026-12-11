# LG-01 · Privacidad, aviso legal y créditos

## Control

* **Estado:** `Aceptado`.
* **ID del plan:** LG-01. Identificador por reservar al integrar en `staging`, según H-009.
* **Rama de trabajo estable:** `feature/lg01-privacidad-legal`, creada desde `staging` en `9f212db` el 2026-12-10. Única para todas las iteraciones.
* **Iteración actual:** ninguna; plan cerrado. I1–I5 integradas en `staging` por [PR #76](https://github.com/aalexlpez/miminiapp/pull/76) (`112c008`) y aceptadas el 2026-12-11. Producción sigue bloqueada por [PEND-017](../tech-debt-tracker.md#pend-017--datos-del-titular-y-revisión-legal-de-lg-01).
* **Responsable de aprobación, autorización, aceptación y cancelación:** propietario de MiMiniApp.
* **Agente ejecutor:** Claude Code. Único a la vez para este plan, según H-009.
* **Creado:** 2026-12-10.
* **Última actualización:** 2026-12-11.
* **Autorización:** el 2026-12-10 el propietario responde «Apruebo y autorizo todo» a la pregunta de aprobar la enmienda PROD-15/PRIV-01, ADR-MMA-030 y los [textos](../../reports/lg01/borradores.md), y de autorizar I2–I5 en esta rama con una PR final a `staging` y merge humano.
* **Dependencias / bloqueos de inicio:** ninguno para I2–I5. La promoción a producción queda bloqueada por [PEND-017](../tech-debt-tracker.md#pend-017--datos-del-titular-y-revisión-legal-de-lg-01).
* **Coordinación (H-009):** el único plan activo es PS-03 (publicación selectiva). No comparte archivos con LG-01, salvo que ambos podrían tocar pruebas E2E distintas.

## Objetivo y resultado esperado

Que la web tenga una base legal honesta y comprobable, sin presentarse como “no almacenamos datos”, y preparada para una medición futura respetuosa:

* tres páginas en español y en inglés, enlazadas desde el pie de todas las páginas: **Privacidad**, **Aviso legal y términos de uso** y **Créditos y licencias**;
* una promesa permanente: lo que la persona escribe, elige o sube en una herramienta se procesa en su navegador y no se envía a servidores de MiMiniApp;
* un inventario público del almacenamiento del navegador que una prueba mantiene igual al código.

## Alcance

* Enmienda de la definición: PROD-15 y PRIV-01 ([enmienda](../../product-specs/index.md#enmienda--privacidad-y-páginas-legales-lg-01)).
* ADR-MMA-030 (rutas y contenido de las páginas institucionales) y nota de PRIV-01 en ADR-MMA-012.
* Textos de las tres páginas ([borradores](../../reports/lg01/borradores.md)).
* Rutas, selector de idioma, diccionarios, plantilla de página, estilos de lectura y enlaces del pie.
* Prueba de inventario del almacenamiento, E2E y accesibilidad de las páginas nuevas, y comprobación del español neutro.
* Tras la aprobación: actualizar `docs/standards/SECURITY.md`, `docs/guides/miniapps.md` y `docs/product-specs/miniapp-template.md` para que cada miniapp nueva que guarde o envíe algo actualice la página de Privacidad.

## Exclusiones relevantes

* Banner de cookies, gestor de consentimiento, analítica o cualquier proveedor de medición (ADR-MMA-012 sigue en `Propuesta`).
* Sitemap, URL canónicas y `hreflang` (diferidos por ADR-MMA-016).
* `LICENSE` del repositorio y la regla de contribuciones (PROD-10, PEND-004).
* Registro de la marca, dominio y correo; los datos del titular los aporta el propietario (PEND-017).
* Cambios de lógica en las miniapps.
* Enlaces legales dentro de las miniapps: descartados por el propietario el 2026-12-11 («Así está bien»). Solo páginas globales, enlazadas desde el pie común del sitio (D5).
* Dependencias nuevas, MDX, automatizaciones, despliegue a producción y merge.

## Decisiones aprobadas aplicables

* ADR-MMA-016: rutas `/es/` y `/en/` y traducciones separadas con `validateTranslationParity`.
* ADR-MMA-019, 020, 026, 027, 028 y 029: el almacenamiento y las exportaciones que describe la página de Privacidad.
* ADR-MMA-022: estándar frontend y revisión visual.
* PROD-03 y la [norma de idioma](../../standards/LANGUAGE.md).
* H-005 (última iteración de regresión), H-007 (rama única y commits `tipo(LG-01/Ix)`) y H-009 (coordinación).

## Decisiones del propietario (2026-12-10)

Tras la auditoría de legalidad en la conversación, el propietario indica:

* «Yo no quiero presentar la pagina como que no almacenamos data. En el futuro, si tiene éxito, quiero usar servicios como umami para entender el comportamiento de los usuarios en la web».
* «Vale, vamos a crear esta mejora».

Respuestas a las preguntas del agente:

* **D1 · Datos del titular:** «Marcadores pendientes». Las páginas se construyen con marcadores y no se promueven a producción hasta completarlos.
* **D2 · Correo:** «Crearé uno dedicado». Queda como marcador hasta que exista.
* **D3 · Páginas:** «Las tres»: Privacidad, Aviso legal y términos, y Créditos.
* **D4 · Analítica:** «Fijar la regla ya». PRIV-01 se propone como principio de producto; ADR-MMA-012 sigue en `Propuesta`, sin proveedor.
* **D5 · Solo páginas globales (2026-12-11):** el propietario aclara «yo no quiero enlaces de en cada miniapp, lo que quiero son paginas globales». Ante la pregunta de si el pie común, que también se ve al final de cada miniapp, se queda así, responde «Así está bien». Se descarta el enlace dentro de Plan B.

Estas respuestas fijan la dirección. La aprobación de la enmienda, ADR-MMA-030, los textos y el plan llega después, con «Apruebo y autorizo todo».

## Cuestiones pendientes

Q1–Q4 (enmienda, ADR-MMA-030, textos y autorización de I2–I5) resueltas el 2026-12-10 con «Apruebo y autorizo todo». Sin cuestiones abiertas que bloqueen la ejecución.

## Trabajo previsto

### I1 · Propuesta documental

* **Entregables:**
  - este plan;
  - la propuesta de enmienda en `docs/product-specs/index.md`;
  - ADR-MMA-030 en `Propuesta` y la nota en ADR-MMA-012, en `docs/design-docs/index.md`;
  - los [borradores](../../reports/lg01/borradores.md);
  - PEND-017.
* **Salida:** documentos coherentes y enlazados. Sin cambios de código.
* **Parada:** revisión y aprobación del propietario (Q1–Q4).

### I2 · Rutas, diccionarios y plantilla

* **Rutas y selector de idioma:**
  - `src/lib/locales.ts`: `institutionalPages` (id → slug por idioma) y `institutionalPath(locale, id)`;
  - extender `equivalentPath` para que el selector de idioma lleve a la página equivalente y no a la portada;
  - nuevo prop opcional `pageId` en `src/layouts/SiteLayout.astro` → `src/components/SiteHeader.astro`, como `appSlug`.
* **Textos:** `src/i18n/legal/` (`types.ts`, `es.ts`, `en.ts` e `index.ts` con `validateTranslationParity` al cargar, como `src/i18n/common/index.ts`).
* **Páginas y estilos:**
  - `src/pages/[locale]/[page].astro`, con `getStaticPaths` desde `institutionalPages`;
  - `src/components/LegalPage.astro`;
  - estilos `.legal-prose` en `src/styles/global.css`.
* **Documentación:** las actualizaciones aprobadas de SECURITY, la guía de miniapps y la ficha funcional.
* **Pruebas:** unitarias de `institutionalPath` y `equivalentPath`, y paridad de los diccionarios.
* **Salida:** las seis rutas se generan con textos provisionales y `npm run check` está en verde.

### I3 · Contenido, pie e inventario

* **Textos:** volcar los aprobados en `src/i18n/legal/`.
* **Pie** (`src/components/SiteFooter.astro`):
  - un `<nav>` con los tres enlaces y las claves `footer.links.*` en `src/i18n/common/`;
  - destinos de al menos 48 × 48 px con contorno de foco (`tests/e2e/catalogue.spec.ts`, navegación por teclado);
  - sin desbordes entre 320 y 1440 px.
* **Inventario:** `tests/unit/privacy-inventory.test.ts` compara las claves publicadas con las constantes reales:
  - `src/scripts/appearance.ts`;
  - `src/miniapps/*/browser/session.ts`;
  - `src/miniapps/cuentas-claras/domain/stored.ts`.

  Si una constante no está exportada, se exporta sin cambiar la lógica.
* **Salida:** páginas completas en ES y EN y pie con enlaces en todas las páginas.

### I4 · Pruebas y revisión visual

* **E2E:** `tests/e2e/legal.spec.ts` comprueba:
  - las seis rutas, con `lang`, título y h1;
  - los enlaces del pie;
  - el selector de idioma hacia la página equivalente;
  - los marcadores visibles;
  - ninguna petición a otros orígenes (fixture de `tests/e2e/fixtures.ts`).
* **Accesibilidad:** las páginas nuevas en `tests/e2e/a11y.spec.ts` y `tests/remote/a11y.spec.ts`, en claro y oscuro.
* **Unitarias:** los diccionarios nuevos en `tests/unit/spanish-variant.test.ts`, y `tests/unit/common-i18n.test.ts` para el pie.
* **Revisión visual:** capturas en celular y computadora de una página legal y del pie, para el propietario.

### I5 · Regresión y análisis final

* `npm run verify` completo sobre el candidato.
* Revisar que la integración modular y selectiva, que solo compara `/apps/`, y el manifiesto de release siguen válidos.
* Informe en `docs/reports/lg01/verification.md` y fila en `docs/README.md`.
* Plan a `Verificado`, PR a `staging` cuando el propietario lo indique.

## Entorno y herramientas

Node y npm según `package.json`, Chromium preinstalado para Playwright. Sin servicios externos.

## Criterios de aceptación

| ID | Criterio |
| --- | --- |
| LG-A01 | Las seis rutas existen y responden 200, cada una con su `lang`, título, descripción y h1. Fuera de `/apps/`. |
| LG-A02 | El pie de todas las páginas enlaza a las tres páginas del idioma actual, con destinos de 48 × 48 px y sin desbordes entre 320 y 1440 px. |
| LG-A03 | El selector de idioma lleva de cada página a su equivalente. |
| LG-A04 | La tabla de almacenamiento coincide exactamente con las claves del código (prueba de inventario). |
| LG-A05 | Ningún texto público promete “cero datos”; la promesa y la medición futura siguen PRIV-01. |
| LG-A06 | Sin peticiones nuevas a otros orígenes, sin banner y sin aceptación obligatoria. |
| LG-A07 | Español neutro según la norma de idioma y paridad ES/EN. |
| LG-A08 | Sin infracciones de axe en claro y oscuro. |
| LG-A09 | `npm run verify` en verde y sin regresiones en catálogo, miniapps y publicación selectiva. |

## Pruebas a crear o modificar

* **Nuevas:**
  - `tests/e2e/legal.spec.ts`;
  - `tests/unit/privacy-inventory.test.ts`;
  - unitarias de rutas institucionales.
* **Modificadas:**
  - `tests/e2e/a11y.spec.ts`;
  - `tests/remote/a11y.spec.ts`;
  - `tests/unit/spanish-variant.test.ts`;
  - `tests/unit/common-i18n.test.ts`.

## Verificaciones y evidencia

* **I1:** revisión de enlaces internos y estados de los documentos; `npm run format:check` y `npm run lint` siguen en verde.
* **I2–I5:**
  - `npm run verify`;
  - recorrido manual con `npm run build` y `npm run preview`;
  - capturas para el propietario.

  Evidencia en `docs/reports/lg01/verification.md`.

## Regresión y análisis final

La base es `staging` en el commit de partida de I2. Deben conservarse:

* el catálogo y las cinco miniapps;
* el selector de idioma en la portada y en las miniapps;
* la navegación por teclado;
* la publicación selectiva.

Se revisan la privacidad (inventario y ausencia de peticiones externas), la accesibilidad y el tamaño de las páginas.

## Riesgos y recuperación

* **Texto que deja de ser cierto:**
  - si una miniapp nueva guarda algo sin actualizar la página, la prueba de inventario falla;
  - si se activa algo en el panel de Cloudflare, no hay prueba que lo detecte, y se revisa en PEND-017.
* **Marcadores en producción:** la promoción está bloqueada por PEND-017.
* **Recuperación:** revertir la PR de LG-01. No hay datos ni migraciones.

## Punto de parada

* Tras I1, revisión del propietario.
* Tras I4, revisión visual.
* Tras I5, aceptación humana del resultado en `staging`.

## Progreso

| Iteración | Inicio | Fin | Evidencia y commit | Siguiente condición |
| --- | --- | --- | --- | --- |
| I1 · Propuesta documental | 2026-12-10 | 2026-12-10 | Plan, propuesta de enmienda, ADR-MMA-030, nota en ADR-MMA-012, borradores y PEND-017 (`37995fe`). Aprobación registrada (`e7219d9`). | I2. |
| I2 · Rutas, diccionarios y plantilla | 2026-12-10 | 2026-12-10 | `institutionalPages` y `equivalentPath` en `src/lib/locales.ts`; `src/i18n/legal/`; marcado ligero sin HTML crudo (`src/lib/rich-text.ts`); `src/pages/[locale]/[page].astro`, `LegalPage.astro` y estilos; SECURITY, guía y ficha actualizadas (`ab6a595`). | I3. |
| I3 · Contenido, pie e inventario | 2026-12-10 | 2026-12-10 | Textos aprobados, enlaces del pie en todas las páginas y `tests/unit/privacy-inventory.test.ts` (`ab6a595`). Enlace dentro de Plan B descartado por el propietario (D5). | I4. |
| I4 · Pruebas y revisión visual | 2026-12-10 | 2026-12-10 | `tests/e2e/legal.spec.ts`, accesibilidad local y remota, español neutro y pie (`abba8d6`). Capturas entregadas al propietario. | I5. |
| I5 · Regresión y análisis final | 2026-12-10 | 2026-12-10 | [Informe](../../reports/lg01/verification.md): `npm run verify` con 954 unitarias, 112 de componentes, 385 E2E (25 omitidas), integración, publicación y promoción; esta última repetida con `ASTRO_TELEMETRY_DISABLED=1`, como en CI. | Revisión del propietario, PR a `staging` cuando la indique y aceptación. Producción bloqueada por PEND-017. |

## Historial de estado

| Fecha | Estado | Actor | Evidencia o motivo |
| --- | --- | --- | --- |
| 2026-12-10 | `Borrador` | Claude Code | Creación del plan a petición del propietario («Vale, vamos a crear esta mejora»), con D1–D4. Sin aprobación ni autorización. |
| 2026-12-10 | `Aprobado` → `Autorizado` → `En curso` | Propietario de MiMiniApp | «Apruebo y autorizo todo»: aprueba la enmienda PROD-15/PRIV-01, ADR-MMA-030 y los textos, y autoriza I2–I5. Claude Code inicia I2. |
| 2026-12-10 | `Verificado` | Claude Code | I1–I5 terminadas en `feature/lg01-privacidad-legal`; evidencia en el [informe](../../reports/lg01/verification.md). Falta la aceptación del propietario. |
| 2026-12-11 | `Verificado` | Claude Code | El propietario pide «fusiona en staging». PR #76 integrada con merge commit `112c008` tras `quality` en verde. El flujo «Staging» (run 48752089179) publica y sus pruebas remotas pasan (36/36), incluida la accesibilidad de `/es/privacidad/`, `/en/privacy/` y `/es/aviso-legal/` con respuesta 200. Falta la aceptación del propietario; producción sigue bloqueada por PEND-017. |
| 2026-12-11 | `Aceptado` | Propietario de MiMiniApp | «acepto», tras la publicación en `staging`. El plan se archiva en `completed/`. PEND-017 sigue abierto y bloquea la promoción a producción. |
