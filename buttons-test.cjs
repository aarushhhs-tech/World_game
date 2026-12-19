const fs=require('fs');
const src=fs.readdirSync('docs').filter(f=>f.endsWith('.js')||f==='index.html').map(f=>fs.readFileSync('docs/'+f,'utf8')).join('\n');
const tokens=new Set([...src.matchAll(/(?:\b(?:ib|btn)\(\s*['"]|data-a=")(\w+)/g)].map(m=>m[1]));
const code=['actions','control','cinematics','governance','mandate','frontline'].map(f=>fs.readFileSync('docs/'+f+'.js','utf8')).join('\n');
const registered=new Set([...code.matchAll(/(?:\ba\s*===?\s*|case\s*)['"](\w+)['"]/g)].map(m=>m[1]));
const deps=fs.readFileSync('docs/ui.js','utf8').split('departments = {')[1].split('};')[0];
for(const m of deps.matchAll(/^\s*(\w+)[:,]/gm)) registered.add(m[1]);
for(const m of code.matchAll(/(\w+):\[['"]/g))registered.add(m[1]);
require("node:assert/strict").deepEqual([...tokens].filter(t=>!registered.has(t)),[]);console.log(tokens.size,"static button action names matched game handlers");
