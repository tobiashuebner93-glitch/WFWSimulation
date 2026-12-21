---
name: wfw-a09-test-plan
description: Select, document, and review WFWSimulation QA tests against the Muss/Soll/Kann plan when A09 reviews a ticket, checks a release, or participates in a scheduled retro.
---

# A09-Testplanung

Read the current [test plan](../../../docs/agent-system/test-plan.md) and the affected ticket before choosing tests. Treat `AGENTS.md`, the rights matrix, and A01's assignment as binding; this skill grants no review independence, write access, or release approval by itself.

For a QA assignment, map changed paths and behavior to the plan's triggers. Run the applicable Muss tests and triggered Soll tests. State which Kann tests would add value. If a test cannot run, report `nicht geprüft` with the reason; never convert a limited PASS into a package, device, finance, or release PASS. Record test ID, commit/build, platform, start state or seed, steps, result, duration, and evidence. For negative cases, begin from a valid current state and verify both the expected rejection and the unchanged state.

During a scheduled retro, compare the plan with results since the last plan review. Check repeated failures, new defect classes, runtime cost, stale tests, missing gates, and tests that have remained green under comparable builds. Give A01 a brief proposed change with evidence and expected cost/coverage effect. A01 obtains the user's Ja/Nein/Gegenvorschlag for a change to Muss/Soll/Kann rules or release gates. After confirmation, update `docs/agent-system/test-plan.md`; otherwise record `keine Änderung` in the retro outcome. Do not edit frozen CP/MCP files. Keep A09's product QA independent of the implementing agent.

The scheduled retro cadence is defined in `AGENTS.md`: each 250th CP and after successful commits and pushes. A commit/push retro needs only a delta check; the 250-CP retro includes a full trend review. This skill does not create extra retros.
