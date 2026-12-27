'use strict';
/* The body as physics: 131 bones with weight, joints with ligaments that stop them at the end of their range, and 1,146 strands of muscle that can only pull.
   signal -> muscle (30 ms) -> tension -> lever -> joint, against weight, momentum, ligaments and the muscles on the other side.
   Nothing here aims for a pose, keeps balance, or takes a step. Units: metres, kilograms, seconds, newtons, radians. x is the body's left, -y is ahead of it, z is up, as it stands at the start. */
const{strengths,fibres,hill}=require('./muscle.js');
const clamp=(x,a,b)=>x<a?a:x>b?b:x,F64=n=>new Float64Array(n),I32=n=>new Int32Array(n);
const mul3=(a,b)=>{const o=[0,0,0,0,0,0,0,0,0];for(let i=0;i<3;i++)for(let j=0;j<3;j++)o[i*3+j]=a[i*3]*b[j]+a[i*3+1]*b[3+j]+a[i*3+2]*b[6+j];return o},
turn3=(x,y,z)=>{const t=Math.hypot(x,y,z);if(t<1e-12)return[1,0,0,0,1,0,0,0,1];x/=t;y/=t;z/=t;const S=Math.sin(t),C=1-Math.cos(t);return[1-C*(y*y+z*z),-S*z+C*x*y,S*y+C*x*z,S*z+C*x*y,1-C*(x*x+z*z),-S*x+C*y*z,-S*y+C*x*z,S*x+C*y*z,1-C*(x*x+y*y)]};
/* where two straight lengths come nearest: how far along each, and how far apart */
const near=(a,b,c,d)=>{const t=x=>x<0?0:x>1?1:x,ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-c[0],vy=d[1]-c[1],vz=d[2]-c[2],wx=a[0]-c[0],wy=a[1]-c[1],wz=a[2]-c[2],A=ux*ux+uy*uy+uz*uz,E=vx*vx+vy*vy+vz*vz,B=ux*vx+uy*vy+uz*vz,C=ux*wx+uy*wy+uz*wz,F=vx*wx+vy*wy+vz*wz,q=A*E-B*B;let S,T;if(E<1e-12){T=0;S=t(-C/A)}else{S=q>1e-6*A*E?t((B*F-C*E)/q):.5;T=(B*S+F)/E;if(T<0){T=0;S=t(-C/A)}else if(T>1){T=1;S=t((B-C)/A)}}
  const x=wx+ux*S-vx*T,y=wy+uy*S-vy*T,z=wz+uz*S-vz*T;return[S,T,Math.sqrt(x*x+y*y+z*z)]};
class Flesh{
constructor(o){
  const s=this,m=o.meta;s.o=o;s.joints=m.joints;s.units=m.units;s.segments=m.segments;s.nj=m.nj;s.nu=m.nu;s.ns=m.ns;s.n=s.nj+6;s.dt=1/120;s.g=-9.81;s.floor=m.floor;
  for(const k of['F','L0','lim','m','com','I','head','ax','k','d','arm','kstop','dstop','hold','arc0','glW','footFirm','par','child','footSeg','lj','lu'])s[k]=o[k];
  s.ji={};s.joints.forEach((n,i)=>s.ji[n]=i);s.si={};s.segments.forEach((n,i)=>s.si[n]=i);
  const nj=s.nj,ns=s.ns,nu=s.nu,n=s.n;s.nl=s.lj.length;
  // muscle table: one row of 25 angles per tendon crossing, sorted by muscle and then by place in the big sum
  s.pos=I32(n);for(let k=0;k<n;k++)s.pos[o.order[k]]=k;
  const id=[...Array(s.nl).keys()].sort((a,b)=>s.lu[a]-s.lu[b]||s.pos[s.lj[a]]-s.pos[s.lj[b]]);
  s.ej=I32(s.nl);s.ep=I32(s.nl);s.es=I32(nu+1);s.tab=F64(s.nl*25);s.arc=F64(s.nl*25);s.a0=F64(s.nl);
  id.forEach((e,k)=>{const j=s.lj[e];s.ej[k]=j;s.ep[k]=s.pos[j];s.es[s.lu[e]+1]++;s.a0[k]=o.arc0[e];const h=(s.lim[j*2+1]-s.lim[j*2])/24;for(let r=0;r<25;r++){s.tab[k*25+r]=o.lever[r*s.nl+e];if(r)s.arc[k*25+r]=s.arc[k*25+r-1]+(s.tab[k*25+r]+s.tab[k*25+r-1])/2*h}});
  for(let u=0;u<nu;u++)s.es[u+1]+=s.es[u];
  // bones in order, their joints, and for every joint the joints that carry it
  s.dofs=Array.from({length:ns},()=>[]);for(let j=0;j<nj;j++)s.dofs[s.child[j]].push(j);
  s.order=[];const seen=new Uint8Array(ns);while(s.order.length<ns)for(let b=0;b<ns;b++)if(!seen[b]&&(s.par[b]<0||seen[s.par[b]])){seen[b]=1;s.order.push(b)}
  s.root=s.order.find(b=>s.par[b]<0);const chain=[];for(const b of s.order)chain[b]=(s.par[b]<0?[nj,nj+1,nj+2,nj+3,nj+4,nj+5]:chain[s.par[b]]).concat(s.dofs[b]);s.chain=chain.map(c=>I32(c.length).map((_,i)=>c[i]));
  s.kid=I32(n).fill(s.root);for(let j=0;j<nj;j++)s.kid[j]=s.child[j];
  const mi=[],mj=[];for(let j=0;j<n;j++)for(const i of chain[s.kid[j]]){mi.push(i);mj.push(j);if(i===j)break}
  s.mi=I32(mi.length).map((_,k)=>mi[k]);s.mj=I32(mj.length).map((_,k)=>mj[k]);s.mv=F64(mi.length);s.mp=I32(mi.length).map((_,k)=>{const a=s.pos[mi[k]],b=s.pos[mj[k]];return Math.max(a,b)*n+Math.min(a,b)});
  // which places of the big sum are ever used, once and for all
  const Z=new Uint8Array(n*n);for(const p of s.mp)Z[p]=1;for(let u=0;u<nu;u++)for(let a=s.es[u];a<s.es[u+1];a++)for(let b=s.es[u];b<=a;b++)Z[s.ep[a]*n+s.ep[b]]=1;
  s.gl=['Left','Right'].map(k=>[[s.ji[k+' collarbone|raise'],s.ji[k+' collarbone|forward'],s.ji[k+' shoulder blade|rotate']],[s.ji[k+' shoulder blade|tilt'],s.ji[k+' shoulder blade|swivel']]]);
  for(const[ms,sl]of s.gl)for(const a of[...ms,...sl])for(const b of[...ms,...sl]){const i=s.pos[a],j=s.pos[b];if(i>=j)Z[i*n+j]=1}
  const L=[];for(let c=0;c<n;c++){Z[c*n+c]=1;const l=[];for(let r=c+1;r<n;r++)if(Z[r*n+c])l.push(r);L.push(l);for(let a=0;a<l.length;a++)for(let b=0;b<=a;b++)Z[l[a]*n+l[b]]=1}
  s.Ls=I32(n+1);L.forEach((l,c)=>s.Ls[c+1]=s.Ls[c]+l.length);s.Li=I32(s.Ls[n]);L.forEach((l,c)=>l.forEach((r,k)=>s.Li[s.Ls[c]+k]=r));
  s.A=F64(n*n);s.tmp=F64(n);s.rhs=F64(n);
  // state and room to work in
  s.q=F64(nj);s.v=F64(n);for(const k of['a','e','stretch','fl','tension','sp'])s[k]=F64(nu);
  s.R=F64(ns*9);s.P=F64(ns*3);s.c=F64(ns*3);s.Ax=F64(n*3);s.V0=F64(n*3);s.cm=F64(ns);s.ch=F64(ns*3);s.cI=F64(ns*6);s.w=F64(ns*3);s.al=F64(ns*3);s.aP=F64(ns*3);s.f=F64(ns*3);s.t=F64(ns*3);s.G=F64(n);s.C=F64(n);s.r=F64(s.nl);s.Tq=F64(s.nl);
  s.R0=F64(9);s.P0=F64(3);s.mass=0;for(let b=0;b<ns;b++)s.mass+=s.m[b];
  // bearing weight, small joints are held by their ligaments, not by loose tissue: toes stay flat and fingers do not twitch
  s.k=Float64Array.from(s.k);s.d=Float64Array.from(s.d);s.joints.forEach((j,i)=>{const t=/ toe /.test(j),f=/finger|thumb/.test(j);if(t){s.k[i]*=/knuckle/.test(j)?4:12;s.d[i]*=/knuckle/.test(j)?4:8}else if(f)s.d[i]*=3});
  s.nf=s.footSeg.length;s.footPoint=Float64Array.from(o.footPoint);s.fp=F64(s.nf*3);s.fv=F64(s.nf*3);s.ff=F64(s.nf*3);s.anchor=F64(s.nf*3);s.mode=new Uint8Array(s.nf);s.gz=F64(s.nf).fill(s.floor);s.side=F64(s.nf*3);s.firm=60000;s.soft=500;s.kc=150;s.time=0;s.F=Float64Array.from(s.F);strengths(s);fibres(s)}
/* a bone by its plain name and its side: 1 is the body's left, -1 its right. Bones in the middle have no side */
bone(g,e){const i=this.si[g];return i===undefined?this.si[(e<0?'Right ':'Left ')+g]:i}
reset(){const s=this;for(const k of['tx','tu','tP','tQ'])s[k].fill(0);for(const k of['q','v','ff','w','al','aP','f','t','anchor'])s[k].fill(0);s.gz.fill(s.floor);s.a.fill(.01);s.e.fill(.01);s.mode.fill(0);s.R0.set([1,0,0,0,1,0,0,0,1]);for(let i=0;i<3;i++)s.P0[i]=s.head[s.root*3+i];s.time=0;s.mech()}
/* ---------- the body's shape and weight right now ---------- */
frames(){const s=this,{R,P,Ax,V0,ax,head,q,par,nj}=s;
  for(const b of s.order){const p=par[b],B=b*9;let m0,m1,m2,m3,m4,m5,m6,m7,m8;
    if(p<0){for(let i=0;i<9;i++)R[B+i]=s.R0[i];for(let i=0;i<3;i++)P[b*3+i]=s.P0[i];for(let i=0;i<3;i++){const t=(nj+i)*3,r=(nj+3+i)*3;for(let k=0;k<3;k++){Ax[t+k]=0;V0[t+k]=i===k?1:0;Ax[r+k]=i===k?1:0}
        const x=P[b*3],y=P[b*3+1],z=P[b*3+2],e0=Ax[r],e1=Ax[r+1],e2=Ax[r+2];V0[r]=y*e2-z*e1;V0[r+1]=z*e0-x*e2;V0[r+2]=x*e1-y*e0}continue}
    const Q=p*9,dx=head[b*3]-head[p*3],dy=head[b*3+1]-head[p*3+1],dz=head[b*3+2]-head[p*3+2];m0=R[Q];m1=R[Q+1];m2=R[Q+2];m3=R[Q+3];m4=R[Q+4];m5=R[Q+5];m6=R[Q+6];m7=R[Q+7];m8=R[Q+8];
    const px=P[p*3]+m0*dx+m1*dy+m2*dz,py=P[p*3+1]+m3*dx+m4*dy+m5*dz,pz=P[p*3+2]+m6*dx+m7*dy+m8*dz;P[b*3]=px;P[b*3+1]=py;P[b*3+2]=pz;
    for(const d of s.dofs[b]){const x=ax[d*3],y=ax[d*3+1],z=ax[d*3+2],wx=m0*x+m1*y+m2*z,wy=m3*x+m4*y+m5*z,wz=m6*x+m7*y+m8*z;Ax[d*3]=wx;Ax[d*3+1]=wy;Ax[d*3+2]=wz;V0[d*3]=py*wz-pz*wy;V0[d*3+1]=pz*wx-px*wz;V0[d*3+2]=px*wy-py*wx;
      const S=Math.sin(q[d]),C=1-Math.cos(q[d]),t0=1-C*(y*y+z*z),t1=-S*z+C*x*y,t2=S*y+C*x*z,t3=S*z+C*x*y,t4=1-C*(x*x+z*z),t5=-S*x+C*y*z,t6=-S*y+C*x*z,t7=S*x+C*y*z,t8=1-C*(x*x+y*y);
      const n0=m0*t0+m1*t3+m2*t6,n1=m0*t1+m1*t4+m2*t7,n2=m0*t2+m1*t5+m2*t8,n3=m3*t0+m4*t3+m5*t6,n4=m3*t1+m4*t4+m5*t7,n5=m3*t2+m4*t5+m5*t8,n6=m6*t0+m7*t3+m8*t6,n7=m6*t1+m7*t4+m8*t7,n8=m6*t2+m7*t5+m8*t8;m0=n0;m1=n1;m2=n2;m3=n3;m4=n4;m5=n5;m6=n6;m7=n7;m8=n8}
    R[B]=m0;R[B+1]=m1;R[B+2]=m2;R[B+3]=m3;R[B+4]=m4;R[B+5]=m5;R[B+6]=m6;R[B+7]=m7;R[B+8]=m8}}
mech(){const s=this,{R,P,Ax,V0,c,cm,ch,cI,m,com,head,I,par,n,nj,nu,G,C}=s,g=s.g;s.frames();
  // weight carried by each bone and everything beyond it
  for(let b=0;b<s.ns;b++){const x=com[b*3]-head[b*3],y=com[b*3+1]-head[b*3+1],z=com[b*3+2]-head[b*3+2],B=b*9,k=m[b],cx=P[b*3]+R[B]*x+R[B+1]*y+R[B+2]*z,cy=P[b*3+1]+R[B+3]*x+R[B+4]*y+R[B+5]*z,cz=P[b*3+2]+R[B+6]*x+R[B+7]*y+R[B+8]*z;c[b*3]=cx;c[b*3+1]=cy;c[b*3+2]=cz;cm[b]=k;ch[b*3]=k*cx;ch[b*3+1]=k*cy;ch[b*3+2]=k*cz;const o=b*6;cI[o]=k*(cy*cy+cz*cz)+I[b];cI[o+1]=k*(cx*cx+cz*cz)+I[b];cI[o+2]=k*(cx*cx+cy*cy)+I[b];cI[o+3]=-k*cx*cy;cI[o+4]=-k*cx*cz;cI[o+5]=-k*cy*cz}
  for(let i=s.order.length-1;i>0;i--){const b=s.order[i],p=par[b];if(p<0)continue;cm[p]+=cm[b];for(let k=0;k<3;k++)ch[p*3+k]+=ch[b*3+k];for(let k=0;k<6;k++)cI[p*6+k]+=cI[b*6+k]}
  let e=0;for(let j=0;j<n;j++){const b=s.kid[j],ax=Ax[j*3],ay=Ax[j*3+1],az=Ax[j*3+2],vx=V0[j*3],vy=V0[j*3+1],vz=V0[j*3+2],M=cm[b],hx=ch[b*3],hy=ch[b*3+1],hz=ch[b*3+2],o=b*6;
    const px=M*vx+ay*hz-az*hy,py=M*vy+az*hx-ax*hz,pz=M*vz+ax*hy-ay*hx,lx=hy*vz-hz*vy+cI[o]*ax+cI[o+3]*ay+cI[o+4]*az,ly=hz*vx-hx*vz+cI[o+3]*ax+cI[o+1]*ay+cI[o+5]*az,lz=hx*vy-hy*vx+cI[o+4]*ax+cI[o+5]*ay+cI[o+2]*az;
    for(;e<s.mj.length&&s.mj[e]===j;e++){const i=s.mi[e]*3;s.mv[e]=V0[i]*px+V0[i+1]*py+V0[i+2]*pz+Ax[i]*lx+Ax[i+1]*ly+Ax[i+2]*lz}
    if(j<nj)s.mv[e-1]+=s.arm[j];G[j]=vz*g*M+ax*(hy*g)+ay*(-hx*g)}
  s.bias();
  // muscles: lever arms, lengths, how much force their length allows
  const{tab,arc,ej,es,r,Tq,q,lim,a0,stretch,fl,F,L0}=s;for(let u=0;u<nu;u++){let t=0;for(let k=es[u];k<es[u+1];k++){const j=ej[k],lo=lim[j*2],hi=lim[j*2+1];let w=(q[j]-lo)/Math.max(hi-lo,1e-6);w=(w<0?0:w>1?1:w)*24;let i=w|0;if(i>23)i=23;const f=w-i,o=k*25+i;r[k]=tab[o]*(1-f)+tab[o+1]*f;t+=arc[o]*(1-f)+arc[o+1]*f-a0[k]}
    const x=1-t/L0[u],y=s.fb?(x-s.tx[u]-s.fb[u])*s.fw[u]:0;stretch[u]=x;fl[u]=s.fb?clamp(Math.exp(-y*y),s.fm[u],1):1;const T=F[u]*fl[u];for(let k=es[u];k<es[u+1];k++)Tq[k]=r[k]*T}}
/* forces that come from moving limbs swinging each other */
bias(){const s=this,{v,w,al,aP,P,Ax,V0,c,m,f,t,C,par,n,nj}=s;let mx=0;for(let i=0;i<n;i++)mx=Math.max(mx,Math.abs(v[i]));if(mx<=1e-2){C.fill(0);w.fill(0);return}
  for(const b of s.order){const p=par[b],B=b*3;let ox,oy,oz,ex=0,ey=0,ez=0;if(p<0){ox=v[nj+3];oy=v[nj+4];oz=v[nj+5];aP[B]=aP[B+1]=aP[B+2]=0}
    else{const Q=p*3,rx=P[B]-P[Q],ry=P[B+1]-P[Q+1],rz=P[B+2]-P[Q+2];ox=w[Q];oy=w[Q+1];oz=w[Q+2];ex=al[Q];ey=al[Q+1];ez=al[Q+2];const ux=oy*rz-oz*ry,uy=oz*rx-ox*rz,uz=ox*ry-oy*rx;aP[B]=aP[Q]+ey*rz-ez*ry+oy*uz-oz*uy;aP[B+1]=aP[Q+1]+ez*rx-ex*rz+oz*ux-ox*uz;aP[B+2]=aP[Q+2]+ex*ry-ey*rx+ox*uy-oy*ux;
      for(const d of s.dofs[b]){const x=Ax[d*3],y=Ax[d*3+1],z=Ax[d*3+2],k=v[d];ex+=(oy*z-oz*y)*k;ey+=(oz*x-ox*z)*k;ez+=(ox*y-oy*x)*k;ox+=x*k;oy+=y*k;oz+=z*k}}
    w[B]=ox;w[B+1]=oy;w[B+2]=oz;al[B]=ex;al[B+1]=ey;al[B+2]=ez;const rx=c[B]-P[B],ry=c[B+1]-P[B+1],rz=c[B+2]-P[B+2],ux=oy*rz-oz*ry,uy=oz*rx-ox*rz,uz=ox*ry-oy*rx,k=m[b],fx=k*(aP[B]+ey*rz-ez*ry+oy*uz-oz*uy),fy=k*(aP[B+1]+ez*rx-ex*rz+oz*ux-ox*uz),fz=k*(aP[B+2]+ex*ry-ey*rx+ox*uy-oy*ux);
    f[B]=fx;f[B+1]=fy;f[B+2]=fz;t[B]=c[B+1]*fz-c[B+2]*fy;t[B+1]=c[B+2]*fx-c[B]*fz;t[B+2]=c[B]*fy-c[B+1]*fx}
  for(let i=s.order.length-1;i>0;i--){const b=s.order[i],p=par[b];if(p>=0)for(let k=0;k<3;k++){f[p*3+k]+=f[b*3+k];t[p*3+k]+=t[b*3+k]}}
  for(let j=0;j<n;j++){const b=s.kid[j]*3,o=j*3;C[j]=V0[o]*f[b]+V0[o+1]*f[b+1]+V0[o+2]*f[b+2]+Ax[o]*t[b]+Ax[o+1]*t[b+1]+Ax[o+2]*t[b+2]}}
times(x,out){const{mi,mj,mv}=this;out.fill(0);for(let k=0;k<mv.length;k++){const i=mi[k],j=mj[k],a=mv[k];out[i]+=a*x[j];if(i!==j)out[j]+=a*x[i]}return out}
/* ---------- the big sum: factor in place, then solve ---------- */
factor(A){const{n,Ls,Li,tmp}=this;for(let c=0;c<n;c++){const d=Math.sqrt(Math.max(A[c*n+c],1e-14)),s0=Ls[c],s1=Ls[c+1];A[c*n+c]=d;for(let k=s0;k<s1;k++){const o=Li[k]*n+c;tmp[k-s0]=A[o]/=d}
  for(let k=s0;k<s1;k++){const l=tmp[k-s0];if(l===0)continue;const o=Li[k]*n;for(let h=s0;h<=k;h++)A[o+Li[h]]-=l*tmp[h-s0]}}}
solve(A,b,x){const{n,Ls,Li,rhs,pos}=this,N=b.length;rhs.fill(0);for(let i=0;i<N;i++)rhs[pos[i]]=b[i];for(let c=0;c<n;c++){const t=rhs[c]/=A[c*n+c];for(let k=Ls[c];k<Ls[c+1];k++)rhs[Li[k]]-=A[Li[k]*n+c]*t}
  for(let c=n-1;c>=0;c--){let t=rhs[c];for(let k=Ls[c];k<Ls[c+1];k++)t-=A[Li[k]*n+c]*rhs[Li[k]];rhs[c]=t/A[c*n+c]}for(let i=0;i<N;i++)x[i]=rhs[pos[i]];return x}
/* each shoulder blade glides on the ribs under it */
ribs(q,g,N){this.gl.forEach(([ms,sl],k)=>{const a=q[ms[0]],b=q[ms[1]],c=q[ms[2]],W=this.glW,f=[a,b,c,a*a,b*b,c*c,a*b,a*c,b*c],D=[[1,0,0],[0,1,0],[0,0,1],[2*a,0,0],[0,2*b,0],[0,0,2*c],[b,a,0],[c,0,a],[0,c,b]];for(let h=0;h<2;h++){let t=0;for(let i=0;i<9;i++)t+=f[i]*W[i*2+h];g[k*2+h]=t;if(N)for(let e=0;e<3;e++){let y=0;for(let i=0;i<9;i++)y-=W[i*2+h]*D[i][e];N[k*6+h*3+e]=y}}});return g}
speeds(v,out){const{nu,es,ej,r}=this;for(let u=0;u<nu;u++){let t=0;for(let e=es[u];e<es[u+1];e++)t+=r[e]*v[ej[e]];out[u]=t}return out}
/* ---------- one moment, 1/120 s ---------- */
step(){const s=this,{dt,nj,nu,n,a,e,F,fl,L0,es,ej,ep,r,G,C,hold,k,d,q,v,lim,kstop,dstop,A,pos,sp,mv,mp}=s;
  const lag=1-Math.exp(-dt/.03),tau=s.tq||(s.tq=F64(n)),b=s.b2||(s.b2=F64(n)),N=s.Ng||(s.Ng=F64(12)),g=s.g4||(s.g4=F64(4));
  A.fill(0);for(let j=0;j<nj;j++)tau[j]=G[j]+hold[j]-C[j]-k[j]*q[j];for(let i=nj;i<n;i++)tau[i]=G[i]-C[i];
  for(let u=0;u<nu;u++){a[u]+=(e[u]-a[u])*lag;let T=a[u]*F[u]*fl[u],w=T/(4.8*L0[u])*dt;const K=s.tk[u];if(K>0){const b=T*hill(s.tu[u])*s.tv[u]+1e-9,g=1/(K+b);s.tP[u]=(T+b*s.tx[u])*g;s.tQ[u]=b*g;T=K*s.tP[u];w=dt*dt*K*s.tQ[u]/L0[u]}for(let p=es[u],q1=es[u+1],i=p;i<q1;i++){tau[ej[i]]+=r[i]*T;const o=ep[i]*n,h=r[i]*w;for(let c=p;c<=i;c++)A[o+ep[c]]+=h*r[c]}}
  for(let i=0;i<mv.length;i++)A[mp[i]]+=mv[i];
  for(let j=0;j<nj;j++){const lo=Math.min(q[j]-lim[j*2],0),hi=Math.max(q[j]-lim[j*2+1],0),on=lo<0||hi>0,p=pos[j]*(n+1);A[p]+=dt*d[j]+dt*dt*k[j];if(on){A[p]+=dt*dstop[j]+dt*dt*kstop[j];tau[j]-=kstop[j]*(lo+hi)}}
  s.ribs(q,g,N);s.gl.forEach(([ms,sl],i)=>{for(let h=0;h<2;h++){const J=[...ms,sl[h]],w=[N[i*6+h*3],N[i*6+h*3+1],N[i*6+h*3+2],1],er=q[sl[h]]-g[i*2+h];for(let x=0;x<4;x++){tau[J[x]]-=w[x]*s.kc*er;for(let y=0;y<4;y++){const P=pos[J[x]],Q=pos[J[y]];if(P>=Q)A[P*n+Q]+=(dt*dt+.02*dt)*s.kc*w[x]*w[y]}}}});
  s.times(v,b);for(let i=0;i<n;i++)b[i]+=dt*tau[i];
  s.ground(A,b);
  for(let j=0;j<nj;j++)q[j]+=dt*v[j];s.drift(dt);
  s.speeds(v,sp);let pw=0;for(let u=0;u<nu;u++){const T=a[u]*F[u]*fl[u];s.tension[u]=T*(1-clamp(sp[u]/(4.8*L0[u]),-.5,1))}s.time+=dt;(s.was||(s.was=F64(nu))).set(s.stretch);s.mech();s.give(s.was)}
/* each tendon has given or taken some length in this moment: how long the fibres are now, how fast they went, and what the muscle pulls with */
give(was){const s=this,{nu,tk,tx,tu,tv,tP,tQ,fb,fw,fm,F,fl,stretch,es,r,Tq}=s;for(let u=0;u<nu;u++)if(tk[u]>0){const d=was[u]-stretch[u],y=Math.max(tP[u]-tQ[u]*d,0);tu[u]=(y-tx[u]+d)*tv[u];tx[u]=y;s.tension[u]=tk[u]*y;const z=(stretch[u]-y-fb[u])*fw[u];fl[u]=clamp(Math.exp(-z*z),fm[u],1);const T=F[u]*fl[u];for(let k=es[u];k<es[u+1];k++)Tq[k]=r[k]*T}}
/* an arm cannot go into anything it can reach: hips, waist, ribs, chest, neck, head, thighs, shins, feet, and the other arm. A leg cannot go into the belly, ribs, chest, neck or head, nor a shin or foot into the hips. All of it is round lengths, as thick as the flesh is there. Each length is held off by the deepest place on every bone it presses into, and both sides feel the push */
reach(body){const s=this,{head,chain}=s,cap=([g,p,r0,q,r1],e)=>{const n=s.bone(g,e),h=a=>[a[0]*e-head[n*3],a[1]-head[n*3+1],a[2]-head[n*3+2]],o=h(p),u=h(q);return{g:n,name:g,e,r0,r1,o,u,p:[p[0]*e,p[1],p[2]],q:[q[0]*e,q[1],q[2]]}},both=l=>[1,-1].map(e=>l.map(c=>cap(c,e)));
  const arm=both([['Humerus',[0.1801,0.0332,1.2446],0.041,[0.2113,0.0202,1.0452],0.0361],['Radius',[0.2163,0.0161,1.0277],0.0422,[0.2525,-0.0403,0.8448],0.0296],['Hand',[0.2521,-0.0506,0.8288],0.024,[0.2552,-0.0865,0.7696],0.022],['Hand',[0.2552,-0.0917,0.7561],0.018,[0.2533,-0.1207,0.6888],0.012],['Hand',[0.2401,-0.097,0.8128],0.015,[0.2202,-0.1418,0.771],0.01]]),
    low=both([['Tibia',[0.0724,0.0098,0.4815],0.054,[0.0834,0.0542,0.3686],0.0593],['Tibia',[0.0834,0.0542,0.3686],0.0593,[0.0795,0.0541,0.1221],0.0318],['Foot',[0.0888,0.0718,0.0336],0.0285,[0.1012,-0.0837,0.0196],0.019],['Foot',[0.1085,0.0267,0.0301],0.0266,[0.1498,-0.0736,0.0179],0.018]]).flat(),
    thigh=both([['Femur',[0.0774,-0.0007,0.8261],0.0877,[0.0848,-0.0085,0.6985],0.0889],['Femur',[0.0848,-0.0085,0.6985],0.0889,[0.0755,0.0033,0.5348],0.0607]]),
    // the upper back is ribs in the middle, and on each side the flesh over a shoulder blade, which goes where the blade goes. An arm is not held off by its own blade: it hangs from it
    blades=both([['Scapula',[0.0623,0.0343,1.2641],0.0987,[0.0623,0.0343,1.2641],0.0987]]).flat(),
    trunk=[['Pelvis',[0.0589,0.011,0.9104],0.1163,[-0.0589,0.011,0.9104],0.1163],['L3',[0.0228,-0.0309,1.0487],0.081,[-0.0228,-0.0309,1.0487],0.081]].map(c=>cap(c,1)),
    top=[['T10',[0.0311,-0.0236,1.151],0.1028,[-0.0311,-0.0236,1.151],0.1028],['T6',[0.0313,0.0343,1.2641],0.0987,[-0.0313,0.0343,1.2641],0.0987],['Sternum',[0.0675,-0.0899,1.2198],0.0831,[-0.0675,-0.0899,1.2198],0.0831],['C4',[0.0041,0.002,1.4274],0.0519,[-0.0041,0.002,1.4274],0.0519],['Skull',[0.013,0.0014,1.5604],0.0886,[-0.013,0.0014,1.5604],0.0886]].map(c=>cap(c,1)),
    hips=body.map(a=>({g:a.g,name:'hips',r0:a.r,r1:a.r,o:a.o,u:a.o,p:a.o.map((v,c)=>v+head[a.g*3+c]),q:a.o.map((v,c)=>v+head[a.g*3+c])}));
  const all=[...arm[0],...arm[1],...low,...top,...hips,...thigh.flat(),...trunk,...blades],pairs=[],add=(a,w)=>{const[S,T,l]=near(a.p,a.q,w.p,w.q),e=a.r0+(a.r1-a.r0)*S+w.r0+(w.r1-w.r0)*T-l,x=chain[a.g],y=chain[w.g];return{w,room:e>0?e+.002:0,ca:I32(x.filter(d=>!y.includes(d)).length).map((_,i)=>x.filter(d=>!y.includes(d))[i]),cb:I32(y.filter(d=>!x.includes(d)).length).map((_,i)=>y.filter(d=>!x.includes(d))[i])}};
  // how near each may come: to the skin, or as near as it already is when the arms hang down
  arm.forEach((l,k)=>l.forEach(a=>{const by=new Map(),put=w=>{const h=add(a,w);by.has(w.g)?by.get(w.g).push(h):by.set(w.g,[h])};for(const w of[...hips,...top,...low,...blades])if(!(a.name==='Humerus'&&w.name==='Scapula'&&w.e===a.e))put(w);if(k===0)for(const w of arm[1])put(w);if(a.name==='Hand')put(l[0]);pairs.push([a,[...by.values()]])}));
  // the thigh's upper half starts at the belly, so it is only held off by the waist, ribs and chest in front. T10 is the ribs, T6 the chest behind
  const[pelvis,waist]=trunk,[ribs,behind,front,neck,skull]=top;for(const[l,m]of[...thigh.flatMap(t=>[[t[0],[waist,ribs,front]],[t[1],[waist,ribs,behind,front,skull]]]),...low.map(a=>[a,[pelvis,waist,ribs,behind,front,neck,skull,...blades]])])pairs.push([l,m.map(w=>[add(l,w)])]);
  waist.soft=true;
  return{all,pairs}}
keepoff(A,b){const s=this,{n,dt,P,R,V0,Ax,v,pos}=s,{all,pairs}=s.br.arms,row=s.br.row,firm=25000,D=100;
  for(const a of all){const B=a.g*9,h=a.g*3;for(let c=0;c<3;c++){const m=B+c*3;a.p[c]=P[h+c]+R[m]*a.o[0]+R[m+1]*a.o[1]+R[m+2]*a.o[2];a.q[c]=P[h+c]+R[m]*a.u[0]+R[m+1]*a.u[1]+R[m+2]*a.u[2]}}
  for(const[a,bones]of pairs)for(const l of bones){let best=0,o=null,S=0,T=0,L=0;for(const h of l){const w=h.w,[x,y,z]=near(a.p,a.q,w.p,w.q),e=a.r0+(a.r1-a.r0)*x+w.r0+(w.r1-w.r0)*y-z-h.room;if(e>best&&z>1e-5){best=e;o=h;S=x;T=y;L=z}}if(!o)continue;
    const w=o.w,{ca,cb}=o,at=[0,1,2].map(c=>a.p[c]+(a.q[c]-a.p[c])*S),[nx,ny,nz]=at.map((x,c)=>(x-w.p[c]-(w.q[c]-w.p[c])*T)/L),m=a.r0+(a.r1-a.r0)*S-(best+o.room)*.5,px=at[0]-nx*m,py=at[1]-ny*m,pz=at[2]-nz*m;
    const go=d=>{const k=d*3;return nx*(V0[k]+Ax[k+1]*pz-Ax[k+2]*py)+ny*(V0[k+1]+Ax[k+2]*px-Ax[k]*pz)+nz*(V0[k+2]+Ax[k]*py-Ax[k+1]*px)};let va=0,vb=0;for(const d of ca)va+=(row[d]=go(d))*v[d];for(const d of cb)vb+=(row[d]=go(d))*v[d];
    // what was already deep inside is eased out, not thrown out
    // a belly is soft: it gives easily at first, and less and less the deeper it is pressed. Everywhere else there is bone close under it, so it firms up within a centimetre or two
    const x=Math.min(best,w.soft?.06:.02),k=w.soft?5000:firm,d=w.soft?.03:.01,push=k*x*(1+x/d),H=k*(1+2*x/d)*dt+D;const F=push-D*(va-vb);if(F<=0)continue;s.touching++;s.touched(a.g,w.g,px,py,pz,F);
    const side=(m,f)=>{for(let i=0;i<m.length;i++){const d=m[i],u=pos[d];b[d]+=dt*f*row[d];for(let j=0;j<=i;j++){const e=m[j],q=pos[e],t=dt*H*row[d]*row[e];u>=q?A[u*n+q]+=t:A[q*n+u]+=t}}};side(ca,push+H*vb);side(cb,-push+H*va)}}
/* for whoever has a skin to feel it with: these two parts press on each other, here, this hard */
untouched(){}
touched(){}
/* the legs hold each other off in the same way */
brush(A,b){const s=this,{n,dt,R,P,V0,Ax,head,v,pos}=s;
  if(!s.br){const mk=(l,both)=>l.flatMap(([g,x,y,z,r])=>(both?[1,-1]:[1]).map(e=>({g:s.bone(g,e),e,r,o:[x*e,y,z],p:F64(3)})));
    const body=mk([['L1',0.0208,-0.0178,1.1067,0.0914],['L3',0.0156,-0.0278,1.0585,0.0852],['L5',0.0311,-0.0177,1.0086,0.1039],['Pelvis',0.0491,0,0.9595,0.1257],['Pelvis',0.0687,0,0.9104,0.1215],['Femur',0.0761,-0.0001,0.8625,0.1372],['Femur',0.0786,-0.0009,0.817,0.1361],['Femur',0.0788,-0.0017,0.7715,0.1327],['Femur',0.079,-0.0025,0.7259,0.1147],['Femur',0.0792,-0.0032,0.6804,0.0945],['Femur',0.0795,-0.004,0.6349,0.0787],['Femur',0.0797,-0.0025,0.5894,0.0686],['Femur',0.0777,0.0023,0.5439,0.0596],['Femur',0.0756,0.0049,0.4984,0.0574]],true);
    const LEG=[['Femur',0.0838,-0.0069,0.6621,0.0765],['Femur',0.083,-0.0011,0.6076,0.0664],['Femur',0.0765,0.0025,0.553,0.0574],['Tibia',0.0745,0.0108,0.4815,0.0508],['Tibia',0.084,0.0415,0.4199,0.0529],['Tibia',0.085,0.0552,0.3583,0.0572],['Tibia',0.0849,0.0584,0.2967,0.0519],['Tibia',0.0849,0.0584,0.2454,0.0445],['Tibia',0.0827,0.0562,0.1838,0.0349],['Tibia',0.0816,0.0541,0.1221,0.0296],['Foot',0.0847,0.0468,0.0789,0.0304],['Foot',0.0898,0.0668,0.0397,0.0285],['Foot',0.1002,-0.0034,0.037,0.0323],['Foot',0.1054,-0.0586,0.0266,0.0342]],shin=mk(LEG,true),legs=[shin.filter(a=>a.e>0),shin.filter(a=>a.e<0)];
    // no nearer than flesh allows, or than the legs already are
    legs.room=legs[0].map(a=>legs[1].map(q=>Math.min(a.r+q.r+.003,Math.hypot(a.o[0]-q.o[0],a.o[1]-q.o[1],a.o[2]-q.o[2])-.001)));
    for(const a of[...body,...shin])for(let c=0;c<3;c++)a.o[c]-=head[a.g*3+c];
    s.br={shin,legs,row:F64(n),own:new Map(),arms:s.reach(body)}}
  const{shin,legs,row,own}=s.br;s.touching=0;s.brushing=0;s.untouched();s.keepoff(A,b);for(const a of shin){const B=a.g*9,[x,y,z]=a.o;for(let c=0;c<3;c++)a.p[c]=P[a.g*3+c]+R[B+c*3]*x+R[B+c*3+1]*y+R[B+c*3+2]*z}
  const GAP=.004,press=(a,w,best,K,D)=>{const x=a.p[0]-w.p[0],y=a.p[1]-w.p[1],z=a.p[2]-w.p[2],l=1/Math.sqrt(x*x+y*y+z*z),nx=x*l,ny=y*l,nz=z*l,px=a.p[0]-nx*a.r,py=a.p[1]-ny*a.r,pz=a.p[2]-nz*a.r,key=a.g*1000+w.g;
    let O=own.get(key);if(!O){const ca=s.chain[a.g],cb=s.chain[w.g],B=new Set(cb),U=new Set(ca);O=[I32(ca.filter(d=>!B.has(d)).length),I32(cb.filter(d=>!U.has(d)).length)];O[0].set(ca.filter(d=>!B.has(d)));O[1].set(cb.filter(d=>!U.has(d)));own.set(key,O)}
    const go=d=>{const o=d*3;return nx*(V0[o]+Ax[o+1]*pz-Ax[o+2]*py)+ny*(V0[o+1]+Ax[o+2]*px-Ax[o]*pz)+nz*(V0[o+2]+Ax[o]*py-Ax[o+1]*px)};let va=0,vb=0;for(const d of O[0])va+=(row[d]=go(d))*v[d];for(const d of O[1])vb+=(row[d]=go(d))*v[d];
    const F=K*best-D*(va-vb);if(F<=0)return false;s.touched(a.g,w.g,px,py,pz,F);const h=K*dt+D,f=dt*(K*best+h*vb),A1=dt*h,m=O[0];for(const d of O[1])b[d]-=dt*F*row[d];
    for(let i=0;i<m.length;i++){const d=m[i],u=pos[d];b[d]+=f*row[d];for(let j=0;j<=i;j++){const e=m[j],q=pos[e],t=A1*row[d]*row[e];u>=q?A[u*n+q]+=t:A[q*n+u]+=t}}return true};
  for(let i=0;i<legs[0].length;i++){const a=legs[0][i];let best=0,w=null;for(let k=0;k<legs[1].length;k++){const q=legs[1][k],x=a.p[0]-q.p[0],y=a.p[1]-q.p[1],z=a.p[2]-q.p[2],d=legs.room[i][k],l=x*x+y*y+z*z;if(l<d*d){const e=d-Math.sqrt(l);if(e>best){best=e;w=q}}}if(w&&press(a,w,best,15000,120))s.brushing++}}
drift(dt){const s=this,{v,nj,R0,P0}=s,x=v[nj+3]*dt,y=v[nj+4]*dt,z=v[nj+5]*dt,t=Math.hypot(x,y,z);for(let i=0;i<3;i++)P0[i]+=v[nj+i]*dt;if(t>1e-12)R0.set(mul3(turn3(x,y,z),R0));
  for(let i=0;i<3;i++){for(let k=0;k<i;k++){const d=R0[i*3]*R0[k*3]+R0[i*3+1]*R0[k*3+1]+R0[i*3+2]*R0[k*3+2];for(let c=0;c<3;c++)R0[i*3+c]-=d*R0[k*3+c]}const l=Math.hypot(R0[i*3],R0[i*3+1],R0[i*3+2]);for(let c=0;c<3;c++)R0[i*3+c]/=l}}
}
module.exports={Flesh,near};
