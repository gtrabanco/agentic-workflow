---
title: Cortar una release
description: "Cómo el cambio de una unidad se convierte en una versión publicada a través del tren de releases."
---

Una release mueve los paquetes juntos. Cada cambio que publica un paquete
lleva una intención de changeset bajo `.changeset/`; el corte de release lee
ese corpus y mueve las versiones que las intenciones nombran.

## Los pasos

1. **Añade una intención de changeset** — un archivo por cambio nombrando los
   paquetes que mueve y el tipo de bump.
2. **Abre un PR** con la intención. El PR lleva un changeset; las puertas de
   lint y de paridad lo leen.
3. **Mezcla** cuando el recibo de revisión esté vigente.
4. **Corta la release** — el tren lee el corpus `.changeset/`, mueve las
   versiones fijadas y publica.
5. **Comprueba la paridad** — `agentic-workflow version-parity-gate
   --content` se niega ante un árbol donde una versión publicada discrepa del
   tren. La puerta es más moderna que la release estable publicada que sirve
   este árbol de docs: en el tag estable obtienes el rechazo propio de la
   CLI —

   ```text
   EDIT REFUSAL — Unknown service: version-parity-gate — this install is
   @gtrabanco/agentic-workflow@5.0.0; a service added after that version is not
   in it. Check the pin in the `runner-contract` skill's references/RUNNER.md,
   or set AGENTIC_WORKFLOW_RUNNER to a crate that carries the service.
   ```

   — y la reparación es la línea canary donde el servicio llega hoy:
   `bunx -y @gtrabanco/agentic-workflow@canary version-parity-gate --content`.

## Qué comprueban las puertas

| Puerta | Se niega cuando |
|---|---|
| Lint de changesets | una intención de changeset está mal formada |
| Paridad de versiones | falta una fila de paquete o una versión discrepa |
| Vigencia de docs | el README de una superficie cambiada conservó prosa sustituida |

## El tren de releases

```mermaid
flowchart TD
  C[intención de changeset] --> R[corte de release]
  R --> V[puerta de paridad]
  V --> P[publicar]
  P --> N[fila de changelog]
```

Consulta [Tren de releases](/reference/release-train/) para el diagrama
completo y la ley de paridad.
