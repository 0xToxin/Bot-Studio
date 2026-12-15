export const HAPPY_MS=1600;
export const FRUSTRATED_MS=1500;
export const REDUCED_ONESHOT_MS=1200;
const NEGATED_FAIL_RE=/(?:^|[\s:._\/-])(?:no|not|non|without|zero)[\s._\/-]*(?:fail\w*|errors?|cancel\w*|abort\w*|interrupt\w*)|(?:errors?|fail\w*)[\s._\/-]*free(?=$|[\s:._\/-])/i;
const STATUS_FAIL_RE=/(?:^|[\s:._\/-])(?:fail(?:ed|ure)?|error(?:ed|s)?|cancel(?:led|ed)?|abort(?:ed)?|interrupt(?:ed)?)(?=$|[\s:._\/-])/i;
const STOP_FAIL_RE=/(?:^|[\s:._\/-])(?:cancel(?:led|ed)?|abort(?:ed)?|fail(?:ed|ure)?|error(?:ed|s)?|interrupt(?:ed)?)(?=$|[\s:._\/-])/i;
function matchesFailureText(value,re){
 if(typeof value!=='string'||!value)return false;
 if(NEGATED_FAIL_RE.test(value))return false;
 return re.test(value);
}
export function isFailureEvent(event){
 const p=event?.payload||{};
 const type=typeof event?.type==='string'?event.type:'';
 return Boolean(type==='error'||/(?:^|[._-])(?:cancel(?:led|ed)?|abort(?:ed)?)(?:$|[._-])/i.test(type)||p.error||p.error_surface||p.failure_reason||p.cancelled||p.canceled||p.interrupted||p.aborted||matchesFailureText(p.status,STATUS_FAIL_RE)||matchesFailureText(p.stop_reason,STOP_FAIL_RE));
}
export function resolveSpriteFrame(loaded,m,now,reducedMotion=false){
 let mode=m.mode,a=loaded?.[mode];
 if(!a){mode='idle';a=loaded?.idle;}
 if(!a)return null;
 const elapsed=Math.max(0,(now-m.since)/1000);
 const hasDedicatedReduced=Number.isInteger(a.reducedFrame)&&a.reducedFrame>=0&&a.reducedFrame<a.frames;
 if(reducedMotion){
  if(!a.loop){
   if(elapsed>=REDUCED_ONESHOT_MS/1000){const idle=loaded.idle||a;return {mode:'idle',atlas:idle,frame:0}}
   // Use baked eyes-only reducedFrame when present; legacy fallback holds floor(frames*0.3) for older assets without reducedFrame.
   const frame=hasDedicatedReduced?a.reducedFrame:Math.min(a.frames-1,Math.floor(a.frames*.3));
   return {mode,atlas:a,frame};
  }
  return {mode,atlas:a,frame:0};
 }
 // Exclude trailing dedicated reduced-motion frame from normal playback so one-shot ends cleanly on its last motion frame.
 const playFrames=hasDedicatedReduced&&a.reducedFrame===a.frames-1&&a.frames>1?a.frames-1:a.frames;
 const raw=Math.floor(elapsed*a.fps);
 const frame=a.loop?raw%playFrames:Math.min(playFrames-1,raw);
 return {mode,atlas:a,frame};
}
export function createMoodTracker({profileKey,hasSprite,now=()=>performance.now()}){
 const moods=new Map(),sessions=new Map(),seenBusy=new Map();
 function mood(key){let m=moods.get(key);if(!m){m={mode:'idle',since:now(),working:new Set(),worked:new Set(),settledTurns:new Map(),happyUntil:0,frustratedUntil:0};moods.set(key,m)}return m}
 function refresh(key,t=now()){const m=mood(key),next=m.working.size?'thinking':m.frustratedUntil>t?'frustrated':m.happyUntil>t?'happy':'idle';if(next!==m.mode){m.mode=next;m.since=t}return m}
 function turnIdOf(event){const v=event?.turn_id??event?.message_id??event?.payload?.turn_id??event?.payload?.message_id;return v==null||v===''?null:String(v)}
 function applyBusy(key,sid,active,t){
  const m=mood(key),was=seenBusy.get(sid);
  if(active&&!was){m.settledTurns.delete(sid);m.working.add(sid);m.worked.add(sid);m.happyUntil=0;m.frustratedUntil=0;}
  else if(!active){m.working.delete(sid)}
  seenBusy.set(sid,active);
  refresh(key,t);
 }
 function syncBusy({focusedOwner,focusedSessionId,busy,awaitingResponse,busyBySession}={},t=now()){
  const all=busyBySession&&typeof busyBySession==='object'?busyBySession:{};
  let handledFocused=false;
  if(focusedOwner&&focusedSessionId){
   const key=profileKey(focusedOwner);
   sessions.set(focusedSessionId,key);
   if(hasSprite(key)){
    const active=Boolean(busy||awaitingResponse||all[focusedSessionId]);
    applyBusy(key,focusedSessionId,active,t);
    handledFocused=true;
   }
  }
  for(const [sid,key]of sessions){
   if(handledFocused&&sid===focusedSessionId)continue;
   if(!hasSprite(key)||!Object.hasOwn(all,sid))continue;
   applyBusy(key,sid,Boolean(all[sid]),t);
  }
 }
 function startEvent(event,t=now()){
  if(event?.replayed||!event?.session_id||!event?.profile)return;
  const key=profileKey({connectionId:event.connectionId||'local',profile:event.profile});
  if(!hasSprite(key))return;
  const id=event.session_id;
  sessions.set(id,key);
  const m=mood(key),tid=turnIdOf(event);
  if(tid&&m.settledTurns.get(id)===tid)return;
  m.settledTurns.delete(id);
  m.working.add(id);m.worked.add(id);m.happyUntil=0;m.frustratedUntil=0;
  refresh(key,t);
 }
 function terminal(event,t=now()){
  if(event?.replayed||!event?.session_id)return;
  const id=event.session_id;
  let key;if(event.profile){key=profileKey({connectionId:event.connectionId||'local',profile:event.profile})}else key=sessions.get(id);
  if(!key||!hasSprite(key))return;
  const m=mood(key);
  if(!m.worked.delete(id))return;
  m.working.delete(id);
  const tid=turnIdOf(event);
  if(tid)m.settledTurns.set(id,tid);
  const failed=isFailureEvent(event);
  if(failed){m.happyUntil=0;if(!m.working.size)m.frustratedUntil=t+FRUSTRATED_MS;}
  else{m.frustratedUntil=0;if(!m.working.size)m.happyUntil=t+HAPPY_MS;}
  refresh(key,t);
 }
 function clear(key){moods.delete(key);for(const [sid,k]of sessions){if(k===key){sessions.delete(sid);seenBusy.delete(sid)}}}
 return {mood,refresh,syncBusy,startEvent,terminal,clear,sessions};
}