# Product Direction

This document records approved product decisions and open questions, not implementation claims. See [gameflow.md](gameflow.md) for source-confirmed behavior.

## Confirmed direction

- MySquashPlayer is a mobile-first, local-first, single-player Android squash career simulation.
- Design for portrait phones first. Use Expo, React Native, TypeScript, Expo Router, React Native Paper, Zustand, and Expo SQLite.
- Backend services, accounts, cloud sync, iOS, and web release are deferred without explicit approval.
- This project is early development and not live. Do not add save versions, migrations, legacy fallbacks, or compatibility layers. Incompatible or malformed data must fail visibly or be deliberately reset, not silently replaced while retained.
- The first playable slice is a fixed-skill competition loop: create one hero with a chosen country and hometown plus an NPC field, enter or skip generated tournaments, simulate a single-elimination draw, follow rankings, and resume the local career. Technical, physical, and mental are the only player skills in this slice.
- Time advances manually by in-game day, with no real-time catch-up. Tournament draws and rounds progress automatically on their scheduled days; an event is skipped if its entry deadline passes without entry. Persist the current career locally. Numeric balance remains provisional and subject to playtesting.
- Use a local in-game inbox to report consequential events as time advances, with links back to the relevant competition. This is part of the career, not an operating-system notification or a cloud service.
- The portrait-phone interface centres on Today, Tour, Rankings and Player. It prioritizes the current decision and advancement, makes tournament draws and match scores easy to inspect, and uses a compact dark sports-broadcast visual direction.
- Player condition comprises energy, long-term form, match form and morale. Higher is better for each; each point consumes energy, with physical skill and match form moderating fatigue. Energy and form affect subsequent point outcomes. Time restores energy at an age-dependent rate, returns form and morale toward neutral, and gradually reduces match form. Matches build match form, adjust long-term form and change morale; tournament morale also reflects finishing above or below the expectation of the draw seed. Apply the same rules to the hero and NPCs.
- The approved tournament slice includes varied tournament tiers, overlapping schedules, rank-based admission, waitlists and seeded knockout main draws of 8, 16, 32 or 64. Optional qualifying accommodates non-power-of-two fields and byes, with no more than half of main-draw places reserved for qualifiers. A 24-entrant event can mean a 16-player main draw with eight qualifying places. Round robin is deferred.
- NPCs choose among eligible events using tier/rank fit, prize, fee affordability, home country and hometown, prestige, applicant-field quality, and player condition. Signup scoring adds a small deterministic adjustment keyed to the NPC's ID, initial ranking points, and event ID; it remains stable across daily evaluations and does not consume the career's saved random state. The saved random stream still governs seeded NPC generation, tournament and qualifying draw shuffles, and match outcomes for both hero and NPC players. A minimal economy applies starting funds, entry fees and placement prizes to all players; country- and hometown-based advantages modify the existing match engine. A regularly accessible free event prevents a financial dead end. Numeric values are provisional.
- Training, skill progression, subskills, a broader economy, tactics, and detailed match analytics remain outside the current slice.

## Code ownership boundaries

- Organize gameplay by domain. Deterministic operations and queries own business logic, validation and state transitions; cross-domain coordination orders operations without owning their detailed rules.
- UI owns rendering, interaction, presentation formatting and presentation state. It consumes domain results and sends commands, not business calculations or validation.
- Zustand and application coordination own runtime state, commands and save lifecycle orchestration. Persistence adapters own serialization, stored-data validation and storage access. Domain operations do not access persistence or UI.
- Domain `*Constants.ts` files hold runtime catalogues, balance values and declarative configuration. `*Types.ts` files hold type declarations. `*Rules.ts` files, if used, contain declarative rule definitions only. None contains executable business operations, UI or persistence.

## Open design questions

Longer-term training, skill progression, financial systems, tactics, and other career mechanics remain open design questions. See [gameflow.md](gameflow.md) for what is currently implemented.
