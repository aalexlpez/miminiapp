# LG-01 · Borradores de Privacidad, Aviso legal y Créditos

**Estado:** aprobados por el propietario el 2026-12-10 con «Apruebo y autorizo todo». Los marcadores siguen pendientes (PEND-017).
**Plan:** [LG-01](../../exec-plans/completed/LG-01-privacidad-y-aviso-legal.md).
**Preparado por:** Claude Code, 2026-12-10, sobre `staging` en `9f212db`.

Estos textos son la propuesta de contenido visible de las tres páginas en español y en inglés. Siguen la [norma de idioma](../../standards/LANGUAGE.md): español latinoamericano neutro, trato de tú y comillas “ ”. Los marcadores `[PENDIENTE: …]` se completan con los datos del titular y el correo dedicado ([PEND-017](../../exec-plans/tech-debt-tracker.md#pend-017--datos-del-titular-y-revisión-legal-de-lg-01)). No se ven en producción, porque LG-01 no se promueve mientras queden marcadores.

> **Aviso.** Son textos preparados por el agente a partir de la normativa española y europea (RGPD, LOPDGDD y LSSI-CE) y del comportamiento real del código. No son asesoramiento legal. Conviene que un profesional los revise antes de publicarlos en producción.

## Hechos del código en los que se basan

Comprobados en `9f212db`. El [test de inventario](../../exec-plans/completed/LG-01-privacidad-y-aviso-legal.md#i3--contenido-pie-e-inventario) previsto en I3 obliga a que la tabla de almacenamiento y el código coincidan.

| Hecho | Evidencia |
| --- | --- |
| Tema elegido en `localStorage`, clave `miminiapp.appearance`, solo al elegir. | `src/scripts/appearance.ts`, ADR-MMA-019 |
| Cuentas claras en `localStorage`, clave `miminiapp.cuentas-claras.v1`, solo al anotar algo, se borra a los 30 días sin cambios. | `src/miniapps/cuentas-claras/browser/storage.ts`, ADR-MMA-029 |
| Plan B, Receta a medida y Sopesa en `sessionStorage`: `miminiapp.plan-b.v1`, `miminiapp.receta-a-medida.v1`, `miminiapp.sopesa.v1`. | `src/miniapps/*/browser/session.ts`, ADR-MMA-020/026/027 |
| Minifoto no guarda nada y la copia sale sin Exif, XMP ni IPTC. | ADR-MMA-028, `src/miniapps/minifoto/tests/encoding.spec.ts` |
| Sin cookies, analítica, scripts ni fuentes de terceros. Las pruebas E2E fallan ante cualquier petición a otro origen. | `tests/e2e/fixtures.ts`, `public/fonts/` |
| Google Calendar solo con acción y aviso previo de Plan B; compartir y copiar solo como acciones explícitas. | ADR-MMA-021/027/028/029 |
| Alojamiento en Cloudflare Workers. | ADR-MMA-004/014, `deploy/cloudflare/` |

## 1. Privacidad — `/es/privacidad/`

**Título:** Privacidad
**Descripción (metadatos):** Qué datos se procesan en MiMiniApp, qué se guarda en tu navegador y cómo borrarlo.

Última actualización: [PENDIENTE: fecha de publicación]

### En resumen

* Lo que escribes, eliges o subes en una herramienta se procesa en tu navegador y no se envía a nuestros servidores.
* No hay cuentas, cookies, publicidad ni analítica.
* Algunas herramientas guardan tu avance en este navegador para que no lo pierdas. Puedes borrarlo cuando quieras.
* Nuestro proveedor de alojamiento procesa datos técnicos, como tu dirección IP, para entregarte la página.

### Quién es responsable

MiMiniApp es un proyecto de [PENDIENTE: nombre del titular]. Para cualquier asunto de privacidad, escribe a [PENDIENTE: correo de contacto]. Encontrarás todos los datos del titular en el [Aviso legal](/es/aviso-legal/).

### Lo que haces en las herramientas

Las herramientas funcionan dentro de tu navegador. El texto, los números, las fotos y las decisiones que ingresas no se envían a MiMiniApp ni se guardan en ningún servidor. No tenemos cuentas de usuario ni una base de datos con lo que haces, así que no podemos verlo, recuperarlo ni borrarlo por ti.

Minifoto reduce tu foto en tu dispositivo y no la guarda. La copia que descargas sale sin datos ocultos, como la ubicación, la fecha o el modelo de la cámara.

### Lo que se guarda en tu navegador

No usamos cookies. Algunas funciones guardan datos en el almacenamiento de tu navegador para funcionar como esperas. Esos datos se quedan en tu dispositivo y no se envían a ningún lado.

| Qué | Dónde | Para qué | Cuánto dura |
| --- | --- | --- | --- |
| `miminiapp.appearance` | Almacenamiento local | Recordar el tema claro, oscuro o del sistema que elegiste. Solo se guarda cuando eliges uno. | Hasta que elijas otro o borres los datos del sitio. |
| `miminiapp.cuentas-claras.v1` | Almacenamiento local | Cuentas claras: conservar las personas, los montos y los pagos para que sigas otro día. Solo se guarda cuando anotas algo. | Se borra sola tras 30 días sin cambios, o antes si la borras en la herramienta. |
| `miminiapp.plan-b.v1` | Almacenamiento de sesión | Plan B: conservar tu plan si recargas la página o cambias de idioma. | Mientras la pestaña siga abierta, o hasta que elijas “Empezar otra vez”. |
| `miminiapp.receta-a-medida.v1` | Almacenamiento de sesión | Receta a medida: conservar la receta y el ajuste si recargas o cambias de idioma. | Mientras la pestaña siga abierta, o hasta que vacíes la receta. |
| `miminiapp.sopesa.v1` | Almacenamiento de sesión | Sopesa: conservar tu decisión si recargas o cambias de idioma. | Mientras la pestaña siga abierta, o hasta que elijas “Empezar otra vez”. |

Para borrar estos datos, usa la opción de cada herramienta o borra los datos de este sitio en la configuración de tu navegador. Al cerrar la pestaña, el navegador suele descartar el almacenamiento de sesión, aunque algunos lo recuperan si vuelves a abrirla.

### Alojamiento y datos técnicos

La web se sirve desde Cloudflare. Como pasa con cualquier sitio web, para entregarte la página Cloudflare procesa tu dirección IP y datos técnicos de la conexión, como el navegador, la página que pides y la hora. Los usa para servir la web, protegerla de abusos y resolver errores, como encargado del tratamiento. MiMiniApp no usa esos datos para identificarte ni para crear perfiles.

Cloudflare puede tratar estos datos fuera del Espacio Económico Europeo, con las garantías del Marco de Privacidad de Datos UE-EE. UU. y de las cláusulas contractuales tipo. La base es nuestro interés legítimo en ofrecer una web segura y que funcione.

### Cuando decides compartir o enviar algo

Algunas acciones envían datos fuera de MiMiniApp, siempre porque tú las eliges:

* **Agregar a Google Calendar (Plan B):** abre Google Calendar con el texto de tu plan. Te avisamos antes de hacerlo. Desde ahí aplica la privacidad de Google.
* **Compartir:** usa el menú de tu dispositivo. Lo que compartes va a la app que elijas.
* **Copiar y descargar:** el texto o el archivo se quedan en tu dispositivo.
* **Enlaces a otros sitios**, como GitHub o redes sociales: al abrirlos, aplica la privacidad de ese sitio.

### Medición del uso

Hoy no medimos visitas ni usamos analítica. Si en el futuro lo hacemos para entender qué herramientas son útiles:

* usaremos una herramienta que no use cookies ni guarde nada en tu dispositivo;
* nunca enviará lo que escribes, eliges o subes en las herramientas;
* lo anunciaremos en esta página antes de activarla, con el proveedor y los datos que procese.

### Tus derechos

Puedes pedir acceso, rectificación, supresión, oposición, limitación del tratamiento y portabilidad escribiendo a [PENDIENTE: correo de contacto]. Como no guardamos datos que te identifiquen, lo más probable es que no tengamos nada tuyo que entregar o borrar, pero te responderemos igual. Si crees que no atendimos bien tu solicitud, puedes presentar una reclamación ante la Agencia Española de Protección de Datos ([aepd.es](https://www.aepd.es)).

### Cambios en esta página

Si cambia lo que se procesa, actualizaremos esta página y su fecha antes de que el cambio entre en vigor.

| Fecha | Cambio |
| --- | --- |
| [PENDIENTE: fecha de publicación] | Primera versión. |

## 2. Aviso legal y términos de uso — `/es/aviso-legal/`

**Título:** Aviso legal y términos de uso
**Descripción (metadatos):** Quién está detrás de MiMiniApp y las condiciones para usar sus herramientas.

Última actualización: [PENDIENTE: fecha de publicación]

### Quién está detrás

Datos del titular, según el artículo 10 de la Ley 34/2002 de servicios de la sociedad de la información y de comercio electrónico (LSSI-CE):

* **Titular:** [PENDIENTE: nombre completo o razón social]
* **NIF:** [PENDIENTE]
* **Domicilio:** [PENDIENTE]
* **Correo:** [PENDIENTE: correo de contacto]
* **Sitio web:** [PENDIENTE: dominio público]

### Qué es MiMiniApp

MiMiniApp es una colección gratuita de herramientas web. Puedes usarlas sin registrarte. Al usar la web aceptas estas condiciones; si no estás de acuerdo, no la uses.

### Los resultados son orientativos

Las herramientas hacen cálculos y te ayudan a organizarte y decidir. Hacemos lo posible para que sean correctas, pero sus resultados son orientativos: revísalos antes de tomar decisiones importantes. No sustituyen el consejo de un profesional, por ejemplo en temas de dinero, salud, alimentación o asuntos legales.

### Disponibilidad

Ofrecemos la web tal como está, sin garantizar que funcione siempre o que no tenga errores. Podemos cambiar, mejorar o retirar herramientas en cualquier momento.

### Responsabilidad

En la medida en que la ley lo permite, MiMiniApp no responde de los daños que puedan derivarse del uso de la web o de sus resultados. Nada de lo anterior limita los derechos que la ley te reconoce y que no se pueden excluir.

### Uso correcto

Usa la web de forma lícita. No intentes dañarla, sobrecargarla ni acceder a partes que no son públicas.

### Propiedad intelectual

El nombre, el logotipo, los iconos, los textos y el diseño de MiMiniApp pertenecen a su titular. Puedes usar la web, compartir sus enlaces y usar libremente los resultados que generes. Lo que escribes o subes en las herramientas es tuyo; no lo recibimos.

MiMiniApp usa tipografías y software de terceros con sus propias licencias. Los encontrarás en [Créditos y licencias](/es/creditos/).

### Enlaces a otros sitios

La web puede enlazar a otros sitios, como GitHub o redes sociales. No controlamos su contenido ni sus condiciones.

### Cambios en estas condiciones

Podemos actualizar estas condiciones. La fecha de arriba indica la última versión.

### Ley aplicable

Estas condiciones se rigen por la ley española. Si usas la web como consumidor, conservas la protección que te dan las normas obligatorias del país donde vives y puedes acudir a los tribunales de tu domicilio.

## 3. Créditos y licencias — `/es/creditos/`

**Título:** Créditos y licencias
**Descripción (metadatos):** Tipografías y software de terceros que usa MiMiniApp, con sus licencias.

MiMiniApp se construye con trabajo de otras personas. Gracias.

### Tipografías

* **DM Sans**, de The DM Sans Project Authors. Licencia SIL Open Font License 1.1 ([texto de la licencia](/fonts/DMSans-OFL.txt)).
* **Space Grotesk**, de The Space Grotesk Project Authors. Licencia SIL Open Font License 1.1 ([texto de la licencia](/fonts/SpaceGrotesk-OFL.txt)).

### Software

* **React** y **React DOM**, de Meta Platforms, Inc. y colaboradores. Licencia MIT.
* **Astro**, de Fred K. Schott y colaboradores. Licencia MIT.
* **Tailwind CSS**, de Tailwind Labs, Inc. Licencia MIT.

### Marca e iconos

El nombre, el logotipo y los iconos de las herramientas son propios de MiMiniApp.

## 4. English version

### Privacy — `/en/privacy/`

**Title:** Privacy
**Description:** What MiMiniApp processes, what is stored in your browser and how to delete it.

Last updated: [PENDING: publication date]

#### In short

* What you type, choose or upload in a tool is processed in your browser and is not sent to our servers.
* There are no accounts, cookies, ads or analytics.
* Some tools save your progress in this browser so you don't lose it. You can delete it whenever you want.
* Our hosting provider processes technical data, such as your IP address, to deliver the page.

#### Who is responsible

MiMiniApp is a project by [PENDING: owner's name]. For any privacy matter, write to [PENDING: contact email]. You'll find the owner's full details in the [Legal notice](/en/legal-notice/).

#### What you do in the tools

The tools run inside your browser. The text, numbers, photos and choices you enter are not sent to MiMiniApp or stored on any server. We have no user accounts and no database of what you do, so we can't see it, recover it or delete it for you.

Photo Shrinker resizes your photo on your device and doesn't keep it. The copy you download has no hidden data, such as location, date or camera model.

#### What is stored in your browser

We don't use cookies. Some features keep data in your browser's storage so they work as you expect. That data stays on your device and is not sent anywhere.

| What | Where | Why | How long |
| --- | --- | --- | --- |
| `miminiapp.appearance` | Local storage | Remember the light, dark or system theme you chose. Only saved when you pick one. | Until you choose another or clear the site's data. |
| `miminiapp.cuentas-claras.v1` | Local storage | All Square: keep people, amounts and payments so you can continue another day. Only saved when you enter something. | Deleted automatically after 30 days without changes, or earlier if you delete it in the tool. |
| `miminiapp.plan-b.v1` | Session storage | Bad Day Plan: keep your plan if you reload or switch language. | While the tab stays open, or until you choose “Start again”. |
| `miminiapp.receta-a-medida.v1` | Session storage | Recipe Resizer: keep the recipe and its adjustment if you reload or switch language. | While the tab stays open, or until you clear the recipe. |
| `miminiapp.sopesa.v1` | Session storage | Weigh It Up: keep your decision if you reload or switch language. | While the tab stays open, or until you choose “Start over”. |

To delete this data, use each tool's option or clear this site's data in your browser settings. Closing the tab usually discards session storage, although some browsers restore it if you reopen the tab.

#### Hosting and technical data

The site is served by Cloudflare. As with any website, to deliver the page Cloudflare processes your IP address and technical connection data, such as your browser, the page you request and the time. It uses them to serve the site, protect it from abuse and fix errors, as a data processor. MiMiniApp doesn't use this data to identify you or build profiles.

Cloudflare may process this data outside the European Economic Area, under the EU-US Data Privacy Framework and standard contractual clauses. The legal basis is our legitimate interest in offering a secure, working website.

#### When you choose to share or send something

Some actions send data outside MiMiniApp, always because you choose them:

* **Add to Google Calendar (Bad Day Plan):** opens Google Calendar with your plan's text. We tell you before doing it. From there, Google's privacy terms apply.
* **Share:** uses your device's menu. What you share goes to the app you pick.
* **Copy and download:** the text or file stays on your device.
* **Links to other sites**, such as GitHub or social networks: once opened, that site's privacy terms apply.

#### Usage measurement

Today we don't measure visits or use analytics. If we do in the future, to understand which tools are useful:

* we'll use a tool that doesn't use cookies or store anything on your device;
* it will never send what you type, choose or upload in the tools;
* we'll announce it on this page before turning it on, with the provider and the data it processes.

#### Your rights

You can ask for access, rectification, erasure, objection, restriction and portability by writing to [PENDING: contact email]. Since we don't keep data that identifies you, we most likely won't have anything of yours to hand over or delete, but we'll reply anyway. If you think we didn't handle your request properly, you can file a complaint with the Spanish Data Protection Agency ([aepd.es](https://www.aepd.es)).

#### Changes to this page

If what we process changes, we'll update this page and its date before the change takes effect.

| Date | Change |
| --- | --- |
| [PENDING: publication date] | First version. |

### Legal notice and terms of use — `/en/legal-notice/`

**Title:** Legal notice and terms of use
**Description:** Who is behind MiMiniApp and the terms for using its tools.

Last updated: [PENDING: publication date]

#### Who is behind it

Owner details, as required by Article 10 of Spanish Law 34/2002 on information society services and electronic commerce (LSSI-CE):

* **Owner:** [PENDING: full name or company name]
* **Tax ID (NIF):** [PENDING]
* **Address:** [PENDING]
* **Email:** [PENDING: contact email]
* **Website:** [PENDING: public domain]

#### What MiMiniApp is

MiMiniApp is a free collection of web tools. You can use them without signing up. By using the site you accept these terms; if you don't agree, please don't use it.

#### Results are for guidance

The tools do calculations and help you get organized and decide. We do our best to make them correct, but their results are for guidance only: check them before making important decisions. They don't replace advice from a professional, for example on money, health, food or legal matters.

#### Availability

We offer the site as is, without guaranteeing that it always works or is free of errors. We may change, improve or remove tools at any time.

#### Liability

To the extent permitted by law, MiMiniApp is not liable for damages arising from the use of the site or its results. Nothing above limits the rights the law gives you that cannot be excluded.

#### Fair use

Use the site lawfully. Don't try to damage it, overload it or access parts that aren't public.

#### Intellectual property

MiMiniApp's name, logo, icons, texts and design belong to its owner. You can use the site, share its links and freely use the results you generate. What you type or upload in the tools is yours; we don't receive it.

MiMiniApp uses third-party fonts and software under their own licenses. You'll find them in [Credits and licenses](/en/credits/).

#### Links to other sites

The site may link to other sites, such as GitHub or social networks. We don't control their content or terms.

#### Changes to these terms

We may update these terms. The date above shows the latest version.

#### Governing law

These terms are governed by Spanish law. If you use the site as a consumer, you keep the protection of the mandatory rules of the country where you live and may go to the courts of your place of residence.

### Credits and licenses — `/en/credits/`

**Title:** Credits and licenses
**Description:** Third-party fonts and software used by MiMiniApp, with their licenses.

MiMiniApp is built on other people's work. Thank you.

#### Fonts

* **DM Sans**, by The DM Sans Project Authors. SIL Open Font License 1.1 ([license text](/fonts/DMSans-OFL.txt)).
* **Space Grotesk**, by The Space Grotesk Project Authors. SIL Open Font License 1.1 ([license text](/fonts/SpaceGrotesk-OFL.txt)).

#### Software

* **React** and **React DOM**, by Meta Platforms, Inc. and contributors. MIT License.
* **Astro**, by Fred K. Schott and contributors. MIT License.
* **Tailwind CSS**, by Tailwind Labs, Inc. MIT License.

#### Brand and icons

The name, logo and tool icons are MiMiniApp's own.

## Notas para la revisión del propietario

1. **Nombres de las miniapps en inglés.** Son los de sus metadatos: “All Square”, “Bad Day Plan”, “Recipe Resizer”, “Photo Shrinker” y “Weigh It Up”. Los botones citados son los reales: “Empezar otra vez” / “Start again” (Plan B) y “Start over” (Sopesa).
2. **Base para el almacenamiento del navegador.** No pido consentimiento: el tema lo elige la persona y las demás claves hacen falta para el servicio que pide. Ambos casos están exentos según la guía de cookies de la AEPD, que también aplica a `localStorage` y `sessionStorage`. Por eso no hay banner, de acuerdo con `docs/product-specs/sopesa-experiencia.md`.
3. **Cloudflare.** Su acuerdo de tratamiento de datos (DPA) forma parte de sus condiciones de servicio. Conviene que revises en el panel que Web Analytics y las funciones de bots que ponen cookies estén desactivadas. Si alguna está activa, este texto deja de ser cierto ([PEND-017](../../exec-plans/tech-debt-tracker.md#pend-017--datos-del-titular-y-revisión-legal-de-lg-01)).
4. **Enlace a la AEPD.** Es el único enlace externo nuevo. Es un enlace normal, no carga nada: las pruebas siguen sin peticiones a otros orígenes.
5. **Licencia del código.** El aviso legal no promete una licencia abierta; PROD-10 y PEND-004 siguen pendientes.
6. **Menores.** No añado un apartado propio porque no se piden datos a nadie. Si en el futuro hay cuentas o formularios, habrá que revisarlo.
