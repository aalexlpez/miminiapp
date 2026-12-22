# Roadmap de MiMiniApp

**Actualizado:** 2026-12-22. **Responsable:** propietario de MiMiniApp.

Este documento orienta. No aprueba ni autoriza nada: el estado canónico de cada iteración es el de su ExecPlan, conforme a [PLANS.md](PLANS.md). No fija fechas de lanzamiento ni compromete un ritmo semanal a costa de la calidad.

## Iteraciones

Las iteraciones `I-xx` proceden del [dossier de origen](references/MiMiniApp_Inicio_Proyecto_Harness_IA_v1.2.md). Las `CP-xx` (Creative Playground) son trabajo de identidad y apariencia añadido después. `MT-xx` es mantenimiento transversal. `PB-01` contiene seis iteraciones internas para Plan B. `FE-01` adopta un estándar frontend y skills, con Plan B como piloto, en siete iteraciones internas. Cada plan termina con regresión global y tiene una rama estable y commits por iteración, según H-005/007 de PLANS.md.

| Iteración | Resultado | Estado |
| --- | --- | --- |
| [I-00](exec-plans/completed/I-00-traslado-documental.md) | Traslado documental y fuentes canónicas | Aceptado, 2026-11-04 |
| [I-01](exec-plans/completed/I-01-base-local-y-testing.md) | Base local Astro y batería de pruebas | Aceptado, 2026-11-05 |
| [I-02](exec-plans/completed/I-02-catalogo-responsive-e-i18n.md) | Catálogo modular, diseño responsive e i18n ES/EN | Aceptado, 2026-11-05 |
| [I-03](exec-plans/completed/I-03-github-actions-y-cloudflare.md) | Staging y promoción manual entre repositorios; producción en Workers Builds | Aceptado y archivado el 2026-11-16 con los nueve criterios actuales y sus limitaciones |
| [CP-01](exec-plans/completed/CP-01-creative-playground.md) | Identidad integrada y movimiento decorativo | Aceptado, 2026-11-08 |
| [CP-02](exec-plans/completed/CP-02-apariencia.md) | Apariencia clara, oscura y del sistema | Aceptado y archivado el 2026-11-16 por indicación expresa del propietario, con limitaciones registradas |
| [MT-01](exec-plans/completed/MT-01-mantenimiento-y-colaboracion.md) | Documentación al día y preparación para varios colaboradores | Aceptado, 2026-11-15 |
| [MT-02](exec-plans/completed/MT-02-organizacion-documental.md) | Organización documental, enlaces y mapa de navegación | Aceptado y archivado el 2026-11-16 tras contrastar criterios, CI y staging |
| I-05 | Flujo de contribución pública | Sin plan. Depende de decidir la licencia |
| [I-06 / PB-01](exec-plans/completed/PB-01-plan-b.md) | Plan B como primera miniapp real: base, calendario, recorrido, salidas, visuales/integración y regresión global | Aceptado y archivado el 2026-12-09 tras la revisión del propietario en staging: I1–I6 integradas (PR #19–#25) con el frontend de FE-01 (PR #28) y FE-02 (PR #31). Pruebas en dispositivos físicos como límite declarado |

I-04 quedó sin alcance propio: producción y el gate de promoción se incorporaron a I-03 el 2026-11-05.

| Plan frontend | Resultado | Estado y relación |
| --- | --- | --- |
| [FE-01](exec-plans/completed/FE-01-estandar-frontend-y-piloto-plan-b.md) | Estándar frontend propio, skills integradas y revisión UX/UI de Plan B como piloto | Aceptado y archivado el 2026-12-09: I1–I7 integradas en staging por PR #28 con despliegue satisfactorio. Riesgo de dependencias en PEND-007 con revisión mensual; FE-02 y los pendientes físicos de PB-01 siguen en sus planes |

## Cierres recientes

**I-03.** Aceptado expresamente por el propietario y archivado el 2026-11-16 tras verificar los nueve criterios vigentes con evidencia en origen y producción. Ya no bloquean su cierre las exigencias sustituidas de artefacto idéntico, gate antiguo y ensayo del rollback de Actions. Detalle y limitaciones en el [informe](reports/i03/contract-verification-2026-11-16.md).

**CP-02.** Aceptado por el propietario después de conocer los límites de lector de pantalla, destello del preview y revisión visual final. El plan archivado conserva esas limitaciones sin presentarlas como pruebas realizadas.

## Qué viene después

La prioridad declarada es el producto: elegir y construir la primera miniapp. El lanzamiento requiere al menos una herramienta real validada; cuántas tendrá el catálogo inicial sigue abierto.

PB-01, FE-01, FE-02, RM-01 y RM-02 quedan aceptados el 2026-12-09; las pruebas en dispositivos físicos de Plan B y Receta a medida son un límite declarado, no superado. Siguen abiertos:

* la licencia (ADR-MMA-010), si el repositorio va a aceptar contribuciones externas;
* la decisión de producción; producción no está autorizada. El circuito para publicar está en la [guía de producción](guides/production.md) y su decisión, [ADR-MMA-032](design-docs/index.md#adr-mma-032--publicación-desde-un-repositorio-de-control), sigue `Propuesta`. Antes hay que resolver PEND-019 (plataforma y páginas legales) y PEND-020 (MimoPDF), y decidir PEND-014 (bloqueos de LaLiga) y PEND-021 (cierre de PS-03), todos en el [registro de deuda](exec-plans/tech-debt-tracker.md).

La investigación de skills se retoma por solicitud del propietario y se planifica en FE-01. Selección/configuración aprobadas en H-008; su incorporación y uso manual fueron comprobados en I2, con el alcance aceptado por el propietario, según [PEND-001](exec-plans/tech-debt-tracker.md#pend-001--skills-opcionales-al-final). Aprobar la planificación y comenzar su ejecución son pasos distintos; el estado de cada plan es canónico.

**FE-02 (2026-11-18):** [selección rápida e identidad de Plan B](exec-plans/completed/FE-02-plan-b-seleccion-y-marca.md), aceptado y archivado el 2026-12-09 tras integrarse por PR #29 y PR #31. Reutiliza la rama FE por instrucción expresa, entrega conjunta y una sola imagen real.
