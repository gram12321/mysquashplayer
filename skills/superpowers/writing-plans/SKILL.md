---
name: writing-plans
description: Use when an approved MySquashPlayer goal needs a written multi-step implementation plan before code changes.
---

# Writing Plans

Write a concrete implementation plan only when the work is large, risky, cross-cutting, or the user explicitly requests one. Non-trivial work still uses the router's orchestration workflow and task tracker even when a formal implementation plan is unnecessary; only trivial isolated work uses small-steps.

## Before Writing

1. Read repository instructions, the approved goal, relevant current design/rule documents if present, and affected source that exists.
2. Keep the plan within the project direction: Expo, React Native, TypeScript, Expo Router, React Native Paper, Zustand, and Expo SQLite. Backend/cloud services, iOS, and web release require explicit approval.
3. List only verified existing files and necessary new files. Do not invent routes, package scripts, schemas, or test frameworks.

## Plan Shape

Use a short header with goal, scope, constraints, architecture, files, and verification. Then write ordered tasks that each contain:

- exact file targets;
- the intended behavior and ownership boundary;
- focused tests or manual Android-emulator verification where applicable;
- documentation updates when a durable decision changes.

Keep tasks small enough to review independently. Include commands only when the scaffold confirms they exist. Follow the project router's orchestration default for delegation. Do not include a commit, branch, PR, worktree, migration, or cloud step unless the user has approved it.

## Storage And Handoff

Present the plan in the conversation by default. Save it only when the user asks for a durable plan; use an existing project plan location or the location the user names.

Review the plan against the approved goal for missing requirements, ambiguity, stack conflicts, and unowned persistence or time behavior before presenting it.
