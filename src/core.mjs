export const SHAPES=['pillow','cloud','bean','star','drop','ghost','hex','donut'];
export const MATERIALS=['gel','wood','silicone','satin'];
export const HUMAN_PEOPLE=['eli','maya','victor'];
export const HUMAN_STYLES=['anime','comics','pixel'];
export const HUMAN_PRESETS=['hacker','professor','executive','artist','detective','scientist'];
export const HUMAN_OUTFITS=['hoodie','jacket','blazer','cardigan','labcoat','trench','turtleneck'];
export const HUMAN_EXPRESSIONS=['neutral','warm','focused','smirk','skeptical','curious'];
export const HUMAN_GLASSES=['none','rect','round'];
export const HUMAN_FRAMES=['black','tortoise','gold'];
export const HUMAN_FACIAL=['none','stubble','mustache','goatee','beard'];
export const HUMAN_EARRINGS=['none','studs','hoops'];
export const HUMAN_HEADPHONES=['off','on'];
export const ALLOWED_FPS=[12,60];
export const ROBOT_CONFIG_KEYS=['family','name','shape','material','color','eyes','eyeColor','antenna'];
export const HUMAN_CONFIG_KEYS=['family','name','person','style','preset','edited','outfit','outfitColor','expression','glasses','frame','facial','earrings','headphones','accent'];
const ROBOT_KEY_SET=new Set(ROBOT_CONFIG_KEYS);
const HUMAN_KEY_SET=new Set(HUMAN_CONFIG_KEYS);
const HEX_COLOR_RE=/^#[0-9a-f]{6}$/i;
export function ownerKey(owner){if(!owner||typeof owner.connectionId!=='string'||!owner.connectionId||typeof owner.profile!=='string'||!owner.profile)throw new Error('An exact connection and profile are required.');return JSON.stringify([owner.connectionId,owner.profile])}
function validateConfig(c){
 if(!c||typeof c!=='object'||Array.isArray(c))throw new Error('Invalid character configuration.');
 if(Object.hasOwn(c,'__proto__')||Object.hasOwn(c,'constructor')||Object.hasOwn(c,'prototype'))throw new Error('Invalid character configuration.');
 const keys=Object.keys(c);
 if(c.family==='human'){
  if(!keys.every(k=>HUMAN_KEY_SET.has(k)))throw new Error('Invalid character configuration.');
  if(!HUMAN_PEOPLE.includes(c.person)||!HUMAN_STYLES.includes(c.style)||!HUMAN_PRESETS.includes(c.preset)||(c.edited!==undefined&&typeof c.edited!=='boolean')||!HUMAN_OUTFITS.includes(c.outfit)||!HEX_COLOR_RE.test(c.outfitColor)||!HUMAN_EXPRESSIONS.includes(c.expression)||!HUMAN_GLASSES.includes(c.glasses)||!HUMAN_FRAMES.includes(c.frame)||!HUMAN_FACIAL.includes(c.facial)||!HUMAN_EARRINGS.includes(c.earrings)||!HUMAN_HEADPHONES.includes(c.headphones)||!HEX_COLOR_RE.test(c.accent))throw new Error('Invalid character configuration.');
  return 'human';
 }
 if(c.family!==undefined&&c.family!=='robot')throw new Error('Invalid character configuration.');
 if(!keys.every(k=>ROBOT_KEY_SET.has(k)))throw new Error('Invalid character configuration.');
 if(!SHAPES.includes(c.shape)||!MATERIALS.includes(c.material)||!['pill','round','pixel'].includes(c.eyes)||!['auto','dark','cream'].includes(c.eyeColor)||!['none','bob','sprout','loop','spring'].includes(c.antenna)||!HEX_COLOR_RE.test(c.color))throw new Error('Invalid character configuration.');
 return 'robot';
}
export function validateAsset(asset){
 const c=asset?.config;const family=validateConfig(c);
 if(typeof c.name!=='string'||!c.name.trim()||c.name.length>80)throw new Error('Choose a character name (1-80 characters).');
 if(typeof asset.poster!=='string'||!/^data:image\/(png|webp);base64,[a-z0-9+/=]+$/i.test(asset.poster)||asset.poster.length>200000)throw new Error('Invalid poster image.');
 if(!asset.states||typeof asset.states!=='object'||Array.isArray(asset.states))throw new Error('Invalid idle animation atlas.');
 const validFps=fps=>family==='human'?ALLOWED_FPS.includes(fps):fps===60;
 const checkState=(mode,s,expectLoop)=>{if(!s||typeof s.url!=='string'||!/^data:image\/(png|webp);base64,[a-z0-9+/=]+$/i.test(s.url)||s.url.length>1300000||!Number.isInteger(s.frames)||s.frames<2||s.frames>240||s.cell!==64||s.columns!==12||!validFps(s.fps)||s.loop!==expectLoop||(s.reducedFrame!==undefined&&(!Number.isInteger(s.reducedFrame)||s.reducedFrame<0||s.reducedFrame>=s.frames)))throw new Error('Invalid '+mode+' animation atlas.');};
 for(const mode of ['idle','thinking','happy'])checkState(mode,asset.states?.[mode],mode!=='happy');
 if(Object.hasOwn(asset.states,'frustrated')&&asset.states.frustrated!==undefined)checkState('frustrated',asset.states.frustrated,false);
 if(JSON.stringify(asset).length>4800000)throw new Error('Character is too large to store.');return structuredClone(asset);
}
export function createStudio(api){
 let state={version:1,library:[],assignments:[]},queue=Promise.resolve();
 const serial=fn=>{const task=queue.then(fn);queue=task.catch(()=>{});return task};
 async function writeVerified(path,text){await api.write(path,text);const actual=await api.read(path);if(actual!==text)throw new Error('Storage verification failed: '+path)}
 async function commit(next){await writeVerified('manifest.json',JSON.stringify(next));state=next}
 const assetPath=id=>{if(!/^[a-z0-9-]{1,80}$/.test(id))throw new Error('Invalid character id.');return id+'.json'};
 async function readAsset(id){const text=await api.read(assetPath(id));if(!text)throw new Error('Character data is missing.');const a=JSON.parse(text);validateAsset(a);if(a.id!==id)throw new Error('Character identity mismatch.');return a}
 return {
 async init(){const saved=await api.read('manifest.json');if(saved){const parsed=JSON.parse(saved);if(parsed.version!==1||!Array.isArray(parsed.library)||!Array.isArray(parsed.assignments))throw new Error('Unsupported library format.');state=parsed;}return this.view()},
 view(){return structuredClone(state)},readAsset,
 apply(id,requested){return serial(async()=>{const key=ownerKey(requested),agents=await api.listAgents(),owner=agents.find(o=>ownerKey(o)===key);if(!owner)throw new Error('The selected agent is no longer available. Refresh the roster.');if(!state.library.some(e=>e.id===id))throw new Error('Save the character before applying it.');const asset=await readAsset(id),before=structuredClone(state),previous=state.assignments.find(a=>a.key===key),original=previous?.original||await api.snapshot(owner);const assignment={key,owner:structuredClone(owner),assetId:id,original};await commit({...state,assignments:[...state.assignments.filter(a=>a.key!==key),assignment]});try{const result=await api.activate(owner,asset);if(!previous&&result?.originalImage){assignment.original={...original,image:result.originalImage};await commit({...state,assignments:state.assignments.map(a=>a.key===key?assignment:a)})}return structuredClone(assignment)}catch(error){if(previous)await api.activate(owner,await readAsset(previous.assetId));else await api.restore(owner,original);await commit(before);throw error}})},
 undo(owner){return serial(async()=>{const key=ownerKey(owner),assignment=state.assignments.find(a=>a.key===key);if(!assignment)throw new Error('This agent has no Bot Studio assignment.');const before=structuredClone(state);await commit({...state,assignments:state.assignments.filter(a=>a.key!==key)});try{await api.restore(assignment.owner,assignment.original);return true}catch(e){await commit(before);throw e}})},
 save(input){return serial(async()=>{if(state.library.length>=40)throw new Error('The library limit is 40 characters.');const asset=validateAsset(input),id=api.uuid();asset.id=id;const entry={id,name:asset.config.name,config:asset.config,poster:asset.poster,createdAt:new Date().toISOString()};await writeVerified(assetPath(id),JSON.stringify(asset));await commit({...state,library:[...state.library,entry]});return structuredClone(entry)})}
 }
}
