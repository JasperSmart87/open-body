'use strict';
/* The body with its nerves and senses, in a world it can touch, see, hear and feel the weather of.
   Given: resting tone, a stretch reflex, real nerve delays, touch, pain, balance organs, sight, hearing, warmth and cold.
   Not given: any pose to aim for, any path, any rule for balance, any memory, and any idea of what is good or bad. That is for whoever lives in it. */
const fs=require('fs'),path=require('path'),zlib=require('zlib'),{Flesh}=require('./flesh.js'),{holds,BEARS}=require('./muscle.js'),{Skin}=require('./skin.js'),World=require('./world.js');
const F=n=>new Float32Array(n),D=n=>new Float64Array(n),TY={u1:Uint8Array,i4:Int32Array,f4:Float32Array,f8:Float64Array};
let whole=null,starts=null;
const anatomy=()=>{if(whole)return whole;const m=JSON.parse(fs.readFileSync(path.join(__dirname,'anatomy.json'),'utf8')),z=zlib.gunzipSync(fs.readFileSync(path.join(__dirname,'anatomy.bin.gz'))),b=z.buffer.slice(z.byteOffset,z.byteOffset+z.length);whole={meta:m};for(const k in m.arrays){const[t,at,n]=m.arrays[k];whole[k]=new TY[t](b,at,n)}return whole};
const ways=()=>starts||(starts=JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(__dirname,'starts.json.gz')))));
/* a small repeatable source of chance, so the same seed always gives the same life */
const chance=seed=>{let a=seed|0;const f=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};f.at=()=>a;f.go=x=>{a=x|0};return f};
/* the same body with the fingers, ribs and jaw held still, which is faster. Every bone keeps its weight and place */
const still=(o,hold)=>{const m=o.meta,nj=m.nj,keep=[];m.joints.forEach((n,j)=>{if(!hold.test(n))keep.push(j)});const N=keep.length,to=new Int32Array(nj+6).fill(-1);keep.forEach((j,i)=>to[j]=i);for(let i=0;i<6;i++)to[nj+i]=N+i;const r={...o,meta:{...m,joints:keep.map(j=>m.joints[j]),nj:N}};
  for(const[k,w]of Object.entries({lim:2,ax:3,k:1,d:1,arm:1,kstop:1,dstop:1,hold:1,child:1,strain:1})){if(!o[k])throw new Error('no '+k);if(o[k].length!==nj*w)throw new Error(k+' '+o[k].length);const a=new o[k].constructor(N*w);keep.forEach((j,i)=>{for(let c=0;c<w;c++)a[i*w+c]=o[k][j*w+c]});r[k]=a}
  const nl=o.lj.length,e=[];for(let i=0;i<nl;i++)if(to[o.lj[i]]>=0)e.push(i);const pick=(a,f)=>{const b=new a.constructor(e.length);e.forEach((i,k)=>b[k]=f(a[i]));return b};r.lj=pick(o.lj,j=>to[j]);r.lu=pick(o.lu,x=>x);r.arc0=pick(o.arc0,x=>x);const L=new o.lever.constructor(25*e.length);for(let q=0;q<25;q++)e.forEach((i,k)=>L[q*e.length+k]=o.lever[q*nl+i]);r.lever=L;
  r.order=Array.from(o.order).filter(j=>to[j]>=0).map(j=>to[j]);return r};
/* the places that can meet the world besides the soles: bone, where on it, how round it is there (metres), and what it is called */
const SPOTS=[["Pelvis",0.0723,0.1052,0.8637,0.0519,"seat"],["Pelvis",0.1287,0.0103,0.8985,0.0519,"hip"],["Pelvis",0.064,-0.0678,0.9509,0.0416,"front of the hip"],["L3",0.0351,0.0156,1.0226,0.0416,"lower back"],["L3",0.0313,-0.0683,1.0266,0.0416,"belly"],["T6",0.0786,0.0952,1.2871,0.0416,"upper back"],["Sternum",0.1023,-0.1415,1.2297,0.0416,"chest"],["Humerus",0.1772,0.0414,1.309,0.0391,"back of the shoulder"],["Humerus",0.1627,0.0611,1.3063,0.0391,"back of the shoulder"],["Humerus",0.1582,-0.0219,1.2901,0.0342,"front of the shoulder"],["Skull",0.0076,0.0564,1.5833,0.054,"back of the head"],["Skull",0.0031,-0.0742,1.5396,0.0432,"face"],["Skull",0.0364,0.0368,1.5664,0.054,"side of the head"],["Mandible",0.0028,-0.0039,1.4568,0.0216,"jaw"],["Femur",0.0794,0.0255,0.6405,0.0562,"back of the thigh"],["Femur",0.1072,-0.0458,0.6733,0.0562,"front of the thigh"],["Femur",0.1187,-0.0152,0.6926,0.0562,"outside of the thigh"],["Femur",0.0765,-0.0193,0.5199,0.0394,"thigh above the knee"],["Tibia",0.0804,-0.0022,0.475,0.037,"knee"],["Tibia",0.0921,0.0342,0.287,0.0317,"shin"],["Tibia",0.0784,0.0785,0.3313,0.0424,"calf"],["Ulna",0.226,0.0207,0.9875,0.0285,"elbow"],["Ulna",0.2533,-0.0347,0.8975,0.0285,"forearm"],["Hand",0.2541,-0.0527,0.8236,0.023,"heel of the hand"],["Hand",0.2572,-0.0874,0.7789,0.02,"hand"],["Hand",0.2342,-0.1113,0.7971,0.017,"hand"],["Hand",0.2163,-0.1499,0.7637,0.012,"thumb"],["Hand",0.2473,-0.1376,0.7082,0.011,"fingers"],["Hand",0.2533,-0.0692,0.708,0.011,"fingers"]];
/* what each part can take before it hurts, in newtons, pressed steadily against something flat and hard. A short knock may be twice that. From the body model in ISO/TS 15066 (measured on adults) */
const LIMIT={Skull:130,Mandible:65,Sternum:140,T6:210,L3:210,Pelvis:180,Humerus:150,Ulna:160,Hand:140,Femur:220,Tibia:130},SOLE=400;
/* resting is different from being pressed: the body's own weight spreads over a wide patch, and here one point stands for the whole patch. So these four, and the calf, may carry half as much again as they ever do when a limp body lies on stone. Knocks and falls keep the numbers above. This one is our choice, not from the standard */
const RESTING={Skull:185,Sternum:235,Pelvis:460,Femur:285};
/* how much of it the wind catches, in square metres */
const SAIL=[['Sternum',.18],['Pelvis',.12],['Skull',.05],['Femur',.07],['Tibia',.05],['Humerus',.03],['Ulna',.03]];

class Body extends Flesh{
constructor(opt={}){let o=anatomy();const small=opt.fingers?()=>false:j=>/finger|thumb|Jaw| rib /.test(j);if(!opt.fingers)o=still(o,/finger|thumb|Jaw| rib /);super(o);const s=this;s.fingers=!!opt.fingers;
  s.tone=opt.tone??.02;s.kv=.075*(opt.reflex??2);s.gainu=(1-s.tone)/1.5;s.rnd=chance(opt.seed??(Math.random()*2**31|0));
  // strands are gathered into the muscles they belong to. A muscle that runs along the whole spine is told apart by height: 1 is the lowest part
  const names=[],at={},of=new Int16Array(s.nu).fill(-1),long={};s.units.forEach((k,i)=>(long[k]=long[k]||[]).push(i));const part=new Map();
  for(const k in long){const l=long[k],spinal=l.some(i=>{for(let e=s.es[i];e<s.es[i+1];e++)if(/^[STLC]\d*-/.test(s.joints[s.ej[e]]))return true;return false});const lev=i=>{let t=0,n=0;for(let e=s.es[i];e<s.es[i+1];e++){t+=s.head[s.child[s.ej[e]]*3+2];n++}return n?t/n:0},m=spinal&&l.length>5?Math.min(6,Math.round(l.length/3)):1;l.slice().sort((a,b)=>lev(a)-lev(b)||a-b).forEach((i,r)=>part.set(i,m>1?' '+(1+Math.floor(r*m/l.length)):''))}
  s.units.forEach((u,i)=>{const[p,d]=u.split('|'),k=p+part.get(i)+'|'+d;let ok=false;for(let e=s.es[i];e<s.es[i+1];e++)if(!small(s.joints[s.ej[e]]))ok=true;if(ok)(at[k]=at[k]||[]).push(i)});
  for(const k of Object.keys(at).filter(k=>k.endsWith('|L')))for(const d of['L','R']){const q=k.slice(0,-1)+d;for(const i of at[q])of[i]=names.length;names.push((d==='L'?'Left ':'Right ')+k.slice(0,-2).replace(/ muscles?(?= \d|$)/,'').replace(/^./,c=>c.toLowerCase()))}
  s.muscles=names;s.mi_=new Map();names.forEach((n,i)=>{const k=n.toLowerCase();s.mi_.has(k)?s.mi_.get(k).push(i):s.mi_.set(k,[i])});s.of=of;s.na=names.length;                      // a muscle and its twin on the other side are neighbours: i^1
  s.js=[];s.joints.forEach((j,i)=>{if(!small(j)&&!/ toe /.test(j)&&!/ rib |Jaw/.test(j))s.js.push(i)});
  s.all=22;s.round();const n=s.all,part_=k=>s.segments[s.footSeg[k]].replace(/^(Left|Right) /,'');
  s.limit=D(n);for(let k=0;k<n;k++){s.limit[k]=k<22?SOLE:LIMIT[part_(k)];if(!s.limit[k])throw new Error('no limit '+part_(k))}for(let k=22;k<n;k++)if(part_(k)==='Tibia'&&s.bodySpots[k-22][3]>.44)s.limit[k]=220;   // the point of the knee
  s.resting=D(n);for(let k=0;k<n;k++)s.resting[k]=k<22?SOLE:s.bodySpots[k-22][6]==='calf'?205:RESTING[part_(k)]||s.limit[k];
  const FOOT=['heel','heel','outer edge of the foot','ball of the foot','ball of the foot','ball of the foot','big toe','toes','toes','toes','toes'];
  s.spots=Array.from({length:n},(_,k)=>k<22?(k<11?'left ':'right ')+FOOT[k%11]:(s.bodySpots[k-22][7]>0?'left ':'right ')+s.bodySpots[k-22][6]);
  s.touch=D(n);s.now_touch=D(n);s.mine=[];s.near_=new Map();
  s.sf=D(n).fill(1);s.edge=D(n).fill(1);s.gr=D(n).fill(.9);s.th=D(n);s.sore=D(n);s.sharp=D(n);s.slowf=D(n);s.forces=[];s.thing=null;s.heard=F(3);
  s.jl=s.js.length;s.jlimit=D(s.jl);s.jback=D(s.jl).fill(1);s.js.forEach((j,i)=>{s.jlimit[i]=.5*o.strain[j];for(const[n,a,b]of BEARS)if(n.test(s.joints[j])){s.jlimit[i]=a;s.jback[i]=a/b}});s.jsore=D(s.jl);s.jsharp=D(s.jl);s.jslow=D(s.jl);
  // sight: 15 across by 9 down, 120 degrees wide, from well below to a little above. Each point carries how near and how bright the thing is
  s.nx=15;s.ny=9;s.rays=[];for(let j=0;j<s.ny;j++)for(let i=0;i<s.nx;i++){const a=(i-7)*8.5/57.3,e=(-52+j*9.5)/57.3;s.rays.push([Math.sin(a)*Math.cos(e),-Math.cos(a)*Math.cos(e),Math.sin(e)])}
  const g=s.si.Skull;s.eye=[-s.head[g*3],-0.0813-s.head[g*3+1],1.5464-s.head[g*3+2]];const nv=s.nx*s.ny;s.view=F(nv*2);s.saw=new Int16Array(nv);s.far=F(nv);
  s.earAt=[0,-0.0054,0.0241];s.skin=new Skin(s);
  // the senses, one after another. `parts` says where each kind starts and how many there are
  s.parts={};let p=0;const add=(k,n)=>{s.parts[k]=[p,n];p+=n};add('joint angle',s.jl);add('joint speed',s.jl);add('pressure and drag under the soles',66);add('balance',9);add('own signals',s.na);add('hearing',3);add('pressure on the body',n-22);add('pain on the body',n-22);add('pain in the feet',2);add('nearness of what is seen',nv);add('brightness of what is seen',nv);add('strain in the joints',s.jl);add('cold',n);add('warmth',n);add('air and drops on the skin',n);s.no=p;
  // nerves: how long a signal takes, in moments of 1/120 s
  const L=o.late,mx=x=>{let m=0;for(const v of x)m=Math.max(m,v);return m};s.out=Int16Array.from({length:s.nu},(_,i)=>Math.max(1,Math.round((L[i]||.01)/s.dt)));s.in_=Math.ceil(Math.max(mx(o.feltLate),mx(o.soleLate))/s.dt);s.spin=2;
  s.D=16;s.sent=D(s.D*s.nu);s.film_=Array.from({length:s.D},()=>F(s.no));s.sp1=D(s.D*s.nu);s.act=F(s.na);s.now_=F(s.no);
  s.setWorld(opt.world||{});s.born(opt.start)}
/* the rest of the body that can meet the world */
round(){const s=this,L=[];for(const[g,x,y,z,r,say]of SPOTS)for(const e of[1,-1])L.push([s.bone(g,e),x*e,y,z,r,g,say,e]);const n0=22,n=s.all=n0+L.length,grow=(a,w)=>{const b=new a.constructor(n*w);b.set(a);return b};
  for(const[k,w]of[['fp',3],['fv',3],['ff',3],['anchor',3],['mode',1],['gz',1],['side',3],['footPoint',3],['footFirm',1]])s[k]=grow(s[k],w);s.footSeg=Array.from(s.footSeg);s.fr=new Float64Array(n);s.slide=new Float64Array(n*2);L.forEach(([g,x,y,z,r,name],i)=>{const k=n0+i;s.footSeg[k]=g;s.footPoint[k*3]=x;s.footPoint[k*3+1]=y;s.footPoint[k*3+2]=z;s.fr[k]=r;s.footFirm[k]=/Hand|Skull|Mandible|Tibia|Ulna/.test(name)?.4:.2});s.gz.fill(s.floor);let m=24;for(const g of s.footSeg)m=Math.max(m,s.chain[g].length);s.rowW=m;s.bodySpots=L}
/* ---------- the world ---------- */
/* put a world round the body: see world.js for what can be in it. Refused, with the reason, if something would stand inside the body */
setWorld(w,force){const s=this,W=World.make(w,s);if(!force&&s.alive){const k=s.blocked(W.blocks);if(k)throw new Error(k)}s.world=W.said;s.blocks=W.blocks;s.rugs=W.rugs;s.ground_=W.ground;s.g=-W.gravity;s.thing=W.sound;s.air=W.air;s.skin.shade();if(s.alive)s.look();return s}
blocked(bs){const s=this;for(const b of bs)for(let k=0;k<s.all;k++){const o=k*3,x=s.fp[o],y=s.fp[o+1],z=s.fp[o+2];if(x>b.x[0]&&x<b.x[1]&&y>b.y[0]&&y<b.y[1]&&z<s.floor+b.h-.03)return'the '+b.kind+' would be inside the body, at the '+s.spots[k]}return null}
/* somebody or something pushes: which bone, how hard (newtons: to the left, ahead, up), for how long */
push(bone,force,sec=.15){const g=this.si[bone];if(g===undefined)throw new Error('no bone called '+bone);this.forces.push({seg:g,force:[force[0],-force[1],force[2]],left:sec});return this}
wind_(){const s=this,A=s.air;if(!(A.wind>.3))return;s.gust+=((s.rnd()-.5)*2.2-s.gust)*.03;const V=Math.max(0,A.wind*(1+s.gust));for(const[n,a]of SAIL)for(const e of s.si[n]===undefined?[1,-1]:[1]){const g=s.bone(n,e),z=Math.max(.03,s.c[g*3+2]-s.floor),v=V*Math.pow(Math.min(1.2,z/1.5),.25),x=A.to[0]*v-s.w_v(g,0),y=A.to[1]*v-s.w_v(g,1),l=Math.hypot(x,y),f=.66*a*l;s.forces.push({seg:g,force:[f*x,f*y,0],left:s.dt})}}
w_v(b,i){const s=this;let t=s.v[s.nj+i];const o=s.root*3,w=[s.v[s.nj+3],s.v[s.nj+4],s.v[s.nj+5]],r=[s.c[b*3]-s.P[o],s.c[b*3+1]-s.P[o+1],s.c[b*3+2]-s.P[o+2]];return t+(i===0?w[1]*r[2]-w[2]*r[1]:w[2]*r[0]-w[0]*r[2])}
soles(){const s=this,{R,P,V0,Ax,v,head,footSeg,footPoint,fp,fv,fr,par,order,dofs,nj}=s,W=s.sv||(s.sv=D(s.ns*6));for(const b of order){const o=b*6,p=par[b];if(p<0){for(let c=0;c<6;c++)W[o+c]=0;for(let i=nj;i<nj+6;i++){const d=i*3,q=v[i];W[o]+=V0[d]*q;W[o+1]+=V0[d+1]*q;W[o+2]+=V0[d+2]*q;W[o+3]+=Ax[d]*q;W[o+4]+=Ax[d+1]*q;W[o+5]+=Ax[d+2]*q}}else for(let c=0;c<6;c++)W[o+c]=W[p*6+c];
    for(const i of dofs[b]){const d=i*3,q=v[i];W[o]+=V0[d]*q;W[o+1]+=V0[d+1]*q;W[o+2]+=V0[d+2]*q;W[o+3]+=Ax[d]*q;W[o+4]+=Ax[d+1]*q;W[o+5]+=Ax[d+2]*q}}
  for(let k=0;k<s.nf;k++){const b=footSeg[k],B=b*9,o3=k*3,w=b*6,x=footPoint[o3]-head[b*3],y=footPoint[o3+1]-head[b*3+1],z=footPoint[o3+2]-head[b*3+2],px=P[b*3]+R[B]*x+R[B+1]*y+R[B+2]*z,py=P[b*3+1]+R[B+3]*x+R[B+4]*y+R[B+5]*z,pz=P[b*3+2]+R[B+6]*x+R[B+7]*y+R[B+8]*z-fr[k];fp[o3]=px;fp[o3+1]=py;fp[o3+2]=pz;fv[o3]=W[w]+W[w+4]*pz-W[w+5]*py;fv[o3+1]=W[w+1]+W[w+5]*px-W[w+3]*pz;fv[o3+2]=W[w+2]+W[w+3]*py-W[w+4]*px}}
ground(A,b){const s=this,{n,dt,V0,Ax,fp,fv,ff,anchor,mode,footSeg,footFirm,pos,v,gz,side,sf,par,order,dofs,nj}=s,A0=s.A0||(s.A0=D(n*n)),b0=s.b0||(s.b0=D(n));s.soles();s.brush(A,b);A0.set(A);b0.set(b);
  for(const H of s.forces)if(H.left>0){const g=H.seg,Q=H.force,x=s.c[g*3],y=s.c[g*3+1],z=s.c[g*3+2],t=[y*Q[2]-z*Q[1],z*Q[0]-x*Q[2],x*Q[1]-y*Q[0]];for(const d of s.chain[g]){const o=d*3;b0[d]+=dt*(V0[o]*Q[0]+V0[o+1]*Q[1]+V0[o+2]*Q[2]+Ax[o]*t[0]+Ax[o+1]*t[1]+Ax[o+2]*t[2])}b.set(b0)}for(const H of s.forces)H.left-=dt;s.forces=s.forces.filter(H=>H.left>1e-9);
  if(!s.J_){const at=[],ptr=[0],who=[];for(const g of order){const c=s.chain[g],own=par[g]<0?[nj,nj+1,nj+2,nj+3,nj+4,nj+5,...dofs[g]]:Array.from(dofs[g]);s.own_=s.own_||[];s.own_[g]=[];for(const i of own){s.own_[g].push(ptr.length-1,i);for(const h of c){const p=pos[i],q=pos[h];who.push(h);at.push(p>=q?p*n+q:q*n+p);if(h===i)break}ptr.push(who.length)}}s.J_={at:Int32Array.from(at),ptr:Int32Array.from(ptr),who:Int32Array.from(who)};s.K_=D(s.ns*18);s.w_=D(s.ns*6);s.any_=new Uint8Array(s.ns);s.rev_=Array.from(order).reverse()}
  for(let k=0;k<s.nf;k++)s.meets(k);const slide=s.slide,K=s.K_,Y=s.w_,any=s.any_,{at,ptr,who}=s.J_,DD=[0,0,0],FF=[0,0,0];
  for(let pass=0;pass<4;pass++){if(pass){A.set(A0);b.set(b0)}K.fill(0);Y.fill(0);any.fill(0);let some=false;
    for(let k=0;k<s.nf;k++){if(!mode[k])continue;some=true;const o=k*3,g=footSeg[k],G=g*18,H=g*6,x=fp[o],y=fp[o+1],z=fp[o+2],kn=s.firm*footFirm[k]*sf[k],dn=s.soft*footFirm[k]*sf[k];any[g]=1;
      if(mode[k]===3){const ax=side[o],kb=kn*.5,db=dn*.5;DD[0]=DD[1]=DD[2]=FF[0]=FF[1]=FF[2]=0;DD[ax]=dt*(dt*kb+db);FF[ax]=-dt*kb*(fp[o+ax]-side[o+2])}
      else{const ks=mode[k]===1?kn*.6:0,ds=mode[k]===1?dn*.8:0;DD[0]=DD[1]=dt*(dt*ks+ds);DD[2]=dt*(dt*kn+dn);FF[0]=mode[k]===1?-dt*ks*(x-anchor[o]):dt*slide[k*2];FF[1]=mode[k]===1?-dt*ks*(y-anchor[o+1]):dt*slide[k*2+1];FF[2]=-dt*kn*(z-gz[k])}
      const a=DD[0],c=DD[1],e=DD[2];K[G]+=a;K[G+1]+=c;K[G+2]+=e;K[G+4]+=a*z;K[G+5]-=a*y;K[G+6]-=c*z;K[G+8]+=c*x;K[G+9]+=e*y;K[G+10]-=e*x;
      K[G+12]+=c*z*z+e*y*y;K[G+13]+=a*z*z+e*x*x;K[G+14]+=a*y*y+c*x*x;K[G+15]-=e*x*y;K[G+16]-=c*x*z;K[G+17]-=a*y*z;
      Y[H]+=FF[0];Y[H+1]+=FF[1];Y[H+2]+=FF[2];Y[H+3]+=y*FF[2]-z*FF[1];Y[H+4]+=z*FF[0]-x*FF[2];Y[H+5]+=x*FF[1]-y*FF[0]}
    if(some)for(const g of s.rev_){if(!any[g])continue;const G=g*18,H=g*6,p=par[g];if(p>=0){any[p]=1;for(let i=0;i<18;i++)K[p*18+i]+=K[G+i];for(let i=0;i<6;i++)Y[p*6+i]+=Y[H+i]}
      const l=s.own_[g];for(let u=0;u<l.length;u+=2){const e=l[u],i=l[u+1],d=i*3,v0=V0[d],v1=V0[d+1],v2=V0[d+2],a0=Ax[d],a1=Ax[d+1],a2=Ax[d+2];b[i]+=v0*Y[H]+v1*Y[H+1]+v2*Y[H+2]+a0*Y[H+3]+a1*Y[H+4]+a2*Y[H+5];
        const t0=K[G]*v0+K[G+3]*a0+K[G+4]*a1+K[G+5]*a2,t1=K[G+1]*v1+K[G+6]*a0+K[G+7]*a1+K[G+8]*a2,t2=K[G+2]*v2+K[G+9]*a0+K[G+10]*a1+K[G+11]*a2,t3=K[G+3]*v0+K[G+6]*v1+K[G+9]*v2+K[G+12]*a0+K[G+15]*a1+K[G+16]*a2,t4=K[G+4]*v0+K[G+7]*v1+K[G+10]*v2+K[G+15]*a0+K[G+13]*a1+K[G+17]*a2,t5=K[G+5]*v0+K[G+8]*v1+K[G+11]*v2+K[G+16]*a0+K[G+17]*a1+K[G+14]*a2;
        for(let q=ptr[e];q<ptr[e+1];q++){const h=who[q]*3;A[at[q]]+=V0[h]*t0+V0[h+1]*t1+V0[h+2]*t2+Ax[h]*t3+Ax[h+1]*t4+Ax[h+2]*t5}}}
    s.factor(A);s.solve(A,b,v);s.soles();let again=false;
    for(let k=0;k<s.nf;k++){const o=k*3;if(!mode[k]){ff[o]=ff[o+1]=ff[o+2]=0;continue}const kn=s.firm*footFirm[k]*sf[k],dn=s.soft*footFirm[k]*sf[k];
      if(mode[k]===3){const ax=side[o],q=-.5*kn*(fp[o+ax]+dt*fv[o+ax]-side[o+2])-.5*dn*fv[o+ax];ff[o]=ff[o+1]=ff[o+2]=0;if(q*side[o+1]<0){mode[k]=0;again=true}else ff[o+ax]=q;continue}
      ff[o+2]=-kn*(fp[o+2]+dt*fv[o+2]-gz[k])-dn*fv[o+2];if(ff[o+2]<0){mode[k]=0;ff[o]=ff[o+1]=ff[o+2]=0;again=true;continue}
      if(mode[k]===1){const ks=kn*.6,ds=dn*.8;ff[o]=-ks*(fp[o]+dt*fv[o]-anchor[o])-ds*fv[o];ff[o+1]=-ks*(fp[o+1]+dt*fv[o+1]-anchor[o+1])-ds*fv[o+1];const t=Math.hypot(ff[o],ff[o+1]),mx=s.gr[k]*ff[o+2];if(t>mx+1){mode[k]=2;slide[k*2]=ff[o]*mx/t;slide[k*2+1]=ff[o+1]*mx/t;again=true}}
      else{const t=Math.hypot(slide[k*2],slide[k*2+1]),mx=s.gr[k]*ff[o+2];ff[o]=slide[k*2];ff[o+1]=slide[k*2+1];if(Math.abs(t-mx)>.15*mx+2&&pass<2){slide[k*2]*=mx/(t+1e-9);slide[k*2+1]*=mx/(t+1e-9);again=true}}}
    if(!again)break}
  for(let k=0;k<s.nf;k++)if(mode[k]===2){const ks=s.firm*footFirm[k]*sf[k]*.6;mode[k]=1;anchor[k*3]=fp[k*3]+dt*fv[k*3]+slide[k*2]/ks;anchor[k*3+1]=fp[k*3+1]+dt*fv[k*3+1]+slide[k*2+1]/ks}}
near(x,y,z){for(const b of this.blocks)if(z<this.floor+b.h+.15&&x>b.x[0]-.2&&x<b.x[1]+.2&&y>b.y[0]-.2&&y<b.y[1]+.2)return true;return false}
/* does this spot of the body come down on something, or run into the side of it? */
meets(k){const s=this,{fp,fv,mode,gz,side,dt}=s,o=k*3,x=fp[o]+dt*fv[o],y=fp[o+1]+dt*fv[o+1],z=fp[o+2]+dt*fv[o+2],was=mode[k],w=k<22?0:s.fr[k]*.7;let best=null,g=s.floor,soft=s.ground_.soft,grip=s.ground_.grip,heat=s.ground_.heat,edge=1;
  for(const r of s.rugs)if(x>r.x[0]&&x<r.x[1]&&y>r.y[0]&&y<r.y[1]){soft=r.soft;grip=r.grip;heat=r.heat}
  if(s.blocks)for(const b of s.blocks){const x0=b.x[0]-w,x1=b.x[1]+w,y0=b.y[0]-w,y1=b.y[1]+w,top=s.floor+b.h;if(x<=x0||x>=x1||y<=y0||y>=y1||z>=top)continue;const d=[x-x0,x1-x,y-y0,y1-y],m=Math.min(...d);
    if(was&&was<3?Math.abs(gz[k]-top)<.004:fp[o+2]>=top-.004){if(top>g){g=top;soft=b.soft;grip=b.grip;heat=b.heat;edge=m<.03+w?1.6:1}continue}
    const i=d.indexOf(m);if(!best||m<best[2])best=[i>>1,i&1?1:-1,m,i===0?x0:i===1?x1:i===2?y0:y1,b.soft,top-z<.05?1.6:1,b.heat]}
  if(best){mode[k]=3;side[o]=best[0];side[o+1]=best[1];side[o+2]=best[3];s.sf[k]=best[4];s.edge[k]=best[5];s.th[k]=best[6];return}
  if(z>=g){mode[k]=0;return}gz[k]=g;s.sf[k]=soft;s.gr[k]=grip;s.th[k]=heat;s.edge[k]=edge;if(!was||was===3){mode[k]=1;s.anchor[o]=fp[o];s.anchor[o+1]=fp[o+1]}}
/* ---------- the touch of its own body ---------- */
/* a hand on the chest is felt twice: by the hand, and by the chest. Each side feels it at the nearest places its skin has, the nearest most, and there are only 80 */
untouched(){this.now_touch.fill(0);this.mine=[]}
touched(a,b,x,y,z,F){const s=this,on=g=>{let l=s.near_.get(g);if(!l){const part=n=>/^(Skull|Mandible|Hyoid)/.test(n)?'head':/^C\d/.test(n)?'neck':/ (Humerus|Ulna|Radius|Hand)/.test(n)?n.split(' ')[0]+' arm':/ (Femur|Tibia|Talus|Foot)/.test(n)?n.split(' ')[0]+' leg':'trunk',p=part(s.segments[g]);l=[];for(let k=0;k<s.all;k++){const q=part(s.segments[s.footSeg[k]]);if(q===p||p==='neck'&&(q==='head'||q==='trunk'))l.push(k)}s.near_.set(g,l)}
    let t=0,top=0,who=-1;const w=l.map(k=>{const o=k*3,d=(s.fp[o]-x)**2+(s.fp[o+1]-y)**2+(s.fp[o+2]-z)**2+4e-4,v=1/(d*d);t+=v;if(v>top){top=v;who=k}return v});l.forEach((k,i)=>s.now_touch[k]+=F*w[i]/t);return who},p=on(a),q=on(b);if(p>=0&&q>=0)s.mine.push([p,q,F])}
/* ---------- pain ---------- */
/* what a landing does: how hard, on which part, on what. Soft things spread the push, edges gather it. Its own flesh counts as the softest thing there is. A sore spot is tender for a while, then it heals */
hurts(){const s=this,{ff,sf,edge,limit,sore,sharp,slowf,dt}=s,q=Math.exp(-dt/.25),h=dt/25;for(let k=0;k<s.all;k++){const o=k*3,f=(s.mode[k]?Math.hypot(ff[o],ff[o+1],ff[o+2])*edge[k]*(.35+.65*sf[k]):0)+.35*s.touch[k];slowf[k]+=(f-slowf[k])*dt/.25;
    const x=Math.max(f*.5/limit[k],slowf[k]/s.resting[k])/(1-.4*sore[k])-1,hit=x<=0?0:x>2?1:x/2,was=sharp[k];sharp[k]=Math.max(was*q,hit);sore[k]+=hit*dt*6*(1-sore[k])-sore[k]*h}
  // the same rule for the joints: a joint forced past its range pulls on its ligaments. Held there it hurts, a short jerk may be twice as hard, and afterwards it aches for a while
  for(let i=0;i<s.js.length;i++){const j=s.js[i],f=s.kstop[j]*Math.abs(Math.min(s.q[j]-s.lim[j*2],0)*s.jback[i]+Math.max(s.q[j]-s.lim[j*2+1],0));s.jslow[i]+=(f-s.jslow[i])*dt/.25;const x=Math.max(f*.5,s.jslow[i])/(s.jlimit[i]*(1-.4*s.jsore[i]))-1,hit=x<=0?0:x>2?1:x/2;s.jsharp[i]=Math.max(s.jsharp[i]*q,hit);s.jsore[i]+=hit*dt*6*(1-s.jsore[i])-s.jsore[i]*h}}
/* ---------- balance organs, sight and hearing ---------- */
/* in the head: a slow sense of which way is up, corrected by gravity, and a quick sense of turning. In a place with no weight there is no up to be corrected by */
organ(dt){const s=this,{R,P,w}=s,b=s.si.Skull,B=b*9,o=s.earAt,E=s.inner,p=[0,1,2].map(i=>P[b*3+i]+R[B+i*3]*o[0]+R[B+i*3+1]*o[1]+R[B+i*3+2]*o[2]),into=v=>[0,1,2].map(i=>R[B+i]*v[0]+R[B+3+i]*v[1]+R[B+6+i]*v[2]);
  if(!E.up){E.up=into([0,0,1]);E.p=p;E.v=[0,0,0];E.f=E.up.slice()}const v=p.map((x,i)=>(x-E.p[i])/dt),a=v.map((x,i)=>(x-E.v[i])/dt);E.p=p;E.v=v;
  const g0=-s.g/9.81,g=into([a[0],a[1],a[2]-s.g]),k=1-Math.exp(-dt/.05),t=E.turn=into([w[b*3],w[b*3+1],w[b*3+2]]),u=E.up;for(let i=0;i<3;i++)E.f[i]+=k*(g[i]/9.81-E.f[i]);
  const l=Math.hypot(...E.f)+1e-9,c=g0<.02?0:.6*dt*Math.max(0,1-Math.abs(l/g0-1)*4),n=[u[0]-(t[1]*u[2]-t[2]*u[1])*dt+c*(E.f[0]/l-u[0]),u[1]-(t[2]*u[0]-t[0]*u[2])*dt+c*(E.f[1]/l-u[1]),u[2]-(t[0]*u[1]-t[1]*u[0])*dt+c*(E.f[2]/l-u[2])],m=Math.hypot(...n);E.up=n.map(x=>x/m)}
/* light: how near is whatever each point of sight falls on, and is it the thing that can be heard */
look(){const s=this,g=s.si.Skull,R=s.R,B=g*9,P=s.P,w=v=>[R[B]*v[0]+R[B+1]*v[1]+R[B+2]*v[2],R[B+3]*v[0]+R[B+4]*v[1]+R[B+5]*v[2],R[B+6]*v[0]+R[B+7]*v[1]+R[B+8]*v[2]],q=w(s.eye),E=[P[g*3]+q[0],P[g*3+1]+q[1],P[g*3+2]+q[2]],n=s.nx*s.ny,V=s.view,bs=s.blocks,W=s.saw;let T=null,tl=0;if(s.thing){T=[s.thing[0]-E[0],s.thing[1]-E[1],s.thing[2]-E[2]];tl=Math.hypot(...T)+1e-6}
  for(let r=0;r<n;r++){const d=w(s.rays[r]);let t=d[2]<-1e-3?(s.floor-E[2])/d[2]:9;if(t<0)t=0;let who=d[2]<-1e-3?-1:-2;for(let q=0;q<bs.length;q++){const b=bs[q];let lo=0,hi=t;for(let a=0;a<3;a++){const l=a===0?b.x[0]:a===1?b.y[0]:s.floor,h=a===0?b.x[1]:a===1?b.y[1]:s.floor+b.h;if(Math.abs(d[a])<1e-6){if(E[a]<l||E[a]>h){hi=-1;break}continue}let p=(l-E[a])/d[a],u=(h-E[a])/d[a];if(p>u){const z=p;p=u;u=z}if(p>lo)lo=p;if(u<hi)hi=u;if(hi<lo)break}if(hi>=lo&&hi>0&&lo<t){t=lo;who=q}}
    V[r]=1/(.3+t);W[r]=who;s.far[r]=t;let c=0;if(T&&tl<t+.15){const a=Math.acos(Math.min(1,(d[0]*T[0]+d[1]*T[1]+d[2]*T[2])/tl)),sz=Math.atan(.12/tl)+.08;c=Math.max(0,1-a/(sz*1.6))}V[n+r]=c}}
/* sound: which way it comes from, for the head as it is held, and how loud. Left, ahead, up */
hear(){const s=this,g=s.si.Skull,B=g*9,R=s.R,P=s.P,T=s.thing;if(!T){s.heard.fill(0);return}const d=[T[0]-P[g*3],T[1]-P[g*3+1],T[2]-P[g*3+2]],l=Math.hypot(...d)+1e-6,k=1/(l*(1+.4*l));s.heard[0]=(R[B]*d[0]+R[B+3]*d[1]+R[B+6]*d[2])*k;s.heard[1]=-(R[B+1]*d[0]+R[B+4]*d[1]+R[B+7]*d[2])*k;s.heard[2]=(R[B+2]*d[0]+R[B+5]*d[1]+R[B+8]*d[2])*k}
/* ---------- a life ---------- */
/* put down in the world: 'back', 'tummy', 'side', 'sitting', 'hands and knees' or 'standing'. Nobody holds it up. Everything it felt before is gone */
born(way='back'){const s=this,all=ways(),l=all.ways[way];if(!l)throw new Error('no such way to be put down: '+way+'. There is '+Object.keys(all.ways).join(', '));const b=l[Math.floor(s.rnd()*l.length)],q=D(s.nj),nq=all.joints.length;all.joints.forEach((j,i)=>{if(s.ji[j]!==undefined)q[s.ji[j]]=b[i]});return s.placed(q,b.slice(nq,nq+9),b.slice(nq+9,nq+12))}
/* put down with these joint angles, this way round (nine numbers), hips here */
placed(q,R0,P0){const s=this;s.alive=false;s.nf=22;s.reset();s.q.set(q);s.R0.set(R0);s.P0.set(P0);s.mech();s.nf=s.all;s.mode.fill(0);s.ff.fill(0);s.gz.fill(s.floor);s.sf.fill(1);s.edge.fill(1);s.soles();
  let up=0;for(const b of s.blocks||[])for(let k=0;k<s.all;k++){const o=k*3,x=s.fp[o],y=s.fp[o+1];if(x>b.x[0]&&x<b.x[1]&&y>b.y[0]&&y<b.y[1]){if(b.h>.6)throw new Error('the '+b.kind+' stands where the body would be put down: move it away from ahead 0, left 0');up=Math.max(up,b.h+s.floor-s.fp[o+2])}}if(up>0){s.P0[2]+=up+.002;s.mech();s.soles()}
  s.start=[s.P0[0],s.P0[1]];s.sent.fill(s.tone);s.sp1.fill(0);s.act.fill(0);s.a.fill(s.tone);s.tick=0;s.forces=[];s.gust=0;s.eff=0;s.mine=[];for(const a of[s.touch,s.now_touch,s.sore,s.sharp,s.slowf,s.jsore,s.jsharp,s.jslow])a.fill(0);s.inner={};s.organ(s.dt);s.look();s.skin.settle();s.film_[0].fill(0);s.feelAll();for(let i=1;i<s.D;i++)s.film_[i].set(s.film_[0]);for(let k=0;k<s.D;k++)for(let u=0;u<s.nu;u++)s.sp1[k*s.nu+u]=s.stretch[u]-1;s.alive=true;return s}
/* everything felt this instant, put on its way up the nerves */
feelAll(){const s=this,o=s.film_[s.tick%s.D],E=s.inner,a=(x,y)=>x>y?x:y;let p=0;s.hear();for(const j of s.js)o[p++]=s.q[j];for(const j of s.js)o[p++]=s.v[j]*.1;for(let k=0;k<66;k++)o[p++]=(s.ff[k]+(k%3===2?s.touch[(k-2)/3]:0))*.01;for(let i=0;i<3;i++)o[p++]=E.up[i];for(let i=0;i<3;i++)o[p++]=E.turn[i]*.3;for(let i=0;i<3;i++)o[p++]=E.f[i];for(let i=0;i<s.na;i++)o[p++]=s.act[i];for(let i=0;i<3;i++)o[p++]=s.heard[i];
  for(let k=22;k<s.all;k++)o[p++]=(s.ff[k*3+2]+s.touch[k])*.01;const K=s.skin.pain;for(let k=22;k<s.all;k++)o[p++]=a(a(s.sharp[k],.6*s.sore[k]),K[k]);for(let e=0;e<2;e++){let m=0;for(let k=e*11;k<e*11+11;k++)m=a(m,a(a(s.sharp[k],.6*s.sore[k]),K[k]));o[p++]=m}o.set(s.view,p);p+=s.view.length;for(let i=0;i<s.jl;i++)o[p++]=a(s.jsharp[i],.6*s.jsore[i]);o.set(s.skin.cold,p);p+=s.all;o.set(s.skin.warm,p);p+=s.all;o.set(s.skin.quick,p)}
/* what has reached the brain by now, about 40 thousandths of a second late. What it told its own muscles it knows at once */
senses(){const s=this,o=s.now_;o.set(s.film_[(s.tick-Math.min(s.tick,s.in_)+s.D)%s.D]);o.set(s.act,s.parts['own signals'][0]);return o}
/* one signal for every muscle, in the order of `muscles`, held for a thirtieth of a second. 0 is rest, 1 and more is hard, below 0 lets go even of the reflex */
live(act){const s=this;if(act.length!==s.na)throw new Error('needs '+s.na+' signals, one for each muscle');for(let i=0;i<s.na;i++){const v=act[i];s.act[i]=!(v>-1.5)?-1.5:v>1.5?1.5:v}return s.go()}
/* tell only some muscles something, by name. Where two muscles share a name both are told. The others keep doing what they were told before */
tell(some){const s=this,l=Object.entries(some).map(([n,v])=>{const i=s.mi_.get(n.toLowerCase());if(i===undefined)throw new Error('no muscle called "'+n+'"');if(!isFinite(v))throw new Error('the signal for "'+n+'" is not a number');return[i,+v]});for(const[a,v]of l)for(const i of a)s.act[i]=v<-1.5?-1.5:v>1.5?1.5:v;return s}
/* let a thirtieth of a second go by. Time only passes in here: between calls the world waits */
go(){const s=this;let eff=0;for(let h=0;h<4;h++){s.beat();eff+=s.eff}s.eff=eff/4;return s}
/* one moment, 1/120 s: signals go down the nerves, muscles pull, the world pushes back, senses go up */
beat(){const s=this,{nu,D,of,sent,sp1,out}=s,act=s.act,t=s.tick,o=(t%D)*nu,b=((t-Math.min(t,s.spin)+D)%D)*nu,c=((t-Math.min(t,s.spin+1)+D)%D)*nu;
  // the stretch reflex: a muscle that is suddenly pulled longer gives a quick kick back, and then lets go. It never holds the body in any pose. The brain's own signal comes on top and can overrule it
  for(let u=0;u<nu;u++){const x=sp1[b+u],r=s.kv*(x-sp1[c+u])/s.dt,g=of[u],e=s.tone+r+(g<0?0:s.gainu*act[g]);sent[o+u]=e<.005?.005:e>1?1:e}
  for(let u=0;u<nu;u++){const d=out[u];s.e[u]=sent[((t-Math.min(t,d)+D)%D)*nu+u]}
  s.wind_();s.step();for(let k=0;k<s.all;k++)s.touch[k]+=(s.now_touch[k]-s.touch[k])*s.dt/.025;s.tick++;const n=(s.tick%D)*nu;for(let u=0;u<nu;u++)sp1[n+u]=s.stretch[u]-1;s.organ(s.dt);s.feelAll();let eff=0;for(let u=0;u<nu;u++){const a=s.a[u];eff+=a*a*s.L0[u]*s.F[u]}s.eff=eff;s.hurts();if(s.tick%12===0){s.look();s.skin.one(.1)}return s}
/* ---------- simple facts about how things are, for whoever wants to care about them ---------- */
get facts(){const s=this,F=s.floor,g=s.si.Sternum*3,k=s.si.Skull*3,sum=a=>{let t=0;for(const x of a)t+=x;return t},T=s.thing;let on=0;for(let i=0;i<s.nf;i++)if(s.footSeg[i]===s.si.Skull||s.footSeg[i]===s.si.Mandible)on+=Math.hypot(s.ff[i*3],s.ff[i*3+1],s.ff[i*3+2]);let d=0;if(T){d=1e9;for(let i=22;i<s.all;i++)if(s.bodySpots[i-22][5]==='Hand')d=Math.min(d,Math.hypot(s.fp[i*3]-T[0],s.fp[i*3+1]-T[1],s.fp[i*3+2]-T[2]))}
  let cold=0,warm=0;for(let i=0;i<s.all;i++){cold+=s.skin.cold[i];warm+=s.skin.warm[i]}return{'head height':s.P[k+2]-F,'chest height':s.c[g+2]-F,'hip height':s.P0[2]-F,'head resting':Math.min(1,on/40),pain:Math.min(6,sum(s.sharp)+sum(s.jsharp)+sum(s.skin.pain)),effort:s.eff/1000,'distance ahead':-(s.P0[1]-s.start[1]),'distance left':s.P0[0]-s.start[0],'speed ahead':-s.v[s.nj+1],'hand to the sound':d,cold:cold/s.all,warm:warm/s.all,'face up':s.R0[7]<0?-s.R0[7]:0,'face down':s.R0[7]>0?s.R0[7]:0,upright:s.R0[8]}}
/* broken off from the world: something went wrong in the sums, or it was thrown away */
get lost(){const s=this;return!(s.P0[2]<30)||!(s.P0[2]>-1)||!isFinite(s.v[s.nj])}
/* ---------- keeping a life, only when asked ---------- */
keep(){const s=this,A={};for(const k of KEEP)A[k]=Array.from(s[k]);return{open_body:1,fingers:s.fingers,world:s.world,tick:s.tick,time:s.time,gust:s.gust,eff:s.eff,chance:s.rnd.at(),inner:s.inner,start:s.start,forces:s.forces,mine:s.mine,skin:s.skin.keep(),film:s.film_.map(f=>Array.from(f)),A}}
static back(k,opt={}){if(!k||k.open_body!==1)throw new Error('that is not a saved body');const s=new Body({...opt,fingers:k.fingers,world:k.world});for(const n of KEEP){if((n==='touch'||n==='tx'||n==='tu')&&!k.A[n])continue;   // kept before the body could feel itself
    if(!Array.isArray(k.A[n])||k.A[n].length!==s[n].length)throw new Error('the saved body does not fit: '+n);s[n].set(k.A[n])}s.film_.forEach((f,i)=>f.set(k.film[i]));Object.assign(s,{tick:k.tick,time:k.time,gust:k.gust,eff:k.eff,inner:JSON.parse(JSON.stringify(k.inner)),start:k.start.slice(),mine:JSON.parse(JSON.stringify(k.mine||[])),forces:JSON.parse(JSON.stringify(k.forces))});s.rnd.go(k.chance);s.skin.back(k.skin);s.mech();if(!k.A.tx){for(let u=0;u<s.nu;u++)s.tx[u]=holds(s,u,s.a[u])[1];s.mech()}   // kept before it had tendons: they start where they would have settled
    s.soles();s.look();return s}
}
const KEEP=['q','v','R0','P0','a','e','act','sent','sp1','ff','anchor','mode','gz','side','slide','sf','edge','gr','th','sore','sharp','slowf','jsore','jsharp','jslow','touch','view','heard','w','al','aP','tx','tu'];
module.exports={Body,chance,ways};
