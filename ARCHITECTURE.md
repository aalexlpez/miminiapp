# Arquitectura actual

**Actualizado:** 2026-11-29.

Este documento describe el código actual de la rama candidata de RM-01, que parte de staging en `fa6a0ad` (PR #34). Las decisiones que lo justifican están en el [registro técnico](docs/design-docs/index.md); lo que todavía es intención, en la [arquitectura objetivo](docs/design-docs/architecture-target.md); la historia, en los [planes de ejecución](docs/exec-plans). Si este documento y el código difieren, es un error que hay que corregir.

## Resumen

Sitio estático generado con Astro 7. No hay servidor de aplicación, base de datos, API externa, analítica ni cuentas. Las páginas de plataforma solo cargan JavaScript inline para apariencia, movimiento decorativo y, cuando hay herramientas, el movimiento del catálogo. Las rutas de miniapps pueden hidratar su interacción React de forma aislada.

| Pieza | Tecnología |
| --- | --- |
| Generación | Astro 7.4.5, salida `static` |
| Lenguaje | TypeScript 6.0.3 estricto |
| Interacción de miniapps | React 19.3.1, hidratado solo donde una herramienta lo necesite |
| Estilos | Tailwind 4.3.4 mediante `@tailwindcss/vite` |
| PDF (solo MimoPDF) | pdfjs-dist 6.5.438 para ver y pdf-lib 1.17.1 para escribir, según ADR-MMA-031 |
| Pruebas | Vitest, React Testing Library, Playwright con axe |
| Alojamiento | Cloudflare Workers Static Assets |
| Entrega | Actions para staging; copia de la plataforma y las miniapps elegidas al repositorio de producción; Workers Builds y activación manual para producción |
| Runtime | Node 24 (referencia 24.22.2) y npm 11, dependencias exactas y un solo lockfile |

Las ayudas frontend de H-008 se versionan en .agents/skills como herramientas de
desarrollo, con motor/caché ignorados en .local. global.css excluye .agents y
docs/review/fe01 del
descubrimiento de utilidades Tailwind para que los ejemplos de las skills no
alteren el CSS público. [Perfil y límites comprobados](docs/guides/frontend-skills.md);
no son dependencias de la aplicación ni se sirven desde dist.

## Mapa del código

```text
src/
  pages/          Rutas: raíz, [locale]/, [locale]/apps/[slug], [locale]/[page] (institucionales) y 404
  layouts/        SiteLayout: documento HTML, cabecera y pie comunes
  components/     Portada, catálogo, marca, apariencia, movimiento y páginas institucionales
  miniapps/       registry.ts, plan-b/ y receta-a-medida/ (metadatos, interfaz, dominio y pruebas)
  lib/            Contrato del registro, locales, rutas y marcado ligero de textos
  i18n/           Textos de plataforma y de las páginas institucionales ES/EN, y validación de paridad
  scripts/        Módulos de navegador: apariencia y movimiento
  styles/         global.css, appearance.css y motion.css
public/           Fuentes WOFF2, marca, favicon y _redirects
scripts/release/  Gate, empaquetado y publicación usados por Actions
deploy/           Configuración de Cloudflare y plantillas de ajustes de GitHub
tests/            unit, components, e2e, integration, remote y visual
```

## Rutas e idiomas

`src/lib/locales.ts` define los dos idiomas, `es` y `en`, con español por defecto. Las páginas se generan en build:

* `/es/` y `/en/`: portada con catálogo.
* `/es/apps/<slug>/` y `/en/apps/<slug>/`: una página por miniapp publicada e idioma.
* Páginas institucionales globales (ADR-MMA-030, LG-01): `/es/privacidad/` ↔ `/en/privacy/`, `/es/aviso-legal/` ↔ `/en/legal-notice/` y `/es/creditos/` ↔ `/en/credits/`. `institutionalPages` en `src/lib/locales.ts` es la tabla única de slugs por idioma; `src/pages/[locale]/[page].astro` genera las seis rutas y `equivalentPath` hace que el selector de idioma lleve a la página equivalente.
* `/`: redirige a `/es/`. En Cloudflare es un 301 definido en `public/_redirects`; en el preview local es una página con meta refresh.
* Cualquier otra ruta devuelve un 404 real con recuperación bilingüe.

Los textos de plataforma viven en `src/i18n/common/` y los de las páginas institucionales en `src/i18n/legal/`. `validateTranslationParity` se ejecuta al importarlos: si a un idioma le falta una clave o tiene un texto vacío, el build falla. No hay todavía URLs canónicas, `hreflang` ni sitemap.

## Registro de miniapps

`src/lib/miniapp-registry.ts` define el contrato y `src/miniapps/registry.ts` es la lista explícita de herramientas, con Plan B incorporada por autorización del propietario el 2026-11-17 e integrada en staging mediante PR #24.

* Un **descriptor** es metadato puro: `id`, `slug`, `status` (`draft` o `published`), `category`, `tags` opcionales, `publishedAt` y título y descripción en ambos idiomas. `presentation` es opcional (`standard` por defecto o `focused` por opción explícita, ADR-MMA-023). Importarlo nunca carga interfaz.
* Una entrada **publicada** añade `loadEntry`, que importa de forma perezosa el `entry.astro` de la herramienta. Un borrador no puede tener cargador.
* `validateRegistry` se ejecuta en build y rechaza ids o slugs duplicados, categorías desconocidas, fechas inválidas, traducciones ausentes y borradores con cargador.
* El catálogo consume solo los metadatos publicados. Los borradores no generan rutas ni dejan rastro en `dist/`.

ADR-MMA-025 añade `icon` opcional, una ruta de imagen local bajo `/brand/` validada sin URLs externas, parámetros o traversal. Desde [CA-01](docs/exec-plans/completed/CA-01-catalogo-vivo.md) (enmienda de CAT-09 y D-CA1–D-CA3), `CatalogueCard.astro` muestra cada herramienta como una fila: icono, nombre, categoría, descripción permanente y flecha; toda la fila es un enlace cuyo nombre accesible es su texto visible. Una columna en móvil y dos desde 48rem. La app publicada más reciente encabeza la lista en una fila de ancho completo con la etiqueta «Nueva» (`src/lib/catalogue-news.ts`, `data-new`), que no caduca: pasa a otra app cuando se publica con un `publishedAt` posterior. La etiqueta es una pegatina sobre la esquina superior izquierda de la fila, que asoma fuera de ella, y una raíz de movimiento propia (`data-motion="new-badge"`): va inclinada y, solo mientras se ve y sin movimiento reducido, late (escala de 1 a 1,18 y reposo, cada 2,6 s) con un brillo que la cruza; se pausa con el resto. Sigue dentro del enlace, así que el nombre de la fila incluye «Nueva». `AppIcon.astro` pinta el icono en la fila y en la cabecera de la miniapp: los SVG locales se insertan en línea, leídos en build por `src/lib/icon-art.ts`, para animar sus partes; los raster (Plan B, `public/brand/plan-b/icon.png`, 202×190 RGBA, bytes del original) se muestran como imagen. En tema oscuro cada icono va sobre una placa clara y el dibujo se escala, sin mover el diseño. El movimiento vive en `src/styles/catalogue.css` y se integra en el sistema de ADR-MMA-018: entrada escalonada una vez por carga (`data-catalogue-motion`), bucles propios de cada icono y un relevo de gestos que esperan a verse, se detienen fuera de pantalla, con la pestaña oculta o con el botón de pausa; gestos al pasar, enfocar o tocar y un brillo que sigue al puntero (variables `--spot-x`/`--spot-y`). D-CA2 usa transiciones de vista entre documentos con un nombre por app (`app-icon-<slug>`): `ViewTransitionInit.astro` declara `@view-transition` en un `<style>` al principio de `<head>`, antes del script previo al pintado, y, solo en la portada y en las miniapps, retiene el primer pintado hasta el destino del icono ([PL-01](docs/exec-plans/completed/PL-01-plataforma-correcciones-adversariales.md)); `src/scripts/catalogue.ts` omite la transición salvo entre portada y miniapp. Con movimiento reducido no hay entrada, gestos ni viaje del icono. `catalogue.ts` sigue dentro del módulo inline de plataforma (4869 B junto a movimiento y apariencia) bajo la regla acotada de `astro.config.mjs`, con límite de 5 KiB sin comprimir; los demás recursos conservan el umbral predeterminado de Vite. El monograma de reserva solo cubre metadatos sin recurso.

Plan B se registra con descriptor `published`, categoría `everyday`, fecha prevista de primera incorporación `2026-11-17` y loader perezoso de `src/miniapps/plan-b/entry.astro`. El build genera tarjeta y rutas `/es/apps/plan-b/` y `/en/apps/plan-b/`; la portada usa metadatos sin hidratar React/Plan B. Staging sirve esa integración, identificada por `3d28184f3c90db44fe57a7592e23a5e71c071f23` y Actions 44060190659. Las dos correcciones PB-01/I6 quedaron integradas por PR #25 (1b2046); staging actual e4b42f1 incorpora también la documentación inicial FE-01. El nuevo frontend FE-01 sigue local; su CI/staging y la aceptación del producto están pendientes.

FE-01/PR #28 está integrada en staging 7cf32ca. El contrato focused de ADR-MMA-023 compacta título/espaciado solo por opción explícita; las demás herramientas conservan su presentación estándar. FE-02/ADR-MMA-024 refina Plan B en la misma rama: pregunta directa, propósito con ideas, obstáculo con Continuar y situación/acción con radios nativos y una opción personalizada. El modo visual no se persiste: se conserva texto literal y sesión v1. La privacidad general vive en el pie fuera del workspace; avisos de almacenamiento/errores siguen en contexto. FE-02 está en regresión local, sin atribuir sus cambios todavía a staging.

Su dominio mantiene validación, fecha narrativa y generadores puros de calendario `.ics`/URL Google, sin navegador o traducciones. La UI Astro/React ES/EN conserva la clave y el esquema de sesión v1: las dos vistas de `plan` viven solo en memoria y la restauración nunca infiere un resultado completo. La fecha se captura al primer cambio real o ejemplo, no al pintar la primera pregunta; reset solo afecta a su clave. La edición del calendario mantiene un borrador local y confirma hora/días válidos conjuntamente, conservando la última preparación guardada hasta entonces. La validación comprueba también el estado nativo badInput para no aceptar una edición incompleta como hora omitida. Sesiones antiguas con horario incompleto conservan sus datos.

`ExportPanel.tsx` ofrece imagen y recordatorio como acciones visibles; este último abre un editor inline con hora nativa, presets y días. La exportación .ics/Google valida y confirma el borrador atómicamente; el candidato confirmado para Google vive en estado React hasta el consentimiento. Formatos, cuatro semanas, destinos sin opener/referrer y privacidad se conservan. Guardado PNG directo, compartir archivo y abrir imagen como alternativas; no se anuncia importación o guardado nativo no observado. El renderer canvas conserva fuentes locales, lienzo 1179×2556 y frase íntegra entre 32–72 % de alto. ADR-MMA-024 añade la identidad Plan B y firma MiMiniApp fuera de la frase; ADR-MMA-025 sustituye el símbolo por el PNG original del propietario. `domain/brand.ts` comparte su ruta entre metadatos/UI/canvas; el renderer espera su decodificación y lo dibuja con su proporción, sin dependencias o red externa. Un fallo de decodificación conserva la recuperación de imagen y el resto de salidas. Codificación clásica toBlob con máximo cinco callbacks mientras está pendiente, cancelados al resolver/fallar; libera canvas/URLs/observadores al editar/reset. No hay backend, telemetría ni llamadas previas a Google. PEND-007 mantiene el riesgo aceptado de herramientas de desarrollo/compilación y su revisión mensual.

`entry.astro` incorpora el CSS estático propio mediante `?inline` y lo emite solo en la ruta de Plan B, antes de la hidratación. El catálogo no descarga ese CSS ni hidrata la herramienta. Las traducciones completas se validan en build y se pasan según locale; las funciones de calendario del navegador importan únicamente sus textos reducidos compartidos, evitando incluir ambos diccionarios de UI en el JS.

Las pruebas conservan copias vacías/draft/publicadas y verifican el recorrido real registrado. La suite remota de Plan B comprueba identidad antes de ejecutar ese mismo recorrido crítico. Compatibilidad/importación/guardado físicos de I4 y revisiones manuales de I5 siguen pendientes; no se presentan mocks ni Chromium emulado como aceptación móvil.

La [guía de miniapps](docs/guides/miniapps.md) explica cómo añadir una. `npm run test:integration` demuestra el aislamiento: construye una copia con las herramientas sintéticas de `tests/integration/fixtures/` y comprueba que añadir una segunda no altera la primera ni los archivos comunes.

Receta a medida está registrada en el catálogo de la rama candidata desde I4 de [RM-01](docs/exec-plans/completed/RM-01-receta-a-medida.md). Su entrada `focused` carga React y CSS propio solo en sus rutas ES/EN. El dominio escala las cantidades como fracciones exactas y la interfaz prepara la lista para la Clipboard API o para selección manual. ADR-MMA-026 permite recuperar el texto y el ajuste confirmado con `sessionStorage` en la misma pestaña. `browser/session.ts` valida los datos al leerlos y conserva la edición en memoria si el navegador impide guardar.

Cuentas claras está registrada en el catálogo de la rama candidata desde I4 de [CC-01](docs/exec-plans/completed/CC-01-cuentas-claras.md). Es un asistente de cuatro pasos (`App.tsx`) que carga React y su CSS solo en sus rutas ES/EN. El dominio (`domain/`) reparte cada monto en centavos de una sola moneda, escrita con `$` en el formato de cada idioma (D-C10), con `BigInt` en los productos, y busca el mínimo exacto de pagos por subconjuntos. ADR-MMA-029 permite guardar las cuentas en la clave `miminiapp.cuentas-claras.v1` de `localStorage`: `browser/storage.ts` es el único acceso, escribe solo cuando la persona anota algo, valida un esquema cerrado (`domain/stored.ts`, `version: 2`; las cuentas de la versión 1, con moneda, se leen una vez más y pasan a centavos), retira lo caducado a los 30 días o lo que no se puede leer y conserva la edición en memoria si el navegador impide guardar. `?ejemplo=cena|viaje` abre un ejemplo en memoria y se retira de la URL. El resumen sale como texto por la Clipboard API o el menú nativo de compartir, solo como acción explícita. No hace peticiones de red.

MimoPDF (llamada Taller PDF hasta el 2026-12-17) está registrada en el catálogo de la rama candidata desde I3 de [TP-01](docs/exec-plans/active/TP-01-taller-pdf.md). Es una mesa de páginas (`App.tsx`) que carga React y su CSS solo en sus rutas ES/EN. El dominio (`domain/`) guarda la mesa como una lista de páginas con deshacer y rehacer, y calcula rangos, nombres, ZIP y la hoja de las fotos sin navegador. pdf.js (`browser/pdfjs.ts`) abre y dibuja los PDF en un *worker* compartido, sin *scripts* ni XFA, con un tiempo máximo por paso que reemplaza el *worker* si se supera. pdf-lib escribe la salida en un *worker* propio (`writer.worker.ts`). Las librerías y sus recursos (tablas de caracteres, fuentes estándar y WebAssembly) entran solo en el grafo de esta miniapp y se piden bajo demanda (`browser/resources.ts`). No usa almacenamiento del navegador. Los textos completos de las licencias de terceros se sirven en `/licenses/` como activo compartido y se enlazan desde Créditos.

Equipos parejos está registrada en el catálogo de la rama candidata desde I3 de [EP-01](docs/exec-plans/active/EP-01-equipos-parejos.md). Es una sola pantalla con dos momentos, la lista y los equipos (`App.tsx`), que carga React y su CSS solo en sus rutas ES/EN. El dominio (`domain/`) entiende la lista pegada (`people.ts`) y busca el reparto más parejo contando cuántas personas de cada nivel van a cada equipo (`split.ts`): el resultado es exacto, da la misma probabilidad a cada reparto igual de parejo y se calcula en el hilo principal. ADR-MMA-033 permite guardar la lista en la clave `miminiapp.equipos-parejos.v1` de `localStorage`: `browser/storage.ts` es el único acceso, escribe solo cuando la persona anota algo, valida un esquema cerrado (`domain/roster.ts`, `version: 1`) y retira lo caducado a los 90 días o lo que no se puede leer. El ejemplo vive en memoria y nunca se guarda. Todo lo que sale pasa por `summary.ts`, que solo conoce nombres: el texto para el chat y la imagen PNG (`browser/image.ts`), por el portapapeles, el menú nativo o una descarga. No hace peticiones de red.

## Interfaz de plataforma

* `SiteLayout.astro` compone el documento, el enlace de salto, `SiteHeader` y `SiteFooter`. El pie común (`#proyecto`, destino de «El proyecto») dice qué es MiMiniApp y enlaza en todas las páginas a Privacidad, Aviso legal y Créditos; ninguna miniapp lleva enlaces legales propios. Con la letra grande en un celular, la cabecera pone cada pieza en su propia fila (consulta de contenedor en rem) y las filas del catálogo ponen el icono sobre el texto.
* **Páginas institucionales.** `LegalPage.astro` pinta título, fecha, índice y secciones. Los textos usan un marcado ligero (listas, negrita, código, enlaces y marcadores `[PENDIENTE]`) que `src/lib/rich-text.ts` convierte en elementos y `RichText.astro` pinta, sin HTML crudo; solo admite enlaces a páginas institucionales, rutas internas y `https://`. La tabla de almacenamiento del navegador de Privacidad se mantiene igual al código con `tests/unit/privacy-inventory.test.ts` (PRIV-01).
* `Home.astro` muestra el hero y el catálogo. `EmptyCatalogue.astro` resuelve el caso de cero herramientas y `CatalogueCard.astro` el de una o varias.
* `BrandInitial`, `BrandMark`, `Wordmark` y `LaboratoryArt` dibujan la identidad con SVG propios.
* **Apariencia.** `AppearanceInit.astro` resuelve claro, oscuro o sistema antes de la primera pintura a partir de la clave `miminiapp.appearance` de `localStorage`, la preferencia persistente de plataforma; Plan B usa además su sesión temporal aprobada en ADR-MMA-020. `AppearanceControl.astro` es un botón con popover nativo. Sin JavaScript, el CSS sigue al sistema.
* **Movimiento.** `motion.css` define el ensamblaje de la marca y los bucles del hero. `scripts/motion.ts` los inicia activos, los pausa con el botón de `MotionControl.astro` y los suspende cuando la página no es visible. La pausa no se guarda.

Las páginas de plataforma no hidratan React. `EnvironmentFixture.tsx` y `lib/validation.ts` son la fixture técnica de I-01: se conservan para las regresiones y no forman parte del catálogo.

## Estilos

`global.css` importa Tailwind y declara los tokens de diseño en `@theme`. Los componentes de plataforma usan clases semánticas definidas en `@layer components`, repartidas entre `global.css`, `appearance.css` y `motion.css`. La convención para código nuevo está en [FRONTEND.md](docs/standards/FRONTEND.md#convención-de-estilos).

Space Grotesk y DM Sans se sirven desde `public/fonts/` en WOFF2 variable, sin CDN. Su procedencia y licencia están en [public/fonts/README.md](public/fonts/README.md).

## Entrega

```text
aalexlpez/miminiapp: feature → PR → staging → Actions → miminiapp-staging
                                      │ SHA completo validado
                                      ↓ dispatch manual
repositorio de producción: plataforma y miniapps elegidas → commit propio → rama/PR → quality
                                                           ↓ merge manual a main
                                       Workers Builds → versión sin tráfico → activación manual → miminiapp
```

Las filas siguientes describen solo los workflows del repositorio de desarrollo. Sus stubs de producción no son el publicador vigente. El [informe de contraste](docs/reports/i03/contract-verification-2026-11-16.md) acredita la implementación en el repositorio de producción, su PR #7 y la publicación satisfactoria.

| Workflow | Disparador | Estado |
| --- | --- | --- |
| `ci.yml` | PR a `staging` o `main` | Activo. Ejecuta `npm run verify` sin secretos. |
| `staging.yml` | Push a `staging` | Activo. Verifica, empaqueta, publica y prueba el sitio desplegado. |
| `promotion.yml` | PR a `main` | Falla siempre, a propósito, hasta que se autorice la promoción. |
| `production.yml` | Push a `main` | Desactivado con `if: false`. |
| `rollback.yml` | Manual | Desactivado. |

`scripts/release/` contiene la lógica que deciden los workflows:

* `gate.ts` valida `.github/deployment-policy.json` y decide quién puede publicar. El propietario puede hacerlo en cualquier destino; las cuentas listadas en `maintainers` solo en staging.
* `github.ts` y `pr-ci.ts` comprueban contra la API de GitHub que el push procede de un PR realmente fusionado y que su CI pasó. `ci.yml` está fijado por hash: cambiarlo exige actualizar `CI_WORKFLOW_BLOB_SHA`. GitHub puede tardar unos minutos en asociar el commit de merge a su PR; si la respuesta llega vacía, `checkMerged` espera y vuelve a preguntar hasta cinco veces (≈ 2 min) antes de fallar. Dos o más PR candidatas fallan al instante, y la PR encontrada pasa por todos los controles.
* `manifest.ts` empaqueta `dist/` con hashes. Staging publica exactamente el artefacto probado. Producción recibe las fuentes elegidas y Workers Builds reconstruye; no se exige equivalencia binaria.
* `cloudflare.ts` comprueba el acceso a Cloudflare antes de publicar con Wrangler.
* `live.ts` espera, tras publicar staging, a que Cloudflare sirva todos los archivos con sus bytes exactos: tres comprobaciones limpias seguidas, cada 5 s, con un límite de unos tres minutos. Así las pruebas remotas no se adelantan a la propagación.

Las credenciales de Cloudflare están en el Environment `staging` de GitHub y solo las reciben los pasos de publicación. `deploy/cloudflare/` describe los dos Workers como recursos estáticos sin script; `npm run validate:hosting` lo comprueba sin conectarse. Los JSON de `deploy/github/` son plantillas de los ajustes deseados del repositorio, no la configuración real.

La operación diaria está en la [guía de staging](docs/guides/staging.md).

## Pruebas

| Carpeta | Herramienta | Cubre |
| --- | --- | --- |
| `tests/unit/` | Vitest (Node) | Registro, rutas, traducciones, apariencia y controles de publicación |
| `tests/components/` | Vitest (jsdom) | Componentes React |
| `tests/e2e/` | Playwright | Portada, catálogo, idiomas, 404, teclado, apariencia, movimiento y axe |
| `tests/integration/` | Node y Playwright | Alta aislada de miniapps sintéticas |
| `tests/remote/` | Playwright | El sitio desplegado; solo lo ejecuta Actions |
| `tests/visual/` | Playwright | Capturas para revisión; no forman parte de `verify` |

Cada miniapp guarda sus propias pruebas en `src/miniapps/<slug>/tests/`: Vitest recoge los `*.test.ts(x)` y Playwright los `*.spec.ts`.

El navegador de pruebas es el Chromium que fija Playwright 1.64.1, en perfiles de escritorio y de móvil emulado. No se han probado Firefox, WebKit ni dispositivos físicos.

## Límites conocidos

PS-01 añade únicamente preparación local: `scripts/publication/` valida un manifiesto, genera el registro antes de compilar y proyecta activos públicos. `build:production` es una entrada explícita y falla sin manifiesto; los workflows y el comando remoto de Workers Builds siguen sin cambios. El [procedimiento](docs/guides/selective-publication.md) distingue las pruebas de la publicación real. La plataforma y Plan B están en producción desde el 2026-12-29, según la [decisión vigente](docs/design-docs/index.md#publicación-de-la-plataforma-con-las-miniapps-elegidas).

PS-02 incorpora el contrato controlado `scripts/promotion/miniapp-manifest.ts`, reexportado por el selector. `test:promotion` conecta las funciones reales de producción mediante fixtures con hashes, exactas salvo la identidad ficticia del destino, a builds aislados vacío/A/A+B. Solo se interceptan las APIs de GitHub; no se modifica el registro real. Las recetas de integración del repositorio de producción se entregan desactivadas en una rama, sin instalarlas en `main`.

* Promoción y producción verificadas en un repositorio independiente; rollback antiguo de Actions no ensayado ni activado.
* El propietario configuró `quality` obligatorio de GitHub Actions y base actualizada en producción el 2026-11-23; ambos campos se corroboraron por API. La revisión y el merge siguen siendo manuales.
* El aislamiento de escritura entre los dos Workers no está probado; solo el de lectura.
* La rama por defecto de GitHub es `master`, que no participa en la entrega.
* El resto de pendientes está en el [registro de deuda](docs/exec-plans/tech-debt-tracker.md).
