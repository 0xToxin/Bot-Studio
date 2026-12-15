// Batched async baker for Humans: 60 fps WebP 64 px atlases for Anime/Comics, 12 fps lossless PNG for Pixel Art.
import {PEOPLE_BY_ID,STYLES_BY_ID,STYLE_FPS,isHumanPresetEdited} from './data.mjs';
import {anim} from './anim.mjs';
import {svgPortrait} from './svg-renderer.mjs';
import {PIXEL_SIZE,renderPixel64} from './pixel-renderer.mjs';

export const HUMAN_ATLAS_CELL=64;
export const HUMAN_ATLAS_COLUMNS=12;
export const HUMAN_WEBP_QUALITY=0.92;
export const SVG_DECODE_BATCH=8;

const HUMAN_SAVE_KEYS=['family','name','person','style','preset','edited','outfit','outfitColor','expression','glasses','frame','facial','earrings','headphones','accent'];

export function humanBakePlan(styleId){
 if(!STYLES_BY_ID[styleId])throw new Error('Unsupported human style: '+styleId);
 const fps=STYLE_FPS[styleId];
 const isPixel=styleId==='pixel';
 const mime=isPixel?'image/png':'image/webp';
 const quality=isPixel?undefined:HUMAN_WEBP_QUALITY;
 const idlePeriod=isPixel?6.0:3.0;
 const thinkingPeriod=2.0;
 const idleFrames=Math.round(idlePeriod*fps);
 const thinkingFrames=Math.round(thinkingPeriod*fps);
 const happyFrames=isPixel?Math.round(1.67*fps):Math.round(1.6*fps);
 const frusMotion=Math.round(1.5*fps);
 return {
  style:styleId,
  fps,
  mime,
  quality,
  cell:HUMAN_ATLAS_CELL,
  columns:HUMAN_ATLAS_COLUMNS,
  states:[
   {mode:'idle',frames:idleFrames,motionFrames:idleFrames,loop:true,loopPeriod:idlePeriod},
   {mode:'thinking',frames:thinkingFrames,motionFrames:thinkingFrames,loop:true,loopPeriod:thinkingPeriod},
   {mode:'happy',frames:happyFrames,motionFrames:happyFrames,loop:false,reducedFrame:0},
   {mode:'frustrated',frames:frusMotion+1,motionFrames:frusMotion,loop:false,reducedFrame:frusMotion}
  ]
 };
}

export function frameAnimForBake(stateSpec,index,fps){
 if(stateSpec.mode==='frustrated'&&index===stateSpec.reducedFrame){
  return anim('frustrated',0,0,true);
 }
 const t=index/fps;
 if(stateSpec.loop){
  return anim(stateSpec.mode,t,t,false,{loopPeriod:stateSpec.loopPeriod});
 }
 return anim(stateSpec.mode,t,t,false);
}

export function sanitizeHumanConfig(config){
 const out={};
 for(const k of HUMAN_SAVE_KEYS){
  if(config[k]!==undefined)out[k]=config[k];
 }
 out.family='human';
 out.name=(typeof out.name==='string'?out.name.trim():'')||'Untitled character';
 out.edited=isHumanPresetEdited(out);
 return out;
}

export function formatHumanBakeProgress(percent){
 const p=Number.isFinite(percent)?Math.max(0,Math.min(100,Math.round(percent))):0;
 return 'Rendering human animation '+p+'%';
}

export function measureAssetMetrics(payload,elapsedMs=0,extra={}){
 const totalBytes=JSON.stringify(payload).length;
 const perStateChars={};
 for(const [mode,spec] of Object.entries(payload.states||{})){
  perStateChars[mode]={
   urlChars:spec.url.length,
   frames:spec.frames,
   fps:spec.fps,
   columns:spec.columns,
   cell:spec.cell,
   width:spec.columns*spec.cell,
   height:Math.ceil(spec.frames/spec.columns)*spec.cell,
   loop:spec.loop,
   reducedFrame:spec.reducedFrame
  };
 }
 return {
  elapsedMs:Math.round(elapsedMs),
  totalBytes,
  posterChars:payload.poster?payload.poster.length:0,
  perState:perStateChars,
  ...extra
 };
}

function defaultYield(){
 return new Promise(resolve=>{
  if(typeof MessageChannel==='function'){
   const ch=new MessageChannel();
   ch.port1.onmessage=()=>{ch.port1.close();ch.port2.close();resolve();};
   ch.port2.postMessage(0);
  }else{
   setTimeout(resolve,0);
  }
 });
}

async function defaultDecodeSvg(svg){
 return new Promise((resolve,reject)=>{
  const img=new Image();
  img.decoding='async';
  img.onload=()=>resolve(img);
  img.onerror=()=>reject(new Error('Failed to decode SVG frame.'));
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
 });
}

function defaultCreateCanvas(w,h){
 const c=document.createElement('canvas');
 c.width=w;
 c.height=h;
 return c;
}

export async function bakeHumanCharacter(config,opts={}){
 const clean=sanitizeHumanConfig(config);
 const person=PEOPLE_BY_ID[clean.person];
 if(!person)throw new Error('Unknown person: '+clean.person);
 const plan=humanBakePlan(clean.style);
 const createCanvas=opts.createCanvas||defaultCreateCanvas;
 const decodeSvg=opts.decodeSvg||defaultDecodeSvg;
 const yieldTick=opts.yieldTick||defaultYield;
 const onProgress=typeof opts.onProgress==='function'?opts.onProgress:null;
 const batchSize=Math.max(1,opts.batchSize||SVG_DECODE_BATCH);
 const nowFn=typeof performance!=='undefined'&&performance.now?()=>performance.now():()=>Date.now();
 const t0=nowFn();
 const totalFrames=plan.states.reduce((n,s)=>n+s.frames,0);
 const cell=plan.cell,cols=plan.columns;
 const states={};
 let poster=null,done=0,dedupHits=0,dedupMisses=0;
 const reportProgress=mode=>{
  if(!onProgress)return;
  const pct=totalFrames>0?Math.max(0,Math.min(100,Math.round((done/totalFrames)*100))):100;
  onProgress(pct,mode);
 };
 reportProgress(plan.states[0].mode);

 const posterCanvas=createCanvas(cell,cell);
 const posterCtx=posterCanvas.getContext('2d');

 if(clean.style==='pixel'){
  const frameCanvas=createCanvas(PIXEL_SIZE,PIXEL_SIZE);
  const frameCtx=frameCanvas.getContext('2d');
  for(const st of plan.states){
   const rows=Math.ceil(st.frames/cols);
   const atlas=createCanvas(cols*cell,rows*cell);
   const ctx=atlas.getContext('2d');
   ctx.imageSmoothingEnabled=false;
   for(let i=0;i<st.frames;i++){
    const A=frameAnimForBake(st,i,plan.fps);
    renderPixel64(person,clean,A,frameCtx);
    ctx.drawImage(frameCanvas,0,0,PIXEL_SIZE,PIXEL_SIZE,(i%cols)*cell,Math.floor(i/cols)*cell,cell,cell);
    if(st.mode==='idle'&&i===0){
     posterCtx.imageSmoothingEnabled=false;
     posterCtx.drawImage(frameCanvas,0,0,cell,cell);
     poster=posterCanvas.toDataURL('image/png');
    }
    done++;
    if(i%16===0||i===st.frames-1){
     reportProgress(st.mode);
     await yieldTick();
    }
   }
   const url=atlas.toDataURL('image/png');
   if(!url.startsWith('data:image/png;base64,'))throw new Error('This browser could not export PNG sprites.');
   const spec={url,frames:st.frames,columns:cols,cell,fps:plan.fps,loop:st.loop};
   if(st.reducedFrame!==undefined)spec.reducedFrame=st.reducedFrame;
   states[st.mode]=spec;
   atlas.width=atlas.height=1;
  }
  frameCanvas.width=frameCanvas.height=1;
 }else{
  const svgCache=new Map();
  const getImg=async svg=>{
   if(svgCache.has(svg)){dedupHits++;return svgCache.get(svg);}
   dedupMisses++;
   const p=decodeSvg(svg);
   svgCache.set(svg,p);
   return p;
  };
  for(const st of plan.states){
   const rows=Math.ceil(st.frames/cols);
   const atlas=createCanvas(cols*cell,rows*cell);
   const ctx=atlas.getContext('2d');
   ctx.imageSmoothingEnabled=true;
   ctx.imageSmoothingQuality='high';
   for(let start=0;start<st.frames;start+=batchSize){
    const end=Math.min(st.frames,start+batchSize);
    const batch=[];
    for(let i=start;i<end;i++){
     const A=frameAnimForBake(st,i,plan.fps);
     const svg=svgPortrait(person,clean.style,clean,A,{uid:'hb',size:cell*2});
     batch.push({i,imgPromise:getImg(svg)});
    }
    const imgs=await Promise.all(batch.map(b=>b.imgPromise));
    for(let k=0;k<batch.length;k++){
     const idx=batch[k].i,img=imgs[k];
     ctx.drawImage(img,(idx%cols)*cell,Math.floor(idx/cols)*cell,cell,cell);
     if(st.mode==='idle'&&idx===0){
      posterCtx.imageSmoothingEnabled=true;
      posterCtx.imageSmoothingQuality='high';
      posterCtx.drawImage(img,0,0,cell,cell);
      poster=posterCanvas.toDataURL('image/png');
     }
     done++;
    }
    reportProgress(st.mode);
    await yieldTick();
   }
   const url=atlas.toDataURL('image/webp',plan.quality);
   if(!url.startsWith('data:image/webp;base64,'))throw new Error('This browser could not export WebP sprites.');
   const spec={url,frames:st.frames,columns:cols,cell,fps:plan.fps,loop:st.loop};
   if(st.reducedFrame!==undefined)spec.reducedFrame=st.reducedFrame;
   states[st.mode]=spec;
   atlas.width=atlas.height=1;
  }
  svgCache.clear();
 }
 posterCanvas.width=posterCanvas.height=1;
 const payload={config:clean,poster,states};
 const elapsedMs=nowFn()-t0;
 if(typeof opts.onMetrics==='function'){
  opts.onMetrics(measureAssetMetrics(payload,elapsedMs,{style:clean.style,person:clean.person,fps:plan.fps,totalFrames,dedupHits,dedupMisses}));
 }
 return payload;
}
