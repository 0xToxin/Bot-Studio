// Deterministic 4-state animation for Humans (Idle, Thinking, Happy, Frustrated).
// No performance.now() or Math.random() inside frame evaluation.
export const FRUS=1.5;
export const HAPPY=1.6;
export const REDUCED_HOLD=1.2;

export const REST={
 dx:0,dy:0,shake:0,slump:0,lookX:0,lookY:0,blink:1,eyes:'normal',
 bi:0,bo:0,lid:null,curve:null,asym:null,raise:null,
 dots:null,spark:0,anger:0,breath:0,mode:'idle',age:0
};

export function animE(E,A){
 if(!A||A===REST)return E;
 return {
  ...E,
  bi:E.bi+A.bi,
  bo:E.bo+A.bo,
  lid:A.lid??E.lid,
  curve:A.curve??E.curve,
  asym:A.asym??E.asym,
  raise:A.raise??E.raise
 };
}

export const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x);

export function frusK(a){
 return a<.12?ease(a/.12):a<.85?1:a<FRUS?1-ease((a-.85)/.65):0;
}

export function lookCycle(t){
 const ph=((t%6.4)+6.4)%6.4;
 const s=(a,b)=>ease((ph-a)/(b-a));
 if(ph<1.2)return 0;
 if(ph<1.5)return -s(1.2,1.5);
 if(ph<2.6)return -1;
 if(ph<2.9)return -1+s(2.6,2.9);
 if(ph<3.8)return 0;
 if(ph<4.1)return s(3.8,4.1);
 if(ph<5.2)return 1;
 if(ph<5.5)return 1-s(5.2,5.5);
 return 0;
}

export function blinkAt(t){
 const ph=((t%4.3)+4.3)%4.3;
 return ph>4.05?Math.min(1,Math.abs((ph-4.175)/.125)):1;
}

// Aligned periodic idle look + blink for seamless baked atlases (3.0 s at 60 fps, 6.0 s at 12 fps).
export function alignedIdleLook(t,period){
 const p=period>0?period:3.0;
 const u=(((t%p)+p)%p)/p; // normalized 0..1
 const s=(a,b)=>ease((u-a)/(b-a));
 if(u<.15)return 0;
 if(u<.22)return -s(.15,.22);
 if(u<.38)return -1;
 if(u<.45)return -1+s(.38,.45);
 if(u<.58)return 0;
 if(u<.65)return s(.58,.65);
 if(u<.81)return 1;
 if(u<.88)return 1-s(.81,.88);
 return 0;
}

export function alignedIdleBlink(t,period){
 const p=period>0?period:3.0;
 const ph=((t%p)+p)%p;
 // Single 0.25 s blink centered near 0.90 of period (never straddles 0/period seam).
 const mid=p*.90,half=.125;
 if(ph<mid-half||ph>mid+half)return 1;
 return Math.min(1,Math.abs((ph-mid)/half));
}

export function quantizeFps(t,fps){
 return fps&&fps<60?Math.floor(t*fps)/fps:t;
}

export function anim(mode,age,t,rm=false,opts=null){
 const A={...REST,mode,age};
 const loopPeriod=opts?.loopPeriod||0;
 if(mode==='idle'){
  if(!rm){
   if(loopPeriod>0){
    const cycles=loopPeriod>=5?2:1;
    const w=(Math.PI*2*cycles)/loopPeriod;
    const s=Math.sin(t*w);
    A.lookX=alignedIdleLook(t,loopPeriod);
    A.blink=alignedIdleBlink(t,loopPeriod);
    A.dy=s*.9;
    A.breath=s>.55?1:0;
   }else{
    A.lookX=lookCycle(t);
    A.blink=blinkAt(t);
    A.dy=Math.sin(t*2.2)*.9;
    A.breath=Math.sin(t*2.2)>.55?1:0;
   }
  }
  return A;
 }
 if(mode==='thinking'){
  A.lookX=.7;
  A.lookY=-1;
  A.bi=-1.5;
  A.bo=-1;
  A.curve=-.05;
  A.asym=.35;
  if(rm){
   A.blink=1;
   A.dots=[0,0,0];
   A.dy=0;
  }else if(loopPeriod>0){
   const wDots=(Math.PI*4)/loopPeriod; // 2 full dot cycles per 2.0 s loop
   const wDy=(Math.PI*2)/loopPeriod;   // 1 full breath cycle per 2.0 s loop
   A.blink=alignedIdleBlink(t+loopPeriod*.3,loopPeriod);
   A.dots=[0,1,2].map(i=>-Math.max(0,Math.sin(t*wDots-i*.9))*5);
   A.dy=Math.sin(t*wDy)*.9;
  }else{
   A.blink=blinkAt(t+1.3);
   A.dots=[0,1,2].map(i=>-Math.max(0,Math.sin(t*5.8-i*.9))*5);
   A.dy=Math.sin(t*2.2)*.9;
  }
  return A;
 }
 if(mode==='happy'){
  A.eyes='happy';
  A.curve=1.15;
  A.asym=0;
  A.bi=-1;
  if(!rm){
   A.dy=age>0&&age<.7?-Math.sin(age/.7*Math.PI)*9:0;
   A.spark=age>0&&age<.95?Math.sin(age/.95*Math.PI):0;
  }
  return A;
 }
 if(mode==='frustrated'){
  if(rm){
   if(age<REDUCED_HOLD){
    A.eyes='squeeze';
    A.curve=-.7;
    A.bi=3.5;
    A.asym=0;
   }
   return A;
  }
  const k=frusK(age);
  A.eyes=k>.3?'squeeze':'normal';
  A.blink=k>.3?1:1-(k/.3)*.75;
  A.bi=4*k;
  A.bo=-1.5*k;
  if(k>.15){A.curve=-.75*k;A.asym=0;}
  A.slump=k;
  A.shake=Math.sin(age*34)*2.4*Math.exp(-age*6);
  A.anger=age>.08&&age<1.1?Math.min(1,(age-.08)/.12):0;
  A.lookY=.4*k;
  return A;
 }
 return A;
}
