# Tournament implementation process

**Status: implementation history and working-process record, 16 December 2026.** This note describes how the tournament-variety slice was researched, decided, delegated and revised across agent chats. It is not a second source of current gameplay rules; use [gameflow.md](../gameflow.md) for source-confirmed behavior and [design.md](../design.md) for approved product direction. The comparison table below preserves the “biggest difference” framing from the original reference comparison and reflects the state at that comparison time, not the state after implementation.

## The biggest difference

At comparison time MySquashPlayer had a basic competition loop, but no player-management layer around choosing events, earning money or developing between competitions. The user chose tournament variety and choices as the next slice, not a migration of the reference game.

| System | Reference ideas | MySquashPlayer now |
|---|---|---|
| Training and development | SquashplayersAgent has scheduled technical, physical and mental training, intensity, age- and level-dependent gains, and NPC training. | Player skills remain fixed. Training, skill progression and subskills have not been implemented. |
| Fatigue and recovery | SquashplayersAgent connects training intensity and fatigue, with age-dependent regeneration. ProSquashPlayer reduces energy during points. | Energy is consumed point by point, moderated by physical skill and match form, and recovers daily at an age-dependent rate. Training-driven fatigue is not implemented. |
| Form and morale | ProSquashPlayer models energy, form, match form and morale; match outcomes change morale and match form. | Energy, match form and morale change through match play and daily recovery. There is no separate long-term form meter. |
| Contextual matches | ProSquashPlayer has point influences, a critical-phase concept and match-performance analysis. | Point-by-point match simulation and saved score histories are implemented. Condition affects strength, and matching the tournament country gives a small home advantage. Advanced tactics and detailed analytics remain out of scope. |
| Tournament variety | ProSquashPlayer has tiers, prize money, fees and prestige. NPCs consider rank fit, home, affordability and entrant quality, and avoid date conflicts. | The season now has overlapping tournaments with different tiers, duration, fees and rewards; main draws support 8, 16, 32 and 64 players, with seeded qualification, byes, rank-based admission and waitlists. NPCs choose among events using the six agreed attraction factors and saved randomness. |
| Money | ProSquashPlayer checks entry affordability and awards placement prizes; some finance functionality contains placeholders. | A minimal local economy gives the hero and NPCs balances, charges accepted entrants, awards placement prizes and exposes ranking rewards. Sponsorship, living costs, travel and equipment systems remain out of scope. |
| Leagues | SquashplayersAgent groups players by skill and simulates round-robin matches with league statistics. | Competition remains knockout tournaments; round robin is deferred. |
| Subskills | SquashplayersAgent has technique, accuracy, finishing, stamina, speed and calm. | Players use three broad skills—technical, physical and mental—with no subskills or progression. |

The reference systems were inspected in source, not run as an acceptance target. In particular, the reference NPC signup model was considered an acceptable starting point, but its randomness, registration-order behavior and payment handling needed adaptation to MySquashPlayer's deterministic local save model.

## Decisions that shaped the slice

- Main draws are 8, 16, 32 or 64. “24-draw” is shorthand for a 16-player main draw with eight qualifying places, not a 24-slot knockout.
- Qualifying accepts uneven totals such as 40 entries into a 32-player main draw. Places for qualifiers are based on applicant count and capped at half of the main draw; ranking-based seeding and byes handle non-power-of-two qualifying fields.
- The schedule can contain overlapping tournaments with different durations. Knockout remains the format; round robin is out of scope.
- Admission, signup, fees, minimal prizes and ranking rewards belong together so that event choice has consequences. Balance is provisional; seeded initial ranking points were acceptable.
- The NPC attraction concept keeps all six reference factors: tier/rank fit, prize, fee affordability, home country, prestige/entrant quality and player condition. Decisions must use saved randomness and compare competing event options rather than claim a tournament by list order.
- Country-based home advantage is a small adjustment in the existing match engine. This slice does not replace the match simulation.
- Documentation was intentionally kept out of `versionlog.md` at the user's request. No commit or merge was authorized by that instruction.

## How the work was coordinated

The user explicitly asked for an orchestration workflow with separate research, implementation, documentation and testing work. The coordinating agent divided work by ownership and integrated the results:

| Workstream | Ownership | Contribution to the process |
|---|---|---|
| Current-game research | Read-only research agent | Identified fixed-16 assumptions, one-event scheduling, zero-point ranking ties and existing player condition. |
| Reference research | Read-only research agent | Examined ProSquashPlayer and SquashplayersAgent; extracted the six signup factors and noted reference implementation pitfalls. |
| Design/economy/draw research | Read-only research agents | Mapped decisions for variable qualifying, overlapping dates, draw underfill/byes, fee timing, rewards and free-event access. |
| Core implementation | Core agent | Owned `game/core/**`: tournament lifecycle, seeded NPC choices, qualification, economy, match modifier and save invariants. |
| Interface and docs | UI/documentation agent | Owned `ui/**` during implementation and later the project overview, glossary and source-confirmed gameplay documentation. |
| Verification | Test agent | Owned `tests/**`; added helper, lifecycle, persistence, economy, qualification and edge-case coverage. |
| Integration | Orchestrator | Managed shared-file boundaries, fast-forwarded from moved `main`, reviewed cross-domain assumptions, took validator ownership temporarily, and reran integrated checks. |

Agents shared the same worktree, so edits became visible immediately. Work was paused when the user warned that `main` had moved; partial changes were stashed including untracked files, the branch was fast-forwarded, and the partial work was reapplied before resuming. `versionlog.md` was left untouched. Later, the core agent audited validator integrity and repaired checks for impossible event phases, fee and payout tampering, qualification paths and bracket-derived awards.

## Follow-up chats and lessons

The linked chats document subsequent refinements around this same tournament implementation: country flags, seeds and world-rank badges in draw/results; fixing actual seed placement in the bracket; retaining qualification paths across rounds; placing qualifiers into main-draw slots; and showing the completed draw early enough to identify qualification slots. These were follow-on product/UI and bracket decisions, not separate systems to migrate from the reference.

The implementation process surfaced several important corrections:

- Earlier comparison language was stale about condition: energy, match form and morale existed already.
- A preliminary bracket/reward implementation collapsed exits from larger draws into generic early-round results. Review caught this; stage-specific awards and draw-size-relative morale expectations were added and tested for 8/16/32/64.
- First-week next-season events initially exposed registration dates before the events existed. Their open date was constrained to the season creation day and a boundary test was added.
- Save validation had to evolve alongside the new data shape: checking types alone was insufficient. It now checks tournament lifecycle against the in-game day, accepted-player fees, qualifying-path/bracket progression, results, placement awards and prize records.
- The shared browser tab was disconnected from Metro and showed an older session. That was not counted as UI verification; automated typecheck is not visual or native Android verification.
- NPCs do not spontaneously withdraw, so promotion of a waitlisted player through an NPC withdrawal is not an active gameplay path in the current implementation.

## Verification snapshot

At the end of the orchestration pass on 13 December, `npm test` passed 46 tests and `npm run typecheck` passed. A three-season deterministic advance had also been checked by the test agent, and save validation ran across season boundaries. Browser UI, Android and native SQLite behavior were not verified. These are historical results; rerun checks against current source before relying on them.

The worktree later advanced to commit `483d691` (`0.0004 tournaments alpha alpha`) and had additional uncommitted changes when this record was written. This note does not claim that those later changes are covered by the 13 December verification snapshot.
