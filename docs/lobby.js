(() => {
  const menu=document.createElement('dialog');menu.id='campaignLobby';document.body.append(menu);
  let speed=0,custom=null;
  const button=(parent,label,fn,cls='')=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;b.className=cls;parent.append(b);return b};
  const element=(tag,txt,parent,cls='')=>{const e=document.createElement(tag);e.textContent=txt;e.className=cls;parent.append(e);return e};
  const stored=key=>{try{return JSON.parse(localStorage.getItem(key))}catch{return null}};
  function reveal(){document.body.classList.remove('lobby-open');document.body.classList.add('campaign-enter');setTimeout(()=>document.body.classList.remove('campaign-enter'),720);if(careerLocked()){clockSet(0);showCareer();}else{hideCareer();clockSet(speed);queueMap();}}
  function leave(){if(menu.open)menu.close();reveal();}
  function quickStart(){
    archiveCurrentCampaign();
    newGame('USA','',0,0,0);
    firstRun=false;closePanel(false);render();leave();
  }
  function roadToOffice(){custom=S;menu.close();careerSetup();}
  function customStart(preset=0){
    custom=S;menu.close();setup(preset);
  }
  modal.addEventListener('close',()=>{if(custom){const previous=custom;custom=null;if(S===previous)openLobby();else reveal();}});
  const bo=blackoutGame;
  function cabinetGame(s=bo.resume()||bo.result(Math.floor(Math.random()*1e7),[])){
    bo.persist(s);menu.replaceChildren();menu.classList.add('bo-running');
    const page=element('div','',menu,'bo-page'),bar=element('div','',page,'bo-top');
    button(bar,'‹ Main menu',openLobby);element('strong','BLACKOUT',bar);element('small','HOUR '+String(s.a.length*8).padStart(2,'0')+' / 72',bar);
    const art=element('div','',page,'bo-art');art.innerHTML=bo.city(s.v[0],s.a.length*8);
    const track=element('div','',page,'bo-track');
    for(let i=0;i<9;i++)element('i','',track,i<s.a.length?'bo-past':i===s.a.length?'bo-now':'');
    const last=s.log.at(-1),stats=element('div','',page,'bo-stats');
    s.v.forEach((n,i)=>{
      const box=element('div','',stats,'bo-stat'),delta=last?.delta[i];
      element('small',bo.keys[i],box);element('strong',i===3?'$'+n+'B':String(n),box);
      if(delta)element('span',(delta>0?'+':'')+delta,box,delta>0?'bo-up':'bo-down');
      const fill=element('div','',box,'bo-fill');
      element('i','',fill,n>=(bo.goal[i]??10)?'good':'').style.width=n+'%';
      if(i<3)element('b','',fill).style.left=bo.goal[i]+'%';
    });
    const grid=element('div','',page,'bo-grid'),left=element('div','',grid,'bo-brief'),right=element('div','',grid,'bo-picks');
    if(bo.warning)element('p','Device storage is full. This run is only in memory.',left,'bo-down');
    if(last){
      const update=element('div','',left,'bo-update');update.setAttribute('role','status');
      element('small','JUST IN  /  '+last.choice,update);element('p',last.report,update);
      if(last.after)element('b',last.after,update);
    }
    const objective='Finish with 80 power, 50 trust and 50 order. Reserve pays for emergency measures.';
    if(!s.end){
      const c=bo.frames[s.a.length](s);
      element('small','0'+(s.a.length+1)+'  /  '+c.desk,left,'bo-source');
      element('h2',c.title,left);element('p',c.story,left,'bo-story');
      element('p',objective,left,'bo-task');
      if(!s.a.length||s.seed%3===0&&s.a.length<6)element('p',bo.conditions[s.seed%3],left,'bo-task');
      if(s.a.length>=4&&s.a.length<6&&s.a[3]===1)element('b','Promise due at hour 48 · 70 power',left,'bo-down');
      const choices=c.choices.slice();
      if(!s.used)choices.push(['Call in a favor',[9,3,4,0]]);
      for(const [id,[title,e]] of choices.entries()){
        const pick=button(right,'',()=>{if(s===bo.resume())cabinetGame(bo.result(s.seed,[...s.a,id]))},'bo-choice'+(id===3?' bo-favor':''));
        const heading=element('strong',title,pick);if(id===3)element('small','ONCE',heading);
        const effects=element('span','',pick,'bo-effects');
        e.forEach((v,j)=>{if(v)element('span',bo.keys[j]+' '+(v>0?'+':'')+v,effects,v>0?'bo-up':'bo-down')});
        if(s.v[3]+e[3]<0){pick.disabled=true;element('small','Insufficient reserve',pick);}
      }
    }else{
      element('small',s.won?'MISSION COMPLETE':'MISSION FAILED',left,'bo-source');
      element('h2',s.end,left);element('p','Score '+s.score+' / 1000'+(bo.best?' · Best win '+bo.best:''),left,'bo-story');
      element('p',s.won?'Your government survived the emergency. Keep governing with the consequences of this run.':'Missed targets · '+bo.goal.map((g,i)=>s.v[i]<g?bo.keys[i]+' '+s.v[i]+'/'+g:'').filter(Boolean).join(' · '),left);
      button(right,'Play another crisis',()=>cabinetGame(bo.result(s.seed+1,[])),'gold');
      button(right,'Start presidency with this result',()=>{
        if(!confirm('Start a new US presidency? Your current campaign will move to Previous campaign. This replaces any older backup.'))return;
        try{localStorage.setItem('sov.previous',JSON.stringify(S))}catch{return alert('Could not protect your previous campaign. Free device storage first.')}
        speed=0;newGame('USA','',0,0,0);
        change({approval:Math.round((s.v[1]-55)/2),order:s.v[2]-60,cash:s.v[3]-45,stability:Math.round((s.v[0]-80)/3)});
        notice('Blackout · '+s.end+' · '+s.v[0]+'% power restored',[S.home],true);
        S.blackout={score:s.score,ending:s.end};firstRun=false;closePanel(false);render();leave();
      });
      element('p','Starts a new campaign. Trust affects approval, power affects stability, and your reserve and order affect the opening budget and security.',right,'bo-task');
      button(right,'Return to main menu',openLobby);
    }
    if(s.log.length){
      const notes=element('details','',page,'bo-notes');
      element('summary','Decision record · '+s.log.length+' / 9',notes);
      s.log.forEach((l,i)=>{element('b','Hour '+(i*8)+' · '+l.choice,notes);element('p',l.report+' '+l.after,notes)});
    }
    menu.scrollTop=0;menu.focus();
  }
  function openLobby(){
    menu.classList.remove('bo-running');
    if(busy)return toast('Wait for the current operation');
    hideCareer();document.body.classList.remove('map-expanded');
    if(modal.open)closeModal();
    const tutorial=document.getElementById('guideTutorial');if(tutorial?.open)tutorial.close();
    if(!menu.open&&!document.body.classList.contains('lobby-open'))speed=clockSpeed;
    clockSet(0);document.body.classList.add('lobby-open');menu.replaceChildren();
    const wrap=element('div','',menu,'lobbyWrap'), hero=element('div','',wrap,'lobbyHero');
    element('small','CONTEMPORARY REALISTIC FICTION',hero,'lobbyKicker');
    element('h1','THE WORLD GAME',hero);
    element('p','Win the election. Run the country. Face the fallout.',hero,'lobbyTagline');
    element('p',careerLocked()?'Senator '+S.player.n+' · '+careerParty(S.career.party).name+' · '+candidateDate():S.name+' · '+date(S.m)+' · '+govs[S.gov],hero,'lobbyCurrent');
    const actions=element('div','',hero,'lobbyActions');
    button(actions,'Start new game · Senator',roadToOffice,'gold');
    button(actions,'Continue campaign',leave);
    button(actions,'Direct presidency',quickStart);
    button(actions,'Custom world / sandbox',()=>customStart(0));
    button(actions,'Settings',()=>{leave();settings();});
    button(actions,'Tutorial / advisor',()=>{if(typeof advisorOpen==='function')advisorOpen(true);else{leave();help();}});
    const feature=element('section','',wrap,'bo-feature'),run=bo.resume();
    const banner=element('div','',feature,'bo-banner');banner.innerHTML=bo.city(run?.v[0]??35,8);
    const intro=element('div','',feature,'bo-intro');
    element('small','QUICK PLAY   /   3–5 MIN',intro,'bo-source');
    element('h2','Blackout',intro);
    element('p','The grid is down. You have 72 hours and nine decisions to bring the lights back without losing the country.',intro);
    button(intro,run?.end?'View result · '+run.score+' points':run?.a.length?'Resume · Hour '+run.a.length*8:'Play Blackout  →',()=>cabinetGame(),'gold');
    if(run?.end)button(intro,'Play again',()=>cabinetGame(bo.result(run.seed+1,[])));
    element('small','Separate save · Your campaign stays intact',intro,'bo-safe');
    const archive=element('details','',wrap,'lobbyArchive');
    element('summary','Campaign archive · Save, load & export',archive);
    element('p','Autosaved on this device. Download a backup to keep it anywhere.',archive);
    for(let i=0;i<3;i++){
      const a=stored('slot'+i),r=element('div','',archive,'lobbySlot');
      const name=element('div','',r,'slotName');element('small','SLOT '+(i+1),name);element('b',a?(a.career&&a.career.phase!=='president'?'Senator '+a.player.n+' · '+a.career.year:a.name+' · '+date(a.m,a.calendarStart||2030)):'Empty',name);
      button(r,'Save',()=>{if(a&&!confirm('Replace this manual save?'))return;try{save();localStorage.setItem('slot'+i,JSON.stringify(S));openLobby()}catch{toast('Storage unavailable')}});
      button(r,'Load',()=>{if(a){leave();restore(JSON.stringify(a));if(careerLocked())showCareer();else hideCareer();}}).disabled=!a;
      button(r,'Delete',()=>{if(a&&confirm('Delete this manual save?')){localStorage.removeItem('slot'+i);openLobby()}}).disabled=!a;
    }
    const old=stored('sov.previous');
    if(old){const row=element('div','',archive,'lobbySlot');element('span','Previous campaign · '+(old.career&&old.career.phase!=='president'?'Senator '+old.player.n+' · '+old.career.year:old.name+' / '+date(old.m,old.calendarStart||2030)),row);button(row,'Restore',()=>{leave();const current=S;if(restore(JSON.stringify(old)))try{localStorage.setItem('sov.previous',JSON.stringify(current))}catch{}});}
    const backups=element('div','',archive,'lobbyActions');
    button(backups,'Download backup',downloadCampaign);
    button(backups,'Import / export',()=>{leave();saveDialog()});
    const gallery=element('section','',wrap,'scenarioGallery');
    element('h2','Choose a starting scenario',gallery);
    const grid=element('div','',gallery,'scenarioGrid');
    for(const [preset,title,desc,theme] of campaignScenarioCards){const card=element('article','',grid,'scenarioCard '+theme);element('h3',title,card);element('p',desc,card);button(card,'Configure campaign',()=>customStart(preset));}
    if(!menu.open)menu.showModal();
    if(typeof advisorQueue==='function')advisorQueue();
  }
  menu.addEventListener('cancel',e=>{e.preventDefault();if(menu.classList.contains('bo-running'))openLobby();else leave()});
  const b=document.createElement('button');b.type='button';b.id='mainMenu';b.textContent='Main menu';b.onclick=()=>{save();openLobby()};document.querySelector('header').insertBefore(b,document.getElementById('commandFocus'));
  openLobby();
})();
