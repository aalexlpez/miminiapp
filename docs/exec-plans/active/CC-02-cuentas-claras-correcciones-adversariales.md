# CC-02 · Cuentas claras: correcciones de las pruebas adversariales

## Control

* **Estado:** `En curso`
* **ID del plan:** CC-02.
* **Rama de trabajo estable:** `claude/cc-02-correcciones-adversariales`, creada el 2026-12-18 desde `staging` en `49b3630` (merge de la PR #82). El propietario la autoriza con el plan; no se usa para otro plan.
* **Iteración actual:** I1 · Correcciones con pruebas.
* **Responsable de aprobación, autorización y aceptación:** propietario de MiMiniApp.
* **Agente ejecutor:** Claude Code. Según H-009, es el único agente para este plan, su rama y la miniapp `cuentas-claras` mientras el plan esté abierto.
* **Creado / última actualización:** 2026-12-18 / 2026-12-18.
* **Dependencias / bloqueos de inicio:** ninguno. [CC-01](../completed/CC-01-cuentas-claras.md) está `Aceptado` y cerrado; según [PLANS.md](../../PLANS.md), un defecto posterior se corrige en un plan nuevo y CC-01 no se reabre.
* **Autorización vigente:** el 2026-12-18, tras recibir el informe de pruebas adversariales, el propietario responde «Si, corrigelo» a la pregunta «¿Corrijo las 10 en CC-02, en esa rama nueva, con la opción A en C4 y la pausa en C6, o solo lo que no cambia la ficha?». Aprueba este plan, la [ficha v06](../../product-specs/cuentas-claras.md) y la rama, y autoriza I1 e I2. No autoriza abrir la PR, fusionar ni producción.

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

## Punto de parada

Tras I2, el propietario revisa la evidencia y decide si se abre la PR hacia `staging`.

## Progreso

| Iteración interna | Inicio | Fin | Condiciones de salida comprobadas / commits, PR y evidencia | Siguiente paso o bloqueo |
| --- | --- | --- | --- | --- |
| I1 · Correcciones con pruebas | 2026-12-18 | — | — | Pruebas que fallan y correcciones. |
| I2 · Regresión y análisis final | — | — | — | Espera a I1. |

## Historial de estado

| Fecha | Estado | Actor | Evidencia o motivo |
| --- | --- | --- | --- |
| 2026-12-18 | `Borrador` | Claude Code | Informe de pruebas adversariales de Cuentas claras con diez fallas confirmadas en local y en staging. |
| 2026-12-18 | `Aprobado` y `Autorizado` | Propietario | «Si, corrigelo», en respuesta a «¿Corrijo las 10 en CC-02, en esa rama nueva, con la opción A en C4 y la pausa en C6, o solo lo que no cambia la ficha?». Aprueba también la ficha v06 y la rama. Registrado por Claude Code. |
| 2026-12-18 | `En curso` | Claude Code | Inicio de I1. |
