# RM-03 · Receta a medida: correcciones de las pruebas adversariales

## Control

* **Estado:** `Aceptado` el 2026-12-22 por el propietario («Acepto RM-03»), tras revisarlo en `staging`. Plan cerrado en `completed/`. Producción no está autorizada.
* **ID del plan:** RM-03. No confundir con el criterio RM-03 de la [ficha](../../product-specs/receta-a-medida.md#aceptación-y-evidencia), que comprueba los valores pequeños y las fracciones.
* **Rama de trabajo estable:** `claude/rm-03-correcciones-adversariales`, creada el 2026-12-22 desde `staging` en `eb8d943` (merge de la PR #88). El propietario la autoriza con el plan; no se usa para otro plan.
* **Iteración actual:** ninguna; I1 e I2 terminadas. [PR #89](https://github.com/aalexlpez/miminiapp/pull/89) fusionada en `staging` el 2026-12-22 (`ff6af50`), con el despliegue en verde en el segundo intento. Producción sigue sin autorizar.
* **Responsable de aprobación, autorización y aceptación:** propietario de MiMiniApp.
* **Agente ejecutor:** Claude Code. Según H-009, es el único agente para este plan, su rama y la miniapp `receta-a-medida` mientras el plan esté abierto.
* **Creado / última actualización:** 2026-12-22 / 2026-12-22.
* **Dependencias / bloqueos de inicio:** ninguno. [RM-01](../completed/RM-01-receta-a-medida.md) y [RM-02](../completed/RM-02-receta-a-medida-experiencia-movil.md) están `Aceptado` y cerrados; según [PLANS.md](../../PLANS.md), un defecto posterior se corrige en un plan nuevo y no se reabren.
* **Autorización vigente:** el 2026-12-22, tras recibir el informe de pruebas adversariales, el propietario responde «Corregir las seis» a la pregunta «¿Preparo RM-03 y la ficha v05 para corregir las seis fallas, o solo las de gravedad alta y media?». Aprueba este plan, la [enmienda v05 de la ficha](../../product-specs/receta-a-medida.md#enmienda-v05--aprobada-el-2026-12-22), con las correcciones que proponía el informe, y la rama, y autoriza I1 e I2. No autoriza abrir la PR, fusionar ni producción. El 2026-12-22, a «¿Abro la PR de RM-03 hacia staging?» el propietario responde «Abrir la PR»: autoriza abrir la [PR #89](https://github.com/aalexlpez/miminiapp/pull/89). Fusionarla y producción siguen sin autorizar. El mismo día, con «Vigilar y fusionar», autoriza fusionarla en `staging` cuando sus comprobaciones pasen; producción sigue sin autorizar.

## Objetivo y resultado esperado

Corregir las seis fallas de Receta a medida encontradas en las pruebas adversariales del 2026-12-22. Cada corrección llega con una prueba que falla con el código anterior y pasa con el nuevo. La enmienda v05 recoge lo que cambia del contrato: listas numeradas, rótulos con cantidad, temperaturas, cifras de otros alfabetos, campos de porciones y «Deshacer» tras el ejemplo.

## Alcance

Las seis fallas, confirmadas en local y en staging (`eb8d943`) con los mismos resultados:

1. **R1 · Líneas numeradas o rotuladas sin ajustar (gravedad alta).** Con 4 → 8 porciones, «1. 2 tazas de harina», «3) 100 g de azúcar», «Para la masa: 200 g de harina» y «For the dough: 2 cups flour» quedaban «Tal cual». La copia decía «×2 · 8 porciones», pero conservaba 2 tazas y 100 g sin el aviso de líneas sin ajustar, y la imagen igual. El analizador las tomaba por notas, como «1. Mezcla…» o «Para la salsa».
2. **R2 · El ejemplo borraba la receta sin deshacer (gravedad media).** Con una receta escrita, «Probar con 2 huevos» seguía visible y, al tocarlo, reemplazaba el texto y la sesión guardada sin ofrecer «Deshacer».
3. **R3 · «Porciones que quiero» no se podía vaciar (gravedad media).** Al borrar el 8 volvía a aparecer el 8; escribir después 12 dejaba «812» y un error.
4. **R4 · Temperaturas escaladas (gravedad media-baja).** «180 ºC» pasaba a 360 ºC, «350 F» a 700 F y «180 grados» a 360. Solo `180 °C` se reconocía como nota.
5. **R5 · Espacios en las porciones (gravedad baja).** «8 » mostraba «Escribe un número entero del 1 al 99.».
6. **R6 · Cifras de otros alfabetos (gravedad baja).** «２ huevos» y «٢ tazas de leche» quedaban «Tal cual» en lugar de pedir revisión.

## Exclusiones relevantes

* Lo que el informe revisó sin falla: cantidades enormes o diminutas en «Tengo…» (sin desbordamiento a 320 px), palabras largas sin espacios, doble clic en «Deshacer» y «Empezar otra vez», cambio de idioma con referencia activa y rendimiento con 60 líneas y la CPU 4× más lenta.
* La observación de que una cantidad diminuta en «Tengo…» da fracciones absurdas, como «7/150000000000000000000000000000 g». Queda registrada como riesgo, no se corrige en este plan.
* Dependencias nuevas, cambios en otras miniapps, en la plataforma o en contratos compartidos.
* Abrir la PR o fusionar, que esperan la indicación del propietario. Producción.

## Decisiones aprobadas aplicables

* ADR-MMA-026 y la [ficha](../../product-specs/receta-a-medida.md) con su enmienda v05, aprobada el 2026-12-22 con este plan.
* ADR-MMA-022 (estándar frontend), FE-M06, PROD-03 y la [norma de idioma](../../standards/LANGUAGE.md).
* H-005, H-007 y H-009.

## Trabajo previsto

### I1 · Correcciones con pruebas

* **Entrada.** Plan autorizado y enmienda v05 aprobada; rama desde `staging` (`eb8d943`).
* **Trabajo.** Para cada falla, primero una prueba que falla con el código actual, con el número que lo demuestra; después la corrección mínima en `src/miniapps/receta-a-medida/`.
* **Salida.** Pruebas nuevas en verde; pruebas de Receta a medida, `astro check`, ESLint y Prettier sin errores.

### I2 · Regresión y análisis final

* **Entrada.** I1 completada.
* **Trabajo.** `npm run verify` completo, repaso del diff y de las reproducciones del informe sobre el build final.
* **Salida.** Evidencia en este plan y commit en la rama. Parada: el propietario decide la PR.

## Entorno y herramientas

* Node 24 de `/opt/node24/bin`, `ASTRO_TELEMETRY_DISABLED=1` y Chromium de Playwright.
* Recetas sintéticas escritas en la propia prueba; nunca datos reales.

## Criterios de aceptación

* Las seis fallas dejan de reproducirse, cada una con su prueba nueva.
* RM-01 a RM-08 de la ficha siguen cumpliéndose: las pruebas existentes pasan sin debilitarse.
* `npm run verify` en verde.

## Pruebas adversariales (2026-12-22)

A pedido del propietario, se atacó Receta a medida sobre un build local con recetas sintéticas escritas en la propia prueba, en la computadora y a 320 px:

* el analizador: listas numeradas, rótulos, temperaturas, separadores, cifras de otros alfabetos, números enormes y diminutos;
* los campos de porciones, «Tengo…» y «Deshacer»;
* el cambio de idioma con una referencia activa;
* el doble clic, el desplazamiento lateral y el rendimiento con 60 líneas y la CPU 4× más lenta.

Cada falla se confirmó también en staging (`eb8d943`), con los mismos resultados, antes de corregirla. Las seis se corrigieron en I1; cada una tiene una prueba que falló con el código anterior, con el resultado que lo mostró.

**Fallas corregidas:**

1. **R1 · Líneas numeradas y rotuladas.** Un «1.» o «3)» seguido de una cantidad se trata como una viñeta, así que la línea se ajusta y conserva el número en la copia. «1. Mezcla…», «2. 20 min…» y «4. 180 °C» siguen como notas. «Para la masa: 200 g de harina» y «For the dough: 2 cups flour» pasan a «Revisar», con la ayuda de poner cada cantidad en su línea; «Para la salsa» sigue como encabezado. Antes, con 4 → 8 porciones, la copia decía «1. 2 tazas de harina» sin el aviso de líneas sin ajustar. Ahora dice «1. 4 tazas de harina», «3) 200 g de azúcar» y el aviso por la línea rotulada.
2. **R2 · «Deshacer» tras el ejemplo.** Si ya había una receta o porciones, «Probar con 2 huevos» la reemplaza, ofrece «Deshacer» y deja el editor abierto para que se vea. «Deshacer» devuelve el texto, las porciones y la sesión. Antes había 0 botones «Deshacer». Con el editor vacío, el ejemplo abre el resultado como antes.
3. **R3 · «Porciones que quiero» se puede vaciar.** Mientras está vacío, el resultado conserva el último objetivo y no hay error; al salir vacío vuelve a mostrarlo. Antes, al borrar el 8 volvía el 8 y escribir 12 dejaba «812». Ahora queda «12».
4. **R4 · Temperaturas.** `180 ºC`, `180º`, `180°`, `180 grados`, `350 degrees`, `350 F` y `180 C` quedan «Tal cual». La C o la F tienen que ir en mayúscula y solas, así que «2 Cebollas» y «1 Cup flour» siguen siendo ingredientes. Antes, «180 ºC» pasaba a 360 ºC y «350 F» a 700 F.
5. **R5 · Espacios en las porciones.** Los dos campos ignoran los espacios del principio y del final. Antes, «8 » mostraba «Escribe un número entero del 1 al 99.».
6. **R6 · Cifras de otros alfabetos.** «２ huevos» y «٢ tazas de leche» piden «Revisar cantidad», y «2 tazas de harina ٣», «Revisar» por tener más de una cantidad. Antes quedaban «Tal cual».

**Pruebas nuevas:**

* `domain.test.ts`: 18 casos, de los que 14 fallaron con el código anterior. Los otros 4 son guardas que ya pasaban: los tres encabezados («Para la salsa», «Para la salsa:» y «For the topping (optional)») y la que comprueba que «2 Cebollas» y «1 Cup flour» siguen siendo ingredientes.
* `App.test.tsx`: 4 pruebas de componentes, todas fallidas con el código anterior:
  * la copia con líneas numeradas, que antes no se podía hacer porque no quedaba ninguna cantidad reconocida;
  * «Deshacer» tras el ejemplo;
  * el campo vaciado, que antes volvía a «8»;
  * los espacios, que antes daban la alerta.

Las pruebas que ya tenía Receta a medida pasan sin cambios: 63 de Vitest y 50 E2E.

**Sin falla:**

* Una cantidad enorme o diminuta en «Tengo…» no desborda a 320 px.
* Las palabras largas sin espacios no causan desplazamiento lateral.
* El doble clic en «Deshacer» y en «Empezar otra vez» actúa una sola vez.
* Al cambiar de idioma se conservan la referencia y «Rinde ≈ 5,3».
* 60 líneas con fracciones de 45 cifras responden bien con la CPU 4× más lenta.
* En ninguna corrida hubo errores de consola.

**Riesgo que no es falla,** fuera del alcance según «Exclusiones relevantes»: una cantidad diminuta en «Tengo…» da fracciones absurdas, como «7/150000000000000000000000000000 g».

**Reproducciones del informe sobre el build final:** R1 ajusta las tres líneas numeradas y la copia lleva «1. 4 tazas de harina»; R2 ofrece 1 «Deshacer»; R3 deja el campo vacío y después «12»; R4 deja las temperaturas «Tal cual»; R5 no muestra alertas; R6 pide revisar las dos líneas.

**En staging.** El despliegue de `ff6af50` (Actions 51067147567) preparó y publicó la versión, pero la prueba remota falló en 5 de 36 pruebas: accesibilidad de las portadas, las páginas institucionales y el 404, y el foco visible en inglés. Todas pidieron `/_astro/global.CBzG_Uqx.css`, la hoja de estilos de la versión anterior, que respondió 404: el borde servía todavía el HTML anterior en caché, con la versión nueva ya publicada. Sin estilos, axe vio dianas pequeñas y el foco sin contorno. Es la misma propagación que en el despliegue de TP-01 del 2026-12-21, y el diff no toca la plataforma ni esas páginas. Minutos después, staging servía el HTML nuevo con `global._P0O07Bd.css`, la misma hoja que el build local, con respuesta 200. Repetidas desde aquí contra staging, las mismas pruebas remotas pasan: 30 en verde. La de identidad de la versión no se pudo repetir, porque pide la huella del paquete que solo tiene el flujo, pero en el flujo ya había pasado. Las reproducciones del informe, repetidas en staging, ya no fallan: R1 ajusta las líneas numeradas y la copia lleva «1. 4 tazas de harina»; R2 ofrece «Deshacer»; R3 deja el campo vacío y después «12»; R4 deja las temperaturas «Tal cual»; R5 no muestra alertas; R6 pide revisar. No hubo errores de consola.

El propietario pidió «Relanzar el flujo»: el segundo intento de Actions 51067147567 terminó en verde, con la preparación y la prueba remota completas.

**Comprobaciones no realizadas:** un lector de pantalla real y Safari en un iPhone real.

**Verificación.** `npm run verify` terminó en verde sobre `21612a5` en unos 14 minutos:

* `astro check` sin errores, avisos ni sugerencias;
* ESLint y Prettier limpios;
* 1050 pruebas unitarias y 119 de componentes;
* 477 E2E en verde y 61 omitidas, las de un solo tamaño de pantalla;
* integración, publicación y promoción en verde.

Las pruebas de Receta a medida solas: 85 de Vitest y 50 E2E en verde.

## Punto de parada

Tras I2, el propietario revisa la evidencia y decide si se abre la PR hacia `staging`.

## Progreso

| Iteración interna | Inicio | Fin | Condiciones de salida comprobadas / commits, PR y evidencia | Siguiente paso o bloqueo |
| --- | --- | --- | --- | --- |
| I1 · Correcciones con pruebas | 2026-12-22 | 2026-12-22 | Pruebas que fallaban antes (`f27d722`) y seis correcciones (`21612a5`). Pruebas de Receta a medida, `astro check`, ESLint y Prettier sin errores. | Terminada. |
| I2 · Regresión y análisis final | 2026-12-22 | 2026-12-22 | `npm run verify` en verde, reproducciones repetidas sobre el build final y esta evidencia. | El propietario pidió abrir la PR y fusionarla: [PR #89](https://github.com/aalexlpez/miminiapp/pull/89) fusionada en `staging` (`ff6af50`). Prueba remota en rojo por la caché en el primer intento y en verde en el segundo, relanzado a pedido del propietario; reproducciones repetidas en staging sin fallas. Aceptado por el propietario. |

## Historial de estado

| Fecha | Estado | Actor | Evidencia o motivo |
| --- | --- | --- | --- |
| 2026-12-22 | `Borrador` | Claude Code | Informe de pruebas adversariales de Receta a medida con seis fallas confirmadas en local y en staging. |
| 2026-12-22 | `Aprobado` y `Autorizado` | Propietario | «Corregir las seis», en respuesta a «¿Preparo RM-03 y la ficha v05 para corregir las seis fallas, o solo las de gravedad alta y media?». Aprueba también la enmienda v05 de la ficha y la rama. Registrado por Claude Code. |
| 2026-12-22 | `En curso` | Claude Code | Inicio de I1. |
| 2026-12-22 | `En curso` → `Verificado` | Claude Code | Seis fallas corregidas, cada una con su prueba; `npm run verify` en verde. Falta la aceptación del propietario. |
| 2026-12-22 | `Verificado` → `Aceptado` | Propietario | A «¿Pruebas Receta a medida en staging y me dices si aceptas RM-03?» el propietario responde «Acepto RM-03». Antes, la [PR #89](https://github.com/aalexlpez/miminiapp/pull/89) se integró en `staging` en `ff6af50`, con el despliegue en verde en el segundo intento. El riesgo fuera del alcance queda registrado en «Pruebas adversariales». Registrado por Claude Code. |
