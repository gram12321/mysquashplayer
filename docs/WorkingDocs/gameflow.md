# Rules and State Flow

This page records source-confirmed gameplay, state ownership, save behavior, and limitations. Describe commands, outcomes, ordering, and persistence here once implemented; link to approved decisions instead of duplicating them.

## Career and competition

- A new career creates a hero and 32 generated NPCs. Hero name, country, age and skill allocation are validated; the three 30–70 skills must total 150. NPC skills are independently generated between 30 and 70. All skills stay fixed in this slice, and age increases once per season without affecting play.
- Time advances only through player commands. Each 52-week season has 13 events, at weeks 1, 5, …, 49. Complete the current event before advancing to the next; advancing after week 49 creates the next season and retains past events. There is no real-time catch-up.
- Enter or skip starts the current event, selecting 15 or 16 unique NPCs, respectively. Entrants are ordered by current ranking and placed in a 16-player seeded single-elimination draw. Simulate one round at a time; when the hero has skipped, the whole event can instead be simulated in one action. A completed final creates one champion and one placement award per entrant.
- Matches are best of five games, each to 11 points with a two-point lead. Player strength is the mean of technical, physical and mental; player A's point probability is `clamp(0.35, 0.65, 0.5 + (strengthA - strengthB) / 200)`. Results retain each game score. A fixed starting total means different hero skill allocations currently have the same match strength. Balance values are starting values, not tuned realism.
- Placement points are champion 100, finalist 60, semifinalist 36, quarterfinalist 20 and first-round exit 10. The ranking sums awards from the current and previous 51 game weeks; ties sort by normalized name and then player ID. Award history remains in the tournament after points expire.

## State and save

Pure operations in `game/core/` own simulation, ranking, tournament and career rules, using an explicit saved random state. `game/state/` coordinates Zustand commands. `game/persistence/` validates and stores the complete current career in one SQLite row; each save is a single atomic statement. Runtime state is published only after the save succeeds, and commands cannot overlap. A failed operation leaves the last committed career available for retry.

On launch, a saved career can be continued; creating a replacement requires confirmation. Invalid saves produce a visible error with retry or explicit reset, not a silent fallback. The save includes the bracket, results, awards, clock and random state so an interrupted session can resume from the last successful action. No legacy save compatibility or migrations are implemented.

## Interface and limits

The phone interface includes hero creation, current event and calendar, round-based bracket and game scores, event placements, rankings and player profiles. Training, skill growth, form, fatigue, finances and tactics are not implemented. See [design.md](design.md) for product direction.
