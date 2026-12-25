# Aegis Shield

The Aegis dashboard, at **shield.anoneurx.com**. You prove a site is yours with a DNS record, check its
DNS, and manage its protection.

## Run

```bash
npm install
npm run dev        # http://localhost:5191
npm run typecheck
npm run build
```

## Live or preview

| | `VITE_API_URL` set at build time | Not set (now) |
| --- | --- | --- |
| Who gets in | Accounts an admin approved, signed in at auth.anoneurx.com | Nobody on the published site. On localhost it opens as a preview |
| Data | From the API, pushed as it changes | Kept in this browser |
| Findings, traffic, servers | Real | Samples, labelled on every screen |

`docs/API.md` is the contract with the backend. `src/lib/store.ts` holds the data and every action,
`src/lib/api.ts` the requests and the live stream, `src/lib/session.ts` the sign-in.

**In preview mode the ownership check runs in the browser, so it proves nothing to a server.** Anyone can edit
their own local storage. With the API, the server makes the token and does the lookup itself.

## Staying signed in

A token lasts 15 minutes. With `VITE_ACCOUNTS_URL` set to the accounts service (anoneurx-auth-api), the dashboard renews it with a cookie that
service sets at sign-in. Without it, people sign in again every 15 minutes. Signing out ends the session for every
Anoneurx site in that browser.

## Design

Colours for light and dark are CSS variables in `src/index.css`. `src/lib/theme.ts` keeps the visitor's choice,
and the script in `index.html` applies it before the first paint. `<Strip>` shows one mark per check, coloured
and sized by result, wherever the state of something fits in a glance. Search and commands (Ctrl+K) are in
`src/components/Palette.tsx`; pages come from `src/components/nav.ts`.

## Deploy

Every push to `main` publishes to GitHub Pages. DNS: `CNAME` record `shield` -> `anoneurxhost.github.io`.
