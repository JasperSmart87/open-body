'use strict';
/* What the weather does to the skin, at the 80 places where the body can also touch: heat from the sun, the air, the wind, the rain and whatever it lies on, and the blood that warms it from inside.
   It ends with what the endings in the skin would report: cold, warmth, air and drops moving over it, and pain from too much of either. Whether that is pleasant is not decided here.
   Units: degrees Celsius, metres a second, watts to a square metre. A simple model: no clothes, no sweating, no shivering, and one part of the body does not shade another. */
const F=n=>new Float64Array(n),cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,steam=t=>.61078*Math.exp(17.27*t/(t+237.3));       // kPa of vapour the air can hold
/* the blood under it: hands and feet run cooler than the middle */
const BLOOD={Skull:36.6,Mandible:36.4,Sternum:36.8,T6:36.8,L3:36.8,Pelvis:36.6,Humerus:36.2,Ulna:35.8,Hand:34.6,Femur:36.2,Tibia:35.4,Foot:34};
/* how well it feels warm and cold: the face best, shins and feet least */
const KEEN={Skull:1.35,Mandible:1.3,Sternum:.85,T6:1,L3:1,Pelvis:1.1,Humerus:.8,Ulna:.8,Hand:.75,Femur:.8,Tibia:.55,Foot:.48};
const MID={Pelvis:.02,L3:-.025,T6:0,Sternum:0};
class Skin{
constructor(b){const s=this,n=b.all;s.b=b;s.n=n;for(const k of['T','used','wet','cold','warm','quick','pain','rate','lit','open','last'])s[k]=F(n);s.T.fill(33);s.used.fill(33);s.blood=F(n);s.keen=F(n);s.out=F(n*3);
  for(let k=0;k<n;k++){const g=b.footSeg[k],name=k<22?'Foot':b.segments[g].replace(/^(Left|Right) /,'');s.blood[k]=BLOOD[name];s.keen[k]=KEEN[name];
    // which way this bit of skin faces, on the bone it belongs to
    let d=[0,0,-1];if(k>=22){const p=[0,1,2].map(i=>b.footPoint[k*3+i]),h=[0,1,2].map(i=>b.head[g*3+i]),c=[0,1,2].map(i=>b.com[g*3+i]);if(MID[name]!==undefined)d=[p[0]*.7,p[1]-MID[name],0];else if(name==='Skull')d=p.map((x,i)=>x-c[i]);else{const a=c.map((x,i)=>x-h[i]),l=a[0]**2+a[1]**2+a[2]**2+1e-9,t=((p[0]-h[0])*a[0]+(p[1]-h[1])*a[1]+(p[2]-h[2])*a[2])/l;d=p.map((x,i)=>x-h[i]-t*a[i])}}const l=Math.hypot(...d)||1;for(let i=0;i<3;i++)s.out[k*3+i]=d[i]/l}}
/* where the sun and the open sky reach: boxes in the way cast shade and keep the rain and wind off */
shade(){this.when=-1}
reach(px,py,pz,d,skip){const b=this.b;for(const o of b.blocks){let lo=.01,hi=50,E=[px,py,pz];for(let a=0;a<3;a++){const l=a===0?o.x[0]:a===1?o.y[0]:b.floor,h=a===0?o.x[1]:a===1?o.y[1]:b.floor+o.h;if(Math.abs(d[a])<1e-6){if(E[a]<l||E[a]>h){hi=-1;break}continue}let p=(l-E[a])/d[a],u=(h-E[a])/d[a];if(p>u){const z=p;p=u;u=z}if(p>lo)lo=p;if(u<hi)hi=u;if(hi<lo)break}if(hi>=lo&&hi>0)return false}return true}
one(dt,quiet){const s=this,b=s.b,A=b.air,{T,used,wet,cold,warm,quick,pain,rate,blood,keen,out}=s,Pa=steam(A.temp)*A.damp,gust=A.wind*(1+(quiet?0:b.gust||0)),rain=A.rain;
  if(s.when===undefined||s.when<0||b.tick-s.when>=60||quiet){s.when=b.tick;for(let k=0;k<s.n;k++){const o=k*3,p=b.fp;s.lit[k]=A.sun>1&&s.reach(p[o],p[o+1],p[o+2]+.01,A.sunAt)?1:0;s.open[k]=A.wind>.05&&!s.reach(p[o],p[o+1],p[o+2]+.01,[-A.to[0],-A.to[1],0])?.25:1}}
  for(let k=0;k<s.n;k++){const o=k*3,B=b.footSeg[k]*9,R=b.R,x=out[o],y=out[o+1],z=out[o+2],nx=R[B]*x+R[B+1]*y+R[B+2]*z,ny=R[B+3]*x+R[B+4]*y+R[B+5]*z,nz=R[B+6]*x+R[B+7]*y+R[B+8]*z,t=T[k],f=Math.hypot(b.ff[o],b.ff[o+1],b.ff[o+2]),on=b.mode[k]&&f>3?1:0;
    const high=Math.max(.05,b.fp[o+2]-b.floor+.05),face=-(nx*A.to[0]+ny*A.to[1]),v=on?0:Math.max(0,gust)*Math.pow(Math.min(1.2,high/1.5),.25)*s.open[k]*(.35+.65*Math.max(0,face)),still=Math.hypot(b.fv[o],b.fv[o+1],b.fv[o+2]),V=Math.hypot(v,on?0:Math.min(3,still));
    // blood comes up when it is hot and stays away when it is cold
    const flow=23*(t>34?1+(t-34):cl(1-(33-t)/12,.35,1)),hc=Math.max(3.5,12.1*Math.sqrt(V)),warmth=on?0:.62*A.sun*Math.max(0,nx*A.sunAt[0]+ny*A.sunAt[1]+nz*A.sunAt[2])*s.lit[k]+.08*A.sun*(nz*.5+.5),loss=on?(4+18*b.sf[k])*(t-b.th[k]):(4.7+hc)*(t-A.temp),hit=on?0:rain/3600*Math.max(0,nz*.8+Math.max(0,face)*.6*cl(A.wind/6))*(rain?1:0),film=cl(wet[k]/.03),dry=on?0:16.5*hc*Math.max(0,steam(t)-Pa)*(.03+.9*film);
    const heat=flow*(blood[k]-t)+warmth-loss-dry+hit*4186*(A.temp-t),t1=t+dt*heat/3500;T[k]=t1;wet[k]=cl(wet[k]+dt*(hit-(film>0?dry/2.43e6:0)),0,.06);rate[k]+=.35*((t1-t)/dt-rate[k]);
    used[k]+=(t1-used[k])*Math.min(1,dt/80);const base=cl(used[k],30.5,35.6),d=t1-base,g=keen[k];warm[k]=t1>46.5?.4:Math.min(1,g*(Math.max(0,d)/5.5+Math.max(0,rate[k])*1.6));cold[k]=Math.min(1,g*(Math.max(0,-d)/11*(t1<14?Math.max(.4,(t1-2)/12):1)+Math.max(0,-rate[k])*1.5));
    pain[k]=Math.min(1,Math.max(0,t1-43.6)/5+Math.max(0,15-t1)/16);
    const sw=cl((V-.45)/9),jump=Math.min(.55,Math.abs(V-s.last[k])*.6);s.last[k]+=.4*(V-s.last[k]);const drops=quiet?0:hit*3600*.02*dt*4,tap=drops&&b.rnd()<drops?1:0;quick[k]=on?0:Math.max(quick[k]*.45*(tap?0:1)*(hit?1:0),1-(1-Math.sqrt(sw)*(.45+jump))*(1-tap))}
  return s}
/* as if it had been in this weather for a good while already */
settle(sec=900){const s=this;s.T.set(s.blood);for(let k=0;k<s.n;k++)s.T[k]-=3.5;s.wet.fill(0);s.last.fill(0);s.rate.fill(0);s.when=-1;for(let i=0;i<sec/5;i++)s.one(5,true);s.used.set(s.T);s.rate.fill(0);s.one(.1,true);s.quick.fill(0);return s}
keep(){const o={};for(const k of['T','used','wet','cold','warm','quick','pain','rate','last','lit','open'])o[k]=Array.from(this[k]);o.when=this.when;return o}
back(o){for(const k in o)if(k!=='when')this[k].set(o[k]);this.when=o.when}
}
module.exports={Skin};
