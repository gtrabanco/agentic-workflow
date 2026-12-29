---
title: Recuperar un carril atascado
description: "Qué hacer cuando un carril se detiene, una puerta se niega o una revisión sigue bloqueando."
---

Un carril se detiene a propósito cuando te necesita, y se detiene por accidente
cuando algo se rompió. Esta guía distingue los dos casos y arregla el segundo.

## Primero: ¿es una parada o un atasco?

- **Una parada** — el carril formula una pregunta, o la revisión devolvió un
  hallazgo decision-required. Respóndela y continúa; nada está roto.
- **Un atasco** — la misma puerta se niega en ejecuciones sucesivas sin
  evidencia nueva, o el carril revisita el mismo issue. Ese es el caso
  señal-a-superficie: el carril registra el bloqueo y pide ayuda humana en
  lugar de dar vueltas.

## Si una puerta se niega

1. Lee el rechazo tipado — el id de la puerta y el código de razón nombran el
   arreglo.
2. Repara el código que la puerta juzga; nunca debilites la aserción.
3. Vuelve a ejecutar el comando exacto de la fila de evidencia.

## Si una revisión sigue bloqueando

Una revisión devuelve uno de: fix-now, replan-in-unit, decision-required,
ignore. Un hallazgo `decision-required` es una pregunta para ti — respóndela
en el unit doc y el carril replanifica esa fase. Un hallazgo `fix-now` se
pliega en la unidad y la puerta vuelve a correr.

## Si el carril no puede continuar

Registra el bloqueo en el `## Log` del unit doc, nombra lo que se intentó y la
única decisión o acción que necesitas, y detente. No le pases un bloqueo que
depende de un humano a otro contexto esperando que desaparezca.

## Dónde mirar

| Señal | Dónde vive |
|---|---|
| Pregunta abierta | `decisions.md` (bloque `open-questions@1`) |
| Hallazgos de revisión | la tabla `## Findings` del unit doc |
| Rechazo de puerta | el código de salida y la razón de la fila de evidencia |
