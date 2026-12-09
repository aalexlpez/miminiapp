# Bloqueos de LaLiga a IP de Cloudflare: riesgo y alternativas

**Estado: investigación, sin decisión.** Preparada por el agente (Claude Code) el 2026-12-09, a raíz del pendiente [PEND-014](../exec-plans/tech-debt-tracker.md#pend-014--bloqueos-de-laliga-a-ip-de-cloudflare). No modifica ADR-MMA-004 ni ADR-MMA-014. Cualquier cambio de alojamiento, red o dominio es una decisión técnica nueva y requiere una propuesta en el [registro técnico](index.md) aprobada por el propietario.

## Qué pasó

El 2026-12-04, durante la revisión de Minifoto, el propietario no pudo abrir staging (`miminiapp-staging.miminiapp-lab.workers.dev`):

* en un navegador de escritorio, con el error `ERR_ECH`;
* desde el navegador de Xiaomi con datos móviles, con la página de aviso de bloqueo por orden judicial a petición de LaLiga.

Desde este entorno de agente el sitio tampoco es accesible, por la política de red del contenedor. No hay evidencia de que el Worker estuviera caído: el flujo «Staging» publicó y pasó sus pruebas remotas.

## Por qué ocurre

Según las fuentes consultadas, todas secundarias:

* Una sentencia del Juzgado de lo Mercantil n.º 6 de Barcelona (310/2024) permite a LaLiga y Telefónica pedir a los operadores españoles que bloqueen IP durante los partidos. Cubre las temporadas 2024/25 a 2026/27 y admite añadir IP «sucesoras».
* Cloudflare sirve muchos dominios desde las mismas IP. Su cifrado del nombre del sitio (ECH) impide a los operadores bloquear por dominio, así que bloquean la IP entera y caen todos los sitios que la comparten.
* Las fuentes atribuyen a un estudio de OONI (30 de junio de 2026) unas 7441 IP de 36 proveedores bloqueadas entre enero y junio de 2026, y más de 554 000 dominios afectados. Entre los proveedores citan Cloudflare, Amazon, Akamai, Microsoft y Alibaba Cloud, y Vercel menciona también GitHub Pages y BunnyCDN. **No verificado en la fuente original:** `ooni.org` no es accesible desde este entorno.
* El Tribunal Constitucional inadmitió el amparo de RootedCON; la decisión, del 27 de noviembre de 2026, se publicó el 3 de diciembre. Según bandaancha.eu, también se inadmitió el de Cloudflare. Es una decisión procesal, sin pronunciamiento sobre el fondo.

**Consecuencia para MiMiniApp:** en España, en días de partido, staging y cualquier miniapp alojada en `*.workers.dev` pueden no abrir para una parte de las personas, sin fallo propio. Con la sentencia vigente, el riesgo dura al menos hasta el final de la temporada 2026/27. Afecta también a producción cuando se autorice.

## Alternativas

| Opción | Qué cambia | A favor | En contra | Evita el bloqueo |
| --- | --- | --- | --- | --- |
| A. Seguir igual | Nada | Sin coste ni decisión; ADR-MMA-004 y 014 intactos | Las caídas en días de partido siguen; quien las sufre culpa al sitio | No |
| B. Dominio propio en Cloudflare | Dominio propio con el mismo Worker | Mejor marca; prepara cualquier opción posterior | Coste anual del dominio. Sigue en IP compartidas de Cloudflare | No, por sí solo |
| C. IP dedicada en Cloudflare | Plan de pago con IP propia | Mantiene la plataforma actual | Según las fuentes, solo en planes de empresa o con coste adicional; incumple el objetivo de 0 USD/mes de ADR-MMA-014. Ninguna fuente confirma que evite el bloqueo | Incierto |
| D. Espejo en otro proveedor, con DNS alternante | Copia del sitio estático en otro alojamiento y cambio de DNS en días de partido | El sitio es estático: el mismo `dist` sirve en cualquier lado | Dos despliegues que mantener, secretos y pruebas duplicados; el cambio de DNS tarda en propagarse y requiere dominio propio (B). OONI cita 36 proveedores afectados | Parcialmente |
| E. Cambiar de proveedor | Otro alojamiento estático | Fuera de Cloudflare | Rehace I-03 (publicación, tokens, pruebas remotas). Vercel, GitHub Pages y BunnyCDN también aparecen bloqueados | No garantizado |
| F. Servidor propio con IP no compartida | VPS con la IP solo para MiMiniApp | El bloqueo por IP compartida no lo alcanza mientras nadie pirata use esa IP | Coste mensual, mantenimiento, TLS y seguridad a cargo del proyecto; pierde la CDN y su protección | Probablemente |

## Recomendación del agente

* **Ahora:** mantener la opción A y registrar el riesgo.
* **Comunicación:** cuando haya páginas públicas de soporte o de estado, decir que en España el sitio puede no abrir durante los partidos por bloqueos ajenos.
* **Revisión de staging:** se puede hacer fuera de los horarios de partido, con otra red o con WARP (1.1.1.1) en modo completo.
* **Antes de autorizar producción:** el propietario decide si el riesgo es aceptable. Si no lo es:
  * la opción más proporcionada es B y después D, con un ADR propio que sustituya o enmiende ADR-MMA-004;
  * F solo se justifica si MiMiniApp tiene un público español que dependa de ella en días de partido.
* **Seguimiento:** revisar tras la temporada 2026/27, cuando vence la sentencia.

## Fuentes

Leídas a través de buscadores el 2026-12-09; ninguna es la resolución judicial original.

* [Revista Cloud: bloqueos de LaLiga e IP compartidas](https://revistacloud.com/bloqueos-laliga-constitucional-ip-compartidas-cdn-nube-empresas/)
* [El Folio: el Constitucional rechaza revisar los bloqueos](https://elfolio.es/recursos-contra-los-bloqueos-de-laliga/)
* [Redes Sociales: el Constitucional inadmite el amparo](https://www.redes-sociales.com/constitucional-inadmite-amparo-rootedcon-bloqueos-laliga-webs/)
* [Xataka: vuelven los bloqueos de IP con LaLiga](https://www.xataka.com/legislacion-y-derechos/ha-vuelto-laliga-ella-que-triste-tradicion-espana-bloqueos-ips)
* [TorrentFreak: Cloudflare pide a los tribunales frenar los bloqueos (ECH)](https://torrentfreak.com/cloudflare-asks-court-to-end-laligas-illegal-blocking-response-to-encrypted-client-hello-250220/)
* [Comunidad de Cloudflare: dominio inaccesible en España](https://community.cloudflare.com/t/domain-inaccessible-in-spain-due-to-la-liga-ip-blocking-188-114-96-5-188-114-97/895594)
* [incubaweb: cómo saber si tu web cae y qué hacer](https://incubaweb.com/web-cae-futbol-bloqueos-laliga-comprobar-ip-alternativas)
* [Fomoera: 554 000 dominios legítimos afectados](https://fomoera.com/el-bloqueo-antipirateria-de-laliga-tumba-mas-de-554-000-dominios-legitimos-y-agrava-su-pulso-con-cloudflare/)
