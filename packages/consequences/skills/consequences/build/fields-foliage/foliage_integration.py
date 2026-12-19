"""One atlas pass: real tree choices + Hybrid Foliage and preserved v2.8 save import."""
def integrate(data,s,shell,module,once,D):
 t='runtime/tree-vitality.mjs';data[t]=(D/'tree-vitality.mjs').read_text()
 key='runtime/early-actions.mjs'
 r="import {TREE_WATER_COST,treeActionAvailable} from './tree-vitality.mjs';\n"+data[key]
 r=once(r,"const early={","""const early={
 tree_dry:def('resources','water','delta','tree_dry',[o('tree')],{neutral:true,delta:{},resource:'tree_dry'}),
 tree_water:def('resources','water','delta','tree_water',[o('tree')],{neutral:true,delta:{water:-TREE_WATER_COST},resource:'tree_water'}),""")
 r=once(r,"export function availableWithResources(p,d){","""export function availableWithResources(p,d){
 if((d.resource==='tree_dry'||d.resource==='tree_water')&&!treeActionAvailable(p,d.resource))return false;""")
 r=once(r,"export const EARLY_LORE=Object.freeze({","""export const EARLY_LORE=Object.freeze({
 tree_dry:['Прошёл сухой день.','Без полива листья меняют цвет и опадают.'],
 tree_water:['Вода дошла до корней.','Крона постепенно восстанавливается.'], """)
 # Fruit availability follows actual canopy, not a throwaway dialogue. A severe drought
 # removes the action and real watering reopens it. Legacy fruit history remains valid.
 r=once(r,"import {TREE_WATER_COST,treeActionAvailable}","import {TREE_WATER_COST,treeActionAvailable,treeVitality}")
 r=once(r," const water=p.simulation?.resources?.water;",""" if(d.change?.collection==='objects'&&d.change.id==='fruit'&&d.change.op==='add'&&treeVitality(p).moisture<50)return false;
 const water=p.simulation?.resources?.water;""")
 data[key]=r
 shell=once(shell,"make('early',code['runtime/early-actions.mjs']);","make('treeVitality',code['runtime/tree-vitality.mjs']);make('early',sub(code['runtime/early-actions.mjs'],'./tree-vitality.mjs','treeVitality'));")
 s="import {treeVitality,lastTreeTransition,TREE_WATER_COST} from '../runtime/tree-vitality.mjs';\n"+s
 shell=module(shell,'begin','treeVitalityScene','runtime/tree-vitality.mjs','../runtime/tree-vitality.mjs')
 s=once(s,"keys:['inspect_tree','gather_fruit','light_roots','build_house']", "keys:['tree_water','tree_dry','inspect_tree','gather_fruit','light_roots','build_house']")
 s=once(s,"const ACTION_UI={","""const ACTION_UI={
  tree_dry:['Переждать сухой день без полива','tree'],
  tree_water:['Полить корни · −'+TREE_WATER_COST+' воды','tree'],""")
 s=once(s,"conditions:p.state.conditions||{},world:p.state.world,water:p.simulation.resources.water","conditions:p.state.conditions||{},world:p.state.world,water:p.simulation.resources.water,tree:treeVitality(p).moisture")
 s=once(s,"let info=site.info;","""let info=site.info;
  if(site.id==='tree'){
   const treeState=treeVitality(cached);
   info=treeState.stage==='lush'?'Крона зелёная. Порывы ветра шевелят живые листья. Если оставить дерево без воды на сухой день, оно начнёт меняться.':
    treeState.stage==='thirsty'?'Зелень разбавили красные и золотые листья. Полив вернёт кроне силу, а ещё один сухой день приведёт к листопаду.':
    treeState.stage==='dry'?'Сухие листья осыпаются. Воды у корней почти нет, плодов пока не будет.':
    'Ветки оголились: дерево засохло. Для восстановления нужно полить корни. Одного ожидания дождя у источника недостаточно.';
  }""")
 s=once(s,"const lengths={pond:5.6","const lengths={tree_dry:4.75,tree_water:3.5,pond:5.6")
 s=once(s,"const controller={fieldsGrassStatus:", "const controller={treeVitality:()=>treeVitality(cached),fieldsGrassStatus:")
 v='runtime/session.mjs';r=data[v]
 r=once(r,"const key='consequences.session.v3.'+mode,backup=key+'.backup',legacy='consequences.session.v1.'+mode,previousKey='consequences.session.v2.'+mode;","const key='consequences.session.v4.'+mode,backup=key+'.backup',legacy='consequences.session.v1.'+mode,oldKeys=['consequences.session.v3.'+mode,'consequences.session.v2.'+mode];")
 r=once(r,"const previous=storage.getItem(previousKey),old=storage.getItem(legacy);","const previousKey=oldKeys.find(k=>storage.getItem(k)!==null),previous=previousKey?storage.getItem(previousKey):null,old=storage.getItem(legacy);")
 data[v]=r
 s=once(s,"format:'consequences-save-v3'", "format:'consequences-save-v4'")
 s=s.replace("content.format==='consequences-save-v3'", "['consequences-save-v3','consequences-save-v4'].includes(content.format)")
 shell=once(shell,"const keys=['consequences.session.v3.promo'", "const keys=['consequences.session.v4.promo','consequences.session.v4.promo.backup','consequences.session.v4.promo.corrupt','consequences.session.v3.promo'")
 shell=once(shell,'./Consequences_Story_v2_8.html','./Consequences_Story_v2_9.html')
 s=once(s,"if(clip.key==='water'||clip.key==='pond'){","if(clip.key==='water'||clip.key==='pond'||clip.key==='tree_water'){")
 s=once(s,"directions[clip.key==='water'?'sprout':'pond']","directions[clip.key==='water'?'sprout':clip.key==='tree_water'?'tree':'pond']")
 from integrate_canopy import add_canopy
 return add_canopy(data,s,shell,module,once,D)
