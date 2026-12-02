/* Architecture construction supervisor — no second clock or renderer. */
(function(root){'use strict';
function mount({panel,read,command}){
 const buttons=[...panel.querySelectorAll('button[data-command]')],bar=panel.querySelector('progress'),label=panel.querySelector('[role=status]');
 let previous='';
 function sync(){const s=read();const state=s.state;const phase=s.repair.phase;const waiting=s.queued;const key=[state,phase,waiting,s.started,s.visible,s.repairQueued].join(':');if(key===previous)return;previous=key;
  for(const b of buttons){const id=b.dataset.command;const allowed=id==='build'?!s.started:id==='damage'?state==='complete'&&phase==='intact'&&!waiting:id==='repair'?phase==='damaged'&&!s.repairQueued:false;b.disabled=!allowed;b.setAttribute('aria-pressed',String(id==='build'&&s.started&&state!=='complete'||id==='damage'&&waiting||id==='repair'&&s.repairQueued&&phase!=='intact'));}
  bar.value=s.visible;bar.max=s.total;bar.dataset.phase=phase;
  label.textContent=waiting?'Ожидание выхода жителя':phase==='falling'?'Падение фрагментов':phase==='damaged'?'Ожидает восстановления':phase==='repairing'?'Восстановление':state==='complete'?'Дом готов':s.started?'Строительство':'Ожидает строительства';
  panel.dataset.phase=phase;panel.dataset.waiting=String(waiting);
 }
 for(const b of buttons){b.addEventListener('click',e=>{e.stopPropagation();if(!b.disabled){command(b.dataset.command);sync();}});b.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter')e.stopPropagation()});}
 sync();return Object.freeze({sync});
}
root.MetaArchitectureHUD=Object.freeze({mount});})(globalThis);
