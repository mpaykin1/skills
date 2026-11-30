import {validGameId} from './protocol.mjs';
export function directoryURL(origin,gameId){
 if(!validGameId(gameId))throw Error('Invalid game');
 const u=new URL(origin);if(u.protocol!=='https:'||u.username||u.password||u.pathname!=='/'||u.search||u.hash)throw Error('Configured HTTPS directory origin required');
 return new URL(`/parties/main/${encodeURIComponent(gameId)}`,u);
}
export async function listPublicRooms({origin,gameId,request=fetch}){
 const r=await request(directoryURL(origin,gameId),{cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(4000)});
 if(!r.ok)throw Error('Directory unavailable');const data=await r.json();
 if(data.gameId!==gameId||!Array.isArray(data.rooms)||data.rooms.length>128)throw Error('Invalid directory response');
 return data.rooms.filter(p=>p&&typeof p.roomId==='string'&&/^[-_a-zA-Z0-9]{1,128}$/.test(p.roomId)&&p.protocol===1&&p.capacity===4&&Number.isInteger(p.players)&&p.players>0&&p.players<4).map(p=>({roomId:p.roomId,players:p.players,capacity:4,protocol:1}));
}
// Only trusted preconfigured Colyseus client; directory returns IDs, never endpoints or credentials.
export async function joinListedRoom({social,client,gameId,roomId,...options}){
 if(!validGameId(gameId)||typeof roomId!=='string'||!/^[-_a-zA-Z0-9]{1,128}$/.test(roomId))throw Error('Invalid room');
 return social.openAccountRoom({...options,client,gameId,roomId,matchmaking:true});
}
