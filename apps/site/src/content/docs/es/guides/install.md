---
title: Instalar y primera ejecución
description: "Instala el flujo de trabajo en un agente host, verifica la toolchain y ejecuta tu primera unidad."
---

Esta guía recorre el primer recorrido: mete el flujo de trabajo en un agente
host, verifica la toolchain de la que depende y ejecuta una unidad de
principio a fin.

## 1. Instalar el flujo de trabajo

Elige la línea que coincide con tu host:

```bash
# Pi
pi install npm:@gtrabanco/pi-agentic-workflow
```

```bash
# Cualquier host con skills-CLI (Claude Code, Cursor, Copilot, OpenCode, …)
npx skills add gtrabanco/agentic-workflow
```

```bash
# Solo la plantilla de andamiaje, en un proyecto productor
npx degit gtrabanco/agentic-workflow/template mi-proyecto
```

La instalación registra las skills y los comandos de flujo de trabajo que tu
host expone. Nada se escribe fuera del directorio de skills de tu host.

## 2. Verificar la toolchain

Desde dónde ejecutes el chequeo decide el comando:

```bash
# Dentro de pi — el agente resuelve el runner del flujo por ti
agentic-workflow setup-env --check
```

```bash
# Fuera de un host de agente — resuelve la CLI desde npm con un dist-tag
bunx -y @gtrabanco/agentic-workflow@latest setup-env --check
```

El tag sigue la versión de los docs que estás leyendo: este árbol **estable**
sirve la release publicada, así que los ejemplos fijan `@latest`. En el árbol
**canary** (`/docs/next/`) los mismos comandos fijan `@canary`, la línea
pre-release donde los servicios nuevos llegan primero.

El chequeo informa qué herramientas preferidas están presentes (bun antes que
node, `rg` antes que `grep`) y si el runner determinista resuelve. Una
herramienta ausente que el chequeo nombra es un fallback documentado, nunca un
juego de adivinanzas.

> Dentro de una sesión de pi, `runner <subcommand>` es el mapeo de tool propio
> del flujo (`agentic_workflow_run`) y no un comando de shell — el dueño del
> mapeo es el `RUNNER.md` de la skill `runner-contract` (§runner-mapping@1).

## 3. Empezar tu primera unidad

En tu agente host:

```
/unit-lane
```

Apúntala a un issue o a una idea de una línea. El carril contrasta la petición
con su banco de preguntas, rellena lo que el repositorio ya responde y te
formula la única pregunta que no puede responder desde el árbol.

## Qué pasa en la primera ejecución

1. Un **pre-spec** aterriza en `docs/pre-spec/`.
2. El carril corta un **unit doc** en `docs/features/` o `docs/fix/`.
3. El **triaje** imprime la lista de pasos que la unidad necesita.
4. La ejecución corre esos pasos, cada uno terminando en una puerta, un commit
   y una fila de evidencia en el unit doc.

Lee la siguiente guía, [Primera feature o fix](/guides/first-feature/), para
el recorrido completo.
