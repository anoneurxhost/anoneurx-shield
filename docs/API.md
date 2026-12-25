# Aegis API

What the dashboard expects from the backend. Data shapes are in `src/lib/types.ts`.

- Base: `VITE_API_URL` + `/aegis`. Every request carries `Authorization: Bearer <JWT>` from the accounts API.
- Success: `{ "success": true, "data": ... }`. Error: a 4xx or 5xx status with `{ "success": false, "message": "..." }`.
  The message is shown to the visitor, so write it for them.
- `401` makes the dashboard renew the token and ask once more, then signs the visitor out. Use it only for a missing, invalid or expired token.
- `403` on `GET /events` means the account has no permission. Add `"asked": true` to the body when it has already asked.
- Every object belongs to one account. Answer `404`, not `403`, for someone else's id.

## Requests

| Request | Body | Returns | Notes |
| --- | --- | --- | --- |
| `POST /sites` | `{ domain }` | `Site` | Finds the zone and nameservers, makes the token. The same domain twice returns the existing site. |
| `DELETE /sites/:id` | | | Also deletes its rules. |
| `POST /sites/:id/verify` | | `{ state: "verified" }`, `{ state: "wrong", found }` or `{ state: "missing", wait }` | Looks up the record now. While a site isn't verified, the server keeps looking by itself (for 7 days). |
| `POST /sites/:id/scan` | | `Site` | `409` unless verified. Sends `scan.progress` while it runs. |
| `PUT /sites/:id/rules` | `{ env, rule, on }` | | Passed on to the site's servers. |
| `PUT /findings/:id/approval` | `{ approved }` | `Finding` | Approving opens a pull request. Later, `finding` carries `pullRequest`. |
| `PUT /findings/:id/assignee` | `{ assignee }` | `Finding` | A name from `people`, or null. |
| `POST /servers/enroll` | | `{ command, expiresAt }` | The command holds a one-time key. Store only its hash. |
| `DELETE /servers/:id` | | | The agent's key stops working at once. |
| `POST /repos/connect` | | `{ url }` | A `https://github.com` address where the visitor installs the GitHub app. Comes back to `/findings`. |
| `DELETE /repos/:id` | | | Also deletes its findings. |
| `DELETE /data` | | | Deletes everything Aegis holds for the account. Sends a new `snapshot`. |

## Permission

The dashboard is private. An account needs permission before any request except `POST /access` works; everything
else answers `403`. Check it on every request, and close the account's open streams when it is taken away.
The first admin is set in the server's configuration, never from the dashboard.

| Request | Who | Body | Returns |
| --- | --- | --- | --- |
| `POST /access` | Any signed-in account | | Nothing. Asking twice is fine. |
| `PUT /members/:id` | Admins | `{ allowed }` | `Member`. Refuse for admins. |

Admins get everyone in `snapshot.members` and a `member` event for each new request or change. For others
`members` is empty and no `member` events are sent.

## Live stream

`GET /events` answers with `text/event-stream` and stays open. The first event is always `snapshot`, so a client
that reconnects is never out of date. Then each change is sent to every open stream of the account, including
the one that caused it.

| Event | Data |
| --- | --- |
| `snapshot` | `Snapshot`: everything, with the log and recent requests newest first |
| `site`, `repo`, `finding`, `server`, `member` | The whole new object |
| `site.removed`, `repo.removed`, `finding.removed`, `server.removed`, `member.removed` | `{ id }` |
| `scan.progress` | `{ siteId, done }`, `done` counts finished checks |
| `rules` | The changed keys only, `{ "siteId\|env\|ruleId": true }` |
| `traffic` | `{ blocked, requests }`, at most once a second |
| `hit` | One `Hit`. Drop some when there are more than about 10 a second. |
| `log` | One new `LogEntry` |

Send a comment line or any event at least every 25 seconds. After 60 seconds of silence the client reconnects.

## Ownership record

TXT at `_aegis-challenge.<domain>` with the value `aegis-verify=<token>`. The token is 32 hex characters from a
secure random source. The server must do this lookup itself and never trust the browser's result. Ask more
than one resolver, and check again before acting on a site, because domains change owners.

## Rules

Ids: `traversal`, `sqli`, `xss`, `bruteforce` (on by default), `rate`, `patterns` (off by default).
Environments: `Production`, `Staging`.
