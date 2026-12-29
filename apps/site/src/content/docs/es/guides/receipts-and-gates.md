---
title: Leer recibos y puertas
description: "Cómo leer un rechazo de puerta, un recibo y una fila de evidencia."
---

Una puerta o pasa o se niega. Todo lo que necesitas para confiar en un cambio
está en los recibos: qué corrió, qué dijo, y contra qué commit corrió.

## Qué te dice una ejecución de puerta

Una ejecución de puerta sale `0` al pasar y distinto de cero al negarse. Un
rechazo es una línea tipada — el id de la puerta y un código de razón — no un
párrafo:

```text
GATE REJECTION — <gate-id> · <reason>
```

El código de razón te dice qué arreglar. La reparación va al código que la
puerta juzga, nunca a la aserción.

## Leer una fila de evidencia

Cada fase completada escribe una fila en el `## Log` del unit doc:

- el comando que corrió y su código de salida,
- lo que imprimió — conteos, el veredicto, la ruta del recibo,
- el commit con el que corresponde la ejecución.

Vuelve a ejecutar el comando de la fila en lugar de fiarte de la prosa. Una
fila que el árbol no puede reproducir es una fila rancia.

## La puerta local

```bash
bun scripts/local-gate.ts
```

corre cada chequeo del mismo inventario que corre CI, en el mismo orden, con
los pasos independientes en un pool de workers acotado. La puerta es local
primero: lo que ejecutas antes de push es byte a byte el comando que corre CI.

## Dónde viven los recibos

| Recibo | Producido por | Consumido por |
|---|---|---|
| Recibo de puerta | `agentic-workflow gate-receipt run` | la fila de evidencia |
| Fila de evidencia | la línea `E` de la fase | el `## Log` del unit doc |
| Recibo de revisión | `agentic-workflow review-receipt verify` | la puerta de merge |

(Vista shell: `bunx -y @gtrabanco/agentic-workflow@latest gate-receipt run`.)
Consulta [Ciclo de puertas y recibos](/reference/gate-lifecycle/) para el
diagrama.
