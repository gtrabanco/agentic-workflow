---
title: Presets — NaN
description: "El preset compañero NaN: los cinco perfiles de postura de coste que trae, la postura equilibrada por defecto, y los perfiles de embeddings y rerank que registra para el índice de documentación."
---

[`@gtrabanco/pi-nan-agentic-workflow`](https://github.com/gtrabanco/agentic-workflow/blob/main/packages/pi-nan-agentic-workflow/README.md)
es el preset opcional de NaN.builders para el paquete pi principal
(`@gtrabanco/pi-agentic-workflow`). El paquete principal se distribuye neutro
de proveedor; instalar este compañero a su lado — con **ningún cambio de
configuración** — restaura el enrutado consciente de NaN: los perfiles `nan`
integrados aparecen en la cadena de resolución y los niveles de abajo aplican.

**Esta página lleva solo la superficie de postura y selección.** Los peldaños
de la escalera, las tarifas, los límites de tasa y el detalle de residencia
viven en el README del paquete y en su instantánea de catálogo registrada — la
página del sitio cita ese dueño, nunca una tercera copia.

## Instalar

```sh
pi install @gtrabanco/pi-nan-agentic-workflow
```

Instálalo desde una sesión de Pi; el paquete principal es un requisito previo.
El paquete es dato puro más una entrada de registro: al cargar registra el
preset en la costura de presets de proveedor del paquete principal.

## Las cinco posturas

El preset trae cinco **perfiles nombrados** — cinco respuestas a "¿cuánto me
debe costar la calidad del modelo?". Selecciona uno, o una lista de respaldo,
con la clave de config genérica `presetProfile`:

```json
{ "presetProfile": "nan:balanced" }
```

| Perfil | Postura |
|---|---|
| `nan:balanced` | **por defecto** — el implementador medido, el planificador del dueño y un revisor independiente, con cada cadena cayendo a los modelos sin contador |
| `nan:quality` | peldaños más fuertes para el juicio, el implementador medido para la ejecución |
| `nan:economy` | los peldaños de crédito más baratos, las mismas cadenas recortadas |
| `nan:max` | coste sin objeción — el mejor modelo en una unidad en la que quieres el mejor modelo, nunca un defecto |
| `nan:no-credits-continue-working` | la postura de cero crédito — mantiene vivo el flujo de trabajo con los modelos que nunca consumen créditos cuando el fondo de crédito está vacío |

Un **array ordenado** es el interesante: la primera entrada es la preferida.
Cuando la ruta de un perfil no sirve se sondea la siguiente, así que una lista
baja por el catálogo a medida que se agota la capacidad:

```json
{ "presetProfile": ["nan:quality", "nan:balanced", "nan:economy", "nan:no-credits-continue-working"] }
```

- Cada perfil de compañero lleva su espacio de nombres de proveedor, así que
  los paquetes compañeros se instalan juntos sin colisión de nombres. La
  entrada desnuda `nan` de la cadena resuelve el defecto del preset
  (`nan:balanced`), y cada entrada nombrada viaja como `nan.<profile>` en la
  cadena.
- Los nombres desconocidos se saltan; si una selección no nombra nada que el
  catálogo traiga, se usa la postura por defecto — una errata nunca saca a NaN
  de la cadena en silencio.
- **Tus perfiles propios ganan.** Declara un perfil con el mismo nombre de
  cadena en `profiles` y tu definición reemplaza la del preset por completo.
- `tierRouting` sigue aplicando, sea cual sea la postura seleccionada;
  `tierRouting: false` restaura la escalera publicada exacta del perfil
  seleccionado.

## Qué más cablea el compañero

- **El perfil de embeddings del índice de documentación** — instalar este
  paquete con `NAN_API_KEY` presente resuelve el perfil del índice de
  recuperación al cargar la sesión, sin visita a `/agentic-workflow-settings`,
  sin ejecutar `/aw-index` y sin escribir `index.json`. Las tres variables
  `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` se exportan al proceso de la sesión, para
  que `doc --sync`, `doc --query` y la tool `doc_search` resuelvan el proveedor
  solo por entorno. Un bloque `provider` que tú escribiste siempre gana y retira
  el defecto por completo; sin clave nada cambia.
- **El transporte de embeddings** — `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_TRANSPORT`
  nombra el transporte respaldado por `nanEmbedRaw` de este paquete cuando se
  instala, para que el hijo del runner lo herede. Un valor explícito que tú
  pongas nunca se sobreescribe.
- **El perfil de rerank** — el modelo de rerank de NaN se registra para el donante
  del embudo de recuperación ([#911](https://github.com/gtrabanco/agentic-workflow/issues/911)):
  `model`/`path`/`top_n`/`pool`/`pacing`, aditivo y opcional al preset.
- **Lote de fases** — la mitad de modelo de "cuánto de una unidad cabe en un
  contexto", de serie **apagado** y fallando cerrado a una fase por turno.

## Dónde vive el detalle

- Los peldaños de la escalera por clase de tarea, la tarifa y la moneda de
  límite de tasa, el reparto de residencia de datos y las condiciones de
  re-sondeo son propiedad de
  [`packages/pi-nan-agentic-workflow/README.md`](https://github.com/gtrabanco/agentic-workflow/blob/main/packages/pi-nan-agentic-workflow/README.md)
  y de su instantánea de catálogo
  [`catalog/nan-catalog-2026-12.jsonc`](https://github.com/gtrabanco/agentic-workflow/blob/main/packages/pi-nan-agentic-workflow/catalog/nan-catalog-2026-12.jsonc).
- La resolución de perfiles del paquete principal, la clave `presetProfile` y
  la consola de ajustes:
  [`packages/pi-agentic-workflow/README.md`](https://github.com/gtrabanco/agentic-workflow/blob/main/packages/pi-agentic-workflow/README.md).

## Dónde seguir

- [Presets — QDiv0](/es/reference/presets/qdiv0/) — el preset hermano.
- [Índice de documentación](/es/reference/doc-index/) — la superficie de
  recuperación que alimenta el perfil de embeddings.
- [Configuración](/es/reference/config/) — la configuración unificada y sus
  secciones.
