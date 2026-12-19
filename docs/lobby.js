(() => {
  const menu=document.createElement('dialog');menu.id='campaignLobby';document.body.append(menu);
  let speed=0,custom=null;
  const button=(parent,label,fn,cls='')=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;b.className=cls;parent.append(b);return b};
  const element=(tag,txt,parent,cls='')=>{const e=document.createElement(tag);e.textContent=txt;e.className=cls;parent.append(e);return e};
  const stored=key=>{try{return JSON.parse(localStorage.getItem(key))}catch{return null}};
  function reveal(){document.body.classList.remove('lobby-open');document.body.classList.add('campaign-enter');setTimeout(()=>document.body.classList.remove('campaign-enter'),720);clockSet(speed);queueMap();}
  function leave(){if(menu.open)menu.close();reveal();}
  function quickStart(){
    archiveCurrentCampaign();
    newGame('USA','',0,0,0);
    firstRun=false;closePanel(false);render();leave();
  }
  function customStart(preset=0){
    custom=S;menu.close();setup(preset);
  }
  modal.addEventListener('close',()=>{if(custom){const previous=custom;custom=null;if(S===previous)openLobby();else reveal();}});
  function openLobby(){
    if(busy)return toast('Wait for the current operation');
    if(modal.open)closeModal();
    const tutorial=document.getElementById('guideTutorial');if(tutorial?.open)tutorial.close();
    if(!menu.open&&!document.body.classList.contains('lobby-open'))speed=clockSpeed;
    clockSet(0);document.body.classList.add('lobby-open');menu.replaceChildren();
    const wrap=element('div','',menu,'lobbyWrap'), hero=element('div','',wrap,'lobbyHero');
    element('small','EXECUTIVE COMMAND SYSTEM',hero,'lobbyKicker');
    element('h1','SOVEREIGN',hero);
    element('p','History is yours to write.',hero,'lobbyTagline');
    element('p',S.name+' · '+date(S.m)+' · '+govs[S.gov],hero,'lobbyCurrent');
    const actions=element('div','',hero,'lobbyActions');
    button(actions,'Start new game',quickStart,'gold');
    button(actions,'Continue campaign',leave);
    button(actions,'Custom campaign',()=>customStart(0));
    button(actions,'Settings',()=>{leave();settings();});
    button(actions,'Tutorial',()=>{leave();const b=document.querySelector('header button[data-tutorial]');if(b)b.click();else help();});
    const archive=element('section','',wrap,'lobbyArchive');
    element('h2','Campaign archive',archive);
    element('p','Autosaved on this device. Download a backup to keep it anywhere.',archive);
    for(let i=0;i<3;i++){
      const a=stored('slot'+i),r=element('div','',archive,'lobbySlot');
      const name=element('div','',r,'slotName');element('small','SLOT '+(i+1),name);element('b',a?a.name+' · '+date(a.m):'Empty',name);
      button(r,'Save',()=>{if(a&&!confirm('Replace this manual save?'))return;try{save();localStorage.setItem('slot'+i,JSON.stringify(S));openLobby()}catch{toast('Storage unavailable')}});
      button(r,'Load',()=>{if(a){leave();restore(JSON.stringify(a));}}).disabled=!a;
      button(r,'Delete',()=>{if(a&&confirm('Delete this manual save?')){localStorage.removeItem('slot'+i);openLobby()}}).disabled=!a;
    }
    const old=stored('sov.previous');
    if(old){const row=element('div','',archive,'lobbySlot');element('span','Previous campaign · '+old.name+' / '+date(old.m),row);button(row,'Restore',()=>{leave();const current=S;if(restore(JSON.stringify(old)))try{localStorage.setItem('sov.previous',JSON.stringify(current))}catch{}});}
    const backups=element('div','',archive,'lobbyActions');
    button(backups,'Download backup',downloadCampaign);
    button(backups,'Import / export',()=>{leave();saveDialog()});
    const gallery=element('section','',wrap,'scenarioGallery');
    element('h2','Choose a starting scenario',gallery);
    const grid=element('div','',gallery,'scenarioGrid');
    for(const [preset,title,desc,theme] of campaignScenarioCards){const card=element('article','',grid,'scenarioCard '+theme);element('h3',title,card);element('p',desc,card);button(card,'Configure campaign',()=>customStart(preset));}
    if(!menu.open)menu.showModal();
  }
  menu.addEventListener('cancel',e=>{e.preventDefault();leave()});
  const b=document.createElement('button');b.type='button';b.id='mainMenu';b.textContent='Main menu';b.onclick=()=>{save();openLobby()};document.querySelector('header').insertBefore(b,document.getElementById('commandFocus'));
  openLobby();
})();
