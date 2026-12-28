# Architecture and trust boundaries

## Browser application
`src/core/state.js` is the local save/state source, `src/data/content.js` contains authored game content, `src/systems/world.js` generates and draws the local simulation, `src/systems/game.js` runs input/combat/progression/economy, and `src/ui/panels.js` draws the menus. ES modules are loaded from `index.html`. No external library or build step is required.

## What local storage means
Game state, currency, inventory, NPC interactions and enemy outcomes run in the player's browser. A user can edit localStorage or the client code. This cannot be used to securely store accounts, paid currency, competitive PvP outcomes, cross-player markets or authoritative progression.

## Competition mode boundary

The local Practice Arena is a solo score-attack mode with three waves and a local-only record. Arena Online is a separate 1v1 mode: a Node WebSocket service owns rooms, movement, energy, cooldowns, hit checks, damage, deaths, respawns and match results. The client only sends movement/action intents and renders server snapshots. Anonymous match records are not persisted across server restarts; no online ranking or prize eligibility is claimed.

## Online MMORPG boundary
The Arena backend lives under `server/` and can be run with Node 20+. The static game and this backend must both be hosted; matchmaking will not work until the backend is deployed and its HTTPS URL is entered in the client. It currently has no accounts, persistent leaderboard, chat, database, moderation or anti-cheat beyond authoritative match rules and message limits. Do not treat anonymous client names or local story saves as verified identity/progression.
