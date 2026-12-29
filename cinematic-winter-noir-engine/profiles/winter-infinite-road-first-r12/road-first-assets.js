// New original-stock central donors stay outside the road reservation and are
// independent of pending/ready plan arrival. Side donors follow admitted geometry.
function createWinterRoadFirstAssets(base,old,domain,protos,createPlanner){
 if(typeof createPlanner!=='function')throw Error('actual source planner required');
 const fresh=createPlanner({...base,height:domain.height},protos,{reserveSide:domain.side,extraClear:domain.reserved});
 const layout=c=>domain.has(c)?fresh.layout(c):old.layout(c),adjust=(c,o,x,y)=>domain.has(c)?fresh.adjust(c,o,x,y):old.adjust(c,o,x,y);
 return {...old,layout,adjust,fresh};
}
if(typeof module!=='undefined')module.exports={createWinterRoadFirstAssets};
