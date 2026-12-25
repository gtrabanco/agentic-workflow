## 2026-12-25T16:01:25Z — main — narrative
- **Commits:** 21 (`622cdff1…71b2c1a3`)
- **Files:** .pi/.telemetry/sessions.jsonl, docs/workflow/TIER_COST.md
- **Summary:** Pointed the pi-agentic-workflow agent config (~/.pi/agent/pi-agentic-workflow.json) at qdiv0/subscription:deepseek/deepseek-v4.1-flash-1214: the commands that were on nan/deepseek-v4-flash (execute-phase, fold-findings) and the fallback default, so work keeps running on the unlimited DeepSeek tier until Jan 21.
- **Decisions:** The profile default was switched too, not just the two explicit commands: the pi-nan-agentic-workflow profile resolves to nan/deepseek-v4-flash, and any command without its own override would fall back to it, so leaving the default behind would defeat the switch. Original file backed up at /tmp/pi-aw-backup.json.
- **Next:** None pending — config change is live. Revert from /tmp/pi-aw-backup.json if the DeepSeek subscription route misbehaves; remember the unlimited nan/deepseek-v4-flash window ends Jan 21.
