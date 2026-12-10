export const SHAPES=['pillow','cloud','bean','star','drop','ghost','hex','donut'];
export const MATERIALS=['gel','wood','silicone','satin'];
export function ownerKey(owner){if(!owner||typeof owner.connectionId!=='string'||!owner.connectionId||typeof owner.profile!=='string'||!owner.profile)throw new Error('An exact connection and profile are required.');return JSON.stringify([owner.connectionId,owner.profile])}
export function validateAsset(asset){
 const c=asset?.config;if(!c||!SHAPES.includes(c.shape)||!MATERIALS.includes(c.material)||!['pill','round','pixel'].includes(c.eyes)||!['auto','dark','cream'].includes(c.eyeColor)||!['none','bob','sprout','loop','spring'].includes(c.antenna)||!/^#[0-9a-f]{6}$/i.test(c.color))throw new Error('Invalid character configuration.');
 if(typeof c.name!=='string'||!c.name.trim()||c.name.length>80)throw new Error('Choose a character name (1–80 characters).');
 if(typeof asset.poster!=='string'||!/^data:image\/(png|webp);base64,[a-z0-9+/=]+$/i.test(asset.poster)||asset.poster.length>200000)throw new Error('Invalid poster image.');
 for(const mode of ['idle','thinking','happy']){const s=asset.states?.[mode];if(!s||typeof s.url!=='string'||!/^data:image\/(png|webp);base64,[a-z0-9+/=]+$/i.test(s.url)||s.url.length>1300000||!Number.isInteger(s.frames)||s.frames<2||s.frames>240||s.cell!==64||s.columns!==12||s.fps!==60||s.loop!==(mode!=='happy'))throw new Error('Invalid '+mode+' animation atlas.');}
 if(JSON.stringify(asset).length>3800000)throw new Error('Character is too large to store.');return structuredClone(asset);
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
