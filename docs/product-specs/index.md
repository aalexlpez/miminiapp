# MiMiniApp — definición del producto

**Nombre:** MiMiniApp (provisional).
**Fase:** plataforma e I-03 aceptados. Plan B (PB-01, FE-01 y FE-02) y Receta a medida (RM-01 y RM-02) integradas en staging y aceptadas por el propietario el 2026-12-09, con las pruebas en dispositivos físicos como límite declarado. Ficha v08 de Plan B, ADR-MMA-024 y CAT-09/ADR-MMA-025 implementadas. La plataforma y Plan B están en producción desde el 2026-12-29, con autorización del propietario; ninguna otra miniapp está autorizada para producción.
**Estado de la definición:** Aprobada.
**Responsable de aprobación:** Propietario de MiMiniApp (rol identificado).
**Aprobación canónica:** 2026-11-04, por el propietario, mediante «Bloque A: definición canónica del producto MiMiniApp». No autoriza implementación.
**Última actualización:** 2026-12-30 (CAT-09: la etiqueta «Nueva» deja de caducar).

## Procedencia y alcance de esta definición

Traslado documental del [dossier v1.2](../references/MiMiniApp_Inicio_Proyecto_Harness_IA_v1.2.md), secciones 4 y 6. El dossier reporta requisitos ya acordados y propuestas abiertas; se conserva esa distinción como evidencia aportada. La definición se preparó en Borrador y pasa ahora a `Aprobada` por la indicación humana expresa del Bloque A del 2026-11-04, no por incorporar el dossier. Esta aprobación no autoriza implementación. La [auditoría de preparación](../reports/i00/onboarding-audit.md) distingue lo comprobado de lo pendiente.

## Propósito

Construir una plataforma web pública y bilingüe con una colección creciente de **miniapps**: calculadoras, utilidades de trabajo, herramientas cotidianas, experimentos científicos, juegos y experiencias interactivas, sin limitarse a un nicho.

Sostener un ciclo de producto y contenido audiovisual: aproximadamente una miniapp nueva por semana, un vídeo principal y una o dos piezas adicionales para TikTok, Instagram Reels y YouTube Shorts. La herramienta debe conservar utilidad y fiabilidad después de la grabación. El ritmo es orientativo y nunca justifica publicar defectos conocidos.

## Usuarios y contexto

Público general, con acceso móvil esperado desde redes sociales. El escritorio es una experiencia de primera clase, especialmente para productividad. La disponibilidad estimada del propietario es de 11–15 horas semanales para programación, pruebas, guion, grabación, edición y comunidad.

## Resultado esperado

Un catálogo navegable en español e inglés, con URLs propias y compartibles para cada miniapp publicada. Cada herramienta debe ofrecer un resultado correcto, explicable y demostrable, con un ejemplo reproducible y restablecimiento rápido cuando proceda.

Durante desarrollo el catálogo puede estar vacío, sin anunciar herramientas inexistentes. El objetivo de lanzamiento requiere al menos una miniapp real validada. El propietario selecciona Plan B el 2026-11-16; el número final de miniapps de lanzamiento sigue abierto. Tras integrar I4, se prepara I5 y se autoriza expresamente el registro de Plan B en la candidata, integrado en staging por PR #24 y con revisión técnica I6 autorizada; siguen pendientes las comprobaciones físicas y la aceptación final.

## Alcance inicial

Requisitos trasladados del dossier y aprobados canónicamente por el propietario dentro del Bloque A el 2026-11-04:

| ID | Requisito trasladado |
| --- | --- |
| PROD-01 | Catálogo público y enlace estable por miniapp. |
| PROD-02 | Libertad temática, equilibrando utilidad y atractivo audiovisual. |
| PROD-03 | Español e inglés completos desde lanzamiento, incluidos errores y metadatos. El español visible es latinoamericano neutro: trato de tú, vocabulario comprensible en México, Centroamérica, el Caribe y Sudamérica, sin modismos de España ni regionalismos de un país concreto, y comillas “ ”. Incluye interfaz, errores, etiquetas accesibles, metadatos y salidas generadas. Reglas y glosario en la [norma de idioma](../standards/LANGUAGE.md). Enmienda aprobada el 2026-12-02 (ES-01). |
| PROD-04 | Sin cuentas, registro, sesiones de producto ni suscripciones iniciales. |
| PROD-05 | Sin backend, base de datos ni servicios externos por defecto. |
| PROD-06 | Persistencia local opcional en el dispositivo, sin sincronización. |
| PROD-07 | Cualquier API, almacenamiento remoto o servidor se evalúa y aprueba por separado. |
| PROD-08 | Ejemplos demostrables y reproducibles, con restablecimiento rápido. |
| PROD-09 | Diseño mobile-first y experiencia de escritorio cuidada. |
| PROD-10 | Objetivo de repositorio público y contribuciones por PR, con integración por mantenedores. La visibilidad actual no se ha verificado. |
| PROD-11 | Sugerencias iniciales por comentarios en redes y gestión manual. |
| PROD-12 | Posible evolución a monetización/SaaS, sin construir ahora esa infraestructura. |
| PROD-13 | Lanzamiento condicionado por calidad; cantidad inicial sin cerrar. |
| PROD-14 | Primera miniapp aplazada en la base inicial; Plan B seleccionada el 2026-11-16, con ficha aprobada e I1–I5 integradas en staging; PB-01 aceptado el 2026-12-09 tras la revisión del propietario en staging, con las pruebas en dispositivos físicos como límite declarado. |
| PROD-15 | Páginas institucionales en español y en inglés: **Privacidad**, **Aviso legal y términos de uso** y **Créditos y licencias**, enlazadas desde el pie de todas las páginas. Ninguna exige aceptar nada ni muestra banners o ventanas emergentes. Los datos del titular se completan antes de publicar en producción. Enmienda aprobada el 2026-12-10 (LG-01). |
| PRIV-01 | **Principio de privacidad.** (1) Lo que la persona escribe, elige o sube en una herramienta se procesa en su navegador y no sale del dispositivo, salvo por una acción explícita suya (exportar, compartir, abrir un servicio externo). (2) La medición del uso no usa cookies ni almacenamiento del dispositivo, nunca incluye contenido de las herramientas y se describe en la página de Privacidad, con proveedor y datos procesados. El proveedor es Cloudflare Web Analytics, solo en producción (ADR-MMA-012). (3) Los textos públicos describen lo que se procesa de verdad, incluido el alojamiento, y no prometen “cero datos”. (4) La tabla de almacenamiento del navegador publicada coincide con el código. Enmienda aprobada el 2026-12-10 (LG-01). Punto 2 actualizado el 2026-12-24. |

El MVP aprobado comprende portada, catálogo, páginas por miniapp, contenido y metadatos ES/EN, selector de idioma, interfaz responsive, ejemplos de demostración, enlaces reales a redes/GitHub y, desde la enmienda del 2026-12-10, las páginas de Privacidad, Aviso legal y términos, y Créditos (PROD-15). Prefijos `/es/` y `/en/`, español predeterminado y slugs estables están aprobados en ADR-MMA-016 del [registro de decisiones](../design-docs/index.md), junto con la separación/validación de traducciones. Las canónicas/hreflang absolutas quedan diferidas hasta disponer de origen público aprobado; Cloudflare se verificará en I-03.

Quedan fuera perfiles, login, pagos, administración, votaciones, formularios internos de ideas, backend, bases de datos, notificaciones, IA como servicio, sincronización, recomendaciones, APIs con claves privadas, seguimiento individual y comentarios propios.

## Criterios observables del producto

| ID | Resultado esperado para la implementación futura |
| --- | --- |
| CAT-01 | Portada con descripción veraz y acceso al catálogo y herramientas que existan. |
| CAT-02 | Acceso directo ES/EN y cambio de idioma conservando la miniapp equivalente. |
| CAT-03 | URLs estables, metadatos traducidos y 404 real para slugs inexistentes. |
| CAT-04 | Los borradores no aparecen en catálogo, navegación pública ni sitemap. |
| CAT-05 | Funciones esenciales sin cuenta, pago ni envío de datos al servidor. |
| CAT-06 | Móvil y escritorio utilizables, sin recortes ni scroll horizontal accidental. |
| CAT-07 | Objetivo de catálogo estático generado en build, sujeto a la decisión técnica correspondiente. |
| CAT-08 | Enlaces reales a GitHub/redes; sin simular comunidad o funciones inexistentes. |
| CAT-09 | Catálogo en filas: cada herramienta es una fila enlazada con su icono, nombre, categoría y una frase de utilidad permanente, en dos columnas en la computadora y una en el móvil, sin botón de información. Iconos de una misma familia con contraste ≥ 3:1 en ambos temas; en oscuro, sobre una placa clara. Movimiento propio según el [ExecPlan CA-01](../exec-plans/completed/CA-01-catalogo-vivo.md). Enmienda aprobada por el propietario el 2026-12-03 («La opción uno»), que sustituye la versión compacta del 2026-11-18; Plan B conserva la imagen suministrada sin reinterpretarla. **Etiqueta «Nueva»** (enmienda aprobada por el propietario el 2026-12-03: «Me había gustado el badge de aplicación nueva… ¿puede variar automáticamente?», con las opciones «Destacada arriba» y «La más reciente, 30 días»): la última herramienta publicada según `publishedAt` encabeza el catálogo en una fila destacada de ancho completo con la etiqueta lima «Nueva» / «New»; al publicar otra, la etiqueta pasa a ella. Ajuste pedido por el propietario el mismo día («que sea un poco más llamativo, quizá con ángulo y animación recursiva con incremento de tamaño, como si estuviese titilando, no parpadeando, sino creciendo y reduciendo»): la etiqueta va inclinada y crece y se reduce en bucle mientras está a la vista; se detiene con el botón de pausa y, con movimiento reducido, queda quieta e inclinada. Al verla en staging, el propietario la corrige («No, pero no queda bien. Solo la giraste y hiciste parpadear. Yo creo que mejor quedaría en una esquina… como si fuese una oferta nueva»): pasa a ser una pegatina «NUEVA» sobre la esquina superior izquierda de la fila, que asoma fuera de ella, con un pulso que crece, se asienta y reposa, y un brillo que la cruza. **La etiqueta no caduca** (enmienda aprobada por el propietario el 2026-12-30: «quitale la fecha de caducidad. Siempre la app más reciente que diga "nueva"»): siempre la lleva la herramienta publicada más reciente. Antes duraba 30 días. |

Cada miniapp se definirá con la [ficha funcional](miniapp-template.md) antes de implementar: entradas, resultados esperados independientes, errores, límites, privacidad, idiomas, demo, pruebas y exclusiones. El diseño debe permitir grabar una interacción auténtica y legible en vertical sin convertir la web en una interfaz exclusiva para vídeo. El equipo de grabación no pertenece al runtime.

Añadir o corregir una miniapp no debe romper las existentes ni exigir alterar sus cálculos. Esa independencia funcional se demostrará con las regresiones pertinentes, además de la separación estructural de módulos.

## Restricciones conocidas

No se adoptan tecnologías, servicios o automatizaciones por trasladar estos requisitos. Las excepciones al procesamiento local y los cambios de alcance requieren la decisión y autorización correspondientes. Marca y dominio son provisionales; `miminiapp.com` no implica propiedad ni disponibilidad.

La política de pruebas local y los límites de seguridad aprobados, junto con los diseños remotos todavía propuestos, se detallan en [calidad](../standards/QUALITY_SCORE.md), [frontend](../standards/FRONTEND.md), [seguridad](../standards/SECURITY.md) y [fiabilidad](../standards/RELIABILITY.md). El informe de ejecución distingue la parte local ya implementada de los objetivos de producto/remotos todavía futuros; las comprobaciones actuales no son certificaciones de todo el producto.

## Cuestiones pendientes

* La definición ya está aprobada por su responsable identificado por rol; cualquier cambio material posterior requiere nueva aprobación canónica.
* Para I-01 los ADR y el plan están aprobados y la ejecución está autorizada; la validación requerida con Chromium 156 fijado está completada y el resultado fue Aceptado expresamente por el propietario el 2026-11-05 y el plan está archivado. Los restantes ADR/iteraciones conservan sus propios estados.
* I-02 está Aceptado tras su ejecución autorizada y verificación; el [informe](../reports/i02/execution.md) traza sus 14 criterios y evidencias. El propietario registra su aceptación expresa el 2026-11-05, tras revisar personalmente las capturas reales de escritorio y móvil. No autoriza I-03, infraestructura, miniapps reales ni acciones de publicación.
* Plan B seleccionada como primera miniapp; la cantidad de lanzamiento sigue pendiente. No altera la aceptación del catálogo inicialmente vacío de I-02.
* Resolver licencia y titularidad antes de presentar el producto como software con licencia abierta.
* Confirmar marca, redes y dominio; compra y DNS requieren instrucción expresa.
* Verificación local de versiones, pruebas y Chromium completada para I-01; aceptada expresamente por el propietario el 2026-11-05. Se mantiene el seguimiento de once incidencias moderadas de desarrollo en PEND-007. CI/CD y ampliación a otros motores pertenecen a sus iteraciones posteriores.
* Provisionar accesos Cloudflare/GitHub con mínimo privilegio cuando se autorice infraestructura.
* Skills aplazadas al final, como [tarea pendiente](../exec-plans/tech-debt-tracker.md); no son requisito para esta preparación documental.

## Criterios para aprobar la definición

La definición está preparada para aprobación cuando:

* identifica al responsable de aprobación;
* expresa el propósito, los usuarios y un resultado observable;
* delimita el alcance inicial y las exclusiones que puedan evitar interpretaciones materiales distintas;
* registra las restricciones conocidas;
* resuelve las cuestiones que podrían cambiar el resultado, el alcance o los criterios de aceptación, o documenta explícitamente por qué pueden aplazarse;
* permite reconocer mediante evidencia si el primer resultado útil cumple lo esperado.

No es necesario decidir durante la definición el stack, la arquitectura ni los detalles locales de implementación. Como regla de desempate, existe información suficiente cuando dos equipos razonables podrían proponer soluciones distintas en sus detalles, pero coincidirían en el resultado esperado, sus límites y la forma de aceptarlo.

## Aprobación canónica para I-01

El propietario aprueba expresamente los bloques A/B/C del [paquete consolidado](../design-docs/i01-approval-proposal.md) el 2026-11-04. El Bloque A aprueba el contenido completo de esta definición; los bloques B/C se reflejan en el registro técnico y el plan I-01. La aprobación no autorizaba por sí misma ejecución; el propietario la autoriza después expresamente y su progreso se registra en el plan.

Se ha contrastado el contenido actual con las decisiones de MiMiniApp trasladadas del dossier: se mantienen propósito, usuarios, ES/EN, client-first, móvil/escritorio, demo, ritmo flexible, alcance y exclusiones. No se elige una miniapp ni se incorpora una función nueva. Licencia, dominio, primera miniapp, analítica e infraestructura siguen diferidos expresamente; no bloquean la preparación de la base local. Aprobar la definición no autoriza por sí mismo su implementación.

## Primera miniapp: Plan B

**En producción — 2026-12-29:** el propietario autoriza publicar Plan B con toda la plataforma («Hoy es el día para subir plan B a producción»), fusiona la publicación y activa la versión. Ese mismo día acepta el resultado. Sustituye la condición del 2026-11-23 y los «sin autorizar» de los párrafos siguientes, solo para Plan B y la plataforma. Decisión, comprobaciones y límites: [publicación de la plataforma con las miniapps elegidas](../design-docs/index.md#publicación-de-la-plataforma-con-las-miniapps-elegidas).

**Condición expresa del propietario, 2026-11-23 (sustituida el 2026-12-29):** Plan B no está en producción y no se autoriza publicarla. PS-01 prepara y prueba únicamente el selector de releases, con catálogo vacío y miniapps sintéticas. Su estado `published` en el registro sigue habilitando staging; no equivale a aprobación de alta en producción.

El propietario selecciona Plan B y solicita comenzar su primera iteración el 2026-11-16, después de repasar la documentación. La [ficha v06](plan-b.md) queda aprobada como contrato funcional y se autoriza el desarrollo y pruebas locales de I1 del [único plan PB-01](../exec-plans/completed/PB-01-plan-b.md). Después de fusionar PR #19, el propietario autoriza I2 y aprueba su decisión ADR-MMA-021. Tras integrar I1/I2 en la rama estable del plan, el propietario autoriza I3 y aprueba ADR-MMA-020. Recorrido ES/EN y sesión/reset se prueban en copia aislada; tras integrar PR #22, el propietario autoriza I4 el 2026-11-17. Se implementan y prueban salidas locales; matriz física/HTTPS pendientes. Tras integrar PR #23 el propietario solicita comenzar la siguiente iteración: se prepara localmente I5, manteniendo I4 abierta. El propietario responde «Autorizar el registro en la rama candidata»: se incorpora Plan B con rutas ES/EN y carga perezosa, y se repiten pruebas/mediciones. Tras integrar PR #24, el propietario autoriza I6 mediante «listo la ultima iteración, continua». Se revisa el conjunto y se corrigen dos defectos locales; staging acredita la versión integrada I5, no estas correcciones todavía. Pruebas físicas, revisión humana y aceptación siguen pendientes; merge humano e infraestructura sin cambios. Las referencias anteriores al aplazamiento de la primera herramienta describen la base previa a esta selección. El plan conserva seis iteraciones, con regresión global como última y una sola aceptación final.

**Cierre — 2026-12-09:** el propietario revisa Plan B en staging y acepta [PB-01](../exec-plans/completed/PB-01-plan-b.md) y [FE-02](../exec-plans/completed/FE-02-plan-b-seleccion-y-marca.md), con las pruebas en dispositivos físicos como límite declarado. Producción sigue sin autorizar.

**Pruebas adversariales — 2026-12-22:** encuentran cinco fallas en Plan B, confirmadas en local y en staging. El propietario responde «Corregir los cinco»: aprueba la [enmienda v10 de la ficha](plan-b.md#enmienda-v10--aprobada-el-2026-12-22) y el [ExecPlan PB-02](../exec-plans/completed/PB-02-plan-b-correcciones-adversariales.md), y autoriza su ejecución. Se integra en `staging` con la [PR #92](https://github.com/aalexlpez/miminiapp/pull/92), y el 2026-12-23 el propietario acepta PB-02 tras revisarlo («Acepto PB-02»). Producción no está autorizada.

## Siguiente miniapp · Receta a medida

El 2026-11-27, el propietario elige Receta a medida como siguiente miniapp. Aprueba la [ficha v03](receta-a-medida.md) y el [ExecPlan RM-01](../exec-plans/completed/RM-01-receta-a-medida.md), y autoriza la maqueta y la base de comparación de I1. Valida la dirección de pantalla al revisar la maqueta. El 2026-11-29 aprueba la recuperación de sesión de ADR-MMA-026 y autoriza el alta en el catálogo de la rama candidata.

**Cierre — 2026-12-09:** el propietario revisa Receta a medida en staging y acepta [RM-01](../exec-plans/completed/RM-01-receta-a-medida.md) y [RM-02](../exec-plans/completed/RM-02-receta-a-medida-experiencia-movil.md), con las pruebas en dispositivos físicos como límite declarado. Producción sigue sin autorizar.

El 2026-12-22, tras unas pruebas adversariales que pide, el propietario responde «Corregir las seis»: aprueba la [enmienda v05](receta-a-medida.md#enmienda-v05--aprobada-el-2026-12-22) de la ficha y el [ExecPlan RM-03](../exec-plans/completed/RM-03-receta-a-medida-correcciones-adversariales.md), y autoriza su ejecución. Se integra en `staging` con la [PR #89](https://github.com/aalexlpez/miminiapp/pull/89), y ese mismo día el propietario acepta RM-03 tras revisarlo («Acepto RM-03»). Producción no está autorizada.

## Siguiente miniapp · Sopesa

El 2026-12-02, el propietario aporta la [experiencia de Sopesa](sopesa-experiencia.md) y pide al agente completar el resto. Aprueba con «apruebo y autorizo» la [ficha v02](sopesa.md), ADR-MMA-027 y el [ExecPlan SP-01](../exec-plans/completed/SP-01-sopesa.md), y autoriza su ejecución con alta en el catálogo de staging. Producción no está autorizada.

El 2026-12-03, tras revisar SP-01 en staging, el propietario pide una experiencia más pulida y guiada. Ese día, con «apruebo y autorizo», acepta SP-01 como base funcional y aprueba la [experiencia v02](sopesa-experiencia.md), la [ficha v03](sopesa.md) y el [ExecPlan SP-02](../exec-plans/completed/SP-02-sopesa-guiada.md), cuya ejecución autoriza. SP-02 empieza con un prototipo para su aprobación visual. Se publica en `staging` con la [PR #56](https://github.com/aalexlpez/miminiapp/pull/56) y el propietario lo acepta el mismo día («Acepto»); producción no está autorizada.

El 2026-12-21, tras unas pruebas adversariales que pide, el propietario responde «Corregir las tres»: aprueba la [ficha v04](sopesa.md) y el [ExecPlan SP-03](../exec-plans/completed/SP-03-sopesa-correcciones-adversariales.md), y autoriza su ejecución. Corrige tres fallas de «Deshacer». Se integra en `staging` con la [PR #87](https://github.com/aalexlpez/miminiapp/pull/87), y el 2026-12-22 el propietario acepta SP-03 tras revisarlo («I accept SP-03»). Producción no está autorizada.

## Siguiente miniapp · Minifoto

El 2026-12-04, a partir de la [investigación de webs útiles](../references/investigacion-webs-utiles.md) que aporta el propietario, el agente recomienda unir «Foto para trámite» y «Quita la ubicación de tus fotos», y el propietario pide buscar nombres. Descarta «Foto para trámite» («demasiado formal») y los nombres que no dicen que es un compresor; elige **Minifoto** y, en inglés, **Photo Shrinker**. El agente prepara la [experiencia v01](minifoto-experiencia.md), la [ficha v01](minifoto.md) y la propuesta ADR-MMA-028, todas en `Propuesta`. Ese mismo día el propietario las aprueba con «vale, acepto todo lo que propones», junto con D-M1 a D-M5 tal como se recomiendan. Con «si, apruebo y autorizo» aprueba el ExecPlan [MF-01](../exec-plans/completed/MF-01-minifoto.md) y autoriza su ejecución. Al revisar el prototipo pide «Girar», compartir la app o la web tras guardar y etiquetas de medida en una línea, que se registran como enmienda de la ficha; después aprueba el prototipo y autoriza el alta en el catálogo de staging («Aprobado y autorizado»). Tras revisar staging pide puntos en las esquinas del encuadre y la rueda sin Ctrl, y tras una auditoría de controles y cálculos aprueba Q7 y Q8 del cálculo; todo se registra como enmiendas de la ficha. El 2026-12-09, con «Si, haz todo lo que me recomiendas. Acepto», acepta MF-01 una vez desplegado en staging ([PR #65](https://github.com/aalexlpez/miminiapp/pull/65)). Producción no está autorizada. El 2026-12-17, tras unas pruebas adversariales que pide, responde «Corregir las nueve»: aprueba y autoriza el ExecPlan [MF-02](../exec-plans/completed/MF-02-minifoto-correcciones-adversariales.md), con nueve correcciones dentro de la ficha y sin cambios de alcance. El 2026-12-21, tras revisarlo en `staging`, acepta MF-02 («acepto MF-02»).

## Nueva miniapp · Cuentas claras

El 2026-12-02, el propietario identifica Cuentas claras como nueva miniapp y pide una rama desde `staging`. La [ficha funcional](cuentas-claras.md) y el [ExecPlan CC-01](../exec-plans/completed/CC-01-cuentas-claras.md) quedan en `Borrador` para revisión. El 2026-12-09 el propietario asigna el plan a Claude Code, que revisa ambos documentos contra `staging` y prepara la ficha v02, la propuesta ADR-MMA-029 y el plan reescrito. Ese mismo día el propietario los aprueba con «Vale, aprobado, continua», incluido el formato de montos D-C10, y autoriza I1. El 2026-12-10 aprueba el prototipo de I1 con un asistente por pasos («Apruebo»); la ficha pasa a v03 y el plan continúa con I2. Ese mismo día aprueba con «Aprobado» el alta en el catálogo de `staging` (Q8); I2 a I5 terminan el 2026-12-10 y, cuando el propietario lo indica, la [PR #49](https://github.com/aalexlpez/miminiapp/pull/49) se integra en `staging`. Tras revisarlo, el propietario pide una sola moneda con el signo `$` y el concepto de cada gasto en el resumen; la ficha pasa a v04 y el plan sigue con I6, que se integra en `staging` con la [PR #72](https://github.com/aalexlpez/miminiapp/pull/72) cuando el propietario lo indica. Tras revisarlo en `staging`, el propietario acepta CC-01 el 2026-12-10 («acepto»). El 2026-12-18, tras las pruebas adversariales, el propietario aprueba la ficha v06 y el [ExecPlan CC-02](../exec-plans/completed/CC-02-cuentas-claras-correcciones-adversariales.md) para corregir diez fallas («Si, corrigelo»). Ese mismo día, tras revisar `staging`, aprueba la ficha v07: «Empezar unas nuevas» también en el paso de pagos ([PEND-018](../exec-plans/tech-debt-tracker.md#pend-018--empezar-unas-cuentas-nuevas-desde-los-pagos)). Tras revisar ambos en `staging`, acepta CC-02 y PEND-018 («Acepto ambos»). Producción no está autorizada.

## Siguiente miniapp · MimoPDF (antes Taller PDF)

**Nombre.** El 2026-12-17 el propietario cambia el nombre a **MimoPDF** en español y en inglés («Usar MimoPDF»). El slug sigue siendo `taller-pdf`. Ver la enmienda en la [ficha](taller-pdf.md).

El 2026-12-16, tras una investigación de herramientas PDF y una priorización de la V1 hechas en una sesión de Claude Code (no guardadas en el repositorio), el propietario pide «Preparar ficha y ADR» para una V1 de nueve herramientas: unir, dividir, eliminar, extraer, ordenar y rotar páginas, JPG a PDF, escanear a PDF y PDF a JPG. El agente prepara la [ficha v01 de **Taller PDF** / **PDF Workshop**](taller-pdf.md) y la propuesta de ADR-MMA-031 sobre las [librerías PDF](../design-docs/taller-pdf-librerias.md). Ese mismo día el propietario las aprueba con «Apruebo lo que propusiste pero si en el camino algo se complica o falla podemos plantear otros caminos», junto con D-T1 a D-T9 tal como se recomiendan. Precisa que, si algo se complica o falla, se plantean alternativas, y que cualquier cambio a lo aprobado se presenta y se aprueba antes de implementarlo. La aprobación no autoriza implementación: el ExecPlan [TP-01](../exec-plans/active/TP-01-taller-pdf.md) queda en `Borrador`, pendiente de su aprobación y autorización. Producción no está autorizada.

## Siguientes miniapps · Equipos parejos y Copia segura

El 2026-12-27, el propietario pide investigar las mejores ideas y montar un par más esa semana. El agente recupera la [ronda 2](../references/investigacion-miniapps-ronda-2.md) y prepara la [ronda 3](../references/investigacion-miniapps-ronda-3.md), que recomienda **Equipos parejos** / **Even Teams** y **Copia segura** / **Safe Copy**. Ese día el propietario responde «Las dos (Recommended)»: aprueba la [ficha de Equipos parejos](equipos-parejos.md), la [ficha de Copia segura](copia-segura.md), ADR-MMA-033 y ADR-MMA-034, y autoriza los planes [EP-01](../exec-plans/active/EP-01-equipos-parejos.md) y [CS-01](../exec-plans/active/CS-01-copia-segura.md), cada uno en su rama y con una parada en el prototipo. El 2026-12-27 aprueba los dos prototipos y su alta en el catálogo de `staging`, preparada en cada rama («Aprobar las dos»). La integración en `staging`, que espera a la publicación de Plan B, y producción no están autorizadas.

## Enmienda · Privacidad y páginas legales (LG-01)

**Estado:** `Aprobada` el 2026-12-10 por el propietario con «Apruebo y autorizo todo», en respuesta a la pregunta de aprobar la enmienda, ADR-MMA-030 y los textos, y de autorizar I2–I5. PROD-15 y PRIV-01 pasan a la tabla del alcance inicial.
**Preparada por:** Claude Code el 2026-12-10, a petición del propietario («Vale, vamos a crear esta mejora»), tras una auditoría de legalidad. Plan: [LG-01](../exec-plans/completed/LG-01-privacidad-y-aviso-legal.md). Textos: [borradores](../reports/lg01/borradores.md).

El propietario no quiere presentar la web como “no almacenamos datos”, porque más adelante quiere medir el uso con un servicio como Umami. La propuesta separa una promesa permanente sobre el contenido de las herramientas de una descripción fechada de lo que procesa el sitio.

| ID | Requisito aprobado |
| --- | --- |
| PROD-15 | Páginas institucionales en español y en inglés: **Privacidad**, **Aviso legal y términos de uso** y **Créditos y licencias**, enlazadas desde el pie de todas las páginas. Ninguna exige aceptar nada ni muestra banners o ventanas emergentes. Los datos del titular se completan antes de publicar en producción. |
| PRIV-01 | **Principio de privacidad.** (1) Lo que la persona escribe, elige o sube en una herramienta se procesa en su navegador y no sale del dispositivo, salvo por una acción explícita suya (exportar, compartir, abrir un servicio externo). (2) Cualquier medición futura del uso no usará cookies ni almacenamiento del dispositivo, nunca incluirá contenido de las herramientas y se anunciará en la página de Privacidad, con proveedor y datos procesados, antes de activarse; el proveedor sigue pendiente de ADR-MMA-012. (3) Los textos públicos describen lo que se procesa de verdad, incluido el alojamiento, y no prometen “cero datos”. (4) La tabla de almacenamiento del navegador publicada coincide con el código. |

Con la aprobación se actualizan el párrafo del MVP, la cuestión pendiente sobre analítica y el historial de aprobación. Las páginas se integran en `staging` con la [PR #76](https://github.com/aalexlpez/miminiapp/pull/76), y el 2026-12-11 el propietario acepta LG-01 («acepto»). Producción no está autorizada y sigue pendiente de PEND-017.

## Enmienda · Pruebas adversariales de la plataforma (PL-01)

**Estado:** `Aprobada` el 2026-12-23 por el propietario con «Corregir las ocho», en respuesta a «¿Qué fallas de la plataforma corrijo?», y con «Texto en el pie (Recommended)» para el enlace «El proyecto». Plan: [PL-01](../exec-plans/completed/PL-01-plataforma-correcciones-adversariales.md).

Las pruebas adversariales de la plataforma encuentran ocho fallas, confirmadas en local y en staging: el catálogo, la cabecera, las páginas legales, el 404 y Sopesa con la letra grande, el idioma del botón de idioma, los textos de licencia, el enlace «El proyecto» y un aviso en la consola. Dos de las correcciones cambian textos aprobados:

* **Pie de página.** «Hecho para explorar» se reemplaza por dos frases sobre el proyecto, a las que lleva el enlace «El proyecto» de la cabecera. En español: «MiMiniApp es un proyecto personal: herramientas pequeñas y gratuitas para resolver, explorar y jugar. No necesitas cuenta, y lo que escribes, eliges o subes se procesa en tu navegador y no se envía a nuestros servidores.» En inglés: «MiMiniApp is a personal project: small, free tools to solve, explore and play. You don’t need an account, and what you type, choose or upload is processed in your browser and isn’t sent to our servers.»
* **Créditos y licencias (PROD-15).** React, React DOM y su planificador (`scheduler`), Astro y Tailwind CSS enlazan el texto de su licencia MIT, publicado en `/licenses/` como copia exacta del paquete instalado, igual que las librerías de MimoPDF.

Las demás correcciones no cambian el contrato: las filas del catálogo, la cabecera y las páginas largas se acomodan a la letra grande, y el botón de idioma deja de marcar su texto con el otro idioma. Producción no está autorizada.

## Estado de las decisiones

Consulta el [registro técnico](../design-docs/index.md). Ninguna entrada se declara aprobada por la sola recepción del dossier.

## Plan de trabajo

Consulta [PLANS.md](../PLANS.md), el [roadmap informativo](../roadmap.md) y los [planes activos](../exec-plans/active). El roadmap no autoriza su ejecución.

La definición se completará a partir de la información proporcionada y de la investigación autorizada. No se elegirán tecnologías ni se iniciará implementación por el mero hecho de crear esta instancia.

La definición solo se considera aprobada tras una indicación expresa del responsable, que se refleja cambiando `Estado de la definición` a `Aprobada`. Su aprobación no aprueba decisiones técnicas, planes ni autoriza implementación.


## Historial de aprobación

| Fecha | Estado | Actor | Evidencia |
| --- | --- | --- | --- |
| 2026-11-04 | Aprobada | Propietario de MiMiniApp | Aprobación expresa del Bloque A de la propuesta consolidada. Se conservan PROD-01–14, CAT-01–08, alcance y exclusiones; implementación todavía no autorizada. |
| 2026-12-02 | Aprobada (enmienda) | Propietario de MiMiniApp | Enmienda de PROD-03 a español latinoamericano neutro, aprobada con la propuesta de [ES-01](../exec-plans/completed/ES-01-espanol-latinoamericano-neutro.md): solo textos, sin cambios de lógica. |
| 2026-12-10 | Aprobada (enmienda) | Propietario de MiMiniApp | PROD-15 (páginas de Privacidad, Aviso legal y términos, y Créditos) y PRIV-01 (principio de privacidad), aprobados con «Apruebo y autorizo todo» junto con ADR-MMA-030 y los textos de [LG-01](../exec-plans/completed/LG-01-privacidad-y-aviso-legal.md). |
| 2026-12-23 | Aprobada (enmienda) | Propietario de MiMiniApp | Texto del pie y textos de licencia en Créditos, aprobados con «Corregir las ocho» y «Texto en el pie (Recommended)» junto con [PL-01](../exec-plans/completed/PL-01-plataforma-correcciones-adversariales.md). |
| 2026-12-24 | Aprobada (enmienda) | Propietario de MiMiniApp | Medición del uso en producción con Cloudflare Web Analytics y cambio del punto 2 de PRIV-01 y de los textos de Privacidad, aprobados con «podemos usar analiticas, mejor quitamos eso de la página de privacidad y de la web. Pero no guardamos datos de usuarios, ni cuentas, ni lo que suben (como fotos, pdfs, etc). Las analiticas sirven para mejorar la web» (ADR-MMA-012). |
