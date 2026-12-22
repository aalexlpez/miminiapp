# Documentación de MiMiniApp

Este mapa dirige a las fuentes del proyecto. La autoridad y los estados se definen en [AGENTS.md](../AGENTS.md); un documento de orientación no sustituye a su fuente canónica. Organización aplicada en [MT-02](exec-plans/completed/MT-02-organizacion-documental.md), por indicación del propietario del 2026-11-15.

## Por dónde empezar

| Necesitas… | Consulta |
| --- | --- |
| Entender el producto y su alcance | [Definición aprobada](product-specs/index.md) |
| Saber qué existe en código e infraestructura | [Arquitectura actual](../ARCHITECTURE.md) |
| Consultar una decisión técnica y su estado | [Registro técnico](design-docs/index.md) |
| Preparar entorno, ramas y PR | [Contribuir](../CONTRIBUTING.md) |
| Añadir una miniapp | [Guía de miniapps](guides/miniapps.md) y [ficha funcional](product-specs/miniapp-template.md) |
| Operar staging | [Guía de staging](guides/staging.md) |
| Publicar una miniapp en producción | [Guía de producción](guides/production.md) |
| Consultar trabajo y pendientes | [Roadmap](roadmap.md), [planes activos](exec-plans/active/) y [deuda](exec-plans/tech-debt-tracker.md) |
| Revisar Plan B | [Ficha v08](product-specs/plan-b.md) aprobada y [PB-01](exec-plans/completed/PB-01-plan-b.md) aceptado el 2026-12-09, con las pruebas en dispositivos físicos como límite declarado; su [iteración 6](exec-plans/completed/PB-01-plan-b.md#iteración-6--regresión-y-análisis-global) cierra con regresión y análisis global |
| Usar las skills frontend locales | [Guía de uso y límites comprobados](guides/frontend-skills.md), sin hooks ni dependencias de producto |
| Adoptar el estándar frontend y mejorar la UX | [FE-01](exec-plans/completed/FE-01-estandar-frontend-y-piloto-plan-b.md), aceptado y archivado el 2026-12-09: estándar/skills aprobados, uso manual comprobado, acabado del piloto aprobado e I7 integrada en staging por PR #28. Deuda de dependencias no bloqueante en PEND-007. Siete iteraciones, aprobación humana del propietario y última regresión global; relación explícita con PB-01 |

## Dónde vive cada tipo de documento

| Ruta | Contenido y criterio |
| --- | --- |
| `product-specs/` | Propósito, requisitos y aceptación funcional de plataforma y miniapps. El estado de cada ficha es explícito. |
| `design-docs/` | Decisiones y diseños técnicos, con su estado en el índice; sus activos de referencia siguen en `assets/`. |
| `exec-plans/` | Planes con estado y progreso propios, plantillas y deuda. `active/` conserva los no terminales; `completed/` los aceptados o cancelados. |
| `guides/` | Procedimientos vigentes: añadir miniapps, operar staging y publicar en producción. |
| `standards/` | Criterios de [frontend](standards/FRONTEND.md), [seguridad](standards/SECURITY.md), [calidad/evidencia](standards/QUALITY_SCORE.md) y [fiabilidad](standards/RELIABILITY.md) e [idioma](standards/LANGUAGE.md). |
| `reports/<iteración>/` | Informes y antecedentes de una iteración, incluso si su plan sigue abierto. Las rutas literales históricas describen su época; los enlaces navegables apuntan a las ubicaciones actuales. |
| `review/` | Evidencia visual organizada por revisión, con el criterio de conservación de la política de calidad. |
| `references/` | Material original aportado; se conserva sin reescribirlo como si fuera una decisión actual. |

La raíz de `docs/` contiene este mapa, [BOOTSTRAP.md](BOOTSTRAP.md), [PLANS.md](PLANS.md), [harness-decisions.md](harness-decisions.md) y [roadmap.md](roadmap.md). Los documentos de entrada y configuración de la raíz del repositorio mantienen su ubicación. Los directorios generados por herramientas (`dist/`, `node_modules/`, `.astro/`, `.local/`, `playwright-report/`, `test-results/`) no forman parte de esta clasificación documental.

## Informes por iteración

| Iteración | Material |
| --- | --- |
| I-00 | [Auditoría inicial](reports/i00/onboarding-audit.md) |
| I-01 | [Ejecución](reports/i01/execution.md) y [traspaso histórico](reports/i01/handoff.md) |
| I-02 | [Ejecución](reports/i02/execution.md) |
| I-03 | [contrato vigente verificado](reports/i03/contract-verification-2026-11-16.md), [plan anterior archivado](reports/i03/legacy-plan-2026-11-16.md), [Fase A](reports/i03/phase-a.md), [preparación de staging](reports/i03/staging-preparation.md), [corrección del PR](reports/i03/merged-pr-correction.md), [primera publicación](reports/i03/staging-startup.md) y [parche histórico ya aplicado](reports/i03/staging-publication-activation.patch) |
| CP-01 | [Ejecución de identidad y movimiento](reports/cp01/execution.md) |
| CP-02 | [Implementación de apariencia](reports/cp02/execution.md) |
| PB-01 | [Ejecución única de Plan B, I1–I6](reports/pb01/execution.md) e [investigación de skills y revisión UX](reports/pb01/frontend-skills-review.md) |
| FE-01 | [Ejecución única del estándar/skills y piloto frontend](reports/fe01/execution.md), con [referencia I1 reproducible](reports/fe01/i1-baseline.json) |
| PS-01 | [Preparación y pruebas del selector](reports/ps01/verification.md) |
| PS-02 | [Integración selectiva y regresión bajo pruebas](reports/ps02/verification.md) |
| LG-01 | [Borradores aprobados de las páginas legales](reports/lg01/borradores.md) y [verificación y regresión](reports/lg01/verification.md) |

## Mantener el orden

Cada documento nuevo se coloca según su función. Una guía describe cómo trabajar; un informe registra lo ocurrido. Una ficha, decisión y plan pueden enlazarse sin copiar su contenido o crear estados de aprobación paralelos. Añadir una carpeta o un índice solo cuando ayude a localizar material real.

Al mover un archivo, actualizar enlaces entrantes y salientes y cualquier consumidor en código, pruebas o configuración. Conservar estados, cronología y datos de evidencia; registrar el cambio de rutas en el plan correspondiente. Esta convención no añade herramientas, automatizaciones ni aprobaciones distintas de las existentes.

El refinamiento de Plan B se ejecutó en [FE-02](exec-plans/completed/FE-02-plan-b-seleccion-y-marca.md): cuatro iteraciones, selección rápida/personalizada, acciones visibles e identidad en PNG; resumen técnico único en el plan y una imagen real de ejemplo. Aceptado el 2026-12-09.
