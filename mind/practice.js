'use strict';
/* A blank mind learning to use the body, by trying things and finding out.
   It is given a list of what to care about, by whoever lives in the body: nothing is cared about unless it is on that list. It is never shown how to do anything.
   Method: proximal policy optimisation, in plain JavaScript on ordinary processor cores. */
const path=require('path'),os=require('os'),{Worker}=require('worker_threads'),{Net}=require('./net.js'),{chance}=require('../body/body.js');
const CARE=['head height','chest height','hip height','head resting','pain','effort','speed ahead','hand to the sound','cold','warm','face up','face down','upright'];
const checkCare=c=>{if(!c||typeof c!=='object'||Array.isArray(c)||!Object.keys(c).length)throw new Error('say what to care about first: this body has no wishes of its own. For example {"head height": 1, "pain": -0.3}. It can be any of: '+CARE.join(', '));for(const k in c){if(!CARE.includes(k))throw new Error('it cannot care about "'+k+'". It can be any of: '+CARE.join(', '));if(typeof c[k]!=='number'||!isFinite(c[k])||Math.abs(c[k])>100)throw new Error('how much to care about "'+k+'" has to be a number from -100 to 100')}return c};
const H1=96,H2=96,V1=64,V2=64,PAT=96;
class Practice{
constructor({no,na,care,start='back',world={},seconds=10,helpers,bodies=6,seed,from,reflex}){const s=this;s.care=checkCare(care);s.start=start;s.world=world;s.seconds=seconds;s.na=na;s.no=no;s.PAT=PAT;s.seed=seed??(Math.random()*2**31|0);s.helpers=Math.max(1,Math.min(helpers||Math.max(1,Math.min(8,os.cpus().length-2>>1)),64));
  s.sa=Net.size(no,H1,H2,PAT);s.sv=Net.size(no,V1,V2,1);s.size=s.sa+s.sv+PAT;s.SP=new SharedArrayBuffer(s.size*4);s.P=new Float32Array(s.SP);s.SN=new SharedArrayBuffer(no*8);s.mean=new Float32Array(s.SN,0,no);s.std=new Float32Array(s.SN,no*4,no).fill(1);const rnd=chance(s.seed);s.actor=new Net(no,H1,H2,PAT,s.SP,0);s.critic=new Net(no,V1,V2,1,s.SP,s.sa);s.ls=s.P.subarray(s.sa+s.sv);
  if(from){if(from.no!==no||from.care===undefined)throw new Error('that mind does not fit this body');s.P.set(from.P);s.mean.set(from.mean);s.std.set(from.std);s.cnt=from.cnt;s.rounds=from.rounds;s.lived=from.lived;s.m2=Float64Array.from(from.std,x=>x*x*from.cnt)}else{s.actor.begin(rnd);s.critic.begin(rnd,1);s.ls.fill(Math.log(.6));s.cnt=0;s.rounds=0;s.lived=0;s.m2=new Float64Array(no)}
  s.mu=Float64Array.from(s.mean);s.M=new Float64Array(s.size);s.V=new Float64Array(s.size);s.steps=0;s.lr=3e-4;s.T=64;s.log=[];s.rs=1;s.r2=0;s.opt={bodies,T:s.T,reflex};s.state='not started'}
async begin(){const s=this;s.state='practising';s.began=Date.now();s.W=[];s.SG=[];try{await Promise.all(Array.from({length:s.helpers},(_,i)=>new Promise((ok,no)=>{const G=new SharedArrayBuffer(s.size*4);s.SG.push(new Float32Array(G));const w=new Worker(path.join(__dirname,'helper.js'),{workerData:{i,SP:s.SP,SN:s.SN,SG:G,no:s.no,sa:s.sa,sv:s.sv,H1,H2,V1,V2,PAT,care:s.care,start:s.start,world:s.world,seconds:s.seconds,seed:s.seed+7919*(i+1)+(s.rounds*131071|0),...s.opt}});s.W.push(w);w.once('message',()=>ok());w.once('error',e=>{no(e);s.fail(e)});w.on('exit',c=>{if(c&&s.state==='practising')s.fail(new Error('a helper stopped'))})})))}catch(e){s.fail(e);throw e}return s}
fail(e){this.error=e.message;this.state='stopped: '+e.message;this.end_()}
all(m){const s=this;return Promise.all(s.W.map(w=>new Promise((ok,no)=>{if(s.over)return no(new Error('stopped'));const done=r=>{s.waiting.delete(no);ok(r)};s.waiting.add(no);w.once('message',done);w.postMessage(m)})))}
/* practise until so many minutes have gone by, or stop() is called */
async run(minutes=5,each){const s=this;s.waiting=new Set();s.until=Date.now()+minutes*6e4;try{if(!s.W)await s.begin();while(!s.over&&Date.now()<s.until){await s.round();if(each)each(s)}s.state=s.over?s.state:'finished';}catch(e){if(!s.over)s.fail(e)}s.end_();return s}
async round(){const s=this,R=await s.all({do:'live',rs:s.rs}),n=R.reduce((t,r)=>t+r.n,0);
  let k=0;const say={};for(const r of R)for(const q in r.say)say[q]=(say[q]||0)+r.say[q]*r.n/n;const EP=4,MB=4;
  for(let e=0;e<EP;e++){let kl=0;for(let m=0;m<MB;m++){const g=await s.all({do:'learn',e,m,MB});kl+=g.reduce((t,x)=>t+x.kl,0)/g.length/MB;s.step()}k=kl;if(kl>.03)break}
  s.lr=Math.max(3e-5,Math.min(1e-3,k>.02?s.lr/1.5:k<.008?s.lr*1.3:s.lr));
  // what it is used to feeling, so that small and large senses count alike
  for(const r of R){const c=r.n,t=s.cnt+c;for(let i=0;i<s.no;i++){const d=r.mean[i]-s.mu[i];s.m2[i]+=r.m2[i]+d*d*s.cnt*c/t;s.mu[i]+=d*c/t}s.cnt=t}for(let i=0;i<s.no;i++){s.mean[i]=s.mu[i];s.std[i]=Math.max(.02,Math.sqrt(s.m2[i]/s.cnt))}
  let v=0;for(const r of R)v+=r.ret*r.n/n;s.r2=s.r2?s.r2*.9+v*.1:v;s.rs=1/Math.sqrt(s.r2+1e-6);s.rounds++;s.lived+=n/30;s.log.push({worth:say.worth,...say,kl:k});if(s.log.length>5000)s.log.splice(1,1)}
step(){const s=this,{P,M,V,size}=s,G=s.SG,n=G.length;let q=0;const g=s.g||(s.g=new Float64Array(size));for(let i=0;i<size;i++){let t=0;for(let k=0;k<n;k++)t+=G[k][i];g[i]=t/n;q+=g[i]*g[i]}q=Math.sqrt(q);if(!isFinite(q))return;const c=q>1?1/q:1,T=++s.steps,b1=1-Math.pow(.9,T),b2=1-Math.pow(.999,T);for(let i=0;i<size;i++){const x=g[i]*c;M[i]=.9*M[i]+.1*x;V[i]=.999*V[i]+.001*x*x;P[i]-=s.lr*(M[i]/b1)/(Math.sqrt(V[i]/b2)+1e-5)}for(let i=0;i<PAT;i++)s.ls[i]=Math.max(-2.3,Math.min(0,s.ls[i]))}
stop(why='stopped when asked'){const s=this;if(s.over)return;s.state=why;s.end_()}
end_(){const s=this;s.over=true;for(const no of s.waiting||[])no(new Error('stopped'));for(const w of s.W||[])w.terminate()}
progress(){const s=this,l=s.log,f=(a)=>{const o={};if(!a.length)return o;for(const k of Object.keys(s.care).concat('worth'))o[k]=+(a.reduce((t,x)=>t+x[k],0)/a.length).toFixed(3);return o},n=Math.max(1,Math.min(10,l.length>>2));return{state:s.state,cares:s.care,rounds:s.rounds,'hours of body time so far':+(s.lived/3600).toFixed(2),'at first':f(l.slice(0,n)),'lately':f(l.slice(-n)),helpers:s.helpers}}
mind(){const s=this;return{open_mind:1,no:s.no,na:s.na,PAT,care:s.care,start:s.start,cnt:s.cnt,rounds:s.rounds,lived:s.lived,P:Float32Array.from(s.P),mean:Float32Array.from(s.mean),std:Float32Array.from(s.std)}}
}
let pats=null;const patterns=()=>{if(pats)return pats;const b=require('zlib').gunzipSync(require('fs').readFileSync(path.join(__dirname,'patterns.f32.gz')));return pats=new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))};
/* a mind at work in a body: what it feels goes in, a signal for every muscle comes out */
class Mind{
constructor(m){this.m=m;this.net=new Net(m.no,H1,H2,PAT,Float32Array.from(m.P).buffer,0);this.x=new Float32Array(m.no);this.out=new Float32Array(m.na)}
think(o){const{x,m,out}=this;for(let i=0;i<m.no;i++){const v=(o[i]-m.mean[i])/m.std[i];x[i]=v>6?6:v<-6?-6:v}return Mind.spread(this.net.run(x),out)}
static spread(z,out){const Q=patterns(),n=out.length;out.fill(0);for(let i=0;i<n;i++){let t=0;for(let k=0;k<PAT;k++)t+=Q[i*PAT+k]*z[k];out[i]=1.5*t}return out}
static pack(m){const f=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength).toString('base64');return{...m,P:f(m.P),mean:f(m.mean),std:f(m.std)}}
static unpack(o){if(!o||o.open_mind!==1||o.PAT!==PAT)throw new Error('that is not a saved mind');const f=t=>{const b=Buffer.from(t,'base64');return new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))},m={...o,P:f(o.P),mean:f(o.mean),std:f(o.std)};if(m.mean.length!==m.no||m.P.length!==Net.size(m.no,H1,H2,PAT)+Net.size(m.no,V1,V2,1)+PAT)throw new Error('the saved mind is damaged');return m}
}
module.exports={Practice,Mind,CARE,checkCare,patterns};
