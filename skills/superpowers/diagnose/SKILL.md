---
name: diagnose
description: Use for an intermittent, performance-heavy, or otherwise difficult MySquashPlayer defect after baseline debugging has not isolated the cause.
---

# Diagnose

Use a repeatable feedback loop to isolate hard defects. Start with `../systematic-debugging/SKILL.md`; use this skill only when a deeper loop is needed.

## Build The Feedback Loop

Prefer the narrowest reliable signal:

1. A focused test for a game rule, simulation step, elapsed-time calculation, selector, or persistence adapter, if the repository provides a suitable test seam.
2. A controlled fixture or replay of the affected game state.
3. Runtime logs and a focused Android device or emulator interaction path.
4. A physical Android-device reproduction at a meaningful checkpoint.
5. A small benchmark/profiler measurement for repeated input, rerenders, SQLite writes, or simulation performance.
6. `git bisect` only when a known commit range and automated feedback loop exist.

Do not use Expo web or browser DOM automation as proof of native Android behavior.

## Investigation

1. Reproduce the reported symptom and capture exact inputs, state, time conditions, and result.
2. List falsifiable hypotheses and test one discriminator at a time.
3. Add temporary, narrowly scoped instrumentation only when it separates hypotheses; remove it after the diagnosis.
4. Convert the minimized real failure into a failing regression test when a valid test seam exists.
5. Fix the root cause, rerun the original loop, and report actual evidence and any remaining gap.

## Project Focus

Check likely ownership boundaries first: stale or derived state, repeated-input behavior, simulation ordering, elapsed-time policy, rounding/caps, Zustand selector churn, and save boundaries. Keep UI rendering, game rules, runtime state, and SQLite adapters separate while diagnosing.

## Stop Conditions

If no reliable loop can be created, report what was tried and ask for the needed device state, recording, logs, or permission for temporary instrumentation. Do not guess a fix from an unverified theory.
