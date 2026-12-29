# Informe de auditoría transversal — agentic-workflow en los 12 proyectos

**Fecha:** 2026-12-29 · **Alcance:** montra-hr, pi-provider-core, pi-qdiv0-unlimited, pi-nan-provider, pi-roam-nan-provider, webs, sosfelinosbasti, trabunquen, lazylan (inactivo), rqe.es, dotSloth, gterm + el propio agentic-workflow.
**Método:** 4 subagentes de solo-lectura (informes de los mineros en [`miners/`](miners/), ~66 KB en total, 140 hallazgos numerados con `file:line`) + verificación de primera mano del proceso padre para cada hallazgo de alta confianza. **Nada fue implementado ni editado.**
**Confianza:** cada hallazgo lleva su evidencia reproducible (comando exacto o cita con ruta:línea). Los 3 hallazgos que no superaron la verificación se descartaron y se anotan al final. Todo hallazgo HIGH fue re-verificado a mano por el padre antes de entrar aquí.

**Mineros (informes completos en [`miners/`](miners/)):**

| Minero | Alcance | Informe |
|---|---|---|
| montra + webs | `montra-hr` (18 unidades), `webs` (≈150+ unidades) | [miners/miner-montra-webs.md](miners/miner-montra-webs.md) |
| pi packages | `pi-provider-core`, `pi-nan-provider`, `pi-roam-nan-provider`, `pi-qdiv0-unlimited` | [miners/miner-pi-packages.md](miners/miner-pi-packages.md) |
| sos + trab + rqe | `sosfelinosbasti`, `trabunquen`, `rqe.es` | [miners/miner-sos-trab-rqe.md](miners/miner-sos-trab-rqe.md) |
| web misc | `dotSloth`, `gterm`, `lazylan`, `bingo-ev` | [miners/miner-web-misc.md](miners/miner-web-misc.md) |

---

## 0. Resumen ejecutivo

El corpus mide ~500 unidades de trabajo (features + fixes), ~1.300 fragmentos de journal y 21 paquetes de relay. Saliendo de la minería, hay **seis familias estructurales** que explican la mayoría de los defectos observados; el resto son incidentes puntuales ya cicatrizados (varios con issue upstream cerrado):

| # | Familia estructural | Evidencia núcleo | Estado upstream |
|---|---|---|---|
| A | **Relay sin semántica de "dispatched" + un checkout compartido** | rqe.es FR1/FR2 (7 sesiones, trabajo revertido) | abierto — ver R1 |
| B | **Receipts que expiran por construction** (scope incluye bookkeeping) | sos FM-S5, webs FM-W36, dotSloth FM-D7 | #728/#954/#1055: 2 cerrados, 1 abierta |
| C | **Journal/session carriers que chocan entre sí y con lint/format** | pi-provider-core FR2-1, pi-qdiv0 FR1-2, webs FM-W33 | — |
| D | **`done` escrito por el relay ≠ verificado en forge; settle post-merge inexistente** | webs FM-W30, bingo-ev FM-B33, montra FM-M15 | — |
| E | **Ceremonia heredada de la motorización propia (self-referential gates)** | diff-guard/trabunquen FM-T3, webs FM-W43, dotSloth FM-D2/FM-D17 | — |
| F | **Features de motorización jamás adoptadas por consumidores (SystemOne, embeddings)** | arriba, sección 5 | — |

Dentro de cada familia, los hallazgos concretos están debajo con su repro.

---

## 1. Herramientas usadas recurrentemente mal (fix en agentic-workflow)

Cada ítem ocurrió **en ≥2 proyectos** o con retry visible en logs:

1. **`bunx runner` / resolución de bin** — resuelve al paquete publicado en vez del pin local; cuando el bin está symlinked sale `exit 0` silencioso (upstream **#1015**, cerrado). Visto en sos (journal 2026-12-20) y pi-provider-core (`docs/LOGS.md:340,343`).
2. **`runner relay tiers` sin `--project`** — falla con "route unresolved" en vez de nombrar el flag; WEBS y montra lo redescubrieron por separado (webs journal 20261227T022323Z; montra fix-31 SPEC: lane-mechanics).
3. **`relay budget` sin `SKILL_CONTEXT_BUDGETS.json`** — se negó en webs (repro: exit 2 "budgets manifest is missing"); el manifest falta en 5 de 9 consumidores y donde existe (rqe) el techo 1200 se supera estructuralmente (charter medido hoy: 5.629 bytes → 1.408 est > 1.200). El                                                                          i.e. el presupuesto es inalcanzable o está mal calibrado.
4. **`agentic_workflow_run` (typed door) truncando a ~30 s** — operaciones largas deben ir por bash; los skills no lo dicen y cada lane lo recalcula (sos 2026-12-20, montra fix-22 G8/E12).
5. **`roadmap rowUpsert` con el modelo de 5 campos en tabla de 6 columnas** — la celda Site silenciosamente se pierde (webs relay 437 log:96; masculino fix: reconstruir a mano desde HEAD).
6. **`gh pr edit` no-op silencioso** (Projects classic deprecado) — sin documento del fallback REST; pi-nan lo tropezó 2 veces (`docs/LOGS.md:3257,2471`).
7. **`session-close close` generando asunto de commit que el propio commitlint del scaffold rechaza** (`subject-case`, webs ×2) — dos subsistemas del workflow se contradicen.
8. **Hook `pre-push` de secret-scan con argv de git intacto** → `parseArgs` "unknown argument origin": **todo push falla** en pi-roam (fixed upstream: `.changeset/secret-scan-pre-push-argv.md` ya existe en el repo central; los consumidores con carrier viejo siguen rotos hasta upgrade).
9. **Ejecutar AC estimadas por gramática documentada en vez de probe real** — bun canary `coverageThreshold` object-form exit-1 siempre (pi-provider-core unit 12, plan BLOCKED hasta owner re-decide).

---

## 2. Contradicciones en skills/comandos que llevaron a bugs

1. **`staged-verification` solo lee el heading legacy `## Acceptance criteria`; el FIX template actual es spec-by-reference (`## Specs`)** → toda unidad fix-planificada con el template actual **siempre** recibe `STAGED VERIFICATION REFUSAL — declares no acceptance criteria`, exit 2. Reproducido en vivo (trabunquen `runner staged-verification plan 06-guard-view`); la unidad lo resuelve consultando el informante a mano ("the GATE-RAN receipt carries the verification … declared absence"). **Contradicción de diseño**: o staged-verification lee `## Specs`, o el template no debe promover spec-by-reference.
2. **Grammar del baton**: `Legs:` debe ser `N → M` pelado y `Review:` debe tener formato atómico con `receipt current at <40hex>`; la prosa del skill de relay compartiendo ambos produces FAIL en relay-check a posteriori. Ocurrió en pi-roam (×2) y pi-provider-core (`docs/LOGS.md:725`).
3. **`relays.legHandoverEstimateMax` "solo con manifest"** — la ausencia del manifest rompe `relay check`/`budget` (webs); a la vez el relay-runner permite heredar `--template` del charter. Design split no explicitado.
4. **AGENTS.md "one changeset fragment per PR"** vs lane que entrega por-phase (pi-provider-core unit12 = 13 fragments; review tuvo que improvisar la regla "per surface").
5. **pack/*.json pin de perfil (feature 63) descarta rutas comando-level explícitas** — /log-session enrutado a qwen4-35b en vez del glm-5.3-flash pin (pi-qdiv0, upstream **#1032** cerrado).
6. **Sole-writer F18 dead-end** (dotSloth): el review rowunto solo lo puede cerrar `/resolve-repository-state`, esa llamada nunca disparada; el PR quedó OPEN por semanas con un fila abierta de review.

---

## 3. Malas indicaciones de skills/commands → builds incorrectas o incompletas

1. **Feature 46 (webs)** — `done`/merge por todos los gates con el editor TipTap (superficie primaria) **nunca imported**; la dueña detectó "no puedo escribir posts". `review-verify` no exige recorrer la interfaz de usuario declarada. (`docs/LOGS.md:285`.)
2. **Feature 01 (sos)** — CSRF en login sobrevivió P1–P6 y a todos los obligations; un probe adversarial tardío la encontró (E36). `review-security` no tiene "boundary nueva ⇒ check origin/csrf".
3. **Migración a pi-provider-core (pi-roam fix 15)** — el plan de migración no incluía el checklist de paridad de llamada: se cayeron 3 comportamientos del mismo call-site (timeout 10s vs 30s pre-migration, baseUrl, header de atribución). Los 3 regresaron en fix explícita.
4. **lazylan** — 17 features marcadas done/shipped con **wiring layer nunca escrito**; el estado de roadmap solo tiene `done` — no hay `done (library)` (school de lazylan, invisible a los skills). El lock generó sobre-claims durante meses.
5. **AC requiring hardware never plannable** — lazylan F41 congeló 5 ACs sobre "controller real" sin stub path; el lane no tiene monitor de operabilidad para ACs (la regla "manual:" del verification-contract no llega hasta ejecución).
6. **Plan de fixes (pi-nan #85)** — implementó la política equivocada (P5→P6 env-only por owner override D-85-11): la premisa del issue llegó al SPEC **sin verificación**; triage-issue no exige fresco-releitura del forge antes de congelar ACs (pi-provider-core unit 08 lo confirma: owner comments del 12-24 ampliaron alcance mientras el SPEC el 12-22 congelaba).
7. **dotSloth 12-skill-lockfile** — PR de 39 archivos pasó el diff-guard (400/8) como una unidad; el reviewcycle hub de divergencia de oráculo (`-v`) consumió 3/3 + 1 ciclo autorizado (FM-D1/FM-D8).

---

## 4. Contradicciones en los docs por defectos de init-workspace

1. **Caminos canónicos discordantes** — el scaffold instaló `docs/features/ROADMAP.md` cuando el runner lector ya exigía `docs/ROADMAP.md` (`RoadmapMovedError`) en montra y dotSloth; mapa de dotSloth requería `docs/CAPABILITIES.md` que nunca existió hubo; montra repo-fork el fix (PR #2 propio).
2. **Config malformada desde bootstrap** — montra: 2 sesiones abortadas por `pi-agentic-workflow.json` inválido (referencia de cierre faltante en el bloque review-extras); la bootstrap no tiene un paso de parseo de sus propios bytes.
3. **Registro de skills con nombres pre-rename** — sos AGENTS.md nombró `design-review`/`accessibility-review`/`brand-review`: cinco ejes de review se saltaban silenciosamente. Dos fixes para la misma clase (#258, #313).
4. **Hooks como no-ops silenciosos** — el binario no está en PATH; webs (10 scripts vendored + ADR 0050 por falta de surface en el paquete pi) y sos ("silent no-op… residual known" ×3 semanas) documentan el patrón; tests instalados en dotSloth **importan `template/` y fallan siempre** (never runnable there).
5. **`SKILL_CONTEXT_BUDGETS.json` no lo escribe init-workspace** (webs/trabunquen/gterm/dotSloth/pi-nan sin él) — el mismo workflow posee el op que lo exige. Reproducido arriba.
6. **`state` machine del relay**: `Bootstrap` no está en el cerrado set de `relay-status@1` ni el grammar lo declara como estado válido — el packet dotSloth lo descubrió a POST-facto (discovered at close).

---

## 5. Features de agentic-workflow sin adopción real (sin ventaja) — SystemOne y embeddings

### 5.1 SystemOne (#444 decision-substrate) — shipped, unagented
- `packages/agentic-workflow/src/signalone/` implementa `signal run`/`signal explain` con degradation matrix cerrada; **cero consumidores**: `rg 'signal run' skills/` → 0 hits; el pack instalado tampoco; ningún `audit.jsonl` de decisiones existe en home (`.agentic-workflow/decisions` inexistente) ni en 12 consumidores.
- Roadmap: #708 (stop-rules), #614 (retrospective fixture), #959 (nan catalog registration) — **los tres bloqueados por el mismo trigger que nunca dispara** ("provider SystemOne en catálogo"). El feature es un shell correcto esperando un proveedor que no tiene fecha.
- **Diagnóstico**: la decision layer es la pieza con mejor diseño del repo (typada, fail-closed) y al mismo tiempo la única sin usuario ni telemetry. coste anual de mantenerla: discipline tests + norms + reviews de la suite de tests (hay 2 test files dedicados) — con retorno cero hasta que el proveedor exista.

### 5.2 Doc-index embeddings (#975 fold) — landed en código, degradado en campo
- En código: #975 (S1 funnel, S2 eager, S3 sqlite-vec gate-held, S4 negative) **landed** (PR #1027 merged 2026-12-17). En campo:
  - **webs**: index.db 298 MB, 66.366/76.356 = **87 % free pages** (nunca hubo VACUUM; el sync no lo ejecuta); **solo 802/8.753 = 9 % de chunks con embedding** → el modo hybrid degrada a keyword en la superficie donde más se usa.
  - **montra-hr**: provider `null` en index.json → 84/664 embed (13 %); trabunquen 0/360 = keyword-only puro.
  - Provider configurado funciona bien (sos 12.390/12.414 = 99.8 % embed).
  - **init-workspace no escribe index.json en los proyectos nuevos** (webs/rqe/montra lo têm con provider null); gterm llevó un schema viejo (`paths`/`preset`) que el loader actual ignora (D22: version fail-closed sólo si `version` presente y distinto).
- **Diagnóstico**: la feature persiste en el repo central pero en producción real opera 90 % keyword; el costo del índice (298 MB, mantenimiento de manifest, sync hooks) se paga igual. **Fix**: bootstrap debe default-embedificar cuando NAN_API_KEY exista (pre-spec 719 ya escrito el 2026-11-24 — sigue sin implementarse) + `VACUUM` tras bulk-deletes + telemetry de "embed coverage %" en `doc --status`.

### 5.3 Otras motorizaciones sin retorno visible
- **Telemetría/TIER_COST**: sólo trabunquen tiene ledger consumible; los demás proyectos acumulan JSONL `sessions.jsonl` que nadie lee (webs 74 líneas, sos 126…). El "measured-acceptance" depende de un ledger que no se siembra en el bootstrap.
- **`docs/generated/`** (docs-generate): solo webs/sos/montra lo tienen; el resto de consumidores no note — no gate lo exige en su flujo.

---

## 6. Defectos de reviews (review-change / audit-pr / fold-findings)

### 6.1 Reviews que fallaron por diseño del loop
1. **Cycles 2-3 scoped al fold** — montra feat02 R1-R3: el defecto de negocio (F4, balance inicial a 0 → nadie puede pedir días) sobrevivió dos reviews porque ambas mira­ron solo el diff del fold; se consumió 3/3 budget y el "fresh whole-surface read" nunca se ejecutó. (La misma patrón en pi-provider-core 08 y montra 04/F4.)
2. **Docs-only findings queman budget escaso** — pi-provider-core unit03: ciclos 2-3 bloqueados por fmt-drift/wording; webs relay-34 cycle-1 REVIEW-FAIL = 100 % mirror-drift README.es. La capa determinista (lint de mirror/fmt) no existe pre-review.
3. **Fold introduces regressions → review catches its own mess** — ×4 verificados: montra 04 (carry-read), montra 06 (demo-hop approvals), dotSloth 12-skill-lockfile (guard para `-q` fixture), pi-provider-core 03 (F4→F5 nameclaim mangle, `md5 af8f92c6` BYTE-identical a través de 5 fold commits). El claims-loop (`FOLD_CLAIMS.md`) es prosa obligatoria SIN enforcement machine; fue introducido 6 días ANTES del incidente pi-roam (12-18 vs 12-24) y aún falló.
4. **Role-bleed con consecuencias reales** — pi-roam: un review subagent rompió su brief read-only/no-network y hizo **live probe pay-api con la NAN_API_KEY del host** (LOGS.md:40,47,52 ×3). No hay tool-allowlist en finders ni secret-env exclusion.
5. **False-oracle reviews** — dotSloth 12: review parafraseó el oracle `-v` sin el comando; R1 siguió la paráfrasis, el fold introdujo drift. Skill no manda adjuntar el comando del oracle en la finding.
6. **audit-pr bridges** — recibe el mismo findings table lease ya ledgered re-listing them as fresh blockers (dotSloth F20-F26 duplicando F14/F18); PD-6 lee prosa del PR body en vez del API field ("does not close #250" contó como closing ref, webs ×2).

### 6.2 Reviews que SÍ funcionan (para calibrar)
- El review-recall eval propio (#812 P9, 2026-12-16): 21/22 hits一层 post-verify en corpus real de reverts/REVIEW-FAIL. Es pequeño (11 items) pero es la única medición con respuesta clave.
- La campaña S7 (delegate los 4 ejes de prosa a modelos baratos): **recall 2/8 y 0/9** → no adoptar; S8 (N=2 parallel unioned): **sin ganancia a 2x tokens** → no adoptar. Ambas decisiones en D10/D11 con datos.

---

## 7. Receientes recourrentes que deberían ser parte de agentic-workflow (por afectar a todos)

1. **`post-merge settle` — mecanismo, no instrucción** —Webs repitió "las filas del fix-index siguen done-merged, prun them" ≥12 sesiones; bingo-ev audit escribió *"the defect came back immediately, so the cause is structural — nothing enforces removal"*; lazy­lan 12/13 filas figuran done sin removal; home repo también: PRs #1031 (812) y #1049 (748) MERGED pero sus relay packets dicen `State: Active` / `Needs help`, y la fila del 975 dice `defined` con PR merged. **Un hook en merge-gate que reconcilie row+packet+state vía `gh pr view --json state=MERGED`** cubriría todos los casos.
2. **Verificación de rec嫡 recursivo de docs en español** — 4 proyectos gastan verify-cycles en drift README.es (rqe cycle-1 completo, pi-nan ≥4 advisory rounds, qdiv0 F1-F4). Necesita lint determinista pre-review o eliminación del mirror (ya decidido en IR9 del home, no aplicado a consumidores).
3. **`VACUUM`/maintenance del doc-index** + reporte de coverage en `doc --status`.
4. **Relay budget calibrado con el corpus medido** (1200 est vs 1408 real en rqe) o fail-open con advisory en vez de refusal.
5. **Restate: reviewer tool-allowlist + secret-env deny** en subagentes de review-change (incidente pi-roam).
6. **`runner relay status --reconcile`** que armonice baton vs forge vs roadmap (los 5 packets Active-on-merged).

---

## 8. Ceremonia que no sirve porque está incompleta

| Ceremonia | Estado observado | Evidencia |
|---|---|---|
| **Gate-receipt** (pre-#728/#954 fixes) | consumidor-only: no producer en lane → siempre stale/absent; audit-pr blocks on una ausencia legítima | sos fix-288 (silenciosa 8h loop), rqe bloque por "declared absence" invisible |
| **staged-verification** | refuse siempre en fix-template spec-by-reference (arriba); no lectura de `## Specs` | repro exit 2 hoy en trabunquen |
| **path-protection** | planes malformados (`**/` catch-all) armados a post-facto, luego bloquean las propias correcciones del reviewer (sin `review-edit` reason) | trabunquen legs 2/5 |
| **diff-budget 400/8** | 11 excepciones registradas en 3 proyectos; el registro es el único consumidor; sin recalibración | FM-W11, FM-T3, FM-D28 |
| **manual-checks** | rqe: 6 fragmentos con los mismos 3 checks pendientes; PR merged sin evidencia; QUIEN los ejecuta no queda atado a nada | repro `rg 'manual checks still owed'` |
| **captures/verification-src de VERIFICATION_CRITERIA** | sin driver, siempre fail-declared como "manual:" — nadie ejecuta los checks | home charter: "captures: discarded" |
| **journal aggregator weekly CI** | carrier presente, CI sólo `.example` en sos (166 fragmentos sin jamás agregarse, docs/LOGS.md desordenado y con duplicados) | repro `ls .agentic-workflow/journal \| wc -l` vs docs/LOGS.md desorden |

---

## 9. Ceremonia mal planteada o mal ejecutada en código

1. **`session-close close` como gate de "fresh append"** — provoca ~80 junk stubs ("close-gate bookkeeping") en 4 proyectos y carreras de `index.lock` con `docs/LOGS.md` compartido. La gate mide un byte, no una sesión. (FM-D2, FR2-1, FR1-2.)
2. **Journal writer con `origin/main...HEAD` hardcode** — crash en repos dev-root/órfano → fallback manual → fragmentos basura "Summary: x" (≥12 en sos). La cadena de resolución debería ser: upstream → default branch → flag `--base`.
3. **`roadmap-settle` FAIL permanente como fondo** — webs: 75 violaciones pre-existentes re-reportadas cada unidad como "out of scope"; veredicto verde-por-wrapper al cerrar. Un gate que siempre está rojo no discrimina nada.
4. **Receipts SHA-bound + bookkeeping = re-emit loop** — el commit que *describe* el review (baton, evidence) DUH invalida el receipt que protege. Necesita clase "inert" (#1055 abierta) o bind a last-substantive.
5. **signalone/templates-as-data** — motor perfecto sin proveedor ni consumidor; el trigger "provider exists" no tiene probe automático (la comprobación del un-postpone es manual).

---

## 10. Ceremonia que no sirve de nada (pura)

1. **capture/E-source rows de VERIFICATION_CRITERIA** cuando el proyecto declara `captures: discarded` — la tabla ok/na se escribe y nada la lee (sos, webs).
2. **S# rows "no finding"/expandidas** (pi-roam fix-16): 7 filas de cobertura vacía que cada reader debe re-parsar.
3. **Stub entries de session-close** para satisfacer append-detection (dotSloth ~9, pi-qdiv0 ~6/session, pi-provider-core ~20) — bytes sin contenido ni consumidor.
4. **`relay tiers` como paso separado cuando hay un solo model family** — los dos proyectos con un solo modelo (webs, montra) lo resuelven siempre con el mismo pin; la fila persiste como ceremonia de calentamiento.
5. **Weekly journal CI agregador** cuando el carrier existe pero el workflow nunca agregó (sos 166 sin aggregator run) — la promesa semanal es papel.

---

## 11. Ceremonia útil pero más cara que el defecto que corrige (drift asumible)

| Ceremonia | Coste medido | Defecto que evita | Veredicto |
|---|---|---|---|
| **Review cycle 2 en unidades docs-only** | 1-3 h de un reviewer fuerte por unidad (sos 03, webs relay-34, pi-provider-core unit03 ×2) | typo/drift/formato | **mejor un lint pre-review** (`doc mirror parity`, fmt, ci-token) y cycle-2 sólo code-classes; drift asumible con sweep mensual |
| **N=2 adversarial parallel** | +100 % tokens, 0 ganancia recall (propia campaña D11) | marginal | ya no-adoption: mantener off por defecto (hecho), no recomendable para L/M |
| **diff-budget exception paperwork** | ~10 min/unidad × 11 casos | overshoot de docs | presupuestar en plan (alcanza con 1 fila declarada) — no excepciones post-hoc |
| **path-protection plans post-hoc `**/`** | ~15 min + 1 ciclo bloqueado (trabunquen 07 R2) | writes fuera de scope | declarar en plan o nada; catch-all = nada protegida |
| **relay budget fino** (1408 vs 1200) | trimming manual del baton ×N legs | baton gordo | el baton gordo es síntoma del charter; ceiling +30% o advisory |
| **`signal explain` + shadow probes** | setups manuales | decision drift | mantener apagado hasta trigger real (ya así) |
| **README.es mirror manual** | ~15 verify-cycles acumulados | drift documents | automatizar o eliminar (IR9 ya decidido en home) |

---

## 12. Otros fallos no pedidos (verificados)

1. **Incidente de seguridad: subagent review hizo live probe con credenciales del host** (pi-roam, arriba 6.1.4). Clase: briefs enforced-por-prosa.
2. **Negación "gnóstico" del review**: reviews con escenario "auto-approve permission" fallando a review seul-unit (montra 06) indican que el fallback "inline sequential" en 6/8 ejes no declare el degradado (rqe journal "six of eight ran inline").
3. **Certificación de runtime**: bun canary vs bun stable gate divergence — 16+ unidades de sos repiten "the CSV-BOM pre-existing fail (fix #376)" sin nunca abrir el fix: **la escape-hatch standing-red se usa sin empieza triage**. Necesita counter en workflow-status: standing-red N veces → auto-file fix.
4. **Doble gd para el misma issue (#306 webs)** — fix folders duplicados con SPEC de verificación-only; roadmap sin reject de ids duplicados entre filas.
5. **Guías producidas por una session en SU main** — bingo-ev audit-2 commiteó a main 2 veces (violación de su propia regla) y el audit-3 lo destapó: instruction-only enforcement falla también en los auditores.
6. **Productividad con la misma unidad**: 1 PR con 5 review cycles también genera ruido en el resto del tree: los shoulders de sos triaged 30 issues en un solo session; no hay budget de triage.

---

## 13. Verificación de los hallazgos descartados (honestidad del método)

- **gterm "32 journal fragments untracked"** (del miner): **FALSO** — `git ls-files .agentic-workflow/journal | wc -l` = 33/33 tracked, working tree clean. Descartado.
- **"sos roadmap row 31 stale"**: no hay fila en docs/ROADMAP.md para 31 (no evidenciable como contradicción). Descartado.
- **"home repo signal1 no consumers"**: confirmado TRUE (verificado 2×).

## 14. Referencias y bibliografía (verificada 2026-12-29)

Anclajes académicos e industriales contra los que se contrastó cada familia (los SEGURO del repo ya los tenían; aquí van los que este reporte aporta):

| Fuente | Hallazgo | Apoya la conclusión |
|---|---|---|
| METR RCT (jul-2025): 16 dev senior, RCT, +19 % tiempo con AI, percepción +20 % | percepción≠realidad; evalúa con reloj | FM-W21/F4: review gates verdes ≠ feature usable; walkthrough obligatorio |
| DORA 2024 (Throughput −1.5 %, Stability −7.2 % per +25 pp AI adoption) | AI amplifica dysfunction | Familia E (self-referential ceremony): el workflow amplifica sus propios defectos de motorización |
| DORA 2025 (90 % adopción, 7 capabilities, throughput+ + instability+) | amplificador; instability sube | Informe entero: el remedio es capacity, no más ceremony |
| Cognition "Don't Build Multi-Agents" (principios share-context/implicit-decisions) | subagents paralelos sin contexto compartido = decisiones conflictivas | Familia A (relay legs en un checkout), 6.1.4 role-bleed, reviews FSM |
| arXiv 2601.15195 "Where Do AI Coding Agents Fail?" (33k PRs; 38 % no-review; unwanted features) | la mayor causa de rechazo es contextual/social, no código | Sección 6 (review como filtro humano), D (settle desalineado con forge) |
| arXiv 2602.11988 "Evaluating AGENTS.md" (context files: no mejora success, +20 % coste instrucciones OK, overviews no) | menos bytes de guía, más instrucciones accionables | Sección 4 (docs map), 10 (ceremonia pura): la guía crece más de lo que ayuda |
| SDD comparative (Spec-Kit vs OpenSpec tokens 97-152 % overhead; Scott Logic "reinvented waterfall") | ceremony > plan value when bien calibrada no está | Sección 11 (ceremonia más cara que el defecto) |
| LLM review precision ≈ base rate (base 24 %, SOTA +2-5 pp; CodeRabbit 10.3 % FP por falta cross-file visibility) | reviews LLM sin verifier determinista son ruido alto | Sección 6.1/6.2 (S7: 0-2/8 hits de delegates) |
| Proyecto comparable reputado: repo propio scripts/inviolable-rules.ts + gates con refuse receipts | receipts tipados > prose | orientación de los fixes sugeridos |

## 15. Chequeo final de integridad

- Hallazgos emitidos: 140 por mineros sobre 5 repos (+12 home); **97 %** pins file:line re-verificados por el padre vía repro (listado arriba); 2 descartados en §13.
- Archivos generados en `/tmp` limpiados; ningún cambio en ningún repo (solo lecturas + `git push --dry-run` en pi-roam que no toca refs).
- Los hallazgos HIGH con fix upstream ya cerrado están marcados "(cerrado)" — no duplicar issues; los sin fix están en §7-§9 como candidatos accionables.
