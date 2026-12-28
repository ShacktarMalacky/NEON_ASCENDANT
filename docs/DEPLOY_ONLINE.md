# Desplegar Arena Online

El duelo multijugador necesita el cliente web en HTTPS y un proceso Node persistente con WebSocket (WSS). El código no se debe subir a un hosting de archivos estáticos como si fuera servidor: abre el ZIP completo y publica la carpeta `server/` como servicio Node.

## Render Blueprint
1. Sube el proyecto completo a un repositorio GitHub bajo tu cuenta. Asegúrate de incluir el `render.yaml` que está en la raíz, `server/package.json`, `server/src/` y `server/test/`.
2. En Render, crea un **Blueprint** y conecta ese repositorio. Render leerá `render.yaml`, instalará `ws` dentro de `server/`, levantará Node con `npm start` y verificará `/health`.
3. Espera a que el servicio muestre Healthy y copia su URL HTTPS, por ejemplo `https://neon-ascendant-arena.onrender.com`.
4. Sirve el frontend desde el mismo repositorio con Netlify, Vercel o GitHub Pages. Las configuraciones de Netlify y Vercel ya permiten `wss:` en Content Security Policy.
5. Abre **Perfil → Duelo online 1v1** en el juego, pega la URL HTTPS del backend y pulsa **Buscar rival**. La otra persona debe hacer lo mismo contra el mismo servidor.

El plan gratuito de un hosting puede dormir tras inactividad, así que la primera conexión puede tardar. Las salas y la cola son memoria de proceso: despliega una sola instancia; reiniciarla borra las partidas y la cola. No uses una ronda en curso como resultado de torneo con premio: todavía no hay cuentas verificadas, base de datos, tabla Elo/ranking persistente ni moderación.

## Ejecutar y probar localmente
Con Node.js 20 o superior:

```sh
cd server
npm install
npm test
npm start
```

El servicio local muestra `http://localhost:3000/health` y WebSocket `ws://localhost:3000/ws`. El modo web con página `https://` requiere la versión segura WSS del servicio; navegadores no permiten mezclar HTTPS y WS sin cifrar.
