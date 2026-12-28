import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { WebSocketServer, WebSocket } from 'ws';
import { createRoom, performAction, publicPlayers, setMovement, tickRoom } from './match.js';

const PORT=Number(process.env.PORT||3000);
const rooms=new Map();
const waiting=[];
const MAX_WAITING=100;
const QUEUE_TIMEOUT_MS=60000;
const httpServer=createServer((req,res)=>{
  if(req.url==='/health'){
    const body=JSON.stringify({ok:true,service:'neon-ascendant-arena',queued:waiting.length,rooms:rooms.size});
    res.writeHead(200,{'content-type':'application/json; charset=utf-8','cache-control':'no-store','access-control-allow-origin':'*'});res.end(body);return;
  }
  res.writeHead(404,{'content-type':'application/json; charset=utf-8'});res.end('{"error":"not_found"}');
});
const wss=new WebSocketServer({noServer:true,maxPayload:2048,perMessageDeflate:false});
function send(socket,message){if(socket.readyState===WebSocket.OPEN)socket.send(JSON.stringify(message))}
function finishRoom(room,winnerId,reason){if(!room||room.finishedNotified)return;room.finishedNotified=true;room.status='finished';const [a,b]=room.players;room.result={winnerId,score:{[a.id]:a.kills,[b.id]:b.kills},reason};for(const p of room.players){const outcome=winnerId===null?'draw':winnerId===p.id?'win':'loss';send(p.socket,{type:'result',outcome,reason,players:publicPlayers(room),score:room.result.score})}clearInterval(room.timer);rooms.delete(room.id);for(const p of room.players){p.socket.roomId=null;p.socket.playerId=null}}
function matchPlayers(a,b){const id=randomUUID();const room=createRoom(id,a,b);for(const p of room.players){p.socket.roomId=id;p.socket.playerId=p.id}
  rooms.set(id,room);for(const p of room.players){const opponent=room.players.find(x=>x.id!==p.id);send(p.socket,{type:'matched',roomId:id,playerId:p.id,opponent:opponent.name,players:publicPlayers(room),timeLeft:room.timeLeft})}
  let last=Date.now();room.timer=setInterval(()=>{const now=Date.now(),dt=Math.min(.1,(now-last)/1000);last=now;const result=tickRoom(room,dt);for(const p of room.players)send(p.socket,{type:'state',roomId:id,status:room.status,timeLeft:room.timeLeft,players:result.snapshot});if(result.finished&&room.status==='finished'){const winnerId=room.result?.winnerId??null;finishRoom(room,winnerId,room.result?.reason||'time')}},50);
}
function queuePlayer(socket,name){if(socket.queued||socket.roomId){send(socket,{type:'error',message:'Ya estás en la cola o en una partida.'});return}if(waiting.length>=MAX_WAITING){send(socket,{type:'error',message:'La cola está llena. Intenta de nuevo en unos minutos.'});return}const clean=String(name||'GHOST').replace(/[^\p{L}\p{N}_ -]/gu,'').trim().slice(0,18)||'GHOST';const player={id:randomUUID(),name:clean,socket,queuedAt:Date.now()};let rival;while(waiting.length&&!rival){const candidate=waiting.shift();candidate.socket.queued=false;candidate.socket.queueRecord=null;if(candidate.socket.readyState===WebSocket.OPEN)rival=candidate}if(rival)matchPlayers(rival,player);else{socket.queued=true;socket.queueRecord=player;waiting.push(player);send(socket,{type:'queued',position:waiting.length,timeoutSeconds:Math.floor(QUEUE_TIMEOUT_MS/1000)})}}
function leave(socket){if(socket.queued){const i=waiting.findIndex(p=>p.socket===socket);if(i>=0)waiting.splice(i,1);socket.queued=false;socket.queueRecord=null}const room=rooms.get(socket.roomId);if(room?.status==='active'){const remaining=room.players.find(p=>p.socket!==socket);finishRoom(room,remaining?.id||null,'forfeit')}}
httpServer.on('upgrade',(req,socket,head)=>{if(req.url!=='/ws'){socket.write('HTTP/1.1 404 Not Found\r\n\r\n');socket.destroy();return}wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws,req))});
wss.on('connection',socket=>{
  socket.messagesThisSecond=0;socket.rateWindow=Date.now();socket.queued=false;socket.roomId=null;socket.playerId=null;
  socket.on('message',raw=>{
    const now=Date.now();if(now-socket.rateWindow>=1000){socket.rateWindow=now;socket.messagesThisSecond=0}if(++socket.messagesThisSecond>40){send(socket,{type:'error',message:'Límite de mensajes excedido.'});socket.close(1008,'rate limit');return}
    let message;try{message=JSON.parse(raw.toString())}catch{send(socket,{type:'error',message:'Mensaje inválido.'});return}
    if(!message||typeof message.type!=='string')return;
    if(message.type==='join'){queuePlayer(socket,message.name);return}
    if(message.type==='leave'){leave(socket);send(socket,{type:'left'});return}
    const room=rooms.get(socket.roomId);if(!room||room.status!=='active'){send(socket,{type:'error',message:'No tienes una partida activa.'});return}
    if(message.type==='move'){setMovement(room,socket.playerId,message.x,message.y);return}
    if(message.type==='action'){if(!performAction(room,socket.playerId,message.action))send(socket,{type:'action-rejected',action:message.action});return}
  });
  socket.on('close',()=>leave(socket));socket.on('error',()=>leave(socket));
});
const queueSweep=setInterval(()=>{const now=Date.now();for(let i=waiting.length-1;i>=0;i--){const player=waiting[i];if(player.socket.readyState!==WebSocket.OPEN){waiting.splice(i,1);player.socket.queued=false;continue}if(now-player.queuedAt>=QUEUE_TIMEOUT_MS){waiting.splice(i,1);player.socket.queued=false;player.socket.queueRecord=null;send(player.socket,{type:'error',message:'No encontramos rival en un minuto. Puedes volver a buscar.'})}}},5000);
httpServer.listen(PORT,'0.0.0.0',()=>console.log(`NEON_ASCENDANT Arena listening on ${PORT}`));
process.on('SIGTERM',()=>{clearInterval(queueSweep);for(const room of rooms.values())clearInterval(room.timer);httpServer.close(()=>process.exit(0))});
