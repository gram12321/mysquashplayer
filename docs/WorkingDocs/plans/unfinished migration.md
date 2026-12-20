# Reference ideas not yet implemented

This is a short comparison of ideas from ProSquashPlayer and SquashplayersAgent, not a migration plan. It focuses on remaining gaps and deliberate differences. Current behavior is summarized in [gameflow.md](../gameflow.md); approved direction and open questions are in [design.md](../design.md). The reference projects were inspected as source, not run as acceptance targets.

| Reference idea | MySquashPlayer today | Remaining difference / status |
|---|---|---|
| Training, intensity and player development | Skills are fixed; energy recovers daily and match form/morale respond to play. | No training choices, skill growth, training fatigue, NPC training or age/level-dependent development. |
| Detailed skill roles and subskills | Technical, physical and mental skills affect the simple point-probability model; physical also moderates energy loss. | No accuracy/finishing/stamina/speed/calm subskills, tactical choices, critical-phase model or detailed performance analysis. |
| Long-term form | Energy, long-term form, match form and morale are tracked separately. | Recently implemented as a slow results trend; it is not the same as match form or morale. |
| Leagues | Knockout tournaments only. | Round-robin leagues and league tables are deferred; no promotion/relegation career structure. |
| Broader finances | Balances, entry fees, prizes and ranking rewards provide a minimal economy. | Sponsorship, living/travel/equipment costs and other financial decisions are not implemented. |
| Career narrative | Inbox reports key events and links to their tournament or match. | No richer career-story layer or explanation of match difficulty beyond results and condition. |

Tournament variety, qualifying, seeded NPC event selection and home advantage from the earlier comparison have since been implemented; see [gameflow.md](../gameflow.md). This page does not propose migrating reference code or settle the open design and balance questions for the remaining systems.
