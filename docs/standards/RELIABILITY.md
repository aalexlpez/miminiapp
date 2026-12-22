# Fiabilidad y entrega

**Actualizado:** 2026-12-22. **Responsable:** propietario de MiMiniApp. Staging sigue el contrato aprobado en la [enmienda de I-03](../design-docs/index.md#enmienda-del-2026-11-16--promoción-entre-repositorios). Producción funciona de otra manera, descrita en [ADR-MMA-032](../design-docs/index.md#adr-mma-032--publicación-desde-un-repositorio-de-control), todavía `Propuesta`.

## Desarrollo y staging

En `aalexlpez/miminiapp`: feature → PR a staging → quality funcional → revisión y merge manual → GitHub Actions verifica, empaqueta, publica solo staging y ejecuta pruebas remotas. Staging usa el build probado sin reconstruirlo. Los secretos del Environment staging solo llegan a sus pasos de publicación; el desarrollo y CI de PR no necesitan credenciales Cloudflare.

## Promoción y producción

El procedimiento completo está en la [guía de producción](../guides/production.md). En resumen:

1. El propietario inicia a mano **Prepare selective release** en `soycerobytes/miminiapp-release-control`, un repositorio privado, con el SHA completo validado en staging y el slug de la miniapp.
2. El workflow copia solo esa miniapp y crea una PR borrador en `soycerobytes/miminiapp`, con un commit propio de producción y sin el historial de staging.
3. `quality` verifica la firma, los archivos permitidos y la compilación. No repite las pruebas funcionales de staging.
4. El propietario fusiona a mano. No hay auto-merge.
5. **Cloudflare Workers Builds es el único que compila y sube versiones de producción.** La versión no recibe tráfico hasta que el propietario la activa en Cloudflare.

Producción reconstruye el código, así que no hay identidad binaria con staging. Los antiguos workflows de publicación de Actions siguen inactivos. El flujo anterior, `prepare-release` con copia del proyecto completo, ya no existe en el repositorio de producción.

## Protecciones, fallos y recuperación

El repositorio de producción actual (ID 1470909606) sustituye al que acreditó I-03 (ID 1455524397). La evidencia de aquel, incluidas su PR #7 y sus protecciones de rama, no demuestra la configuración del actual. Falta comprobar que `quality` es obligatorio en `main`; mientras tanto, no fusionar sin verlo en verde. Seguimiento en [PEND-021](../exec-plans/tech-debt-tracker.md#pend-021--cerrar-el-flujo-de-publicación-anterior).

Ante un fallo o un tiempo agotado, revisar la versión real antes de declarar éxito o repetir. Una propuesta desactualizada se genera de nuevo; no se edita ni se le fusiona `main`. Para volver atrás se activa una versión anterior en Cloudflare, procedimiento que no se ha ensayado. Sin reset, force push, auto-merge ni activación del rollback antiguo de Actions.

La plataforma común de producción no se actualiza con este circuito: [PEND-019](../exec-plans/tech-debt-tracker.md#pend-019--la-plataforma-de-producción-no-se-actualiza).

## Límites y coste

Objetivo 0 USD/mes sujeto a cuotas reales. Sin SSR, backend o estado remoto anticipados. No se afirma SLA, auditoría completa de secretos o prueba de aislamiento de escritura de staging contra producción. Un GET/403 no demuestra esa propiedad. La operación de staging está en la [guía](../guides/staging.md); los nueve criterios y la aceptación se registran en [I-03](../exec-plans/completed/I-03-github-actions-y-cloudflare.md).
