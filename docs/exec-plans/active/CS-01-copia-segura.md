# CS-01 · Copia segura

## Control

* **Estado:** `Borrador`
* **ID del plan:** CS-01, por reservar al integrarse en `staging` según [H-009](../../harness-decisions.md#h-009--coordinación-de-varios-agentes-en-paralelo). El 2026-12-27 está libre en todas las ramas remotas.
* **Rama de trabajo estable:** `feature/cs01-copia-segura`, por crear desde `staging` cuando se autorice. Este borrador vive mientras tanto en `claude/charming-mendel-jpxgx9`.
* **Iteración actual:** ninguna; pendiente de aprobación y autorización.
* **Responsable de aprobación, autorización y aceptación:** propietario de MiMiniApp.
* **Agente ejecutor:** Claude Code.
* **Creado / última actualización:** 2026-12-27.
* **Dependencias / bloqueos de inicio:** falta que el propietario elija la miniapp y apruebe la [ficha v01](../../product-specs/copia-segura.md), con D-S1 a D-S5 y la decisión técnica prevista como ADR-MMA-034. **No se fusiona nada en `staging` hasta que termine la publicación de Plan B en producción**; el trabajo en la rama no la afecta. No depende de EP-01, pero se propone hacerla después.

## Objetivo y resultado esperado

Entregar Copia segura / Safe Copy en ES/EN en `staging`, según su ficha: elegir la foto de una identificación, marcarla con «Solo para…», tapar lo que no hace falta y llevarse un JPG nuevo sin que la foto salga del dispositivo.

## Alcance

* Módulo nuevo en `src/miniapps/copia-segura/`: dominio puro (geometría de la marca y de las zonas), capa de Canvas, interfaz React, estilos, textos ES/EN y pruebas.
* Entradas propias en archivos comunes: `src/miniapps/registry.ts`, icono en `public/brand/copia-segura/`, `scripts/publication/public-assets.json`, prueba de español neutro y la página de Privacidad, si su lista de miniapps lo pide.

## Exclusiones relevantes

Las de la ficha, producción, dependencias nuevas, cambios en Minifoto, en otras miniapps o en la plataforma, y el merge, que es humano.

## Decisiones aprobadas aplicables

ADR-MMA-001/002/003/005/006/008/011/015/016/017/019/022/023/025, PROD-03, PRIV-01, H-005, H-007, H-008 y H-009. ADR-MMA-028 es el precedente de la decisión nueva.

## Cuestiones pendientes

| # | Cuestión | Bloquea |
| --- | --- | --- |
| Q1 | Aprobación de la ficha, D-S1 a D-S5 y la decisión técnica. | Todo |
| Q2 | Aprobación visual del prototipo: marca, intensidades y legibilidad. | I2 |
| Q3 | Alta en el catálogo de `staging`. Se pide junto con Q2. | I3 |
| Q4 | Prueba con fotos reales en un Android y un iPhone, hecha por el propietario en su propio dispositivo. | Solo CS-A10 |

## Trabajo previsto

| Iteración | Trabajo | Salida |
| --- | --- | --- |
| **I1 · Prototipo** | La identificación ficticia con la marca en vivo, las tres intensidades y una zona tapada. Medición con una foto grande y CPU 4×. Módulo en `draft`, sin registrar. | Capturas en celular y computadora, claro y oscuro, un video corto y una copia de ejemplo. **Parada: el propietario aprueba o pide cambios.** |
| **I2 · Completo** | Frente y vuelta, girar, zonas con dedo, ratón y teclado, JPG final, guardar, compartir y todos los errores en ES/EN. | CS-A01, CS-A02 y CS-A04 a CS-A07 en verde. |
| **I3 · Regresión y análisis** | Icono, registro y Privacidad; accesibilidad; revisión de seguridad y privacidad; pruebas adversariales; comparación con `staging` y corrección de hallazgos. | CS-A03, CS-A08 y CS-A09, `npm run verify` en verde y evidencia para aceptar. |

## Verificaciones y evidencia

`npm run verify` en la rama y en CI, análisis de píxeles de las copias, capturas y video, y comprobación de las rutas ES/EN en `staging` tras el merge humano. **Solo documentos sintéticos**: ninguna identificación real en el repositorio, las capturas ni los videos.

## Regresión y análisis final

* **Base:** `staging` en el commit desde el que se cree la rama, con `npm run verify` en verde.
* **Se conserva:** todas las miniapps, el catálogo y los presupuestos de carga. Solo cambian las entradas propias de esta miniapp.
* **Hallazgos:** cada uno con evidencia, corrección y repetición de la prueba afectada.

## Riesgos y recuperación

| Riesgo | Respuesta |
| --- | --- |
| La marca se interpreta como una garantía. | El límite está siempre visible y se revisa en ES y EN antes de aceptar. |
| La marca tapa datos que hacen falta. | Tres intensidades, vista previa en vivo y recordatorio antes de guardar. |
| Dos fotos grandes agotan la memoria del celular. | Tope de píxeles de trabajo, liberar cada Canvas y medir en I1. |
| Una herramienta de IA borra la marca. | No se promete lo contrario; la ondulación y la posición cambian en cada copia. |

Para retirarla basta con quitar su registro; no guarda datos.

## Punto de parada

Tras I1, para la aprobación visual. Al terminar I3, para la aceptación.

## Historial de estado

| Fecha | Estado | Actor | Evidencia o motivo |
| --- | --- | --- | --- |
| 2026-12-27 | `Borrador` | Claude Code | El propietario pide investigar las mejores miniapps y montar «un par más esta semana». Plan preparado para su decisión; esa petición no lo aprueba ni lo autoriza. |
