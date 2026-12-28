const SAVE_URL_KEY='neon-ascendant-arena-server';
const DEFAULT_SERVER_URL='https://neon-ascendant-arena.onrender.com';
const state={status:'idle',message:'Sin conexión a la Arena Online.',socket:null,playerId:null,players:[],timeLeft:0,roomId:null,result:null,lastInputAt:0};
function emit(){document.dispatchEvent(new CustomEvent('neon-arena-update',{detail:state}))}
function setStatus(status,message){state.status=status;state.message=message;emit()}
export function getOnlineArenaState(){return state}
export function savedArenaUrl(){try{return localStorage.getItem(SAVE_URL_KEY)||DEFAULT_SERVER_URL}catch{return DEFAULT_SERVER_URL}}
export function connectOnlineArena(serverUrl,nickname='GHOST'){
  if(['connecting','queued','matched'].includes(state.status)){setStatus(state.status,'Ya estás conectándote o dentro de una partida.');return false}
  const raw=String(serverUrl||DEFAULT_SERVER_URL).trim();if(!raw){setStatus('error','Falta la dirección del servidor de Arena Online.');return false}
  let url;try{url=new URL(raw)}catch{setStatus('error','La dirección del servidor no es válida.');return false}
  if(!['ws:','wss:','http:','https:'].includes(url.protocol)){setStatus('error','Usa una dirección HTTPS/WSS del servidor de Arena.');return false}
  if(location.protocol==='https:'&&['ws:','http:'].includes(url.protocol)){setStatus('error','La app está en HTTPS: el servidor necesita conexión WSS segura.');return false}
  if(url.protocol==='http:')url.protocol='ws:';if(url.protocol==='https:')url.protocol='wss:';if(!url.pathname.endsWith('/ws'))url.pathname=url.pathname.replace(/\/$/,'')+'/ws';
  try{localStorage.setItem(SAVE_URL_KEY,raw)}catch{}
  let socket;try{socket=new WebSocket(url)}catch{setStatus('error','No se pudo abrir el canal de Arena Online.');return false}
  state.socket=socket;state.result=null;state.roomId=null;state.playerId=null;state.players=[];setStatus('connecting','Conectando con Arena Online…');
  socket.addEventListener('open',()=>{if(state.socket!==socket)return;setStatus('queued','Conectado. Buscando rival…');socket.send(JSON.stringify({type:'join',name:String(nickname||'GHOST').replace(/[^\p{L}\p{N}_ -]/gu,'').trim().slice(0,18)||'GHOST'}))});
  socket.addEventListener('message',event=>{if(state.socket!==socket)return;let msg;try{msg=JSON.parse(event.data)}catch{return}
    if(msg.type==='matched'){state.playerId=msg.playerId;state.roomId=msg.roomId;state.players=msg.players||[];state.timeLeft=msg.timeLeft||120;setStatus('matched',`Rival encontrado: ${msg.opponent||'runner'}. ¡Primero a 3 bajas!`)}
    else if(msg.type==='state'){state.players=msg.players||[];state.timeLeft=msg.timeLeft||0;state.roomId=msg.roomId||state.roomId;setStatus(msg.status==='finished'?'result':state.status,msg.status==='finished'?'Duelo terminado.':`Duelo activo · ${Math.ceil(state.timeLeft)} s.`)}
    else if(msg.type==='result'){state.result=msg;state.players=msg.players||state.players;state.timeLeft=0;setStatus('result',msg.outcome==='win'?'¡Victoria!':msg.outcome==='draw'?'Empate.':'Derrota.');try{socket.close()}catch{}}
    else if(msg.type==='error'){setStatus('error',String(msg.message||'Error de Arena Online.'));try{socket.close()}catch{}}
  });
  socket.addEventListener('error',()=>{if(state.socket===socket)setStatus('error','No pude alcanzar ese servidor. Revisa la URL y que esté en línea.')});
  socket.addEventListener('close',()=>{if(state.socket!==socket)return;state.socket=null;if(!['result','error'].includes(state.status))setStatus('idle','La conexión se cerró. Puedes volver a buscar rival.')});
  return true;
}
export function leaveOnlineArena(){const socket=state.socket;state.socket=null;if(socket){try{if(socket.readyState===WebSocket.OPEN)socket.send(JSON.stringify({type:'leave'}));socket.close()}catch{}}state.playerId=null;state.players=[];state.timeLeft=0;state.roomId=null;state.result=null;setStatus('idle','Saliste de Arena Online.');}
export function sendArenaMovement(x,y){const now=performance.now();if(state.status!=='matched'||!state.socket||state.socket.readyState!==WebSocket.OPEN||now-state.lastInputAt<48)return;state.lastInputAt=now;state.socket.send(JSON.stringify({type:'move',x:Number.isFinite(x)?Math.max(-1,Math.min(1,x)):0,y:Number.isFinite(y)?Math.max(-1,Math.min(1,y)):0}))}
export function sendArenaAction(action){if(state.status!=='matched'||!state.socket||state.socket.readyState!==WebSocket.OPEN)return false;if(!['attack','dodge'].includes(action))return false;state.socket.send(JSON.stringify({type:'action',action}));return true}
