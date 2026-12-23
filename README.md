# Spin the Duck

## Testing the multiplayer prototype

Install dependencies with `npm install`, then start the server and client in
separate terminals from the project root:

```sh
npm run dev:server
```

```sh
npm run dev
```

Open the Vite URL (normally `http://localhost:5173`) in two browser tabs. In
each tab, join the same room. Each player selects a card and clicks **Confirm
card**. Once both submit, the server resolves the cards in join order and
displays the resulting spin. The prototype starts spin at 1 and plays one round;
refresh both tabs to start again. A player disconnecting ends the game, and both
players must refresh to start over. Additional people can join the room to chat,
but only the first two play.

Run `npm test` to check the multiplayer round automatically.

The sample cards live in `apps/server/src/game/baseDeck.ts`, and their effect
logic lives in `apps/server/src/game/cardEffects.ts`. The `"reveal"` effect is
not implemented yet. Each player receives only their own hand; submitted cards
are shown to both players after resolution.

You can also send chat messages in the room. Refresh a tab to switch rooms.
In development, the server address defaults to `http://localhost:3001` and can
be changed on the page. If you change the server port or client origin, set
`PORT` and `CLIENT_URL` for the server and `VITE_SERVER_URL` for Vite as needed.

## Deploying to Render

The website and game server run together in one Render web service. Players
connect automatically; they do not need to enter a server address.

1. Commit and push this project to a Git repository hosted on GitHub (or another
   Git provider supported by Render).
2. In [Render](https://dashboard.render.com/), choose **New > Web Service** and
   connect the repository and branch.
3. Use these settings:
   - **Language:** Node
   - **Root Directory:** leave blank if this `package.json` is at the repository root
   - **Build Command:** `npm ci --include=dev && npm run build`
   - **Start Command:** `npm start`
   - **Environment variable:** `NODE_ENV` = `production`
   - **Instance type:** Free for testing
4. Deploy and share the resulting `https://...onrender.com` URL. Open it in two
   tabs or on two devices and join the same room.

Do not set `VITE_SERVER_URL` for this combined deployment: the client connects
to the same origin that serves the website. Use one server instance; rooms are
stored in its memory and disappear on restart or deployment. Free instances
sleep when idle and may take about a minute to wake. There is no authentication,
so this prototype is for testing with trusted players.

## React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `tsrs` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.
