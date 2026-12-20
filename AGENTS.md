# MySquashPlayer Agent Instructions

This is the sole canonical cross-environment project authority for MySquashPlayer.

## Agent Workflow

Start repository work with `skills/mobilegamedev-gram/SKILL.md`. It is the default MySquashPlayer router and project-convention authority.

For cross-file or architectural questions, follow the Graphify guidance in that router skill when `graphify-out/graph.json` is available. Treat graph results as navigation, then verify claims against source.

The default workflow is orchestration: research relevant context thoroughly, create and maintain a task document, and delegate to subagents as described in the project router. Use `skills/toolsskills/small-steps/SKILL.md` only for trivial isolated tasks too small for subagents. Select other local specialist skills when the user explicitly requests them or the task clearly requires that discipline.


## AI check

Start user-facing repository work with one concise line:

```text
AI check: <1-5> — <brief reason>
```

Use the number to communicate scope and uncertainty, not confidence or effort:

- `1`: clear read-only, documentation, or tiny isolated change.
- `2`: clear narrow implementation with known ownership.
- `3`: several related files or a decision that needs focused inspection.
- `4`: cross-cutting behavior, new architecture, uncertain rendering/input behavior, or durable data changes.
- `5`: a major product decision, irreversible/external action, or ambiguity that blocks safe progress.

Follow with a concise plan, expected skills and tools, and one scope statement: research/design with no project file edits; documentation or skill changes; or code changes (including combined code and documentation). State when the scope changes. Do not add a long ritual or ask questions whose answers are already in the repository.

## Project Rules

- MySquashPlayer is a local-first, single-player, mobile-first Android squash career simulation game.
- The approved stack is Expo, React Native, TypeScript, Expo Router, React Native Paper, Zustand, and Expo SQLite.
- Keep React Native UI, pure domain logic, Zustand state, and Expo SQLite adapters separate.
- Follow the strict file responsibilities in [design.md](docs/WorkingDocs/design.md#code-ownership-boundaries): UI does not implement business logic; domain operations do not access persistence; `*Rules.ts`, `*Constants.ts`, and `*Types.ts` do not contain executable business logic, UI, or persistence.
- Keep domain rules and formulas deterministic, typed, named, and testable outside UI components.
- As code is organized, put code-owned domain catalogues, balance values, and deterministic game configuration in that domain's named `*Constants.ts` module. Keep technical implementation details, such as numerical tolerances and SQLite identifiers, local to their owning module.
- As public module surfaces are established, use `game/core/index.ts`, `game/index.ts`, and `ui/index.ts` as public barrel surfaces. Prefer wildcard re-exports there; keep internal leaf imports when a barrel would create a dependency cycle.
- Cloud/backend services, accounts, web release, and iOS release are deferred. Do not add them without explicit approval.
- This is early development and the game is not live. Do not add save versions, backward-compatibility layers, migrations, legacy fallbacks, or versioned persistence keys/tables. Data loss from an incompatible save is acceptable. Read and write only the current save shape; if stored data is malformed or incompatible, fail visibly or deliberately reset it. Never silently load defaults while leaving an incompatible save in place.
- Never commit or merge without a direct human request or authorization. Before any human-authorized commit or merge, update [versionlog.md](docs/WorkingDocs/versionlog.md) with the actual changes included and ensure the operation includes that update. Version-log maintenance does not itself authorize a commit or merge. Do not push, launch a development server, create a release build, or run broad verification unless the user explicitly asks or the task clearly justifies it.
- Choose verification by impact: run focused tests for the files or behavior changed. Do not run the full test suite for every change; reserve it for cross-cutting work, changes affecting many domains, or an integration/release checkpoint.
- Use focused verification and report only checks that actually ran.
- Complete the entire authorized task, including integration and appropriate verification. Do not stop for another approval or a partial status when authorization already covers the work. Ask only when essential human input, authorization, or intervention is actually required; continue independent work where possible.
- For every non-trivial task, spawn at least one subagent early and create and maintain a `task.md` tracker, following the [project router](skills/mobilegamedev-gram/SKILL.md). This is an explicit project request for subagents and delegation, even when the current user prompt does not repeat it. If a higher-priority instruction actually prohibits delegation or the tool is unavailable, record the specific restriction and complete the work yourself.

## Documentation

Read all relevant context from `readme.md` and `docs/WorkingDocs/`. `docs/WorkingDocs/CONTEXT.md` is the canonical domain glossary.

For documentation changes, use `skills/toolsskills/documentation-maintenance/SKILL.md` and follow `docs/WorkingDocs/documentation-workflow.md` for fact ownership. For behavior-preserving code cleanup, use `skills/toolsskills/code-cleanup/SKILL.md`.
