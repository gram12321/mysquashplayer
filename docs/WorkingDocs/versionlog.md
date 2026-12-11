# MySquashPlayer Version Log

## Instructions for AI agents

This file records meaningful, reviewed MySquashPlayer changes for release history. Do not update it during routine implementation or documentation work. Before every commit or merge that a human directly requests or authorizes, update this log with the actual meaningful changes included and ensure the commit or merge includes the update. This requirement does not grant commit or merge authorization: agents must not commit or merge without a separate direct human request or authorization. The human owns commits; do not create or amend commits merely to maintain this log.

Use committed changes as evidence. Review each included commit's patch with `git show --no-color <commit>` and verify every behavior claim against the changed files. Do not infer functionality from commit subjects. Include only meaningful features, refactors, balancing changes, architecture changes, major fixes, or substantial documentation restructures. Skip routine cleanup, formatting, and minor wording changes.

Put newest entries immediately below these instructions, in reverse chronological order. Group changes only when they form one logical change and review each included patch. For a pre-commit or pre-merge update, identify the planned commit by its exact subject or the merge source because its hash does not exist yet; never invent a hash. Record the date and aggregate insertions/deletions available from the reviewed diff. Keep entries concise and factual; include file paths and why changes matter. Use `NEW FILE` and `REMOVED` markers exactly when applicable. Include actual committed or merged changes, not unrelated uncommitted work.

### Entry format

```md
## Version <tag or unversioned> - <short title>
**Date:** YYYY-MM-DD | **Commit(s):** <hash, planned commit subject, or merge source> | **Stats:** +<insertions> / -<deletions>

### Summary
- 1–3 bullets describing intent and outcome.

### Changes
- `path/to/file.ts` - what changed and why it matters.
- **NEW FILE:** `path/to/newFile.ts` (<line count> lines) - purpose.
- **REMOVED:** `path/to/oldFile.ts` - reason removed or replaced.

### Notes
- Relevant limitations or follow-up notes.
```


No project changes have been recorded yet.
