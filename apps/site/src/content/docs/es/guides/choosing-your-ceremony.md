---
title: Elige tu ceremonia
description: "Los niveles de ceremonia que trae el flujo de trabajo y cuánta debe realmente un cambio — de la lectura pasiva a la pasada de revisión completa, y el modo mínimo cuando no quieres nada del carril."
---

El flujo de trabajo no es una cantidad fija de ceremonia. Es un **conjunto de
niveles**, y la primera pregunta es cuánta ceremonia debe el cambio que tienes
delante. Esta guía responde esa pregunta, nombra lo que cuesta cada nivel y
dice qué se pierde cuando el flujo corre en un proyecto que nunca ejecutó
`/init-workspace`.

Aquí nada se elige a mano: el nivel se **calcula** a partir del cambio, nunca
lo escoge un modelo ni una persona.

## Los niveles de un vistazo

| Nivel | Lo que cuesta | Cuándo aplica |
|---|---|---|
| `passive` | una lectura, **sin unit doc** | un cambio de prosa sin efecto ejecutable |
| `standard` | el carril del unit doc: fases, filas de evidencia, puertas declaradas | la mayoría de los cambios |
| `standard` + `size_tier: small` | el carril comprimido de un solo documento | un cambio estándar pequeño, cuando la carta adopta la modulación |
| `high` | `standard` más señales de riesgo `high` en el unit doc, la pasada de revisión completa y `/audit-pr` antes de mezclar | una señal nombrada `auth`, `security`, `destructive`, `ci`, `publish` o `content` |

La tabla de niveles y su gramática de veredicto (`risk-tier-verdict@1`) son
propiedad de
[`skills/execute-phase/references/risk-tiers.md`](https://github.com/gtrabanco/agentic-workflow/blob/main/skills/execute-phase/references/risk-tiers.md)
— léela para el detalle de ceremonia por nivel; la página del sitio enuncia los
niveles, nunca la tabla entera.

## Cómo se calcula el nivel

`agentic-workflow ceremony tier classify` lee la evidencia del propio cambio —
las rutas cambiadas y su contenido — y emite un nivel. Existen dos llamadores:

- el sensor (`workflow-status`) clasifica el cambio completo de la rama;
- `ceremony tier classify --paths a,b` clasifica exactamente las rutas que
  nombras, y `--unit <slug>` una carpeta de unidad.

Las dos respuestas coinciden siempre que los ámbitos coincidan. La ambigüedad
falla **hacia arriba**: un ámbito vacío, una clase de ruta desconocida o un
cambio mezclado nunca caen a `passive`; pagan la ceremonia que lo demuestra.
`size_tier` es un hecho *distinto* del nivel — una clasificación `small` nunca
rebaja una señal `high`.

## El carril comprimido (`size_tier: small`)

Un cambio `standard` que además clasifica `size_tier: small` puede trabajarse
como **carril comprimido de un solo documento**: investigar, diseñar y
planificar se pliegan en un unit doc corto, se implementa y se registra en el
mismo documento, y una **pasada de revisión fusionada** sustituye las pasadas
por eje — sobre un modelo distinto del implementador. El carril comprimido
**no abre sesión de `audit-pr`**. Es una modulación que la carta adopta de
forma explícita — la pieza de ceremonia `compressed-lane` —, nunca un cambio
silencioso; y vuelve al camino a la ceremonia completa en el momento en que
crece más allá de `small` (la guarda de tamaño del diff, la protección de rutas
y la guarda de alcance son los expansores).

## Elegir entre ellos (y cuándo saltarse el carril)

- Usa el **carril** para una unidad que necesita una spec, fases o criterios de
  aceptación que todavía no tiene — y para cualquier cosa transversal: una
  familia nueva de comandos, un campo de esquema, una superficie de paquete.
- Usa el **modo mínimo** (`/aw-apply`, `/aw-review`) para un cambio cuyo radio
  de impacto cabe en una cabeza — una reparación de redacción, un arreglo
  pequeño con evidencia — verificado por un lector que no escribió el diff. La
  puerta es la misma que corre el carril; el modo mínimo no relaja nada ni
  mueve autoridad.

El dueño del contrato del modo mínimo es
[`docs/workflow/LOCAL_MODE.md`](https://github.com/gtrabanco/agentic-workflow/blob/main/docs/workflow/LOCAL_MODE.md);
el camino rápido sin andamiaje que documenta para *otros* proyectos es
[`template/docs/workflow/LOCAL_MODE.md`](https://github.com/gtrabanco/agentic-workflow/blob/main/template/docs/workflow/LOCAL_MODE.md).

## El perfil de ceremonia de la carta

Un proyecto elige los pares de su ceremonia una vez, en su carta, y la elección
es un hueco `ceremony-profile@1` sobre el vocabulario cerrado de piezas:
`docs-step`, `captures`, `review-passes`, `publish-gate`, `test-policy` y
`compressed-lane`, cada uno `paid` o `discarded`. El perfil es un registro de
decisión, no un comportamiento escondido en un runtime — lee el bloque en
[`packages/agentic-workflow-schema/README.md`](https://github.com/gtrabanco/agentic-workflow/blob/main/packages/agentic-workflow-schema/README.md)
(§`ceremony-profile@1`).

## Cuando saltas `/init-workspace`

Las skills son **adaptativas al proyecto**: en tiempo de ejecución descubren y
obedecen la guía, el mapa de documentación, la arquitectura y la hoja de ruta
del propio proyecto destino. Un proyecto que nunca ejecutó `/init-workspace`
sigue funcionando — solo corre un flujo de trabajo más pequeño.

| Ganas | Pierdes |
|---|---|
| la vigencia de la documentación y la puerta determinista | el portador del unit doc (`docs/features/<NN>-<slug>/SPEC.md`) |
| el descubrimiento en tiempo de ejecución de las normas de tu proyecto por parte de las skills | la fila de la hoja de ruta y los libros de planificación |
| — | las comprobaciones por superficie del paquete de revisión |
| — | los recibos que esas superficies vinculan |

Ejecuta `/init-workspace` cuando quieras que existan el portador del unit doc
y los recibos; sáltalo cuando el modo mínimo baste para la forma del trabajo
que tienes. El relato completo de ambos está en
[`docs/workflow/LOCAL_MODE.md`](https://github.com/gtrabanco/agentic-workflow/blob/main/docs/workflow/LOCAL_MODE.md)
y en la sección de la carta del proyecto de
[`AGENTS.md`](https://github.com/gtrabanco/agentic-workflow/blob/main/AGENTS.md).

## Dónde seguir

- [Instalar y primera ejecución](/es/guides/install/) — el recorrido que termina
  en esta elección.
- [Flujo del carril](/reference/lane-flow/) — lo que corre de verdad el carril
  `standard`.
- [Leer recibos y puertas](/es/guides/receipts-and-gates/) — lo que deja cada
  nivel.
