# Decisions — local-site-header-install-fixes

Append-only `open-questions@1` rows; D-rows for decisions taken.

```text
decision-scope@1
scope | token | what it orders
unit-only | D-row under project scope | the decision binds only this unit's surfaces
cross-unit | D-row citing its owner doc | the decision lands in exactly ONE permanent owner doc and this row cites it
```

| id | date | type | source | authority | where-answer-found | chosen | rejected | scope |
|---|---|---|---|---|---|---|---|---|
| D1 | 2027-01-02 | routing | chat | owner | owner's own L1 (three defects, inline) | local-minimal inline, aw-apply contract; one-shot disqualified by the standard tier, unit-lane not opened (no design decision pending — the dropdown mechanism is implementation detail under O2's validator) | one-shot, a full unit-lane with relay legs | unit-only |
| D2 | 2027-01-02 | mechanism | repository | repo evidence (PE-004) | the native popup is OS chrome and cannot carry the site's look; Starlight ships no panel primitive | a progressive-enhancement dropdown: the existing `<select>` stays the no-JS fallback and the island adds a site-styled `role=listbox` panel driven by the same options; keyboard (arrow/Enter/Escape) and outside-click close return focus to the trigger | a JS combobox library, a shadow-DOM port of Starlight's Select, keeping the native popup | unit-only |
| D3 | 2027-01-02 | scope | repository | repo evidence (PE-005/PE-006) | the versioner owns per-tree pinning; `rehype-launcher-pin`'s token set stays closed (four tokens, verified) | the wizard renders the Pi install spec from the page's own `launcherPin()` and the markdown installer fences spell their pin through the same page source; no new rewriter token, no dist hand-edit | extending `rehype-launcher-pin` with an install token, hand-editing dist | unit-only |
| D4 | 2027-01-02 | scope | repository | unit-lane §Inputs | `/init-workspace` is the workflow's own optional prompt (goal/architecture), already documented by #1180 AC5 and `choosing-your-ceremony` | the wizard's step-3 hint names the optional step and the docs state the lane elicits the same answers when the step is skipped | rewriting `/unit-lane`'s flow, filing a product issue | unit-only |
