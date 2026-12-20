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
The default server address is `http://localhost:3001`. If you change the server
port or client origin, set `PORT` and `CLIENT_URL` for the server and
`VITE_SERVER_URL` for Vite as needed.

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
