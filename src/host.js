// Bot Studio host adapter. The 3D editor is sandboxed; only this adapter owns SDK access.
function installStudio(ctx){
 const views=new Map(),sprites=new Map(),nodes=new Map(),waiters=new Map(),moods=new Map(),sessions=new Map(),seenBusy=new Map();let disposed=false,roster=[],core,ready,observer,style,loop;
 const profileKey=o=>ownerKey({connectionId:o.connectionId||'local',profile:o.profile});
 const files={async read(path){const r=await ctx.files.readText('data',path);if(r.ok)return r.text;if(r.error==='not-found')return null;throw Error(r.message||'Could not read Bot Studio storage.')},async write(path,text){const r=await ctx.files.writeText('data',path,text);if(!r.ok)throw Error(r.message||'Could not write Bot Studio storage.')}};
 async function readRoster(){const result=await host.agents();if(!Array.isArray(result?.agents))throw Error('The agent roster is unavailable in this Desktop build.');roster=result.agents.filter(a=>a.profile&&a.connectionId).map(a=>({connectionId:a.connectionId,profile:a.profile,targetProfile:a.targetProfile||a.profile,mode:a.connectionKind==='local'?'local':'remote',label:a.title||a.label||a.handle||a.profile,connectionLabel:a.connectionLabel||a.connectionId}));return roster;}
 async function snapshot(owner){
  const route={connectionId:owner.connectionId,profile:owner.profile,targetProfile:owner.targetProfile,mode:owner.mode};
  const list=await host.requestProfile(route,'profiles.list',{}),row=list.profiles?.find(p=>p.name===owner.targetProfile);if(!row)throw Error('Could not read the selected agent appearance. Nothing was applied.');
  const meta=row.ui_meta?.['hermes-bots'];let image=typeof meta?.image==='string'&&/^data:image\/(png|webp|gif|jpe?g);base64,/i.test(meta.image)?meta.image:null;
  if(row.has_avatar){const result=await host.requestProfile(route,'profiles.get_asset',{name:owner.targetProfile,asset:'avatar'});if(!result.found||!/^data:image\/(png|webp|gif|jpe?g);base64,/i.test(result.data||''))throw Error('Could not back up this agent avatar. Nothing was applied.');image=result.data;}
  return {image};
 }
 function send(view,type,payload,requestId){if(!disposed&&view.frame.contentWindow)view.frame.contentWindow.postMessage({scope:'bot-studio',channel:view.channel,type,payload,requestId},'*')}
 function statusPayload(){const s=core.view();return {...s,assignments:s.assignments.map(({original,...a})=>a),agents:roster}}
 function broadcast(){for(const v of views.values())send(v,'state',statusPayload())}
 async function decode(url){const image=new Image();image.src=url;await image.decode();return image}
 function safePhoto(src){return typeof src==='string'&&/^data:image\/(png|webp|gif|jpe?g);base64,/i.test(src)&&!src.includes('#bot-studio-')}
 function bindTargets(records=[]){
  for(const record of records){if(record.type==='attributes'&&record.attributeName==='src'){const src=record.target.getAttribute('src');const pending=waiters.get(src);if(pending&&safePhoto(record.oldValue))pending.originalImage=record.oldValue;}}
  for(const sprite of sprites.values()){
   for(const image of document.querySelectorAll('img.portal-agent-orb-photo')){
    if(image.getAttribute('src')!==sprite.marker)continue;const slot=image.closest('.portal-agent-avatar');if(!slot||nodes.has(slot))continue;
    const canvas=document.createElement('canvas');canvas.width=canvas.height=128;canvas.setAttribute('aria-hidden','true');canvas.className='bot-studio-live-avatar';slot.classList.add('bot-studio-owned-avatar');slot.append(canvas);
    const group=slot.closest('[data-slot="agent-group"]'),node={slot,canvas,key:sprite.key,visible:true,identity:group?.getAttribute('aria-label')||null,group};nodes.set(slot,node);intersection.observe(slot);loop?.wake();
   }
  }
  for(const [slot,node]of nodes){if(!slot.isConnected||!sprites.has(node.key)||(node.group&&node.identity!==node.group.getAttribute('aria-label'))){intersection.unobserve(slot);node.canvas.remove();slot.classList.remove('bot-studio-owned-avatar');nodes.delete(slot)}}
 }
 const intersection=new IntersectionObserver(entries=>{for(const e of entries){const n=nodes.get(e.target);if(n)n.visible=e.isIntersecting;}loop?.wake()});
 function clearNodes(key){for(const [slot,node]of nodes){if(node.key!==key)continue;intersection.unobserve(slot);node.canvas.remove();slot.classList.remove('bot-studio-owned-avatar');nodes.delete(slot)}}
 async function activate(owner,asset){
  const key=profileKey(owner),loaded={};for(const mode of ['idle','thinking','happy']){const a=asset.states[mode],image=await decode(a.url);if(image.naturalWidth!==a.columns*a.cell||image.naturalHeight!==Math.ceil(a.frames/a.columns)*a.cell)throw Error('Invalid '+mode+' sprite dimensions.');loaded[mode]={...a,image};}
  const marker=asset.poster+'#bot-studio-'+encodeURIComponent(key)+'-'+asset.id;
  const pending={originalImage:null};waiters.set(marker,pending);clearNodes(key);sprites.set(key,{key,owner,asset,loaded,marker});
  setPortalAgentAvatar(owner.profile,{image:marker},owner.connectionId);bindTargets();loop?.wake();
  await new Promise(resolve=>ctx.setTimeout(resolve,200));waiters.delete(marker);return {originalImage:pending.originalImage};
 }
 async function restore(owner,original){const key=profileKey(owner);clearNodes(key);sprites.delete(key);moods.delete(key);setPortalAgentAvatar(owner.profile,{image:original?.image||null},owner.connectionId);}
 function mood(key){let m=moods.get(key);if(!m){m={mode:'idle',since:performance.now(),working:new Set(),worked:new Set(),settled:new Set(),happyUntil:0};moods.set(key,m)}return m}
 function refreshMood(key){const m=mood(key),now=performance.now(),next=m.working.size?'thinking':m.happyUntil>now?'happy':'idle';if(next!==m.mode){m.mode=next;m.since=now}return m}
 function syncBusy(){
  const owner=host.state.focusedSessionOwner.get(),id=host.state.focusedSessionId.get(),busy=host.state.busy.get();
  if(owner&&id){const key=profileKey(owner);sessions.set(id,key);if(sprites.has(key)){const m=mood(key),was=seenBusy.get(id);if(busy&&!was){m.settled.delete(id);m.working.add(id);m.worked.add(id);m.happyUntil=0;}else if(!busy){m.working.delete(id)}seenBusy.set(id,busy);refreshMood(key)}}
  const all=host.state.busyBySession.get();for(const [sid,key]of sessions){if(!sprites.has(key)||!Object.hasOwn(all,sid))continue;const m=mood(key),b=all[sid],was=seenBusy.get(sid);if(b&&!was){m.settled.delete(sid);m.working.add(sid);m.worked.add(sid);m.happyUntil=0;}else if(!b)m.working.delete(sid);seenBusy.set(sid,b);refreshMood(key)}loop?.wake();
 }
 function terminal(event){
  if(event.replayed||!event.session_id)return;const id=event.session_id;
  let key;if(event.profile){key=profileKey({connectionId:event.connectionId||'local',profile:event.profile});}else key=sessions.get(id);
  if(!key||!sprites.has(key))return;const m=mood(key);if(!m.worked.delete(id))return;m.working.delete(id);m.settled.add(id);const p=event.payload||{},failed=event.type==='error'||p.error||p.error_surface||p.failure_reason||p.cancelled||p.canceled||p.interrupted||/fail|error|cancel|abort|interrupt/i.test(p.status||'');if(!failed&&!m.working.size)m.happyUntil=performance.now()+1600;else m.happyUntil=0;refreshMood(key);loop?.wake();
 }
 function startEvent(event){if(event.replayed||!event.session_id||!event.profile)return;const key=profileKey({connectionId:event.connectionId||'local',profile:event.profile});if(!sprites.has(key))return;sessions.set(event.session_id,key);const m=mood(key);if(m.settled.has(event.session_id))return;m.working.add(event.session_id);m.worked.add(event.session_id);m.happyUntil=0;refreshMood(key);loop?.wake()}
 function draw(now){
  for(const view of views.values()){if(view.visible)send(view,'tick',null)}
  for(const node of nodes.values()){
   if(!node.visible||!node.slot.isConnected)continue;const sprite=sprites.get(node.key);if(!sprite)continue;const m=refreshMood(node.key),a=sprite.loaded[m.mode],elapsed=(now-m.since)/1000,raw=Math.floor(elapsed*a.fps),frame=a.loop?raw%a.frames:Math.min(a.frames-1,raw),x=frame%a.columns*a.cell,y=Math.floor(frame/a.columns)*a.cell;
   if(node.canvas.dataset.state!==m.mode)node.canvas.dataset.state=m.mode;
   const c=node.canvas.getContext('2d');c.clearRect(0,0,128,128);c.drawImage(a.image,x,y,a.cell,a.cell,0,0,128,128);
  }
 }
 function pageVisible(){return [...views.values()].some(v=>v.visible)}
 async function diagnostic(extra={}){try{await files.write('status.json',JSON.stringify({plugin:'bot-studio',version:1,ready:true,library:core.view().library.length,assignments:core.view().assignments.length,agentCount:roster.length,updatedAt:new Date().toISOString(),...extra},null,2))}catch(e){console.warn('[bot-studio]',e.message)}}
 core=createStudio({...files,listAgents:readRoster,snapshot,activate,restore,uuid:()=>crypto.randomUUID()});
 ready=(async()=>{await core.init();await readRoster();for(const a of core.view().assignments){try{await activate(a.owner,await core.readAsset(a.assetId))}catch(e){console.warn('[bot-studio] saved assignment unavailable',a.owner.profile,e.message)}}syncBusy();await diagnostic();return core.view()})();
 ready.catch(e=>host.notify({kind:'error',message:'Bot Studio: '+e.message}));
 async function respond(view,message){try{await ready;let result;switch(message.type){case 'hello':case 'refresh':await readRoster();result=statusPayload();break;case 'save':result=await core.save(message.payload);broadcast();await diagnostic();break;case 'apply':result=await core.apply(message.payload?.assetId,message.payload?.owner);syncBusy();broadcast();await diagnostic();break;case 'restore':result=await core.undo(message.payload?.owner);broadcast();await diagnostic();break;default:throw Error('Unknown Bot Studio request.')}send(view,'response',{ok:true,result},message.requestId)}catch(error){send(view,'response',{ok:false,error:error.message||String(error)},message.requestId)}}
 const messageHandler=event=>{for(const view of views.values()){const m=event.data;if(event.source!==view.frame.contentWindow||!m||m.scope!=='bot-studio'||m.channel!==view.channel||typeof m.requestId!=='string'||m.requestId.length>80)continue;if(!['hello','refresh','save','apply','restore'].includes(m.type))return;respond(view,m);return}};
 ctx.addEventListener(window,'message',messageHandler);
 observer=new MutationObserver(records=>bindTargets(records));observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['src','aria-label'],attributeOldValue:true});
 style=document.createElement('style');style.textContent='.bot-studio-owned-avatar{position:relative!important;background:transparent!important;border:0!important;overflow:visible!important;border-radius:0!important;animation:none!important}.bot-studio-owned-avatar>img,.bot-studio-owned-avatar>.portal-agent-orb-art,.bot-studio-owned-avatar>.portal-agent-orb-tint{visibility:hidden!important}.bot-studio-owned-avatar::after{display:none!important}.bot-studio-live-avatar{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;pointer-events:none!important;border-radius:0!important;z-index:2}';document.head.append(style);
 loop=createBudgetedLoop(draw,{fps:120,pauseWhenUnfocused:false,idleWhen:()=>!pageVisible()&&![...nodes.values()].some(n=>n.visible&&n.slot.isConnected)});
 for(const atom of [host.state.busy,host.state.busyBySession,host.state.focusedSessionOwner])ctx.onDispose(atom.listen(syncBusy));
 ctx.onEvent('message.complete',terminal);ctx.onEvent('error',terminal);for(const event of ['message.delta','reasoning.delta','tool.start'])ctx.onEvent(event,startEvent);
 function Editor(){const ref=useRef(null);const channel=useMemo(()=>crypto.randomUUID(),[]);const html=useMemo(()=>EDITOR_HTML.replace('__BOT_STUDIO_CHANNEL__',channel),[channel]);useEffect(()=>{const frame=ref.current,view={frame,channel,visible:true};views.set(channel,view);const io=new IntersectionObserver(entries=>{view.visible=entries[0]?.isIntersecting!==false;loop.wake()});io.observe(frame);loop.wake();return()=>{io.disconnect();views.delete(channel)}},[channel]);return jsx('iframe',{ref,title:'Bot Studio',srcDoc:html,sandbox:'allow-scripts',style:{width:'100%',height:'100%',minHeight:'650px',border:0,display:'block',background:'var(--ui-editor-bg, transparent)'}})}
 ctx.register({id:'page',area:ROUTES_AREA,data:{path:'/bot-studio'},render:()=>jsx(Editor,{})});
 ctx.register({id:'nav',area:SIDEBAR_NAV_AREA,data:{path:'/bot-studio',label:'Bot Studio',codicon:'robot'}});
 ctx.register({id:'open',area:PALETTE_AREA,data:{id:'bot-studio.open',label:'Open Bot Studio',keywords:['bot','avatar','character','studio'],run:()=>host.navigate('/bot-studio')}});
 ctx.onDispose(()=>{disposed=true;observer.disconnect();intersection.disconnect();loop.dispose();style.remove();for(const assignment of core.view().assignments){clearNodes(assignment.key);setPortalAgentAvatar(assignment.owner.profile,{image:assignment.original?.image||null},assignment.owner.connectionId)}views.clear();sprites.clear();});
 return {core,ready};
}
export default {id:'bot-studio',name:'Bot Studio',description:'Build, save and manually assign expressive characters. No avatar changes until Apply.',register(ctx){installStudio(ctx)}};
