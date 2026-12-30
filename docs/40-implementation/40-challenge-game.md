# Emberstorm implementation

| Component | Responsibility |
| --- | --- |
| `play/` | Fullscreen deck, countdown, canvas, controls and history panels |
| `game/engine.ts` | Deterministic simulation, movement and collision |
| `game/rules.ts` | Entitlement-based quota, history windows and score validation |
| `game/store.ts`, `game/prisma-store.ts` | Local fixture and PostgreSQL implementations |
| `api/game/` | Caller checks, start/finish events, reads and usage recording |

Quota is recorded at start. A finish updates the run only when its owner and
workspace match and the score fits the recorded wall clock. Platform limits
take precedence over product defaults. The leaderboard publishes call signs
and a current-user indicator rather than subjects or workspace identifiers.

Keep gameplay simulation separate from canvas rendering and input. Records and
leaderboards fetch through their own APIs. The fixture stores share their
state across Next.js route bundles. Include the example in a generated
workspace with `--with-emberstorm`.
