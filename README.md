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

## What is real

| Screen | Data |
| --- | --- |
| Sites (ownership), DNS check, Audit log, Themes | Real. DNS is looked up live through Cloudflare and Google. |
| Rules | Your choices are saved, but nothing enforces them yet. |
| Findings, Live traffic, Servers | Sample data from `src/lib/sample.ts`, labelled on every screen. Hide it in Settings. |

There is no Aegis API yet, so everything is kept in the browser's local storage (`src/lib/store.ts`).

**The ownership check runs in the browser. It is not a security control yet:** anyone can edit their own
local storage. Before Aegis acts on a site, a server must create the token and look up
`_aegis-challenge.<domain>` itself. `src/lib/ownership.ts` describes the record.

## Themes

`src/lib/theme.ts` holds the visitor's choices and the accent colours. `src/index.css` holds the light and
dark palettes. The script in `index.html` applies the saved theme before the first paint.

## Deploy

Every push to `main` publishes to GitHub Pages. DNS: `CNAME` record `shield` -> `anoneurxhost.github.io`.
