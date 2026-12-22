# Publicar una miniapp en producción

**Actualizado:** 2026-12-22. **Quién publica:** solo el propietario de MiMiniApp.

> **Antes de publicar.** Esta guía explica cómo funciona el circuito; no autoriza a usarlo. Producción sigue sin autorización en el [roadmap](../roadmap.md#qué-viene-después), el circuito está registrado como `Propuesta` en [ADR-MMA-032](../design-docs/index.md#adr-mma-032--publicación-desde-un-repositorio-de-control) y hay dos bloqueos abiertos:
>
> * [PEND-019](../exec-plans/tech-debt-tracker.md#pend-019--la-plataforma-de-producción-no-se-actualiza): la plataforma de producción es la del 2026-11-24 y no incluye las páginas legales.
> * [PEND-020](../exec-plans/tech-debt-tracker.md#pend-020--mimopdf-no-compila-en-producción): MimoPDF no compila en producción.

## El circuito

```text
aalexlpez/miminiapp                       staging validado (SHA completo)
        ↓ workflow manual
soycerobytes/miminiapp-release-control    prepare → build → submit   (privado)
        ↓ PR borrador
soycerobytes/miminiapp                    quality → merge manual a main
        ↓ Workers Builds
Cloudflare, Worker miminiapp              versión nueva, sin tráfico
        ↓ activación manual
miniapp publicada
```

Hay dos decisiones humanas: fusionar la PR y activar la versión. Fusionar no publica por sí solo.

## 1. Valida la miniapp en staging

1. Fusiona los cambios en la rama `staging` de `aalexlpez/miminiapp`, según [CONTRIBUTING](../../CONTRIBUTING.md#flujo-de-un-cambio).
2. Espera a que **Actions → Staging** termine en verde y prueba la miniapp en el sitio de staging.
3. Copia el SHA completo de ese commit (40 caracteres).
4. Comprueba que la miniapp tiene `status: 'published'` en `src/miniapps/<slug>/metadata.ts` y su entrada con `loadEntry` en `src/miniapps/registry.ts`.

Una sola rama `staging` sirve para todas las miniapps. Lo que se publica se elige en el paso 3.

## 2. Confirma el destino

En `soycerobytes/miminiapp-release-control`, abre **Settings → Secrets and variables → Actions → Variables**:

| Variable | Valor para producción |
| --- | --- |
| `RELEASE_DESTINATION` | `miminiapp` |
| `RELEASE_DESTINATION_ID` | `1470909606` |
| `REHEARSAL_APP_ID` | El identificador de la GitHub App que crea la PR. No lo cambies. |

Estas variables afectan a todas las ejecuciones, no solo a la siguiente. Si faltan las dos primeras, el workflow usa el repositorio de ensayo `miminiapp-candidate`.

El workflow necesita también los secretos `REHEARSAL_APP_PRIVATE_KEY` y `RELEASE_SIGNING_PRIVATE_KEY`. Consérvalos y no copies sus valores a ningún otro sitio.

## 3. Ejecuta el workflow

En el mismo repositorio, abre **Actions → Prepare selective release → Run workflow**, elige la rama `main` y rellena:

| Campo | Qué escribir |
| --- | --- |
| `staging_sha` | El SHA completo del paso 1. |
| `release_id` | Un identificador que no se haya usado, por ejemplo `plan-b-001`. Empieza por una letra minúscula y solo lleva minúsculas, números y guiones, con 49 caracteres como máximo. |
| `miniapps` | El slug exacto, por ejemplo `plan-b`. |
| `initialize_rehearsal` | Déjalo desmarcado. |

Espera los tres trabajos. `prepare` valida staging y copia la miniapp elegida, `build` compila la propuesta y `submit` crea la PR borrador. Si uno falla, no hay PR.

## 4. Revisa y fusiona la PR

La PR aparece en `soycerobytes/miminiapp`, dirigida a `main`.

1. En **Files changed**, comprueba que solo hay cambios de la miniapp elegida, del catálogo (`.release/catalogue.json` y `src/miniapps/registry.ts`) y de la prueba firmada (`.release/proof.json`).
2. Espera a que `quality` termine en verde. No fusiones sin él.
3. Presiona **Ready for review** y fusiona a mano.

No edites el título, la descripción ni los commits de la PR: `quality` los compara con la propuesta firmada. Si `main` cambia antes de fusionar, esa PR deja de valer; ejecuta otra vez el workflow con otro `release_id`.

## 5. Activa la versión en Cloudflare

Tras el merge, Cloudflare compila `main` y sube una versión que no recibe tráfico.

1. Abre **Workers & Pages → miminiapp → Deployments**.
2. Busca la versión de la compilación más reciente y comprueba que corresponde al merge que acabas de hacer.
3. Presiona **New deployment**, elige esa versión y asígnale el 100 %. La documentación de Cloudflare llama a este botón **Promote deployment**.
4. Confirma y comprueba el sitio: portada y página de la miniapp, en español y en inglés.

Esto depende de que el comando de despliegue configurado en Cloudflare sea `wrangler versions upload`. Con `wrangler deploy`, el merge publicaría directamente. Véase la documentación de Cloudflare sobre [compilaciones](https://developers.cloudflare.com/workers/ci-cd/builds/) y [despliegues](https://developers.cloudflare.com/workers/versions-and-deployments/deployment-management/).

## Publicar otra miniapp o actualizar una publicada

Repite los cinco pasos con el SHA nuevo, otro `release_id` y solo el slug que cambia. El catálogo se acumula: las miniapps ya publicadas se conservan sin volver a escribirlas.

## Qué acepta `quality`

`quality` usa los controles que ya están en `main`, no los de la PR. Comprueba la firma, que la propuesta parte del `main` actual, que el autor es la GitHub App y que el sitio compila con las páginas esperadas.

| Cambio propuesto | Resultado |
| --- | --- |
| Añadir una miniapp, o varias a la vez | Se acepta |
| Actualizar una miniapp publicada | Se acepta |
| Cambiar la plataforma: portada, cabecera, pie, estilos o páginas legales | Se rechaza |
| Cambiar `package.json` o las dependencias | Se rechaza |
| Retirar una miniapp publicada | Se rechaza |

## Volver atrás

El circuito no retira miniapps. Para dejar de servir una, activa en Cloudflare una versión anterior con los pasos de la sección 5. Eso cambia lo que ve el público, pero no el código de `main`: la siguiente publicación volvería a incluirla. Cloudflare solo permite activar las últimas 100 versiones. Este procedimiento no se ha ensayado.

## Si algo falla

| Qué ves | Qué hacer |
| --- | --- |
| `prepare`, `build` o `submit` en rojo | No se creó la PR. Lee el error, corrige en `staging` si hace falta y vuelve a empezar con otro SHA. |
| `quality` en rojo al verificar la propuesta | `main` cambió, la PR se editó o hay archivos fuera de la miniapp. Cierra la PR y genera otra. |
| `quality` en rojo al compilar | La miniapp necesita algo que producción no tiene, como una dependencia. Véase PEND-020. |
| El sitio no cambia después del merge | Falta activar la versión (sección 5) o la compilación de Cloudflare falló. |

## Qué está comprobado

El circuito lo describió el propietario el 2026-12-22, con la explicación que le dio Codex al construirlo.

| Parte | Comprobación del 2026-12-22 |
| --- | --- |
| Repositorio público de producción, en `1abce66` | Leído. Su política declara el identificador `1470909606`, el catálogo está vacío y no hay ninguna PR: el circuito aún no ha publicado miniapps ahí. |
| Tabla de «Qué acepta `quality`» | Comprobada en local con los controles de ese commit y miniapps de staging en `eb8d943`. |
| Compilación con cada miniapp de staging | Cinco compilan: Plan B, Receta a medida, Sopesa, Minifoto y Cuentas claras. MimoPDF falla. |
| Repositorio de control: variables, campos y trabajos | Sin comprobar. Es privado y la sesión que escribió esta guía no tenía acceso. |
| Cloudflare: comandos, versiones y versión activa | Sin comprobar. |
| `quality` como check obligatorio en `main` | Sin comprobar. Véase [PEND-021](../exec-plans/tech-debt-tracker.md#pend-021--cerrar-el-flujo-de-publicación-anterior). |
