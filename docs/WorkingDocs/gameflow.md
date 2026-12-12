# Rules and State Flow

This page records source-confirmed gameplay, state ownership, save behavior, and limitations. Describe commands, outcomes, ordering, and persistence here once implemented; link to approved decisions instead of duplicating them.

## Career and competition

- A new career creates a hero and 32 generated NPCs. Hero name, country, age and skill allocation are validated; the three normalized skills range from 0.30 to 0.70 and must total 1.50. NPC skills are independently generated in the same range in 0.01 increments. The interface displays these as values from 30 to 70. All skills stay fixed in this slice, and age increases once per season and affects energy recovery.
- Time advances one in-game day per player command. Each 52-week season has 13 events, at weeks 1, 5, …, 49; advancing into a new season creates its events, retains past events and increases player ages. There is no real-time catch-up.
- The hero can enter or withdraw from an upcoming event before its draw. On day 2 of the event week, the draw is created automatically; if no entry was made, the event proceeds without the hero. The draw selects 15 or 16 unique NPCs according to participation, orders the field by current ranking and creates a 16-player seeded single-elimination bracket.
- Advancing to days 3–6 of the event week simulates one full round per day, including after hero elimination or non-entry. The final creates one champion and one placement award per entrant. Results and each game's score remain available in the event.
- Matches are best of five games, each to 11 points with a two-point lead. Strength is the mean of technical, physical and mental plus the condition adjustment below; player A's point probability is `clamp(0.35, 0.65, 0.5 + (strengthA - strengthB) / 2)`, recalculated before each point. Results retain each game's score and chronological point winners, and each completed match retains both players' end energy for historical match reports. Different hero skill allocations with the same total have the same base strength. Balance values are provisional.
- Placement points are champion 100, finalist 60, semifinalist 36, quarterfinalist 20 and first-round exit 10. The ranking sums awards from the current and previous 51 game weeks; ties sort by normalized name and then player ID. Award history remains in the tournament after points expire.

## Player condition

- Energy, match form and morale range from 0 to 1 and start at 1, 0.7 and 0.5 respectively. Each day before tournament events, energy recovers `0.08 * max(0.5, 1 - max(0, age - 20) * 0.015)`, match form falls 0.0025, and morale moves 0.005 toward 0.5, without crossing it. Values are clamped to their range. At a season boundary, recovery uses the player's age before the annual increment.
- After each point, both players lose `0.0025 * (1 + (0.5 - physical)) * (1 + (0.7 - match form) / 2)` energy, clamped to zero. This reduced energy affects later points; there is no additional post-match energy cost. Each match adds 0.05 match form. The winner gains 0.04 morale and the loser loses 0.04. At tournament completion, each entrant gains or loses 0.03 morale per finishing tier above or below their draw seed's expected tier: seed 1 champion, 2 finalist, 3–4 semifinalist, 5–8 quarterfinalist, 9–16 first round. This is additional to match morale.
- The match strength adjustment is `(energy - 1) * 0.08 + (match form - 0.7) * 0.04 + (morale - 0.5) * 0.04`. All condition effects apply equally to hero and NPCs and are provisional.

## State and save

Pure operations in `game/core/` own simulation, ranking, tournament and career rules, using an explicit saved random state. `game/state/` coordinates Zustand commands. `game/persistence/` validates and stores the complete current career in one SQLite row; each save is a single atomic statement. Runtime state is published only after the save succeeds, and commands cannot overlap. A failed operation leaves the last committed career available for retry.

Advancing creates in-game inbox entries for draws, missed entries, hero match results and completed tournaments, as applicable. Entries carry an in-game day and tournament or match reference and have read state; marking one or all read is a saved career command. They are stored together with the transition that generated them.

On launch, a saved career can be continued; creating a replacement requires confirmation. Invalid saves produce a visible error with retry or explicit reset, not a silent fallback. The save includes the bracket, results, awards, clock, inbox and random state so an interrupted session can resume from the last successful action. No legacy save compatibility or migrations are implemented.

## Interface and limits

The phone interface includes hero creation, Today, the tour calendar, a round-based draw and game scores, event placements, rankings, player profiles and an in-game inbox. Inbox entries open their tournament or match context. Player condition is visible on Today and player profiles, with recent match history on profiles. Match reports show each player's end energy and provide independently expandable, wrapping point-by-point score grids without horizontal scrolling. The web build styles desktop scrollbars to match the application palette. A local-web-only admin route and player-card overlays are available in the interface; neither changes the local-first single-player product direction. Training, skill growth, a separate long-term form meter, finances and tactics are not implemented. See [design.md](design.md) for product direction.
