import assert from 'node:assert/strict'
import {createOptionalWaveEventGuard} from './optional-wave-event-guard.mjs'
let source=[], attempts=0,releases=0,mode='ok',live=true,steps=0;
const guard=createOptionalWaveEventGuard({
create(){attempts++;if(mode==='alloc')throw Error('optional allocation');return {}},
release(){releases++;if(mode==='dispose')throw Error('optional release')},
accept(_resource,e){assert(Object.isFrozen(e));assert.equal(e.nested,undefined);if(mode==='upload')throw Error('optional upload');return true},
advance(){steps++;if(mode==='advance')throw Error('optional step')},isEnabled(){return live},dt:1/64,maxSteps:8});
function originalContact(serial,wet=true){source.push('contact','splash','other');return guard.afterCommittedContact({serial,wet,committed:true,time:serial/64,nested:{source}})}
assert(!guard.afterCommittedContact({serial:0,wet:true,committed:false,time:0}));assert.equal(attempts,0)
assert(!originalContact(0,false));assert.equal(attempts,0)
mode='alloc';assert(!originalContact(1));assert(!originalContact(2));assert.equal(attempts,1);assert.equal(source.length,9);assert(guard.stats().blocked)
guard.reset();mode='upload';assert(!originalContact(3));assert.equal(releases,1);assert(guard.stats().blocked);assert(!originalContact(4));assert.equal(attempts,2)
guard.reset();mode='ok';assert(originalContact(5));assert(!originalContact(5));assert.equal(guard.tick(100),8);assert.equal(steps,8);assert.equal(guard.tick(0),0)
mode='advance';assert.equal(guard.tick(1/64),0);assert(guard.stats().blocked);assert.equal(releases,2)
guard.reset();mode='ok';assert(originalContact(6));live=false;assert.equal(guard.tick(1),0);assert.equal(releases,3);assert(!originalContact(7))
live=true;assert(originalContact(8));mode='dispose';guard.reset();assert(!guard.stats().active);assert(!guard.stats().blocked)
assert.equal(source.length,30);assert.equal(guard.stats().faults,4);assert.equal(guard.stats().attempts,5);assert.equal(guard.stats().accepted,3)
console.log(JSON.stringify({pass:true,scope:'generic adapter unit only',stats:guard.stats(),sourceCallbacks:source.length,externalReleases:releases,steps},null,2))
