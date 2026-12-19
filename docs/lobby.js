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
  function openLobby(){
    if(busy)return toast('Wait for the current operation');
    hideCareer();document.body.classList.remove('map-expanded');
    if(modal.open)closeModal();
    const tutorial=document.getElementById('guideTutorial');if(tutorial?.open)tutorial.close();
    if(!menu.open&&!document.body.classList.contains('lobby-open'))speed=clockSpeed;
    clockSet(0);document.body.classList.add('lobby-open');menu.replaceChildren();
    const wrap=element('div','',menu,'lobbyWrap'), hero=element('div','',wrap,'lobbyHero');
    element('small','CONTEMPORARY REALISTIC FICTION',hero,'lobbyKicker');
    element('h1','THE WORLD GAME',hero);
    element('p','History is yours to write.',hero,'lobbyTagline');
    element('p',careerLocked()?'Senator '+S.player.n+' · '+careerParty(S.career.party).name+' · '+candidateDate():S.name+' · '+date(S.m)+' · '+govs[S.gov],hero,'lobbyCurrent');
    const actions=element('div','',hero,'lobbyActions');
    button(actions,'Start new game · Senator',roadToOffice,'gold');
    button(actions,'Continue campaign',leave);
    button(actions,'Direct presidency',quickStart);
    button(actions,'Custom world / sandbox',()=>customStart(0));
    button(actions,'Settings',()=>{leave();settings();});
    button(actions,'Tutorial / advisor',()=>{if(typeof advisorOpen==='function')advisorOpen(true);else{leave();help();}});
    const archive=element('section','',wrap,'lobbyArchive');
    element('h2','Campaign archive',archive);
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
  menu.addEventListener('cancel',e=>{e.preventDefault();leave()});
  const b=document.createElement('button');b.type='button';b.id='mainMenu';b.textContent='Main menu';b.onclick=()=>{save();openLobby()};document.querySelector('header').insertBefore(b,document.getElementById('commandFocus'));
  openLobby();
})();
