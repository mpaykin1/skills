import {attacks} from './rules.ts'

export function director(game,emit){
  const {g,h,brain,physics,world,alive}=game
  function enter(){
    const cue=attacks[g.next]
    if(!cue)return
    if(g.next===0||cue.wave!==g.wave){
      g.wave=cue.wave
      emit('wave',g.wave)
    }
    brain.ready(cue,g.next,g.night)
  }
  function finish(type){
    if(g.ending)return
    g.ending=type;g.phase='ending';g.after=0
    g.outcome=type==='modern'?'loss':'win'
    physics.release()
    physics.couple(null)
    world.fx.beam.stop()
    if(g.outcome==='loss')physics.scatter()
    brain.bow(type)
    emit('ending',type)
  }
  function tick(dt){
    if(g.phase==='playing'){
      g.elapsed+=dt
      if(!alive())finish('modern')
      else if(h.done){
        g.next++
        h.done=false
        if(g.next===attacks.length)finish(h.box?'box':'silent')
        else enter()
      }
    }
    if(g.ending)g.after+=dt
    brain.tick(dt)
    physics.tick(dt,g.outcome==='loss',g.phase==='title',g.phase==='playing'?brain.head():null)
  }
  return {enter,tick,finish}
}
