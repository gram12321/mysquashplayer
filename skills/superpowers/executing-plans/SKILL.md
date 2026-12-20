---
name: executing-plans
description: Use when the user has approved a written MySquashPlayer implementation plan and wants it executed in order.
---

# Executing Plans

Execute an approved plan without expanding its scope or taking ownership of Git workflow.

## Workflow

1. Read the plan, relevant current decision/rule documents if present, and affected files that exist.
2. Identify material gaps, outdated stack assumptions, or missing decisions before editing. Ask only when an essential decision remains unresolved; continue independent authorized work.
3. Complete one planned slice at a time, preserving the UI, pure game logic, runtime state, and persistence adapter boundaries.
4. Use focused verification appropriate to the slice. Confirm each command exists before using it.
5. Report completed work, verification actually run, and any remaining plan items.

## Constraints

- Do not automatically create a branch, worktree, commit, pull request, or merge.
- Follow the project router's orchestration default; use `../dispatching-parallel-agents/SKILL.md` for suitable independent parallel work.
- If execution requires a change to game direction, persistence shape, cloud scope, package choice, or a large architecture boundary that the user has not already authorized, seek the necessary approval. Do not ask again for a change already approved in the plan.
- Use `../finishing-a-development-branch/SKILL.md` only when the user explicitly asks to finish a branch or choose an integration action.
