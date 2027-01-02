---
title: Primera feature o fix
description: "Ejecuta una feature o un fix de principio a fin a través de un agente host."
---

Una unidad es una carpeta que contiene un `SPEC.md`. Esta guía pasa una
feature o un fix por el carril desde la petición hasta el PR mezclado.

## La forma de una unidad

| Paso | Dónde aterriza | Superficie máquina |
|---|---|---|
| Pre-spec | `docs/pre-spec/<fecha>-<slug>.md` | `agentic-workflow elicitation check` |
| Unit doc | `docs/features/<NN>-<slug>/SPEC.md` | `agentic-workflow unit-doc <slug> validate` |
| Triaje | el bloque `## Triaged steps` del unit doc | `agentic-workflow unit-route --triage <NN>` |
| Evidencia | las líneas `E` del `## Log` del unit doc | `agentic-workflow unit-doc <slug> evidence` |
| Revisión | el recibo de revisión | `agentic-workflow review-receipt verify --pr <N>` |

Cada celda de superficie es el subcomando de la CLI del flujo
(`agentic-workflow <servicio> [ops]`); dentro de pi el agente ejecuta lo mismo
a través del mapeo de tool del propio flujo; fuera de un host resuelve la CLI
desde npm con el tag que documenta este árbol — `bunx -y
@gtrabanco/agentic-workflow@latest <servicio> …` (`@canary` en `/docs/next/`).

## 1. Pedir la unidad

Arranca el carril en tu agente host con la petición:

```
/unit-lane "Añade un presupuesto de reintentos al cliente de sync"
```

Antes de la primera unidad, `/init-workspace` es la consigna opcional que siembra
la carta del proyecto (su objetivo, arquitectura y convenciones) y el portador
del unit doc; un proyecto que la salta sigue funcionando — el carril formula esas
mismas preguntas en la primera unidad ([Elige tu
ceremonia](/es/guides/choosing-your-ceremony/) nombra exactamente lo que el salto
cuesta).

El carril contrasta la petición con el banco de preguntas. Lo que el árbol,
los docs y la petición responden ya queda rellenado; los valores por defecto
baratos aterrizan como suposiciones fechadas; lo que sobrevive es una pregunta
abierta, formulada una vez.

## 2. Leer el plan

El carril se detiene tras planificar para que lo apruebes. El unit doc lleva:

- **Requisitos** (`S1…Sn`) — la petición con sus propias palabras.
- **Criterios de aceptación** (`AC1…ACn`) — qué significa "hecho", congelado
  en el triaje.
- **Tareas** (`P1…Pn`) — el trabajo ordenado por dependencias, cada una con su
  validador.

## 3. Dejar correr la ejecución

Cada fase corre sola: abre con una puerta, hace el trabajo, commit, registra
una fila de evidencia y una línea de progreso. Una puerta que falla detiene la
fase en lugar de enviar un log con aspecto verde.

## 4. Cerrar la unidad

Cuando la última fase aterriza, el carril corre el paquete de revisión: pasadas
independientes sobre el diff devuelven hallazgos, y cada hallazgo se clasifica
como fix-now, replan-in-unit, decision-required o ignore. La puerta de merge
lee el recibo que una revisión vigente produce.

## El flujo del carril de un vistazo

```mermaid
flowchart TD
  A[idea o issue] --> B[pre-spec]
  B --> C[unit doc SPEC]
  C --> D[triaje]
  D --> E[pasos triados]
  E --> F[ejecutar fases]
  F --> G[filas de evidencia]
  G --> H[paquete de revisión]
  H --> I[puerta de merge]
```
