'use strict';
/* A world, described in plain words and metres, turned into what the body can meet.
   Every place is measured from where the body is put down: ahead is the way a standing body faces, left is its own left, high is up from the floor.
   {gravity, floor:{soft,grip,temp}, things:[{what,ahead,left,wide,deep,high,soft,grip,temp}], patches:[{ahead,left,wide,deep,soft,grip,temp}], sound:{ahead,left,high}, weather:{temp,damp,sun,sunHigh,sunFrom,wind,windFrom,rain}}
   soft is 0 for stone and 1 for a thick cushion. grip is .05 for ice, .9 for bare skin on a dry floor. Leave anything out and it is an indoor room at 23 degrees with nothing in it. */
const FROM={ahead:[0,-1],behind:[0,1],left:[1,0],right:[-1,0]};
const num=(v,d,lo,hi,what)=>{if(v===undefined||v===null)return d;if(typeof v!=='number'||!isFinite(v))throw new Error(what+' has to be a number');if(v<lo||v>hi)throw new Error(what+' has to be between '+lo+' and '+hi);return v};
const known=(o,keys,what)=>{if(!o||typeof o!=='object'||Array.isArray(o))throw new Error(what+' has to be a set of named values');for(const k of Object.keys(o))if(!keys.includes(k))throw new Error(what+' has no "'+k+'". It can have: '+keys.join(', '))};
const from=(v,d,what)=>{if(v===undefined)return FROM[d];const f=Object.prototype.hasOwnProperty.call(FROM,v)&&FROM[v];if(!f)throw new Error(what+' has to be ahead, behind, left or right');return f};
const make=(w={},body)=>{known(w,['gravity','floor','things','patches','sound','weather'],'the world');const f=w.floor||{},e=w.weather||{};known(f,['soft','grip','temp'],'the floor');known(e,['temp','damp','sun','sunHigh','sunFrom','wind','windFrom','rain'],'the weather');
  const temp=num(e.temp,23,-60,70,'the air temperature'),sun=num(e.sun,0,0,1200,'the sun (watts to a square metre)'),hi=num(e.sunHigh,48,1,90,'how high the sun is (degrees)')/57.2958,sf=from(e.sunFrom,'ahead','sunFrom'),wf=from(e.windFrom,'ahead','windFrom');
  const air={temp,damp:num(e.damp,45,0,100,'how damp the air is (percent)')/100,sun,sunAt:[sf[0]*Math.cos(hi),sf[1]*Math.cos(hi),Math.sin(hi)],wind:num(e.wind,0,0,40,'the wind (metres a second)'),to:[-wf[0],-wf[1]],rain:num(e.rain,0,0,100,'the rain (millimetres an hour)')};
  const stuff=(o,what,d)=>({soft:1-.88*num(o.soft,d,0,1,what+': soft'),grip:num(o.grip,.9,.01,2,what+': grip'),heat:num(o.temp,temp,-60,90,what+': temp')}),list=(l,what,max)=>{if(l===undefined)return[];if(!Array.isArray(l))throw new Error(what+' has to be a list');if(l.length>max)throw new Error('no more than '+max+' '+what);return l};
  const area=(o,what)=>{const a=num(o.ahead,0,-50,50,what+': ahead'),l=num(o.left,0,-50,50,what+': left'),W=num(o.wide,.5,.02,100,what+': wide')/2,D=num(o.deep,.5,.02,100,what+': deep')/2;return{x:[l-W,l+W],y:[-a-D,-a+D]}};
  const blocks=list(w.things,'things',60).map((o,i)=>{known(o,['what','ahead','left','wide','deep','high','soft','grip','temp'],'a thing');const kind=String(o.what||'thing '+(i+1)).slice(0,40);return{...area(o,kind),h:num(o.high,.4,.01,20,kind+': high'),kind,...stuff(o,kind,.1)}});
  const rugs=list(w.patches,'patches',40).map((o,i)=>{known(o,['ahead','left','wide','deep','soft','grip','temp'],'a patch');return{...area(o,'patch '+(i+1)),...stuff(o,'patch '+(i+1),.7)}});
  let sound=null;if(w.sound){known(w.sound,['ahead','left','high'],'the sound');sound=[num(w.sound.left,0,-50,50,'the sound: left'),-num(w.sound.ahead,1,-50,50,'the sound: ahead'),body.floor+num(w.sound.high,.3,0,20,'the sound: high')]}
  return{said:JSON.parse(JSON.stringify(w)),blocks,rugs,ground:stuff(f,'the floor',0),gravity:num(w.gravity,9.81,0,30,'gravity'),sound,air}};
/* a few ready places, as plain descriptions to copy and change */
const PLACES={
  'empty room':{},
  'soft mat':{patches:[{wide:2.5,deep:2.5,soft:.75}]},
  'room with furniture':{patches:[{wide:2.2,deep:1.6,soft:.75}],things:[{what:'sofa',ahead:2,left:0,wide:1.5,deep:.7,high:.4,soft:.95},{what:'low table',ahead:1.5,left:1.4,wide:.9,deep:.55,high:.42,soft:0},{what:'step',ahead:-1.6,left:0,wide:.9,deep:.4,high:.12,soft:0},{what:'cushion',ahead:.4,left:-1.3,wide:.5,deep:.5,high:.14,soft:1}],sound:{ahead:1.2,left:.3,high:.3}},
  'sunny meadow':{floor:{soft:.45,temp:26},weather:{temp:24,damp:45,sun:850,sunHigh:48,wind:1.2,windFrom:'left'}},
  'windy hilltop':{floor:{soft:.4},weather:{temp:13,damp:55,sun:180,wind:8}},
  'rain':{floor:{soft:.35,grip:.6},weather:{temp:12,damp:92,wind:3,rain:9}},
  'frozen lake':{floor:{grip:.05,temp:-3},weather:{temp:-3,damp:70,sun:260,sunHigh:20,wind:1.5}},
  'hot beach':{floor:{soft:.4,grip:.7,temp:42},weather:{temp:33,damp:60,sun:950,sunHigh:70,wind:2}},
  'the Moon, inside a dome':{gravity:1.62,floor:{soft:.3}},
  'no weight at all':{gravity:0}};
module.exports={make,PLACES};
