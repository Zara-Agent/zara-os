# zara-os

The web front end for Zara: a React progressive web app (PWA) you can open on a phone or desktop. It shows the glowing orb, a chat view, and passkey sign-in, and talks to the same Zara backend as the Telegram and Discord bots.

This repository is **front end only**. The backend is the Zara gateway (see [Zara-Agent](https://github.com/Zara-Agent/Zara-Agent) and [Zara-Desktop](https://github.com/Zara-Agent/Zara-Desktop)), reached at `/api/*`.

## Stack

React 19, TypeScript, Vite, `vite-plugin-pwa`, Vitest and Testing Library.

## Run it

```bash
npm install
npm run dev        # Vite dev server; /api is proxied to http://localhost:8079
npm run build      # type-check, then production build into dist/
npm run preview    # serve the production build locally
npm test           # run the test suite once (npm run test:watch to watch)
```

Start the Zara web backend first, or the chat will have nothing to talk to. In development Vite proxies `/api` to `http://localhost:8079` (see `vite.config.ts`).

## Layout

| Path | What lives there |
|---|---|
| `src/App.tsx`, `src/main.tsx` | App shell and entry point |
| `src/orb/` | The animated orb |
| `src/hooks/` | React hooks (chat, session, streaming) |
| `src/lib/contract.ts` | **Every** endpoint path, request and response type, and the SSE event catalogue |
| `public/` | Static assets and PWA icons |
| `CONTRACT.md` | The backend contract, written for anyone porting or replacing the front end |
| `DOCS.md`, `docs/` | A page per file, generated from the code |

## Replacing or porting the UI

Depend on exactly one module: [`src/lib/contract.ts`](src/lib/contract.ts). Nothing else in the app should hard-code an `/api/...` path. [CONTRACT.md](CONTRACT.md) lists the endpoints at a glance.

## Security notes

- Sign-in uses WebAuthn passkeys. Keep the backend behind HTTPS in production.
- No secrets belong in this repository; the front end holds none.

## License

MIT, see [LICENSE](LICENSE).
