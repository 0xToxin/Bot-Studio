// Native 64x64 Pixel Art renderer for Humans (V3.2 clustered facial hair, 4-neighbour safety net, clear glasses).
// Native 64x64 only (no 32x32 or 48x48).
import {PEOPLE_BY_ID,EXPR,FRAME,mix,dark,light} from './data.mjs';
import {REST,animE} from './anim.mjs';

export const PIXEL_SIZE=64;
export const PIXEL_INK='#1b1418';
export const PIXEL_INK_RGB=0x1b1418;

const PG={
 eli:{eyeY:13,mouthY:18,chin:21,rows:{6:[11,20],7:[10,21],8:[9,22],9:[9,22],10:[9,22],11:[9,22],12:[9,22],13:[9,22],14:[9,22],15:[9,22],16:[9,22],17:[9,22],18:[10,21],19:[10,21],20:[11,20],21:[12,19]}},
 maya:{eyeY:13,mouthY:17,chin:20,rows:{6:[11,20],7:[10,21],8:[10,21],9:[10,21],10:[10,21],11:[10,21],12:[10,21],13:[10,21],14:[10,21],15:[10,21],16:[10,21],17:[10,21],18:[11,20],19:[12,19],20:[13,18]}},
 victor:{eyeY:14,mouthY:19,chin:22,rows:{6:[11,20],7:[10,21],8:[9,22],9:[9,22],10:[9,22],11:[9,22],12:[9,22],13:[9,22],14:[9,22],15:[9,22],16:[9,22],17:[9,22],18:[9,22],19:[9,22],20:[10,21],21:[11,20],22:[12,19]}}
};

const BODY_ROWS={23:[9,22],24:[6,25],25:[4,27],26:[3,28],27:[2,29],31:[2,29]};
const BODY_KEYS=Object.keys(BODY_ROWS).map(Number);

function hexToRgbInt(hex){
 return parseInt(hex.slice(1),16)&0xffffff;
}

export function renderPixelBuffer64(personOrId,c,A=REST){
 const p=typeof personOrId==='string'?PEOPLE_BY_ID[personOrId]:personOrId;
 if(!p)throw new Error('Unknown person');
 const N=PIXEL_SIZE,s=2,G=PG[p.id],E=animE(EXPR[c.expression],A),buf=new Array(N*N).fill(null);
 const set=(x,y,col)=>{x=Math.round(x);y=Math.round(y);if(x>=0&&x<N&&y>=0&&y<N&&col)buf[y*N+x]=col;};
 const get=(x,y)=>{x=Math.round(x);y=Math.round(y);return x>=0&&x<N&&y>=0&&y<N?buf[y*N+x]:null;};
 const X=v=>Math.round(v*s),Y=v=>Math.round(v*s);
 const fy=Math.round(A.dy*.38*s)+(A.slump>.5?Math.round(s*.75):0),hx=Math.round(A.shake*.5),hy=fy+(A.breath||0)+(A.slump>.3?Math.round(s):0);
 const B=(x,y,col)=>set(x,y+fy,col),H=(x,y,col)=>set(x+hx,y+hy,col),HG=(x,y)=>get(x+hx,y+hy);
 const skin=p.skin,sk1=dark(skin,.15),sk2=dark(skin,.3),skH=light(skin,.14);
 const hair=p.hair,h1=dark(hair,.28),h2=dark(hair,.5),hH=light(hair,.28),hH2=light(hair,.45);
 const out=c.outfitColor,o1=dark(out,.25),o2=dark(out,.42),oH=light(out,.15);
 const rowsK=Object.keys(G.rows).map(Number),r0=Math.min(...rowsK),r1=Math.max(...rowsK);
 const span=y=>{
  let y32=(y+.5)/s-.5;
  y32=Math.max(r0,Math.min(r1,y32));
  const lo=Math.floor(y32),hi=Math.min(r1,lo+1),t=y32-lo,a=G.rows[lo],b=G.rows[hi];
  const xl=a[0]+(b[0]-a[0])*t,xr=a[1]+(b[1]-a[1])*t;
  return [Math.round(xl*s),Math.round((xr+1)*s)-1];
 };
 const ey=Math.round((G.eyeY+.5)*s-.5),my=Math.round((G.mouthY+.5)*s-.5),ch=Math.round((G.chin+1)*s)-1,top=Y(6),mid=N/2-.5;
 const W=7,EH=4,eL=20,eR=(N-1)-(eL+W-1);

 // Back hair (long)
 if(p.style==='long'){
  const w=X(4);
  for(let y=Y(7);y<=Y(28);y++){
   const ww=y<Y(11)?Math.round(w*.75):w;
   for(let i=0;i<ww;i++){
    const xl=X(8)+1-ww+i,xr=X(23)+i;
    const strand=(i%Math.max(2,Math.round(s*1.6)))===0;
    H(xl,y,i===0?h1:strand?h1:hair);
    H(xr,y,i>=ww-2?h1:strand?h1:hair);
   }
  }
  for(let i=0;i<w;i+=2){H(X(8)+1-w+i,Y(28)+1,h1);H(X(23)+i+1,Y(28)+1,h1);}
 }

 // Body & outfit
 const bSpan=y=>{
  const y32=(y+.5)/s-.5;
  if(y32<23)return null;
  let lo=BODY_KEYS[0];
  for(const v of BODY_KEYS)if(v<=y32)lo=v;
  const hi=BODY_KEYS.find(v=>v>lo)??lo,t=hi===lo?0:(y32-lo)/(hi-lo),a=BODY_ROWS[lo],b=BODY_ROWS[hi];
  return [Math.round((a[0]+(b[0]-a[0])*t)*s),Math.round((a[1]+(b[1]-a[1])*t+1)*s)-1];
 };
 if(c.outfit==='hoodie')for(let y=Y(22);y<Y(23);y++)for(let x=X(10);x<X(22);x++)B(x,y,o1);
 for(let y=Y(23);y<N;y++){
  const sp=bSpan(y);
  if(!sp)continue;
  for(let x=sp[0];x<=sp[1];x++){
   let col=out;
   if(x>=sp[1]-X(3.5))col=o1;
   if(x>=sp[1]-X(1.2))col=o2;
   if(x<=sp[0]+X(1.5)&&y<Y(28))col=oH;
   B(x,y,col);
  }
 }
 for(let y=Y(27);y<N;y+=3){B(X(5),y,o1);B(X(26),y,o2);}
 const nL=X(13),nR=X(19)-1;
 for(let y=ch-1;y<=Y(24);y++)for(let x=nL;x<=nR;x++)B(x,y,y<=ch+Math.round(s*.8)?sk2:x>=nR-Math.round(s*.6)?sk1:skin);
 const k=c.outfit,white='#ece8df',white1='#cfcac0';
 const vneck=(col,col1)=>{
  for(let y=Y(23);y<=Y(27.5);y++){
   const hw=Math.max(0,(3.2-((y+.5)/s-.5-23)*.75))*s;
   for(let x=Math.round(mid-hw);x<=Math.round(mid+hw);x++)B(x,y,x>mid+hw-s?col1:col);
  }
 };
 const lapels=col=>{
  for(let y=Y(23);y<=Y(29.5);y++){
   const d=((y+.5)/s-.5-23)*.5*s;
   for(let w=0;w<Math.max(1,Math.round(s));w++){B(Math.round(X(12)-d)-w,y,col);B(Math.round(X(20)-1+d)+w,y,col);}
  }
 };
 if(k==='hoodie'){
  for(let x=X(10);x<X(22);x++)for(let y=Y(23);y<Y(24);y++)B(x,y,o1);
  for(let y=Y(24);y<Y(25);y++)for(const x of [X(9),X(9)+1,X(23)-2,X(23)-1])B(x,y,o1);
  for(let y=Y(25);y<=Y(28.5);y++){B(X(14),y,light(out,.55));B(X(18)-1,y,light(out,.55));}
  B(X(14),Y(28.5)+1,light(out,.7));B(X(18)-1,Y(28.5)+1,light(out,.7));
  for(let y=Y(25);y<N;y++)B(Math.round(mid),y,o1);
 }
 if(k==='jacket'){
  for(let y=Y(23);y<N;y++)for(let x=X(13);x<X(19);x++)B(x,y,x>=X(19)-Math.round(s)?white1:white);
  lapels(o2);
  for(let y=Y(27);y<N;y+=3)B(X(12)-2,y,oH);
 }
 if(k==='blazer'||k==='cardigan'||k==='labcoat'||k==='trench'){
  const shc=k==='cardigan'?'#c9d6e4':k==='labcoat'?mix(c.accent,'#2a3340',.35):white;
  vneck(shc,dark(shc,.12));
  if(k==='blazer'){
   const tie=mix(c.accent,'#1a1a22',.45);
   for(let y=Y(24.5);y<N;y++){const w=y<Y(25.5)?1:2;for(let i=0;i<w;i++)B(Math.round(mid)-(w>1?1:0)+i,y,i===w-1?dark(tie,.25):tie);}
  }
  if(k==='cardigan')for(const y of [Y(28),Y(30)]){B(Math.round(mid),y,oH);B(Math.round(mid)+1,y,o1);}
  if(k==='labcoat'){
   for(let x=X(23);x<=X(26.5);x++)B(x,Y(28),o1);
   for(let y=Y(28);y<=Y(30);y++){B(X(23),y,o1);B(X(26.5),y,o1);}
   for(let y=Y(26);y<Y(28);y++)B(X(24),y,c.accent);
  }
  lapels(k==='labcoat'?o1:o2);
  if(k==='trench'){
   for(let y=Y(20.5);y<Y(23);y++){B(X(11),y,o2);B(X(20.5),y,o2);}
   for(let y=Y(30);y<Y(31);y++)for(let x=X(2);x<X(30);x++)B(x,y,dark(out,.45));
  }
 }
 if(k==='turtleneck')for(let y=ch;y<=Y(23.5);y++)for(let x=X(12);x<X(20);x++)B(x,y,((y-ch)%Math.max(2,Math.round(s*1.5))===0)?o1:x>=X(20)-Math.round(s)?o1:out);

 // Face
 for(let y=top;y<=ch;y++){
  const [a,b]=span(y);
  for(let x=a;x<=b;x++){
   let col=skin;
   const y32=(y+.5)/s-.5;
   if(y32>=G.eyeY-3.5){if(x>=b-Math.round(1.7*s)+1)col=sk1;if(x>=b-1)col=sk2;}
   if(y>=ch-Math.round(s*.6)&&x>a+1)col=x>mid?sk2:sk1;
   H(x,y,col);
  }
 }
 for(let y=my+Math.round(s);y<ch;y++){const [a,b]=span(y);H(b,y,sk2);H(b-1,y,sk1);}
 for(const [dx,dy] of [[0,0],[1,0],[0,1],[2,0],[1,1]])H(X(10.6)+dx,ey+Math.round(2.2*s)+dy,skH);
 for(const [dx,dy] of [[0,0],[1,0],[2,0],[0,1],[1,1]])H(X(12)+dx,Y(G.eyeY-4.5)+dy,skH);

 // Ears
 const [fl,fr]=span(ey),ew=Math.max(2,Math.round(s));
 for(let y=ey-Math.round(s);y<=ey+Math.round(2.6*s);y++)for(let i=1;i<=ew;i++){H(fl-i,y,i===ew?sk1:skin);H(fr+i,y,i===1?sk2:sk1);}
 H(fl-1,ey+Math.round(s),sk2);H(fl-1,ey+Math.round(s)+1,sk2);

 // Age & blush
 if(p.wrinkles){
  const fwY=Y(G.eyeY-5),fwY2=fwY+Math.round(s*1.2);
  for(let x=X(12.5);x<=X(19);x++){if(x%3!==1)H(x,fwY,sk1);if(x%3!==0&&x>X(13.5)&&x<X(18))H(x,fwY2,sk1);}
  for(const [x0,d] of [[eL,-1],[eR+W-1,1]]){H(x0+d*2,ey,sk1);H(x0+d*2,ey+1,sk1);H(x0+d*3,ey-1,sk1);}
  for(let x=eL+1;x<eL+W-1;x++)H(x,ey+EH,sk1);
  for(let x=eR+1;x<eR+W-1;x++)H(x,ey+EH,sk1);
  for(let i=0;i<Math.round(2*s);i++){H(X(13)-Math.round(i*.3),my-Math.round(2*s)+i,sk1);H(X(19)-1+Math.round(i*.3),my-Math.round(2*s)+i,sk1);}
 }
 if(c.expression==='warm'||A.mode==='happy'){
  const bl=mix(skin,'#e5706c',.42);
  for(const x0 of [X(10),X(20.5)])for(let i=0;i<3;i++)H(x0+i,ey+Math.round(2.4*s),bl);
 }

 // Nose
 const nx=Math.floor(mid),nb=my-Math.round(1.6*s),nTop=ey+Math.round(s)+(p.id==='victor'?0:1);
 for(let y=nTop;y<nb;y++){H(nx+1,y,sk1);if(y>nTop+2)H(nx+2,y,mix(sk1,skin,.5));}
 for(let y=nTop+1;y<nb-1;y++)H(nx,y,skH);
 const nw=p.id==='victor'?2:1;
 for(let x=nx-nw;x<=nx+1+nw;x++)H(x,nb,sk1);
 H(nx-nw,nb,sk2);H(nx+1+nw,nb,sk2);H(nx,nb-1,skH);
 if(p.id==='victor'){H(nx+1,nb-1,sk1);H(nx+2,nb-1,sk1);}
 for(let x=nx-nw+1;x<=nx+nw;x++)H(x,nb+1,sk1);

 // Facial hair (V3.2 64x64 clustered runs + 4-neighbour safety net)
 const fc=p.facialColor,fc1=dark(fc,.28),fcH=light(fc,.22),fk=c.facial;
 const cells=[];
 for(let y=my-Math.round(s);y<=ch+Math.round(1.4*s);y++){
  const sp=span(Math.min(y,ch));
  const inset=y>ch?Math.round((y-ch)*1.6)+2:0;
  for(let x=sp[0]+inset;x<=sp[1]-inset;x++)cells.push([x,y]);
 }
 for(let y=ey+Math.round(s);y<my-Math.round(s);y++){
  const sp=span(y),w=Math.round(1.6*s);
  for(let i=0;i<w;i++){cells.push([sp[0]+i,y]);cells.push([sp[1]-i,y]);}
 }
 const mL=Math.round(mid)-4,mR=Math.round(mid)+3;
 if(fk!=='none'){
  const painted=[],FH=(x,y,col)=>{H(x,y,col);painted.push([x,y]);};
  const extents=list=>{
   const rx={},cy={};
   for(const [x,y] of list){
    const r=rx[y]||(rx[y]=[x,x]);
    if(x<r[0])r[0]=x;
    if(x>r[1])r[1]=x;
    cy[x]=Math.max(cy[x]??-1e9,y);
   }
   return {rx,cy};
  };
  const md=Math.round(mid),gap=(x,y)=>y===my+1&&x>=mL+1&&x<=mR-1;
  const strand=(x,y)=>{const col=((x%5)+5)%5,ph=(Math.floor(x/5)%2)*3;return col===2?((y+ph)%6):-1;};
  const tone=(x,y,ex,sw)=>{
   const R=ex.rx[y][1],bot=ex.cy[x];
   if(x>=R-(sw-1)||(x===R-sw&&(y>>1)%2===0))return fc1;
   if(y>=bot-1&&x>md-6)return fc1;
   const st=strand(x,y);
   if(y>my+2&&x>md-2&&st>=0&&st<3)return fc1;
   if(x<md-3&&st>=0&&st<3&&(y>my+2||(y>=my&&x<mL-2)))return fcH;
   return fc;
  };
  if(fk==='stubble'){
   for(const [x,y] of cells){
    if(y>ch||gap(x,y))continue;
    const u=HG(x,y)||skin,ph=(Math.floor(y/3)%2)*3;
    FH(x,y,(y%3===1&&((x+ph)%6+6)%6<2)?mix(u,fc,.5):mix(u,fc,.26));
   }
  }
  if(fk==='beard'){
   const ex=extents(cells);
   for(const [x,y] of cells)if(!gap(x,y))FH(x,y,tone(x,y,ex,4));
  }
  if(fk==='mustache'||fk==='beard'||fk==='goatee'){
   for(let r=0;r<3;r++){
    const y=my-3+r,ext=Math.round(s)-(r===0?1:0);
    for(let x=mL-ext;x<=mR+ext;x++)FH(x,y,r===0?(x<=md+1?fcH:fc):r===1?(x>md+1?fc1:fc):(x>md-2?fc1:fc));
   }
   if(fk==='mustache'&&p.id==='victor'){
    for(let i=0;i<=Math.round(s*1.2);i++){
     FH(mL-Math.round(s)-(i>1?1:0),my+i-1,fc);
     FH(mR+Math.round(s)+(i>1?1:0),my+i-1,fc1);
    }
   }
  }
  if(fk==='goatee'){
   const gc=[];
   for(let y=my+Math.round(s*.8);y<=ch+Math.round(s*.6);y++)for(let x=mL+1;x<=mR-1;x++)gc.push([x,y]);
   const ex=extents(gc);
   for(const [x,y] of gc)FH(x,y,tone(x,y,ex,2));
  }
  // 4-neighbour safety net: lone facial-hair pixels join their most common neighbour tone (tie-breaker fc).
  const fix=[];
  for(const [x,y] of painted){
   const col=HG(x,y),nb=[HG(x-1,y),HG(x+1,y),HG(x,y-1),HG(x,y+1)];
   if(nb.every(n=>n!==col)){
    const cnt={};let best=null;
    for(const n of nb)if(n){cnt[n]=(cnt[n]||0)+1;if(!best||cnt[n]>cnt[best]||(cnt[n]===cnt[best]&&n===fc))best=n;}
    if(best)fix.push([x,y,best]);
   }
  }
  for(const [x,y,col] of fix)H(x,y,col);
 }

 // Mouth
 const cv=E.curve,as=E.asym,mC=p.lips?dark(p.lip,.32):dark(skin,.6),mSoft=mix(mC,skin,.45),lip=p.lips?p.lip:null;
 if(cv>.8){
  H(mL-1,my-1,mC);H(mR+1,my-1,mC);
  for(let x=mL;x<=mR;x++){H(x,my-1,x===mL||x===mR?mSoft:'#fbf6f0');H(x,my,mC);}
  for(let x=mL+1;x<=mR-1;x++)H(x,my+1,x>mL+1&&x<mR-1?'#c95b62':mC);
  if(lip)for(let x=mL+1;x<=mR-1;x++)H(x,my+2,lip);
 }else if(cv<-.3){
  for(let x=mL+1;x<=mR-1;x++)H(x,my,mC);
  H(mL,my+1,mC);H(mR,my+1,mC);
  H(mL-1,my+2,mSoft);H(mR+1,my+2,mSoft);
  if(lip)for(let x=mL+1;x<=mR-1;x++)H(x,my+1,lip);
 }else if(A.mode==='thinking'){
  for(let x=Math.round(mid);x<=mR;x++)H(x,my,mC);
  H(mR+1,my-1,mSoft);
 }else{
  for(let x=mL;x<=mR;x++)H(x,my,x===mL||x===mR?mSoft:mC);
  if(cv>.3){H(mL-1,my-1,mC);H(mR+1,my-1,mC);}
  else if(as>.4)H(mR+1,my-1,mC);
  if(lip){
   for(let x=mL+1;x<=mR-1;x++){H(x,my-1,dark(lip,.12));H(x,my+1,lip);}
   H(Math.round(mid)-1,my+1,light(lip,.3));
   for(let x=mL+2;x<=mR-2;x++)H(x,my+2,dark(lip,.05));
  }else if(fk!=='beard'&&fk!=='goatee'){
   for(let x=mL+1;x<=mR-1;x++)H(x,my+Math.round(s*.8),sk1);
  }
 }

 // Eyes
 const lp=Math.max(-1,Math.min(1,Math.round(A.lookX))),irisD=dark(p.eye.color,.35),iris=p.eye.color,pup='#1a1416',wh='#efe9e2',lidSh=sk2;
 for(const [x0,side] of [[eL,-1],[eR,1]]){
  const mx=i=>side<0?x0+i:x0+(W-1-i);
  if(A.eyes==='happy'){
   for(const d of [0,1]){H(mx(0),ey+1+d,PIXEL_INK);H(mx(1),ey+d,PIXEL_INK);H(mx(2),ey-1+d,PIXEL_INK);H(mx(3),ey-1+d,PIXEL_INK);H(mx(4),ey-1+d,PIXEL_INK);H(mx(5),ey+d,PIXEL_INK);H(mx(6),ey+1+d,PIXEL_INK);}
   continue;
  }
  if(A.eyes==='squeeze'){
   const pat=[[0,1],[1,2,3],[3,4,5],[1,2,3],[0,1]];
   pat.forEach((cols,r)=>cols.forEach(cc=>H(mx(cc),ey-1+r,PIXEL_INK)));
   H(mx(0),ey,PIXEL_INK);H(mx(0),ey+2,PIXEL_INK);
   continue;
  }
  if(A.blink<.3){
   for(let i=0;i<W;i++)H(x0+i,ey+1,PIXEL_INK);
   H(side<0?x0-1:x0+W,ey,PIXEL_INK);
   continue;
  }
  for(let i=0;i<W;i++)H(x0+i,ey-1,PIXEL_INK);
  if(p.eye.lash){H(side<0?x0-1:x0+W,ey-2,PIXEL_INK);H(side<0?x0-2:x0+W+1,ey-3,PIXEL_INK);}
  H(side<0?x0:x0+W-1,ey,PIXEL_INK);
  for(let r=0;r<2;r++)for(let i=0;i<W;i++)if(!(i===(side<0?0:W-1)&&r===0))H(x0+i,ey+r,wh);
  const cc=x0+3+lp,up=A.lookY<-.5;
  H(cc-1,ey,irisD);H(cc,ey,up?pup:irisD);H(cc+1,ey,irisD);
  H(cc-1,ey+1,iris);H(cc,ey+1,up?iris:pup);H(cc+1,ey+1,iris);
  H(cc-1,ey,'#ffffff');
  for(let i=1;i<W-1;i++)H(x0+i,ey+2,lidSh);
 }

 // Front hair
 if(p.style==='short'){
  const rows={4:[11,20],5:[9,22],6:[8,23],7:[8,23],8:[8,23]},P=Math.max(2,Math.round(3*s));
  for(let y=Y(4);y<Y(8.6);y++){
   const y32=(y+.5)/s-.5,lo=Math.max(4,Math.min(8,Math.floor(y32))),hi=Math.min(8,lo+1),t=Math.max(0,Math.min(1,y32-lo)),a=rows[lo],b=rows[hi];
   const xl=Math.round((a[0]+(b[0]-a[0])*t)*s),xr=Math.round((a[1]+(b[1]-a[1])*t+1)*s)-1;
   for(let x=xl;x<=xr;x++){
    let col=hair;
    if(x>=xr-X(2.5))col=h1;
    if(x>=xr-Math.round(s*.6))col=h2;
    if(((x-y*2)%P+P)%P===0&&x>xl+1&&x<xr-2)col=h1;
    H(x,y,col);
   }
  }
  for(let x=X(8);x<X(24);x++){
   const ph=((x-X(8))%P+P)%P,len=ph<Math.ceil(P*.55)?Math.round(s*(ph===0?1.6:1.1)):0;
   for(let i=0;i<len;i++)H(x,Y(8.6)+i,x>X(21)?h1:hair);
  }
  for(let y=Y(8.6);y<Y(13);y++)for(let i=0;i<Math.round(1.6*s);i++){H(X(8)+i,y,i===0?h1:hair);H(X(24)-1-i,y,h1);}
  for(const [dx,dy] of [[0,0],[1,0],[2,0],[3,0],[0,1],[1,1],[-1,1],[4,-1]])H(X(11)+dx,Y(5)+dy,hH);
  H(X(11)+1,Y(5),hH2);
 }
 if(p.style==='long'){
  const rows={4:[11,20],5:[9,22],6:[8,23],7:[8,23]};
  for(let y=Y(4);y<Y(8);y++){
   const y32=(y+.5)/s-.5,lo=Math.max(4,Math.min(7,Math.floor(y32))),hi=Math.min(7,lo+1),t=Math.max(0,Math.min(1,y32-lo)),a=rows[lo],b=rows[hi];
   const xl=Math.round((a[0]+(b[0]-a[0])*t)*s),xr=Math.round((a[1]+(b[1]-a[1])*t+1)*s)-1;
   for(let x=xl;x<=xr;x++)H(x,y,x>=xr-X(1.5)?h1:x===X(18)?h2:hair);
  }
  for(let y=Y(8);y<Y(12.6);y++){
   const t=(y-Y(8))/Math.max(1,Y(12.6)-Y(8)),xe=Math.round(X(18)-t*(X(18)-X(9)));
   for(let x=X(8);x<=xe;x++)H(x,y,x>=xe-Math.round(s*.7)?h1:((x+y)%Math.max(3,Math.round(s*2.5))===0?h1:hair));
  }
  for(let y=Y(8);y<Y(12);y++)for(let x=X(21);x<X(24);x++)H(x,y,h1);
  for(const [dx,dy] of [[0,0],[1,0],[2,-1],[3,-1],[4,-1],[-1,1]])H(X(11.5)+dx,Y(5.5)+dy,hH);
 }
 if(p.style==='receding'){
  const dk=p.hairDark;
  for(let y=Y(8);y<Y(14.2);y++)for(let i=0;i<Math.round(2*s);i++){H(X(8)+i,y,(y+i)%3===0?dk:hair);H(X(24)-1-i,y,(y+i)%3===1?dk:hair);}
  for(let y=Y(5.8);y<Y(8);y++){
   const [a,b]=span(Math.max(top,y));
   for(let x=Math.max(a,X(10));x<=Math.min(b,X(22)-1);x++){
    const on=((x+Math.floor(y*1.5))%3)!==0&&!(y===Y(5.8)&&(x<X(11.5)||x>X(20.5)));
    if(on)H(x,y,(x+y)%4===0?dk:x%2?hair:light(hair,.18));
   }
  }
  for(const [dx,dy] of [[0,0],[1,0],[2,1]])H(X(14)+dx,Y(9)+dy,skH);
 }

 // Glasses (clear lens interior so squeezed Frustrated eyes stay 100% visible)
 if(c.glasses!=='none'){
  const fcol=FRAME[c.frame],lo=mix(fcol,skin,.5),gl=light(fcol,.55),tY=ey-3,bY=ey+5,round=c.glasses==='round';
  for(const x0 of [eL,eR]){
   const l=x0-2,r=x0+W+1;
   for(let x=l;x<=r;x++){
    const corner=(x===l||x===r);
    if(round&&corner)continue;
    if(round&&(x===l+1||x===r-1)){H(x,tY,fcol);H(x,bY,lo);continue;}
    H(x,tY,fcol);H(x,bY,lo);
   }
   for(let y=tY+(round?1:0);y<=bY-(round?1:0);y++){H(l,y,fcol);H(r,y,y>ey?lo:fcol);}
   H(r-1,tY+1,gl);H(r-2,tY+1,gl);H(r-1,tY+2,gl);
  }
  for(let x=eL+W+2;x<eR-2;x++)H(x,ey-1,fcol);
  for(let x=fl-1;x<eL-2;x++)H(x,ey-2,fcol);
  for(let x=eR+W+2;x<=fr+1;x++)H(x,ey-2,fcol);
 }

 // Brows
 const by=ey-7,br=p.brow.color,raise=E.raise||[0,0],BW=9,thick=p.id==='maya'?1:2;
 for(const [x0,side,ri] of [[eL-1,-1,0],[eR+W-BW+1,1,1]]){
  const inner=side<0?x0+BW-1:x0,outer=side<0?x0:x0+BW-1;
  const yi=by+Math.max(-3,Math.min(4,Math.round(E.bi/1.6)))+Math.round(raise[ri]/2);
  const yo=by+Math.max(-3,Math.min(3,Math.round(E.bo/1.6)))+Math.round(raise[ri]/2)-(p.brow.arch>3?1:0);
  for(let x=Math.min(inner,outer);x<=Math.max(inner,outer);x++){
   const t=(x-inner)/(outer-inner),y=Math.round(yi+(yo-yi)*t),th=p.id==='maya'?(t<.45?2:1):thick;
   for(let i=0;i<th;i++)H(x,y+i,i===0?light(br,.12):br);
   if(p.brow.bushy&&t>.15&&t<.9&&(x%2===0))H(x,y-1,light(br,.3));
  }
 }

 // Headphones
 if(c.headphones==='on'){
  const hb='#2a2c31',hbl='#4a4e57',cx0=mid,cy0=Y(10),rx=X(8.6),ry=Y(7.3),th=Math.round(1.4*s);
  for(let a=Math.PI;a<=2*Math.PI;a+=.01)for(let t=0;t<th;t++){
   const x=Math.round(cx0+Math.cos(a)*(rx-t)),y=Math.round(cy0+Math.sin(a)*(ry-t));
   H(x,y,t===0&&a>3.6&&a<4.4?hbl:hb);
  }
  const cw=Math.round(3*s),cy1=ey-Math.round(3*s),cy2=ey+Math.round(3.6*s);
  for(let y=cy1;y<=cy2;y++)for(let i=0;i<cw;i++){
   const xl=fl-ew-cw+1+i+Math.round(s*.5),xr=fr+ew+cw-1-i-Math.round(s*.5);
   const acc=(i===Math.floor(cw/2))&&y>cy1+1&&y<cy2-1;
   H(xl,y,acc?c.accent:hb);H(xr,y,acc?c.accent:hb);
  }
  H(fl-ew-cw+2,cy1+1,hbl);H(fr+ew+cw-2-Math.round(s*.5),cy1+1,hbl);
 }

 // Earrings
 const eY=ey+Math.round(2.8*s);
 if(c.earrings==='studs'){H(fl-ew+1,eY,'#e6c766');H(fl-ew+1,eY+1,'#c9a14f');H(fr+ew-1,eY,'#e6c766');H(fr+ew-1,eY+1,'#c9a14f');}
 if(c.earrings==='hoops')for(const cx of [fl-ew,fr+ew]){const r=2;for(let a=0;a<Math.PI*2;a+=.2)H(Math.round(cx+Math.cos(a)*r),Math.round(eY+r+Math.sin(a)*r),a>Math.PI?'#e6c766':'#c9a14f');}

 // Selective outline
 const outl=new Array(N*N).fill(null);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  if(buf[y*N+x])continue;
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const nx2=x+dx,ny2=y+dy;
   if(nx2<0||ny2<0||nx2>=N||ny2>=N)continue;
   const n=buf[ny2*N+nx2];
   if(n){outl[y*N+x]=dark(n,.62);break;}
  }
 }

 // Background with dithered radial halo + compose into packed RGB & RGBA
 const bg=mix(c.accent,'#14171b',.62),bg2=mix(c.accent,'#14171b',.38);
 const rgb=new Uint32Array(N*N),rgba=new Uint8ClampedArray(N*N*4);
 const plot=(x,y,rgbInt)=>{
  if(x<0||y<0||x>=N||y>=N)return;
  const idx=y*N+x;
  rgb[idx]=rgbInt;
  const o=idx*4;
  rgba[o]=(rgbInt>>16)&255;
  rgba[o+1]=(rgbInt>>8)&255;
  rgba[o+2]=rgbInt&255;
  rgba[o+3]=255;
 };
 const rect=(x0,y0,w,h,hex)=>{
  const v=hexToRgbInt(hex);
  for(let y=y0;y<y0+h;y++)for(let x=x0;x<x0+w;x++)plot(x,y,v);
 };
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const d=Math.hypot(x-mid,y-13*s);
  let col=d<11*s?bg2:(d<13.5*s&&(x+y)%2===0?bg2:bg);
  const i=y*N+x;
  if(buf[i])col=buf[i];else if(outl[i])col=outl[i];
  plot(x,y,hexToRgbInt(col));
 }

 // FX (thinking dots, happy sparkles)
 if(A.dots){
  const ds=5;
  A.dots.forEach((d,i)=>{
   const x=X(23)+i*X(3),y=Math.round(Y(8)-i*Y(2)+d/2.5*s);
   rect(x-1,y-1,ds+2,ds+2,'#1a1a20');
   rect(x,y,ds,ds,'#f4f5f7');
   rect(x+ds-1,y+ds-1,1,1,'#c9ccd4');
  });
 }
 if(A.spark>.05){
  const cGold=hexToRgbInt('#f5d27a'),cCore=hexToRgbInt('#fff4cd');
  for(const [sx0,sy0] of [[4,8],[27,10]]){
   const sx=X(sx0),sy=Y(sy0),L=Math.round((A.spark>.66?2:A.spark>.33?1:0)*s);
   for(let i=1;i<=L;i++){plot(sx+i,sy,cGold);plot(sx-i,sy,cGold);plot(sx,sy+i,cGold);plot(sx,sy-i,cGold);}
   if(L>=2){plot(sx+1,sy+1,cGold);plot(sx-1,sy-1,cGold);plot(sx+1,sy-1,cGold);plot(sx-1,sy+1,cGold);}
   plot(sx,sy,cCore);
  }
 }
 return {rgb,rgba,meta:{eL,eR,W,ey,size:N}};
}

export function renderPixel64(personOrId,c,A,ctx){
 const res=renderPixelBuffer64(personOrId,c,A);
 if(typeof ctx.createImageData==='function'&&typeof ctx.putImageData==='function'){
  const img=ctx.createImageData(PIXEL_SIZE,PIXEL_SIZE);
  img.data.set(res.rgba);
  ctx.putImageData(img,0,0);
 }else{
  const N=PIXEL_SIZE;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
   const v=res.rgb[y*N+x];
   ctx.fillStyle='#'+v.toString(16).padStart(6,'0');
   ctx.fillRect(x,y,1,1);
  }
 }
 return res.meta;
}

// Ported V3.2 measure checks (lone-pixel count in beard area + glasses visibility at Frustrated).
export function measureBeardLonePixels(personOrId,config,A){
 const img=renderPixelBuffer64(personOrId,config,A).rgb;
 const none=renderPixelBuffer64(personOrId,{...config,facial:'none'},A).rgb;
 const M=new Uint8Array(4096);
 for(let i=0;i<4096;i++)M[i]=img[i]!==none[i]?1:0;
 const M2=M.slice();
 for(let y=1;y<63;y++)for(let x=1;x<63;x++){const i=y*64+x;if(!M[i]&&(M[i-1]+M[i+1]+M[i-64]+M[i+64])>=3)M2[i]=1;}
 let induced=0,texLone=0,fhLoneArea=0,fhLoneAll=0,anyLoneArea=0,fhPx=0;
 for(let y=1;y<63;y++)for(let x=1;x<63;x++){
  const i=y*64+x,col=img[i];
  if(M2[i])fhPx++;
  const lone=col!==img[i-1]&&col!==img[i+1]&&col!==img[i-64]&&col!==img[i+64];
  if(!lone)continue;
  const inA=x>=18&&x<=47&&y>=32&&y<=48;
  if(inA)anyLoneArea++;
  if(M2[i]){fhLoneAll++;if(inA)fhLoneArea++;}
  if(inA&&M[i]&&M2[i-1]&&M2[i+1]&&M2[i-64]&&M2[i+64])texLone++;
  const nc=none[i],loneNone=nc!==none[i-1]&&nc!==none[i+1]&&nc!==none[i-64]&&nc!==none[i+64];
  if(inA&&M2[i]&&!loneNone)induced++;
 }
 return {induced,texLone,edgeLone:fhLoneArea-texLone,fhLoneArea,fhLoneAll,anyLoneArea,fhPx};
}

export function measureGlassVisibility(personOrId,config,A){
 const countInk=rgb=>{let n=0;for(let i=0;i<rgb.length;i++)if(rgb[i]===PIXEL_INK_RGB)n++;return n;};
 const bare=countInk(renderPixelBuffer64(personOrId,{...config,glasses:'none'},A).rgb);
 const withG=countInk(renderPixelBuffer64(personOrId,config,A).rgb);
 return {bare,withG,pct:bare?Math.round((withG/bare)*100):100};
}
