// End-to-end model contract test with a local fetch double.
const fs = require('node:fs'),
  vm = require('node:vm'),
  assert = require('node:assert/strict');
const dir = __dirname + (fs.existsSync(__dirname + '/dist') ? '/dist/' : '/docs/');
let count = 0;
const context = vm.createContext({
  innerWidth: 1440,
  AbortSignal,
  assert,
  console,
  localStorage: { setItem() {} },
  document: { addEventListener() {}, querySelector: () => ({}) },
  async fetch(url, { body }) {
    count++;
    const { state, context } = JSON.parse(body);
    if (context !== 'world')
      return Response.json({
        feasible: true,
        narration: 'Policy review',
        effects: { approval: 123, regions: { California: { unrest: -200 } } },
        dialogue: [],
        spawnEvents: [],
        followUpOptions: ['a', 'b', 'c'],
        newsHeadline: 'Test response',
      });
    assert.equal(state.actor.length, 10);
    return Response.json(
      {
        moves: state.actor.map(([k]) => ({ k, action: 'hold', why: 'testing' })),
        internal: { actor: 0, plan: 'hold' },
        scripts: Array(6).fill('Channel'),
        opinion: Array(6).fill('Post'),
        advice: Array(5).fill('Advisor'),
        question: 'Why?',
        history: 'History',
        warReport: 'Status',
        event: {
          title: 'Incident',
          summary: 'A story',
          choices: ['A', 'B'],
          delay: 99,
          follow: 'Second act',
        },
      },
      { headers: { 'x-intel-remaining': '18' } },
    );
  },
});
for (let [, f] of fs.readFileSync(dir + 'index.html', 'utf8').matchAll(/<script src="(.*?)"/g)) {
  f=f.split('?')[0];
  if(!['actions.js','lobby.js','handbook.js','dispatch-art.js','media-center.js'].includes(f))vm.runInContext(fs.readFileSync(dir+f,'utf8'),context,{filename:f});
}
vm.runInContext(
  `
newGame();endpoint='https://proxy.invalid/command';
(async()=>{
let r=await askAI('Test','',-1,'world');assert.equal(r.event.delay,6);assert.equal(points,'18');assert.equal(r.moves.length,10);
let b=await askAI('Test','',-1,'world');assert.equal(b,r);
let a=await askAI('Hello','IND',0,'');assert.equal(a.effects.approval,5);assert.equal(Object.values(a.effects.regions)[0],-8);
assert.equal(S.aiLog.length,3)})();
`,
  context,
)
  .then(() => {
    assert.equal(count, 2);
    console.log('Director mock, cache and clamps passed');
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
