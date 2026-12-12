# Documentation Workflow

Use this index to put each project fact in one authoritative place. Link to the owner from other documents instead of repeating the fact.

## Document ownership

| Document | Owns |
|---|---|
| [readme.md](../../readme.md) | Project entry point and basic setup commands. |
| [AGENTS.md](../../AGENTS.md) | Repository agent rules and skill routing; it enforces decisions owned by `design.md` rather than defining a second product authority. |
| [CLAUDE.md](../../CLAUDE.md) | Entry point that directs Claude to `AGENTS.md`. |
| [CONTEXT.md](CONTEXT.md) | Agreed terms and naming only. |
| [design.md](design.md) | Approved product decisions and open product questions. |
| [gameflow.md](gameflow.md) | Source-confirmed gameplay rules, state ownership, save behavior, and limitations. |
| [PROJECT_INFO.md](PROJECT_INFO.md) | Current repository inventory, module locations, and supplementary commands. Do not use it as a dated test log or duplicate gameplay rules. |
| [versionlog.md](versionlog.md) | Historical record of meaningful reviewed, committed changes. If a human explicitly asks to document an uncommitted branch, add a clearly labeled working-tree snapshot and do not present it as a release; its instructions govern normal entries. |
| [research/](research) | Dated comparative evidence and recommendations; never current project authority. |
| [plans/](plans) | Task-specific plans and completion records; do not treat old plans as current state. |
| [cleanup-review-prompt.md](cleanup-review-prompt.md) | Reusable prompt for a scoped cleanup; process and document authority remain defined here. |

The [mobile game development skill](../../skills/mobilegamedev-gram/SKILL.md) routes MySquashPlayer tasks and records engineering conventions. It points to `design.md` for approved product choices and does not establish separate product or implementation status.

## Update process

1. Identify the fact type and read its owner plus the smallest relevant source.
2. Keep approved decisions, open questions, implemented behavior, and historical evidence clearly separated.
3. Update only the owning page. Add a short link elsewhere when navigation needs it; do not repeat the fact in full.
4. Keep current inventory separate from one-time checks and external configuration status. If a verification result must be retained, give it a date and a task-specific historical home.
5. Remove stale material when it has no current owner or historical value. Preserve useful research and plans as explicitly historical.
6. Check implementation claims against current source, then check changed links, terminology, stale references, and `git diff --check` when available.

For work spanning multiple sessions or agents, inspect the complete branch diff (including untracked deliverables) before writing a summary. Keep current behavior in its owning authority, and use an explicitly marked uncommitted snapshot only when requested; do not treat session recaps or agent summaries as implementation evidence.

Use [design.md](design.md) for the save policy and [gameflow.md](gameflow.md) for what the current save code does. The agent rules may enforce a product decision, but other guides should link to its owner rather than restate it.
