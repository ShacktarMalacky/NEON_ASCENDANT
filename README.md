# NEON_ASCENDANT — SPCK + Arena Online

RPG cyberpunk de acción para navegador y Android. El juego de historia sigue funcionando localmente; el paquete añade matchmaking **1v1 en tiempo real** con un servidor autoritativo independiente, además del modo de práctica contra drones.

## SPCK y modo local
1. Importa la carpeta `NEON_ASCENDANT` del ZIP SPCK.
2. Abre `index.html` y ejecútalo con **Preview** mediante el servidor local de SPCK.
3. WASD/flechas mueven; Espacio ataca; Shift esquiva. En móvil usa el joystick y los botones táctiles.
4. Abre **Perfil → Duelo online 1v1** (también tecla 8) para la Arena Online; **Práctica competitiva** es el modo individual.

## Arena Online 1v1
- Emparejamiento automático: dos jugadores por sala.
- Duelo de hasta 120 segundos; gana quien consiga 3 bajas primero. Si se acaba el tiempo, gana quien tenga más.
- Movimiento, límites, energía, ataques direccionales, esquiva, invulnerabilidad, daño y reaparición se calculan en el servidor; no se confían al cliente.
- La conexión del juego necesita WSS cuando la web está en HTTPS. El campo de la Arena acepta la URL HTTPS del servicio (por ejemplo `https://tu-servicio.onrender.com`) y la convierte al endpoint WSS `/ws`.
- Si el rival se desconecta, el otro gana por abandono. Hay límite de mensajes y tamaño para los paquetes WebSocket.

### Levantar y probar el servidor
Desde la carpeta `server/`, con Node.js 20 o superior:

```sh
npm install
npm test
npm start
```

La comprobación de salud local queda en `http://localhost:3000/health`. Para desplegarlo, conecta el repositorio completo a Render con el blueprint `render.yaml` de la raíz. Guía paso a paso: `docs/DEPLOY_ONLINE.md`. Luego pega en la Arena la URL HTTPS que Render entregue. **Este paquete contiene el cliente y el backend, pero todavía no hay servidor publicado**, así que el matchmaking online arrancará cuando despliegues el backend y sirvas el cliente por HTTPS.

## Funciones del juego local
- Distrito Canvas 2D con edificios, peatones, puestos, tráfico, minimapa, ciclo horario y lluvia.
- Combate e IA local, contratos, operaciones secundarias, experiencia, facciones, inventario, equipo, habilidades, crafting y mercado.
- Modo de práctica de tres rondas con récord individual local; no es clasificación online.
- Guardado versionado del navegador e importación/exportación de la partida. Los perfiles online y el ranking persistente todavía no están implementados.

## Límites actuales del online
La Arena Online es un duelo 1v1 con apodos anónimos y matchmaking en memoria. No tiene cuentas, ranking permanente, chat, pagos ni progresión compartida; el reinicio del servidor vacía la cola y las salas. El guardado local del modo historia no es una identidad o progreso verificado por el servidor. No uses el récord local para premios.

## Archivos importantes
- `src/systems/online-arena.js`: WebSocket client, cola, estado del duelo y acciones.
- `server/src/index.js`: health endpoint, matchmaking, salas, límites y WebSocket server.
- `server/src/match.js`: reglas de partida autoritativas y deterministas.
- `server/test/match.test.js`: pruebas Node del movimiento, cooldowns, esquiva y victoria.
- `src/systems/game.js`, `src/systems/world.js`: juego, controles y representación de rivales.
- `tests/smoke.py`: pruebas de estructura, migración de guardados e integración.

Para la app de historia no hace falta Node ni instalar paquetes. Node solo se necesita para el backend y sus pruebas.
