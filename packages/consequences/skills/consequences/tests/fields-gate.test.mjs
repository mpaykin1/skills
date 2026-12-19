import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fieldsGate} from '../quality/fields-gate.mjs';
const proof={donor:'MOTION.grass=1',implementation:'sphere',earned:'water -> sprout',negative:'fresh default off',runtime:'native frame'};
test('first confirmed transfer changes 0/43 without claiming a world',()=>{const r=fieldsGate({before:{motions:[],worlds:[]},after:{motions:['grass'],worlds:[]},proofs:{'motions:grass':proof}});assert(r.ok);assert.equal(r.motions.after,1);assert.equal(r.motions.total,43);assert.equal(r.worlds.total,18)});
test('copied donor or certified world alone does not substitute progress on motions',()=>{const r=fieldsGate({before:{motions:[],worlds:[]},after:{motions:[],worlds:['meadow']},proofs:{'worlds:meadow':proof}});assert(r.errors.includes('no-motion-gain'))});
test('prior transfer cannot disappear even when moving forward',()=>{const r=fieldsGate({before:{motions:['grass'],worlds:[]},after:{motions:['leafFall','bird'],worlds:[]},proofs:{'motions:leafFall':proof,'motions:bird':proof}});assert(r.errors.includes('regression:grass'))});
test('no static mode and no runtime without negative proof',()=>{const r=fieldsGate({before:{motions:[],worlds:[]},after:{motions:['leafFall','still'],worlds:[]},proofs:{'motions:leafFall':{...proof,negative:''}}});assert(r.errors.includes('inventory:motions'));assert(r.errors.includes('missing-negative:motions:leafFall'))});
