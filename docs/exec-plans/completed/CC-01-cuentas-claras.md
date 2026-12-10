# CC-01 · Cuentas claras

## Control

* **Estado:** `Aceptado` el 2026-12-10 por el propietario («acepto»), tras revisar I6 en `staging`. Plan cerrado en `completed/`. Producción no está autorizada.
* **ID del plan:** `CC-01`, reservado al integrarse en `staging` el 2026-12-10 (PR #49, `093e148`), según [H-009](../../harness-decisions.md#h-009--coordinación-de-varios-agentes-en-paralelo); lo mismo vale para ADR-MMA-029.
* **Rama de trabajo estable:** `feature/cc01-cuentas-claras`, creada desde `staging` en `fbe460fb4687ecd9cd110d482033ca04708dbd1c` y sincronizada por merge con `staging` en `98a98f9` el 2026-12-09. Se reutiliza en todas las iteraciones y se sincroniza desde `staging` antes de cada PR.
* **Iteración actual:** I6 · Moneda única y conceptos en el resumen, terminada el 2026-12-10, como I1 a I5. La [PR #49](https://github.com/aalexlpez/miminiapp/pull/49) se integró en `staging` en `093e148` (run 48537927966). Tras la revisión del propietario, I6 llega con la [PR #72](https://github.com/aalexlpez/miminiapp/pull/72), integrada en `e3d6650` cuando el propietario lo indica («Si fusiona»); el workflow «Staging» ([run 48575767759](https://github.com/aalexlpez/miminiapp/actions/runs/48575767759)) termina con prepare y remote-test correctos.
* **Responsable de aprobación, autorización y aceptación:** propietario de MiMiniApp.
* **Agente ejecutor:** Claude Code, desde el 2026-12-09 por indicación del propietario. Antes, Codex (2026-12-02 a 2026-12-03), sin trabajo en curso en el plan al cambiar. Según H-009, es el único agente para este plan, su rama y la miniapp `cuentas-claras`.
* **Creado / última actualización:** 2026-12-02 / 2026-12-10.
* **Autorización vigente:** el 2026-12-09 el propietario responde «Vale, aprobado, continua» a la petición de aprobar la ficha v02, ADR-MMA-029, D-C10 y este plan y autorizar la iteración 1. Aprueba el plan y autoriza I1. I1 termina en la parada de aprobación visual (Q7); I2–I5 continúan solo con esa aprobación. El 2026-12-10 el propietario responde «Apruebo» a la petición de aprobar la dirección de asistente por pasos (Q11) como resultado visual de I1 (Q7), actualizar la ficha a v03 y empezar I2: con ello I2 a I5 avanzan según la cadencia, con la parada de Q8 para el alta en el catálogo. El 2026-12-10 el propietario responde «Aprobado» a la petición de Q8: autoriza el alta de Cuentas claras en el catálogo de `staging` (`status: 'published'` con `publishedAt`) durante I4. No autoriza producción. La fusión de PR espera a que el propietario la indique. El 2026-12-10 indica la fusión de la PR #49 («primero fusiona y luego te voy dando indicaciones») y, tras revisar `staging`, pide los cambios Q12 y Q13, que se hacen en I6 dentro del mismo plan. El 2026-12-10, a «¿Fusiono la PR #72 en `staging`?» responde «Si fusiona»; rechaza reducir el mapa (Q14) y pide registrar la E2E intermitente de plataforma como PEND-015.
* **Dependencias / bloqueos de inicio:** ninguno. La [ficha v03](../../product-specs/cuentas-claras.md) y ADR-MMA-029 están aprobados. No depende de otros planes abiertos ni modifica Plan B, Receta a medida, Sopesa ni Minifoto. PS-03 sigue activo, pero trata la publicación de producción, que este plan no toca.

## Objetivo y resultado esperado

Entregar Cuentas claras / All Square en ES/EN según la [ficha v03](../../product-specs/cuentas-claras.md). La persona:

1. anota quiénes estaban y elige la moneda;
2. registra una cuenta común o varios gastos;
3. ve en vivo el mínimo de pagos para quedar a mano, de dónde sale cada monto, y lo copia o comparte al chat del grupo.

El momento principal es el paso del enredo de pagos al mínimo. La experiencia debe poder usarse en un celular con una mano, además de con teclado y en computadora. El propietario aprueba la dirección visual sobre un prototipo antes de completar el resto, como en Sopesa y Minifoto.

## Alcance

* Módulo nuevo en `src/miniapps/cuentas-claras/`:
  - dominio puro en `domain/`: lectura y formato de montos, reparto, propina, pagos sin simplificar, mínimo exacto y pagos registrados;
  - capa de navegador para guardado, URL, portapapeles y menú de compartir;
  - interfaz React (`App.tsx` y componentes) y estilos propios con los tokens del tema;
  - textos ES/EN con paridad;
  - punto de entrada `entry.astro`.
* Registro en `src/miniapps/registry.ts`, con descriptor `calculator`, `presentation: 'focused'` e icono propio en `public/brand/cuentas-claras/`.
* Estado `draft` hasta que se autorice el alta en el catálogo de `staging` (Q8).
* Diccionario de la miniapp en `tests/unit/spanish-variant.test.ts` y propietario del icono en `scripts/publication/public-assets.json`.
* Si se aprueba D-C10, una nota en la cuestión abierta del separador decimal de la [norma de idioma](../../standards/LANGUAGE.md#cuestiones-abiertas), limitada a Cuentas claras.
* Pruebas de dominio, componentes y E2E con datos ficticios; capturas y videos cortos para la revisión del propietario.

## Exclusiones relevantes

* Todo lo excluido en la ficha: edición compartida, cuotas personalizadas, conversión y mezcla de monedas, movimientos de dinero, título propio del enlace compartido y videos de las demos.
* Producción.
* Cambios en la plataforma, el catálogo, otras miniapps, tokens o fuentes, salvo las entradas propias de la miniapp en archivos compartidos.
* Dependencias nuevas, *service worker*, servicios externos y automatizaciones.
* El merge, que es humano.

## Decisiones aprobadas aplicables

* ADR-MMA-001/002/003/005/006/008/011/015/016: stack, procesamiento local, aislamiento de módulos, herramientas, catálogo e idiomas.
* ADR-MMA-017/019/022/023/025: identidad, apariencia, estándar frontend, marco `focused` e icono local; enmienda del 2026-12-03 (familia de siluetas y placa clara en oscuro) y decisiones de CA-01 (D-CA1 iconos en línea, D-CA2 transición con nombre por app).
* Circuito de entrega según ADR-MMA-004/009/014, PROD-03 y la [norma de idioma](../../standards/LANGUAGE.md).
* FRONTEND FE-Q04, FE-Q05 y FE-M06, y H-008 para las skills Impeccable y Web Design Guidelines.
* H-005 (regresión final), H-007 (una rama, commits por iteración) y H-009 (coordinación de agentes).
* **ADR-MMA-029**, aprobada el 2026-12-09: guardado en `localStorage` con aviso, borrado y caducidad; ejemplos por URL retirados al cargarse; resumen compartido como texto.
* Ficha v02 con D-C1 a D-C10, aprobada el 2026-12-09, incluida la excepción de formato de montos registrada en la norma de idioma.

## Cuestiones pendientes

| # | Cuestión | Propuesta | Bloquea |
| --- | --- | --- | --- |
| Q1 | La definición de experiencia v01 no está en el repositorio. | La ficha v02 aprobada es la fuente del contrato. Si el propietario aporta la definición, se guarda en `docs/product-specs/`. | — |
| Q2 | Guardado (D-C1). | **Aprobado el 2026-12-09** con ADR-MMA-029. | — |
| Q3 | Ejemplos por URL (D-C4). | **Aprobado el 2026-12-09** con ADR-MMA-029. | — |
| Q4 | Compartir (D-C2). | **Aprobado el 2026-12-09** con ADR-MMA-029. | — |
| Q5 | Formato y lectura de montos (D-C10). | **Aprobado el 2026-12-09.** Nota añadida en la norma de idioma. | — |
| Q6 | Icono (D-C9). | **Aprobado el 2026-12-09:** lo prepara el agente en la familia de siluetas; el propietario puede sustituirlo. | — |
| Q7 | Aprobación visual del prototipo. | **Aprobada el 2026-12-10** («Apruebo»), con la dirección de Q11. | — |
| Q8 | Alta en el catálogo de `staging` (`status: 'published'` con `publishedAt`). | Se pide al terminar I3, como en Minifoto. Solo `staging`. | Aprobada el 2026-12-10 por el propietario con «Aprobado». Alta en I4, solo en `staging` |
| Q9 | Lector de pantalla y celulares físicos. | Revisión del propietario en `staging`; si no es posible, límite declarado. | Solo CC-A09 |
| Q10 | Reserva de CC-01 y ADR-MMA-029. | Fusionar la PR #49 tras aprobar los documentos y antes de I1, como la PR #62 de Minifoto. Cuándo fusionar lo decide el propietario. | Ninguna; evita colisiones |
| Q11 | Asistente por pasos en lugar de la vista única, pedido por el propietario el 2026-12-09 («¿Se puede hacer tipo wizard? […] evitar el scroll»). | **Aprobado el 2026-12-10** («Apruebo»). Prototipo en `262075b` y `3dcbf24`. Ficha v03: el arranque muestra solo «¿Quiénes estaban?» y «Ver un ejemplo»; moneda y forma de pago pasan al paso 2; en computadora se usa el mismo asistente centrado, en lugar de dos columnas; los saldos y el desglose pasan a «Ver detalle»; y cambia la fila «Arranque» de los textos de referencia. Contrato funcional, dominio y decisiones sin cambios. | — |
| Q12 | Moneda. Al revisar `staging`, el propietario pide quitar el selector de siete monedas por una moneda propia de la app; descarta la moneda ficticia propuesta («mini») y pide «Utilicemos el signo del dolar solamente». | **Indicado el 2026-12-10.** Ficha v04: D-C3 y D-C10 enmendadas, una sola moneda `$` sin elegirla, `$1.234,50` en ES y `$1,234.50` en EN, centavos opcionales; las cuentas guardadas antes se convierten. | CC-A03 |
| Q13 | Conceptos. El propietario pide ver el concepto de cada gasto («Julio 30$ gasolina, Ross 150 $ alquiler casa, al menos para el resumen final»). | **Indicado el 2026-12-10.** Ficha v04, D-C11: en Varios gastos el resumen lista cada gasto con quién pagó, cuánto y su concepto. | CC-A08 |
| Q14 | Mapa de pagos en el celular con más de 3 pagos pendientes. A 393 × 851 el paso de pagos cabe con hasta 3 pagos en español y 4 en inglés; con más, hay que desplazarse (límite declarado en I5). Se propuso reducir el mapa en ese caso. | **Rechazado el 2026-12-10** por el propietario («No, no ocultes el mapa»). El mapa se mantiene; el desplazamiento con muchos pagos queda como límite aceptado, con la tarjeta alineada arriba y las acciones fijas. | — |

## Método de diseño

* **Impeccable** con la adaptación local de H-008, en modo Operate.
  - El motor se prepara con `.agents/skills/impeccable/scripts/miminiapp-impeccable prepare`, verificado por SHA-256.
  - En la ejecución:
    - *craft-floor* antes de cada edición de interfaz;
    - el detector sobre lo cambiado;
    - *animate* para el contrato del paso del enredo al mínimo;
    - *polish* y *audit* en I4.
  - El contrato de dirección vive en la ficha v03 (§Experiencia) y, si se aporta, en la definición de experiencia. La adaptación local no autoriza crear PRODUCT.md, DESIGN.md ni briefs.
* **Revisión de un solo contexto, no independiente.** La adaptación no autoriza los subagentes de revisión de Impeccable.
* **Web Design Guidelines** revisa la implementación con el snapshot local de reglas.

## Cadencia

Cada iteración termina con su verificación local y un commit `tipo(CC-01/Ix): descripción en inglés`.

1. **I1 se detiene en un punto de revisión humana.** Se envían al propietario capturas y videos del prototipo, y se espera su aprobación visual (Q7).
2. Con esa aprobación, I2 a I5 avanzan seguidas, mientras se cumplan sus condiciones de salida y no aparezca una decisión nueva. Al terminar I3 se pide Q8.
3. No se fusiona ninguna PR hasta que el propietario lo indique. Las PR se fusionan de una en una y se espera a que termine cada despliegue del flujo «Staging» (trabajos `prepare` y `remote-test`). Producción no está autorizada.

## Trabajo previsto

### I1 · Prototipo navegable de la dirección

* **Entrada.**
  - Ficha, ADR-MMA-029 y plan aprobados; I1 autorizada.
  - Rama sincronizada desde `staging`; base registrada por SHA, con `npm run verify` en verde.
* **Trabajo.**
  - Módulo `cuentas-claras` como `draft`, sin registrar, con los dos recorridos en celular y computadora:
    - arranque con «¿Quiénes estaban?», alta de personas y elección de moneda;
    - Una cuenta y Varios gastos con los ejemplos `cena` y `viaje`;
    - resultado con saldos, desglose y pagos, y el paso del enredo al mínimo.
  - Núcleo real del reparto y del mínimo para los dos ejemplos, para que las cifras del prototipo sean verdaderas.
  - Claro y oscuro; formato de montos según la propuesta D-C10.
  - Se revisa sobre una compilación local temporal con la miniapp publicada, que no se versiona.
  - Detector de Impeccable sobre lo cambiado.
* **Salida.**
  - Capturas a 393 × 851 y 1440 × 900 del arranque, cada recorrido y el resultado, en claro y oscuro (ES, y EN en una).
  - Un video corto de cada ejemplo, en movimiento normal y reducido.
  - Unitarias de los dos ejemplos; las pruebas existentes siguen pasando.
  - **Parada:** el propietario aprueba la dirección o pide cambios, que se hacen en I1.

### I2 · Dominio y cálculo completos

* **Entrada.** Prototipo aprobado y Q5 decidida.
* **Trabajo.** El contrato de cálculo completo de la ficha:
  - lectura y formato de montos por moneda e idioma, con sumas y errores de separador sin reinterpretar;
  - reparto en unidades mínimas con residuos explicados y `BigInt` en los productos intermedios;
  - propina con su redondeo y su explicación;
  - pagos sin simplificar y su conteo;
  - mínimo exacto (ver abajo) y su reconstrucción determinista;
  - pagos registrados y nueva minimización de los pendientes.
* **Salida.**
  - Unitarias de tabla y de propiedades con expectativas calculadas aparte: conservación, residuos, límites de 15 personas, 100 gastos y 100,000,000 unidades.
  - Oráculo independiente por búsqueda exhaustiva en grupos pequeños.
  - Medición del peor caso permitido.
  - Cubre CC-A01, CC-A02, CC-A03 (dominio) y CC-A05 (dominio).

#### Comprobación del mínimo

Para hasta 15 diferencias no nulas, programación dinámica sobre subconjuntos, con costo `O(n · 2ⁿ)`. Calcular la suma por máscara y el máximo de prefijos que suman cero en un orden de sus miembros. Para cada máscara, tomar el mejor estado al retirar un integrante y sumar uno si la máscara actual suma cero. Los prefijos de suma cero forman una partición en grupos de suma cero. Cualquier conjunto de pagos induce componentes de suma cero y un componente de `k` personas requiere al menos `k − 1` pagos. Reconstruir una partición máxima y resolver cada grupo con dos listas de diferencias opuestas alcanza ese límite. Probar el conteo contra una búsqueda exhaustiva de transferencias para grupos pequeños y verificar el estado posterior a cada pago.

### I3 · Recorrido completo e interfaz en vivo

* **Entrada.** I2 completada.
* **Trabajo.**
  - Todos los estados de la ficha: nombres repetidos, entradas incompletas e inválidas, monto raro, gastos sin participantes, quitar personas y gastos, «Deshacer» de seis segundos, cambio de recorrido y de moneda con recorridos vacíos.
  - Pagos marcados y desmarcados, desglose por persona y pago, y «Listo, quedaron a mano».
  - Teclado completo: Enter, foco al agregar y al deshacer, teclado decimal y suma pegada sin `+` en el teclado.
  - Textos ES/EN completos y diccionario en la prueba de español neutro.
* **Salida.**
  - Componentes y E2E ES/EN con toque y teclado (CC-A03, CC-A04, CC-A05).
  - Comprobación a 320 px y con el texto al 200 % sin desplazamiento lateral (lección de PEND-013).
  - Petición de Q8 al propietario.

### I4 · Guardado, compartir, movimiento y catálogo

* **Entrada.** I3 completada; ADR-MMA-029 aprobado.
* **Trabajo.**
  - Guardado según ADR-MMA-029: clave propia, escritura solo al anotar, validación, caducidad, aviso, borrado con deshacer y alternativa en memoria.
  - `?ejemplo=` con retirada del parámetro; ejemplo en memoria sin tocar las cuentas.
  - Resumen de texto, «Copiar», «Compartir» con el menú nativo y alternativa seleccionable.
  - Contrato de movimiento solo con `transform` y `opacity`, sin saltos de posición en ningún fotograma (lección de PEND-012) y variante reducida.
  - Presupuestos con CPU 4×: actualización visible en menos de 100 ms e INP de hasta 200 ms.
  - Icono, metadatos y registro; `published` con `publishedAt` solo si Q8 está autorizada.
  - Pase de Impeccable *polish* y *audit*, y revisión con Web Design Guidelines.
* **Salida.**
  - E2E con almacenamiento inspeccionado y bloqueado, registro de red vacío, portapapeles y menú nativo simulado (CC-A06, CC-A07, CC-A08, CC-A10, CC-A11).
  - Videos en movimiento normal y reducido; hallazgos corregidos o declarados.
  - Catálogo, si se autorizó, y ambas rutas en el build; `npm run verify` en verde.

### I5 · Regresión y análisis final

* **Entrada.** I1–I4 completadas, candidato identificado por SHA y rama sincronizada desde `staging`.
* **Trabajo.**
  - Contrastar el candidato con CC-A01 a CC-A12 y con la ficha v02.
  - Revisar el diff completo, Plan B, Receta a medida, Sopesa, Minifoto, el catálogo (incluida la etiqueta «Nueva»), la página 404 y la carga aislada del módulo.
  - Comprobar que un build selectivo excluye la miniapp cuando no se elige.
  - Medir el peso propio y total servido frente a la base.
  - Axe en ES y EN, ambos temas y movimiento reducido; textos contra la norma de idioma.
  - Privacidad sobre el diff: ninguna petición y ninguna escritura fuera de la clave propia.
  - `npm run verify` final y PR a `staging`.
* **Salida.**
  - Criterios trazados a evidencia, hallazgos y límites.
  - Capturas mínimas en `docs/review/cc01-i5/`.
  - Tras el merge humano, confirmar el despliegue y pasar a `Verificado` para la aceptación del propietario.

### I6 · Moneda única y conceptos en el resumen

* **Entrada.** Revisión del propietario en `staging` e indicaciones Q12 y Q13 del 2026-12-10, con la ficha v04.
* **Trabajo.**
  - Dominio con una sola moneda `$` y el formato de D-C10 enmendada; conversión de las cuentas guardadas con las monedas anteriores.
  - Paso 2 solo con «¿Cómo pagaron?»; el signo en los campos, el total, los pagos, el detalle y el resumen; ejemplos en `$`.
  - Lista de gastos con su concepto en el resumen de Varios gastos (D-C11).
  - Pruebas unitarias, de componentes y E2E actualizadas; capturas y `npm run verify`.
* **Salida.** PR nueva a `staging` con la evidencia; la fusión la indica el propietario, que después revisa `staging` y acepta o pide cambios.

## Entorno y herramientas

* Node 24 de `/opt/node24/bin`, con `ASTRO_TELEMETRY_DISABLED=1`, y Chromium de Playwright, con datos ficticios.
* Comandos:
  - `npm run test:unit`, `npm run test:components` y `npm run test:e2e`, según la iteración;
  - `npm run test:integration` y `npm run test:publication` para el aislamiento y el build selectivo;
  - `npm run verify` en la base de I1 y en I3–I5.
* `npm run verify` tarda unos 6 minutos; no se edita código mientras corre.
* Las E2E usan el `dist` existente: se reconstruye antes de ejecutarlas. Antes se cierra cualquier vista previa con `pkill -f "astro.mjs preview"`, porque Playwright necesita el puerto 4321.
* Motor de Impeccable fijado y verificado por SHA-256 en `.local/skills/impeccable`, con el lanzador local.
* Los celulares físicos y los lectores de pantalla requieren al propietario. Si no se prueban, quedan declarados como pendientes. `staging` puede no abrir desde España en días de partido (PEND-014).

## Criterios de aceptación

CC-A01 a CC-A12 de la [ficha v02](../../product-specs/cuentas-claras.md#aceptación-y-evidencia-prevista).

## Riesgos y recuperación

* **Datos que permanecen en el navegador.**
  - Riesgo: un cambio futuro del esquema deja datos que la versión nueva no entiende; en un dispositivo compartido quedan nombres y montos.
  - Respuesta: clave versionada y esquema cerrado; lo que no valida se descarta con aviso. Una versión futura que cambie el esquema usa otra clave y decide si migra. Caducidad a los 30 días, aviso y borrado visibles.
* **Desbordamiento numérico.** Los productos de las proporciones superan 2⁵³; `BigInt` en el cálculo intermedio y pruebas en los límites.
* **Montos mal leídos.** Lectura estricta por moneda e idioma, sin reinterpretar separadores.
* **Pagos marcados incoherentes tras editar.** Pruebas de propiedades sobre el estado posterior a cada pago.
* **E2E inestables por la animación.** Posiciones estables desde el primer fotograma y pruebas que esperan al estado final, no a tiempos fijos.
* **Rollback.**
  - La miniapp es un módulo aislado: retirarla es quitar su entrada del registro o revertir el merge.
  - Retirarla no borra la clave en los navegadores de quien la usó; nadie más la lee. Se declara en la PR.
  - Producción no cambia en este plan.

## Punto de parada

Dos paradas:

1. Tras I1, la aprobación visual del propietario (Q7), que incluye la dirección de asistente por pasos (Q11).
2. Tras I5, la PR con la evidencia. El propietario decide el merge, revisa `staging` y acepta el resultado.
3. Tras I6, la PR nueva con la moneda única y los conceptos. El propietario decide el merge, revisa `staging` y acepta el resultado o pide cambios.

## Progreso

| Iteración interna | Inicio | Fin | Condiciones de salida comprobadas / commits, PR y evidencia | Siguiente paso o bloqueo |
| --- | --- | --- | --- | --- |
| Preparación documental | 2026-12-02 | 2026-12-09 | Ficha v01 y plan (Codex). Sincronización con `staging` en `98a98f9`, ADR-MMA-029, cambio de agente, ficha v02 y plan reescrito (Claude Code). Aprobados el 2026-12-09 («Vale, aprobado, continua»). PR #49 en borrador. | — |
| I1 · Prototipo | 2026-12-09 | 2026-12-10 | `6330d33`. Módulo `src/miniapps/cuentas-claras/` como `draft`, sin registrar: dominio puro (`money`, con formato y lectura estricta por moneda según D-C10; `split`, con reparto al centavo y pagos sin simplificar, usando `BigInt` en los productos; `settle`, con el mínimo exacto por subconjuntos y reparto «la mayor deuda paga al mayor crédito»; `accounts`), ejemplos `cena` y `viaje`, interfaz con los dos recorridos, mapa de pagos, saldos con barras centradas, «¿De dónde sale?», «Copiar resumen» y textos ES/EN. 38 unitarias nuevas: lectura y formato por moneda, reparto al centavo, los dos ejemplos (cena: Fer → Ana 200 y Eli → Beto 100; viaje: de 9 pagos a 3, con los de la ficha), comparación con una búsqueda exhaustiva independiente en 300 grupos, 15 personas con importes máximos y pagos sin simplificar exactos por encima de 2⁵³. **Base** `fe5aee5`, con el código de `staging` en `98a98f9`: `npm run verify` en verde (792 unitarias, 77 de componentes, 331 E2E y 25 omitidas). **Candidato** `6330d33`: `astro check`, lint y formato sin errores ni avisos; 830 unitarias, 77 de componentes y 330 E2E en verde (25 omitidas); integración modular, publicación selectiva y promoción en verde. Una E2E de plataforma falló una vez («fails closed with a blocked module or observer initialization failure», `tests/e2e/creative-playground.spec.ts`, en el perfil de celular: 16 animaciones en lugar de 0). No depende de Cuentas claras: la miniapp no está registrada y el `dist` no contiene nada de ella. Repetida 40 veces sobre el mismo build, falló 1 (en el de escritorio): es intermitente y viene de `staging`. Se propone registrarla como pendiente. **Revisión** sobre una compilación local temporal con la miniapp publicada, que no se versiona: capturas a 393 × 851 y 1440 × 900, en claro y oscuro (ES, y EN en una), y videos del recorrido en movimiento normal y reducido, enviados al propietario. Animación medida en Chromium: las flechas sin simplificar pasan de opacidad 1 a 0 y las mínimas de 0 a 1 en unos 400 ms, sin cambiar de posición; con movimiento reducido el resultado aparece directamente. Sin desplazamiento lateral de 320 a 1440 px, también con el texto al 200 % (se corrigieron 13 px a 320 px en el viaje). axe sin hallazgos en ES/EN, claro/oscuro, con y sin ejemplo. Sin peticiones externas ni errores de consola. **Propuestas para la revisión:** dentro del ejemplo, un selector «La cena / El viaje» (la ficha solo abre `cena` desde la interfaz); el mapa se anima cuando entra en pantalla, para que en el celular se vea al llegar al resultado. **Asistente por pasos (Q11, a petición del propietario):** `262075b`. Cuatro pasos (personas; moneda y forma de pago; montos, de persona en persona en «Una cuenta» o con lista y formulario en «Varios gastos»; pagos, con «Ver detalle» para saldos y desglose). Al cambiar de paso, el foco va al título o al campo; la tarjeta se alinea arriba solo si no cabe; las acciones quedan fijas abajo, salvo que ocupen más de una cuarta parte de la pantalla; la entrada de cada paso usa solo `transform` y `opacity`, y no se anima con movimiento reducido. En el ejemplo, una franja compacta con «La cena / El viaje» y un botón para salir. Comprobado en la compilación temporal: todos los pasos caben sin desplazamiento a 393 × 851 (ES/EN, claro/oscuro) y a 1440 × 900; a 360 × 640 caben los montos y en el resto se desplaza, con las acciones siempre visibles; sin desplazamiento lateral, también con el texto al 200 % a 320 px. axe sin hallazgos en 36 estados (cada paso, errores incluidos, ES/EN, claro/oscuro). Recorrido funcional con teclado (Enter de persona en persona, error que no avanza, Atrás que conserva datos, moneda bloqueada con montos, salir del ejemplo que recupera lo propio, primer gasto) y copia del resumen correctos. Capturas y videos enviados al propietario. Ajuste de escritorio en `3dcbf24` (el mapa junto a la lista). `npm run verify` en verde sobre `262075b` y sobre `3dcbf24`: 830 unitarias, 77 de componentes y 331 E2E (25 omitidas); la E2E intermitente no reapareció. | Aprobada el 2026-12-10 (Q7 y Q11) |
| I2 · Dominio y cálculo | 2026-12-10 | 2026-12-10 | `95bd02b`. Contrato de cálculo completo en el dominio: propina de Una cuenta (`tip.ts`: 10 %, 15 % o monto fijo con su pagador; porcentaje redondeado a la unidad mínima más cercana con empates hacia arriba; parte de cada persona como diferencia entre su parte con propina y sin ella; quién pone una unidad más de propina) y sus pagos sin simplificar hacia quien la puso; residuos explicados por gasto; pagos registrados por recorrido, con saldos restantes, nueva minimización de lo pendiente y «Listo, quedaron a mano»; aviso de monto raro (al menos 100 veces la mediana de los otros montos positivos); gastos sin participantes, fuera del cálculo; quitar una persona también quita su propina y los pagos registrados en que aparece. 34 unitarias nuevas (`tests/calculation.test.ts`): tablas calculadas a mano (el ejemplo de propina de la ficha: 36.67, 36.67 y 36.66 MXN, con 3.33, 3.34 y 3.33 de propina y Beto con el centavo extra), propiedades sobre 600 cuentas generadas con semilla (Total = Repartido = puesto, saldos que suman cero, pagos sin simplificar que concilian, mínimo = personas con saldo − grupos, nunca más pagos que sin simplificar, oráculo exhaustivo hasta 6 personas con saldo, pagos pendientes que llevan a cero, determinismo, unidades extra en orden de lista) y límites (100,000,000 unidades por entrada y por suma; 15 personas con 100 gastos al importe máximo). Dos errores introducidos a propósito en el redondeo de la propina y en los pagos registrados hacen fallar 2 y 4 pruebas. **Peor caso medido** en Chromium/Node de este entorno: evaluar 15 personas con 100 gastos de 100,000,000 MXN, 1.3 ms de mediana y 2.5 ms como máximo; búsqueda exacta con 15 saldos sin subgrupos, 0.3 ms. `npm run verify` en verde: 864 unitarias, 77 de componentes y 331 E2E (25 omitidas). La interfaz de propina, pagos marcados, monto raro y gastos sin participantes llega en I3. Cubre CC-A01, CC-A02 y la parte de dominio de CC-A03 y CC-A05. | — |
| I3 · Recorrido completo | 2026-12-10 | 2026-12-10 | `16ba84c` y `d3b7346`. Todos los estados de la ficha en el asistente: nombres repetidos, montos inválidos con su mensaje y el último total válido a la vista, aviso de monto raro una sola vez sin bloquear, propina de Una cuenta (sin propina, 10 %, 15 % o monto fijo, con quien la puso), gastos que se editan, gastos sin participantes marcados y fuera del cálculo, quitar personas y gastos con «Deshacer» de seis segundos y foco devuelto, botón `+` para sumar montos, pagos marcados y desmarcados con «Listo, quedaron a mano», desglose basado en lo pendiente y resumen con «Ya pagados». 16 pruebas de componentes (`tests/App.test.tsx`) y 3 E2E ES/EN por teclado y toque en escritorio y móvil (`tests/flow.spec.ts`, con compilación aislada que publica solo esta miniapp): cada paso cabe en 393 × 851, axe sin infracciones en cada paso, sin desplazamiento lateral a 320 px ni con el texto al 200 %, movimiento reducido y portapapeles. Las pruebas encontraron dos concordancias que se corrigieron con formas singular y plural: «Ya está a mano: Luis» y «Con este único pago quedan a mano». Capturas de los 11 estados nuevos a 393 × 851: todos caben y sin errores de consola. `npm run verify` en verde: 866 unitarias, 93 de componentes y 337 E2E (25 omitidas); `astro check`, lint y formato sin errores, avisos ni sugerencias. Cubre CC-A03, CC-A04 y CC-A05, y la parte de 320 px y texto al 200 % de CC-A09. Q8 pedida al propietario. | I4, con el alta autorizada por Q8. |
| I4 · Guardado, compartir, movimiento y catálogo | 2026-12-10 | 2026-12-10 | `6a3b6d5`, `0ce9356`, `d8471f0`, `948a3a8`, `527f4d8`, `fb9deba`, `ca4ba5e` y `d68460a`. **Guardado (ADR-MMA-029):** clave `miminiapp.cuentas-claras.v1` con `{version, changedAt, accounts}`, escrita solo cuando la persona anota y retirada si las cuentas quedan vacías; esquema cerrado (`domain/stored.ts`: claves exactas, límites de personas, gastos, pagos y longitudes, referencias conocidas, moneda obligatoria con montos); caducidad de 30 días; datos inválidos o caducados se retiran con aviso; si el navegador no deja guardar, la app sigue en memoria con aviso. Al volver otro día, «Tienes unas cuentas guardadas» con el último cambio, «Seguir con estas cuentas» o «Empezar unas nuevas»; recargar, ir atrás o adelante y cambiar de idioma reabren sin preguntar. «Borrar estas cuentas» con «Deshacer» de seis segundos; la clave se retira al vencer. **Ejemplos por URL:** `?ejemplo=cena` y `?ejemplo=viaje` abren el ejemplo en memoria y retiran el parámetro; un valor desconocido se ignora. **Compartir:** «Compartir» con el menú nativo cuando existe y su aviso («La app que elijas recibirá el resumen con nombres y montos.»); cancelar no cambia nada y otro fallo muestra el resumen seleccionable. Para que el paso de pagos siga cabiendo con «Compartir», «Ver detalle» pasa junto al total, los pagos hechos se desmarcan con su casilla y el mapa se oculta cuando no queda nada pendiente. **Movimiento:** solo `transform` y `opacity`; se quitan las transiciones de color; la E2E mide en cada fotograma, durante 3 s, la posición del total, el mapa, los pagos y las acciones sin ningún cambio. **Rendimiento** con CPU 4× y 15 personas con 100 gastos: escribir un monto, 24–48 ms; marcar o desmarcar un pago, 40–64 ms; abrir el detalle, 56 ms; la lista de 100 gastos, 88–144 ms (la interacción más lenta, dentro de INP ≤ 200 ms); las actualizaciones mientras se escribe, todas por debajo de 100 ms. **Catálogo (Q8):** `status: 'published'`, `publishedAt: '2026-12-10'` e icono propio (`public/brand/cuentas-claras/icon.svg`), con «Nueva» en el catálogo ES y EN, temas claro y oscuro, sin errores de consola. El catálogo exige que cada icono publicado se anime (la primera ejecución de `npm run verify` lo detectó): como hizo Minifoto, Cuentas claras añade solo sus entradas en `src/styles/catalogue.css` y su clase en `tests/e2e/catalogue.spec.ts` (la moneda sube y se asienta, las líneas del recibo se acortan en su turno del relevo y al pasar, enfocar o tocar la moneda cae; solo `transform`). La espera de axe de las E2E de I3 se limita a las animaciones de la propia app, porque el icono de la cabecera tiene ahora un bucle.  `publishedAt` debe coincidir con la fecha real de publicación en `staging` y se ajusta al fusionar si cambia. **Revisión Impeccable *audit*/*polish* y Web Design Guidelines** (perfil manual: `SKILL.md`, `reference/audit.md`, `reference/polish.md` y `reference/rules.md`, más el detector del motor fijado 0.1.25, sin telemetría). El detector, sobre `src/miniapps/cuentas-claras` y el icono, señala solo dos bordes laterales de color (*side-tab*): la franja lima de los pagos pendientes, que los distingue de los hechos, y el borde coral de los avisos. Ambos pertenecen a la dirección visual aprobada (Q7/Q11) y se declaran, sin cambio; un resultado del detector no certifica la experiencia. Hallazgos corregidos: el pie fijo con «Compartir» tapaba el foco en listas largas (ahora el margen de desplazamiento usa la altura real del pie, comprobado tabulando a 393 × 851, 320 × 568, 1440 × 900 y texto al 200 %); en español la casilla de cada pago bajaba a otra línea y el paso medía 855 px a 393 × 851 (ahora 802 px, con E2E); con más de 8 personas los nombres del mapa se solapaban (el mapa, decorativo y con la lista como versión accesible, muestra solo iniciales; prueba de componente); nombres de 40 caracteres en pagos hechos sin desbordar a 320 px; *hover* en los enlaces de texto. Declarados: a 200 % un gasto con 10 participantes mide más que el hueco visible y su borde superior con el foco queda a la vista (WCAG 2.4.11 se cumple); no se siguen las reglas genéricas de Title Case en español, sincronizar el estado con la URL ni formato de números distinto de D-C10, por los contratos vigentes; la lista de 100 gastos no necesita virtualización según la medida. **Pruebas:** 31 unitarias del esquema guardado (`tests/stored.test.ts`), 14 de componentes de guardado y compartir, 2 del mapa y 14 E2E (`tests/saving.spec.ts`): solo la clave propia y ninguna petición, recarga y enlace de idioma, recuperación con axe, borrado tras 6 s con reloj simulado, datos inválidos, caducados y almacenamiento bloqueado, `?ejemplo` en ES y EN, menú nativo simulado y cancelado, fotogramas sin saltos y el paso de pagos con «Compartir». Las E2E de I3 pasan ahora sobre el build principal. Videos a 393 × 851 en movimiento normal y reducido, sin errores de consola ni peticiones externas, enviados al propietario. `npm run verify` en verde en `d68460a`: 897 unitarias, 109 de componentes y 359 E2E (25 omitidas), integración, publicación selectiva y promoción; `astro check`, lint y formato sin errores, avisos ni sugerencias. Cubre CC-A06, CC-A07, CC-A08, CC-A10 y CC-A11. | I5. |
| I5 · Regresión y análisis | 2026-12-10 | 2026-12-10 | Candidato `1da80cc` (código idéntico a `d68460a`), con la rama al día con `staging` `98a98f9`. **Criterios:** CC-A01 y CC-A02, unitarias de tabla, propiedades sobre 600 cuentas, oráculo exhaustivo hasta 6 personas con saldo y peor caso de 15 personas con 100 gastos (I2); CC-A03 a CC-A05, unitarias, componentes ES/EN y E2E (I3); CC-A06 a CC-A08 y CC-A11, E2E con almacenamiento inspeccionado y bloqueado, registro de red, portapapeles y menú nativo simulado (I4); CC-A09, 48 px, teclado, foco, 320 px y texto al 200 % sin desplazamiento lateral, temas claro y oscuro, movimiento reducido y axe; CC-A10, fotogramas sin saltos y medidas con CPU 4× (I4); CC-A12, `npm run verify` y build selectivo. **Diff:** 46 archivos frente a `staging`; fuera de `src/miniapps/cuentas-claras/`, `docs/` y `ARCHITECTURE.md` solo cambian las entradas propias en `registry.ts`, `public-assets.json`, `catalogue.css`, las pruebas de registro, selector, variante del español y catálogo, y el icono. **Privacidad:** en el código propio no hay `fetch`, `XMLHttpRequest`, `sendBeacon`, sockets, `sessionStorage`, `indexedDB` ni cookies; `localStorage` solo en `browser/storage.ts`, y portapapeles y menú nativo solo tras una acción de la persona. **Build selectivo:** un build de producción que elige solo Plan B no contiene las rutas, el icono ni ningún módulo de Cuentas claras (la guarda del build lo exige); quedan solo sus selectores inertes en el CSS común del catálogo, como los de las demás miniapps. Eligiendo solo Cuentas claras salen sus dos rutas y su icono. **Peso** (gzip, medido con el navegador sobre el build): módulo propio `App` de 13,8 KB; la página, 247 KB en total frente a 246 KB de Minifoto, casi todo fuentes y JS común; el catálogo crece 0,3 KB de HTML (fila e icono en línea) y no descarga JS de Cuentas claras; el CSS común, 0,13 KB por el bucle del icono. **Accesibilidad:** axe sin infracciones en 80 comprobaciones de página completa (personas, moneda, montos, pagos, pagos marcados, detalle, recuperación y el ejemplo con gastos y gasto nuevo, en ES y EN, claro y oscuro, con y sin movimiento reducido), sin errores de consola. **Regresión:** portada ES/EN, Plan B, Receta a medida, Sopesa, Minifoto, Cuentas claras ES/EN y la página 404 responden sin errores ni peticiones externas; Cuentas claras encabeza el catálogo con «Nueva» y las demás conservan su orden; las E2E de las otras miniapps pasan en `npm run verify`. Capturas mínimas en [`docs/review/cc01-i5/`](../../review/cc01-i5/manifest.json). `ARCHITECTURE.md` describe ya Cuentas claras y su clave de `localStorage`. **Límites y hallazgos:** a 393 × 851 el paso de pagos cabe con hasta 3 pagos pendientes en español y 4 en inglés (con «Compartir»: 790 y 815 px); una cena de seis con 4 o 5 pagos mide 860–969 px, así que la tarjeta se alinea arriba y las acciones quedan fijas, como prevé la ficha, pero hay que desplazarse para ver los últimos pagos. Se propone al propietario reducir el mapa cuando haya más de 3 pagos; no se cambia sin su decisión. Quedan con el propietario los celulares físicos, el lector de pantalla y los recorridos cronometrados (cena de seis en menos de 60 s y viaje de cuatro con 10 gastos en unos 3 min). `publishedAt: '2026-12-10'` se ajusta si la fusión llega otro día, y ADR-MMA-029 se reserva al integrar en `staging` (H-009). `npm run verify` en verde en `1da80cc`: 897 unitarias, 109 de componentes y 359 E2E (25 omitidas), integración, publicación selectiva y promoción; `astro check`, lint y formato sin errores, avisos ni sugerencias. | Tras la fusión que indique el propietario: confirmar el despliegue de `staging` y pasar a `Verificado`. |
| I6 · Moneda única y conceptos | 2026-12-10 | 2026-12-10 | `b4ad47b` (ficha v04 y plan), `0be42d4` y `e60bfaf`. **Moneda (Q12, D-C10):** el paso 2 queda en «¿Cómo pagaron?», sin selector; el signo `$` va delante del número en los campos, el total, los pagos, el detalle y el resumen; español `$1.234,50` y inglés `$1,234.50`, hasta dos decimales y lectura estricta (solo la marca decimal del idioma, sin separar miles). Los ejemplos quedan en `$` con los mismos importes (cena $1.200, viaje $4.400). **Guardado:** `version: 2` sin `currency`, con la misma clave; la versión 1 se lee una vez más: con MXN, PEN, USD, ARS o EUR los importes no cambian; con COP o CLP se multiplican por 100 para pasar a centavos; sin moneda solo se aceptan cuentas sin montos; lo escrito a mano (cuenta y propina fija) se conserva tal cual. **Conceptos (Q13, D-C11):** en Varios gastos, el resumen copiado o compartido añade «Gastos:» con cada gasto que cuenta, quién pagó, cuánto y su concepto, o sin él si nadie lo escribió. **Pruebas:** unitarias de lectura y formato en `$` (ida y vuelta de edición incluida), del resumen con gastos y de la conversión de la versión 1; componentes del paso 2 sin moneda, del resumen del viaje, de un concepto vacío y de unas cuentas COP guardadas; E2E ES/EN actualizadas. Capturas a 393 × 851 en claro y oscuro, ES y EN, y el texto del resumen en [`docs/review/cc01-i6/`](../../review/cc01-i6/manifest.json); sin errores de consola ni peticiones externas. El módulo `App` ocupa 13.577 bytes gzip en el build, algo menos que en I5. `npm run verify` en verde en `e60bfaf`: 911 unitarias, 112 de componentes y 359 E2E (25 omitidas), integración, publicación selectiva y promoción; `astro check`, lint y formato sin errores, avisos ni sugerencias. [PR #72](https://github.com/aalexlpez/miminiapp/pull/72) integrada en `staging` en `e3d6650`; run 48575767759 con prepare y remote-test correctos. Pendiente la revisión y aceptación del propietario. |

## Historial de estado

| Fecha | Estado | Actor | Evidencia o motivo |
| --- | --- | --- | --- |
| 2026-12-02 | `Borrador` | Codex | Rama creada desde el `staging` remoto verificado. Ficha funcional y plan preparados a partir de la definición de experiencia. I1 espera revisión y autorización. |
| 2026-12-03 | `Borrador` | Codex | Rama sincronizada con `staging` en `1ff9c43`. Sopesa ya usa ADR-MMA-027. La propuesta de Cuentas claras pasa a ADR-MMA-028. |
| 2026-12-09 | `Borrador` | Claude Code | Rama sincronizada por merge con `staging` en `98a98f9` (commit `1141164`), sin rebase ni force-push. Minifoto integró antes ADR-MMA-028 y lo conserva según H-009; la propuesta de Cuentas claras pasa a ADR-MMA-029, siguiente identificador libre en `staging`. |
| 2026-12-09 | `Borrador` | Claude Code | Cambio de agente ejecutor según H-009: el propietario asigna el plan a Claude Code e indica que Codex no tiene trabajo en curso en él. Sin cambio de estado, alcance ni autorización. |
| 2026-12-09 | `Borrador` | Claude Code | Tras la revisión contra `staging`, el propietario pide aplicar las recomendaciones («Continua»). Plan reescrito con la estructura de MF-01: cuestiones pendientes, método de diseño, cadencia, iteraciones con entrada y salida, criterios CC-A01 a CC-A12, riesgos y recuperación. Ficha v02 y ADR-MMA-029 revisados. Nada aprobado ni autorizado. |
| 2026-12-09 | `Aprobado` | Propietario | «Vale, aprobado, continua»: aprueba este plan junto con la ficha v02, ADR-MMA-029 y D-C10. Registrado por Claude Code. |
| 2026-12-09 | `Autorizado` | Propietario | En la misma respuesta («Vale, aprobado, continua») autoriza la iteración 1, que era lo pedido expresamente. I2–I5 dependen de la aprobación visual de I1. |
| 2026-12-09 | `En curso` | Claude Code | Inicio de I1: verificación de la base y prototipo. |
| 2026-12-10 | `En curso` | Propietario | «Apruebo»: aprueba el resultado visual de I1 (Q7) con la dirección de asistente por pasos (Q11) y la actualización de la ficha a v03. I1 termina; I2 empieza según la cadencia. Registrado por Claude Code. |
| 2026-12-10 | `En curso` | Propietario | «Aprobado»: aprueba Q8, el alta de Cuentas claras en el catálogo de `staging` durante I4. I3 terminó; I4 empieza. Registrado por Claude Code. |
| 2026-12-10 | `Verificado` | Claude Code | I4 e I5 terminadas con evidencia en el progreso. El propietario indica la fusión («primero fusiona y luego te voy dando indicaciones»): PR #49 integrada en `staging` en `093e148`; el run 48537927966 de «Staging» termina con prepare y remote-test correctos. Pendiente la revisión y aceptación del propietario en `staging`. Producción no está autorizada. |
| 2026-12-10 | `En curso` | Propietario | Tras revisar `staging`, pide cambiar la moneda y añadir los conceptos al resumen; con «mejor vamos por lo seguro. Utilicemos el signo del dolar solamente» fija la moneda única `$` (Q12) y mantiene el concepto de cada gasto en el resumen (Q13). Ficha v04; empieza I6. Registrado por Claude Code. |
| 2026-12-10 | `Verificado` | Claude Code | I6 terminada con evidencia en el progreso. El propietario indica la fusión («Si fusiona»), rechaza reducir el mapa (Q14) y pide registrar PEND-015. La PR #72 se integra en `staging` en `e3d6650`; el run 48575767759 de «Staging» termina con prepare y remote-test correctos. Pendiente la revisión y aceptación del propietario en `staging`. Producción no está autorizada. |
| 2026-12-10 | `Verificado` → `Aceptado` | Propietario | A «¿Aceptas CC-01 después de revisarlo en `staging`, o quieres algún cambio?» el propietario responde «acepto». Antes pidió subir a `staging` para verificarlo todo: la [PR #73](https://github.com/aalexlpez/miminiapp/pull/73) se integra en `69a2855` y el run 48581746383 de «Staging» termina con prepare y remote-test correctos. Límites aceptados: con más de 3 pagos pendientes en el celular hay que desplazarse (Q14, el mapa se mantiene); los celulares físicos, el lector de pantalla y los recorridos cronometrados quedan con la revisión del propietario (Q9) y el agente no los ha probado. Fuera del plan, PEND-014 y PEND-015. El plan pasa a `completed/` y se actualizan sus enlaces. Un defecto posterior se trata como una corrección nueva, según [PLANS.md](../../PLANS.md). Registrado por Claude Code. |
