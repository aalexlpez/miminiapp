# Investigación, ronda 3: qué dos miniapps construir ahora

* **Fecha:** 2026-12-27.
* **Estado:** informe de investigación. No selecciona miniapps ni autoriza nada; la elección es del propietario.
* **Contexto:** continúa la [ronda 1](investigacion-webs-utiles.md) (2026-12-03) y la [ronda 2](investigacion-miniapps-ronda-2.md) (2026-12-10). En `staging` hay seis miniapps: Plan B, Receta a medida, Sopesa, Minifoto, Cuentas claras y MimoPDF.

## 1. Respuesta corta

| Orden | Miniapp | En una frase | Por qué ahora |
| --- | --- | --- | --- |
| 1 | **[Equipos parejos](../product-specs/equipos-parejos.md)** | Pegas la lista del chat, le pones nivel a cada quien en secreto y salen equipos equilibrados. | Uso semanal, se comparte en cada partido y es la más fácil. |
| 2 | **[Copia segura](../product-specs/copia-segura.md)** | Marcas la copia de tu identificación con “Solo para…” y tapas lo que no hace falta. | Preocupación en aumento, gran gancho para video y completa la línea de trámites con Minifoto y MimoPDF. |

Ninguna necesita librerías ni servicios externos. Las dos siguen siendo útiles aunque se publiquen dentro de un mes, y eso importa: hay cuatro miniapps aceptadas esperando turno para producción después de Plan B.

**Alternativa con fecha límite:** «Bingo de metas» para 2027. Es la única tendencia de temporada clara que encontré, pero solo conviene si se adelanta a las demás en la cola de publicación (§5).

## 2. El hallazgo que cambia las cosas

**Casi toda utilidad simple ya tiene entre cuatro y diez versiones gratuitas en español.** Muchas dicen, además, que no piden registro ni suben archivos. La ronda 2 lo vio en las calculadoras; ahora pasa también con las ideas de grupo:

| Idea revisada | Qué apareció en la búsqueda |
| --- | --- |
| ¿Cuál conviene? (precio por kilo o litro, 3x2) | Siete calculadoras en español, varias con ofertas |
| Reto de ahorro de 52 semanas | Más de ocho tablas y calculadoras con fechas de 2027 |
| Juego del impostor con un solo celular | Cuatro versiones web y varias apps |
| Calendario de partidos o torneo | Ocho generadores en español |
| Fondo de pantalla del año en puntos | Más de cinco sitios y apps |
| ¿Cuánto es un millón? y estimaciones tipo Fermi | `cuantoesunmillon.com` en español y siete juegos diarios en inglés |
| Equipos equilibrados por nivel | Cuatro en español |
| Marca de agua para identificaciones | Siete u ocho, casi todas pensadas para el DNI de España |

**Consecuencia.** «Sin registro y sin subir nada» ya no distingue a MiMiniApp. Lo que distingue es resolver un momento concreto mejor que un formulario, que se entienda en un video de 20 segundos y que se sienta hecha para la región. Por eso cada propuesta de abajo se apoya en **un detalle que no encontré en las demás**, no en la idea en sí.

## 3. Ranking

Mantengo los siete criterios de la ronda 2 (1 a 5) y agrego dos que esta ronda mostró decisivos: **demanda** con evidencia y **aguante**, es decir, si seguirá valiendo cuando le toque publicarse. Es una valoración del agente, no un dato medido; una diferencia de uno o dos puntos no significa nada.

| # | Idea | Frec. | Social | Gancho | Difer. | Encaje | Riesgo bajo | Facil. | Demanda | Aguante | **/45** |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | **Equipos parejos** | 5 | 5 | 5 | 3 | 4 | 5 | 5 | 3 | 5 | **40** |
| 2 | **Copia segura** | 3 | 3 | 5 | 3 | 4 | 4 | 4 | 5 | 5 | **36** |
| 3 | ¿Cuánto necesito para pasar? | 4 | 3 | 5 | 2 | 5 | 4 | 5 | 4 | 3 | **35** |
| 4 | Ronda de ahorro (tanda, junta, cundina…) | 4 | 5 | 4 | 3 | 3 | 3 | 3 | 4 | 5 | **34** |
| 5 | Bingo de metas | 3 | 5 | 5 | 4 | 3 | 3 | 4 | 4 | 1 | **32** |
| 5 | Amigo secreto sin correos | 2 | 5 | 3 | 4 | 4 | 5 | 4 | 4 | 1 | **32** |

**Cambios respecto a la ronda 2:**

* **Equipos parejos** sigue primera, con menos diferencia: ya hay versiones web gratuitas con niveles.
* **Ronda de ahorro** baja: existen Tanda+, Tanda Ahorro MX y calculadoras web, y necesita conservar datos durante meses en el navegador (§6).
* **Amigo secreto** baja por temporada. Conviene prepararla en octubre o noviembre de 2027.
* **¿Cuánto es un millón?** sale de la lista: ya hay un sitio en español dedicado justo a eso.

Copia segura y ¿Cuánto necesito para pasar? quedan casi empatadas. Recomiendo Copia segura porque la demanda es más actual, aprovecha lo aprendido con las fotos en Minifoto y no compite con sitios de cientos de calculadoras.

## 4. Las dos recomendadas

### 4.1 Equipos parejos

* **El momento.** Alguien organiza el partido, tiene en el chat una lista numerada de quienes van y tiene que armar equipos sin que nadie se queje.
* **Lo que ya existe.** `yayspinner.com`, `randomtopics.app`, `my2lbox.com` y `team-generator.github.io` equilibran por nivel, gratis.
* **Lo que no encontré en ellas:**
  1. **Pegar la lista del chat tal cual** («1. Ana ✅», «2- Beto») y que se limpie sola.
  2. **Niveles en secreto.** Lo que se comparte no muestra el nivel de nadie: quien organiza no queda mal con quien recibió un 2.
  3. **Decir qué tan parejo quedó** y ofrecer otra combinación igual de pareja.
* **Gancho para video.** Con el ejemplo de la ficha, 10 personas de niveles 1 a 5 se pueden repartir de 126 formas. Solo 22 quedan exactamente parejas, y en 61 (el 48 %) un equipo queda con 4 puntos de ventaja o más. «Si los eligen al azar, casi la mitad de las veces el partido ya está decidido». Son cifras calculadas, no estimadas, y valen para ese ejemplo.

### 4.2 Copia segura

* **El momento.** Te piden una foto de tu identificación para rentar, para un empleo o para un trámite, y no quieres que sirva para nada más.
* **La demanda.**
  * En México, la banca recibió 18,663 reclamaciones por posible robo de identidad en el primer semestre de 2026, frente a 15,707 un año antes (+19 %). Es una fuente secundaria que cita a Condusef, y **no dice que la causa sean las copias**.
  * Desde 2024, medios de Colombia, Ecuador y Uruguay publicaron notas sobre los riesgos de entregar o enviar la cédula.
  * Este mismo mes salió otra herramienta del tipo (VerificaDoc).
* **Lo que ya existe.** Protegerdni, Mi DNI Seguro, Pantallazo, Saferlayer, VerificaDoc y Tramigos (Guatemala), entre otras. Casi todas hablan de DNI, CAN y número de soporte, que son datos del documento español; Pantallazo menciona también la INE.
* **Lo que la haría mejor:** lenguaje neutro para cualquier documento de la región, frente y vuelta en una sola imagen, una marca ondulada que cruza los datos y es distinta en cada copia, y zonas tapadas de verdad en los píxeles.
* **Límite que hay que decir en pantalla.** Una marca **dificulta** el mal uso, no lo impide: ya se anuncian servicios de IA para borrar marcas de identificaciones. Además, conviene preguntar antes si aceptan una copia marcada.
* **Gancho para video.** «Nunca mandes tu identificación así». Se muestra con el modo avión activado y con una identificación ficticia.

## 5. Bingo de metas: la que caduca

* **A favor.** El cartón de bingo con metas del año circula en TikTok desde 2023 y ya hay versiones para 2027. Récord y ABC Noticias (México) publicaron guías de «vision board 2027» el 22 y 23 de diciembre. En cuatro búsquedas en español solo aparecieron generadores en inglés.
* **En contra:**
  1. La ventana se cierra hacia mediados de enero. Plan B va primero, y hay cuatro miniapps aceptadas en la cola.
  2. No encontré prueba de que el **bingo**, y no solo el «vision board», sea tendencia en América Latina.
  3. En iPhone, Safari puede borrar lo guardado después de siete días de uso sin volver al sitio. Un cartón para marcar todo el año podría perderse.
* **Cuándo elegirla.** Si aceptas publicarla justo después de Plan B y verla más como una imagen para compartir que como un registro del año. Antes, basta buscar «bingo 2027» en TikTok desde tu celular para comprobar el punto 2.

## 6. Un dato técnico que afecta a varias ideas

WebKit documenta que Safari borra el almacenamiento escrito por un sitio (`localStorage`, IndexedDB y otros) después de siete días de uso del navegador sin interacción con ese sitio. Toda idea que dependa de recordar durante semanas (Ronda de ahorro, Bingo) necesita una salida que no dependa del navegador. En Equipos parejos el daño es menor: la lista se vuelve a pegar. Cuentas claras también guarda en `localStorage`, con caducidad de 30 días; **en iPhone puede durar menos** y convendría revisarlo. No lo probé en un dispositivo.

## 7. Método y límites

* Unas 30 búsquedas web el 2026-12-27, en español e inglés, y las rondas anteriores.
* **No pude abrir las páginas:** la red de la sesión no llega a esos sitios. Lo que se dice de cada competidor sale de los resúmenes de búsqueda y de lo que el propio sitio declara.
* El buscador da resultados desde Estados Unidos, así que **puede faltar competencia local en español**. «No encontré» no significa «no existe».
* No hay volúmenes de búsqueda ni cifras de TikTok verificadas.

## 8. Fuentes

**Equipos:** [YaySpinner](https://yayspinner.com/es/generador-equipos-aleatorios) · [Team Generator](https://team-generator.github.io/) · [Random Topics](https://randomtopics.app/es/generador-de-equipos-aleatorios) · [my2lbox](https://my2lbox.com/en/random-group-generator) · [Futchibol](https://apps.apple.com/us/app/-/id6745581615)

**Identificaciones:** [CiberLATAM: suben fraudes con identidad robada](https://ciberlatam.com/noticias/mexico-suben-fraudes-identidad-robada) · [Blu Radio](https://www.bluradio.com/tecnologia/asi-puede-crear-una-copia-segura-de-su-cedula-para-enviar-por-internet-y-evitar-fraudes-so35) · [Extra (Ecuador)](https://www.extra.ec/noticia/quito/riesgos-entregar-copias-cedula-proteger-informacion-ecuador-148065.html) · [El Observador (Uruguay)](https://www.elobservador.com.uy/nota/hackeo-de-fotos-de-mas-de-100-cedulas-como-te-puede-afectar-y-que-tener-en-cuenta-cuando-envias-una-202442154615) · [Genbeta: recomendaciones de la Policía de España](https://www.genbeta.com/seguridad/policia-explica-como-compartir-imagen-tu-dni-internet-para-evitar-ser-victima-estafas) · [VerificaDoc](https://www.unfantasmaenelsistema.com/2026/12/verificadoc-marca-de-agua-para-documentos-de-identidad-dni/) · [Protegerdni](https://www.protegerdni.com/) · [Mi DNI Seguro](https://www.midniseguro.com/) · [Pantallazo](https://www.pantallazo.es/herramientas/marca-de-agua-dni) · [Tramigos](https://tramigos.com/) · [Saferlayer](https://saferlayer.com/)

**Bingo y año nuevo:** [Bustle](https://www.bustle.com/wellness/bingo-vision-board-new-years-resolutions-tiktok) · [Apartment Therapy](https://www.apartmenttherapy.com/bingo-card-vision-board-resolutions-goals-37539295) · [TikTok: 2027 bingo card](https://www.tiktok.com/discover/what-to-put-on-2027-bingo-card) · [Récord](https://www.record.com.mx/historia/vision-board-2027-como-hacer-un-tablero-de-suenos-paso-a-paso-y-los-errores-que-debes-evitar-2026122216552885047) · [ABC Noticias](https://abcnoticias.mx/tendencia/2026/12/23/como-hacer-un-vision-board-para-2027-estos-son-los-pasos-para-crear-el-tuyo-299363.html) · [Goals Bingo Card Maker](https://10015.io/tools/goals-bingo-card-maker)

**Descartadas o aplazadas:** [Tooldovia: precio por unidad](https://tooldovia.com/es/calculadoras/calculadora-precio-por-unidad/) · [Skilio: reto de ahorro](https://skilio.com/calculadoras/reto-ahorro-52-semanas/) · [Juego del impostor](https://juegoimpostor.app/) · [CronoMatch](https://cronomatch.com/) · [Year in Dots](https://yearindots.com/) · [¿Cuánto es un millón?](https://cuantoesunmillon.com/) · [Napkin Math](https://wordle.global/en/napkin-math) · [Tanda+](https://tandamas.app/) · [Tanda Ahorro MX](https://www.tandaahorro.com/)

**Safari:** [WebKit: Full Third-Party Cookie Blocking and More](https://webkit.org/?p=10218)
