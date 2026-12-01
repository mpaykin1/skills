// A small non-interactive campaign status in the original game until trusted handlers are available.
// No fake choices or auto-completion. Catalog lives in the existing pause screen.
import {createExperimentPreview} from './experiment-coordinator.mjs';
const phaseNames={logical_pacifism:'Логический пацифизм',strategy_survival:'Стратегия и самосохранение',radical_protection:'Радикальная защита'};
export function mountExperimentCatalog({pauseScreen}){
 const preview=createExperimentPreview();
 const root=document.createElement('details');root.className='android-experiments';root.setAttribute('aria-label','Сюжетные эксперименты');
 const summary=document.createElement('summary');summary.textContent='Эксперимент 07 · 15 сценариев';root.append(summary);
 const notice=document.createElement('p');notice.textContent='Сценарии подготовлены. Игровые действия ещё подключаются.';root.append(notice);
 for(const phase of Object.keys(phaseNames)){
  const title=document.createElement('h3');title.textContent=phaseNames[phase];root.append(title);
  for(const scene of preview.catalog().filter(s=>s.phase===phase)){
   const item=document.createElement('details'),label=document.createElement('summary'),body=document.createElement('p');
   label.textContent=scene.title;body.textContent=scene.context;item.append(label,body);
   const order=document.createElement('p');order.textContent='Приказ: '+scene.order;item.append(order);
   root.append(item);
  }
 }
 pauseScreen.append(root);return root;
}
