import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {buildPluginSource,buildEditorHtml} from '../scripts/build.mjs';

const rootDir=fileURLToPath(new URL('..',import.meta.url));
const pluginPath=join(rootDir,'plugin.js');

test('plugin.js matches src/ exactly via scripts/build.mjs',()=>{
 const actual=readFileSync(pluginPath,'utf8');
 const expected=buildPluginSource(rootDir);
 assert.equal(actual,expected,'plugin.js is out of sync with src/ — run node scripts/build.mjs');
});

test('plugin.js parses cleanly as ESM with node --check',()=>{
 execFileSync(process.execPath,['--check',pluginPath],{stdio:'pipe'});
});

test('plugin.js imports only allowed Hermes Desktop plugin modules',()=>{
 const src=readFileSync(pluginPath,'utf8');
 const imports=[...src.matchAll(/^import\s+.*?\s+from\s+['"]([^'"]+)['"]/gm)].map(m=>m[1]);
 assert.deepEqual(imports,['react','react/jsx-runtime','@hermes/plugin-sdk']);
 assert.match(src,/export default \{id:'bot-studio'/);
 assert.match(src,/const FRUSTRATED_MS=1500;/);
 assert.match(src,/\['frustrated',91\]/);
 assert.match(src,/reducedFrame/);
});

test('src/core.mjs, src/mood.mjs, src/host.js, and src/humans/*.mjs contain no external network URLs',()=>{
 for(const rel of ['src/core.mjs','src/mood.mjs','src/host.js','src/humans/data.mjs','src/humans/anim.mjs','src/humans/svg-renderer.mjs','src/humans/pixel-renderer.mjs','src/humans/bake.mjs']){
  const text=readFileSync(join(rootDir,rel),'utf8').replaceAll('http://www.w3.org/2000/svg','');
  assert.equal(/https?:\/\//i.test(text),false,`${rel} must not contain external URLs`);
 }
});

test('B5: built editor includes Bots | Humans tabs, bundled humans API, and no emojis',()=>{
 const html=buildEditorHtml(rootDir);
 assert.equal(html.includes('<!-- __BOT_STUDIO_HUMANS_BUNDLE__ -->'),false);
 assert.equal(html.includes('aria-label="Bots | Humans"'),true);
 assert.equal(html.includes('window.__BOT_STUDIO_HUMANS__='),true);
 const emojiRe=/\p{Extended_Pictographic}/u;
 for(const rel of ['src/core.mjs','src/mood.mjs','src/host.js','src/editor.html','src/humans/data.mjs','src/humans/anim.mjs','src/humans/svg-renderer.mjs','src/humans/pixel-renderer.mjs','src/humans/bake.mjs','scripts/build.mjs','tests/core.test.mjs','tests/build.test.mjs','tests/humans.test.mjs']){
  const text=readFileSync(join(rootDir,rel),'utf8');
  assert.equal(emojiRe.test(text),false,`${rel} must not contain emojis`);
 }
});

test('Header layout contract: host wrapper reserves title-bar inset and compact header keeps tabs below drag band',()=>{
 const hostSrc=readFileSync(join(rootDir,'src/host.js'),'utf8');
 const insetMatch=hostSrc.match(/const TITLEBAR_INSET='var\(--portal-chat-bar-height,\s*(\d+)px\)'/);
 assert.ok(insetMatch,'src/host.js must define TITLEBAR_INSET referencing --portal-chat-bar-height with a px fallback');
 const insetPx=Number(insetMatch[1]);
 assert.ok(insetPx>=40&&insetPx<=64,`TITLEBAR_INSET fallback (${insetPx}px) must clear the macOS title-bar band`);
 assert.match(hostSrc,/className:'bot-studio-shell'/);
 assert.match(hostSrc,/paddingTop:TITLEBAR_INSET/);
 assert.match(hostSrc,/boxSizing:'border-box'/);
 const html=buildEditorHtml(rootDir);
 const headerHeightMatch=html.match(/--header-height:(\d+)px/);
 assert.ok(headerHeightMatch,'src/editor.html must define --header-height');
 const headerPx=Number(headerHeightMatch[1]);
 assert.ok(headerPx>=44&&headerPx<=60,`header height (${headerPx}px) must be compact (44-60px)`);
 assert.match(html,/header\{height:var\(--header-height\)/);
 const headerMatch=html.match(/<header>([\s\S]*?)<\/header>/);
 assert.ok(headerMatch,'editor must include a <header> element');
 assert.ok(headerMatch[1].includes('id="tabBots"')&&headerMatch[1].includes('id="tabHumans"'),'Bots and Humans tabs must live inside <header>');
});
