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
# Pi — el tag sigue la versión de los docs que estás leyendo
pi install npm:@gtrabanco/pi-agentic-workflow@latest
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
# Fuera de un host de agente — resuelve la CLI a la versión que documenta este árbol
bunx -y @gtrabanco/agentic-workflow@latest setup-env --check
```

El tag sigue la versión de los docs que estás leyendo: el árbol estable fija la
versión de la release publicada, un árbol archivado su propio tag, y el árbol
**canary** (`/docs/next/`) fija `@canary`, la línea pre-release donde los
servicios nuevos llegan primero.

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

> **Antes de la primera unidad (opcional):** `/init-workspace` siembra la carta
> del proyecto (objetivo, arquitectura, convenciones) y el portador del unit
> doc. Saltarla está bien — el carril pregunta lo mismo en la primera unidad —
> pero la carta que el flujo lee en cada ejecución es el salto que un comando
> compra. [Elige tu ceremonia](/es/guides/choosing-your-ceremony/) cubre ambos.

## Qué pasa en la primera ejecución

1. Un **pre-spec** aterriza en `docs/pre-spec/`.
2. El carril corta un **unit doc** en `docs/features/` o `docs/fix/`.
3. El **triaje** imprime la lista de pasos que la unidad necesita.
4. La ejecución corre esos pasos, cada uno terminando en una puerta, un commit
   y una fila de evidencia en el unit doc.

Lee la siguiente guía, [Primera feature o fix](/es/guides/first-feature/), para
el recorrido completo.

## Después de instalar

Ya estás instalado y la toolchain responde. Antes de ejecutar una unidad,
merece la pena responder tres preguntas desde las páginas de referencia que
acompañan a esta guía:

- **¿Cuánta ceremonia asumo?** Lee
  [Elige tu ceremonia](/es/guides/choosing-your-ceremony/) — los niveles que trae
  el flujo de trabajo, cómo se calcula el tier y qué cambia cuando se salta
  `/init-workspace`.
- **¿Cómo lo configuro?** Lee [Configuración](/es/reference/config/) — dónde vive
  el archivo de config, sus dos ámbitos, la precedencia entre ellos y la
  referencia sección a sección.
- **¿Es seguro el texto de forge que lee un agente?** Lee
  [Confianza en el texto de forge](/es/reference/forge-text-trust/) — la ruta
  `forge-read` y el conjunto cerrado de decisión del guardián de contenido.

El índice de documentación ([Índice de documentación](/es/reference/doc-index/))
permite a un agente buscar en la documentación del proyecto — en híbrido sobre
embeddings cuando hay un proveedor configurado y el almacén guarda trozos
embebidos, y en palabra clave si no. Los dos paquetes de preset compañeros —
[NaN](/es/reference/presets/nan/) y [QDiv0](/es/reference/presets/qdiv0/) — cambian
los modelos a los que resuelven los perfiles; lee sus páginas antes de elegir.
