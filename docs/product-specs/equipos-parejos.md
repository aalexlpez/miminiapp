# Equipos parejos · Even Teams

**Ficha v01 · `Aprobada` · 27 de diciembre de 2026.** Preparada por el agente (Claude Code) a partir de la [ronda 3 de investigación](../references/investigacion-miniapps-ronda-3.md). El propietario la aprueba ese día con «Las dos (Recommended)», con D-E1 a D-E5 según lo recomendado. Plan: [EP-01](../exec-plans/active/EP-01-equipos-parejos.md).

## Propósito

Quien organiza un partido o una actividad pega la lista de quienes van, le pone un nivel a cada persona y obtiene equipos equilibrados. Lo que comparte con el grupo **no muestra el nivel de nadie**.

| Campo | Valor |
| --- | --- |
| Slug y categoría | `equipos-parejos`, `everyday`, presentación `focused` |
| Descripción | ES: «Arma equipos equilibrados en segundos.» · EN: “Make balanced teams in seconds.” |
| Usuario | Quien organiza: fútbol, voleibol, videojuegos, trabajos en clase, juegos en familia |

## Contrato funcional

### Entradas y límites

| Entrada | Regla |
| --- | --- |
| Personas | De 4 a 30. Se escriben de una en una o se pega una lista. Cada nombre, de 1 a 24 caracteres; los repetidos piden una distinción, como en Cuentas claras. |
| Lista pegada | Una persona por línea, o separadas por comas si hay una sola línea. Se quitan la numeración («1.», «2-», «3)»), viñetas, emojis de confirmación y espacios sobrantes. Antes de agregar se muestra lo que se entendió. |
| Nivel | De 1 a 5, entero. Todas las personas empiezan en 3, así que se puede usar sin tocar los niveles. |
| Equipos | De 2 a 6, con al menos dos personas por equipo. |
| «Uno por equipo» | Marca opcional para repartir a ciertas personas en equipos distintos, por ejemplo quienes juegan en el arco. Como máximo, tantas marcas como equipos. |

### Reparto

1. El tamaño de los equipos se diferencia, como mucho, en una persona.
2. La fuerza de un equipo es la suma de sus niveles. La **diferencia** es la fuerza del equipo más fuerte menos la del más débil.
3. El reparto siempre tiene la menor diferencia posible con esos tamaños y marcas. Se comprueba contra una búsqueda exhaustiva independiente en grupos pequeños. Si I2 demuestra que el cálculo exacto no cabe en el tiempo previsto para algún tamaño, se propone una alternativa antes de cambiar esta regla.
4. Entre los repartos igual de parejos se elige uno al azar con `crypto.getRandomValues`.
5. «Otra combinación» da un reparto distinto e igual de parejo. Si no queda ninguno, lo dice.
6. Con equipos de distinto tamaño, una persona de más cuenta: suma su nivel.

### Resultado y salidas

* **En pantalla, para quien organiza:** los equipos con sus nombres y una frase: «Quedaron exactamente parejos» o «La diferencia es de 1 punto». Los niveles se ven solo si se toca «Ver niveles».
* **Para compartir, por acción explícita:** texto para el chat («Copiar» o menú nativo) y una imagen PNG con los equipos. Ninguna de las dos incluye niveles, puntos ni la marca «Uno por equipo».

### Persistencia y privacidad

Todo se calcula en el navegador, sin peticiones de red. Se propone guardar la lista con sus niveles, para que el siguiente partido tome diez segundos:

* `localStorage`, clave `miminiapp.equipos-parejos.v1`, escrita solo cuando la persona anota algo.
* Aviso «Se guarda solo en este navegador» y «Borrar esta lista», con deshacer.
* Caducidad a los 90 días sin cambios, validación al recuperar y alternativa en memoria.
* **Límite declarado:** Safari en iPhone puede borrarla antes si pasan varios días sin volver al sitio. La lista se vuelve a pegar; los niveles se vuelven a poner.

## Experiencia

Tres momentos en una sola pantalla: **quiénes van**, **qué nivel tiene cada quien** (cinco puntos que se tocan) y **los equipos**. El momento principal es el reparto: las personas salen de la lista hacia su equipo en menos de 600 ms, solo con `transform` y `opacity`, y con movimiento reducido aparecen ya colocadas.

Los equipos se distinguen por nombre y forma, no solo por color. Se llaman «Equipo 1», «Equipo 2»… y se pueden renombrar.

| Uso | ES | EN |
| --- | --- | --- |
| Arranque | ¿Quiénes van? · Pega la lista del chat · Ver un ejemplo | Who's in? · Paste the chat list · See an example |
| Nivel | Solo tú ves los niveles. | Only you can see the levels. |
| Acción | Armar equipos · Otra combinación | Make teams · Another mix |
| Resultado | Quedaron exactamente parejos. · La diferencia es de {n} puntos. | Perfectly even. · The gap is {n} points. |
| Sin más opciones | No hay otra combinación igual de pareja. | There's no other mix this even. |

### Demostración

«Ver un ejemplo» usa nombres ficticios y no toca la lista guardada.

| Persona | Ana | Beto | Carla | Dani | Eli | Fer | Gabo | Hugo | Iris | Juan |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Nivel | 5 | 4 | 3 | 3 | 2 | 5 | 4 | 2 | 3 | 1 |

Resultado esperado con dos equipos de cinco: 16 puntos contra 16, diferencia cero. De las 126 formas de repartirlos, 22 dan diferencia cero y 61 dan 4 puntos o más. Con Beto y Hugo como «Uno por equipo» quedan 11 de las 22.

## Exclusiones

Posiciones por deporte, calendario o marcador de partidos, estadísticas, enlaces para que otras personas se anoten, cuentas, sincronización entre dispositivos, dependencias nuevas y producción.

## Decisiones del propietario

Aprobadas el 2026-12-27 según la recomendación.

| ID | Decisión | Aprobado |
| --- | --- | --- |
| D-E1 | Nombre | **Equipos parejos** / **Even Teams**. |
| D-E2 | Niveles en secreto | Nunca aparecen en lo que se comparte. |
| D-E3 | Guardar la lista | En el navegador, con aviso, borrado y caducidad a los 90 días. |
| D-E4 | «Uno por equipo» | Incluirla en la primera versión. Sin ella, dos arqueros pueden caer juntos. |
| D-E5 | Imagen PNG además de texto | Incluirla: es lo que se verá en el chat. |

**Decisión técnica aprobada (identificador previsto ADR-MMA-033, por reservar al integrarse en `staging`):** lista en `localStorage` según D-E3 y exportación local de texto y PNG según D-E5. Repite patrones ya aprobados en ADR-MMA-021 y ADR-MMA-029. Registrada en el [índice de decisiones](../design-docs/index.md).

## Aceptación y evidencia prevista

| ID | Criterio observable | Comprobación |
| --- | --- | --- |
| EP-A01 | El reparto tiene la menor diferencia posible y respeta tamaños y marcas; el ejemplo da 16 contra 16. | Unitarias contra una búsqueda exhaustiva independiente. |
| EP-A02 | «Otra combinación» no repite un reparto mientras queden otros igual de parejos. | Unitarias y componentes. |
| EP-A03 | Las listas pegadas con números, viñetas, emojis o comas se entienden, y se pueden corregir antes de agregarlas. | Tabla de casos en unitarias y E2E. |
| EP-A04 | Ni el texto ni la imagen revelan niveles, puntos o marcas. | Unitarias del texto y del contenido que se dibuja. |
| EP-A05 | Guardado, recuperación, caducidad, borrado con deshacer y almacenamiento bloqueado. El ejemplo no toca la lista. | E2E con el almacenamiento inspeccionado y bloqueado. |
| EP-A06 | Uso con teclado y con una mano, 48 px, 320 px y texto al 200 % sin desplazamiento lateral, claro y oscuro, movimiento reducido y axe. | E2E ES/EN y revisión manual. |
| EP-A07 | 30 personas en 6 equipos se reparten en menos de 200 ms con CPU 4×. | Medición en Chromium. |
| EP-A08 | Ninguna petición de red durante el recorrido; las demás miniapps no cambian. | E2E y `npm run verify`. |

## Historial

| Fecha | Versión | Actor | Cambio |
| --- | --- | --- | --- |
| 2026-12-27 | v01 `Propuesta` | Claude Code | Ficha inicial, para que el propietario decida. |
| 2026-12-27 | v01 `Aprobada` | Propietario | «Las dos (Recommended)», en respuesta a «¿Qué miniapps apruebas y me autorizas a construir?», que explicaba que autorizar aprueba la ficha y el plan con las decisiones recomendadas. Registrado por Claude Code. |
