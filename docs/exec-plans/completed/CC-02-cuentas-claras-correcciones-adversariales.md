# CC-02 · Cuentas claras: correcciones de las pruebas adversariales

## Control

* **Estado:** `Aceptado` el 2026-12-18 por el propietario («Acepto ambos»), tras revisarlo en `staging`. Plan cerrado en `completed/`. Producción no está autorizada.
* **ID del plan:** CC-02.
* **Rama de trabajo estable:** `claude/cc-02-correcciones-adversariales`, creada el 2026-12-18 desde `staging` en `49b3630` (merge de la PR #82). El propietario la autoriza con el plan; no se usa para otro plan.
* **Iteración actual:** ninguna; I1 e I2 terminadas. El 2026-12-18 el propietario responde «Si, sube a staging» a «¿Abro la PR de CC-02 hacia staging?»: la [PR #83](https://github.com/aalexlpez/miminiapp/pull/83) se fusiona en `staging` ese mismo día, con `quality` en verde (`4f4c098`), y el despliegue a staging termina en verde. Producción sigue sin autorizar.
* **Responsable de aprobación, autorización y aceptación:** propietario de MiMiniApp.
* **Agente ejecutor:** Claude Code. Según H-009, es el único agente para este plan, su rama y la miniapp `cuentas-claras` mientras el plan esté abierto.
* **Creado / última actualización:** 2026-12-18 / 2026-12-18.
* **Dependencias / bloqueos de inicio:** ninguno. [CC-01](../completed/CC-01-cuentas-claras.md) está `Aceptado` y cerrado; según [PLANS.md](../../PLANS.md), un defecto posterior se corrige en un plan nuevo y CC-01 no se reabre.
* **Autorización vigente:** el 2026-12-18, tras recibir el informe de pruebas adversariales, el propietario responde «Si, corrigelo» a la pregunta «¿Corrijo las 10 en CC-02, en esa rama nueva, con la opción A en C4 y la pausa en C6, o solo lo que no cambia la ficha?». Aprueba este plan, la [ficha v06](../../product-specs/cuentas-claras.md) y la rama, y autoriza I1 e I2. No autoriza abrir la PR, fusionar ni producción. El 2026-12-18, con «Si, sube a staging», autoriza abrir la PR hacia `staging` y fusionarla; producción sigue sin autorizar.

## Objetivo y resultado esperado

Corregir las diez fallas de Cuentas claras encontradas en las pruebas adversariales del 2026-12-18. Cada corrección llega con una prueba que falla con el código anterior y pasa con el nuevo. Tres de ellas cambian lo que decía la ficha v05, y la v06 aprobada lo recoge: el borrado inmediato, el «Deshacer» que se cierra con el siguiente cambio y se pausa con el foco, y la marca decimal que se adapta al cambiar de idioma.

## Alcance

Las diez fallas, confirmadas en local y en staging (`49b3630`):

1. **C1 · Borrar no borraba.** «Borrar estas cuentas» y «Empezar unas nuevas» dejaban la clave guardada durante los 6 s de «Deshacer». Una recarga en ese tiempo reabría las cuentas sin preguntar («Beto le paga $50 a Ana»); cerrar la pestaña las dejaba para la próxima visita durante 30 días.
2. **C2 · «Deshacer» pisaba lo posterior.** Quitar a Beto, agregar a Dani y tocar «Deshacer» dejaba Ana, Beto y Caro, sin Dani; un monto cambiado después volvía a su valor anterior.
3. **C3 · Doble clic en una ×.** Quitaba a dos personas (o dos gastos) y «Deshacer» recuperaba solo a la segunda.
4. **C4 · Cambiar de idioma con centavos.** «1234,50» en español daba en inglés «Fix the marked amounts» sin pagos, y al revés igual. Con una propina fija inválida, ningún monto aparecía marcado y el enlace decía «Add a tip».
5. **C5 · Doble clic en ✓.** Marcaba dos pagos distintos y mostraba «Listo, quedaron a mano».
6. **C6 · Foco perdido al vencer «Deshacer».** El foco caía al `body`.
7. **C7 · El total pisaba «Ver detalle».** A 320 px, $2.469.135,78 lo invadía 21 px.
8. **C8 · Nombres sin espacios a 320 px.** «mariana.fernandez.fuente@correo.mx» desplazaba el formulario de gasto 60 px de lado; 40 letras sin espacios desplazaban el detalle 294 px y encogían la × del chip a 16 px.
9. **C9 · Nombres engañosos.** U+202E invertía la línea del pago («anA a 03$ agap el Boto»); «José» en NFC y en NFD contaban como dos personas; el mapa cortaba un emoji por la mitad.
10. **C10 · Valores guardados fuera de los límites.** Un gasto de 9.007.199.254.740.991 centavos y una fecha en 2099 se aceptaban.

## Exclusiones relevantes

* Los riesgos del informe que no fallan: el tercer decimal que convierte «12,50» en «12500» (aprobado en la v05), las iniciales repetidas del mapa con más de 8 personas y las varias pestañas (límite declarado).
* Dependencias nuevas, cambios en otras miniapps, en la plataforma o en contratos compartidos.
* Abrir la PR o fusionar, que esperan la indicación del propietario. Producción.

## Decisiones aprobadas aplicables

* ADR-MMA-029 y la [ficha v06](../../product-specs/cuentas-claras.md), aprobada el 2026-12-18 con este plan.
* ADR-MMA-022 (estándar frontend), FE-M06, PROD-03 y la [norma de idioma](../../standards/LANGUAGE.md).
* H-005, H-007 y H-009.

## Trabajo previsto

### I1 · Correcciones con pruebas

* **Entrada.** Plan autorizado y ficha v06 aprobada; rama desde `staging` (`49b3630`).
* **Trabajo.** Para cada falla, primero una prueba que falla con el código actual, con el número que lo demuestra; después la corrección mínima en `src/miniapps/cuentas-claras/`.
* **Salida.** Pruebas nuevas en verde; pruebas de Cuentas claras, `astro check`, ESLint y Prettier sin errores.

### I2 · Regresión y análisis final

* **Entrada.** I1 completada.
* **Trabajo.** `npm run verify` completo, repaso del diff y de las reproducciones del informe sobre el build final.
* **Salida.** Evidencia en este plan y commit en la rama. Parada: el propietario decide la PR.

## Entorno y herramientas

* Node 24 de `/opt/node24/bin`, `ASTRO_TELEMETRY_DISABLED=1` y Chromium de Playwright.
* Nombres y montos sintéticos escritos en la propia prueba; nunca datos reales.

## Criterios de aceptación

* Las diez fallas dejan de reproducirse, cada una con su prueba nueva.
* CC-A01 a CC-A12 de la ficha siguen cumpliéndose: las pruebas existentes pasan sin debilitarse. Las que comprobaban el contrato de la v05 que cambia (la clave presente durante los 6 s de «Deshacer») se ajustan al de la v06.
* `npm run verify` en verde.

## Pruebas adversariales (2026-12-18)

A pedido del propietario, se atacó Cuentas claras sobre un build local con nombres y montos sintéticos escritos en la propia prueba: guardado y borrado, «Deshacer», doble clic y doble toque, cambio de idioma, datos guardados editados, nombres raros, pantallas angostas con texto grande, accesibilidad y rendimiento. Cada falla se confirmó también en staging (`49b3630`) antes de corregirla. Las diez se corrigieron en I1; cada una tiene una prueba que falló con el código anterior, con el número que lo mostró.

**Fallas corregidas:**

1. **C1 · Borrar ahora borra.** «Borrar estas cuentas» y «Empezar unas nuevas» quitan la clave del navegador al instante. Lo anterior queda solo en memoria y «Deshacer» lo vuelve a escribir. Antes, la clave seguía guardada durante los 6 s y una recarga a los 0,5 s reabría «Beto le paga $50 a Ana». Ahora la recarga muestra «¿Quiénes estaban?», sin pagos ni clave.
2. **C2 · «Deshacer» se cierra con el siguiente cambio.** Agregar, quitar, escribir un monto o marcar un pago cierra el «Deshacer» pendiente. Antes, después de quitar a Beto y agregar a Dani quedaba 1 «Deshacer» abierto, y tocarlo dejaba a Ana, Beto y Caro, sin Dani. Ahora quedan 0 y Dani sigue.
3. **C3 · Doble clic en una ×.** Un doble clic o dos toques rápidos sobre un botón actúan una sola vez. El teclado no cuenta, así que Enter siempre actúa. Antes, un doble clic en la × de Beto quitaba a Beto y a Caro, y en la lista de gastos quitaba dos gastos. Ahora quita solo a Beto, y «Deshacer» lo trae de vuelta.
4. **C4 · Cambio de idioma con centavos.** Al recuperar las cuentas, el monto de una persona en la cuenta o una propina fija con 1 o 2 decimales toma la marca decimal del idioma (D-C10, enmendada en la v06). «1234,50» escrito en español da en inglés «Beto pays Ana $617.25». Una propina fija «15.5» escrita en inglés da en español «Beto le paga $625 a Ana». Un monto guardado que aun así no se puede leer muestra su error desde que se llega al campo. Una propina fija ilegible cambia el enlace a «Propina: revisa el monto». Antes: «Fix the marked amounts» sin pagos, y con la propina, ningún monto marcado y el enlace «Add a tip».
5. **C5 · Doble clic en ✓.** La misma guarda de C3 marca un solo pago. Antes marcaba 2 de 2 y mostraba «Listo, quedaron a mano». Ahora marca 1 y «Caro le paga $30 a Ana» sigue pendiente.
6. **C6 · Foco al vencer «Deshacer».** Si «Deshacer» vence con el foco dentro, el foco pasa al campo del paso o, si no hay campo, a su título. La cuenta de 6 s se pausa mientras el foco de teclado (`:focus-visible`) o el puntero del mouse están sobre el aviso, y sigue con el tiempo que quedaba al salir (WCAG 2.2.1). Antes, el foco caía al `body`. Ahora queda en el campo «Nombre».
7. **C7 · El total y «Ver detalle».** Cuando no caben juntos, el enlace baja de línea. Antes, a 320 px, $2.469.135,78 invadía el enlace 17 px en la prueba (21 px en la reproducción del informe). Ahora, 0 px.
8. **C8 · Nombres sin espacios.** Los nombres, los conceptos y los avisos se cortan donde haga falta. La × del chip ya no se encoge, y las etiquetas de las casillas no pasan del ancho disponible. Antes, a 320 px:
   * la × junto a 40 letras sin espacios medía 16,47 px;
   * el formulario de gasto se desplazaba de lado 407 px (60 px con «mariana.fernandez.fuente@correo.mx»);
   * la lista de gastos, 294 px (medido en staging);
   * el detalle, 313 px.

   Ahora no hay desplazamiento lateral y la × mide 48 px o más.
9. **C9 · Nombres engañosos.** Los nombres y los conceptos se normalizan a NFC y pierden los caracteres invisibles y de dirección, como U+202E. Pasa al escribirlos y al leer lo guardado. Dos nombres que solo difieren en eso cuentan como el mismo. Las uniones que forman un emoji se conservan. El mapa corta los nombres por caracteres visibles.
   * **Antes:**
     * U+202E se conservaba y la línea del pago se leía al revés;
     * «José» en NFC y en NFD eran dos personas;
     * el mapa dejaba un sustituto suelto («�»).
   * **Cuentas guardadas antes de la v06:** se limpian al leerlas y no se descartan. Solo si la limpieza deja dos nombres iguales se descartan, como cualquier dato inválido.
10. **C10 · Valores guardados fuera de los límites.** Lo guardado se descarta con el aviso de siempre si tiene:
    * un gasto mayor que el máximo de un gasto ($100.000.000);
    * un pago marcado mayor que el máximo posible;
    * un último cambio con más de un día de adelanto.

    Antes, un gasto de 9.007.199.254.740.991 centavos mostraba «Total: $90.071.992.547.409,91», y una fecha en 2099 no caducaba hasta entonces.

**Pruebas nuevas y ajustadas:**

* `src/miniapps/cuentas-claras/tests/robust.spec.ts`: once pruebas, en la computadora y en el celular, salvo tres que miden un solo tamaño o necesitan un mouse. Todas fallaron con el código anterior, con los números de arriba.
* `domain.test.ts`: limpieza y comparación de nombres (U+202E, NFC y NFD, uniones de emoji). También el cambio de marca decimal, que solo toca la cuenta y la propina fija.
* `stored.test.ts`:
  * un gasto y un pago por encima del máximo;
  * el gasto más grande permitido, que se acepta;
  * una fecha futura con un día de margen;
  * nombres y conceptos limpiados al leerlos.
* `PaymentsMap.test.tsx`: el mapa nunca corta un carácter.
* **Ajustadas al contrato de la v06, sin debilitarlas:**
  * `saving.spec.ts`: «Empezar unas nuevas» deja la clave ausente al instante. Antes la prueba la esperaba presente.
  * `App.test.tsx`: la clave falta al borrar, vuelve con «Deshacer» y sigue ausente a los 6 s.
  * En la misma prueba, el botón se enfoca antes del clic, como hace Chromium. El clic de jsdom no mueve el foco. Sin ese paso, el foco que quedaba en el campo «Nombre» pasaba a «Deshacer» como foco de teclado y lo pausaba.

**Sin falla:**

* Editar un ejemplo no toca las cuentas guardadas.
* axe sin infracciones en 16 estados: tema claro y oscuro, errores, avisos, detalle e inglés después del cambio de idioma. Pasa antes y después de las correcciones.
* Con 15 personas, 100 gastos y la CPU 4× más lenta, la acción más lenta tardó 152 ms antes y 144 ms después.
* El diseño no salta sin interacción.
* Un doble clic en «Siguiente» o en «Guardar gasto» no salta pasos ni duplica gastos.
* En ninguna corrida hubo errores de consola, respuestas 4xx ni pedidos fuera del sitio.

**Riesgos que no son fallas,** fuera del alcance según «Exclusiones relevantes»:

* Un tercer decimal convierte «12,50» en «12500». Lo aprobó la v05, y el aviso «Ese monto se ve raro» puede detectarlo.
* Con más de 8 personas, el mapa muestra solo iniciales, y «Persona 1» y «Persona 10» se ven iguales. El mapa es decorativo y la lista es la versión accesible.
* Varias pestañas no se sincronizan. Ya es un límite declarado.
* Observado después de las correcciones: a 320 px con el texto al 200 %, un total de unos $224 millones sale unos 20 px del borde de la tarjeta, sin desplazamiento lateral. Esa combinación va más allá de lo que pide WCAG (320 px al 100 %, o texto al 200 % a 1280 px), y ahí no hay desbordes.

**En staging.** Después del despliegue de `4f4c098`, las diez reproducciones del informe, repetidas en staging, ya no fallan. No hubo errores de consola, respuestas 4xx ni pedidos fuera del sitio.

**Comprobaciones no realizadas:** un lector de pantalla real y Safari en un iPhone real.

**Verificación.** `npm run verify` terminó en verde sobre `af851ea` en unos 14 minutos:

* `astro check` sin errores, avisos ni sugerencias;
* ESLint y Prettier limpios;
* 1031 pruebas unitarias y 113 de componentes;
* 458 E2E en verde y 54 omitidas, las de un solo tamaño de pantalla;
* integración, publicación y promoción en verde.

Las pruebas de Cuentas claras solas: 192 de Vitest y 47 E2E en verde, con 3 omitidas por la misma razón. Las diez reproducciones del informe, repetidas sobre el build final, ya no fallan.

## Punto de parada

Tras I2, el propietario revisa la evidencia y decide si se abre la PR hacia `staging`.

## Progreso

| Iteración interna | Inicio | Fin | Condiciones de salida comprobadas / commits, PR y evidencia | Siguiente paso o bloqueo |
| --- | --- | --- | --- | --- |
| I1 · Correcciones con pruebas | 2026-12-18 | 2026-12-18 | Pruebas que fallaban antes y diez correcciones; `af851ea`. Pruebas de Cuentas claras, `astro check`, ESLint y Prettier sin errores. | Terminada. |
| I2 · Regresión y análisis final | 2026-12-18 | 2026-12-18 | `npm run verify` en verde, reproducciones repetidas sobre el build final y esta evidencia. | El propietario pidió «Si, sube a staging»: [PR #83](https://github.com/aalexlpez/miminiapp/pull/83) fusionada en `staging` (`4f4c098`), despliegue en verde y reproducciones repetidas en staging sin fallas. Aceptado por el propietario. |

## Historial de estado

| Fecha | Estado | Actor | Evidencia o motivo |
| --- | --- | --- | --- |
| 2026-12-18 | `Borrador` | Claude Code | Informe de pruebas adversariales de Cuentas claras con diez fallas confirmadas en local y en staging. |
| 2026-12-18 | `Aprobado` y `Autorizado` | Propietario | «Si, corrigelo», en respuesta a «¿Corrijo las 10 en CC-02, en esa rama nueva, con la opción A en C4 y la pausa en C6, o solo lo que no cambia la ficha?». Aprueba también la ficha v06 y la rama. Registrado por Claude Code. |
| 2026-12-18 | `En curso` | Claude Code | Inicio de I1. |
| 2026-12-18 | `En curso` → `Verificado` | Claude Code | Diez fallas corregidas, cada una con su prueba; `npm run verify` en verde. Falta la aceptación del propietario. |
| 2026-12-18 | `Verificado` → `Aceptado` | Propietario | A «¿Aceptas CC-02 y este cambio tras probarlos en staging?» el propietario responde «Acepto ambos»: acepta CC-02 y [PEND-018](../tech-debt-tracker.md#pend-018--empezar-unas-cuentas-nuevas-desde-los-pagos). Antes, la [PR #83](https://github.com/aalexlpez/miminiapp/pull/83) se integró en `staging` en `4f4c098` con el despliegue en verde. Los riesgos fuera del alcance quedan registrados en «Pruebas adversariales». Registrado por Claude Code. |
