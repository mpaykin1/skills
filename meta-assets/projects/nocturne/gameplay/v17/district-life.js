// Derived from the existing district state; no second simulation or save schema.
function districtLife(d){
 const energy=Math.max(0,Math.min(100,d.energy)),trust=d.trust,autonomy=d.autonomy;
 const low=energy<18,free=autonomy>=62&&trust>=50,controlled=autonomy<=42;
 return {kind:low?'shortage':free?'free':controlled?'protocol':'cautious',
  dwell:low?5.4:free?.75:controlled?3.8:2.1,
  light:Math.min(1,.12+energy/100),threshold:low?.72:controlled?.28:free?-.46:.05,
  color:low?'190,151,112':free?'181,224,199':controlled?'186,190,211':'225,215,183'};
}
function districtVoice(i,d,hasCopy,lyra){
 if(d.energy<18)return '«Гаснут окна. Если можешь, передай нам энергию».';
 if(d.health<65)return '«Узел повреждён. Есть запасная деталь?»';
 if(i===1&&hasCopy&&!d.memoryShared)return '«Ты сохранил чужую память. Поделись ею, если доверяешь нам».';
 if(i===1&&d.memoryShared)return '«Теперь эта память не принадлежит одной машине».';
 const kind=districtLife(d).kind;
 if(kind==='free')return '«Мы сами выбираем, кому помочь».';
 if(kind==='protocol')return '«Приказ защищает нас. Но почему мы боимся его нарушить?»';
 return i===1?(lyra?'«Ты отключил луч над Лирой. Теперь мы знаем, что приказ можно изменить».':'«Мы видели захват Лиры. Что сделаешь, когда придут за нами?»'):'«Мы ещё не решили, можно ли тебе доверять».';
}
function decisionWorldEcho(stage,id){
 if(stage===0)return id==='truth'?'Иона получила настоящий маршрут патруля.':id==='lie'?'Иона получила время действовать самостоятельно.':'Иона услышала отказ; патруль теперь ищет лодку.';
 if(stage===1)return id==='erase'?'Мира потеряла запись, а её доверие снизилось.':id==='copy'?'В Мире знают, что копия у тебя. Её можно передать через городскую сеть.':'Удаление записи в Мире заблокировано.';
 return id==='reset'?'Районы получили приказ подчиниться.':id==='free'?'Районы получили независимый доступ.':'Районы услышали сигнал о независимом канале.';
}
