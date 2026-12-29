---
title: Introducción
description: "Qué es agentic-workflow: un flujo de trabajo dirigido por documentos para features e issues de agentes de código."
---

agentic-workflow es un conjunto de skills para agentes junto con las puertas
(gates) deterministas y generadores que ellas invocan. Convierte una petición
de feature o un issue en un **documento de unidad**, lo hace recorrer una
lista de pasos triados y conserva los recibos que prueban que cada paso
ocurrió — una puerta que pasó, una revisión que aprobó, un commit que aterrizó.

## Qué entrega

- **Las skills** — un `SKILL.md` por cada paso del flujo: triaje, diseño,
  planificación, ejecución, revisión, preguntas, documentación, release.
- **El runner** — una CLI compilada (`agentic-workflow`) que carga cada sensor
  y puerta determinista que las skills invocan: resolución de rutas, el
  servicio de unit-docs, la puerta local, verificación de recibos.
- **La plantilla** — un andamiaje de documentación exportable que un proyecto
  destino copia para que las skills tengan sustrato sobre el que operar.

## Cómo se mueve una unidad

Una unidad es una carpeta, `docs/features/<NN>-<slug>/` o
`docs/fix/<issue>-<slug>/`, que contiene un `SPEC.md`. Ese documento es el
plan, los criterios de aceptación, la evidencia y el registro: no hay archivos
PLAN, TASKS o ACCEPTANCE separados.

1. **Pre-spec** — la petición se contrasta con un banco fijo de preguntas; lo
   que el árbol, los docs y la petición ya responden se rellena, los valores
   por defecto baratos aterrizan como suposiciones fechadas, y lo que sobrevive
   es una pregunta abierta.
2. **Unit doc** — el SPEC se corta con requisitos numerados `S#` y criterios
   de aceptación `AC#`.
3. **Triaje** — una ruta determinista lee los hechos del propio documento e
   imprime la lista de pasos que la unidad necesita.
4. **Ejecución** — los pasos triados se ejecutan; cada fase termina en una
   puerta, un commit, una fila de evidencia y una línea de progreso.
5. **Revisión** — una pasada independiente clasifica hallazgos y devuelve una
   decisión; la puerta de merge lee el recibo.

## Dónde es honesto

Este es un flujo de trabajo para cambios que quieres demostrar. Si tu proyecto
es un script desechable, o ya tienes un proceso en el que confías, la
ceremonia cuesta más de lo que devuelve. [Para quién es esto](/start/who-is-this-for/)
nombra las alternativas que encajan mejor.
