# Emberstorm implementation

| Component | Responsibility |
| --- | --- |
| `play/` | Fullscreen deck, countdown, canvas, controls and history panels |
| `game/engine.ts` | Deterministic simulation, movement and collision |
| `game/rules.ts` | Entitlement-based quota, history windows and score validation |
| `game/read-context.ts` | Daily attempts and personal bests for the verified player |
| `game/store.ts`, `game/prisma-store.ts` | Local fixture and PostgreSQL implementations |
| `api/game/` | Caller checks, start/finish events, reads and usage recording |

Quota is recorded at start. A finish updates the run only when its owner and
workspace match and the score fits the recorded wall clock. Platform limits
take precedence over product defaults. The leaderboard publishes call signs
and a current-user indicator rather than subjects or workspace identifiers.

A finish retry with the same score acknowledges the stored result. A different
score for the same finished run returns 409. The finish response confirms the
score and outcome even if a personal-best query fails. If either best field is
unavailable, the response omits it and the deck keeps the displayed value.

The protected deck renders the daily quota and best scores from the same
server request as its page admission check. The quota and both score reads
start together. The browser reads `/api/game` only if the initial summary
is unavailable. The API, records, leaderboard, start and finish operations
resolve their own current authorization.

Keep gameplay simulation separate from canvas rendering and input. Records and
leaderboards fetch through their own APIs. The fixture stores share their
state across Next.js route bundles. Include the example in a generated
workspace with `--with-emberstorm`.
