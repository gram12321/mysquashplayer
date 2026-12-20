# Tournament regression investigation

- Scope: merge the forgotten tournament/hometown branch into main, then reconcile the pre-existing working-tree changes so unique PSA-calendar, qualification, draw-presentation and lifecycle work remains alongside the merged features.
- History/domain: compare prior commits and restore outlook helper and focused tests — history agent, complete.
- UI: future-round candidates, qualifier placeholders, outlook presentation, and round status — ui agent, complete.
- Lifecycle: qualification winner and withdrawal bracket integrity — current agent, complete.
- Merge/reconciliation: merged `84a6cf6` into main as `e0908e9` with the required version-log entry. Reapplied the saved working tree and reconciled overlaps, retaining the current PSA event catalogue, tier/ranking data, qualification lifecycle fixes, possible-opponent draw display, and presentation tests while preserving the merged hometown and long-term-form behavior.
- Integration checks: `pnpm typecheck` and `git diff --check` passed after reconciliation. No tests were run. Native Android UI remains untested.
- Preservation: the original working-tree stash remains available, as does the older Dec 12 stash; existing uncommitted changes remain uncommitted.
