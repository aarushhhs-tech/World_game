(() => {
  const d=document.createElement('dialog');d.id='mediaCenter';document.body.append(d);
  let tab='news',hiddenBrief=false,hiddenWire=false,query='';
  try{hiddenBrief=localStorage.getItem('sov.hideBrief')==='1';hiddenWire=localStorage.getItem('sov.hideWire')==='1'}catch{}
  const el=(tag,text,parent,cls='')=>{const n=document.createElement(tag);n.textContent=text;n.className=cls;parent.append(n);return n};
  const button=(parent,txt,fn,cls='')=>{let b=el('button',txt,parent,cls);b.type='button';b.onclick=fn;return b;};
  function apply(){
    document.body.classList.toggle('hideCampaignBrief',hiddenBrief);document.body.classList.toggle('hideCampaignWire',hiddenWire);
    try{localStorage.setItem('sov.hideBrief',hiddenBrief?'1':'0');localStorage.setItem('sov.hideWire',hiddenWire?'1':'0')}catch{}
    queueMap();
  }
  const hash=t=>[...t].reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261).toString(36);
  function entryKey(x){return x.m+':'+hash(x.t);}
  function reactions(x){
    const t=x.t.toLowerCase(),s=S.s,partner=x.ks?.find(k=>k!==S.home);
    if(/ passed | failed /.test(t)&&/\d+–\d+/.test(t))return [['@FloorWatch','#RollCall '+x.t],['@CivicForum','After the vote, congressional support stands at '+round(S.parliament)+'%. Approval is '+round(s.approval)+'%.']];
    const front=S.wars.find(w=>w.p.every(k=>x.ks?.includes(k)));
    if(front)return [['@FrontDesk','#ConflictWatch '+front.p.map(raw).join(' / ')+' · '+(front.reports?.[0]||'First reports arriving')],['@ReliefWire','Month '+(front.age+1)+' of fighting. '+(front.p.includes(S.home)?'Exhaustion has reached '+(front.fatigue||0)+'%.':'International observers call for talks.')]];
    const offer=executiveState().offers.findLast(o=>o.stage&&t.startsWith(treatyName(o).toLowerCase()+' · '));
    if(offer)return [['@LocalDesk',treatyName(offer)+' · '+offer.stage+'. '+offer.reason],['@AssemblyWatch',offer.votes?'The roll call came to '+offer.votes+' in favor.':'The legislature has yet to vote. '+(offer.protections?'A resident charter is attached.':'What happens to residents?')],['@FiscalNotes',money(offer.operation.amount)+(offer.status==='Ratified'?' has changed hands.':' has not changed hands.')]];
    if(/treaty|territor|transfer|ratif|border/.test(t))return [['@CivicObserver','Any change to borders needs public scrutiny. Congress should explain the terms.'],['@OpenMarkets','Every agreement has an opportunity cost. The treasury now stands at '+money(s.cash)+'.'],['@GlobalDesk',partner?'Watching relations with '+raw(partner)+' after the simulated agreement.':'The implications for local communities need to be heard.']];
    if(/market|tax|price|growth|economic|budget|debt|shares/.test(t))return [['@MarketWatch','Inflation is '+s.inflation+'%; investors are recalculating the outlook.'],['@WorkingDay','Unemployment is '+s.jobs+'%. I care about whether this policy creates jobs.'],['@BudgetHawk','The next monthly fiscal balance is '+signed(ledger().net)+'B. That matters more than the headline.']];
    if(/conflict|war|formation|military|occupation/.test(t))return [['@PeaceForum','I hope diplomatic negotiations take priority and protect civilians.'],['@CivicObserver','The government should explain the commitment and cost. Approval stands at '+s.approval+'%.'],['@InternationalDesk','Monitoring the simulated conflict and international responses, not real-world operations.']];
    if(/program|fund|health|education|infrastructure|school|completed/.test(t))return [['@CityResident','Will this program deliver results in my community? I want to see the progress.'],['@PolicyMonitor','Funded initiatives should have a clear timeline and public reporting.'],['@FutureWorks','Investment can help, but stable funding and measurable results matter.']];
    return [['@CivicForum',s.approval>=60?'The administration has public support right now. Let’s see whether it follows through.':'The administration needs to rebuild trust with meaningful results.'],['@IndependentView','Public trust is '+s.trust+'%. I want an explanation of this decision, not just a statement.'],['@WorldObserver',partner?'Foreign affairs desks are watching '+raw(partner)+' for its response.':'National stability is '+s.stability+'%; this deserves more than a one-day headline.']];
  }
  function draw(){
    const e=executiveState(),recent=S.log.slice(0,30);
    d.replaceChildren();const top=el('div','',d,'mediaHeader');el('h2','WORLD MEDIA CENTER',top);el('small',date()+' · FICTIONAL SIMULATION',top);
    el('p','Generated campaign commentary, not actual reporting, endorsements or real social posts. Real leader names use a dated 20 October 2026 reference; future conduct and outcomes are fictional.',d,'mediaWarning');
    const bar=el('div','',d,'mediaBar');
    for(const [id,label] of [['news','News desk'],['social','Pulse'],['leaders','World leaders']])button(bar,label,()=>{tab=id;query='';draw()},tab===id?'gold':'');
    button(bar,hiddenBrief?'Show briefing':'Hide briefing',()=>{hiddenBrief=!hiddenBrief;apply();draw()});
    button(bar,hiddenWire?'Show ticker':'Hide ticker',()=>{hiddenWire=!hiddenWire;apply();draw()});
    button(bar,'Close',()=>d.close());
    if(tab==='leaders'){
      const input=el('input','',d);input.placeholder='Find a country or leader';input.value=query;input.setAttribute('aria-label','Find a country or leader');
      const grid=el('div','',d,'leaderGrid');
      function paint(){grid.replaceChildren();const list=ids.filter(k=>S.world[k]?.leader&&(raw(k)+' '+S.world[k].leader).toLowerCase().includes(query.toLowerCase()));el('small',list.length+' campaign leaders',grid);
        for(const k of list){const a=el('article','',grid);el('small',raw(k),a);el('h3',cleanLabel(S.world[k].leader),a);el('small',S.world[k].leader===historicalLeaders[k]?'2026 reference name':'Fictional simulation officeholder',a);el('p',S.world[k].gov+' · '+status(k),a);const f=e.foreign[k];if(f)el('small',f.stance+' · '+f.last,a);button(a,'Open country',()=>{d.close();act('country:'+k)});}}
      input.oninput=()=>{query=input.value;paint()};paint();return;
    }
    if(tab==='news'){
      const outlets=el('div','',d,'media-outlets');for(const [brand,klass,lens,url] of campaignOutlets){const link=el('a',brand,outlets,'outlet-mark outlet-'+klass);link.href=url;link.target='_blank';link.rel='noopener noreferrer';link.title='Open real-world reporting, outside the simulation';}
      const topStory=recent[0];if(topStory){const hero=el('article','',d,'newsLead');el('small','LEAD STORY · '+date(topStory.m),hero);el('h2',topStory.t,hero);const x=e.ledger.find(x=>x.m===topStory.m&&topStory.t.startsWith(x.title));el('p',x?x.detail:'The campaign intelligence desk is following developments. See the activity log for the underlying event.',hero);button(hero,'Watch simulated TV',()=>{d.close();tv()});}
      for(const x of recent.slice(1)){const a=el('article','',d);el('small','World Game News Desk / '+date(x.m),a);el('h3',x.t,a);const action=e.ledger.find(y=>y.m===x.m&&x.t.startsWith(y.title));if(action)el('p',action.detail,a);}
      return;
    }
    el('h3','PULSE — fictional social network',d);el('p','Opinions are generated from campaign events and the simulated national indicators. Likes and your posts stay with this save.',d);
    const compose=el('div','',d,'compose');const text=el('textarea','',compose);text.placeholder='Write a fictional presidential post…';text.maxLength=400;text.setAttribute('aria-label','Presidential post');button(compose,'Publish in simulation',()=>{const t=cleanLabel(text.value,400);if(!t)return;e.posts.unshift({id:++e.serial,m:S.m,text:t});e.posts=e.posts.slice(0,40);save();draw()},'gold');
    for(const p of e.posts){const a=el('article','',d);el('small','@President · '+date(p.m),a);el('p',p.text,a);button(a,'Remove post',()=>{e.posts=e.posts.filter(x=>x.id!==p.id);save();draw()})}
    for(const x of recent.slice(0,15)){
      const source=el('small',date(x.m)+' · '+x.t,d,'pulseSource'),list=reactions(x);
      for(let i=0;i<list.length;i++){const [handle,body]=list[i],id=entryKey(x)+':'+i,a=el('article','',d,'pulsePost');el('small',handle,a);el('p',body,a);let count=10+(parseInt(hash(id),36)%220);
        const liked=()=>!!e.likes[id];
        const b=button(a,(liked()?'♥ ':'♡ ')+(count+(liked()?1:0)),()=>{if(liked())delete e.likes[id];else e.likes[id]=true;const keys=Object.keys(e.likes);if(keys.length>1200)delete e.likes[keys[0]];save();b.textContent=(liked()?'♥ ':'♡ ')+(count+(liked()?1:0));b.setAttribute('aria-pressed',String(liked()));});
        b.setAttribute('aria-label','Like fictional post');b.setAttribute('aria-pressed',String(liked()));
        button(a,'Copy',()=>navigator.clipboard?.writeText('[Fictional game post] '+body).catch(()=>{}));}
    }
  }
  function open(){draw();if(!d.open)d.showModal();}
  const footer=document.querySelector('footer'),b=button(footer,'Media / Pulse',open);b.id='mediaButton';button(footer,'Toggle briefing',()=>{hiddenBrief=!hiddenBrief;apply()});apply();
})();
