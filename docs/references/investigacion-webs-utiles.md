# Investigación: «páginas web potentes que deberías conocer» y qué ideas caben en MiMiniApp

* **Fecha:** 2026-12-03.
* **Estado:** informe de investigación. No selecciona miniapps ni autoriza nada; la elección es del propietario.
* **Idioma:** español latinoamericano neutro.

---

## 1. Resumen

Los videos y artículos de «webs que deberías conocer» repiten las mismas **diez familias** de sitios. Casi todos comparten un patrón: **una sola cosa, resultado en segundos, sin registro y con un efecto sorpresa**.

De esas familias:

* **Cuatro encajan muy bien** con MiMiniApp:
  - calculadoras de la vida diaria;
  - herramientas de texto e imagen que trabajan en el navegador;
  - curiosidades de escala y retos personales;
  - generadores y sorteos.
* **Tres encajan con condiciones:** ambiente y sonido, aprendizaje visual y mapas.
* **Tres no encajan:**
  - las que dependen de IA;
  - las que dependen de datos en vivo de terceros;
  - las que necesitan un servidor (correo temporal, acortadores, agendas de grupo).

La oportunidad más clara está en **llevar esos formatos virales al contexto latinoamericano**, con utilidades que las listas en inglés no cubren. Algunos ejemplos son «achicar una foto a menos de 200 KB para un trámite», «¿cuánto me cuestan de verdad los meses sin intereses?» o «armar equipos parejos para el partido». Al final hay un top 10 recomendado (§7).

---

## 2. Método y límites

* **Fuentes:** búsquedas web en inglés y español sobre listas virales («useful websites you didn't know existed», «páginas web útiles que deberías conocer», «webs curiosas e interactivas», hilos de Reddit recopilados por medios, directorios de herramientas que trabajan en el navegador) y estimaciones de tráfico de terceros (Ahrefs, Similarweb).
* **Límite:** la red de esta sesión no permitió abrir directamente las páginas de las listas. Se trabajó con los resultados y resúmenes de búsqueda. Las cifras de tráfico son **estimaciones de terceros**, con fechas distintas.
* **Conocimiento propio:** donde se nombran sitios muy conocidos que no aparecieron en las búsquedas, se usan como ejemplos del tipo de sitio, no como datos verificados en esta investigación.
* **Qué no se midió:** el volumen real de búsquedas en español de cada idea. Queda como validación pendiente (§9).

---

## 3. Qué hay en esas listas: diez familias

| # | Familia | Ejemplos típicos en las listas | Por qué se vuelven virales |
| --- | --- | --- | --- |
| 1 | **Calculadoras de la vida diaria** | Ciclos de sueño (sleepyti.me), calculadoras generales (Calculator.net, Omni Calculator), conversores de unidades. | Resuelven una duda concreta en segundos. Calculator.net tiene un tráfico estimado de **14–18 millones de visitas al mes**; Omni Calculator, unos 7 millones. Son tráfico perenne de buscador. |
| 2 | **Herramientas de archivos, texto e imagen** | Unir o comprimir PDF (iLovePDF, TinyWow), editores de imagen en el navegador (Photopea, Pixlr), suites «todo en uno» de código abierto. | Sustituyen programas que había que instalar. La tendencia reciente es procesar **sin subir archivos**: herramientas que trabajan dentro del navegador y lo dicen como argumento de privacidad. |
| 3 | **Concentración y productividad** | Pomodoro (Pomofocus), ruido ambiental (myNoise, Noisli), contadores de palabras, ruletas para elegir nombres (Wheel of Names). | Útiles a diario. Se comparten como «trucos de estudio o trabajo». |
| 4 | **Curiosidades de escala** | Proyectos de neal.fun (gastar la fortuna de un millonario, el fondo del mar, el tamaño del espacio), The True Size Of (tamaño real de países). | Generan un «no puede ser» que funciona muy bien en video. neal.fun es el ejemplo más citado de experimentos de una sola página. |
| 5 | **Retos y pruebas personales** | Tiempo de reacción y memoria (Human Benchmark), velocidad de escritura (Monkeytype), juegos como The Password Game o Infinite Craft. | Invitan a comparar resultados en comentarios: «¿cuánto sacaste?». |
| 6 | **Generadores y sorteos** | Ruletas de decisiones, generadores de contraseñas o de nombres, sorteos aleatorios. | Simples, útiles y fáciles de mostrar. |
| 7 | **Ambiente y ventanas al mundo** | Radio Garden (radios del mundo en un globo), Window Swap (ventanas de otras casas), webcams en vivo. | Emoción y descubrimiento, pero dependen de contenido de terceros en vivo. |
| 8 | **Mapas y datos del mundo** | Flightradar24 (vuelos en vivo), Zoom Earth, mapas de clima. | Impactantes, pero dependen de datos en vivo. |
| 9 | **Seguridad y privacidad** | Have I Been Pwned (contraseñas filtradas), ToS;DR (resumen de términos de servicio), correos temporales. | Miedo y utilidad, pero casi siempre necesitan servidor o bases de datos externas. |
| 10 | **IA y edición automática** | Quitar fondos (remove.bg), mejorar imágenes, transcribir. | Efecto «magia», pero dependen de modelos de IA en servidor. |

### Patrones que se repiten en las más compartidas

1. **Un solo propósito.** Se explica en una frase.
2. **Resultado en menos de 10 segundos**, sin registro.
3. **Un momento de sorpresa** («¿un millón de segundos son solo 11 días?»).
4. **Algo que compartir o comparar**: un puntaje, una imagen o un resultado.
5. **Utilidad perenne o curiosidad perenne.** Las calculadoras viven del buscador durante años; las curiosidades, de las redes.
6. **Gratis y sin anuncios agresivos.** Las listas valoran explícitamente las webs sin registro y de código abierto.

---

## 4. Filtro de encaje con MiMiniApp

Criterios del proyecto aplicados a cada familia:
* Todo en el navegador, sin backend, sin APIs con claves y sin IA como servicio (PROD-04/05/07).
* ES/EN completos.
* Demo reproducible.
* Útil después del video.
* Diseño pensado primero para celular.
* **No recrear productos concretos de otros:** se toma el *tipo* de herramienta y se le da un giro propio.

| Familia | Encaje | Motivo |
| --- | --- | --- |
| 1. Calculadoras de la vida diaria | **Alto** | Cálculo local, resultado explicable y tráfico perenne. Es el núcleo natural de MiMiniApp. |
| 2. Archivos, texto e imagen | **Alto en texto e imagen**, medio en PDF | Texto e imagen se resuelven con APIs nativas del navegador (Canvas). Los PDF requieren librerías nuevas, y eso es una decisión técnica. |
| 3. Concentración y productividad | **Alto** | Temporizadores y sonido generado con la API de audio del navegador, sin archivos de terceros. Mercado saturado: necesita un giro. |
| 4. Curiosidades de escala | **Alto** | Contenido propio verificado y gran gancho de video. El costo está en el contenido, no en el código. |
| 5. Retos y pruebas personales | **Alto** | Locales, compartibles y con buena demo. Hay que evitar copiar juegos concretos. |
| 6. Generadores y sorteos | **Alto** | Aleatoriedad segura del navegador (`crypto.getRandomValues`). Fáciles de hacer. |
| 7. Ambiente y ventanas al mundo | **Bajo** | Radios y videos de terceros en vivo. Solo cabe la versión generada localmente (sonido sintetizado). |
| 8. Mapas y datos del mundo | **Medio** | Solo con datos estáticos de dominio público incluidos en la app (por ejemplo, contornos de países). Sin datos en vivo. |
| 9. Seguridad y privacidad | **Medio** | Caben las que trabajan en local: generar contraseñas o quitar datos ocultos de fotos. No caben las que consultan bases externas. |
| 10. IA y edición automática | **No encaja** | Requiere IA como servicio, que está excluida. |

**Exclusiones adicionales:**
* Descargadores de videos (riesgo legal).
* Herramientas de diagnóstico médico.
* Calculadoras legales o fiscales de un país (aguinaldo, finiquito, impuestos), por la responsabilidad de mantenerlas exactas para cada país.

---

## 5. Ideas candidatas

Ya están en el catálogo o en definición, y no se repiten: Plan B, Receta a medida, Sopesa y Cuentas claras. Las ideas anteriores «A ojo» (¿cuánto es un millón?) y «10 segundos exactos» siguen vigentes.

**Escala:**
* **Esfuerzo:** B (bajo), M (medio), A (alto).
* **Encaje técnico:** ✓ sin decisiones nuevas, ◐ con alguna decisión técnica, ✗ no cabe.

### 5.1 Calculadoras de la vida diaria

| Idea | Inspirada en (tipo) | Giro propio | Gancho para video | Esfuerzo | Encaje |
| --- | --- | --- | --- | --- | --- |
| **¿Cuánto cuestan de verdad los meses sin intereses?** | Calculadoras financieras. | Compara pagar de contado o en cuotas con la inflación que la persona escriba, y muestra el «precio real» de hoy. Habla de cuotas y meses sin intereses, como en la región. | «Esta compra a 12 meses te sale más barata… o no». | M | ✓ |
| **¿A qué hora me duermo?** | Calculadoras de ciclos de sueño. | Propone horas para dormir o despertar según ciclos de unos 90 min, con recordatorio `.ics` (patrón ya resuelto en Plan B). Sin promesas de salud. | «Si te levantas a las 6, duérmete a las 10:45, no a las 11». | B | ✓ |
| **¿A qué hora le marco?** | Comparadores de zonas horarias. | Para hablar con familia o equipo en otros países: muestra qué horas son buenas para todos, con los datos de zonas horarias del propio navegador. Pensada para familias repartidas entre países. | «Mi mamá en Bogotá, mi hermano en Madrid y yo en CDMX: ¿cuándo hablamos?». | M | ✓ |
| **Calculadora de fechas** | Calculadoras de días entre fechas. | Días entre fechas, sumar días o semanas, «¿qué día cae?». Feriados fuera (requieren datos por país). | «¿Cuántos días faltan para…?». | B | ✓ |
| **Tu vida en números** | Calculadoras de edad. | Segundos vividos, latidos aproximados, vueltas al Sol, lunas llenas vistas… con próximos «cumpleaños redondos» (tu segundo mil millones). | «Cumples mil millones de segundos a los 31 años y 8 meses». | B | ✓ |

### 5.2 Herramientas de texto e imagen (sin subir archivos)

| Idea | Inspirada en (tipo) | Giro propio | Gancho para video | Esfuerzo | Encaje |
| --- | --- | --- | --- | --- | --- |
| **Foto para trámite** | Compresores y redimensionadores de imagen. | Ajusta una foto al peso y tamaño que pide un trámite («menos de 200 KB», «2,5 × 3 cm»), recortando y comprimiendo **sin subirla a ningún lado**. Muy común en trámites de la región. | «El sitio del gobierno no acepta tu foto: así la dejas en 200 KB en 10 segundos». | M | ✓ (Canvas) |
| **Quita la ubicación de tus fotos** | Limpiadores de metadatos. | Muestra los datos ocultos de una foto (lugar, fecha, modelo de celular) y genera una copia limpia, todo en el navegador. | «Esta foto dice dónde vives». | M | ◐ (leer EXIF sin librería o con una pequeña) |
| **Limpiador de texto** | Contadores de palabras y conversores de mayúsculas. | Cuenta palabras y tiempo de lectura, quita saltos de línea pegados de un PDF, cambia mayúsculas y elimina espacios dobles. | «Pegaste texto de un PDF y quedó roto: arréglalo en un toque». | B | ✓ |
| **Generador de QR** | Generadores de códigos QR. | QR para el Wi-Fi de la casa, un enlace o un contacto, generado localmente y descargable en PNG/SVG. | «Tus visitas ya no te preguntan la clave del Wi-Fi». | M | ◐ (el algoritmo QR es largo: propio o librería) |

### 5.3 Concentración y productividad

| Idea | Inspirada en (tipo) | Giro propio | Gancho para video | Esfuerzo | Encaje |
| --- | --- | --- | --- | --- | --- |
| **Ruido para concentrarte** | Generadores de ruido ambiental. | Lluvia, oleaje, ventilador o ruido café **sintetizados en vivo** (sin grabaciones), con mezcla y temporizador. | «El sonido que te ayuda a estudiar, hecho con código». | M | ✓ (Web Audio) |
| **Bloques de enfoque** | Temporizadores Pomodoro. | Planifica la sesión antes («3 bloques de 25 min») y muestra el progreso del día como una barra que se llena. Sin cuentas ni estadísticas en la nube. | «Así estudio 2 horas sin celular». | B | ✓ |
| **Sorteo justo** (ya en la lista anterior) | Ruletas de nombres. | Sorteo con semilla visible y verificable. | «¿Quién lava los platos hoy?». | B | ✓ |
| **Arma equipos parejos** | Generadores de equipos aleatorios. | Reparte jugadores en equipos equilibrados según el nivel que les pongas, y permite volver a sortear manteniendo el equilibrio. | «Se acabó el “siempre me tocan los malos”». | B | ✓ |

### 5.4 Curiosidades de escala y aprendizaje

| Idea | Inspirada en (tipo) | Giro propio | Gancho para video | Esfuerzo | Encaje |
| --- | --- | --- | --- | --- | --- |
| **A ojo / ¿Cuánto es un millón?** (ya en la lista anterior) | Experimentos de escala. | Juego de estimación con preguntas tipo Fermi. | «¿Cuánto es un millón de segundos?». | M | ✓ |
| **¿Qué harías con el premio mayor?** | «Gasta la fortuna de un millonario». | Sin personas reales: con un premio de lotería ficticio y precios de referencia en moneda local, ves lo rápido que se acaba (o no). | «Te ganas 100 millones: ¿te alcanza para…?». | M | ✓ (contenido de precios a verificar) |
| **La historia del universo en un año** | Calendario cósmico. | Comprime 13 800 millones de años en un calendario: los humanos aparecen el 31 de diciembre a las 23:52. Con desplazamiento y fechas propias («tu vida dura 0,15 segundos»). | «Si el universo fuera un año, tú durarías menos de un parpadeo». | M | ✓ |
| **El tamaño real de los países** | Comparadores de tamaño en el mapa. | Arrastra un país sobre otro sin la distorsión del mapa clásico, con foco en América Latina («México sobre Europa»). | «Brasil es más grande que…». | A | ◐ (datos geográficos de dominio público y proyección; volumen de datos) |
| **Tu peso y tu edad en otros planetas** (ya en la lista anterior) | Calculadoras planetarias. | Datos físicos citados y comparación visual. | «En Marte pesarías…». | B | ✓ |

### 5.5 Retos y pruebas personales

| Idea | Inspirada en (tipo) | Giro propio | Gancho para video | Esfuerzo | Encaje |
| --- | --- | --- | --- | --- | --- |
| **10 segundos exactos** (ya en la lista anterior) | Pruebas de percepción. | Parar el contador a ciegas. | «Comenta tu tiempo». | B | ✓ |
| **¿Qué tan rápido escribes en español?** | Pruebas de mecanografía. | Textos originales en español (acentos y ñ incluidos), con palabras por minuto y errores más comunes. | «La mayoría escribe 40 palabras por minuto. ¿Y tú?». | M | ✓ |
| **Reflejos** | Pruebas de tiempo de reacción. | Tiempo de reacción con explicación de por qué varía (cansancio, celular o computadora) y comparación con promedios citados. | «¿Eres más rápido que un piloto de F1?». | B | ✓ |
| **Ordena los colores** | Pruebas de percepción de color. | Juego de ordenar tonos por degradado, con puntaje. **No** es un test de daltonismo ni da diagnósticos. | «Solo el 1 % lo hace perfecto». El dato tendría que ser real o no decirse. | M | ✓ |

### 5.6 Generadores y seguridad local

| Idea | Inspirada en (tipo) | Giro propio | Gancho para video | Esfuerzo | Encaje |
| --- | --- | --- | --- | --- | --- |
| **Contraseñas que sí recuerdas** | Generadores de contraseñas. | Frases de contraseña con palabras en español («tortuga-mango-violeta-81»), con explicación visual de qué tan difícil es adivinarlas. Aleatoriedad segura del navegador. | «Tu contraseña se adivina en 2 segundos; esta, en 3000 años». | M | ✓ (lista de palabras propia) |
| **¿Qué comemos hoy?** | Ruletas de decisiones. | Ruleta con opciones propias y una opción de «vetar» para grupos indecisos. | «Para las parejas que nunca deciden dónde comer». | B | ✓ |

---

## 6. Lo que no conviene hacer (aunque sea viral)

| Tipo de sitio | Motivo |
| --- | --- |
| Quitar fondos, mejorar fotos, transcribir audio | Necesita IA en servidor (excluida por la definición del producto). |
| Radios, webcams, ventanas o vuelos en vivo | Dependen de contenido y datos de terceros en vivo. |
| Clima, tipos de cambio o precios en vivo | Requieren APIs externas, que necesitan una decisión aparte (PROD-07). |
| Correo temporal, acortadores de enlaces, cartas al futuro por correo, agendas de grupo | Necesitan servidor y almacenamiento remoto. |
| Comprobar si tu correo fue filtrado | Necesita bases de datos externas. |
| Descargadores de videos o música | Riesgo legal. |
| Tests de salud (daltonismo, audición, ansiedad) | Riesgo de parecer diagnóstico. |
| Calculadoras de impuestos, aguinaldo o finiquito | Reglas distintas por país que cambian cada año: mantener la exactitud es muy costoso. |
| Copias de juegos o sitios concretos (The Password Game, Infinite Craft, Wheel of Names…) | Se puede tomar el tipo de herramienta, pero no recrear un producto existente. |

---

## 7. Top 10 recomendado

Puntaje de 1 a 5 en cuatro dimensiones:
* **Utilidad perenne:** se sigue usando después del video.
* **Gancho:** fuerza para redes.
* **Facilidad:** esfuerzo inverso.
* **Diferencia latina:** lo que aporta frente a las versiones en inglés.

| # | Idea | Utilidad perenne | Gancho | Facilidad | Diferencia latina | Total | Por qué |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | **Foto para trámite** | 5 | 5 | 3 | 5 | **18** | Resuelve un dolor real y frecuente en la región, sin subir la foto: utilidad y privacidad juntas. |
| 2 | **Meses sin intereses: el precio real** | 5 | 5 | 3 | 5 | **18** | Muy buscado y casi siempre mal entendido. Explicable y con gran gancho. |
| 3 | **Arma equipos parejos** | 4 | 5 | 5 | 4 | **18** | Muy fácil, muy compartible y cotidiano. |
| 4 | **¿A qué hora me duermo?** | 5 | 4 | 5 | 2 | **16** | Clásico de las listas, perenne y reutiliza el `.ics` de Plan B. |
| 5 | **Contraseñas que sí recuerdas** | 4 | 4 | 4 | 4 | **16** | Seguridad real en español, con una explicación visual que se entiende. |
| 6 | **Tu vida en números** | 3 | 5 | 5 | 2 | **15** | Fácil y muy visual; buen video. |
| 7 | **¿A qué hora le marco?** | 4 | 3 | 3 | 5 | **15** | Para familias en varios países, sin APIs. |
| 8 | **Ruido para concentrarte** | 5 | 3 | 3 | 2 | **13** | Uso diario. El sonido sintetizado lo diferencia. |
| 9 | **La historia del universo en un año** | 3 | 5 | 3 | 2 | **13** | Gran video científico; el contenido tiene que estar bien verificado. |
| 10 | **¿Qué tan rápido escribes en español?** | 3 | 4 | 3 | 3 | **13** | Reto compartible, con textos propios en español. |

El puntaje es una valoración del agente, no un dato medido. Sirve para ordenar la conversación, no para decidir por sí solo.

---

## 8. Oportunidad estratégica: «lo útil, en latino»

Las listas virales están dominadas por herramientas en inglés y pensadas para Estados Unidos. MiMiniApp puede ocupar un hueco claro:

1. **Problemas de la región:**
   - trámites con fotos de peso exacto;
   - compras a meses o en cuotas;
   - familias repartidas entre países;
   - partidos de fin de semana;
   - cuentas de la cena.
2. **En español latinoamericano natural**, no traducido.
3. **Sin subir nada, sin cuenta y sin anuncios.** Es justo lo que las listas destacan como valor.
4. **Con el formato de video de esas listas:** gancho de 2 segundos, resultado en pantalla y reto para comentar.

**Hipótesis por validar:** en español hay menos competencia en búsquedas como «reducir foto a 200 KB» o «calcular meses sin intereses» que en sus equivalentes en inglés. No se midió en esta investigación (§9).

---

## 9. Próximos pasos

1. **El propietario elige** de 1 a 3 ideas del top 10 (o de §5).
2. **Validación rápida de cada idea elegida:**
   - Revisar en Google Trends o en el buscador cómo se busca en español (por ejemplo, «reducir foto a 200 kb» o «meses sin intereses conviene»).
   - Revisar qué alternativas existen y qué les falta.
   - Confirmar las decisiones técnicas que haya que aprobar (librerías, datos, permisos).
3. **Para cada idea elegida,** preparar sus dos documentos, como con Sopesa y Cuentas claras:
   - la definición de experiencia (cómo se siente y cómo llega al público);
   - la definición funcional (contrato, pruebas y decisiones).
4. **Opcional:** si se quiere leer en detalle las listas originales y medir el tráfico de los sitios de referencia, hay que permitir el acceso de red a esos sitios en el entorno de la sesión. En esta investigación no fue posible abrirlos directamente.

---

## 10. Fuentes consultadas

**Listas de sitios útiles (inglés):**
* [Hongkiat — 11 Useful Websites You Should Know](https://www.hongkiat.com/blog/useful-websites/)
* [Lilach Bullock — 50 websites you didn't know existed](https://www.lilachbullock.com/50-websites-you-didnt-know-existed/)
* [KnowTechie — Redditors reveal the most useful websites nobody seems to know about](https://knowtechie.com/redditors-reveal-the-most-useful-websites-nobody-seems-to-know-about)
* [BuzzFeed — 39 Actually Useful Websites That You Probably Have Never Heard Of](https://www.buzzfeed.com/hannahmarder/useful-underrated-websites)
* [BuzzFeed — Underrated websites when you're bored](https://www.buzzfeed.com/victoriavouloumanos/best-websites-when-youre-bored)
* [Bustle — 7 little known websites that are unbelievably useful according to Reddit](https://www.bustle.com/p/7-little-known-websites-that-are-unbelievably-useful-according-to-reddit-37862)
* [Labnol — The 101 Most Useful Websites on the Internet](https://labnol.org/internet/101-useful-websites/18078)
* [ChampyTech — A Curated List of Useful Websites](https://champytech.github.io/useful-websites)
* [TechWiser — Random useful websites](https://techwiser.com/random-useful-websites/)
* [My Modern Met — 26 Useful Websites](https://mymodernmet.com/useful-websites-you-need)
* [Toggl — 35 best useless websites](https://toggl.com/blog/35-best-useless-websites-internet)

**Sitios curiosos e interactivos:**
* [GreenGeeks — Weird websites and quirky browser experiences](https://www.greengeeks.com/blog/?p=52330)
* [WILX — What The Tech? Weird Websites (2026)](https://www.wilx.com/2026/05/29/what-tech-weird-websites/)
* [WRDW — What the Tech: Websites worth visiting (2026)](https://www.wrdw.com/2026/05/29/what-tech-websites-worth-visiting/)
* [theguidex — 30 Weird & Funny Websites That Still Work in 2026](https://theguidex.com/weird-website-list/)
* [Switchblade Gaming — Neal.fun ranked](https://www.switchbladegaming.com/best-games/neal-fun-ranked/)
* [Wikipedia — Neal Agarwal](https://en.wikipedia.org/wiki/Neal_Agarwal)
* [Hongkiat — 45 Interesting Websites You Should Know](https://hongkiat.com/blog/cool-interesting-websites)

**En español:**
* [Genbeta — Una web navaja suiza con más de 60 herramientas gratis y de código abierto](https://www.genbeta.com/web/esta-web-autentica-navaja-suiza-60-herramientas-gratis-codigo-abierto-que-puedes-usar-1)
* [Genbeta — 100 herramientas gratis y de código abierto sin instalar nada](https://www.genbeta.com/web/esta-web-mina-para-productividad-100-herramientas-gratis-codigo-abierto-que-puedes-usar-instalar-nada)
* [Genbeta — 20 sitios web útiles para visitar casi a diario](https://www.genbeta.com/web/20-sitios-web-utiles-para-visitar-casi-a-diario-guardar-tus-favoritos)
* [Internet Paso a Paso — Mejores páginas webs útiles](https://internetpasoapaso.com/mejores-paginas-webs/)
* [Internet Paso a Paso — Páginas webs interactivas y creativas](https://internetpasoapaso.com/mejores-paginas-webs-interactivas/)
* [Hostinger — 25 páginas random (2026)](https://www.hostinger.com/mx/tutoriales/?p=41037)
* [Olhar Digital — 10 sitios curiosos e interactivos (2025)](https://olhardigital.com.br/2025/06/12/dicas-e-tutoriais/veja-10-sites-curiosos-e-interativos-que-espantam-o-tedio/)

**Tráfico estimado (terceros):**
* [Ahrefs — calculator.net](https://ahrefs.com/top/calculator.net)
* [Ahrefs — Omni Calculator y competidores](https://ahrefs.com/websites/omnicalculator.com/competitors)
* [Ahrefs — RapidTables y competidores](https://ahrefs.com/websites/rapidtables.com/competitors)

**Herramientas que trabajan en el navegador (sin subir archivos):**
* [DEV — 7 free PDF tools that never upload your files](https://dev.to/xueboyang1985/7-free-pdf-tools-that-never-upload-your-files-all-client-side-58i3)
* [DEV — 9 free image tools that run entirely in your browser](https://dev.to/shaishav_patel_271fdcd61a/9-free-image-tools-that-run-entirely-in-your-browser-no-upload-no-signup-fh0)
* [AlternativeTo — QuickTools.one](https://alternativeto.net/software/quicktools-one/about)
