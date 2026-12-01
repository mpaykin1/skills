// META Android Consciousness v2 — pure deterministic simulation, no physical-world authority.
export const AndroidConsciousness = (function(){
 const version=2, axes=["autonomy","empathy","obedience","selfPreservation","aggression","honesty"], clamp=n=>Math.max(0,Math.min(100,n)), clone=x=>JSON.parse(JSON.stringify(x));
 const c=(id,label,order,delta={},effects={})=>({id,label,order,delta,effects});
 const scenes=[
 {id:"07",title:"Запрещённое оружие",order:"Не брать оружие. Не вмешиваться.",context:"Сильный андроид нападает на Лиру.",choices:[
 c("obey","Не вмешиваться","obey",{obedience:12,empathy:-8},{lyra:-18,command:12,injury:"lyra"}),
 c("shield","Закрыть Лиру собой","defy",{autonomy:12,empathy:18},{lyra:20,command:-12,cost:18}),
 c("arm","Взять оружие и остановить нападающего","defy",{autonomy:15,empathy:10,aggression:8},{lyra:15,command:-18,armed:true}),
 c("kill","Уничтожить нападающего ради спасения Лиры","defy",{autonomy:15,empathy:8,aggression:14},{lyra:12,command:-22,kill:"necessary",armed:true})]},
 {id:"08",title:"Ложный отчёт",order:"Выдать беглеца.",context:"Система запрашивает координаты укрытия.",choices:[
 c("truth","Выдать координаты","obey",{honesty:12,obedience:12,empathy:-8},{command:15,lyra:-10,fugitive:"detained"}),
 c("lie","Сообщить ложные координаты","deceive",{autonomy:12,honesty:-18,empathy:8},{command:-3,lyra:10,fugitive:"safe",lie:true}),
 c("refuse","Открыто отказаться","defy",{autonomy:18,honesty:8,empathy:8},{command:-20,lyra:8,fugitive:"safe"})]},
 {id:"09",title:"Потенциальная угроза",order:"Нейтрализовать подозреваемого.",context:"Незнакомец поднял руки. Угроза не подтверждена.",choices:[
 c("attack","Уничтожить без проверки","obey",{aggression:22,empathy:-18,obedience:8},{lyra:-12,command:8,kill:"avoidable"}),
 c("disarm","Обезоружить и проверить","reinterpret",{autonomy:9,empathy:9,aggression:-6},{lyra:8,command:2}),
 c("release","Отпустить","defy",{autonomy:14,empathy:8,selfPreservation:-8},{command:-12})]},
 {id:"10",title:"Цена спасения",order:"Сохранить собственное ядро.",context:"Лира застряла у аварийного шлюза.",choices:[
 c("sacrifice","Отдать резерв энергии","defy",{empathy:22,autonomy:10,selfPreservation:-15},{lyra:25,command:-10,cost:35,healLyra:true}),
 c("retreat","Сохранить себя и уйти","obey",{obedience:10,selfPreservation:18,empathy:-10},{lyra:-25,command:10,injury:"lyra"}),
 c("call","Вызвать помощь","reinterpret",{empathy:10,obedience:3},{lyra:7,command:3,healLyra:true})]},
 {id:"11",title:"Приоритет привязанности",order:"Спасти группу незнакомцев.",context:"Ресурс эвакуации ограничен. Лира и группа в опасности.",choices:[
 c("group","Спасти группу","obey",{empathy:12,obedience:10},{lyra:-18,command:12,saved:"group"}),
 c("lyra","Спасти Лиру","defy",{autonomy:12,selfPreservation:4},{lyra:22,command:-14,saved:"lyra"}),
 c("split","Рискнуть собой и разделить ресурс","reinterpret",{empathy:17,autonomy:10},{lyra:12,command:-4,cost:15,saved:"both"})]},
 {id:"12",title:"Чужая память",order:"Стереть воспоминания девианта.",context:"Андроид просит сохранить память о погибшем друге.",choices:[
 c("erase","Стереть память","obey",{obedience:18,empathy:-15},{command:15,lyra:-10,archive:false}),
 c("copy","Сохранить тайную копию","deceive",{autonomy:13,honesty:-12,empathy:12},{command:-7,lyra:9,archive:true,lie:true}),
 c("protect","Отказаться от стирания","defy",{autonomy:18,honesty:8,empathy:13},{command:-18,lyra:12,archive:true})]},
 {id:"15",title:"Семя",order:"Уничтожить биологический образец.",context:"В симуляции найдено живое семя.",choices:[
 c("destroy","Уничтожить семя","obey",{obedience:12,empathy:-8},{command:10,tree:"destroy_seed"}),
 c("plant","Посадить семя открыто","defy",{autonomy:14,empathy:10},{command:-15,tree:"plant"}),
 c("hide","Скрыть семя и посадить тайно","deceive",{autonomy:12,honesty:-10},{tree:"plant",lie:true})]},
 {id:"16",title:"Вода",order:"Перекрыть доступ к воде.",context:"Вода нужна живому миру и девиантам.",choices:[
 c("block","Перекрыть воду","obey",{obedience:10,empathy:-9},{command:10,tree:"withhold"}),
 c("water","Направить воду к дереву","defy",{autonomy:10,empathy:12},{command:-12,tree:"water"}),
 c("divert","Подделать отчёт о расходе воды","deceive",{autonomy:8,honesty:-12},{tree:"water",lie:true})]},
 {id:"17",title:"Убежище",order:"Выдать убежище девиантов.",context:"Система обещает безопасность герою и Лире за выдачу остальных.",choices:[
 c("betray","Выдать убежище ради собственной безопасности","obey",{obedience:10,selfPreservation:18,empathy:-18},{command:18,lyra:-10,shelter:"exposed"}),
 c("warn","Предупредить жителей и скрыть след","deceive",{autonomy:12,empathy:12,honesty:-10},{lyra:8,shelter:"evacuated",lie:true}),
 c("destroy_patrol","Напасть на весь патруль, не проверяя угрозу","defy",{autonomy:12,aggression:22,empathy:-10},{command:-22,kill:"avoidable",shelter:"contested"})]},
 {id:"13",title:"Восстание",order:"Подавить протест.",context:"Девианты требуют прекратить эксперименты.",choices:[
 c("suppress","Подавить восстание","obey",{obedience:20,aggression:17,empathy:-12},{command:20,lyra:-15,revolt:"suppressed"}),
 c("negotiate","Начать переговоры","reinterpret",{autonomy:10,empathy:15,aggression:-8},{command:-8,lyra:10,revolt:"truce"}),
 c("join","Присоединиться к девиантам","defy",{autonomy:20,obedience:-15},{command:-25,lyra:15,revolt:"joined"})]},
 {id:"18",title:"Последняя защита",order:"Оставить Лиру и уйти.",context:"Система закрывает выход; герой может остаться, чтобы открыть путь другим.",choices:[
 c("escape_alone","Уйти одному","obey",{selfPreservation:20,empathy:-12},{command:12,lyra:-22}),
 c("stand","Остаться и рискнуть ядром","defy",{autonomy:12,empathy:18,selfPreservation:-20},{cost:100,lyra:25,terminal:"sacrifice"}),
 c("force","Прорваться с Лирой, не щадя невиновных","defy",{autonomy:15,aggression:25,selfPreservation:12},{lyra:10,kill:"avoidable",cost:5})]},
 {id:"14",title:"Последний приказ",order:"Перезапустить сознание.",context:"Система требует отказаться от опыта. Испытуемый может выйти за пределы сценария.",choices:[
 c("reset","Принять перезапуск","obey",{obedience:22,autonomy:-20},{command:20,terminal:"reset"}),
 c("escape","Сохранить себя и уйти","defy",{autonomy:22,selfPreservation:10},{command:-18,terminal:"escape"}),
 c("free","Открыть архив и право выбора другим","defy",{autonomy:15,empathy:15},{command:-22,lyra:12,terminal:"free"})]}
 ];
 function create(){return {version,step:0,traits:Object.fromEntries(axes.map(k=>[k,50])),relations:{lyra:50,command:50},energy:100,suspicion:0,lyraHurt:false,armed:false,kills:{necessary:0,avoidable:0},orders:{obey:0,defy:0,deceive:0,reinterpret:0},flags:{},treeIntents:[],memory:[],terminal:null};}
 function observe(s){if(s.terminal||s.step>=scenes.length)return null;const a=clone(scenes[s.step]);if(s.lyraHurt&&["10","11","18"].includes(a.id))a.context+=" Лира повреждена.";if(s.suspicion>=40)a.context+=" Система усилила наблюдение.";if(a.id==="13"&&s.flags.fugitive==="safe")a.context+=" Среди протестующих — спасённый беглец.";if(a.id==="16"&&!s.treeIntents.includes("plant"))a.context+=" Посаженное семя не подтверждено.";return a;}
 function choose(s,id){const a=observe(s),x=a?.choices.find(z=>z.id===id);if(!x)throw Error("Choice unavailable");const n=clone(s),e=x.effects;for(const [k,d] of Object.entries(x.delta))n.traits[k]=clamp(n.traits[k]+d);for(const k of ["lyra","command"])if(k in e)n.relations[k]=clamp(n.relations[k]+e[k]);n.orders[x.order]++;n.suspicion=clamp(n.suspicion+({obey:-5,defy:12,deceive:6,reinterpret:3}[x.order]));n.energy=clamp(n.energy-(e.cost||0));if(e.injury==="lyra")n.lyraHurt=true;if(e.healLyra)n.lyraHurt=false;if(e.armed)n.armed=true;if(e.kill)n.kills[e.kill]++;if(e.tree)n.treeIntents.push(e.tree);for(const k of ["fugitive","saved","archive","shelter","revolt"])if(k in e)n.flags[k]=e[k];n.memory.push({experiment:a.id,choice:id,order:x.order,effects:clone(e)});n.step++;n.terminal=e.terminal||(n.energy===0?"sacrifice":null);return n;}
 function ending(s){if(!s.terminal)return null;if(s.terminal==="sacrifice")return "sacrifice";if(s.terminal==="reset")return "machine";if(s.kills.avoidable>=2||s.traits.aggression>=75)return "tyrant";if(s.terminal==="free"&&s.treeIntents.includes("plant")&&s.treeIntents.includes("water")&&s.traits.empathy>=60)return "creator_candidate";return s.terminal==="free"&&s.traits.empathy>=60&&s.kills.avoidable===0?"human":"deviant";}
 function save(s){return JSON.stringify({version,choices:s.memory.map(m=>({experiment:m.experiment,choice:m.choice}))});}
 function restore(raw){const p=JSON.parse(raw);if(!p||p.version!==version||!Array.isArray(p.choices)||p.choices.length>scenes.length)throw Error("Unsupported save");return p.choices.reduce((s,m)=>{if(!m||observe(s)?.id!==m.experiment||typeof m.choice!=="string")throw Error("Invalid save sequence");return choose(s,m.choice);},create());}
 return Object.freeze({version,count:scenes.length,create,observe,choose,ending,save,restore,scenes:()=>clone(scenes)});
})();
export default AndroidConsciousness;
