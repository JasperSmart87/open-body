'use strict';
/* A small network, by hand: three layers, smooth in the middle. It starts as random numbers and knows nothing. */
class Net{
constructor(n,h1,h2,m,buf,at=0){Object.assign(this,{n,h1,h2,m});this.size=Net.size(n,h1,h2,m);const p=this.p=buf?new Float32Array(buf,at*4,this.size):new Float32Array(this.size);let o=0;const t=k=>{const v=[o,k];o+=k;return v};this.at=[t(n*h1),t(h1),t(h1*h2),t(h2),t(h2*m),t(m)];this.W=this.at.map(([a,k])=>p.subarray(a,a+k));this.a=new Float32Array(h1);this.b=new Float32Array(h2);this.y=new Float32Array(m);this.da=new Float32Array(h1);this.db=new Float32Array(h2)}
static size(n,h1,h2,m){return n*h1+h1+h1*h2+h2+h2*m+m}
begin(rnd,last=.01){const g=()=>Math.sqrt(-2*Math.log(rnd()+1e-12))*Math.cos(6.283185307*rnd()),{n,h1,h2,W}=this;for(let i=0;i<W[0].length;i++)W[0][i]=g()/Math.sqrt(n);for(let i=0;i<W[2].length;i++)W[2][i]=g()/Math.sqrt(h1);for(let i=0;i<W[4].length;i++)W[4][i]=g()*last/Math.sqrt(h2);W[1].fill(0);W[3].fill(0);W[5].fill(0);return this}
static layer(x,W,b,y,smooth){const n=x.length,m=y.length;y.set(b);let i=0;for(;i+3<n;i+=4){const p=x[i],q=x[i+1],r=x[i+2],s=x[i+3],A=i*m,B=A+m,C=B+m,D=C+m;for(let j=0;j<m;j++)y[j]+=p*W[A+j]+q*W[B+j]+r*W[C+j]+s*W[D+j]}for(;i<n;i++){const p=x[i],A=i*m;for(let j=0;j<m;j++)y[j]+=p*W[A+j]}if(smooth)for(let j=0;j<m;j++)y[j]=Math.tanh(y[j]);return y}
run(x){const W=this.W;Net.layer(x,W[0],W[1],this.a,true);Net.layer(this.a,W[2],W[3],this.b,true);return Net.layer(this.b,W[4],W[5],this.y,false)}
/* how every number in it should shift, given how the answer should shift. Added onto G. Call straight after run(x) */
learn(x,d,G){const{at,W,a,b,da,db,n,h1,h2,m}=this,push=(x,n,m,d,o)=>{for(let i=0;i<n;i++){const v=x[i];if(v===0)continue;const A=o+i*m;for(let j=0;j<m;j++)G[A+j]+=v*d[j]}},pull=(W,n,m,d,h,out)=>{for(let i=0;i<n;i++){let t=0;const A=i*m;for(let j=0;j<m;j++)t+=W[A+j]*d[j];out[i]=t*(1-h[i]*h[i])}};
  push(b,h2,m,d,at[4][0]);for(let j=0;j<m;j++)G[at[5][0]+j]+=d[j];pull(W[4],h2,m,d,b,db);push(a,h1,h2,db,at[2][0]);for(let j=0;j<h2;j++)G[at[3][0]+j]+=db[j];pull(W[2],h1,h2,db,a,da);push(x,n,h1,da,at[0][0]);for(let j=0;j<h1;j++)G[at[1][0]+j]+=da[j]}
}
module.exports={Net};
