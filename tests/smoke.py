from html.parser import HTMLParser
from pathlib import Path
import json
import re

ROOT = Path(__file__).resolve().parents[1]
class Page(HTMLParser):
    def __init__(self):
        super().__init__(); self.ids=[]; self.sources=[]; self.styles=[]
    def handle_starttag(self, tag, attrs):
        a=dict(attrs)
        if 'id' in a:self.ids.append(a['id'])
        if tag=='script' and a.get('src'):self.sources.append(a['src'])
        if tag=='link' and a.get('rel')=='stylesheet':self.styles.append(a.get('href'))

page=Page();page.feed((ROOT/'index.html').read_text())
assert len(page.ids)==len(set(page.ids)), 'IDs HTML duplicados'
for source in page.sources:assert (ROOT/source).is_file(), f'Script faltante: {source}'
for href in page.styles:assert (ROOT/href).is_file(), f'CSS faltante: {href}'
for js in ROOT.rglob('*.js'):
    source=js.read_text()
    for spec in re.findall(r"from\s*['\"]([^'\"]+)['\"]", source):
        if spec.startswith('.'):
            assert (js.parent/spec).resolve().is_file(), f'Import local faltante en {js}: {spec}'
for path in ['src/core/state.js','src/data/content.js','src/systems/game.js','src/systems/world.js','src/systems/online-arena.js','src/ui/panels.js','src/main.js','sw.js','server/src/index.js','server/src/match.js','server/test/match.test.js','server/package.json','render.yaml']:
    assert (ROOT/path).is_file() and (ROOT/path).stat().st_size>30, f'Módulo ausente/vacío: {path}'
manifest=json.loads((ROOT/'manifest.webmanifest').read_text())
for icon in manifest['icons']:
    assert (ROOT/icon['src'].removeprefix('./')).is_file(), f'Icono faltante: {icon["src"]}'
content=(ROOT/'src/data/content.js').read_text();game=(ROOT/'src/systems/game.js').read_text()
for name in ['QUESTS','ITEMS','SKILLS','RECIPES','FACTIONS','NPCS','DISPATCHES']:assert f'export const {name}' in content, f'Datos de juego faltantes: {name}'
for token in ['attack','dodge','craft','learn','acceptQuest','acceptDispatch','claimDispatch','advanceDispatch','chooseFaction','localStorage']:
    assert token in game or token in (ROOT/'src/core/state.js').read_text(), f'Sistema faltante: {token}'
world=(ROOT/'src/systems/world.js').read_text(); game=(ROOT/'src/systems/game.js').read_text(); ui=(ROOT/'src/ui/panels.js').read_text()
assert 'blockedAt' in world and 'blockedAt(g.world' in game, 'colisión de edificios no integrada'
assert 'world.crowd' in world and 'drawVehicle' in world and 'drawStall' in world, 'ambientación animada incompleta'
assert 'pledgedFaction' in game and 'pledgedFaction' in ui, 'pacto de facción sin estado visible'
assert 'finishQuest(id)' in ui and 'progress[id]>=3' in ui, 'cobro de contrato no validado por objetivo'
assert 'pulse: 0' in (ROOT/'src/core/state.js').read_text(), 'arma inicial duplicada en inventario'
state=(ROOT/'src/core/state.js').read_text(); panels=(ROOT/'src/ui/panels.js').read_text()
assert "dispatch: { active: null, progress: {}, completed: [] }" in state, 'estado inicial de operaciones faltante'
assert 'dispatchProgress' in state and "case'dispatch'" in panels, 'migración de guardado o panel de operaciones faltante'
assert 'data-action="accept-dispatch"' in panels and 'data-action="claim-dispatch"' in panels, 'operaciones sin aceptar/cobrar en la interfaz'
assert "advanceDispatch('kill',e.kind,1)" in game and "advanceDispatch('salvage',null,e.scrap)" in game and "advanceDispatch('craft',id,1)" in game, 'objetivos secundarios desconectados de las acciones'
assert 'ARENA_WAVES' in game and 'export function startArena()' in game and 'export function stopArena()' in game, 'inicio/cancelación de arena faltante'
assert 'arenaKill(e)' in game and 'tickArena(dt)' in game and 'finishArena(true)' in game and 'timeLeft' in game, 'rondas o temporizador competitivo desconectado'
assert "arenaRunId!==run.id" in game and 'bestScore' in game and 'ledger.history' in game, 'registro de puntuación y limpieza de enemigos faltantes'
assert 'arenaPanel(g)' in panels and "case'arena'" in panels and 'startArena,stopArena' in panels, 'interfaz de Arena sin acciones del juego'
assert 'arenaHistory' in state and "arena: { bestScore: 0, runs: 0, wins: 0, history: [] }" in state, 'récord no persistente o migración faltante'
assert 'neon-ascendant-static-v3' in (ROOT/'sw.js').read_text() and 'src/systems/online-arena.js' in (ROOT/'sw.js').read_text(), 'cache PWA no incluye el cliente online actualizado'
online=(ROOT/'src/systems/online-arena.js').read_text(); server=(ROOT/'server/src/index.js').read_text(); match=(ROOT/'server/src/match.js').read_text()
assert 'new WebSocket(url)' in online and 'sendArenaAction' in online and 'online-arena' in panels, 'cliente WebSocket o acceso al modo online faltante'
assert 'arena-hud' in (ROOT/'index.html').read_text() and "put('arena-score'" in panels, 'HUD de marcador online faltante'
assert "connect-src 'self' https: wss:" in (ROOT/'netlify.toml').read_text() and "connect-src 'self' https: wss:" in (ROOT/'vercel.json').read_text(), 'CSP bloquea la conexión WebSocket alojada'
for token in ['queuePlayer','matchPlayers','finishRoom','/health','maxPayload:2048','messagesThisSecond']:
    assert token in server, f'backend online falta {token}'
for token in ['setMovement','performAction','tickRoom','TARGET_KILLS','timeLeft','invulnerable']:
    assert token in match, f'reglas autoritativas faltantes: {token}'
assert "sendArenaMovement(l?x/l:0,l?y/l:0)" in game and "sendArenaAction('attack')" in game and "sendArenaAction('dodge')" in game, 'controles del jugador no conectados al servidor'
assert 'world.rivals' in world and 'onlineArena' in world, 'representación/aislamiento del PvE en partida online faltante'
workflow=(ROOT/'.github/workflows/test.yml').read_text()
for token in ['actions/setup-node@v4','npm test','python3 tests/smoke.py','scripts/build_static.py']:
    assert token in workflow, f'CI no verifica {token}'
print('NEON_ASCENDANT smoke OK: integración, backend autoritativo y cliente de Arena Online verificados.')
