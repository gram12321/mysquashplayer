---
name: small-steps
description: Use only for trivial isolated MySquashPlayer tasks too small for subagents, such as a single lookup or tiny edit.
---

# Small Steps

## Purpose

Make the smallest complete change for a trivial isolated task. This is not the default repository workflow; orchestration is the default.

Small steps describe how to work, not a smaller deliverable: finish the entire authorized task. For non-trivial tasks, use the project router's orchestration workflow instead.


## Use When

- The task is a trivial isolated lookup or tiny edit that is too small for subagents.

## Do Not Use When

- The user explicitly asks for brainstorming, architecture review, a design doc, or an implementation plan.
- The task is unsafe to change without deeper diagnosis.
- The task is non-trivial, even if it can be divided into small slices or the user requests a minimal change.

## Core Rules

- Minimum implementation first.
- Advise the user toward the smallest change that completes the request.
- Complete the authorized task; do not stop for renewed permission when the user has already requested or approved the necessary work. Ask only when essential human input or authorization for an unapproved scope expansion is required, and continue independent work where possible.
- Do not create formal plans or design docs for routine small-steps work. This does not prohibit a task tracker required by an orchestration workflow; use the appropriate workflow when the task is not small.
- Keep user feedback minimal: short status updates, blockers, and final result only.
- Do not bundle opportunistic cleanup, refactors, renames, formatting churn, or "while here" improvements.

## Scope Gate

Before editing, identify the smallest file set and behavior surface that can satisfy the request.

If the minimum implementation appears to require any of these, assess whether it is already within the user's requested or approved scope. If so, proceed under the applicable project rules; otherwise avoid expanding the scope and ask only if authorization is necessary to complete the task:

- New database schema, migration, table, column, RLS policy, or seed data.
- New dependency, framework, build tool, or generated project structure.
- Broad refactor across unrelated modules.
- Several new types, interfaces, classes, or abstractions.
- A design document, implementation plan, or formal work breakdown.

When authorization is genuinely needed, give the minimum viable suggestion:

```text
This needs <major change> to satisfy the request. Minimum path: <one sentence>. Proceed?
```

## Types And Abstractions

Minimize new types, interfaces, classes, and abstractions.

Allowed:

- Extending an existing type when the changed behavior needs it.
- Adding one narrow local type if it makes the implementation safer and smaller.
- Extracting a helper only when it reduces real duplication in the touched code.

Reassess scope when:

- More than one new exported type/interface/class is needed.
- A new abstraction would become part of the shared public module surface.
- The implementation starts needing a new domain model instead of a direct behavior change.

If these are necessary to fulfill the authorized request, proceed; do not ask again merely because a listed condition applies. Otherwise, avoid unapproved expansion and request authorization only if it is essential.

## Work Loop

1. Restate the smallest intended change internally.
2. Read only the files needed to make that change safely.
3. Edit only the files needed for the requested behavior.
4. Reuse existing functions, types, folders, constants, and patterns.
5. Run the smallest relevant verification when finishing.
6. Final response: what changed, where, verification status.

## Feedback Style

- Keep progress updates to one or two short sentences.
- Do not narrate obvious steps.
- Do not produce long alternatives unless permission is needed.
- Prefer "I found X; changing Y" over broad planning language.

## Red Flags

Reassess and narrow unrequested scope if you are about to say:

- "While I am here..."
- "This would be a good time to refactor..."
- "I will create an unnecessary formal plan or design doc first..." (A required task tracker is not an unnecessary formal plan.)
- "I need to add a new schema/migration..."
- "Let's introduce an abstraction..."
- "This simple request should become a larger cleanup..."

Return to the user's request and find the minimum complete implementation. Continue authorized work, and ask only when essential human input or authorization is missing.

## Verification

Use the smallest useful check for the change. For documentation-only edits, targeted searches or file reads are enough. For code behavior, prefer focused tests over full-suite runs unless the risk justifies more.
