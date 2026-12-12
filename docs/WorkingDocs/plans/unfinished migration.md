# Unfinished migration: reference mechanics comparison

**Status: unfinished research, 12 December 2026.** This is an ideas comparison, not a decision to migrate code or an approved implementation plan. The reference repositories were inspected, not run; some systems may be incomplete. For current game behavior and approved direction, see [gameflow](../gameflow.md) and [design](../design.md).

## Biggest difference

MySquashPlayer has player creation, a simulated tour, draws, matches, rankings and a persistent career. Its skills are fixed, so the main missing layer is managing and developing a player between competitions.

| System | Reference ideas | MySquashPlayer at comparison time |
|---|---|---|
| Training and development | SquashplayersAgent has scheduled technical, physical and mental training, intensity, age- and level-dependent gains, and NPC training. | Skills remain fixed. |
| Fatigue and recovery | SquashplayersAgent connects training intensity and fatigue, with age-dependent regeneration. ProSquashPlayer reduces energy during points. | No fatigue or recovery. |
| Form and morale | ProSquashPlayer models energy, form, match form and morale; match outcomes change morale and match form. | No changing player condition. |
| Contextual matches | ProSquashPlayer has point influences, a critical-phase concept and match-performance analysis. | Point probability uses average skills. Starting allocations have the same total and therefore the same match strength. |
| Tournament variety | ProSquashPlayer has tiers, prize money, fees and prestige. NPCs evaluate factors including rank fit, home location, affordability and entrant quality, and avoid date conflicts. | The hero enters or skips generated events; NPCs are selected automatically. |
| Money | ProSquashPlayer checks entry affordability and awards placement prizes; some finance functionality contains placeholders. | No finances. Sponsorship and equipment are ideas, not confirmed complete reference systems. |
| Leagues | SquashplayersAgent groups players by skill and simulates round-robin matches with league statistics. | Knockout tournaments only. A complete promotion/relegation career loop was not established in the reference. |
| Subskills | SquashplayersAgent has technique, accuracy, finishing, stamina, speed and calm. | Three broad skills. |

## Candidate priorities

1. **Make the three skills matter differently in matches.** Make the existing creation choice meaningful; mental ability could matter under pressure and physical ability as a match progresses. Effects and balance remain open.
2. **Training versus recovery.** Let players balance future improvement against arriving fresh at the next event, using the existing daily calendar.
3. **Tournament variety and a simple economy.** Difficulty, ranking rewards, entry costs and prize money could make entering an event a career decision. Overlapping events and sophisticated NPC selection could come later.
4. **Career stories and feedback.** Use match and tournament history to communicate recent results, notable opponents and why a match was difficult, potentially through the existing inbox.

Subskills, separate morale/form/match-form meters, complex NPC attractiveness and leagues can be considered later. Each needs a clear player decision or visible consequence to justify its complexity.

## Open question

Should the next layer focus first on meaningful skill differences in matches, or on training and recovery between tournaments? No new design decisions have been made.
