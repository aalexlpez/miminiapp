# EP-01 · Equipos parejos

## Control

* **Estado:** `Autorizado`
* **ID del plan:** EP-01, por reservar al integrarse en `staging` según [H-009](../../harness-decisions.md#h-009--coordinación-de-varios-agentes-en-paralelo). El 2026-12-27 está libre en todas las ramas remotas.
* **Rama de trabajo estable:** `feature/ep01-equipos-parejos`, creada desde `staging` (`b05d9f5`) más los commits de documentación de `claude/charming-mendel-jpxgx9`.
* **Iteración actual:** I1 · Prototipo.
* **Responsable de aprobación, autorización y aceptación:** propietario de MiMiniApp.
* **Agente ejecutor:** Claude Code.
* **Creado / última actualización:** 2026-12-27.
* **Dependencias / bloqueos de inicio:** ninguno para I1. [Ficha v01](../../product-specs/equipos-parejos.md), D-E1 a D-E5 y ADR-MMA-033 están aprobadas. **No se fusiona nada en `staging` hasta que termine la publicación de Plan B en producción**; el trabajo en la rama no la afecta.

## Objetivo y resultado esperado

Entregar Equipos parejos / Even Teams en ES/EN en `staging`, según su ficha: pegar la lista, poner niveles en secreto, obtener el reparto más parejo posible y compartirlo sin revelar niveles.

## Alcance

* Módulo nuevo en `src/miniapps/equipos-parejos/`: dominio puro, capa de navegador, interfaz React, estilos, textos ES/EN y pruebas.
* Entradas propias en archivos comunes: `src/miniapps/registry.ts`, icono en `public/brand/equipos-parejos/`, `scripts/publication/public-assets.json`, prueba de español neutro y la tabla de almacenamiento de la página de Privacidad (PRIV-01, punto 4).

## Exclusiones relevantes

Las de la ficha, producción, dependencias nuevas, cambios en otras miniapps o en la plataforma, y el merge, que es humano.

## Decisiones aprobadas aplicables

ADR-MMA-001/002/003/005/006/008/011/015/016/017/019/022/023/025, PROD-03, PRIV-01, H-005, H-007, H-008 y H-009. ADR-MMA-021 y ADR-MMA-029 son el precedente de la decisión nueva.

## Cuestiones pendientes

| # | Cuestión | Bloquea |
| --- | --- | --- |
| Q1 | Aprobación de la ficha, D-E1 a D-E5 y la decisión técnica. **Resuelta el 2026-12-27** («Las dos (Recommended)»). | — |
| Q2 | Aprobación visual del prototipo. | I2 |
| Q3 | Alta en el catálogo de `staging`. Se pide junto con Q2. | I3 |

## Trabajo previsto

| Iteración | Trabajo | Salida |
| --- | --- | --- |
| **I1 · Prototipo** | Recorrido navegable con el ejemplo y un reparto real de dos equipos: lista, niveles, reparto animado y resultado. Módulo en `draft`, sin registrar. | Capturas en celular y computadora, claro y oscuro, y un video corto. **Parada: el propietario aprueba o pide cambios.** |
| **I2 · Completo** | Lista pegada, reparto exacto de 2 a 6 equipos, «Uno por equipo», «Otra combinación», texto, PNG, guardado y todos los errores en ES/EN. | EP-A01 a EP-A05 y EP-A07 en verde. |
| **I3 · Regresión y análisis** | Icono, registro y Privacidad; accesibilidad; pruebas adversariales; comparación con `staging` y corrección de hallazgos. | EP-A06 y EP-A08, `npm run verify` en verde y evidencia para aceptar. |

## Verificaciones y evidencia

`npm run verify` en la rama y en CI, capturas y video para la revisión, y comprobación de las rutas ES/EN en `staging` tras el merge humano. Datos siempre ficticios.

## Regresión y análisis final

* **Base:** `staging` en el commit desde el que se cree la rama, con `npm run verify` en verde.
* **Se conserva:** las seis miniapps, el catálogo y los presupuestos de carga. Solo cambian las entradas propias de esta miniapp.
* **Hallazgos:** cada uno con evidencia, corrección y repetición de la prueba afectada.

## Riesgos y recuperación

| Riesgo | Respuesta |
| --- | --- |
| El reparto exacto tarda demasiado con 30 personas y marcas. | Medirlo al empezar I2; si no cumple EP-A07, proponer otra regla antes de cambiar la ficha. |
| Las listas reales del chat traen formatos imprevistos. | Mostrar lo entendido antes de agregar y ampliar la tabla de casos con ejemplos del propietario. |
| Safari borra la lista guardada. | Límite declarado en la ficha. |

Para retirarla basta con quitar su registro; no hay datos remotos ni migraciones.

## Punto de parada

Tras I1, para la aprobación visual. Al terminar I3, para la aceptación.

## Historial de estado

| Fecha | Estado | Actor | Evidencia o motivo |
| --- | --- | --- | --- |
| 2026-12-27 | `Borrador` | Claude Code | El propietario pide investigar las mejores miniapps y montar «un par más esta semana». Plan preparado para su decisión; esa petición no lo aprueba ni lo autoriza. |
| 2026-12-27 | `Aprobado` | Propietario | «Las dos (Recommended)», en respuesta a «¿Qué miniapps apruebas y me autorizas a construir?». La pregunta decía: «Autorizar aprueba su ficha y su plan con las decisiones que recomiendo. Trabajaré en una rama propia para cada una, me detendré en el prototipo para que lo revises y no fusionaré nada en staging.» Registrado por Claude Code. |
| 2026-12-27 | `Autorizado` | Propietario | La misma respuesta autoriza la ejecución. I2 e I3 esperan la aprobación visual de I1 (Q2). No incluye PR, merge, alta en el catálogo ni producción. |
