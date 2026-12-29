# Decision templates

Data, never logic. One `decision-template@1` JSON document per file, validated
strictly by the schema package's `validateDecisionTemplate` (unknown keys are
refused at their own path; the option set is closed; the threshold lives in
`(0, 1]`; the escalation target is mandatory). The file's name is the template
id: `triage-route.json` answers `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") signal explain triage-route`.

## What each file answers

| Field | Meaning |
|---|---|
| `id` | the template id — the file name, a lower-case slug |
| `consumer` | which consumer asks it (one of the schema's published consumer names) |
| `question` | the typed question: `noul` / `choice` / `score`, its text, and — for a `choice` — the closed, ordered option set |
| `criteria` | the option criteria as data: what each option means, in the template's own words |
| `threshold` | the confidence the answer must exceed to be a verdict; at or under it the call degrades to the escalation target |
| `escalation` | where a below-threshold or degraded answer goes (`human-question` is the never-guess default) |
| `cascade` | optional: the confidence cascade's re-ask of constitutive facts (ND4) |

## Wiring a project

A project turns the adapter on in its own config, never in a template file:

```jsonc
// .pi/agentic-workflow.json
{
  "decisions": {
    "provider": { "base_url": "https://…", "model": "…", "auth_env_var": "DECISION_API_KEY" },
    "consumers": { "triage-issue": "shadow" }
  }
}
```

- `auth_env_var` is the **name** of the environment variable that carries the
  credential — never the credential itself.
- `consumers.<name>` is `on` | `off` | `shadow`. Absent means `off`: with no
  `decisions` section, or with every consumer switched off, `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") signal run`
  records `unconfigured`, calls no endpoint and writes one fail-closed audit row
  (byte-identical to a project without the adapter).
- `shadow` records a recommendation the workflow never enforces; enforcement
  waits for the qualified shadow pilot.

## Invoking the producer

```
bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") signal explain <template-id>                     # the closed option set, offline
bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") signal run --template <id> --state <file|->      # typed result + one audit row
bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") signal run --template <id> --state <file|-> --shadow --expected <file>
```

The audit log is one JSONL row per call at
`.agentic-workflow/decisions/audit.jsonl` (timestamp, template id, model and
version, state digest, question, probabilities, chosen option, confidence vs
threshold, degradation cause and fallback applied — never a secret). The
`--expected` file is the shadow pilot's authorized verdict
(`{ "verdict": "<option>" }`): the run prints the compare row with provenance,
never prompts and never enforces.
