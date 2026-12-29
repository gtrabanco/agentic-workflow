---
title: Para quién es esto
description: "Los equipos y escenarios donde agentic-workflow paga su ceremonia — y dónde no."
---

agentic-workflow paga su coste cuando el cambio importa: código que otros
consumen, decisiones que alguien va a auditar, un registro que el futuro
almismo tú va a agradecer.

## Encaja si…

| Tu situación | Lo que obtienes |
|---|---|
| trabajas con agentes de código y quieres pruebas, no promesas | recibos por paso: puerta ejecutada, evidencia registrada, revisión con veredicto |
| el plano, la aceptación y el registro viven dispersos | un documento de unidad que los lleva todos |
| delegas en agentes y necesitas límites deterministas | puertas que se niegan a adivinar y se detienen para preguntar |
| tu repositorio crece y el contexto vale | docs y estados que la próxima sesión lee sin re-derivar git |

## No es para ti si…

| Tu situación | Mejor alternativa |
|---|---|
| quieres validación rápida de una idea | sin flujo — iteración directa en el repositorio |
| tu proceso ya funciona | no lo rompas por ceremonia |
| solo quieres una herramienta de diseño spec-first | un proceso ADR o RFC ligero |
| quieres chequeos de calidad en un prototipo | un linter y un test runner sin flujo |

## Lo que te pide

- Respondes la **única** pregunta abierta que una unidad saca a la superficie,
  cuando la saca.
- Revisas el **plan** cuando el carril pretende detenerse — nunca inventado
  desde tu revisión.
- Aportas el entorno: un host de agente, un repositorio git y la toolchain que
  verificaciones de tipo `bunx -y @gtrabanco/agentic-workflow@latest
  setup-env --check` comprueban.
