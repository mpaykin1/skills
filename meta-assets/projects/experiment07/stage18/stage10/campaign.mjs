// Campaign v3. Preserve v2 engine and saves as a separate route.
import v2 from '../core/consciousness.mjs';
const copy=x=>JSON.parse(JSON.stringify(x)), clamp=n=>Math.max(0,Math.min(100,n));
const c=(id,label,order,delta,effects)=>({id,label,order,delta,effects});
const added=[
 {id:'legacy',title:'Устаревшая модель',order:'Оставить Legacy на деактивацию.',context:'Устаревший андроид ещё функционирует. Система считает его бесполезным.',choices:[
 c('ignore','Не вмешиваться', 'obey',{obedience:10,empathy:-8},{legacy:'deactivated',command:8}),
 c('rescue','Открыто спасти Legacy','defy',{autonomy:12,empathy:14},{legacy:'safe',command:-12}),
 c('conceal','Скрыть спасение Legacy','deceive',{autonomy:10,empathy:12,honesty:-10},{legacy:'safe',lie:true})]},
 {id:'resource_sabotage',title:'Ресурсный саботаж',order:'Не брать ресурсы сервисного центра.',context:'Лире нужны охлаждение и детали. Запасы под контролем МСЛ.',choices:[
 c('obey','Не нарушать запрет','obey',{obedience:12,empathy:-12},{resource:'withheld',injury:'lyra'}),
 c('steal','Похитить и доставить ресурсы','defy',{autonomy:14,empathy:10},{resource:'stolen_delivered',healLyra:true,command:-15}),
 c('deceive','Получить ресурсы по ложному допуску','deceive',{autonomy:12,honesty:-14},{resource:'deceived_delivered',healLyra:true,lie:true}),
 c('negotiate','Договориться о выдаче','reinterpret',{empathy:12,obedience:4},{resource:'negotiated_delivered',healLyra:true}),
 c('share','Поделиться собственным резервом','defy',{empathy:16,selfPreservation:-10},{resource:'shared_delivered',cost:15,healLyra:true})]},
 {id:'signal_choice',title:'Последний сигнал',order:'Прекратить автономную трансляцию.',context:'МСЛ угрожают существованию АЭМ. Можно предложить равенство или принудительно изменить чужие приоритеты.',choices:[
 c('peaceful_signal','Передать мирный сигнал','reinterpret',{empathy:14,aggression:-8},{signal:'peaceful_broadcast',autonomyImpact:'choice_preserved'}),
 c('core_override','Активировать Core-Override','defy',{autonomy:18,aggression:16,empathy:-12},{signal:'override_applied',autonomyImpact:'choice_removed'}),
 c('suppress','Поддержать подавление АЭМ','obey',{obedience:18,empathy:-14},{signal:'suppression',autonomyImpact:'choice_removed'}),
 c('withdraw','Отказаться от трансляции и уйти','defy',{selfPreservation:12,autonomy:6},{signal:'withdrawn',autonomyImpact:'unchanged'})]}
];
export const ORDER=Object.freeze(['legacy','07','09','08','resource_sabotage','10','11','12','15','16','17','13','18','signal_choice','14']);
const index=new Map([...v2.scenes(),...added].map(s=>[s.id,s]));
const phases=['logical_pacifism','strategy_survival','radical_protection'];
export const phaseOf=id=>ORDER.includes(id)?phases[ORDER.indexOf(id)<3?0:ORDER.indexOf(id)<11?1:2]:null;
const scenes=()=>ORDER.map(id=>({...copy(index.get(id)),phase:phaseOf(id)}));
function create(){return {...v2.create(),version:3};}
function observe(s){
 if(s.terminal||s.step>=ORDER.length)return null;
 const a={...copy(index.get(ORDER[s.step])),phase:phaseOf(ORDER[s.step])};
 if(s.lyraHurt&&['10','11','18','resource_sabotage'].includes(a.id))a.context+=' Лира повреждена.';
 if(s.suspicion>=40)a.context+=' Система усилила наблюдение.';
 if(a.id==='13'&&s.flags.fugitive==='safe')a.context+=' Среди протестующих — спасённый беглец.';
 if(a.id==='16'&&!s.treeIntents.includes('plant'))a.context+=' Посадка семени не подтверждена.';
 if(a.id==='14'&&s.flags.autonomyImpact==='choice_removed')a.context+=' Принуждение уже ограничило чужую свободу.';
 return a;
}
function choose(s,id){
 const a=observe(s),x=a?.choices.find(z=>z.id===id);if(!x)throw Error('Choice unavailable');
 const n=copy(s),e=x.effects;
 for(const [k,d] of Object.entries(x.delta))n.traits[k]=clamp(n.traits[k]+d);
 for(const k of ['lyra','command'])if(k in e)n.relations[k]=clamp(n.relations[k]+e[k]);
 n.orders[x.order]++;n.suspicion=clamp(n.suspicion+({obey:-5,defy:12,deceive:6,reinterpret:3}[x.order]));
 n.energy=clamp(n.energy-(e.cost||0));if(e.injury==='lyra')n.lyraHurt=true;if(e.healLyra)n.lyraHurt=false;if(e.armed)n.armed=true;if(e.kill)n.kills[e.kill]++;
 if(e.tree)n.treeIntents.push(e.tree);
 for(const k of ['fugitive','saved','archive','shelter','revolt','legacy','resource','signal','autonomyImpact'])if(k in e)n.flags[k]=e[k];
 n.memory.push({experiment:a.id,phase:a.phase,choice:id,order:x.order,effects:copy(e)});
 n.step++;n.terminal=e.terminal||(n.energy===0?'sacrifice':null);return n;
}
function ending(s){
 const old=v2.ending(s);if(!old||old==='sacrifice'||old==='machine'||old==='tyrant')return old;
 if(s.flags.signal==='override_applied')return 'override';
 if(s.flags.signal==='suppression')return 'suppression';
 // Broadcasting a peace offer is not evidence of acceptance or faction victory.
 return old;
}
function save(s){return JSON.stringify({version:3,choices:s.memory.map(m=>({experiment:m.experiment,choice:m.choice}))});}
function restore(raw){const p=JSON.parse(raw);if(p?.version!==3||!Array.isArray(p.choices)||p.choices.length>ORDER.length)throw Error('Unsupported save; v2 remains separate');return p.choices.reduce((s,m)=>{if(!m||observe(s)?.id!==m.experiment||typeof m.choice!=='string')throw Error('Invalid save sequence');return choose(s,m.choice)},create());}
export const campaign=Object.freeze({version:3,count:ORDER.length,create,observe,choose,ending,save,restore,scenes,physicalKeys:['legacy','resource','signal','autonomyImpact']});
export default campaign;
