---
title: Configuración
description: "Dónde vive la configuración unificada, sus dos ámbitos y la precedencia entre ellos, y qué controla cada sección."
---

Un esquema, dos archivos, dos ámbitos, una CLI. Esta página es la referencia
del sitio para la configuración unificada: dónde vive el archivo, cómo se
resuelven los ámbitos entre sí, y qué controla cada sección. El contrato de
máquina (lista de secciones, valores por defecto, `config.schema.json`) es
propiedad de
[`@gtrabanco/agentic-workflow-schema`](https://github.com/gtrabanco/agentic-workflow/blob/main/packages/agentic-workflow-schema/README.md),
y la superficie del operador la de `config` en la CLI. La guía humana completa
en el repo es
[`docs/workflow/CONFIG.md`](https://github.com/gtrabanco/agentic-workflow/blob/main/docs/workflow/CONFIG.md)
— la página del sitio es un resumen para el lector que la enlaza, nunca una
segunda copia.

## Archivos y ámbitos

| Ámbito | Directorio | Stem del archivo base | Stem del archivo de extensión |
|---|---|---|---|
| global (por usuario) | `~/.pi/agent/` (el directorio de agente del host) | `agentic-workflow` | `pi-agentic-workflow` |
| proyecto | `.pi/` | `agentic-workflow` | `pi-agentic-workflow` |

Un archivo de config puede ser `<stem>.json`, `<stem>.jsonc` o `<stem>.json5`, y
un ámbito resuelve el **primero** que exista en ese orden. El stem es la
identidad; la extensión es la ubicación. Una escritura siempre aterriza en el
archivo que ya existe cuando existe uno, y un archivo ausente se crea como
`<stem>.json5`.

- **Archivo base** — configuración de feature que comparte cada instalación de
  agentic-workflow: `logSession`, `memory`, `telemetry`, `guard`,
  `gitIdentity`, `advance`, `pathProtection`, `contentGuard`, `docRetention`,
  `batchScheduler`, `extensions`, `decisions`, `secretsScan`, `relay`.
- **Archivo de extensión** — configuración propia de un paquete
  (`pi-agentic-workflow` posee el enrutado de modelos, perfiles, pasadas,
  límites de subagentes, State Flow, elección de shell-tool). Un paquete que no
  está instalado no aporta ni sección ni archivo, así que la configuración base
  nunca se rompe.

El dialecto es **JSON5**: comentarios, comas finales, cadenas entre comillas
simples y claves identificador ES5. Las escrituras siguen siendo JSON estándar,
así que un valor solo-JSON5 se rechaza antes de mover ningún byte. La
configuración del proyecto no se lee mientras el proyecto no es de confianza.

## Resolución

```
1. valores por defecto de serie (en código)   rellenan solo claves que el operador dejó UNDEFINED
2. archivo global                              superpone las claves definidas
3. archivo del proyecto                        superpone las claves definidas (gana el proyecto)
→ validar contra el esquema
→ EffectiveConfig
```

No hay fusión profunda de los valores por defecto sobre la configuración del
usuario: una clave que el operador escribió se mantiene y el valor por defecto
de serie no la reemplaza. Proyecto sobre global se fusiona por clave para
objetos y entero para arrays. `pathProtection` es la única sección
solo-apretar — los globs se unen y los requisitos toman el rango más alto, así
que un proyecto nunca puede soltar en silencio un glob global ni bajar un
requisito.

Un archivo que **parsea** pero ya no coincide con el esquema se degrada al
cargar: una clave desconocida o un valor inválido se descartan en silencio y el
valor por defecto rellena. `config validate` (y el informe de divergencia del
doctor) es el rastro a petición de todo lo descartado. Solo un archivo que no
parsea rechaza la carga.

## Secciones

Cada sección de abajo es de la configuración unificada — las filas base están
acotadas por `config list` (94 filas hoy), así que una clave base nombrada aquí
que la crate no publica es un defecto. La fila `pi` es el archivo propio de la
extensión del paquete, fuera de `config list`.

| Sección | Archivo | Defecto | Controla |
|---|---|---|---|
| `logSession` | base | `false` | la entrada mecánica de LOGS.md (`true`/`false`, o un objeto `{ publisher, enabled }` cuyo publisher es el comando del operador) |
| `memory` | base | `{ "engram": false }` | `{ "engram": true }` opta por registrar el MCP de Engram |
| `telemetry` | base | `{ "enabled": true, "jsonFile": ".pi/.telemetry/sessions.jsonl", "disabledStats": [], "writer": null, "autoReconstruct": true }` | la muestra de coste por unidad — local y anonimizada por defecto; `disabledStats` nombra parámetros recogidos para apagar (`null`, ausente, nunca un cero); `writer` es el egreso propio del operador; `autoReconstruct` rellena una vez un libro vacío desde las transcripciones de Pi |
| `guard` | base | `{ "default": "ask" }` | una disposición por guarda — `allow`, `deny` o `ask` — con un respaldo global; mira [Guardas](#guardas) para la tabla de referencia y el orden de resolución |
| `gitIdentity` | base | `{ "enforce": "off", "approved": {}, "agentGuard": { "allow": [] } }` | `enforce` = `off`/`commit`/`push`/`push-upstream`/`commit-and-push`/`commit-and-push-upstream`; `approved` = los hechos de identidad declarados (`name`, `email`, `fullName`, `format`, `signingKey`, `signingKeys`, `signing`); `agentGuard.allow` = claves de config que el agente puede escribir sin preguntar |
| `advance` | base | `{ "iterationsCap": 12, "sensitivePaths": [], "securityPaths": [], "runLogPath": ".agentic-workflow/advance-run.log" }` | palancas del conductor |
| `pathProtection` | base | `{}` | `protectedGlobs` más `requirements.<pre-freeze\|post-freeze\|always>.<create\|modify\|delete\|rename>` = `none`/`justification`/`approval` |
| `contentGuard` | base | `{ "trustedRoles": ["OWNER", "MEMBER", "COLLABORATOR"], "allowLogins": [], "denyLogins": [] }` | qué autores de forge pueden ingerirse; no hay interruptor `enabled` y la fusión entre ámbitos solo aprieta |
| `docRetention` | base | `{ "mode": "keep-all", "pendingTrimAfterDays": 0, "archiveDir": ".agentic-workflow/archive", "archiveRetentionDays": null, "seamHook": null }` | `mode` = `keep-all` o `archive`; la ventana que `workflow-status` espera antes de ofrecer una mezcla; el archivo gitignorado y su retención |
| `batchScheduler` | base | `{ "surfaces": [] }` | los árboles de carril del proyecto para el planificador de lotes; vacío significa no declarado (raíces de serie + directorios descubiertos) |
| `extensions` | base | `{ "enabled": false, "consent": [] }` | el interruptor maestro apagado de serie y la lista de consentimiento por directorio; la puerta lee solo el ámbito del proyecto |
| `secretsScan` | base | `{ "extraRules": [], "canaries": [] }` | formas de extensión declaradas por el proyecto y prefijos canario para el escaneo de secretos |
| `decisions` | base | `{ "provider": null, "consumers": {} }` | el adaptador opcional de modelo de decisión — `provider` es `{ base_url, model, auth_env_var }` (el NOMBRE de la variable de entorno, nunca un secreto), `consumers` enciende/apaga o deja en `shadow` a un consumidor publicado |
| `relay` | base | `{ "seam": "relays", "transport": "auto", "leaseTtl": 900 }` | la costura de Relay del carril (`ask`/`inline`/`relays`/`never`), el transporte de leg (`auto`/`subagent`/`pi-web`) y el TTL de arrendamiento obsoleto |
| `pi` | extensión | valores por defecto de enrutado | `default`, `commands`, `onUnavailableRoute`, `onSettle`, `recommendedModels`, `profiles`, `profileOrder`, `profileFallback`, `passes`, `subagents`, `stateFlow`, `toolChoice`, `phaseBatching`, `guardPlugins` |

Las claves desconocidas se rechazan, nunca se fusionan ni se fuerzan, y un valor
que no coincide con su esquema se rechaza igual; `config validate` informa cada
una por ruta. `--sanitize` reescribe el archivo con cada clave desconocida y
valor inválido descartados (un hermano válido sobrevive), y `config default`
rellena las opciones declaradas ausentes.

## Guardas

Cada guarda responde una de tres disposiciones:

- **`allow`** — la guarda se aparta y la acción corre intacta.
- **`deny`** — la guarda se niega sin preguntar, y su razón enseña la ruta
  soportada.
- **`ask`** — la guarda pregunta al operador cuando el host tiene UI, y
  responde `deny` cuando no puede preguntar. A una sesión headless nunca se le
  pregunta, y la negativa lo dice. Solo `gitIdentity` puede preguntar de
  verdad; `toolChoice`, `receipt` y `planLedger` no pueden, así que `ask`
  responde como `deny` para esas tres.

`deny` reemplazó la grafía retirada `block`. La entrada de la propia guarda
gana; `guard.default` es a lo que toda guarda cae; el defecto de serie es
`ask`. Un valor que el esquema rechaza nunca se honra — una errata no puede
permitir una guarda.

| guarda | qué decide | defecto de serie | puede preguntar | configurada por |
|---|---|---|---|---|
| `gitIdentity` | una escritura de `git config` de un agente | `ask` | sí | `guard.gitIdentity.mode`, más `gitIdentity.agentGuard.allow` |
| `toolChoice` | un comando de `grep` como búsqueda o `node` como defecto | `ask` | no — `ask` responde como `deny` | `guard.toolChoice.mode`, más `pi.toolChoice` |
| `receipt` | un `gh pr comment` en línea que lleva un marcador de revisión | `ask` | no — `ask` responde como `deny` | `guard.receipt.mode` |
| `planLedger` | una escritura de unit doc que deja salidas de plan sin libro de obligaciones | `ask` | no — `ask` responde como `deny` | `guard.planLedger.mode` |
| `pathProtection` | una escritura o renombrado a una ruta protegida | siempre activa | no configurable | `pathProtection.protectedGlobs` y `pathProtection.requirements` |
| `contentGuard` | quién puede ingerirse desde contenido de forge | siempre activa | no configurable | `contentGuard.trustedRoles`, `.allowLogins`, `.denyLogins` |

Las dos últimas filas están siempre activas: un `allow` global que las alcanzara
sería una regresión de seguridad. Sus propias secciones siguen siendo las
únicas palancas, y son solo-apretar. El dueño de la tabla es
`docs/workflow/CONFIG.md` §Guards (`guard-reference@1`); el vocabulario de
guardas (`GUARD_MODES`, `GUARD_NAMES`) es del paquete de esquema.

## La costura de Relay y el transporte

- **`relay.seam`** registra la respuesta del dueño a la pregunta relay-o-inline
  del carril. `relays` es el defecto de serie y una clave ausente significa
  `relays` — una respuesta **decidida** que el carril ejecuta por código;
  `never` es la otra respuesta decidida; `ask` e `inline` mantienen impresa la
  pregunta. Ningún valor evita la puerta de consentimiento humano propia de
  `dispatch_relay` de pi-web, así que no hay valor `auto`.
- **`relay.transport`** es el transporte en el que despacha un leg: `auto`
  sondea los transportes consentidos de la extensión, luego el puente de
  despacho de sesión de pi-web, luego el transporte de subagentes; `subagent` y
  `pi-web` fijan uno y fallan cerrados cuando no está disponible.
- **`relay.leaseTtl`** es el TTL de arrendamiento obsoleto del arrendamiento de
  checkout en segundos (900 sembrado): una fila de claims más vieja que esto
  se lee como abandonada y puede reclamarse.

El dueño de los tres significados es
[`skills/unit-lane/references/RELAY.md`](https://github.com/gtrabanco/agentic-workflow/blob/main/skills/unit-lane/references/RELAY.md).

## Lote de fases y plugins de guarda

- **`pi.phaseBatching.enabled`** es el interruptor de lote de fases consciente
  del modelo, de serie **apagado** hasta que el corpus de coste por tier
  muestre un ahorro medido con paridad de revisión igual. Lee el registro de
  capacidad del modelo y recomienda cuántos pasos de `execute-phase` cabe en un
  contexto; las puertas no se mueven.
- **`pi.guardPlugins`** declara las guardas propias del proyecto como dato
  (`enabled` y un mapa `guards`).

## Ejecutar la CLI

```sh
agentic-workflow config list                              # todas las claves declaradas
agentic-workflow config get logSession
agentic-workflow config set logSession true               # ámbito del proyecto
agentic-workflow config validate                          # rechazos por clave
agentic-workflow config default --scope project           # materializa los defectos declarados
agentic-workflow config init --scope project              # una plantilla comentada
```

Dentro de pi los mismos mapeos corren por `runner config …`
(`agentic_workflow_run`); fuera de un host de agente usa el lanzador en la
versión que documenta este árbol. La superficie completa de comandos, la API
programática y el contrato de extensión viven en
[`docs/workflow/CONFIG.md`](https://github.com/gtrabanco/agentic-workflow/blob/main/docs/workflow/CONFIG.md)
§CLI.

## Dónde seguir

- [Confianza en el texto de forge](/es/reference/forge-text-trust/) — la sección
  `contentGuard` y su política en acción.
- [Índice de documentación](/es/reference/doc-index/) — el bloque propio de
  configuración del índice de recuperación (`.agentic-workflow/index.json`).
- [Elige tu ceremonia](/es/guides/choosing-your-ceremony/) — el perfil de
  ceremonia de la carta.
