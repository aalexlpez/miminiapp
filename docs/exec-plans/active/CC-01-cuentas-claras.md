# CC-01 · Cuentas claras

## Control

| Campo | Valor |
| --- | --- |
| Estado | `Borrador`. |
| ID propuesto | `CC-01`. La integración del documento en `staging` reserva el identificador según [H-009](../../harness-decisions.md#h-009--coordinación-de-varios-agentes-en-paralelo). |
| Rama de trabajo estable | `feature/cc01-cuentas-claras`, creada desde `staging` en `fbe460fb4687ecd9cd110d482033ca04708dbd1c` y sincronizada por merge con `staging` en `98a98f9` el 2026-12-09. |
| Iteración actual | I1, pendiente de iniciar. |
| Responsable de aprobación, autorización y aceptación | Propietario de MiMiniApp. |
| Agente ejecutor | Claude Code, desde el 2026-12-09 por indicación del propietario. Antes, Codex (2026-12-02 a 2026-12-03), sin trabajo en curso en el plan al cambiar. |
| Creado y actualizado | 2026-12-02 / 2026-12-09. |
| Entrada | Aprobación de la ficha y del plan y autorización de I1. Las decisiones de persistencia y enlace se resuelven antes de implementar esas capacidades. El alta en catálogo requiere su autorización en la rama candidata. |

## Objetivo y alcance

Entregar Cuentas claras en ES/EN con los dos recorridos, reparto al centavo, mínimo exacto de pagos, desglose, dos ejemplos, resumen de texto y recuperación local según la [ficha funcional](../../product-specs/cuentas-claras.md). La experiencia debe poder usarse en un celular con una mano, además de teclado y escritorio.

El módulo se concentra en `src/miniapps/cuentas-claras/`, con dominio puro, interfaz React, entrada Astro y textos propios. Se conservan el marco, el catálogo y el sistema de temas existentes. Al autorizar el alta solo se añaden las entradas de la miniapp en el registro, la cobertura de idioma y la asignación del icono si se incorpora. El alcance excluye dependencias nuevas, servicios externos, sincronización entre personas, cuotas personalizadas y publicación de videos o en producción.

## Decisiones aplicables

* ADR-MMA-005/006 permiten procesamiento local y persistencia justificada. La modalidad para estas cuentas y los ejemplos en URL figuran como propuesta en ADR-MMA-029.
* ADR-MMA-008/011/016 definen pruebas, modularidad, rutas y traducciones ES/EN.
* ADR-MMA-017/019/022/023/025 aportan identidad, temas, revisión frontend, opción de marco compacto y criterio de catálogo e icono. [Registro técnico](../../design-docs/index.md).
* [Guía de miniapps](../../guides/miniapps.md) y [publicación selectiva](../../guides/selective-publication.md) para integrar una candidata dentro del circuito existente.

## Trabajo previsto

| Iteración | Entrada y trabajo | Salida y evidencia |
| --- | --- | --- |
| **I1 · Maqueta y referencia** | Ficha y plan aprobados, I1 autorizada. Identificar base y correr la verificación de plataforma. Preparar una maqueta aislada basada en los dos ejemplos, sin alta en el catálogo. Probar orden de controles, fichas, barras, pagos y teclado en celular. | El propietario valida la dirección del recorrido con cena y viaje. Registrar base, matriz y capturas que muestren el primer uso y la revelación en ambos temas. |
| **I2 · Reparto exacto** | Contrato funcional aprobado y dirección de I1 revisada. Implementar lectura de montos, reparto, propina, cálculo de pagos sin simplificar, mínimo exacto e incorporación de pagos registrados. | Unitarias con propiedades de conservación, explicaciones de residuos, resultados de las demos y oráculo independiente. Medir el caso permitido de 15 personas y 100 gastos. |
| **I3 · Interfaz en vivo** | Dominio y ejemplos verificados. Integrar UI aislada ES/EN, nombres, cambio de recorridos, montos, edición de gastos, pagos marcados, desglose, animación y deshacer. | Pruebas de componente y de navegador sobre candidata aislada. Revisar foco, teclado decimal y Enter, reflujo, claro/oscuro, lector de pantalla y movimiento reducido. |
| **I4 · Recuperación, compartir y catálogo** | I3 verificada. Aplicar D-C1 y D-C4 según aprobación. Incorporar resumen, portapapeles y compartir. La incorporación al registro real espera permiso de alta. | Recarga, datos inválidos y almacenamiento bloqueado, ejemplo sin afectar cuentas, borrado/deshacer, compartir y alternativas, y pruebas de rutas, traducciones y exclusión de las demás páginas. |
| **I5 · Regresión y análisis** | Candidata completa con SHA ligado a la base de I1. Contrastar todas las salidas y el diff completo con la ficha. Revisar rendimiento, privacidad, recursos, accesibilidad y flujos de plataforma. | `npm run verify` sobre la candidata final, evidencia de teclado y dispositivos físicos, revisión de mantenimiento y correcciones con repetición de pruebas afectadas. Validar CI y, tras integración humana, la revisión servida en staging. Entregar para aceptación del propietario. |

### Comprobación del mínimo en I2

Para hasta 15 diferencias no nulas, proponer programación dinámica sobre subconjuntos, con costo `O(n · 2ⁿ)`. Calcular la suma por máscara y el máximo de prefijos que suman cero en un orden de sus miembros. Para cada máscara, tomar el mejor estado al retirar un integrante y sumar uno si la máscara actual suma cero. Los prefijos de suma cero forman una partición en grupos de suma cero. Cualquier conjunto de pagos induce componentes de suma cero y un componente de `k` personas requiere al menos `k − 1` pagos. Reconstruir una partición máxima y resolver cada grupo con dos listas de diferencias opuestas alcanza ese límite. Probar el conteo contra una búsqueda exhaustiva de transferencias para grupos pequeños y verificar el estado posterior a cada pago.

## Entorno y evidencia

* Ejecutar en el Node y npm fijados por el repositorio y en el Chromium configurado por Playwright. Usar datos ficticios en las pruebas y capturas.
* Usar `npm run test:unit`, `npm run test:components` y `npm run test:e2e` en las iteraciones de producto. `npm run verify` agrega comprobación de tipos, formato, accesibilidad configurada, integración modular, publicación selectiva y promoción. Mantener el español de la miniapp en la comprobación de variante existente.
* Base de preparación `fbe460fb4687ecd9cd110d482033ca04708dbd1c`, árbol `077e7b3a8a56dd1366580917b161105dd924791d`. En I1, comprobar vigencia de `staging` y registrar versiones, resultados y recorridos de catálogo, Plan B y Receta a medida. Comparar la candidata con esa base en I5. Los resultados remotos se vinculan al SHA servido y a su ejecución de CI.
* En la regresión final, revisar también que no se envíen nombres o montos, que las otras rutas no carguen el módulo y que un build selectivo excluya la miniapp cuando no esté elegida. Registrar medición de actualización y una pasada móvil de cada recorrido con los objetivos de la ficha.
* Si hay un defecto tras el alta, identificar la revisión servida y corregir en la misma rama. Los datos se aíslan en la clave propia de la miniapp y el usuario los puede borrar. La integración y cualquier retirada de staging se rigen por el [flujo de contribución](../../../CONTRIBUTING.md#flujo-de-un-cambio).

## Progreso e historial

| Fecha | Estado | Actor | Evidencia |
| --- | --- | --- | --- |
| 2026-12-02 | `Borrador` | Codex | Rama creada desde el `staging` remoto verificado. Ficha funcional y plan preparados a partir de la definición de experiencia. I1 espera revisión y autorización. |
| 2026-12-03 | `Borrador` | Codex | Rama sincronizada con `staging` en `1ff9c43`. Sopesa ya usa ADR-MMA-027. La propuesta de Cuentas claras pasa a ADR-MMA-028. |
| 2026-12-09 | `Borrador` | Claude Code | Rama sincronizada por merge con `staging` en `98a98f9` (commit `1141164`), sin rebase ni force-push. Minifoto integró antes ADR-MMA-028 y lo conserva según H-009; la propuesta de Cuentas claras pasa a ADR-MMA-029, siguiente identificador libre en `staging`. |
| 2026-12-09 | `Borrador` | Claude Code | Cambio de agente ejecutor según H-009: el propietario asigna el plan a Claude Code e indica que Codex no tiene trabajo en curso en él. Sin cambio de estado, alcance ni autorización. |
