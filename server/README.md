# Arena Online server

Node.js 20+ WebSocket server for NEON_ASCENDANT's server-authoritative 1v1 arena.

## Run locally

```sh
npm install
npm test
npm start
```

The server listens on `PORT` (default `3000`), exposes `/health`, and accepts WebSocket clients at `/ws`. Set `PORT` through the environment when running behind a host such as Render.

## Test coverage

`npm test` runs unit tests for the match engine and integration tests against a temporary local server process. The integration suite checks the health endpoint, 404 handling, two-client matchmaking, initial authoritative state, and forfeit results. It binds an ephemeral localhost port and shuts the process down after the test run.

Do not use the in-memory matchmaking server as a persistent account, ranked season, tournament prize, or economy system: rooms and results are held in process memory and disappear when the service restarts.
