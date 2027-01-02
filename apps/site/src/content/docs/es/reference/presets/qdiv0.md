---
title: Presets — QDiv0
description: "El preset compañero QDiv0: sus dos perfiles de postura de coste, la postura equilibrada por defecto, y la cadena gratuita ilimitada que sobrevive a un fondo de crédito vacío."
---

[`@gtrabanco/pi-qdiv0-agentic-workflow`](https://github.com/gtrabanco/agentic-workflow/blob/main/packages/pi-qdiv0-agentic-workflow/README.md)
es el preset opcional de QDivZero para el paquete pi principal
(`@gtrabanco/pi-agentic-workflow`). El paquete principal se distribuye neutro
de proveedor; instalar este compañero a su lado — con **ningún cambio de
configuración** — restaura el enrutado consciente de QDivZero: los perfiles
`qdiv0` integrados aparecen en la cadena de resolución y los niveles de abajo
aplican.

**Esta página lleva solo la superficie de postura y selección.** Los peldaños
de la escalera, las tarifas, los límites de tasa y el detalle de Clef 2 viven en
el README del paquete y en su instantánea de catálogo registrada — la página
del sitio cita ese dueño, nunca una tercera copia.

## Instalar

```sh
pi install @gtrabanco/pi-qdiv0-agentic-workflow
# más el proveedor que sirve los modelos qdiv0:
pi install pi-qdiv0-unlimited
```

Instálalo desde una sesión de Pi; el paquete principal es un requisito previo.
El paquete es dato puro más una entrada de registro: al cargar registra el
preset en la costura de presets de proveedor del paquete principal, y dona el
perfil de decisión Clef 2 al sustrato de decisión #444 (primero en sombra, nada
se activa sin tu `QDIV0_API_KEY`).

## Las dos posturas

El preset trae dos **perfiles nombrados** — dos respuestas a "¿cuánto me debe
costar la calidad del modelo?". Selecciona uno, o una lista de respaldo, con la
clave de config genérica `presetProfile`:

```json
{ "presetProfile": "qdiv0:balanced" }
```

| Perfil | Postura |
|---|---|
| `qdiv0:balanced` | **por defecto** — el ejecutor DeepSeek flash medido, la cabeza GLM gratuita como planificador y revisor, con cada cadena terminando en un modelo sin contador |
| `qdiv0:unlimited` | la cadena de cero crédito — cadenas puras sin contador en cada fila, nada aquí puede dar 402 |

Un **array ordenado** es el interesante: la primera entrada es la preferida.
Cuando la ruta de un perfil no sirve se sondea la siguiente, así que una lista
baja por el catálogo a medida que se agotan los créditos:

```json
{ "presetProfile": ["qdiv0:balanced", "qdiv0:unlimited"] }
```

- Cada perfil de compañero lleva su espacio de nombres de proveedor, así que
  añade un compañero sin colisión de nombres de perfil. La entrada desnuda
  `qdiv0` de la cadena resuelve el defecto del preset (`qdiv0:balanced`), y
  cada entrada nombrada viaja como `qdiv0.<profile>` en la cadena.
- Los nombres desconocidos se saltan; si una selección no nombra nada que el
  catálogo traiga, se usa la postura por defecto — una errata nunca saca a
  QDivZero de la cadena en silencio.
- **Tus perfiles propios ganan.** Declara un perfil con el mismo nombre de
  cadena en `profiles` (p. ej. `"qdiv0:balanced"`) y tu definición reemplaza la
  del preset por completo.
- `tierRouting` sigue aplicando, sea cual sea la postura seleccionada;
  `tierRouting: false` restaura la escalera publicada exacta del perfil
  seleccionado.

## Qué más cablea el compañero

- **El fondo de AI-Credits** es un único saldo compartido: cada peldaño de
  crédito tira de él y da 402 a la vez cuando se vacía. La postura
  `qdiv0:unlimited` es el suelo de cero crédito que mantiene vivo el flujo de
  trabajo cuando el fondo está vacío.
- **El modelo de decisión — Clef 2** — el paquete dona la entrada Clef 2 al
  sustrato de decisión #444: `{ base_url, model: "public:clef-2", auth_env_var:
  "QDIV0_API_KEY" }`. El campo de autenticación es un NOMBRE de variable de
  entorno, nunca material de clave; el consumidor cambia por defecto a `shadow`,
  nunca a `on`. Llega a `signal run` por el canal de entorno cuando
  `QDIV0_API_KEY` está puesta, y un `decisions.provider` configurado por el
  operador siempre gana.
- **Lote de fases** — la misma política que trae la familia compañera, de serie
  **apagado** y fallando cerrado a una fase por turno ante cada hecho que no
  puede leer.

## Dónde vive el detalle

- Los peldaños de la escalera, la tarifa de AI-Credits, los asesinos de fondo
  de oscurecimiento y las condiciones de re-sondeo son propiedad de
  [`packages/pi-qdiv0-agentic-workflow/README.md`](https://github.com/gtrabanco/agentic-workflow/blob/main/packages/pi-qdiv0-agentic-workflow/README.md)
  y de su instantánea de catálogo
  [`catalog/qdiv0-catalog-2026-12.jsonc`](https://github.com/gtrabanco/agentic-workflow/blob/main/packages/pi-qdiv0-agentic-workflow/catalog/qdiv0-catalog-2026-12.jsonc).
- La resolución de perfiles del paquete principal, la clave `presetProfile` y
  la consola de ajustes:
  [`packages/pi-agentic-workflow/README.md`](https://github.com/gtrabanco/agentic-workflow/blob/main/packages/pi-agentic-workflow/README.md).

## Dónde seguir

- [Presets — NaN](/es/reference/presets/nan/) — el preset hermano.
- [Índice de documentación](/es/reference/doc-index/) — la superficie de
  recuperación que alimenta la familia compañera.
- [Configuración](/es/reference/config/) — la configuración unificada y sus
  secciones.
