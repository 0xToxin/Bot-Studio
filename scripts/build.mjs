import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {join} from 'node:path';

const HEADER=[
 "import {useEffect,useMemo,useRef} from 'react';",
 "import {jsx} from 'react/jsx-runtime';",
 "import {host,ROUTES_AREA,SIDEBAR_NAV_AREA,PALETTE_AREA,setPortalAgentAvatar,createBudgetedLoop} from '@hermes/plugin-sdk';"
].join('\n');

const HUMANS_MARKER='<!-- __BOT_STUDIO_HUMANS_BUNDLE__ -->';
const HUMANS_MODULES=[
 'src/humans/data.mjs',
 'src/humans/anim.mjs',
 'src/humans/svg-renderer.mjs',
 'src/humans/pixel-renderer.mjs',
 'src/humans/bake.mjs'
];

function stripExports(source){
 return source.replace(/^export\s+/gm,'').trimEnd();
}

function stripModuleGlue(source){
 return source
  .replace(/^import\s+[^;]+;\s*$/gm,'')
  .replace(/^export\s+/gm,'')
  .trim();
}

export function buildHumansBundle(rootDir){
 const read=rel=>readFileSync(join(rootDir,rel),'utf8');
 const body=HUMANS_MODULES.map(rel=>'/* '+rel+' */\n'+stripModuleGlue(read(rel))).join('\n\n');
 const api='PEOPLE,PEOPLE_BY_ID,PRESETS,PRESET_KEYS,OPTIONS,OUTFIT_COLORS,ACCENTS,EXPR,FRAME,STYLES,STYLES_BY_ID,STYLE_FPS,humanDefaultName,defaultHumanConfig,applyHumanPreset,updateHumanField,isHumanPresetEdited,randomizeHumanConfig,REST,FRUS,HAPPY,REDUCED_HOLD,anim,frusK,svgPortrait,svgFx,PIXEL_SIZE,renderPixel64,renderPixelBuffer64,measureBeardLonePixels,measureGlassVisibility,HUMAN_ATLAS_CELL,HUMAN_ATLAS_COLUMNS,humanBakePlan,frameAnimForBake,sanitizeHumanConfig,formatHumanBakeProgress,measureAssetMetrics,bakeHumanCharacter';
 const safeBody=body.replace(/<\/script/gi,'<\/script');
 return '<script>\n(function(){\n"use strict";\n'+safeBody+'\nwindow.__BOT_STUDIO_HUMANS__={'+api+'};\n})();\n</script>';
}

export function buildEditorHtml(rootDir){
 const raw=readFileSync(join(rootDir,'src/editor.html'),'utf8');
 if(!raw.includes(HUMANS_MARKER))throw new Error('Missing '+HUMANS_MARKER+' marker in src/editor.html');
 return raw.replace(HUMANS_MARKER,()=>buildHumansBundle(rootDir));
}

export function buildPluginSource(rootDir){
 const read=rel=>readFileSync(join(rootDir,rel),'utf8');
 const editorHtml=buildEditorHtml(rootDir);
 const coreSrc=stripExports(read('src/core.mjs'));
 const moodSrc=stripExports(read('src/mood.mjs'));
 const hostSrc=read('src/host.js').trimEnd();
 return [
  HEADER,
  'const EDITOR_HTML='+JSON.stringify(editorHtml)+';',
  coreSrc,
  '',
  moodSrc,
  '',
  hostSrc,
  ''
 ].join('\n');
}

export function buildPlugin(rootDir){
 const out=buildPluginSource(rootDir);
 const outPath=join(rootDir,'plugin.js');
 writeFileSync(outPath,out,'utf8');
 const sha256=createHash('sha256').update(out).digest('hex');
 return {outPath,bytes:Buffer.byteLength(out,'utf8'),sha256};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const rootDir=fileURLToPath(new URL('..',import.meta.url));
 const {outPath,bytes,sha256}=buildPlugin(rootDir);
 console.log(`Built ${outPath} (${bytes} bytes, sha256 ${sha256})`);
}
