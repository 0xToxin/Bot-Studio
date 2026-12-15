import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {PEOPLE,PEOPLE_BY_ID,PRESETS,PRESET_KEYS,STYLES,STYLE_FPS,defaultHumanConfig,applyHumanPreset,updateHumanField,isHumanPresetEdited,randomizeHumanConfig} from '../src/humans/data.mjs';
import {REST,FRUS,HAPPY,REDUCED_HOLD,frusK,anim,alignedIdleLook,alignedIdleBlink} from '../src/humans/anim.mjs';
import {svgPortrait,svgFx} from '../src/humans/svg-renderer.mjs';
import {PIXEL_SIZE,renderPixelBuffer64,measureBeardLonePixels,measureGlassVisibility} from '../src/humans/pixel-renderer.mjs';
import {humanBakePlan,frameAnimForBake,formatHumanBakeProgress,bakeHumanCharacter,HUMAN_ATLAS_CELL,HUMAN_ATLAS_COLUMNS} from '../src/humans/bake.mjs';
import {validateAsset} from '../src/core.mjs';

const ROOT_DIR=fileURLToPath(new URL('..',import.meta.url));

function wrapDummyAsset(config){
 const fps=STYLE_FPS[config.style];
 const mime=config.style==='pixel'?'png':'webp';
 const url=`data:image/${mime};base64,AAAA`;
 return {
  config,
  poster:'data:image/png;base64,AAAA',
  states:{
   idle:{url,frames:fps===12?72:180,columns:12,cell:64,fps,loop:true},
   thinking:{url,frames:fps===12?24:120,columns:12,cell:64,fps,loop:true},
   happy:{url,frames:fps===12?21:97,columns:12,cell:64,fps,loop:false,reducedFrame:fps===12?20:96},
   frustrated:{url,frames:fps===12?19:91,columns:12,cell:64,fps,loop:false,reducedFrame:fps===12?18:90}
  }
 };
}

test('B2: humans data defines 3 people, 3 approved styles only, and 6 editable presets',()=>{
 assert.deepEqual(PEOPLE.map(p=>p.id),['eli','maya','victor']);
 assert.deepEqual(STYLES.map(s=>s.id),['anime','comics','pixel']);
 assert.deepEqual(STYLE_FPS,{anime:60,comics:60,pixel:12});
 assert.deepEqual(Object.keys(PRESETS),['hacker','professor','executive','artist','detective','scientist']);
 for(const p of PEOPLE){
  for(const s of STYLES){
   const cfg=defaultHumanConfig(p.id,s.id);
   assert.doesNotThrow(()=>validateAsset(wrapDummyAsset(cfg)),`${p.id}/${s.id}`);
   assert.equal(cfg.edited,false);
  }
 }
});

test('B2: presets populate all 7 keys, keep facial hair and earrings, and track edited state',()=>{
 let cfg=defaultHumanConfig('eli','pixel');
 assert.equal(cfg.facial,'beard');
 assert.equal(cfg.earrings,'none');
 for(const [pid,pr] of Object.entries(PRESETS)){
  const next=applyHumanPreset(cfg,pid);
  for(const k of PRESET_KEYS)assert.equal(next[k],pr[k]);
  assert.equal(next.facial,'beard');
  assert.equal(next.earrings,'none');
  assert.equal(next.edited,false);
 }
 const edited=updateHumanField(cfg,'outfit','blazer');
 assert.equal(edited.edited,true);
 assert.equal(isHumanPresetEdited(edited),true);
 const reverted=updateHumanField(edited,'outfit',PRESETS[cfg.preset].outfit);
 assert.equal(reverted.edited,false);
 const facialOnly=updateHumanField(cfg,'facial','goatee');
 assert.equal(facialOnly.edited,false);
});

test('B2: randomizeHumanConfig produces schema-valid configs across deterministic seeds',()=>{
 let seed=1337;
 const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const base=defaultHumanConfig('maya','comics');
 for(let i=0;i<30;i++){
  const cfg=randomizeHumanConfig(base,rng);
  assert.doesNotThrow(()=>validateAsset(wrapDummyAsset(cfg)));
 }
});

test('B2: anim frusK, determinism, aligned baked loops, and reduced-motion eyes-only pose',()=>{
 assert.equal(FRUS,1.5);
 assert.equal(HAPPY,1.6);
 assert.equal(REDUCED_HOLD,1.2);
 assert.equal(frusK(0),0);
 assert.equal(frusK(0.12),1);
 assert.equal(frusK(0.5),1);
 assert.equal(frusK(0.85),1);
 assert.equal(frusK(1.5),0);
 // Aligned idle loop seams at 3.0 s (60 fps) and 6.0 s (12 fps).
 for(const period of [3.0,6.0]){
  const a0=anim('idle',0,0,false,{loopPeriod:period});
  const aEnd=anim('idle',period,period,false,{loopPeriod:period});
  assert.ok(Math.abs(a0.lookX-aEnd.lookX)<1e-9);
  assert.ok(Math.abs(a0.blink-aEnd.blink)<1e-9);
  assert.ok(Math.abs(a0.dy-aEnd.dy)<1e-9);
  assert.equal(a0.breath,aEnd.breath);
  assert.equal(alignedIdleLook(0,period),0);
  assert.equal(alignedIdleBlink(0,period),1);
 }
 // Aligned thinking loop seam at 2.0 s.
 const t0=anim('thinking',0,0,false,{loopPeriod:2.0});
 const tEnd=anim('thinking',2.0,2.0,false,{loopPeriod:2.0});
 assert.ok(Math.abs(t0.dy-tEnd.dy)<1e-9);
 for(let i=0;i<3;i++)assert.ok(Math.abs(t0.dots[i]-tEnd.dots[i])<1e-9);
 // Reduced-motion frustrated and happy hold upright eyes-only pose.
 const rmFrus=anim('frustrated',0.4,0.4,true);
 assert.equal(rmFrus.eyes,'squeeze');
 assert.equal(rmFrus.slump,0);
 assert.equal(rmFrus.shake,0);
 assert.equal(rmFrus.anger,0);
 assert.equal(rmFrus.dy,0);
 const rmFrusAfter=anim('frustrated',1.25,1.25,true);
 assert.equal(rmFrusAfter.eyes,'normal');
 const rmHappy=anim('happy',0.4,0.4,true);
 assert.equal(rmHappy.eyes,'happy');
 assert.equal(rmHappy.dy,0);
 assert.equal(rmHappy.spark,0);
 // Strict determinism.
 const x1=anim('frustrated',0.42,10.42,false);
 const x2=anim('frustrated',0.42,10.42,false);
 assert.deepEqual(x1,x2);
 assert.equal(x1.age,0.42);
 assert.equal(REST.eyes,'normal');
 assert.ok(PEOPLE_BY_ID.eli);
});

test('B3: SVG renderer renders Anime and Comics deterministically across all people, outfits, accessories, and states',()=>{
 assert.throws(()=>svgPortrait('eli','s3d',defaultHumanConfig('eli','anime')),/Unsupported/);
 assert.throws(()=>svgPortrait('eli','hybrid',defaultHumanConfig('eli','anime')),/Unsupported/);
 assert.throws(()=>svgPortrait('eli','pixel',defaultHumanConfig('eli','anime')),/Unsupported/);
 const shots=[['idle',0,1.8],['thinking',0.4,0.4],['happy',0.35,0.35],['frustrated',0.4,0.4],['frustrated',0.7,0.7]];
 for(const p of PEOPLE){
  for(const sid of ['anime','comics']){
   const cfg=defaultHumanConfig(p.id,sid);
   for(const [m,a,t] of shots){
    const A=anim(m,a,t,false);
    const s1=svgPortrait(p.id,sid,cfg,A,{uid:'det'});
    const s2=svgPortrait(p.id,sid,cfg,A,{uid:'det'});
    assert.equal(s1,s2,`determinism ${p.id}/${sid}/${m}`);
    assert.ok(s1.startsWith('<svg ')&&s1.endsWith('</svg>'));
    assert.ok(!s1.includes('NaN')&&!s1.includes('undefined'));
   }
  }
 }
 // Comics anger vein uses deterministic A.age (no performance.now).
 const fxA=svgFx(anim('frustrated',0.4,0.4,false),'comics');
 const fxB=svgFx(anim('frustrated',0.4,0.4,false),'comics');
 const fxC=svgFx(anim('frustrated',0.45,0.45,false),'comics');
 assert.equal(fxA,fxB);
 assert.ok(fxA.includes('#e5484d'));
 assert.notEqual(fxA,fxC);
});

test('B3: Pixel Art 64x64 V3.2 beard-area lone pixels match V3.2 gates (0 induced for beard/mustache/goatee; <=4 induced, <=1 texLone for stubble)',()=>{
 const shots=[['idle',0,1.8],['thinking',0.4,0.4],['happy',0.35,0.35],['frustrated',0.15,0.15],['frustrated',0.4,0.4],['frustrated',0.7,0.7],['frustrated',1.4,1.4]];
 for(const pid of ['eli','victor']){
  const base=defaultHumanConfig(pid,'pixel');
  for(const fk of ['beard','mustache','goatee']){
   for(const [m,a,t] of shots){
    const A=anim(m,a,t,false);
    const res=measureBeardLonePixels(pid,{...base,facial:fk},A);
    assert.equal(res.texLone,0,`${pid}/${fk}/${m}@${a} texLone=${res.texLone}`);
    assert.equal(res.induced,0,`${pid}/${fk}/${m}@${a} induced=${res.induced}`);
   }
  }
  for(const [m,a,t] of shots){
   const A=anim(m,a,t,false);
   const res=measureBeardLonePixels(pid,{...base,facial:'stubble'},A);
   assert.ok(res.texLone<=1,`${pid}/stubble/${m}@${a} texLone=${res.texLone}`);
   assert.ok(res.induced<=4,`${pid}/stubble/${m}@${a} induced=${res.induced}`);
  }
 }
});

test('B3: Pixel Art 64x64 glasses visibility at Frustrated is 100% for all people and frame shapes, and all pixels opaque',()=>{
 const A=anim('frustrated',0.5,0.5,false);
 for(const p of PEOPLE){
  const base=defaultHumanConfig(p.id,'pixel');
  for(const gl of ['rect','round']){
   const vis=measureGlassVisibility(p.id,{...base,glasses:gl},A);
   assert.equal(vis.pct,100,`${p.id}/${gl} glass visibility=${vis.pct}% (${vis.withG}/${vis.bare})`);
   assert.ok(vis.bare>0);
  }
 }
 // Sweep full alpha opacity across states and accessories.
 const states=[['idle',0,0],['thinking',0.4,0.4],['happy',0.35,0.35],['frustrated',0.5,0.5]];
 for(const p of PEOPLE){
  const base=defaultHumanConfig(p.id,'pixel');
  for(const [m,a,t] of states){
   for(const rm of [false,true]){
    const buf=renderPixelBuffer64(p.id,base,anim(m,a,t,rm));
    assert.equal(buf.rgb.length,PIXEL_SIZE*PIXEL_SIZE);
    for(let i=3;i<buf.rgba.length;i+=4)assert.equal(buf.rgba[i],255);
   }
  }
 }
});

test('B4: humanBakePlan enforces 60 fps WebP for Anime/Comics and 12 fps lossless PNG for Pixel Art with reducedFrame',()=>{
 const pa=humanBakePlan('anime');
 assert.equal(pa.fps,60);
 assert.equal(pa.mime,'image/webp');
 assert.deepEqual(pa.states.map(s=>[s.mode,s.frames,s.loop,s.reducedFrame]),[
  ['idle',180,true,undefined],
  ['thinking',120,true,undefined],
  ['happy',96,false,0],
  ['frustrated',91,false,90]
 ]);
 const pc=humanBakePlan('comics');
 assert.equal(pc.fps,60);
 assert.equal(pc.mime,'image/webp');
 const pp=humanBakePlan('pixel');
 assert.equal(pp.fps,12);
 assert.equal(pp.mime,'image/png');
 assert.deepEqual(pp.states.map(s=>[s.mode,s.frames,s.loop,s.reducedFrame]),[
  ['idle',72,true,undefined],
  ['thinking',24,true,undefined],
  ['happy',20,false,0],
  ['frustrated',19,false,18]
 ]);
 // Reduced-motion frames have zero body motion (eyes/expression only).
 const frSpec=pa.states[3];
 const frReduced=frameAnimForBake(frSpec,frSpec.reducedFrame,pa.fps);
 assert.equal(frReduced.eyes,'squeeze');
 assert.equal(frReduced.slump,0);
 assert.equal(frReduced.shake,0);
 assert.equal(frReduced.anger,0);
 assert.equal(frReduced.dy,0);
 const hpSpec=pa.states[2];
 const hpReduced=frameAnimForBake(hpSpec,hpSpec.reducedFrame,pa.fps);
 assert.equal(hpReduced.eyes,'happy');
 assert.equal(hpReduced.dy,0);
 assert.equal(hpReduced.spark,0);
});

test('B4: bakeHumanCharacter produces schema-valid payloads, deduplicates SVG frames, and emits metrics',async()=>{
 const mockCanvas=(w,h)=>{
  const c={width:w,height:h,draws:0,getContext(){return {imageSmoothingEnabled:true,imageSmoothingQuality:'high',createImageData(cw,ch){return {data:new Uint8ClampedArray(cw*ch*4)}},putImageData(){},drawImage(){c.draws++;},fillRect(){}};},toDataURL(mime){return `data:${mime};base64,AAAA`;}};
  return c;
 };
 // SVG Anime bake (mocked decode) verifies batching + deduplication + valid schema.
 let decodedCount=0;
 let animeMetrics=null;
 const animeCfg=defaultHumanConfig('eli','anime');
 const animeAsset=await bakeHumanCharacter(animeCfg,{
  createCanvas:mockCanvas,
  decodeSvg:async()=>({naturalWidth:64,naturalHeight:64,id:++decodedCount}),
  yieldTick:async()=>{},
  onMetrics:m=>{animeMetrics=m;}
 });
 assert.doesNotThrow(()=>validateAsset(animeAsset));
 assert.equal(animeAsset.states.idle.fps,60);
 assert.equal(animeAsset.states.frustrated.frames,91);
 assert.equal(animeAsset.states.frustrated.reducedFrame,90);
 assert.equal(animeAsset.states.happy.reducedFrame,0);
 assert.equal(animeAsset.states.idle.columns,HUMAN_ATLAS_COLUMNS);
 assert.equal(animeAsset.states.idle.cell,HUMAN_ATLAS_CELL);
 assert.ok(animeMetrics.dedupHits>0,'expected SVG frame deduplication hits');
 assert.equal(animeMetrics.dedupMisses,decodedCount);
 // Pixel Art bake verifies 12 fps lossless PNG + valid schema.
 let pixelMetrics=null;
 const pixelCfg=defaultHumanConfig('victor','pixel');
 const pixelAsset=await bakeHumanCharacter(pixelCfg,{
  createCanvas:mockCanvas,
  yieldTick:async()=>{},
  onMetrics:m=>{pixelMetrics=m;}
 });
 assert.doesNotThrow(()=>validateAsset(pixelAsset));
 assert.equal(pixelAsset.states.idle.fps,12);
 assert.equal(pixelAsset.states.idle.frames,72);
 assert.equal(pixelAsset.states.thinking.frames,24);
 assert.equal(pixelAsset.states.happy.frames,20);
 assert.equal(pixelAsset.states.frustrated.frames,19);
 assert.equal(pixelAsset.states.frustrated.reducedFrame,18);
 assert.ok(pixelAsset.states.idle.url.startsWith('data:image/png;base64,'));
 assert.equal(pixelMetrics.fps,12);
 assert.equal(pixelMetrics.totalFrames,135);
});

test('D1: bakeHumanCharacter reports finite 0..100 monotonic progress ending at 100 for all styles',async()=>{
 const mockCanvas=(w,h)=>({
  width:w,height:h,
  getContext(){return {imageSmoothingEnabled:true,imageSmoothingQuality:'high',createImageData(cw,ch){return {data:new Uint8ClampedArray(cw*ch*4)}},putImageData(){},drawImage(){},fillRect(){}};},
  toDataURL(mime){return `data:${mime};base64,AAAA`;}
 });
 const validModes=new Set(['idle','thinking','happy','frustrated']);
 for(const [personId,styleId] of [['eli','anime'],['maya','comics'],['victor','pixel']]){
  const events=[];
  const cfg=defaultHumanConfig(personId,styleId);
  await bakeHumanCharacter(cfg,{
   createCanvas:mockCanvas,
   decodeSvg:async()=>({naturalWidth:64,naturalHeight:64}),
   yieldTick:async()=>{},
   onProgress:(percent,mode)=>{events.push({percent,mode});}
  });
  assert.ok(events.length>=4,`${styleId}: expected multiple progress updates, got ${events.length}`);
  let prev=-1;
  for(const ev of events){
   assert.equal(typeof ev.percent,'number',`${styleId}: percent must be a number`);
   assert.ok(Number.isFinite(ev.percent),`${styleId}: percent must be finite, got ${ev.percent}`);
   assert.ok(ev.percent>=0&&ev.percent<=100,`${styleId}: percent out of range: ${ev.percent}`);
   assert.ok(ev.percent>=prev,`${styleId}: percent regressed from ${prev} to ${ev.percent}`);
   assert.ok(validModes.has(ev.mode),`${styleId}: unexpected mode ${ev.mode}`);
   prev=ev.percent;
  }
  assert.equal(events[0].percent,0,`${styleId}: expected progress to start at 0`);
  assert.equal(events[events.length-1].percent,100,`${styleId}: expected progress to end at 100`);
  assert.ok(events.some(e=>e.percent>0&&e.percent<100),`${styleId}: expected intermediate progress values`);
 }
});

test('D1: editor progress formatting never yields NaN and matches bakeHumanCharacter signature',()=>{
 for(const sample of [0,1,17,50.4,99.6,100,-10,150,NaN,Infinity,-Infinity,undefined,null]){
  const label=formatHumanBakeProgress(sample);
  assert.ok(!label.includes('NaN'),`unexpected NaN in label: ${label}`);
  assert.match(label,/^Rendering human animation \d+%$/);
 }
 assert.equal(formatHumanBakeProgress(0),'Rendering human animation 0%');
 assert.equal(formatHumanBakeProgress(42),'Rendering human animation 42%');
 assert.equal(formatHumanBakeProgress(100),'Rendering human animation 100%');
 const editorHtml=readFileSync(join(ROOT_DIR,'src','editor.html'),'utf8');
 assert.ok(editorHtml.includes('H.formatHumanBakeProgress(percent)'),'editor must format human bake progress via H.formatHumanBakeProgress(percent)');
 assert.ok(!editorHtml.includes('onProgress:({done,total})'),'editor must not destructure {done,total} from numeric onProgress callback');
});

test('D3: randomizeHumanConfig never changes style and editor help text matches',()=>{
 let seed=424242;
 const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(const s of STYLES){
  let current=defaultHumanConfig('eli',s.id);
  const people=new Set(),presets=new Set(),glasses=new Set();
  for(let i=0;i<40;i++){
   current=randomizeHumanConfig(current,rng);
   assert.equal(current.style,s.id,`randomize changed style from ${s.id} to ${current.style}`);
   people.add(current.person);
   presets.add(current.preset);
   glasses.add(current.glasses);
  }
  assert.ok(people.size>1,`${s.id}: expected person variation`);
  assert.ok(presets.size>1,`${s.id}: expected preset variation`);
  assert.ok(glasses.size>1,`${s.id}: expected accessory variation`);
 }
 const editorHtml=readFileSync(join(ROOT_DIR,'src','editor.html'),'utf8');
 const match=editorHtml.match(/id="workspaceHumans"[\s\S]*?<p class="random-help">([^<]+)<\/p>/);
 assert.ok(match,'missing humans .random-help text');
 const help=match[1];
 assert.ok(!/mix[^.]*style/i.test(help),`help text still claims to mix style: ${help}`);
 assert.ok(/keeps the selected style/i.test(help),`help text should state style is kept: ${help}`);
});

test('D5: frusK and frustrated anim stay settled at rest for t >= 1.5s and never loop in preview',()=>{
 // Active flop happens once inside (0, FRUS)
 const peak=anim('frustrated',0.5,0.5,false);
 assert.equal(frusK(0.5),1);
 assert.equal(peak.eyes,'squeeze');
 assert.equal(peak.slump,1);
 // After FRUS (1.5 s), frusK must be 0 and frustrated animation must stay settled (never periodic)
 const postSettleTimes=[1.5,1.51,1.62,1.75,2.0,2.25,2.5,3.0,3.5,4.7,6.2,10.0,30.5];
 for(const age of postSettleTimes){
  assert.equal(frusK(age),0,`frusK(${age}) must be 0 after one-shot ends`);
  const a=anim('frustrated',age,age,false);
  assert.equal(a.eyes,'normal',`frustrated eyes re-entered flop at age=${age}`);
  assert.equal(a.slump,0,`frustrated slump non-zero at age=${age}`);
  assert.equal(a.bi+0,0,`frustrated brow inner non-zero at age=${age}`);
  assert.equal(a.bo+0,0,`frustrated brow outer non-zero at age=${age}`);
  assert.equal(a.anger,0,`frustrated anger mark non-zero at age=${age}`);
  assert.equal(a.lookY,0,`frustrated lookY non-zero at age=${age}`);
  assert.equal(a.curve,null,`frustrated mouth curve altered at age=${age}`);
  const rm=anim('frustrated',age,age,true);
  assert.equal(rm.eyes,'normal',`reduced-motion frustrated re-entered squeeze at age=${age}`);
  assert.equal(rm.slump,0);
 }
 // Dense sweep from 1.5 s to 12.0 s at 60 Hz catches any periodic wrap
 for(let step=90;step<=720;step++){
  const age=step/60;
  assert.equal(frusK(age),0,`frusK(${age.toFixed(3)}) must remain 0`);
 }
 // Editor preview passes monotonic age (humanSimTime - humanModeStart) without modulo wrapping
 const editorHtml=readFileSync(join(ROOT_DIR,'src','editor.html'),'utf8');
 assert.ok(editorHtml.includes('age=Math.max(0,humanSimTime-humanModeStart)'),'editor preview must compute monotonic mode age');
});
