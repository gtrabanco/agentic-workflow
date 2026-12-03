## 2026-12-03T20:12:46Z — fix/798-relay-leg-tier-model — narrative
- **Commits:** 31 (`c1a277c5…a95e8e1a`)
- **Files:** 28 files
- **Summary:** relay leg 4: retire RELAY.md §Model routing inherit stanza; leg 5 dispatched to continue P5 verification and delivery
- **Decisions:** P4 retired the inherit-by-default stanza in RELAY.md by replacing it with resolved-reference dispatch orders: pass the tier's model with the dispatch unless the operator instructed one, omit thinkingLevel on 'thinking inherit', and refuse closed on any route that cannot resolve (RELAY REFUSAL — exit 2). No test was touched, so no approval row was needed. Docs currency duty checked: the retired block was not restated in any README or docs page, so FEATURE_MAP.md was left untouched.
- **Next:** Leg 5 (P5 whole-unit verification) was dispatched to complete P5, the close-out ladder's receipt stage, the full review pack, and integration into origin/main — all already delivered through PR #801
