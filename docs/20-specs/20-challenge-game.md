# Emberstorm

Emberstorm is the optional challenge at `/play`. Move with the arrow keys in a
fixed arena and survive the incoming bullets. A hit ends the run. Surviving
20 seconds qualifies the score and the run continues until a hit. The server
issues the seed. The canvas scales the logical arena to the available space.

The deck keeps daily attempts and personal bests in the header. The side rails
show records and the leaderboard. Starting a run folds the rails and the
result reopens them.

## Entitlement

| Tier | Access |
| --- | --- |
| Free | Play with a daily limit of ten attempts by default |
| Starter | Unlimited attempts and the ten latest finished runs in the current season |
| Pro and above | Season history, daily trend and leaderboard |

The limit resets at midnight UTC. The platform limit
`vxtpl.game.runs_per_day` takes precedence over the default. The start endpoint
consumes one attempt and records the `vxtpl.game.runs` metric.

## Records

Seasons use UTC calendar quarters and the run's finish time. The current
season supplies the podium, record list and trend. The record list has a
maximum of 100 rows. The header shows season and all-time bests. The two
leaderboards show up to 100 players each using derived call signs.

A run can be finalized once by its original subject in its workspace. The
finish endpoint accepts whole-millisecond scores from 0 to 600000 and checks
them against the server-observed elapsed time with three seconds of slack.

See the [implementation guide](../40-implementation/40-challenge-game.md)
for the engine, API and persistence modules.
