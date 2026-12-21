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
| Sign-in | Required, at auth.anoneurx.com | None |
| Data | From the API, pushed as it changes | Kept in this browser |
| Findings, traffic, servers | Real | Samples, labelled on every screen |

`docs/API.md` is the contract with the backend. `src/lib/store.ts` holds the data and every action,
`src/lib/api.ts` the requests and the live stream, `src/lib/session.ts` the sign-in.

**In preview mode the ownership check runs in the browser, so it proves nothing to a server.** Anyone can edit
their own local storage. With the API, the server makes the token and does the lookup itself.

## Themes

`src/lib/theme.ts` holds the visitor's choices and the accent colours. `src/index.css` holds the light and
dark palettes. The script in `index.html` applies the saved theme before the first paint.

## Deploy

Every push to `main` publishes to GitHub Pages. DNS: `CNAME` record `shield` -> `anoneurxhost.github.io`.
