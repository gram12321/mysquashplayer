# Initial game loop — proposed design and implementation plan

**Status:** Approved for implementation by the user. This plan is a task record, not evidence that every item is implemented; see [gameflow.md](../docs/WorkingDocs/gameflow.md) for current behavior. No code from either reference project is to be migrated. This covers one playable local-first Android career loop, not a complete career game.

## Goal and scope

Create a hero, enter a generated squash world, select a tournament, play through a simulated single-elimination draw, see results and rankings change, advance to the next event, and resume the same career after restarting the app. Players who skip or lose a tournament must still be able to advance. The user can follow the whole field, not just the hero.

The requested starting systems are players, NPCs, a season calendar, tournament registration and brackets, match simulation, rankings, local persistence, and a working phone UI. The additional glue is **world generation, an explicit game clock and season rollover, event lifecycle, results/history, and safe state transitions**. These make the requested systems into a loop.

Out of scope for this first loop: subskills, fatigue, fitness, form, morale, injuries, training, skill growth, money, prizes, sponsorship, travel, tactics, detailed rally analysis, online features, and real-time/offline progression. Age is descriptive, not a match modifier. The result is a competition loop rather than a full career-progression system; adding a meaningful way to improve the hero is the clearest next design discussion after this slice.

## Starting point at planning time

The checkout has a welcome route in [app/index.tsx](../app/index.tsx), a provider/router shell in [app/_layout.tsx](../app/_layout.tsx), and the approved dependencies and `typecheck` script in [package.json](../package.json). There is no gameplay domain, persistence implementation, or test suite yet. [design.md](../docs/WorkingDocs/design.md) owns approved decisions; [gameflow.md](../docs/WorkingDocs/gameflow.md) will describe implemented behavior. The [linked setup session](agent-host-session://ahp-session/473dfbfc-49af-46ef-86f0-69c54f6ed0b5) provides setup history, not extra gameplay rules.

## First-slice rules

These are the approved starting rules, not decisions inferred from the old projects. Values are initial balance choices to test, not claims of realistic squash performance.

### Players and starting world

- Create one hero with a non-empty name, country, age (18–40 at creation), and **Technical, Physical, Mental** skills. Use integer skills from 1–100. Propose a starting allocation of 150 points, with each skill initially 30–70; show remaining points and validate the same rules in the domain, not only in the form. Country comes from a small editable code-owned catalogue. Age increases at season rollover and has no gameplay effect initially.
- Generate 32 NPCs once per career with stable IDs, names, countries, ages and the same three skills. Use a simple distribution around the hero's starting level, with varied strengths and weaknesses; record the exact initial distribution as a balance constant when implemented. No NPC editor is needed for the loop: creation means automatic world generation, and players remain inspectable. Duplicate names must not compromise identity.
- All players enter one shared competition; no gender or separate tour rules are assumed. Store player identity separately from rating, tournament entries and match results. Skills do not change in this slice.

### Clock, season and entries

- Use a **turn-based 52-week season**, starting at week 1. Generate 13 non-overlapping events, one each in weeks 1, 5, 9, …, 49, from a small tournament catalogue containing names and locations. A new season and its events are generated deliberately at rollover, not by relying on passing an exact date. No real-world clock, catch-up, or daily simulation.
- The calendar shows the current and upcoming events. The hero chooses **Enter** or **Skip** the current event. The system creates tournaments and registers NPCs automatically; an in-game tournament editor is not required for this first slice. Registration closes as the event starts. Do not silently advance past an unresolved event.
- Every event has a 16-player single-elimination main draw. On start, select 15 NPCs if the hero entered or 16 otherwise from the available NPC pool using the career's random stream; no duplicate entrants. This means no byes, capacity rejection, withdrawals, scheduling conflicts, or underfilled draws in the first slice. If the pool is invalid or too small, show a recoverable error rather than fabricate an opponent or winner. More general registration rules are future scope.
- Order the selected entrants by the current ranking, using its explicit tie-break; place them in a standard 16-seed bracket, so 1 meets 16, 2 meets 15 and the top two cannot meet before the final. The resulting draw and its seed snapshot are fixed when created, even if rankings later change. Before the first event everyone has zero points, so the ranking tie-break also defines first-event seeding.
- A tournament progresses **upcoming → in progress → completed**. Starting it resolves entries and draw once. **Simulate next round** completes all ready matches for that round, propagates each winner to the correct slot, and shows the results; repeat through the final. The player can inspect each round, including after hero elimination. For a skipped event, offer the same inspection plus **Simulate tournament** to finish the NPC field in one action. No duplicate advancement, duplicate match, or re-simulation of a completed result.
- Completion records the champion and all placements, applies ranking awards once, then enables **Next event**. This advances the clock directly to the next scheduled event; after week 49 it rolls to the next season's week 1. Previous results remain browsable. No simulated time passes while the app is closed.

### Match simulation

- Simulate each match point by point: best of five games; a game is won at 11 points with at least a two-point lead. Store the winner and each game's final score as the authoritative result. A match ends when one player wins three games; no fake score for a non-match. Point-by-point replay, phase analytics and live controls are not required.
- Initial proposal: `strength = (technical + physical + mental) / 3`; player A's point-win probability is `clamp(0.35, 0.65, 0.5 + (strengthA - strengthB) / 200)`. Draw one random value per point; B's probability is the complement. All three stats matter equally throughout the match; mental does not secretly model fatigue or pressure. Equal profiles are symmetric. Show game scores rather than an unexplained claim about point or match odds.
- This formula is a starting hypothesis. Run seeded, repeated match-level balance checks for equal players and several skill gaps, report observed win rates, and adjust only with an explicit design decision. A small point advantage compounds over a match. Invalid inputs or simulation failure must surface as errors, never become a random or default winner.

### Ranking

- Keep ranking points independent of player skill. Start everyone at zero. At tournament completion award points once according to final placement: champion 100, finalist 60, semifinalists 36, quarterfinalists 20, first-round exits 10. Award the same table to every event in this slice.
- Ranking is the sum of awards from the **current and preceding 51 game weeks**. An award earned in absolute week `w` counts through `w + 51` and expires when the clock reaches `w + 52`; recompute when the clock advances and after tournament completion. Preserve result history independently of point expiry.
- Sort by points descending, then normalized display name ascending, then stable player ID ascending. Show rank and points, with the hero easy to find. Event awards and placements remain visible as an explanation of ranking changes. No imported Elo or legacy ranking model.

### Persistence, randomness and failure

- One local career save using Expo SQLite; Zustand holds active runtime state, application coordination owns commands and save lifecycle, and a dedicated persistence adapter validates and serializes the current shape. Pure domain operations never access UI or SQLite. Use the existing early-development policy: no save versioning, migrations, legacy fallbacks, or silent defaulting of an incompatible save.
- Save the hero, NPCs, clock, generated calendar, entries/draw, completed match scores, event awards/history, and the explicit seeded random-generator state. Each user-visible action that advances the world is one durable transaction, including match results, advancement, awards and random state as applicable. A failed write must not present an uncommitted advance as saved; reopening recovers the last committed state. Resume must neither reroll nor repeat awards. No need to save each point individually because the atomic unit is the completed action.
- On startup, offer New Career if no save exists, otherwise Continue. Surface invalid save/read/write errors and offer a deliberate reset; do not retain bad data while silently loading a new world. Confirm before replacing an existing career.

## Phone-first experience

Screens are functional proposals, not a requirement to reproduce the desktop screenshots:

1. **Start / create hero:** Continue or New Career; name, country, age and the three skill allocations, with clear validation and remaining points.
2. **Career home / calendar:** current week, hero's rank and next event; clear Enter/Skip/Continue action and visible upcoming/completed events. After a match or completion, summarize what happened and what happens next.
3. **Tournament:** event status, entrants and hero registration; bracket by round using horizontally navigable round columns or a round selector suited to portrait phones. Distinguish pending slots, completed matches and winners without relying on color alone. Open a match for game scores; display the champion and awards at completion.
4. **Rankings and player profile:** sortable/scrollable ranking list with hero easy to locate, player name/country, three skills and relevant results. No finance, condition, subskill or analytical panels from the reference images.

Use existing Paper/Router conventions, touch-sized controls, safe areas, accessible labels, readable text and an appropriate empty/loading/error state. Check actual Android phone behavior, text scaling and horizontal bracket navigation; a web preview cannot establish native behavior.

## Data and ownership sketch

Proposed new modules are implementation targets, not claims that these paths already exist. Names may be adjusted to fit an approved design, while retaining ownership boundaries.

| Area | Proposed targets | Responsibility |
|---|---|---|
| Players and world | `game/core/players/PlayerTypes.ts`, `PlayerConstants.ts`, `playerOperations.ts` | Validate/create player data and generate NPCs from explicit random input. |
| Calendar and tournaments | `game/core/tournaments/TournamentTypes.ts`, `TournamentConstants.ts`, `tournamentOperations.ts` | Generate events, entries, seed draw, progress winners and placements; pure state transitions. |
| Simulation | `game/core/matches/MatchTypes.ts`, `MatchConstants.ts`, `matchSimulation.ts` | Deterministic point/game/match simulation from explicit inputs and random state. |
| Ranking | `game/core/rankings/RankingTypes.ts`, `RankingConstants.ts`, `rankingOperations.ts` | Awards, 52-week eligibility, tie-break and ranking queries. |
| Coordination and time | `game/core/career/CareerTypes.ts`, `careerOperations.ts`, plus `game/core/index.ts` and `game/index.ts` | Coordinate world commands and clock/season transitions without embedding other domains' rules; expose public surfaces. |
| Runtime and local save | `game/state/`, `game/persistence/` | Zustand commands and state versus SQLite transactions, validation and serialization. |
| Interface | existing `app/_layout.tsx`, `app/index.tsx`; new routes/components under `app/` and `ui/`, with `ui/index.ts` | Navigation, presentation and interactions only; invoke commands, display results and errors. |

Code-owned balance and catalogues belong in the relevant `*Constants.ts`; `*Types.ts` and any `*Rules.ts` contain no executable business logic. Keep technical SQLite details local to the adapter. Use wildcard barrel exports where appropriate, with internal leaf imports if needed to avoid cycles.

## Ordered implementation plan

1. **Agree the proposed rules and record decisions.** The user approved implementation of this plan; record the first-slice direction and terms in [design.md](../docs/WorkingDocs/design.md) and [CONTEXT.md](../docs/WorkingDocs/CONTEXT.md).
2. **Create pure player/world foundations.** Add the player targets above, explicit deterministic random input/state, career types and world generation. Verify identity, validation, allocation bounds, repeatability, NPC diversity and a large enough field. Establish a focused test approach: this checkout has no existing test framework or test command, so select and document one rather than assuming it exists.
3. **Build match simulation independently.** Add the match targets. Test valid squash scores, win-by-two, three games to win, symmetry, reproducibility, invalid inputs and the proposed match-level balance samples. Report sample sizes and observed rates, not just typechecking.
4. **Build ranking and tournament transitions.** Add ranking and tournament targets. Test 16 unique entrants, seed placement, every winner's correct next slot, full completion, placement awards and stable ties; enforce no double draw, no duplicate propagation/awards, and no fabricated result on failure. Test expiry exactly at weeks `w + 51` and `w + 52`.
5. **Connect calendar and career commands.** Implement start, enter/skip, draw, next round, complete and next-event/season rollover in `game/core/career/`. Test hero wins, loses early or skips; NPC-only completion; no event skipping while unresolved; fresh startup; and at least two seasons without duplicate or missing events. Check ranking is based on the correct clock at rollover.
6. **Add runtime state and current-shape SQLite save.** Implement `game/state/` and `game/persistence/`; persist each complete command atomically, including random state. Focused integration checks: restart before and during a tournament, after final and season rollover; failed writes; invalid/incompatible data; no duplicate results or points; deliberate reset/new career. Verify transaction and interruption behavior on Android, not only with mocks.
7. **Deliver the playable UI.** Extend the existing routes and add the proposed screens/components. Connect real commands and saved data, handle loading/errors/empty and completed states, and make the bracket usable on a portrait phone. Exercise the entire loop on an Android device or emulator, including restart mid-event, hero loss, skip, completion, rank change, expiry and next season.
8. **Document and verify the integrated slice.** Update [gameflow.md](../docs/WorkingDocs/gameflow.md) with source-confirmed rules, state ownership and save limitations; update [PROJECT_INFO.md](../docs/WorkingDocs/PROJECT_INFO.md) for actual files and commands, and [readme.md](../readme.md) if startup/gameplay guidance changes. Run the new focused tests, existing `pnpm typecheck`, and the Android checks above; report exact results and any device limitations. No release, commit, or merge is implied by this plan.

## Completion criteria

- A fresh career creates exactly one hero and a durable NPC world. The hero can enter or skip, and every event can reach a champion without manual data manipulation.
- The bracket, scores, winner, placements, ranking awards and time agree with each other, including after hero elimination, restart and season rollover. Repeating an action cannot duplicate its effects.
- Game scores obey squash rules; deterministic seeded checks and match-level balance samples are reported. Rankings use the documented points, tie-break and expiry.
- A user can navigate the whole loop on a portrait Android device or emulator, with understandable progress and error feedback. A failed/incompatible save does not silently become a new career.

## Follow-up design questions

1. How should the hero improve over time, and should player allocations have differentiated effects on matches? The current fixed-total, equal-average formula gives all valid starting allocations the same match strength.
2. Do tournament and NPC editors, or a more flexible calendar and event formats, add enough value for a later slice?
3. Balance the first-slice values after playtesting. In a seeded sample of 3,000 matches per gap, equal skills won 50.2%, a 10-point average-skill advantage won 82.5%, and a 20-point advantage won 96.4%.

## Implementation and verification record

The planned game core, current-shape SQLite/Zustand save flow, and phone interface were implemented. `pnpm test` passed 14 tests and `pnpm typecheck` passed; an Android JavaScript bundle was exported successfully. Tests exercise persistence through injected storage and a SQLite API stub. No Android device was attached and no emulator was configured, so actual native SQLite behavior, interruption recovery, layout and touch interaction still require device verification.

## Reference research — inspiration only

- [ProSquashPlayer match service](../../prosquashplayer/src/lib/match/matchService.ts), [calendar](../../prosquashplayer/src/lib/tournament/calendarService.ts), and [draw utilities](../../prosquashplayer/src/lib/tournament/drawUtils.ts) illustrate point/game scores, generated seasons and bracket progression. Do not carry over its condition/finance systems, random-winner error fallback, or fake scores for byes. Its mixed field sizes and overlapping events demonstrate why the first slice states capacity and scheduling explicitly.
- [SquashplayersAgent tournament view](../../SquashplayersAgent/overlay/overlaytournament.js), [time progression](../../SquashplayersAgent/basicinfo.js), and [rankings](../../SquashplayersAgent/ranking.js) illustrate a tournament field, bracket, game advancement and a browsable ranking. Do not carry over global/UI-owned progression, old ranking balance, subskills, fatigue or fallback winners.
- The supplied screenshots are functional inspiration for core stats, results, events, brackets and rankings. Their desktop layout, detailed analysis, attributes and finances are not requirements for this phone-first slice.
