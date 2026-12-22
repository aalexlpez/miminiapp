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

**Revisión FE-02/I4 — 2026-11-18:** consulta lock-only actual: 21 altas/11 moderadas/0 críticas; producción omit=dev: 0. Se mantienen las mismas raíces picomatch/minimatch/Astro y package/lockfile idénticos a la base. Los recuentos reflejan la respuesta de auditoría en cada consulta, no nuevas dependencias introducidas. El cambio se limita a UI/canvas, sin globs no confiables, herramientas o controles nuevos; conserva la deuda no bloqueante solicitada por el propietario y el seguimiento mensual, sin volver a solicitar la misma excepción. El alcance y evidencia están en [FE-02](completed/FE-02-plan-b-seleccion-y-marca.md).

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

## PEND-012 — E2E inestable de Receta a medida en celular

Registrado el 2026-12-09 durante [MF-01](completed/MF-01-minifoto.md).

* **Qué pasó:** en el primer intento del flujo «Staging» de la PR #64 (ejecución 47350959132), falló en `chromium-mobile` la prueba «shows the measuring cup and keeps the mobile summary and first two ingredients in view» (`src/miniapps/receta-a-medida/tests/candidate.spec.ts`). El resumen `.rm-adjustment` quedó en y = −16 px. La prueba pasó en el CI de la PR, en local (80 de 80 repeticiones) y al reejecutar el trabajo. Volvió a fallar en el primer intento del despliegue de la PR #65 (ejecución 48277139754, 2026-12-09), esta vez en `chromium-desktop` (la prueba fija su propio tamaño de celular) y con el mismo desplazamiento de −16,2 px. Son dos de los diez últimos despliegues de staging, ambos en las dos últimas fusiones; cada fallo retrasa el despliegue y obliga a reejecutar.
* **Diagnóstico probable:** `showResult()` (`src/miniapps/receta-a-medida/App.tsx`) pliega el editor con una animación. Después desplaza el panel con `scrollIntoView` en el siguiente fotograma. La prueba mide las posiciones justo después del clic, sin esperar a que terminen el desplazamiento y el plegado. Con una máquina de CI cargada, la altura que se pliega puede mover el resumen después del desplazamiento.
* **Propuesta:** decidir primero si en un celular lento la persona puede ver el resumen cortado. Si puede, es un defecto de la miniapp: volver a situar el panel cuando termina el plegado. Si no, basta con que la prueba espere a que la posición se estabilice (`expect.poll`). Toca Receta a medida, fuera de MF-01. Requiere la autorización del propietario.
* **Estado:** resuelto el 2026-12-09. A «¿Fusiono la PR #67 y empiezo a corregir PEND-012 y PEND-013 en ese orden?» el propietario responde «vamos a ello».
  - **Causa confirmada:** midiendo cada fotograma tras «Ver ajuste», el navegador pinta siempre un fotograma con el resumen en y = −16,2 px antes de desplazarse. Era el mismo valor del fallo en CI. Lo veía también la persona, como un salto breve. El desplazamiento se hacía en el fotograma siguiente (`requestAnimationFrame`), y la prueba fallaba cuando medía justo en ese fotograma.
  - **Corrección:** en la miniapp, no en la prueba. El panel se desplaza en un `useLayoutEffect`, antes de pintar, y el resumen ya no sale de la pantalla en ningún fotograma, ni con la CPU ralentizada seis veces.
  - **Prueba:** la E2E comprueba además cada fotograma pintado durante un segundo. Con el código anterior falla siempre (3 de 3, con −16,2 px); con la corrección pasa 40 de 40.

## PEND-013 — La cabecera de la plataforma desborda con texto al 200 %

Registrado el 2026-12-09 durante [MF-01](completed/MF-01-minifoto.md) (I5).

* **Qué pasó:** con el tamaño de texto al 200 %, la cabecera común desborda horizontalmente: 7 px en las páginas de miniapp y 188 px en el inicio. Ya ocurre en `staging`, antes de Minifoto. La herramienta de Minifoto refluye sin desplazamiento lateral; lo comprueba su E2E.
* **Criterio afectado:** reflujo sin desplazamiento horizontal (WCAG 1.4.10) y los criterios FE de la [norma frontend](../standards/FRONTEND.md).
* **Propuesta:** corregir la cabecera de la plataforma, que permita saltos de línea o compacte la navegación con texto grande, y añadir una E2E de plataforma con texto al 200 % en inicio y en una miniapp. Toca componentes compartidos, fuera de MF-01. Requiere la autorización del propietario.
* **Estado:** resuelto el 2026-12-09. A «¿Fusiono la PR #67 y empiezo a corregir PEND-012 y PEND-013 en ese orden?» el propietario responde «vamos a ello».
  - **Diagnóstico corregido:** midiendo cada elemento con el texto al 200 %, el desborde tenía dos orígenes.
    - En la cabecera, el logotipo se salía 7 px a 393 px y se montaba sobre «ES / EN». Desde 768 px, la navegación y los controles se salían hasta 89 px.
    - Los 188 px del inicio no eran de la cabecera: los causaban la palabra «herramientas.» del título y, en menor medida, el texto junto al catálogo, las tarjetas, el botón principal y la ilustración a 320 px.
  - **Corrección, solo CSS:**
    - El logotipo, el botón principal y la ilustración no superan el ancho disponible.
    - Desde 768 px la cabecera pasa de línea en lugar de salirse.
    - La palabra destacada del título se parte solo si no cabe, y en la vista de dos columnas no ensancha su columna más allá de la pantalla.
    - El texto junto al título del catálogo baja de línea cuando la sección mide menos de 15 em del texto, lo que solo ocurre con el texto grande.
    - Las tarjetas parten un nombre largo antes que salirse.
  - **Sin cambios con el texto normal:** 40 capturas antes y después, en claro y oscuro, a 320, 393, 768, 1024 y 1440 px, en el inicio ES/EN, Minifoto y Receta a medida, son idénticas píxel a píxel.
  - **Prueba:** una E2E de plataforma recorre el inicio y la página de una miniapp con el texto al 200 %, de 320 a 1440 px, y comprueba que no hay desplazamiento lateral. Con el CSS anterior falla en el perfil de escritorio desde 320 px; en el de celular la emulación ajusta la página al contenido, así que no lo detecta.

## PEND-014 — Bloqueos de LaLiga a IP de Cloudflare

Registrado el 2026-12-09. El 2026-12-04 el propietario no pudo abrir staging desde España: `ERR_ECH` en el escritorio y la página de bloqueo de LaLiga con datos móviles. Las caídas no son un fallo del Worker; las causa el bloqueo de IP compartidas de Cloudflare en días de partido.

* **Riesgo:** afecta a staging y afectará a producción, al menos hasta el final de la temporada 2026/27.
* **Investigación:** [comparación de alternativas](../design-docs/bloqueos-laliga-cloudflare.md). Recomienda mantener el alojamiento actual y que el propietario decida antes de autorizar producción. Si el riesgo no es aceptable, propone un dominio propio y un espejo en otro proveedor mediante un ADR nuevo.
* **Decisión:** corresponde al propietario. Mientras no haya un ADR aprobado, rige ADR-MMA-004.

## PEND-015 — E2E intermitente del arranque de la portada

Registrado el 2026-12-10 durante [CC-01](completed/CC-01-cuentas-claras.md), a petición del propietario («Si, deja el registro de la prueba que falla»).

* **Qué pasó:** en I1 de CC-01 (2026-12-09), `npm run verify` falló una vez en la E2E de plataforma «fails closed with a blocked module or observer initialization failure» (`tests/e2e/creative-playground.spec.ts`), en el perfil de celular: la portada tenía 16 animaciones donde la prueba espera 0. Repetida 40 veces sobre el mismo build, falló 1, esta vez en el perfil de escritorio. No depende de Cuentas claras: en ese momento la miniapp no estaba registrada y el `dist` no contenía nada de ella. No ha vuelto a aparecer en las ejecuciones completas posteriores de CC-01 (I1 a I6).
* **Diagnóstico probable, sin confirmar:** la prueba cuenta `document.getAnimations()` justo después de la carga. En el caso «initialization», o en el «blocked» si la política de seguridad llega tarde, alguna animación CSS de la portada puede arrancar antes de que la página quede en su estado sin movimiento, y el recuento depende del momento en que mide la prueba.
* **Propuesta:** reproducirla con repeticiones y la CPU ralentizada, midiendo cada fotograma como en PEND-012, y decidir si es un defecto de la portada (animaciones que arrancan sin `motion-ready`) o solo de la prueba (esperar a un estado estable). Toca la plataforma, fuera de CC-01. Requiere la autorización del propietario.
* **Estado:** pendiente.

## PEND-016 — Montos limitados y otro gasto en Cuentas claras

Registrado el 2026-12-10, tras la aceptación de [CC-01](completed/CC-01-cuentas-claras.md), al probar el propietario `staging`.

* **Qué pasó:** el botón «+» junto al monto añadía un «+» al campo (servía para sumar, como en `350+120`) y, al guardar sin el segundo número, salía «Escribe un monto, por ejemplo 1234,50.». El propietario entendió que no se podían agregar varios gastos; sí se podía, pero «Agregar gasto», con borde y junto a «Ver pagos», pasaba desapercibido. Además, el campo de monto admitía cualquier texto y solo lo validaba al guardar: «Necesito campos que estén limitados a lo que debería escribirse».
* **Decisión:** el propietario aprueba las tres propuestas recomendadas: quitar el botón «+» y las sumas; limitar el campo a dígitos y una marca decimal con hasta dos decimales; y «+ Agregar otro gasto» con el aviso «Gasto guardado.» y el foco en ese botón. [Ficha v05](../product-specs/cuentas-claras.md).
* **Plan:** corrección sin ExecPlan, localizada en `src/miniapps/cuentas-claras/`, reversible y verificable en un ciclo corto, como PEND-012 y PEND-013. Rama `fix/cc-montos`, aprobada por el propietario; PR a `staging`, que se fusiona cuando el propietario lo indica.
* **Corrección:** `e69fa9f`.
  - `typedAmount` limpia cada campo de monto (cuenta, propina fija y gasto) mientras se escribe o se pega: solo deja dígitos y una marca decimal con hasta dos decimales. El punto y la coma valen como marca y se muestran con la del idioma. Con tres dígitos o más después de una marca, la marca era de miles y se quita.
  - Sin botón «+» ni sumas: `+` ya no es un número. `legacySum` convierte en su total las sumas guardadas antes («350+120» pasa a «470»; «12,5+3», a «15,50»).
  - En Varios gastos, «+ Agregar otro gasto» queda en una línea, y en el celular ocupa su propia fila sobre «Ver pagos». Al guardar un gasto nuevo aparece «Gasto guardado.» junto al total y el foco pasa a ese botón.
* **Pruebas:** unitarias de la limpieza del campo (18 casos), de las sumas guardadas y de la lectura sin sumas; componentes del campo sin «+», del aviso y del foco; E2E ES/EN que escriben «ab+60.000» con el teclado y obtienen «60000». Capturas locales a 393 × 851, en claro y oscuro, sin errores de consola. `npm run verify` en verde en `e69fa9f`: 939 unitarias, 112 de componentes y 359 E2E (25 omitidas), integración, publicación selectiva y promoción; `astro check`, lint y formato sin errores, avisos ni sugerencias.
* **Estado:** corregido en `fix/cc-montos`; pendiente de que el propietario indique la fusión en `staging` y lo revise.


## PEND-017 — Datos del titular y revisión legal de LG-01

Registrado el 2026-12-10 al preparar [LG-01](completed/LG-01-privacidad-y-aviso-legal.md). El propietario elige construir las páginas con marcadores («Marcadores pendientes») y crear un correo dedicado («Crearé uno dedicado»).

* **Qué falta:**
  - nombre o razón social, NIF y domicilio del titular, que pide el art. 10 de la LSSI-CE, y el correo de contacto. Aparecen como `[PENDIENTE: …]` en las páginas de Privacidad y Aviso legal;
  - la fecha de publicación de ambas páginas;
  - el dominio público.
* **Comprobaciones fuera del repositorio:**
  - en el panel de Cloudflare, que Web Analytics y las funciones de bots que ponen cookies estén desactivadas; si alguna está activa, la página de Privacidad deja de ser cierta;
  - revisión de los textos por un profesional antes de producción (recomendada).
* **Bloqueo:** LG-01 no se promueve a producción mientras queden marcadores. En `staging` los marcadores se ven a propósito.
* **Responsable:** propietario de MiMiniApp.
* **Decisión del titular (2026-12-11):** tras conocer que el art. 10 de la LSSI-CE pide nombre, NIF, domicilio y correo si la web es una actividad económica, y las alternativas (domicilio profesional o sociedad), el propietario decide publicar solo «Alexander López aalexlpez@gmail.com Zaragoza. Solo eso». Se publican nombre, correo y ciudad («Zaragoza, España»), sin NIF, domicilio ni sitio web. El texto deja de citar el art. 10, porque los datos no lo cubren completo. El riesgo de no publicar NIF ni domicilio queda aceptado por el propietario mientras no haya ingresos; si empieza la monetización, se revisa con un domicilio profesional o una sociedad.
* **Estado:** parcialmente resuelto. Faltan la fecha de publicación (se fija al promover a producción), el dominio, la revisión del panel de Cloudflare y la revisión profesional recomendada.

## PEND-018 — Empezar unas cuentas nuevas desde los pagos

Registrado el 2026-12-18, al revisar el propietario Cuentas claras en `staging` después de [CC-02](completed/CC-02-cuentas-claras-correcciones-adversariales.md).

* **Qué pasó:** en el paso de pagos no había forma de empezar un cálculo nuevo: «No hay una forma clara de volver al inicio, de reiniciar un nuevo calculo. No hay forma de resetear la información por ningun lado, debo ir al home, entrar en cuentas claras nuevamente y darle al boton "empezar nuevas cuentas"». La única acción estaba en el paso 1, «Borrar estas cuentas», a tres toques de «Atrás».
* **Decisión:** entre tres ubicaciones (al final de los pagos, arriba en todos los pasos, o un botón solo al quedar a mano), el propietario elige la recomendada, «Al final de los pagos»: el enlace «Empezar unas nuevas» debajo de la lista, que borra al instante como al regresar, con «Deshacer» durante seis segundos de vuelta a los pagos, y no aparece en los ejemplos. [Ficha v07](../product-specs/cuentas-claras.md).
* **Plan:** corrección sin ExecPlan, localizada en `src/miniapps/cuentas-claras/`, reversible y verificable en un ciclo corto, como PEND-016. Rama `claude/cc-empezar-nuevas`, desde `staging` en `4f4c098`, aprobada por el propietario con la misma respuesta; PR a `staging` cuando el propietario lo indique.
* **Corrección:** `c7298ce`, con la prueba ajustada en `478edaf`.
  - En el paso de pagos, debajo de la lista, el enlace «Empezar unas nuevas» (EN «Start new ones») usa el mismo borrado que al regresar: quita la clave al instante, lleva a «¿Quiénes estaban?» y muestra «Empezaste unas cuentas nuevas.» con «Deshacer».
  - «Deshacer» vuelve a escribir las cuentas, regresa a los pagos y deja el foco en el enlace.
  - En los ejemplos no aparece: ahí sigue «Salir del ejemplo».
* **Pruebas:**
  - Una de componentes recorre borrar y deshacer desde los pagos. Antes de la corrección falló porque no existía el botón.
  - Otra de componentes comprueba que en el ejemplo no está el enlace.
  - Una E2E en computadora y en el celular contó 0 enlaces antes de la corrección. Después, comprueba que la clave falta al instante y vuelve con «Deshacer» a los mismos pagos. También que, a los 6 s, una recarga abre el paso 1 sin cuentas.
  - En la primera corrida completa, esa E2E falló en el celular: el clic deja el puntero donde aparece «Deshacer», que espera mientras el puntero está encima (ficha v06). Sin mover el puntero, falló 2 de 15 veces; moviéndolo antes de que corra el tiempo, pasó 30 de 30.
* **Revisión visual:** capturas locales a 1280 × 834 en oscuro, a 393 × 851 y a 320 × 568, con nombres sintéticos. Sin desplazamiento lateral, con el enlace de 48 px de alto y sin errores de consola.
* **Verificación:** `npm run verify` en verde sobre `478edaf`:
  - `astro check`, ESLint y Prettier sin errores;
  - 1031 pruebas unitarias y 115 de componentes;
  - 460 E2E en verde y 54 omitidas, las de un solo tamaño de pantalla;
  - integración, publicación y promoción en verde.
* **Integración:** el propietario pide «Subir a staging». La [PR #84](https://github.com/aalexlpez/miminiapp/pull/84) se fusiona en `staging` el 2026-12-18 con `quality` en verde (`21202ec`), y el despliegue a staging termina en verde.
* **Comprobación en staging:** con nombres sintéticos, en la computadora y en el celular, el enlace aparece una vez en los pagos. Al tocarlo, la clave falta y se abre «¿Quiénes estaban?». «Deshacer» devuelve «Beto le paga $50 a Ana», la clave y el foco en el enlace. Si no se deshace, después de 6,5 s una recarga abre el paso 1 sin cuentas. En inglés aparece «Start new ones», y en el ejemplo no hay enlace. Sin errores de consola, respuestas 4xx ni pedidos fuera del sitio.
* **Estado:** resuelto el 2026-12-18. A «¿Aceptas CC-02 y este cambio tras probarlos en staging?» el propietario responde «Acepto ambos». Producción no está autorizada.

## PEND-019 — La plataforma de producción no se actualiza

Registrado el 2026-12-22, al documentar el circuito en la [guía de producción](../guides/production.md).

* **Qué pasa:** `soycerobytes/miminiapp` tiene la plataforma del 2026-11-24 y su control `quality` rechaza cualquier archivo que no sea de la miniapp elegida o del catálogo. No hay en la parte pública una vía para actualizar portada, cabecera, pie, estilos, páginas comunes o dependencias.
* **Efectos:**
  - faltan Privacidad, Aviso legal y Créditos, que [PROD-15](../product-specs/index.md#criterios-observables-del-producto) exige en producción. `check-build.mjs` también rechazaría esas páginas, porque su lista solo admite portada, 404 y miniapps;
  - el catálogo es el antiguo: sin los iconos de cada miniapp, sin las filas de CA-01 y sin la etiqueta «Nueva»;
  - faltan las correcciones comunes posteriores, como el texto al 200 % (PEND-013).
* **Evidencia:** comparación de producción en `1abce66` con staging en `eb8d943`. Con los controles de producción, en local, añadir Plan B se acepta. Añadirlo junto con un cambio en el pie, en `package.json` o con las páginas legales se rechaza: «The proposal changes files outside the selected miniapps.»
* **Límite:** el repositorio de control no se pudo leer. Puede tener una vía que no se ve desde fuera; `initialize_rehearsal` es la candidata a revisar.
* **Propuesta:** añadir un tipo de propuesta de plataforma, firmado y revisado aparte, en el repositorio de control y en los controles de producción. Como el catálogo está vacío, conviene usarlo antes de la primera miniapp. Requiere decidir [ADR-MMA-032](../design-docs/index.md#adr-mma-032--publicación-desde-un-repositorio-de-control) y un ExecPlan.
* **Responsable:** propietario de MiMiniApp.
* **Estado:** pendiente. Bloquea la primera publicación mientras PROD-15 siga vigente.

## PEND-020 — MimoPDF no compila en producción

Registrado el 2026-12-22, junto con PEND-019.

* **Qué pasa:** MimoPDF (`taller-pdf`) usa `pdfjs-dist` y `pdf-lib`, que no están en el `package.json` de producción, y el circuito no permite añadirlos.
* **Evidencia:** en local, con Node 24.22.2 y npm 11.19.1, sobre producción en `1abce66` y las miniapps de staging en `eb8d943`. El build falla con «Rolldown failed to resolve import "pdfjs-dist"». Plan B, Receta a medida, Sopesa, Minifoto y Cuentas claras compilan por separado y juntas; sus páginas en español cargan sin errores de consola. No se repitieron sus pruebas funcionales sobre la plataforma de producción.
* **También falta:** los textos de `public/licenses/` son recursos compartidos, así que tampoco llegarían con la miniapp.
* **Propuesta:** resolverlo con la propuesta de plataforma de PEND-019. Hasta entonces, no elegir `taller-pdf` en el workflow.
* **Estado:** pendiente. Solo bloquea MimoPDF.

## PEND-021 — Cerrar el flujo de publicación anterior

Registrado el 2026-12-22, junto con PEND-019.

* **Qué pasa:** el repositorio de producción actual (ID 1470909606, un solo commit del 2026-11-24 y ninguna PR) sustituye al que usaron I-03 y PS-01 a PS-03 (ID 1455524397). Los informes de esos planes son historia: sus enlaces a PR y ejecuciones de producción pueden no abrir.
* **Por decidir:** el destino de [PS-03](active/PS-03-instalacion-selectiva-catalogo-vacio.md), que sigue `En curso` sobre una instalación que ya no existe. Se recomienda cancelarlo y enlazar ADR-MMA-032; solo puede hacerlo el propietario.
* **Por limpiar, tras esa decisión:** `test:promotion` y las fixtures de `tests/fixtures/selective-controls/` comprueban los controles anteriores. Pasan en `npm run verify`, pero no dicen nada del circuito actual. Conviene retirarlas o sustituirlas por los controles vigentes.
* **Por comprobar en la configuración:**
  - en GitHub, que `main` de `soycerobytes/miminiapp` exige PR y `quality`;
  - en Cloudflare, que el comando de build es `npm run build` y no el que preveía PS-03, cuyos scripts ya no existen;
  - en Cloudflare, que el comando de despliegue es `wrangler versions upload` con la configuración `deploy/cloudflare/production.jsonc`.
* **Responsable:** propietario de MiMiniApp.
* **Estado:** pendiente. Las tres comprobaciones se hacen antes de la primera publicación.
