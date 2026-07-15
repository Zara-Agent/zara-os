# Zara OS (the phone/web app)

The web app version of Zara — a React PWA he can open on his phone. It talks to the same Zara on the Pi. Has the glowing orb, chat, and passkey login so nobody else can get in.

## How to read these docs

- This page is the map: what lives where, and which files matter most.
- Every file has its own page under `docs/`. Open the one you care about.
- Those pages are built straight from the code, so they can't go stale in silence — re-run `gen_docs.py` after a change and they update.

## Every folder (44 files)

### (top level)

- [`.gitignore`](docs/.gitignore.md)
- [`CONTRACT.md`](docs/CONTRACT.md.md)
- [`index.html`](docs/index.html.md)
- [`orb-dev.html`](docs/orb-dev.html.md)
- [`package-lock.json`](docs/package-lock.json.md)
- [`package.json`](docs/package.json.md)
- [`tsconfig.json`](docs/tsconfig.json.md)
- [`tsconfig.node.json`](docs/tsconfig.node.json.md)
- [`vite.config.ts`](docs/vite.config.ts.md)

### `public/`

- [`public/apple-touch-icon.png`](docs/public__apple-touch-icon.png.md)
- [`public/icon-192.png`](docs/public__icon-192.png.md)
- [`public/icon-512.png`](docs/public__icon-512.png.md)

### `src/`

- [`src/App.tsx`](docs/src__App.tsx.md)
- [`src/main.tsx`](docs/src__main.tsx.md)
- [`src/orb-dev.tsx`](docs/src__orb-dev.tsx.md)
- [`src/smoke.test.ts`](docs/src__smoke.test.ts.md)
- [`src/test-setup.ts`](docs/src__test-setup.ts.md)
- [`src/vite-env.d.ts`](docs/src__vite-env.d.ts.md)

### `src/hooks/`

- [`src/hooks/useAgentStore.ts`](docs/src__hooks__useAgentStore.ts.md)
- [`src/hooks/useChat.test.ts`](docs/src__hooks__useChat.test.ts.md)
- [`src/hooks/useChat.ts`](docs/src__hooks__useChat.ts.md)

### `src/lib/`

- [`src/lib/agents.test.ts`](docs/src__lib__agents.test.ts.md)
- [`src/lib/agents.ts`](docs/src__lib__agents.ts.md)
- [`src/lib/api.ts`](docs/src__lib__api.ts.md)
- [`src/lib/auth.test.ts`](docs/src__lib__auth.test.ts.md)
- [`src/lib/auth.ts`](docs/src__lib__auth.ts.md)
- [`src/lib/base64url.test.ts`](docs/src__lib__base64url.test.ts.md)
- [`src/lib/base64url.ts`](docs/src__lib__base64url.ts.md)
- [`src/lib/contract.ts`](docs/src__lib__contract.ts.md)
- [`src/lib/sse.test.ts`](docs/src__lib__sse.test.ts.md)
- [`src/lib/sse.ts`](docs/src__lib__sse.ts.md)

### `src/orb/`

- [`src/orb/BackgroundOrb.tsx`](docs/src__orb__BackgroundOrb.tsx.md)
- [`src/orb/Orb.tsx`](docs/src__orb__Orb.tsx.md)
- [`src/orb/OrbCanvas.tsx`](docs/src__orb__OrbCanvas.tsx.md)
- [`src/orb/color.test.ts`](docs/src__orb__color.test.ts.md)
- [`src/orb/color.ts`](docs/src__orb__color.ts.md)
- [`src/orb/geometry.test.ts`](docs/src__orb__geometry.test.ts.md)
- [`src/orb/geometry.ts`](docs/src__orb__geometry.ts.md)
- [`src/orb/orbs.css`](docs/src__orb__orbs.css.md)

### `src/ui/`

- [`src/ui/AgentGrid.test.tsx`](docs/src__ui__AgentGrid.test.tsx.md)
- [`src/ui/AgentGrid.tsx`](docs/src__ui__AgentGrid.tsx.md)
- [`src/ui/ChatDock.tsx`](docs/src__ui__ChatDock.tsx.md)
- [`src/ui/LoginGate.test.tsx`](docs/src__ui__LoginGate.test.tsx.md)
- [`src/ui/LoginGate.tsx`](docs/src__ui__LoginGate.tsx.md)
