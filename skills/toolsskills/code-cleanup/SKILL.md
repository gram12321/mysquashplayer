---
name: code-cleanup
description: Use when the user requests behavior-preserving cleanup, simplification, or optimization of MySquashPlayer code.
---

# Code Cleanup

Keep the requested behavior and scope. Read relevant source, callers, and working documents before changing code. Prefer deletion and direct code over speculative abstractions.

Look for duplicated rules, dead code, stale exports, unexplained constants, comments that only restate code, needless wrappers, repeated expensive work, avoidable UI churn, and logic in the wrong owner. Keep boundaries from the current source and [AGENTS.md](../../../AGENTS.md); do not assume a module or test structure that is not present.

Make the smallest useful behavior-preserving edit. Do not add features, compatibility paths, or abstractions as part of cleanup. Update documentation only when a durable decision, behavior, or convention changes, and update its owning document. Choose focused verification based on risk; do not run broad checks without a task-specific reason. Report concrete findings, edits, risks, and checks actually performed.
