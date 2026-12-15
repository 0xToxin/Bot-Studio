// Humans family data: 3 people, 6 editable presets, accessories, palettes, and 3 approved styles.
export const hx=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
export const toHex=a=>'#'+a.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('');
export const mix=(a,b,t)=>{const A=hx(a),B=hx(b);return toHex(A.map((v,i)=>v+(B[i]-v)*t))};
export const dark=(c,t)=>mix(c,'#1a0f0c',t);
export const light=(c,t)=>mix(c,'#fff8f0',t);

export const PEOPLE=[
 {id:'eli',name:'Eli',desc:'bearded, glasses, hoodie',age:36,skin:'#d3a07b',hair:'#33241b',facialColor:'#2f2119',style:'short',face:{w:72,h:90,jaw:63,chin:25},brow:{t:4.4,arch:2,color:'#2b1e17'},eye:{color:'#5b3b22',s:1},nose:{w:9.5,len:1},mouthW:19,lips:false,
  def:{preset:'hacker',facial:'beard',earrings:'none'}},
 {id:'maya',name:'Maya',desc:'long hair, earrings, jacket',age:31,skin:'#c58864',hair:'#4b2219',facialColor:'#4b2219',style:'long',face:{w:68,h:88,jaw:50,chin:17},brow:{t:3.2,arch:4.5,color:'#3a1a13'},eye:{color:'#466b45',s:1.06,lash:true},nose:{w:7.6,len:.95},mouthW:18,lips:true,lip:'#a5504b',
  def:{preset:'artist',facial:'none',earrings:'hoops'}},
 {id:'victor',name:'Victor',desc:'mustache, graying, round glasses',age:66,skin:'#e6b99c',hair:'#bdb8b0',hairDark:'#8c877f',facialColor:'#d2cdc5',style:'receding',face:{w:74,h:94,jaw:63,chin:27},brow:{t:4.8,arch:1.2,color:'#a39e95',bushy:true},eye:{color:'#4d6479',s:.94},nose:{w:11,len:1.12},mouthW:20,lips:false,wrinkles:true,
  def:{preset:'professor',facial:'mustache',earrings:'none'}}
];
export const PEOPLE_BY_ID=Object.fromEntries(PEOPLE.map(p=>[p.id,p]));

export const PRESETS={
 hacker:{label:'Hacker',outfit:'hoodie',outfitColor:'#2b2f36',expression:'focused',glasses:'rect',frame:'black',headphones:'on',accent:'#3ecf8e'},
 professor:{label:'Professor',outfit:'cardigan',outfitColor:'#7a5a3a',expression:'warm',glasses:'round',frame:'tortoise',headphones:'off',accent:'#d9a65b'},
 executive:{label:'Executive',outfit:'blazer',outfitColor:'#23324a',expression:'smirk',glasses:'none',frame:'black',headphones:'off',accent:'#8fa9d6'},
 artist:{label:'Artist',outfit:'jacket',outfitColor:'#4d6a7a',expression:'warm',glasses:'none',frame:'black',headphones:'off',accent:'#f0a35e'},
 detective:{label:'Detective',outfit:'trench',outfitColor:'#a88a62',expression:'skeptical',glasses:'none',frame:'black',headphones:'off',accent:'#8b7bd8'},
 scientist:{label:'Scientist',outfit:'labcoat',outfitColor:'#eeeeea',expression:'curious',glasses:'rect',frame:'gold',headphones:'off',accent:'#5ec2d6'}
};
export const PRESET_KEYS=['outfit','outfitColor','expression','glasses','frame','headphones','accent'];

export const OPTIONS={
 outfit:[['hoodie','Hoodie'],['jacket','Jacket'],['blazer','Blazer'],['cardigan','Cardigan'],['labcoat','Lab coat'],['trench','Trench'],['turtleneck','Turtleneck']],
 expression:[['neutral','Neutral'],['warm','Warm'],['focused','Focused'],['smirk','Smirk'],['skeptical','Skeptical'],['curious','Curious']],
 glasses:[['none','None'],['rect','Rectangular'],['round','Round']],
 frame:[['black','Black'],['tortoise','Tortoise'],['gold','Gold']],
 facial:[['none','None'],['stubble','Stubble'],['mustache','Mustache'],['goatee','Goatee'],['beard','Full beard']],
 earrings:[['none','None'],['studs','Studs'],['hoops','Hoops']],
 headphones:[['off','Off'],['on','Over-ear']]
};

export const OUTFIT_COLORS=['#2b2f36','#23324a','#4d6a7a','#7a5a3a','#a88a62','#6b2f3a','#3f5a3f','#eeeeea'];
export const ACCENTS=['#3ecf8e','#d9a65b','#8fa9d6','#f0a35e','#8b7bd8','#5ec2d6','#e5876f'];

export const EXPR={
 neutral:{bi:0,bo:0,raise:[0,0],lid:.12,curve:.12,asym:0},
 warm:{bi:-1,bo:1.5,raise:[0,0],lid:.3,curve:1,asym:0},
 focused:{bi:3.2,bo:-.5,raise:[0,0],lid:.38,curve:-.08,asym:0},
 smirk:{bi:.5,bo:0,raise:[0,-1.5],lid:.22,curve:.35,asym:1},
 skeptical:{bi:1.5,bo:0,raise:[-5.5,1.5],lid:.25,curve:-.12,asym:.45},
 curious:{bi:-3,bo:-2.2,raise:[0,0],lid:0,curve:.4,asym:0}
};
export const FRAME={black:'#16171a',tortoise:'#6b4325',gold:'#c9a14f'};

// Approved styles only (Anime, Superhero Comics, native 64x64 Pixel Art).
export const STYLES=[
 {id:'anime',label:'Anime',sub:'cel shading, fine line',ink:'#3a2827',lw:1.5,dl:1.15,eyeW:18,eyeH:12,iris:6.2,shade:'cel',jaw:.9,chin:.7,nose:.8},
 {id:'comics',label:'Superhero comics',sub:'bold inks, hard shadows',ink:'#0b0b0e',lw:3.3,dl:2.1,eyeW:15,eyeH:6.8,iris:3.4,shade:'ink',jaw:1.08,chin:1.15,nose:1.1},
 {id:'pixel',label:'Pixel art',sub:'64x64 native clusters, 12 fps',pixel:true}
];
export const STYLES_BY_ID=Object.fromEntries(STYLES.map(s=>[s.id,s]));

// Per-style source FPS one-line switch.
export const STYLE_FPS={anime:60,comics:60,pixel:12};

export function humanDefaultName(personId,presetId){
 const p=PEOPLE_BY_ID[personId]||PEOPLE[0];
 const pr=PRESETS[presetId]||PRESETS[p.def.preset];
 return `${p.name} ${pr.label}`;
}

export function defaultHumanConfig(personId='eli',styleId='anime'){
 const p=PEOPLE_BY_ID[personId]||PEOPLE[0];
 const sid=STYLES_BY_ID[styleId]?styleId:'anime';
 const pr=PRESETS[p.def.preset];
 const c={
  family:'human',
  name:humanDefaultName(p.id,p.def.preset),
  person:p.id,
  style:sid,
  preset:p.def.preset,
  edited:false,
  facial:p.def.facial,
  earrings:p.def.earrings
 };
 for(const k of PRESET_KEYS)c[k]=pr[k];
 return c;
}

export function isHumanPresetEdited(config){
 const pr=PRESETS[config?.preset];
 if(!pr)return false;
 return PRESET_KEYS.some(k=>config[k]!==pr[k]);
}

export function applyHumanPreset(config,presetId){
 const pr=PRESETS[presetId];
 if(!pr)throw new Error('Unknown preset: '+presetId);
 const next={...config,preset:presetId,edited:false};
 for(const k of PRESET_KEYS)next[k]=pr[k];
 return next;
}

export function updateHumanField(config,key,value){
 const next={...config,[key]:value};
 next.edited=isHumanPresetEdited(next);
 return next;
}

export function randomizeHumanConfig(current,rng=Math.random){
 const pick=arr=>arr[Math.floor(rng()*arr.length)];
 const p=pick(PEOPLE);
 const presetIds=Object.keys(PRESETS);
 const presetId=pick(presetIds);
 const styleId=current?.style&&STYLES_BY_ID[current.style]?current.style:pick(STYLES).id;
 const next={
  family:'human',
  name:humanDefaultName(p.id,presetId),
  person:p.id,
  style:styleId,
  preset:presetId,
  outfit:pick(OPTIONS.outfit)[0],
  outfitColor:pick(OUTFIT_COLORS),
  expression:pick(OPTIONS.expression)[0],
  glasses:pick(OPTIONS.glasses)[0],
  frame:pick(OPTIONS.frame)[0],
  facial:pick(OPTIONS.facial)[0],
  earrings:pick(OPTIONS.earrings)[0],
  headphones:pick(OPTIONS.headphones)[0],
  accent:pick(ACCENTS),
  edited:false
 };
 next.edited=isHumanPresetEdited(next);
 return next;
}
