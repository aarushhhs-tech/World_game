// Exercise all decision sequences with up to one cabinet favor, in each branching story.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const files=new Map([['sovereign.1','unchanged']]);
const load=()=>vm.runInNewContext(fs.readFileSync(__dirname+'/docs/blackout.js','utf8')+'\nblackoutGame',{localStorage:{getItem:k=>files.get(k),setItem:(k,v)=>files.set(k,v)}});
const b=load(),outcomes=new Set();let count=0;
for(let seed=0;seed<6;seed++){
 let win,loss;
 function walk(s){
  if(s.end){
   outcomes.add(s.end);count++;
   assert(s.v.every(n=>n>=0&&n<=100));
   if(s.won)win=s;else loss=s;
   return;
  }
  let options=0;
  for(const [id,c] of b.frames[s.a.length](s).choices.entries()){
   if(s.v[3]+c[1][3]<0)continue;
   walk(b.result(seed,[...s.a,id]));options++;
  }
  if(!s.used){walk(b.result(seed,[...s.a,3]));options++}
  assert(options>0);
 }
 walk(b.result(seed,[]));assert(win&&loss);
 b.persist(win);assert.equal(load().resume().score,win.score);
 b.persist(b.result(seed,loss.a.slice(0,4)));assert.equal(load().resume().a.length,4);
}
assert.throws(()=>b.result(1,[3,3]));
assert.throws(()=>b.result(0,[1,1,0,1,0]));
assert.equal(files.get('sovereign.1'),'unchanged');
assert(b.result(1,[0,0,1,1,2,0]).log[5].after.includes('deadline'));
assert(outcomes.size>=4);
console.log(count+' complete runs, '+outcomes.size+' endings, separate saves, deadlines and limits passed');
