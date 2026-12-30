---
title: Índice de documentación
description: "El índice de recuperación de los markdown de un proyecto: qué guarda, cómo resuelve una consulta en híbrido o palabra clave, y cómo los compañeros aplican un perfil de embeddings por defecto."
---

`agentic-workflow` trae un **índice de recuperación** para la documentación del
proyecto: un almacén SQLite gitignorado bajo `.agentic-workflow/index/`, un
corpus de archivos `*.md` rastreados, FTS5 para la búsqueda por palabra clave y
vectores float32 para la mitad semántica. Un agente le hace una pregunta y
recibe secciones clasificadas en lugar de releer el árbol.

Esta es la página del sitio para esa capacidad; el dueño del contrato es
[`packages/agentic-workflow/README.md`](https://github.com/gtrabanco/agentic-workflow/blob/main/packages/agentic-workflow/README.md)
§`doc` (bloque `doc-retrieval@1`), y las superficies compañeras viven en
[`packages/pi-agentic-workflow/README.md`](https://github.com/gtrabanco/agentic-workflow/blob/main/packages/pi-agentic-workflow/README.md).

## Qué hace una consulta

```sh
agentic-workflow doc --query <term> [--since <ISO>] [--until <ISO>] [--file <path>] [--mode keyword|hybrid] [--json-only]
```

- **La frescura se sincroniza en cada consulta.** El corpus se trocea de forma
  incremental y los trozos pendientes se embeben cuando hay un proveedor
  configurado.
- **El modo se resuelve en el momento de la consulta.** Sin `--mode`, la
  consulta es `hybrid` cuando hay un proveedor configurado **y** el almacén
  guarda trozos embebidos bajo el modelo fijado; si no, es `keyword` con la
  causa declarada. Un `--mode` explícito siempre gana.
- **Exactamente una llamada al proveedor por consulta híbrida** (el embedding
  de la consulta). La ruta de lectura nunca embebe: la sincronización de
  frescura en línea trocea y nunca llama al proveedor.
- **Una consulta nunca paga coste de escritura.** Los vectores se ponen al día
  en la siguiente sincronización explícita — un hook de frescura, `/aw-index`,
  o `doc --sync` — y hasta entonces la pasada híbrida clasifica los trozos que
  sí tienen vectores mientras la palabra clave responde al resto.

El estado es un almacén (`doc --status`): `path`, `present`, `files`, `chunks`,
`pending` y `model`, nunca una sincronización. Una cuenta `pending` por encima
de cero significa que el almacén está parcialmente embebido y que la siguiente
sincronización embebe el resto.

**Experimental.** Solo descubrimiento: ninguna puerta lee el índice.

## Qué embebe, y qué no

El corpus son los archivos `*.md` rastreados menos los prefijos de ruta de
`index.excludes` (por defecto `.agentic-workflow/` y `node_modules/`), y un
array explícito reemplaza los valores por defecto por completo.
`index.keyword_only` (por defecto `docs/LOGS.md`) mantiene un prefijo en el
corpus para FTS y los metadatos de entradas de log mientras la pasada de
embeddings nunca lo envía al proveedor, así que la cuenta pendiente facturable
se queda en cero.

`index.provider` es el único bloque que enciende los embeddings:

```jsonc
{
  "version": 1,
  "provider": {
    "baseUrl": "https://api.nan.builders/v1",
    "model": "qwen3-embedding",
    "envVar": "NAN_API_KEY",
    "chunk_limit": 6000,
    "pacing": { "batchSize": 6, "requestsPerMinute": 60 }
  }
}
```

- `null` o ausente significa **solo palabra clave** — el bloque entero es
  esquema de la crate, validado al cargar (un `chunk_limit` positivo igual o
  por debajo del presupuesto de la petición, cada palanca de pacing presente
  como entero positivo).
- `provider.chunk_limit` trunca un trozo demasiado grande para que quepa en
  lugar de saltarlo, y un valor cambiado vuelve a trocear cada archivo
  guardado en el siguiente `--sync`.
- `provider.pacing` es la escalera de tasa y reintentos (`batchSize`,
  `requestsPerMinute`, `maxAttempts`, `baseDelayMs`, `maxDelayMs`,
  `fetchTimeoutMs`), sobreescribible por palanca mediante
  `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_<PARAM>`.
- `store.share` mueve el almacén a un directorio de usuario indexado por el
  SHA de commit del repo, para que los worktrees de un repo compartan índice.

El **transporte** — lo que convierte textos en vectores — es un hueco
explícito y documentado: `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_TRANSPORT` es una
ruta a un módulo JS cuya exportación por defecto es una fábrica
`createEmbedTransport({baseUrl, model, apiKey, pacing}) -> {model, embed(texts)}`.
La crate conserva el lote, el pacing, el backoff y el almacén; un preset o un
operador nombra el proveedor.

## El preset compañero lo cablea por defecto

Instalar un paquete de preset (NaN, QDivZero) que trae un **perfil de
embeddings** rellena el bloque de proveedor por ti. El `ProviderPreset.embedProfile`
del paquete pi es el bloque `provider` literal que el compañero quiere que un
proyecto use — dato, nunca lógica de proveedor — y la extensión lo resuelve **al
cargar**:

- **Bloque ausente más clave presente.** Con `NAN_API_KEY` presente, las tres
  variables `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` y el presupuesto de peticiones
  medido del perfil se exportan al proceso de la sesión, para que `doc --sync`,
  `doc --query` y la tool `doc_search` resuelvan el proveedor solo por entorno
  sin escribir ningún `index.json`.
- **Tu bloque siempre gana.** Un bloque `provider` — completo o parcial —
  retiene el valor por defecto por completo y queda idéntico byte a byte.
- **Sin clave, nada cambia.** El comportamiento solo palabra clave queda
  intacto.

La consola de ajustes `/agentic-workflow-settings` → `Doc index embedding
profile` es la única ruta que escribe un bloque — muestra por clave si el valor
vino del preset, de ti, o del defecto de la crate, y escribe solo después de
que respondas que sí.

## Las superficies de pi

- **`/aw-index`** — la ruta de escritura, una sincronización, ninguna decisión
  de modelo. Lanza `doc --sync --json-only` y pinta el informe (`files`,
  `chunks`, `pending`, `model`, `last sync`, `rejected`, `degradations`,
  `next`). Progresiva e idempotente: una ejecución matada a mitad reanuda desde
  lo que queda.
- **`doc_search`** — la tool del flujo que consulta el almacén (`doc --query`),
  la ruta de lectura que usa un agente en una sesión.
- **`doc --sync`** — la misma sincronización fuera del comando pi, con las
  degradaciones declaradas (`unavailable-embeddings-not-configured`,
  `unavailable-embeddings-not-indexed`, `unavailable-embeddings-provider-down`,
  `embeddings-request-rejected`, `embeddings-model-mismatch`, `chunk-too-large`,
  y la familia `unavailable-embeddings-<cause>`).
- **`doc --rebuild`** — descarta el almacén, resincroniza y embebe los trozos
  pendientes en la misma pasada: el único paso que un operador necesita tras un
  cambio de modelo o de límite.

La superficie completa — el perfil de embeddings, el perfil de rerank, la
resolución por defecto activa, el comando `/aw-index` — es propiedad de
[`packages/pi-agentic-workflow/README.md`](https://github.com/gtrabanco/agentic-workflow/blob/main/packages/pi-agentic-workflow/README.md);
los presets que traen un perfil son
[NaN](/reference/presets/nan/) y [QDiv0](/reference/presets/qdiv0/).

## Dónde seguir

- [Confianza en el texto de forge](/reference/forge-text-trust/) — la
  superficie de confianza hermana.
- [Configuración](/reference/config/) — la configuración unificada y sus
  secciones.
- [Referencia de paquetes](/reference/packages/) — los paquetes compañeros.
