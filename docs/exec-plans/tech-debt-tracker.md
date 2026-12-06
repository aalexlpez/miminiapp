# Pendientes y deuda accionable

Este registro conserva tareas pendientes; no equivale a un ExecPlan aprobado ni autoriza ejecución. Al existir un plan que cubra una tarea, enlázalo aquí sin duplicar su estado. Los asuntos de producto y las decisiones técnicas conservan sus fuentes canónicas.

## PEND-001 — Skills opcionales al final

* **Estado:** Resuelto para el perfil manual explícito aceptado por el propietario el 2026-11-17 al solicitar usar Impeccable/Vercel y continuar con I3, después de explicar la limitación nativa y proponer ese ajuste.
* **Responsable:** Propietario de MiMiniApp.
* **Evidencia:** [FE-01/I2](../reports/fe01/execution.md#cierre-posterior-de-i2-con-alcance-explícito-aceptado): instalación local fijada, licencias/manifiesto, motor/checksum/red, aplicación manual real y aceptación del alcance. [H-008](../harness-decisions.md#h-008--skills-frontend-locales-y-uso-manual-contextualizado) conserva permisos y enmienda.
* **Límite:** Descubrimiento nativo no acreditado; deja de ser criterio de cierre por decisión del propietario. [Guía de uso](../guides/frontend-skills.md). No se atribuye compatibilidad a otros clientes; su comprobación sigue en PEND-002 cuando proceda.
* **Planificación:** I2 completada con FE-I2-01/02/03 en el alcance explícito actualizado. I3 autorizada para preparar diseño/contrato, con revisión humana antes de implementar. Sin nueva entrega remota hasta terminar el plan local.

## Otros pendientes

| ID | Pendiente | Condición para retomarlo / fuente |
| --- | --- | --- |
| PEND-002 | Comprobar la carga y los escenarios de gobierno en Claude Code y Gemini CLI. **Claude Code, carga comprobada el 2026-11-13:** una sesión de Claude Code en la web recibió al iniciar el contenido de `CLAUDE.md` y, a través de su import, el de `AGENTS.md`. Los cinco escenarios de gobierno del bootstrap no se han ejecutado como prueba formal. **Gemini CLI:** sin comprobar | En una iteración posterior aprobada y autorizada, cuando estén disponibles los clientes; [auditoría](../reports/i00/onboarding-audit.md) y [bootstrap](../BOOTSTRAP.md#comprobar-instrucciones-por-herramienta) |
| PEND-003 | Parcialmente resuelto el 2026-11-04: definición y ADR-001/002/003/005/006/008/015 aprobados; posteriormente aprobados ADR-011/016/017 para I-02. Las decisiones restantes permanecen pendientes para sus iteraciones | Aprobaciones en [producto](../product-specs/index.md) y [registro técnico](../design-docs/index.md); I-01 Aceptado y archivado el 2026-11-05; bloqueo PEND-006 resuelto |
| PEND-004 | Contribución pública: licencia y plantillas de issues. La guía [CONTRIBUTING.md](../../CONTRIBUTING.md) y la plantilla de PR se prepararon en MT-01 | Resolver licencia/titular y autorizar el alcance correspondiente; [roadmap](../roadmap.md) |
| PEND-005 | Accesos e infraestructura de staging/producción | Preparar en las iteraciones correspondientes con permisos mínimos y valores seguros; [registro técnico](../design-docs/index.md) |

La base local está implementada y verificada. Los registros siguientes conservan el bloqueo de navegador ya resuelto y el seguimiento vigente de riesgos de desarrollo; no se declara un defecto funcional sin evidencia.


## PEND-006 — Navegador fijado de I-01 bloqueado por red

* **Estado:** Resuelto el 2026-11-04, con instalación y ejecución del navegador fijado acreditadas; I-01 fue Aceptado expresamente el 2026-11-05, sin eliminar sus otras deudas o limitaciones.
* **Evidencia histórica:** descarga de Chromium 156.0.8078.4 / revisión Playwright 1248 rechazada con HTTP 403 Domain forbidden al solicitar cdn.playwright.dev en la instancia anterior. Los diagnósticos Chromium 155 no sustituyen el navegador fijado.
* **Reanudación previa a publicación:** cdn.playwright.dev redirigía a storage.googleapis.com y ese destino recibía CONNECT 403. Instalador y verify exit 1, con ocho lanzamientos sin binario; evidencia conservada en .local/verification/resume-0cf778f/. Se guardó solo la adición exacta en el borrador, tras respuesta «si», sin publicación por el agente.
* **Cierre comprobado:** el propietario publicó el entorno y solicitó probar Playwright; permiso efectivo observed/enforced. Instalador oficial exit 0, Chromium y Headless Shell 156.0.8078.4/r1248; verify exit 0 con 14+9+8 casos sin omisiones, más revisión asistida visual/teclado correcta. Evidencia final en .local/verification/chromium-156/ y [el informe](../reports/i01/execution.md#verificación-final-con-chromium-fijado). Los diagnósticos Chromium 155 no se usan para cerrar este pendiente. Sin nuevos commits/pushes, I-02 o publicación por el agente.

## PEND-007 — Seguimiento de dependencias de desarrollo

**Situación vigente FE-01/I7 — 2026-11-18:** 17 altas/8 moderadas/0 críticas, idénticas en base I1 y candidato; omit=dev: 0. Aviso raíz alto de picomatch GHSA-fc5q-39xc-vjpf, sin versión corregida publicada; afecta herramientas de desarrollo/CI. [Evaluación y excepción aprobada](../reports/fe01/security-review.md) por el propietario el 2026-11-18: deuda abierta, no bloqueante para la entrega FE-01 del candidato 2d213dd y su lockfile auditado. La vulnerabilidad no se declara corregida. Revisar mensualmente y ante nueva versión/aviso, cambio de candidato/lockfile o ampliación de entradas no confiables. Las revisiones siguientes conservan resultados históricos.

**Revisión FE-02/I4 — 2026-11-18:** consulta lock-only actual: 21 altas/11 moderadas/0 críticas; producción omit=dev: 0. Se mantienen las mismas raíces picomatch/minimatch/Astro y package/lockfile idénticos a la base. Los recuentos reflejan la respuesta de auditoría en cada consulta, no nuevas dependencias introducidas. El cambio se limita a UI/canvas, sin globs no confiables, herramientas o controles nuevos; conserva la deuda no bloqueante solicitada por el propietario y el seguimiento mensual, sin volver a solicitar la misma excepción. El alcance y evidencia están en [FE-02](active/FE-02-plan-b-seleccion-y-marca.md).

**Revisión PB-01/I6 — 2026-11-17:** npm audit actual y base previa al producto auditada hoy: 14 moderadas, 0 altas/críticas; omit=dev: 0 vulnerabilidades. Package/lockfile idénticos. Incluye minimatch GHSA-g3hv-75wg-m249 y cadena de lint, y Astro GHSA-r3h5-4585-7x3w sobre @astrojs/node (adaptador no instalado ni desplegado en Workers estático). No se introducen dependencias ni se ejecuta audit fix; seguimiento abierto. El resultado de 11 siguiente es histórico de I-01. [Evaluación y límites](../reports/pb01/execution.md#i6--regresión-y-análisis-global).

* **Estado inicial en I-01:** Pendiente de seguimiento, entonces sin incumplir el umbral de altas/críticas. El estado vigente es deuda no bloqueante para la entrega FE-01 por excepción humana aprobada; conserva el riesgo y su seguimiento.
* **Evidencia:** npm audit informa 11 moderadas por minimatch y dependientes de lint/TypeScript, 0 altas y 0 críticas. Los patrones no proceden de usuarios de la fixture y estas herramientas no se sirven en el build estático.
* **Responsable del seguimiento:** propietario de MiMiniApp; la IA ejecutará la investigación en las revisiones de mantenimiento que se retomen.
* **Cadencia:** mensual, próxima revisión objetivo **2026-12-18**; adelantar si se publica corrección/aviso nuevo, cambia el candidato/lockfile o se amplían entradas no confiables. Sin recordatorio, job o automatización activados. Registrar fecha, avisos, versiones corregidas disponibles, opciones compatibles, pruebas y siguiente revisión en este pendiente.
* **Cierre:** actualización o mitigación validada que resuelva el aviso, o retirada comprobada de la dependencia afectada. Aceptar el riesgo no cierra PEND-007.
* **Acción:** evaluar una actualización compatible cuando el ecosistema la ofrezca y antes de ampliar a contribuciones no confiables; no aplicar audit fix --force o downgrades de majors sin aprobación material. Detalle e inventario de licencias en el informe de ejecución.

## PEND-008 — Movimiento suave y microinteracciones futuras

* **Estado:** Mejora solicitada el 2026-11-05 al aceptar I-02, retomada en la exploración Creative Playground. El 2026-11-08 el propietario aprueba la dirección visual y autoriza preparar [CP-01](completed/CP-01-creative-playground.md); el estado y progreso se consultan allí. ADR-MMA-018 y CP-01 aprobados posteriormente el mismo día; identidad estática aceptada e Iteración 2 autorizada posteriormente el 2026-11-08. Movimiento implementado, Verificado y Aceptado expresamente por el propietario el 2026-11-08 en CP-01; **PEND-008 resuelto** para el alcance acordado, sin implicar merge o despliegue. No es un defecto ni bloquea el cierre aceptado.
* **Responsable:** Propietario de MiMiniApp.
* **Alcance a revisar:** animación suave de flotación de la ilustración principal y posibles microinteracciones/transiciones adicionales, conservando la composición aceptada. Las transiciones funcionales breves ya existentes no se sustituyen ahora.
* **Accesibilidad y calidad:** respetar `prefers-reduced-motion`, suprimiendo movimiento decorativo y transiciones no esenciales cuando se solicite reducción; evitar cambios de layout, ocultación de información, interferencias con teclado/foco o pérdida de legibilidad en móvil, escritorio y vídeo.
* **Condición para implementar movimiento:** ADR-MMA-018/CP-01 aprobados; Iteración 1 aceptada e Iteración 2 autorizada; resultado/intensidad visual aceptados expresamente; la mejora queda cerrada. La evolución visual de ADR-MMA-017 ya está aprobada para M integrada y hero B, con pausa y reduced-motion, según [la decisión](../design-docs/creative-playground.md). No amplía I-02 o I-03; el cierre se limita a CP-01.
* **Criterios de cierre futuros:** comportamiento acordado, evidencia con movimiento normal/reducido, teclado, reflujo y rendimiento; revisión visual del propietario. El registro inicial no añadió movimiento; CP-01 implementa después la dirección aprobada sin dependencias nuevas, con su resultado aceptado expresamente el 2026-11-08.

## PEND-009 — Pasos y decisiones del propietario tras MT-01

Registrado el 2026-11-13. Son acciones que solo puede hacer el propietario o decisiones que le corresponden; [MT-01](completed/MT-01-mantenimiento-y-colaboracion.md) no las ejecuta.

| Asunto | Qué falta |
| --- | --- |
| Rama por defecto | GitHub sigue usando `master` como rama por defecto. Se igualó con `staging` el 2026-11-13 y el 2026-11-15, pero se queda atrás con cada merge porque CI y la publicación cuelgan de `staging`. Falta decidir: cambiar la rama por defecto a `staging` en los ajustes del repositorio, o seguir igualándola a mano. |
| Ramas fusionadas | Quedan en el remoto las ramas `feature/*`, `fix/*` y `docs/*` ya fusionadas o cerradas. Borrarlas y activar el borrado automático al fusionar. |
| Licencia | ADR-MMA-010 sigue en `Propuesta`. Sin licencia el repositorio no puede aceptar contribuciones externas. |
| Dependencias | No hay actualización automática. Activar Dependabot o Renovate es una automatización y requiere aprobación expresa; PEND-007 sigue abierto. |
| Nombres heredados de I-03 | El disparador `feature/i03*` de `ci.yml`, el prefijo `I03 CI v1` del nombre de ejecución y las variables `I03_*` siguen en uso. Renombrarlos exige cambiar a la vez el hash fijado de `ci.yml`, las variables del repositorio en GitHub y las pruebas; un error detiene la publicación de staging. No se tocan sin un plan propio. |
| Segunda persona | Pasos en [CONTRIBUTING.md](../../CONTRIBUTING.md#incorporar-a-otra-persona). |

## PEND-010 — Documentos que aún acumulan historia

Registrado el 2026-11-13. MT-01 reescribió README, ARCHITECTURE y el roadmap como descripción del presente. Siguen mezclando estado actual e historia de iteraciones: [FRONTEND.md](../standards/FRONTEND.md), [QUALITY_SCORE.md](../standards/QUALITY_SCORE.md), [SECURITY.md](../standards/SECURITY.md), [RELIABILITY.md](../standards/RELIABILITY.md), la [definición del producto](../product-specs/index.md), la [arquitectura objetivo](../design-docs/architecture-target.md) y las secciones narrativas del [registro técnico](../design-docs/index.md). Además, `docs/` contiene unos 19 MB de capturas y vídeo de iteraciones cerradas. Reescribirlos o moverlos toca fuentes canónicas y evidencia aceptada: requiere un plan propio.

## PEND-011 — Icono de Receta a medida en el PNG exportado

Registrado el 2026-12-03 al cerrar [CA-01](completed/CA-01-catalogo-vivo.md). El catálogo y la cabecera usan el icono nuevo de Receta a medida (`public/brand/receta-a-medida/icon.svg`), pero la imagen PNG que exporta la herramienta sigue dibujando `icon.webp` (`src/miniapps/receta-a-medida/browser/recipe-image.ts`). Cambiarlo toca la interfaz interna de la miniapp, fuera del alcance de CA-01. Requiere la aprobación del propietario; el archivo antiguo se conserva mientras tanto.

* **Estado:** resuelto el 2026-12-03. A «Quedan pendientes de tu decisión… PEND-011…» el propietario responde «Esos pendientes los podemos solucionar ahora?». El PNG toma el icono de los metadatos de la miniapp (`metadata.icon`), el mismo del catálogo y la cabecera. Como la jarra nueva es alta y llena su caja, se dibuja más pequeña (128 en vez de 172) para conservar el círculo lima y el cuadrado coral. `icon.webp` se elimina. La E2E de exportación comprueba qué icono se dibuja, y la de publicación selectiva comprueba que el SVG de Receta no se filtra. Tras ver el PNG, el propietario aprueba fusionar esta corrección y el reintento de `checkMerged` («Está bien, vamos a ello»): la [PR #60](https://github.com/aalexlpez/miminiapp/pull/60) (reintento) se fusiona y se despliega primero, y después la [PR #61](https://github.com/aalexlpez/miminiapp/pull/61).

## PEND-012 — Reflujo de la plataforma con texto al 200 %

Registrado el 2026-12-06. El propietario pide que el marco compartido no tenga scroll horizontal con el texto al 200 % (`html { font-size: 200% !important; }`, build de producción, Chromium) a 320 y 393 px, en ES/EN y claro/oscuro, sin cambiar el aspecto de la cabecera a tamaño normal. Medido en `staging` (`c12907b`): 7 px en las páginas de miniapp y 188 px en la portada a 393 px.

* **Causas:** el wordmark medía `11.25rem` (360 px al 200 %), no cabía junto a ES/EN, se dibujaba debajo de ellos y salía de la pantalla. En la portada, los 188 px son la palabra «herramientas.» del titular (un `em` en `inline-block` de 537,8 px más los 3 px de su subrayado). También desbordaban la nota «Pequeñas herramientas.» del catálogo y, a 320 px, el botón «Ver el catálogo», la ilustración (fijada a `13.125rem` por la regla sin capa de ≤350 px) y las filas del catálogo, cuyo icono dejaba unos 110 px al texto; la flecha quedaba encima de la descripción. La 404 desbordaba con «laboratorio.» y «404». Desde 48rem, la cabecera de una fila no podía pasar a dos.
* **Decisiones del propietario (2026-12-06):** a la pregunta sobre cómo escala el wordmark responde «Fixed size (Recommended)»: es un logotipo, mide 180 px (142 px a ≤350 px y 128 px en el pie) y no crece con el texto; el zoom de página lo sigue escalando. A la propuesta de apilar las filas del catálogo solo con texto ampliado responde «Approve stacked rows (Recommended)»: icono y flecha arriba, nombre, categoría y descripción debajo, a todo el ancho. Ajusta la fila de [CA-01](completed/CA-01-catalogo-vivo.md) solo en ese caso.
* **Solución:** `src/styles/global.css` y `src/pages/404.astro`. `.site-container` es un contenedor (`container: site / inline-size`) consultado en `em`, así que las reglas responden al tamaño del texto y nunca se aplican con texto normal desde 320 px. Cuando el wordmark y ES/EN no caben juntos, la cabecera pasa a filas (ES/EN, enlaces y controles bajan). Por debajo de 17em de contenido, las filas del catálogo se apilan, la nota baja bajo el título y la ilustración sigue a su contenedor. Sin condición, porque no cambian nada si el contenido cabe: `overflow-wrap: break-word` en el titular y la 404, `max-width: 100%` en el `em` y el botón, y `flex-wrap` en el botón y en la cabecera desde 48rem. Las reglas condicionadas van sin capa porque sustituyen reglas de corte que tampoco la tienen.
* **Evidencia:** sin desbordamiento ni elementos de cabecera superpuestos en la portada ES/EN, Plan B, Receta a medida y la 404, a 320–767 px con texto del 100 al 200 %. Con el ajuste real del navegador (tamaño de letra 32 px), la portada pasa de 178/132 px (320) y 105/59 px (393) a 0. A tamaño normal, 280 capturas (10 anchos, 7 páginas, claro/oscuro) son idénticas píxel a píxel a las de `c12907b`, y las cajas de todos los elementos coinciden en cada ancho de 305 a 1440 px. Solo cambian de 300 a 304 px, por debajo del mínimo de 320 px, donde las filas ya se apilan. `tests/e2e/reflow.spec.ts` lo comprueba en ambos modos y falla contra `c12907b`.
* **Pendiente:** a 768 px, solo con la regla CSS inyectada, la columna del titular de la portada mide lo que su palabra más larga (79 px de desbordamiento). Con el ajuste real del navegador, 768 px usa el diseño móvil y no desborda. Corregirlo cambiaría la columna con texto normal entre 768 y 782 px (ES), así que queda para una decisión aparte. Sopesa: PEND-013.

## PEND-013 — Panel de Sopesa a 320 px con texto al 200 %

Registrado el 2026-12-06 durante PEND-012. Con texto al 200 % a 320 px, `/es/apps/sopesa/` y `/en/apps/sopesa/` desbordan 8 px. La pista de la rejilla de `section.sp-panel` mide 430 px dentro de un contenedor de plataforma de 313 px (393 px) o 256 px (320 px). Afecta a la pregunta, los ejemplos, la lista de opciones y `footer.sp-nav`. Es CSS propio de la miniapp (`src/miniapps/sopesa/app.css`), fuera de la plataforma; requiere su propio cambio aprobado.
