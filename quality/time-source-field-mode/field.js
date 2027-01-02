// Local original-footing temporal field selection; manual district clock retains priority.
function r48NextMode(rate){if(rate===.5)return 0;if(rate===0)return 2;if(rate===2)return .5;throw Error('invalid field mode')}
function r48Effective(enabled,inside,manual,echo,rate){
 if(![.5,0,2].includes(rate)||![-1,0,.5,1,2].includes(manual))throw Error('invalid local time rate');
 return enabled&&inside&&manual===1&&!echo?rate:manual;
}
function r48VisualCode(rate,applied){if(![.5,0,2].includes(rate))throw Error('invalid field mode');return (rate===.5?1:rate===0?3:5)+(applied?1:0)}
