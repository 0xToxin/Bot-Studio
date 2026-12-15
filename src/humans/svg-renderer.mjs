// SVG renderer for Humans: Anime and Superhero Comics styles only (no s3d or hybrid).
import {PEOPLE_BY_ID,STYLES_BY_ID,EXPR,FRAME,mix,dark,light} from './data.mjs';
import {REST,animE} from './anim.mjs';

export function star4(cx,cy,s,fill,stroke,w){
 let d='';
 for(let i=0;i<8;i++){
  const a=i/8*Math.PI*2-Math.PI/2,r=(i%2?3:11)*s;
  d+=(i?'L':'M')+(cx+Math.cos(a)*r).toFixed(2)+','+(cy+Math.sin(a)*r).toFixed(2);
 }
 return `<path d="${d}Z" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round"/>`;
}

// Deterministic FX layer: uses A.age instead of performance.now().
export function svgFx(A,sid){
 const ink=sid==='anime'?'#3a2827':'#0b0b0e',w=sid==='comics'?2.4:1.4,o=[];
 if(A.dots)A.dots.forEach((dy,i)=>o.push(`<circle cx="${136+i*13}" cy="${(62-i*10+dy).toFixed(2)}" r="${4.2+i*1.3}" fill="#f4f5f7" stroke="${ink}" stroke-width="${w}"/>`));
 if(A.spark>0){
  const s=.45+A.spark*.65;
  o.push(star4(50,64,s,'#fff4cd',ink,w*.8),star4(152,78,s*.8,'#fff4cd',ink,w*.8));
 }
 if(A.anger>0&&sid==='comics'){
  const age=Number.isFinite(A.age)?A.age:0;
  const s=A.anger*(1+.1*Math.sin(age*25));
  let g='';
  for(let i=0;i<4;i++){
   const a=i*Math.PI/2+Math.PI/4,x=Math.cos(a)*7,y=Math.sin(a)*7;
   g+=`<path d="M${(x*.4).toFixed(1)},${(y*.4).toFixed(1)} Q${(x*1.5).toFixed(1)},${(y*.2).toFixed(1)} ${(x*1.1).toFixed(1)},${(y*1.3).toFixed(1)}" fill="none" stroke="#e5484d" stroke-width="3" stroke-linecap="round"/>`;
  }
  o.push(`<g transform="translate(142 46) scale(${s.toFixed(2)})">${g}</g>`);
 }
 return o.join('');
}

function renderEye(p,S,sid,u,sx,x,y,E,ink,A){
 const w=S.eyeW*p.eye.s,h=S.eyeH*(1-E.lid*.45)*Math.max(.06,A.blink),id=`${u}e${sx<0?'l':'r'}`,smile=E.curve>.8;
 const lc=sid==='anime'?ink:'#0b0b0e',lwv=sid==='comics'?3.4:2.6;
 if(A.eyes==='happy')return `<path d="M${x-w*.45},${y+2} Q${x},${y-S.eyeH*1.05} ${x+w*.45},${y+2}" fill="none" stroke="${lc}" stroke-width="${lwv}" stroke-linecap="round"/>`;
 if(A.eyes==='squeeze'){const d=-sx;return `<path d="M${x-d*w*.38},${y-S.eyeH*.55} L${x+d*w*.36},${y} L${x-d*w*.38},${y+S.eyeH*.55}" fill="none" stroke="${lc}" stroke-width="${lwv}" stroke-linecap="round" stroke-linejoin="round"/>`}
 if(A.blink<.18)return `<path d="M${x-w/2},${y+1} Q${x},${y+2.5} ${x+w/2},${y}" fill="none" stroke="${lc}" stroke-width="${lwv*.8}" stroke-linecap="round"/>`;
 const up=`M${x-w/2},${y+1} C${x-w*.3},${y-h} ${x+w*.25},${y-h*1.05} ${x+w/2},${y-h*.2}`;
 const low=`C${x+w*.3},${y+h*.55} ${x-w*.25},${y+h*.6} ${x-w/2},${y+1} Z`;
 const shape=up+' '+low,o=[];
 o.push(`<clipPath id="${id}"><path d="${shape}"/></clipPath>`);
 o.push(`<path d="${shape}" fill="${sid==='comics'?'#f3efe6':'#f6f1ea'}"/>`);
 const ir=S.iris*p.eye.s,ix=x+(sx*.4)+A.lookX*2.4,iy=y-h*.12+A.lookY*1.6;
 if(sid==='anime'){
  o.push(`<g clip-path="url(#${id})"><ellipse cx="${ix}" cy="${iy}" rx="${ir*.88}" ry="${ir*1.12}" fill="${dark(p.eye.color,.15)}"/><circle cx="${ix}" cy="${iy+ir*.35}" r="${ir*.7}" fill="${light(p.eye.color,.35)}" opacity=".85"/><circle cx="${ix}" cy="${iy}" r="${ir*.42}" fill="#0d0b0b"/><ellipse cx="${ix}" cy="${iy-ir*.55}" rx="${ir*.95}" ry="${ir*.45}" fill="#000" opacity=".3"/><circle cx="${ix-ir*.38}" cy="${iy-ir*.38}" r="${ir*.32}" fill="#fff"/><circle cx="${ix+ir*.42}" cy="${iy+ir*.35}" r="${ir*.15}" fill="#fff"/></g>`);
 }else{
  o.push(`<g clip-path="url(#${id})"><circle cx="${ix}" cy="${iy+.5}" r="${ir}" fill="${dark(p.eye.color,.25)}"/><circle cx="${ix}" cy="${iy+.5}" r="${ir*.5}" fill="#0b0b0e"/><circle cx="${ix-1}" cy="${iy-1}" r="1" fill="#fff"/><rect x="${x-w}" y="${y-h*1.2}" width="${w*2}" height="${h*.55}" fill="#0b0b0e" opacity=".35"/></g>`);
 }
 const lidW=sid==='comics'?S.lw*.95:2.4,lidC=ink;
 o.push(`<path d="${up}" fill="none" stroke="${lidC}" stroke-width="${lidW}" stroke-linecap="round"/>`);
 if(sid==='anime'){
  o.push(`<path d="M${x+w*.28},${y-h*.85} L${x+w/2+2},${y-h*.55}" stroke="${lidC}" stroke-width="${lidW*.9}" stroke-linecap="round"/>`);
  if(p.eye.lash)o.push(`<path d="M${x+sx*w*.5},${y-h*.25} l${sx*3.5},-2.5 M${x+sx*w*.38},${y-h*.6} l${sx*3},-3" stroke="${lidC}" stroke-width="1.4" stroke-linecap="round"/>`);
 }else if(p.eye.lash){
  o.push(`<path d="M${x+sx*w*.5},${y-h*.2} l${sx*3},-2" stroke="${lidC}" stroke-width="1.5" stroke-linecap="round"/>`);
 }
 o.push(`<path d="M${x-w*.3},${y+h*.5} Q${x},${y+h*.68} ${x+w*.32},${y+h*.45}" fill="none" stroke="${lidC}" stroke-width="${Math.max(.8,lidW*.45)}" stroke-linecap="round" opacity=".7"/>`);
 o.push(`<path d="M${x-w*.38},${y-h-2.5} Q${x},${y-h-5.5} ${x+w*.42},${y-h-1.5}" fill="none" stroke="${lidC}" stroke-width="${sid==='comics'?1.6:1}" opacity="${sid==='anime'?.45:.7}" stroke-linecap="round"/>`);
 if(smile)o.push(`<path d="M${x-w*.4},${y+h*.75} Q${x},${y+h*.3} ${x+w*.4},${y+h*.75}" fill="none" stroke="${lidC}" stroke-width="1" opacity=".5"/>`);
 return o.join('');
}

function renderNose(p,S,sid,cx,eyeY,noseY,ink,sh,line){
 const w=p.nose.w*S.nose,o=[];
 if(sid==='anime'){
  o.push(`<path d="M${cx+1},${noseY-12} L${cx+4},${noseY-2} L${cx},${noseY}" fill="none" stroke="${ink}" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" opacity=".8"/><path d="M${cx+1},${noseY-10} L${cx+5},${noseY-2} L${cx+1},${noseY-1} Z" fill="${sh}" opacity=".8"/>`);
  if(w>10)o.push(line(`M${cx-w*.5},${noseY-1} q2,2 4,1`,1.1,null,.7));
 }else{
  o.push(line(`M${cx+4},${eyeY+2} Q${cx+5},${noseY-10} ${cx+w*.55},${noseY-3}`,2),line(`M${cx-w*.6},${noseY-3} Q${cx-w*.7},${noseY+1} ${cx-w*.25},${noseY+1}`,2),line(`M${cx+w*.25},${noseY+1.5} Q${cx+w*.75},${noseY+1} ${cx+w*.6},${noseY-3}`,2),`<path d="M${cx+4},${eyeY+5} Q${cx+8},${noseY-9} ${cx+w*.62},${noseY-3} L${cx+w*.3},${noseY+1} Q${cx+5},${noseY-6} ${cx+3},${eyeY+8} Z" fill="#0b0b0e"/>`,`<path d="M${cx-w*.45},${noseY+3} Q${cx},${noseY+6} ${cx+w*.45},${noseY+3} L${cx+w*.35},${noseY+5} Q${cx},${noseY+7.5} ${cx-w*.35},${noseY+5} Z" fill="#0b0b0e" opacity=".85"/>`);
 }
 return o.join('');
}

function renderMouth(p,sid,cx,y,E,ink,line,facial){
 const w=p.mouthW*(E.curve>.8?1.12:1),c=E.curve,a=E.asym,o=[];
 const lY=y-c*2.5,rY=y-c*2.5-a*3.5,mY=y+c*5;
 const d=`M${cx-w/2},${lY} Q${cx},${mY} ${cx+w/2},${rY}`;
 if(p.lips){
  const lip=sid==='comics'?dark(p.lip,.1):p.lip;
  o.push(`<path d="M${cx-w/2},${lY} Q${cx-w*.2},${y-4.5} ${cx},${y-2.8} Q${cx+w*.2},${y-4.5} ${cx+w/2},${rY} Q${cx},${mY+.5} ${cx-w/2},${lY} Z" fill="${dark(lip,.12)}"/><path d="M${cx-w/2},${lY} Q${cx},${mY} ${cx+w/2},${rY} Q${cx+w*.25},${y+7+c*3} ${cx},${y+7.5+c*3} Q${cx-w*.25},${y+7+c*3} ${cx-w/2},${lY} Z" fill="${lip}"/>`);
  if(sid==='anime')o.push(`<ellipse cx="${cx-1}" cy="${y+4+c*3}" rx="${w*.18}" ry="1.4" fill="#fff" opacity=".35"/>`);
 }
 if(c>.8&&!p.lips)o.push(`<path d="${d} Q${cx},${mY-3} ${cx-w/2},${lY} Z" fill="#fbf6f0"/>`);
 o.push(`<path d="${d}" fill="none" stroke="${ink}" stroke-width="${sid==='comics'?2.4:1.6}" stroke-linecap="round"/>`);
 if(!p.lips&&facial!=='beard'&&facial!=='goatee')o.push(line(`M${cx-w*.25},${y+6+c*3} Q${cx},${y+8+c*3} ${cx+w*.25},${y+6+c*3}`,sid==='comics'?2:1,null,.55));
 if(sid==='comics'&&!p.lips)o.push(`<path d="M${cx-w*.2},${y+8+c*3} Q${cx},${y+11+c*3} ${cx+w*.2},${y+8+c*3} Z" fill="#0b0b0e" opacity=".8"/>`);
 return o.join('');
}

function renderFacialHair(p,kind,sid,cx,L,R,eyeY,noseY,mouthY,jaw,chin,jh,chh,stroke,u,defs,S){
 if(kind==='none')return '';
 const col=p.facialColor,sh=sid==='comics'?'#0b0b0e':dark(col,.35),mw=p.mouthW,o=[];
 const must=`M${cx-mw*.62},${mouthY+1.5} C${cx-mw*.6},${noseY+2} ${cx-4},${noseY+1} ${cx},${noseY+3} C${cx+4},${noseY+1} ${cx+mw*.6},${noseY+2} ${cx+mw*.62},${mouthY+1.5} C${cx+mw*.35},${mouthY-3} ${cx+3},${mouthY-3} ${cx},${mouthY-2} C${cx-3},${mouthY-3} ${cx-mw*.35},${mouthY-3} ${cx-mw*.62},${mouthY+1.5} Z`;
 const beard=`M${L+.5},${eyeY+6} L${L+3},${eyeY+6} C${L+6},${noseY} ${cx-mw*.75},${noseY+6} ${cx-mw*.62},${mouthY+4} C${cx-mw*.3},${mouthY+10} ${cx+mw*.3},${mouthY+10} ${cx+mw*.62},${mouthY+4} C${cx+mw*.75},${noseY+6} ${R-6},${noseY} ${R-3},${eyeY+6} L${R-.5},${eyeY+6} C${R+1},${jaw-6} ${cx+jh+3},${jaw+12} ${cx+chh+2},${chin+9} C${cx+6},${chin+14} ${cx-6},${chin+14} ${cx-chh-2},${chin+9} C${cx-jh-3},${jaw+12} ${L-1},${jaw-6} ${L+.5},${eyeY+6} Z`;
 if(kind==='stubble'){
  defs.push(`<pattern id="${u}st" width="2.6" height="2.6" patternUnits="userSpaceOnUse"><circle cx="1.3" cy="1.3" r=".55" fill="${dark(col,.2)}"/></pattern>`);
  o.push(`<path d="${beard}" fill="${col}" opacity=".22"/><path d="${beard}" fill="url(#${u}st)" opacity="${sid==='anime'?.4:.75}"/><path d="${must}" fill="${col}" opacity=".25"/>`);
 }
 if(kind==='beard'){
  o.push(`<path d="${beard}" fill="${col}"${stroke()}/>`);
  o.push(`<path d="M${cx+jh*.6},${jaw-6} C${cx+jh},${jaw+6} ${cx+chh+2},${chin+8} ${cx+4},${chin+12} L${cx+2},${chin+4} C${cx+chh},${chin} ${cx+jh*.55},${jaw} ${cx+jh*.35},${mouthY+4} Z" fill="${sh}" opacity="${sid==='anime'?.45:.85}"/>`);
  for(let i=0;i<7;i++){const x=cx-jh*.8+i*jh*.27;o.push(`<path d="M${x},${jaw+2} l${(i-3)*.6},6" stroke="${sh}" stroke-width="1" opacity=".6"/>`);}
  o.push(`<path d="${must}" fill="${col}"${stroke(S.lw*.7)}/>`);
 }
 if(kind==='mustache'){
  const big=`M${cx-mw*.72},${mouthY+5} C${cx-mw*.75},${noseY+1} ${cx-4},${noseY} ${cx},${noseY+2.5} C${cx+4},${noseY} ${cx+mw*.75},${noseY+1} ${cx+mw*.72},${mouthY+5} C${cx+mw*.45},${mouthY-1} ${cx+3},${mouthY-2} ${cx},${mouthY-1} C${cx-3},${mouthY-2} ${cx-mw*.45},${mouthY-1} ${cx-mw*.72},${mouthY+5} Z`;
  o.push(`<path d="${big}" fill="${col}"${stroke()}/>`);
  o.push(`<path d="M${cx+2},${noseY+3} C${cx+mw*.5},${noseY+3} ${cx+mw*.7},${mouthY} ${cx+mw*.72},${mouthY+5} C${cx+mw*.45},${mouthY-1} ${cx+3},${mouthY-2} ${cx},${mouthY-1} Z" fill="${sh}" opacity="${sid==='anime'?.35:.6}"/>`);
  for(let i=-3;i<=3;i++)o.push(`<path d="M${cx+i*mw*.16},${noseY+4} l${i*.5},4" stroke="${dark(col,.3)}" stroke-width=".9" opacity=".5"/>`);
 }
 if(kind==='goatee'){
  o.push(`<path d="${must}" fill="${col}"${stroke(S.lw*.7)}/><path d="M${cx-mw*.5},${mouthY+5} C${cx-mw*.35},${mouthY+9} ${cx+mw*.35},${mouthY+9} ${cx+mw*.5},${mouthY+5} C${cx+chh+3},${chin} ${cx+6},${chin+10} ${cx},${chin+10} C${cx-6},${chin+10} ${cx-chh-3},${chin} ${cx-mw*.5},${mouthY+5} Z" fill="${col}"${stroke()}/>`);
 }
 return o.join('');
}

function renderFrontHair(p,sid,cx,L,R,top,temple,eyeY,cheek,fw,fh,fill,sh,hi,stroke,line,S){
 const o=[];
 if(p.style==='short'){
  const hl=top+fh*.19;
  const d=`M${L-2},${eyeY+2} C${L-6},${top+8} ${cx-fw*.4},${top-11} ${cx},${top-10} C${cx+fw*.45},${top-11} ${R+7},${top+6} ${R+2},${eyeY+2} L${R-2},${eyeY+1} C${R-3},${temple-4} ${R-4},${hl} ${R-10},${hl-2} L${cx+fw*.22},${hl+3} L${cx+fw*.14},${hl-4} L${cx+fw*.02},${hl+4} L${cx-fw*.1},${hl-3} L${cx-fw*.2},${hl+4} L${cx-fw*.3},${hl-1} C${L+4},${hl} ${L+3},${temple-4} ${L+2},${eyeY+1} Z`;
  o.push(`<path d="${d}" fill="${fill}"${stroke()}/>`);
  if(sid==='anime')o.push(`<path d="M${cx-fw*.3},${top+3} Q${cx},${top-4} ${cx+fw*.28},${top+4} L${cx+fw*.24},${top+8} Q${cx},${top+1} ${cx-fw*.26},${top+8} Z" fill="${hi}" opacity=".6"/>`);
  if(sid==='comics')o.push(`<path d="M${cx+fw*.12},${top-8} C${cx+fw*.4},${top-6} ${R+4},${top+8} ${R+1},${eyeY} L${R-3},${eyeY} C${R-4},${temple-4} ${R-6},${hl} ${cx+fw*.2},${hl} Z" fill="#0b0b0e"/>`);
 }
 if(p.style==='long'){
  const part=cx+fw*.12;
  o.push(`<path d="M${part},${top-9} C${cx-fw*.2},${top-9} ${L-7},${top+6} ${L-8},${eyeY+4} C${L-9},${cheek+12} ${L-3},${cheek+28} ${L-9},${cheek+40} C${L+3},${cheek+30} ${L+4},${cheek+8} ${L+3},${eyeY-2} C${L+5},${top+fh*.32} ${cx-fw*.26},${top+fh*.3} ${cx-fw*.08},${top+fh*.2} C${cx},${top+fh*.12} ${part-2},${top+fh*.06} ${part},${top+3} Z" fill="${fill}"${stroke()}/>`);
  o.push(`<path d="M${part},${top-9} C${cx+fw*.36},${top-9} ${R+7},${top+6} ${R+5},${eyeY-4} C${R+3},${temple-6} ${R-3},${top+fh*.2} ${part+5},${top+5} Z" fill="${fill}"${stroke()}/>`);
  o.push(`<path d="M${part+2},${top-2} C${cx+fw*.3},${top} ${R+3},${top+10} ${R+3},${eyeY-6} L${R},${eyeY-8} C${R-2},${top+12} ${cx+fw*.3},${top+6} ${part+2},${top+4} Z" fill="${sh}" opacity="${sid==='anime'?.45:.9}"/>`);
  if(sid==='anime')o.push(`<path d="M${cx-fw*.34},${top+8} Q${cx-fw*.1},${top-1} ${cx+fw*.06},${top+1} L${cx+fw*.04},${top+5} Q${cx-fw*.12},${top+4} ${cx-fw*.3},${top+12} Z" fill="${hi}" opacity=".65"/>`);
  if(sid==='comics')for(const k of [0,1,2])o.push(line(`M${L+4+k*5},${top+fh*.28} C${L-2+k*3},${eyeY} ${L-2+k*2},${cheek+12} ${L-3+k*2},${cheek+30}`,1.2,'#0b0b0e',.8));
 }
 if(p.style==='receding'){
  const dk=p.hairDark;
  for(const sx of [-1,1]){
   const e=sx<0?L:R;
   o.push(`<path d="M${e+sx*1},${eyeY+4} C${e+sx*4},${temple} ${e+sx*3},${top+fh*.16} ${e-sx*10},${top+fh*.08} C${e-sx*6},${top+fh*.18} ${e-sx*3},${temple} ${e-sx*3},${eyeY+2} Z" fill="${fill}"${stroke()}/>`);
   o.push(line(`M${e-sx*6},${top+fh*.14} C${e-sx*2},${temple-6} ${e-sx*1},${temple} ${e},${eyeY}`,1,dk,.8));
  }
  o.push(`<path d="M${L+6},${top+fh*.1} C${cx-fw*.25},${top-6} ${cx+fw*.3},${top-7} ${R-5},${top+fh*.1} C${cx+fw*.2},${top+2} ${cx-fw*.1},${top+1} ${L+6},${top+fh*.1} Z" fill="${fill}" opacity="${sid==='comics'?1:.85}"${stroke(S.lw*.6)}/>`);
  for(let i=0;i<6;i++)o.push(line(`M${cx-fw*.32+i*fw*.1},${top+3-Math.abs(i-2.5)} Q${cx-fw*.1+i*fw*.1},${top-3} ${cx+fw*.05+i*fw*.08},${top+1}`,1,dk,.75));
  if(sid==='comics')o.push(`<path d="M${R+2},${eyeY+4} C${R+4},${temple} ${R+3},${top+fh*.16} ${R-10},${top+fh*.08} L${R-6},${top+fh*.16} C${R-3},${temple} ${R-2},${eyeY} ${R-2},${eyeY+2} Z" fill="#0b0b0e" opacity=".8"/>`);
 }
 return o.join('');
}

function renderGlasses(c,sid,cx,y,dx,L,R,earY){
 const col=FRAME[c.frame],w=sid==='comics'?3:1.7,o=[];
 const lens=x=>c.glasses==='round'?`<circle cx="${x}" cy="${y}" r="11.5"/>`:`<rect x="${x-13}" y="${y-8.5}" width="26" height="16.5" rx="4"/>`;
 const edge=c.glasses==='round'?11.5:13;
 o.push(`<g fill="#ffffff" fill-opacity=".06" stroke="${col}" stroke-width="${w}">${lens(cx-dx)}${lens(cx+dx)}</g>`);
 if(sid==='comics')o.push(`<g fill="none" stroke="#0b0b0e" stroke-width="${w+2}" opacity=".9">${lens(cx-dx)}${lens(cx+dx)}</g><g fill="none" stroke="${col}" stroke-width="${w-.6}">${lens(cx-dx)}${lens(cx+dx)}</g>`);
 o.push(`<path d="M${cx-dx+edge},${y-2} Q${cx},${y-6} ${cx+dx-edge},${y-2}" fill="none" stroke="${col}" stroke-width="${w}"/><path d="M${cx-dx-edge},${y-2} L${L+1},${earY-6} M${cx+dx+edge},${y-2} L${R-1},${earY-6}" stroke="${col}" stroke-width="${w*.9}" stroke-linecap="round"/>`);
 for(const sx of [-1,1]){const x=cx+sx*dx;o.push(`<path d="M${x-7},${y+3} L${x-2},${y-6} L${x+1},${y-6} L${x-4},${y+3} Z" fill="#fff" opacity="${sid==='comics'?.85:.55}"/>`);}
 return o.join('');
}

function renderHeadphones(c,S,sid,cx,L,R,top,earY,stroke){
 const band=sid==='comics'?'#16171a':'#2a2c31',acc=c.accent,o=[];
 o.push(`<path d="M${L-7},${earY} C${L-12},${top-6} ${cx-30},${top-20} ${cx},${top-20} C${cx+30},${top-20} ${R+12},${top-6} ${R+7},${earY}" fill="none" stroke="${sid==='comics'?'#0b0b0e':dark(band,.3)}" stroke-width="10" stroke-linecap="round"/><path d="M${L-7},${earY} C${L-12},${top-6} ${cx-30},${top-20} ${cx},${top-20} C${cx+30},${top-20} ${R+12},${top-6} ${R+7},${earY}" fill="none" stroke="${band}" stroke-width="${S.lw?10-S.lw:7}" stroke-linecap="round"/>`);
 if(sid!=='comics')o.push(`<path d="M${cx-24},${top-17} Q${cx},${top-22} ${cx+20},${top-18}" stroke="#ffffff" stroke-width="1.6" opacity=".25" fill="none"/>`);
 for(const sx of [-1,1]){const x=sx<0?L-5:R+5;o.push(`<rect x="${x-8}" y="${earY-15}" width="16" height="28" rx="7" fill="${band}"${stroke()}/><rect x="${x-sx*4-3}" y="${earY-11}" width="6" height="20" rx="3" fill="${acc}" opacity=".9"/>`);}
 return o.join('');
}

function renderOutfit(c,cx,chin,stroke,sid,S){
 const col=c.outfitColor,shd=sid==='comics'?'#0b0b0e':dark(col,.3),o=[];
 const shoulders=`M4,204 C8,176 32,158 62,152 Q${cx},${c.outfit==='turtleneck'?146:166} 138,152 C168,158 192,176 196,204 Z`;
 const shirt=col2=>`<path d="M${cx-17},159 L${cx},190 L${cx+17},159 Z" fill="${col2}"${stroke(S.lw*.7)}/>`;
 o.push(`<path d="${shoulders}" fill="${col}"${stroke()}/>`);
 o.push(`<path d="M134,160 C164,166 188,180 192,204 L150,204 C150,186 140,172 128,163 Z" fill="${shd}" opacity="${sid==='anime'?.4:.9}"/>`);
 const k=c.outfit;
 if(k==='hoodie')o.push(`<path d="M${cx-36},162 C${cx-30},176 ${cx+30},176 ${cx+36},162 C${cx+22},168 ${cx-22},168 ${cx-36},162 Z" fill="${dark(col,.2)}"${stroke(S.lw*.7)}/><path d="M${cx-8},171 L${cx-10},194 M${cx+8},171 L${cx+10},194" stroke="${light(col,.55)}" stroke-width="2.2" stroke-linecap="round"/><circle cx="${cx-10}" cy="195" r="2" fill="${light(col,.6)}"/><circle cx="${cx+10}" cy="195" r="2" fill="${light(col,.6)}"/>`);
 if(k==='jacket')o.push(`<path d="M${cx-18},159 C${cx-10},170 ${cx+10},170 ${cx+18},159 L${cx+14},204 L${cx-14},204 Z" fill="#ece8df"${stroke(S.lw*.7)}/><path d="M${cx-30},158 L${cx-17},159 L${cx-10},190 L${cx-26},176 Z M${cx+30},158 L${cx+17},159 L${cx+10},190 L${cx+26},176 Z" fill="${dark(col,.15)}"${stroke(S.lw*.7)}/><path d="M${cx-14},204 L${cx-12},186 M${cx+14},204 L${cx+12},186" stroke="${shd}" stroke-width="1.5"/>`);
 if(k==='blazer')o.push(shirt('#f2f1ec'),`<path d="M${cx-4},170 L${cx},166 L${cx+4},170 L${cx+2},196 L${cx},200 L${cx-2},196 Z" fill="${mix(c.accent,'#1a1a22',.45)}"${stroke(S.lw*.5)}/><path d="M${cx-34},158 L${cx-17},159 L${cx-2},198 L${cx-24},184 L${cx-20},175 Z M${cx+34},158 L${cx+17},159 L${cx+2},198 L${cx+24},184 L${cx+20},175 Z" fill="${dark(col,.18)}"${stroke(S.lw*.7)}/>`);
 if(k==='cardigan'){
  o.push(shirt('#c9d6e4'),`<path d="M${cx-17},159 L${cx-9},164 L${cx-4},160 Z M${cx+17},159 L${cx+9},164 L${cx+4},160 Z" fill="#e8eef4"${stroke(S.lw*.5)}/><path d="M${cx-20},158 L${cx},194 L${cx+20},158" fill="none" stroke="${dark(col,.25)}" stroke-width="4"/>`);
  for(const y of [181,193])o.push(`<circle cx="${cx}" cy="${y}" r="2" fill="${light(col,.45)}"${stroke(S.lw*.3)}/>`);
 }
 if(k==='labcoat')o.push(shirt(mix(c.accent,'#2a3340',.35)),`<path d="M${cx-3},166 L${cx+3},166 L${cx+2},192 L${cx-2},192 Z" fill="#1d2533"/><path d="M${cx-36},158 L${cx-17},159 L${cx-1},204 L${cx-22},186 Z M${cx+36},158 L${cx+17},159 L${cx+1},204 L${cx+22},186 Z" fill="${light(col,.4)}"${stroke(S.lw*.7)}/><rect x="${cx+30}" y="182" width="16" height="12" rx="1" fill="none" stroke="${sid==='comics'?'#0b0b0e':dark(col,.3)}" stroke-width="1.4"/><path d="M${cx+34},182 L${cx+34},175" stroke="${c.accent}" stroke-width="2.4" stroke-linecap="round"/>`);
 if(k==='trench'){
  o.push(shirt('#ece8df'),`<path d="M${cx-38},154 L${cx-17},158 L${cx-4},196 L${cx-28},180 L${cx-36},168 Z M${cx+38},154 L${cx+17},158 L${cx+4},196 L${cx+28},180 L${cx+36},168 Z" fill="${dark(col,.12)}"${stroke(S.lw*.7)}/><path d="M${cx-24},148 L${cx-16},158 M${cx+24},148 L${cx+16},158" stroke="${shd}" stroke-width="2"/>`);
  for(const sx of [-1,1])o.push(`<circle cx="${cx+sx*20}" cy="196" r="2.2" fill="${dark(col,.4)}"/>`);
 }
 if(k==='turtleneck'){
  o.push(`<path d="M${cx-17},${chin-6} L${cx-19},166 Q${cx},172 ${cx+19},166 L${cx+17},${chin-6} Q${cx},${chin} ${cx-17},${chin-6} Z" fill="${col}"${stroke()}/>`);
  for(const y of [chin+2,chin+9,chin+16])o.push(`<path d="M${cx-17},${y} Q${cx},${y+4} ${cx+17},${y}" fill="none" stroke="${shd}" stroke-width="1.3" opacity=".7"/>`);
 }
 return o.join('');
}

export function svgPortrait(personOrId,sid,c,A=REST,opts={}){
 if(sid!=='anime'&&sid!=='comics')throw new Error('Unsupported SVG human style: '+sid);
 const p=typeof personOrId==='string'?PEOPLE_BY_ID[personOrId]:personOrId;
 if(!p)throw new Error('Unknown person');
 const S=STYLES_BY_ID[sid],u=opts.uid||'h',view=opts.view||'12 4 176 176';
 const E=animE(EXPR[c.expression],A),ink=S.ink,cx=100,cy=90;
 const f=p.face,fw=f.w,fh=f.h,L=cx-fw/2,R=cx+fw/2,top=cy-fh*.52,temple=cy-fh*.08,cheek=cy+fh*.14,jaw=cy+fh*.34,chin=cy+fh*.5,jh=f.jaw/2*S.jaw,chh=f.chin/2*S.chin;
 const eyeY=cy-fh*.02,eyeDX=fw*.215,browY=eyeY-11,noseY=cy+fh*.2*p.nose.len,mouthY=cy+fh*.33,earY=eyeY+8;
 const skin=p.skin,sh=dark(skin,.2),sh2=dark(skin,.38);
 const stroke=(w=S.lw,col=ink)=>col&&w?` stroke="${col}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`:'';
 const line=(d,w=S.dl,col,op=1)=>`<path d="${d}" fill="none" stroke="${col||(ink||sh2)}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${op}"/>`;
 const o=[],defs=[];
 const faceD=`M${L},${temple} C${L},${top+fh*.12} ${cx-fw*.32},${top} ${cx},${top} C${cx+fw*.32},${top} ${R},${top+fh*.12} ${R},${temple} C${R},${cheek-4} ${R-1.5},${cheek+5} ${cx+jh},${jaw} C${cx+jh-5},${jaw+9} ${cx+chh+5},${chin} ${cx},${chin} C${cx-chh-5},${chin} ${cx-jh+5},${jaw+9} ${cx-jh},${jaw} C${L+1.5},${cheek+5} ${L},${cheek-4} ${L},${temple} Z`;
 defs.push(`<clipPath id="${u}f"><path d="${faceD}"/></clipPath>`);
 const neckD=`M${cx-17},${chin-16} L${cx-19},166 L${cx+19},166 L${cx+17},${chin-16} Z`;
 defs.push(`<clipPath id="${u}n"><path d="${neckD}"/></clipPath>`);
 const acc=c.accent;
 // Background
 if(sid==='anime'){
  defs.push(`<linearGradient id="${u}bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${light(acc,.55)}"/><stop offset="1" stop-color="${mix(acc,'#1d2330',.35)}"/></linearGradient>`);
  o.push(`<rect width="200" height="200" fill="url(#${u}bg)"/><circle cx="150" cy="48" r="34" fill="#ffffff" opacity=".18"/><circle cx="40" cy="150" r="22" fill="#ffffff" opacity=".1"/>`);
 }else{
  o.push(`<rect width="200" height="200" fill="${mix(acc,'#0b0b0e',.25)}"/>`);
  let r='';
  for(let i=0;i<24;i++){const a=i/24*Math.PI*2,b=a+.085;r+=`M100,86 L${100+Math.cos(a)*170},${86+Math.sin(a)*170} L${100+Math.cos(b)*170},${86+Math.sin(b)*170} Z `;}
  o.push(`<path d="${r}" fill="${light(acc,.3)}" opacity=".55"/><rect width="200" height="200" fill="none" stroke="#0b0b0e" stroke-width="6"/>`);
 }
 o.push(`<g transform="translate(${(A.dx+A.shake).toFixed(2)},${(A.dy+A.slump*6).toFixed(2)}) rotate(${(A.slump*3.5).toFixed(2)} 100 200) translate(0 200) scale(1 ${(1-A.slump*.04).toFixed(3)}) translate(0 -200)">`);
 const hair=p.hair,hairSh=sid==='comics'?'#0b0b0e':dark(hair,.35),hairHi=light(hair,.4);
 if(p.style==='long'){
  o.push(`<path d="M${L-9},${top+16} C${L-13},${top-20} ${R+13},${top-20} ${R+9},${top+16} C${R+17},${cheek} ${R+9},${chin+6} ${R+20},${chin+28} C${R+27},${chin+42} ${R+15},${chin+54} ${R+4},${chin+47} C${R-3},${chin+55} ${cx+20},${chin+50} ${cx+16},${chin+38} L${cx-16},${chin+38} C${cx-20},${chin+50} ${L+3},${chin+55} ${L-4},${chin+47} C${L-15},${chin+54} ${L-27},${chin+42} ${L-20},${chin+28} C${L-9},${chin+6} ${L-17},${cheek} ${L-9},${top+16} Z" fill="${hair}"${stroke()}/>`);
  o.push(`<path d="M${R+5},${cheek-8} C${R+11},${chin} ${R+6},${chin+20} ${R+15},${chin+34} L${R+21},${chin+30} C${R+10},${chin+8} ${R+17},${cheek} ${R+9},${top+18} Z" fill="${hairSh}" opacity="${sid==='anime'?.5:.9}"/>`);
 }
 if(c.outfit==='hoodie')o.push(`<path d="M${cx-38},162 C${cx-46},140 ${cx-30},${chin+2} ${cx},${chin+6} C${cx+30},${chin+2} ${cx+46},140 ${cx+38},162 Z" fill="${dark(c.outfitColor,.25)}"${stroke()}/>`);
 o.push(`<path d="${neckD}" fill="${skin}"${stroke()}/>`);
 o.push(`<path d="M${cx-24},${chin-20} Q${cx},${chin+18} ${cx+24},${chin-20} L${cx+24},${chin+4} L${cx-24},${chin+4} Z" fill="${S.shade==='ink'?'#0b0b0e':sh}" clip-path="url(#${u}n)"/>`);
 o.push(renderOutfit(c,cx,chin,stroke,sid,S));
 for(const sx of [-1,1]){const ex=sx<0?L+1:R-1;o.push(`<ellipse cx="${ex+sx*1.5}" cy="${earY}" rx="6" ry="10.5" fill="${skin}"${stroke()}/>`+line(`M${ex+sx*2.5},${earY-5} Q${ex+sx*5},${earY} ${ex+sx*2},${earY+5}`,S.dl*.8,null,.7));}
 o.push(`<path d="${faceD}" fill="${skin}"${stroke()}/>`);
 const sideD=`M${cx+fw*.2},${top-8} C${cx+fw*.3},${eyeY-10} ${cx+fw*.33},${eyeY+4} ${cx+fw*.27},${cheek} C${cx+fw*.2},${jaw} ${cx+10},${chin-4} ${cx+2},${chin+6} L${R+30},${chin+30} L${R+30},${top-8} Z`;
 if(S.shade==='cel')o.push(`<path d="${sideD}" fill="${sh}" clip-path="url(#${u}f)" opacity=".75"/>`);
 const cres=`M${cx+fw*.38},${top+fh*.22} C${cx+fw*.33},${eyeY} ${cx+fw*.4},${cheek} ${cx+fw*.27},${jaw+2} C${cx+fw*.18},${jaw+10} ${cx+9},${chin} ${cx+3},${chin+6} L${R+30},${chin+30} L${R+30},${top+fh*.22} Z`;
 if(S.shade==='ink')o.push(`<path d="${sideD}" fill="${sh}" clip-path="url(#${u}f)"/><path d="${cres}" fill="#0b0b0e" clip-path="url(#${u}f)"/>`);
 if(p.style!=='receding')o.push(`<ellipse cx="${cx+4}" cy="${top+fh*.12}" rx="${fw*.55}" ry="${fh*.13}" fill="${sh}" clip-path="url(#${u}f)" opacity=".7"/>`);
 if(S.shade==='ink'){
  const ex=cx+eyeDX;
  o.push(`<path d="M${ex-11},${browY+3} Q${ex},${browY+9} ${ex+12},${browY+2} L${ex+12},${eyeY-3} Q${ex},${eyeY-6} ${ex-10},${eyeY-4} Z" fill="#0b0b0e" opacity=".9"/>`);
 }
 const ageOp=sid==='anime'?.55:1,aw=S.dl*.8;
 if(p.wrinkles){
  o.push(line(`M${cx-fw*.25},${top+fh*.24} Q${cx},${top+fh*.21} ${cx+fw*.22},${top+fh*.245}`,aw,null,ageOp),line(`M${cx-fw*.2},${top+fh*.3} Q${cx},${top+fh*.275} ${cx+fw*.18},${top+fh*.305}`,aw,null,ageOp));
  if(sid!=='anime')o.push(line(`M${cx-fw*.16},${top+fh*.36} Q${cx},${top+fh*.335} ${cx+fw*.14},${top+fh*.36}`,aw,null,ageOp*.8));
  for(const sx of [-1,1]){
   const ex=cx+sx*(eyeDX+11);
   o.push(line(`M${ex},${eyeY-1} l${sx*5},-2.5 M${ex},${eyeY+2} l${sx*5.5},1.5`,aw*.9,null,ageOp));
   o.push(line(`M${cx+sx*eyeDX-6},${eyeY+7} Q${cx+sx*eyeDX},${eyeY+10.5} ${cx+sx*eyeDX+7},${eyeY+7}`,aw*.9,null,ageOp*.9));
  }
 }
 const nlOp=p.wrinkles?ageOp:(sid==='comics'?.9:0);
 if(nlOp)for(const sx of [-1,1])o.push(line(`M${cx+sx*(p.nose.w+2)},${noseY-2} Q${cx+sx*(p.nose.w+7)},${mouthY-6} ${cx+sx*(p.mouthW/2+4)},${mouthY+3}`,aw,null,nlOp));
 if(sid==='anime')for(const sx of [-1,1])o.push(`<ellipse cx="${cx+sx*(eyeDX+3)}" cy="${eyeY+14}" rx="7" ry="3" fill="#e46e6e" opacity="${c.expression==='warm'?.3:.14}"/>`);
 // Eyes, brows, nose, facial hair, mouth
 o.push(`<g transform="translate(${(A.lookX*1.4).toFixed(2)},${(A.lookY*.8).toFixed(2)})">`);
 for(const sx of [-1,1])o.push(renderEye(p,S,sid,u,sx,cx+sx*eyeDX,eyeY,E,ink,A));
 for(const sx of [-1,1]){
  const r=E.raise[sx<0?0:1],inner=cx+sx*(eyeDX-9),outer=cx+sx*(eyeDX+10),mid=cx+sx*(eyeDX+1),yi=browY+E.bi+r,yo=browY+E.bo+r-1,t=p.brow.t*(sid==='comics'?1.15:1);
  const d=`M${inner},${yi} Q${mid},${browY-p.brow.arch+r+E.bi*.3} ${outer},${yo} L${outer-sx*1},${yo+t*.45} Q${mid},${browY-p.brow.arch+r+t+E.bi*.3} ${inner},${yi+t} Z`;
  o.push(`<path d="${d}" fill="${sid==='comics'?'#121214':p.brow.color}"${stroke(S.lw*.35)}/>`);
  if(p.brow.bushy)o.push(line(`M${inner+sx*3},${yi+1} l${sx*3},-3 M${mid},${browY-p.brow.arch+r+1} l${sx*3},-3 M${outer-sx*4},${yo+1} l${sx*3},-2.5`,1,p.brow.color,.9));
 }
 o.push(renderNose(p,S,sid,cx,eyeY,noseY,ink,sh,line));
 o.push(renderFacialHair(p,c.facial,sid,cx,L,R,eyeY,noseY,mouthY,jaw,chin,jh,chh,stroke,u,defs,S));
 o.push(renderMouth(p,sid,cx,mouthY,E,ink,line,c.facial));
 o.push('</g>');
 o.push(renderFrontHair(p,sid,cx,L,R,top,temple,eyeY,cheek,fw,fh,hair,hairSh,hairHi,stroke,line,S));
 if(c.glasses!=='none')o.push(`<g transform="translate(${(A.lookX*1.4).toFixed(2)},${(A.lookY*.8).toFixed(2)})">`+renderGlasses(c,sid,cx,eyeY,eyeDX,L,R,earY)+'</g>');
 if(c.headphones==='on')o.push(renderHeadphones(c,S,sid,cx,L,R,top,earY,stroke));
 if(c.earrings!=='none')for(const sx of [-1,1]){
  const ex=(sx<0?L-1:R+1)+sx*(c.earrings==='hoops'?4:1.5),ey=earY+10.5;
  if(c.earrings==='studs')o.push(`<circle cx="${ex}" cy="${ey}" r="2.4" fill="#e6c766"${stroke(S.lw*.4)}/>`);
  else o.push(`<circle cx="${ex}" cy="${ey+6}" r="6" fill="none" stroke="${sid==='comics'?'#0b0b0e':'#7a5a1a'}" stroke-width="${S.lw?S.lw*.9+1.6:3}"/><circle cx="${ex}" cy="${ey+6}" r="6" fill="none" stroke="#e6c766" stroke-width="1.8"/>`);
 }
 o.push('</g>');
 o.push(svgFx(A,sid));
 const wh=opts&&opts.size?` width="${opts.size}" height="${opts.size}"`:'';
 return `<svg xmlns="http://www.w3.org/2000/svg"${wh} viewBox="${view}" data-style="${sid}" data-person="${p.id}"><defs>${defs.join('')}</defs>${o.join('')}</svg>`;
}
