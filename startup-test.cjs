const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const script=fs.readFileSync(__dirname+'/docs/index.html','utf8').split('<script id="startup-check">')[1].split('</script>')[0];
const storage=new Map(),button={};
let reloads=0,shown=false,ready=false;
function boot(){
 vm.runInNewContext(script,{
   document:{getElementById:()=>({open:ready,querySelector:()=>ready}),
     createElement:()=>({style:{},querySelector:()=>button,addEventListener(){},showModal(){shown=true}}),
     body:{append(){}}},
   sessionStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
   location:{reload(){reloads++}}
 });
}
boot();assert.equal(reloads,1);
boot();assert.equal(reloads,1);assert(shown);
button.onclick();assert.equal(reloads,2);
ready=true;boot();assert.equal(storage.size,0);assert.equal(reloads,2);
console.log('Startup recovery, bounded reload and manual retry passed');
