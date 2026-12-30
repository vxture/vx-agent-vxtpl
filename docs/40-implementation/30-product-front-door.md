# Product entry and access

## Customer entry

The public landing page presents the product. In overview mode it links to
`/gate`; in direct mode it sends the visitor to the configured destination
through the same access boundary. Both use the product identity from
`public-entry-chrome.ts`.

The gate resolves access on the server. An admitted visitor goes directly to
the requested product route. Without a local session, a protected entry makes
one silent Accounts attempt with OIDC prompt=none. The return URL records
that attempt, so an interaction-required response presents the sign-in action
without repeating the round trip. The public call to action starts interactive
sign-in immediately. A missing workspace, subscription state or service error
gets its corresponding action through the shared Framework gate.

| Entry point | Responsibility |
| --- | --- |
| `app/framework/product-experience.ts` | Configured default path and realm navigation |
| `middleware.ts` | Preserve eligible deep links and route unsigned navigation to the gate |
| `app/gate/page.tsx` | Resolve access before rendering, then redirect or render the gate |
| `app/access/require-product-page.ts` | Check protected pages and retain their destination |
| `app/api/access/route.ts` | JSON access state for interactive consumers |
| `app/auth/session/route.ts` | Authenticated display metadata and shell snapshot |

Only validated local destinations can be carried through sign-in. Middleware
uses cookie presence as a routing hint. Each protected page and API verifies
its own access. Keep the gate, auth callbacks and APIs outside the middleware
redirect matcher.

## Account and workspace

Keep subjects and tenant/workspace IDs internal. Build person labels with
`displayNameFor` and `contactLineFor` from `app/auth/lib/display.ts`. Use the
registered organization short name where present and make its full name
available through the shell. Show the account verification label from the
session's verified, unverified or unknown state.

## Workforce entry

`/operations` uses workforce registration and its own session. The route
checks workforce entry access, then the requested operation's local grants.
Customer workspace selection and entitlements do not authorize workforce
actions. Local fixtures are available in development only unless mock behavior
is explicitly enabled by the deployment configuration.
