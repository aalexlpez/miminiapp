# MF-02 · Minifoto: correcciones de las pruebas adversariales

## Control

* **Estado:** `Aceptado` el 2026-12-21 por el propietario («acepto MF-02»), tras revisar Minifoto en `staging`. Plan cerrado en `completed/`. Producción no está autorizada.
* **ID del plan:** MF-02.
* **Rama de trabajo estable:** `claude/fervent-mayer-w2ghbc`, creada el 2026-12-17 desde `staging` en `f739921` (merge de la PR #81). Es la rama que la sesión de Claude Code tiene asignada; no se usa para otro plan.
* **Iteración actual:** ninguna; I1 e I2 terminadas. La [PR #82](https://github.com/aalexlpez/miminiapp/pull/82) está fusionada en `staging` y desplegada. Aceptado el 2026-12-21. Producción sigue sin autorizar.
* **Responsable de aprobación, autorización y aceptación:** propietario de MiMiniApp.
* **Agente ejecutor:** Claude Code. Según H-009, es el único agente para este plan, su rama y la miniapp `minifoto` mientras el plan esté abierto.
* **Creado / última actualización:** 2026-12-17 / 2026-12-21.
* **Dependencias / bloqueos de inicio:** ninguno. [MF-01](../completed/MF-01-minifoto.md) está `Aceptado` y cerrado; según [PLANS.md](../../PLANS.md), un defecto posterior se corrige en un plan nuevo y MF-01 no se reabre.
* **Autorización vigente:** el 2026-12-17, tras recibir el informe de pruebas adversariales, el propietario responde «Corregir las nueve» a la pregunta «¿Apruebas corregir las 9 fallas en un ExecPlan nuevo MF-02 y dejar los riesgos como límites declarados?». Aprueba este plan y autoriza I1 e I2. No autoriza abrir la PR ni producción.

## Objetivo y resultado esperado

Corregir las nueve fallas de Minifoto encontradas en las pruebas adversariales del 2026-12-17, dentro de lo que ya dicen la [ficha v01](../../product-specs/minifoto.md) y la [experiencia v01](../../product-specs/minifoto-experiencia.md). Cada corrección llega con una prueba que falla con el código anterior y pasa con el nuevo. Los riesgos que necesitan una decisión quedan registrados como límites, sin cambiar la ficha.

## Alcance

Las nueve fallas, confirmadas en local y en staging:

1. **Resultado viejo con el límite nuevo.** Durante la espera de 250 ms tras cambiar el peso, la medida o el encuadre, se mostraba el resultado anterior con «Pesa menos de {nuevo límite} ✓», y «Guardar foto» lo entregaba: 192 995 bytes con «Pesa menos de 15 KB».
2. **Aperturas superpuestas.** Una foto soltada o pegada mientras se preparaba el ejemplo (u otra foto) quedaba reemplazada por la anterior.
3. **Callejón sin salida en el celular.** Con la medida incompleta o con un error oculto en «Medida» plegada, «Reducir foto» llevaba a «Lista» sin resultado ni explicación.
4. **Texto al 200 % en el celular.** «Atrás» quedaba fuera de la pantalla por la izquierda, y «Medida» y el zoom de la comparación desplazaban la página de costado.
5. **Foco perdido con el teclado** al abrir la foto o el ejemplo, al girar, en los límites del zoom, con «Otra foto», «Hacerla de…» e «Intentar de nuevo».
6. **SVG que no se puede reducir.** Un SVG con `foreignObject` se abría, pero el lienzo quedaba bloqueado y «Intentar de nuevo» fallaba siempre.
7. **Propuesta fuera de rango.** La propuesta de «No cabe» podía tener un lado de menos de 16 px.
8. **Descargas repetidas.** Tres clics seguidos en «Guardar foto» daban tres descargas.
9. **Marco fuera de la foto.** Con movimiento activo, «Centrar» o alejar junto a un borde dibujaba el marco hasta 190 px fuera de la foto durante unos 140 ms.

## Exclusiones relevantes

* Los riesgos que necesitan decisión (ver «Límites declarados»): no se cambian límites, textos de la ficha, el *worker* (Q2 de MF-01) ni el despliegue.
* Dependencias nuevas, cambios en otras miniapps, en la plataforma o en contratos compartidos.
* Abrir la PR o fusionar, que esperan la indicación del propietario. Producción.

## Decisiones aprobadas aplicables

* ADR-MMA-028 y sus precisiones, la ficha v01 con sus enmiendas (incluidas Q7 y Q8) y la experiencia v01 con D-M1 a D-M5.
* ADR-MMA-022 (estándar frontend), FE-Q04/FE-Q05/FE-M06, PROD-03 y la [norma de idioma](../../standards/LANGUAGE.md).
* H-005, H-007 y H-009.

## Trabajo previsto

### I1 · Correcciones con pruebas

* **Entrada.** Plan autorizado; rama desde `staging` (`f739921`).
* **Trabajo.** Para cada falla, primero una prueba que falla con el código actual, con el número que lo demuestra; después la corrección mínima en `src/miniapps/minifoto/`.
* **Salida.** Pruebas nuevas en verde; pruebas de Minifoto, `astro check`, ESLint y Prettier sin errores.

### I2 · Regresión y análisis final

* **Entrada.** I1 completada.
* **Trabajo.** `npm run verify` completo, repaso del diff y de las reproducciones del informe sobre el build final.
* **Salida.** Evidencia en este plan y commit en la rama. Parada: el propietario decide la PR.

## Entorno y herramientas

* Node 24 de `/opt/node24/bin`, `ASTRO_TELEMETRY_DISABLED=1` y Chromium de Playwright.
* Fotos y archivos sintéticos generados en la propia prueba; nunca archivos reales.

## Criterios de aceptación

* Las nueve fallas dejan de reproducirse, cada una con su prueba nueva.
* MF-01 a MF-11 de la ficha siguen cumpliéndose: las pruebas existentes de Minifoto pasan sin debilitarse.
* `npm run verify` en verde.

## Pruebas adversariales (2026-12-17)

A pedido del propietario, se atacó Minifoto sobre un build local con fotos y archivos sintéticos generados en la propia prueba: concurrencia, movimiento, archivos raros, texto grande, accesibilidad, privacidad sin conexión, rendimiento y seguridad. Cada falla se confirmó también en staging antes de corregirla. Las nueve se corrigieron en I1; cada una tiene una prueba que falló con el código anterior, con el número que lo mostró.

**Fallas corregidas:**

1. **Resultado viejo con el límite nuevo.** Un resultado lleva ahora la clave de lo que se pidió (foto, límite, medida, encuadre e intento) y deja de mostrarse en cuanto algo cambia, sin esperar los 250 ms; mientras tanto, el resultado está ocupado. Antes, con una copia lista para 200 KB, escribir 30 ofrecía en «Guardar foto» 196 091 bytes con «Pesa menos de 30 KB ✓». Ahora no hay enlace ni comprobaciones hasta la copia nueva, que pesa 14 737 bytes en la reproducción con 15 KB. En el celular, «Lista» ya no muestra «190 KB» con la marca: muestra el peso de la foto hasta que llega la copia.
2. **Aperturas superpuestas.** Solo se abre la última foto que se dio; una anterior que termina después se descarta y se libera. Antes, soltar o pegar una foto de 640 × 480 mientras se preparaba el ejemplo terminaba en «4,4 MB · 4000 × 3000».
3. **Callejón sin salida en el celular.** «Reducir foto» queda marcado como no disponible mientras falte una medida válida, como ya pasaba con el peso. Al tocarlo, abre «Medida», muestra el error y lleva al campo que falta o está mal. El error de la medida está fuera de la parte que se pliega, así que plegar «Medida» ya no lo oculta, y los campos lo anuncian con `aria-describedby`. «Escribe el ancho y el alto.» aparece también con los campos vacíos después de intentarlo. Antes: «Paso 3 de 3» con solo el peso de la foto y «Atrás».
4. **Texto al 200 % en el celular.** La barra de abajo, la fila de «Medida» y el zoom de la comparación pasan a otra línea cuando no caben. Antes, a 320 px: «Atrás» 160 px fuera por la izquierda, la flecha de «Medida» de 45 a 67 px y su valor 11 px fuera por la derecha, y el «4×» de la comparación 9 px.
5. **Foco perdido con el teclado.** «Girar», «Acercar», «Alejar», «Elegir foto» y «Probar con un ejemplo» se marcan con `aria-disabled` en vez de desactivarse, así el teclado se queda en ellos. Cuando el botón que se usó desaparece, el foco pasa a lo que sigue: el peso después de abrir una foto en la computadora, el título después de «Otra foto», y el resultado después de «Hacerla de…» e «Intentar de nuevo». Antes, el foco volvía al inicio de la página: 10 pulsaciones de Tab para volver al ejemplo y 23 para «Girar».
6. **SVG que no se puede reducir.** Un SVG que bloquea el lienzo (por ejemplo, con `foreignObject`) se rechaza al abrirlo con «No pudimos abrir este archivo como foto. Prueba con un JPG o PNG.». Antes se abría y cada intento terminaba en «Algo salió mal… Intentar de nuevo».
7. **Propuesta fuera de rango.** Una medida fija se achica hasta 16 px en el lado corto, el mínimo que aceptan los campos. Antes, 8000 × 16 a 20 KB proponía 4811 × 10, y al aplicarla aparecía «Usa de 16 a 8000 píxeles.». Ahora dice «Prueba con un peso mayor». «Como está» conserva su mínimo de 320 px en el lado largo.
8. **Descargas repetidas.** Los clics repetidos sobre la misma copia en menos de 1 s se ignoran. Antes, tres clics daban tres descargas.
9. **Marco fuera de la foto.** Cuando el marco crece («Centrar», «Alejar», la rueda), salta a su lugar en vez de deslizarse; al achicarse o moverse conserva su transición. Antes quedaba 187 px fuera con «Centrar», 10 px con «−» y 52 px con la rueda. Ahora, 0 px en los tres casos.

**Pruebas nuevas:**

* `src/miniapps/minifoto/tests/robust.spec.ts`: una prueba por falla, en la computadora y en el celular cuando aplica. Todas fallaron con el código anterior, con los números de arriba.
* `domain.test.ts`: ninguna propuesta tiene un lado de menos de 16 px ni de más de 8000, y todas caben a calidad 0,30.
* `components.test.tsx`: los botones del zoom en su límite se comprueban con `aria-disabled` en vez de `disabled`, y además se comprueba que no hacen nada. Es el mismo contrato con el mecanismo nuevo.

**Sin falla:**

* Archivos vacíos, texto o HTML con extensión de imagen, HEIC falso (aviso de HEIC), 51 MB (aviso), BMP, GIF de 1 × 1, SVG con y sin medidas, SVG de 100 000 × 100 000, SVG con una imagen externa (sin pedidos de red) y PNG de 1 × 20 000, 20 000 × 1 y 30 000 × 30.
* 200 000 mutaciones del lector de Exif: ninguna excepción y 0,74 ms en el peor caso. Los números de peso y medida se leen como dice la ficha.
* Cinco secuencias al azar con semilla fija: la copia final nunca pasa del límite, y sus medidas coinciden con el resumen y con lo pedido.
* Sin conexión, el recorrido completo funciona: cero pedidos de red, nada guardado (almacenamiento, cookies, IndexedDB, cachés ni *service worker*), consola limpia, ninguna URL de blob viva después de «Otra foto», y la URL y el título no cambian.
* axe sin infracciones en 7 estados y 5 configuraciones. El foco nunca queda tapado por las barras fijas. Las áreas táctiles miden 48 px o más, salvo los puntos de los pasos y el «1×» del zoom, con 46 px.
* Arrastrar el marco y sus esquinas con movimiento activo nunca lo saca de la foto.
* Minifoto no usa `innerHTML`, `eval`, red ni almacenamiento; el único `set:html` es su propio CSS. Los enlaces que abren otra pestaña llevan `rel`.

**Rendimiento después de las correcciones** (CPU 4× en la computadora): abrir una foto de 12 MP tarda 0,50 s, contra 0,68 s antes de las correcciones; la comprobación del lienzo bloqueado no tiene un costo medible. Reducirla a 200 KB tarda 1,5 s y a 600 × 600, 0,17 s.

**Verificación.** `npm run verify` en verde sobre `93137c1`, en unos 14 minutos: `astro check` sin errores ni avisos, ESLint y Prettier limpios, 1020 pruebas unitarias, 112 de componentes y 439 E2E (51 omitidas: las de un solo tamaño de pantalla), más integración, publicación y promoción. Las pruebas de Minifoto solas: 54 E2E en verde y 20 omitidas por la misma razón. Las nueve reproducciones del informe, repetidas sobre el build final, ya no fallan.

## Límites declarados

El propietario aceptó dejar estos riesgos como límites declarados al responder «Corregir las nueve». Necesitan una decisión aparte, porque cambian límites, textos de la ficha o el diseño aprobado:

* **«Girar» con fotos grandes.** Con 12 MP y CPU 4×, girar bloquea el hilo principal entre 0,6 y 1,1 s; con 48 MP, 1,1 s. El lienzo por software del navegador sin pantalla puede exagerarlo. Moverlo a un *worker* es la cuestión Q2 de MF-01.
* **Medidas fijas muy grandes.** 8000 × 8000 px, o 30 × 30 cm a 600 ppp (7087 × 7087), crean un lienzo de 50 a 64 MP: con CPU 4×, entre 5,8 y 7,7 s de cálculo, con tareas largas de 0,5 a 1,1 s. En el iPhone es probable que pase del límite de lienzo del navegador. Bajar el máximo cambia los límites de la ficha.
* **PNG gigantes.** Un PNG de 20 000 × 20 000 se abre en 3,7 s con una tarea larga de 370 ms, y en un celular puede agotar la memoria. Es el mismo riesgo declarado en Taller PDF.
* **Anuncio para lectores de pantalla.** La región en vivo conserva «Foto lista…» cuando el resultado nuevo es «No cabe». Confirmarlo necesita un lector de pantalla real.
* **Avisos de `npm audit` de desarrollo** (18: Vite y cross-spawn críticos; Wrangler, Miniflare y ws altos), previos a este plan; en producción, ninguno. El sitio no envía cabeceras de seguridad, ya registrado en TP-01.

**En staging.** A pedido del propietario («vigilalo tú y subelo a staging cuando esté listo»), la [PR #82](https://github.com/aalexlpez/miminiapp/pull/82) entró en `staging` con `quality` en verde (`49b3630`). El flujo de staging quedó en verde (Actions 50165926441). Las nueve reproducciones, repetidas en el sitio de staging, ya no fallan: ningún enlace ni marca vieja al escribir 30 KB, la foto soltada o pegada se queda, «Reducir foto» lleva al campo que falta, nada se sale de la pantalla a 320 y 393 px con texto al 200 %, el foco sigue en su lugar, el SVG bloqueado se rechaza, 8000 × 16 ya no propone 4811 × 10, tres clics dan una descarga y el marco queda a 0 px de la foto.

**Comprobaciones no realizadas:** un lector de pantalla real y un iPhone real.

## Punto de parada

Tras I2, el propietario revisa la evidencia y decide si se abre la PR hacia `staging`.

## Progreso

| Iteración | Inicio | Fin | Evidencia y commit | Siguiente condición |
| --- | --- | --- | --- | --- |
| I1 | 2026-12-17 | 2026-12-17 | Pruebas que fallaban antes y nueve correcciones; `0a9055b` (propuesta) y `93137c1` (resto). | Terminada. |
| I2 | 2026-12-17 | 2026-12-17 | `npm run verify` en verde, reproducciones repetidas sobre el build final y esta evidencia. | El propietario pidió «Abrir la PR» y después «vigilalo tú y subelo a staging cuando esté listo»: [PR #82](https://github.com/aalexlpez/miminiapp/pull/82) fusionada en `staging` (`49b3630`), despliegue en verde y reproducciones en staging sin fallas. Aceptado por el propietario el 2026-12-21. |

## Historial de estado

| Fecha | Estado | Actor | Motivo |
| --- | --- | --- | --- |
| 2026-12-17 | `Borrador` → `Aprobado` → `Autorizado` → `En curso` | Propietario / Claude Code | Pruebas adversariales de Minifoto a pedido del propietario. Con el informe de nueve fallas y cuatro riesgos, responde «Corregir las nueve»: aprueba este plan y autoriza I1 e I2. Empieza I1. |
| 2026-12-17 | `En curso` → `Verificado` | Claude Code | Nueve fallas corregidas, cada una con su prueba; `npm run verify` en verde. Los riesgos quedan en «Límites declarados». Falta la aceptación del propietario. |
| 2026-12-21 | `Verificado` → `Aceptado` | Propietario | Tras revisar Minifoto en `staging` («La he revisado un poco y la veo bien»), a «¿Aceptas MF-02?» el propietario responde «acepto MF-02». Los límites declarados quedan registrados en este plan. Registrado por Claude Code. |
