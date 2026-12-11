# LG-01 · Verificación y regresión (I5)

**Plan:** [LG-01](../../exec-plans/completed/LG-01-privacidad-y-aviso-legal.md).
**Candidato:** `abba8d6` en `feature/lg01-privacidad-legal`, desde `staging` en `9f212db`.
**Fecha:** 2026-12-10.
**Ejecutor:** Claude Code, en un contenedor en la nube.

## Resultado

| Comprobación | Resultado |
| --- | --- |
| `astro check` | 0 errores, 0 avisos, 0 sugerencias |
| `eslint --max-warnings 0` y `prettier --check` | Sin hallazgos |
| `validate:hosting` | Correcto |
| Unitarias (`test:unit`) | 954 de 954 (33 archivos) |
| Componentes (`test:components`) | 112 de 112 (9 archivos) |
| E2E (`test:e2e`, celular y escritorio) | 385 superadas, 25 omitidas por diseño, 0 fallos |
| Integración modular (`test:integration`) | Correcta |
| Publicación selectiva (`test:publication`) | 3 variantes válidas; casos desconocidos, borradores y ajenos, rechazados |
| Promoción selectiva (`test:promotion`) | Correcta, repetida con `ASTRO_TELEMETRY_DISABLED=1` (ver límites) |

## Criterios de aceptación

| ID | Evidencia |
| --- | --- |
| LG-A01 | `tests/e2e/legal.spec.ts`: las seis rutas responden 200 con su `lang`, título, descripción y h1. `tests/unit/institutional-pages.test.ts`: rutas fuera de `/apps/` y slugs únicos. |
| LG-A02 | `legal.spec.ts`: el pie de la portada y de Plan B enlaza a las tres páginas en cada idioma; destinos ≥ 48 × 48 px y sin desbordes a 320, 768 y 1440 px. La navegación completa por teclado de la portada (`catalogue.spec.ts`) recorre los enlaces nuevos. |
| LG-A03 | `legal.spec.ts`: el selector de idioma lleva de cada página a su equivalente. Unitarias de `equivalentPath`. |
| LG-A04 | `tests/unit/privacy-inventory.test.ts`: las claves publicadas coinciden con todos los literales `miminiapp.*` del código y con las constantes reales, con su tipo de almacenamiento. |
| LG-A05 | `institutional-pages.test.ts`: ninguna promesa de “cero datos”; mención del alojamiento y de los compromisos de PRIV-01 en ambos idiomas. |
| LG-A06 | Fixture E2E: ninguna petición a otro origen en las páginas nuevas. `legal.spec.ts`: sin cookies, sin escrituras en el almacenamiento y sin diálogos al leerlas. |
| LG-A07 | `tests/unit/spanish-variant.test.ts` incluye `src/i18n/legal/es.ts`. La paridad ES/EN se valida al compilar y en las unitarias, junto con la misma estructura de secciones y bloques. |
| LG-A08 | `tests/e2e/a11y.spec.ts`: sin infracciones de axe (WCAG 2.2 AA) en las seis páginas, en claro y en oscuro. `tests/remote/a11y.spec.ts` agrega tres páginas para cuando se publique en `staging`. |
| LG-A09 | `npm run verify` completo, con la salvedad de telemetría descrita abajo. |

## Regresión y análisis

* **Conservado:**
  - las cinco miniapps y el catálogo;
  - el selector de idioma en la portada y en las miniapps;
  - la navegación por teclado;
  - la identidad de marca;
  - la publicación selectiva y el manifiesto de release, porque las páginas nuevas están fuera de `/apps/`.
* **Diferencias previstas:**
  - las seis rutas nuevas;
  - un `<nav>` en el pie de todas las páginas;
  - el prop opcional `page` en `SiteLayout` y `SiteHeader`.
* **Seguridad:** los textos se interpretan como marcado ligero y se pintan como elementos, nunca como HTML crudo. Los enlaces solo admiten páginas institucionales, rutas internas y `https://`; cualquier otro, como `javascript:`, `http:` o `//`, hace fallar la compilación.
* **Privacidad:** no hay scripts ni peticiones nuevas. El inventario impide que una miniapp nueva guarde algo sin actualizar la página de Privacidad.
* **Revisión visual:** capturas locales de Privacidad y Aviso legal en celular, del pie en celular y computadora, y de Privacidad en computadora en tema oscuro. Se entregaron al propietario el 2026-12-10.

## Publicación en staging

El 2026-12-11, a petición del propietario («fusiona en staging»), la [PR #76](https://github.com/aalexlpez/miminiapp/pull/76) se integra en `staging` con merge commit `112c008`, con el check `quality` del CI en verde. El flujo «Staging» (run 48752089179) publica en https://miminiapp-staging.miminiapp-lab.workers.dev. Su job `remote-test` pasa 36 de 36 pruebas remotas, incluida «has no detected WCAG 2.2 AA violations on the remote institutional pages» en celular y escritorio, que exige respuesta 200 en `/es/privacidad/`, `/en/privacy/` y `/es/aviso-legal/`. Desde este contenedor no se puede abrir el host de staging, porque la política de red lo rechaza, así que la evidencia es la del propio flujo.

## Límites del entorno

* **Telemetría de Astro:** la primera ejecución de `npm run verify` terminó con código 1 en el último paso, `test:promotion`. La prueba prohíbe peticiones de red externas, y Astro intentó enviar su telemetría a `telemetry.astro.build`. Los flujos de CI fijan `ASTRO_TELEMETRY_DISABLED: '1'`, pero este contenedor no lo hacía. Con esa variable, `test:promotion` pasa. Los pasos anteriores de la misma ejecución ya habían pasado. No depende de LG-01.
* **Versión de Node:** el contenedor usa Node 22.23.5, aunque `package.json` pide `>=24.22.1`. El CI de la PR lo comprobará con la versión fijada.
* **Sin prueba en dispositivos ni en `staging`:** no hay pruebas en dispositivos físicos ni contra `staging`. Las páginas llegarán a `staging` cuando el propietario fusione la PR.

## Pendiente

* **[PEND-017](../../exec-plans/tech-debt-tracker.md#pend-017--datos-del-titular-y-revisión-legal-de-lg-01):** faltan los datos del titular, el correo, la fecha de publicación y el dominio. Además, hay que revisar Cloudflare Web Analytics y las cookies de bots, y conviene una revisión profesional. Bloquea producción.
* **Enlaces dentro de las miniapps:** descartados el 2026-12-11 por el propietario («Así está bien»). Las páginas legales son solo globales y se enlazan desde el pie común.
