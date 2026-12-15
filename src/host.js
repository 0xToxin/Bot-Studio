// Bot Studio host adapter. The 3D editor is sandboxed; only this adapter owns SDK access.
// Single tunable top inset: keeps the sandboxed editor below Hermes Desktop's title-bar drag band (--portal-chat-bar-height is 3rem / 48px in portal shell).
const TITLEBAR_INSET='var(--portal-chat-bar-height, 48px)';
function installStudio(ctx){
 const views=new Map(),sprites=new Map(),nodes=new Map(),waiters=new Map();let disposed=false,roster=[],core,ready,observer,style,loop;
 const profileKey=o=>ownerKey({connectionId:o.connectionId||'local',profile:o.profile});
 const tracker=createMoodTracker({profileKey,hasSprite:key=>sprites.has(key)});
 const reducedMotionQuery=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null;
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
 async function decode(url){return new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(Error('Could not decode sprite image.'));image.src=url;})}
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
  const key=profileKey(owner),loaded={},modes=['idle','thinking','happy'];if(asset.states?.frustrated)modes.push('frustrated');
  for(const mode of modes){const a=asset.states[mode],image=await decode(a.url);if(image.naturalWidth!==a.columns*a.cell||image.naturalHeight!==Math.ceil(a.frames/a.columns)*a.cell)throw Error('Invalid '+mode+' sprite dimensions.');loaded[mode]={...a,image};}
  const marker=asset.poster+'#bot-studio-'+encodeURIComponent(key)+'-'+asset.id;
  const pending={originalImage:null};waiters.set(marker,pending);clearNodes(key);sprites.set(key,{key,owner,asset,loaded,marker});
  setPortalAgentAvatar(owner.profile,{image:marker},owner.connectionId);bindTargets();loop?.wake();
  await new Promise(resolve=>ctx.setTimeout(resolve,200));waiters.delete(marker);return {originalImage:pending.originalImage};
 }
 async function restore(owner,original){const key=profileKey(owner);clearNodes(key);sprites.delete(key);tracker.clear(key);setPortalAgentAvatar(owner.profile,{image:original?.image||null},owner.connectionId);}
 function syncBusy(){
  tracker.syncBusy({focusedOwner:host.state.focusedSessionOwner?.get?.(),focusedSessionId:host.state.focusedSessionId?.get?.(),busy:host.state.busy?.get?.(),awaitingResponse:host.state.awaitingResponse?.get?.(),busyBySession:host.state.busyBySession?.get?.()});
  loop?.wake();
 }
 function terminal(event){tracker.terminal(event);loop?.wake()}
 function startEvent(event){tracker.startEvent(event);loop?.wake()}
 function draw(now){
  for(const view of views.values()){if(view.visible)send(view,'tick',null)}
  const reduced=Boolean(reducedMotionQuery?.matches);
  for(const node of nodes.values()){
   if(!node.visible||!node.slot.isConnected)continue;const sprite=sprites.get(node.key);if(!sprite)continue;const m=tracker.refresh(node.key,now),resolved=resolveSpriteFrame(sprite.loaded,m,now,reduced);if(!resolved)continue;
   const a=resolved.atlas,frame=resolved.frame,x=frame%a.columns*a.cell,y=Math.floor(frame/a.columns)*a.cell;
   const isPixel=sprite.asset.config?.style==='pixel';
   if(node.canvas.dataset.state!==resolved.mode)node.canvas.dataset.state=resolved.mode;
   node.canvas.style.imageRendering=isPixel?'pixelated':'';
   const c=node.canvas.getContext('2d');c.clearRect(0,0,128,128);c.imageSmoothingEnabled=!isPixel;c.drawImage(a.image,x,y,a.cell,a.cell,0,0,128,128);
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
 for(const atom of [host.state.busy,host.state.awaitingResponse,host.state.busyBySession,host.state.focusedSessionOwner,host.state.focusedSessionId].filter(Boolean))ctx.onDispose(atom.listen(syncBusy));
 if(reducedMotionQuery?.addEventListener){const onMotion=()=>loop?.wake();reducedMotionQuery.addEventListener('change',onMotion);ctx.onDispose(()=>reducedMotionQuery.removeEventListener('change',onMotion));}
 for(const event of ['message.complete','error','message.cancelled','message.canceled','message.aborted'])ctx.onEvent(event,terminal);for(const event of ['message.delta','reasoning.delta','tool.start'])ctx.onEvent(event,startEvent);
 function Editor(){const ref=useRef(null);const channel=useMemo(()=>crypto.randomUUID(),[]);const html=useMemo(()=>EDITOR_HTML.replace('__BOT_STUDIO_CHANNEL__',channel),[channel]);useEffect(()=>{const frame=ref.current,view={frame,channel,visible:true};views.set(channel,view);const io=new IntersectionObserver(entries=>{view.visible=entries[0]?.isIntersecting!==false;loop.wake()});io.observe(frame);loop.wake();return()=>{io.disconnect();views.delete(channel)}},[channel]);return jsx('div',{className:'bot-studio-shell','data-titlebar-inset':TITLEBAR_INSET,style:{width:'100%',height:'100%',minHeight:'650px',boxSizing:'border-box',display:'flex',flexDirection:'column',paddingTop:TITLEBAR_INSET,background:'var(--ui-editor-bg, #101113)'},children:jsx('iframe',{ref,title:'Bot Studio',srcDoc:html,sandbox:'allow-scripts',style:{flex:'1 1 auto',width:'100%',height:'100%',minHeight:0,border:0,display:'block',background:'var(--ui-editor-bg, transparent)'}})})}
 ctx.register({id:'page',area:ROUTES_AREA,data:{path:'/bot-studio'},render:()=>jsx(Editor,{})});
 ctx.register({id:'nav',area:SIDEBAR_NAV_AREA,data:{path:'/bot-studio',label:'Bot Studio',codicon:'robot'}});
 ctx.register({id:'open',area:PALETTE_AREA,data:{id:'bot-studio.open',label:'Open Bot Studio',keywords:['bot','avatar','character','studio'],run:()=>host.navigate('/bot-studio')}});
 ctx.onDispose(()=>{disposed=true;observer.disconnect();intersection.disconnect();loop.dispose();style.remove();for(const assignment of core.view().assignments){clearNodes(assignment.key);setPortalAgentAvatar(assignment.owner.profile,{image:assignment.original?.image||null},assignment.owner.connectionId)}views.clear();sprites.clear();});
 return {core,ready};
}
export default {id:'bot-studio',name:'Bot Studio',description:'Build, save and manually assign expressive characters. No avatar changes until Apply.',register(ctx){installStudio(ctx)}};
