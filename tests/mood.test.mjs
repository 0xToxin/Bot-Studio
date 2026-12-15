import {test} from 'node:test';import assert from 'node:assert/strict';
import {ownerKey} from '../src/core.mjs';
import {createMoodTracker,isFailureEvent,resolveSpriteFrame,HAPPY_MS,FRUSTRATED_MS,REDUCED_ONESHOT_MS} from '../src/mood.mjs';
function setup(){
 let now=1000;
 const sprites=new Set();
 const profileKey=o=>ownerKey({connectionId:o.connectionId||'local',profile:o.profile});
 const owner={connectionId:'local',profile:'default'};
 const key=profileKey(owner);
 sprites.add(key);
 const tracker=createMoodTracker({profileKey,hasSprite:k=>sprites.has(k),now:()=>now});
 const advance=ms=>{now+=ms;return now};
 return {tracker,owner,key,sprites,now:()=>now,advance};
}
function makeLoaded(includeFrustrated=true,withReducedFrame=true){
 const loaded={
  idle:{frames:180,columns:12,cell:64,fps:60,loop:true},
  thinking:{frames:120,columns:12,cell:64,fps:60,loop:true},
  happy:{frames:96,columns:12,cell:64,fps:60,loop:false}
 };
 if(includeFrustrated)loaded.frustrated=withReducedFrame?{frames:91,columns:12,cell:64,fps:60,loop:false,reducedFrame:90}:{frames:90,columns:12,cell:64,fps:60,loop:false};
 return loaded;
}
test('normal success transitions thinking -> happy (1.6 s) -> idle',()=>{
 const {tracker,owner,key,advance}=setup();
 tracker.startEvent({session_id:'s1',profile:'default',connectionId:'local'});
 assert.equal(tracker.refresh(key).mode,'thinking');
 advance(500);
 tracker.terminal({type:'message.complete',session_id:'s1',profile:'default',connectionId:'local',payload:{}});
 assert.equal(tracker.refresh(key).mode,'happy');
 advance(HAPPY_MS-10);
 assert.equal(tracker.refresh(key).mode,'happy');
 advance(20);
 assert.equal(tracker.refresh(key).mode,'idle');
});
test('failure/error/cancel transitions thinking -> frustrated (1.5 s) -> idle and never happy',()=>{
 const failureEvents=[
  {type:'error',payload:{}},
  {type:'message.complete',payload:{error:'boom'}},
  {type:'message.complete',payload:{error_surface:'provider'}},
  {type:'message.complete',payload:{failure_reason:'timeout'}},
  {type:'message.complete',payload:{cancelled:true}},
  {type:'message.complete',payload:{canceled:true}},
  {type:'message.complete',payload:{interrupted:true}},
  {type:'message.complete',payload:{aborted:true}},
  {type:'message.complete',payload:{status:'cancelled'}},
  {type:'message.complete',payload:{stop_reason:'user_abort'}},
  {type:'message.cancelled',payload:{}}
 ];
 for(const [i,ev]of failureEvents.entries()){
  const {tracker,key,advance}=setup();
  const sid='s'+i;
  assert.equal(isFailureEvent(ev),true);
  tracker.startEvent({session_id:sid,profile:'default',connectionId:'local'});
  advance(400);
  tracker.terminal({...ev,session_id:sid,profile:'default',connectionId:'local'});
  assert.equal(tracker.refresh(key).mode,'frustrated');
  assert.equal(tracker.mood(key).happyUntil,0);
  advance(FRUSTRATED_MS-10);
  assert.equal(tracker.refresh(key).mode,'frustrated');
  advance(20);
  assert.equal(tracker.refresh(key).mode,'idle');
 }
});
test('early cancel via awaitingResponse before first delta plays full 1.5 s frustrated',()=>{
 const {tracker,owner,key,advance}=setup();
 tracker.syncBusy({focusedOwner:owner,focusedSessionId:'s-early',busy:false,awaitingResponse:true,busyBySession:{'s-early':false}});
 assert.equal(tracker.refresh(key).mode,'thinking');
 advance(350);
 tracker.syncBusy({focusedOwner:owner,focusedSessionId:'s-early',busy:false,awaitingResponse:false,busyBySession:{'s-early':false}});
 tracker.terminal({type:'message.complete',session_id:'s-early',payload:{cancelled:true}});
 assert.equal(tracker.refresh(key).mode,'frustrated');
 advance(FRUSTRATED_MS-50);
 assert.equal(tracker.refresh(key).mode,'frustrated');
 advance(60);
 assert.equal(tracker.refresh(key).mode,'idle');
});
test('cancel from pure idle with no prior thinking does nothing',()=>{
 const {tracker,key}=setup();
 tracker.terminal({type:'error',session_id:'s-idle',profile:'default',connectionId:'local',payload:{cancelled:true}});
 assert.equal(tracker.refresh(key).mode,'idle');
 assert.equal(tracker.mood(key).frustratedUntil,0);
});
test('replayed or duplicate terminal events do not trigger or re-trigger frustrated',()=>{
 const {tracker,key,advance}=setup();
 tracker.startEvent({session_id:'s-dup',profile:'default',connectionId:'local'});
 tracker.terminal({type:'error',replayed:true,session_id:'s-dup',profile:'default',connectionId:'local',payload:{}});
 assert.equal(tracker.refresh(key).mode,'thinking');
 tracker.terminal({type:'error',session_id:'s-dup',profile:'default',connectionId:'local',payload:{}});
 assert.equal(tracker.refresh(key).mode,'frustrated');
 advance(FRUSTRATED_MS+100);
 assert.equal(tracker.refresh(key).mode,'idle');
 tracker.terminal({type:'error',session_id:'s-dup',profile:'default',connectionId:'local',payload:{}});
 assert.equal(tracker.refresh(key).mode,'idle');
});
test('new turn starting during frustrated interrupts straight into thinking',()=>{
 const {tracker,owner,key,advance}=setup();
 tracker.syncBusy({focusedOwner:owner,focusedSessionId:'s1',busy:true,awaitingResponse:false,busyBySession:{s1:true}});
 tracker.terminal({type:'error',session_id:'s1',profile:'default',connectionId:'local',payload:{}});
 tracker.syncBusy({focusedOwner:owner,focusedSessionId:'s1',busy:false,awaitingResponse:false,busyBySession:{s1:false}});
 assert.equal(tracker.refresh(key).mode,'frustrated');
 advance(400);
 tracker.syncBusy({focusedOwner:owner,focusedSessionId:'s1',busy:false,awaitingResponse:true,busyBySession:{s1:false}});
 assert.equal(tracker.refresh(key).mode,'thinking');
 assert.equal(tracker.mood(key).frustratedUntil,0);
});
test('legacy 3-state sprite falls back cleanly to idle on frustrated without throwing',()=>{
 const {tracker,key,now}=setup();
 const loaded3=makeLoaded(false);
 tracker.startEvent({session_id:'s-leg',profile:'default',connectionId:'local'});
 tracker.terminal({type:'error',session_id:'s-leg',profile:'default',connectionId:'local',payload:{}});
 const m=tracker.refresh(key);
 assert.equal(m.mode,'frustrated');
 const r=resolveSpriteFrame(loaded3,m,now()+400,false);
 assert.equal(r.mode,'idle');
 assert.equal(r.atlas,loaded3.idle);
 assert.ok(Number.isInteger(r.frame)&&r.frame>=0&&r.frame<loaded3.idle.frames);
});
test('reduced-motion uses dedicated reducedFrame for frustrated and legacy fallback when absent',()=>{
 const loaded4=makeLoaded(true,true);
 const idleRes=resolveSpriteFrame(loaded4,{mode:'idle',since:1000},1800,true);
 assert.equal(idleRes.mode,'idle');
 assert.equal(idleRes.frame,0);
 const thinkRes=resolveSpriteFrame(loaded4,{mode:'thinking',since:1000},1800,true);
 assert.equal(thinkRes.mode,'thinking');
 assert.equal(thinkRes.frame,0);
 const frusPeak=resolveSpriteFrame(loaded4,{mode:'frustrated',since:1000},1500,true);
 assert.equal(frusPeak.mode,'frustrated');
 assert.equal(frusPeak.frame,90);
 const frusDone=resolveSpriteFrame(loaded4,{mode:'frustrated',since:1000},1000+REDUCED_ONESHOT_MS,true);
 assert.equal(frusDone.mode,'idle');
 assert.equal(frusDone.frame,0);
 const legacy4=makeLoaded(true,false);
 const legacyPeak=resolveSpriteFrame(legacy4,{mode:'frustrated',since:1000},1500,true);
 assert.equal(legacyPeak.mode,'frustrated');
 assert.equal(legacyPeak.frame,Math.floor(90*0.3));
 const happyPeak=resolveSpriteFrame(loaded4,{mode:'happy',since:1000},1400,true);
 assert.equal(happyPeak.mode,'happy');
 assert.equal(happyPeak.frame,Math.floor(96*0.3));
 const happyDone=resolveSpriteFrame(loaded4,{mode:'happy',since:1000},1000+REDUCED_ONESHOT_MS,true);
 assert.equal(happyDone.mode,'idle');
 assert.equal(happyDone.frame,0);
});
test('D3: new turn on same session via delta-only without busy atom interrupts frustrated',()=>{
 const {tracker,key,advance}=setup();
 tracker.startEvent({session_id:'s1',profile:'default',connectionId:'local'});
 assert.equal(tracker.refresh(key).mode,'thinking');
 advance(300);
 tracker.terminal({type:'error',session_id:'s1',profile:'default',connectionId:'local',payload:{}});
 assert.equal(tracker.refresh(key).mode,'frustrated');
 // Duplicate terminal does not extend or re-trigger.
 advance(200);
 tracker.terminal({type:'error',session_id:'s1',profile:'default',connectionId:'local',payload:{}});
 assert.equal(tracker.refresh(key).mode,'frustrated');
 // Replayed delta does not interrupt frustrated.
 tracker.startEvent({replayed:true,session_id:'s1',profile:'default',connectionId:'local'});
 assert.equal(tracker.refresh(key).mode,'frustrated');
 // Live delta-only new turn on the SAME session interrupts straight into thinking.
 advance(200);
 tracker.startEvent({session_id:'s1',profile:'default',connectionId:'local'});
 assert.equal(tracker.refresh(key).mode,'thinking');
 assert.equal(tracker.mood(key).frustratedUntil,0);
 // Second turn completes cleanly to happy.
 advance(300);
 tracker.terminal({type:'message.complete',session_id:'s1',profile:'default',connectionId:'local',payload:{}});
 assert.equal(tracker.refresh(key).mode,'happy');
});
test('D3: same turn_id late delta is ignored while new turn_id interrupts frustrated',()=>{
 const {tracker,key,advance}=setup();
 tracker.startEvent({session_id:'s1',turn_id:'t1',profile:'default',connectionId:'local'});
 tracker.terminal({type:'error',session_id:'s1',turn_id:'t1',profile:'default',connectionId:'local',payload:{}});
 assert.equal(tracker.refresh(key).mode,'frustrated');
 advance(100);
 tracker.startEvent({session_id:'s1',turn_id:'t1',profile:'default',connectionId:'local'});
 assert.equal(tracker.refresh(key).mode,'frustrated');
 tracker.startEvent({session_id:'s1',turn_id:'t2',profile:'default',connectionId:'local'});
 assert.equal(tracker.refresh(key).mode,'thinking');
});
test('minor: negated status strings like no_error_detected are not treated as failure',()=>{
 const nonFailures=[
  {type:'message.complete',payload:{status:'no_error_detected'}},
  {type:'message.complete',payload:{status:'no_errors'}},
  {type:'message.complete',payload:{status:'error_free'}},
  {type:'message.complete',payload:{status:'not_cancelled'}},
  {type:'message.complete',payload:{status:'completed_without_error'}},
  {type:'message.complete',payload:{status:'zero_errors'}},
  {type:'message.complete',payload:{stop_reason:'end_turn'}},
  {type:'message.complete',payload:{stop_reason:'no_abort'}}
 ];
 for(const ev of nonFailures)assert.equal(isFailureEvent(ev),false,JSON.stringify(ev));
 const failures=[
  {type:'message.complete',payload:{status:'error'}},
  {type:'message.complete',payload:{status:'provider_error'}},
  {type:'message.complete',payload:{status:'failed'}},
  {type:'message.complete',payload:{status:'tool_failed'}},
  {type:'message.complete',payload:{status:'cancelled'}},
  {type:'message.complete',payload:{stop_reason:'user_abort'}},
  {type:'message.complete',payload:{stop_reason:'interrupted'}}
 ];
 for(const ev of failures)assert.equal(isFailureEvent(ev),true,JSON.stringify(ev));
});
test('minor (kills M5): frustrated lasts literally 1500 ms and exits to idle by 1510 ms',()=>{
 assert.equal(FRUSTRATED_MS,1500);
 const {tracker,key,advance}=setup();
 tracker.startEvent({session_id:'s-m5',profile:'default',connectionId:'local'});
 tracker.terminal({type:'error',session_id:'s-m5',profile:'default',connectionId:'local',payload:{}});
 assert.equal(tracker.refresh(key).mode,'frustrated');
 advance(1490);
 assert.equal(tracker.refresh(key).mode,'frustrated');
 advance(20);
 assert.equal(tracker.refresh(key).mode,'idle');
});
test('minor (kills M8): one-shot sprites clamp at final motion frame and never loop',()=>{
 const loaded4=makeLoaded(true,true);
 const legacy4=makeLoaded(true,false);
 // Normal playback on 91-frame frustrated (with trailing reducedFrame 90) clamps at frame 89, never wraps to 0 or hits 90.
 for(const elapsedMs of [1500,2500,5000,12000]){
  const rNew=resolveSpriteFrame(loaded4,{mode:'frustrated',since:1000},1000+elapsedMs,false);
  assert.equal(rNew.frame,89,`expected clamp at 89 at +${elapsedMs}ms`);
  const rOld=resolveSpriteFrame(legacy4,{mode:'frustrated',since:1000},1000+elapsedMs,false);
  assert.equal(rOld.frame,89,`expected legacy clamp at 89 at +${elapsedMs}ms`);
 }
 for(const elapsedMs of [1600,2500,5000,12000]){
  const rHappy=resolveSpriteFrame(loaded4,{mode:'happy',since:1000},1000+elapsedMs,false);
  assert.equal(rHappy.frame,95,`expected happy clamp at 95 at +${elapsedMs}ms`);
 }
 // Looping sprite wraps cleanly.
 const rLoop=resolveSpriteFrame(loaded4,{mode:'idle',since:1000},1000+4000,false);
 assert.equal(rLoop.frame,60);
});
