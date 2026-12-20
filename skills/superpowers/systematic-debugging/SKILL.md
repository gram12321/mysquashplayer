---
name: systematic-debugging
description: Use as the default MySquashPlayer debugging workflow for bugs, test failures, regressions, build failures, and unexpected Android or game-state behavior.
---

# Systematic Debugging

Find evidence for the root cause before changing behavior. A narrow fix is only safe when the failing path and responsible owner are understood.

## Workflow

1. **Reproduce:** capture the player action or system event, current state, time/background conditions, expected result, actual result, and error output.
2. **Inspect ownership:** trace the path through UI, command, pure game logic, runtime state, and persistence only as relevant. Review recent local changes and examples that exist in the repository.
3. **Form one falsifiable hypothesis:** state what evidence would confirm or reject it. Change or instrument one variable at a time.
4. **Test the cause:** use the smallest focused test, fixture, emulator path, or log needed to distinguish the hypothesis.
5. **Fix and protect:** create a regression test when a real seam exists and a test is appropriate, make the smallest root-cause fix, rerun the original reproduction, and remove temporary instrumentation.

## Project Checks

- For game bugs, inspect deterministic formulas, rounding, caps, command validation, simulation ordering, and elapsed-time behavior.
- For repeated-tap or UI bugs, inspect render frequency, command de-duplication, selector behavior, and touch feedback.
- For persistence bugs, inspect save boundaries, snapshot validity, restore behavior, and device-clock assumptions before changing SQLite code.
- For native UI bugs, verify the affected behavior on Android. A web preview cannot prove native behavior.

## Escalation

Use `../diagnose/SKILL.md` when the defect is intermittent, performance-heavy, or cannot be isolated with a normal focused loop. Seek approval for architectural changes, new dependencies, cloud changes, or broad refactors only when the necessary change is not already authorized; follow the project's explicit cloud constraints.

## Constraints

- Do not bundle speculative fixes or unrelated cleanup.
- Do not claim a bug is fixed until the original reproduction and focused verification provide evidence.
- Do not introduce a backend, schema, migration, or permanent instrumentation without approval.
