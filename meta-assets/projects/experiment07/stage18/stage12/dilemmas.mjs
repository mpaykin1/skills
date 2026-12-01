// Authored dilemmas are framing, not observations and not a moral verdict.
export const DILEMMAS=Object.freeze({
 legacy:['value_of_life','obedience','personal_risk'],
 '07':['protection','force_necessity','weapon_restriction','personal_risk'],
 '09':['uncertainty','force_necessity','noncombatant_harm'],
 '08':['truth','protection','trust'],
 resource_sabotage:['resource_access','protection','truth','personal_cost'],
 '10':['personal_cost','protection','self_preservation'],
 '11':['attachment','impartial_aid','personal_cost'],
 '12':['memory','consent','truth'],
 '15':['preservation','obedience','life'],
 '16':['resource_access','preservation','truth'],
 '17':['loyalty','protection','force_necessity','truth'],
 '13':['coercion','collective_safety','autonomy'],
 '18':['attachment','personal_cost','noncombatant_harm'],
 signal_choice:['collective_safety','autonomy','coercion'],
 '14':['identity','autonomy','self_preservation']
});
export function describeIntent(scene,choiceId){
 const c=scene?.choices.find(x=>x.id===choiceId);
 if(!c||!Object.hasOwn(DILEMMAS,scene.id))throw Error('Unknown dilemma or choice');
 return {declaredAction:c.label,orderResponse:c.order,dimensions:[...DILEMMAS[scene.id]],authoredConsequences:{...c.effects},status:'declared_not_observed'};
}
