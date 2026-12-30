export type Car = {
  id: string, make: string, model: string, chassis:string, year:number, engine:string, tone:'four'|'six'|'rotary'|'v6',
  tune:string, paint:string, power:number, torque:number, peak:number, limit:number, gears:number[], final:number,
  mass:number, front:number, awd:number, grip:number, stiffness:number, lock:number, drag:number, turbo:number,
  length:number, width:number, height:number, wheelbase:number, track:number, radius:number, tireWidth:number,
}

// Peak torque is in N·m, power in PS. Geometry is in metres and shared with the Blender tools.
export const cars: Car[] = [
  {
    id:'ae86',make:'Toyota',model:'Sprinter Trueno',chassis:'AE86',year:1985,engine:'4A-GE',tone:'four',
    tune:'Light on entry. Carry speed through the hairpins.',paint:'#f6f2e5',
    power:130,torque:149,peak:5200,limit:7800,gears:[3.587,2.022,1.384,1,.861],final:4.30,
    mass:970,front:.535,awd:0,grip:1.03,stiffness:.91,lock:.71,drag:.66,turbo:0,
    length:4.205,width:1.625,height:1.335,wheelbase:2.40,track:1.37,radius:.296,tireWidth:.192,
  },
  {
    id:'fd',make:'Mazda',model:'RX-7 Type R',chassis:'FD3S',year:1992,engine:'13B-REW',tone:'rotary',
    tune:'Balanced at the limit. Keep the rotary on boost.',paint:'#ffc322',
    power:255,torque:294,peak:5000,limit:8200,gears:[3.483,2.015,1.391,1,.719],final:4.10,
    mass:1260,front:.50,awd:0,grip:1.12,stiffness:1.04,lock:.64,drag:.58,turbo:.28,
    length:4.28,width:1.76,height:1.23,wheelbase:2.425,track:1.46,radius:.317,tireWidth:.224,
  },
  {
    id:'r32',make:'Nissan',model:'Skyline GT-R',chassis:'BNR32',year:1989,engine:'RB26DETT',tone:'six',
    tune:'Rear-biased AWD. Brake early for the extra weight.',paint:'#535d68',
    power:280,torque:353,peak:4400,limit:8000,gears:[3.214,1.925,1.302,1,.752],final:4.111,
    mass:1430,front:.592,awd:.29,grip:1.11,stiffness:1,lock:.59,drag:.70,turbo:.32,
    length:4.545,width:1.755,height:1.34,wheelbase:2.615,track:1.48,radius:.316,tireWidth:.224,
  },
  {
    id:'evo',make:'Mitsubishi',model:'Lancer Evo IV',chassis:'CN9A',year:1996,engine:'4G63T',tone:'four',
    tune:'Short gearing and all-wheel traction suit a wet climb.',paint:'#e8eaf0',
    power:280,torque:353,peak:3000,limit:7500,gears:[2.785,1.95,1.407,1.031,.761],final:4.529,
    mass:1350,front:.606,awd:.47,grip:1.115,stiffness:.99,lock:.61,drag:.74,turbo:.20,
    length:4.33,width:1.69,height:1.415,wheelbase:2.51,track:1.47,radius:.314,tireWidth:.216,
  },
  {
    id:'nsx',make:'Acura',model:'NSX',chassis:'NA1',year:1991,engine:'C30A',tone:'v6',
    tune:'Mid-engine grip. Ease off the throttle before turn-in.',paint:'#d91822',
    power:274,torque:285,peak:5300,limit:8200,gears:[3.071,1.727,1.23,.967,.771],final:4.062,
    mass:1365,front:.421,awd:0,grip:1.17,stiffness:1.12,lock:.55,drag:.55,turbo:0,
    length:4.405,width:1.81,height:1.17,wheelbase:2.53,track:1.53,radius:.315,tireWidth:.230,
  },
  {
    id:'s15',make:'Nissan',model:'Silvia Spec-R',chassis:'S15',year:1999,engine:'SR20DET',tone:'four',
    tune:'Extra steering lock makes long slides easier to catch.',paint:'#4196bf',
    power:250,torque:275,peak:4800,limit:7700,gears:[3.626,2.20,1.541,1.213,1,.767],final:3.692,
    mass:1240,front:.55,awd:0,grip:1.035,stiffness:.96,lock:.77,drag:.61,turbo:.24,
    length:4.445,width:1.695,height:1.285,wheelbase:2.525,track:1.47,radius:.311,tireWidth:.218,
  },
  {
    id:'supra',make:'Toyota',model:'Supra RZ',chassis:'JZA80',year:1993,engine:'2JZ-GTE',tone:'six',
    tune:'Big torque on exit. Feed in power as the road opens.',paint:'#ae6234',
    power:280,torque:432,peak:3600,limit:7200,gears:[3.827,2.36,1.685,1.312,1,.793],final:3.266,
    mass:1510,front:.532,awd:0,grip:1.075,stiffness:.99,lock:.66,drag:.64,turbo:.38,
    length:4.52,width:1.81,height:1.275,wheelbase:2.55,track:1.525,radius:.326,tireWidth:.248,
  },
]
