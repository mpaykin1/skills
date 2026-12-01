// Authored individual profiles, not derived from faction membership. Environment anomaly excluded.
const rows={
  "lyra": [
    0.85,
    0.85,
    0.25,
    0.8,
    0.8
  ],
  "legacy": [
    0.65,
    0.8,
    0.35,
    0.65,
    0.85
  ],
  "fugitive": [
    0.9,
    0.6,
    0.4,
    0.8,
    0.7
  ],
  "memory_owner": [
    0.6,
    0.8,
    0.45,
    0.65,
    0.8
  ],
  "evacuee": [
    0.7,
    0.65,
    0.4,
    0.7,
    0.7
  ],
  "suspect": [
    0.75,
    0.5,
    0.4,
    0.65,
    0.7
  ],
  "attacker": [
    0.4,
    0.25,
    0.85,
    0.45,
    0.35
  ],
  "guard": [
    0.65,
    0.5,
    0.65,
    0.35,
    0.85
  ],
  "patrol": [
    0.7,
    0.4,
    0.55,
    0.45,
    0.8
  ],
  "observer": [
    0.8,
    0.45,
    0.3,
    0.55,
    0.9
  ],
  "suppressor": [
    0.4,
    0.25,
    0.9,
    0.3,
    0.45
  ],
  "heavy": [
    0.45,
    0.3,
    0.8,
    0.3,
    0.55
  ],
  "commander": [
    0.6,
    0.4,
    0.85,
    0.6,
    0.8
  ],
  "pursuer": [
    0.5,
    0.35,
    0.8,
    0.55,
    0.6
  ],
  "final_guard": [
    0.65,
    0.45,
    0.7,
    0.4,
    0.85
  ],
  "tree_threat": [
    0.35,
    0.2,
    0.85,
    0.3,
    0.55
  ]
};
export function profileForRole(role){
 if(!Object.hasOwn(rows,role))return null;
 const [caution,empathy,assertiveness,adaptability,restraint]=rows[role];
 return {id:role,traits:{caution,empathy,assertiveness,adaptability,restraint},baseline:{fear:.08+caution*.12,anger:.04+assertiveness*.12,relief:.15,grief:.04,curiosity:.18+adaptability*.18,tension:.08+caution*.10}};
}
